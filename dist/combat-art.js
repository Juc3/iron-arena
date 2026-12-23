import {mergeVertices} from './vendor/addons/utils/BufferGeometryUtils.js';
// Original fictional Foundry props. Distances are game-scene units, not build specifications.
// +Y projects from grip along a handheld prop, +Z is its front face.
// On machines +Y is up and +Z is forward. The root never animates itself.
export const ARMAMENT_ART = Object.freeze({
 rivet:        { name:'Rivet Edge',      grip:[0,0,0],   contact:[0,.94,0] },
 anvil:        { name:'Anvil Driver',    grip:[0,0,0],   support:[0,-.23,0], contact:[0,.817,.390] },
 survey:       { name:'Survey Pike',     grip:[0,0,0],   support:[0,.31,0], contact:[0,1.59,0] },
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
 purple:0x625796, moss:0x60736a, enamel:0x254659, orange:0xd8964f, tape:0x3a3e45,
 silver:0xb3cdd0, gunmetal:0x435668, graphite:0x303c4a, ruby:0xa44136, brass:0xc59a58, tide:0x427d87
};
const cache=new WeakMap();
const enemyPivots={
 rook:{actuator:[0,.087,.147],'actuator-secondary':[0,0,.176]},
 kilnback:{actuator:[0,.032,.259],'actuator-secondary':[0,-.084,.259]},
 loomstalker:{actuator:[-.169,0,.175],'actuator-secondary':[.169,0,.175]},
 trunnion:{actuator:[0,0,.151],'actuator-secondary':[0,-.072,.327]},
 ray:{actuator:[0,0,.157],...Object.fromEntries(Array.from({length:6},(_,i)=>{
  const a=i*Math.PI/3;return ['iris-'+i,[Math.cos(a)*.128,Math.sin(a)*.128,.165]];
 }))},
};
const animatedSections={
 rivet:['detail-ferrule'],
 anvil:['detail-die-left','detail-die-right'],
 survey:['detail-sleeve'],
 weavers:['detail-pressure-rails'],
 aegis:['detail-lens']
};
function shape(T,pts,depth,bevel){
 const sh=new T.Shape();sh.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)sh.lineTo(...pts[i]);sh.closePath();
 return new T.ExtrudeGeometry(sh,{depth,steps:1,curveSegments:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.65,bevelSegments:1}).translate(0,0,-depth*.5);
}
function createTemplate(T,id){
 const root=new T.Group(), sections=new Map(), hotTag='glow';
 const dieQuarterTurn=id==='anvil'?new T.Matrix4().makeRotationY(-Math.PI/2):null;let turningHammerHead=false;
 root.name=ARMAMENT_ART[id].name;
 function draw(section,role,color,geometry,x=0,y=0,z=0,{rx=0,ry=0,rz=0,sx=1,sy=1,sz=1}={}){
  const source=geometry.index?geometry.toNonIndexed():geometry;
  const n=new T.Matrix3(),q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz));
  if(turningHammerHead)m.premultiply(dieQuarterTurn);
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
 // Lofts change both width and thickness from ring to ring. Using a 3D
 // section (rather than stacked flat faces) makes the taper read in profile.
 function loft(s,c,rings,role=metal,profile=8){
  const pos=[],vertices=rings.map(([x,y,z,w,d,phase=0])=>Array.from({length:profile},(_,i)=>{
   const a=(i/profile+.5/profile)*Math.PI*2+phase;
   return [x+Math.cos(a)*w,y,z+Math.sin(a)*d];
  }));
  const tri=(a,b,c)=>pos.push(...a,...b,...c);
  for(let j=0;j<vertices.length-1;j++)for(let i=0;i<profile;i++){
   const k=(i+1)%profile,u=vertices[j],v=vertices[j+1];
   tri(u[i],v[i],v[k]);tri(u[i],v[k],u[k]);
  }
  const first=vertices[0],last=vertices.at(-1);
  for(let i=0;i<profile;i++){
   const j=(i+1)%profile;
   tri(rings[0].slice(0,3),first[i],first[j]);
   tri(rings.at(-1).slice(0,3),last[j],last[i]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  draw(s,role,c,g);
 }
 function curve(s,c,pts,r,role=metal){
  const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
  draw(s,role,c,new T.TubeGeometry(path,12,r,7,false));
 }
 function grip(y0,y1,finish='bronze'){
  const s='base',mid=(y0+y1)*.5;
  loft(s,'ink',[[0,y0,0,.043,.042],[0,y0+.045,0,.051,.047],[0,mid,0,.048,.045],[0,y1-.037,0,.052,.047],[0,y1,0,.041,.039]],shell,10);
  for(let i=1;i<7;i++)tube(s,'tape',.051,.014,0,y0+(y1-y0)*i/7,0,shell,{rz:.10},.051,8);
  for(const y of [y0,y1])tube(s,finish,.063,.033,0,y,0,metal,{},.057,10);
  jewel(s,'steel',.054,0,y0-.025,0,metal,{sy:.62});
 }
 function shortGrip(){
  loft('base','ink',[[0,-.133,0,.021,.022],[0,-.087,0,.030,.031],
   [0,-.057,0,.027,.026],[0,.036,0,.050,.045],[0,.080,0,.044,.041],[0,.115,0,.042,.040]],shell,10);
  for(const y of [-.022,.004,.031,.055])tube('base','tape',.049,.011,0,y,0,shell,{},.049,8);
  tube('base','brass',.035,.019,0,-.118,0,metal,{},.035,8);
  tube('base','brass',.058,.025,0,.107,0,metal,{},.055,8);
 }
 switch(id){
 case 'rivet': {
  // One cool-steel cutting plane and a blunt raised backbone. The ridge
  // rounds over into the edge rather than flattening in the third dimension.
  // A return bevel on the reverse side lets the returning draw lead with steel.
  // Taper past the lower knuckle so the cleave can index the edge without
  // the pommel sweeping through the high shoulder-side cuff.
  shortGrip();
  for(const sign of [-1,1])curve('base','brass',[[0,.134,0],[sign*.135,.13,0],[sign*.183,.157,sign*.032],[sign*.176,.205,sign*.063]],.026);
  loft('base','edge',[[0,.145,0,.052,.047],[-.012,.22,0,.084,.060],[-.009,.37,0,.094,.055],
    [.006,.65,0,.091,.045],[.034,.818,0,.080,.034],[.014,.911,0,.052,.023],[-.035,.97,0,.006,.005]],metal,6);
  loft('base','gunmetal',[[-.037,.23,0,.029,.061],[-.044,.32,0,.036,.068],[-.036,.64,0,.033,.056],
    [.003,.831,0,.023,.036],[-.024,.912,0,.009,.014]],shell,6);
  loft('base','edge',[[-.061,.22,0,.022,.016],[-.083,.33,0,.015,.029],
   [-.084,.50,0,.016,.020],[-.071,.69,0,.017,.016],[-.035,.87,0,.015,.010],[-.031,.935,0,.007,.005]],metal,6);
  for(const side of [-1,1]){
   curve('base','cyan',[[-.028,.271,side*.060],[-.022,.49,side*.054],[-.005,.705,side*.044],
    [.026,.81,side*.027]],.007,hot);
   for(const [x,y,z] of [[-.051,.29,.063],[-.044,.46,.061],[-.034,.625,.054]])jewel('base','brass',.021,x,y,side*z,metal,{sz:.48});
  }
  // Forged blade cheeks carry segmented deep-blue enamel between the
  // functional ridge and the silver cutting faces. No extras on the grip.
  for(const z of [-1,1]){
   panel('base','enamel',[[.013,.30],[.048,.336],[.048,.595],[.025,.674],[.01,.599]],.009,.004,0,0,z*.040);
   panel('base','tide',[[.017,.41],[.037,.434],[.036,.502],[.016,.475]],.008,.002,0,0,z*.049);
  }
  tube('base','gunmetal',.063,.091,0,.20,0,metal,{},.065,8);
  tube('detail-ferrule','bronze',.072,.039,0,.182,0,metal,{},.075,8);
  for(const z of [-.073,.073])jewel('detail-ferrule','silver',.025,0,.183,z,metal,{sz:.43});
  break;
 }
 case 'anvil': {
  // A stepped octagonal ram, its smaller center waist exposing a piston
  // and giving the head separate mass from every viewing angle.
  // The cap ends just behind the supporting hand, not through the chest
  // at full recoil. Both hand socket coordinates are untouched.
  // Two separate grip sleeves over an inset ignition rod. Preserve the
  // anchor centers but leave an open service waist between the gauntlets.
  const sleeve='base';
  loft(sleeve,'ink',[[0,-.334,0,.041,.040],[0,-.286,0,.041,.040],[0,-.261,0,.049,.045],
    [0,-.239,0,.046,.043],[0,-.223,0,.037,.036],[0,-.214,0,.028,.028],
    [0,-.035,0,.028,.028],[0,-.025,0,.037,.035],[0,-.014,0,.048,.044],
    [0,.022,0,.048,.044],[0,.051,0,.041,.039],[0,.14,0,.041,.040]],shell,10);
  for(const y of [-.268,-.243,.006,.028,.085])tube(sleeve,'tape',.048,.010,0,y,0,shell,{},.048,10);
  for(const y of [-.334,.14])tube(sleeve,'brass',.063,.033,0,y,0,metal,{},.057,10);
  jewel(sleeve,'steel',.054,0,-.359,0,metal,{sy:.62});
  loft('base','steel',[[0,.13,0,.046,.047],[0,.49,0,.047,.051],[0,.64,0,.071,.060],[0,.76,0,.092,.080]]);
  for(const y of [.17,.55,.665])tube('base','brass',.063,.037,0,y,0,metal,{},.067,10);
  // Clock only the head, not either sleeve. The grip clearances are unchanged.
  turningHammerHead=true;
  tube('base','graphite',.129,.34,-.013,.817,0,shell,xrod,.135,8);
  tube('base','bronze',.146,.078,0,.821,0,metal,xrod,.146,8);
  for(const sign of [-1,1]){
   tube('base','ruby',.198,.159,sign*.213,.817,0,shell,xrod,.183,8);
   tube('base','gunmetal',.143,.103,sign*.143,.817,0,metal,xrod,.152,8);
   // Heat-sink flutes are broad enough to read from the isometric view.
   // Keep the flat working dies and their original axial stroke.
   for(let i=0;i<8;i++){
    const a=i*Math.PI*.25, y=.817+.181*Math.cos(a), z=.181*Math.sin(a);
    draw('base',metal,i%2?'graphite':'bronze',shape(T,[[-.033,-.011],[.019,-.014],[.041,0],[.018,.013],[-.034,.011]],.020,.004),sign*.212,y,z,{rx:a-Math.PI*.5});
   }
   const die=sign<0?'detail-die-left':'detail-die-right';
   tube('base','edge',.163,.056,sign*.306,.817,0,metal,xrod,.178,8);
   tube(die,'steel',.126,.062,sign*.351,.817,0,metal,xrod,.149,8);
   tube(die,'gunmetal',.069,.014,sign*.381,.817,0,metal,xrod,.069,8);
   tube(die,'amber',.043,.013,sign*.390,.817,0,hot,xrod,.043,8);
   for(const z of [-.105,.105]){
    // Return line joins the high collar on the waist to the paired housing.
    curve('base','bronze',[[sign*.032,.943,z*.68],[sign*.12,.982,z],[sign*.242,.968,z]],.018);
    jewel('base','steel',.026,sign*.229,.795,z*1.67,metal,{sz:.48});
   }
  }
  // Yoke cap roots the long handle into the common center, leaving both
  // side gaps open. Its dark V-rib is distinct from the steel impact dies.
  turningHammerHead=false;
  loft('base','gunmetal',[[0,.735,0,.092,.087],[0,.831,0,.114,.096],[0,.95,0,.103,.121],[0,1.002,0,.058,.086]],shell,6);
  break;
 }
 case 'survey': {
  // Faceted survey spike over four radial fins, not a planar spearhead.
  grip(-.39,.138,'brass');
  loft('base','tide',[[0,.13,0,.034,.034],[0,.23,0,.044,.041],[0,.90,0,.036,.036],[0,1.01,0,.055,.053]],shell,8);
  tube('base','steel',.035,.17,0,-.481,0,metal,{},.044,8);
  // Forward palm sleeve over the fixed shaft; shoulders retain it clear
  // of the two actual contact points. The old .24 flange sat in the hand.
  loft('base','ink',[[0,.230,0,.044,.043],[0,.247,0,.048,.046],[0,.310,0,.047,.046],
   [0,.373,0,.048,.046],[0,.389,0,.043,.042]],shell,10);
  for(const y of [.255,.281,.340,.365])tube('base','tape',.049,.009,0,y,0,shell,{},.049,10);
  for(const y of [.218,.402])tube('base','brass',.055,.020,0,y,0,metal,{},.056,10);
  for(const y of [.57,.913,1.001])tube('base','brass',.057,.043,0,y,0,metal,{},.064,10);
  tube('detail-sleeve','gunmetal',.054,.114,0,.825,0,metal,{},.052,8);
  tube('detail-sleeve','silver',.059,.013,0,.869,0,metal,{},.057,8);
  tube('detail-sleeve','bronze',.058,.013,0,.787,0,metal,{},.055,8);
  loft('base','silver',[[0,.977,0,.060,.051],[0,1.077,0,.076,.069],[0,1.218,0,.077,.074],[0,1.369,0,.047,.044],[0,1.58,0,.007,.007]],metal,4);
  const fin=[[.038,1.058],[.113,1.11],[.152,1.248],[.112,1.333],[.016,1.468],[.048,1.241]];
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   draw('base',metal,'edge',shape(T,fin,.029,.011),0,0,0,{ry:angle});
   draw('base',shell,'enamel',shape(T,[[.060,1.10],[.099,1.135],[.130,1.249],[.095,1.316],[.056,1.35],[.069,1.24]],.012,.004),Math.sin(angle)*.020,0,Math.cos(angle)*.020,{ry:angle});
   draw('base',hot,'cyan',shape(T,[[.051,1.144],[.078,1.187],[.086,1.272],[.064,1.3],[.057,1.213]],.007,0),Math.sin(angle)*.04,0,Math.cos(angle)*.04,{ry:angle});
  }
  break;
 }
 case 'weavers': {
  // A spring-coupled, hollow crescent. The front and rear rails part
  // around a visible hollow and meet at the sculpted silver working tip.
  shortGrip();
  tube('base','gunmetal',.087,.066,0,.153,0,metal,{},.104,8);
  for(const sign of [-1,1]){
   loft('base',sign===1?'silver':'edge',[[0,.13,sign*.037,.058,.034],[.027,.21,sign*.051,.055,.036],
    [.122,.314,sign*.051,.041,.028],[.218,.396,sign*.041,.038,.025],
    [.236,.493,sign*.025,.035,.026],[.195,.596,sign*.015,.027,.019],[.136,.675,0,.008,.005]],metal,6);
   curve('detail-pressure-rails','purple',[[.005,.16,sign*.067],[.057,.267,sign*.084],[.157,.351,sign*.079],[.211,.443,sign*.063],[.198,.532,sign*.049]],.022,shell);
   // Two tapered leaf springs carry load between the hub and the rail.
   // They move with the rail mechanism, and don't fill its open silhouette.
   loft('detail-pressure-rails','ruby',[[.026,.194,sign*.059,.019,.014],[.063,.267,sign*.065,.019,.015],[.135,.334,sign*.058,.014,.013]],shell,6);
   curve('detail-pressure-rails','violet',[[.037,.242,sign*.102],[.131,.329,sign*.101],[.205,.406,sign*.084],[.217,.497,sign*.069]],.008,hot);
  }
  curve('base','brass',[[-.121,.13,0],[-.074,.161,.045],[.006,.174,.039],[.106,.16,0]],.025);
  for(const [x,y] of [[.033,.233],[.224,.468],[.169,.607]]){
   tube('base','brass',.033,.133,x,y,0,metal,zrod,.033,8);
   for(const z of [-.073,.073])jewel('base','steel',.021,x,y,z,metal,{sz:.52});
  }
  break;
 }
 case 'aegis': {
  // Concentric profile rings give this face a domed front, tucked rim
  // and chamfered back. Wheels/rails behind it remain visible in profile.
  const outline=[[-.346,.278],[-.168,.403],[.21,.365],[.345,.213],[.293,-.169],[.115,-.322],[-.114,-.342],[-.313,-.178]];
  const surfaces=[[.94,.036,metal,'bronze'],[1.04,.078,metal,'bronze'],[1.035,.128,metal,'edge'],
   [.91,.176,metal,'silver'],[.70,.204,shell,'enamel'],[.35,.234,shell,'tide'],[.008,.251,shell,'gunmetal']];
  for(let j=0;j<surfaces.length-1;j++){
   const pos=[],[s0,z0,role,color]=surfaces[j],[s1,z1]=surfaces[j+1];
   for(let i=0;i<outline.length;i++){
    const k=(i+1)%outline.length,p=outline[i],q=outline[k];
    const v=[p[0]*s0,p[1]*s0,z0],w=[q[0]*s0,q[1]*s0,z0],x=[p[0]*s1,p[1]*s1,z1],y=[q[0]*s1,q[1]*s1,z1];
    pos.push(...v,...x,...y,...v,...y,...w);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();draw('base',role,color,g);
  }
  panel('base','graphite',outline.map(([x,y])=>[x*.92,y*.92]),.047,.012,0,0,.032);
  for(const sign of [-1,1]){
   // Recess the outer support rails into the plate's back. The round
   // center handle still stands proud, but outer hardware clears the cuff.
   curve('base','brass',[[sign*.099,-.28,.074],[sign*.153,-.12,.027],[sign*.132,.12,.024],[sign*.124,.277,.068]],.023);
   curve('base','gunmetal',[[sign*.13,-.25,.097],[sign*.26,-.165,.081],[sign*.28,.067,.079],[sign*.199,.266,.08]],.019);
   for(const y of [-.125,.147])jewel('base','silver',.027,sign*.127,y,.014,metal,{sz:.52});
   curve('base','silver',[[sign*.029,.035,.242],[sign*.144,.154,.214],[sign*.225,.237,.170]],.017);
   curve('base','cyan',[[sign*.071,-.19,.195],[sign*.141,-.11,.217],[sign*.217,-.019,.182]],.010,hot);
  }
  // Three-tone enamel and raised rivet rows put a readable load path
  // between the tucked outer rim and the domed knockback lens.
  for(const sign of [-1,1]){
   panel('base','gunmetal',[[sign*.080,-.055],[sign*.193,-.035],[sign*.242,-.069],[sign*.186,-.129],[sign*.104,-.146]],.012,.006,0,0,.213);
   for(const [x,y,z] of [[.218,.178,.182],[.270,.094,.172],[.222,-.136,.174]]){
    jewel('base','brass',.024,sign*x,y,z,metal,{sz:.56});
   }
  }
  tube('base','ink',.040,.192,0,0,0,shell,xrod,.040,10);
  for(const x of [-.10,.10])tube('base','bronze',.056,.048,x,0,0,metal,xrod,.056,8);
  tube('base','gunmetal',.125,.043,0,.024,.25,metal,zrod,.111,12);
  tube('detail-lens','edge',.088,.046,0,.024,.283,metal,zrod,.078,10);
  jewel('detail-lens','cyan',.060,0,.024,.306,hot,{sz:.50});
  break;
 }
 case 'rook': {
  tube('base','ink',.137,.182,0,0,.026,shell,zrod);loop('base','bronze',.132,.023,0,0,.113);
  panel('base','bronze',[[-.116,.027],[-.071,.131],[.066,.131],[.114,.026],[.071,-.102],[-.069,-.102]],.067,.009,0,0,.148,metal);
  loop('actuator-secondary','bronze',.162,.024,0,0,.185);
  tube('actuator','steel',.018,.09,0,.041,.204,metal,{rx:.22});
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
   const tray=k<2?'actuator-secondary':'actuator';
   box('base','amber',.452,.028,.027,0,y+.021,.231,hot);
   box(tray,'red',.502,.038,.093,0,y,.271,shell,{rx:.18});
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
  panel('actuator-secondary','moss',[[-.325,-.101],[-.325,.071],[-.226,.169],[.226,.169],[.325,.071],[.325,-.101],[.233,-.151],[-.233,-.151]],.178,.025,0,0,.355);
  loop('actuator-secondary','steel',.092,.014,0,0,.46);
  for(let i=-2;i<=2;i++)rib('actuator-secondary','bronze',i*.11,-.052,.455,.064);
  for(const x of [-.245,.245])jewel('actuator-secondary','steel',.028,x,-.079,.45,metal,{sz:.45});
  for(const s of [-1,1])box('actuator-secondary','amber',.121,.033,.018,s*.204,.066,.455,hot,{rz:s*.24});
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
   const plate=shape(T,[[-.032,-.045],[-.024,-.063],[.031,-.038],[.020,.038],[-.010,.057],[-.035,.031]],.021,.004);
   draw('iris-'+i,metal,'steel',plate,Math.cos(a)*.090,Math.sin(a)*.090,.165,{rz:a+Math.PI*.25});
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
 for(const [name,pivot] of Object.entries(enemyPivots[id]??{actuator:[0,0,0]})){
  const node=new T.Group();node.name=name;node.position.fromArray(pivot);root.add(node);groups.set(name,node);
 }
 for(const name of animatedSections[id]??[]){
  const node=new T.Group();node.name=name;root.add(node);groups.set(name,node);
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


// Only the visible housing details move. Never animate contact/grip sockets
// here; the gameplay pose owns those. All values return exactly to neutral.
export function poseArmamentDetail(prop,phase,phaseProgress,reduced=false){
 const id=prop?.userData.armamentId;if(!id||!animatedSections[id])return;
 const t=Number.isFinite(phaseProgress)?Math.max(0,Math.min(1,phaseProgress)):0;
 const ease=t*t*(3-2*t);
 const travel=reduced?0:phase==='windup'?.70*ease:
   phase==='active'?.70+.30*ease:phase==='recovery'?1-ease:0;
 switch(id){
 case 'rivet': prop.getObjectByName('detail-ferrule').position.y=.051*travel;break;
 case 'anvil':
  prop.getObjectByName('detail-die-left').position.z=.035*travel;
  prop.getObjectByName('detail-die-right').position.z=travel===0?0:-.035*travel;break;
 case 'survey': prop.getObjectByName('detail-sleeve').position.y=.081*travel;break;
 case 'weavers': prop.getObjectByName('detail-pressure-rails').scale.z=1-.21*travel;break;
 case 'aegis': prop.getObjectByName('detail-lens').position.z=travel===0?0:-.039*travel;break;
 }
}
