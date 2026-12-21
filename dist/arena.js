// Iron Arena: original modular travertine colosseum. Repeated masonry is GPU-instanced.
export function makeArena(T, scene) {
 const arena = new T.Group();
 arena.name = 'Colosseum · training court';
 scene.add(arena);
 let seed = 729031;
 const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
 const phi = (1+Math.sqrt(5))/2;
 const canvas = (size=256) => { const x=document.createElement('canvas'); x.width=x.height=size; return [x,x.getContext('2d')]; };
 const wrap = (c, color=true) => {
   const tex=new T.CanvasTexture(c);
   if(color)tex.colorSpace=T.SRGBColorSpace;
   tex.wrapS=tex.wrapT=T.RepeatWrapping;
   tex.anisotropy=4;
   return tex;
 };
 function rockMaps(base, floor=false) {
   const [c,g]=canvas(), [b,h]=canvas();
   const size=c.width;
   const a=g.createImageData(size,size), z=h.createImageData(size,size);
   const heights=new Float32Array(size*size);
   const hash=(x,y)=>{ let n=Math.imul((x|0)+153,3735928559)^Math.imul((y|0)+713,1103515245); n=Math.imul(n^(n>>>15),1923337); return((n^(n>>>12))>>>0)/4294967296; };
   function noise(x,y,f) {
     const xx=x/f, yy=y/f, ix=Math.floor(xx),iy=Math.floor(yy);
     const j=size/f, u=(xx-ix)**2*(3-2*(xx-ix)), v=(yy-iy)**2*(3-2*(yy-iy));
     const a=hash(ix%j,iy%j), b=hash((ix+1)%j,iy%j), c=hash(ix%j,(iy+1)%j), d=hash((ix+1)%j,(iy+1)%j);
     return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
   }
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=(y*size+x)*4, low=noise(x,y,32), mid=noise(x,y,8), grit=hash(x,y);
    const broad=noise(x,y,64), pores=Math.pow(Math.max(0,(.34-noise(x,y,4))/.34),2);
    const band=Math.sin(y*Math.PI/16 + low*2.7) * (floor?1.1:4.2);
    const fissure=Math.max(0,1-Math.abs(mid-.19)*31)*(broad<.48?1:.3);
    const tone=(broad-.5)*23+(low-.5)*20+(mid-.5)*18+(grit-.5)*(floor?19:10)+band-11*fissure-26*pores;
    heights[y*size+x]=(low-.5)*1.4+(mid-.5)*1.1+(grit-.5)*(floor?.17:.09)+band*.065-.33*fissure-.7*pores;
    for(let i=0;i<3;i++)a.data[p+i]=base[i]+tone+((broad-.5)*[11,2,-8][i]);
    a.data[p+3]=255;
   }
   const at=(x,y)=>heights[((y+size)%size)*size+(x+size)%size];
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const p=(y*size+x)*4, dx=(at(x-1,y)-at(x+1,y))*.72, dy=(at(x,y+1)-at(x,y-1))*.72;
    const len=Math.hypot(dx,dy,1);
    z.data[p]=128+127*dx/len;z.data[p+1]=128+127*dy/len;
    z.data[p+2]=128+127/len;z.data[p+3]=255;
   }
   g.putImageData(a,0,0);h.putImageData(z,0,0);
   return [wrap(c),wrap(b,false)];
 }
 const [stoneTex,stoneBump]=rockMaps([182,161,137]);
 const [sandTex,sandBump]=rockMaps([131,108,86],true);
 const [stoneGris,stoneGrisBump]=rockMaps([123,128,127]);
 sandTex.repeat.set(10,10); sandBump.repeat.copy(sandTex.repeat);
 const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.8,...extra});
 const pbr=(map,normalMap,normalPower)=>({map,normalMap,normalScale:new T.Vector2(normalPower,normalPower)});
 const stone=material(0xf0e7d4,{...pbr(stoneTex,stoneBump,.78),roughness:.78});
 const edge=material(0xe7deca,{...pbr(stoneTex,stoneBump,.45),roughness:.7});
 const grey=material(0xaeb9c3,{...pbr(stoneGris,stoneGrisBump,.66),roughness:.83});
 const sand=material(0xe3d4c0,{...pbr(sandTex,sandBump,.52),roughness:.95});
 const archMat=stone.clone();archMat.vertexColors=true;
 const iron=material(0x434f59,{normalMap:stoneGrisBump,normalScale:new T.Vector2(.14,.14),metalness:.68,roughness:.47});
 const patina=material(0xb78752,{normalMap:stoneGrisBump,normalScale:new T.Vector2(.19,.19),metalness:.49,roughness:.53});
 const trim=material(0x647674,{metalness:.43,roughness:.65});
 const gold=material(0xd4ac65,{metalness:.52,roughness:.45});
 const ember=material(0xff9b3b,{emissive:0xf45c14,emissiveIntensity:2.15,roughness:.63});
 const [clothCanvas, cg]=canvas(128);
 cg.fillStyle='#621e26';cg.fillRect(0,0,128,128);
 const clothGrad=cg.createLinearGradient(0,0,128,0);
 clothGrad.addColorStop(0,'#30131b');clothGrad.addColorStop(.35,'#8d302e');clothGrad.addColorStop(.65,'#572127');clothGrad.addColorStop(1,'#a54234');
 cg.fillStyle=clothGrad;cg.fillRect(0,0,128,128);
 for (let i=0;i<2600;i++){cg.fillStyle=i%2?'#d69a5a16':'#15040f22';cg.fillRect(rand()*128,rand()*128,1+rand()*2,.6+rand());}
 cg.fillStyle='#c39257';cg.fillRect(8,0,3,128);cg.fillRect(117,0,3,128);cg.fillRect(8,119,112,2);
 cg.strokeStyle='#d6a871';cg.lineWidth=1.4;cg.beginPath();cg.ellipse(64,50,30,22,0,0,Math.PI*2);cg.stroke();
 cg.beginPath();cg.moveTo(64,24);cg.lineTo(83,67);cg.lineTo(64,58);cg.lineTo(44,67);cg.closePath();cg.stroke();
 cg.beginPath();cg.moveTo(64,32);cg.lineTo(64,97);cg.moveTo(49,80);cg.lineTo(79,80);cg.stroke();
 const cloth=material(0xe2c2aa,{map:wrap(clothCanvas),roughness:1,side:T.DoubleSide});
 function bannerGeo() {
  const g=new T.PlaneGeometry(1,1,10,14), a=g.attributes.position;
  for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),f=.5-y;a.setZ(i,.04*Math.sin(x*16+f*3)*(f*.65+.35));if(f>.75)a.setY(i,y+.14*(1-Math.abs(x)*2)*(f-.75)*4);}
  a.needsUpdate=true;g.computeVertexNormals();return g;
 }
 const box=new T.BoxGeometry(1,1,1), cyl=new T.CylinderGeometry(.5,.5,1,12), disk=new T.CylinderGeometry(1,1,1,80), post=new T.CylinderGeometry(.22,.27,1,12);
 const orb=new T.IcosahedronGeometry(1,1), rubbleGeo=new T.DodecahedronGeometry(1,0), clothGeo=bannerGeo();
 const meshes=new Map(), dummy=new T.Object3D(), tintColor=new T.Color();
 function place(geo,mat,x,y,z,sx=1,sy=1,sz=1,yaw=0,tint=1,pitch=0,roll=0,flags='sc') {
  const key=geo.id+'/'+mat.id+'/'+flags;
  if(!meshes.has(key))meshes.set(key,{geo,mat,rows:[],flags});
  dummy.position.set(x,y,z);
  dummy.rotation.set(pitch,yaw,roll);
  dummy.scale.set(sx,sy,sz);
  dummy.updateMatrix();
  meshes.get(key).rows.push([dummy.matrix.clone(),tint]);
 }
 const rr=(...a)=>place(...a);
 const TAU=Math.PI*2;
 // Ground is slightly lowered so the movement plane stays y=0.
 rr(disk,sand,0,-.22,0,27,.41,27,0,1,0,0,'r');
 // A large circular mosaic, with inconspicuous elevation to avoid z-fighting.
 const ring=(rad,tube,mat,y=.011,num=104)=>{const g=new T.TorusGeometry(rad,tube,6,num);g.rotateX(-Math.PI/2);rr(g,mat,0,y,0,1,1,1,0,1,0,0,'r');};
 ring(6.65,.045,patina);ring(6.3,.028,trim);ring(10.8,.049,trim);ring(11.08,.021,patina);ring(17.8,.04,trim);ring(18.05,.068,patina);ring(2.05,.022,patina);
 for(let i=0;i<128;i++){
  const t=TAU*i/128, x=Math.sin(t),z=Math.cos(t);
  rr(box, i%4===0?patina:grey,6.98*x,.012,6.98*z,i%4===0?.075:.035,.026,i%4===0?.29:.15,t,.85+rand()*.3,0,0,'r');
  if(i%4===0)rr(box,trim,17.42*x,.012,17.42*z,.105,.03,.37,t,.86+rand()*.2,0,0,'r');
 }
 // Original legion-like angular monogram at the center, made of inset metal.
 function barGeom(x1,z1,x2,z2,w=.13){
   rr(box,patina,(x1+x2)/2,.018,(z1+z2)/2,w,.027,Math.hypot(x2-x1,z2-z1),Math.atan2(x2-x1,z2-z1),1,0,0,'r');
 }
 for(const [x,z] of [[-1.2,1.1],[1.2,1.1]]){barGeom(x,z,0,-1.45);barGeom(x*.65,.58,x*.15,.88,.09);}
 barGeom(0,-1.27,0,1.51,.09);barGeom(-.78,.29,.78,.29,.08);
 // Foundation coping and concentric bleacher tiers; segment seams remain readable.
 const bays=24, dtheta=TAU/bays, R=22;
 function local(a,lx,y,rz){
   return [Math.cos(a)*lx+Math.sin(a)*rz,y,-Math.sin(a)*lx+Math.cos(a)*rz];
 }
 function at(geo,mat,a,lx,y,rz,w,h,d,tint=.94+rand()*.16,yawAdd=0,flags='sr'){
   const [x,Y,z]=local(a,lx,y,rz);rr(geo,mat,x,Y,z,w,h,d,a+yawAdd,tint,0,0,flags);
 }
 for(let i=0;i<bays*2;i++){
   const a=TAU*i/(bays*2);
   for(let j=0;j<4;j++){
    const r=19.0+j*.82;
    at(box,j===0?grey:stone,a,0,.17+j*.37,r,r*Math.tan(Math.PI/(bays*2))*2-.018,.37,.98,.85+rand()*.17,0,'r');
    at(box,edge,a,0,.375+j*.37,r,r*Math.tan(Math.PI/(bays*2))*2-.012,.06,1.02,.89+rand()*.22,0,'r');
   }
 }
 // Real wedge voussoirs. Tangency aligns the repeating structural arc, not textures.
 function wedge(rad, outer, from, to, depth) {
   const s=new T.Shape();
   s.moveTo(Math.cos(from)*rad,Math.sin(from)*rad);
   s.lineTo(Math.cos(from)*outer,Math.sin(from)*outer);
   s.absarc(0,0,outer,from,to,false);
   s.lineTo(Math.cos(to)*rad,Math.sin(to)*rad);
   s.absarc(0,0,rad,to,from,true);s.closePath();
   const geo=new T.ExtrudeGeometry(s,{bevelEnabled:false,depth,curveSegments:3});
   geo.translate(0,0,-depth*.5);
   return geo;
 }
 const lowerInside=1.69, lowerOutside=2.29, upperInside=1.57, upperOutside=2.02;
 const voussoirs=[];
 for(let i=0;i<11;i++) {
   const lo=Math.PI*i/11+.007, hi=Math.PI*(i+1)/11-.007;
   voussoirs.push([wedge(lowerInside,lowerOutside,lo,hi,1.15),wedge(upperInside,upperOutside,lo,hi,.89)]);
 }
 // Merge the carved stones of each whole arch into one reusable draw per tier.
 function archGeometry(level, damaged=false){
   const bins={position:[],normal:[],uv:[],color:[]};
   for(let j=0;j<voussoirs.length;j++){
     const src=voussoirs[j][level];
     if(!damaged||j<4||j>8){
       const tint=j===5?1.08:.86+(j%5)*.045;
       for(const k of ['position','normal','uv'])bins[k].push(...src.attributes[k].array);
       for(let i=0;i<src.attributes.position.count;i++)bins.color.push(tint,tint*.988,tint*.965);
     }
     if(damaged)src.dispose();
   }
   const g=new T.BufferGeometry();
   for(const k of Object.keys(bins))g.setAttribute(k,new T.Float32BufferAttribute(bins[k],k==='uv'?2:3));
   g.computeBoundingSphere();return g;
 }
 const archLower=archGeometry(0),archUpper=archGeometry(1),archBroken=archGeometry(1,true);
 for(let i=0;i<bays;i++){
   const t=i*dtheta, wallY=1.46;
   // Keep the distant silhouette uneven; this is a ruin rather than a perfect starting asset.
   const broken= i===3||i===4||i===5||i===16||i===17||i===18;
   const tower= i===10||i===11||i===12||i===21;
   const skipTop = broken && i!==3 && i!==18;
   at(box,grey,t,0,wallY+.08,R,5.82,.4,1.42,.96,0,'r');
   at(box,edge,t,0,6.65,R,5.79,.26,1.35);
   at(box,stone,t,0,6.90,R,5.79,.24,1.2);
   at(box,grey,t,0,7.065,R,5.78,.11,1.51);
   at(box,stone,t,0,6.35,R+.13,5.72,.42,.98);
   // Dentil carving and continuous fascia express the size of the colonnade.
   for(let j=-5;j<=5;j++)at(box,edge,t,j*.49,6.51,R-.62,.19,.13,.22,.94+rand()*.12,0,'r');
   at(box,grey,t,0,6.78,R-.59,5.65,.055,.1,.78,0,'r');
   // Stacked foundations and corner piers facing the court.
   for(const s of [-1,1]){
    const x=s*2.34;
    for(let j=0;j<7;j++){
     at(box,(j===0||j===6)?edge:stone,t,x,wallY+.31+j*.455,R,1.12+(j===0?.14:0),.45,1.37,.85+rand()*.22);
     if(j<6)at(box,grey,t,x,wallY+.32+j*.455,R+.55,.94,.44,.59,.79+rand()*.2);
    }
    at(box,edge,t,x,4.68,R,1.27,.15,1.49,.99);
    at(box,stone,t,x,5.52,R+.06,1.05,1.54,1.05,.93);
    at(box,stone,t,x,6.20,R+.08,1.05,.27,1.03,.93);
   }
   at(archLower,archMat,t,0,4.40,R,1,1,1,.89+rand()*.22);
   // Deep inner return walls darken the galleries and frame the distant sky.
   for(const sign of [-1,1])at(box,grey,t,sign*2.01,3.55,R+1.09,.47,4.55,1.28,.76,0,'r');
   // Heritage columns sit inside each bay boundary and separate the structural rhythm.
   const tx=R*Math.tan(dtheta/2);
   at(box,grey,t,tx,1.72,R-.43,1.18,.48,1.49,.95);
   at(cyl,edge,t,tx,2.01,R-.43,1.13,.17,1.13,.96);
   at(post,edge,t,tx,4.10,R-.52,1.63,4.15,1.63,.94);
   for(let j=0;j<5;j++)at(cyl,edge,t,tx,2.18+j*.82,R-.52,.91,.071,.91,.89+rand()*.18);
   at(cyl,edge,t,tx,6.12,R-.51,1,.18,1,.99);
   at(box,stone,t,tx,6.30,R-.51,1.17,.20,1.28,1.03);
   if(!skipTop) {
    const upperR=R+.45;
    for(const s of [-1,1]){
     for(let j=0;j<5;j++)at(box,j===4?edge:stone,t,s*2.24,7.2+j*.36,upperR,1.20,.35,1.08,.86+rand()*.24);
     at(box,stone,t,s*2.24,9.41,upperR,.97,1.07,.87,.92);
    }
    at(broken?archBroken:archUpper,archMat,t,0,8.72,upperR,1,1,1,.88+rand()*.21);
    if(!broken){
      at(box,stone,t,0,10.95,upperR,5.86,.41,1.05,.98);
      at(box,edge,t,0,11.22,upperR,5.89,.19,1.23,1.04);
      for(let j=0;j<7;j++) {
       if(j>1&&j<5&&(!tower||rand()<.23))continue;
       at(box,stone,t,(j-3)*.823,11.48+rand()*.20,upperR,.82,.42+rand()*.55,.90,.87+rand()*.23);
       if(tower&&rand()>.56)at(box,edge,t,(j-3)*.823,12.16,upperR,.82,.32+rand()*.3,.75,.92);
      }
    }
   }else{
     for(let j=0;j<6;j++)if(rand()>.28)at(box,stone,t,(j-2.5)*.94,7.31+rand()*.14,R+.45,.88,.3+rand()*.58,.9,.81+rand()*.28);
   }
   if(i%4===0||i===2||i===14) {
    at(clothGeo,cloth,t,0,4.82,R-.89,1.44,3.04,1,.95+rand()*.05,0,'sr');
    at(box,iron,t,0,6.33,R-.86,2.09,.103,.103,.99);
    for(const s of [-1,1])at(orb,gold,t,s,6.33,R-.86,.11,.11,.11,1);
   }
 }
 // Ground-level portal at the vista axis: recessed iron grille framed in stone.
 for(const i of [0,12]) {
  const a=i*dtheta;
  at(box,iron,a,0,2.93,R+.49,3.36,2.7,.2,.67,0,'r');
  for(let j=-6;j<=6;j++)at(box,patina,a,j*.237,3.74,R+.24,.056,3.86,.12,.61+rand()*.35,0,'r');
  for(const y of [2.7,3.95,4.6])at(box,iron,a,0,y,R+.19,3.24,.071,.14,.9,0,'r');
 }
 // Weathered fallen stone beyond the free movement circle, and bronze braziers.
 const flames=[];
 for(let i=0;i<92;i++){
   const a=TAU*rand(), d=18.7+rand()*2.4;
   const h=.09+rand()*.40,w=.18+rand()*.65;
   rr(rubbleGeo,i%3?grey:stone,Math.sin(a)*d,h*.50,Math.cos(a)*d,w,h,w*(.65+rand()*.35),a,.67+rand()*.43,rand()*.8,rand()*.8,'r');
 }
 const bowl=new T.CylinderGeometry(.54,.24,.32,14,1,true);
 const cap=new T.CylinderGeometry(.49,.49,.07,14);
 for(let i=0;i<8;i++){
   const a=TAU*(i+.5)/8, r=18.94, x=Math.sin(a)*r,z=Math.cos(a)*r;
   rr(box,grey,x,.23,z,1.05,.48,.91,a,1);
   rr(cyl,edge,x,.47,z,.88,.14,.88,a,.97);
   rr(cyl,trim,x,.85,z,.51,.64,.51,a,1);
   rr(bowl,patina,x,1.34,z,1,1,1,a,1);
   rr(cap,iron,x,1.31,z,1,1,1,a,.94);
   rr(orb,ember,x,1.36,z,.38,.071,.34,a,1,0,0,'r');
   flames.push([x,1.53,z]);
 }
 for(const {geo,mat,rows,flags} of meshes.values()){
   const m=new T.InstancedMesh(geo,mat,rows.length);
   m.name=mat===stone?'Travertine masonry':mat===edge?'Dressed stone':'Arena details';
   for(let i=0;i<rows.length;i++){
     const [mt,f]=rows[i];
     m.setMatrixAt(i,mt);
     m.setColorAt(i,tintColor.setRGB(f, f*(.969+.015*(i%3)), f*(.929+.019*(i%4))));
   }
   m.castShadow=flags.includes('s');m.receiveShadow=flags.includes('r')||m.castShadow;
   m.computeBoundingSphere();
   arena.add(m);
 }
 // Two warm costs only: emissive metal is visible everywhere, lights favor the opening view.
 for(const idx of [3,4]){
   const [x,y,z]=flames[idx];
   const l=new T.PointLight(0xff8b34,15,5.4,2);
   l.position.set(x,y,z);arena.add(l);
 }
 // Small world-space motes with a fog-aware alpha texture (no high-cost volumetric pass).
 const [mote,mc]=canvas(64);
 const soft=mc.createRadialGradient(32,32,0,32,32,32);
 soft.addColorStop(0,'#ffdabf');soft.addColorStop(.2,'#fff1dacc');soft.addColorStop(1,'#ffbb8400');
 mc.fillStyle=soft;mc.fillRect(0,0,64,64);
 const pts=[], phases=[];
 for(let i=0;i<78;i++){
    const a=TAU*rand(), d=Math.sqrt(rand())*19.2;
    pts.push(Math.cos(a)*d,.6+rand()*6.7,Math.sin(a)*d);
    phases.push(rand()*TAU);
 }
 const dust=new T.BufferGeometry();dust.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const dm=new T.PointsMaterial({color:0xffc897,size:.11,opacity:.41,transparent:true,depthWrite:false,map:wrap(mote)});
 arena.add(new T.Points(dust,dm));
 let frame=0;
 return {
  radius:18.0, group:arena,
  audit:{bays,instances:[...meshes.values()].reduce((n,e)=>n+e.rows.length,0),batchCount:meshes.size,fog:'Scene-controlled',floorY:0,emissiveBraziers:8},
  update(t) {
    if(++frame%3!==0) return;
    const a=dust.attributes.position;
    for(let i=0;i<a.count;i++)a.setXYZ(i,pts[i*3]+.15*Math.cos(.29*t+phases[i]),pts[i*3+1]+.25*Math.sin(.43*t+phases[i]),pts[i*3+2]+.18*Math.sin(.27*t+phases[i]*phi));
    a.needsUpdate=true;
  }
 };
}
