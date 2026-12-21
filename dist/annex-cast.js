// Safe, self-centered rehearsal. Does not read or mutate combat, targets, or reserve.
export const ANNEX_CAST = Object.freeze({maxCharges:2, windup:18, lifetime:84, radius:1.8});

export function createAnnexCast(){
 return {phase:'ready',charges:ANNEX_CAST.maxCharges,ticks:0,x:0,z:0,pending:false,lastEvent:''};
}
export function resetAnnexCast(s){
 s.phase='ready';s.charges=ANNEX_CAST.maxCharges;s.ticks=0;s.pending=false;s.x=s.z=0;s.lastEvent='';return s;
}
export function requestAnnexCast(s){
 if(s.phase!=='ready'||s.charges===0||s.pending)return false;
 s.pending=true;return true;
}
export function cancelAnnexCast(s){
 const canceled=s.pending||s.phase==='windup';
 s.pending=false;
 if(s.phase==='windup'){s.phase=s.charges?'ready':'spent';s.ticks=0;}
 if(canceled)s.lastEvent='Canceled · no charge spent';
 return canceled;
}
export function stepAnnexCast(s,{x,z,rolling=false,active=true}={}){
 // A scene/duel boundary clears the effect and stale pointers; only explicit
 // resetAnnexCast refills the practice budget.
 if(!active){
  s.phase=s.charges?'ready':'spent';s.ticks=0;s.pending=false;s.lastEvent='';
  return '';
 }
 if(s.phase==='marked'){
  if(++s.ticks>=ANNEX_CAST.lifetime){
   s.phase=s.charges?'ready':'spent';s.ticks=0;
  }
  return '';
 }
 // Reserve nothing on pointerdown. Roll wins if both inputs reach this tick.
 if(rolling){
  return cancelAnnexCast(s)?'canceled':'';
 }
 if(s.pending){s.pending=false;s.ticks=0;s.phase='windup';s.lastEvent='';}
 if(s.phase!=='windup')return '';
 if(!Number.isFinite(x)||!Number.isFinite(z)){
  cancelAnnexCast(s);return 'canceled';
 }
 s.x=x;s.z=z; // preview follows movement until the release tick
 if(++s.ticks<ANNEX_CAST.windup)return '';
 s.charges--;s.phase='marked';s.ticks=0;s.lastEvent='Field placed · harmless';
 return 'committed';
}
export function annexCastStatus(s){
 const charges=s.charges+' / '+ANNEX_CAST.maxCharges+' charges';
 if(s.phase==='windup')return 'Charging · keep moving or roll to cancel · '+charges;
 if(s.phase==='marked')return 'Field placed · harmless · '+charges;
 if(s.phase==='spent')return 'No charges left · reset to practice again';
 return (s.lastEvent==='Canceled · no charge spent'?s.lastEvent:'Cast when ready')+' · '+charges;
}

export function makeAnnexMarker(T,world){
 const positions=[],colors=[];
 const color=new T.Color();
 function vertex(x,y,z,tint){
  positions.push(x,y,z);color.setHex(tint);colors.push(color.r,color.g,color.b);
 }
 function quad(ax,az,bx,bz,cx,cz,dx,dz,y,tint){
  vertex(ax,y,az,tint);vertex(bx,y,bz,tint);vertex(cx,y,cz,tint);
  vertex(ax,y,az,tint);vertex(cx,y,cz,tint);vertex(dx,y,dz,tint);
 }
 const R=ANNEX_CAST.radius;
 const dark=0x0c3a3e, bright=0x86ffdf, accent=0x63c6b8;
 function arc(inner,outer,y,tint){
  for(let block=0;block<14;block++){
   const start=block*Math.PI*2/14;
   for(let piece=0;piece<3;piece++){
    const a=start+piece*.098,b=a+.098;
    const ax=Math.cos(a),az=Math.sin(a),bx=Math.cos(b),bz=Math.sin(b);
    quad(inner*ax,inner*az,outer*ax,outer*az,outer*bx,outer*bz,inner*bx,inner*bz,y,tint);
   }
  }
 }
 function line(ax,az,bx,bz,tint){
  const dx=bx-ax,dz=bz-az,d=Math.hypot(dx,dz),px=-dz/d*.024,pz=dx/d*.024;
  quad(ax+px,az+pz,ax-px,az-pz,bx-px,bz-pz,bx+px,bz+pz,.043,tint);
 }
 arc(R-.115,R+.006,.039,dark);arc(R-.085,R-.027,.041,bright);
 // Open interior: three small chevrons read as a practice stamp, not an aim ring.
 for(let i=-1;i<=1;i++){
  const x=i*.265;line(x-.081,-.10,x,.075,accent);line(x,.075,x+.081,-.10,accent);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false,opacity:.80});
 const mesh=new T.Mesh(g,material);
 mesh.name='Annex harmless cast stamp';mesh.visible=false;mesh.renderOrder=2;world.add(mesh);
 function draw(s,{visible=true,reduced=false}={}){
  mesh.visible=visible&&(s.phase==='windup'||s.phase==='marked');
  if(!mesh.visible)return;
  mesh.position.set(s.x,0,s.z);
  if(s.phase==='windup'){
   material.opacity=reduced?.56:.40+.28*s.ticks/ANNEX_CAST.windup;
   mesh.scale.setScalar(1);
  }else{
   material.opacity=reduced?.86:Math.min(.92,.60+(1-s.ticks/ANNEX_CAST.lifetime)*.32);
   mesh.scale.setScalar(1);
  }
 }
 return {draw,clear(){mesh.visible=false;}};
}
