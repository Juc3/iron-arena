// Presentation-only phase stow for original fictional Foundry props.
// No new materials/shaders, no roll clock, collision, hit or travel changes.
const DOCKS=Object.freeze({
 rivet:{s:[.60,.50,.60],slots:[[0,.20,-.39]],rail:[[0,.21,-.274,-.359]]},
 anvil:{s:[.34,.37,.34],slots:[[0,.20,-.42]],rail:[[0,.21,-.274,-.409]]},
 survey:{s:[.40,.26,.40],slots:[[0,.14,-.40]],rail:[[-.02,.15,-.272,-.378]]},
 weavers:{s:[.50,.45,.50],slots:[[0,.08,-.40],[0,.39,-.40]],rail:[[-.02,.11,-.212,-.346],[0,.40,-.285,-.351,.015]]},
 aegis:{s:[.55,.55,.58],slots:[[0,.20,-.40]],rail:[[0,.21,-.274,-.29]]}
});
const clamp=p=>Math.max(0,Math.min(1,p)),ease=p=>{p=clamp(p);return p*p*(3-2*p);};
export function rollStowPhase(roll,out={}){
 if(!roll||!Number.isFinite(roll.u))return null;
 const edge=Math.min(clamp(roll.u),1-clamp(roll.u));
 out.edge=edge;out.carry=roll.u<=.5?1-ease(edge/.09):0;
 out.held=edge<=.09;out.solve=edge<.26;
 out.width=Math.max(.012,1-ease((edge-.008)/.082));
 out.dock=ease((edge-.09)/.09);out.ready=1-ease((edge-.09)/.17);return out;
}
export function makeRollStow(T,root,rig,mounts){
 const parts=[rig.torso,rig.head,...rig.legs.flatMap(a=>[a.shoulder,a.elbow])];
 const original=parts.map(()=>new T.Quaternion()),centers=new WeakMap();
 // Two telescoping docking pins reuse the actual chassis material. Their
 // body/prop contact positions were ray-sampled on the authored torso.
 let skin=null;
 rig.torso.traverse(o=>{if(o.isMesh&&o.name.includes('torso｜Praetor｜bronze_terminals'))skin=o.material;});
 const rails=[];
 if(skin){
  const pin=new T.CylinderGeometry(.019,.033,1,8,1);
  for(let i=0;i<2;i++){const rail=new T.Mesh(pin,skin);rail.name='phase-dock-latch-'+i;
   rail.rotation.x=-Math.PI/2;rail.receiveShadow=true;rail.visible=false;rig.torso.add(rail);rails.push(rail);}
 }
 const center=new T.Vector3(),position=new T.Vector3(),s=new T.Vector3(),rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 const transform=new T.Matrix4(),relative=new T.Matrix4();
 // Anvil and Aegis carries follow the folded torso, not a fixed root
 // coordinate. Cancel the actor/body spin, then the normal ready yaw,
 // exactly once before the shared wrist IK. Cache neutral reference.
 const neutralInverse=new T.Matrix4(),carryYaw=new T.Matrix4(),carryDelta=new T.Matrix4(),carryScale=new T.Vector3();
 rig.torso.updateWorldMatrix(true,false);
 neutralInverse.copy(root.matrixWorld).invert().multiply(rig.torso.matrixWorld).invert();
 function carryTransform(q,translation,readyTwist){
  rig.torso.updateWorldMatrix(true,false);
  carryDelta.copy(root.matrixWorld).invert().multiply(rig.torso.matrixWorld)
   .multiply(carryYaw.makeRotationY(-readyTwist)).multiply(neutralInverse);
  carryDelta.decompose(translation,q,carryScale);
 }
 function capture(){for(let i=0;i<parts.length;i++)original[i].copy(parts[i].quaternion);}
 function restore(ready){for(let i=0;i<parts.length;i++)parts[i].quaternion.slerp(original[i],1-ready);}
 function reset(){for(const m of mounts)m.scale.set(1,1,1);for(const rail of rails)rail.visible=false;}
 function prepare(prop){
  if(!prop||centers.has(prop))return;
  // Templates are built before adding to the visible root. Account for the
  // mirrored twin's local reflection in the bounding-box centre.
  prop.updateMatrixWorld(true);
  centers.set(prop,new T.Box3().setFromObject(prop).getCenter(new T.Vector3()));
 }
 function compressHeld(id,width){
  for(const m of mounts){
   // The shield's lens sits in front of the palm. Folding it inward
   // through the grip would penetrate the articulated glove. Its phase
   // release instead contracts toward the outboard lens, away from hand.
   if(id==='aegis'){
    const shieldWidth=Math.max(.012,Math.pow(width,1.5));m.scale.setScalar(shieldWidth);center.set(0,0,.22*(1-shieldWidth)).applyQuaternion(m.quaternion);m.position.add(center);m.visible=m.visible&&shieldWidth>.015;
   }else {m.scale.set(width,1,width);m.visible=m.visible&&width>.024;}
  }
 }
 function dock(id,entry,strength){
  const cfg=DOCKS[id];if(!cfg)return;
  root.updateWorldMatrix(true,false);rig.torso.updateWorldMatrix(true,false);
  relative.copy(root.matrixWorld).invert().multiply(rig.torso.matrixWorld);
  for(let i=0;i<mounts.length;i++){
   const slot=cfg.slots[i],prop=i===0?entry.a:entry.second,mount=mounts[i];
   mount.visible=!!slot&&strength>.015;
   if(!slot||!prop)continue;
   s.fromArray(cfg.s).multiplyScalar(Math.max(strength,.012));
   center.copy(centers.get(prop)).multiply(s).applyQuaternion(rot);
   position.fromArray(slot).sub(center);
   transform.compose(position,rot,s).premultiply(relative).decompose(mount.position,mount.quaternion,mount.scale);
   const rail=rails[i],pins=cfg.rail[i];
   if(rail&&pins&&strength>.65){
    const [x,y,bodyZ,propZ,pad=.004]=pins,anchor=bodyZ+.014,
      tip=anchor+(propZ+pad-anchor)*ease((strength-.65)/.35);
    const length=anchor-tip;rail.visible=length>.008;rail.position.set(x,y,(anchor+tip)*.5);rail.scale.set(1,Math.max(.008,length),1);
   }
  }
 }
 return {capture,restore,reset,prepare,compressHeld,dock,carryTransform};
}
