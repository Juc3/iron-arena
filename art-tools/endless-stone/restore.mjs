import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const here=new URL('./',import.meta.url),out=new URL('../../dist/roster/environment/',here);
const manifest=JSON.parse(await readFile(new URL('manifest.json',here),'utf8'));
await mkdir(out,{recursive:true});
for(const [name,spec] of Object.entries(manifest)){
 const raw=(await Promise.all(spec.parts.map(file=>readFile(new URL(file,here),'utf8')))).join('').replace(/\s/g,'');
 const bytes=Buffer.from(raw,'base64'),sha=createHash('sha256').update(bytes).digest('hex');
 if(bytes.length!==spec.bytes||sha!==spec.sha256)throw Error('Stone asset validation failed: '+name);
 await writeFile(new URL(name,out),bytes);
 console.log('Restored '+name+' ('+bytes.length+' bytes)');
}
