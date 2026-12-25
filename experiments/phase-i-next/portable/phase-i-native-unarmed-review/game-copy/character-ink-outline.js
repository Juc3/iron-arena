// Thin ink on the original silhouette: project the union of opaque armor,
// then shade ONLY existing mesh fragments adjacent to uncovered mask pixels.
// Neither draw expands geometry. The world depth buffer still hides the ink.
const STRIDE=5,LIMIT=160,MAX_VERTICES=180000,MASK_EDGE=768;
const VERTEX=`precision highp sampler2D;
uniform sampler2D rigidPalette;
attribute float partId;
vec4 row(int x,int i){return texelFetch(rigidPalette,ivec2(x,i),0);}
void main(){
 int i=int(partId+.5);
 if(row(4,i).x<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 mat4 w=mat4(row(0,i),row(1,i),row(2,i),row(3,i));
 gl_Position=projectionMatrix*viewMatrix*w*vec4(position,1.);
}`;
const COVERAGE=`layout(location=0) out highp vec4 totalCoverage;
void main(){totalCoverage=vec4(1.);}`;
const FRAGMENT=`layout(location=0) out highp vec4 inkOutput;
#define gl_FragColor inkOutput
uniform sampler2D coverage;
uniform vec2 drawViewport;
uniform vec2 cssViewport;
uniform float cssWidth;
uniform vec3 inkColor;
void main(){
 vec2 uv=gl_FragCoord.xy/drawViewport;
 vec2 px=vec2(cssWidth)/cssViewport;
 float l=texture(coverage,uv-vec2(px.x,0.)).r;
 float r=texture(coverage,uv+vec2(px.x,0.)).r;
 float b=texture(coverage,uv-vec2(0.,px.y)).r;
 float t=texture(coverage,uv+vec2(0.,px.y)).r;
 // Original triangle rasterization provides the outside cut, so do not
 // depend on the softer mask's self sample to draw beyond an edge.
 float within=max(max(l,r),max(b,t));
 // Fail safely if a freshly resized/temporarily invalid coverage target
 // has no supporting neighborhood. A missing mask must never turn the
 // whole visible original armor surface into solid ink.
 if(within<.12)discard;
 float edge=1.-min(min(l,r),min(b,t));
 if(edge<.38)discard;
 gl_FragColor=vec4(inkColor,1.);
 #include <colorspace_fragment>
}`;
const vertexCount=m=>m.geometry.index?m.geometry.getAttribute('position').count:Math.min(m.geometry.getAttribute('position').count,m.userData.inkHullVertexCount??Infinity);
function merge(T,parts){
 const count=parts.reduce((n,m)=>n+vertexCount(m),0);
 if(!count||count>MAX_VERTICES)return null;
 const corners=parts.reduce((n,m)=>n+(m.geometry.index?.count??vertexCount(m)),0);
 const x=new Float32Array(count*3),ids=new Float32Array(count),idx=new(count<65536?Uint16Array:Uint32Array)(corners);
 let v=0,j=0;
 for(let k=0;k<parts.length;k++){
  const g=parts[k].geometry,p=g.getAttribute('position'),nVerts=vertexCount(parts[k]);
  for(let i=0;i<nVerts;i++){const o=(v+i)*3;x[o]=p.getX(i);x[o+1]=p.getY(i);x[o+2]=p.getZ(i);ids[v+i]=k;}
  if(g.index){for(let i=0;i<g.index.count;i++)idx[j++]=v+g.index.getX(i);}
  else for(let i=0;i<nVerts;i++)idx[j++]=v+i;
  v+=nVerts;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(x,3));
 g.setAttribute('partId',new T.BufferAttribute(ids,1));g.setIndex(new T.BufferAttribute(idx,1));return g;
}
function isShown(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true;}
export function makeCharacterInkOutline(T,heroRoot,casterList=null){
 const parts=[];
 const add=m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh&&m.geometry?.getAttribute('position')&&!parts.includes(m))parts.push(m);};
 casterList?.forEach(add);
 heroRoot.traverse(m=>{
  if(!m.isMesh||!(Array.isArray(m.material)?m.material:[m.material]).every(mat=>mat&&!mat.transparent))return;
  for(let n=m.parent;n&&n!==heroRoot;n=n.parent)if(n.userData?.armamentId)return;
  add(m);
 });
 const valid=parts.length>0&&parts.length<=LIMIT;
 const data=new Float32Array(STRIDE*4*(valid?parts.length:1));
 const palette=new T.DataTexture(data,STRIDE,valid?parts.length:1,T.RGBAFormat,T.FloatType);
 palette.needsUpdate=true;
 const uniforms={rigidPalette:{value:palette},cssViewport:{value:new T.Vector2(390,844)},drawViewport:{value:new T.Vector2(390,844)},cssWidth:{value:1.05},inkColor:{value:new T.Color(0x110c17)},coverage:{value:null}};
 const material=new T.ShaderMaterial({name:'Praetor attached contour',glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,
  depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.1,polygonOffsetUnits:-1,
  uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);
 mesh.name='Praetor ink silhouette surface';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4;
 const stampMaterial=new T.ShaderMaterial({name:'Praetor unexpanded union coverage',glslVersion:T.GLSL3,side:T.DoubleSide,toneMapped:false,
  depthTest:false,depthWrite:false,uniforms,vertexShader:VERTEX,fragmentShader:COVERAGE});
 const stamp=new T.Mesh(mesh.geometry,stampMaterial);stamp.frustumCulled=false;
 const maskScene=new T.Scene();maskScene.add(stamp);
 const savedColor=new T.Color();
 let target=null,enabled=false,buffers=[],triangles=0,maskEdge=MASK_EDGE,maskScale=1;
 function update(on,width,height,stroke=1.05,detail=false){
  mesh.visible=false;enabled=false;
  if(!on||!valid||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
  if(buffers.length!==parts.length||parts.some((m,i)=>m.geometry!==buffers[i])){
   const g=merge(T,parts);if(!g)return;
   mesh.geometry.dispose();mesh.geometry=stamp.geometry=g;triangles=g.index.count/3;buffers=parts.map(m=>m.geometry);
  }
  heroRoot.updateWorldMatrix(true,true);
  for(let i=0;i<parts.length;i++){
   const m=parts[i],off=i*STRIDE*4;data.set(m.matrixWorld.elements,off);
   data[off+16]=isShown(m)?1:0;
  }
  palette.needsUpdate=true;uniforms.cssViewport.value.set(width,height);
  uniforms.cssWidth.value=Number.isFinite(stroke)?Math.max(.65,Math.min(1.3,stroke)):1.05;
  maskEdge=detail?1536:MASK_EDGE;maskScale=detail?2:1;enabled=true;
 }
 function renderMask(renderer,camera){
  if(!enabled||!renderer.isWebGLRenderer||!renderer.getDrawingBufferSize)return;
  const draw=renderer.getDrawingBufferSize(uniforms.drawViewport.value);
  const css=uniforms.cssViewport.value;
  const scale=Math.min(maskScale,maskEdge/Math.max(css.x,css.y),draw.x/css.x,draw.y/css.y);
  const w=Math.max(1,Math.round(css.x*scale)),h=Math.max(1,Math.round(css.y*scale));
  if(!target)target=new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  else if(target.width!==w||target.height!==h)target.setSize(w,h);
  const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
  renderer.getClearColor(savedColor);
  try{
   renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear(true,false,false);
   renderer.render(maskScene,camera);
   uniforms.coverage.value=target.texture;mesh.visible=true;
  }finally{
   renderer.setRenderTarget(prior);renderer.setClearColor(savedColor,alpha);
  }
 }
 return {mesh,stamp,update,renderMask,stats:()=>({draws:mesh.visible?2:0,targets:target?1:0,parts:valid?parts.length:0,triangles,uploadBytes:enabled?data.byteLength:0,maskPixels:target?target.width*target.height:0}),
  dispose(){enabled=false;mesh.removeFromParent();stamp.removeFromParent();mesh.geometry.dispose();material.dispose();stampMaterial.dispose();palette.dispose();target?.dispose();}};
}
