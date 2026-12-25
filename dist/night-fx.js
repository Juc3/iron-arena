// Art-directed single-scattering proxies, not traced light transport or a postprocess.
// Atmospheric reference: https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process
// Instead of sampling a fullscreen buffer, each beam analytically approximates a
// cone's optical thickness on one view-facing ribbon. Opaque scene depth clips FX.
import * as T from './vendor/three.module.min.js';

export const NIGHT_FIXTURE_LIMIT = 12;

const poolVertex = /* glsl */`
attribute vec3 lightColor;
attribute float seed;
attribute float strength;
varying vec2 vUv;
varying vec3 vLight;
varying vec3 vWorld;
varying vec3 vCenter;
varying vec2 vFixture;
void main() {
  vUv=uv; vLight=lightColor; vFixture=vec2(seed,strength);
  vec4 w=modelMatrix*instanceMatrix*vec4(position,1.0);
  vWorld=w.xyz;
  vCenter=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const beamVertex = /* glsl */`
attribute vec3 lightColor;
attribute vec3 lightSource;
attribute vec3 groundPoint;
attribute float spread;
attribute float seed;
attribute float strength;
varying vec2 vUv;
varying vec3 vLight;
varying vec2 vFixture;
void main() {
  vUv=uv; vLight=lightColor; vFixture=vec2(seed,strength);
  vec3 a=(modelViewMatrix*vec4(lightSource,1.0)).xyz;
  vec3 b=(modelViewMatrix*vec4(groundPoint,1.0)).xyz;
  vec2 axis=(b.xy-a.xy);
  vec2 normal=vec2(axis.y,-axis.x)*inversesqrt(max(dot(axis,axis),0.0001));
  vec3 p=mix(a,b,uv.y);
  p.xy+=normal*(uv.x*2.0-1.0)*mix(0.12,spread*0.84,uv.y);
  gl_Position=projectionMatrix*vec4(p,1.0);
}`;
const haloVertex = /* glsl */`
attribute vec3 lightColor;
attribute vec3 lightSource;
attribute float seed;
attribute float strength;
varying vec2 vUv;
varying vec3 vLight;
varying vec2 vFixture;
void main() {
  vUv=uv; vLight=lightColor; vFixture=vec2(seed,strength);
  vec4 p=modelViewMatrix*vec4(lightSource,1.0);
  p.xy+=position.xy*1.55;
  // Center over the opaque emissive fixture, not behind its front surface.
  p.z+=0.09;
  gl_Position=projectionMatrix*p;
}`;
const common = /* glsl */`
uniform float clock;
uniform float gain;
uniform float ink;
uniform float sheen;
varying vec2 vUv;
varying vec3 vLight;
varying vec2 vFixture;
float shimmer() {
  return 0.95+0.03*sin(clock*3.4+vFixture.x)+0.02*sin(clock*6.8-vFixture.x*1.6);
}
void outLight(float opacity) {
  float tone=max(0.0,opacity);
  if(ink>.5)tone=floor(tone*13.0)/13.0;
  gl_FragColor=vec4(vLight,tone*gain*shimmer()*vFixture.y);
  #include <colorspace_fragment>
}
`;
const poolFragment = common + /* glsl */`
varying vec3 vWorld;
varying vec3 vCenter;
void main() {
  vec2 q=vUv*2.0-1.0;
  float r=dot(q,q);
  if (r>=1.0) discard;
  float edge=1.0-smoothstep(0.28,1.0,r);
  // Subtle broad patchiness only: the real PBR normal/roughness atlas owns
  // tile joints and aggregate. A second hard procedural grid reads as plastic.
  float grain=0.88+0.12*sin(vWorld.x*2.1+vWorld.z*1.7)*sin(vWorld.z*2.8-vWorld.x*1.3);
  vec2 view=isOrthographic?vec2(viewMatrix[0].z,viewMatrix[2].z):cameraPosition.xz-vCenter.xz;
  view*=inversesqrt(max(dot(view,view),0.0001));
  vec2 toward=vec2(view.x,-view.y);
  float along=dot(q,toward)-0.13;
  float across=dot(q,vec2(-toward.y,toward.x));
  // Tall elongated glints with narrow dry seams, not a mirror of the scene.
  float lobe=exp(-5.6*along*along-51.0*across*across);
  float detail=smoothstep(0.23,0.95,lobe)*0.85+0.16*lobe;
  outLight((0.08*edge*(1.0-0.74*r)+0.28*detail*edge*sheen)*grain);
}`;
const beamFragment = common + /* glsl */`
void main() {
  float x=abs(vUv.x*2.0-1.0), d=vUv.y;
  float chord=sqrt(max(0.0,1.0-x*x));
  float haze=0.86+0.08*sin(d*19.0-clock*0.36+vFixture.x)+
                  0.06*sin(d*32.0+(vUv.x-0.5)*14.0+clock*0.42);
  float tapers=smoothstep(0.0,0.15,d)*(1.0-smoothstep(0.68,1.0,d));
  float core=1.0-smoothstep(0.12,1.0,x);
  outLight((0.095*chord*chord+0.06*core*core)*tapers*haze*(1.0-0.43*d));
}`;
const haloFragment = common + /* glsl */`
void main() {
  vec2 q=vUv*2.0-1.0;
  float r=dot(q,q);
  if (r>=1.0) discard;
  float outer=1.0-smoothstep(0.2,1.0,r);
  outLight((0.24*exp(-4.5*r)+0.65*exp(-25.0*r))*outer);
}`;

function fixtureVector(value) {
  return value && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z);
}
function defaultGround(p) {
  const r=Math.hypot(p.x,p.z), s=r>4?(r-4)/r:0;
  return new T.Vector3(p.x*s,0.035,p.z*s);
}
function panel(geometry, uniforms, vertexShader, fragmentShader, count, name) {
  const material=new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,
    depthWrite:false,depthTest:true,transparent:true,toneMapped:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true
  });
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.name=name;
  // Billboard shader moves vertices outside native geometry bounds; the fixtures
  // are close, bounded in count, and fully clipped by the normal viewport/depth.
  mesh.frustumCulled=false;
  mesh.renderOrder=5;
  return mesh;
}

/**
 * Ground/halo/scattering for up to 12 world-relative parts. Add the returned root
 * under an identity transform in the scene. A camera with a depth buffer is needed.
 * [{position: {x,y,z}, ground?: {x,y,z}, color?: THREE.ColorRepresentation,
 *   width?: number (ground pool radius in m), strength?: number (0..1.5)}]
 */
export function createNightFx(fixtures=[]) {
  const root=new T.Group();
  root.name='Midnight: light pools, halo and haze';
  root.visible=false;
  const lights=fixtures.filter(f=>fixtureVector(f?.position)).slice(0,NIGHT_FIXTURE_LIMIT);
  const uniforms={clock:{value:0},gain:{value:0},sheen:{value:1},ink:{value:0}};
  function update(timeSeconds,intensity,{detail=true}={}) {
    uniforms.clock.value=Number.isFinite(timeSeconds)?timeSeconds%3600:0;
    uniforms.gain.value=Number.isFinite(intensity)?T.MathUtils.clamp(intensity,0,1):0;
    uniforms.sheen.value=detail?1:0.57;
    root.visible=lights.length>0&&uniforms.gain.value>0.001;
  }
  if (!lights.length) return {root,update,dispose() {}};

  const pool=panel(new T.PlaneGeometry(2,2),uniforms,poolVertex,poolFragment,lights.length,'Scattered bounce');
  const beam=panel(new T.PlaneGeometry(1,1),uniforms,beamVertex,beamFragment,lights.length,'Airborne cone');
  const halo=panel(new T.PlaneGeometry(1,1),uniforms,haloVertex,haloFragment,lights.length,'Emitter halo');
  const tint=[],seeds=[],energies=[],sources=[],targets=[],spreads=[];
  const matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3();
  const horizontal=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
  lights.forEach((fixture,i)=>{
    const p=fixture.position,g=fixtureVector(fixture.ground)?fixture.ground:defaultGround(p);
    const c=new T.Color(fixture.color??0xffa262);
    const w=Number.isFinite(fixture.width)?T.MathUtils.clamp(fixture.width,0.55,3.3):2.65;
    const power=Number.isFinite(fixture.strength)?T.MathUtils.clamp(fixture.strength,0,1.5):1;
    tint.push(c.r,c.g,c.b);seeds.push(i*2.399963);energies.push(power);
    sources.push(p.x,p.y,p.z);targets.push(g.x,g.y,g.z);spreads.push(w);
    pool.setMatrixAt(i,matrix.compose(position.set(g.x,Math.max(0.028,g.y),g.z),horizontal,scale.set(w,w,1)));
  });
  pool.instanceMatrix.needsUpdate=true;
  for (const mesh of [pool,beam,halo]) {
    const attrs={lightColor:[tint,3],seed:[seeds,1],strength:[energies,1]};
    if(mesh!==pool) attrs.lightSource=[sources,3];
    if(mesh===beam) {attrs.groundPoint=[targets,3];attrs.spread=[spreads,1];}
    for(const [key,[values,size]] of Object.entries(attrs)){
      mesh.geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),size));
    }
    root.add(mesh);
  }
  return {root,update,setCel(enabled){uniforms.ink.value=enabled?1:0;},dispose() {
    for(const mesh of [pool,beam,halo]) {mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
  }};
}
