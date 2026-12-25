// Ironroot March authored walkable layout in stable screen-oriented metres.
// u = screen right; v = screen back (+u maps to world x-/z+). The planar union
// is the authored surface contract, not an invisible circular coliseum.
const K=Math.SQRT1_2,EPS=1e-8,SKIN=1e-5;
export const IRONROOT_RADIUS=28;
export const IRONROOT_WALKABLE=Object.freeze([
 Object.freeze({id:'main-court',uMin:-10,uMax:10,vMin:-12,vMax:14}),
 Object.freeze({id:'gate-causeway',uMin:4,uMax:10,vMin:14,vMax:18}),
 Object.freeze({id:'stone-bridge',uMin:10,uMax:16,vMin:-1,vMax:5}),
 Object.freeze({id:'lookout',uMin:16,uMax:20,vMin:-3,vMax:7})
]);
// Only outer union edges. Shared boundaries between the four rectangles are
// absent: radius erosion must not create a bogus obstacle at the bridge seam.
export const IRONROOT_OUTLINE=Object.freeze([
 [-10,-12],[10,-12],[10,-1],[16,-1],[16,-3],[20,-3],[20,7],
 [16,7],[16,5],[10,5],[10,18],[4,18],[4,14],[-10,14]
].map(Object.freeze));
export const IRONROOT_OBSTACLES=Object.freeze([]);
export const IRONROOT_SPAWN=Object.freeze({x:0,z:-7});
export function ironrootUV(x,z){return {u:(z-x)*K,v:(z+x)*K};}
export function ironrootXZ(u,v){return {x:(v-u)*K,z:(v+u)*K};}
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
const finite=(...args)=>args.every(Number.isFinite);
const insideRect=(u,v,r)=>u>=r.uMin-EPS&&u<=r.uMax+EPS&&v>=r.vMin-EPS&&v<=r.vMax+EPS;
export function insideIronrootUnion(u,v){return IRONROOT_WALKABLE.some(r=>insideRect(u,v,r));}
const edges=IRONROOT_OUTLINE.map(([u,v],i)=>{
 const [bU,bV]=IRONROOT_OUTLINE[(i+1)%IRONROOT_OUTLINE.length];return {aU:u,aV:v,bU,bV,side:1};
});
function validObstacle(o){return o&&finite(o.uMin,o.uMax,o.vMin,o.vMax)&&o.uMax>o.uMin&&o.vMax>o.vMin;}
function obstacleEdges(o){return [
 {aU:o.uMin,aV:o.vMin,bU:o.uMax,bV:o.vMin,side:-1},
 {aU:o.uMax,aV:o.vMin,bU:o.uMax,bV:o.vMax,side:-1},
 {aU:o.uMax,aV:o.vMax,bU:o.uMin,bV:o.vMax,side:-1},
 {aU:o.uMin,aV:o.vMax,bU:o.uMin,bV:o.vMin,side:-1}
];}
function nearestOnEdge(u,v,e){
 const pu=e.bU-e.aU,pv=e.bV-e.aV,t=clamp(((u-e.aU)*pu+(v-e.aV)*pv)/(pu*pu+pv*pv),0,1);
 return {u:e.aU+pu*t,v:e.aV+pv*t};
}
function edgeDistanceSq(u,v,e){const a=nearestOnEdge(u,v,e);return (u-a.u)**2+(v-a.v)**2;}
function rectDistanceSq(u,v,o){
 const du=Math.max(o.uMin-u,0,u-o.uMax),dv=Math.max(o.vMin-v,0,v-o.vMax);
 return du*du+dv*dv;
}
function validUV(u,v,radius,obstacles){
 if(!insideIronrootUnion(u,v))return false;
 if(radius>0)for(const e of edges)if(edgeDistanceSq(u,v,e)<radius*radius-EPS)return false;
 for(const o of obstacles){
  if(!validObstacle(o))continue;
  if(insideRect(u,v,o)||rectDistanceSq(u,v,o)<radius*radius-EPS)return false;
 }
 return true;
}
function argsRadius(radius){if(!Number.isFinite(radius)||radius<0||radius>2.8)throw Error('Invalid Ironroot actor radius');}
export function isIronrootWalkable(x,z,radius=0,obstacles=IRONROOT_OBSTACLES){
 if(!finite(x,z,radius)||radius<0||radius>2.8||!Array.isArray(obstacles))return false;
 const p=ironrootUV(x,z);return validUV(p.u,p.v,radius,obstacles);
}
// Deterministic recovery only for invalid initial positions: nearest tested
// projection into the union. Ordinary movement always uses continuous sweep.
export function clampIronrootPosition(x,z,radius=.63,obstacles=IRONROOT_OBSTACLES){
 if(!finite(x,z)||!Array.isArray(obstacles))throw Error('Invalid Ironroot clamp input');argsRadius(radius);
 const p=ironrootUV(x,z);if(validUV(p.u,p.v,radius,obstacles))return {x,z};
 let bestU=0,bestV=0,best=Infinity;
 const add=(u,v)=>{
  if(!finite(u,v)||!validUV(u,v,radius,obstacles))return;
  const d=(p.u-u)**2+(p.v-v)**2;if(d<best-EPS){best=d;bestU=u;bestV=v;}
 };
 // Interior representatives and projections onto the individually eroded
 // rectangles (conservative near seams, but external edges tested below).
 const r=radius+SKIN*2;
 for(const a of IRONROOT_WALKABLE){
  if(a.uMin+r<=a.uMax-r&&a.vMin+r<=a.vMax-r){
   add(clamp(p.u,a.uMin+r,a.uMax-r),clamp(p.v,a.vMin+r,a.vMax-r));
   add((a.uMin+a.uMax)/2,(a.vMin+a.vMax)/2);
  }
 }
 const forbidden=[...edges,...obstacles.filter(validObstacle).flatMap(obstacleEdges)];
 for(const e of forbidden){
  const q=nearestOnEdge(p.u,p.v,e),du=e.bU-e.aU,dv=e.bV-e.aV,l=Math.hypot(du,dv);
  add(q.u-dv/l*r,q.v+du/l*r);add(q.u+dv/l*r,q.v-du/l*r);
  const k=Math.hypot(p.u-q.u,p.v-q.v);
  if(k>EPS){add(q.u+(p.u-q.u)/k*r,q.v+(p.v-q.v)/k*r);add(q.u-(p.u-q.u)/k*r,q.v-(p.v-q.v)/k*r);}
  // Rounded corner contacts can share two walls. Check all cardinal/diagonal
  // directions about the actual edge endpoints; safe for invalid recovery.
  for(const [u,v] of [[e.aU,e.aV],[e.bU,e.bV]])for(let j=0;j<8;j++){const a=j*Math.PI/4;add(u+Math.cos(a)*r,v+Math.sin(a)*r);}
 }
 // Rare invalid spawn inside crowded obstacles: find a valid deterministic
 // position in the nearest sampled section, never leave the walkable union.
 if(best===Infinity){
  for(const a of IRONROOT_WALKABLE)for(let u=a.uMin+r;u<=a.uMax-r+EPS;u+=.25)for(let v=a.vMin+r;v<=a.vMax-r+EPS;v+=.25)add(u,v);
 }
 if(best===Infinity)throw Error('No safe Ironroot placement for actor radius');
 return ironrootXZ(bestU,bestV);
}
// Find earliest contact of a moving point against a radius capsule enclosing
// a boundary segment. Both strip faces and round endpoints are tested. A
// touch moving tangent or away never blocks an actor along the wall.
function capsuleHit(u,v,du,dv,r,e,hit){
 const eu=e.bU-e.aU,ev=e.bV-e.aV,len=Math.hypot(eu,ev),tu=eu/len,tv=ev/len,nu=-tv,nv=tu;
 const wu=u-e.aU,wv=v-e.aV,sd=wu*nu+wv*nv,dn=du*nu+dv*nv,ld=wu*tu+wv*tv,dl=du*tu+dv*tv;
 function take(t,normalU,normalV){
  if(t< -EPS||t>1+EPS||du*normalU+dv*normalV>=-EPS)return;
  t=clamp(t,0,1);if(t<hit.t-EPS){hit.t=t;hit.u=normalU;hit.v=normalV;hit.edge=e;}
 }
 for(const side of (r<=EPS?[e.side??1]:[-1,1])){
  if(dn*side>=-EPS)continue;
  const t=(side*r-sd)/dn,p=ld+dl*t;
  if(p>=-EPS&&p<=len+EPS)take(t,nu*side,nv*side);
 }
 if(r<=EPS)return;
 const a=du*du+dv*dv;if(a<=EPS*EPS)return;
 for(const [cu,cv] of [[e.aU,e.aV],[e.bU,e.bV]]){
  const su=u-cu,sv=v-cv,b=su*du+sv*dv,c=su*su+sv*sv-r*r,disc=b*b-a*c;
  if(disc<0)continue;
  const t=(-b-Math.sqrt(Math.max(0,disc)))/a;
  if(t< -EPS||t>1+EPS)continue;
  const pu=su+du*t,pv=sv+dv*t,n=Math.hypot(pu,pv);if(n>EPS)take(t,pu/n,pv/n);
 }
}
function sweep(u,v,du,dv,r,obstacles){
 const h={t:Infinity,u:0,v:0,edge:null};
 for(const e of edges)capsuleHit(u,v,du,dv,r,e,h);
 for(const o of obstacles)if(validObstacle(o)){
  // Swept AABB broad phase skips remote decorative obstacles, while the
  // rounded rectangle narrow phase preserves actual circle clearance.
  const endU=u+du,endV=v+dv;
  if(Math.max(u,endU)+r<o.uMin||Math.min(u,endU)-r>o.uMax||Math.max(v,endV)+r<o.vMin||Math.min(v,endV)-r>o.vMax)continue;
  for(const e of obstacleEdges(o))capsuleHit(u,v,du,dv,r,e,h);
 }
 return h;
}
export function resolveIronrootMotion(oldX,oldZ,newX,newZ,radius=.63,{slide=true,obstacles=IRONROOT_OBSTACLES}={}){
 if(!finite(oldX,oldZ,newX,newZ)||!Array.isArray(obstacles))throw Error('Invalid Ironroot motion input');argsRadius(radius);
 const startSafe=isIronrootWalkable(oldX,oldZ,radius,obstacles),initial=startSafe?{x:oldX,z:oldZ}:clampIronrootPosition(oldX,oldZ,radius,obstacles);
 const p=ironrootUV(initial.x,initial.z),goal=ironrootUV(newX,newZ);
 // If the caller started inside invalid geometry, retain only its requested
 // delta; do not teleport across an obstacle toward a stale absolute target.
 if(!startSafe){const old=ironrootUV(oldX,oldZ);goal.u=p.u+(goal.u-old.u);goal.v=p.v+(goal.v-old.v);}
 let u=p.u,v=p.v,du=goal.u-u,dv=goal.v-v,blocked=!startSafe;
 const normals=[];
 for(let pass=0;pass<6;pass++){
  const length=Math.hypot(du,dv);if(length<EPS)break;
  const h=sweep(u,v,du,dv,radius,obstacles);
  if(!Number.isFinite(h.t)){
   if(validUV(u+du,v+dv,radius,obstacles)){u+=du;v+=dv;break;}
   // Defensive roundoff/invalid input guard: never enter the cliff or a prop.
   // Binary search along the already collision-checked segment.
   let lo=0,hi=1;for(let i=0;i<32;i++){const t=(lo+hi)*.5;if(validUV(u+du*t,v+dv*t,radius,obstacles))lo=t;else hi=t;}
   const safe=Math.max(0,lo-SKIN/length);u+=du*safe;v+=dv*safe;blocked=true;break;
  }
  blocked=true;const t=Math.max(0,h.t-SKIN/length),nextU=u+du*t,nextV=v+dv*t;
  if(validUV(nextU,nextV,radius,obstacles)){u=nextU;v=nextV;}
  normals.push(ironrootXZ(h.u,h.v));
  if(!slide)break;
  // Remove only the inward component of the remaining displacement so
  // glancing edges slide smoothly, with no extra energy or route shortcuts.
  du*=1-h.t;dv*=1-h.t;const inward=du*h.u+dv*h.v;
  if(inward<0){du-=h.u*inward;dv-=h.v*inward;}
  if(Math.hypot(du,dv)<EPS)break;
 }
 let result=blocked?ironrootXZ(u,v):{x:newX,z:newZ};
 if(!isIronrootWalkable(result.x,result.z,radius,obstacles)){result=initial;blocked=true;}
 return {...result,blocked,normalX:normals.at(-1)?.x??0,normalZ:normals.at(-1)?.z??0,normals};
}

