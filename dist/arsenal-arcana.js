// Original magical art props for Iron Arena, modeled after the generated
// Arcana reference sheets. Game-scene units/tints, not physical specs.
const templates=new WeakMap();
const AU=0xc9a26b,BR=0x70513a,BRIGHT=0xeac387,DARK=0x24252b,BLACK=0x161822,IVORY=0xcab994;
const CYAN=0x65d7ec,AMBER=0xff9b25,PURPLE=0xb67df9,COBALT=0x1c357c;
const INT=Math.PI*2;
function grain(T){
 const N=96,data=new Uint8Array(N*N*4),bump=new Uint8Array(N*N*4);
 const hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4;
  const coarse=Math.sin(INT*x/N*7+Math.cos(INT*y/N*13))*.16+Math.sin(INT*(x+y)/N*11)*.11;
  const n=hash(x,y),line=hash(x,Math.floor(y/4));
  const scratch=(line>.987 ? .20 : 0),p=Math.max(.25,Math.min(1,.82+coarse*.2+(n-.5)*.11-scratch));
  const h=Math.max(0,Math.min(1,.5+coarse*.14+(n-.5)*.12-scratch*.62));
  data.set([p*255,p*255,p*255,255],i);bump.set([h*255,h*255,h*255,255],i);
 }
 function make(buf,srgb=false){const t=new T.DataTexture(buf,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;}
 return {map:make(data,true),bumpMap:make(bump)};
}
function materials(T){
 const g=grain(T);
 return {
  alloy:new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:.74,roughness:.35,...g,bumpScale:.010,envMapIntensity:1.15}),
  stone:new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:.13,roughness:.63,...g,bumpScale:.006}),
  glass:new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,metalness:.10,roughness:.46,clearcoat:.43,clearcoatRoughness:.31,ior:1.46,envMapIntensity:1.4,emissive:0x14161a,emissiveIntensity:.14}),
  lumin:new T.MeshBasicMaterial({vertexColors:true,color:0xffffff,toneMapped:false}),
 };
}
// Only material swatches and Codex page artwork are baked from the
// original generated sheets. Texture coordinates attach to real surfaces;
// no photo plane, full-item texture billboard, or runtime image tracing.
const loadStates=new WeakMap();
export function arcanaTextureStatus(T){const x=loadStates.get(T);return x?{pending:x.pending,failed:x.failed,loaded:x.loaded}:{pending:0,failed:0,loaded:0};}
function fallbackSurface(name){
 // A small intentional material placeholder exists immediately, so slow,
 // missing or offline art files never turn a prop into a white block or
 // leave a hidden scene. The loaded atlas replaces it atomically.
 const book=name.startsWith('codex-');const canvas=document.createElement('canvas');
 canvas.width=book?128:128;canvas.height=book?64:128;const ctx=canvas.getContext('2d');
 if(name.includes('normal')){ctx.fillStyle='#8080ff';ctx.fillRect(0,0,canvas.width,canvas.height);return canvas;}
 if(name==='orm'){const kinds=[0,1,2,0,1,2,0,2,0,1,0,2,2,1,2,1];
  kinds.forEach((kind,i)=>{ctx.fillStyle=kind===0?'rgb(255,108,28)':kind===1?'rgb(255,106,180)':'rgb(255,150,26)';ctx.fillRect((i%4)*32,Math.floor(i/4)*32,32,32);});return canvas;}
 if(name==='codex-emission'){ctx.fillStyle='#000';ctx.fillRect(0,0,128,64);ctx.strokeStyle='#dd8a35';}
 else if(name==='codex-pages'){ctx.fillStyle='#252221';ctx.fillRect(0,0,128,64);ctx.strokeStyle='#a76d36';}
 else{
  const colors=['#5b9296','#886337','#29292f','#a34314','#71502e','#c1ae8f','#8249a8','#c8b698','#223d89','#8c693c','#52c3da','#29282c','#252327','#886337','#2e2a26','#54316e'];
  colors.forEach((color,i)=>{const x=(i%4)*32,y=Math.floor(i/4)*32;ctx.fillStyle=color;ctx.fillRect(x,y,32,32);ctx.strokeStyle='rgba(220,192,140,.13)';ctx.beginPath();ctx.moveTo(x+5,y+5);ctx.lineTo(x+27,y+28);ctx.stroke();});return canvas;
 }
 for(let tile=0;tile<2;tile++){const x=tile*64+32;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,29,9,0,Math.PI*2);ctx.moveTo(x,14);ctx.lineTo(x,44);ctx.moveTo(x-14,29);ctx.lineTo(x+14,29);ctx.stroke();for(let row=0;row<8;row++){const y=5+row*7;if(y>18&&y<40)continue;for(let k=0;k<7;k++){const p=tile*64+5+k*8;ctx.beginPath();ctx.moveTo(p,y+2);ctx.lineTo(p+2,y);ctx.lineTo(p+4,y+2);ctx.stroke();}}}
 return canvas;
}
function preparePhotoMaterials(T,mats,id){
 if(!mats.sourceMetal){
  const state={pending:0,failed:0,loaded:0};loadStates.set(T,state);
  const get=(name,color=false)=>{
   if(typeof document==='undefined')return null;
   state.pending++;
   const tx=new T.TextureLoader().load(new URL('./arsenal-textures/arcana/'+name+'.webp',import.meta.url).href,
    ()=>{state.pending--;state.loaded++;},undefined,()=>{state.pending--;state.failed++;});
   tx.image=fallbackSurface(name);tx.needsUpdate=true;
   tx.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=2;
   return tx;
  };
  Object.defineProperty(state,'get',{value:get});
  const albedo=get('surface',true),normalMap=get('normal'),orm=get('orm');
  const standard={color:0xffffff,vertexColors:true,map:albedo,normalMap,roughnessMap:orm,metalnessMap:orm};
  mats.sourceMetal=new T.MeshStandardMaterial({...standard,roughness:.91,metalness:.94,normalScale:new T.Vector2(.60,.60),envMapIntensity:1.16});
  mats.sourceStone=new T.MeshStandardMaterial({...standard,roughness:.96,metalness:.85,normalScale:new T.Vector2(.55,.55)});
  mats.sourceCrystal=new T.MeshPhysicalMaterial({...standard,metalness:.9,roughness:.95,clearcoat:.49,clearcoatRoughness:.24,ior:1.45,normalScale:new T.Vector2(.48,.48),envMapIntensity:1.35});
 }
 if(id==='sable-codex'&&!mats.sourcePage){
  const get=loadStates.get(T).get;
  mats.sourcePage=new T.MeshStandardMaterial({map:get('codex-pages',true),emissiveMap:get('codex-emission',true),normalMap:get('codex-normal'),vertexColors:true,color:0xffffff,metalness:.08,roughness:.62,normalScale:new T.Vector2(.46,.46),emissive:0x654722,emissiveIntensity:.34});
 }
}
const clamp01=x=>Math.max(0,Math.min(1,x));
function rectUv(tile,u,v){return [((tile%4)*256+3+250*clamp01(u))/1024,1-(Math.floor(tile/4)*256+3+250*(1-clamp01(v)))/1024];}
function bookUv(tile,u,v){return [(tile*512+4+504*clamp01(u))/1024,(4+504*clamp01(v))/512];}
const xy=(x0,x1,y0,y1)=>(v,n)=>[(v.x-x0)/(x1-x0),(v.y-y0)/(y1-y0)];
const cylindrical=(r,y0,y1)=>(v,n)=>[(.5+(Math.abs(n.x)>Math.abs(n.z)?v.z:v.x)/(2*r)),(v.y-y0)/(y1-y0)];
const spherical=(r)=>(v,n)=>[(.5+(Math.abs(n.x)>Math.abs(n.z)?v.z:v.x)/(2*r)),(.5+v.y/(2*r))];
function model(T,id,mats,mirror){
 const root=new T.Group(),batch=new Map(),nodes=new Map([['base',root]]);
 const points=arr=>arr.map(a=>new T.Vector3(...a));
 function section(name,pos=[0,0,0],motion){
  const n=new T.Group();n.name=name;n.position.set(...pos);root.add(n);nodes.set(name,n);
  if(motion){(root.userData.arsenalIdleMotion??=[]).push({name,...motion});}
  return n;
 }
 // Preserve authored normals and color facets while batching by material
 // and optional moving group; no extra shadow pass on mobile.
 function add(geometry,role,c,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1],s='base',variation=.11,tex=null){
  // Preserve original indexed primitives, transform each shared vertex
  // once, then concatenate their index lists. Avoid expensive deindex +
  // string-keyed mergeVertices on first selection of a mobile asset.
  const src=geometry;
  if(!src.attributes.normal)src.computeVertexNormals();
  const matrix=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale));
  const normalM=new T.Matrix3().getNormalMatrix(matrix),baseC=new T.Color(c);
  const p=src.attributes.position,n=src.attributes.normal,uv=src.attributes.uv;
  const tag=s+'/'+role;
  let b=batch.get(tag);if(!b)batch.set(tag,b={s,role,p:[],n:[],c:[],uv:[],indices:[]});
  const offset=b.p.length/3;
  const v=new T.Vector3(),nm=new T.Vector3();
  // Smooth low-amplitude patina on the metallic/fabric forms plus a
  // different facet tint per triangle on crystal. No per-frame work.
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix);nm.fromBufferAttribute(n,i).applyMatrix3(normalM).normalize();
   const facet=role==='glass'||role==='sourceCrystal'?.5+.5*Math.sin(Math.floor(i/3)*124.9898):.5+.27*Math.sin(v.y*45.9+v.x*31.5)+.19*Math.sin(v.z*61.4-v.y*12.9);
   const tint=role==='lumin'?1:(1-variation*facet);
   b.p.push(v.x,v.y,v.z);b.n.push(nm.x,nm.y,nm.z);b.c.push(baseC.r*tint,baseC.g*tint,baseC.b*tint);
   const x=Math.abs(nm.x),y=Math.abs(nm.y),z=Math.abs(nm.z);
   if(tex){const coords=tex.project?tex.project(v,nm,i):uv?[uv.getX(i),uv.getY(i)]:[.5,.5];b.uv.push(...(tex.book?bookUv(tex.tile,...coords):rectUv(tex.tile,...coords)));}
   else if(y>x&&y>z)b.uv.push(v.x*4.5,v.z*4.5);else if(x>z)b.uv.push(v.z*4.5,v.y*4.5);else b.uv.push(v.x*4.5,v.y*4.5);
  }
  const ix=src.index;if(ix){for(let k=0;k<ix.count;k++)b.indices.push(offset+ix.getX(k));}else for(let k=0;k<p.count;k++)b.indices.push(offset+k);
  geometry.dispose();
 }
 function gTri(verts,triangles,texcoords=null){const p=[],uv=[];for(const t of triangles)for(const i of t){p.push(...verts[i]);if(texcoords)uv.push(...texcoords[i]);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(texcoords)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;}
 function gSmooth(verts,triangles,texcoords=null){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setIndex(triangles.flat());
  if(texcoords)g.setAttribute('uv',new T.Float32BufferAttribute(texcoords.flat(),2));g.computeVertexNormals();return g;
 }
 function poly(pts,depth=.025,bevel=.004){
  const sh=new T.Shape();sh.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)sh.lineTo(...pts[i]);sh.closePath();
  return new T.ExtrudeGeometry(sh,{depth,steps:1,curveSegments:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.65,bevelSegments:2}).translate(0,0,-depth*.5);
 }
 function panel(pts,depth,bevel,c,role='alloy',pos=[0,0,0],rot=[0,0,0],s='base',tex=null){add(poly(pts,depth,bevel),role,c,pos,rot,[1,1,1],s,.09,tex);}
 function torus(r,t,c,pos,rot=[0,0,0],role='alloy',s='base',arc=INT,scale=[1,1,1],segments=32,radial=6){add(new T.TorusGeometry(r,t,radial,arc===INT?segments:Math.min(segments,24),arc),role,c,pos,rot,scale,s);}
 function sphere(r,c,pos,scale=[1,1,1],role='glass',s='base',detail=2,tex=null){add(new T.IcosahedronGeometry(r,detail),role,c,pos,[0,0,0],scale,s,role==='glass'?.29:.1,tex);}
 function facetSphere(r,c,s,detail=2,tex=null){
  // Fully faceted solid with actual triangular planar sections, allowing
  // a surface-bound fracture path to follow the mesh, not a sphere decal.
  const g=new T.IcosahedronGeometry(r,detail);const p=g.attributes.position,tri=[];
  const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<p.count;i+=3)tri.push([a.fromBufferAttribute(p,i).clone(),b.fromBufferAttribute(p,i+1).clone(),v.fromBufferAttribute(p,i+2).clone()]);
  g.computeVertexNormals();add(g,tex?'sourceCrystal':'glass',c,[0,0,0],[0,0,0],[1,1,1],s,tex?.variation??.23,tex);
  const ray=new T.Ray(new T.Vector3(),new T.Vector3()),hit=new T.Vector3();
  return xyz=>{
   ray.direction.set(...xyz).normalize();let best=Infinity;const out=new T.Vector3();
   for(const f of tri){const h=ray.intersectTriangle(f[0],f[1],f[2],false,hit);if(h&&h.lengthSq()<best){best=h.lengthSq();out.copy(h);}}
   if(!Number.isFinite(best))out.copy(ray.direction).multiplyScalar(r);
   return out.multiplyScalar(1.012).toArray();
  };
 }
 function surfaceLine(project,pts,r,c,s='base',role='lumin'){
  // Densely sampled short paths follow the actual crystal hull. Vary
  // each branch thickness via segment radius, never floating zigzags.
  const path=new T.CatmullRomCurve3(points(pts));const segments=Math.max(4,pts.length*2),pp=[];
  for(let j=0;j<=segments;j++)pp.push(project(path.getPoint(j/segments).toArray()));
  tube(pp,r,c,role,s,segments);
 }
 function cyl(r1,r2,h,y,c,role='alloy',rad=16,x=0,z=0,rot=[0,0,0],s='base'){add(new T.CylinderGeometry(r1,r2,h,rad,1),role,c,[x,y,z],rot,[1,1,1],s);}
 function ring(r,h,y,c=AU){loft([[y-h*.58,r*.92],[y-h*.47,r*.98],[y-h*.24,r],[y+h*.24,r],[y+h*.47,r*.98],[y+h*.58,r*.92]],c,'alloy','base',24);cyl(r*.93,r*.96,h*.12,y+h*.55,BRIGHT,'alloy',24);cyl(r*.96,r*.93,h*.12,y-h*.55,BRIGHT,'alloy',24);}
 function tube(arr,r,c,role='alloy',s='base',n=22){
  const path=new T.CatmullRomCurve3(points(arr));
  add(new T.TubeGeometry(path,n,r,6,false),role,c,[0,0,0],[0,0,0],[1,1,1],s);
 }
 function line(arr,r,c,role='alloy',s='base'){const a=new T.Vector3(...arr[0]),b=new T.Vector3(...arr[1]),v=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());const e=new T.Euler().setFromQuaternion(q);add(new T.CylinderGeometry(r,r,v.length(),6),role,c,a.add(b).multiplyScalar(.5).toArray(),[e.x,e.y,e.z],[1,1,1],s);}
 function pathRibbon(path,widths,depths,c,role='alloy',s='base',nSides=8,offsetZ=0,refine=3,irregular=false,tex=null){
  // Curved centerline is refined along the actual shape, not merely flat
  // subdivision. Vary radial width and profile depth independently.
  const centerline=new T.CatmullRomCurve3(points(path)),pts=[],ww=[],dd=[];
  for(let i=0;i<path.length-1;i++)for(let j=0;j<refine;j++){
   const t=j/refine;pts.push(centerline.getPoint((i+t)/(path.length-1)));
   ww.push(T.MathUtils.lerp(widths[i],widths[i+1],t));dd.push(T.MathUtils.lerp(depths[i],depths[i+1],t));
  }
  pts.push(new T.Vector3(...path.at(-1)));ww.push(widths.at(-1));dd.push(depths.at(-1));
  const verts=[],tri=[],uv=[],l=pts.length;
  for(let i=0;i<l;i++){
   const diff=pts[Math.min(l-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize(),u=new T.Vector3(-diff.y,diff.x,0);
   for(let j=0;j<nSides;j++){
    const jitter=irregular&&i>0&&i<l-1?Math.sin(i*17.49+j*11.47)*.12:0;const a=INT*j/nSides+jitter,pt=pts[i].clone().addScaledVector(u,Math.cos(a)*ww[i]*(1+jitter*.72));pt.z+=Math.sin(a)*dd[i]*(1-jitter*.9)+offsetZ;verts.push(pt.toArray());uv.push([.5+.5*Math.cos(a),i/(l-1)]);
   }
  }
  for(let i=0;i<l-1;i++)for(let j=0;j<nSides;j++){let k=(j+1)%nSides,a=i*nSides+j,b=i*nSides+k,d=(i+1)*nSides+j,e=(i+1)*nSides+k;if(irregular&&(i+j)%2===0)tri.push([a,b,e],[a,e,d]);else tri.push([a,b,d],[b,e,d]);}
  for(let j=1;j<nSides-1;j++){tri.push([0,j+1,j],[(l-1)*nSides,(l-1)*nSides+j,(l-1)*nSides+j+1]);}
  const faceted=role==='glass'||role==='sourceCrystal';add((faceted?gTri:gSmooth)(verts,tri,uv),role,c,[0,0,0],[0,0,0],[1,1,1],s,tex?.variation??(faceted?.24:.12),tex);
 }
 function loft(rings,c,role='alloy',s='base',seg=12,tex=null){
  const vertices=[],tri=[];
  for(let i=0;i<rings.length;i++){const [y,r,rz=r]=rings[i];for(let j=0;j<seg;j++){const a=INT*j/seg;vertices.push([Math.cos(a)*r,y,Math.sin(a)*rz]);}}
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const k=(j+1)%seg,a=i*seg+j,b=i*seg+k,d=(i+1)*seg+j,e=(i+1)*seg+k;tri.push([a,d,e],[a,e,b]);}
  for(let j=1;j<seg-1;j++){tri.push([0,j,j+1],[(rings.length-1)*seg,(rings.length-1)*seg+j+1,(rings.length-1)*seg+j]);}
  add((seg>=16&&role!=='sourceCrystal'&&role!=='glass'?gSmooth:gTri)(vertices,tri),role,c,[0,0,0],[0,0,0],[1,1,1],s,.09,tex);
 }
 function diamond(x,y,z,w,h,c,role='alloy',s='base'){panel([[0,h],[w,0],[0,-h],[-w,0]],.001,0,c,role,[x,y,z],[0,0,0],s);}
 function grip(y0,y1,{ceramic=false,wide=.047,faceted=false}={}){
  const gripTile=faceted?2:11;
  const shaped=id==='cinder-orrery';
  const rings=shaped?[[y0,.051],[y0+.025,.055],[y0+.080,.050],[0,.044],[y1-.03,.038],[y1,.036]]:
   [[y0,.039],[y0+.028,wide],[y1-.025,wide],[y1,.039]];
  loft(rings,0xffffff,'sourceStone','base',faceted?8:20,{tile:gripTile,project:cylindrical(shaped?.055:wide,y0,y1)});
  if(!faceted&&id==='null-canticle'){for(let i=1;i<=7;i++){const y=y0+(y1-y0)*i/8;cyl(wide*1.01,wide*1.01,.004,y,BLACK,'stone',16);}}
  if(shaped){ring(.054,.020,y0);ring(.040,.020,y1);}else for(const y of [y0,y1])ring(wide*1.18,.020,y);
 }
 function ferrule(y,width=.061){
  loft([[y-.045,width*.80],[y-.024,width],[y+.020,width],[y+.045,width*.86]],0xffffff,'sourceMetal','base',20,{tile:1,project:cylindrical(width,y-.045,y+.045)});
  ring(width*1.05,.014,y+.04);ring(width*1.05,.014,y-.04);
  for(let i=0;i<6;i++){const a=INT*i/6,rt=width*1.009;sphere(.004,AU,[Math.cos(a)*rt,y-.026,Math.sin(a)*rt],[1,.65,1],'alloy','base',0);}
 }
 function ornamentOnXY(x,y,z,w=.016,h=.032,c=AU,role='alloy',s='base'){
  const p=[[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z],[x,y+h,z]];tube(p,.0018,c,role,s,12);
 }
 if(id==='glass-choir'){
  root.name='Glass Choir';
  grip(-.16,.266,{faceted:true,wide:.045});
  ferrule(-.19,.052);ferrule(.319,.065);loft([[.255,.042],[.274,.055],[.292,.060]],BR,'alloy','base',20);
  loft([[-.29,.006],[-.276,.034],[-.253,.046],[-.227,.052]],BLACK,'stone');ring(.053,.012,-.231);
  loft([[.351,.056],[.378,.067],[.400,.079],[.425,.085]],BR,'alloy','base',20);ring(.076,.017,.396);
  const path=[[.018,.825,0],[-.062,.777,0],[-.119,.718,0],[-.151,.649,0],[-.151,.58,0],[-.11,.519,0],[-.052,.483,0],[.017,.468,0],[.09,.484,0],[.143,.524,0],[.165,.592,0],[.126,.663,0]];
  const wide=[.002,.020,.044,.057,.065,.068,.069,.068,.063,.052,.029,.002],deep=[.002,.020,.036,.052,.061,.063,.058,.059,.052,.042,.022,.002];
  pathRibbon(path,wide,deep,0xc2d3ce,'sourceCrystal','base',9,0,4,true,{tile:0,project:xy(-.22,.21,.41,.83),variation:.17});
  // Metallic cradle follows the underside and ascends the two horn bases.
  pathRibbon([[-.194,.679,0],[-.209,.58,0],[-.15,.488,0],[-.078,.43,0],[.013,.414,0],[.094,.441,0],[.177,.505,0],[.187,.591,0]],
    [.002,.017,.025,.025,.029,.024,.015,.002],[.003,.018,.029,.032,.038,.029,.016,.003],BR);
  for(const side of [-1,1]){
   const z=side*.068;
   const ribs=[
    [[-.139,.668,side*.015],[-.181,.608,z*.75],[-.133,.528,z],[-.066,.454,z*.6]],
    [[-.060,.577,side*.054],[-.109,.529,z],[-.089,.467,z*.8],[-.018,.424,side*.02]],
    [[.156,.603,side*.026],[.149,.535,z*.77],[.083,.475,z],[.026,.424,side*.018]]
   ];
   for(const r of ribs){pathRibbon(r,[.002,.027,.030,.016],[.002,.011,.016,.008],BR,'alloy','base',10,0,5);tube(r.map(([x,y,zz],i)=>[x+.006,y,zz+side*.010]),.0030,BRIGHT,'alloy','base',20);const [a,b,c,d]=r;ornamentOnXY(b[0],b[1]-.018,b[2]+side*.013,.006,.012,AU);}
   torus(.045,.008,BRIGHT,[0,.435,side*.071]);torus(.052,.004,BR,[0,.435,side*.064]);
   sphere(.038,0x80e0e1,[0,.435,side*.075],[1,1,.37],'glass','base',2);
   sphere(.013,0x9feee9,[-.007,.444,side*.09],[1,1,.13],'lumin','base',1);
  }
  // Small asymmetrical fracture glints, residing near the crystal faces
  // rather than detached particles (the actual crystal is solid geometry).
  for(const z of [-1,1]){
   const streaks=[[[ -.098,.724,z*.032],[-.133,.653,z*.044],[-.146,.614,z*.042]],
   [[-.124,.58,z*.060],[-.084,.55,z*.059],[-.051,.49,z*.055]],
   [[.020,.513,z*.055],[.063,.494,z*.054],[.105,.533,z*.043]]];
   for(const st of streaks)for(let i=1;i<st.length;i++)line([st[i-1],st[i]],.0016,0xaad9d3,'glass');
  }
 }else if(id==='cinder-orrery'){
  root.name='Cinder Orrery';grip(-.18,.095,{wide:.044});
  ring(.057,.018,-.188);loft([[-.268,.028],[-.252,.040],[-.227,.051],[-.203,.053]],0xffffff,'sourceStone','base',20,{tile:13,project:cylindrical(.054,-.268,-.203)});ring(.030,.012,-.267);loft([[-.29,.002],[-.276,.014],[-.266,.025]],AU,'alloy','base',16);
  loft([[.10,.041],[.14,.028],[.35,.027],[.39,.050]],0xffffff,'sourceStone','base',12,{tile:14,project:cylindrical(.032,.10,.39)});
  ring(.041,.020,.122);ring(.053,.020,.373);ring(.036,.012,.338);

  // Four rounded ivory chalice ribs open toward the orrery core.
  loft([[.383,.044],[.402,.058],[.425,.062],[.442,.052]],BR,'alloy','base',24);ring(.055,.013,.398);
  const petals=[[.029,.399,0],[.051,.423,0],[.067,.463,0],[.083,.497,0],[.114,.523,0]];
  for(let i=0;i<4;i++){const a=INT*i/4,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
   const petal=petals.map(p=>new T.Vector3(...p).applyQuaternion(q).toArray());
   // A lathed profile repeats in four directions on the support collar.
   const sh=new T.Shape();sh.moveTo(.028,.395);sh.bezierCurveTo(.052,.409,.076,.455,.113,.512);
   sh.quadraticCurveTo(.125,.532,.113,.537);sh.quadraticCurveTo(.061,.514,.042,.462);sh.quadraticCurveTo(.011,.421,.008,.405);sh.closePath();
   add(new T.ExtrudeGeometry(sh,{depth:.018,steps:1,curveSegments:12,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:3}).translate(0,0,-.009),'sourceStone',0xffffff,[0,0,0],[0,a,0],[1,1,1],'base',.09,{tile:5,project:cylindrical(.115,.395,.54)});
   tube(petal,.0032,AU,'alloy','base',20);
   sphere(.009,BRIGHT,petal.at(-1),[1,1,1],'alloy','base',0);
  }
  const center=[0,.666,0],rad=.138;
  section('orrery-sun-core',center,{axis:'y',speed:.32,phase:0,mode:'rotate',amplitude:0});
  const sunSurface=facetSphere(rad,0xffffff,'orrery-sun-core',3,{tile:3,project:spherical(rad),variation:.12});
  // Fine molten contour streams wrap around the solid orb. Their vertices
  // project onto the actual facets; narrow seams branch with decreasing width.
  for(let j=0;j<8;j++){
   const a=j*INT/8,cs=Math.cos(a),sn=Math.sin(a);
   const base=[[.01,.96,.12],[.21,.66,.63],[.54,.28,.61],[.44,-.22,.72],[.29,-.68,.62],[.02,-.96,.18]];
   const path=base.map(([x,y,z],k)=>[(x+Math.sin(j+k)*.11)*cs+z*sn,y,z*cs-(x+Math.sin(j+k)*.11)*sn]);
   surfaceLine(sunSurface,path,.0015+(j%3)*.0003,0xe96c19,'orrery-sun-core');
   const branch=[path[2],path[3].map((v,k)=>v+(k===1?.23:.09))];surfaceLine(sunSurface,branch,.0008,0xffb345,'orrery-sun-core');
  }
  for(const sign of [-1,1]){
   torus(.032,.0028,0xffbf41,[0,0,rad*sign],[0,0,0],'lumin','orrery-sun-core');
   sphere(.016,0xffdf7e,[0,0,sign*(rad+.002)],[1,1,.27],'lumin','orrery-sun-core',1);
   for(const a of [0,Math.PI*.5,Math.PI,Math.PI*1.5]){const r=.083,rr=.036;line([[Math.cos(a)*rr,Math.sin(a)*rr,sign*rad],[Math.cos(a)*r,Math.sin(a)*r,sign*rad*.88]],.0024,0xffb93b,'lumin','orrery-sun-core');}
  }
  const orbitR=[.164,.187,.207],orbitAngles=[[.15,.1,.02],[1.28,.22,.04],[.24,1.32,.08]];
  for(let i=0;i<3;i++){
   // Section pivot at the sphere center; each latitudinal ring is modeled
   // as a flat, beveled bronze band, not a torus tube or painted circle.
   const name='orrery-copper-orbit-'+i;
   section(name,center,{axis:i===0?'y':i===1?'x':'z',speed:[.18,-.13,.1][i],phase:i*.7,mode:'rotate',amplitude:0});
   const r=orbitR[i],rot=orbitAngles[i],w=.015,d=.013;
   const cross=[[r-w,-d*.7],[r-w+.003,-d],[r+w-.003,-d],[r+w,-d*.7],[r+w,d*.7],[r+w-.003,d],[r-w+.003,d],[r-w,d*.7]];
   for(let quarter=0;quarter<4;quarter++){
    const v=[],tri=[],uv=[],n=16;
    for(let j=0;j<=n;j++){const a=INT*(quarter+j/n)/4;for(const [rr,zz] of cross){v.push([Math.cos(a)*rr,Math.sin(a)*rr,zz]);uv.push([j/n,(rr-r+w)/(2*w)]);}}
    for(let j=0;j<n;j++)for(let k=0;k<8;k++){let a=j*8+k,b=j*8+(k+1)%8,cc=(j+1)*8+k,dd=(j+1)*8+(k+1)%8;tri.push([a,cc,b],[b,cc,dd]);}
    add(gTri(v,tri,uv),'sourceMetal',0xffffff,[0,0,0],rot,[1,1,1],name,.05,{tile:4});
   }
   for(const z of [-.011,.011])for(const sign of [-1,1]){const q1=new T.Quaternion().setFromEuler(new T.Euler(...rot));const pos=new T.Vector3(0,0,z).applyQuaternion(q1).toArray();torus(r+sign*.011,.0023,BRIGHT,pos,rot,'alloy',name,INT,[1,1,1],36,5);}
   const q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
   for(const ang of [Math.PI/2,Math.PI*1.5]){
    const radial=new T.Vector3(Math.cos(ang),Math.sin(ang),0).applyQuaternion(q),p=radial.clone().multiplyScalar(r+.014);
    const rr=i===1?.029:.014;
    const rQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),radial);
    const rrE=new T.Euler().setFromQuaternion(rQ),rotor=[rrE.x,rrE.y,rrE.z];
    add(new T.CylinderGeometry(rr,rr,.011,24,1), 'alloy', BR, p.toArray(), rotor,[1,1,1],name);
    const tQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),radial);const tE=new T.Euler().setFromQuaternion(tQ);
    const point=p.clone().addScaledVector(radial,.007);
    torus(rr*.78,.0025,BRIGHT,point.toArray(),[tE.x,tE.y,tE.z],'alloy',name,INT,[1,1,1],24,5);
    if(i===1){
     for(let j=0;j<9;j++){const a=INT*j/9,u=new T.Vector3(rr*.22*Math.cos(a),rr*.22*Math.sin(a),0).applyQuaternion(tQ).add(point),v=new T.Vector3(rr*.68*Math.cos(a),rr*.68*Math.sin(a),0).applyQuaternion(tQ).add(point);line([u.toArray(),v.toArray()],.0014,AU,'alloy',name);}
    }
   }
  }
 }else if(id==='null-canticle'){
  root.name='Null Canticle';
  // Two existing Survey profile hand constraints remain exactly accessible.
  grip(-.14,.406,{wide:.043});
  const shaft=[[ -.56,.006],[-.52,.032],[-.43,.041],[-.39,.05],[-.23,.045],[-.18,.041],[-.14,.040],[.40,.040],[.43,.045],[.70,.046],[.92,.045],[.99,.065]];
  loft(shaft,IVORY,'stone');
  // Recessed long ivory panels flanked by dark and gold decorative seams.
  for(const [lo,hi] of [[-.42,-.18],[.42,.88]]){
   for(let i=0;i<6;i++){const a=INT*i/6;
    const p=[[0,lo],[.020,lo+.04],[.020,hi-.045],[0,hi],[-.020,hi-.045],[-.020,lo+.04]];
    panel(p,.007,.002,0xffffff,'sourceStone',[Math.sin(a)*.041,0,Math.cos(a)*.041],[0,a,0],'base',{tile:7,project:cylindrical(.05,lo,hi)});
    panel([[0,lo+.03],[.004,lo+.08],[.004,hi-.06],[0,hi-.025],[-.003,hi-.06],[-.003,lo+.08]],.001,0,BRIGHT,'alloy',[Math.sin(a)*.047,0,Math.cos(a)*.047],[0,a,0]);
   }
  }
  for(const y of [-.42,-.19,.415,.88,.99])ring(.056,.018,y);
  ferrule(.94,.067);loft([[.975,.066],[1.00,.075],[1.028,.082]],BR,'alloy');
  // Trace both nested orthographic source-art prongs into genuine beveled
  // relief solids. The hooked arc, taper and ivory negative spaces follow
  // original artwork; no floating glyph geometry or shader billboard.
  const artScale=.574/242;
  for(const sign of [-1,1]){
   const artPoint=(x,y)=>[sign*(x-1128)*artScale,1.006+(334-y)*artScale];
   const silhouette=(draw)=>{
    const sh=new T.Shape(),M=(x,y)=>sh.moveTo(...artPoint(x,y)),B=(x1,y1,x2,y2,x3,y3)=>sh.bezierCurveTo(...artPoint(x1,y1),...artPoint(x2,y2),...artPoint(x3,y3));
    draw(M,B);sh.closePath();return sh;
   };
   const outer=silhouette((M,B)=>{
    M(1141,333);B(1149,306,1160,280,1173,267);B(1184,253,1194,251,1190,284);
    B(1212,250,1213,199,1198,168);B(1189,140,1168,112,1145,92);
    B(1170,121,1192,158,1197,193);B(1203,226,1198,246,1186,251);
    B(1171,253,1158,270,1149,293);B(1144,311,1140,326,1141,333);
   });
   const ivory=silhouette((M,B)=>{
    M(1159,331);B(1142,312,1144,286,1156,263);B(1162,251,1185,238,1185,213);
    B(1181,190,1161,173,1145,151);B(1144,168,1144,177,1145,185);
    B(1156,191,1176,206,1170,218);B(1167,225,1159,219,1155,222);
    B(1160,235,1150,244,1144,259);B(1135,279,1133,310,1146,331);B(1150,333,1156,333,1159,331);
   });
   const proj=(which)=>(v,n)=>{
    const x=Math.abs(v.x)/artScale+1128,y=334-(v.y-1.006)/artScale;
    const u=which?Math.max(.004,Math.min(.996,(x-1137)/52)):Math.max(.004,Math.min(.996,(x-1138)/72));
    const vv=which?(335-y)/185:(335-y)/245;
    return [which?.5+.5*u:.5*u,vv];
   };
   for(const [shape,role,which,depth] of [[outer,'sourceMetal',0,.038],[ivory,'sourceStone',1,.044]]){
    add(new T.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:22,bevelEnabled:true,bevelSize:.004,bevelThickness:.006,bevelSegments:3}).translate(0,0,-depth*.5),
     role,0xffffff,[0,0,0],[0,0,0],[1,1,1],'base',.04,{tile:15,project:proj(which)});
   }
   // Restrained real gold rim follows the dark crescent's outer contour.
   // Inner ivory incantation/rune detail is the matching artwork projection.
   for(const face of [-1,1]){
    const gold=[[1145,93],[1164,114],[1182,138],[1198,172],[1206,207],[1205,238],[1199,261],[1192,276]].map(([x,y])=>[...artPoint(x,y),face*.022]);
    tube(gold,.0018,BRIGHT,'alloy','base',36);
   }
  }
  loft([[1.02,.053],[1.067,.038],[1.096,.020],[1.119,.012],[1.134,.025],[1.144,.018],[1.158,.007],[1.169,.005]],BR,'alloy','base',20);ring(.043,.015,1.065);ring(.022,.009,1.134);
  loft([[1.358,.006],[1.371,.014],[1.383,.023],[1.396,.019],[1.409,.009],[1.437,.006],[1.449,.022],[1.461,.017],[1.485,.006],[1.513,.003],[1.528,.002]],BR,'alloy','base',20);for(const y of [1.383,1.449,1.485])ring(.019,.009,y,BRIGHT);
  section('null-suspended-crystal',[0,1.263,0],{axis:'y',speed:.22,phase:0,mode:'rotate',amplitude:0});
  // Source crystal is a compact hexagonal prism with tapered ends, rather
  // than an overlong generic gem. Real facets catch scene lights separately.
  const cr=[[-.096,.002],[-.056,.036],[.049,.036],[.096,.002]];
  loft(cr,0xffffff,'sourceCrystal','null-suspended-crystal',6,{tile:6,project:cylindrical(.036,-.096,.096)});

 }else if(id==='sable-codex'){
  root.name='Sable Codex';root.userData.arcanaHover=true;
  // A spellbook floats before the palm: no added handle in the source
  // concept. The invisible gameplay grip still drives its transform.
  // Cover boards, eight bowed page layers on each side, raised curved
  // spine-band ornaments and orange incantation linework.
  const w=.315,h=.188,bz=.074;
  function pageSurface(sign,layer,cover=false,s='base'){
   const width=w-(cover?0:.022)-Math.max(0,layer)*.0060+(cover?0:Math.sin(layer*2.14+sign)*.0025),ht=h-(cover?0:.016)-Math.max(0,layer)*.0015+(cover?0:Math.sin(layer*1.7-sign)*.0018);
   const thickness=cover?.024:.0040,base=bz+(cover?-.016:.005+layer*.002);
   const n=16,m=4,vs=[],tri=[],frontTri=[],uv=[];
   // Moving outward from the central spine, leaves fan apart in depth,
   // the outer corners naturally sweep upward. Each page has genuine
   // thickness, a curved surface and independently sculpted boundaries.
   const pos=(t,u,zOff=0)=>{
    const rise=(cover?.018:.036+layer*.0048)*t*t-.012*Math.sin(Math.PI*t)+(cover?0:.003*Math.sin(layer*2.27+sign)*t);
    const y=rise+u*ht*(1-.035*Math.sin(Math.PI*t));
    const bow=.019*Math.sin(Math.PI*t)+t*(.031+Math.max(0,layer)*.017);
    const cross=.009*(u*u)*Math.sin(Math.PI*t)+.003*u*Math.sin(t*Math.PI);
    return [sign*(.012+width*t),y,base+bow+cross+zOff];
   };
   for(let side=0;side<2;side++)for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){vs.push(pos(i/n,-1+2*j/m,side?thickness:0));uv.push([i/n,j/m]);}
   const count=(n+1)*(m+1),at=(side,i,j)=>side*count+i*(m+1)+j;
   const face=(a,b,c,reverse=false,dst=tri)=>dst.push((reverse!==(sign<0))?[a,c,b]:[a,b,c]);
   for(let side=0;side<2;side++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=at(side,i,j),b=at(side,i+1,j),c=at(side,i,j+1),d=at(side,i+1,j+1);const target=layer===6&&side===1?frontTri:tri;face(a,b,c,side===0,target);face(c,b,d,side===0,target);
   }
   for(let i=0;i<n;i++)for(const j of [0,m]){
    const a=at(0,i,j),b=at(0,i+1,j),c=at(1,i,j),d=at(1,i+1,j);face(a,b,c,j===m);face(c,b,d,j===m);
   }
   for(let j=0;j<m;j++)for(const i of [0,n]){
    const a=at(0,i,j),b=at(0,i,j+1),c=at(1,i,j),d=at(1,i,j+1);face(a,b,c,i===0);face(c,b,d,i===0);
   }
   add(gTri(vs,tri,uv),cover?'sourceStone':'stone',cover?0xffffff:0x312a22,[0,0,0],[0,0,0],[1,1,1],s,.12,cover?{tile:12}:null);
   if(frontTri.length)add(gTri(vs,frontTri,uv),'sourcePage',0xffffff,[0,0,0],[0,0,0],[1,1,1],s,.016,{tile:sign<0?0:1,book:true});
   // Raised copper line along the page outlines, with subdued dark faces.
   for(const v of [-1,1]){
    const pp=[];for(let i=0;i<=n;i++)pp.push(pos(i/n,v,thickness+.0005));
    tube(pp,cover?.0045:.0017,cover?AU:0xb97531,'alloy',s,16);
   }
   const endPts=[];for(let j=0;j<=m;j++)endPts.push(pos(1,-1+2*j/m,thickness*.7));
   tube(endPts,cover?.005:.0027,cover?AU:0xc26423,cover?'alloy':'alloy',s,8);
   if(cover){
    for(const v of [-1,1]){
     const [x,y,z]=pos(1,v,thickness);
     panel([[0,0],[-sign*.043,0],[-sign*.043,-Math.sign(v)*.012],[-sign*.012,-Math.sign(v)*.012],[-sign*.012,-Math.sign(v)*.045],[0,-Math.sign(v)*.045]],.011,.0025,BRIGHT,'alloy',[x,y,z],[0,0,0],s);
    }
    // Brass embossed circular sigils behind each cover, not visible
    // in the front orthographic view but inspectable in hand.
    const emblem=pos(.6,0,-.003);
    torus(.047,.0025,BR,emblem,[0,0,0],'alloy',s,INT,[.9,1,1],24,5);
    ornamentOnXY(emblem[0],emblem[1],emblem[2]-.003,.028,.054,AU,'alloy',s);
   }
   // Front glyphs come from the exact source page designs, rather than
   // generic procedural text. Rear/inner page geometry remains authored.
  }
  for(const sign of [-1,1]){pageSurface(sign,-1,true);for(let i=0;i<=6;i++){pageSurface(sign,i);}}
  cyl(.031,.031,.391,0,BLACK,'stone',20,0,.096);
  for(const y of [-.17,-.06,.065,.17])cyl(.040,.040,.021,y,AU,'alloy',24,0,.103);
  for(const sign of [-1,1]){
   pathRibbon([[0,.169,.135],[sign*.026,.217,.139],[sign*.073,.225,.111],[sign*.129,.178,.095]],[.017,.022,.021,.003],[.012,.018,.017,.004],AU);
   pathRibbon([[0,-.15,.145],[sign*.041,-.196,.179],[sign*.087,-.207,.194],[sign*.153,-.18,.190],[sign*.185,-.128,.186]],[.021,.026,.024,.019,.004],[.020,.025,.021,.016,.004],AU);
  }
  section('codex-bookmark',[0,-.199,.15],{axis:'y',speed:2,phase:0,mode:'float',amplitude:.008});
  panel([[-.024,0],[.024,0],[.017,-.056],[0,-.097],[-.017,-.056]],.006,.001,0x85422a,'stone',[0,0,0],[0,0,0],'codex-bookmark');
  ornamentOnXY(0,-.045,.005,.012,.028,AMBER,'lumin','codex-bookmark');
 }else if(id==='thunder-reliquary'){
  root.name='Thunder Reliquary';const r=mirror?.113:.165,center=[0,r+.19,.078];
  // These are hovering magical equipment, not hand-held globes. The
  // existing play rig still anchors them to the palm but there is no
  // unpictured handle extending beneath the art-identical form.
  root.userData.arcanaHover=true;
  section('reliquary-orb',center,{axis:'y',speed:.24,phase:mirror?1.2:0,mode:'float',amplitude:.009});
  const orbSurface=facetSphere(r,0xffffff,'reliquary-orb',2,{tile:8,project:spherical(r),variation:.16});
  const front=r*.966;
  torus(r*.285,r*.054,AU,[0,0,front],[0,0,0],'alloy','reliquary-orb',INT,[1,1,1],40,7);
  torus(r*.346,r*.013,BRIGHT,[0,0,front-r*.018],[0,0,0],'alloy','reliquary-orb');
  torus(r*.244,r*.016,BR,[0,0,front+r*.022],[0,0,0],'alloy','reliquary-orb');
  sphere(r*.238,0xffffff,[0,0,front],[1,1,.30],'sourceCrystal','reliquary-orb',2,{tile:10,project:xy(-r*.238,r*.238,-r*.238,r*.238)});
  sphere(r*.090,0x6bdaee,[0,0,r*1.045],[1,1,.23],'lumin','reliquary-orb',1);
  // Three thick beveled bronze plates conform to the orb like curved
  // bands in the concept reference. Width is independent of thickness.
  for(let i=0;i<3;i++){
   const a=Math.PI*.5+i*INT/3,rows=22,verts=[],faces=[],uv=[];
   function band(t,edge=0,R=1.023){
    const theta=.292+t*(Math.PI-.575);
    const w=(.087+.034*Math.cos(t*INT)+.032*Math.cos((t-.5)*Math.PI))/(Math.max(.29,Math.sin(theta)));
    const phi=a+edge*w;
    return [Math.cos(phi)*Math.sin(theta)*r*R,Math.sin(phi)*Math.sin(theta)*r*R,Math.cos(theta)*r*R];
   }
   for(let j=0;j<=rows;j++)for(const [edge,R] of [[-1,1.002],[-.90,1.039],[.90,1.039],[1,1.002]]){verts.push(band(j/rows,edge,R));uv.push([j/rows,(edge+1)*.5]);}
   // outward winding corrected empirically with spherical surface normal
   const tri=(a,b,c)=>{
    const v=new T.Vector3(...verts[a]),n=new T.Vector3(...verts[b]).sub(v).cross(new T.Vector3(...verts[c]).sub(v));
    faces.push(n.dot(v)>0?[a,b,c]:[a,c,b]);
   };
   for(let j=0;j<rows;j++)for(let k=0;k<3;k++){const a=j*4+k,b=a+1,c=a+4,d=b+4;tri(a,b,c);tri(b,d,c);}
   add(gTri(verts,faces,uv),'sourceMetal',0xffffff,[0,0,0],[0,0,0],[1,1,1],'reliquary-orb',.06,{tile:9});
   // Raised gilded border follows the sculpted curvature along both sides.
   for(const edge of [-.83,.83]){
    const pts=Array.from({length:13},(_,j)=>band(j/12,edge,1.045));
    tube(pts,r*.014,BRIGHT,'alloy','reliquary-orb',24);
   }
   const stud=band(.54,0,1.027);
   sphere(r*.128,AU,stud,[1,1,1],'alloy','reliquary-orb',1);
   const dir=new T.Vector3(...stud).normalize();
   sphere(r*.103,0xe3d7b7,new T.Vector3(...stud).addScaledVector(dir,r*.058).toArray(),[1,1,1],'stone','reliquary-orb',2);
   // Narrow engraved ornaments run through the middle of the bronze band.
   for(const t of [.20,.36,.70,.84]){
    const pts=[band(t-.033,0,1.048),band(t,-.35,1.048),band(t+.033,0,1.048),band(t,.35,1.048),band(t-.033,0,1.048)];
    tube(pts,r*.0038,BRIGHT,'alloy','reliquary-orb',8);
   }
  }
  // Equatorial bronze rim brings depth to side profile. It is a narrow
  // band with a dark center and fine raised gold edge, not wireframe.
  torus(r*.989,r*.026,BR,[0,0,0],[0,0,0],'alloy','reliquary-orb',INT,[1,1,1],48,8);
  for(const z of [-r*.021,r*.021])torus(r*.997,r*.011,BRIGHT,[0,0,z],[0,0,0],'alloy','reliquary-orb',INT,[1,1,1],44,5);
  torus(r*.24,r*.026,AU,[0,0,-r*.963],[0,0,0],'alloy','reliquary-orb');
  sphere(r*.19,BR,[0,0,-r*.964],[1,1,.32],'alloy','reliquary-orb',1);
  // Fractures are asymmetrical branches with progressively narrower
  // twigs. Both faces use surface projection to the actual folded hull.
  for(const zsign of [-1,1])for(let j=0;j<7;j++){
   const a=j*INT/7+.17,base=mirror?.27:.31;
   const angles=[a,a+.075*Math.sin(j+1),a-.11*Math.cos(j),a+.15*Math.sin(j+2),a-.09];
   const rs=[base,.45,.65,.78,.95],path=rs.map((rho,k)=>[Math.cos(angles[k])*rho,Math.sin(angles[k])*rho,zsign*Math.sqrt(1-rho*rho)]);
   surfaceLine(orbSurface,path,r*.010,0x4acbdf,'reliquary-orb');
   for(const k of [1,2]){
    const aa=angles[k]+((j+k)%2?1:-1)*.22,rr=Math.min(.96,rs[k]+.14),b=[Math.cos(aa)*rr,Math.sin(aa)*rr,zsign*Math.sqrt(1-rr*rr)];
    const aa2=aa+((j+k)%2?1:-1)*.11,rr2=Math.min(.98,rr+.10),c=[Math.cos(aa2)*rr2,Math.sin(aa2)*rr2,zsign*Math.sqrt(1-rr2*rr2)];
    surfaceLine(orbSurface,[path[k],b,c],r*.0047,0x338bae,'reliquary-orb');
   }
  }
 } else throw new RangeError('Unknown Arcana prop '+id);
 for(const b of batch.values()){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
  g.setIndex(b.indices);g.computeBoundingBox();g.computeBoundingSphere();
  const m=new T.Mesh(g,mats[b.role]);m.name=b.s+'-'+b.role;m.receiveShadow=b.role!=='lumin';m.castShadow=false;
  nodes.get(b.s).add(m);
 }
 if(id==='sable-codex'){const hover=new T.Group();hover.name='codex-levitation';hover.position.z=.115;for(const ch of [...root.children])hover.add(ch);root.add(hover);}
 root.userData.arcanaConcept=id;
 root.userData.armamentId=id;
 if(mirror)root.scale.x=-1;
 return root;
}
export const ARCANA_PROP_IDS=Object.freeze(['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary']);
function getCache(T,id){
 let c=templates.get(T);if(!c){c={mats:materials(T),byId:new Map(),pending:new Map(),primeStats:new Map()};templates.set(T,c);}
 preparePhotoMaterials(T,c.mats,id);return c;
}
export function createArcanaProp(T,id,{mirror=false}={}){
 if(!ARCANA_PROP_IDS.includes(id))throw RangeError('Unknown Arcana prop '+id);
 const c=getCache(T,id),key=id+'|'+mirror;
 if(!c.byId.has(key))c.byId.set(key,model(T,id,c.mats,mirror));
 return c.byId.get(key).clone(true);
}
// Bake format: one gzip-compressed immutable geometry packet per focus.
// No JavaScript executable payload, exact 32-bit source attributes and
// named motion nodes. The authoring functions above remain deterministic
// as a tested offline/missing-file fallback.
export const ARCANA_BAKE_REVISION='r3c';
const BAKE_MAGIC='IARCAV01',BAKE_LIMIT=12*1024*1024;
function decodeBake(T,id,raw,mats){
 const buf=raw instanceof ArrayBuffer?raw:raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
 if(buf.byteLength<16||buf.byteLength>BAKE_LIMIT)throw Error('Arcana geometry packet size');
 const bytes=new Uint8Array(buf),dv=new DataView(buf),dec=new TextDecoder();
 if(dec.decode(bytes.subarray(0,8))!==BAKE_MAGIC)throw Error('Arcana geometry packet header');
 const headLen=dv.getUint32(8,true),dataStart=(12+headLen+3)&~3;
 if(!headLen||dataStart>buf.byteLength)throw Error('Arcana geometry packet header length');
 const head=JSON.parse(dec.decode(bytes.subarray(12,12+headLen)));
 if(head.schema!==1||head.revision!==ARCANA_BAKE_REVISION||head.id!==id||!Array.isArray(head.templates)||head.templates.length!==(id==='thunder-reliquary'?2:1))throw Error('Arcana geometry packet identity');
 const types={f32:Float32Array,u16:Uint16Array,u32:Uint32Array};
 function typed(spec,item,possible){
  if(!spec||spec.itemSize!==item||!possible.includes(spec.type)||!Number.isInteger(spec.offset)||!Number.isInteger(spec.length)||spec.length<1||spec.offset<0)throw Error('Arcana buffer metadata');
  const C=types[spec.type],offset=dataStart+spec.offset,byteLength=spec.length*C.BYTES_PER_ELEMENT;
  if(offset%C.BYTES_PER_ELEMENT||offset+byteLength>buf.byteLength||byteLength>BAKE_LIMIT)throw Error('Arcana buffer bounds');
  return new C(buf,offset,spec.length);
 }
 function node(n){
  let o;
  if(n.mesh){
   const m=n.mesh,geo=new T.BufferGeometry(),material=mats[m.role];
   if(!material||!m.attrs)throw Error('Arcana material role');
   let count=0;for(const [name,size] of [['position',3],['normal',3],['color',3],['uv',2]]){
    const a=typed(m.attrs[name],size,['f32']);if(a.length%size||!a.every(Number.isFinite))throw Error('Arcana geometry attribute');
    if(name==='position')count=a.length/size;else if(a.length/size!==count)throw Error('Arcana geometry attributes mismatch');
    geo.setAttribute(name,new T.BufferAttribute(a,size));
   }
   const idx=typed(m.index,1,['u16','u32']);if(idx.length%3||!idx.every(v=>v<count))throw Error('Arcana geometry index');
   geo.setIndex(new T.BufferAttribute(idx,1));
   if(m.bounds?.min?.length!==3||m.bounds.max?.length!==3||!m.bounds.min.every(Number.isFinite)||!m.bounds.max.every(Number.isFinite)||m.bounds.min.some((v,i)=>v>m.bounds.max[i]))throw Error("Arcana bounds invalid");
   geo.boundingBox=new T.Box3(new T.Vector3(...m.bounds.min),new T.Vector3(...m.bounds.max));
   if(m.sphere?.center?.length!==3||!m.sphere.center.every(Number.isFinite)||!Number.isFinite(m.sphere.radius)||m.sphere.radius<0)throw Error("Arcana sphere invalid");
   geo.boundingSphere=new T.Sphere(new T.Vector3(...m.sphere.center),m.sphere.radius);
   o=new T.Mesh(geo,material);o.receiveShadow=!!m.receiveShadow;o.castShadow=!!m.castShadow;
  }else o=new T.Group();
  if(typeof n.name!=='string'||!Array.isArray(n.position)||n.position.length!==3||!Array.isArray(n.quaternion)||n.quaternion.length!==4||!Array.isArray(n.scale)||n.scale.length!==3||![...n.position,...n.quaternion,...n.scale].every(Number.isFinite))throw Error('Arcana node transform');
  o.name=n.name;o.position.fromArray(n.position);o.quaternion.fromArray(n.quaternion);o.scale.fromArray(n.scale);o.visible=n.visible!==false;o.userData=n.userData??{};
  if(!Array.isArray(n.children))throw Error('Arcana node children');for(const ch of n.children)o.add(node(ch));return o;
 }
 const rows=[];
 for(const entry of head.templates){
  if(entry.mirror!==false&&entry.mirror!==true)throw Error('Arcana mirror state');
  const root=node(entry.tree);if(root.userData.arcanaConcept!==id)throw Error('Arcana root identity');
  rows.push({mirror:entry.mirror,root});
 }
 if(rows[0].mirror!==false||rows.length===2&&!rows[1].mirror)throw Error('Arcana mirror order');
 return rows;
}
// Exposed for reproducible offline byte-parity QA. Returns only exact
// matching authored templates, never mutates an already-equipped instance.
export function hydrateArcanaGeometry(T,id,raw){
 if(!ARCANA_PROP_IDS.includes(id))throw RangeError('Unknown Arcana prop '+id);
 const c=getCache(T,id),rows=decodeBake(T,id,raw,c.mats);
 for(const row of rows){const key=id+'|'+row.mirror;if(!c.byId.has(key))c.byId.set(key,row.root);}
 return rows.length;
}
export function arcanaPrimeStatus(T,id){return templates.get(T)?.primeStats.get(id)??null;}
export async function primeArcana(T,id){
 if(!ARCANA_PROP_IDS.includes(id))return true;
 const c=getCache(T,id),done=()=>c.byId.has(id+'|false')&&(id!=='thunder-reliquary'||c.byId.has(id+'|true'));
 if(done())return true;
 if(c.pending.has(id))return c.pending.get(id);
 // Node tests and older browsers retain the original sync authoring path.
 if(typeof document==='undefined'||typeof fetch==='undefined'||typeof DecompressionStream==='undefined')return false;
 const begin=performance.now();
 const action=(async()=>{
  const abort=typeof AbortController!=='undefined'?new AbortController():null;
  const timeout=abort?setTimeout(()=>abort.abort(),15000):null;
  async function bounded(stream,label){
   const reader=stream.getReader();let total=0,parts=[];
   try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;
     if(total>BAKE_LIMIT){await reader.cancel('Arcana geometry exceeds bound');throw Error(label+' Arcana geometry exceeds bound');}parts.push(value);}
    const all=new Uint8Array(total);let at=0;for(const p of parts){all.set(p,at);at+=p.byteLength;}return all.buffer;
   }finally{reader.releaseLock();}
  }
  try{
   const r=await fetch(new URL('./arsenal-models/arcana/'+id+'.'+ARCANA_BAKE_REVISION+'.arcana',import.meta.url),{credentials:'same-origin',signal:abort?.signal});
   if(!r.ok)throw Error('Missing Arcana geometry '+r.status);
   const contentLength=Number(r.headers.get('content-length'));
   if(Number.isFinite(contentLength)&&contentLength>BAKE_LIMIT)throw Error('Arcana compressed geometry size');
   let bytes=r.body?await bounded(r.body,'Compressed'):await r.arrayBuffer();const packedBytes=bytes.byteLength;
   if(packedBytes<=0||packedBytes>BAKE_LIMIT)throw Error('Arcana compressed geometry size');
   const magic=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
   if(magic[0]===31&&magic[1]===139)bytes=await bounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),'Expanded');
   hydrateArcanaGeometry(T,id,bytes);
   c.primeStats.set(id,{source:'baked',packedBytes,rawBytes:bytes.byteLength,elapsedMs:performance.now()-begin});
   return done();
  }catch(e){
   c.primeStats.set(id,{source:'authoring-fallback',reason:String(e?.message??e).slice(0,100),elapsedMs:performance.now()-begin});return false;
  }finally{if(timeout!==null)clearTimeout(timeout);c.pending.delete(id);}
 })();
 c.pending.set(id,action);return action;
}
