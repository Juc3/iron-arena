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
 assert.equal(stats.batchCount,55);assert.equal(stats.instances,2617);assert.equal(stats.mainTriangles,98540);assert.equal(stats.shadowTriangles,33140);
 assert(stats.batchCount<=56&&stats.mainTriangles<101000&&stats.shadowTriangles<34000,'mobile architecture budget');
 assert.equal(floor.length,4);
 assert.deepEqual(features,{bays:20,seatingRows:152,upperArcades:12,lowerArcades:19,ruinedUpperBays:7,sentinelStatues:2,primaryGateSector:2,winches:2,counterweights:2,ribs:5,banners:5,braziers:10});
 assert.equal(byName(rows,'eclipse lower voussoir').length,19);
 assert.equal(byName(rows,'eclipse upper arch').length,12);
 assert.equal(byName(rows,'eclipse grand voussoir').length,1);
 assert.equal(byName(rows,'eclipse damaged vault rib').length,5);
 assert.equal(byName(rows,'eclipse tattered banner').length,5);
 assert.equal(byName(rows,'eclipse crested helm').length,2);
 assert.equal(byName(rows,'eclipse guardian shield').length,4);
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
  const sx=side*5.35;
  const pedestal=locate(structural,{i,x:sx,y:.20,z:20.7,w:1.78,h:.4});
  const statueBase=locate(structural,{i,x:sx,y:.74,z:20.7,w:1.45,h:.72});
  const statueCap=locate(structural,{i,x:sx,y:1.14,z:20.7,w:1.63,h:.15});
  const footPlate=locate(structural,{i,x:sx,y:1.27,z:20.7,w:1.31,h:.15});
  bottom(pedestal,i,0,'statue pedestal foundation');contact(pedestal,statueBase,i,'plinth support');
  contact(statueBase,statueCap,i,'plinth cap');contact(statueCap,footPlate,i,'statue base plate',.01);
  for(const foot of [-1,1]){
   const boot=locate(structural,{i,x:sx+foot*.3,y:1.43,z:20.59,w:.43,h:.20});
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

 const lightSignature=lights.map(l=>vec(l.position.toArray())).sort();
 const layoutSignature=digest(signature.sort().concat(lightSignature).join('\n'));
 // Frozen, actual geometry signature includes all 55 instanced/particle batches
 // (particles are animated and excluded from the static instance digest), protecting
 // placement and clear movement disc from incidental material changes.
 assert.equal(layoutSignature,'7df1896e571a1da1bb5ce14bafe3dbcda9af6321cbab7647e0d9cbbcf23fa92c','frozen Eclipse architecture/floor signature');
 assert(maxHeight>16&&maxHeight<17&&minRadial>18.35);
 console.log(JSON.stringify({layoutSignature,vertices,mainTriangles:stats.mainTriangles,shadowTriangles:stats.shadowTriangles,batches:stats.batchCount,instances:stats.instances,minRadial,maxHeight,lowerSupports,seats,upperSupports,ruinSupports,seamParts,seamVertices,maxSeam,lights:lights.length,rubble:rubble.length}));
}finally{globalThis.document=previous;}
