// Bounded GPU residency for dormant original *new* fantasy gear. CPU source
// and immutable art templates stay cached; dispose releases renderer objects
// but not decoded images or typed arrays. Reactivation uploads only on demand.
// Shared geometry/material/texture identities are never evicted while an
// active or recently selected entry owns them. No per-frame traversal.
export function makeArsenalResidency(limit=4){
 const catalog=new Map(),recent=new Map(),permanent=new Map(),dormant=new WeakSet();
 let active=null,evictions=0,reactivations=0,disposed={geometry:0,material:0,texture:0};
 const kinds=['geometry','material','texture'];
 function inspect(roots){
  const resources={geometry:new Set(),material:new Set(),texture:new Set()};
  for(const root of roots)root?.traverse?.(o=>{
   if(!o.isMesh)return;
   if(o.geometry)resources.geometry.add(o.geometry);
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m)continue;resources.material.add(m);
    for(const value of Object.values(m))if(value?.isTexture)resources.texture.add(value);
   }
  });
  return resources;
 }
 function union(entries){
  const resources={geometry:new Set(),material:new Set(),texture:new Set()};
  for(const set of entries)for(const kind of kinds)for(const value of set[kind])resources[kind].add(value);
  return resources;
 }
 function revive(set){
  for(const kind of kinds)for(const value of set[kind])if(dormant.delete(value)){
   // Three.js rebuilds disposed renderer properties lazily. Explicitly
   // bump updated GPU source versions for existing decoded texture/material.
   if(kind==='material'||kind==='texture'&&value.image)value.needsUpdate=true;
   reactivations++;
  }
 }
 function activate(id,roots,protect=false){
  const set=inspect(roots);catalog.set(id,set);active=id;revive(set);
  if(protect){permanent.set(id,set);return;}
  recent.delete(id);recent.set(id,set);
  if(recent.size<=limit)return;
  const removed=[];
  while(recent.size>limit){const key=recent.keys().next().value;removed.push(recent.get(key));recent.delete(key);evictions++;}
  const retained=union([...permanent.values(),...recent.values()]),unused=union(removed);
  for(const kind of kinds)for(const value of unused[kind]){
   if(retained[kind].has(value)||dormant.has(value))continue;
   value.dispose?.();dormant.add(value);disposed[kind]++;
  }
 }
 function stats(){
  const all=union(catalog.values()),live=union(recent.values()),total=union([...permanent.values(),...recent.values()]);
  function decoded(set){let bytes=0;for(const t of set.texture){
   const image=t.image,w=image?.width??image?.naturalWidth??0,h=image?.height??image?.naturalHeight??0;
   if(w&&h)bytes+=Math.ceil(w*h*4*(t.generateMipmaps===false?1:4/3));
  }return bytes;}
  const counts=set=>Object.fromEntries(kinds.map(k=>[k,set[k].size]));
  return {active,limit,recent:[...recent.keys()],catalogEntries:catalog.size,recentResources:counts(live),protectedAndRecent:counts(total),catalogResources:counts(all),estimatedRecentDecodedMipBytes:decoded(live),estimatedCatalogDecodedMipBytes:decoded(all),evictions,reactivations,disposed:{...disposed}};
 }
 return {activate,stats};
}
