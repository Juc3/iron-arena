/** Ironroot March — original static forest, rooted shrine frame and scenic
 * carved fallen statue. Screen-plan layout uses u,v metres, not gameplay
 * state. Only the conservative low statue box is inside walkable union.
 * Original deterministic branch/leaf/crag mesh generation. Scanned bark &
 * rock surfaces: Poly Haven CC0, exact provenance in ironroot-forest-assets.
 */
import {ironrootTerrainHeight} from './ironroot-terrain.js';
const Q=Math.SQRT1_2,TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rand(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
const pUV=(T,u,v,y)=>new T.Vector3((v-u)*Q,y,(v+u)*Q);
const uvOf=p=>({u:(p.z-p.x)*Q,v:(p.x+p.z)*Q});
function lerp(a,b,t){return a+(b-a)*t;}
function makeBatch(T){
 const pos=[],tex=[],colors=[],indices=[],seams=[];
 const add=(p,u,v,c)=>{const i=pos.length/3;pos.push(p.x,p.y,p.z);tex.push(u,v);colors.push(c[0],c[1],c[2]);return i;};
 function tri(a,b,c){indices.push(a,b,c);}
 function addGeometry(g,m,color,tiles=1){
  const p=g.attributes.position,uv=g.attributes.uv,offset=pos.length/3,v=new T.Vector3();
  for(let i=0;i<p.count;i++)add(v.fromBufferAttribute(p,i).applyMatrix4(m),uv?uv.getX(i)*tiles:v.x/3,uv?uv.getY(i)*tiles:v.z/3,color);
  if(g.index)for(let i=0;i<g.index.count;i++)indices.push(offset+g.index.getX(i));else for(let i=0;i<p.count;i++)indices.push(offset+i);
 }
 function mesh(group,material,name,cast=true){if(!indices.length)return null;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const n=g.attributes.normal,tmp=new T.Vector3(),nb=new T.Vector3();for(const [a,b] of seams){tmp.fromBufferAttribute(n,a);nb.fromBufferAttribute(n,b);tmp.add(nb).normalize();n.setXYZ(a,tmp.x,tmp.y,tmp.z);n.setXYZ(b,tmp.x,tmp.y,tmp.z);}n.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();const o=new T.Mesh(g,material);o.name=name;o.castShadow=cast;o.receiveShadow=true;o.userData.ironrootScenic=true;group.add(o);return o;
 }
 return {add,tri,addGeometry,mesh,seams,vertexCount:()=>pos.length/3,triangleCount:()=>indices.length/3};
}
function shade(T,hex,gain=1){const c=new T.Color(hex);return [c.r*gain,c.g*gain,c.b*gain];}
const barkTint=(t,j,phase,wet=false)=>{const k=(wet?.64:.76)+.13*t+.09*Math.sin(j*.57+phase);return [clamp(k,.45,1),clamp(k*.86,.40,1),clamp(k*.72,.36,1)];};
/** Non-spherical, tapered curving tube with circumferential bark ridges,
 * fork flares and longitudinal UV in actual metres. Duplicate UV seam is
 * averaged after normals, so the mapped bark does not have a hard seam. */
function tube(T,batch,points,{sides=12,segments=12,seed=11,wet=false,ridge=.15}={}){
 const r=rand(seed),phase=r()*TAU,phase2=r()*TAU,offsets=points.map(x=>x[3]);
 const curve=new T.CatmullRomCurve3(points.map(x=>pUV(T,x[0],x[1],x[2])),false,'centripetal');
 const rings=[],last=new T.Vector3(),p=new T.Vector3(),axis=new T.Vector3(),ref=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();let distance=0;let previousBasis=null;
 for(let k=0;k<=segments;k++){
  const t=k/segments;curve.getPoint(t,p);curve.getTangent(t,axis).normalize();if(k)distance+=p.distanceTo(last);last.copy(p);
  // Parallel-transport the previous normal to avoid sudden twisting at
  // steep bends in horizontal roots and near-vertical trunk forks.
  if(previousBasis){normal.copy(previousBasis).addScaledVector(axis,-previousBasis.dot(axis));if(normal.lengthSq()<.001)normal.set(1,0,0).addScaledVector(axis,-axis.x);normal.normalize();}
  else{ref.set(Math.abs(axis.y)>.94?1:0,Math.abs(axis.y)>.94?0:1,0);normal.crossVectors(axis,ref).normalize();}
  b.crossVectors(axis,normal).normalize();previousBasis=normal.clone();
  const q=t*(offsets.length-1),i=Math.min(offsets.length-2,Math.floor(q)),s=q-i;const radius=Math.max(.006,lerp(offsets[i],offsets[i+1],s));
  const ring=[];
  for(let j=0;j<=sides;j++){
   const a=(j===sides?0:j/sides*TAU),rr=radius*(1+ridge*Math.sin(a*5+phase+t*1.45)+ridge*.48*Math.sin(a*9+phase2-t*2.5)+ridge*.40*Math.cos(a*3-phase+t*.8));
   const v=p.clone().addScaledVector(normal,Math.cos(a)*rr).addScaledVector(b,Math.sin(a)*rr*(1+.08*Math.cos(t*3+phase)));
   ring.push(batch.add(v,(j/sides)*TAU*radius*.82+phase*.16,distance+phase2*.24,barkTint(t,j===sides?0:j,phase,wet)));
  }
  batch.seams.push([ring[0],ring[sides]]);rings.push(ring);
  if(k)for(let j=0;j<sides;j++){const a=rings[k-1][j],b=rings[k-1][j+1],c=ring[j],d=ring[j+1];batch.tri(a,b,c);batch.tri(b,d,c);}
 }
 const end=rings.at(-1),cap=batch.add(curve.getPoint(1),.5,distance,barkTint(1,0,phase,wet));for(let j=0;j<sides;j++)batch.tri(end[j],end[j+1],cap);
 return curve;
}
/** Decorative upper-tree cutaway only. Reuses exact original vertex and
 * normal buffers, splits triangle indices by height without moving them.
 * Leaves and these high woody branches can yield to the camera; physical
 * roots and low trunk remain. Only the shrine landmark needs this. */
function separateUpperCrown(T,mesh,canopy,threshold){
 if(!mesh?.geometry?.index)return;const g=mesh.geometry,p=g.attributes.position,lower=[],upper=[];
 for(let i=0;i<g.index.count;i+=3){const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2);((p.getY(a)+p.getY(b)+p.getY(c))/3>=threshold?upper:lower).push(a,b,c);}
 if(!lower.length||!upper.length)return;
 function part(list){const a=new T.BufferGeometry();for(const [key,x]of Object.entries(g.attributes))a.setAttribute(key,x);a.setIndex(list);const box=new T.Box3(),v=new T.Vector3();for(const i of list)box.expandByPoint(v.fromBufferAttribute(p,i));a.boundingBox=box;a.boundingSphere=box.getBoundingSphere(new T.Sphere());return a;}
 mesh.geometry=part(lower);mesh.name+=' · permanent lower trunk';const top=new T.Mesh(part(upper),mesh.material);top.name='Ironroot shrine upper decorative crown wood';top.castShadow=mesh.castShadow;top.receiveShadow=mesh.receiveShadow;top.userData.ironrootScenic=true;canopy.add(top);
 g.dispose();
}
const LEAF_COLORS=[0x8d381f,0xa24a26,0x74321e,0xb8602d,0x8e4528,0xa35c33,0xb64d22,0x7c4128,0x6d3926,0xc17b37];
const PINE_COLORS=[0x1b3328,0x263d2c,0x304733,0x172d23,0x354d36,0x233d2d,0x293c29];
/** A lobed deciduous leaf with a real curled center rib, serrated silhouette
 * and individual petiole direction. No sphere or billboard canopy. */
