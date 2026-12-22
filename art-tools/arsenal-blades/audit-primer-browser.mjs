// Verify actual laziness, deduplicated fetch, retry and sync factory behavior.
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require('playwright'),root=resolve(process.argv[2]??'dist'),requests=[];
let fail='oathglass-rapier',corrupt=null,hang=null;
const html='<script type="module">import * as T from "/vendor/three.module.min.js";import * as B from "/arsenal-blades.js";window.B=B;window.T=T;window.ready=true</script>';
const mimes={'.js':'application/javascript','.json':'application/json','.webp':'image/webp'};
const server=createServer(async(req,res)=>{const p=new URL(req.url,'http://x').pathname;if(p==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end(html);return;}if(p.startsWith('/arsenal-models/')||p.startsWith('/arsenal-textures/'))requests.push(p);
 if(hang&&p.endsWith('/'+hang+'.json')){return;}
 if(fail&&p.endsWith('/'+fail+'.json')){res.writeHead(503).end('intentional test retry');return;}
 try{const f=resolve(root,'.'+p);let data=await readFile(f);
 if(corrupt&&p.endsWith('/'+corrupt.id+'.json')){const d=JSON.parse(data);if(corrupt.kind==='wrongID')d.id='sunken-crown';else if(corrupt.kind==='truncated')d.meshes[0].p=d.meshes[0].p.slice(0,-4);else if(corrupt.kind==='varint'){const b=Buffer.from(d.meshes[0].p,'base64');for(let i=0;i<6;i++)b[i]=255;d.meshes[0].p=b.toString('base64');}data=Buffer.from(JSON.stringify(d));}
 res.writeHead(200,{'Content-Type':mimes[extname(f)]??'application/octet-stream'}).end(data);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({...(process.env.BROWSER_BINARY?{executablePath:process.env.BROWSER_BINARY}:{}),args:['--no-sandbox']});
try{
 const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction(()=>window.ready);assert.equal(requests.length,0);
 const invalid=await page.evaluate(()=>B.primeBlade(T,'missing'));assert.equal(invalid,false);
 const pre=await page.evaluate(()=>{try{B.createBladeProp(T,'eclipse-talon');return false;}catch(e){return /not primed/.test(e.message);}});assert(pre);
 const duplicate=await page.evaluate(async()=>{const t=performance.now();const r=await Promise.all([B.primeBlade(T,'sunken-crown'),B.primeBlade(T,'sunken-crown')]);const a=B.createBladeProp(T,'sunken-crown'),b=B.createBladeProp(T,'sunken-crown',{mirror:true});return{r,shared:a.children[0].geometry===b.children[0].geometry,mirror:b.scale.x,ms:performance.now()-t};});
 assert.deepEqual(duplicate.r,[true,true]);assert(duplicate.shared);assert.equal(duplicate.mirror,-1);
 assert.equal(requests.filter(p=>p.endsWith('/sunken-crown.json')).length,1);
 assert(requests.every(p=>p.includes('sunken-crown')));
 const failed=await page.evaluate(async()=>{try{await B.primeBlade(T,'oathglass-rapier');return false;}catch(e){return /503/.test(e.message);}});assert(failed);
 fail=null;hang='oathglass-rapier';
 const timeout=await page.evaluate(async()=>{const t=performance.now();try{await Promise.all([B.primeBlade(T,'oathglass-rapier'),B.primeBlade(T,'oathglass-rapier')]);return {error:null,ms:performance.now()-t};}catch(e){return {error:e.message,ms:performance.now()-t};}});
 assert.match(timeout.error,/timed out/);assert(timeout.ms>=14900&&timeout.ms<35000);assert.equal(requests.filter(p=>p.endsWith('/oathglass-rapier.json')).length,2);
 hang=null;assert(await page.evaluate(()=>B.primeBlade(T,'oathglass-rapier')));assert.equal(requests.filter(p=>p.endsWith('/oathglass-rapier.json')).length,3);
 assert(requests.every(p=>p.includes('sunken-crown')||p.includes('oathglass-rapier')));
 const malformed=[];
 for(const [id,kind] of [['ashglass-crescent','wrongID'],['eclipse-talon','truncated'],['thornwheel','varint']]){
  corrupt={id,kind};const result=await page.evaluate(async id=>{try{await B.primeBlade(T,id);return 'unexpected success';}catch(e){return e.message;}},id);assert(!result.includes('unexpected success'));
  assert.equal(requests.filter(p=>p.includes(id)&&p.includes('arsenal-textures')).length,0);
  corrupt=null;assert(await page.evaluate(id=>B.primeBlade(T,id),id));assert.equal(requests.filter(p=>p.endsWith('/'+id+'.json')).length,2);
  malformed.push({id,kind,result,retry:true});
 }
 await page.waitForFunction(()=>{const p=B.createBladeProp(T,'oathglass-rapier');let ok=true;p.traverse(o=>{if(o.isMesh)for(const t of Object.values(o.material))if(t?.isTexture&&(!t.image||!(t.image.naturalWidth??t.image.width)))ok=false;});return ok;});
 console.log(JSON.stringify({startupRequests:0,duplicate,retrySucceeded:true,timeout,malformed,geometryRequests:requests.filter(x=>x.includes('/arsenal-models/')),textureRequests:requests.filter(x=>x.includes('/arsenal-textures/')).length},null,2));
}finally{await browser.close();server.close();}
