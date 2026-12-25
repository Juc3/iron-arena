// Isolated visual-only game art remesh adapter. It must never replace original game's assetRoot,
// traceProp, authoritative holder, hitboxes, effects or simulation tree. No deployment in this module.
const decode=(text,Type)=>{const s=atob(text),p=new Uint8Array(s.length);for(let i=0;i<s.length;i++)p[i]=s.charCodeAt(i);if(p.byteLength%Type.BYTES_PER_ELEMENT)throw Error('Invalid isolated visual patch buffer');return new Type(p.buffer)};
async function bytesSHA(a){const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('');}
export async function buildDiagnosticGripVisual(T,source,packet){
 if(packet?.relic!=='cinder-orrery'||source?.name!=='Cinder Orrery'||!Array.isArray(packet.patches)||packet.patches.length!==1)throw Error('Exact isolated Cinder Orrery diagnostic required');
 const clone=source.clone(true);
 for(const p of packet.patches){
  const orig=source.getObjectByName(p.meshName),target=clone.getObjectByName(p.meshName);if(!orig?.isMesh||!target?.isMesh||orig.material!==target.material)throw Error('Source original visual material mismatch');
  const g=orig.geometry;const actual={positionSHA:await bytesSHA(g.attributes.position.array),normalSHA:await bytesSHA(g.attributes.normal.array),uvSHA:await bytesSHA(g.attributes.uv.array),colorSHA:await bytesSHA(g.attributes.color.array),indexSHA:await bytesSHA(g.index.array)};
  for(const [k,v]of Object.entries(actual))if(v!==p.originalGeometry[k])throw Error('Source artwork buffer identity mismatch '+p.meshName+'/'+k);
  const pos=decode(p.position,Float32Array),normal=decode(p.normal,Float32Array),uv=decode(p.uv,Float32Array),color=decode(p.color,Float32Array),ix=decode(p.index,p.indexType==='uint32'?Uint32Array:Uint16Array);
  if(pos.length!==p.vertexCount*3||normal.length!==pos.length||uv.length!==p.vertexCount*2||color.length!==pos.length||ix.length!==p.triangleCount*3||ix.some(i=>i>=p.vertexCount))throw Error('Isolated visual patch packet invalid');
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.BufferAttribute(pos,3));gg.setAttribute('normal',new T.BufferAttribute(normal,3));gg.setAttribute('uv',new T.BufferAttribute(uv,2));gg.setAttribute('color',new T.BufferAttribute(color,3));gg.setIndex(new T.BufferAttribute(ix,1));gg.computeBoundingBox();gg.computeBoundingSphere();target.geometry=gg;
 }
 // Source materials intentionally remain exact object identity, including original textures in browser.
 clone.userData.isolatedGripRemesh=true;
 return clone;
}
