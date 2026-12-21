// Actor-only inverted hull in the ordinary world render. Three.js r180
// OutlineEffect is the projection reference, not an imported dependency.
const STRIDE=8,LIMIT=96,MAX_VERTICES=180000;
const VERTEX=`precision highp sampler2D;
uniform sampler2D rigidPalette;
uniform vec2 cssViewport;
uniform float cssWidth;
attribute vec3 inkNormal;
attribute float partId;
vec4 row(int x,int i){return texelFetch(rigidPalette,ivec2(x,i),0);}
void main(){
 int i=int(partId+.5);
 if(row(7,i).x<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 mat4 w=mat4(row(0,i),row(1,i),row(2,i),row(3,i));
 mat3 n=mat3(row(4,i).xyz,row(5,i).xyz,row(6,i).xyz);
 vec4 v=viewMatrix*w*vec4(position,1.),p=projectionMatrix*v;
 vec3 d=normalize(mat3(viewMatrix)*n*inkNormal);
 vec4 q=projectionMatrix*(v+vec4(d*.02,0.));
 vec2 dp=(q.xy/max(1.e-5,q.w)-p.xy/max(1.e-5,p.w))*cssViewport;
 float r=length(dp);
 if(r>1.e-6&&p.w>1.e-5)p.xy+=dp*(2.*cssWidth/r)/cssViewport*p.w;
 gl_Position=p;
}`;
const FRAGMENT=`layout(location=0) out highp vec4 inkOutput;
#define gl_FragColor inkOutput
uniform vec3 inkColor;
void main(){
 gl_FragColor=vec4(inkColor,1.);
 #include <colorspace_fragment>
}`;
const vertexCount=m=>m.geometry.index?m.geometry.getAttribute('position').count:Math.min(m.geometry.getAttribute('position').count,m.userData.inkHullVertexCount??Infinity);
function weldNormals(g,count){
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),map=new Map(),bins=[];
 for(let i=0;i<count;i++){
  const k=Math.round(p.getX(i)*1e5)+'/'+Math.round(p.getY(i)*1e5)+'/'+Math.round(p.getZ(i)*1e5);
  let a=map.get(k);if(!a){a=[0,0,0];map.set(k,a);}
  a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);bins.push(a);
 }
 return bins;
}
function merge(T,parts){
 const count=parts.reduce((n,m)=>n+vertexCount(m),0);
 if(!count||count>MAX_VERTICES)return null;
 const corners=parts.reduce((n,m)=>n+(m.geometry.index?.count??vertexCount(m)),0);
 const x=new Float32Array(count*3),ns=new Float32Array(count*3),ids=new Float32Array(count),idx=new(count<65536?Uint16Array:Uint32Array)(corners);
 let v=0,j=0;
 for(let k=0;k<parts.length;k++){
  const g=parts[k].geometry,p=g.getAttribute('position'),normal=g.getAttribute('normal'),nVerts=vertexCount(parts[k]),bins=weldNormals(g,nVerts);
  for(let i=0;i<nVerts;i++){
   const o=(v+i)*3,[a,b,c]=bins[i],n=Math.hypot(a,b,c);
   // Assign directly rather than allocating two temporary arrays per vertex.
   x[o]=p.getX(i);x[o+1]=p.getY(i);x[o+2]=p.getZ(i);
   if(n>1e-8){ns[o]=a/n;ns[o+1]=b/n;ns[o+2]=c/n;}
   else{ns[o]=normal.getX(i);ns[o+1]=normal.getY(i);ns[o+2]=normal.getZ(i);}
   ids[v+i]=k;
  }
  if(g.index){for(let i=0;i<g.index.count;i++)idx[j++]=v+g.index.getX(i);}
  else for(let i=0;i<nVerts;i++)idx[j++]=v+i;
  v+=nVerts;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(x,3));g.setAttribute('inkNormal',new T.BufferAttribute(ns,3));
 g.setAttribute('partId',new T.BufferAttribute(ids,1));g.setIndex(new T.BufferAttribute(idx,1));return g;
}
function isShown(m){for(let p=m;p;p=p.parent)if(!p.visible)return false;return true;}
export function makeCharacterInkOutline(T,heroRoot,casterList=null){
 const parts=[];
 const add=m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh&&m.geometry?.getAttribute('position')&&m.geometry.getAttribute('normal')&&!parts.includes(m))parts.push(m);};
 // Plate geometry outlines the shape; witness marks and exposed small
 // terminals remain painted detail. They must not fill articulated gaps.
 const dims=new T.Vector3();
 function isPrimaryShell(m){
  if(!m.geometry||m.name.includes('witness_mark')||m.name.includes('bronze_terminals'))return false;
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
  m.geometry.boundingBox.getSize(dims);
  return Math.min(dims.x,dims.y,dims.z)>=.035;
 }
 casterList?.filter(isPrimaryShell).forEach(add);
 heroRoot.traverse(m=>{if(m.userData.comicHeroPanel||(!casterList&&m.castShadow))add(m);});
 const valid=parts.length>0&&parts.length<=LIMIT;
 const data=new Float32Array(STRIDE*4*(valid?parts.length:1));
 const palette=new T.DataTexture(data,STRIDE,valid?parts.length:1,T.RGBAFormat,T.FloatType);
 palette.needsUpdate=true;
 const uniforms={rigidPalette:{value:palette},cssViewport:{value:new T.Vector2(390,844)},cssWidth:{value:2.15},inkColor:{value:new T.Color(0x110c17)}};
 const material=new T.ShaderMaterial({name:'Praetor physical silhouette ink',glslVersion:T.GLSL3,side:T.BackSide,toneMapped:false,depthTest:true,depthWrite:false,uniforms,vertexShader:VERTEX,fragmentShader:FRAGMENT});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);
 mesh.name='Praetor ink silhouette hull';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4;
 const normal=new T.Matrix3();let buffers=[],triangles=0;
 function update(enabled,width,height,stroke=2.15){
  mesh.visible=false;
  if(!enabled||!valid||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
  if(buffers.length!==parts.length||parts.some((m,i)=>m.geometry!==buffers[i])){
   const g=merge(T,parts);if(!g)return;
   mesh.geometry.dispose();mesh.geometry=g;triangles=g.index.count/3;buffers=parts.map(m=>m.geometry);
  }
  heroRoot.updateWorldMatrix(true,true);
  for(let i=0;i<parts.length;i++){
   const m=parts[i],off=i*STRIDE*4;data.set(m.matrixWorld.elements,off);normal.getNormalMatrix(m.matrixWorld);
   for(let c=0;c<3;c++)for(let r=0;r<3;r++)data[off+16+c*4+r]=normal.elements[c*3+r];
   data[off+28]=isShown(m)?1:0;
  }
  palette.needsUpdate=true;uniforms.cssViewport.value.set(width,height);
  uniforms.cssWidth.value=Number.isFinite(stroke)?Math.max(.8,Math.min(3.25,stroke)):2.15;mesh.visible=true;
 }
 return {mesh,update,stats:()=>({draws:mesh.visible?1:0,targets:0,parts:valid?parts.length:0,triangles,uploadBytes:mesh.visible?data.byteLength:0}),
  dispose(){mesh.removeFromParent();mesh.geometry.dispose();material.dispose();palette.dispose();}};
}
