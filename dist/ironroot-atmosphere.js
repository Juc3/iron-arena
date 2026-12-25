/** Ironroot March atmospheric art. Original world-space procedural river,
 * waterfalls, low ravine mist, guarded hearths, and sparse autumn drift.
 * No gameplay or collision authority, no persistent particles/history,
 * no protected/example assets, no generated SFX.
 */
const R=Math.SQRT1_2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const frac=x=>x-Math.floor(x);
const hash=n=>frac(Math.sin(n*127.1+91.7)*43758.5453123);
const wpos=(u,y,v)=>[(v-u)*R,y,(v+u)*R];
export const IRONROOT_TORCH_ANCHORS=Object.freeze([
 {u:-8.03,v:-8.45,y:1.05,name:'shrine southern guardian',light:true},
 {u:-8.03,v:-5.65,y:1.05,name:'shrine northern guardian',light:true},
 {u:3.30,v:12.65,y:1.10,name:'gate west sentinel',light:true},
 {u:10.70,v:12.65,y:1.10,name:'gate east sentinel',light:true},
 {u:10.35,v:-3.25,y:.94,name:'ravine southern post',light:false},
 {u:10.35,v:7.30,y:.94,name:'ravine northern post',light:false}
].map(Object.freeze));
export const IRONROOT_WATER_BANDS=Object.freeze([
 Object.freeze({start:-24,end:-13,y:-6.35}),
 Object.freeze({start:-13,end:-6,y:-5.55}),
 Object.freeze({start:-6,end:24,y:-4.70})
]);
export const IRONROOT_FALLS=Object.freeze([
 Object.freeze({v:-6,top:-4.70,bottom:-5.55}),
 Object.freeze({v:-13,top:-5.55,bottom:-6.35})
]);
export const IRONROOT_ATMOSPHERE_BUDGET=Object.freeze({fixtures:6,localLights:4,shadowLights:0,riverBands:3,falls:2,flameCards:12,mistCards:16,sprayCards:64,leaves:32,embers:30,maxDraws:15});
const NOISE=`
 float irHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float irNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(irHash(i),irHash(i+vec2(1.,0.)),f.x),mix(irHash(i+vec2(0.,1.)),irHash(i+vec2(1.,1.)),f.x),f.y);}
`;
const SURFACE_VERT=`
 varying vec2 irUv;
 #include <fog_pars_vertex>
 void main(){irUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`;