function leaf(T,batch,center,dir,length,width,hex,r){
 const d=dir.clone().normalize(),side=new T.Vector3().crossVectors(d,Math.abs(d.y)>.93?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
 side.applyAxisAngle(d,(r()-.5)*2.1);const normal=new T.Vector3().crossVectors(side,d).normalize();
 const shape=[[0,0],[-.60,.27],[-1,.51],[-.55,.77],[0,1],[.55,.77],[1,.51],[.60,.27]];
 const start=center.clone().addScaledVector(d,-length*.43),tone=shade(T,hex,.82+r()*.25),mid=start.clone().addScaledVector(d,length*.5).addScaledVector(normal,width*.22),m=batch.add(mid,.5,.5,tone.map(c=>c*1.08));
 const ids=shape.map(([x,y],i)=>batch.add(start.clone().addScaledVector(d,length*y).addScaledVector(side,width*x*.5).addScaledVector(normal,width*.06*Math.sin((y-.2)*Math.PI)*Math.abs(x)),x*.5+.5,y,tone.map(c=>c*(.82+.15*Math.sin(i*1.7+length)))));
 for(let i=0;i<ids.length;i++)batch.tri(m,ids[i],ids[(i+1)%ids.length]);
}
function twigLeaves(T,bark,foliage,base,tip,seed,density,leafSize=1){
 const r=rand(seed),du=tip[0]-base[0],dv=tip[1]-base[1],dy=tip[2]-base[2];
 // Tiny tapering woody stems carry groups of real-shaped leaves. Branch
 // ends are not buried in a solid blob; silhouette has holes and twigs.
 tube(T,bark,[[...base,.024*leafSize],[base[0]+du*.5,base[1]+dv*.5,base[2]+dy*.64,.015*leafSize],[...tip,.004]],{sides:5,segments:4,seed,ridge:.08});
 for(let j=0;j<density;j++){
  const t=.12+.91*r(),a=r()*TAU,rad=(.10+.36*r())*leafSize*(.55+.45*Math.sin(t*Math.PI));
  const c=pUV(T,base[0]+du*t+Math.cos(a)*rad,base[1]+dv*t+Math.sin(a)*rad,base[2]+dy*t+(r()-.4)*.31*leafSize);
  const axis=pUV(T,Math.cos(a)*.86+du*.13,Math.sin(a)*.86+dv*.13,(r()-.42)*.95+.09).normalize();
  leaf(T,foliage,c,axis,(.23+r()*.28)*leafSize,(.15+r()*.15)*leafSize,LEAF_COLORS[(r()*LEAF_COLORS.length)|0],r);
 }
}
function createOak(T,group,barkMat,leafMat,spec,heightAt){
 const {u,v,h,radius,spread,seed,branches=8,detail=1,shrine=false}=spec,r=rand(seed),rootA=makeBatch(T),wood=makeBatch(T),leaves=makeBatch(T),ground=heightAt(u,v),yaw=r()*TAU;
 const leanU=Math.cos(yaw)*.62,leanV=Math.sin(yaw)*.62,point=(t,dr=1)=>[u+leanU*t*dr+.16*Math.sin(t*7+seed),v+leanV*t*dr+.12*Math.cos(t*5+seed),ground+h*t];
 const trunk=[[u,v,ground-.23,radius*1.30],[u+.09,v-.10,ground+.22,radius*1.10],[...point(.14),radius*.87],[...point(.32),radius*.70],[...point(.52),radius*.56],[...point(.71),radius*.39],[...point(.87),radius*.20],[...point(.99),.035]];
 const c=tube(T,wood,trunk,{sides:Math.round(18+6*detail),segments:22,seed,wet:true,ridge:.19});
 // Buttress roots read as real twisting raised woody ridges, rather than
 // thick cylinder legs. All visual roots touching the playable edge end
 // into the top surface and cannot create a phantom locomotion obstacle.
 for(let j=0,n=shrine?13:9;j<n;j++){
  const a=(j+r()*.55)*TAU/n,L=radius*(1.15+r()*1.18)*(shrine?1.27:1),du=Math.cos(a),dv=Math.sin(a),endU=u+du*L,endV=v+dv*L;
  const reach=Math.max(.25,L);const p1=[u+du*reach*.38,v+dv*reach*.38],p2=[u+du*reach*.75,v+dv*reach*.75];
  const floor=(x,z)=>heightAt(x,z),inside=(x,z)=>x>=-10&&x<=10&&z>=-12&&z<=14;
  const y1=floor(...p1)+(inside(...p1)?-.10:radius*.18),y2=floor(...p2)+(inside(...p2)?-.12:radius*.07),y3=floor(endU,endV)+(inside(endU,endV)?-.13:-.02);
  const rootPoints=[[u+du*radius*.52,v+dv*radius*.52,ground+radius*.85,radius*(.36+r()*.22)],[...p1,y1,radius*.28],[...p2,y2,radius*.12],[endU,endV,y3,.018]];
  tube(T,rootA,rootPoints,{sides:11,segments:10,seed:seed+j*13+101,wet:true,ridge:.22});
  if(j%2===0&&!inside(...p2)){const a2=a+(r()>.5?.56:-.58),u2=p2[0]+Math.cos(a2)*radius*.95,v2=p2[1]+Math.sin(a2)*radius*.95;const y=heightAt(u2,v2)+(inside(u2,v2)?-.11:.03);tube(T,rootA,[[...p2,y2,radius*.095],[p2[0]+Math.cos(a2)*radius*.45,p2[1]+Math.sin(a2)*radius*.45,(y+y2)*.5+.12,radius*.065],[u2,v2,y,.009]],{sides:8,segments:7,seed:seed+j*19+13,wet:true,ridge:.17});}
 }
 if(shrine){
  // The approved shrine is recessed facing +u. Drape gnarled living roots
  // across its BACK shoulder/roof (u<=-10.1, arch height ~3.45), never the
  // entrance, steps or flame bowls (u>-8.15). Roots hug solid exterior.
  const paths=[
   [[u+.56,v-.35,ground+3.85,.53],[-11.9,-7.5,3.55,.43],[-10.72,-8.35,3.50,.32],[-10.58,-8.85,2.82,.21],[-10.46,-9.08,.65,.12],[-11.05,-9.42,heightAt(-11.05,-9.42)+.02,.018]],
   [[u+.39,v+.38,ground+4.10,.48],[-11.91,-6.48,3.78,.39],[-10.63,-5.63,3.41,.29],[-10.18,-5.13,2.45,.17],[-10.55,-4.92,.55,.10],[-11.15,-4.52,heightAt(-11.15,-4.52)+.02,.015]],
   [[u+.75,v+.05,ground+2.91,.32],[-11.72,-7.10,2.91,.23],[-10.91,-7.08,2.60,.19],[-10.35,-7.35,1.30,.12],[-10.55,-7.64,.12,.023]]
  ];paths.forEach((path,i)=>tube(T,rootA,path,{sides:13,segments:17,seed:9311+i*839,wet:true,ridge:.23}));
 }
 for(let i=0;i<branches;i++){
  // High giant-oak branches frame the shrine rather than screen its
  // entrance. Shorter inward limbs put the crown behind the wall face.
  const f=(shrine?.49:.35)+(shrine?.42:.55)*(i/(Math.max(1,branches-1))),base=uvOf(c.getPoint(f)),by=c.getPoint(f).y,a=yaw+i*2.399963+(r()-.5)*.48;
  const du=Math.cos(a),dv=Math.sin(a),inward=shrine?clamp((du+.15)/1.15,0,1):0,len=spread*(.62+.40*r())*(i>branches*.7?.78:1)*(1-.40*inward),rise=h*(.09+.14*r())*(1+.18*inward);
  const start=[base.u,base.v,by],mid=[base.u+du*len*.42,base.v+dv*len*.42,by+rise*.45],tip=[base.u+du*len,base.v+dv*len,by+rise];
  const br=radius*(.34*(1-f)+.055)*(.78+r()*.46);
  const path=[[...start,br*1.32],[base.u+du*len*.23,base.v+dv*len*.23,by+rise*.10,br*.83],[...mid,br*.56],[base.u+du*len*.78,base.v+dv*len*.78,by+rise*.82,br*.25],[...tip,.021]];
  const curve=tube(T,wood,path,{sides:Math.round(9+4*detail),segments:12,seed:seed+i*61+500,ridge:.16});
  const forks=Math.round(3+detail);
  for(let j=0;j<forks;j++){
   const f2=.34+.62*j/(Math.max(1,forks-1)),p=curve.getPoint(f2),p2=uvOf(p),a2=a+(j%2===0?1:-1)*(.55+r()*.72),l=spread*(.17+.22*r()),rise2=h*(.055+.035*r());
   const s=[p2.u,p2.v,p.y],t=[p2.u+Math.cos(a2)*l,p2.v+Math.sin(a2)*l,p.y+rise2];
   const secondary=tube(T,wood,[[...s,br*.40],[s[0]+Math.cos(a2)*l*.48,s[1]+Math.sin(a2)*l*.48,s[2]+rise2*.36,br*.20],[...t,.012]],{sides:7,segments:7,seed:seed+i*319+j*17,ridge:.11});
   const twigs=3;
   for(let k=0;k<twigs;k++){
    const pp=secondary.getPoint(.27+.73*k/Math.max(1,twigs-1)),ppuv=uvOf(pp),a3=a2+(k%2?-.75:.80)+(r()-.5)*.45,l3=.42+r()*.72;
    twigLeaves(T,wood,leaves,[ppuv.u,ppuv.v,pp.y],[ppuv.u+Math.cos(a3)*l3,ppuv.v+Math.sin(a3)*l3,pp.y+.15+r()*.38],seed+i*771+j*59+k*7+3,Math.round(10+detail*8),.90+detail*.22);
   }
  }
  // Terminal smaller branchlets add a visible irregular rim, not a cloud.
  for(let k=0;k<3;k++){const a3=a+(k-1)*.58,l=.42+r()*.72;twigLeaves(T,wood,leaves,tip,[tip[0]+Math.cos(a3)*l,tip[1]+Math.sin(a3)*l,tip[2]+.16+r()*.38],seed+i*113+k,Math.round(11+detail*8),.86+detail*.18);}
 }
 const rootsMesh=rootA.mesh(group,barkMat,'Ironroot oak exposed buttresses '+seed,true),trunkMesh=wood.mesh(group,barkMat,'Ironroot oak tapering trunk forks and twigs '+seed,true),leafMesh=leaves.mesh(group,leafMat,'Ironroot oak individual lobed autumn leaves '+seed,detail>.8);
 return {triangles:rootA.triangleCount()+wood.triangleCount()+leaves.triangleCount(),leafTriangles:leaves.triangleCount(),rootTriangles:rootA.triangleCount(),foliage:leafMesh,wood:trunkMesh,roots:rootsMesh,ground};
}
function pineNeedle(T,batch,base,dir,length,hex,r){
 const tangent=dir.clone().normalize(),side=new T.Vector3().crossVectors(tangent,Math.abs(tangent.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),n=new T.Vector3().crossVectors(side,tangent).normalize();side.applyAxisAngle(tangent,(r()-.5)*2.8);
 const w=length*.39,c=shade(T,hex,.82+r()*.33),v0=batch.add(base.clone().addScaledVector(side,-w),0,0,c),v1=batch.add(base.clone().addScaledVector(side,w),1,0,c),tip=batch.add(base.clone().addScaledVector(tangent,length).addScaledVector(n,.025),.5,1,c.map(x=>x*1.16));batch.tri(v0,v1,tip);
}
function createPine(T,wood,foliage,u,v,h,radius,seed,heightAt){
 const r=rand(seed),g=heightAt(u,v),yaw=r()*TAU,drift=.16+r()*.2,cu=Math.cos(yaw)*drift,cv=Math.sin(yaw)*drift;
 const c=tube(T,wood,[[u,v,g-.12,radius*1.18],[u,v,g+h*.22,radius*.84],[u+cu*.3,v+cv*.3,g+h*.55,radius*.55],[u+cu*.7,v+cv*.7,g+h*.81,radius*.29],[u+cu,v+cv,g+h,.012]],{sides:9,segments:13,seed,ridge:.12});
 const whorls=5+Math.floor(r()*2);
 for(let j=0;j<whorls;j++){
  const t=.29+.65*j/Math.max(1,whorls-1),p=c.getPoint(t),p2=uvOf(p),n=4+Math.floor(r()*3),scale=h*(.12*(1-t)+.036);
  for(let k=0;k<n;k++){
   const a=yaw+k*TAU/n+j*.63+(r()-.5)*.25,len=scale*(.80+r()*.52),du=Math.cos(a)*len,dv=Math.sin(a)*len,drop=.10+len*.15;
   const end=[p2.u+du,p2.v+dv,p.y-drop],base=[p2.u,p2.v,p.y],curve=tube(T,wood,[[...base,radius*.24*(1-t)],[base[0]+du*.5,base[1]+dv*.5,p.y-drop*.3,.028],[...end,.005]],{sides:5,segments:3,seed:seed+j*11+k,ridge:.08});
   // Individually triangulated needles on fan-like lateral sprigs and
   // drooping boughs; no flat cone or giant green sphere.
   for(let q=0;q<5;q++){const f=.16+.84*q/4,pv=curve.getPoint(f);for(let l=0;l<7;l++){
    const s=(l%2===0?1:-1),a2=a+s*(.40+r()*.95),b=pv.clone().add(pUV(T,(r()-.5)*.13,(r()-.5)*.13,(r()-.5)*.14));
    const d=pUV(T,Math.cos(a2),Math.sin(a2),-.18-r()*.64);pineNeedle(T,foliage,b,d,(.30+r()*.28)*Math.max(.65,len*.58),PINE_COLORS[(r()*PINE_COLORS.length)|0],r);
   }}
  }
 }
}
function rock(T,batch,u,v,y,sx,sy,sz,seed){
 const r=rand(seed),g=new T.IcosahedronGeometry(1,2),a=g.attributes.position,n=a.count;
 const yaw=r()*TAU,m=Math.sin(yaw),c=Math.cos(yaw),center=pUV(T,u,v,y),points=[];
 // Angular planar fractured profile with deterministic multi-frequency
 // strata and asymmetry. Flat underside slightly buried in ground.
 for(let i=0;i<n;i++){
  const x=a.getX(i),yy=a.getY(i),z=a.getZ(i),k=1+.18*Math.sin(x*6.1+seed)*Math.cos(z*5.2-yy*2.3)+.09*Math.sin(x*12+z*9+yy*7+seed);
  let px=x*k*sx,pz=z*k*sz,py=Math.max(-.14,yy*k*sy+.41*sy);
  py=Math.min(py,sy*(1.24+.13*x-.08*z));px+=.13*sy*Math.sin(py*1.8+seed);pz+=.09*sy*Math.cos(py*2.1-seed);
  points.push(center.clone().add(pUV(T,px*c-pz*m,pz*c+px*m,py)));
 }
 for(let i=0;i<n;i+=3){const a=points[i],b=points[i+2],c=points[i+1],nm=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize();const ax=Math.abs(nm.x),ay=Math.abs(nm.y),az=Math.abs(nm.z);const uv=(p)=>ay>=ax&&ay>=az?[p.x/3,p.z/3]:ax>=az?[p.z/3,p.y/3]:[p.x/3,p.y/3];const gain=.82+r()*.19,top=clamp(nm.y,0,1),color=[gain*(1-.05*top),gain*(1+.06*top),gain*(1-.14*top)];const ids=[a,b,c].map(p=>{const t=uv(p);return batch.add(p,t[0],t[1],color);});batch.tri(...ids);}
 g.dispose();
}
function fallenStatue(T,group,stoneMat,darkMat,rockMat,heightAt){
 const origin=pUV(T,-8.0,9.62,0),batch=makeBatch(T),dark=makeBatch(T),pile=makeBatch(T),r=rand(7701),rot=new T.Matrix4().makeRotationY(-3*Math.PI/4),base=new T.Matrix4().makeTranslation(origin.x,.0,origin.z).multiply(rot),temp=new T.Matrix4();
 const colors=[[.88,.84,.78],[.75,.74,.66],[.94,.90,.83]];
 function add(g,pos,rotation=[0,0,0],scale=[1,1,1],target=batch,color=colors[(r()*colors.length)|0],parent=base){const q=new T.Quaternion().setFromEuler(new T.Euler(...rotation));temp.compose(new T.Vector3(...pos),q,new T.Vector3(...scale));const m=parent.clone().multiply(temp);target.addGeometry(g,m,color,1.2);g.dispose();}
 function lathe(profile,segments=18){return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments);}
 for(let i=0;i<12;i++){const u=-8+(r()-.5)*2.95,v=9.6+(r()-.5)*2.75;rock(T,pile,u,v,-.02,.18+r()*.25,.14+r()*.32,.20+r()*.24,7600+i*61);}
 // Broken slab plinth and rubble partly engulf a leaning monumental stone
 // guardian, not a playable living enemy. Distinct shoulder, chest and
 // helmet plates are modeled geometry rather than texture silhouettes.
 add(new T.BoxGeometry(2.8,.16,2.42),[0,.04,0],[0,.035,0],[1,1,1],batch,[.64,.65,.59]);
 const figure=base.clone().multiply(temp.compose(new T.Vector3(-.32,.38,.18),new T.Quaternion().setFromEuler(new T.Euler(-.44,.12,-.25)),new T.Vector3(1,1,1)));
 add(lathe([[.41,0],[.50,.13],[.43,.36],[.39,.50],[.53,.70],[.60,.96],[.54,1.12],[.30,1.24],[.23,1.30]],24),[0,0,0],[0,0,0],[1,.98,.68],batch,colors[0],figure);
 for(let i=0;i<3;i++)add(lathe([[.40,0],[.45,.026],[.43,.095],[.38,.115]],20),[0,.24+i*.14,0],[0,0,0],[1,1,.69],batch,colors[1],figure);
 add(lathe([[.26,0],[.31,.040],[.27,.12],[.23,.16]],18),[0,1.19,0],[0,0,0],[1,1,.85],batch,colors[2],figure);
 // Weathered angular helmet: tapered shell, inset visor and faceplate.
 add(lathe([[.205,0],[.255,.055],[.29,.17],[.27,.31],[.18,.43],[.08,.47],[.008,.49]],22),[0,1.36,0],[0,0,.08],[1,.94,.88],batch,colors[0],figure);
 add(new T.BoxGeometry(.40,.045,.025),[0,1.56,.24],[0,0,.08],[1,1,1],dark,[.10,.12,.10],figure);
 add(new T.BoxGeometry(.37,.13,.08),[.005,1.48,.21],[0,0,.08],[1,1,1],batch,colors[1],figure);
 add(new T.BoxGeometry(.065,.28,.18),[0,1.70,.016],[0,0,.08],[1,1,1],batch,colors[2],figure);
 for(const side of [-1,1]){
  const y=side===-1?1.02:.93,x=side*.54;
  add(lathe([[.27,0],[.35,.10],[.34,.21],[.27,.32],[.10,.36]],16),[x,y,0],[0,0,side*-.55],[1,1,.93],batch,colors[1],figure);
  add(new T.CylinderGeometry(.145,.19,.48,12),[x+side*.16,y-.40,.045],[.32,0,side*.52],[1,1,.92],batch,colors[0],figure);
  add(new T.CylinderGeometry(.115,.16,.34,12),[x+side*.30,y-.68,.24],[-.85,.12,side*.36],[1,1,.9],batch,colors[1],figure);
  for(let i=0;i<2;i++)add(new T.CylinderGeometry(.17,.17,.055,14),[x+side*.29,y-.6-i*.08,.2+i*.06],[-.82,0,side*.36],[1,1,.92],batch,colors[2],figure);
 }
 // Carved sun emblems are purely scenery, not functional equipment.
 const shape=new T.Shape();shape.moveTo(-.62,.80);shape.lineTo(.62,.80);shape.lineTo(.61,.19);shape.quadraticCurveTo(.52,-.43,0,-.86);shape.quadraticCurveTo(-.52,-.43,-.61,.19);shape.closePath();
 const shieldMat=base.clone().multiply(temp.compose(new T.Vector3(.73,.92,-.48),new T.Quaternion().setFromEuler(new T.Euler(-.24,-.68,-.24)),new T.Vector3(.86,.91,.84)));
 add(new T.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:true,bevelSegments:3,bevelSize:.07,bevelThickness:.045,curveSegments:8}),[0,0,0],[0,0,0],[1,1,1],batch,[.87,.84,.73],shieldMat);
 add(new T.TorusGeometry(.22,.032,7,30),[0,.26,.168],[0,0,0],[1,1,1],batch,[.95,.90,.79],shieldMat);
 add(new T.CircleGeometry(.11,18),[0,.26,.18],[0,0,0],[1,1,1],dark,[.23,.23,.17],shieldMat);
 for(let i=0;i<12;i++){const a=i*TAU/12;add(new T.BoxGeometry(.035,.16,.045),[Math.sin(a)*.31,.26+Math.cos(a)*.31,.16],[0,0,-a],[1,1,1],batch,colors[2],shieldMat);}
 // Subtle jagged surface fractures on the stone armour/monument.
 for(let i=0;i<9;i++){const a=(r()-.5)*.8,b=(r()-.5)*1.2;add(new T.BoxGeometry(.013,.11+r()*.12,.012),[a,b,.18],[0,0,(r()-.5)*1.35],[1,1,1],dark,[.14,.15,.13],shieldMat);}
 const o=batch.mesh(group,stoneMat,'Ironroot fallen stone guardian and carved sun shield'),d=dark.mesh(group,darkMat,'Ironroot guardian weathered recesses'),p=pile.mesh(group,rockMat,'Ironroot fallen guardian moss-covered rubble');
 return {triangles:batch.triangleCount()+dark.triangleCount()+pile.triangleCount(),meshes:[o,d,p].filter(Boolean),collider:{kind:'box',u0:-9.8,u1:-6.0,v0:7.6,v1:11.3,name:'fallen-stone-guardian'}};
}
function materialSet(T,detail){
 const bark=new T.MeshStandardMaterial({color:0xa58b72,vertexColors:true,roughness:.96,metalness:0,normalScale:new T.Vector2(1.10,1.10),aoMapIntensity:.87,envMapIntensity:.31});
 const stone=new T.MeshStandardMaterial({color:0xdedbd0,vertexColors:true,roughness:.92,metalness:0,normalScale:new T.Vector2(.78,.78),aoMapIntensity:.62,envMapIntensity:.40});
 const rockMat=new T.MeshStandardMaterial({color:0xe7e6df,vertexColors:true,roughness:.96,metalness:0,normalScale:new T.Vector2(.90,.90),aoMapIntensity:.80,envMapIntensity:.36});
 const leafMat=new T.MeshStandardMaterial({color:0xe1cbb0,vertexColors:true,side:T.DoubleSide,roughness:.95,metalness:0,envMapIntensity:.23,emissive:0x211009,emissiveIntensity:.025});
 const pineMat=new T.MeshStandardMaterial({color:0xc4c6b5,vertexColors:true,side:T.DoubleSide,roughness:.98,metalness:0,envMapIntensity:.16});
 const dark=new T.MeshStandardMaterial({color:0x827d65,vertexColors:true,roughness:.99,metalness:0,envMapIntensity:.20});
 bark.name='Ironroot 1m scanned old bark';rockMat.name='Ironroot 3m scanned mossy rock';stone.name='Ironroot weathered guardian stone';leafMat.name='Ironroot individually lobed copper leaves';pineMat.name='Ironroot individually tapered pine needles';dark.name='Ironroot carved stone recesses';
 const status={},maps=[],pending=[];const loader=typeof document!=='undefined'&&detail!==null?new T.TextureLoader():null;
 for(const [prefix,mats] of [['bark',[bark]],['rock',[rockMat,stone]]])for(const [role,slots] of [['color',['map']],['normal',['normalMap']],['arm',['aoMap','roughnessMap']]]){
  const name=`${prefix}-${role}.webp`;status[name]=loader?'pending':'placeholder';if(!loader)continue;
  pending.push(new Promise(resolve=>loader.load(new URL('./ironroot-forest-assets/'+name,import.meta.url).href,texture=>{if(texture.image?.width!==1024||texture.image?.height!==1024){texture.dispose();status[name]='failed';resolve();return;}
   texture.name='Ironroot '+name;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.anisotropy=4;texture.colorSpace=role==='color'?T.SRGBColorSpace:T.NoColorSpace;texture.needsUpdate=true;maps.push(texture);for(const mat of mats){for(const slot of slots)mat[slot]=texture;mat.needsUpdate=true;}status[name]='applied';resolve();},undefined,()=>{status[name]='failed';resolve();})));
 }
 const textureReady=Promise.all(pending).then(()=>({...status}));
 return {bark,stone,rockMat,leafMat,pineMat,dark,readiness:()=>({...status}),textureStats:()=>{const states={...status},values=Object.values(states);return {expected:6,applied:values.filter(x=>x==='applied').length,pending:values.filter(x=>x==='pending').length,failed:Object.keys(states).filter(k=>states[k]==='failed'),states,resolutionBytes:6*Math.ceil(1024*1024*4*4/3)};},textureReady,maps};
}
/** @param heightAt function (u,v) returning exterior y, platform union y=0.
 * Front-facing player camera is never constrained by trees; integration can
 * use each optional occlusion group center/radius to hide a tree when it
 * intersects the direct camera-to-player line. No transparent sorting.
 */
