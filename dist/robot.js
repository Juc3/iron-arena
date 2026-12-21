/** AURELIAN-04: original articulated industrial training chassis. Unit: metre. */
export function makeRobot(T) {
  const group = new T.Group(); group.name = 'Aurelian-04 chassis';
  const mat = (color, metalness, roughness, emissive = 0, emissiveIntensity = 0) =>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
  const M={
    shell:mat(0x7497ae,.24,.46), edge:mat(0xbed5df,.48,.43),
    ivory:mat(0xe0e3d8,.17,.46), metal:mat(0x58778b,.48,.43),
    dark:mat(0x263b49,.20,.53), seal:mat(0x121922,.14,.67),
    ox:mat(0x642637,.24,.46),
    blue:mat(0x75fff3,.15,.29,0x43e9ff,1.75), dim:mat(0x2da9b6,.22,.46,0x1bb3c8,.61)
  };
  // Build a module from geometry in local space and combine pieces per material.
  // Limb joints remain independent; gears, ribs, shell, and vents do not need separate draw calls.
  const profile={shell:'shell',ivory:'shell',ox:'shell',edge:'metal',metal:'metal',dark:'dark',seal:'dark',blue:'blue',dim:'dim'};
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
  // Pelvic gimbal, alloy cod shell, split panels and rear chassis clip.
  plate(hips,'dark',0,.015,0,.48,.25,.33,.05);
  plate(hips,'metal',0,.116,0,.44,.12,.34,.022);
  plate(hips,'edge',0,.051,.159,.32,.105,.047,.025,.74);
  plate(hips,'ox',0,-.03,.148,.22,.172,.105,.03,1.22);
  plate(hips,'metal',0,.001,-.177,.32,.187,.085,.034);
  for(const s of [-1,1]){
    plate(hips,'shell',s*.235,.023,.039,.147,.19,.235,.036,.87,0,0,s*.095);
    cylinder(hips,'metal',s*.254,-.008,0,.09,.08,'x');
    cylinder(hips,'edge',s*.299,-.008,0,.059,.017,'x');
    box(hips,'dim',s*.147,.11,-.189,.058,.025,.012);
  }
  // Distinct three-part torso: load-bearing spine, exposed rib cylinders, armor fauld.
  plate(torso,'dark',0,.295,0,.46,.50,.255,.075,1.22);
  plate(torso,'metal',0,.561,0,.59,.175,.328,.038,.89);
  cylinder(torso,'edge',0,.63,0,.113,.054,'y');
  cylinder(torso,'seal',0,.673,0,.075,.043,'y');
  for(let j=0;j<3;j++){
    const y=.048+j*.069;
    plate(torso,j===0?'metal':'dark',0,y,0,.37+j*.035,.058,.276,.014,1.02);
    cylinder(torso,'edge',0,y,.13,.024,.27+j*.026,'x',.024,8);
  }
  plate(torso,'dark',0,.385,.159,.22,.265,.079,.035,.85);
  plate(torso,'edge',0,.41,.207,.131,.19,.041,.029,.88);
  plate(torso,'seal',0,.417,.233,.094,.137,.018,.02,.9);
  plate(torso,'blue',0,.432,.245,.050,.078,.012,.014,.85);
  box(torso,'dim',0,.369,.247,.061,.015,.009);
  for(const s of [-1,1]){
    plate(torso,'metal',s*.205,.387,.145,.255,.35,.13,.046,1.08,0,s*.15,s*.13);
    plate(torso,'shell',s*.204,.43,.204,.232,.262,.10,.047,1.16,-.06,s*.16,s*.14);
    plate(torso,'ivory',s*.216,.525,.254,.173,.075,.024,.019,.9,-.07,s*.16,s*.13);
    for(let j=0;j<3;j++)box(torso,'seal',s*(.162+j*.029),.369,.263,.015,.047,.016,0,0,s*.16);
    cable(torso,'seal',[[s*.265,.22,.087],[s*.284,.126,.099],[s*.211,.046,.086],[s*.175,.014,.076]],.021);
    cable(torso,'edge',[[s*.275,.188,-.101],[s*.305,.099,-.102],[s*.214,.023,-.094]],.012);
    // Negative-space wing vents lean outward from the split cyan spine.
    // A steel root, hard white upper blade, recessed baffles and low hanging ceramic point.
    const wing=[[.058,.509],[.149,.600],[.332,.529],[.357,.445],[.282,.292],[.126,.206],[.081,.245],[.141,.383]];
    const shell=[[.10,.493],[.178,.553],[.324,.503],[.343,.452],[.299,.405],[.204,.374],[.138,.407]];
    const lower=[[.164,.372],[.271,.376],[.285,.329],[.203,.251],[.150,.255],[.112,.286]];
    armor(torso,'metal',mirror(wing,s),0,0,-.205,.194,.023,0,0,0);
    armor(torso,'ivory',mirror(shell,s),0,0,-.308,.103,.019,-.08,0,0);
    armor(torso,'edge',mirror(lower,s),0,0,-.322,.101,.017,0,0,0);
    armor(torso,'seal',mirror([[.105,.384],[.197,.389],[.254,.395],[.226,.358],[.151,.323],[.104,.33]],s),0,0,-.378,.029,.005);
    for(let j=0;j<5;j++){
      const x=.125+j*.019;
      box(torso,j<2?'dim':'metal',s*x,.345+j*.007,-.396,.010,.049,.013,0,0,-s*.55);
    }
    cable(torso,'metal',[[s*.236,.297,-.312],[s*.260,.213,-.304],[s*.203,.156,-.273],[s*.164,.126,-.169]],.017);
    armor(torso,'shell',mirror([[.16,.262],[.226,.285],[.238,.229],[.179,.169],[.15,.179]],s),0,0,-.252,.092,.012);
    if(s<0){
      armor(torso,'ox',mirror([[.206,.54],[.273,.516],[.260,.483],[.194,.511]],s),0,0,-.371,.018,.004);
      for(let i=0;i<3;i++)box(torso,'ivory',s*(.208+i*.012),.507-i*.004,-.390,.005,.018,.006,0,0,s*.4);
    }
  }
  // A conspicuous spine lumen with separated light guides and chunky sloped steel collar.
  armor(torso,'dark',[[0,.59],[.092,.503],[.082,.297],[.042,.208],[-.042,.208],[-.082,.297],[-.092,.503]],0,0,-.249,.171,.014);
  armor(torso,'blue',diode,0,.435,-.352,.025,.005,0,0,.20);
  for(const s of [-1,1]){
    armor(torso,'blue',mirror([[.019,.469],[.035,.461],[.023,.367],[.011,.342],[.007,.371]],s),0,0,-.365,.021,.003);
    armor(torso,'dim',mirror([[.016,.335],[.025,.315],[.012,.268],[.004,.276]],s),0,0,-.354,.018,.003);
    cylinder(torso,'edge',s*.076,.502,-.329,.014,.046,'z',.015,6);
  }
  // Helmet: beveled deep shell, single recessed split optical slits, circular ear assemblies.
  plate(head,'dark',0,.146,0,.278,.284,.223,.049,.86);
  plate(head,'shell',0,.214,-.012,.265,.138,.243,.032,.80);
  armor(head,'ivory',[[-.095,.241],[-.074,.294],[-.036,.318],[0,.361],[.034,.319],[.076,.298],[.095,.241]],0,0,-.010,.218,.017);
  armor(head,'ox',[[-.011,.289],[0,.347],[.011,.289],[.008,.243],[-.008,.243]],0,0,-.132,.021,.004);
  plate(head,'metal',0,.061,.052,.232,.134,.172,.027,1.12);
  plate(head,'seal',0,.161,.114,.242,.094,.049,.023,.84);
  for(const s of [-1,1]){
    cylinder(head,'metal',s*.135,.143,-.007,.065,.035,'x');
    cylinder(head,'edge',s*.159,.143,-.007,.046,.013,'x');
    cylinder(head,'seal',s*.169,.143,-.007,.031,.011,'x');
    plate(head,'shell',s*.109,.208,.055,.064,.093,.151,.015,.78,0,0,s*.18);
    plate(head,'blue',s*.058,.167,.143,.096,.023,.014,.008,.94,0,s*.06,-s*.105);
    plate(head,'edge',s*.079,.081,.122,.073,.079,.029,.013,1.12,0,s*.18,-s*.13);
    armor(head,'metal',mirror([[.116,.106],[.176,.124],[.186,.176],[.160,.211],[.122,.196],[.103,.154]],s),0,0,-.046,.20,.014);
    armor(head,'edge',mirror([[.142,.124],[.178,.143],[.179,.173],[.161,.191],[.139,.165]],s),0,0,-.152,.043,.007);
    box(head,'dim',s*.153,.15,-.181,.032,.013,.011,0,0,-s*.2);
  }
  box(head,'seal',0,.071,.143,.057,.017,.011);
  for(const s of [-1,1]){
    const shoulder=pivot(torso,s*.370,.514,0), elbow=pivot(shoulder,s*.045,-.319,.008);
    const thigh=pivot(hips,s*.159,-.047,0), knee=pivot(thigh,0,-.438,0);
    const ankle=pivot(knee,0,-.426,.01);
    limbs.push({s,shoulder,elbow,thigh,knee,ankle});
    // Articulated arms: inset axes, shoulder guard, pistons, tapered gauntlet.
    cylinder(shoulder,'seal',s*.014,-.015,0,.115,.127,'x');
    cylinder(shoulder,'metal',s*.067,-.018,0,.091,.09,'x');
    plate(shoulder,'dark',s*.079,-.115,.006,.205,.316,.221,.04,1.1,0,0,s*.12);
    const guard=mirror([[-.029,-.021],[.008,.086],[.091,.123],[.197,.095],[.286,.018],[.296,-.062],[.241,-.109],[.14,-.093],[.056,-.069]],s);
    const cap=mirror([[.005,.033],[.088,.118],[.186,.103],[.272,.035],[.217,-.021],[.091,-.016]],s);
    armor(shoulder,'metal',guard,0,.018,-.011,.319,.026);
    armor(shoulder,'ivory',cap,0,.019,-.130,.147,.021,-.18);
    armor(shoulder,s>0?'ivory':'shell',cap,0,.015,.133,.126,.017,.20);
    armor(shoulder,'dark',mirror([[.058,-.047],[.231,-.061],[.279,-.005],[.256,-.088],[.207,-.141],[.083,-.106]],s),0,0,-.151,.088,.014);
    for(let i=0;i<(s>0?3:4);i++){
      const x=.111+i*.039;
      box(shoulder,i===1?'dim':'edge',s*x,-.083-.012*i,-.204,.032,.013,.030,0,0,-s*.17);
    }
    if(s>0)armor(shoulder,'ox',mirror([[.089,.092],[.141,.098],[.183,.069],[.121,.060]],s),0,0,-.214,.021,.004,-.16);
    plate(shoulder,'metal',s*.061,-.177,.123,.139,.138,.052,.029,.88);
    line(shoulder,'edge',[s*.045,-.168,-.097],[s*.019,-.279,-.078],.019);
    cylinder(elbow,'metal',0,0,0,.103,.182,'x');
    cylinder(elbow,'edge',s*.1,0,0,.060,.028,'x');
    plate(elbow,'dark',0,-.164,0,.18,.251,.178,.037,1.17);
    plate(elbow,'shell',s*.022,-.144,.074,.196,.197,.139,.043,1.13);
    plate(elbow,'ivory',s*.021,-.117,.155,.125,.042,.018,.012);
    plate(elbow,'metal',s*.029,-.132,-.103,.154,.205,.075,.029,1.1);
    box(elbow,'dim',s*.065,-.178,-.149,.017,.092,.013);
    cylinder(elbow,'edge',0,-.275,0,.058,.044);
    plate(elbow,'metal',0,-.349,.02,.152,.133,.144,.028,1.05);
    for(let j=0;j<4;j++)plate(elbow,'dark',(j-1.5)*.035,-.39,.087,.027,.067,.053,.009);
    plate(elbow,'metal',-s*.083,-.324,.061,.047,.074,.067,.012,1,0,0,-s*.25);
    // Legs: recessed drive bundles, knee cap and inboard rotor, plated boots.
    plate(thigh,'dark',0,-.19,0,.213,.347,.188,.043,1.11);
    armor(thigh,'ivory',mirror([[-.10,-.102],[-.038,-.052],[.112,-.07],[.149,-.127],[.083,-.254],[.020,-.293],[-.077,-.265]],s),0,0,.096,.149,.020,-.04);
    armor(thigh,'metal',mirror([[-.092,-.102],[.067,-.090],[.117,-.155],[.098,-.245],[.046,-.277],[-.084,-.232]],s),0,0,-.066,.112,.018);
    armor(thigh,'edge',mirror([[.104,-.164],[.147,-.137],[.148,-.210],[.099,-.291],[.044,-.31],[.067,-.251]],s),0,0,-.104,.048,.013);
    armor(thigh,'seal',mirror([[-.084,-.246],[.021,-.274],[.051,-.301],[.022,-.341],[-.062,-.329]],s),0,0,-.074,.096,.01);
    if(s===1)box(thigh,'ox',s*.104,-.158,-.139,.034,.057,.014,0,0,s*.17);
    for(const j of [-1,1])line(thigh,'edge',[j*.067,-.256,-.119],[j*.079,-.398,-.073],.017);
    cylinder(knee,'seal',0,0,0,.106,.224,'x');
    cylinder(knee,'metal',0,0,0,.082,.247,'x');
    cylinder(knee,'edge',s*.127,0,0,.044,.022,'x');
    plate(knee,'metal',0,.021,.109,.228,.153,.128,.036,.79);
    plate(knee,'ivory',0,.033,.179,.146,.077,.023,.018,.8);
    plate(knee,'dark',0,-.193,0,.232,.33,.236,.048,1.15);
    armor(knee,'ivory',mirror([[-.093,-.108],[-.02,-.065],[.094,-.098],[.122,-.201],[.063,-.325],[-.023,-.338],[-.087,-.265]],s),0,0,.090,.149,.019);
    armor(knee,'shell',mirror([[-.064,-.132],[.060,-.108],[.102,-.168],[.081,-.212],[-.021,-.232],[-.059,-.213]],s),0,0,-.119,.089,.014);
    plate(knee,'metal',s*.014,-.198,-.103,.217,.256,.104,.036,1.14);
    for(let j=0;j<3;j++)box(knee,j===1?'dim':'seal',0,-.138-j*.047,-.163,.126,.023,.021);
    line(knee,'edge',[-s*.112,-.109,-.047],[-s*.129,-.333,-.034],.019);
    cylinder(ankle,'seal',0,.012,0,.066,.15,'x');
    plate(ankle,'dark',0,-.085,.055,.252,.149,.386,.045,1.02);
    plate(ankle,'metal',0,-.059,.104,.247,.128,.289,.044,.84);
    plate(ankle,'edge',0,-.066,.234,.19,.059,.044,.014,.84);
    for(let j=-1;j<=1;j++)box(ankle,'seal',j*.058,-.129,.047,.034,.034,.352);
    plate(ankle,'shell',0,-.033,-.1,.181,.077,.075,.021,1.1);
  }
  for(const [owner, materials] of pending){
    for(const [key,b] of materials){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,M[key]); mesh.castShadow=key!=='blue'&&key!=='dim';mesh.receiveShadow=false;owner.add(mesh);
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
  return {group,pose};
}
