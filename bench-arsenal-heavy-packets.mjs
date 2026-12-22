import * as Three from './dist/vendor/three.module.min.js';
import {createHeavyProp,decodeHeavyPacket,HEAVY_PROP_IDS} from './dist/arsenal-heavy.js';
import {readFile} from 'node:fs/promises';
const rows=[];
for(const id of HEAVY_PROP_IDS){
 const bytes=await readFile(new URL('./dist/arsenal-models/heavy/'+id+'.iah',import.meta.url));
 let proc=[],decode=[];
 for(let rep=0;rep<3;rep++){
 const T={...Three},U={...Three};
 let start=performance.now();createHeavyProp(T,id);proc.push(performance.now()-start);
 start=performance.now();decodeHeavyPacket(U,bytes,id);decode.push(performance.now()-start);
 }
 const median=a=>a.sort((x,y)=>x-y)[1];rows.push({id,bytes:bytes.length,proceduralMs:median(proc),decodeMs:median(decode),proc,decode});
}
console.log(JSON.stringify(rows,null,2));
