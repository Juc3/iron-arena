// Original roll-only cloth corrective: curl the existing train into a loose
// posterior fold. Base vertex positions, materials, UVs and authored normal
// stride morphs stay unchanged. No new asset or persistent fit data is made.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function makeMarshalRollCloth(T,source){
 const slots=[];
 source.traverse(m=>{
  const g=m.geometry,attrs=g?.morphAttributes,pos=g?.attributes.position;
  if(!pos||!attrs?.position||!m.morphTargetDictionary||m.morphTargetDictionary.CloakCrouch===undefined)return;
  const name='CloakRollFold',n=pos.count,p=new Float32Array(n*3),normal=g.attributes.normal,norm=normal&&attrs.normal?.length===attrs.position.length?new Float32Array(n*3):null;
  // Smoothly curl the lower panel rearward, lifting only its low hem.
  // Monotonic Y derivative avoids collapsing/inverting the original cloth.
  const span=1.08,raise=.46,wave=.112,tail=.10;
  for(let i=0;i<n;i++){
   const t=clamp((1.12-pos.getY(i))/span),j=i*3,active=t>0&&t<1;
   p[j+1]=raise*t*t;p[j+2]=-wave*Math.sin(Math.PI*t)-tail*t*t;
   if(norm){
    const yy=active?Math.max(.12,1-2*raise*t/span):1,zy=active?(wave*Math.PI*Math.cos(Math.PI*t)+2*tail*t)/span:0;
    const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i),ny=(y-zy*z)/yy,len=Math.hypot(x,ny,z)||1;
    norm[j]=x/len-x;norm[j+1]=ny/len-y;norm[j+2]=z/len-z;
   }
  }
  const original={...m.morphTargetDictionary},prior=[...m.morphTargetInfluences];
  const slot=attrs.position.length,da=new T.BufferAttribute(p,3);da.name=name;attrs.position.push(da);
  if(norm){const dn=new T.BufferAttribute(norm,3);dn.name=name;attrs.normal.push(dn);}
  m.updateMorphTargets();Object.assign(m.morphTargetDictionary,original,{[name]:slot});
  for(let i=0;i<prior.length;i++)m.morphTargetInfluences[i]=prior[i];
  // Fixed representative extrema of the actual authored skin/morph geometry,
  // grouped by strongest bones and coarse weight profile. Each candidate is
  // an original vertex, not approximate geometry. Runtime exact fixture
  // still tests every visible train vertex independently.
  const dirs=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,-1,0],[1,0,1],[1,0,-1],[0,1,1],[0,1,-1],[1,1,1],[1,1,-1],[1,-1,1],[-1,1,1]],si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bins=new Map();
  const samples=[[],[slot],...prior.map((_,j)=>[j]),...prior.map((_,j)=>[j,slot])];
  function collect(key,i,x,y,z){let e=bins.get(key);if(!e){e={lo:Array(dirs.length).fill(Infinity),hi:Array(dirs.length).fill(-Infinity),li:Array(dirs.length).fill(0),ii:Array(dirs.length).fill(0)};bins.set(key,e);}for(let k=0;k<dirs.length;k++){const d=dirs[k],v=d[0]*x+d[1]*y+d[2]*z;if(v<e.lo[k]){e.lo[k]=v;e.li[k]=i;}if(v>e.hi[k]){e.hi[k]=v;e.ii[k]=i;}}}
  for(let i=0;i<pos.count;i++){const weights=si&&sw?Array.from({length:4},(_,j)=>[si.getComponent(i,j),sw.getComponent(i,j)]).filter(a=>a[1]>.001).sort((a,b)=>b[1]-a[1]):[[0,1]],key=weights.map(a=>a[0]+':'+Math.round(a[1]*4)).join(',');for(let j=0;j<samples.length;j++){let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);for(const k of samples[j]){const a=attrs.position[k];x+=a.getX(i);y+=a.getY(i);z+=a.getZ(i);}collect(j+':all',i,x,y,z);collect(j+':'+key,i,x,y,z);}}
  const indices=[...new Set([...bins.values()].flatMap(a=>[...a.li,...a.ii]))];
  slots.push({m,slot,indices,Y0:new Float32Array(indices.length)});
 });
 // Recovery floor correction only reuses the existing authored train fold.
 // For a fixed skinned pose, each vertex is affine in the morph influence.
 // Evaluate actual attached skin with renderer-equivalent matrix ordering,
 // choose the smallest single existing fold weight meeting the floor.
 const work=new T.Vector3(),stats={sampleVertices:slots.reduce((n,s)=>n+s.indices.length,0),samples:0,lastRequired:0,lastApplied:0,unreachable:0,lastFloor:Infinity},floor=.009;
 let priorWeight=0;
 function update(roll,dt=1/60){
  const u=roll?.u;
  if(Number.isFinite(u)){const weight=smooth((u-.09)/.18)*(1-smooth((u-.58)/.235));for(const {m,slot} of slots)m.morphTargetInfluences[slot]=weight;priorWeight=weight;return weight;}
  source.updateWorldMatrix(true,true);source.updateMatrixWorld(true);
  let required=0,cap=1,min=Infinity;
  for(const {m,slot,indices,Y0} of slots){
   m.morphTargetInfluences[slot]=0;
   for(let j=0;j<indices.length;j++){m.getVertexPosition(indices[j],work);work.applyMatrix4(m.matrixWorld);Y0[j]=work.y;min=Math.min(min,work.y);}
   }
  if(min>=floor&&priorWeight===0){stats.samples++;stats.lastRequired=stats.lastApplied=0;stats.lastFloor=min;return 0;}
  for(const {m,slot,indices,Y0} of slots){
   m.morphTargetInfluences[slot]=1;
   for(let j=0;j<indices.length;j++){m.getVertexPosition(indices[j],work);work.applyMatrix4(m.matrixWorld);const y=Y0[j],d=work.y-y;if(y<floor){if(d<=1e-8){required=Infinity;continue;}required=Math.max(required,(floor-y)/d);}else if(d<0)cap=Math.min(cap,(y-floor)/(-d));}
  }
  const feasible=Number.isFinite(required)&&required<=Math.min(1,cap)+1e-6;if(!feasible)stats.unreachable++;
  const weight=clamp(Math.min(cap,Math.max(Number.isFinite(required)?required:1,priorWeight-Math.max(0,dt)*3)));
  for(const {m,slot} of slots)m.morphTargetInfluences[slot]=weight;
  stats.samples++;stats.lastRequired=required;stats.lastApplied=weight;stats.lastFloor=min;priorWeight=weight;return weight;
 }
 return {update,slots:slots.length,stats};
}
