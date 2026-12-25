// In-memory first-dodge diagnostics. No analytics, networking, or device IDs.
export function makeDodgeTrace(){
 return {input:null,commit:null,submitted:null,finish:null,maxGap:0,lost:false,restored:false,canceled:false,hidden:false};
}
export function traceDodge(trace,stage,now,previous=now){
 if(!Number.isFinite(now))return;
 if(stage==='input'){
  if(trace.input!==null&&!trace.canceled)return;
  Object.assign(trace,makeDodgeTrace(),{input:now});return;
 }
 if(trace.input===null||trace.finish!==null)return;
 if(stage==='cancel'&&trace.commit===null){trace.canceled=true;return;}
 if(stage==='hidden'){trace.hidden=true;return;}
 if(stage==='lost'){trace.lost=true;return;}
 if(stage==='restored'){trace.restored=true;return;}
 if(trace.canceled)return;
 if(stage==='gap'&&Number.isFinite(previous))trace.maxGap=Math.max(trace.maxGap,now-Math.max(previous,trace.input));
 if(stage==='commit'&&trace.commit===null)trace.commit=now;
 if(stage==='submitted'&&trace.commit!==null&&trace.submitted===null)trace.submitted=now;
 if(stage==='finish'&&trace.commit!==null)trace.finish=now;
}
export function describeDodgeTrace(t){
 if(t.input===null)return 'Waiting for first dodge';
 if(t.canceled)return 'Input canceled before commitment'+(t.lost?(t.restored?' · graphics restored':' · graphics lost'):'');
 const stamp=n=>n===null?'—':Math.round(Math.max(0,n-t.input))+' ms';
 return 'Commit '+stamp(t.commit)+' · Submitted '+stamp(t.submitted)+' · Complete '+stamp(t.finish)+
  ' · Largest gap '+Math.round(t.maxGap)+' ms'+(t.lost?(t.restored?' · graphics restored':' · graphics lost'):'')+(t.hidden?' · backgrounded':'');
}
