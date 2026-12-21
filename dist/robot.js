/** AURELIAN-04: original articulated industrial training chassis. Unit: metre. */
export function makeRobot(T) {
  const group = new T.Group(); group.name = 'Aurelian-04 chassis';
  const mat = (color, metalness, roughness, emissive = 0, emissiveIntensity = 0) =>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
  const M={
    shell:mat(0x8f3326,.49,.48), edge:mat(0xd3a668,.66,.42),
    ivory:mat(0xa6a694,.43,.46), metal:mat(0x495b65,.79,.36),
    dark:mat(0x20272e,.49,.47), seal:mat(0x10151a,.24,.66),
    blue:mat(0x3fe6df,.21,.33,0x1bd7f6,1.5), dim:mat(0x186e75,.35,.45,0x108c96,.38)
  };
  // Build a module from geometry in local space and combine pieces per material.
  // Limb joints remain independent; gears, ribs, shell, and vents do not need separate draw calls.
  const profile={shell:'shell',ivory:'shell',edge:'metal',metal:'metal',dark:'dark',seal:'dark',blue:'blue',dim:'dim'};
  const palette=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,m.color.clone()]));
  for(const key of new Set(Object.values(profile))){
    M[key].color.set(0xffffff);M[key].vertexColors=true;
  }
  const pending=new Map(), v=new T.Vector3(), n=new T.Vector3(), norm=new T.Matrix3();
  const obj = new T.Object3D();
  function part(p,g,k,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
    const q=g.index?g.toNonIndexed():g;
    let pm=pending.get(p); if(!pm) pending.set(p,pm=new Map());
    const key=profile[k],c=palette[k];
    let batch=pm.get(key);if(!batch)pm.set(key,batch={pos:[],nor:[],col:[]});
    const pa=q.attributes.position,na=q.attributes.normal;
    norm.getNormalMatrix(obj.matrix);
    for(let i=0;i<pa.count;i++){
      v.fromBufferAttribute(pa,i).applyMatrix4(obj.matrix);
      n.fromBufferAttribute(na,i).applyMatrix3(norm).normalize();
      batch.pos.push(v.x,v.y,v.z); batch.nor.push(n.x,n.y,n.z);batch.col.push(c.r,c.g,c.b);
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
  plate(hips,'shell',0,-.03,.148,.22,.172,.105,.03,1.22);
  plate(hips,'metal',0,.001,-.177,.32,.187,.085,.034);
  for(const s of [-1,1]){
    plate(hips,'shell',s*.235,.023,.039,.147,.19,.235,.036,.87,0,0,s*.095);
    cylinder(hips,'metal',s*.254,-.008,0,.09,.08,'x');
    cylinder(hips,'edge',s*.299,-.008,0,.059,.017,'x');
    box(hips,'dim',s*.147,.11,-.189,.058,.025,.012);
  }
  // Distinct three-part torso: load-bearing spine, exposed rib cylinders, armor fauld.
  plate(torso,'dark',0,.295,0,.56,.52,.323,.07,1.14);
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
    // Visible from the over-the-shoulder view: two compact protected radiators.
    plate(torso,'metal',s*.184,.349,-.196,.222,.439,.157,.05,1.1);
    plate(torso,'shell',s*.187,.416,-.268,.178,.213,.051,.033,1.1);
    plate(torso,'ivory',s*.188,.515,-.293,.143,.053,.019,.015);
    plate(torso,'seal',s*.183,.244,-.280,.153,.153,.035,.018,.92);
    for(let j=0;j<4;j++)box(torso,j%3===0?'dim':'metal',s*.182,.204+j*.029,-.304,.13,.011,.016);
    cylinder(torso,'edge',s*.185,.125,-.206,.073,.099,'y');
    cylinder(torso,'seal',s*.185,.075,-.206,.058,.026,'y');
  }
  box(torso,'dark',0,.345,-.215,.107,.44,.105);
  for(let j=0;j<5;j++)box(torso,j===1?'blue':'dim',0,.23+.048*j,-.278,.058,.013,.018);
  // Helmet: beveled deep shell, single recessed split optical slits, circular ear assemblies.
  plate(head,'dark',0,.146,0,.278,.284,.223,.049,.86);
  plate(head,'shell',0,.214,-.012,.265,.138,.243,.032,.80);
  plate(head,'ivory',0,.271,-.024,.156,.058,.181,.016,.84);
  plate(head,'metal',0,.061,.052,.232,.134,.172,.027,1.12);
  plate(head,'seal',0,.161,.114,.242,.094,.049,.023,.84);
  for(const s of [-1,1]){
    cylinder(head,'metal',s*.135,.143,-.007,.065,.035,'x');
    cylinder(head,'edge',s*.159,.143,-.007,.046,.013,'x');
    cylinder(head,'seal',s*.169,.143,-.007,.031,.011,'x');
    plate(head,'shell',s*.109,.208,.055,.064,.093,.151,.015,.78,0,0,s*.18);
    plate(head,'blue',s*.058,.167,.143,.096,.023,.014,.008,.94,0,s*.06,-s*.105);
    plate(head,'edge',s*.079,.081,.122,.073,.079,.029,.013,1.12,0,s*.18,-s*.13);
    box(head,'dim',s*.084,.122,-.103,.035,.014,.012);
  }
  box(head,'seal',0,.071,.143,.057,.017,.011);
  for(const s of [-1,1]){
    const shoulder=pivot(torso,s*.355,.497,0), elbow=pivot(shoulder,s*.045,-.319,.008);
    const thigh=pivot(hips,s*.159,-.047,0), knee=pivot(thigh,0,-.438,0);
    const ankle=pivot(knee,0,-.426,.01);
    limbs.push({s,shoulder,elbow,thigh,knee,ankle});
    // Articulated arms: inset axes, shoulder guard, pistons, tapered gauntlet.
    cylinder(shoulder,'seal',s*.014,-.015,0,.115,.127,'x');
    cylinder(shoulder,'metal',s*.067,-.018,0,.091,.09,'x');
    plate(shoulder,'dark',s*.079,-.115,.006,.205,.316,.221,.04,1.1,0,0,s*.12);
    plate(shoulder,'shell',s*.087,.008,.003,.272,.213,.295,.041,.86,0,0,-s*.12);
    plate(shoulder,'ivory',s*.095,.051,.153,.177,.075,.032,.022,.76,0,0,-s*.12);
    plate(shoulder,'edge',s*.099,-.085,-.143,.174,.068,.024,.016);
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
    plate(thigh,'dark',0,-.19,0,.272,.386,.24,.035,1.11);
    plate(thigh,'shell',s*.016,-.165,.099,.261,.28,.128,.042,1.17,-.04,0,s*.07);
    plate(thigh,'ivory',s*.026,-.091,.17,.173,.079,.02,.018,1.12);
    plate(thigh,'metal',s*.015,-.194,-.099,.216,.263,.101,.031,1.09);
    for(const j of [-1,1])line(thigh,'edge',[j*.067,-.256,-.119],[j*.079,-.398,-.073],.017);
    cylinder(knee,'seal',0,0,0,.106,.224,'x');
    cylinder(knee,'metal',0,0,0,.082,.247,'x');
    cylinder(knee,'edge',s*.127,0,0,.044,.022,'x');
    plate(knee,'metal',0,.021,.109,.228,.153,.128,.036,.79);
    plate(knee,'ivory',0,.033,.179,.146,.077,.023,.018,.8);
    plate(knee,'dark',0,-.193,0,.232,.33,.236,.048,1.15);
    plate(knee,'shell',s*.021,-.18,.092,.238,.312,.149,.044,1.04);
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