export function addIronrootForest(T,group,{heightAt=null,quality='detail'}={}){
 if(!T?.Group||!group?.add)throw Error('Ironroot forest requires Three.js scene group');
 const H=typeof heightAt==='function'?heightAt:ironrootTerrainHeight;
 const root=new T.Group();root.name='Ironroot March original living forest and fallen guardian';group.add(root);const mat=materialSet(T,quality);const occlusion=[],colliders=[],stats={trees:0,pines:0,triangles:0,leafTriangles:0,rootTriangles:0,draws:0,rockCount:0,statueTriangles:0};
 // Landmark trees are arranged just beyond the playable platform, not on
 // the center court. Shrine oak is ancient and thick with massive forks;
 // far edge adds a deep dark spruce background behind orange foliage.
 const oaks=[
 {u:-13.0,v:-7.0,h:12.5,radius:1.55,spread:4.6,seed:1871,branches:9,detail:1,shrine:true},
 {u:-13.9,v:4.1,h:10.2,radius:1.07,spread:3.6,seed:1993,branches:8,detail:.82},
 {u:-13.5,v:13.8,h:10.8,radius:1.05,spread:3.40,seed:2341,branches:7,detail:.76},
 {u:-5.5,v:17.2,h:8.4,radius:.84,spread:2.9,seed:2459,branches:7,detail:.64},
 {u:1.3,v:20.7,h:9.7,radius:.88,spread:3.1,seed:2531,branches:7,detail:.65},
 {u:22.9,v:5.0,h:10.8,radius:1.10,spread:3.6,seed:2903,branches:8,detail:.76},
 {u:21.7,v:-9.4,h:10.0,radius:1.18,spread:3.8,seed:3019,branches:8,detail:.77},
 {u:-13.2,v:-15.5,h:9.5,radius:.97,spread:3.4,seed:3313,branches:7,detail:.68},
 {u:22.5,v:13.8,h:7.9,radius:.74,spread:2.9,seed:3379,branches:6,detail:.58}
 ];
 for(const spec of oaks){const g=new T.Group();g.name='Ironroot oak landmark '+spec.seed;root.add(g);const result=createOak(T,g,mat.bark,mat.leafMat,spec,H);const canopy=new T.Group();canopy.name='Ironroot optional canopy-only occlusion '+spec.seed;g.add(canopy);if(result.foliage)canopy.add(result.foliage);if(spec.shrine)separateUpperCrown(T,result.wood,canopy,4.2);const p=pUV(T,spec.u,spec.v,result.ground);occlusion.push({group:canopy,x:p.x,z:p.z,y:result.ground,height:spec.h+2.6,radius:spec.spread+1.1,trunkRadius:spec.radius*1.3,name:canopy.name,setOccluded:value=>{canopy.visible=!value;}});stats.trees++;stats.triangles+=result.triangles;stats.leafTriangles+=result.leafTriangles;stats.rootTriangles+=result.rootTriangles;}
 const rb=makeBatch(T),rng=rand(90713);for(let band=0;band<3;band++)for(let i=0;i<17;i++){
  let u,v;if(band===0){u=-11.5-rng()*4.6;v=-15+rng()*35;}else if(band===1){u=21.4+rng()*4.6;v=-16+rng()*35;}else{u=-10+rng()*30;v=19.5+rng()*4.7;if(u>=4&&u<=10&&v<19.9)continue;}
  const y=H(u,v)-.14,sx=.38+rng()*.92,sy=.38+rng()*.83,sz=.35+rng()*.78;
  // Outer rocks cannot protrude into the walkable union; safety margin
  // accounts for irregular geometry and terrain seam, not center only.
  if(u>-10.8&&u<10.8&&v>-12.8&&v<14.8)continue;if(u>10&&u<20.8&&v>-4.0&&v<8.0)continue;
  rock(T,rb,u,v,y,sx,sy,sz,11000+band*100+i*31);stats.rockCount++;
 }
 rb.mesh(root,mat.rockMat,'Ironroot forest strata and mossy outcrops',true);stats.triangles+=rb.triangleCount();
 // Far forest in four separately culled groups. Pines never stand on the
 // walkable road or ravine channel; branch-level silhouette between trees.
 const rows=[[-20.5,-18.0,0,15],[-21.5,19.0,12,8],[-7.0,25.0,0,13],[24.5,23.5,1,10],[25.2,-12.0,0,9]];
 for(let row=0;row<rows.length;row++){
  const [u0,v0,mode,count]=rows[row],g=new T.Group();g.name='Ironroot distant spruce stand '+row;root.add(g);const wood=makeBatch(T),fol=makeBatch(T),r=rand(4200+row*39);let centerU=0,centerV=0,num=0,maxH=0;
  for(let i=0;i<count;i++){let u,v;if(row===0||row===1){u=u0+(r()-.5)*3.1;v=v0+(row===0?i*2.70:-i*.72)+(r()-.5)*2.3;}else if(row===2){u=u0+i*2.02+(r()-.5)*1.1;v=v0+(r()-.5)*3.1;}else{u=u0+(r()-.5)*3.3;v=v0-i*2.0+(r()-.5)*2.0;}
    if(u>10.8&&u<17.2&&v>-24&&v<24)continue;const h=6.1+r()*6.7;createPine(T,wood,fol,u,v,h,.26+r()*.20,44000+row*400+i*37,H);centerU+=u;centerV+=v;num++;maxH=Math.max(maxH,h);stats.pines++;}
  wood.mesh(g,mat.bark,'Ironroot spruce branched trunks '+row,row===0);fol.mesh(g,mat.pineMat,'Ironroot spruce needle boughs '+row,false);stats.triangles+=wood.triangleCount()+fol.triangleCount();
 }
 const statue=fallenStatue(T,root,mat.stone,mat.dark,mat.rockMat,H);stats.statueTriangles=statue.triangles;stats.triangles+=statue.triangles;colliders.push(statue.collider);
 // Dense edge vegetation instead of bare clay beyond the walls. Every
 // taller shrub stays exterior; the court's walkable perimeter receives
 // only low leaf litter/grass blades, never a new collider or obstacle.
 const stem=makeBatch(T),shrub=makeBatch(T),litter=makeBatch(T),grass=makeBatch(T),r=rand(6188);
 function edgePoint(i){const band=i%4;if(band===0)return[-11.00-r()*2.40,-13.8+r()*27];if(band===1)return[21.25+r()*2.55,-13.8+r()*28.0];if(band===2)return[-9.9+r()*19.8,-12.45-r()*2.1];let u=-9.7+r()*13.5,v=14.4+r()*3.4;return[u,v];}
 // Actual branching shrub geometry, clustered deliberately around roots,
 // rock and wall edges, rather than a uniform random plant grid.
 for(let i=0;i<74;i++){let[u,v]=edgePoint(i);if(i<16){u=-11.2-r()*2.55;v=-10.7+r()*6.7;}if(i>=16&&i<27){u=20.9+r()*2.2;v=-4.5+r()*12.4;}
  const y=H(u,v),size=.64+r()*.24;
  for(let j=0;j<3;j++){const a=r()*TAU,l=.40+r()*.66,dy=.29+r()*.48;twigLeaves(T,stem,shrub,[u,v,y-.03],[u+Math.cos(a)*l,v+Math.sin(a)*l,y+dy],6188+i*39+j*3,7,size);}
 }
 const groundPalette=[0x794a27,0x6f542c,0x514725,0x85532d,0x8b4025,0x68402b,0x654728,0x9b6532];
 function innerEdge(i){const b=i%4;if(b===0)return[-9.8+r()*1.6,-11.8+r()*25.2];if(b===1)return[8.1+r()*1.7,-11.8+r()*25.2];if(b===2)return[-9.6+r()*19.2,-11.8+r()*1.6];return[-9.6+r()*12.9,12.3+r()*1.5];}
 // Scattered curled autumn laminae in 3–6 leaf patches at the edges.
 // Height is chosen below .06m even in the playable union; no hidden bump.
 for(let i=0;i<152;i++){let[u,v]=i%3===0?edgePoint(i):innerEdge(i);const count=3+Math.floor(r()*3);for(let j=0;j<count;j++){const a=r()*TAU,du=(r()-.5)*.58,dv=(r()-.5)*.58,x=u+du,z=v+dv;
   if(x>-5&&x<6&&z>-4&&z<7)continue;
   const y=H(x,z)+.014+r()*.008,c=pUV(T,x,z,y),axis=pUV(T,Math.cos(a),Math.sin(a),.018);leaf(T,litter,c,axis,.105+r()*.075,.055+r()*.05,groundPalette[(r()*groundPalette.length)|0],r);
  }}
 // Dry grasses and moss-tuft blades are tiny curved wedge strips. Less
 // saturated, denser patch framing the slate paths, not tall obstacles.
 const tuftColors=[0x4a4b2b,0x5f5330,0x5d6133,0x6e6436,0x43482b,0x73603b,0x655831];
 for(let i=0;i<176;i++){let[u,v]=i%3===0?edgePoint(i):innerEdge(i);if(u>-5&&u<6&&v>-4&&v<7)continue;const by=H(u,v)+.012;
  for(let j=0;j<5;j++){const a=r()*TAU,length=.035+r()*.063,reach=.035+r()*.065,w=.010+r()*.009,base=pUV(T,u+(r()-.5)*.18,v+(r()-.5)*.18,by);const d=pUV(T,Math.cos(a),Math.sin(a),0),side=new T.Vector3(-d.z,0,d.x),color=shade(T,tuftColors[(r()*tuftColors.length)|0],.85+r()*.21);
    const i0=grass.add(base.clone().addScaledVector(side,-w),0,0,color.map(c=>c*.66)),i1=grass.add(base.clone().addScaledVector(side,w),1,0,color.map(c=>c*.66)),mid=base.clone().addScaledVector(d,reach*.42).add(new T.Vector3(0,length*.57,0)),i2=grass.add(mid.clone().addScaledVector(side,-w*.47),0,.57,color),i3=grass.add(mid.clone().addScaledVector(side,w*.47),1,.57,color),i4=grass.add(base.clone().addScaledVector(d,reach).add(new T.Vector3(0,length,0)),.5,1,color.map(c=>c*1.14));grass.tri(i0,i1,i2);grass.tri(i1,i3,i2);grass.tri(i2,i3,i4);
  }}
 stem.mesh(root,mat.bark,'Ironroot dense edge shrub stems',false);shrub.mesh(root,mat.leafMat,'Ironroot dark copper edge undergrowth',false);litter.mesh(root,mat.leafMat,'Ironroot scattered curled leaf litter',false);grass.mesh(root,mat.pineMat,'Ironroot low dry moss and grass tufts',false);stats.triangles+=stem.triangleCount()+shrub.triangleCount()+litter.triangleCount()+grass.triangleCount();
 root.updateMatrixWorld(true);root.traverse(n=>{if(n.isMesh)stats.draws++;});
 return {group:root,stats:Object.freeze(stats),colliders:Object.freeze(colliders),occlusion,materials:mat,readiness:mat.readiness,textureStats:mat.textureStats,textureReady:mat.textureReady};
}
