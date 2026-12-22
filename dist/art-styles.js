/**
 * Switchable scene art direction. Palettes use the original meshes/materials;
 * the cel preset adds a uniform-gated shader branch, not a render pass.
 * Sky keeps authority over the weather parameters and sun position.
 */
import {makeCelMaterials} from './cel-materials.js';
import {makeMidnightReadability} from './midnight-readability.js';

export const ART_STYLES = Object.freeze([
 Object.freeze({id:'original',label:'Original Foundry',description:'The natural stone, forged metal and ember palette from the training shift.'}),
 Object.freeze({id:'cobalt-noir',label:'Cobalt Noir',description:'Cold blued steel, slate masonry and crisp reflections. Warm furnace lights cut through the shadows.'}),
 Object.freeze({id:'ivory-monument',label:'Ivory Monument',description:'Pale marble and brushed brass; cool enamel armor reads like a restored museum piece.'}),
 Object.freeze({id:'ember-graphic',label:'Ember Graphic',description:'Matte carbon, crimson armor and ochre accents. Strong silhouettes with subdued specular detail.'}),
 Object.freeze({id:'ink-and-brass',label:'Cel-Shaded · Ink & Brass',description:'Stepped comic lighting across the Foundry, machines, equipment and atmosphere. Keeps combat cues readable.'})
]);

