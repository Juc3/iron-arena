// Research candidate only: native gzip transport, not deployed. Same IAH1
// geometry and material bytes, no dependencies or startup preloading.
const MAX_PACKET=8_000_000,MAX_GZIP=1_000_000;
function packetHeader(bytes,id){
 if(bytes.byteLength<10||bytes.byteLength>MAX_PACKET||String.fromCharCode(...bytes.subarray(0,4))!=='IAH1')throw Error('Invalid IAH1 packet envelope');
 const n=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(4,true);
 if(n<2||n>65536||8+n>=bytes.byteLength)throw Error('Invalid IAH1 header length');
 if(JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+n))).id!==id)throw Error('Wrong IAH1 packet');
 return bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:bytes.slice().buffer;
}
async function unzipBounded(bytes,signal){
 if(bytes.byteLength>MAX_GZIP||bytes[0]!==31||bytes[1]!==139)throw Error('Invalid gzip envelope');
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 const abort=()=>{reader.cancel().catch(()=>{});};signal.addEventListener('abort',abort,{once:true});
 const chunks=[];let total=0;
 try{
  while(true){
   if(signal.aborted)throw Error('decompression aborted');
   const {done,value}=await reader.read();
   if(signal.aborted)throw Error('decompression aborted');if(done)break;
   total+=value.byteLength;if(total>MAX_PACKET){await reader.cancel();throw Error('Decoded visual packet too large');}chunks.push(value);
  }
  if(chunks.length===1)return chunks[0];
  const out=new Uint8Array(total);let p=0;for(const c of chunks){out.set(c,p);p+=c.byteLength;}return out;
 }finally{signal.removeEventListener('abort',abort);reader.releaseLock();}
}
async function attempt(url,id,gzip,ms){
 const controller=new AbortController();let timer;
 try{
  return await Promise.race([
   (async()=>{
    const response=await fetch(url,{signal:controller.signal});if(!response.ok)return null;
    let data=new Uint8Array(await response.arrayBuffer());
    if(gzip&&data[0]===31&&data[1]===139)data=await unzipBounded(data,controller.signal);
    // Hosts may attach Content-Encoding:gzip, which fetch transparently
    // decompresses. Accept valid IAH1 in that case without a second unzip.
    return packetHeader(data,id);
   })(),
   new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(null);},ms);})
  ]);
 }catch{return null;}finally{clearTimeout(timer);}
}
export async function transferHeavyPacket(id,base,{timeout=12000,allowGzip=typeof DecompressionStream==='function'}={}){
 const url=new URL(id+'.iah',base);
 if(allowGzip&&typeof DecompressionStream==='function'){
  const first=Math.floor(timeout*.58),gzipUrl=new URL(url);gzipUrl.pathname+='.gz';
  const result=await attempt(gzipUrl,id,true,first);
  if(result)return {bytes:result,transport:'gzip'};
  const bytes=await attempt(url,id,false,timeout-first);return bytes?{bytes,transport:'raw-fallback'}:null;
 }
 const bytes=await attempt(url,id,false,timeout);return bytes?{bytes,transport:'raw'}:null;
}
