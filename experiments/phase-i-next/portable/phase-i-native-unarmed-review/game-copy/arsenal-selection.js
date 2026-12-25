// Last-intent-wins transaction for lazy art packets. Nothing commits until the
// chosen preparation resolves; superseded packets may warm caches, but never
// alter the equipped or previewed item. A no-primer selection commits sync.
export function makeLatestSelection(){
 let serial=0,current=null;
 function cancel(){serial++;current=null;}
 function request(id,prepare){
  const token=++serial;
  let result;try{result=prepare?.(id)??null;}catch{result=false;}
  if(!result||typeof result.then!=='function'){current=null;return {id,token,loading:false,prepared:result!==false};}
  const pending={id,token,loading:true,ready:false,prepared:false};current=pending;
  pending.promise=Promise.resolve(result).then(value=>{
   if(current===pending){pending.loading=false;pending.ready=true;pending.prepared=!!value;}
   return current===pending;
  },()=>{
   if(current===pending){pending.loading=false;pending.ready=true;pending.prepared=false;}
   return current===pending;
  });
  return pending;
 }
 function take(){if(!current?.ready)return null;const ready=current;current=null;return ready;}
 return {request,take,cancel,pending:()=>current};
}
