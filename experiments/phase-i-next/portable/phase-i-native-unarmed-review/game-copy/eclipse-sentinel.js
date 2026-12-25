import {SENTINEL_PANELS} from './eclipse-sentinel-panels.js';
// Original static Roman-mechanical sentinel. It deliberately does not use
// Praetor's body hierarchy, optics, gait or poses. Selected welded/decimated
// armor plates were baked from our own project GLB, then combined with an
// independent stance, crested helm, drapery, scutum and forged ornament.
export function makeEclipseSentinel(T) {
 const parts=new Map(),tmp=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
 const TAU=2*Math.PI;
 function add(g,mat,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
  const q=g.index?g.toNonIndexed():g;
  if(!q.attributes.normal)q.computeVertexNormals();
  const a=q.attributes.position,b=q.attributes.normal,u=q.attributes.uv;
  let row=parts.get(mat);if(!row){row={p:[],n:[],uv:[]};parts.set(mat,row);}
  nm.getNormalMatrix(tmp.matrix);
  const mirror=w*h*d<0;
  for(let k=0;k<a.count;k++){
   const i=mirror?k-k%3+(k%3===0?0:3-k%3):k;
   v.fromBufferAttribute(a,i).applyMatrix4(tmp.matrix);n.fromBufferAttribute(b,i).applyMatrix3(nm).normalize();
   row.p.push(v.x,v.y,v.z);row.n.push(n.x,n.y,n.z);row.uv.push(u?.getX(i)??v.x*.6,u?.getY(i)??v.y*.6);
  }
  // Baked statue components have physical metre coordinates but original
  // procedural panel UVs stretch/degenerate on edge walls. Each non-indexed
  // triangle uses a single dominant face projection, avoiding mixed-axis
  // interpolation within a triangle while retaining smooth vertex normals.
  // The isotropic scanned metal normal/roughness has no directional pattern;
  // cape retains its authored textile UVs. No extra vertices or shader work.
  if(mat!=='cape'){
   const first=(row.p.length-a.count*3)/3;
   for(let k=first;k<first+a.count;k+=3){
    const j=k*3,p=row.p;
    const ax=p[j+3]-p[j],ay=p[j+4]-p[j+1],az=p[j+5]-p[j+2];
    const bx=p[j+6]-p[j],by=p[j+7]-p[j+1],bz=p[j+8]-p[j+2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const X=Math.abs(nx),Y=Math.abs(ny),Z=Math.abs(nz);
    for(let i=k;i<k+3;i++){
      const px=p[3*i],py=p[3*i+1],pz=p[3*i+2];
      if(X>=Y&&X>=Z){row.uv[2*i]=-Math.sign(nx)*pz+.5;row.uv[2*i+1]=py+.5;}
      else if(Y>=Z){row.uv[2*i]=px+.5;row.uv[2*i+1]=-Math.sign(ny)*pz+.5;}
      else{row.uv[2*i]=Math.sign(nz)*px+.5;row.uv[2*i+1]=py+.5;}
    }
   }
  }
  if(q!==g)q.dispose();g.dispose();
 }
 function geo(p,i,uv=null){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(i);g.computeVertexNormals();return g;
 }
 // Elliptical armor shells, tapering between anatomically meaningful rings.
 function shell(rings,seg=10){
  const p=[],i=[],uv=[];
  for(let r=0;r<rings.length;r++){const [y,x,z,cx=0,cz=0]=rings[r];
   for(let a=0;a<seg;a++){let t=TAU*a/seg;p.push(cx+x*Math.cos(t),y,cz+z*Math.sin(t));uv.push(a/seg,r/(rings.length-1));}
  }
  for(let r=0;r<rings.length-1;r++)for(let a=0;a<seg;a++){
   const k=r*seg+a,j=r*seg+(a+1)%seg,b=k+seg,c=j+seg;i.push(k,b,j,j,b,c);
  }
  let q=p.length/3;p.push(rings[0][3]??0,rings[0][0],rings[0][4]??0);uv.push(.5,.5);
  for(let a=0;a<seg;a++)i.push(q,a,(a+1)%seg);
  q=p.length/3;const r=rings.at(-1),base=(rings.length-1)*seg;p.push(r[3]??0,r[0],r[4]??0);uv.push(.5,.5);
  for(let a=0;a<seg;a++)i.push(q,base+(a+1)%seg,base+a);
  return geo(p,i,uv);
 }
 // Closed sculpted armor plate: a broad front face, beveled perimeter and
 // supported back. Chamfers remain actual geometry at any texture setting.
 function panel(points,depth=.12,dome=.72){
   let area=0;for(let j=0;j<points.length;j++){const a=points[j],b=points[(j+1)%points.length];area+=a[0]*b[1]-b[0]*a[1];}
   if(area<0)points=points.slice().reverse();
   const c=[points.reduce((s,x)=>s+x[0],0)/points.length,points.reduce((s,x)=>s+x[1],0)/points.length];
   const profile=[[1,depth*.40],[1,-depth*.08],[.91,-depth*.38],[dome,-depth*.53]];
   const p=[],i=[],uv=[],N=points.length;
   for(const [scale,z] of profile)for(const [x,y] of points){p.push(c[0]+(x-c[0])*scale,c[1]+(y-c[1])*scale,z);uv.push(x*.7+.5,y*.7+.5);}
   for(let r=0;r<profile.length-1;r++)for(let j=0;j<N;j++){const a=r*N+j,b=r*N+(j+1)%N,d=a+N,e=b+N;i.push(a,d,b,b,d,e);}
   const back=p.length/3;p.push(c[0],c[1],depth*.40);uv.push(.5,.5);
   const front=p.length/3;p.push(c[0],c[1],-depth*.61);uv.push(.5,.5);
   const last=(profile.length-1)*N;
   for(let j=0;j<N;j++){const k=(j+1)%N;i.push(back,j,k,front,last+k,last+j);}
   return geo(p,i,uv);
 }
 function derived(name){const p=SENTINEL_PANELS[name];return geo(p.positions,p.indices);}
 // The shield's 28 little metal leaves read through outline and relief;
 // four perimeter vertices plus two cap vertices are sufficient, rather
 // than a fully rounded multi-ring breastplate mesh repeated at this scale.
 function leaf(){
   const p=[0,-.11,0,.06,0,0,0,.145,0,-.06,0,0,0,.018,-.034,0,.018,.014],i=[];
   for(let j=0;j<4;j++){const k=(j+1)%4;i.push(4,k,j,5,j,k);}
   return geo(p,i);
 }
 const plate=(mat,points,x,y,z,depth=.13,rx=0,ry=0,rz=0)=>add(panel(points,depth),mat,x,y,z,1,1,1,rx,ry,rz);
 function bar(mat,A,B,rad=.04,seg=7){
  const a=new T.Vector3(...A),b=new T.Vector3(...B),delta=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize()),e=new T.Euler().setFromQuaternion(q);
  const c=a.add(b).multiplyScalar(.5);add(new T.CylinderGeometry(rad,rad,delta.length(),seg),mat,c.x,c.y,c.z,1,1,1,e.x,e.y,e.z);
 }
 const plateHex=[[-.45,-.38],[-.31,-.50],[.31,-.50],[.45,-.38],[.49,.28],[.28,.50],[-.28,.50],[-.49,.28]];
 // Boots have tapered armored instep and toe; the dark sole remains planted
 // directly to the pedestal at 1.345 m (no floating sculptures).
 for(const side of [-1,1]){
  const x=side*.36;
  add(shell([[1.345,.29,.42,x,-.13],[1.45,.30,.44,x,-.14],[1.56,.29,.40,x,-.13],[1.73,.22,.27,x,.01]],10),'dark');
  add(shell([[1.405,.28,.41,x,-.14],[1.51,.30,.43,x,-.15],[1.62,.26,.32,x,-.10],[1.74,.205,.25,x,.01]],10),'iron');
  // Long shin plating over a continuous support leg; cast of our own original
  // ceramic tibia geometry transformed into oxidized statue iron.
  add(shell([[1.71,.205,.23,x,0],[1.92,.22,.25,x,.015],[2.42,.29,.29,x,.036],[2.82,.265,.26,x,.01],[3.06,.26,.245,x,-.02]],10),'dark');
  add(derived('greave'),'iron',x,2.36,-.20,side*.54,1.23,.45);
  plate('brass',[[0,-.26],[.21,-.10],[.19,.19],[0,.28],[-.19,.19],[-.21,-.1]],x,3.02,-.24,.13);
  add(shell([[3.00,.27,.25,x,0],[3.24,.28,.285,x,.02],[3.73,.32,.31,side*.32,.05],[3.98,.28,.29,side*.30,.01]],10),'dark');
  add(derived('thigh'),'iron',side*.34,3.52,-.14,side*.58,.83,.54);
 }
 add(shell([[3.77,.55,.30],[4.00,.55,.34],[4.16,.48,.33]],12),'iron');
 // Independent heavy chest profile with actual acquired armor panel topology,
 // but no human player's original geometry hierarchy or cyan accents.
 add(shell([[4.00,.47,.337],[4.28,.47,.36],[4.71,.68,.40],[5.03,.73,.39],[5.24,.58,.32],[5.39,.23,.23]],12),'dark');
 add(derived('cuirass'),'iron',0,4.69,-.012,1.53,1.37,.88);
 add(derived('chest'),'iron',0,4.91,-.094,1.32,.74,.86);
 plate('brass',[[0,-.15],[.12,-.005],[.18,.12],[.05,.075],[0,.16],[-.05,.075],[-.18,.12],[-.12,-.005]],0,4.96,-.545,.09);
 // Bronze lower belt / protective neck collar, connected to torso.
 add(shell([[4.01,.52,.35],[4.12,.52,.35],[4.17,.49,.35]],12),'brass');
 add(shell([[5.23,.27,.25],[5.42,.26,.25],[5.56,.23,.23]],12),'brass');
 // Broad shoulders, not spheres: forged ornamental cathedral spaulders and
 // connected upper arms. Forearms follow a restrained two-handed shield pose.
 for(const side of [-1,1]){
  add(derived('spaulder'),'iron',side*.79,5.13,-.02,-side*.76,.56,.68,0,0,side*.10);
  add(shell([[4.34,.18,.19,side*.81,-.11],[4.60,.235,.24,side*.82,-.03],[5.02,.26,.24,side*.80,0]],10),'dark');
  plate('iron',plateHex.map(([x,y])=>[x*.45,y*.57]),side*.79,4.75,-.19,.19);
  add(shell([[4.18,.17,.18,side*.78,-.22],[4.36,.23,.23,side*.81,-.13],[4.48,.21,.19,side*.81,-.10]],10),'iron');
  if(side<0){
   bar('dark',[-.81,4.34,-.15],[-.61,4.02,-.72],.16,10);
   add(derived('bracer'),'iron',-.71,4.18,-.43,-.48,.68,.45,-.98,0,.16);
   // One gauntlet grips offset scutum edge, exposing chest and greaves.
   add(shell([[3.91,.13,.15,-.61,-.62],[4.04,.17,.16,-.62,-.65],[4.17,.12,.14,-.64,-.65]],8),'iron');
  }else{
   bar('dark',[.81,4.34,-.13],[.79,3.68,-.14],.15,10);
   add(derived('bracer'),'iron',.79,4.00,-.19,.46,.64,.43,.02,0,.05);
   // Resting closed hand at opposite side: clearly separated body silhouette.
   add(shell([[3.52,.12,.14,.80,-.10],[3.65,.16,.15,.80,-.10],[3.78,.12,.14,.79,-.12]],8),'iron');
  }
  // Raised bronze rank edge reads on the dark cast shoulders at gameplay size.
  plate('brass',[[0,-.08],[.23,-.03],[.26,.09],[0,.14],[-.24,.08],[-.21,-.04]],side*.81,5.23,-.34,.07,0,-side*.10,-side*.10);
 }
 // Folded cape silhouette behind shoulder plates. Two sides with positive
 // thickness and broad intentional drapery; viewed from every orbit.
 {
  const p=[],i=[],uv=[],cols=8,rows=6;
  for(let surface=0;surface<2;surface++)for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const t=j/rows,u=k/cols,width=1.70*(1-t)+1.37*t,y=5.24-3.49*t-.13*Math.sin(k*.96)*Math.pow(t,5);
   const x=(u-.5)*width,z=.30+.39*t+.075*Math.sin(k*2.08+t*1.7)+surface*.12;
   p.push(x,y,z);uv.push(u,t);
  }
  const count=(rows+1)*(cols+1);
  for(let s=0;s<2;s++)for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   let a=s*count+j*(cols+1)+k,b=a+1,c=a+cols+1,d=c+1;
   if(s===0)i.push(a,b,c,b,d,c);else i.push(a,c,b,b,c,d);
  }
  for(let j=0;j<rows;j++)for(const k of [0,cols]){
   const a=j*(cols+1)+k,b=a+cols+1,c=a+count,d=b+count;i.push(a,b,c,c,b,d);
  }
  for(const j of [0,rows])for(let k=0;k<cols;k++){
   const a=j*(cols+1)+k,b=a+1,c=a+count,d=b+count;i.push(a,c,b,b,c,d);
  }
  add(geo(p,i,uv),'cape');
 }
 // Closed Roman mechanical galea: faceted domed helmet, segmented temple
 // guards, distinct shadowed visor slit and a curved fore-aft crest.
 add(shell([[5.42,.225,.25],[5.58,.34,.32],[5.85,.355,.34],[6.02,.30,.30],[6.15,.17,.201],[6.20,.055,.075]],14),'iron');
 plate('dark',[[-.31,-.16],[-.26,.14],[0,.17],[.26,.14],[.31,-.16],[.19,-.28],[0,-.32],[-.19,-.28]],0,5.87,-.298,.11);
 // Lower jaw mask gives a strong negative-space slit across the brow.
 plate('iron',[[-.21,-.10],[0,-.205],[.21,-.10],[.20,.105],[.075,.148],[-.075,.148],[-.20,.105]],0,5.66,-.356,.125);
 plate('brass',[[-.34,-.06],[-.30,.065],[-.08,.12],[.08,.12],[.30,.065],[.34,-.06],[.12,-.035],[-.12,-.035]],0,5.928,-.340,.115);
 for(const side of [-1,1]){
  plate('iron',[[0,-.235],[.12,-.11],[.12,.14],[0,.22],[-.095,.10],[-.08,-.16]].map(([x,y])=>[x*side,y]),side*.278,5.72,-.259,.17,0,-side*.40,-side*.08);
  plate('brass',[[-.035,-.065],[.035,-.065],[.055,.005],[0,.085],[-.055,.005]],side*.33,5.92,-.285,.055,0,-side*.3,0);
 }
 // Crest: tapered solid fin constructed from a series of physical curved
 // cross sections. No toy sphere or separate floating tiny decorative cone.
 {
  const path=[[-.35,6.05,6.22],[-.29,6.13,6.43],[-.17,6.18,6.57],[-.01,6.20,6.66],[.16,6.17,6.60],[.30,6.10,6.46],[.39,6.02,6.29]];
  const p=[],i=[];
  for(let j=0;j<path.length;j++){
   const [z,lo,hi]=path[j],w=.09+.03*Math.sin(Math.PI*j/(path.length-1));
   p.push(-w,lo,z,w,lo,z,w*.62,hi,z,-w*.62,hi,z);
  }
  for(let j=0;j<path.length-1;j++)for(let k=0;k<4;k++){const a=j*4+k,b=j*4+(k+1)%4,c=a+4,d=b+4;i.push(a,b,c,b,d,c);}
  i.push(0,2,1,0,3,2);
  const q=(path.length-1)*4;i.push(q,q+1,q+2,q,q+2,q+3);add(geo(p,i),'brass',0,0,0,1,1,1,0,Math.PI/2,0);
 }
 // Tall tapered scutum with raised bronze rim, a convex dark iron face and
 // genuine leaf relief. Shield bottom and both gauntlets connect to statue.
 const shield=[[-.73,1.34],[-.52,1.49],[.52,1.49],[.73,1.34],[.77,.72],[.64,-.79],[.47,-1.28],[0,-1.50],[-.47,-1.28],[-.64,-.79],[-.77,.72]];
 plate('brass',shield.map(([x,y])=>[x*.79,y*.82]),-.56,2.91,-.69,.24);
 plate('dark',shield.map(([x,y])=>[x*.79*.895,y*.82*.921]),-.56,2.91,-.835,.16);
 // Center relief branch pattern follows the broad curvature of the shield,
 // not a detached wreath several centimeters in front of it.
 for(const side of [-1,1]){
  let prev=[-.56+side*.055*.79,2.43,-.924];
  for(let j=0;j<7;j++){
   const t=(j+1)/7,xx=side*(.07+.39*Math.sin(t*Math.PI*.66))*.79,x=-.56+xx,y=2.43+t*.80,z=-.942+.055*Math.pow(Math.abs(xx)/.43,2),now=[x,y,z];
   bar('brass',prev,now,.017,5);prev=now;
   for(let k=0;k<2;k++){
    const sign=k?-.075:.10,sx=x+side*sign,sy=y+.064,zl=z-.012;
    add(leaf(),'brass',sx,sy,zl,.84,.84,.84,0,0,side*(k?-.69:.62));
   }
  }
 }
 plate('brass',[[0,-.15],[.12,-.08],[.12,.08],[0,.15],[-.12,.08],[-.12,-.08]],-.56,3.29,-.961,.095);
 // Three immutable material batches for both statues; no animated skeleton,
 // extra texture download, or per-frame work. All surfaces use arena PBR maps.
 const meshes={};
 for(const [key,b] of parts){const g=new T.BufferGeometry();g.name='eclipse sentinel '+key+' sculpt';g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));meshes[key]=g;}
 return meshes;
}
