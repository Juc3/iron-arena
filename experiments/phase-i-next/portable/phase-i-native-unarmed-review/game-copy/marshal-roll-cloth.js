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
  slots.push({m,slot});
 });
 function update(roll){
  const u=roll?.u,weight=Number.isFinite(u)?smooth((u-.09)/.18)*(1-smooth((u-.58)/.235)):0;
  for(const {m,slot} of slots)m.morphTargetInfluences[slot]=weight;
  return weight;
 }
 return {update,slots:slots.length};
}