export function ironrootClearance(x,z,radius=0,obstacles=IRONROOT_OBSTACLES){
 if(!finite(x,z,radius)||radius<0||!Array.isArray(obstacles))return 0;
 const {u,v}=ironrootUV(x,z);
 if(!insideIronrootUnion(u,v))return 0;
 let m=Infinity;for(const e of edges)m=Math.min(m,Math.sqrt(edgeDistanceSq(u,v,e)));
 for(const o of obstacles)if(validObstacle(o))m=Math.min(m,Math.sqrt(rectDistanceSq(u,v,o)));
 return Math.max(0,m-radius);
}
export function ironrootForwardClearance(x,z,dirX,dirZ,radius=.63,maxDistance=5,obstacles=IRONROOT_OBSTACLES){
 if(!finite(x,z,dirX,dirZ,radius,maxDistance)||maxDistance<0||!isIronrootWalkable(x,z,radius,obstacles))return 0;
 const n=Math.hypot(dirX,dirZ);if(n<EPS)return 0;
 const p=ironrootUV(x,z),d=ironrootUV(dirX/n*maxDistance,dirZ/n*maxDistance),hit=sweep(p.u,p.v,d.u,d.v,radius,obstacles);
 return Number.isFinite(hit.t)?Math.max(0,hit.t*maxDistance):maxDistance;
}
