// Five noncombat practice rigs. Static inserts are batched by material, model, and motion joint.
const layouts=[
 ['aegis','Aegis Guard',0,14.05,1.60,.80,1.20,.21,0],
 ['scarab','Basalt Scarab',-4.40,11.6,.74,1.18,.72,.36,1.3],
 ['pilgrim','Ivory Pilgrim',4.40,11.8,2.15,.67,.95,.24,2.8],
 ['triarch','Copper Triarch',-8.80,10.9,1.36,1.10,.94,.26,4.1],
 ['wisp','Azure Wisp',8.80,11.0,1.69,.90,.92,.40,5.5],
];
export function makeEnemies(T,scene){
 const steel=mat(0xaabbcb,.64,.30), rib=mat(0x304052,.36,.66), dark=mat(0x405069,.51,.48);
 const ivory=mat(0xe1d9bf,.20,.34), gold=mat(0xc98346,.56,.31), ruby=mat(0xaa3d52,.42,.35), blue=mat(0x438cc5,.47,.28);
 const jade=mat(0x559578,.39,.35), ice=glow(0x85edee), peach=glow(0xffa578), mint=glow(0xa9efb7), violet=glow(0xc69cfd);
 function mat(color,metalness,roughness){return new T.MeshStandardMaterial({color,metalness,roughness,vertexColors:true});}
 function glow(color){return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.73,metalness:.18,roughness:.32,vertexColors:true});}
 const v=(x,y,z)=>new T.Vector3(x,y,z), black=0x110a08;
 const quat=new T.Quaternion(), transform=new T.Matrix4(), p=new T.Vector3(), norm=new T.Vector3(), white=new T.Color(1,1,1);
 function part(parent,m,g,x,y,z,rx=0,ry=0,rz=0,shade=1){
  if(!parent.userData.parts)parent.userData.parts=new Map();
  const slot=parent.userData.parts.get(m)??{p:[],n:[],c:[],uv:[]};parent.userData.parts.set(m,slot);
  const gg=g.index?g.toNonIndexed():g;
  const a=gg.getAttribute('position'), b=gg.getAttribute('normal'), u=gg.getAttribute('uv');
  quat.setFromEuler(new T.Euler(rx,ry,rz));transform.makeRotationFromQuaternion(quat);transform.setPosition(x,y,z);
  // Planar cuts catch light; lightly shade the lower face to expose layers on mobile.
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(transform);norm.fromBufferAttribute(b,i).applyQuaternion(quat);
   slot.p.push(p.x,p.y,p.z);slot.n.push(norm.x,norm.y,norm.z);
   slot.uv.push(u?u.getX(i):p.x,u?u.getY(i):p.y);
   const ao=shade*(.87+.10*(norm.y+1)*.5+.03*(norm.z+1)*.5);
   slot.c.push(white.r*ao,white.g*ao,white.b*ao);
  }
  if(gg!==g)gg.dispose();g.dispose();
 }
 const box=(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0,shade=1)=>part(g,m,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz,shade);
 const ico=(g,m,x,y,z,r,sx=1,sy=1,sz=1)=>part(g,m,new T.IcosahedronGeometry(r,0).scale(sx,sy,sz),x,y,z);
 const sphere=(g,m,x,y,z,r,sx=1,sy=1,sz=1)=>part(g,m,new T.SphereGeometry(r,10,6).scale(sx,sy,sz),x,y,z);
 const cyl=(g,m,x,y,z,top,bottom,h,sides=8,rx=0,ry=0,rz=0)=>part(g,m,new T.CylinderGeometry(top,bottom,h,sides),x,y,z,rx,ry,rz);
 const torus=(g,m,x,y,z,r,t,rx=0,ry=0,rz=0)=>part(g,m,new T.TorusGeometry(r,t,5,14),x,y,z,rx,ry,rz);
 function bar(g,m,a,b,top,bottom,sides=6){
  const middle=a.clone().add(b).multiplyScalar(.5);
  const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());
  const r=new T.Euler().setFromQuaternion(q);
  cyl(g,m,middle.x,middle.y,middle.z,top,bottom,a.distanceTo(b),sides,r.x,r.y,r.z);
 }
 function plate(g,m,x,y,z,w,h,d,angle=0,lean=0){
  const s=new T.Shape();
  const X=w*.5,Y=h*.5;
  s.moveTo(-X,-Y+.1*h);s.lineTo(-X*.74,-Y);s.lineTo(X*.73,-Y);
  s.lineTo(X,-Y+.155*h);s.lineTo(X*.87,Y*.7);s.lineTo(X*.51,Y);s.lineTo(-X*.59,Y);s.lineTo(-X*.88,Y*.65);s.closePath();
  const k=Math.min(.05,w*.10,h*.12);
  const mesh=new T.ExtrudeGeometry(s,{depth:d,steps:1,bevelEnabled:true,bevelSize:k,bevelThickness:k*.56,bevelSegments:1,curveSegments:1});
  mesh.translate(0,0,-d*.5);part(g,m,mesh,x,y,z,lean,0,angle);
 }
 // Unique armor profiles; each shallow inset sits on a larger cast edge or dark gasket.
 function contour(g,m,pts,x,y,z,depth=.065,bevel=.02,rx=0,ry=0,rz=0){
  const s=new T.Shape();pts.forEach(([px,py],i)=>i?s.lineTo(px,py):s.moveTo(px,py));s.closePath();
  const k=new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.66,bevelSegments:1,curveSegments:3});
  k.translate(0,0,-depth*.5);part(g,m,k,x,y,z,rx,ry,rz);
 }
 const wedge=[[-.5,-.33],[-.28,-.5],[.18,-.42],[.50,-.15],[.5,.2],[.36,.5],[-.12,.49],[-.43,.21]];
 const wing=[[-.5,-.08],[-.24,-.42],[.10,-.50],[.27,-.38],[.42,-.07],[.50,.50],[.2,.41],[-.21,.27]];
 function layered(g,paint,shape,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  const points=shape.map(([u,v])=>[u*w,v*h]);
  contour(g,dark,points,x,y,z,d,Math.min(.026,w*.08,h*.08),rx,ry,rz);
  contour(g,paint,points.map(([u,v])=>[u*.82,v*.82]),x,y,z+d*.55,.052,Math.min(.022,w*.045,h*.045),rx,ry,rz);
 }
 function stud(g,m,x,y,z,r=.031,rx=Math.PI*.5,ry=0,rz=0){
  cyl(g,dark,x,y,z,r*1.3,r*1.3,.016,6,rx,ry,rz);
  cyl(g,m,x,y,z+.014,r,r*.96,.018,6,rx,ry,rz);
 }
 function chain(g,m,path,base=.023){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>v(x,y,z)));
  part(g,m,new T.TubeGeometry(curve,8,base,5,false),0,0,0);
 }
 function arch(g,m,r,t,start,length,x,y,z,rx=0,ry=0,rz=0){
  const geom=new T.TorusGeometry(r,t,6,16,length);geom.rotateZ(start);part(g,m,geom,x,y,z,rx,ry,rz);
 }
 function leg(g,x,wide,short=false){
  const kneeY=short?.47:.62;
  bar(g,rib,v(x,1.03,0),v(x*.96,kneeY,.05),.095,.13);
  sphere(g,steel,x*.96,kneeY,.05,.14);
  bar(g,steel,v(x*.96,kneeY,.04),v(x*1.14,.22,-.1),.096,.11);
  plate(g,dark,x*1.1,.32,-.01,.24,.28,.12,x*.21);
  box(g,rib,x*1.15,.095,.05,wide,.16,.48);
  box(g,steel,x*1.15,.14,.22,wide*.88,.12,.17,-.18);
 }
 function aegis(g){
  for(const s of [-1,1]){
   leg(g,s*.34,.35,true);
   plate(g,ivory,s*.49,1.49,-.01,.34,.38,.37,s*-.12,-.10);
   bar(g,steel,v(s*.50,1.44,0),v(s*.62,1.07,.17),.08,.115);
   plate(g,dark,s*.62,1.07,.13,.21,.34,.25,s*.13);
  }
  cyl(g,rib,0,.92,0,.38,.39,.28,8,0,Math.PI/8);
  plate(g,jade,0,1.28,0,.79,.62,.47,0,-.13);
  plate(g,ivory,0,1.37,.33,.83,.78,.15,0,-.11);
  plate(g,jade,0,1.33,.46,.60,.46,.045,0,-.11);
  plate(g,gold,0,1.24,.50,.13,.52,.025,0,-.11);
  ico(g,mint,0,1.41,.53,.105,1.08,1.3,.48);
  plate(g,dark,0,1.85,.02,.42,.26,.41);
  box(g,mint,0,1.88,.24,.255,.057,.04);
  box(g,mint,0,1.88,-.21,.19,.036,.015);
 }
 function scarab(g){
  ico(g,rib,0,.52,0,.64,1,.51,1.35);
  for(const s of [-1,1]){
   ico(g,jade,s*.34,.64,-.13,.57,.66,.53,1.21);
   for(let i=0;i<3;i++){
    const z=(i-1)*.41,outer=s*(.72+(i===1?.13:0));
    bar(g,steel,v(s*.35,.49,z),v(outer,.55,z+.15),.079,.077);
    sphere(g,gold,outer,.55,z+.15,.088);
    bar(g,rib,v(outer,.55,z+.15),v(outer+s*.13,.10,z-.08),.043,.08);
    ico(g,steel,outer+s*.13,.064,z-.08,.104,1,.51,1.5);
   }
   box(g,mint,s*.25,.64,.59,.16,.047,.055,0,s*.23,s*.09);
   box(g,mint,s*.31,.57,-.71,.13,.036,.052,0,-s*.31);
   plate(g,steel,s*.25,.78,-.25,.21,.22,.034,s*.38,-1.31);
  }
  ico(g,steel,0,.63,.53,.34,.98,.60,.73);
  for(let i=0;i<3;i++)box(g,gold,0,.92,i*.20-.24,.09,.05,.13,0,0,0,.8);
 }
 function pilgrim(g){
  for(const s of [-1,1]){
   const d=s*.24;
   box(g,dark,d,.10,.07,.27,.16,.39);
   bar(g,rib,v(d,.22,0),v(d,.88,-.055),.074,.065);
   bar(g,ivory,v(d,.38,.035),v(d,.75,-.023),.092,.081);
   sphere(g,steel,d,.91,-.04,.105);
   bar(g,steel,v(d,.91,-.04),v(d,1.42,0),.103,.11);
   plate(g,ivory,d,1.18,.059,.19,.30,.085,s*.06);
   bar(g,rib,v(d*.92,2.05,.02),v(s*.47,1.61,-.12),.083,.092);
   sphere(g,steel,s*.47,1.62,-.12,.095);
   bar(g,ivory,v(s*.47,1.62,-.12),v(s*.51,1.20,.08),.067,.105);
   plate(g,ivory,s*.38,2.02,.01,.23,.36,.40,-s*.22);
   ico(g,gold,s*.29,2.055,-.23,.12,.8,1.2,1);
  }
  cyl(g,steel,0,1.41,0,.29,.26,.19);
  for(let i=0;i<4;i++)cyl(g,rib,0,1.49+i*.073,0,.14,.16,.05);
  plate(g,ivory,0,1.92,.02,.49,.51,.30);
  plate(g,ruby,0,1.90,.225,.13,.33,.045,.055);
  ico(g,peach,0,2.04,.26,.07,1,1,.74);
  bar(g,steel,v(0,1.61,-.17),v(0,2.10,-.19),.066,.07);
  box(g,peach,0,1.97,-.222,.046,.24,.03);
  cyl(g,steel,0,2.19,0,.105,.12,.24);
  plate(g,dark,0,2.40,.032,.31,.28,.29,0,-.16);
  plate(g,ivory,0,2.50,.005,.31,.16,.30,0,-.11);
  box(g,peach,0,2.42,.21,.186,.049,.034);
 }
 function triarch(g){
  for(let i=0;i<3;i++){
   const a=(i+.5)*Math.PI*2/3,dx=Math.sin(a),dz=Math.cos(a);
   const knee=v(dx*.65,.90,dz*.65),foot=v(dx*.87,.12,dz*.87);
   bar(g,dark,v(dx*.31,1.48,dz*.31),knee,.14,.18);
   sphere(g,gold,knee.x,knee.y,knee.z,.16);
   bar(g,steel,knee,foot,.09,.135);
   cyl(g,steel,foot.x,.091,foot.z,.15,.23,.15,6);
   const bx=dx*.45,bz=dz*.45;
   cyl(g,gold,bx,1.55,bz,.15,.19,.244,6,0,a);
   ico(g,peach,bx,1.68,bz,.095,1,.54,1);
  }
  cyl(g,steel,0,1.20,0,.47,.32,.24,6,0,.52);
  cyl(g,gold,0,1.45,0,.34,.48,.29,6,0,.52);
  torus(g,peach,0,1.40,0,.45,.026,Math.PI*.5);
  ico(g,dark,0,1.67,0,.43,.93,.62,1.02);
  ico(g,peach,0,1.72,.37,.15,1,.72,.51);
  torus(g,peach,0,1.71,-.37,.12,.022,0,Math.PI);
 }
 function wisp(g){
  const rotor=new T.Group();g.add(rotor);
  ico(g,blue,0,0,0,.49,1,1.13,1);
  sphere(g,ice,0,0,0,.29,1,1,1);
  ico(g,steel,0,.37,0,.28,1.21,.5,1.21);
  ico(g,steel,0,-.40,0,.24,.82,.77,.82);
  for(let i=0;i<3;i++){
   const a=(i+.2)*Math.PI*2/3,dx=Math.sin(a),dz=Math.cos(a);
   const n=new T.Group();rotor.add(n);n.rotation.y=a;
   torus(n,steel,0,0,0,.61,.045,0,0,.74);
   ico(rotor,dark,dx*.64,.02,dz*.64,.155,1.15,.47,1.15);
   ico(rotor,violet,dx*.66,.07,dz*.66,.098,1,.64,1);
  }
  torus(g,ice,0,.02,0,.51,.028,Math.PI*.5);
  torus(g,ice,0,0,.43,.16,.027);
  torus(g,ice,0,0,-.43,.16,.027);
  return rotor;
 }
 // Five individually designed profiles, rather than swapping colors on a common rig.
 function guardDetails(g){
  const carapace=[[-.28,.49],[-.45,.25],[-.48,-.03],[-.32,-.46],[-.13,-.59],[.12,-.55],[.33,-.41],[.46,-.02],[.45,.31],[.26,.50]];
  layered(g,ivory,carapace,0,1.38,.48,.82,.91,.082,0,-.06);
  contour(g,jade,[[-.27,.25],[.27,.25],[.19,-.19],[0,-.33],[-.18,-.19]],0,1.34,.58,.022,.012);
  contour(g,gold,[[0,.36],[.08,.15],[0,-.35],[-.08,.15]],0,1.25,.605,.028,.01);
  arch(g,gold,.24,.027,Math.PI*.14,Math.PI*.74,0,1.49,.62);
  arch(g,steel,.186,.019,Math.PI*.12,Math.PI*.79,0,1.49,.636);
  ico(g,mint,0,1.47,.661,.083,1.03,1.27,.68);
  for(const s of [-1,1]){
   const r=s<0?1:-1;
   layered(g,jade,wing,s*.58,1.63,.13,.43,.53,.17,r*.33,-.10);
   contour(g,steel,[[0,0],[.24,.18],[.28,.10],[.03,-.09]],s*.50,1.58,.29,.024,.012,0,s<0?Math.PI:0);
   layered(g,ivory,wedge,s*.38,.40,.15,.29,.42,.12,s*.14);
   layered(g,jade,wing,s*.61,1.10,.32,.26,.34,.11,s*-.09);
   layered(g,steel,wedge,s*.37,.21,.36,.31,.25,.102,s*.08,-.22);
   stud(g,gold,s*.26,1.64,.603,.034);stud(g,steel,s*.22,1.09,.54,.028);
   stud(g,steel,s*.37,.47,.275,.037);
   chain(g,steel,[[s*.39,1.42,-.28],[s*.52,1.16,-.25],[s*.45,.91,-.24]],.028);
   arch(g,gold,.098,.022,-1.34,2.3,s*.42,.48,.225,0,0,s*.35);
  }
  contour(g,ivory,[[-.24,.01],[-.19,.11],[.17,.11],[.26,.005],[.16,-.08],[-.16,-.08]],0,1.98,.05,.35,.026);
  contour(g,steel,[[-.22,.032],[0,-.057],[.22,.032],[.15,.10],[-.15,.10]],0,1.87,.28,.054,.015);
  contour(g,mint,[[-.14,.025],[0,-.009],[.14,.025],[.08,.050],[-.08,.050]],0,1.88,.32,.014,.005);
 }
 function scarabDetails(g){
  const shell=[[-.46,-.33],[-.50,.03],[-.28,.41],[.06,.48],[.36,.32],[.50,.04],[.31,-.37],[-.1,-.48]];
  for(const s of [-1,1]){
   const flip=s<0?1:-1;
   for(let i=0;i<4;i++){
    const z=.48-i*.295,h=.32-i*.025;
    layered(g,i===3?dark:jade,shell,s*(.28+i*.03),.82-i*.053,z,.64-i*.035,.36,h*.44,flip*(.10+i*.15),-1.30,s*.15);
    if(i<3)arch(g,i===1?gold:steel,.26-i*.027,.017,0,Math.PI*.54,s*.40,.83-i*.05,z+.16,-1.31,0,s*.10);
   }
   for(let i=0;i<3;i++){
    const z=(i-1)*.41,x=s*(.74+(i===1?.10:0));
    const ry=s*Math.PI*.43;
    arch(g,gold,.12,.021,0,Math.PI*1.66,x,.55,z+.16,0,ry,i*.28);
    contour(g,steel,[[0,.11],[.13,.06],[.10,-.09],[-.04,-.10],[-.094,.011]],x,.57,z+.21,.061,.017,0,ry,0);
    const toeX=x+s*.105;
    contour(g,dark,[[-.13,.035],[-.072,.092],[.12,.062],[.17,-.012],[.046,-.070],[-.10,-.09]],toeX,.10,z-.05,.19,.021,-.55,ry);
    chain(g,rib,[[s*.40,.67,z-.06],[s*.59,.64,z+.13],[x,.61,z+.17]],.024);
   }
   contour(g,steel,[[-.13,-.06],[-.10,.052],[.14,.037],[.155,-.046],[.05,-.096],[-.09,-.09]],s*.22,.625,.754,.08,.018,0,s*.33);
   for(let i=0;i<2;i++)ico(g,mint,s*(.18+i*.105),.631-i*.045,.799-i*.025,.046,1,.7,.55);
   chain(g,steel,[[s*.32,.64,.51],[s*.35,.54,.72],[s*.30,.44,.85],[s*.21,.42,.91]],.029);
  }
  contour(g,gold,[[0,.23],[.066,.11],[.051,-.17],[0,-.26],[-.05,-.17],[-.08,.08]],0,.92,-.19,.04,.012,-Math.PI*.48);
 }
 function pilgrimDetails(g){
  for(const s of [-1,1]){
   layered(g,ivory,wing,s*.43,2.13,.18,.35,.46,.12,s*-.26,-.07);
   contour(g,gold,[[0,.19],[.10,.10],[.06,-.18],[0,-.16],[-.09,-.085],[-.07,.10]],s*.37,2.105,.294,.018,.01,0,0,s*-.14);
   layered(g,ivory,wedge,s*.49,1.46,.105,.22,.35,.13,s*.17);
   layered(g,ivory,wing,s*.255,1.18,.156,.245,.37,.08,s*.08);
   layered(g,ivory,wing,s*.26,.55,.125,.23,.42,.085,s*.10);
   arch(g,gold,.114,.017,-.48,2.75,s*.24,.93,.112,0,0,s*.33);
   stud(g,steel,s*.265,.94,.13,.040);stud(g,gold,s*.29,2.14,.327,.025);
   chain(g,rib,[[s*.17,2.09,-.195],[s*.29,1.90,-.25],[s*.19,1.56,-.20]],.038);
   chain(g,gold,[[s*.12,2.08,-.221],[s*.24,1.88,-.28],[s*.16,1.60,-.225]],.013);
  }
  layered(g,ivory,wedge,0,1.99,.22,.41,.41,.08,0,.04);
  contour(g,ruby,[[0,.21],[.055,.08],[.051,-.18],[0,-.246],[-.044,-.173],[-.055,.09]],0,1.91,.343,.022,.009);
  arch(g,gold,.223,.022,-.04,2.30,0,1.96,.348,0,0,.44);
  contour(g,ivory,[[-.185,-.08],[-.142,.11],[0,.20],[.14,.10],[.19,-.08],[.135,-.115],[-.13,-.118]],0,2.48,.155,.19,.022,0,0,-.015);
  contour(g,steel,[[-.163,.032],[0,-.043],[.164,.03],[.128,-.08],[.071,-.141],[-.071,-.139],[-.132,-.074]],0,2.406,.224,.058,.014);
  contour(g,peach,[[-.091,.023],[.088,.032],[.070,-.018],[-.059,-.028]],0,2.445,.269,.015,.005);
  for(let i=0;i<3;i++)arch(g,steel,.159-i*.023,.021,0,Math.PI*1.6,0,1.37+i*.084,-.012,Math.PI*.50,0,.66);
 }
 function triarchDetails(g){
  for(let i=0;i<3;i++){
   const a=(i+.5)*Math.PI*2/3,n=new T.Group();g.add(n);n.rotation.y=a;
   layered(n,gold,wing,0,1.36,.45,.35,.48,.10,0,-.63);
   layered(n,steel,wedge,0,.91,.69,.30,.29,.11,i*.10-.08);
   layered(n,gold,wing,0,.51,.79,.27,.35,.09,0,-.29);
   layered(n,dark,wedge,0,.18,.91,.35,.25,.16,0,-.64);
   stud(n,steel,0,.91,.78,.045);
   arch(n,peach,.111,.019,0,Math.PI*1.35,0,.96,.773,0,0,i*.30);
   for(const sign of [-1,1]){
    chain(n,steel,[[sign*.07,1.49,.291],[sign*.15,1.17,.52],[sign*.14,1.011,.672]],.027);
    bar(n,dark,v(sign*.09,.89,.707),v(sign*.07,.30,.850),.029,.035);
   }
  }
  for(let i=0;i<3;i++){
   const a=(i+.37)*Math.PI*2/3,n=new T.Group();g.add(n);n.rotation.y=a;
   contour(n,dark,[[-.16,.09],[-.12,.156],[.16,.155],[.21,.048],[.14,-.074],[-.14,-.079]],0,1.624,.397,.094,.029);
   ico(n,peach,0,1.666,.47,.098,1.06,.69,.52);
   arch(n,steel,.152,.022,-.3,2.3,0,1.647,.47);
  }
  cyl(g,steel,0,1.82,0,.20,.25,.14,9,0,.78);
  arch(g,gold,.27,.024,.13,Math.PI*1.76,0,1.865,0,Math.PI*.5);
 }
 function wispDetails(g,rotor){
  for(let i=0;i<3;i++){
   const a=(i+.1)*Math.PI*2/3,n=new T.Group();rotor.add(n);n.rotation.y=a;
   arch(n,blue,.765,.058,-.21,Math.PI*1.52,0,0,0,0,0,i*.36);
   arch(n,steel,.745,.024,.18,Math.PI*.43,0,.014,.020,0,0,i*.36);
   arch(n,violet,.765,.016,Math.PI*1.41,.52,0,0,.028,0,0,i*.36);
   for(const sign of [-1,1]){
    const x=sign*.52,y=.52+sign*.046, z=.056;
    layered(n,blue,wedge,x,y,z,.302,.16,.09,-sign*.61,.36);
    stud(n,gold,x,y,z+.08,.032);
    contour(n,ice,[[-.065,-.009],[.064,-.012],[.043,.018],[-.037,.022]],x,y,z+.126,.018,.008,0,0,-sign*.61);
   }
  }
  for(let i=0;i<5;i++){
   const a=Math.PI*2*i/5, x=Math.cos(a)*.31,z=Math.sin(a)*.31;
   ico(g,steel,x,.34,z,.15,1.1,.34,1);
   ico(g,blue,x,-.34,z,.15,1.1,.34,1);
  }
  arch(g,ice,.29,.033,.26,Math.PI*1.54,0,0,.37,0,0,-.4);
  arch(g,steel,.235,.023,.86,Math.PI*1.56,0,0,.43,0,0,.19);
 }
 const details={aegis:guardDetails,scarab:scarabDetails,pilgrim:pilgrimDetails,triarch:triarchDetails,wisp:wispDetails};
 const build={aegis,scarab,pilgrim,triarch,wisp};
 // Flatten authored static joints into the model's material batches. Keep the
 // Wisp's real rotor as a separate transform, including its collapsed sub-rings.
 function flattenStatic(parent,keep=null){
  for(const child of [...parent.children]){
   if(child===keep){flattenStatic(child);continue;}
   flattenStatic(child);child.updateMatrix();
   for(const [m,from] of child.userData.parts??[]){
    if(!parent.userData.parts)parent.userData.parts=new Map();
    const to=parent.userData.parts.get(m)??{p:[],n:[],c:[],uv:[]};parent.userData.parts.set(m,to);
    for(let i=0;i<from.p.length;i+=3){
     p.fromArray(from.p,i).applyMatrix4(child.matrix);norm.fromArray(from.n,i).applyQuaternion(child.quaternion);
     to.p.push(p.x,p.y,p.z);to.n.push(norm.x,norm.y,norm.z);
     to.c.push(from.c[i],from.c[i+1],from.c[i+2]);
    }
    for(const value of from.uv)to.uv.push(value);
   }
   parent.remove(child);
  }
 }
 // A single skeleton per walker, shared by its existing material batches.
 // Each sole holds a fixed world position through stance; travel advances the gait.
 function gaitFor(id,avatar){
  if(id==='wisp')return null;
  const specs=[];
  if(id==='aegis'||id==='pilgrim')for(const sign of [-1,1]){
   if(id==='aegis')specs.push([v(sign*.34,1.03,0),v(sign*.326,.47,.05),v(sign*.386,.18,.035),sign>0?.5:0]);
   else specs.push([v(sign*.24,1.42,0),v(sign*.24,.91,-.041),v(sign*.24,.20,.069),sign>0?.5:0]);
  }
  if(id==='scarab')for(const sign of [-1,1])for(let i=0;i<3;i++){
   const z=(i-1)*.41,x=sign*(.72+(i===1?.13:0));
   specs.push([v(sign*.35,.49,z),v(x,.55,z+.15),v(x+sign*.13,.10,z-.08),((i+(sign>0?1:0))%2)*.5]);
  }
  if(id==='triarch')for(let i=0;i<3;i++){
   const a=(i+.5)*Math.PI*2/3,x=Math.sin(a),z=Math.cos(a);
   specs.push([v(x*.31,1.48,z*.31),v(x*.65,.90,z*.65),v(x*.87,.12,z*.87),i/3]);
  }
  const root=new T.Bone(), bones=[root];avatar.add(root);
  const legs=specs.map(([hip,knee,ankle,offset])=>{
   const anchors=[hip,knee,ankle], indexes=anchors.map(at=>{
    const node=new T.Bone();node.position.copy(at);root.add(node);return bones.push(node)-1;
   });
   const upper=knee.clone().sub(hip),lower=ankle.clone().sub(knee);
   const l1=upper.length(),l2=lower.length();upper.normalize();lower.normalize();
   const axis=ankle.clone().sub(hip).normalize(),bend=knee.clone().sub(hip);
   bend.addScaledVector(axis,-bend.dot(axis));
   if(bend.lengthSq()<1e-5)bend.set(0,0,id==='pilgrim'?-1:1);
   bend.normalize();
   return {hip,knee,ankle,offset,indexes,upper,lower,l1,l2,bend,from:v(0,0,0),to:v(0,0,0),sole:v(0,0,0),wasSwing:false};
  });
  avatar.updateWorldMatrix(true,true);
  const skeleton=new T.Skeleton(bones);
  return {id,skeleton,bones,legs,phase:0,lastT:null,lastX:0,lastZ:0,travel:id==='scarab'?.43:id==='triarch'?.56:id==='pilgrim'?.55:.48,
   stance:id==='triarch'?.72:id==='scarab'?.66:.64,lift:id==='scarab'?.075:id==='triarch'?.095:.12};
 }
 function weightGeometry(geo,gait){
  const pos=geo.attributes.position, ids=new Uint16Array(pos.count*4), weights=new Float32Array(pos.count*4);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),abs=Math.abs(x),rad=Math.hypot(x,z);
   let gate=0;
   if(gait.id==='aegis')gate=abs>.115?T.MathUtils.smoothstep(1.08-y,0,.16):0;
   if(gait.id==='pilgrim')gate=abs>.09&&abs<.43?T.MathUtils.smoothstep(1.45-y,0,.19):0;
   if(gait.id==='scarab')gate=abs>.47?T.MathUtils.smoothstep(.72-y,0,.21)*T.MathUtils.smoothstep(abs,.46,.69):0;
   if(gait.id==='triarch')gate=rad>.32?T.MathUtils.smoothstep(1.51-y,0,.31)*T.MathUtils.smoothstep(rad,.32,.54):0;
   const o=i*4;weights[o]=1-gate;
   if(gate<.001){weights[o]=1;continue;}
   let leg=null,best=Infinity;
   for(const L of gait.legs){
    const at=y>L.knee.y?L.knee:L.ankle;
    const d=(x-at.x)**2+(z-at.z)**2;
    if(d<best){best=d;leg=L;}
   }
   const foot=1-T.MathUtils.smoothstep(y,leg.ankle.y+.035,leg.ankle.y+.16);
   const thigh=T.MathUtils.smoothstep(y,leg.knee.y-.09,leg.knee.y+.07);
   ids[o+1]=leg.indexes[0];ids[o+2]=leg.indexes[1];ids[o+3]=leg.indexes[2];
   weights[o+1]=gate*(1-foot)*thigh;weights[o+2]=gate*(1-foot)*(1-thigh);weights[o+3]=gate*foot;
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 }
 const gaitAxis=v(0,0,0),gaitBend=v(0,0,0),gaitKnee=v(0,0,0),gaitFoot=v(0,0,0),gaitVector=v(0,0,0);
 const toWorld=(out,leg,x,z,yaw)=>out.set(x+leg.ankle.x*Math.cos(yaw)+leg.ankle.z*Math.sin(yaw),leg.ankle.y,z-leg.ankle.x*Math.sin(yaw)+leg.ankle.z*Math.cos(yaw));
 function animateGait(r,t,dx,dz,yaw){
  const g=r.gait,{target,avatar}=r,x=target.x,z=target.z,c=Math.cos(yaw),s=Math.sin(yaw);
  const reset=g.lastT===null||t<g.lastT||t-g.lastT>.30;
  const distance=reset?0:Math.hypot(x-g.lastX,z-g.lastZ);
  g.lastT=t;g.lastX=x;g.lastZ=z;
  if(reset)g.phase=0;else g.phase=(g.phase+distance/g.travel)%1;
  // Gentle body weight transfer with gait frequency, not along a detached time cycle.
  avatar.position.y=.014*Math.cos(g.phase*Math.PI*4);
  for(const leg of g.legs){
   const q=(g.phase+leg.offset)%1,swing=q>=g.stance;
   if(reset){
    toWorld(leg.from,leg,x,z,yaw);leg.to.copy(leg.from);leg.sole.copy(leg.from);leg.wasSwing=false;
   }
   if(swing&&!leg.wasSwing){
    leg.from.copy(leg.sole);
    const speed=Math.hypot(dx,dz),lead=speed>.008?g.travel*.40/speed:0;
    toWorld(leg.to,leg,x+dx*lead,z+dz*lead,yaw);
   }
   if(!swing&&leg.wasSwing){leg.sole.copy(leg.to);leg.from.copy(leg.to);}
   leg.wasSwing=swing;
   if(swing){
    const u=(q-g.stance)/(1-g.stance),e=u*u*(3-2*u);
    leg.sole.lerpVectors(leg.from,leg.to,e);
    leg.sole.y+=g.lift*Math.sin(Math.PI*u);
   }
   const sx=leg.sole.x-x,sz=leg.sole.z-z;
   gaitFoot.set(sx*c-sz*s,leg.sole.y-avatar.position.y,sx*s+sz*c);
   gaitAxis.copy(gaitFoot).sub(leg.hip);
   const rawReach=gaitAxis.length(),full=leg.l1+leg.l2;
   // Mechanical links telescope slightly at full extension rather than dragging the planted sole.
   const stretch=Math.max(1,(rawReach+.005)/full),l1=leg.l1*stretch,l2=leg.l2*stretch;
   const reach=T.MathUtils.clamp(rawReach,Math.abs(l1-l2)+.004,l1+l2-.004);
   gaitAxis.normalize();gaitFoot.copy(leg.hip).addScaledVector(gaitAxis,reach);
   const along=(l1*l1-l2*l2+reach*reach)/(2*reach),away=Math.sqrt(Math.max(0,l1*l1-along*along));
   gaitBend.copy(leg.bend).addScaledVector(gaitAxis,-leg.bend.dot(gaitAxis)).normalize();
   gaitKnee.copy(leg.hip).addScaledVector(gaitAxis,along).addScaledVector(gaitBend,away);
   const upper=g.bones[leg.indexes[0]],lower=g.bones[leg.indexes[1]],foot=g.bones[leg.indexes[2]];
   upper.scale.setScalar(stretch);lower.scale.setScalar(stretch);
   upper.quaternion.setFromUnitVectors(leg.upper,gaitVector.copy(gaitKnee).sub(leg.hip).normalize());
   lower.position.copy(gaitKnee);lower.quaternion.setFromUnitVectors(leg.lower,gaitVector.copy(gaitFoot).sub(gaitKnee).normalize());
   foot.position.copy(gaitFoot);
  }
 }
 const rigs=[],targets=[];
 for(const [id,name,cx,cz,height,radius,movement,speed,phase] of layouts){
  const group=new T.Group(), avatar=new T.Group();group.add(avatar);scene.add(group);
  group.name='practice:'+id;
  avatar.position.y=id==='wisp'?1.65:0;
  const spinner=build[id](avatar);details[id](avatar,spinner);flattenStatic(avatar,spinner);
  const gait=gaitFor(id,avatar);
  group.traverse(node=>{
   const pieces=node.userData.parts;if(!pieces)return;
   for(const [material,d] of pieces){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(d.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(d.n,3));geo.setAttribute('color',new T.Float32BufferAttribute(d.c,3));geo.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));
    geo.computeBoundingSphere();
    const mesh=gait?new T.SkinnedMesh(geo,material):new T.Mesh(geo,material);
    if(gait){weightGeometry(geo,gait);node.add(mesh);mesh.updateWorldMatrix(true,false);mesh.bind(gait.skeleton,mesh.matrixWorld);mesh.frustumCulled=false;}
    mesh.castShadow=id!=='wisp'&&material.emissive.getHex()===0;mesh.receiveShadow=true;if(!gait)node.add(mesh);
   }
   delete node.userData.parts;
  });
  // Thin grounded contact mark; no added shadow samples and no visual frame allocation.
  const shade=new T.Mesh(new T.CircleGeometry(radius*.92,18),new T.MeshBasicMaterial({color:black,transparent:true,opacity:id==='wisp'?.15:.20,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.y=.017;group.add(shade);
  const target={id,name,x:cx,z:cz,height,radius,group};
  rigs.push({target,avatar,spinner,cx,cz,movement,speed,phase,gait});targets.push(target);
 }
 function update(t){
  if(!Number.isFinite(t))t=0;
  for(const r of rigs){
   const {target,avatar,spinner,cx,cz,movement,speed,phase}=r;
   const a=t*speed+phase, x=Math.sin(a), z=Math.sin(a*2+.42);
   target.x=cx+movement*x;target.z=cz+movement*.34*z;
   target.group.position.set(target.x,0,target.z);
   // Keep faces visible from the training-ring entrance even when patrolling sideways.
   avatar.rotation.y=Math.PI+.36*Math.atan2(target.x,Math.max(1,target.z-6.8))+.13*Math.sin(a+.30);
   if(spinner){avatar.position.y=1.65+Math.sin(t*.94+phase)*.12;spinner.rotation.y=t*.34;}
   else animateGait(r,t,movement*speed*Math.cos(a),movement*.68*speed*Math.cos(a*2+.42),avatar.rotation.y);
  }
 }
 update(0);
 return {targets,update};
}
