// Five noncombat practice rigs. Static inserts are batched by material, model, and motion joint.
const layouts=[
 ['aegis','Aegis Guard',0,14.05,1.60,.80,1.20,.21,0],
 ['scarab','Basalt Scarab',-4.40,11.6,.74,1.18,.72,.36,1.3],
 ['pilgrim','Ivory Pilgrim',4.40,11.8,2.15,.67,.95,.24,2.8],
 ['triarch','Copper Triarch',-8.80,10.9,1.36,1.10,.94,.26,4.1],
 ['wisp','Azure Wisp',8.80,11.0,1.69,.90,.92,.40,5.5],
];
export function makeEnemies(T,scene){
 const steel=mat(0x607788,.79,.29), rib=mat(0x1d2935,.32,.62), dark=mat(0x293545,.56,.50);
 const ivory=mat(0xb9c0a8,.32,.37), gold=mat(0xa85d39,.66,.39), ruby=mat(0x98334c,.62,.36), blue=mat(0x3285a0,.58,.28);
 const jade=mat(0x326e63,.45,.4), ice=glow(0x85edee), peach=glow(0xffa578), mint=glow(0xa9efb7), violet=glow(0xc69cfd);
 function mat(color,metalness,roughness){return new T.MeshStandardMaterial({color,metalness,roughness,vertexColors:true});}
 function glow(color){return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.73,metalness:.18,roughness:.32,vertexColors:true});}
 const v=(x,y,z)=>new T.Vector3(x,y,z), black=0x110a08;
 const quat=new T.Quaternion(), transform=new T.Matrix4(), p=new T.Vector3(), norm=new T.Vector3(), white=new T.Color(1,1,1);
 function part(parent,m,g,x,y,z,rx=0,ry=0,rz=0,shade=1){
  if(!parent.userData.parts)parent.userData.parts=new Map();
  const slot=parent.userData.parts.get(m)??{p:[],n:[],c:[]};parent.userData.parts.set(m,slot);
  const gg=g.index?g.toNonIndexed():g;
  const a=gg.getAttribute('position'), b=gg.getAttribute('normal');
  quat.setFromEuler(new T.Euler(rx,ry,rz));transform.makeRotationFromQuaternion(quat);transform.setPosition(x,y,z);
  // Planar cuts catch light; lightly shade the lower face to expose layers on mobile.
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(transform);norm.fromBufferAttribute(b,i).applyQuaternion(quat);
   slot.p.push(p.x,p.y,p.z);slot.n.push(norm.x,norm.y,norm.z);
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
 const build={aegis,scarab,pilgrim,triarch,wisp};
 const rigs=[],targets=[];
 for(const [id,name,cx,cz,height,radius,movement,speed,phase] of layouts){
  const group=new T.Group(), avatar=new T.Group();group.add(avatar);scene.add(group);
  group.name='practice:'+id;
  avatar.position.y=id==='wisp'?1.65:0;
  const spinner=build[id](avatar);
  group.traverse(node=>{
   const pieces=node.userData.parts;if(!pieces)return;
   for(const [material,d] of pieces){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(d.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(d.n,3));geo.setAttribute('color',new T.Float32BufferAttribute(d.c,3));
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,material);mesh.castShadow=id!=='wisp'&&material.emissive.getHex()===0;mesh.receiveShadow=true;node.add(mesh);
   }
   delete node.userData.parts;
  });
  // Thin grounded contact mark; no added shadow samples and no visual frame allocation.
  const shade=new T.Mesh(new T.CircleGeometry(radius*.92,18),new T.MeshBasicMaterial({color:black,transparent:true,opacity:id==='wisp'?.15:.20,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.y=.017;group.add(shade);
  const target={id,name,x:cx,z:cz,height,radius,group};
  rigs.push({target,avatar,spinner,cx,cz,movement,speed,phase});targets.push(target);
 }
 function update(t){
  if(!Number.isFinite(t))t=0;
  for(const {target,avatar,spinner,cx,cz,movement,speed,phase} of rigs){
   const a=t*speed+phase, x=Math.sin(a), z=Math.sin(a*2+.42);
   target.x=cx+movement*x;target.z=cz+movement*.34*z;
   target.group.position.set(target.x,0,target.z);
   // Keep faces visible from the training-ring entrance even when patrolling sideways.
   avatar.rotation.y=Math.PI+.36*Math.atan2(target.x,Math.max(1,target.z-6.8))+.13*Math.sin(a+.30);
   if(spinner){avatar.position.y=1.65+Math.sin(t*.94+phase)*.12;spinner.rotation.y=t*.34;}
   else {avatar.rotation.z=.018*Math.sin(a*7);avatar.position.y=.013*(1+Math.cos(a*8));}
  }
 }
 update(0);
 return {targets,update};
}
