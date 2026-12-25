// Opt-in developer diagnostic. This module does not import the vendor engine
// until a person explicitly runs the audit, and releases every constructed
// tree immediately after completion. No animation-frame or input hooks.
export function installToolkitBVHDiagnostics(T,{arena,horizon,host,dialog}={}){
 if(!host?.append||!dialog?.addEventListener||!arena?.group?.isObject3D)throw Error('BVH diagnostic host unavailable');
 const doc=host.ownerDocument??document;
 const row=doc.createElement('div');row.className='debugActions debugFull';
 const runButton=doc.createElement('button');runButton.type='button';runButton.id='toolkitBVHRun';runButton.textContent='Run again';
 const clearButton=doc.createElement('button');clearButton.type='button';clearButton.id='toolkitBVHClear';clearButton.textContent='Clear BVH result';
 row.append(runButton,clearButton);
 const result=doc.createElement('p');result.id='toolkitBVHResult';result.className='note debugFull';result.setAttribute('role','status');result.setAttribute('aria-live','polite');result.style.whiteSpace='pre-line';
 host.replaceChildren(row,result);
 let generation=0,disposed=false,pending=null;
 const text=(value,state)=>{result.textContent=value;result.dataset.state=state;};
 const ironroot=arena.audit?.style==='Ironroot March';
 const idle=()=>ironroot?"Static visual triangle probe only. Compares Ironroot terrain and ruins with ordinary raycasts; animated forest/water excluded. Actual movement uses the separate guarded walkable union and named collider boxes.":"Static visual triangle probe only. Compares actual arena/horizon meshes with the renderer's ordinary raycast. Gameplay movement, lock-on, hit checks and collision radius remain unchanged.";
 function clear(){generation++;pending=null;runButton.disabled=false;text(idle(),'idle');}
 clear();
 const formatMs=v=>Number.isFinite(v)?v.toFixed(1)+' ms':'n/a';
 const fmtPoint=p=>p?p.map(v=>v.toFixed(3)).join(', ') :'miss';
 function ironrootRays(){
  const points=[['Safe spawn',-4.95,-4.95],['Shrine approach',-6.9,-7],['Court center',0,0],['Court upper lane',2.3,6.1],['Gate approach',7,12.5],['Gate passage',7,15.2],['Bridge landfall',9.5,2],['Bridge center',13,2],['Lookout',18,2],['Ravine outside deck',13,-3.4],['Ravine outside bridge',13,8.4],['Lookout near cliff',19.1,-2],['West edge',-9.5,0],['Lower approach',-4,-11],['Upper fort edge',7,17.5],['Outside fort gate',7,19],['Forest rim',-13,5],['Exterior north',0,36],['Exterior east',37,4],['Exterior horizon',100,75],['Outer river',13,-20],['Bridge upper edge',13,4.8]];
  const k=Math.SQRT1_2,queries=points.map(([name,u,v])=>({name,ray:new T.Ray(new T.Vector3((v-u)*k,20,(v+u)*k),new T.Vector3(0,-1,0)),planar:true}));
  queries.push({name:'Sky miss',ray:new T.Ray(new T.Vector3(0,50,0),new T.Vector3(0,1,0)),planar:false},{name:'Above landscape miss',ray:new T.Ray(new T.Vector3(0,50,0),new T.Vector3(1,0,0)),planar:false});
  return queries;
 }
 function run(){
  if(disposed)return Promise.resolve(null);
  if(pending)return pending;
  const token=++generation;
  runButton.disabled=true;text('Preparing local BVH visual surface diagnostic…','running');
  const current=()=>!disposed&&token===generation&&dialog.open!==false;
  pending=(async()=>{
   let inspector=null;
   try{
    // Let the running label paint; use the packaged implementation only.
    await new Promise(resolve=>setTimeout(resolve,0));
    if(!current())return null;
    const {makeStaticArenaBVH,deterministicArenaRays,benchmarkStaticBVH}=await import('./toolkit-bvh.js');
    if(!current())return null;
    inspector=makeStaticArenaBVH(T,arena.group,{exclude:arena.staticQueryExclude??[]});
    const s=inspector.summary,queries=ironroot?ironrootRays():deterministicArenaRays(T,{count:24,radius:arena.radius,includeExterior:!!horizon});
    text('Comparing BVH and ordinary visual raycasts…','running');
    await new Promise(resolve=>setTimeout(resolve,0));
    if(!current())return null;
    const b=benchmarkStaticBVH(inspector,queries,{near:.001,far:1200,tolerance:.00001});
    if(!current())return null;
    const sample=b.comparisons.slice(0,ironroot?12:8).map((p,i)=>{
     const q=queries[i],walkable=ironroot&&q.planar&&arena.walkable?arena.walkable(q.ray.origin.x,q.ray.origin.z,.63):null;
     return p.name+': '+fmtPoint(p.bvh?.point)+(p.bvh?' · '+p.bvh.kind:'')+(walkable===null?'':walkable?' · movement lane':' · outside actor clearance');
    }).join('\n');
    const resultText=[
     'Three r'+s.three+' · three-mesh-bvh '+s.version,
     b.queries+' paired rays · '+b.hitCount+' matching surfaces · '+b.mismatch+' mismatches',
     'Max nearest-point error '+(b.maxPointError*1000).toFixed(4)+' mm',
     s.meshes+' static meshes · '+s.instances+' instances · '+s.triangles.toLocaleString()+' triangles',
     'BVH build '+formatMs(s.buildMs)+' · tree buffers '+Math.round(s.bytes/1024)+' KiB (CPU, excludes existing geometry)',
     'Queries: BVH '+formatMs(b.bvhMs)+' / ordinary '+formatMs(b.bruteMs)+' · '+(b.speedup?.toFixed(2)??'n/a')+'× in this browser only',
     'Visual samples (x, y, z in scene units):',sample,
     ironroot?'Gameplay: guarded connected court/gate/bridge/lookout union; nominal radius '+arena.radius.toFixed(2)+' is only the simulation cap. Forest and atmosphere excluded from static visual probes.':'Gameplay disc radius '+arena.radius.toFixed(2)+'; exterior is scenic, no new colliders or targeting changes.',
     'Read-only diagnostic; trees released after each run. Timing is not a frame-rate or physical-device guarantee.'
    ].join('\n');
    text(resultText,b.mismatch?'error':'complete');return {summary:s,benchmark:b};
   }catch(e){
    if(current())text('Static BVH diagnostic unavailable: '+(e?.message??String(e))+'. Gameplay remains unchanged.','error');
    return null;
   }finally{
    inspector?.dispose();
    if(token===generation){pending=null;runButton.disabled=false;}
   }
  })();
  return pending;
 }
 const onRun=()=>{void run();};const onClear=()=>clear();const onClose=()=>clear();
 runButton.addEventListener('click',onRun);clearButton.addEventListener('click',onClear);dialog.addEventListener('close',onClose);
 function dispose(){if(disposed)return;disposed=true;clear();runButton.removeEventListener('click',onRun);clearButton.removeEventListener('click',onClear);dialog.removeEventListener('close',onClose);}
 return {run,clear,dispose};
}
