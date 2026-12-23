import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from './dist/vendor/three.module.min.js';
import {makeArena} from './dist/arena.js';

const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const previous=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const digest=s=>createHash('sha256').update(s).digest('hex');
const vec=ns=>[...ns].map(n=>Math.round(n*1e5)).join(',');
const matrix=new T.Matrix4(),point=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
const byName=(rows,name)=>rows.filter(o=>o.name===name);
const near=(a,b,t=.003)=>Math.abs(a-b)<t;
const angle=i=>i*Math.PI/10;
function locate(rows,{i,x=0,y,z,w,h,d,name='BoxGeometry'}){
 const a=angle(i),X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a);
 const res=rows.find(b=>b.name===name&&near(b.p.x,X)&&near(b.p.y,y)&&near(b.p.z,Z)
   &&(w===undefined||near(b.s.x,w))&&(h===undefined||near(b.s.y,h))&&(d===undefined||near(b.s.z,d)));
 assert(res,'Missing structural component '+JSON.stringify({i,x,y,z,w,h,d,name}));return res;
}
function bounds(row,i){
 const a=angle(i),c=Math.cos(a),s=Math.sin(a);
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 const pos=row.mesh.geometry.getAttribute('position');
 for(let j=row.start??0;j<(row.start??0)+(row.count??pos.count);j++){
  point.fromBufferAttribute(pos,j).applyMatrix4(row.matrix);
  const v=[point.x*c-point.z*s,point.y,point.x*s+point.z*c];
  for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}
 }
 return {min,max};
}
function contact(a,b,i,label,tolerance=.005){
 const A=bounds(a,i),B=bounds(b,i);
 const overlap=[0,1,2].map(j=>Math.min(A.max[j],B.max[j])-Math.max(A.min[j],B.min[j]));
 assert(overlap.every(v=>v>=-tolerance),label+' detached: overlap '+overlap.map(v=>v.toFixed(4)).join(','));
 return overlap;
}
function bottom(row,i,val,label){assert(near(bounds(row,i).min[1],val,.025),label+' should seat at '+val);}
try{
 const arena=makeArena(T,new T.Scene()),stats=arena.audit,features=stats.architecture,rows=[],signature=[],lights=[],floor=[];
 let triangleCount=0,shadowCount=0,minRadial=Infinity,maxHeight=-Infinity,vertices=0;
 const structural=[];
 arena.group.traverse(o=>{
  if(o.isPointLight){lights.push(o);return;}
  if(!o.isInstancedMesh)return;
  const geometry=o.geometry,pos=geometry.getAttribute('position'),geo=digest(vec(pos.array)+'|'+(geometry.index?Array.from(geometry.index.array).join(','):'none'));
  triangleCount+=(geometry.index?.count??pos.count)*o.count/3;
  if(o.castShadow)shadowCount+=(geometry.index?.count??pos.count)*o.count/3;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix);matrix.decompose(p,q,s);
   const name=geometry.name||geometry.type;
   const record={mesh:o,name,matrix:matrix.clone(),p:p.clone(),s:s.clone(),q:q.clone()};
   rows.push(record);
   if(geometry.userData.eclipseWedges){
    for(const spec of geometry.userData.eclipseWedges){
     structural.push({...record,name:'eclipse seating wedge',start:spec.start,count:spec.count,p:new T.Vector3(0,spec.y,spec.r-21.75).applyMatrix4(matrix),s:new T.Vector3(2*spec.r*Math.tan(Math.PI/20),spec.h,spec.depth)});
    }
   }else structural.push(record);
   signature.push(name+' '+geo+' '+Number(o.castShadow)+Number(o.receiveShadow)+' '+vec(matrix.elements));
   if(geometry.userData.arenaSurface==='floor'){
    floor.push(o);assert(!o.castShadow&&o.receiveShadow);assert(!o.material.emissive?.getHex()||o.material.emissiveIntensity===0,'floor cannot imitate a permanent combat warning');
   }
   const r=Math.hypot(p.x,p.z);
   for(let j=0;j<pos.count;j++){
    point.fromBufferAttribute(pos,j).applyMatrix4(matrix);vertices++;
    assert(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z));
    if(geometry.userData.arenaSurface==='floor')assert(point.y<=.025,'floor surface protrudes');
    else if(point.y>.07){
     // An entire convex element lies outside the movement disc if all vertices
     // project past r=18 onto its local radial direction (stronger than vertex radii).
     const radial=(point.x*p.x+point.z*p.z)/r;
     minRadial=Math.min(minRadial,radial);
     assert(radial>18,'architecture intrudes into the clear practice disc');
     maxHeight=Math.max(maxHeight,point.y);
    }
   }
  }
 });
 assert.equal(arena.radius,18);assert.equal(stats.floorY,0);assert.equal(stats.style,'Eclipse Crucible');
 assert.equal(stats.bays,20);assert.equal(stats.instances,rows.length);assert.equal(stats.mainTriangles,triangleCount);assert.equal(stats.shadowTriangles,shadowCount);
 assert.equal(stats.batchCount,arena.group.children.filter(o=>o.isInstancedMesh||o.isPoints).length);
 // The approved v1 frozen fixture used 55 batches / 98,540 triangles.
 // This successor explicitly accepts more visible masonry and static statue
 // sculpture, but keeps no more than 63 arena draws and a measured ceiling.
 // Actual surface/clearance/seam tests below stay intact.
 const hasSentinels=byName(rows,'eclipse sentinel iron sculpt').length>0;
 const hasFlames=stats.ambientFlameCards!==undefined;
 const expected=hasFlames?{batchCount:57,instances:5445,mainTriangles:119016,shadowTriangles:37636}:
   hasSentinels?{batchCount:57,instances:5419,mainTriangles:119612,shadowTriangles:37636}:
   {batchCount:62,instances:5533,mainTriangles:113972,shadowTriangles:30564};
 for(const [k,v] of Object.entries(expected))assert.equal(stats[k],v,'exact accepted v2 '+k);
 assert(stats.batchCount<=63&&stats.mainTriangles<121000&&stats.shadowTriangles<39000,'revised bounded arena art budget');
 assert.equal(floor.length,4);
 assert.deepEqual(features,{bays:20,seatingRows:152,upperArcades:12,lowerArcades:19,ruinedUpperBays:7,sentinelStatues:2,primaryGateSector:2,winches:2,counterweights:2,ribs:5,banners:5,braziers:10});
 assert.equal(byName(rows,'eclipse lower voussoir').length,19);
 assert.equal(byName(rows,'eclipse upper arch').length,12);
 assert.equal(byName(rows,'eclipse grand voussoir').length,1);
 assert.equal(byName(rows,'eclipse damaged vault rib').length,5);
 assert.equal(byName(rows,'eclipse tattered banner').length,5);
 if(hasSentinels){
  for(const mat of ['iron','dark','brass','cape'])assert.equal(byName(rows,'eclipse sentinel '+mat+' sculpt').length,2,'paired sentinel sculpt '+mat);
 }else{
  assert.equal(byName(rows,'eclipse crested helm').length,2);
  assert.equal(byName(rows,'eclipse guardian shield').length,4);
 }
 if(hasFlames){
  const cards=rows.filter(r=>r.mesh.name==='Eclipse live flame and smoke');
  assert.equal(cards.length,stats.ambientFlameCards);assert(cards.length>20&&cards.length<=96);
  assert(cards.every(r=>!r.mesh.castShadow&&r.mesh.material.transparent&&!r.mesh.material.depthWrite&&r.p.y>1.0),'depth-tested ambient cards, no shadow passes');
 }
 assert.equal(byName(rows,'eclipse open brazier rim').length,10);
 assert.equal(lights.length,2);
 for(const i of [0,10]){
  const a=angle(i),x=3*Math.cos(a)+19.16*Math.sin(a),z=19.16*Math.cos(a)-3*Math.sin(a);
  const light=lights.find(l=>near(l.position.x,x)&&near(l.position.y,1.2)&&near(l.position.z,z));
  assert(light&&!light.castShadow,'existing furnace light location and shadow contract retained');
 }
 const rubble=rows.filter(r=>r.name==='IcosahedronGeometry'&&r.p.y<.35);
 assert.equal(rubble.length,102);
 for(const r of rubble)bottom(r,0,-.017,'rubble');
 let seats=0,lowerSupports=0,upperSupports=0,ruinSupports=0;
 for(let i=0;i<20;i++){
  const base=locate(structural,{i,y:.30,z:20.27,h:.60,name:'eclipse seating wedge'});
  const apron=locate(structural,{i,y:.71,z:21.04,h:.27,name:'eclipse seating wedge'});
  const cap=locate(structural,{i,y:.89,z:20.88,h:.10,name:'eclipse seating wedge'});
  bottom(base,i,0,'lower foundation');contact(base,apron,i,'foundation / apron',.02);contact(apron,cap,i,'apron / coping',.02);
  if(i===2)continue;
  const arc=locate(structural,{i,y:2.80,z:21.75,name:'eclipse lower voussoir'});
  for(const side of [-1,1]){
   const foot=locate(structural,{i,x:side*2.61,y:1.055,z:21.3,w:1.43,h:.27});
   const capital=locate(structural,{i,x:side*2.61,y:2.75,z:21.64,w:1.43,h:.22});
   contact(cap,foot,i,'lower pier foundation');contact(capital,arc,i,'seated lower arch');lowerSupports+=2;
   const courses=rows.filter(b=>b.name==='BoxGeometry'&&near(b.s.x,1.20)&&near(b.s.z,1.55)&&Math.hypot(b.p.x-(side*2.61*Math.cos(angle(i))+21.75*Math.sin(angle(i))),b.p.z-(21.75*Math.cos(angle(i))-side*2.61*Math.sin(angle(i))))<.004).sort((a,b)=>a.p.y-b.p.y);
   assert.equal(courses.length,3);
   contact(foot,courses[0],i,'first pier course');
   for(let j=1;j<courses.length;j++)contact(courses[j-1],courses[j],i,'stacked pier courses');
   contact(courses.at(-1),capital,i,'pier capital');
  }
  const lintel=locate(structural,{i,y:5.35,z:22.05,h:.28,name:'eclipse seating wedge'});
  contact(arc,lintel,i,'arch joined to seating lintel');
  let prior=lintel;
  for(let j=0;j<8;j++){
   const front=22.48+j*1.02,h=5.43+j*.45+.28,r=front+.51;
   const foundation=locate(structural,{i,y:h/2,z:r,h,name:'eclipse seating wedge'});
   const tread=locate(structural,{i,y:h+.07,z:r,h:.15,name:'eclipse seating wedge'});
   const rim=locate(structural,{i,y:h+.15,z:front+.12,h:.11,name:'eclipse seating wedge'});
   bottom(foundation,i,0,'terrace structural fill');contact(prior,foundation,i,'seating continuity');contact(foundation,tread,i,'tread seated on fill');contact(tread,rim,i,'tread lip attached');prior=foundation;seats++;
  }
  const outerWall=locate(structural,{i,y:4.54,z:31.08,h:9.08,name:'eclipse seating wedge'});
  const upperCop=locate(structural,{i,y:9.14,z:31.08,h:.22,name:'eclipse seating wedge'});
  bottom(outerWall,i,0,'outer wall foundation');contact(prior,outerWall,i,'outer wall seats behind last terrace');contact(outerWall,upperCop,i,'outer coping');
  const complete=![0,5,6,10,14,15,19].includes(i);
  if(complete){
   const upper=locate(structural,{i,y:12.59,z:31.08,name:'eclipse upper arch'});
   const upperLintel=locate(structural,{i,y:16.12,z:31.08,h:.35});
   for(const side of [-1,1]){
    const cp=locate(structural,{i,x:side*3.34,y:12.60,z:31.08,w:1.96,h:.23});
    contact(cp,upper,i,'upper arch seated');upperSupports++;
   }
   contact(upper,upperLintel,i,'upper arch crown to lintel');
  }else{
   for(const side of [-1,1])if(!(side===1&&i%2===0)){
    const r0=locate(structural,{i,x:side*3.34,y:12.8,z:31.08,w:1.36,h:.49});
    const cp=locate(structural,{i,x:side*3.34,y:12.60,z:31.08,w:1.96,h:.23});
    contact(cp,r0,i,'damaged springer anchored');let prev=r0;
    for(let j=1;j<3;j++){
     const part=locate(structural,{i,x:side*(3.34-j*.26),y:12.8+j*.4,z:31.08,w:1.36-j*.13,h:.49});
     contact(prev,part,i,'successive damaged springers');prev=part;ruinSupports++;
    }
   }
  }
  if([0,4,8,13,17].includes(i)){
   const rib=locate(structural,{i,y:9.08,z:31.08,name:'eclipse damaged vault rib'});
   contact(upperCop,rib,i,'vault rib seated in gallery cap');
  }
  if([1,5,9,13,16].includes(i)){
   const banner=locate(structural,{i,y:4.16,z:21.765,name:'eclipse tattered banner'});
   const rod=locate(structural,{i,y:5.64,z:21.87,w:1.85,h:.12});
   contact(banner,rod,i,'banner attached to lintel rod');
  }
 }
 assert.equal(seats,152);assert.equal(lowerSupports,76);assert.equal(upperSupports,24);assert(ruinSupports>=16);
 const i=2,grand=locate(structural,{i,y:4.68,z:22.27,name:'eclipse grand voussoir'});
 for(const side of [-1,1]){
  const x=side*3.18;
  const capital=locate(structural,{i,x,y:4.59,z:22.27,w:1.57,h:.26});
  contact(capital,grand,i,'monumental portal springer seated');
  const tower=locate(structural,{i,x:side*3.64,y:5.69,z:21.92,w:.64,h:9.62});
  const footing=locate(structural,{i,x:side*3.64,y:.45,z:21.5,w:1.54,h:.90});
  bottom(footing,i,0,'winch foundation');contact(footing,tower,i,'supported gate tower');
  const pulley=locate(structural,{i,x:side*3.64,y:9.05,z:21.05,w:1.02,h:1.02,name:'eclipse radial disc'});
  const weight=locate(structural,{i,x:side*3.64,y:4.72,z:20.94,w:1.07,h:1.26,name:'CylinderGeometry'});
  const cable=locate(structural,{i,x:side*3.64+.28,y:(9.05+4.72+.63)/2-.012,z:20.94,w:.062,h:9.05-4.72-.59});
  contact(pulley,cable,i,'hanging cable meets pulley');contact(cable,weight,i,'hanging cable meets counterweight');
  const sx=side*(hasSentinels?4.80:5.35),sz=hasSentinels?19.30:20.70;
  const pedestal=locate(structural,{i,x:sx,y:.20,z:sz,w:hasSentinels?1.91:1.78,h:.4});
  const statueBase=locate(structural,{i,x:sx,y:.74,z:sz,w:hasSentinels?1.63:1.45,h:.72});
  const statueCap=locate(structural,{i,x:sx,y:1.14,z:sz,w:hasSentinels?1.81:1.63,h:.15});
  const footPlate=locate(structural,{i,x:sx,y:1.27,z:sz,w:hasSentinels?1.58:1.31,h:.15});
  bottom(pedestal,i,0,'statue pedestal foundation');contact(pedestal,statueBase,i,'plinth support');
  contact(statueBase,statueCap,i,'plinth cap');contact(statueCap,footPlate,i,'statue base plate',.01);
  if(hasSentinels){
    const sole=locate(structural,{i,x:sx,y:0,z:sz,name:'eclipse sentinel dark sculpt'});
    const torso=locate(structural,{i,x:sx,y:0,z:sz,name:'eclipse sentinel iron sculpt'});
    const crest=locate(structural,{i,x:sx,y:0,z:sz,name:'eclipse sentinel brass sculpt'});
    const cape=locate(structural,{i,x:sx,y:0,z:sz,name:'eclipse sentinel cape sculpt'});
    bottom(sole,i,1.345,'static sentinel double sole rests on plinth');
    contact(footPlate,sole,i,'static sentinel plinth actual geometry');contact(sole,torso,i,'sculpted armor support');
    contact(torso,crest,i,'forged helmet and shield relief');contact(torso,cape,i,'cape anchored to shoulders');
    assert(bounds(crest,i).max[1]>6.60&&bounds(crest,i).max[1]<6.72,'transverse crest hero silhouette');
    const p=sole.mesh.geometry.getAttribute('position');for(const foot of [-1,1]){
      let contacts=0;for(let v=0;v<p.count;v++){
       if(Math.abs(p.getY(v)-1.345)<.0001&&Math.abs(p.getX(v)-foot*.36)<.30)contacts++;
      }
      assert(contacts>=5,'actual boot vertices rest on plinth '+side+'/'+foot);
    }
  }else for(const foot of [-1,1]){
   const boot=locate(structural,{i,x:sx+foot*.3,y:1.43,z:sz-.11,w:.43,h:.20});
   contact(footPlate,boot,i,'guardian boot on plinth');
  }
 }

 // The exact sector wedges share each radial corner with the adjacent sector.
 // Verify the actual transformed front/back and top/bottom edge vertices,
 // not metadata width; the only deliberate cavea gap is the central gate sector.
 let seamParts=0,maxSeam=0,seamVertices=0;
 const wedgeNames=[...new Set(rows.filter(o=>o.mesh.geometry.userData.eclipseWedges).map(o=>o.name))];
 const rowAt=(name,i)=>rows.find(r=>r.name===name&&near(r.p.x,21.75*Math.sin(angle(i)))&&near(r.p.z,21.75*Math.cos(angle(i))));
 const edge=(r,spec,side)=>{
   const a=r.mesh.geometry.getAttribute('position'),out=[];
   for(let j=spec.start;j<spec.start+spec.count;j++)if(Math.sign(a.getX(j))===side){
      const v=new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(r.matrix);
      if(!out.some(o=>o.distanceTo(v)<1e-6))out.push(v);
   }
   assert.equal(out.length,4,'four actual edge corners');return out;
 };
 for(const name of wedgeNames){
  const fullRing=['eclipse lower foundation','eclipse lower apron','eclipse lower coping'].includes(name);
  for(let i=0;i<20;i++){
   const next=(i+1)%20,A=rowAt(name,i),B=rowAt(name,next);
   if(!fullRing&&(i===2||next===2)){assert(!A||!B,'only gate interrupts cavea');continue;}
   assert(A&&B,'unexpected missing sector '+name+' '+i);
   const parts=A.mesh.geometry.userData.eclipseWedges;
   assert.equal(parts.length,B.mesh.geometry.userData.eclipseWedges.length);
   for(let j=0;j<parts.length;j++){
    const left=edge(A,parts[j],1),right=edge(B,B.mesh.geometry.userData.eclipseWedges[j],-1);
    for(const v of left){
     const nearest=Math.min(...right.map(w=>v.distanceTo(w)));
     assert(nearest<.00003,'radial seam detached '+name+' sector '+i+' part '+j+' by '+nearest);
     maxSeam=Math.max(maxSeam,nearest);seamVertices++;
    }
    seamParts++;
   }
  }
 }
 assert.equal(seamParts,564);assert.equal(seamVertices,2256);
 for(let i=0;i<20;i++){
   const joint=locate(structural,{i:i+.5,y:3.065,z:22.07,w:.78,h:4.29});
   const coping=locate(structural,{i,y:.89,z:20.88,h:.10,name:'eclipse seating wedge'});
   const neighboring=i===2?(i+1)%20:i;
   const lintel=locate(structural,{i:neighboring,y:5.35,z:22.05,h:.28,name:'eclipse seating wedge'});
   contact(joint,coping,i+.5,'seam buttress grounded on coping');
   contact(joint,lintel,i+.5,'seam buttress reaches a seating lintel');
 }

 // Additional masonry support regression, not merely higher polygon count.
 let lowerPilasters=0,upperSeamPiers=0,slabSupports=0;
 for(let k=0;k<20;k++){
  const seam=k+.5,base=locate(structural,{i:seam,x:0,y:1.02,z:20.54,w:1.52,h:.29});
  const coping=locate(structural,{i:k,y:.89,z:20.88,h:.1,name:'eclipse seating wedge'});
  contact(base,coping,seam,'new lower pilaster sits on existing coping',.04);
  const foot=locate(structural,{i:seam,x:0,y:1.29,z:20.58,w:1.23,h:.31});
  const shaft=locate(structural,{i:seam,x:0,y:3.10,z:20.65,w:1.02,h:3.42});
  const cap=locate(structural,{i:seam,x:0,y:4.97,z:20.73,w:1.31,h:.31});
  contact(base,foot,seam,'lower masonry podium');contact(foot,shaft,seam,'lower shaft grounded');
  contact(shaft,cap,seam,'lower upper cornice');lowerPilasters++;
  if(k===2)continue;
  const seamA=angle(seam),X=(31.08+.46)*Math.sin(seamA),Z=(31.08+.46)*Math.cos(seamA);
  const pier=rows.find(row=>row.name==='BoxGeometry'&&near(row.s.x,1.02)&&near(row.s.z,2.0)&&near(row.p.x,X)&&near(row.p.z,Z));
  assert(pier,'Missing new full depth upper seam pier '+k);
  assert(near(bounds(pier,seam).min[1],9.24,.025));
  const cop=locate(structural,{i:k,y:9.14,z:31.08,h:.22,name:'eclipse seating wedge'});
  contact(pier,cop,seam,'upper wall seam pier grounded in cavea');upperSeamPiers++;
  for(let j=0;j<8;j++){
   const fr=22.48+j*1.02,h=5.43+j*.45+.28,r=fr+.51;
   const angle= k*Math.PI/10, c=Math.cos(angle),si=Math.sin(angle);
   const tread=locate(structural,{i:k,y:h+.07,z:r,h:.15,name:'eclipse seating wedge'});
   const slabs=rows.filter(q=>q.name==='BoxGeometry'&&near(q.s.y,.072)&&near(q.s.z,.98)&&near(q.p.z*c+q.p.x*si,r)&&near(q.p.y,h+.132));
   assert(slabs.length>=3,'row has individual seat slabs');
   for(const slab of slabs){contact(slab,tread,k,'individual stone slab intersects structural tread');slabSupports++;}
  }
 }
 assert.equal(lowerPilasters,20);assert.equal(upperSeamPiers,19);
 // Each raised ashlar veneer should touch actual structural surfaces. Use
 // exact transformed geometry ray tests or points inside true BoxGeometry,
 // not a permissive object-origin proximity or material-name assertion.
 const supportRows=rows.filter(r=>!r.mesh.material.transparent&&r.name!=='eclipse chamfered ashlar course'&&(r.mesh.castShadow||r.name==='BoxGeometry'||r.name.startsWith('eclipse lower coping')));
 const supportEntries=supportRows.map(r=>{
  const geo=r.mesh.geometry;geo.computeBoundingBox();
  const b=geo.boundingBox.clone().applyMatrix4(r.matrix),m=new T.Mesh(geo,r.mesh.material);
  m.matrixAutoUpdate=false;m.matrixWorld.copy(r.matrix);
  return {r,m,b,inverse:r.matrix.clone().invert()};
 });
 const stoneRows=byName(rows,'eclipse chamfered ashlar course'),ray=new T.Raycaster(),p0=new T.Vector3(),p1=new T.Vector3(),dir=new T.Vector3(),local=new T.Vector3();
 let supportedStones=0,stoneFailures=[];
 for(const stone of stoneRows){
  const bb=stone.mesh.geometry.boundingBox??(stone.mesh.geometry.computeBoundingBox(),stone.mesh.geometry.boundingBox);
  const world=bb.clone().applyMatrix4(stone.matrix).expandByScalar(.037);
  const possible=supportEntries.filter(e=>e.b.intersectsBox(world));
  let supported=false;
  // Face-depth samples overlap the true supporting stone at the back.
  for(const [x,y] of [[0,0],[-.30,-.30],[-.30,.30],[.30,-.30],[.30,.30]]){
   p0.set(x,y,-.5).applyMatrix4(stone.matrix);p1.set(x,y,.5).applyMatrix4(stone.matrix);
   const len=p0.distanceTo(p1);dir.copy(p1).sub(p0).normalize();ray.set(p0,dir);ray.near=0;ray.far=len+.018;
   for(const e of possible){
    if(!ray.ray.intersectsBox(e.b))continue;
    if(e.r.mesh.geometry.type==='BoxGeometry'){
     local.copy(p1).applyMatrix4(e.inverse);
     if(e.r.mesh.geometry.boundingBox.containsPoint(local)){supported=true;break;}
    }
    if(ray.intersectObject(e.m,false).length){supported=true;break;}
   }
   if(supported)break;
  }
  if(!supported){
   // Crown masonry cap may be supported vertically, unlike a veneer.
   p0.set(0,-.50,0).applyMatrix4(stone.matrix).add(new T.Vector3(0,.016,0));
   ray.set(p0,new T.Vector3(0,-1,0));ray.far=.071;
   if(possible.some(e=>ray.ray.intersectsBox(e.b)&&ray.intersectObject(e.m,false).length))supported=true;
  }
  if(supported)supportedStones++;
  else stoneFailures.push({position:stone.p.toArray(),scale:stone.s.toArray()});
 }
 // Audit exposes every disconnected candidate rather than allowing hidden
 // visual artifacts to pass as decoration.
 assert.deepEqual(stoneFailures,[],'unsupported new ashlar blocks');
 // A specific device-render defect: statue neck/helmet was intersecting
 // adjacent cavea coping at 20.815m in front of the torso. Assert the actual
 // transformed upper sculpture vertices stay entirely in front of that
 // sector-independent minimum surface radius, not just their center point.
 let guardianUpperRadius=0,guardianUpperVertices=0,guardianMinRadius=Infinity;
 if(hasSentinels){
  for(const row of rows.filter(r=>r.name.startsWith('eclipse sentinel '))){
   const p=row.mesh.geometry.getAttribute('position');
   for(let j=0;j<p.count;j++){
    point.fromBufferAttribute(p,j).applyMatrix4(row.matrix);const r=Math.hypot(point.x,point.z);
    if(point.y>.07)guardianMinRadius=Math.min(guardianMinRadius,r);
    if(point.y>=5){guardianUpperRadius=Math.max(guardianUpperRadius,r);guardianUpperVertices++;}
   }
  }
  assert(guardianUpperVertices>5000&&guardianUpperRadius<20.815-.04,'all neck/helmet/upper-body vertices clear the terrace coping');
  assert(guardianMinRadius>18.35,'statue moved closer but remains outside playable radius');
 }
 const lightSignature=lights.map(l=>vec(l.position.toArray())).sort();
 const layoutSignature=digest(signature.sort().concat(lightSignature).join('\n'));
 // Exact geometry+instance+light-placement signatures for measured design variants.
 // The photo-floor revision intentionally narrows the twelve inset radial spokes,
 // so it has its own accepted signature, not a relaxed geometry comparison.
 const signatures={masonry:'ce3a83fc5a87d204a27338d27fe1102898b7284b88fc13437a63d7900eb67a02',sentinel:'a399647f2c025ab2c138403ae053c85a49090b02946954f982b86c9628fef9d2',flame:'fb83fd81422c560fb9486353a34a116c0ac3f014abf9a9432a430baa0cc0c5e6','masonry-photo':'5959e216a0b36b6d1f80c76ef31d25587acc46e969bee931b98540873fb1d2cc','flame-photo':'51c2861ddac0b26d1b8c4ab607a77f62fe1c1be6da8ccb28b39de33f9d68a299'};
 const stage=(hasFlames?'flame':hasSentinels?'sentinel':'masonry')+(stats.texture?.source?.startsWith('Poly Haven CC0 photo-derived PBR')?'-photo':'');
 assert(signatures[stage],'unrecognized geometry/material variant '+stage);
 assert.equal(layoutSignature,signatures[stage],'frozen accepted v2 '+stage+' layout signature');
 assert(maxHeight>16&&maxHeight<17&&minRadial>18.35);
 console.log(JSON.stringify({layoutSignature,vertices,mainTriangles:stats.mainTriangles,shadowTriangles:stats.shadowTriangles,batches:stats.batchCount,instances:stats.instances,minRadial,maxHeight,lowerSupports,seats,upperSupports,ruinSupports,seamParts,seamVertices,maxSeam,lights:lights.length,rubble:rubble.length,lowerPilasters,upperSeamPiers,slabSupports,supportedStones,totalStones:stoneRows.length,guardianUpperRadius,guardianUpperVertices,guardianMinRadius}));
}finally{globalThis.document=previous;}
