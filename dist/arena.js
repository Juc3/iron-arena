// Iron Arena / Foundry Court. Everything in the movement disc is flush decoration.
export function makeArena(T, scene) {
 const group=new T.Group(); group.name='Aureate Ironworks • subterranean practice court'; scene.add(group);
 const TAU=Math.PI*2, COUNT=20, R=21.75, SEG=TAU/COUNT;
 let seed=5571429;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const nois=(x,y)=>{let n=Math.imul(x+94,374761393)^Math.imul(y+307,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 function surface(kind,base) {
   const c=document.createElement('canvas');c.width=c.height=128;
   const g=c.getContext('2d'), d=g.createImageData(128,128);
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=x/128,v=y/128,k=(x+y*128)*4,hash=nois(x,y);
    const tides=Math.sin((u*2+v)*TAU)*3+Math.cos((u*5-v*3)*TAU)*4+Math.sin((v*4-u)*TAU)*6;
    let detail=kind==='timber'?Math.sin(u*TAU*27+Math.sin(v*TAU*2)*.9)*6+Math.sin((u+.004*Math.sin(v*TAU*3))*TAU*67)*4:
      kind==='rust'?Math.pow(Math.abs(Math.sin((u*3+v*2)*TAU)*Math.sin((v*5-u*4)*TAU)),2)*34-9:
      kind==='slag'?Math.pow(hash,7)*34-5:Math.sin((v*6+.12*Math.sin(u*TAU*2))*TAU)*5.2;
    for(let q=0;q<3;q++)d.data[k+q]=base[q]+tides+detail+(hash-.5)*18;d.data[k+3]=255;
   }
   g.putImageData(d,0,0);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;return t;
 }
 const material=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.8,...props});
 const crust=surface('stone',[154,144,132]), basal=surface('stone',[93,109,118]);
 const slag=surface('slag',[124,112,105]);slag.repeat.set(15,15);
 const rusty=surface('rust',[143,96,66]), grain=surface('timber',[124,78,49]);
 const ash=material(0xd1c9c1,{map:slag,roughness:.96});
 const lime=material(0xf0ebdf,{map:crust,roughness:.82});
 const dark=material(0xc0ccd5,{map:basal,roughness:.92});
 const photographed=material(0xdfd5c8,{map:crust,roughness:.91});
 const rust=material(0xddb398,{map:rusty,metalness:.49,roughness:.61});
 const iron=material(0x464f57,{metalness:.67,roughness:.49});
 const brass=material(0xaaa08a,{metalness:.47,roughness:.58});
 const wood=material(0xeaad7b,{map:grain,roughness:.85});
 const clay=material(0x9f4d35,{map:crust,roughness:.84});
 const ashPaint=material(0xa6b1b4,{roughness:.95});
 const lamp=material(0xff9440,{emissive:0xff6225,emissiveIntensity:1.75,roughness:.58});
 const coals=material(0x201515,{roughness:.96,emissive:0xa33512,emissiveIntensity:.24});
 const weatheredArches=lime.clone();weatheredArches.vertexColors=true;
 const texAudit={source:'Poly Haven Stone Block Wall (Amal Kumar, CC0)',maps:'procedural fallback',floor:'128 px procedural placeholder'};
 let bakedFloor=null;const pendingDetails=[];let detailReady=0;
 // Existing albedo remains the authority. Bind neutral PBR maps immediately
 // so streamed surface detail does not trigger first-dodge shader variants.
 function detailPlaceholder(pixel,repeat){
  const c=document.createElement('canvas');c.width=c.height=2;const ctx=c.getContext('2d'),d=ctx.createImageData(2,2);
  for(let i=0;i<4;i++)d.data.set(pixel,i*4);ctx.putImageData(d,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.repeat.setScalar(repeat);t.anisotropy=2;t.minFilter=T.LinearMipmapLinearFilter;return t;
 }
 const detailPairs=new Map();
 function assignDetails(id,mats,repeat,strength){
  const normal=detailPlaceholder([128,128,255,255],repeat),rough=detailPlaceholder([255,255,255,255],repeat);
  for(const m of mats){m.normalMap=normal;m.normalScale.setScalar(strength);m.roughnessMap=rough;}
  detailPairs.set(id,[normal,rough]);
 }
 assignDetails('ash',[ash],15,.75);
 assignDetails('masonry',[lime,dark,weatheredArches,clay],1,.58);
 assignDetails('timber',[wood],1,.64);
 assignDetails('forged',[rust,iron,brass],1,.56);
 texAudit.detail='8 neutral PBR detail bindings';
 const presentMaps=[];
 const noteMap=name=>{presentMaps.push(name);texAudit.maps='local CC0 '+presentMaps.slice().sort().join(', ');};
 function applyBakedFloor(){
   if(!bakedFloor){
    if(!pendingDetails.length)return false;
    const [t,image]=pendingDetails.shift();t.image=image;t.needsUpdate=true;detailReady++;texAudit.detail=detailReady+'/8 normal/roughness maps';return true;
   }
   // Preserve the map already bound by the arena and exterior. Swapping only
   // its image needs no new shader program or sampler on the first dodge.
   slag.image=bakedFloor;slag.anisotropy=4;slag.needsUpdate=true;
   texAudit.floor='1024 px cinematic ash';bakedFloor=null;return true;
 }
 if(typeof Image!=='undefined' && typeof document!=='undefined') {
    const loader=new T.TextureLoader();
    for(const [id,textures] of detailPairs)for(const [i,suffix] of ['normal.png','rough.webp'].entries()){
      const url=new URL('./lighting/'+id+'-'+suffix,import.meta.url).href;
      loader.load(url,t=>{if(t.image)pendingDetails.push([textures[i],t.image]);t.dispose();},undefined,()=>{});
    }
    loader.load(new URL('./lighting/ash-color.webp',import.meta.url).href,t=>{bakedFloor=t.image;t.dispose();},undefined,()=>{});
    function stream(name,color,done){
      const url=new URL('./roster/environment/stone-'+name+'.jpg',import.meta.url);
      loader.load(url.href,t=>{if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;done(t);photographed.needsUpdate=true;},undefined,()=>{});
    }
    loader.load(new URL('./roster/environment/carved-limestone.webp',import.meta.url).href,t=>{
      crust.image=t.image;crust.anisotropy=4;crust.needsUpdate=true;t.dispose();texAudit.carving='512 px authored limestone';
    },undefined,()=>{});
    stream('Diffuse',true,t=>{photographed.map=t;noteMap('768px diffuse');});
    stream('nor_gl',false,t=>{photographed.normalMap=t;photographed.normalScale.set(.76,.76);noteMap('768px normal');});
    stream('Rough',false,t=>{photographed.roughnessMap=t;photographed.roughness=1;noteMap('512px roughness');});
 }
 const B=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.5,1,12), tapered=new T.CylinderGeometry(.31,.48,1,12), shaft=new T.CylinderGeometry(.38,.46,1,12);
 const cap=new T.CylinderGeometry(1,1,1,64), chips=new T.IcosahedronGeometry(1,0), disk=new T.CircleGeometry(1,112);
 disk.rotateX(-Math.PI/2);
 const d=new T.Object3D(), clr=new T.Color(), bins=new Map();
 function put(geometry,mat,x,y,z,w,h,q,ry=0,shade=1,flags='r',rx=0,rz=0,ground=false) {
   const id=geometry.id+'/'+mat.id+'/'+flags;
   if(!bins.has(id))bins.set(id,{geometry,mat,flags,entries:[]});
   d.position.set(x,y,z);d.rotation.set(rx,ry,rz);d.scale.set(w,h,q);d.updateMatrix();
   if(ground) {
      const a=geometry.attributes.position, e=d.matrix.elements;
      let low=Infinity;
      for(let i=0;i<a.count;i++)low=Math.min(low,e[1]*a.getX(i)+e[5]*a.getY(i)+e[9]*a.getZ(i));
      e[13]=-.017-low;
   }
   bins.get(id).entries.push([d.matrix.clone(),shade]);
 }
 function at(geo,mat,a,x,y,z,w,h,q,shade=.95+rand()*.12,flags='r',pitch=0,roll=0){
    const sa=Math.sin(a),ca=Math.cos(a);put(geo,mat,x*ca+z*sa,y,z*ca-x*sa,w,h,q,a,shade,flags,pitch,roll);
 }
 function ring(mat,r,w,y,segments=112){const g=new T.RingGeometry(r-w/2,r+w/2,segments);g.rotateX(-Math.PI/2);put(g,mat,0,y,0,1,1,1);}
 function arch(inner,outer,depth,crown,sections=11){
   const pos=[],norm=[],uv=[],color=[];
   function append(shape,d,tint,offset=0){
    const g=new T.ExtrudeGeometry(shape,{steps:1,curveSegments:3,depth:d,bevelEnabled:false});
    g.translate(0,0,-d*.5+offset);
    pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array);
    for(let k=0;k<g.attributes.position.count;k++)color.push(tint,tint*.976,tint*.934);
    g.dispose();
   }
   for(let j=0;j<sections;j++){
    const low=Math.PI*j/sections+.008,high=Math.PI*(j+1)/sections-.008;
    const s=new T.Shape();
    s.moveTo(inner*Math.cos(low),inner*Math.sin(low));s.lineTo(outer*Math.cos(low),outer*Math.sin(low));
    s.absarc(0,0,outer,low,high,false);s.lineTo(inner*Math.cos(high),inner*Math.sin(high));s.absarc(0,0,inner,high,low,true);s.closePath();
    const tint=j===Math.floor(sections/2)?1.18:.86+(j%5)*.047;
    append(s,depth,tint);
   }
   // A recessed masonry spandrel bridges the arch into its load beam.
   // The shell belongs in the same instanced batch as the fitted stones.
   const fill=new T.Shape(), r=outer-.067;
   fill.moveTo(-outer-.02,-.045);
   fill.lineTo(-r,-.045);
   for(let j=0;j<=24;j++){
     const a=Math.PI*(1-j/24);
     fill.lineTo(Math.cos(a)*r,Math.sin(a)*r);
   }
   fill.lineTo(r,-.045);fill.lineTo(outer+.02,-.045);
   fill.lineTo(outer+.02,crown);fill.lineTo(-outer-.02,crown);fill.closePath();
   append(fill,depth*.71,.81,depth*.09);
   const g=new T.BufferGeometry();
   for(const [k,a] of Object.entries({position:pos,normal:norm,uv,color}))g.setAttribute(k,new T.Float32BufferAttribute(a,k==='uv'?2:3));
   return g;
 }
 const tunnelArch=arch(2.13,2.72,1.14,2.77), nicheArch=arch(1.64,2.11,.86,2.46), topArch=arch(1.25,1.63,.53,1.74);
 // Flush foundry floor and tooling marks, visible in first- and third-person.
 put(disk,ash,0,-.013,0,26,1,26);
 ring(dark,16.45,.79,.002);ring(iron,16.74,.085,.004);ring(iron,16.13,.085,.004);
 ring(brass,16.91,.055,.006);ring(ashPaint,12.0,.051,.006);
 ring(dark,4.44,.22,.003);ring(brass,4.52,.083,.006);ring(ashPaint,3.65,.032,.003);
 const dais=new T.CircleGeometry(4.35,48);dais.rotateX(-Math.PI/2);
 put(dais,dark,0,-.006,0,1,1,1,0,1);
 for(let i=0;i<120;i++){
   const a=TAU*i/120;
   at(B,i%10===0?brass:iron,a,0,.012,16.44,.035,.013,.48,.8+rand()*.3);
   if(i%5===0)at(B,brass,a,0,.01,4.14,.055,.018,.22,.94);
 }
 // Recessed, decorative twin rail and stenciled markings; no colliders.
 for(const a of [0,Math.PI/2, Math.PI,Math.PI*1.5]){
    for(const x of [-.64,.64])at(B,iron,a,x,.002,11.4,.055,.012,13.2,.9);
    for(let j=0;j<13;j++)at(B,rust,a,0,-.001,5.35+j*.91,1.73,.013,.076,.88+rand()*.12);
    for(let j=0;j<3;j++)for(const x of [-.22,.22]){
      const sa=Math.sin(a),ca=Math.cos(a),r=12.77+j*.35,x0=x;
      put(B,ashPaint,x0*ca+r*sa,.008,r*ca-x0*sa,.43,.014,.055,a+(x<0?.52:-.52),.86);
    }
 }
 function stroke(x1,z1,x2,z2,width){
   put(B,ashPaint,(x1+x2)/2,.010,(z1+z2)/2,width,.022,Math.hypot(x2-x1,z2-z1),Math.atan2(x2-x1,z2-z1),.95);
 }
 const glyph=[[-1.67,1.42,0,-1.72,.085],[1.67,1.42,0,-1.72,.085],[-1.22,.65,1.22,.65,.064],[0,-1.58,0,1.79,.083],[-.6,.13,-.97,1.14,.061],[.6,.13,.97,1.14,.061]];
 for(const a of glyph)stroke(...a);
 // Reuse the former ember-red approach geometry as cool non-emissive enamel.
 // Colored glow belongs to active combat cues, not painted-on range marks.
 // These are the same footprints and Y heights, with no added deco or lights.
 for(const z of [-5.55,-4.48,-3.43,-2.39]){
   for(const side of [-1,1])put(B,ashPaint,side*.25,.017,z,.55,.018,.067,-side*.28,.93);
 }
 for(const z of [3.67,3.93]){
   put(B,brass,0,.013,z,2.70,.017,.11,0,1.04);
   for(const x of [-1.35,1.35])put(B,ashPaint,x,.017,z,.14,.018,.13,0,.92);
 }
 for(const x of [-.82,.82]){
   put(B,iron,x,.003,-7,.14,.015,1.48,0,.89);
   put(B,brass,x,.009,-7.65,.30,.015,.075,0,1);
 }
 // Nonuniform colonnade: deep workshop galleries, terraced excavations, four
 // monumental training tunnels, and broken upper edges for sky silhouette.
 const furnaceLights=[];
 for(let i=0;i<COUNT;i++){
   const a=SEG*i, gate=i%5===0, shed=[2,3,7,12,13,17,19].includes(i), high=[0,1,5,6,10,11,15,16].includes(i);
   const bay=2*R*Math.tan(SEG/2);
   at(B,dark,a,0,.26,20.29,6.31,.54,2.17,.83, 'r');
   at(B,photographed,a,0,.64,21.15,bay-.04,.35,1.09,.95,'r');
   at(B,lime,a,0,.83,20.75,bay-.05,.11,1.28,1.09,'r');
   at(B,dark,a,0,gate?.74:1.34,23.55,bay+.37,gate?1.55:2.68,1.88,.79,'r');
   for(const side of [-1,1]){
     const x=side*(gate?2.61:2.40);
     for(let k=0;k<5;k++){
       at(B,photographed,a,x,.96+k*.68+(k===4?.143:0),R,gate?1.05:1.49,k===4?.974:.695,1.54,.78+rand()*.29,'sr');
     }
     at(B,lime,a,x,4.37,R,gate?1.21:1.57,.18,1.83,1.02,'sr');
     at(B,dark,a,x,2.58,R+1.32,gate?.88:1.27,4.05,1.83,.75,'r');
     at(shaft,lime,a,side*3.28,3.48,R-1.05,1.18,5.22,1.18,high?1.12:.95,'sr');
     at(B,lime,a,side*3.28,6.14,R-1.05,1.05,.32,1.17,1.07,'sr');
     at(B,dark,a,side*3.28,1.115,R-1.05,1.15,.49,1.19,.9,'r');
   }
   at(gate?tunnelArch:nicheArch,weatheredArches,a,0,gate?4.38:3.91,R,1,1,1,high?1.09:.95,'sr');
   // Raised pilaster panels and dentils pick out the masonry at touch-screen scale.
   // All use existing batches; no new shadow casters or collision surfaces.
   for(const side of [-1,1]){
     const x=side*(gate?2.61:2.40);
     at(B,dark,a,x,2.73,R-.768,.66,1.63,.12,.66,'r');
     at(B,lime,a,x,2.73,R-.819,.53,1.48,.12,.86,'r');
     for(const dx of [-.15,0,.15])at(B,brass,a,x+dx,2.73,R-.883,.037,1.17,.065,.87,'r');
     for(const y of [1.96,3.50])at(B,lime,a,x,y,R-.826,.72,.105,.22,1.12,'r');
   }
   const lintel=gate?7.24:6.47;
   at(B,lime,a,0,lintel,R,bay+.12,.31,1.84,1.02,'sr');
   at(B,dark,a,0,lintel+.224,R,bay+.12,.16,2.13,.9,'r');
   for(let j=-5;j<=5;j++){
     // Seat each tooth into the lintel's front face and under its coping.
     at(B,lime,a,j*.56,lintel+.012,R-.935,.23,.24,.26,1.12,'r');
   }
   if(gate) {
      // The gate apron and structures stop outside the 18m movement disc.
      at(B,photographed,a,0,1.00,25.03,5.6,2.,.45,.76,'r');
      at(B,coals,a,0,3.34,24.88,4.66,4.26,.27,.85,'r');
      at(B,iron,a,0,1.73,R+.38,4.15,.15,.21,.98,'r');
      at(B,iron,a,0,3.96,R+.38,4.15,.19,.21,.98,'r');
      for(let j=-8;j<=8;j++) {
         const x=j*.247;
         at(B,j%4===0?rust:iron,a,x,3.97,R+.51,.075,3.93,.105,.91+rand()*.18,'sr');
         if(j%2===0)at(cylinder,brass,a,x,3.94,R+.36,.16,.105,.16,.93,'r',Math.PI/2);
      }
      at(B,dark,a,0,lintel+.09,R-.926,3.0,.31,.11,.8,'r');
      for(let j=-3;j<=3;j++)at(B,brass,a,j*.24,lintel+.08,R-.989,.11,j%2?.15:.22,.026,1.05,'r');
      // Bronze hinge brackets and gussets actually meet the gate's vertical pier.
      for(const side of [-1,1]){
        at(B,iron,a,side*2.13,2.84,R+.40,.38,2.34,.23,.92,'r');
        for(const y of [1.75,2.83,3.95]){
          at(B,brass,a,side*2.10,y,R+.23,.46,.17,.27,.95,'r');
          at(B,rust,a,side*2.10,y,R+.074,.15,.152,.10,1.05,'r');
        }
      }
      at(B,coals,a,0,1.62,24.49,3.78,.24,.95,.86,'r');
      at(B,lamp,a,0,1.65,24.15,3.48,.034,.16,.8,'r');
   } else if(shed) {
      at(B,wood,a,0,2.05,24.07,4.12,3.08,.24,1.03,'r');
      for(const x of [-1.75,-.88,0,.88,1.75])at(B,iron,a,x,2.57,23.90,.12,3.98,.19,.9,'r');
      at(B,rust,a,0,2.05,22.87,3.71,.28,1.01,.97,'r');
      for(const x of [-.98,.98])at(B,wood,a,x,4.46,22.85,.27,.33,2.19,1.07,'r');
      at(B,wood,a,0,4.60,23.22,4.25,.21,2.09,.90,'r',-.095);
   } else {
      at(B,photographed,a,0,.52,23.8,4.01,1.05,2.05,.78,'r');
      at(B,dark,a,0,1.22,25.3,3.91,2.45,.51,.87,'r');
   }
   if(high||shed) {
     const y=lintel+.56,z=R+1.58;
     at(B,photographed,a,0,y+.032,z,bay+.33,.615,2.18,.89,'r');
     for(const x of [-2.5,2.5]){
       at(B,photographed,a,x,y+1.33,z,1.32,2.34,1.15,.9+rand()*.16,'sr');
       at(B,lime,a,x,y+2.3,z-.05,1.53,.19,1.30,1.12,'r');
     }
     if(high) {
       at(topArch,weatheredArches,a,0,y+2.23,z,1.22,.93,1.06,1.03,'sr');
       at(B,photographed,a,0,y+4.03,z,bay+.18,.49,1.18,.93,'sr');
       at(B,lime,a,0,y+4.32,z,bay+.24,.13,1.52,1.06,'r');
       for(let j=-3;j<=3;j++)if((j+i+3)%4!==0){
         const h=.48+rand()*.56;
         at(B,photographed,a,j*.86,y+4.365+h*.5,z,.74,h,1.03,.89+rand()*.19,'r');
       }
     } else {
       for(let j=-1;j<=1;j++)
        at(B,wood,a,j*1.6,y+1.139,z-.53,.13,2.13,.13,.84,'r');
       at(B,iron,a,0,y+1.59,z-.57,6.2,.086,.076,1.08,'r');
       at(B,lime,a,0,y+2.25,z,bay,.13,1.32,.96,'r');
     }
   } else {
     for(let j=-2;j<=2;j++)if((j+i)%3!==0){
       const h=.46+rand()*.45;
       at(B,photographed,a,j*1.11,lintel+.282+h*.5,R+.79,1.05,h,1.36,.93,'r');
     }
   }
   // Distinct hot foundry pockets, not stage lights. Move-safe placement at radius >19m.
   if(i%2===0||shed&&i%3===0) {
     const x=gate?3.0:0,r=19.16;
     at(B,dark,a,x,.26,r,.98,.52,.87,.83,'sr');
     at(tapered,rust,a,x,.68,r,1.45,.41,1.45,.93,'r');
     at(cylinder,iron,a,x,.91,r,1.16,.12,1.16,1.03,'r');
     at(cylinder,lamp,a,x,.985,r,.80,.051,.80,.91,'r');
     const stepHeight=1.027;
     for(let j=0;j<4;j++)at(chips,j%2?lamp:coals,a,x+(rand()-.5)*.47,stepHeight+rand()*.019,r+(rand()-.5)*.40,.14,.09,.13,.9+rand()*.23,'r');
     if([0,10].includes(i))furnaceLights.push([a,x,1.20,r]);
   }
 }
 // Rubble and slag stay beyond the 18m disc and share a small instanced mesh.
 for(let i=0;i<102;i++){
   const a=rand()*TAU, r=18.82+rand()*1.3,h=.06+rand()*.16,w=.11+.26*rand();
   put(chips,i%4===0?rust:dark,Math.sin(a)*r,h*.6,Math.cos(a)*r,w,h,w*(.7+rand()*.4),a,.76+rand()*.31,'r',rand()*.72,rand()*.68,true);
 }
 let mainTriangles=0,shadowTriangles=0;
 let instances=0;
 for(const {geometry,mat,flags,entries} of bins.values()){
   const m=new T.InstancedMesh(geometry,mat,entries.length);
   m.name='Foundry masonry / fixtures';
   for(let i=0;i<entries.length;i++){
    const [matrix,s]=entries[i];
    m.setMatrixAt(i,matrix);m.setColorAt(i,clr.setRGB(s,s*(.984+i%3*.011),s*(.969+i%4*.012)));
   }
   m.receiveShadow=flags.includes('r');m.castShadow=flags.includes('s');m.computeBoundingSphere();group.add(m);
   const n=(geometry.index?.count??geometry.attributes.position.count)*m.count/3;
   mainTriangles+=n;if(m.castShadow)shadowTriangles+=n;instances+=m.count;
 }
 for(const [a,x,y,r] of furnaceLights){
   const l=new T.PointLight(0xffa060,29,6.1,2);l.position.set(x*Math.cos(a)+r*Math.sin(a),y,r*Math.cos(a)-x*Math.sin(a));group.add(l);
 }
 // Restrained ember drift over the perimeter, no transparent sheets or lights in the play area.
 const sparkGeometry=new T.BufferGeometry(), count=56, sparks=new Float32Array(count*3), phases=[];
 for(let i=0;i<count;i++){
   const a=TAU*(i%10)/10+(rand()-.5)*.071, r=18.9+rand()*.65;
   sparks[i*3]=Math.sin(a)*r;sparks[i*3+1]=.95+rand()*2.05;sparks[i*3+2]=Math.cos(a)*r;
   phases.push(rand()*TAU);
 }
 sparkGeometry.setAttribute('position',new T.Float32BufferAttribute(sparks,3));
 const particles=new T.Points(sparkGeometry,new T.PointsMaterial({color:0xff7e44,size:.038,opacity:.42,transparent:true,depthWrite:false}));
 group.add(particles);
 let frame=0;
 return {radius:18,group,applyBakedFloor,audit:{masonry:'seated arches, raised pilasters, dentil cornices, gate hinge brackets and grounded rubble',bays:COUNT,batchCount:bins.size+1,instances,mainTriangles,shadowTriangles,floorY:0,texture:texAudit,style:'Foundry Court'},update(t){
  if(++frame%4!==0)return;
  const attr=sparkGeometry.attributes.position;
  for(let i=0;i<count;i++){
    const j=i*3;attr.setXYZ(i,sparks[j]+.15*Math.cos(t*.47+phases[i]),sparks[j+1]+.23*Math.sin(t*.7+phases[i]),sparks[j+2]+.13*Math.sin(phases[i]+t*.4));
  }
  attr.needsUpdate=true;
 }};
}
