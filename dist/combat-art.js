import {mergeVertices} from './vendor/addons/utils/BufferGeometryUtils.js';
// Original fictional Foundry props. Distances are game-scene units, not build specifications.
// +Y projects from grip along a handheld prop, +Z is its front face.
// On machines +Y is up and +Z is forward. The root never animates itself.
export const ARMAMENT_ART = Object.freeze({
 rivet:        { name:'Rivet Edge',      grip:[0,0,0],   contact:[0,.94,0] },
 anvil:        { name:'Anvil Driver',    grip:[0,0,0],   support:[0,-.23,0], contact:[0,.94,0] },
 survey:       { name:'Survey Pike',     grip:[0,0,0],   support:[0,-.25,0], contact:[0,1.59,0] },
 weavers:      { name:'Twin Weavers',    grip:[0,0,0],   contact:[.145,.59,0] },
 aegis:        { name:'Aegis Plate',     grip:[0,0,0],   contact:[0,.05,.18] },
 rook:         { name:'Bell Resonator', mount:'head',           offset:[0,-.06,.44] },
 kilnback:     { name:'Ceramic Heat Gate',mount:'body',           offset:[0,1.23,.71] },
 loomstalker:  { name:'Spindle Shears',  mount:'body',           offset:[0,1.18,.70] },
 trunnion:     { name:'Freight Ram',     mount:'body',           offset:[0,.56,.94] },
 ray:          { name:'Prism Aperture',  mount:'ventral_sensor', offset:[0,-.04,.22] }
});
const ALIAS={bellrook:'rook',lanternray:'ray'};
const PAL={
 ink:0x292c32, steel:0x8a9ba5, edge:0xb8d4da, bronze:0x967442,
 amber:0xe59342, red:0x632925, bone:0xd1bb8f, cyan:0x74dbed, violet:0xbbabf3,
 purple:0x52427c, moss:0x60736a, enamel:0x254659, orange:0xd8964f, tape:0x3a3e45
};
const cache=new WeakMap();
function shape(T,pts,depth,bevel){
 const sh=new T.Shape();sh.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)sh.lineTo(...pts[i]);sh.closePath();
 return new T.ExtrudeGeometry(sh,{depth,steps:1,curveSegments:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.65,bevelSegments:1}).translate(0,0,-depth*.5);
}
function createTemplate(T,id){
 const root=new T.Group(), sections=new Map(), hotTag='glow';
 root.name=ARMAMENT_ART[id].name;
 function draw(section,role,color,geometry,x=0,y=0,z=0,{rx=0,ry=0,rz=0,sx=1,sy=1,sz=1}={}){
  const source=geometry.index?geometry.toNonIndexed():geometry;
  const n=new T.Matrix3(),q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz));
  n.getNormalMatrix(m);
  const v=new T.Vector3(),rgb=new T.Color(PAL[color]),key=section+'/'+role;
  const oxide=role===hotTag?0:role==='metal'?.105:.085;
  let batch=sections.get(key);if(!batch)sections.set(key,batch={section,role,p:[],n:[],rgb:[]});
  const p=source.getAttribute('position'),a=source.getAttribute('normal');
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m);batch.p.push(v.x,v.y,v.z);
   // A baked modulation on large panels gives the bevels a forged variation
   // without adding a texture download or another surface/shader variant.
   const patina=1-oxide*(.5+.31*Math.sin(v.y*38.7+v.x*13.4)+.19*Math.sin(v.x*23.6-v.z*29.6));
   v.fromBufferAttribute(a,i).applyMatrix3(n).normalize();batch.n.push(v.x,v.y,v.z);
   batch.rgb.push(rgb.r*patina,rgb.g*patina,rgb.b*patina);
  }
  source.dispose();if(source!==geometry)geometry.dispose();
 }
 const hot='glow',metal='metal',shell='shell';
 const panel=(s,c,p,d,b,x=0,y=0,z=0,role=shell)=>draw(s,role,c,shape(T,p,d,b),x,y,z);
 const box=(s,c,w,h,d,x,y,z,role=shell,rot={})=>draw(s,role,c,new T.BoxGeometry(w,h,d),x,y,z,rot);
 const tube=(s,c,r,h,x,y,z,role=metal,rot={},top=r,steps=10)=>draw(s,role,c,new T.CylinderGeometry(top,r,h,steps,1),x,y,z,rot);
 const loop=(s,c,r,thick,x,y,z,role=metal,rot={})=>draw(s,role,c,new T.TorusGeometry(r,thick,6,18),x,y,z,rot);
 const jewel=(s,c,r,x,y,z,role=hot,rot={})=>draw(s,role,c,new T.IcosahedronGeometry(r,0),x,y,z,rot);
 const rib=(s,c,x,y,z,width=.065)=>box(s,c,width,.015,.021,x,y,z,metal);
 const zrod={rx:Math.PI/2}, xrod={rz:Math.PI/2};
 function grip(y0,y1){
  const s='base',mid=(y0+y1)*.5;
  tube(s,'ink',.049,y1-y0,0,mid,0,shell);
  for(let i=1;i<9;i++)tube(s,'tape',.051,.016,0,y0+(y1-y0)*i/9,0,shell,{rz:.07});
  for(const y of [y0,y1])tube(s,'bronze',.061,.036,0,y,0);
 }
 switch(id){
 case 'rivet': {
  grip(-.19,.117);
  panel('base','bronze',[[-.19,.12],[.16,.12],[.183,.19],[.068,.177],[.054,.224],[-.054,.224],[-.09,.177],[-.2,.179]],.083,.011,0,0,0,metal);
  panel('base','edge',[[-.059,.195],[.073,.203],[.076,.747],[.051,.875],[-.043,.97],[-.084,.814],[-.085,.279]],.046,.012,0,0,0,metal);
  panel('base','ink',[[-.051,.236],[.043,.22],[.047,.741],[.023,.845],[-.02,.898],[-.05,.761]],.069,.006);
  for(const z of [-.037,.037])panel('base','cyan',[[-.017,.269],[.02,.253],[.023,.731],[.012,.793],[-.016,.754]],.006,0,0,0,z,hot);
  for(const z of [-.052,.052])for(const x of [-.114,.108])jewel('base','steel',.021,x,.148,z,metal,{sz:.35});
  for(const z of [-.038,.038])for(let i=0;i<5;i++)jewel('base','bronze',.022,-.033,.29+i*.121,z,metal,{sz:.44});
  break;
 }
 case 'anvil': {
  grip(-.36,.14);tube('base','steel',.045,.67,0,.49,0);tube('base','bronze',.076,.095,0,.59,0);
  panel('base','ink',[[-.39,.702],[-.30,.62],[.22,.64],[.35,.72],[.33,.945],[.24,1.025],[-.31,1.02],[-.40,.91]],.24,.025);
  const cheek=[[-.31,.735],[-.235,.675],[.194,.677],[.284,.744],[.270,.914],[.196,.978],[-.25,.978],[-.325,.898]];
  for(const z of [-.133,.133]){
   panel('base','red',cheek,.033,.014,0,0,z);
   for(let i=0;i<5;i++)box('base',i===4?'amber':'bronze',.044,.169,.029,-.22+i*.1,.823,z*1.20,i===4?hot:metal,{rz:-.29});
   for(const x of [-.228,.206])for(const y of [.722,.929])jewel('base','steel',.025,x,y,z*1.20,metal,{sz:.42});
  }
  for(const x of [-.354,.310]){
   box('base','steel',.078,.185,.274,x,.819,0,metal,{rz:x>0?.055:-.055});
   for(const z of [-.076,0,.076])box('base','ink',.013,.083,.028,x+(x>0?.04:-.04),.819,z,shell,{rz:x>0?.055:-.055});
  }
  for(const y of [.15,.47,.65])tube('base','bronze',.062,.044,0,y,0);
  break;
 }
 case 'survey': {
  grip(-.39,.138);tube('base','enamel',.042,.919,0,.591,0,shell);tube('base','steel',.035,.208,0,-.5,0);
  for(const y of [.242,.578,.922,1.041])tube('base','bronze',.056,.061,0,y,0);
  panel('base','edge',[[0,1.60],[-.139,1.27],[-.098,1.089],[-.039,1.176],[0,1.109],[.043,1.177],[.107,1.097],[.147,1.266]],.054,.014,0,0,0,metal);
  panel('base','ink',[[0,1.52],[-.068,1.276],[0,1.178],[.075,1.274]],.082,.008);
  for(const z of [-.044,.044])panel('base','cyan',[[0,1.478],[-.025,1.276],[0,1.21],[.028,1.276]],.005,0,0,0,z,hot);
  break;
 }
 case 'weavers': {
  grip(-.142,.113);
  panel('base','edge',[[-.052,.11],[.08,.105],[.111,.218],[.224,.32],[.266,.493],[.215,.646],[.136,.68],[.178,.591],[.157,.459],[.075,.389],[-.008,.351],[-.076,.245]],.042,.012,0,0,0,metal);
  panel('base','purple',[[-.038,.121],[.041,.155],[.067,.257],[.169,.341],[.214,.452],[.194,.556],[.155,.455],[.064,.39],[-.019,.343],[-.049,.265]],.067,.007);
  for(const z of [-.036,.036])panel('base','violet',[[.024,.213],[.061,.267],[.168,.363],[.197,.448],[.148,.394],[.059,.334],[.022,.285]],.005,0,0,0,z,hot);
  panel('base','bronze',[[-.154,.113],[-.09,.056],[.11,.088],[.173,.151],[.136,.181],[-.103,.152]],.06,.012,0,0,0,metal);
  break;
 }
 case 'aegis': {
  const plate=[[-.346,.278],[-.168,.403],[.21,.365],[.345,.213],[.293,-.169],[.115,-.322],[-.114,-.342],[-.313,-.178]];
  panel('base','bronze',plate,.073,.02,0,.022,.081,metal);
  panel('base','enamel',plate.map(([x,y])=>[x*.9,y*.87]),.07,.014,0,.022,.119);
  for(const s of [-1,1]){
   panel('base','steel',[[s*.086,.29],[s*.254,.23],[s*.219,-.116],[s*.051,-.231],[s*.081,-.075]],.036,.009,0,.022,.16,metal);
   box('base','ink',.032,.38,.071,s*.126,.018,.024,shell,{rz:s*.19});
   for(const y of [-.133,.22])jewel('base','bone',.024,s*.241,y,.172,metal,{sz:.28});
  }
  tube('base','bronze',.049,.205,0,.018,.015,metal,xrod);
  for(const s of [-1,1]){
   box('base','steel',.054,.184,.042,s*.126,.019,-.014,metal,{rz:s*.19});
   for(const y of [-.11,.142])jewel('base','bronze',.023,s*.121,y,-.031,metal,{sz:.42});
  }
  box('base','cyan',.105,.014,.014,0,.16,-.012,hot);
  loop('base','steel',.102,.014,0,.026,.188);
  jewel('base','cyan',.076,0,.026,.187,hot,{sz:.31});
  break;
 }
 case 'rook': {
  tube('base','ink',.137,.182,0,0,.026,shell,zrod);loop('base','bronze',.132,.023,0,0,.113);
  panel('base','bronze',[[-.116,.027],[-.071,.131],[.066,.131],[.114,.026],[.071,-.102],[-.069,-.102]],.067,.009,0,0,.148,metal);
  loop('actuator','bronze',.162,.024,0,0,.185);
  for(const x of [-.092,.092])box('base','steel',.025,.089,.104,x,-.107,.077,metal,{rz:x*1.25});
  tube('actuator','ink',.077,.07,0,0,.183,shell,zrod,.093);
  jewel('actuator','amber',.075,0,0,.239,hot,{sz:.38});
  break;
 }
 case 'kilnback': {
  panel('base','ink',[[-.443,-.173],[-.423,.14],[-.288,.223],[.287,.223],[.422,.143],[.443,-.173],[.314,-.24],[-.314,-.24]],.179,.023,0,0,.07);
  for(const sx of [-1,1]){
   panel('base','bone',[[sx*.25,.173],[sx*.406,.105],[sx*.418,-.139],[sx*.269,-.171],[sx*.242,-.075]],.094,.016,0,0,.187);
   tube('base','bronze',.084,.124,sx*.373,.015,.225,metal,zrod);
  }
  for(let k=0;k<4;k++){
   const y=-.119+k*.072;
   box('actuator','amber',.452,.028,.027,0,y+.021,.244,hot);
   box('actuator','red',.502,.038,.093,0,y,.271,shell,{rx:.18});
  }
  break;
 }
 case 'loomstalker': {
  box('base','ink',.363,.156,.19,0,0,.025);
  for(const s of [-1,1]){
   loop('base','purple',.076,.017,s*.169,0,.106);
   jewel('base','violet',.068,s*.169,0,.119,hot,{sz:.4});
   panel(s<0?'actuator':'actuator-secondary','edge',[[s*.074,-.027],[s*.228,-.03],[s*.356,-.111],[s*.369,-.24],[s*.29,-.219],[s*.24,-.137],[s*.114,-.109]],.06,.009,0,0,.175,metal);
   panel(s<0?'actuator':'actuator-secondary','purple',[[s*.089,-.041],[s*.232,-.065],[s*.322,-.127],[s*.339,-.183],[s*.25,-.132],[s*.117,-.098]],.074,.005,0,0,.175);
   box(s<0?'actuator':'actuator-secondary','violet',.091,.013,.018,s*.243,-.106,.217,hot,{rz:-s*.55});
  }
  break;
 }
 case 'trunnion': {
  box('base','ink',.638,.225,.26,0,0,.04);
  for(const s of [-1,1]){
   tube('base','bronze',.077,.20,s*.252,0,.117,metal,zrod);
   tube('actuator','steel',.053,.271,s*.252,0,.201,metal,zrod);
  }
  panel('actuator','moss',[[-.325,-.101],[-.325,.071],[-.226,.169],[.226,.169],[.325,.071],[.325,-.101],[.233,-.151],[-.233,-.151]],.178,.025,0,0,.355);
  loop('actuator','steel',.092,.014,0,0,.46);
  for(let i=-2;i<=2;i++)rib('actuator','bronze',i*.11,-.052,.455,.064);
  for(const x of [-.245,.245])jewel('actuator','steel',.028,x,-.079,.45,metal,{sz:.45});
  for(const s of [-1,1])box('actuator','amber',.121,.033,.018,s*.204,.066,.455,hot,{rz:s*.24});
  break;
 }
 case 'ray': {
  tube('base','ink',.167,.116,0,0,.054,shell,zrod);
  // Triangular housing and violet split lens contrast against Rook's bronze bell.
  panel('base','bone',[[0,.225],[-.178,-.129],[-.128,-.174],[.128,-.174],[.178,-.129]],.064,.012,0,0,.108);
  loop('base','purple',.146,.016,0,0,.147);
  for(const x of [-.106,.106])jewel('base','cyan',.031,x,-.114,.153,hot,{sz:.45});
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   box('actuator','steel',.070,.11,.032,Math.cos(a)*.090,Math.sin(a)*.090,.165,metal,{rz:a+Math.PI*.25});
  }
  jewel('actuator','violet',.102,0,0,.163,hot,{sz:.37});
  break;
 }
 }
 const mats={
  metal:new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,metalness:.57,roughness:.35}),
  shell:new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,metalness:.17,roughness:.48}),
  glow:new T.MeshBasicMaterial({vertexColors:true,color:0xffffff,toneMapped:false})
 };
 const groups=new Map([['base',root]]);
 // Keep the same API for all mechanisms, including assets with static mounts.
 for(const name of ['actuator','actuator-secondary']){
  if(name==='actuator-secondary'&&id!=='loomstalker')continue;
  const node=new T.Group();node.name=name;
  if(id==='loomstalker')node.position.set(name==='actuator'?-.169:.169,0,.175);
  root.add(node);groups.set(name,node);
 }
 for(const {section,role,p,n,rgb} of sections.values()){
  const draft=new T.BufferGeometry();
  draft.setAttribute('position',new T.Float32BufferAttribute(p,3));
  draft.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  draft.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  // Match all three attributes to keep creases, material boundaries and
  // authored color variation. The index is small; clones share the buffer.
  const g=mergeVertices(draft,1e-6);
  draft.dispose();
  const pivot=groups.get(section).position;
  if(pivot.lengthSq())g.translate(-pivot.x,-pivot.y,-pivot.z);
  g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mats[role]);mesh.name=section+'-'+role;
  mesh.receiveShadow=role!=='glow';
  // No additional shadow-caster passes by default; can opt in on a high tier.
  mesh.castShadow=false;
  groups.get(section).add(mesh);
 }
 return root;
}
export function createArmament(THREE,requestedId,{mirror=false}={}){
 const id=ALIAS[requestedId]??requestedId;
 if(!Object.hasOwn(ARMAMENT_ART,id))throw new RangeError('Unknown Foundry armament: '+requestedId);
 let byId=cache.get(THREE);if(!byId){byId=new Map();cache.set(THREE,byId);}
 if(!byId.has(id))byId.set(id,createTemplate(THREE,id));
 const prop=byId.get(id).clone(true);
 if(mirror)prop.scale.x=-1;
 prop.userData.armamentId=id;
 return prop;
}