const WATER_FRAG=`
 varying vec2 irUv;uniform float irTime,irInk;
 #include <fog_pars_fragment>
 ${NOISE}
 void main(){
  float t=irTime;vec2 q=vec2(irUv.x,irUv.y);
  vec2 p=vec2(q.x*7.,q.y*1.25+t*.57);
  float sw=irNoise(p*vec2(1.1,2.2));
  float little=irNoise(vec2(p.x*3.0,p.y*4.2));
  float wav=.5+.5*sin(q.y*7.1+t*2.6+q.x*11.5+sw*6.1);
  float streak=pow(max(0.,sin(q.y*19.+t*3.7+q.x*9.+sw*6.5+little*3.)),10.)*.32;
  float core=smoothstep(.015,.29,q.x)*smoothstep(.015,.29,1.-q.x);
  vec3 deep=vec3(.008,.034,.038),shallow=vec3(.020,.087,.091),ripple=vec3(.086,.23,.218);
  vec3 col=mix(shallow,deep,core*.70);
  col=mix(col,ripple,clamp(wav*.115+streak*.12+max(sw-.68,0.)*.18,0.,.42));
  float bankShade=(1.-smoothstep(.02,.17,q.x))+(1.-smoothstep(.02,.17,1.-q.x));
  col*=1.-.20*bankShade*(.65+.35*sw);
  float foamEdge=(1.-smoothstep(.015,.075,q.x))+(1.-smoothstep(.015,.075,1.-q.x));
  float wash=smoothstep(.48,.88,sw*.62+little*.38+foamEdge*.13)*foamEdge;
  float lip=exp(-pow((q.y+6.)*3.9,2.))+exp(-pow((q.y+13.)*4.1,2.));
  float froth=clamp(wash*.43+lip*(.23+.36*little)*core,0.,.76);
  col=mix(col,vec3(.63,.80,.78),froth);
  if(irInk>.5){float lum=max(.001,dot(col,vec3(.2126,.7152,.0722)));col*=floor(lum*12.+.5)/(lum*12.);}
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
const FALL_FRAG=`
 varying vec2 irUv;uniform float irTime,irInk;
 #include <fog_pars_fragment>
 ${NOISE}
 void main(){
  float u=irUv.x,v=irUv.y,t=irTime;
  vec2 q=vec2(u*13.5,v*1.4-t*1.35);
  float broken=irNoise(q+vec2(.19*irNoise(q*.53),0.));
  float ribbon=pow(max(0.,sin(u*32.+broken*2.1)),5.);
  float fleck=irNoise(vec2(u*29.,v*8.8-t*3.6));
  float edge=smoothstep(.014,.09,u)*smoothstep(.014,.09,1.-u);
  float whiteness=clamp(.16+.49*ribbon+.31*broken+.10*fleck,0.,.98);
  vec3 col=mix(vec3(.034,.17,.19),vec3(.66,.86,.84),whiteness);
  if(irInk>.5)col=mix(vec3(.08,.26,.28),vec3(.74,.88,.86),whiteness>.58?1.:.25);
  gl_FragColor=vec4(col,edge*(.67+.27*whiteness));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
const BILLBOARD_VERT=`
 varying vec2 irUv;varying float irSeed;
 attribute float effectSeed;
 #include <fog_pars_vertex>
 void main(){irUv=uv;irSeed=effectSeed;
   vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   vec2 scale=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
   vec4 mvPosition=c+vec4(position.xy*scale,0.,0.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
 }`;
const FLAME_FRAG=`
 varying vec2 irUv;varying float irSeed;uniform float irTime,irInk,irLevel;
 #include <fog_pars_fragment>
 ${NOISE}
 void main(){
  float y=irUv.y,x=irUv.x-.5,t=irTime;
  float n=irNoise(vec2(irSeed*9.+y*4.6,t*3.4-y*3.0));
  float n2=irNoise(vec2(irSeed*7.+y*9.7,t*5.4-y*5.6));
  float lean=sin(t*3.3+irSeed*18.+y*3.)*.055*y+(n-.5)*.22*y;
  float w=(.28+.055*sin(y*8.+irSeed*4.))*pow(max(0.,1.-y),.72)+.010;
  float edge=1.-smoothstep(w*.54,w,abs(x-lean)+.038*(n2-.5)*y);
  float root=smoothstep(0.,.12,y),tip=1.-smoothstep(.78,1.,y+(.12-n*.24));
  float alpha=edge*root*tip*(.68+.32*n);
  if(alpha<.015)discard;
  float core=exp(-pow((x-lean)*5.9,2.))*(1.-smoothstep(.46,.86,y));
  vec3 col=mix(vec3(1.52,.20,.018),vec3(1.95,.77,.085),core);
  col=mix(col,vec3(2.8,1.70,.58),pow(core,3.)*.68);
  col*=.90+.14*irLevel;
  if(irInk>.5){alpha=floor(alpha*5.+.5)/5.;col=mix(vec3(1.4,.23,.035),vec3(2.2,1.05,.32),core>.54?1.:0.);}
  gl_FragColor=vec4(col,alpha*.90);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
const MIST_FRAG=`
 varying vec2 irUv;varying float irSeed;uniform float irTime,irInk;
 #include <fog_pars_fragment>
 ${NOISE}
 void main(){
  vec2 p=irUv*2.-1.;float d=dot(p,p*vec2(1.,1.25));
  float f=1.-smoothstep(.16,1.,d);
  float n=irNoise(vec2(p.x*3.1+irTime*.065+irSeed*12.,p.y*2.1-irTime*.04));
  float a=f*f*(.14+.17*n)*(1.-smoothstep(.52,1.,abs(p.y)));
  if(irInk>.5)a*=.72;
  if(a<.005)discard;
  gl_FragColor=vec4(vec3(.105,.275,.292),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
// Original TsubuNova 5.0.1 CPU/Wasm flipbook: 16 frames, 4x4,
// 128px tiles in 512px straight-alpha RGBA, two-pixel protected gutter.
// The source picture is already exposed. Do not apply a second explicit
// tone map; the game's shared HDR output still grades the whole scene.
const EMBER_ATLAS_FRAG=`
 varying vec2 irUv;varying float irSeed;uniform float irTime,irInk;
 uniform sampler2D irAtlas;
 #include <fog_pars_fragment>
 void main(){
  float frame=floor(mod(irTime*8.+irSeed*16.,16.));
  float col=mod(frame,4.),row=floor(frame/4.);
  vec2 pixel=vec2(col,row)*128.+vec2(2.5)+vec2(irUv.x,1.-irUv.y)*123.;
  vec4 c=texture2D(irAtlas,vec2(pixel.x/512.,1.-pixel.y/512.));
  if(irInk>.5)c.a*=.75;if(c.a<.012)discard;
  gl_FragColor=vec4(c.rgb*1.18,c.a*.93);
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
const SPRAY_FRAG=`
 varying vec2 irUv;varying float irSeed;uniform float irTime,irInk;
 #include <fog_pars_fragment>
 void main(){
  vec2 p=irUv*2.-1.;float d=dot(p,p);float a=pow(max(0.,1.-d),1.8)*(.20+.17*irSeed);
  if(irInk>.5)a*=.75;if(a<.008)discard;
  gl_FragColor=vec4(vec3(.61,.83,.83),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`;
function makeMaterial(T,base,fragment,vertex=SURFACE_VERT){
 return new T.ShaderMaterial({...base,vertexShader:vertex,fragmentShader:fragment,fog:true,
  uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{irTime:{value:0},irInk:{value:0},irLevel:{value:0}}])});
}
function bankAt(v,side){return side===0?11.36+.17*Math.sin(v*.34):16.32+.19*Math.sin(v*.27+1.7);}
function riverGeometry(T,start,end,y){
 const pos=[],uv=[],idx=[],across=16,rows=Math.max(4,Math.round((end-start)*2));
 for(let j=0;j<=rows;j++){
  const v=start+(end-start)*j/rows;
  for(let i=0;i<=across;i++){
   const s=i/across,u=bankAt(v,0)+(bankAt(v,1)-bankAt(v,0))*s;
   pos.push(...wpos(u,y,v));uv.push(s,v);
  }
 }
 for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
  const a=j*(across+1)+i,b=a+1,c=a+across+1,d=c+1;
  // u increases right, v forward; world winding is +Y.
  idx.push(a,b,c,b,d,c);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function fallGeometry(T,fall){
 const pos=[],uv=[],idx=[],across=24,rows=9;
 for(let j=0;j<=rows;j++){
  const q=j/rows,v=fall.v+.025-.25*q*q;
  for(let i=0;i<=across;i++){
   const s=i/across,u=bankAt(v,0)+(bankAt(v,1)-bankAt(v,0))*s;
   const y=fall.top+(fall.bottom-fall.top)*q+.016*Math.sin(s*18.)*Math.sin(q*Math.PI);
   pos.push(...wpos(u,y,v));uv.push(s,q);
  }
 }
 for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
  const a=j*(across+1)+i,b=a+1,c=a+across+1,d=c+1;idx.push(a,b,c,b,d,c);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function makeIronrootAtmosphere(T,group,world,options={}){
 const root=new T.Group();root.name='Ironroot March · river and hearth atmosphere';group.add(root);
 const fixtures=new T.Group();fixtures.name='Iron baskets and banked coals';root.add(fixtures);
 const dynamic=new T.Group();dynamic.name='Ironroot environmental accents';root.add(dynamic);
 const anchorList=options.anchors??IRONROOT_TORCH_ANCHORS;
 const count=anchorList.length;
 const temp=new T.Object3D(),color=new T.Color(),lights=[],materials=[];
 function stamp(mesh,index,u,y,v,sx,sy,sz,rx=0,ry=0,rz=0){
  temp.position.set(...wpos(u,y,v));temp.scale.set(sx,sy,sz);temp.rotation.set(rx,ry,rz);temp.updateMatrix();
  mesh.setMatrixAt(index,temp.matrix);
 }
 const iron=new T.MeshStandardMaterial({color:0x453733,roughness:.81,metalness:.46});
 const coalMat=new T.MeshStandardMaterial({color:0x48291b,roughness:.82,metalness:.09,emissive:0x6b1c05,emissiveIntensity:.65});
 const bowl=new T.InstancedMesh(new T.CylinderGeometry(.33,.21,.20,12,1),iron,count);
 const rim=new T.InstancedMesh(new T.TorusGeometry(.335,.031,6,18),iron,count);
 const bars=new T.InstancedMesh(new T.CylinderGeometry(.018,.022,.34,5,1),iron,count*8);
 const coals=new T.InstancedMesh(new T.IcosahedronGeometry(.11,1),coalMat,count*4);
 bowl.name='Ironroot torch baskets';rim.name='Wrought brazier rims';bars.name='Guarded iron grate';coals.name='Brazier charcoal';
 bowl.castShadow=true;rim.castShadow=false;bars.castShadow=false;coals.castShadow=false;
 for(const mesh of [bowl,rim,bars,coals]){mesh.receiveShadow=true;fixtures.add(mesh);}
 const flameMat=makeMaterial(T,{transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide},FLAME_FRAG,BILLBOARD_VERT);
 materials.push(flameMat);
 function billboards(name,material,n){
  const g=new T.PlaneGeometry(1,1),seeds=new Float32Array(n);
  for(let i=0;i<n;i++)seeds[i]=hash(i+301);
  g.setAttribute('effectSeed',new T.InstancedBufferAttribute(seeds,1));
  const mesh=new T.InstancedMesh(g,material,n);mesh.name=name;mesh.frustumCulled=false;mesh.castShadow=false;
  dynamic.add(mesh);return mesh;
 }
 const flames=billboards('Warm layered torch flames',flameMat,count*2);flames.renderOrder=2;
 for(let i=0;i<count;i++){
  const a=anchorList[i];stamp(bowl,i,a.u,a.y+.11,a.v,1,1,1);stamp(rim,i,a.u,a.y+.35,a.v,1,1,1,Math.PI/2);
  for(let j=0;j<8;j++){const ang=j*Math.PI/4;
   stamp(bars,i*8+j,a.u+Math.cos(ang)*.285,a.y+.21,a.v+Math.sin(ang)*.285,1,1,1,0,0,.04*(j%2?1:-1));
  }
  for(let j=0;j<4;j++){const ang=j*Math.PI/2+.6;
   stamp(coals,i*4+j,a.u+Math.cos(ang)*.12,a.y+.225,a.v+Math.sin(ang)*.12,.9+hash(i*4+j)*.45,.58+hash(i*4+j+19)*.4,.85,0,ang,0);
  }
  stamp(flames,i*2,a.u,a.y+.57,a.v,.66,.76,1);
  stamp(flames,i*2+1,a.u+.04,a.y+.61,a.v+.04,.40,.81,1);
  if(a.light&&lights.length<IRONROOT_ATMOSPHERE_BUDGET.localLights){
   const point=new T.PointLight(0xffa14d,12,6.0,2);point.name='Warm '+a.name+' light';point.castShadow=false;point.position.set(...wpos(a.u,a.y+.47,a.v));root.add(point);lights.push(point);
  }
 }
 for(const mesh of [bowl,rim,bars,coals,flames]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
 const waterMat=makeMaterial(T,{side:T.DoubleSide,depthWrite:true,depthTest:true},WATER_FRAG);
 const fallMat=makeMaterial(T,{transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide},FALL_FRAG);
 materials.push(waterMat,fallMat);
 const rivers=new T.Group();rivers.name='Continuous stepped Ironroot river';root.add(rivers);
 for(const band of IRONROOT_WATER_BANDS){const m=new T.Mesh(riverGeometry(T,band.start,band.end,band.y),waterMat);m.name='Turquoise river '+band.start+' .. '+band.end;m.receiveShadow=false;m.castShadow=false;rivers.add(m);}
 for(const fall of IRONROOT_FALLS){const m=new T.Mesh(fallGeometry(T,fall),fallMat);m.name='Waterfall cascade at '+fall.v;m.renderOrder=1;rivers.add(m);}
 const mistMat=makeMaterial(T,{transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide},MIST_FRAG,BILLBOARD_VERT);
 const sprayMat=makeMaterial(T,{transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide},SPRAY_FRAG,BILLBOARD_VERT);
 materials.push(mistMat,sprayMat);
 const mist=billboards('Below-path ravine mist wisps',mistMat,IRONROOT_ATMOSPHERE_BUDGET.mistCards);mist.renderOrder=3;
 const spray=billboards('Waterfall catch spray',sprayMat,IRONROOT_ATMOSPHERE_BUDGET.sprayCards);spray.renderOrder=4;
 // Tiny physical leaves: real area and tumbling 3D orientation, not large
 // screen overlay or player-following cloud. Existing ground leaf scattering
 // remains independent, and central combat stays uncluttered.
 const leafGeo=new T.BufferGeometry();
 leafGeo.setAttribute('position',new T.Float32BufferAttribute([
  0,.018,0,-.075,0,-.075,-.085,0,.012,-.047,0,.10,0,0,.155,.047,0,.10,.080,0,.012,.060,0,-.074,0,0,-.11
 ],3));
 leafGeo.setIndex([0,1,2,0,2,3,0,3,4,0,4,5,0,5,6,0,6,7,0,7,8,0,8,1]);leafGeo.computeVertexNormals();
 const leafMat=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.86,metalness:0});
 const leaves=new T.InstancedMesh(leafGeo,leafMat,IRONROOT_ATMOSPHERE_BUDGET.leaves);leaves.name='Sparse tumbling maple drift';leaves.frustumCulled=false;dynamic.add(leaves);
 const leafTints=[0x8d3618,0xc25d25,0x7a2919,0xa86b21,0xd17c36,0x824b24];
 const emberMat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:true});
 const embers=new T.InstancedMesh(new T.IcosahedronGeometry(.025,0),emberMat,IRONROOT_ATMOSPHERE_BUDGET.embers);
 embers.name='Small fading brazier embers';embers.frustumCulled=false;dynamic.add(embers);
 // One actual, local authored atlas, never a startup dependency. The
 // procedural embers serve as a fallback until it has loaded, or if it fails.
 const atlasMat=makeMaterial(T,{transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,toneMapped:false},EMBER_ATLAS_FRAG,BILLBOARD_VERT);
 atlasMat.uniforms.irAtlas={value:null};materials.push(atlasMat);
 const atlasEmbers=billboards('TsubuNova original hearth ember flipbook',atlasMat,count);
 atlasEmbers.renderOrder=5;atlasEmbers.visible=false;
 for(let i=0;i<count;i++){const a=anchorList[i];stamp(atlasEmbers,i,a.u,a.y+.93,a.v,1.25,1.25,1);}
 atlasEmbers.instanceMatrix.needsUpdate=true;
 let atlasReady=false,atlasState='fallback',atlasTexture=null,ownsAtlas=false,destroyed=false;
 function finishAtlas(texture){
  if(destroyed){if(ownsAtlas)texture.dispose();return;}
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
  texture.wrapS=T.ClampToEdgeWrapping;texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
  atlasMat.uniforms.irAtlas.value=texture;atlasReady=true;atlasState='ready';
 }
 if(options.emberAtlasTexture){atlasTexture=options.emberAtlasTexture;finishAtlas(atlasTexture);}
 else if(typeof document!=='undefined'&&T.TextureLoader&&options.loadAtlas!==false){
  atlasState='loading';ownsAtlas=true;
  try{atlasTexture=new T.TextureLoader().load(new URL('./art-materials/ironroot-ember-atlas.png',import.meta.url).href,finishAtlas,undefined,()=>{
   atlasState='fallback';atlasReady=false;atlasTexture?.dispose();atlasTexture=null;
  });}catch{atlasState='fallback';atlasReady=false;}
 }

 for(let i=0;i<leaves.count;i++){leaves.setColorAt(i,color.setHex(leafTints[i%leafTints.length]));}
 if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
 let level=0,ink=false,statsVisible=true,lastT=0,boundedDetail=true;
 function setLevel(value){level=Number.isFinite(value)?clamp(value,0,1):0;flameMat.uniforms.irLevel.value=level;for(let i=0;i<lights.length;i++)lights[i].intensity=(9.0+5.2*level)*(i<2?1.12:1);}
 function setCel(enabled){ink=!!enabled;for(const m of materials)m.uniforms.irInk.value=ink?1:0;}
 function update(time=0,{detail=true,reduced=false,visible=true,enabled=true}={}){
  const t=Number.isFinite(time)?Math.max(0,time):0,clock=reduced||!enabled?0:t;
  lastT=clock;boundedDetail=!!detail;statsVisible=!!visible;root.visible=!!visible;
  for(const m of materials)m.uniforms.irTime.value=clock;
  for(let i=0;i<lights.length;i++){const flicker=reduced||!enabled?1:.945+.055*Math.sin(clock*5.7+i*1.77)+.032*Math.sin(clock*12.3+i*.71);
   lights[i].intensity=(9.0+5.2*level)*(i<2?1.12:1)*flicker;
  }
  mist.visible=!!enabled;mist.count=detail?IRONROOT_ATMOSPHERE_BUDGET.mistCards:8;
  spray.visible=!!enabled&&!reduced;spray.count=detail?IRONROOT_ATMOSPHERE_BUDGET.sprayCards:24;
  leaves.visible=!!enabled&&!reduced;leaves.count=detail?IRONROOT_ATMOSPHERE_BUDGET.leaves:10;
  atlasEmbers.visible=!!enabled&&!reduced&&atlasReady;
  atlasEmbers.count=detail?count:Math.min(4,count);
  embers.visible=!!enabled&&!reduced&&!atlasReady;embers.count=detail?IRONROOT_ATMOSPHERE_BUDGET.embers:12;
  if(mist.visible)for(let i=0;i<mist.count;i++){
   const localCount=detail?4:2,baseCount=mist.count-localCount,local=i>=baseCount;
   const fall=local?IRONROOT_FALLS[(i-baseCount)%2]:null;
   const v=local?fall.v-.35-(Math.floor((i-baseCount)/2)*1.55):-22+44*i/Math.max(1,baseCount-1);
   const u=13.9+(.75*Math.sin(i*2.9)+.13*Math.sin(clock*.27+i));
   const y=(local?fall.bottom+2.1:-3.25)+.27*Math.sin(i*2.1)+.13*Math.sin(clock*.22+i);
   stamp(mist,i,u,y,v+.36*Math.sin(clock*.19+i*2.1),(local?4.0:3.6)+.65*hash(i+99),1.55+.33*hash(i+531),1);
  }
  mist.instanceMatrix.needsUpdate=true;
  if(spray.visible)for(let i=0;i<spray.count;i++){
   const f=IRONROOT_FALLS[i%2],age=frac(clock*(.55+.35*hash(i+6))+hash(i+72));
   const u=11.65+4.4*hash(i+15)+.18*Math.sin(age*7+i);
   const y=f.bottom+.08+(.35+.32*hash(i+221))*Math.sin(Math.PI*age);
   const v=f.v-.19-age*(.48+.48*hash(i+72));
   const size=(.08+.11*hash(i+234))*(.65+.65*Math.sin(Math.PI*age));stamp(spray,i,u,y,v,size,size,1);
  }
  spray.instanceMatrix.needsUpdate=true;
  if(leaves.visible)for(let i=0;i<leaves.count;i++){
   const age=frac(clock*(.052+.038*hash(i+20))+hash(i+44)),zone=i%4;
   const u=zone===0?-11.4+2.15*hash(i+8):zone===1?8.7+1.8*hash(i+8):zone===2?-9.4+3.4*hash(i+8):8.0+3.5*hash(i+8);
   const v=zone<=1?-11+23*hash(i+7):zone===2?11.6+2.8*hash(i+7):-12.7+2.0*hash(i+7);
   const s=.62+.48*hash(i+59);const y=.22+4.0*(1-age);
   stamp(leaves,i,u+.54*Math.sin(clock*.35+i),y,v+.65*Math.sin(age*6+i),s,s,s,clock*(.8+hash(i))+i,clock*.64+i,clock*.81+i*1.7);
  }
  leaves.instanceMatrix.needsUpdate=true;
  if(embers.visible)for(let i=0;i<embers.count;i++){
   const a=anchorList[i%count],age=frac(clock*(.78+.6*hash(i+17))+hash(i+21)),lift=age*(.30+.95*hash(i+11));
   const s=Math.max(.08,(1-age)*(.7+.4*hash(i+33)));
   stamp(embers,i,a.u+.17*(.4+age)*Math.sin(age*7+i),a.y+.45+lift,a.v+.13*Math.cos(age*5+i),s,s,s);
   color.setRGB(1.75*(1-age*.62),.14+.62*(1-age),.025+.065*(1-age));embers.setColorAt(i,color);
  }
  embers.instanceMatrix.needsUpdate=true;if(embers.instanceColor)embers.instanceColor.needsUpdate=true;
 }
 function stats(){return {fixtures:count,localSpots:lights.length,localLights:lights.length,extraShadowPasses:0,riverBands:IRONROOT_WATER_BANDS.length,falls:IRONROOT_FALLS.length,
 drawBudget:IRONROOT_ATMOSPHERE_BUDGET.maxDraws,activeDraws:!root.visible?0:fixtures.children.length+rivers.children.length+dynamic.children.filter(x=>x.visible).length,
 driftLeaves:leaves.visible?leaves.count:0,spray:spray.visible?spray.count:0,embers:embers.visible?embers.count:0,tsubunovaAtlasReady:atlasReady,tsubunovaAtlasState:atlasState,atlasEmberDraw:atlasEmbers.visible?1:0,atlasEmberInstances:atlasEmbers.visible?atlasEmbers.count:0,atlasTextureBytes:atlasReady?512*512*4:0,mist:mist.visible?mist.count:0,flameCards:flames.count,level,ink,visible:statsVisible,reducedFrozen:lastT===0,detail:boundedDetail};}
 function dispose(){
  const geometries=new Set(),mats=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);});
  destroyed=true;if(ownsAtlas&&atlasTexture)atlasTexture.dispose();atlasTexture=null;for(const g of geometries)g.dispose();for(const m of mats)m.dispose();root.parent?.remove(root);
 }
 setLevel(0);update(0);
 return {group:root,fixtures,emitters:[],setLevel,setCel,update,stats,dispose};
}
