export function makePhaseGraph(T,marshal,actor,body,bank){
 if(bank.schema!=='source-contact-phase-graph-v1'||bank.modelSHA!=='c5593512342172d732c1ac76fd5ac458db3b00ed33fce502965b802b068329f9'||bank.rate!==60||bank.boneNames.length!==53)throw Error('source graph identity');
 const by=new Map();marshal.group.traverse(n=>{if(n.isBone){if(by.has(n.name))throw Error('duplicate bone');by.set(n.name,n);}});const bones=bank.boneNames.map(n=>{const v=by.get(n);if(!v)throw Error('missing '+n);return v;});
 const capture=()=>bones.map(b=>({p:b.position.toArray(),q:b.quaternion.toArray(),s:b.scale.toArray()}));
 const mismatch=(a,b)=>Math.max(...a.map((p,i)=>Math.max(...p.p.map((v,j)=>Math.abs(v-b[i].p[j])),...p.s.map((v,j)=>Math.abs(v-b[i].s[j])),new T.Quaternion(...p.q).normalize().angleTo(new T.Quaternion(...b[i].q).normalize()))));
 const close=(a,b)=>{if(mismatch(a.pose,b.pose)>1e-5)return false;for(const k of ['l','r']){const x=a.contacts[k],y=b.contacts[k];if(x.planted!==y.planted)return false;if(x.planted&&(!x.station||!y.station||Math.hypot(x.station[0]-a.root[0]-(y.station[0]-b.root[0]),x.station[1]-y.station[1],x.station[2]-a.root[1]-(y.station[2]-b.root[1]))>1e-5))return false;}return true;};
 for(const p of bank.profiles){if(!close(p.initial.at(-1),p.cycle[0])||!close(p.cycle.at(-1),p.cycle[0]))throw Error('cycle authority seam '+p.kind);for(const r of p.releases){const src=p[r.segment].find(x=>x.key===r.phase);if(!src||!close(src,r.rows[0]))throw Error('release authority seam '+p.kind+'/'+r.phase);}}
 if(!close(bank.profiles[0].initial[0],bank.profiles[1].initial[0]))throw Error('controlled standing mismatch');
 let status='awaiting controlled spawn',mode='seed',profile=null,segment=null,rows=null,i=0,origin=null,yaw=0,pending=false,cycles=0,contacts=null;
 const angle=(x,y)=>Math.atan2(Math.sin(x-y),Math.cos(x-y));
 function reset(why='awaiting controlled spawn',seed=true){status=why;mode=seed?'seed':'fallback';profile=null;segment=null;rows=null;i=0;origin=null;pending=false;cycles=0;contacts=null;}
 function fail(why){reset('legacy-unqualified: '+why,false);}
 function bind(next,kind,s){rows=next;i=0;segment=kind;origin=[s.x,s.z];}
 function map(p){const dx=p[0]-rows[0].root[0],dz=p[2]-rows[0].root[1];return[origin[0]+Math.cos(yaw)*dx+Math.sin(yaw)*dz,p[1],origin[1]-Math.sin(yaw)*dx+Math.cos(yaw)*dz];}
 function beforeStep(s,input,eligible){pending=false;if(!eligible||input.commitRegular||input.roll||Number.isFinite(input.faceYaw)||s.rollTime!==null){fail('action/armed/turn/context');return;}if(mode==='seed'||mode==='fallback')return;
  if(mismatch(capture(),rows[i].pose)>1e-5){fail('previous source pose lost');return;}
  const norm=Math.hypot(input.x,input.z),neutral=norm<=.09,fwd=Math.abs(norm-1)<1e-6&&Math.abs(angle(Math.atan2(input.x,input.z),yaw))<1e-6;
  if(mode==='standing'){if(neutral){pending=true;return;}if(!fwd){fail('unqualified initial direction or magnitude');return;}profile=bank.profiles.find(p=>p.kind===(input.sprint?'sprint':'run'));if(!profile){fail('profile unavailable');return;}bind(profile.initial,'initial',s);mode='moving';}
  if(mode==='moving'){if(neutral){const e=profile.releases.find(r=>r.segment===segment&&r.phase===rows[i].key);if(!e||Math.abs(Math.hypot(s.vx,s.vz)-profile.speed)>1e-5||!close(rows[i],e.rows[0])){fail('no qualified release edge at observed '+segment+'/'+rows[i].key);return;}bind(e.rows,'stop',s);mode='stopping';}
   else if(!fwd||!!input.sprint!==(profile.kind==='sprint')){fail('unqualified direction or pace change');return;}
   else if(i===rows.length-1){if(!close(rows[i],profile.cycle[0])){fail('cycle seam mismatch');return;}bind(profile.cycle,'cycle',s);cycles++;}}
  if(mode==='stopping'||mode==='terminal'){if(!neutral){fail('unqualified stop restart');return;}}
  if(i<rows.length-1)i++;pending=true;
 }
 function apply(s,r){actor.position.set(s.x,0,s.z);actor.rotation.y=yaw+r.yaw;body.position.set(0,1.04,0);body.quaternion.identity();marshal.group.position.set(0,0,0);r.pose.forEach((p,j)=>{bones[j].position.fromArray(p.p);bones[j].quaternion.fromArray(p.q).normalize();bones[j].scale.fromArray(p.s);});marshal.group.updateWorldMatrix(true,true);}
 function afterStep(s,eligible,allowSeed=false){if(!eligible){fail('unsupported context');return false;}if(mode==='seed'){if(!allowSeed||Math.hypot(s.vx,s.vz)>1e-8)return false;yaw=s.heading;bind(bank.profiles[0].initial,'standing',s);mode='standing';pending=true;}
 if(!pending)return false;pending=false;const r=rows[i],p=map([r.root[0],0,r.root[1]]);if(Math.hypot(s.x-p[0],s.z-p[2])>1e-5||Math.abs(Math.hypot(s.vx,s.vz)-r.speed)>1e-5||Math.abs(angle(s.heading,yaw))>1e-5){fail('actual postcollision root/speed/heading differs');return false;}
 apply(s,r);contacts=Object.fromEntries(Object.entries(r.contacts).map(([k,c])=>[k,{...c,station:c.station?map(c.station):null}]));if(mode==='stopping'&&i===rows.length-1)mode='terminal';status=mode==='standing'?'controlled exact source standing':profile.kind+' '+segment+' phase '+r.key+' tick '+i+' cycle '+cycles+' '+mode;return true;}
 return {beforeStep,afterStep,reset,get status(){return status;},get mode(){return mode;},get index(){return i;},get segment(){return segment;},get phase(){return rows?.[i]?.key??null;},get cycles(){return cycles;},get contacts(){return contacts;},get graphAuthority(){const r=rows?.[i];return {mode,profile:profile?.kind??null,segment,index:i,phase:r?.key??null,heading:yaw,root:r&&origin?map([r.root[0],0,r.root[1]]):null,contacts};}};
}
