/** Original Iron Arena videogame prop meshes, baked offline from the
 * artist-approved traced concept models. The module performs only compact
 * typed-buffer decode at first selection; no runtime polygon refinement.
 * Geometry dimensions are game-scene visual units, not fabrication specs.
 */
export const BLADE_PROP_IDS=Object.freeze(['sunken-crown','ashglass-crescent','oathglass-rapier','eclipse-talon','thornwheel']);
const known=new Set(BLADE_PROP_IDS),records=new Map(),pending=new Map();
// Only node CPU/asset audits use synchronous disk records. Browsers never
// resolve this node module and fetch only a selected original prop's payload.
const readNode=typeof document==='undefined'&&typeof process!=='undefined'&&process.versions?.node
 ?(await import('node:fs')).readFileSync:null;
function recordURL(id){return new URL('./arsenal-models/blades/'+id+'.json',import.meta.url);}
function validate(id,data){
 const keys=new Set(['faces','edges','wrap','apertures','rear','rims','star']);
 if(!data||data.id!==id||data.schema!==1||!data.info||!Array.isArray(data.meshes)||data.meshes.length<2||data.meshes.length>9)throw new Error('Invalid visual model record '+id);
 const seen=new Set();
 for(const m of data.meshes){
  if(seen.has(m.key)||!keys.has(m.key)||!Number.isInteger(m.count)||m.count<3||m.count>80000||!Number.isInteger(m.indexCount)||m.indexCount<3||m.indexCount>150000||m.indexCount%3||typeof m.p!=='string'||typeof m.n!=='string'||typeof m.i!=='string'||(m.u!==null&&typeof m.u!=='string'))throw new Error('Invalid visual mesh '+id+'/'+m.key);
  seen.add(m.key);
  for(const [text,count] of [[m.p,m.count*3],[m.n,m.count*3],[m.i,m.indexCount],...(m.u===null?[]:[[m.u,m.count*2]])]){
   if(text.length<4*Math.ceil(count/3)||text.length>4*Math.ceil(count*5/3))throw new Error('Invalid visual buffer size '+id+'/'+m.key);
  }
 }
 if(!seen.has('faces')||!seen.has('edges'))throw new Error('Incomplete visual mesh '+id);
 records.set(id,data);return data;
}
function record(id){
 if(records.has(id))return records.get(id);
 if(readNode)return validate(id,JSON.parse(readNode(recordURL(id),'utf8')));
 throw new Error('Visual model not primed: '+id);
}
async function request(id){
 if(records.has(id)||readNode)return record(id);
 if(!pending.has(id)){
  // Bound a silent/hung connection as well as explicit HTTP errors. A
  // timed-out model remains unselected and its next request can refetch.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  const job=fetch(recordURL(id),{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error('Could not load visual model '+id+' ('+r.status+')');return r.text().then(text=>{if(text.length>400000)throw new RangeError('Visual model too large');return JSON.parse(text);});}).then(d=>validate(id,d)).catch(error=>{if(controller.signal.aborted)throw new Error('Visual model timed out '+id);throw error;}).finally(()=>{clearTimeout(timer);pending.delete(id);});
  pending.set(id,job);
 }
 return await pending.get(id);
}
const PALETTE=Object.freeze({'sunken-crown':0x75746b,'ashglass-crescent':0x9d7958,'oathglass-rapier':0xaaa9a0,'eclipse-talon':0x60564f,'thornwheel':0x837a61});
const cache=new WeakMap();
function decode(text,length,scale,stride,Type=Float32Array){
 const bytes=atob(text),values=new Type(length),last=new Int32Array(stride);
 let p=0;
 for(let i=0;i<length;i++){
  let b=0,n=0,m=1,digits=0;
  do{if(++digits>5)throw new RangeError('Invalid visual varint');if(p>=bytes.length)throw new RangeError('Truncated visual prop buffer');b=bytes.charCodeAt(p++);n+=(b&127)*m;m*=128;}while(b&128);
  const j=i%stride,d=n%2?-(n+1)/2:n/2;
  const next=last[j]+d;
  if(!Number.isSafeInteger(next)||next<-2147483648||next>2147483647)throw new RangeError('Visual prop value overflow');
  last[j]=next;values[i]=next/scale;
  if(values[i]!==next/scale&&scale===1)throw new RangeError('Visual prop index overflow');
 }
 if(p!==bytes.length)throw new RangeError('Unexpected visual prop payload');
 return values;
}
function materialMaps(T,id,failed){
 if(typeof document==='undefined')return null;
 const loader=new T.TextureLoader();
 const load=name=>{
  const tex=loader.load(new URL('./arsenal-textures/blades/'+id+'-'+name+'.webp',import.meta.url).href,undefined,undefined,()=>queueMicrotask(()=>failed(name)));
  tex.name=id+' '+name;tex.anisotropy=2;
  if(['face','edge','wrap','rear-finial','emission'].includes(name))tex.colorSpace=T.SRGBColorSpace;
  if(name==='wrap')tex.wrapS=T.RepeatWrapping;
  return tex;
 };
 return {face:load('face'),normal:load('normal'),orm:load('orm'),emission:load('emission'),edge:load('edge'),wrap:load('wrap'),rear:id==='oathglass-rapier'?load('rear-finial'):null};
}
function fromRecord(T,m){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(decode(m.p,m.count*3,1e6,3),3));
 const n=decode(m.n,m.count*3,32767,3);
 // Quantized normals are restored to unit length without changing topology.
 for(let i=0;i<n.length;i+=3){const d=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=d;n[i+1]/=d;n[i+2]/=d;}
 g.setAttribute('normal',new T.BufferAttribute(n,3));
 if(m.u)g.setAttribute('uv',new T.BufferAttribute(decode(m.u,m.count*2,65535,2),2));
 const indices=decode(m.i,m.indexCount,1,1,m.count>65535?Uint32Array:Uint16Array);
 if(indices.some(i=>i>=m.count))throw new RangeError('Visual prop index outside mesh');
 g.setIndex(new T.BufferAttribute(indices,1));
 g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function template(T,id){
 const root=new T.Group(),data=record(id),failed=new Set(),mats={},decoded=[];
 try{for(const m of data.meshes)decoded.push(fromRecord(T,m));}
 catch(error){for(const g of decoded)g.dispose();throw error;}
 const map=materialMaps(T,id,name=>{
  failed.add(name);
  const m=name==='edge'?mats.edges:name==='wrap'?mats.wrap:name==='rear-finial'?mats.rear:mats.faces;
  if(!m)return;
  if(['face','edge','wrap','rear-finial'].includes(name)){m.map=null;m.color.set(name==='wrap'?0x514942:PALETTE[id]);}
  if(name==='normal')m.normalMap=null;
  if(name==='orm'){m.roughnessMap=null;m.metalnessMap=null;m.roughness=.48;m.metalness=.5;}
  if(name==='emission'){m.emissiveMap=null;m.emissiveIntensity=0;}
  m.needsUpdate=true;root.userData.failedArtAtlases=[...failed];
 });
 // Actual Foundry art style is much darker than a neutral studio. The
 // partially de-lit source palette and lower metal map multiplier retain
 // color in directional and comic lighting without making the prop unlit.
 const face=new T.MeshStandardMaterial({color:map?0xffffff:PALETTE[id],metalness:map?.68:.50,roughness:map?.88:.42,envMapIntensity:.82});
 face.name=id+' weathered printed PBR';
 if(map){face.map=map.face;face.normalMap=map.normal;face.normalScale.set(.50,.50);face.roughnessMap=map.orm;face.metalnessMap=map.orm;face.emissiveMap=map.emission;face.emissive=new T.Color(0xffffff);face.emissiveIntensity=.29;}
 mats.faces=face;mats.rims=face;
 mats.edges=new T.MeshStandardMaterial({color:map?0xffffff:PALETTE[id],metalness:.49,roughness:.50,envMapIntensity:.8});
 mats.wrap=new T.MeshStandardMaterial({color:map?0xffffff:0x514942,metalness:.20,roughness:.66,envMapIntensity:.62});
 mats.apertures=new T.MeshStandardMaterial({color:id==='sunken-crown'?0x514737:id==='thornwheel'?0x72512d:0x8b704e,metalness:.52,roughness:.58,envMapIntensity:.7});
 mats.rear=new T.MeshStandardMaterial({color:map?0xffffff:0xb5ab97,metalness:.15,roughness:.52,envMapIntensity:.6});
 mats.star=new T.MeshStandardMaterial({color:0x98c9ff,metalness:.12,roughness:.24,emissive:0x3059ad,emissiveIntensity:.38});
 if(map){mats.edges.map=map.edge;mats.wrap.map=map.wrap;if(map.rear)mats.rear.map=map.rear;}
 for(const [i,m] of data.meshes.entries()){
  const mesh=new T.Mesh(decoded[i],mats[m.key]);
  mesh.name=m.key==='star'?'oathglass-faceted-star':m.key==='rims'?'arsenal-'+id+'-raised-medallion-rims':'arsenal-'+id+'-'+m.key;
  mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
 }
 root.name=id;root.userData.arsenalId=id;root.userData.artProjection='Artist concept front/side textured sculpted volumes; offline baked mesh';root.userData.artMetrics=data.info;
 return root;
}
export function createBladeProp(T,requestedId,{mirror=false}={}){
 const id=String(requestedId);if(!known.has(id))return null;
 const prop=ensure(T,id).clone(true);if(mirror)prop.scale.x=-Math.abs(prop.scale.x);return prop;
}

function ensure(T,id){
 let shared=cache.get(T);if(!shared)cache.set(T,shared=new Map());
 if(!shared.has(id))shared.set(id,template(T,id));return shared.get(id);
}
export async function primeBlade(T,requestedId){
 const id=String(requestedId);if(!known.has(id))return false;
 try{await request(id);ensure(T,id);return true;}catch(error){records.delete(id);throw error;}
}
