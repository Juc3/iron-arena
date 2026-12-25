/** AURELIAN-04: original articulated industrial training chassis. Unit: metre. */
export function makeRobot(T) {
  const group = new T.Group(); group.name = 'Aurelian-04 chassis';
  const mat = (color, metalness, roughness, emissive = 0, emissiveIntensity = 0) =>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
  const M={
    shell:mat(0x607e99,.29,.53), edge:mat(0xc4d8e5,.54,.41),
    ivory:mat(0xe4e2d7,.16,.51), metal:mat(0x61798c,.49,.43),
    dark:mat(0x2a3542,.26,.56), seal:mat(0x131a22,.12,.70),
    ox:mat(0x782c38,.24,.50), bruise:mat(0x9a583b,.37,.52),
    blue:mat(0x75fff3,.15,.29,0x43e9ff,1.75), dim:mat(0x2da9b6,.22,.46,0x1bb3c8,.61)
  };
  // Build a module from geometry in local space and combine pieces per material.
  // Limb joints remain independent; gears, ribs, shell, and vents do not need separate draw calls.
  const profile={shell:'shell',ivory:'shell',ox:'shell',bruise:'metal',edge:'metal',metal:'metal',dark:'dark',seal:'dark',blue:'blue',dim:'dim'};
  const palette=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,m.color.clone()]));
  for(const key of new Set(Object.values(profile))){
    M[key].color.set(0xffffff);M[key].vertexColors=true;
  }
  // Tiny deterministic anisotropic-looking grain, on roughness only: steel remains cool
  // and matte at a distance without baking dark stripes into its base colour.
  const pixels=new Uint8Array(48*16*4);
  for(let y=0;y<16;y++)for(let x=0;x<48;x++){
    const i=(y*48+x)*4,g=Math.round(218+30*Math.sin(y*1.96)+6*Math.sin(x*.55+y));
    pixels[i]=pixels[i+1]=pixels[i+2]=Math.min(255,g);pixels[i+3]=255;
  }
  const grain=new T.DataTexture(pixels,48,16);
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;M.metal.roughnessMap=grain;
  const pending=new Map(), v=new T.Vector3(), n=new T.Vector3(), norm=new T.Matrix3();
  const obj = new T.Object3D();
  function part(p,g,k,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
    const q=g.index?g.toNonIndexed():g;
    let pm=pending.get(p); if(!pm) pending.set(p,pm=new Map());
    const key=profile[k],c=palette[k];
    let batch=pm.get(key);if(!batch)pm.set(key,batch={pos:[],nor:[],col:[],uv:[]});
    const pa=q.attributes.position,na=q.attributes.normal,uv=q.attributes.uv;
    norm.getNormalMatrix(obj.matrix);
    for(let i=0;i<pa.count;i++){
      v.fromBufferAttribute(pa,i).applyMatrix4(obj.matrix);
      n.fromBufferAttribute(na,i).applyMatrix3(norm).normalize();
      batch.pos.push(v.x,v.y,v.z); batch.nor.push(n.x,n.y,n.z);batch.col.push(c.r,c.g,c.b);batch.uv.push(uv?.getX(i)??0,uv?.getY(i)??0);
    }
    if(q!==g)q.dispose();g.dispose();
  }
  const box=(p,k,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(p,new T.BoxGeometry(w,h,d),k,x,y,z,rx,ry,rz);
  function plate(p,k,x,y,z,w,h,d,s=.035,top=1,rx=0,ry=0,rz=0){
    let a=w/2,b=h/2,c=Math.min(s,a*.43,b*.43);
    const S=new T.Shape();
    const pts=[[-a+c,-b],[a-c,-b],[a,-b+c],[a*top,b-c],[a*top-c,b],[-a*top+c,b],[-a*top,b-c],[-a,-b+c]];
    pts.forEach(([px,py],i)=>S[i?'lineTo':'moveTo'](px,py));
    S.closePath();
    const thickness=Math.min(c*.18,d*.15);
    const g=new T.ExtrudeGeometry(S,{depth:d-thickness*2,bevelEnabled:true,bevelSegments:1,bevelSize:thickness,bevelThickness:thickness,curveSegments:1,steps:1});
    g.translate(0,0,-d/2+thickness);
    part(p,g,k,x,y,z,rx,ry,rz);
  }
  // Beveled irregular shells: readable faces, sidewalls, and positive space between plates.
  function armor(p,k,outline,x,y,z,d,b=.012,rx=0,ry=0,rz=0){
    const S=new T.Shape();
    outline.forEach(([a,c],i)=>S[i?'lineTo':'moveTo'](a,c));S.closePath();
    b=Math.min(b,d*.32);
    const g=new T.ExtrudeGeometry(S,{depth:d-2*b,bevelEnabled:true,bevelSegments:1,bevelThickness:b,bevelSize:b,steps:1,curveSegments:1});
    g.translate(0,0,-d*.5+b);part(p,g,k,x,y,z,rx,ry,rz);
  }
  // Closed sculpted carapace: outline spline, rolled lip, stacked bevels,
  // soft faceted crown, and closed back. All widths/depths are physical geometry.
  function sculpt(p,k,points,x,y,z,d,facing=1,o={}){
    let outline=points.slice();
    let area=0;
    for(let i=0;i<outline.length;i++){
      const [a,b]=outline[i],[c,e]=outline[(i+1)%outline.length];area+=a*e-c*b;
    }
    if(area<0)outline.reverse();
    const center=o.center??[outline.reduce((n,q)=>n+q[0],0)/outline.length,outline.reduce((n,q)=>n+q[1],0)/outline.length];
    const profile=o.profile??[[1,-.45],[1,-.13],[.93,.10],[.78,.36],[.48,.51],[.15,.56]];
    const curve=new T.CatmullRomCurve3(outline.map(([u,v])=>new T.Vector3(u,v,0)),true,'centripetal');
    const slices=Math.max(12,Math.round((o.slices??20)*.79));
    const P=[],U=[],I=[];
    const bounds=[Math.min(...outline.map(q=>q[0])),Math.max(...outline.map(q=>q[0])),Math.min(...outline.map(q=>q[1])),Math.max(...outline.map(q=>q[1]))];
    const pack=(u,v,w)=>{
      P.push(u,v,w*facing);
      U.push((u-bounds[0])/Math.max(.001,bounds[1]-bounds[0]),(v-bounds[2])/Math.max(.001,bounds[3]-bounds[2]));
    };
    const point=(u,v,w)=>pack(u,v,w*d+(o.curve?.(u,v)??0));
    for(const [radius,depth] of profile) for(let i=0;i<slices;i++){
      const pos=curve.getPoint(i/slices),u=center[0]+(pos.x-center[0])*radius,v=center[1]+(pos.y-center[1])*radius;
      point(u,v,depth);
    }
    const last=(profile.length-1)*slices;
    const tri=(a,b,c)=>facing>0?I.push(a,b,c):I.push(a,c,b);
    for(let row=0;row<profile.length-1;row++) for(let i=0;i<slices;i++){
      const j=(i+1)%slices,a=row*slices+i,b=row*slices+j,c=a+slices,e=b+slices;
      tri(a,b,c);tri(c,b,e);
    }
    const tip=P.length/3;point(center[0],center[1],profile.at(-1)[1]+.004);
    const cap=P.length/3;point(center[0],center[1],profile[0][1]-.08);
    for(let i=0;i<slices;i++){const j=(i+1)%slices;tri(last+i,last+j,tip);tri(j,i,cap);}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    part(p,g,k,x,y,z,...(o.rotation??[0,0,0]));
  }
  // Articulated rings and recessed bolts reference sealed robotic output bearings.
  function race(p,x,y,z,r,axis='z',outer='edge',ribs=14){
    const a=axis==='x'?Math.PI/2:axis==='y'?0:Math.PI/2;
    part(p,new T.TorusGeometry(r,.009,6,ribs),outer,x,y,z,axis==='y'?a+Math.PI/2:0,axis==='x'?a:0,0);
    part(p,new T.TorusGeometry(r*.69,.006,5,ribs),'metal',x,y,z,axis==='y'?a+Math.PI/2:0,axis==='x'?a:0,0);
  }
  function fastener(p,s,x,y,z,r=.014,axis='z'){
    cylinder(p,'seal',x,y,z,r*1.28,.008,axis,r*1.28,8);
    const out=.007*s;
    cylinder(p,'edge',x+(axis==='x'?out:0),y,z+(axis==='z'?out:0),r,.009,axis,r,6);
    box(p,'seal',x+(axis==='x'?out*1.68:0),y,z+(axis==='z'?out*1.68:0),r*1.2,.003,.002,0,axis==='x'?Math.PI/2:0,.36);
  }
  const mirror=(points,s)=>points.map(([x,y])=>[x*s,y]);
  const diode=[[-.035,-.04],[.035,-.04],[.052,0],[.035,.04],[-.035,.04],[-.052,0]];
  function cylinder(p,k,x,y,z,r,h,axis='y',r2=r,segments=12){
    part(p,new T.CylinderGeometry(r,r2,h,segments),k,x,y,z,axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0);
  }
  function line(p,k,a,b,r,segments=7){
    const A=new T.Vector3(...a), B=new T.Vector3(...b), D=B.clone().sub(A), mid=A.clone().addScaledVector(D,.5);
    const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.clone().normalize());
    const e=new T.Euler().setFromQuaternion(quat);
    part(p,new T.CylinderGeometry(r,r,D.length(),segments),k,mid.x,mid.y,mid.z,e.x,e.y,e.z);
  }
  function cable(p,k,points,r){
    const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
    part(p,new T.TubeGeometry(curve,10,r,6,false),k);
  }
  const pivot=(p,x,y,z)=>{
    const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
  };
  const hips=pivot(group,0,1.03,0), torso=pivot(hips,0,.15,0);
  const head=pivot(torso,0,.69,0);
  const limbs=[];
  // Rook chassis: early fluted plate armor and exposed rotary actuators,
  // completely original silhouette and hardware; no borrowed character meshes.
  const jaw=[[0,-.073],[.070,-.065],[.12,-.007],[.117,.053],[.067,.094],[0,.086],[-.067,.094],[-.117,.053],[-.12,-.007],[-.07,-.065]];
  const motor=[[-.18,-.18],[-.21,.02],[-.17,.13],[-.08,.19],[.14,.14],[.202,.065],[.195,-.12],[.12,-.19],[-.05,-.205]];
  const upperLeg=[[-.104,-.113],[-.069,-.047],[.078,-.041],[.131,-.121],[.129,-.213],[.071,-.315],[.006,-.341],[-.075,-.293],[-.109,-.201]];
  function rack(p,s,x,y,z,rows,darkBack=true){
    const dir=darkBack?-1:1;
    plate(p,'seal',x,y,z,.093,.053+.030*rows,.041,.015);
    for(let j=0;j<rows;j++){
      const yy=y+(j-(rows-1)*.5)*.030;
      const xx=x+s*(j-(rows-1)*.5)*.012;
      box(p,'metal',xx,yy,z+dir*.023,.108,.013,.028,dir*-.36,0,s*-.14);
      box(p,j===rows-1?'dim':'dark',xx,yy-.009,z+dir*.037,.078,.003,.007,0,0,s*-.14);
    }
  }
  sculpt(hips,'dark',motor,0,.017,0,.35,1,{slices:24});
  sculpt(hips,'shell',jaw,0,.009,.196,.075,1);
  sculpt(hips,'metal',jaw,0,.024,-.179,.091,-1);
  for(const s of [-1,1]){
    const hipShell=[[-.022,-.073],[.091,-.069],[.145,.018],[.12,.106],[.041,.132],[-.044,.074]];
    sculpt(hips,s>0?'metal':'shell',mirror(hipShell,s),s*.20,.054,-.070,.26,-1,{rotation:[-.14,s*.66,s*.07]});
    cylinder(hips,'dark',s*.253,-.02,0,.091,.122,'x');
    cylinder(hips,'metal',s*.289,-.02,0,.071,.070,'x');
    race(hips,s*.325,-.02,0,.062,'x');
    fastener(hips,s,s*.334,-.02,0,.012,'x');
    box(hips,'dim',s*.102,.045,-.217,.032,.013,.013,0,0,-s*.36);
  }
  // Main chassis has an hourglass, independently curved breast shells, three
  // floating rib lames each side, and a scooped waist with visible braided services.
  sculpt(torso,'dark',[[-.21,.145],[-.233,.286],[-.29,.438],[-.25,.55],[-.13,.623],[0,.61],[.13,.623],[.25,.55],[.29,.438],[.233,.286],[.21,.145],[.13,.055],[0,.045],[-.13,.055]],0,0,0,.36,1,{slices:28});
  cylinder(torso,'dark',0,.632,0,.112,.104,'y',.125,16);
  race(torso,0,.671,0,.102,'y');
  cylinder(torso,'edge',0,.648,0,.079,.118,'y',.067,12);
  sculpt(torso,'seal',[[-.052,.348],[.052,.348],[.086,.417],[.061,.497],[0,.554],[-.061,.497],[-.086,.417]],0,0,.217,.151,1,{slices:20});
  sculpt(torso,'edge',diode,0,.441,.295,.042,1,{slices:14,rotation:[0,0,.15]});
  sculpt(torso,'blue',diode.map(([x,y])=>[x*.67,y*.67]),0,.441,.321,.023,1,{slices:12,rotation:[0,0,.15]});
  for(const s of [-1,1]){
    const breast=[[.052,.432],[.085,.524],[.177,.595],[.265,.578],[.331,.501],[.318,.408],[.239,.336],[.160,.331],[.093,.363]];
    sculpt(torso,s<0?'ivory':'shell',mirror(breast,s),0,0,.213,.152,1,{slices:28,center:[s*.184,.494],curve:(u,v)=>.033*Math.sin((v-.34)*9)-.046*(Math.abs(u)-.11)});
    sculpt(torso,'metal',mirror([[.084,.509],[.165,.583],[.256,.568],[.279,.538],[.201,.547],[.134,.500]],s),0,0,.288,.044,1,{slices:18});
    for(let j=0;j<3;j++){
      const y=.163+j*.064;
      sculpt(torso,j===2?'edge':'shell',mirror([[.039,-.024],[.10,-.011],[.183,.011],[.247,.057],[.250,.015],[.183,-.044],[.083,-.061]],s),0,y,.158,.086,1,{slices:14,rotation:[0,s*.155,0]});
    }
    fastener(torso,1,s*.216,.432,.305,.012);
    cable(torso,'seal',[[s*.274,.350,-.118],[s*.290,.246,-.137],[s*.229,.163,-.132],[s*.176,.095,-.141]],.027);
    cable(torso,'bruise',[[s*.273,.354,-.153],[s*.282,.242,-.169],[s*.236,.163,-.157],[s*.179,.091,-.174]],.011);
    cable(torso,'metal',[[s*.274,.342,.095],[s*.268,.252,.116],[s*.208,.163,.135],[s*.177,.105,.094]],.021);
  }
  // From the gameplay camera, a real hollow-looking reactor throat with fluted
  // overlapping cooling ceramic shells. Different housings on left and right.
  const rearRib=[[.062,.334],[.070,.486],[.154,.587],[.286,.568],[.332,.492],[.303,.384],[.246,.316],[.145,.284]];
  const tall=[[.13,.434],[.117,.511],[.174,.589],[.250,.594],[.309,.539],[.316,.454],[.251,.406],[.176,.412]];
  const collar=[[-.058,.471],[-.068,.537],[0,.581],[.068,.537],[.058,.471],[.047,.327],[.028,.239],[-.028,.239],[-.047,.327]];
  sculpt(torso,'metal',collar,0,0,-.215,.218,-1,{slices:24});
  sculpt(torso,'seal',collar.map(([x,y])=>[x*.75,.37+(y-.37)*.83]),0,0,-.326,.094,-1,{slices:20});
  // Radial recess and split inner radiator paths.
  const core=.439;
  cylinder(torso,'dark',0,core,-.384,.067,.034,'z',.060,16);
  race(torso,0,core,-.406,.061,'z','edge',18);
  cylinder(torso,'blue',0,core,-.415,.037,.015,'z',.034,14);
  cylinder(torso,'seal',0,core,-.426,.014,.011,'z',.014,10);
  for(const s of [-1,1]){
    sculpt(torso,'shell',mirror(rearRib,s),0,0,-.229,.153,-1,{slices:24});
    sculpt(torso,s<0?'ivory':'metal',mirror(tall,s),0,0,-.326,.139,-1,{slices:24,center:[s*.22,.511],curve:(u,v)=>.046*(.59-v)+.014*Math.sin((Math.abs(u)-.171)*13)});
    cable(torso,'edge',[[s*.168,.423,-.406],[s*.219,.424,-.413],[s*.280,.467,-.414],[s*.300,.501,-.397]],.011);
    cable(torso,'dim',[[s*.047,.390,-.389],[s*.045,.351,-.391],[s*.025,.319,-.39],[s*.018,.259,-.376]],.009);
    fastener(torso,-1,s*.274,.504,-.403,.013);fastener(torso,-1,s*.138,.471,-.390,.013);
    rack(torso,s,s*.195,.332,-.329,s<0?4:5);
    for(let j=0;j<2;j++){
      const y=.225+j*.073;
      sculpt(torso,j===0?'edge':'shell',mirror([[.085,-.024],[.168,.017],[.235,.027],[.223,-.018],[.183,-.064],[.104,-.066]],s),0,y,-.249,.079,-1,{slices:16});
    }
    if(s>0){
      sculpt(torso,'ox',mirror([[.167,.568],[.219,.602],[.274,.586],[.233,.547],[.181,.535]],s),0,-.003,-.379,.038,-1,{slices:16});
      for(let j=0;j<3;j++)box(torso,'ivory',s*(.191+.016*j),.565+.008*j,-.405,.009,.027,.005,0,0,s*-.6);
    }else{
      cable(torso,'bruise',[[s*.166,.516,-.399],[s*.128,.550,-.366],[s*.092,.569,-.279],[s*.072,.574,-.194]],.016);
      cable(torso,'seal',[[s*.188,.512,-.400],[s*.156,.550,-.387],[s*.108,.572,-.279]],.014);
    }
  }
  // Multiring helmet has an armoured brow, a narrow recessed off-axis slit and
  // a proud sagittal crest, with separate fluted cheek blades and earpieces.
  sculpt(head,'metal',[[-.112,.119],[-.147,.183],[-.123,.262],[-.081,.303],[0,.319],[.084,.306],[.126,.265],[.139,.196],[.117,.121],[.071,.084],[-.077,.079]],0,0,-.003,.259,1,{slices:24});
  sculpt(head,'ivory',[[-.13,.218],[-.116,.269],[-.079,.301],[0,.365],[.061,.314],[.110,.291],[.130,.240],[.076,.204],[0,.197],[-.076,.206]],0,0,.016,.26,1,{slices:23,center:[.003,.268],curve:(u,v)=>-.06*Math.abs(u)});
  sculpt(head,'edge',[[-.041,.071],[-.089,.110],[-.114,.158],[-.073,.179],[0,.142],[.069,.181],[.117,.153],[.090,.109],[.041,.071]],0,0,.068,.185,1,{slices:23});
  sculpt(head,'seal',[[-.125,.169],[-.11,.208],[-.054,.217],[0,.20],[.056,.217],[.113,.204],[.125,.172],[.061,.160],[0,.17],[-.057,.159]],0,0,.126,.071,1,{slices:24});
  sculpt(head,'ox',[[-.018,.264],[-.012,.311],[.005,.359],[.017,.321],[.018,.249],[0,.213],[-.019,.224]],0,0,-.085,.084,-1,{slices:18});
  for(const s of [-1,1]){
    const slit=[[.017,.185],[.099,.199],[.102,.185],[.052,.173],[.019,.175]];
    sculpt(head,'blue',mirror(slit,s),0,0,.167,.018,1,{slices:14});
    cylinder(head,'dark',s*.133,.177,-.026,.085,.089,'x',.080,16);
    cylinder(head,'edge',s*.177,.177,-.026,.063,.036,'x',.059,15);
    race(head,s*.198,.177,-.026,.050,'x','metal');
    cylinder(head,'seal',s*.203,.177,-.026,.028,.015,'x',.024,12);
    sculpt(head,'ivory',mirror([[.072,.107],[.143,.118],[.178,.16],[.177,.203],[.122,.223],[.113,.173],[.075,.149]],s),0,0,-.058,.126,-1,{slices:18});
    for(let j=0;j<3;j++)box(head,'dim',s*(.11+j*.011),.139+j*.011,-.134,.019,.005,.008,0,0,s*.52);
  }
  // Each limb keeps the original kinematic pivots. The armour follows: curved
  // fluted lames, clearance spaces around moving axes, and visibly layered seams.
  for(const s of [-1,1]){
    const shoulder=pivot(torso,s*.370,.514,0), elbow=pivot(shoulder,s*.045,-.319,.008);
    const thigh=pivot(hips,s*.159,-.047,0), knee=pivot(thigh,0,-.438,0);
    const ankle=pivot(knee,0,-.426,.01);
    limbs.push({s,shoulder,elbow,thigh,knee,ankle});
    const cap=s<0
      ? [[-.058,.008],[.022,.117],[.104,.155],[.225,.112],[.320,.020],[.292,-.070],[.195,-.116],[.070,-.056]]
      : [[-.048,.015],[.024,.128],[.127,.166],[.257,.138],[.343,.051],[.335,-.049],[.240,-.087],[.115,-.065],[.031,-.061]];
    sculpt(shoulder,'dark',mirror(cap,s),0,-.027,0,.405,-1,{slices:24});
    sculpt(shoulder,s>0?'ivory':'metal',mirror(cap,s),0,.012,-.080,.353,-1,{slices:25,curve:(u,v)=>.058*Math.sin(Math.abs(u)*12)-.025*v});
    sculpt(shoulder,'ivory',mirror(cap.slice(0,6),s),0,.023,.091,.289,1,{slices:23,curve:(u,v)=>.055*Math.sin(Math.abs(u)*10)});
    for(let j=0;j<3;j++){
      sculpt(shoulder,j===0&&s<0?'ox':j===2?'metal':'shell',mirror([[.040,-.038],[.131,-.042],[.224,-.018],[.298,.029],[.282,-.041],[.215,-.089],[.142,-.110],[.058,-.084]],s),0,-.031-j*.052,-.153+j*.017,.104,-1,{slices:18,curve:(u,v)=>.028*Math.sin(Math.abs(u)*10)});
    }
    cable(shoulder,'edge',[[s*.070,.011,-.264],[s*.128,.046,-.287],[s*.223,.048,-.279],[s*.292,.027,-.238]],.0085);
    fastener(shoulder,-1,s*.097,.051,-.268,.016);
    fastener(shoulder,-1,s*.254,.029,-.253,.014);
    cylinder(shoulder,'dark',s*.046,-.041,0,.101,.149,'x',.090,14);
    cylinder(shoulder,'metal',s*.048,-.109,.006,.080,.152,'x',.073,14);
    cable(shoulder,'seal',[[s*.141,-.090,.045],[s*.144,-.167,.074],[s*.106,-.220,.061],[s*.050,-.274,.042]],.021);
    cable(shoulder,'bruise',[[s*.109,-.112,-.106],[s*.117,-.175,-.111],[s*.082,-.218,-.109],[s*.035,-.279,-.085]],.012);
    sculpt(shoulder,'edge',mirror([[.002,-.148],[.095,-.136],[.139,-.172],[.101,-.237],[.042,-.252],[.005,-.206]],s),0,0,.086,.101,1,{slices:16});
    cylinder(elbow,'dark',0,0,0,.104,.180,'x',.094,14);
    cylinder(elbow,'metal',0,0,0,.077,.196,'x',.079,14);
    race(elbow,s*.100,0,0,.066,'x');
    fastener(elbow,s,s*.108,0,0,.018,'x');
    const bracer=mirror([[-.082,-.106],[-.041,-.061],[.069,-.079],[.111,-.133],[.090,-.214],[.038,-.260],[-.028,-.266],[-.074,-.221]],s);
    sculpt(elbow,'dark',bracer,0,0,0,.176,-1,{slices:20});
    sculpt(elbow,s<0?'shell':'ivory',bracer,0,0,.083,.128,1,{slices:23,curve:(u,v)=>.047*Math.sin((v+.27)*9)});
    sculpt(elbow,s>0?'shell':'edge',bracer.map(([x,y])=>[x*.94,y]),0,-.015,-.092,.130,-1,{slices:21});
    rack(elbow,s,s*.009,-.169,-.164,3);
    fastener(elbow,-1,s*.049,-.090,-.169,.014);
    cable(elbow,'edge',[[s*.104,-.085,-.047],[s*.118,-.123,-.06],[s*.100,-.208,-.041],[s*.048,-.281,-.017]],.013);
    cylinder(elbow,'edge',0,-.274,0,.061,.049,'y',.061,12);
    sculpt(elbow,'metal',jaw.map(([x,y])=>[x*.62,y*.59]),0,-.335,.04,.146,1,{slices:17});
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.033,y=-.373+Math.abs(j-1.5)*.006;
      cylinder(elbow,'dark',x,y,.075,.014,.061,'y',.014,7);
      box(elbow,'edge',x,y-.023,.092,.016,.013,.011);
    }
    cable(elbow,'seal',[[-s*.053,-.301,.039],[-s*.091,-.326,.060],[-s*.076,-.366,.087],[-s*.053,-.374,.090]],.018);
    // Low, separate floating thigh armour leaves a real black break at both hinges.
    sculpt(thigh,'dark',upperLeg.map(([x,y])=>[x*.82,y]),0,-.020,0,.204,1,{slices:20});
    sculpt(thigh,'ivory',mirror(upperLeg,s),0,0,.086,.167,1,{slices:24,curve:(u,v)=>.038*Math.sin((v+.34)*8)});
    sculpt(thigh,s<0?'metal':'shell',mirror(upperLeg.map(([x,y])=>[x*.84,y]),s),0,-.006,-.060,.163,-1,{slices:22});
    sculpt(thigh,'edge',mirror([[.061,-.104],[.130,-.069],[.156,-.110],[.138,-.211],[.085,-.299],[.044,-.209]],s),0,0,-.100,.118,-1,{slices:18});
    fastener(thigh,-1,s*.053,-.107,-.143,.013);
    cable(thigh,'seal',[[s*.110,-.124,-.087],[s*.130,-.213,-.089],[s*.073,-.332,-.050],[s*.048,-.381,-.026]],.016);
    for(const j of [-1,1]){
      line(thigh,j===s?'bruise':'edge',[j*.061,-.263,-.112],[j*.068,-.397,-.067],.014,8);
      line(thigh,'dark',[j*.062,-.340,-.086],[j*.067,-.402,-.064],.023,8);
    }
    cylinder(knee,'dark',0,0,0,.107,.228,'x',.103,16);
    cylinder(knee,'metal',0,0,0,.081,.258,'x',.081,15);
    race(knee,s*.137,0,0,.066,'x');
    fastener(knee,s,s*.143,0,0,.019,'x');
    sculpt(knee,'ivory',diode.map(([x,y])=>[x*1.87,y*1.46]),0,.021,.127,.136,1,{slices:20,rotation:[0,0,.12]});
    const calve=mirror([[-.096,-.107],[-.057,-.071],[.061,-.078],[.126,-.154],[.118,-.225],[.079,-.297],[.029,-.339],[-.034,-.346],[-.092,-.281]],s);
    sculpt(knee,'dark',calve,0,0,0,.230,1,{slices:20});
    sculpt(knee,'ivory',calve,0,0,.085,.160,1,{slices:25});
    sculpt(knee,'metal',calve,0,.003,-.096,.152,-1,{slices:22,curve:(u,v)=>.031*Math.sin((v+.31)*10)});
    rack(knee,s,s*.012,-.183,-.185,5);
    cable(knee,'edge',[[s*.090,-.116,-.098],[s*.127,-.159,-.108],[s*.109,-.267,-.133],[s*.046,-.327,-.110]],.014);
    fastener(knee,-1,s*.018,-.281,-.186,.013);
    cylinder(ankle,'dark',0,.012,0,.066,.15,'x',.066,12);
    // Preserve original outsole envelope for walking contacts.
    plate(ankle,'dark',0,-.085,.055,.252,.149,.386,.045,1.02);
    const toe=[[-.097,-.049],[-.105,-.004],[-.084,.030],[-.053,.040],[.054,.040],[.086,.026],[.106,-.002],[.090,-.049]];
    sculpt(ankle,'metal',toe,0,-.063,.116,.250,1,{slices:22,curve:(u,v)=>.014*Math.sin(u*25)});
    sculpt(ankle,'edge',toe.map(([x,y])=>[x*.9,y*.48]),0,-.072,.215,.071,1,{slices:18});
    for(let j=-1;j<=1;j++)box(ankle,'seal',j*.058,-.129,.047,.034,.034,.352);
    sculpt(ankle,'shell',jaw.map(([x,y])=>[x*.68,y*.49]),0,-.050,-.105,.084,-1,{slices:16});
  }
  for(const [owner, materials] of pending){
    for(const [key,b] of materials){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,M[key]);mesh.castShadow=key!=='blue'&&key!=='dim';mesh.receiveShadow=key!=='blue'&&key!=='dim';mesh.userData.finish=key;owner.add(mesh);
    }
  }
  pending.clear();
  const smooth=(a,b,x)=>{let t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  const footCorners=[[-.106,-.163,-.133],[.106,-.163,-.133],[-.106,-.163,.245],[.106,-.163,.245]];
  const footPoint=new T.Vector3();
  function groundOffset(){
    let low=Infinity;
    for(const {thigh,knee,ankle} of limbs)for(const [x,y,z] of footCorners){
      footPoint.set(x,y,z)
        .applyQuaternion(ankle.quaternion).add(ankle.position)
        .applyQuaternion(knee.quaternion).add(knee.position)
        .applyQuaternion(thigh.quaternion).add(thigh.position)
        .applyQuaternion(hips.quaternion);
      low=Math.min(low,footPoint.y);
    }
    return -low;
  }
  function pose({phase=0,move=0,roll=null,time=0,grounded=true}={}){
    move=T.MathUtils.clamp(move,0,1);
    const r=typeof roll==='number'&&Number.isFinite(roll)?T.MathUtils.clamp(roll,0,1):null;
    const fold=r===null?0:smooth(0,.21,r)*(1-smooth(.68,1,r));
    const brace=r===null?0:smooth(.66,.88,r)*(1-smooth(.92,1,r));
    const yaw=Math.sin(phase)*move;
    const rise=grounded? .021*Math.abs(Math.sin(phase))*move : .018;
    hips.position.y=1.086+rise+.004*Math.sin(time*2)-.031*move;
    hips.rotation.set(.043*move, yaw*.075,-yaw*.054);
    torso.rotation.set(.10*move+.27*fold,-yaw*.11,yaw*.039);
    head.rotation.set(-.09*move+.20*fold, yaw*.035,-yaw*.038);
    for(const {s,shoulder,elbow,thigh,knee,ankle} of limbs){
      let swing=Math.sin(phase)*s, lift=Math.max(0,Math.cos(phase)*s);
      shoulder.rotation.set(-swing*.34*move-1.05*fold-.26*brace,0,-s*(.122+.065*move-.14*fold));
      elbow.rotation.x=-.11-.23*move*(.4+.6*lift)-1.13*fold-.23*brace;
      thigh.rotation.set(swing*.39*move-.78*fold-.15*brace,0,s*(.032+.029*fold));
      knee.rotation.x=(.07+.65*lift*move)*(1-fold)+1.61*fold+.27*brace;
      ankle.rotation.x=-.023-swing*.19*move-.29*lift*move-.48*fold;
    }
    if(grounded)hips.position.y=T.MathUtils.lerp(groundOffset(),hips.position.y,fold);
  }
  pose();
  return {group,pose,rig:{hips,torso,head,legs:limbs}};
}