const looks={
 'ink-and-brass':{
  surface:{
   masonry:[0xb49c77,.36,.78,1.28,.10,.20,.01,.85],
   floor:[0x617d8b,.45,.63,1.30,.10,.16,.01,.80],
   wood:[0xa06044,.31,.72,1.27,.10,.21,.03,.78],
   metal:[0xca9f54,.31,.82,1.68,.10,.24,.11,.82],
   plate:[0xb84435,.34,1.21,1.50,.14,.21,.03,.73]
  },
  lighting:{exposure:1.04,environment:.66,sun:1.04,rim:.74,fill:.79,furnace:.84,shade:1.05},
  color:{sun:[0xffd7a2,.30],rim:[0x94baf7,.36],fill:[0xb1c4ed,.25],ground:[0x79516c,.21]}
 },

 'cobalt-noir':{
  surface:{
   masonry:[0x718ea6,.32,.38,.82,1.16,.68,.19,.84],
   floor:[0x646e7f,.32,.34,.72,.85,.74,.08,.83],
   wood:[0x516078,.21,.42,.84,1.04,.65,.08,.86],
   metal:[0x7b9bb7,.54,.43,.72,1.31,1.30,.76,.60],
   plate:[0x4d78ac,.57,.40,.73,1.20,1.32,.43,.57]
  },
  lighting:{exposure:.965,environment:.9,sun:.95,rim:1.18,fill:.91,furnace:1.19,shade:.99},
  color:{sun:[0xbbd8ff,.22],rim:[0x77b5fa,.42],fill:[0x94aede,.35],ground:[0x555777,.24]}
 },
 'ivory-monument':{
  surface:{
   masonry:[0xe5d9bd,.72,.24,.78,.58,.96,.06,.40],
   floor:[0xaca08d,.55,.31,.82,.62,.91,.05,.53],
   wood:[0xad7854,.45,.60,.92,.68,.86,.09,.75],
   metal:[0xc49556,.65,.54,.72,.68,1.13,.46,.49],
   plate:[0x748793,.45,.46,.74,.55,1.18,.26,.53]
  },
  lighting:{exposure:1.11,environment:1.02,sun:1.03,rim:.90,fill:1.12,furnace:.86,shade:.85},
  color:{sun:[0xffdeb8,.22],rim:[0xd0e2ef,.39],fill:[0xe2ddcf,.29],ground:[0x9e8470,.30]}
 },
 'ember-graphic':{
  surface:{
   masonry:[0xa46f5d,.57,.56,.98,.35,.58,.03,.30],
   floor:[0x776463,.46,.42,1.03,.29,.53,.03,.32],
   wood:[0x623d35,.32,.57,.98,.40,.63,.03,.36],
   metal:[0xa47049,.60,.52,1.14,.35,.65,.27,.37],
   plate:[0xc3433c,.63,.61,1.26,.29,.65,.10,.73]
  },
  lighting:{exposure:1.02,environment:.73,sun:1.02,rim:1.13,fill:1.02,furnace:1.03,shade:1.02},
  color:{sun:[0xffc392,.24],rim:[0xe2b5ac,.36],fill:[0xbeb3bd,.26],ground:[0x6a5659,.27]}
 }
};

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const groups=input=>(Array.isArray(input)?input:input?[input]:[]).map(root=>root?.group??root);
export function makeArtStyles(T,{arena,exterior,armor,subject,scene,renderer,sun,rim,layers=[]}={}){
 const materials=new Map(), tracks=[],cel=makeCelMaterials(T);
 const tint=new T.Color(), tone=new T.Color(), hsl={h:0,s:0,l:0};
 let current=null, applied=null;
 function collect(root,role){
  let added=0;
  root?.traverse?.(obj=>{
   if(!obj.isMesh||obj.userData?.preserveArtColor)return;
   for(const mat of Array.isArray(obj.material)?obj.material:[obj.material]){
    if(materials.has(mat)||!mat?.isMeshStandardMaterial||mat.transparent||!mat.color||mat.userData?.preserveArtColor)continue;
    // Strong authored emitters (target/readiness colors, lamps, visors) keep
    // their albedo plus emission. Low-glow solids such as coals still ink.
    const emissive=Boolean(mat.emissive?.getHex()&&mat.emissiveIntensity>0);
    const protectedTint=emissive&&mat.emissiveIntensity>=.5;
    const base={
     material:mat, color:mat.color.clone(), normalScale:mat.normalScale?.clone(),bumpScale:mat.bumpScale,
     roughness:mat.roughness, metalness:mat.metalness, env:mat.envMapIntensity,
     ao:mat.aoMapIntensity,role,emissive,protectedTint,conceptColor:mat.userData?.arsenalConceptColor===true
    };
    let type='masonry';
    if(role==='actor'||role==='prop')type=mat.metalness>=.37?'metal':'plate';
    else if(mat.metalness>=.25)type='metal';
    else if(obj.geometry?.userData?.arenaSurface==='floor'||obj.geometry?.type==='CircleGeometry'||obj.geometry?.type==='RingGeometry'&&obj.geometry.parameters.outerRadius>11)type='floor';
    else if(mat.color.r>mat.color.g*1.65&&mat.color.g>mat.color.b*1.5)type='wood';
    base.type=type;
    materials.set(mat,base);
    if(!protectedTint)cel.add(mat);
    added++;
   }
  });
  return added;
 }
 for(const r of groups(exterior))collect(r,'exterior');
 for(const r of groups(arena))collect(r,'arena');
 for(const r of groups(armor))collect(r,'actor');
 const nightReadability=makeMidnightReadability(subject,[...groups(arena),...groups(armor).filter(r=>r!==subject)]);
 // Track external writes from weather independently of the previous style output.
 function field(obj,key,kind,transform){
  if(obj?.[key]===undefined)return;
  const clone=kind==='color';
  tracks.push({obj,key,clone,transform,base:clone?obj[key].clone():obj[key],written:clone?obj[key].clone():obj[key]});
 }
 function intensity(name){return (v,l)=>v*l.lighting[name];}
 function chroma(name){return (v,l)=>{const [col,amount]=l.color[name];return tone.copy(v).lerp(tint.setHex(col),amount);};}
 const fill=scene?.children.find(n=>n.isHemisphereLight);
 const bounce=scene?.children.find(n=>n.isSpotLight&&n.name==='Pale stone return at training gate');
 field(renderer,'toneMappingExposure','value',intensity('exposure'));
 field(scene,'environmentIntensity','value',intensity('environment'));
 field(sun,'intensity','value',intensity('sun'));
 field(sun,'color','color',chroma('sun'));
 field(sun?.shadow,'intensity','value',(v,l)=>clamp(v*l.lighting.shade,0,1));
 field(rim,'intensity','value',intensity('rim'));
 field(rim,'color','color',chroma('rim'));
 field(fill,'intensity','value',intensity('fill'));
 field(fill,'color','color',chroma('fill'));
 field(fill,'groundColor','color',chroma('ground'));
 field(bounce,'intensity','value',intensity('fill'));
 for(const n of arena?.group?.children??[])if(n.isPointLight)field(n,'intensity','value',intensity('furnace'));
 function applyLights(look){
  for(const f of tracks){
   const physical=f.obj[f.key];
   if(f.clone){
    if(!physical.equals(f.written))f.base.copy(physical);
    physical.copy(look?f.transform(f.base,look):f.base);
    f.written.copy(physical);
   }else{
    if(physical!==f.written)f.base=physical;
    f.obj[f.key]=look?f.transform(f.base,look):f.base;
    f.written=f.obj[f.key];
   }
  }
 }
 function applySurfaces(look){
  for(const b of materials.values())applySurface(b,look);
 }
 function applySurface(b,look){
   const m=b.material;
   m.color.copy(b.color);
   m.roughness=b.roughness;m.metalness=b.metalness;m.envMapIntensity=b.env;m.aoMapIntensity=b.ao;
   if(b.normalScale)m.normalScale.copy(b.normalScale);
   if(b.bumpScale!==undefined)m.bumpScale=b.bumpScale;
   const inCel=current?.id==='ink-and-brass';
   if(!look||b.protectedTint||b.conceptColor||(b.emissive&&!inCel)||(b.role==='prop'&&!inCel))return;
   const [col,amount,saturation,roughness,normal,reflect,metal,metMix]=look.surface[b.type];
   b.color.getHSL(hsl);
   // Vertex-colored armor/props already carry authored part contrast.
   const mix=m.vertexColors&&inCel?amount*.54:amount;
   m.color.setHSL(hsl.h,clamp(hsl.s*saturation,0,1),hsl.l).lerp(tint.setHex(col),mix);
   m.roughness=clamp(b.roughness*roughness,.23,1);
   m.metalness=T.MathUtils.lerp(b.metalness,metal,metMix);
   m.envMapIntensity=b.env*reflect;
   if(b.normalScale)m.normalScale.multiplyScalar(normal);
   if(b.bumpScale!==undefined&&inCel)m.bumpScale=b.bumpScale*.10;
 }
 function apply(){
  const style=current??ART_STYLES[0],look=looks[style.id];
  if(applied!==style.id){
   const active=style.id==='ink-and-brass';
   cel.set(active);applySurfaces(look);
   for(const layer of layers)layer?.setCel?.(active);
   applied=style.id;
  }
  applyLights(look);
  return style;
 }
 function set(id){current=ART_STYLES.find(s=>s.id===id)??ART_STYLES[0];return apply();}
 // Equipped gear can be built after the style is selected. Keep the original
 // colors for every other preset and restore exactly on exit from Ink & Brass.
 function registerProp(root){
  const start=materials.size;
  if(!collect(root,'prop'))return;
  if(current?.id!=='ink-and-brass')return;
  let i=0;
  for(const b of materials.values())if(i++>=start)applySurface(b,looks[current.id]);
 }
 function stats(){
  const coverage={arena:0,exterior:0,actor:0,prop:0};
  let preservedCues=0;
  for(const b of materials.values())if(b.protectedTint)preservedCues++;else coverage[b.role]++;
  return {style:current?.id??ART_STYLES[0].id,materials:materials.size,coverage,preservedCues,extraPasses:0};
 }
 return {set,apply,registerProp,setSubjectRim:nightReadability.set,stats};
}
