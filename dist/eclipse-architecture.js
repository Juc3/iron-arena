// Eclipse Crucible: coherent Roman cavea, a monumental furnace portal and damaged iron vaults.
// All coordinates are original fictional scenery. Instanced batches preserve the existing
// isometric cutaway and use the arena's material/texture and fixed-light contracts.
export function addEclipseArchitecture(T, cfg) {
 const {at,B,cylinder,tapered,shaft,chips,arch,materials,rand}=cfg;
 const {dark,photographed,lime,weatheredArches,iron,rust,brass,clay,lamp,coals}=materials;
 const TAU=Math.PI*2,COUNT=20,SEG=TAU/COUNT,PRIMARY=2,R=21.75;
 const widths=r=>2*r*Math.tan(SEG/2);
 const features={bays:COUNT,seatingRows:0,upperArcades:0,lowerArcades:0,ruinedUpperBays:0,sentinelStatues:0,primaryGateSector:PRIMARY,winches:0,counterweights:0,ribs:0,banners:0,braziers:0};
 const furnaceLights=[];
 const tag=(g,n)=>{g.name=n;return g;};
 // Build true tangent-sector prisms: their shared boundary lies on the
 // exact ray at +/- SEG/2 at both radial depths. Merge all eight terraces
 // of each material into one reusable bay geometry, not per-row draw calls.
 const wedgeSource=B.toNonIndexed(),wp=wedgeSource.getAttribute('position'),wu=wedgeSource.getAttribute('uv');
 const wedgeGeo=(name,specs)=>{
   const pos=[],uv=[],parts=[];
   for(const [r,y,h,depth] of specs){
     const start=pos.length/3;
     for(let j=0;j<wp.count;j++){
       const z=r+wp.getZ(j)*depth;
       pos.push(Math.sign(wp.getX(j))*Math.tan(SEG/2)*z,y+wp.getY(j)*h,z-R);
       uv.push(wu.getX(j),wu.getY(j));
     }
     parts.push({start,count:wp.count,r,y,h,depth});
   }
   const g=tag(new T.BufferGeometry(),name);
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   g.userData.eclipseWedges=parts;return g;
 };
 const baseWedge=wedgeGeo('eclipse lower foundation',[[20.27,.30,.60,1.82]]);
 const apronWedge=wedgeGeo('eclipse lower apron',[[21.04,.71,.27,1.34]]);
 const copingWedge=wedgeGeo('eclipse lower coping',[[20.88,.89,.10,1.38]]);
 const lintelWedge=wedgeGeo('eclipse cavea lintel',[[22.05,5.35,.28,2.26]]);
 const seatCapWedge=wedgeGeo('eclipse cavea entry coping',[[21.60,5.52,.13,1.57]]);
 const seatFill=[],seatTops=[],seatLips=[];
 for(let row=0;row<8;row++){
   const front=22.48+row*1.02,h=5.43+row*.45+.28,r=front+.51;
   seatFill.push([r,h*.5,h,1.06]);
   seatTops.push([r,h+.07,.15,1.06]);
   seatLips.push([front+.12,h+.15,.11,.28]);
 }
 const fillWedge=wedgeGeo('eclipse seating structural fill',seatFill);
 const treadWedge=wedgeGeo('eclipse seating treads',seatTops);
 const lipWedge=wedgeGeo('eclipse seating lips',seatLips);
 const outerWallWedge=wedgeGeo('eclipse outer foundation',[[31.08,4.54,9.08,1.26]]);
 const outerCapWedge=wedgeGeo('eclipse outer coping',[[31.08,9.14,.22,1.55]]);
 wedgeSource.dispose();
 const sector=(g,m,a,shade,flags='r')=>at(g,m,a,0,0,R,1,1,1,shade,flags);
 const roundFace=tag(new T.CylinderGeometry(.5,.5,1,14).rotateX(Math.PI/2),'eclipse radial disc');
 const rivet=tag(new T.CylinderGeometry(.5,.5,1,6).rotateX(Math.PI/2),'eclipse small faceted forged stud');
 const body=tag(new T.IcosahedronGeometry(.5,1),'eclipse sculpted volume');
 const helmet=tag(new T.SphereGeometry(.5,12,8),'eclipse crested helm');
 // Direct indexed-strip equivalent of the earlier shape-extrusion arch.
 // The old 12 fitted stones had 744 triangles per bay; two planar angular
 // segments per voussoir preserve the radius and true separated stone edges
 // without tessellating the flat face as many tiny coplanar polygons.
 const efficientArch=(inner,outer,depth,crown,sections)=>{
   const v=[],uv=[],col=[];
   const pt=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
   const tri=(a,b,c,k)=>{for(const p of [a,b,c]){v.push(...p);uv.push(p[0]*.45,p[1]*.45);col.push(k,k*.976,k*.934);}};
   const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
   const f=-depth*.5,b=depth*.5;
   for(let j=0;j<sections;j++){
     const lo=Math.PI*j/sections+.008,hi=Math.PI*(j+1)/sections-.008;
     const k=j===Math.floor(sections/2)?1.18:.86+(j%5)*.047;
     for(let n=0;n<2;n++){
       const u=lo+(hi-lo)*n*.5,w=lo+(hi-lo)*(n+1)*.5;
       quad(pt(inner,u,f),pt(inner,w,f),pt(outer,w,f),pt(outer,u,f),k);
       quad(pt(outer,u,b),pt(outer,w,b),pt(inner,w,b),pt(inner,u,b),k);
       quad(pt(inner,w,f),pt(inner,u,f),pt(inner,u,b),pt(inner,w,b),k*.89);
       quad(pt(outer,u,f),pt(outer,w,f),pt(outer,w,b),pt(outer,u,b),k*.91);
     }
     quad(pt(inner,lo,f),pt(outer,lo,f),pt(outer,lo,b),pt(inner,lo,b),k*.91);
     quad(pt(outer,hi,f),pt(inner,hi,f),pt(inner,hi,b),pt(outer,hi,b),k*.91);
   }
   const r=outer-.067,ff=-depth*.265,bb=depth*.445,k=.81;
   for(let n=0;n<24;n++){
     const u=Math.PI*(1-n/24),w=Math.PI*(1-(n+1)/24);
     const a=[Math.cos(u)*r,Math.sin(u)*r-.02],c=[Math.cos(w)*r,Math.sin(w)*r-.02];
     const af=[...a,ff],cf=[...c,ff],ab=[...a,bb],cb=[...c,bb];
     const aft=[a[0],crown,ff],cft=[c[0],crown,ff],abt=[a[0],crown,bb],cbt=[c[0],crown,bb];
     quad(af,aft,cft,cf,k);quad(ab,cb,cbt,abt,k);
     quad(af,cf,cb,ab,k*.91);quad(aft,abt,cbt,cft,k);
     if(n===0)quad(af,ab,abt,aft,k);if(n===23)quad(cf,cft,cbt,cb,k);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
 };
 const lowerArch=tag(efficientArch(2.04,2.56,1.12,2.66,12),'eclipse lower voussoir');
 const grandArch=tag(efficientArch(2.88,3.57,1.35,3.78,17),'eclipse grand voussoir');
 const upperArch=tag(efficientArch(2.61,3.21,.94,3.29,11),'eclipse upper arch');
 const cageRim=tag(new T.TorusGeometry(.57,.039,5,20).rotateX(Math.PI/2),'eclipse open brazier rim');
 // Upper vault remnants are actual curved steel strips seated in radial wall columns.
 const ribShape=new T.Shape();
 ribShape.moveTo(0,0);ribShape.lineTo(-.52,0);
 ribShape.quadraticCurveTo(-.55,3.35,-2.55,5.23);
 ribShape.quadraticCurveTo(-3.22,5.86,-4.38,6.18);
 ribShape.lineTo(-4.18,6.77);
 ribShape.quadraticCurveTo(-2.70,6.42,-1.99,5.69);
 ribShape.quadraticCurveTo(.03,3.76,0,0);
 ribShape.closePath();
 const rib=tag(new T.ExtrudeGeometry(ribShape,{depth:.44,bevelEnabled:false,curveSegments:8}).translate(0,0,-.22).rotateY(-Math.PI/2),'eclipse damaged vault rib');
 // Shield extrusion and ragged hanging banner. No pole/weapon attached to statues.
 const sf=new T.Shape();
 sf.moveTo(-.5,.5);sf.quadraticCurveTo(0,.61,.5,.5);
 sf.lineTo(.43,-.11);sf.quadraticCurveTo(.28,-.39,0,-.61);
 sf.quadraticCurveTo(-.28,-.39,-.43,-.11);sf.closePath();
 const shield=tag(new T.ExtrudeGeometry(sf,{depth:.12,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.025,curveSegments:5}).translate(0,0,-.06),'eclipse guardian shield');
 const bf=new T.Shape();bf.moveTo(-.5,.5);bf.lineTo(.5,.5);bf.lineTo(.47,-.5);bf.lineTo(.26,-.39);bf.lineTo(.08,-.56);bf.lineTo(-.18,-.45);bf.lineTo(-.38,-.54);bf.lineTo(-.48,-.32);bf.closePath();
 const banner=tag(new T.ExtrudeGeometry(bf,{depth:.04,bevelEnabled:false}),'eclipse tattered banner');
 const beam=(a,x0,y0,x1,y1,r,w,d,mat=iron,shade=1,flags='r')=>at(B,mat,a,(x0+x1)/2,(y0+y1)/2,r,w,Math.hypot(x1-x0,y1-y0),d,shade,flags,0,-Math.atan2(x1-x0,y1-y0));
 const masonry=(a,x,y,z,w,h,d,shade=1,flags='r')=>at(B,photographed,a,x,y,z,w,h,d,shade,flags);
 // Architecture candidate: actual slim tapered ashlar faces with a
 // shared mesh and per-instance tone. Exposed front stands off the continuous
 // dark structural backing; gaps are true recessed joints, not black painted lines.
 const coursesStone=(()=>{
   const vertices=[],uv=[];
   const layer=(h,z)=>[[-h,-h,z],[h,-h,z],[h,h,z],[-h,h,z]];
   const F=layer(.463,-.5),K=layer(.5,.5);
   const tri=(a,b,c)=>{for(const v of [a,b,c]){vertices.push(...v);uv.push(v[0]+.5,v[1]+.5);}};
   // Front normal is -Z; rear +Z; the four sloping bevel surfaces are visible
   // from real camera and face local lamp highlights independently.
   tri(F[0],F[2],F[1]);tri(F[0],F[3],F[2]);tri(K[0],K[1],K[2]);tri(K[0],K[2],K[3]);
   for(let j=0;j<4;j++){
     const next=(j+1)%4;
     for(const [a,b] of [[F,K]]){
       tri(a[j],a[next],b[next]);tri(a[j],b[next],b[j]);
     }
   }
   const g=tag(new T.BufferGeometry(),'eclipse chamfered ashlar course');
   g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   return g;
 })();
 function localNoise(a,row,k){
   let v=Math.imul((a+1)*131+row*63+k*19,0x9e3779b9);v=Math.imul(v^(v>>>13),0x85ebca6b);return ((v^(v>>>16))>>>0)/4294967295;
 }
 // Subdivide masonry as real staggered blocks with approximately 55 mm deep
 // mortar reveals. No random changes enter gameplay or alter the older rubble.
 function tileCourse(index,a,x0,x1,y0,y1,r,depth,row,seed=0,m=photographed,wanted=1.48){
   const span=x1-x0;if(span<.16||y1-y0<.20)return;
   const cuts=[x0];let x=x0,k=0;
   while(x<x1-.26){
     let w=(k===0&&row%2===1?wanted*.58:wanted)*(.84+localNoise(index,row,k+seed)*.29);
     if(x1-(x+w)<.38)w=x1-x;
     x=Math.min(x+w,x1);cuts.push(x);k++;
   }
   if(cuts.at(-1)<x1-.01)cuts[cuts.length-1]=x1;
   for(let k=0;k<cuts.length-1;k++){
     const lo=cuts[k],hi=cuts[k+1],width=hi-lo;
     if(width<.12)continue;
     const light=localNoise(index,row,k+seed+16);
     const mat=m;
     const gap=Math.min(.058,width*.12);
     at(coursesStone,mat,a,(lo+hi)*.5,(y0+y1)*.5,r,width-gap,y1-y0-.051,depth,.73+light*.28,'r');
   }
 }
 function intervalPair(width,opening){return opening>=width/2-.06?[]:[[-width/2,-opening],[opening,width/2]];}
 // Under-arch stonework is load-bearing continuous backing plus front veneer.
 // Use the *outer* radius as the clear boundary so the existing voussoirs read
 // proud and do not disappear into a sheet of texture.
 function faceBond(index,a,width,lo,hi,r,archY,archR,bottomHole,depth=.27,course=.57){
   const rows=Math.ceil((hi-lo)/course),step=(hi-lo)/rows;
   for(let row=0;row<rows;row++){
     const y0=lo+row*step,y1=y0+step;
     const dy=Math.max(0,y0-archY);
     const opening=y0<archY?bottomHole:Math.sqrt(Math.max(0,archR*archR-dy*dy));
     const spans=opening<.06?[[-width/2,width/2]]:intervalPair(width,opening+.035);
     for(const [x0,x1] of spans)tileCourse(index,a,x0,x1,y0,y1,r,depth,row,3,photographed);
   }
 }
 function upperWall(index,a,complete){
   const outer=31.08,width=widths(outer+.4)+.06,baseY=9.23,spring=12.62;
   const archR=3.76,course=.61;
   const crestLeft=complete?16.13:13.30+localNoise(index,5,3)*1.50;
   const crestRight=complete?16.13:12.25+localNoise(index,7,4)*3.05;
   const rows=Math.ceil((Math.max(crestLeft,crestRight)-baseY)/course);
   // This is the massive masonry elevation hidden behind the existing slim
   // arch and seam columns. A continuous row meets every tangent buttress.
   // Ruins remain asymmetric. They step outwards towards a real support.
   for(let row=0;row<rows;row++){
     const y0=baseY+row*course;
     const dy=Math.max(0,y0-spring);
     let hole=y0<spring?2.83:Math.sqrt(Math.max(0,archR*archR-dy*dy));
     if(!complete)hole=2.77+Math.max(0,y0-11.83)*.48;
     const spans=hole<.07?[[-width/2,width/2]]:intervalPair(width,hole+.08);
     for(const [x0,x1] of spans){
       const top=complete?16.13:x1<=0?crestLeft:crestRight;
       const y1=Math.min(y0+course,top);
       if(y1-y0<.18)continue;
       // Shadow-casting backing is continuous and lies ~170 mm behind ashlar.
       at(B,dark,a,(x0+x1)*.5,(y0+y1)*.5,outer+.47,x1-x0+.01,y1-y0+.008,1.60,.76,'sr');
       tileCourse(index,a,x0,x1,y0,y1,outer-.37,.46,row,20,photographed,1.42);
     }
   }
   // Broad vertical seam pilasters at sector boundaries supply a visual load
   // path from the upper walls down into the existing continuous cavea.
   const seamA=a+SEG/2,top=complete?15.99:13.46+localNoise(index,8,1)*1.43;
   at(B,dark,seamA,0,9.49,outer-.30,1.42,.55,1.98,.72,'sr');
   // Full-depth bonded seam pier closes the radial difference between
   // neighbouring tangent course ends, including the exterior elevation.
   at(B,dark,seamA,0,(9.24+top)*.5,outer+.46,1.02,top-9.24,2.0,.73,'sr');
   for(let y=9.76,row=0;y<top-.015;y+=.73,row++){
     const h=Math.min(.75,top-y);
     at(coursesStone,photographed,seamA,0,y+h*.5,outer-.44,1.07,h,1.75,.80+localNoise(index,row,11)*.15,'r');
   }
   at(B,lime,seamA,0,top+.05,outer-.44,1.31,.16,1.94,.86);
   for(const y of [10.04,14.52])if(y<top-.2){
     at(B,iron,seamA,0,y,outer-1.29,1.13,.18,.19,.83);
     for(const x of [-.42,.42])at(rivet,brass,seamA,x,y,outer-1.41,.13,.13,.07,.88);
   }
 }
 function lowerButtress(i,a){
   const seam=a+SEG/2,zc=20.54;
   at(B,dark,seam,0,1.02,zc,1.52,.29,1.20,.73,'sr');
   at(B,photographed,seam,0,1.29,zc+.04,1.23,.31,1.23,.85,'sr');
   // One structural shaft with veneer and real cornice at the load-bearing lintel.
   at(B,dark,seam,0,3.10,zc+.11,1.02,3.42,1.19,.75,'sr');
   for(let j=0;j<6;j++)
     at(coursesStone,photographed,seam,0,1.44+(j+.5)*.56,zc-.44,1.00,.52,.32,.79+localNoise(i,j,13)*.17,'r');
   at(B,iron,seam,0,3.10,zc-.67,.21,3.37,.12,.76);
   for(const y of [1.58,3.17,4.79])
     at(rivet,brass,seam,0,y,zc-.75,.178,.178,.08,.83);
   at(B,dark,seam,0,4.97,zc+.19,1.31,.31,1.51,.83,'sr');
   at(B,lime,seam,0,5.19,zc+.32,1.46,.15,1.64,.88);
 }
 // A compact radial trim mesh without a spandrel panel. It has three concentric
 // bevel surfaces, continuous inner backing and independent UV coordinates.
 const ringTrim=(inner,outer,depth,sections=20)=>{
   const v=[],uv=[];
   const pt=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
   const tri=(a,b,c)=>{for(const p of [a,b,c]){v.push(...p);uv.push(p[0]*.35,p[1]*.35);}};
   const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
   const mid=(inner+outer)/2;
   for(let n=0;n<sections;n++){
     const lo=n*Math.PI/sections,hi=(n+1)*Math.PI/sections;
     // Slight bevel on two front edges; no overlaid solid rectangle in aperture.
     quad(pt(inner,lo,-depth*.17),pt(inner,hi,-depth*.17),pt(mid,hi,-depth*.5),pt(mid,lo,-depth*.5));
     quad(pt(mid,lo,-depth*.5),pt(mid,hi,-depth*.5),pt(outer,hi,-depth*.17),pt(outer,lo,-depth*.17));
     quad(pt(inner,hi,-depth*.17),pt(inner,lo,-depth*.17),pt(inner,lo,depth*.5),pt(inner,hi,depth*.5));
     quad(pt(outer,lo,-depth*.17),pt(outer,hi,-depth*.17),pt(outer,hi,depth*.5),pt(outer,lo,depth*.5));
     quad(pt(outer,lo,depth*.5),pt(outer,hi,depth*.5),pt(inner,hi,depth*.5),pt(inner,lo,depth*.5));
   }
   const g=tag(new T.BufferGeometry(),'eclipse layered portal archivolt');
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
 };
 const outerArchivolt=ringTrim(3.55,3.91,.43,24);
 const innerArchivolt=ringTrim(2.89,3.04,.29,22);
 const tunnelArchivolt=ringTrim(2.71,3.08,.46,20);

 const pier=(a,x,r,y0,y1,w,d,course=.69)=>{
   const h=y1-y0,n=Math.ceil(h/course);
   for(let j=0;j<n;j++){
     const ht=h/n;
     masonry(a,x,y0+(j+.5)*ht,r,w,ht+.009,d,.82+rand()*.22,'sr');
   }
 };
 function laurel(a,x,y,r,scale=1,flags='r'){
   // Small faceted relief leaves, arranged along two connected branches.
   for(const side of [-1,1]){
     let px=x+side*.035*scale,py=y-.41*scale;
     for(let n=0;n<6;n++){
       const t=(n+1)/6,q=(.055+.30*Math.sin(t*Math.PI*.71))*scale;
       const nx=x+side*q,ny=y+(-.40+t*.75)*scale;
       beam(a,px,py,nx,ny,r,.023*scale,.04*scale,brass,.78,flags);
       at(body,brass,a,nx+side*.062*scale,ny+.022*scale,r-.025,.13*scale,.25*scale,.055*scale,.87,flags,0,-side*(.40+.35*t));
       px=nx;py=ny;
     }
   }
 }
 function furnaceGrille(a,r,y0,span,archY,archR,deep=1.80){
   // Coals sit behind actual window bars; they are not glowing gameplay cues.
   at(B,coals,a,0,y0+1.25,r+deep,span,2.50,.14,.70);
   const count=Math.round(span/.28);
   for(let j=0;j<=count;j++){
     const x=(j-count/2)*span/count,top=archY+Math.sqrt(Math.max(0,archR*archR-x*x))-.05;
     at(B,j%4===0?rust:iron,a,x,(top+y0)/2,r+.53,.075,top-y0,.12,.80+rand()*.28,'sr');
     if(j%2===0)at(rivet,brass,a,x,y0+1.02,r+.464,.16,.16,.055,.82);
   }
   for(const y of [y0+.2,y0+1.02,archY-.13])at(B,iron,a,0,y,r+.53,span+.1,.115,.20,.83);
   at(B,lamp,a,0,y0+.12,r+deep-.16,span*.85,.17,.9,1);
 }
 function guardian(a,x,r){
   // A single connected statue composition: foundation, armored legs, sculpted
   // cuirass and collar, hinged-looking hands resting on one lowered shield.
   const f=(g,m,dx,y,dz,w,h,d,shade=1,pitch=0,roll=0,flags='r')=>at(g,m,a,x+dx,y,r+dz,w,h,d,shade,flags,pitch,roll);
   f(B,dark,0,.20,0,1.78,.40,1.82,.88,0,0,'sr');
   f(B,photographed,0,.74,0,1.45,.72,1.50,.93,0,0,'sr');
   f(B,lime,0,1.14,0,1.63,.15,1.65,1.08,0,0,'sr');
   f(B,iron,0,1.27,0,1.31,.15,1.22,.91);
   for(const side of [-1,1]){
     f(B,iron,side*.30,1.43,-.11,.43,.20,.75,1.05);
     f(shaft,iron,side*.30,1.95,0,.46,.93,.50,1.08,0,0,'sr');
     f(body,brass,side*.30,2.40,-.18,.46,.47,.22,.94);
     f(shaft,iron,side*.30,2.69,0,.57,.79,.59,1.11,0,-side*.045,'sr');
   }
   f(body,iron,0,3.03,0,1.20,.62,.70,1.04,0,0,'sr');
   f(body,iron,0,3.70,0,1.41,1.32,.87,1.13,0,0,'sr');
   f(body,brass,0,3.77,-.28,1.06,.84,.40,1.09);
   f(B,dark,0,3.22,-.30,1.03,.17,.14,.84);
   for(let j=-2;j<=2;j++)f(B,brass,j*.198,3.20,-.41,.13,.18,.08,.89);
   for(const side of [-1,1]){
     f(body,brass,side*.81,4.02,0,.72,.47,.76,1.13,0,-side*.18,'sr');
     f(shaft,iron,side*.78,3.66,-.01,.35,.71,.40,1.08,0,-side*.15);
     f(body,iron,side*.73,3.31,-.12,.36,.33,.36,.98);
     f(body,brass,side*.56,3.18,-.40,.35,.26,.65,1.07,0,-side*.43);
     f(B,iron,side*.42,3.11,-.65,.25,.23,.29,.97);
     // Rear cape panels are tucked behind neck and cuirass and fall to plinth.
     f(B,clay,side*.4,3.09,.37,.57,2.08,.11,.47,0,side*.07);
   }
   f(cylinder,iron,0,4.31,0,.65,.21,.66,.93);
   f(helmet,iron,0,4.62,-.01,.73,.87,.76,1.17,0,0,'sr');
   f(B,brass,0,4.69,-.33,.57,.15,.10,1.19);
   f(B,dark,0,4.56,-.383,.50,.10,.07,.62);
   f(B,iron,0,4.45,-.30,.34,.23,.19,.92);
   f(body,brass,0,5.03,.04,.38,.55,.74,1.09);
   f(shield,brass,0,2.57,-.62,1.32,1.77,1,.83,0,0,'sr');
   f(shield,dark,0,2.57,-.708,1.17,1.57,.55,.97);
   laurel(a,x,2.66,r-.76,.76);
   features.sentinelStatues++;
 }
 for(let i=0;i<COUNT;i++){
   const a=i*SEG,primary=i===PRIMARY,bay=widths(R),minorGate=i%5===PRIMARY;
   // Foundations reach the ground. A continuous stepped base links the bowl to
   // the fight floor without any protrusions in the 18 m movement disc.
   sector(baseWedge,dark,a,.75,'sr');
   sector(apronWedge,photographed,a,.92);
   sector(copingWedge,lime,a,.94);
   // The two neighboring portal piers leave a narrow joint at a tangent
   // boundary. A load-bearing masonry seam pier fills that joint from
   // foundation to lintel rather than showing a dark see-through crack.
   at(B,photographed,a+SEG/2,0,3.065,22.07,.78,4.29,2.22,.82,'sr');
   lowerButtress(i,a);
   if(!primary){
     // Every chamber has pier courses, masonry arch, bonded lintel and recessed depth.
     for(const side of [-1,1]){
       const x=side*2.61;
       pier(a,x,R,.92,2.81,1.20,1.55);
       // Continuous shaft behind the contact veneer fills the outer arch
       // shoulder and bonds it to the adjacent tangent seam pier.
       at(B,dark,a,side*2.80,3.065,R,1.25,4.29,1.55,.73,'sr');
       at(B,dark,a,x,1.055,R-.45,1.43,.27,1.50,.82);
       at(B,lime,a,x,2.75,R-.11,1.43,.22,1.62,1.06);
       // Metallic reinforcement strips and recessed rectangular bolts seated against a stone face.
       at(B,iron,a,x,1.84,R-.80,.23,1.69,.13,.92);
       for(const y of [1.18,1.88,2.49])at(rivet,brass,a,x,y,R-.887,.19,.19,.10,.92);
     }
     at(lowerArch,weatheredArches,a,0,2.80,R,1,1,1,.87,'sr');
     // Raised stone masonry around each opening, leaving the voussoir crown
     // entirely legible. Real bevels and recessed dark mortar survive distance.
     faceBond(i,a,bay,.98,5.21,R-.58,2.80,2.60,2.02,.60,.62);
     features.lowerArcades++;
     if(minorGate||i%3===0)furnaceGrille(a,R,.91,3.75,2.8,2.04);
     else {
       at(B,dark,a,0,2.45,R+1.86,4.09,3.08,.46,.56);
       at(B,iron,a,0,1.04,R+.56,3.91,.23,.94,.73);
       for(const x of [-1.68,1.68])at(B,iron,a,x,2.37,R+.63,.14,2.63,.32,.76);
     }
   }
   const y0=5.43;
   // Capping beam and first seat foundation meet the arch behind the face.
   // The central gate replaces the cavea in its own sector rather than hiding it behind a wall.
   if(!primary){
     sector(lintelWedge,dark,a,.89,'sr');
     sector(seatCapWedge,lime,a,.99);
     // Structural radial fills form a genuine stepped cavea, not floating thin plates.
     sector(fillWedge,dark,a,.79+rand()*.10);
     sector(treadWedge,photographed,a,.98+rand()*.10);
     sector(lipWedge,lime,a,1.03);
     for(let row=0;row<8;row++){
       const front=22.48+row*1.02, h=y0+row*.45+.28, r=front+.51, w=widths(r);
       // Seat dividers as modest recessed darker vertical strips, all flush to terrace.
       for(const x of [-w*.25,w*.25])at(B,dark,a,x,h+.151,r,.055,.012,.97,.77);
       // Distinct raised seat slabs, separated by joints rather than a
       // single smooth ring. Existing wedge fill remains structurally continuous.
       const slabs=Math.ceil(w/2.05),pitch=w/slabs;
       for(let k=0;k<slabs;k++){
         const sx=(k+.5)*pitch-w/2;
         at(B,photographed,a,sx,h+.132,r,pitch-.075,.072,.98,.79+localNoise(i,row,k+60)*.25,'r');
       }
       features.seatingRows++;
     }
     // The stair aisle runs from the first seats to the gallery using half-height risers.
     if(i%3===0){
       for(let j=0;j<16;j++){
         const front=22.49+j*.51,h=y0+.12+j*.225;
         at(B,photographed,a,0,h+.24,front+.255,1.07,.57,.54,.98);
         at(B,lime,a,0,h+.53,front+.05,1.12,.075,.15,1.06);
       }
     }
   }
   // Back ring, supported on the outermost seat/solid pier course. Alternating
   // complete and ruined arch silhouettes open the sky rather than roof the court.
   const outer=31.08,upperBase=9.03,w=widths(outer);
   if(!primary){
     sector(outerWallWedge,dark,a,.83);
     sector(outerCapWedge,lime,a,.97);
     const complete=![0,5,6,10,14,15,19].includes(i);
     upperWall(i,a,complete);
     const sx=3.34;
     for(const side of [-1,1]){
       const h=complete?3.42:(side===1&&i%2===0?2.10:3.42);
       pier(a,side*sx,outer,9.22,9.22+h,1.72,1.52,.72);
       at(B,iron,a,side*sx,9.22+h/2,outer-.88,.32,h,.19,1.06);
       for(let n=0;n<4;n++)if(9.55+n*.8<9.22+h)at(rivet,brass,a,side*sx,9.55+n*.8,outer-.995,.21,.21,.07,.88);
       if(h>3){at(B,lime,a,side*sx,12.60,outer,1.96,.23,1.73,1.07);}
     }
     if(complete){
       at(upperArch,weatheredArches,a,0,12.59,outer,1.17,1.06,1.18,.87,'sr');
       at(B,dark,a,0,16.12,outer,w+.04,.35,1.43,.91,'sr');
       at(B,lime,a,0,16.37,outer,w+.02,.16,1.69,1.02);
       features.upperArcades++;
     }else{
       // Broken springers follow the intact pier; no unsupported arch/crown fragment.
       for(const side of [-1,1])if(!(side===1&&i%2===0))
         for(let j=0;j<3;j++){
           const dx=side*(3.34-j*.26);
           at(B,photographed,a,dx,12.80+j*.40,outer,1.36-j*.13,.49,1.46,.83+rand()*.21,'sr',0,side*(j*.15));
         }
       features.ruinedUpperBays++;
     }
     if([0,4,8,13,17].includes(i)){
       // Iron rib feet penetrate the gallery cap and follow the radial vault.
       at(rib,iron,a,0,9.08,outer,.83,1,1,.94,'sr');
       at(B,iron,a,0,9.69,outer,1.16,1.22,1.16,.91);
       for(let j=0;j<4;j++)at(rivet,brass,a,0,9.45+j*.34,outer-.64,.19,.19,.075,1);
       features.ribs++;
     }
     if([1,5,9,13,16].includes(i)){
       // Banner top wraps a supported lintel rod; jagged lower edge is intentional.
       const z=21.87;
       at(B,iron,a,0,5.64,z,1.85,.12,.18,.91);
       at(banner,clay,a,0,4.16,z-.105,1.45,2.93,1,.48);
       laurel(a,0,4.34,z-.145,.71);
       features.banners++;
     }
   }
   // Perimeter braziers retain the two exact original real light locations.
   if(!primary&&(i%2===0||[3,12].includes(i))){
     const x=i%5===0?3.0:0,r=19.16;
     at(B,dark,a,x,.26,r,.98,.52,.87,.83,'sr');
     at(tapered,rust,a,x,.68,r,1.45,.41,1.45,.93);
     at(cylinder,iron,a,x,.91,r,1.16,.12,1.16,1.03);
     at(cylinder,lamp,a,x,.985,r,.80,.051,.80,.91);
     for(let j=0;j<8;j++){
       const ph=TAU*j/8;
       at(B,iron,a,x+.52*Math.cos(ph),1.13,r+.52*Math.sin(ph),.065,.32,.065,.94);
     }
     at(cageRim,iron,a,x,1.28,r,1,1,1,1.02);
     // Fires protrude above the ring but remain confined to the real brazier.
     for(let k=0;k<3;k++)at(chips,lamp,a,x+(k-1)*.14,1.34+(k===1?.22:0),r,.13,.23+(k===1?.16:0),.13,1.02,'r',.12,-.18+k*.17);
     for(let j=0;j<4;j++)at(chips,j%2?lamp:coals,a,x+(rand()-.5)*.45,1.04+rand()*.02,r+(rand()-.5)*.38,.13,.09,.13,.92);
     if([0,10].includes(i))furnaceLights.push([a,x,1.20,r]);
     features.braziers++;
   }
 }
 // Primary furnace portal and its paired ceremonial guardians, like the approved art.
 // The gate is angled along the default visible diagonal and occupies a single main sector;
 // the neighboring arcade bases support the statues and decorative lifting equipment.
 {
   const a=PRIMARY*SEG,rz=22.27,base=.89,archY=4.68;
   for(const side of [-1,1]){
     const x=side*3.18;
     pier(a,x,rz,base,archY,1.18,2.22,.66);
     at(B,dark,a,x,1.15,rz-.36,1.69,.53,2.42,.92,'sr');
     at(B,lime,a,x,archY-.09,rz,1.57,.26,2.42,1.07,'sr');
   }
   at(grandArch,weatheredArches,a,0,archY,rz,1,1,1,1.02,'sr');
   // A deep tunnel, not a bright flat square behind the grate. Three
   // archivolts diminish into a recessed chamber on physically supported walls.
   furnaceGrille(a,rz,base,5.65,archY,2.88,5.45);
   for(const side of [-1,1]){
     at(B,dark,a,side*3.16,2.82,rz+2.80,.78,3.88,5.25,.52,'sr');
     for(let row=0;row<6;row++)for(let j=0;j<4;j++){
       const z=rz+1.03+j*1.16;
       // Sidewall ashlar relief rotated 90 degrees to face tunnel axis.
       const angle=a+side*Math.PI/2,xx=side*2.72,wx=xx*Math.cos(a)+z*Math.sin(a),wz=z*Math.cos(a)-xx*Math.sin(a);
       // Inverse orientation transform: along wall tangential coordinate and
       // its normal so the same bevel faces inward. Backing carries all stones.
       const lx=wx*Math.cos(angle)-wz*Math.sin(angle),lz=wx*Math.sin(angle)+wz*Math.cos(angle);
       at(coursesStone,dark,angle,lx,1.02+(row+.5)*.57,lz,1.09,.51,.30,.68+localNoise(PRIMARY,row,j+9)*.23,'r');
     }
   }
   for(const d of [1.18,2.91,4.64])at(tunnelArchivolt,iron,a,0,archY,rz+d,1,1,1,.73,'r');
   at(outerArchivolt,photographed,a,0,archY,rz-.76,1,1,1,.94,'sr');
   at(innerArchivolt,iron,a,0,archY,rz-.69,1,1,1,.79,'r');
   for(const side of [-1,1]){
     at(B,iron,a,side*2.99,2.80,rz-.67,.13,3.76,.30,.83);
     at(B,dark,a,side*3.83,2.88,rz+.21,1.09,3.94,1.89,.72,'sr');
   }
   // Back chamber floor and roof supported by tunnel walls; deeper silhouette
   // against ember light while the grate keeps the same mechanics.
   at(B,dark,a,0,.84,rz+2.83,6.15,.11,5.25,.61,'r');
   at(B,dark,a,0,7.82,rz+2.78,6.90,.35,5.42,.56,'sr');
   for(let n=0;n<6;n++){
     const x=(n-2.5)*.64;
     at(chips,lamp,a,x,1.28+(n%3)*.21,rz+5.04,.28,.52+.15*(n%3),.28,.92,'r',.15,.10*(n-2.5));
   }
   at(B,dark,a,0,8.41,rz,7.55,.30,1.93,.94,'sr');
   at(B,lime,a,0,8.63,rz,7.69,.15,2.08,1.08);
   // Crown and backed decorative radial truss plate.
   at(B,photographed,a,0,9.83,rz+.12,7.10,2.26,1.58,.89,'sr');
   at(B,iron,a,0,9.84,rz-.73,2.0,1.94,.18,.86);
   laurel(a,0,9.84,rz-.86,1.75);
   // The entrance should be the focal monument. Lift the crown and build
   // thick broken gatehouse cheeks with stacked actual stone rather than
   // another floating plate. Existing central crest remains unobscured.
   for(const side of [-1,1]){
     const x=side*3.22;
     at(B,dark,a,x,10.65,rz+.36,1.85,6.6,2.26,.74,'sr');
     for(let j=0;j<8;j++){
       const lo=7.55+j*.75,hi=lo+.72;
       tileCourse(PRIMARY,a,x-1.02,x+1.02,lo,hi,rz-.87,.41,j,11,photographed,1.04);
     }
     at(B,iron,a,x,11.95,rz-1.06,.30,4.14,.15,.81);
     for(const y of [10.39,11.25,12.11,12.96,13.82])at(rivet,brass,a,x,y,rz-1.17,.20,.20,.08,.91);
     at(B,dark,a,x,14.10,rz+.18,2.04,.32,2.29,.83,'sr');
     at(B,lime,a,x,14.29,rz+.18,2.18,.18,2.44,.90);
     for(let j=0;j<2;j++){
       const bx=x+(j-.5)*.92,h=.45+localNoise(PRIMARY,j,side===1?31:32)*.76;
       at(coursesStone,photographed,a,bx,14.38+h*.5,rz+.14,.93,h,1.58,.72+localNoise(PRIMARY,j,71)*.17,'sr');
     }
   }
   const crestBack=rz+.53;
   for(let row=0;row<4;row++){
     const lo=11.00+row*.68,hi=lo+.66,width=4.98-row*.39;
     at(B,dark,a,0,(lo+hi)*.5,crestBack,width,hi-lo+.03,1.76,.75,'sr');
     tileCourse(PRIMARY,a,-width/2,width/2,lo,hi,crestBack-.77,.34,row,45,photographed,1.2);
   }
   at(B,lime,a,0,13.76,crestBack,4.12,.14,1.96,.87);
   // Central high broken gatehouse caps: grounded side parapets, interrupted central crown.
   for(let j=-3;j<=3;j++){
     const height=[.89,.58,.81,.31,.62,1.02,.74][j+3];
     at(B,photographed,a,j*.99,10.96+height/2,rz+.18,.98,height,1.36,.86+rand()*.18,'sr');
   }
   for(const side of [-1,1]){
     const x=side*3.64,z=rz-.77;
     // Riveted tower rails, lower drum, bracket and overhead pulley.
     at(B,dark,a,x,.45,z,1.54,.90,1.62,.83,'sr');
     at(B,iron,a,x,5.69,z+.42,.64,9.62,.72,.92,'sr');
     for(const dx of [-.26,.26])at(B,brass,a,x+dx,5.7,z+.018,.072,9.38,.12,.88);
     for(const y of [1.25,3.02,5.22,7.47,9.06,10.46]){
       at(B,iron,a,x,y,z-.02,.93,.19,.30,.98);
       for(const dx of [-.30,.30])at(rivet,brass,a,x+dx,y,z-.196,.165,.165,.085,.98);
     }
     const pulleyY=9.05,weightY=4.72,drumY=2.04;
     at(roundFace,iron,a,x,pulleyY,z-.45,1.02,1.02,.30,.98,'sr');
     at(roundFace,brass,a,x,pulleyY,z-.648,.76,.76,.11,1.05);
     at(roundFace,iron,a,x,pulleyY,z-.73,.44,.44,.17,.95);
     at(rivet,brass,a,x,pulleyY,z-.83,.18,.18,.12,1.05);
     for(const dx of [-.28,.28])at(B,iron,a,x+dx,(pulleyY+weightY+.63)/2-.012,z-.56,.062,pulleyY-weightY-.59,.069,1.12);
     at(cylinder,iron,a,x,weightY,z-.56,1.07,1.26,1.04,.98,'sr');
     for(const dy of [-.48,0,.48])at(cylinder,brass,a,x,weightY+dy,z-.56,1.10,.10,1.06,.89);
     at(B,iron,a,x,3.21,z-.56,.078,1.80,.083,.90);
     at(roundFace,iron,a,x,drumY,z-.56,1.54,1.54,.75,.95,'sr');
     at(roundFace,brass,a,x,drumY,z-1.00,1.22,1.22,.11,.99);
     at(roundFace,iron,a,x,drumY,z-1.10,.77,.77,.11,.94);
     for(let j=0;j<6;j++){
       const ph=TAU*j/6;
       at(rivet,brass,a,x+Math.cos(ph)*.48,drumY+Math.sin(ph)*.48,z-1.08,.17,.17,.07,.92);
     }
     // Decorative diagonal stays actually connect the tower to the gate/crown.
     beam(a,side*.83,9.08,x,7.37,rz-.91,.26,.34,iron,1.07,'sr');
     beam(a,side*2.91,6.22,x,7.37,rz-.94,.19,.24,brass,.97);
     features.winches++;features.counterweights++;
     guardian(a,side*5.35,20.70);
   }
 }
 return {furnaceLights,features};
}
