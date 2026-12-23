// Fictional machine animation curves only. Every track uses the combat frame's
// three visual phase progress values, with matching endpoints. No root motion,
// collision geometry, footprint data, attack timings or hit rules live here.
const clamp=(x)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
const soften=x=>x*x*(3-2*x);
const sample=(keys,t)=>{let j=1;while(j<keys.length-1&&t>keys[j][0])j++;const a=keys[j-1],b=keys[j];return a[1]+(b[1]-a[1])*soften(clamp((t-a[0])/(b[0]-a[0])));};
// rx, ry, rz, local vertical shift, local forward shift. Contrasting keyed
// compress/brace/commit/overshoot/settle; width and timing never change.
const data={
 'rook-nod':{peak:.39, wind:[-.22,.045,-.065,.015,-.045], hit:[.42,-.046,.035,-.065,.058], echo:[-.12,.02,-.045,.009,-.014], idle:[.024,.07,.026,.006,.008]},
 'rook-sweep':{peak:.57, wind:[-.12,-.57,.16,-.027,-.017], hit:[.12,.52,-.16,-.06,.029], echo:[-.04,-.16,.07,.006,.005], idle:[.024,.07,.026,.006,.008]},
 'kilnback-stamp':{peak:.41, wind:[-.21,.032,-.025,.114,-.034], hit:[.19,-.018,.026,-.105,.051], echo:[-.065,.008,-.022,.031,-.017], idle:[.016,.009,.018,.012,.003]},
 'kilnback-vent':{peak:.32, wind:[-.19,.107,.051,.021,-.069], hit:[.17,-.16,-.075,.035,.087], echo:[-.079,.065,.035,-.013,-.028], idle:[.016,.009,.018,.012,.003]},
 'loomstalker-snip':{peak:.28, wind:[-.082,-.265,-.19,-.110,-.04], hit:[.166,.26,.15,-.044,.095], echo:[-.041,-.086,-.076,.024,-.024], idle:[.029,.024,.023,.011,.006]},
 'loomstalker-thread':{peak:.48, wind:[.14,.096,.035,-.114,-.103], hit:[-.162,-.075,-.039,-.068,.165], echo:[.065,.02,.029,.012,-.052], idle:[.029,.024,.023,.011,.006]},
 'trunnion-rail':{peak:.43, wind:[-.089,-.018,.014,-.03,-.087], hit:[.095,.036,-.023,-.047,.106], echo:[-.042,-.011,.009,.009,-.038], idle:[.013,.004,.011,.005,.002]},
 'trunnion-spade':{peak:.52, wind:[.12,.034,-.039,-.044,-.078], hit:[-.159,-.037,.038,-.049,.091], echo:[.058,.018,-.012,.009,-.032], idle:[.013,.004,.011,.005,.002]},
 'ray-sweep':{peak:.61, wind:[.20,-.35,.29,-.028,-.018], hit:[-.19,.38,-.43,.040,.042], echo:[.06,-.135,.146,-.017,-.012], idle:[.048,.045,.08,.027,.009]},
 'ray-fold':{peak:.33, wind:[-.32,.053,-.17,.045,-.029], hit:[.47,-.04,.18,-.05,.075], echo:[-.12,.017,-.075,.024,-.023], idle:[.048,.045,.08,.027,.009]},
};
const rest={
 bellrook:data['rook-nod'].idle,kilnback:data['kilnback-stamp'].idle,loomstalker:data['loomstalker-snip'].idle,trunnion:data['trunnion-rail'].idle,lanternray:data['ray-fold'].idle,
};
export const ENEMY_MOTION_IDS=Object.freeze(Object.keys(data));
export function sampleEnemyPose(id,frame,time=0,out={},reduced=false){
 const idle=rest[id]??rest.trunnion;
 const clock=Number.isFinite(time)?time:0;
 const u=clamp(frame?.phaseProgress);
 const p=data[frame?.move?.id],phase=frame?.phase;
 let a=0,b=0,c=0,idleMix=1;
 if(p){
  if(phase==='windup'){
   // A visible initial weight catch, late gather, and short pre-release hold.
   // The fast machines reveal their tell earlier than the freight chassis.
   const bias=p.peak<.40?.08:.17;
   a=sample([[0,0],[bias,-.06],[.68,.75],[.91,1],[1,1]],u);
  }else if(phase==='active'){
   a=1-soften(clamp(u/(p.peak*.78)));
   b=sample([[0,0],[p.peak,1],[1,.66]],u);
  }else if(phase==='recovery'){
   b=.66*(1-soften(clamp(u/.56)));
   c=sample([[0,0],[.45,1],[.73,-.16],[1,0]],u);
  }
  idleMix=1-clamp(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))*.92);
 }
 const small=reduced?0:.55*idleMix;
 const breathe=Math.sin(clock*1.85);
 const steer=Math.sin(clock*.73+.43);
 if(reduced)c*=.18;
 const amount=reduced?.76:1;
 const mix=(j,micro)=>amount*(p?a*p.wind[j]+b*p.hit[j]+c*p.echo[j]:0)+small*idle[j]*micro;
 out.rx=mix(0,breathe);out.ry=mix(1,steer);out.rz=mix(2,-breathe);out.dy=mix(3,.5+.5*breathe);out.dz=mix(4,steer);
 out.load=a;out.drive=b;out.echo=c;
 out.fan=id==='lanternray'?small*.5*steer+.31*a-.42*b+.16*c:0;
 return out;
}
