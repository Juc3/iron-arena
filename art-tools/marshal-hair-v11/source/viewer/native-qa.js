const pause=ms=>new Promise(r=>setTimeout(r,ms));
const insist=(v,msg)=>{if(!v)throw Error(msg)};
const audit=()=>window.__hairReviewAudit();
const until=async test=>{for(let i=0;i<900;i++){if(test())return;if(audit().failReason==='load-error'||audit().failReason==='renderer'||audit().failReason==='render-error')throw Error(JSON.stringify(audit()));await pause(160)}throw Error('Timeout '+JSON.stringify(audit()))};
const post=async(name,data)=>{const r=await fetch('/__qa_capture?name='+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error('post failed')};
async function capture(name){const img=window.__hairReviewCapture();const s=audit();await post(name,{img,state:s});return s}
async function run(){
 let result;
 try{
  await until(()=>audit().drawn&&!audit().poster);
  if(new URLSearchParams(location.search).has('quality')){
   const retried=await capture('light-retry');
   insist(retried.pixelMode==='light'&&retried.render.pixelRatio===1,'light retry');
   const earlier=JSON.parse(sessionStorage.getItem('hairQA')||'{}');
   await post('finished',{...earlier,retried,success:true});return;
  }
  if(new URLSearchParams(location.search).has('alpha-probe')){
   insist(audit().active==='v11','probe candidate required');
   const materials=new Set();
   model.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name?.includes('facial tuft atlas'))materials.add(m)});
   insist(materials.size>0,'facial materials not found');
   const tests={};
   document.querySelector('[data-view=front]').click();
   for(const cut of [.30,.15,.08,.02]){for(const m of materials){m.alphaTest=cut;m.needsUpdate=true}tests[cut]=await capture('facial-cut-'+String(cut).replace('.','p'))}
   await post('finished',{success:true,mode:'alpha-probe',materials:materials.size,tests});return;
  }
  if(new URLSearchParams(location.search).has('candidate-only')){
   const candidate={hero:await capture('candidate-hero')};
   insist(candidate.hero.active==='v11'&&candidate.hero.metrics.anisotropic>0&&candidate.hero.metrics.maskMeshes>0,'exact V11 material load');
   for(const id of ['front','side','back','iso']){document.querySelector('[data-view="'+id+'"]').click();candidate[id]=await capture('candidate-'+id);insist(!candidate[id].errors.length&&!candidate[id].poster,'candidate render '+id)}
   $('reset').click();document.querySelector('[data-light=edge]').click();candidate.edge=await capture('candidate-crosslight');
   document.querySelector('[data-light=moon]').click();candidate.moon=await capture('candidate-moon');
   $('reset').click();document.querySelector('[data-view=front]').click();
   adjustZoom(.65);candidate.far=await capture('candidate-front-far');
   adjustZoom(1.8/.65);candidate.close=await capture('candidate-front-close');
   await post('finished',{success:true,mode:'candidate-only',candidate,viewport:[innerWidth,innerHeight]});return;
  }
  const init=await capture('baseline-hero');insist(init.active==='v10'&&init.metrics.triangles===356730&&init.metrics.meshes===13,'baseline metrics');
  if(new URLSearchParams(location.search).has('final-fast')){
   insist(init.candidateAvailable,'final candidate required');
   for(const id of ['front','side','back']){document.querySelector('[data-view="'+id+'"]').click();await capture('baseline-'+id)}
   $('reset').click();document.querySelector('[data-light=edge]').click();
   const before=await capture('baseline-crosslight');
   $('candidate').click();await until(()=>audit().active==='v11'&&audit().drawn&&!audit().poster);
   const selected=await capture('candidate-crosslight');
   for(const k of ['view','lighting','zoom','az','el'])insist(selected[k]===before[k],'camera state '+k);
   insist(JSON.stringify(selected.camera)===JSON.stringify(before.camera),'exact camera position');
   insist(selected.metrics.maskMeshes>0&&selected.metrics.anisotropic>0,'new mask/anisotropy material missing');
   $('reset').click();
   const candidate={};
   for(const id of ['hero','front','side','back','iso']){document.querySelector('[data-view="'+id+'"]').click();candidate[id]=await capture('candidate-'+id);insist(!candidate[id].errors.length&&!candidate[id].poster,'candidate render '+id)}
   document.querySelector('[data-light=moon]').click();candidate.moon=await capture('candidate-moon');
   const controls=[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0).map(b=>{const r=b.getBoundingClientRect();return{text:b.textContent,w:r.width,h:r.height,x:r.x,right:r.right}});
   insist(controls.every(b=>b.w>=44&&b.h>=44&&b.x>=0&&b.right<=innerWidth+1),'control clipped');
   insist(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
   await post('finished',{success:true,mode:'final-fast',init,before,selected,candidate,controls,viewport:[innerWidth,innerHeight]});return;
  }
  const views={},lights={};
  for(const id of ['front','side','back','iso','hero']){
   document.querySelector('[data-view="'+id+'"]').click();views[id]=await capture('baseline-'+id);insist(views[id].view===id&&!views[id].poster,'angle '+id);
  }
  for(const id of ['edge','moon','studio']){
   document.querySelector('[data-light="'+id+'"]').click();lights[id]=await capture('baseline-'+id);insist(lights[id].lighting===id&&!lights[id].poster,'light '+id);
  }
  document.querySelector('[data-view=side]').click();$('zoomin').click();document.querySelector('[data-light=edge]').click();const before=audit();let switched=null,restored=null;
  if(init.candidateAvailable){
   $('candidate').click();await until(()=>audit().active==='v11'&&audit().drawn&&!audit().poster);
   switched=await capture('candidate-side');for(const k of ['view','lighting','zoom','az','el'])insist(switched[k]===before[k],'camera state changed '+k);
   insist(JSON.stringify(switched.camera)===JSON.stringify(before.camera),'camera position changed');
   // candidate captures use identical calibrated camera and light as V10.
   $('reset').click();for(const id of ['hero','front','back','iso']){document.querySelector('[data-view="'+id+'"]').click();await capture('candidate-'+id)}
   document.querySelector('[data-light=moon]').click();await capture('candidate-moon');
   $('reset').click();document.querySelector('[data-view=side]').click();$('zoomin').click();document.querySelector('[data-light=edge]').click();
   $('baseline').click();await until(()=>audit().active==='v10'&&audit().drawn&&!audit().poster);
   restored=await capture('baseline-restored');insist(restored.zoom===before.zoom&&restored.lighting===before.lighting,'restored state');
  }else insist($('candidate').disabled,'unavailable candidate not disabled');
  $('reset').click();const reset=audit();insist(reset.view==='hero'&&reset.zoom===1&&reset.lighting==='studio','reset failure');
  const touchBounds=[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().width>0).map(b=>{const r=b.getBoundingClientRect();return{text:b.textContent,w:r.width,h:r.height,x:r.x,right:r.right}});
  insist(touchBounds.every(b=>b.w>=44&&b.h>=44&&b.x>=0&&b.right<=innerWidth+1),'control clipped '+JSON.stringify(touchBounds));
  insist(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
  const ext=renderer.getContext().getExtension('WEBGL_lose_context');const induced=ext?'real-extension':'synthetic';
  if(ext)ext.loseContext();else canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  await until(()=>audit().poster&&audit().failReason==='context-lost');await until(()=>$('poster').complete&&$('poster').naturalWidth>0);
  const loss=audit();insist(loss.poster&&loss.failReason==='context-lost','context fallback');insist(loss.posterView==='hero','correct static pose');
  result={init,views,lights,before,switched,restored,reset,touchBounds,viewport:[innerWidth,innerHeight],induced,loss};
  if(new URLSearchParams(location.search).has('no-retry')){await post('finished',{success:true,...result});return}
  sessionStorage.setItem('hairQA',JSON.stringify(result));$('light3d').click();
 }catch(e){await post('finished',{success:false,error:String(e),state:audit(),result})}
}
run();
