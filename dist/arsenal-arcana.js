// Original magical art props for Iron Arena, modeled after the generated
// Arcana reference sheets. Game-scene units/tints, not physical specs.
import {mergeVertices} from './vendor/addons/utils/BufferGeometryUtils.js';
const templates=new WeakMap();
const AU=0xc9a26b,BR=0x70513a,BRIGHT=0xeac387,DARK=0x24252b,BLACK=0x161822,IVORY=0xcab994;
const CYAN=0x65d7ec,AMBER=0xff9b25,PURPLE=0xb67df9,COBALT=0x1c357c;
const INT=Math.PI*2;
function grain(T){
 const N=192,data=new Uint8Array(N*N*4),bump=new Uint8Array(N*N*4);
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
function mineral(T){
 // Authored periodic cellular micro-fracture and coarse cloud bands.
 // One pair of tiny shared 256px textures across all five Arcana, avoiding
 // separate large concept-art images or transparency render targets.
 const N=256,buf=new Uint8Array(N*N*4),rough=new Uint8Array(N*N*4);
 const hash=(x,y)=>{let h=Math.imul(x+91,42553)^Math.imul(y+171,96893);h=Math.imul(h^(h>>>13),0x5bd1e995);return ((h^(h>>>16))>>>0)/4294967295;};
 const lerp=(a,b,t)=>a+(b-a)*t,wrap=(i,n)=>(i%n+n)%n;
 function noise(x,y,n){
  const u=x*n,v=y*n,a=Math.floor(u),b=Math.floor(v);
  const sx=(u-a)**2*(3-2*(u-a)),sy=(v-b)**2*(3-2*(v-b));
  return lerp(lerp(hash(wrap(a,n),wrap(b,n)),hash(wrap(a+1,n),wrap(b,n)),sx),lerp(hash(wrap(a,n),wrap(b+1,n)),hash(wrap(a+1,n),wrap(b+1,n)),sx),sy);
 }
 function cells(x,y,n){const u=x*n,v=y*n,a=Math.floor(u),b=Math.floor(v);let near=Infinity,second=Infinity;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const nx=a+i,ny=b+j,cx=nx+.18+.64*hash(wrap(nx,n),wrap(ny,n)),cy=ny+.18+.64*hash(wrap(nx,n)+31,wrap(ny,n)+71);
   const d=Math.hypot(u-cx,v-cy);if(d<near){second=near;near=d;}else if(d<second)second=d;
  }return Math.max(0,second-near);
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,i=(y*N+x)*4;
  const warpX=(noise(u,v,5)-.5)*.055,warpY=(noise(v,u,7)-.5)*.055;
  const e=cells(u+warpX,v+warpY,9),fracture=Math.exp(-e*e*2500);
  const cloud=.55*noise(u,v,4)+.28*noise(u,v,12)+.11*noise(u,v,24)+.06*hash(x,y);
  const val=Math.round(Math.min(255,154+cloud*82+fracture*44));
  const roughness=Math.round(135+cloud*56+fracture*48);
  buf.set([val,val,val,255],i);rough.set([roughness,roughness,roughness,255],i);
 }
 function tex(arr,space=false){const t=new T.DataTexture(arr,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;if(space)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;}
 return {map:tex(buf,true),roughnessMap:tex(rough)};
}
function materials(T){
 const g=grain(T),m=mineral(T);
 return {
  alloy:new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:.74,roughness:.35,...g,bumpScale:.010,envMapIntensity:1.15}),
  stone:new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:.13,roughness:.63,...g,bumpScale:.006}),
  glass:new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,...m,metalness:.10,roughness:.46,clearcoat:.43,clearcoatRoughness:.31,ior:1.46,envMapIntensity:1.4,emissive:0x14161a,emissiveIntensity:.14}),
  lumin:new T.MeshBasicMaterial({vertexColors:true,color:0xffffff,toneMapped:false}),
 };
}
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
 function add(geometry,role,c,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1],s='base',variation=.11){
  const src=geometry.index?geometry.toNonIndexed():geometry;
  if(!src.attributes.normal)src.computeVertexNormals();
  const matrix=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...scale));
  const normalM=new T.Matrix3().getNormalMatrix(matrix),baseC=new T.Color(c);
  const p=src.attributes.position,n=src.attributes.normal;
  const tag=s+'/'+role;
  let b=batch.get(tag);if(!b)batch.set(tag,b={s,role,p:[],n:[],c:[],uv:[]});
  const v=new T.Vector3(),nm=new T.Vector3();
  // Smooth low-amplitude patina on the metallic/fabric forms plus a
  // different facet tint per triangle on crystal. No per-frame work.
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix);nm.fromBufferAttribute(n,i).applyMatrix3(normalM).normalize();
   const facet=role==='glass'?.5+.5*Math.sin(Math.floor(i/3)*124.9898):.5+.27*Math.sin(v.y*45.9+v.x*31.5)+.19*Math.sin(v.z*61.4-v.y*12.9);
   const tint=role==='lumin'?1:(1-variation*facet);
   b.p.push(v.x,v.y,v.z);b.n.push(nm.x,nm.y,nm.z);b.c.push(baseC.r*tint,baseC.g*tint,baseC.b*tint);
   const x=Math.abs(nm.x),y=Math.abs(nm.y),z=Math.abs(nm.z);
   if(y>x&&y>z)b.uv.push(v.x*4.5,v.z*4.5);else if(x>z)b.uv.push(v.z*4.5,v.y*4.5);else b.uv.push(v.x*4.5,v.y*4.5);
  }
  if(src!==geometry)src.dispose();geometry.dispose();
 }
 function gTri(verts,triangles){const p=[];for(const t of triangles)for(const i of t)p.push(...verts[i]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;}
 function poly(pts,depth=.025,bevel=.004){
  const sh=new T.Shape();sh.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)sh.lineTo(...pts[i]);sh.closePath();
  return new T.ExtrudeGeometry(sh,{depth,steps:1,curveSegments:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.65,bevelSegments:2}).translate(0,0,-depth*.5);
 }
 function panel(pts,depth,bevel,c,role='alloy',pos=[0,0,0],rot=[0,0,0],s='base'){add(poly(pts,depth,bevel),role,c,pos,rot,[1,1,1],s);}
 function torus(r,t,c,pos,rot=[0,0,0],role='alloy',s='base',arc=INT,scale=[1,1,1],segments=32,radial=6){add(new T.TorusGeometry(r,t,radial,arc===INT?segments:Math.min(segments,24),arc),role,c,pos,rot,scale,s);}
 function sphere(r,c,pos,scale=[1,1,1],role='glass',s='base',detail=2){add(new T.IcosahedronGeometry(r,detail),role,c,pos,[0,0,0],scale,s,role==='glass'?.29:.1);}
 function facetSphere(r,c,s,detail=2){
  // Fully faceted solid with actual triangular planar sections, allowing
  // a surface-bound fracture path to follow the mesh, not a sphere decal.
  const g=new T.IcosahedronGeometry(r,detail);const p=g.attributes.position,tri=[];
  const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<p.count;i+=3)tri.push([a.fromBufferAttribute(p,i).clone(),b.fromBufferAttribute(p,i+1).clone(),v.fromBufferAttribute(p,i+2).clone()]);
  g.computeVertexNormals();add(g,'glass',c,[0,0,0],[0,0,0],[1,1,1],s,.34);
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
 function pathRibbon(path,widths,depths,c,role='alloy',s='base',nSides=8,offsetZ=0,refine=3,irregular=false){
  // Curved centerline is refined along the actual shape, not merely flat
  // subdivision. Vary radial width and profile depth independently.
  const centerline=new T.CatmullRomCurve3(points(path)),pts=[],ww=[],dd=[];
  for(let i=0;i<path.length-1;i++)for(let j=0;j<refine;j++){
   const t=j/refine;pts.push(centerline.getPoint((i+t)/(path.length-1)));
   ww.push(T.MathUtils.lerp(widths[i],widths[i+1],t));dd.push(T.MathUtils.lerp(depths[i],depths[i+1],t));
  }
  pts.push(new T.Vector3(...path.at(-1)));ww.push(widths.at(-1));dd.push(depths.at(-1));
  const verts=[],tri=[],l=pts.length;
  for(let i=0;i<l;i++){
   const diff=pts[Math.min(l-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize(),u=new T.Vector3(-diff.y,diff.x,0);
   for(let j=0;j<nSides;j++){
    const jitter=irregular&&i>0&&i<l-1?Math.sin(i*17.49+j*11.47)*.12:0;const a=INT*j/nSides+jitter,pt=pts[i].clone().addScaledVector(u,Math.cos(a)*ww[i]*(1+jitter*.72));pt.z+=Math.sin(a)*dd[i]*(1-jitter*.9)+offsetZ;verts.push(pt.toArray());
   }
  }
  for(let i=0;i<l-1;i++)for(let j=0;j<nSides;j++){let k=(j+1)%nSides,a=i*nSides+j,b=i*nSides+k,d=(i+1)*nSides+j,e=(i+1)*nSides+k;if(irregular&&(i+j)%2===0)tri.push([a,b,e],[a,e,d]);else tri.push([a,b,d],[b,e,d]);}
  for(let j=1;j<nSides-1;j++){tri.push([0,j+1,j],[(l-1)*nSides,(l-1)*nSides+j,(l-1)*nSides+j+1]);}
  add(gTri(verts,tri),role,c,[0,0,0],[0,0,0],[1,1,1],s,role==='glass'?.35:.16);
 }
 function loft(rings,c,role='alloy',s='base',seg=12){
  const vertices=[],tri=[];
  for(let i=0;i<rings.length;i++){const [y,r,rz=r]=rings[i];for(let j=0;j<seg;j++){const a=INT*j/seg;vertices.push([Math.cos(a)*r,y,Math.sin(a)*rz]);}}
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const k=(j+1)%seg,a=i*seg+j,b=i*seg+k,d=(i+1)*seg+j,e=(i+1)*seg+k;tri.push([a,d,e],[a,e,b]);}
  for(let j=1;j<seg-1;j++){tri.push([0,j,j+1],[(rings.length-1)*seg,(rings.length-1)*seg+j+1,(rings.length-1)*seg+j]);}
  add(gTri(vertices,tri),role,c,[0,0,0],[0,0,0],[1,1,1],s);
 }
 function diamond(x,y,z,w,h,c,role='alloy',s='base'){panel([[0,h],[w,0],[0,-h],[-w,0]],.001,0,c,role,[x,y,z],[0,0,0],s);}
 function grip(y0,y1,{ceramic=false,wide=.047,faceted=false}={}){
  loft([[y0,.039],[y0+.028,wide],[y1-.025,wide],[y1,.039]],ceramic?BLACK:DARK,'stone','base',faceted?8:12);
  if(!faceted){for(let i=1;i<=8;i++){const y=y0+(y1-y0)*i/9;cyl(wide*1.03,wide*1.03,.009,y,BLACK,'stone',12);}}
  for(const y of [y0,y1])ring(wide*1.18,.020,y);
  if(faceted){for(const z of [-wide*.94,wide*.94]){diamond(0,(y0+y1)/2,z,.013,.038,BRIGHT);line([[0,y0+.04,z],[0,y1-.04,z]],.0014,BRIGHT);}}
 }
 function ferrule(y,width=.061){
  loft([[y-.045,width*.80],[y-.024,width],[y+.020,width],[y+.045,width*.86]],BR,'alloy');
  ring(width*1.05,.014,y+.04);ring(width*1.05,.014,y-.04);
  // Gold arch-shaped etchwork around the dark band. Fine fillets
  // follow the cylindrical wall rather than sitting on a flat decal.
  for(let i=0;i<6;i++){
   const a=INT*i/6,rt=width*1.006,pts=[];
   for(let j=0;j<=5;j++){const t=j/5,an=a-.23+t*.46;pts.push([Math.cos(an)*rt,y-.024+Math.sin(Math.PI*t)*.041,Math.sin(an)*rt]);}
   tube(pts,.0017,BRIGHT,'alloy','base',6);
   const p=[Math.cos(a)*rt,y-.022,Math.sin(a)*rt];sphere(.005,AU,p,[1,.65,1],'alloy','base',0);
  }
 }
 function ornamentOnXY(x,y,z,w=.016,h=.032,c=AU,role='alloy',s='base'){
  const p=[[x,y+h,z],[x+w,y,z],[x,y-h,z],[x-w,y,z],[x,y+h,z]];tube(p,.0018,c,role,s,12);
 }
 if(id==='glass-choir'){
  root.name='Glass Choir';
  grip(-.16,.16,{faceted:true,wide:.045});
  ferrule(-.19,.052);ferrule(.25,.064);
  loft([[-.29,.006],[-.276,.034],[-.253,.046],[-.227,.052]],BLACK,'stone');ring(.053,.012,-.231);
  loft([[.281,.047],[.311,.055],[.336,.061],[.368,.066],[.398,.079],[.425,.085]],BR,'alloy','base',20);ring(.076,.019,.392);ring(.072,.015,.355);
  const path=[[-.207,.825,0],[-.222,.741,0],[-.205,.644,0],[-.164,.554,0],[-.095,.489,0],[.001,.468,0],[.096,.49,0],[.167,.548,0],[.205,.62,0],[.182,.665,0]];
  const wide=[.003,.032,.052,.068,.075,.078,.069,.058,.032,.002],deep=[.003,.035,.048,.054,.061,.056,.054,.042,.025,.002];
  pathRibbon(path,wide,deep,0x649d9b,'glass','base',9,0,4,true);
  // Metallic cradle follows the underside and ascends the two horn bases.
  pathRibbon([[-.236,.711,0],[-.226,.59,0],[-.165,.497,0],[-.085,.431,0],[0,.417,0],[.109,.441,0],[.204,.516,0],[.232,.595,0]],
    [.006,.017,.025,.025,.029,.025,.015,.003],[.004,.018,.029,.032,.038,.029,.016,.003],BR);
  for(const side of [-1,1]){
   const z=side*.068;
   const ribs=[
    [[-.211,.718,side*.014],[-.202,.62,z*.75],[-.154,.54,z],[-.073,.454,z*.6]],
    [[-.088,.609,side*.054],[-.127,.546,z],[-.102,.477,z*.8],[-.024,.424,side*.02]],
    [[.189,.608,side*.026],[.158,.541,z*.77],[.087,.475,z],[.026,.424,side*.018]]
   ];
   for(const r of ribs){pathRibbon(r,[.002,.027,.030,.016],[.002,.011,.016,.008],BR,'alloy','base',10,0,5);tube(r.map(([x,y,zz],i)=>[x+.006,y,zz+side*.010]),.0030,BRIGHT,'alloy','base',20);const [a,b,c,d]=r;ornamentOnXY(b[0],b[1]-.018,b[2]+side*.013,.006,.012,AU);}
   torus(.045,.008,BRIGHT,[0,.435,side*.071]);torus(.052,.004,BR,[0,.435,side*.064]);
   sphere(.038,0x80e0e1,[0,.435,side*.075],[1,1,.37],'glass','base',2);
   sphere(.013,0x9feee9,[-.007,.444,side*.09],[1,1,.13],'lumin','base',1);
  }
  // Small asymmetrical fracture glints, residing near the crystal faces
  // rather than detached particles (the actual crystal is solid geometry).
  for(const z of [-1,1]){
   const streaks=[[[ -.205,.704,z*.032],[-.174,.653,z*.044],[-.195,.614,z*.042]],
   [[-.148,.588,z*.060],[-.105,.55,z*.068],[-.061,.49,z*.062]],
   [[.020,.513,z*.065],[.063,.494,z*.06],[.113,.543,z*.05]]];
   for(const st of streaks)for(let i=1;i<st.length;i++)line([st[i-1],st[i]],.0016,0xaad9d3,'glass');
  }
 }else if(id==='cinder-orrery'){
  root.name='Cinder Orrery';grip(-.18,.095,{wide:.044});
  ferrule(-.205,.054);loft([[-.28,.010],[-.254,.034],[-.226,.050]],IVORY,'stone');ring(.046,.014,-.245);
  loft([[.10,.041],[.14,.049],[.35,.047],[.39,.058]],BLACK,'stone');
  ring(.055,.020,.122);ring(.061,.020,.373);ring(.053,.012,.338);
  for(const z of [-.045,.045]){ornamentOnXY(0,.251,z,.012,.062,BRIGHT);diamond(0,.251,z,.005,.035,AU);}
  // Four rounded ivory chalice ribs open toward the orrery core.
  const petals=[[.029,.393,0],[.039,.427,0],[.053,.466,0],[.081,.503,0],[.099,.53,0]];
  for(let i=0;i<4;i++){const a=INT*i/4,q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a);
   const petal=petals.map(p=>new T.Vector3(...p).applyQuaternion(q).toArray());
   // A lathed profile repeats in four directions on the support collar.
   const sh=new T.Shape();sh.moveTo(.018,.39);sh.bezierCurveTo(.034,.410,.049,.464,.094,.523);
   sh.quadraticCurveTo(.104,.539,.094,.543);sh.quadraticCurveTo(.070,.510,.037,.453);sh.quadraticCurveTo(.013,.416,.008,.408);sh.closePath();
   add(new T.ExtrudeGeometry(sh,{depth:.018,steps:1,curveSegments:12,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:3}).translate(0,0,-.009),'stone',IVORY,[0,0,0],[0,a,0]);
   tube(petal,.0032,AU,'alloy','base',20);
   sphere(.009,BRIGHT,petal.at(-1),[1,1,1],'alloy','base',0);
  }
  const center=[0,.655,0],rad=.134;
  section('orrery-sun-core',center,{axis:'y',speed:.32,phase:0,mode:'rotate',amplitude:0});
  const sunSurface=facetSphere(rad,0x9c3b0e,'orrery-sun-core',3);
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
  const orbitR=[.159,.179,.197],orbitAngles=[[.45,.16,.2],[1.13,-.62,.4],[1.58,.55,-.10]];
  for(let i=0;i<3;i++){
   // Section pivot at the sphere center; each latitudinal ring is modeled
   // as a flat, beveled bronze band, not a torus tube or painted circle.
   const name='orrery-copper-orbit-'+i;
   section(name,center,{axis:i===0?'y':i===1?'x':'z',speed:[.18,-.13,.1][i],phase:i*.7,mode:'rotate',amplitude:0});
   const r=orbitR[i],rot=orbitAngles[i];
   const bandPoints=[],tris=[],n=56,w=.015,d=.013;
   const cross=[[r-w,-d*.7],[r-w+.003,-d],[r+w-.003,-d],[r+w,-d*.7],[r+w,d*.7],[r+w-.003,d],[r-w+.003,d],[r-w,d*.7]];
   for(let j=0;j<n;j++){const a=INT*j/n;for(const [rr,zz] of cross)bandPoints.push([Math.cos(a)*rr,Math.sin(a)*rr,zz]);}
   for(let j=0;j<n;j++)for(let k=0;k<8;k++){let a=j*8+k,b=j*8+(k+1)%8,cc=((j+1)%n)*8+k,dd=((j+1)%n)*8+(k+1)%8;tris.push([a,cc,b],[b,cc,dd]);}
   add(gTri(bandPoints,tris),'alloy',AU,[0,0,0],rot,[1,1,1],name);
   for(const z of [-.011,.011])for(const sign of [-1,1]){const q1=new T.Quaternion().setFromEuler(new T.Euler(...rot));const pos=new T.Vector3(0,0,z).applyQuaternion(q1).toArray();torus(r+sign*.011,.0023,BRIGHT,pos,rot,'alloy',name,INT,[1,1,1],36,5);}
   const q=new T.Quaternion().setFromEuler(new T.Euler(...rot));
   for(const side of [-1,1])for(let k=0;k<12;k++){
    const a=INT*k/12+i*.23;
    const p=(ang,rad,z)=>new T.Vector3(Math.cos(ang)*rad,Math.sin(ang)*rad,z).applyQuaternion(q).toArray();
    const rh=.0065,ah=.052,z=side*.0135;
    const pp=[p(a-ah,r,z),p(a,r-rh,z),p(a+ah,r,z),p(a,r+rh,z),p(a-ah,r,z)];
    const normal=new T.Vector3(0,0,side).applyQuaternion(q),verts=[],tri=[];
    for(let j=0;j<pp.length-1;j++){const a0=new T.Vector3(...pp[j]),b0=new T.Vector3(...pp[j+1]),wvec=new T.Vector3().subVectors(b0,a0).normalize().cross(normal).multiplyScalar(.0010);
     const n=verts.length;verts.push(a0.clone().add(wvec).toArray(),a0.clone().sub(wvec).toArray(),b0.clone().add(wvec).toArray(),b0.clone().sub(wvec).toArray());tri.push([n,n+2,n+1],[n+1,n+2,n+3]);}
    add(gTri(verts,tri),'alloy',BRIGHT,[0,0,0],[0,0,0],[1,1,1],name);
    if(k%6===0){sphere(.009,BR,p(a,r,z),[1,1,.70],'alloy',name,0);sphere(.005,AU,p(a,r,z+side*.004),[1,1,.75],'alloy',name,0);}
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
    panel(p,.007,.002,0xe1cfaf,'stone',[Math.sin(a)*.041,0,Math.cos(a)*.041],[0,a,0]);
    panel([[0,lo+.03],[.004,lo+.08],[.004,hi-.06],[0,hi-.025],[-.003,hi-.06],[-.003,lo+.08]],.001,0,BRIGHT,'alloy',[Math.sin(a)*.047,0,Math.cos(a)*.047],[0,a,0]);
   }
  }
  for(const y of [-.42,-.19,.415,.88,.99])ring(.056,.018,y);
  ferrule(.94,.067);loft([[.975,.066],[1.00,.075],[1.028,.082]],BR,'alloy');
  for(const sign of [-1,1]){
   const edge=[[sign*.052,1.006,0],[sign*.109,1.084,0],[sign*.169,1.215,0],[sign*.184,1.337,0],[sign*.163,1.457,0],[sign*.066,1.58,0]];
   pathRibbon(edge,[.017,.032,.046,.036,.019,.002],[.024,.030,.041,.034,.018,.002],BLACK,'stone','base',8,0,4);
   for(const s of [-1,1]){tube(edge.map(([x,y,z],j)=>[x+sign*(j===5?0:.023),y,z+s*.022]),.004,AU,'alloy','base',24);}
   const ivory=[[sign*.051,1.017,0],[sign*.084,1.095,0],[sign*.122,1.19,0],[sign*.103,1.26,0],[sign*.096,1.348,0],[sign*.061,1.43,0]];
   pathRibbon(ivory,[.023,.031,.042,.028,.021,.003],[.032,.039,.042,.033,.027,.002],IVORY,'stone','base',8,0,4);
   for(const z of [-.035,.035]){tube(ivory.map(([x,y])=>[x+sign*.015,y,z]),.003,BR,'alloy','base',20);
   for(let k=0;k<5;k++){const y=1.14+k*.072,x=sign*(.156+.008*Math.min(k,2)-.022*Math.max(0,k-2));ornamentOnXY(x,y,z*1.04,.006,.009,0x9c63e4,'lumin');}}
  }
  loft([[1.02,.053],[1.08,.032],[1.13,.028],[1.153,.016]],BR,'alloy');ring(.043,.015,1.065);
  cyl(.014,.027,.115,1.465,BRIGHT,'alloy',12);ring(.023,.014,1.415);ring(.023,.012,1.51);
  section('null-suspended-crystal',[0,1.284,0],{axis:'y',speed:.22,phase:0,mode:'rotate',amplitude:0});
  const cr=[[-.155,.002],[-.082,.038],[.012,.049],[.083,.037],[.144,.003]];
  loft(cr,0x8751b8,'glass','null-suspended-crystal',6);
  for(const s of [-1,1]){line([[0,-.085,s*.031],[.018,.01,s*.039]],.0028,0x9251d8,'lumin','null-suspended-crystal');line([[.018,.01,s*.039],[-.006,.082,s*.026]],.0024,0x9251d8,'lumin','null-suspended-crystal');}
 }else if(id==='sable-codex'){
  root.name='Sable Codex';root.userData.arcanaHover=true;
  // A spellbook floats before the palm: no added handle in the source
  // concept. The invisible gameplay grip still drives its transform.
  // Cover boards, eight bowed page layers on each side, raised curved
  // spine-band ornaments and orange incantation linework.
  const w=.315,h=.188,bz=.074;
  function pageSurface(sign,layer,cover=false,s='base'){
   const width=w-(cover?0:.022)-Math.max(0,layer)*.0060,ht=h-(cover?0:.016)-Math.max(0,layer)*.0015;
   const thickness=cover?.024:.0040,base=bz+(cover?-.016:.005+layer*.002);
   const n=16,m=4,vs=[],tri=[];
   // Moving outward from the central spine, leaves fan apart in depth,
   // the outer corners naturally sweep upward. Each page has genuine
   // thickness, a curved surface and independently sculpted boundaries.
   const pos=(t,u,zOff=0)=>{
    const rise=(cover?.018:.036+layer*.0048)*t*t-.012*Math.sin(Math.PI*t);
    const y=rise+u*ht*(1-.035*Math.sin(Math.PI*t));
    const bow=.019*Math.sin(Math.PI*t)+t*(.031+Math.max(0,layer)*.017);
    const cross=.009*(u*u)*Math.sin(Math.PI*t)+.003*u*Math.sin(t*Math.PI);
    return [sign*(.012+width*t),y,base+bow+cross+zOff];
   };
   for(let side=0;side<2;side++)for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)vs.push(pos(i/n,-1+2*j/m,side?thickness:0));
   const count=(n+1)*(m+1),at=(side,i,j)=>side*count+i*(m+1)+j;
   const face=(a,b,c,reverse=false)=>tri.push((reverse!==(sign<0))?[a,c,b]:[a,b,c]);
   for(let side=0;side<2;side++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=at(side,i,j),b=at(side,i+1,j),c=at(side,i,j+1),d=at(side,i+1,j+1);face(a,b,c,side===0);face(c,b,d,side===0);
   }
   for(let i=0;i<n;i++)for(const j of [0,m]){
    const a=at(0,i,j),b=at(0,i+1,j),c=at(1,i,j),d=at(1,i+1,j);face(a,b,c,j===m);face(c,b,d,j===m);
   }
   for(let j=0;j<m;j++)for(const i of [0,n]){
    const a=at(0,i,j),b=at(0,i,j+1),c=at(1,i,j),d=at(1,i,j+1);face(a,b,c,i===0);face(c,b,d,i===0);
   }
   add(gTri(vs,tri),'stone',cover?0x222328:0x312a22,[0,0,0],[0,0,0],[1,1,1],s,.18);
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
   if(layer===6){
    // Each glyph is laid on the bowed page surface. Strokes in the
    // main sigil arc and pseudo-rune script remain attached from every
    // angle and use a muted old-copper glow.
    const pp=(u,v)=>pos(u,v,thickness+.002);
    const mark=(pts,r=.0010,c=0xcb792f)=>{
     const verts=[],faces=[];
     for(let j=1;j<pts.length;j++){const a=new T.Vector3(...pp(...pts[j-1])),b=new T.Vector3(...pp(...pts[j]));const offset=new T.Vector3().subVectors(b,a).normalize().cross(new T.Vector3(0,0,1)).multiplyScalar(r),n=verts.length;
      verts.push(a.clone().add(offset).toArray(),a.clone().sub(offset).toArray(),b.clone().add(offset).toArray(),b.clone().sub(offset).toArray());faces.push([n,n+2,n+1],[n+1,n+2,n+3]);}
     if(verts.length)add(gTri(verts,faces),'lumin',c,[0,0,0],[0,0,0],[1,1,1],s);
    };
    const ring=(rt,rv,c)=>{
     const arr=[];for(let j=0;j<=28;j++){const a=j*INT/28;arr.push(pp(.54+Math.cos(a)*rt,.20+Math.sin(a)*rv));}
     tube(arr,.0013,c,'lumin',s,28);
    };
    ring(.19,.30,0xd99646);ring(.115,.185,0xd99646);
    mark([[.54,-.13],[.54,.53]],.0013,0xd99646);mark([[.33,.2],[.75,.2]],.0013,0xd99646);
    for(const [u,v] of [[.54,.49],[.54,-.10],[.35,.20],[.73,.20]])mark([[u-.025,v],[u,v+.035],[u+.025,v],[u,v-.035],[u-.025,v]],.0009,0xebb46c);
    for(let row=0;row<11;row++){
     const v=-.93+row*.175;
     for(let j=0;j<9;j++){
      const u=.06+j*.104+(row%2)*.011;if(v>-.13&&v<.57&&u>.30&&u<.78)continue;
      const d=.032+((row*7+j*3)%4)*.008,q=.026+((row+j)%3)*.014;
      const glyph=(row*11+j)%5;
      const g=glyph===0?[[u,v],[u+d,v+q],[u+d*.75,v-q]]:
       glyph===1?[[u,v-q],[u+d,v+q],[u+d*1.4,v-q],[u+d*.3,v-q]]:
       glyph===2?[[u,v+q],[u+d*.45,v-q],[u+d,v+q]]:
       glyph===3?[[u,v-q],[u,v+q],[u+d,v+q],[u+d,v]]:
                  [[u,v],[u+d,v],[u+d*.5,v+q],[u+d*.5,v-q]];
      mark(g,.00072,((row+j)%4===0)?0xdfa358:0xae692d);
     }
    }
   }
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
  const orbSurface=facetSphere(r,COBALT,'reliquary-orb',2);
  const front=r*.966;
  torus(r*.285,r*.054,AU,[0,0,front],[0,0,0],'alloy','reliquary-orb',INT,[1,1,1],40,7);
  torus(r*.346,r*.013,BRIGHT,[0,0,front-r*.018],[0,0,0],'alloy','reliquary-orb');
  torus(r*.244,r*.016,BR,[0,0,front+r*.022],[0,0,0],'alloy','reliquary-orb');
  sphere(r*.238,0x2ca9e5,[0,0,front],[1,1,.30],'glass','reliquary-orb',2);
  sphere(r*.090,0x6bdaee,[0,0,r*1.045],[1,1,.23],'lumin','reliquary-orb',1);
  // Three thick beveled bronze plates conform to the orb like curved
  // bands in the concept reference. Width is independent of thickness.
  for(let i=0;i<3;i++){
   const a=Math.PI*.5+i*INT/3,rows=22,verts=[],faces=[];
   function band(t,edge=0,R=1.023){
    const theta=.292+t*(Math.PI-.575);
    const w=(.087+.034*Math.cos(t*INT)+.032*Math.cos((t-.5)*Math.PI))/(Math.max(.29,Math.sin(theta)));
    const phi=a+edge*w;
    return [Math.cos(phi)*Math.sin(theta)*r*R,Math.sin(phi)*Math.sin(theta)*r*R,Math.cos(theta)*r*R];
   }
   for(let j=0;j<=rows;j++)for(const [edge,R] of [[-1,1.002],[-.90,1.039],[.90,1.039],[1,1.002]])verts.push(band(j/rows,edge,R));
   // outward winding corrected empirically with spherical surface normal
   const tri=(a,b,c)=>{
    const v=new T.Vector3(...verts[a]),n=new T.Vector3(...verts[b]).sub(v).cross(new T.Vector3(...verts[c]).sub(v));
    faces.push(n.dot(v)>0?[a,b,c]:[a,c,b]);
   };
   for(let j=0;j<rows;j++)for(let k=0;k<3;k++){const a=j*4+k,b=a+1,c=a+4,d=b+4;tri(a,b,c);tri(b,d,c);}
   add(gTri(verts,faces),'alloy',BR,[0,0,0],[0,0,0],[1,1,1],'reliquary-orb');
   // Raised gilded border follows the sculpted curvature along both sides.
   for(const edge of [-.83,.83]){
    const pts=Array.from({length:13},(_,j)=>band(j/12,edge,1.045));
    tube(pts,r*.014,BRIGHT,'alloy','reliquary-orb',24);
   }
   const stud=band(.54,0,1.027);
   sphere(r*.116,AU,stud,[1,1,1],'alloy','reliquary-orb',1);
   const dir=new T.Vector3(...stud).normalize();
   sphere(r*.090,IVORY,new T.Vector3(...stud).addScaledVector(dir,r*.035).toArray(),[1,1,1],'stone','reliquary-orb',2);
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
  const merged=mergeVertices(g,1e-6);g.dispose();merged.computeBoundingBox();merged.computeBoundingSphere();
  const m=new T.Mesh(merged,mats[b.role]);m.name=b.s+'-'+b.role;m.receiveShadow=b.role!=='lumin';m.castShadow=false;
  nodes.get(b.s).add(m);
 }
 if(id==='sable-codex'){const hover=new T.Group();hover.name='codex-levitation';hover.position.z=.115;for(const ch of [...root.children])hover.add(ch);root.add(hover);}
 root.userData.arcanaConcept=id;
 root.userData.armamentId=id;
 if(mirror)root.scale.x=-1;
 return root;
}
export function createArcanaProp(T,id,{mirror=false}={}){
 let c=templates.get(T);if(!c){c={mats:materials(T),byId:new Map()};templates.set(T,c);}
 const key=id+'|'+mirror;if(!c.byId.has(key))c.byId.set(key,model(T,id,c.mats,mirror));
 return c.byId.get(key).clone(true);
}
export const ARCANA_PROP_IDS=Object.freeze(['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary']);
