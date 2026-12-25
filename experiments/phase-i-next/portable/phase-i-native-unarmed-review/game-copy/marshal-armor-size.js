/** Reversible per-piece/region uniform armor size controls for exactly batched V12 GLB.
 * Mutates only POSITION ranges mapped from original named armor pieces; no bones,
 * skin weights, attack, gait or contact state touched. Uniform scale keeps normals/tangents valid.
 * This is a debug art tool. Non-default scales require pose clearance re-audit.
 */
export function makeMarshalArmorSizing(root,metadata,{min=.85,max=1.15}={}){
 if(!root?.getObjectByName||!metadata?.pieces||!metadata?.groups)throw Error('Missing exact Marshal sizing metadata');
 if(!Number.isFinite(min)||!Number.isFinite(max)||min<=0||min>=1||max<=1)throw Error('Bad sizing limits');
 const records=new Map(),byBatch=new Map(),groupScale=new Map(),pieceScale=new Map();
 function findMesh(name){const n=root.getObjectByName(name);if(n?.isSkinnedMesh)return n;const meshes=[];n?.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});if(meshes.length===1)return meshes[0];throw Error('Exact Marshal batch missing or ambiguous: '+name);}
 for(const [name,p]of Object.entries(metadata.pieces)){
  if(!metadata.groups[p.group]||!p.ranges?.length||!p.piecePivot?.every(Number.isFinite))throw Error('Bad Marshal piece '+name);
  records.set(name,p);pieceScale.set(name,1);groupScale.set(p.group,1);
  for(const range of p.ranges){
   let b=byBatch.get(range.batch);if(!b){const mesh=findMesh(range.batch),at=mesh.geometry.getAttribute('position');if(!at||at.itemSize!==3||at.isInterleavedBufferAttribute)throw Error('Unsupported position attribute');b={mesh,at,original:Float32Array.from(at.array),ranges:[]};byBatch.set(range.batch,b);}
   if(!Number.isInteger(range.vertexStart)||!Number.isInteger(range.vertexCount)||range.vertexStart<0||range.vertexCount<=0||range.vertexStart+range.vertexCount>b.at.count)throw Error('Invalid exact Marshal range');
   b.ranges.push({...range,piece:name});
  }
 }
 for(const [name,b]of byBatch){b.ranges.sort((a,c)=>a.vertexStart-c.vertexStart);for(let i=1;i<b.ranges.length;i++)if(b.ranges[i-1].vertexStart+b.ranges[i-1].vertexCount>b.ranges[i].vertexStart)throw Error('Overlapping armor ranges '+name);}
 function clamp(v){if(!Number.isFinite(v))throw Error('Nonfinite size');return Math.min(max,Math.max(min,v));}
 function recompute(names){
  const touched=new Set();
  for(const name of names){const p=records.get(name);if(!p)continue;const gp=metadata.groups[p.group].groupPivot,pp=p.piecePivot,gs=groupScale.get(p.group),ps=pieceScale.get(name);
   for(const range of p.ranges){const b=byBatch.get(range.batch),a=b.at.array,o=b.original;for(let j=range.vertexStart*3;j<(range.vertexStart+range.vertexCount)*3;j+=3){for(let k=0;k<3;k++)a[j+k]=gs===1&&ps===1?o[j+k]:gp[k]+gs*(pp[k]+ps*(o[j+k]-pp[k])-gp[k]);}touched.add(b);}
  }
  for(const b of touched){b.at.needsUpdate=true;b.mesh.geometry.computeBoundingBox?.();b.mesh.geometry.computeBoundingSphere?.();b.mesh.boundingBox=null;b.mesh.boundingSphere=null;}
  return touched.size;
 }
 return {
  groups:()=>[...groupScale.keys()].sort(),pieces:(group=null)=>[...records.keys()].filter(name=>group==null||records.get(name).group===group).sort(),
  groupValue:g=>groupScale.get(g),pieceValue:p=>pieceScale.get(p),
  setGroup(group,value){if(!groupScale.has(group))throw Error('Unknown armor group');const v=clamp(value);groupScale.set(group,v);return {value:v,touched:recompute(metadata.groups[group].pieces)};},
  setPiece(piece,value){if(!pieceScale.has(piece))throw Error('Unknown armor piece');const v=clamp(value);pieceScale.set(piece,v);return {value:v,touched:recompute([piece])};},
  reset(){for(const k of groupScale.keys())groupScale.set(k,1);for(const k of pieceScale.keys())pieceScale.set(k,1);return recompute(records.keys());},
  stats:()=>({groups:groupScale.size,pieces:pieceScale.size,batches:byBatch.size,byteCopies:[...byBatch.values()].reduce((n,b)=>n+b.original.byteLength,0),allDefault:[...groupScale.values(),...pieceScale.values()].every(v=>v===1)})
 };
}
