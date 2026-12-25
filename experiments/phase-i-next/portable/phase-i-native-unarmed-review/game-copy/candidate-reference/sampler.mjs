// Only recorded native 60Hz frames. No procedural continuation, interpolation,
// source re-target, runtime IK, animation loops, or synthetic transitions.
const finite=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite);
export function validate(db){
 if(db?.schema!=='finite-verified-motion-preview-v1'||db.rate!==60||!Array.isArray(db.boneNames)||db.boneNames.length!==53||new Set(db.boneNames).size!==53||db.cycles?.length!==2)throw Error('Motion data invalid');
 if(db.cycles.map(c=>c.id).join(',')!=='run,sprint')throw Error('Expected run and sprint only');
 const counts={run:269,sprint:141};
 for(const c of db.cycles){if(c.rate!==60||c.rows.length!==counts[c.id])throw Error('Clip length mismatch');for(let i=0;i<c.rows.length;i++){
  const r=c.rows[i];if(r.index!==i||Math.abs(r.time-i/60)>1e-7||!finite(r.path,2)||!finite(r.actorP,3)||!finite(r.actorQ,4)||!finite(r.bodyP,3)||!finite(r.bodyQ,4)||!finite(r.groupP,3)||r.bonePose.length!==53||!Number.isFinite(r.speed)||!Array.isArray(r.morphs))throw Error('Invalid pose '+c.id+'/'+i);
  if(r.bonePose.some(b=>!finite(b.p,3)||!finite(b.q,4)||!finite(b.s,3)||Math.abs(Math.hypot(...b.q)-1)>1e-3||b.s.some(s=>s<=0)))throw Error('Invalid local bone '+c.id+'/'+i);
  if(i===0?r.sourcePhase!=='Standing entry':!r.sourcePhase.startsWith('source-'))throw Error('Unsupported pose in preview');
 }
 if(c.rows.at(-1).sourcePhase!=='source-terminal-hold')throw Error('Terminal reference missing');
 }
 return db;
}
export const duration=c=>(c.rows.length-1)/60;
export function frameAt(c,t){if(!Number.isFinite(t))throw Error('Invalid time');return c.rows[Math.max(0,Math.min(c.rows.length-1,Math.floor(t*60+1e-7)))];}
export function mapBones(scene,names){const found=new Map();scene.traverse(b=>{if(b.isBone&&names.includes(b.name)){if(found.has(b.name))throw Error('Duplicate bone');found.set(b.name,b);}});return names.map(n=>{const b=found.get(n);if(!b)throw Error('Missing bone '+n);return b;});}
export function applyFrame(bones,row){for(let i=0;i<bones.length;i++){const b=bones[i],p=row.bonePose[i];b.position.fromArray(p.p);b.quaternion.fromArray(p.q).normalize();b.scale.fromArray(p.s);}}
