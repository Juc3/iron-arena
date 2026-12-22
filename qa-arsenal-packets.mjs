// Test-only hydrate exact published model packets before mounting. Blade
// factories already use the exact disk JSON in Node; other categories use
// their existing validated decoder, not procedural authoring fallbacks.
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {HEAVY_PROP_IDS,cacheHeavyPacket} from './dist/arsenal-heavy.js';
import {ARCANA_PROP_IDS,ARCANA_BAKE_REVISION,hydrateArcanaGeometry} from './dist/arsenal-arcana.js';
export async function hydrateAuditProps(T,filter=null){
 const use=id=>!filter||filter.includes(id);
 for(const id of HEAVY_PROP_IDS.filter(use)){const b=await readFile(new URL('./dist/arsenal-models/heavy/'+id+'.iah',import.meta.url));cacheHeavyPacket(T,id,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
 for(const id of ARCANA_PROP_IDS.filter(use)){const b=await readFile(new URL('./dist/arsenal-models/arcana/'+id+'.'+ARCANA_BAKE_REVISION+'.arcana',import.meta.url));hydrateArcanaGeometry(T,id,gunzipSync(b));}
}
