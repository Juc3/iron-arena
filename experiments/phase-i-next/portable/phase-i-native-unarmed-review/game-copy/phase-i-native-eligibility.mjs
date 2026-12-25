// Policy consumes only read-only observations from actual H source owners.
// Geometry class permit is private, SHA-pinned and emitted after blind tests.
export function authorityAllows(proof,a){
 if(!proof||!a)return{ok:false,reason:'no observed source authority'};
 if(a.owner==='graph'){
  if(a.mode==='standing'&&a.index===0)return{ok:!!proof.graphStanding,kind:'graph-standing',rollEntryKind:'graph-standing',reason:'exact controlled graph standing'};
  if(!['moving','stopping','terminal'].includes(a.mode)||!['run','sprint'].includes(a.profile)||!['initial','cycle','stop'].includes(a.segment)||!Number.isSafeInteger(a.index)||a.index<1)return{ok:false,reason:'unadmitted finite graph mode'};
  const key=[a.profile,a.segment,a.index,String(a.phase)].join('|');
  return{ok:!!proof.graphRows?.includes(key),kind:'graph-'+a.profile,rollEntryKind:'graph-'+a.profile+(a.mode==='moving'?'':'-'+a.mode),reason:'actual finite source bank row '+key};
 }
 if(a.owner==='lower'){
  const c=proof.lowerClasses?.[a.profile];
  if(!c?.passed||a.mode!=='source-contact-phase'||!Number.isFinite(a.index)||!Number.isSafeInteger(a.segmentSerial)||a.segmentSerial<0||!Number.isFinite(a.sourceFraction)||a.sourceFraction<0||a.sourceFraction>1||!Number.isFinite(a.rootError)||a.rootError>1e-5||!a.observedContactValid)return{ok:false,reason:'unadmitted observed lower contact class'};
  const intervals=a.segmentSerial===0?c.initialIntervals:c.cycleIntervals,i=a.sourceSpan?.[0];
  if(!intervals?.includes(i)||a.sourceSpan[1]!==i+1)return{ok:false,reason:'lower source span outside audited continuous class'};
  return{ok:true,kind:'lower-'+a.profile,rollEntryKind:'lower-'+a.profile,reason:'observed continuous '+a.profile+' contact phase'};
 }
 if(a.owner==='lower-stop'||a.owner==='lower-restart'){
  const c=a.owner==='lower-stop'?proof.releaseClasses?.[a.id]:proof.restartClasses?.[a.id];
  if(!c?.passed||(a.owner==='lower-stop'?!['stopping','terminal'].includes(a.mode):a.mode!=='restarting')||!Number.isSafeInteger(a.index)||a.index<c.first||a.index>c.last)return{ok:false,reason:'unadmitted exact lower release/restart row'};
  return{ok:true,kind:a.owner,reason:'exact source '+a.id+' row '+a.index};
 }
 return{ok:false,reason:'unsupported original source owner'};
}
export function phaseINativeEligibility(c,proof){
 if(!c?.requested)return{ok:false,reason:'disabled'};
 if(!c.sourceEnabled||!c.graphEnabled||!c.analogEnabled||!c.releaseEnabled||!c.restartEnabled||c.turnEnabled)return{ok:false,reason:'requires exact H graph+release+restart, turn disabled'};
 if(!c.fixed||!c.actorVisible||c.sourcePropVisible||c.attack||c.cast||c.charge||c.hit||c.locked||c.preview||c.staged||c.reduced||c.comic||c.mode!=='free'||c.artStyle!=='original'||c.graphicsPaused||c.documentHidden)return{ok:false,reason:'outside private unarmed source scope'};
 if(c.rolling||c.rollRecovery){
  const q=proof?.forwardRoll,session=c.rollSession,entry=session?.entryClass,variant=session?.variant;
  if(!q?.passed||!session||!q.entryVariants?.[entry]?.includes(variant)||!c.unarmedRollCorrection)return{ok:false,reason:'unqualified forward roll context; original fallback'};
  if(c.rolling){if(c.rollDirection!=='forward'||c.rollVariant!==variant)return{ok:false,reason:'unqualified roll direction/variant'};return{ok:true,kind:'forward-roll',reason:'qualified unarmed forward roll correction, not graph source'};}
  if(!c.recoveryNeutral||!Number.isSafeInteger(session.recoveryTicks)||session.recoveryTicks<1||session.recoveryTicks>q.neutralRecoveryTicks)return{ok:false,reason:'unqualified neutral roll recovery'};
  return{ok:true,kind:'forward-roll-recovery',reason:'qualified bounded neutral legacy roll recovery, not graph source'};
 }
 if(!c.sourceActive||!c.sourceEligible)return{ok:false,reason:'no authoritative admitted source pose'};
 return authorityAllows(proof,c.authority);
}
