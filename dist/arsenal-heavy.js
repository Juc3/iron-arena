import {transferHeavyPacket} from './heavy-packet-transfer.js';
/**
 * Iron Arena • Concept-first ceremonial artifacts.
 * Original fictional digital inventory props; all coordinates are game units.
 * Five baked, batched models from the generated concept sheets, using shared PBR
 * weathering and authored relief. No collision/timing/input policy lives here.
 */
export const HEAVY_PROP_IDS=Object.freeze(['carillon-maul','caldera-axe','lantern-glaive','gateward','rift-talons']);
const titles={'carillon-maul':'Carillon Maul','caldera-axe':'Caldera Axe','lantern-glaive':'Lantern Glaive','gateward':'Gateward','rift-talons':'Rift Talons'};
const cache=new WeakMap(), PI=Math.PI, TAU=2*PI;
const palette={
 bronze:0x996439, brass:0xd5a26a, edge:0xc4a07d, darkBronze:0x50311d,
 graphite:0x393a3d, ash:0x515159, charcoal:0x1f2023, red:0x812f22,
 terra:0x6d3426, bone:0xcfc0a3, salt:0xe1d2b8, faded:0xaaa18f, leather:0x322927,
 jade:0x22594e, moss:0x458168, violet:0x4c2874, plum:0x663c8b,
 purple:0xc47cfa, lilac:0xe2bafa, warm:0xffaf43, magma:0xff7020,
 lemon:0xffd37a, green:0x8cff9e, crystalGreen:0x53c884, crystalLilac:0xa575da,
 paleCrystal:0xeedaff
};
// Four generated albedo surface studies and their baked relief derivatives
// live locally with the game. TextureLoader returns a stable Texture immediately;
// its asynchronous image update doesn't require rebuilding either the material or
// geometry. Node-only audits use neutral placeholders and make no visual claims.
const materialSets=new WeakMap();
const projected={
 'carillon-bell':{box:[892,230,1077,393],uv:(x,y)=>[984+(x-(x<0?-.206:.206))*570,230+(.868-y)*650]},
 'carillon-yoke':{box:[907,150,1284,337],uv:(x,y)=>[1095+x*548,150+(.942-y)*724]},
 'carillon-shaft':{box:[1069,327,1123,750],uv:(x,y)=>[1096+x*547,327+(.57-y)*479]},
 'carillon-finial':{box:[1018,750,1175,902],uv:(x,y)=>[1095+x*730,825-(y+.361)*1050]},
 'carillon-clapper':{box:[958,371,1007,419],uv:(x,y)=>[982+(x-(x<0?-.206:.206))*515,395-(y-.607)*605],glow:.32},
 'carillon-bell-side':{box:[1350,232,1508,391],uv:(x,y,z)=>[1428+z*515,236+(.868-y)*600]},
 'carillon-finial-side':{box:[1390,735,1466,906],uv:(x,y,z)=>[1428+z*1550,825-(y+.361)*1200]},
 'carillon-side':{box:[1352,100,1509,405],uv:(x,y,z)=>[1430+z*523,100+(1.014-y)*747]},
 'caldera-head':{box:[1096,62,1401,414],uv:(x,y)=>[1307-x*552,62+(1.008-y)*809]},
 'caldera-shaft':{box:[1269,348,1340,752],uv:(x,y)=>[1306+x*666,348+(.67-y)*410]},
 'caldera-finial':{box:[1268,741,1350,889],uv:(x,y)=>[1309+x*680,810-(y+.344)*1030]},
 'caldera-side':{box:[968,65,1039,380],uv:(x,y,z)=>[1003+z*690,65+(1.008-y)*733]},
 'caldera-orb':{box:[1285,317,1322,355],uv:(x,y)=>[1303+x*407,336-(y-.721)*431],luminous:true},
 'lantern-head':{box:[992,22,1284,301],uv:(x,y)=>[1140+x*891,22+(1.588-y)*708]},
 'lantern-shaft':{box:[1132,345,1171,837],uv:(x,y)=>[1151+x*540,345+(.94-y)*360]},
 'lantern-crystal':{box:[1157,135,1204,204],uv:(x,y)=>[1181+(x-.026)*500,167-(y-1.412)*448],luminous:true},
 'lantern-neck':{box:[1102,263,1197,379],uv:(x,y)=>[1151+x*535,267+(1.279-y)*526]},
 'lantern-finial':{box:[1120,829,1184,972],uv:(x,y)=>[1152+x*501,833+(-.410-y)*997]},
 'lantern-side':{box:[1382,20,1467,321],uv:(x,y,z)=>[1424+z*920,20+(1.588-y)*735]},
 'gate-front':{box:[1182,26,1592,410],uv:(x,y)=>[1387+x*539,216-y*497]},
 'gate-back':{box:[1177,420,1600,835],uv:(x,y)=>[1387+x*542,628-y*526]},
 'gate-side':{box:[971,79,1083,832],uv:(x,y,z)=>[1027+(z-.129)*358,454-y*996]},
 'gate-orb':{box:[1371,198,1404,231],uv:(x,y)=>[1387+x*565,215-y*565],luminous:true},
 'rift-cuff':{box:[1165,23,1356,263],uv:(x,y)=>[1260+(x-.017)*768,31+(y-.074)*724]},
 'rift-orb':{box:[1254,208,1281,239],uv:(x,y)=>[1267+(x-.032)*500,225+(y-.364)*550],luminous:true},
 'rift-side':{box:[1160,445,1358,710],uv:(x,y,z)=>[1258+z*480,453+(y-.074)*811]},

};
const ordinary={
 metal:['bronze',.52,.67,.90], shell:['charcoal',.24,.82,.84],
 ceramic:['ceramic',.06,.83,.95], redPaint:['burgundy',.28,.78,.86], grip:['charcoal',.01,.91,.35]
};
function neutral(T,normal=false){
 const t=new T.DataTexture(new Uint8Array(normal?[128,128,255,255]:[255,255,255,255]),1,1);t.needsUpdate=true;return t;
}
function getSet(T){if(!materialSets.has(T))materialSets.set(T,{mats:{},maps:new Map(),records:new Map()});return materialSets.get(T);}
// Stable texture identity allows one transient image load to be retried
// without invalidating other selected artifacts or cached materials.
const HEAVY_ASSET_TIMEOUT=12000;
function ensureMap(T,r){
 if(r.status==='ready')return Promise.resolve(true);
 if(r.status==='loading')return r.pending;
 r.status='loading';
 r.pending=new Promise(resolve=>{
  let finished=false;
  const finish=(ok,image)=>{
   if(finished)return;finished=true;clearTimeout(timer);
   if(ok){r.texture.image=image;r.texture.needsUpdate=true;r.status='ready';}
   else r.status='failed';
   resolve(ok);
  };
  const timer=setTimeout(()=>finish(false),HEAVY_ASSET_TIMEOUT);
  try{new T.ImageLoader().load(r.url,image=>finish(true,image),undefined,()=>finish(false));}
  catch{finish(false);}
 });
 return r.pending;
}
function getMat(T,key){
 const set=getSet(T);
 if(set.mats[key])return set.mats[key];
 function tex(kind,type,projection=false){
  const k=kind+'/'+type;if(set.maps.has(k))return set.maps.get(k);
  const color=type==='color'||type==='projection';
  let t;
  if(typeof document==='undefined'){t=neutral(T,!color);if(color)t.colorSpace=T.SRGBColorSpace;}
  else{
   t=new T.Texture();
   const record={texture:t,url:new URL('./arsenal/materials/heavy-'+kind+'-'+type+'.webp',import.meta.url).href,status:'idle',pending:null};
   set.records.set(t,record);ensureMap(T,record);
   t.wrapS=t.wrapT=projection?T.ClampToEdgeWrapping:T.RepeatWrapping;
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;
   if(color)t.colorSpace=T.SRGBColorSpace;
  }
  set.maps.set(k,t);return t;
 }
 const std=(kind,metalness,roughness,bump)=>new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,map:tex(kind,'color'),normalMap:tex(kind,'normal'),metalness,roughness,normalScale:new T.Vector2(bump,bump)});
 let mat;
 if(ordinary[key])mat=std(...ordinary[key]);
 else if(projected[key]){
  const map=tex(key,'projection',true);
  mat=new T.MeshStandardMaterial({vertexColors:false,color:0xffffff,map,normalMap:tex(key,'relief',true),metalness:.26,roughness:.75,normalScale:new T.Vector2(.82,.82),emissive:0xffffff,emissiveMap:map,emissiveIntensity:projected[key].glow??(projected[key].luminous?.85:.17)});
 }else if(key==='bell-interior')mat=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,map:tex('bronze','color'),normalMap:tex('bronze','normal'),normalScale:new T.Vector2(.60,.60),metalness:.42,roughness:.77,emissive:0x77360e,emissiveIntensity:.20});
 else if(key==='rift-facet'){const map=tex('rift-facet','color');mat=new T.MeshPhysicalMaterial({color:0xffffff,map,normalMap:tex('rift-facet','normal'),metalness:.06,roughness:.19,clearcoat:.35,clearcoatRoughness:.26,normalScale:new T.Vector2(.44,.44),emissive:0xffffff,emissiveMap:map,emissiveIntensity:.36});}
 else if(key==='crystal')mat=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,metalness:.14,roughness:.18,emissive:0x37104f,emissiveIntensity:.48});
 else if(key==='jadeCrystal')mat=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,metalness:.09,roughness:.20,emissive:0x075728,emissiveIntensity:.42});
 else if(key==='hot')mat=new T.MeshBasicMaterial({vertexColors:true,color:0xffffff,toneMapped:false});
 else throw Error('Unknown ceremonial material '+key);
 mat.name='Foundry heavy | '+key;set.mats[key]=mat;return mat;
}
export async function heavyTexturesReady(T,id=null){
 // Optional prewarm can target one artifact. Audit calls without an ID
 // intentionally await all authored 3D surface textures before capture.
 const set=getSet(T),needed=new Set();
 if(id){
  const model=createHeavyProp(T,id);
  model.traverse(object=>{
   if(!object.isMesh)return;
   for(const key of ['map','normalMap','emissiveMap']){
    const r=set.records.get(object.material[key]);if(r)needed.add(r);
   }
  });
 }else{
  for(const key of [...Object.keys(ordinary),...Object.keys(projected),'rift-facet','bell-interior'])getMat(T,key);
  for(const r of set.records.values())needed.add(r);
 }
 return (await Promise.all([...needed].map(r=>ensureMap(T,r)))).every(Boolean);
}
function template(T,id){
 const batches=new Map(),root=new T.Group(),rotY=new T.Matrix4().makeRotationY(-PI/2);
 root.name=titles[id];let clockHead=false,liftRiftCuff=false,projection=null,projectionSide=null,bellWide=false,lanternNeck=false,gateBody=false;
 function add(role,c,g,x=0,y=0,z=0,o={}){
  if(role==='shell'&&(c==='terra'||c==='red'))role='redPaint';
  if(projection&&role!=='hot')role=projection;
  const {rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,section='base'}=o;
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv'),indices=g.index;
  const key=section+'/'+role;let b=batches.get(key);
  if(!b)batches.set(key,b={role,section,p:[],n:[],uv:[],rgb:[],index:[]});
  const baseVertex=b.p.length/3;
  const sideRole=projected[role]&&projectionSide?projectionSide:null;
  let sideB=null,sideBase=0,sideFacing=null;
  if(sideRole){
   const k=section+'/'+sideRole;sideB=batches.get(k);
   if(!sideB)batches.set(k,sideB={role:sideRole,section,p:[],n:[],uv:[],rgb:[],index:[]});
   sideBase=sideB.p.length/3;sideFacing=new Float32Array(p.count);
  }
  const mx=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
  if(clockHead)mx.premultiply(rotY);
  if(liftRiftCuff)mx.premultiply(new T.Matrix4().makeTranslation(0,.172,0));
  const nm=new T.Matrix3().getNormalMatrix(mx),v=new T.Vector3(),normal=new T.Vector3(),rgb=new T.Color(typeof c==='string'?palette[c]:c);
  const oxide=role==='hot'?0:role==='crystal'||role==='jadeCrystal'?.20:.23;
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(mx);normal.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
   const projX=clockHead?v.z:v.x,projY=v.y,projZ=clockHead?-v.x:v.z;
   if(sideFacing){const nx=clockHead?normal.z:normal.x,nz=clockHead?-normal.x:normal.z;sideFacing[i]=Math.abs(nx)-Math.abs(nz)*.85;}
   if(id==='carillon-maul'&&clockHead&&v.y>.45){
    if(bellWide){const cx=v.z<0?-.206:.206;v.z=cx+(v.z-cx)*1.07;v.x*=1.07;normal.x/=1.07;normal.z/=1.07;}
    v.y=1.015-(1.015-v.y)*1.13;normal.y/=1.13;normal.normalize();
   }
   if(id==='caldera-axe'&&clockHead&&v.y>.45){
    v.y=1.014-(1.014-v.y)*1.28;normal.y/=1.28;normal.normalize();
   }
   if(id==='lantern-glaive'&&v.y>=1.24&&!lanternNeck){
    const t=Math.min(1,Math.max(0,(v.y-1.24)/.045)),wide=1+.72*t*t*(3-2*t);
    v.x*=wide;normal.x/=wide;v.y=1.594-(1.594-v.y)*1.43;normal.y/=1.43;normal.normalize();
   }
   if(lanternNeck)v.y-=.155;
   if(id==='lantern-glaive'&&v.y<-.413){v.y=-.413+(v.y+.413)*1.24;normal.y/=1.24;normal.normalize();}
   if(gateBody&&v.z>.032){v.z=.032+(v.z-.032)*.63;normal.z/=.63;normal.normalize();}
   const patina=1-oxide*(.50+.27*Math.sin(v.y*69.9+v.x*27.4-v.z*31.1)+.13*Math.sin(v.x*93.6-v.z*54.6+v.y*31)+.10*Math.cos(v.z*119.8+v.y*29));
   b.p.push(v.x,v.y,v.z);b.n.push(normal.x,normal.y,normal.z);
   if(role==='crystal'||role==='jadeCrystal'){
    const facet=.52+.48*Math.abs(Math.sin(normal.x*6.1+normal.y*4.7+normal.z*9.4)),gleam=Math.pow(Math.abs(Math.cos(normal.x*4.2-normal.z*7.1)),8)*.28;
    b.rgb.push(rgb.r*facet+gleam*.56,rgb.g*facet+gleam*.56,rgb.b*facet+gleam*.52);
   }else b.rgb.push(rgb.r*patina,rgb.g*patina,rgb.b*patina);
   if(projected[role]){
    const {box,uv:project}=projected[role],q=project(projX,projY,projZ);
    b.uv.push(Math.max(0,Math.min(1,(q[0]-box[0])/(box[2]-box[0]))),Math.max(0,Math.min(1,1-(q[1]-box[1])/(box[3]-box[1]))));
   }else if(uv){const scale=g.type==='ExtrudeGeometry'?3.2:1;b.uv.push(uv.getX(i)*scale,uv.getY(i)*scale);}
   else b.uv.push(v.x*2.6+v.y*1.4,v.z*2.6+v.y*1.8);
   if(sideB){
    sideB.p.push(v.x,v.y,v.z);sideB.n.push(normal.x,normal.y,normal.z);sideB.rgb.push(1,1,1);
    const {box,uv:project}=projected[sideRole],q=project(projX,projY,projZ);
    sideB.uv.push(Math.max(0,Math.min(1,(q[0]-box[0])/(box[2]-box[0]))),Math.max(0,Math.min(1,1-(q[1]-box[1])/(box[3]-box[1]))));
   }
  }
  // Preserve original indices, skip collapsed source triangles. This avoids
  // expanding and hashing every repeated vertex on iPhone's main thread.
  const count=indices?.count??p.count;
  for(let i=0;i<count;i+=3){
   const ia=baseVertex+(indices?indices.getX(i):i),ib=baseVertex+(indices?indices.getX(i+1):i+1),ic=baseVertex+(indices?indices.getX(i+2):i+2);
   const u=ia*3,v=ib*3,w=ic*3,
    ax=b.p[v]-b.p[u],ay=b.p[v+1]-b.p[u+1],az=b.p[v+2]-b.p[u+2],
    bx=b.p[w]-b.p[u],by=b.p[w+1]-b.p[u+1],bz=b.p[w+2]-b.p[u+2];
   if((ay*bz-az*by)**2+(az*bx-ax*bz)**2+(ax*by-ay*bx)**2>1e-20){
    const sa=ia-baseVertex,sb=ib-baseVertex,sc=ic-baseVertex;
    if(sideB&&(sideFacing[sa]+sideFacing[sb]+sideFacing[sc])/3>.18)sideB.index.push(sa+sideBase,sb+sideBase,sc+sideBase);
    else b.index.push(ia,ib,ic);
   }
  }
  g.dispose();
 }
 function panel(role,c,pts,d,b,x=0,y=0,z=0,o={}){
  const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)));
  for(const opening of o.holes??[])sh.holes.push(new T.Path(opening.map(p=>new T.Vector2(...p))));
  const g=new T.ExtrudeGeometry(sh,{depth:d,steps:1,curveSegments:1,bevelEnabled:b>0,bevelThickness:b*.65,bevelSize:b,bevelSegments:id==='carillon-maul'?1:2}).translate(0,0,-d/2);
  add(role,c,g,x,y,z,o);
 }
 function tube(role,c,r1,r2,h,x,y,z,o={},s=16){add(role,c,new T.CylinderGeometry(r1,r2,h,s),x,y,z,o);}
 function bead(role,c,r,x,y,z,o={},detail=0){add(role,c,new T.IcosahedronGeometry(r,detail),x,y,z,o);}
 function ring(role,c,r,t,x,y,z,o={},arc=TAU,n=32){add(role,c,new T.TorusGeometry(r,t,id==='carillon-maul'?5:6,id==='carillon-maul'?Math.max(12,Math.floor(n*.83)):n,arc),x,y,z,o);}
 function curve(role,c,pts,r,o={},segments=16){if(id==='carillon-maul')segments=Math.max(4,Math.floor(segments*.76));add(role,c,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),segments,r,5,false),0,0,0,o);}
 function rod(role,c,a,b,r,s=10){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a));const mid=new T.Vector3(...a).addScaledVector(d,.5);
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));
  tube(role,c,r,r,d.length(),mid.x,mid.y,mid.z,{rx:e.x,ry:e.y,rz:e.z},s);
 }
 function lathe(role,c,profile,x=0,y=0,z=0,o={},segments=24){
  const g=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),segments);
  if(o.flipFaces){const idx=g.index.array,n=g.attributes.normal.array;for(let i=0;i<idx.length;i+=3){const b=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=b;}for(let i=0;i<n.length;i++)n[i]=-n[i];}
  add(role,c,g,x,y,z,o);
 }
 function oval(role,c,x,y,z,rx,ry,rz=0){
  // A faceted sculptural foil in the object's XY plane.
  panel(role,c,[[0,-1],[-.45,-.55],[-.64,0],[-.39,.56],[0,1],[.39,.56],[.64,0],[.45,-.55]].map(([u,v])=>[u*rx,v*ry]),.003,.001,x,y,z,{rz});
 }
 function laurel(x,y,z,w,h,sign=1){
  // Raised symbolic laurel relief. Broad leaf shapes remain readable at phone zoom.
  const a=[[0,0],[.32,.16],[.57,.43],[.68,.75],[.62,1]].map(([u,v])=>[x+sign*u*w,y+v*h,z]);
  curve('metal','darkBronze',a,.0028,{},8);
  for(let i=0;i<4;i++){
   const t=(i+.55)/4.7, u=Math.sin(t*PI*.78)*.62;
   const px=x+sign*u*w,py=y+t*h;
   oval('metal','brass',px+sign*.013,py,z,.012*h/.11,.027*h/.11,-sign*.64);
   if(i>0)oval('metal','edge',px-sign*.009,py-.005,z+.001,.009*h/.11,.022*h/.11,sign*.64);
  }
 }
 function medallion(x,y,z,r,hot='warm'){
  tube('metal','darkBronze',r*1.08,r*1.1,r*.40,x,y,z,{rx:PI/2},20);
  ring('metal','brass',r*.84,r*.115,x,y,z+r*.22,{},TAU,22);
  bead('hot',hot,r*.60,x,y,z+r*.27,{sz:.48},1);
 }
 function grip(y0,y1,r=.041){
  tube('grip','charcoal',r*.98,r*.98,y1-y0,0,(y0+y1)/2,0,{},14);
  const loops=Math.max(4,Math.round((y1-y0)/.06));
  const pts=Array.from({length:loops*8+1},(_,i)=>{
    const t=i/(loops*8),a=TAU*loops*t;
    return [r*.98*Math.cos(a),y0+(y1-y0)*t,r*.98*Math.sin(a)];
  });
  curve('grip','leather',pts,.006,{},loops*12);
 }

 function ribbon(y0,y1,r,color='red',turns=6){
  const p=[],uv=[],ix=[],segments=turns*12,width=.017;
  for(let i=0;i<=segments;i++){
   const t=i/segments,a=t*TAU*turns,y=y0+(y1-y0)*t;
   for(const sign of [-1,1]){p.push(r*Math.cos(a),y+sign*width*.5,r*Math.sin(a));uv.push(t*6,sign<0?0:1);}
  }
  for(let i=0;i<segments;i++){const j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add('shell',color,g);
 }
 function annulus(rx,ry,irx,iry,depth,x,y,z){
  const shape=new T.Shape();shape.absellipse(0,0,rx,ry,0,TAU,false,0);
  const hole=new T.Path();hole.absellipse(0,0,irx,iry,0,TAU,true,0);shape.holes.push(hole);
  const g=new T.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2}).translate(0,0,-depth*.5);
  add('metal','bronze',g,x,y,z);
 }
 function collar(y,r=.056,h=.027,color='brass'){
  tube('metal','darkBronze',r*.97,r*.97,h*1.16,0,y,0,{},16);
  tube('metal',color,r,r,h*.56,0,y,0,{},16);
  ring('metal','edge',r*.94,.0035,0,y+h*.40,0,{rx:PI/2},TAU,20);
 }
 function decorativeShaft(y0,y1,r=.041){
  grip(y0,y1,r);
  collar(y0,r*1.22,.023);collar(y1,r*1.22,.024);
  for(let i=1;i<=2;i++)collar(y0+(y1-y0)*i/3,r*1.12,.014,'bronze');
 }
 function cageArch(x,y,z,w,h,depth=.012,side=1){
  // Gothic Roman-fantasy miniature arch in relief, with a graphite shadow inset.
  const p=[[-w*.5,0],[-w*.5,h*.62],[-w*.34,h*.85],[0,h], [w*.34,h*.85],[w*.5,h*.62],[w*.5,0]];
  panel('shell','charcoal',p,depth,.001,x,y,z);
  curve('metal','brass',p.map(([u,v])=>[x+u,y+v,z+side*.008]),.0026,{},10);
 }
 switch(id){
 case 'carillon-maul':{
  // Art identity: paired flared bells, visible cavities, center shrine,
  // double halo crest, medallion grip and ivory-ring counterweight.
  projection='carillon-shaft';grip(-.312,.53,.041);projection=null;
  ribbon(-.287,.48,.044,'red',5);
  lathe('metal','darkBronze',[[.043,.527],[.052,.552],[.057,.585],[.066,.62],[.079,.658],[.087,.701],[.078,.736]]);
  for(const [y,r] of [[.544,.052],[.626,.068],[.692,.082],[-.307,.049]])collar(y,r,.023);
  // The source's broad circular finial remains open. Oval scaling in the
  // compact grip rig retains clear negative space and real bevel thickness.
  clockHead=true;projection='carillon-finial';projectionSide='carillon-finial-side';
  annulus(.098,.064,.066,.041,.034,0,-.361,0);
  projection=null;projectionSide=null;
  ring('metal','bronze',.055,.007,0,-.361,.019,{sx:1.70,sy:1.10},TAU,28);
  ring('metal','edge',.036,.004,0,-.361,.020,{sx:1.85,sy:1.13},TAU,24);
  for(const side of [-1,1]){
   projection='carillon-finial';
   panel('ceramic','bone',[[-.025,-.029],[.025,-.029],[.03,.001],[.021,.018],[-.022,.018],[-.03,.001]],.008,.003,0,-.309,side*.018);
   projection=null;
  }
  clockHead=false;
  // Head uses the family's existing quarter-turn for the contact-axis framing.
  clockHead=true;
  // Sculpted stepped crossbar and central shrine cap.
  const beam=[[-.338,.846],[-.33,.896],[-.255,.896],[-.245,.923],[-.164,.923],[-.157,.94],[.157,.94],[.164,.923],[.245,.923],[.255,.896],[.33,.896],[.338,.846],[.27,.832],[.215,.851],[.13,.855],[.084,.802],[.084,.70],[-.084,.70],[-.084,.802],[-.13,.855],[-.215,.851],[-.27,.832]];
  projection='carillon-side';panel('metal','darkBronze',beam,.111,.006);projection=null;
  projection='carillon-yoke';
  for(const side of [-1,1])panel('shell','graphite',beam.map(([x,y])=>[x*.965,.82+(y-.82)*.95]),.009,.003,0,0,side*.058);
  projection=null;
  for(const side of [-1,1]){
   curve('metal','brass',[[side*.32,.875,.066],[side*.25,.896,.066],[side*.18,.919,.066],[side*.08,.925,.066],[0,.925,.066]],.009,{},16);
   curve('metal','bronze',[[side*.306,.842,-.065],[side*.20,.856,-.065],[side*.127,.878,-.065],[side*.07,.817,-.065]],.007,{},12);
   projection='carillon-yoke';panel('ceramic','bone',[[side*.174,.909],[side*.115,.902],[side*.076,.878],[side*.061,.851],[side*.107,.86]],.004,.001,0,0,.063);projection=null;
   for(let k=0;k<3;k++){
    const xx=side*(.103+.014*k),yy=.906-.014*k;
    curve('hot','magma',[[xx,yy,.069],[xx+side*.011,yy-.012,.07],[xx+side*.005,yy-.019,.071]],.0018,{},5);
   }
  }
  ring('metal','brass',.101,.006,0,.908,0,{},PI,28);
  ring('metal','bronze',.067,.006,0,.908,0,{},PI,22);
  rod('metal','brass',[0,.92,0],[0,1.003,0],.006);
  for(const s of [-1,1]){
   let x=s*.206;bellWide=true;
   // Closed curved lathe profile doubles back on itself to create actual visible
   // bell cavity, rather than an opaque cone. Distinct relief sits outside it.
   const p=[[.052,.868],[.058,.839],[.079,.824],[.092,.812],[.097,.763],[.105,.710],[.124,.666],[.143,.637],[.146,.620],[.136,.616],[.124,.625],[.120,.642],[.098,.691],[.087,.75],[.078,.805],[.05,.816],[.05,.868],[.052,.868]];
   projection='carillon-bell';projectionSide='carillon-bell-side';lathe('metal','bronze',p.slice(0,9),x,0,0,{flipFaces:true});projection=null;projectionSide=null;
   lathe('bell-interior','darkBronze',[p[8],...p.slice(9),p[0]],x,0,0,{flipFaces:true});
   tube('metal','darkBronze',.069,.085,.022,x,.82,0);
   for(const [y,r] of [[.8,.096],[.775,.101],[.661,.134],[.64,.146]])ring('metal','brass',r,.004,x,y,0,{rx:PI/2},TAU,30);
   // Ivory panels around bell lips, accented with arch-shaped strips.
   projection=null;
   for(let k=0;k<10;k++){
    const a=k*TAU/10, rr=.130, pts=[[-.029,-.012],[.029,-.012],[.027,.013],[.015,.022],[-.015,.022],[-.027,.013]];
    panel('ceramic','bone',pts,.008,.002,x+rr*Math.sin(a),.654,rr*Math.cos(a),{ry:a});
    panel('shell','darkBronze',[[-.011,-.012],[-.011,.005],[0,.014],[.011,.005],[.011,-.012]],.004,.001,x+(rr+.006)*Math.sin(a),.654,(rr+.006)*Math.cos(a),{ry:a});
   }
   projection=null;
   // Recessed dark patina line and relief vines above the engraved base band.
   for(let k=0;k<8;k++){
    const a=k*TAU/8,co=Math.cos(a),si=Math.sin(a);
    const pts=[[x+.093*si,.799,.093*co],[x+.098*si,.764,.098*co],[x+.110*si,.707,.110*co]];
    curve('metal','darkBronze',pts,.0028,{},8);
    if(k%2===0)curve('hot','magma',[[x+.098*si,.761,.098*co],[x+.104*si,.737,.104*co],[x+.116*si,.698,.116*co]],.0016,{},8);
   }
   // Glowing suspended clapper (visual only), molded helmet relief and wreath.
   projection='carillon-clapper';bead('metal','darkBronze',.043,x,.607,0,{sy:.85,section:'carillon-chime'},2);projection=null;
   bead('hot','warm',.017,x,.599,.032,{sz:.45,section:'carillon-chime'});
   ring('hot','magma',.114,.0017,x,.648,0,{rx:PI/2},TAU,24);
   projection='carillon-bell';
   for(const face of [-1,1]){
    const z=face*.102;
    bead('metal','bronze',.045,x,.758,z,{sx:.66,sy:1.12,sz:.39},1);
    panel('metal','darkBronze',[[-.025,.015],[-.018,.035],[.020,.035],[.027,.016],[.014,.005],[-.015,.005]],.006,.002,x,.769,z+face*.017);
    panel('metal','brass',[[-.027,.035],[0,.048],[.027,.035],[.031,.019],[.018,.021],[.016,.005],[-.010,.005],[-.018,.021],[-.031,.019]],.006,.002,x,.769,z+face*.021);
    panel('metal','brass',[[-.014,.009],[.015,.009],[.009,-.017],[0,-.025],[-.009,-.017]],.005,.002,x,.743,z+face*.019);
    laurel(x-.013,.704,z+face*.008,.088,.095,-1);laurel(x+.013,.704,z+face*.008,.088,.095,1);
    curve('hot','magma',[[x,.735,face*.113],[x+.005,.709,face*.125],[x,.687,face*.137]],.003,{},8);
   }
   projection=null;bellWide=false;
  }
  cageArch(0,.716,.067,.083,.14,.013);
  curve('hot','warm',[[0,.753,.085],[0,.825,.085]],.006,{},8);
  clockHead=false;
  collar(.57,.060,.031);
  projection='carillon-shaft';medallion(0,.235,.044,.026);projection=null;
  break;
 }
 case 'caldera-axe':{
  // Solid high-relief obsidian crescent. Three raised, irregular terraces,
  // ivory shard rows, inlaid molten arc, Roman arcade and amber hub.
  clockHead=true;projection='caldera-shaft';grip(-.308,.64,.041);projection=null;
  ribbon(-.287,.59,.043,'bronze',5);clockHead=false;
  for(const y of [-.304,.58,.635])collar(y,.052,.024);
  lathe('metal','bronze',[[.042,.539],[.051,.56],[.055,.585],[.063,.611],[.061,.634],[.049,.653]]);
  for(const [y,r] of [[.557,.052],[.614,.062]])collar(y,r,.018);
  clockHead=true;projection='caldera-finial';bead('metal','darkBronze',.075,0,-.344,0,{sx:.79,sy:.89,sz:.68},2);projection=null;
  clockHead=false;
  for(const z of [-1,1]){
   bead('shell','terra',.048,0,-.338,z*.041,{sx:.72,sy:.72,sz:.38},1);
   curve('hot','magma',[[0,-.369,z*.060],[-.007,-.347,z*.061],[.008,-.328,z*.061],[0,-.309,z*.06]],.003,{},10);
  }
  clockHead=true;
  const p=[[-.075,.683],[-.015,.706],[.035,.742],[.062,.77],[.087,.824],[.087,.867],[.068,.915],[.03,.952],[-.028,.98],[.085,1.008],[.185,1.005],[.264,.979],[.326,.93],[.367,.863],[.379,.798],[.366,.724],[.341,.665],[.296,.615],[.225,.58],[.236,.621],[.244,.665],[.218,.705],[.17,.729],[.112,.73],[.065,.71],[.016,.673],[-.025,.661],[-.072,.671],[-.117,.70],[-.139,.748],[-.118,.775],[-.098,.745],[-.099,.704]];
  projection='caldera-side';panel('metal','darkBronze',p,.083,.006);projection=null;
  projection='caldera-head';
  for(const side of [-1,1])panel('shell','graphite',p.map(([x,y])=>[x*.98,.8+(y-.8)*.976]),.008,.003,0,0,side*.046);
  projection=null;
  for(const side of [-1,1]){
   const z=side*.052;
   projection='caldera-head';
   // Crisp molten edge is a deliberately art-only energy effect.
   const rim=[[.035,.978,z],[.09,.999,z],[.185,.994,z],[.262,.97,z],[.322,.922,z],[.361,.862,z],[.371,.802,z],[.358,.726,z],[.335,.667,z],[.292,.617,z],[.23,.585,z]];
   for(const [a,b,r] of [[0,3,.0045],[3,6,.0034],[6,9,.0048],[9,11,.0027]]){
    curve('hot','magma',rim.slice(a,b),r,{},Math.max(6,(b-a)*6));
   }
   for(const [a,b] of [[1,3],[5,7],[8,10]])curve('hot','lemon',rim.slice(a,b),.0015,{},7);
   // Weathered red lower armor and arched bronze terrace trim.
   panel('metal','bronze',[[.023,.728],[.119,.777],[.225,.785],[.291,.759],[.322,.699],[.297,.647],[.253,.612],[.264,.665],[.242,.723],[.174,.751],[.102,.736],[.055,.692]],.014,.003,0,0,z);
   panel('shell','terra',[[.027,.727],[.121,.769],[.225,.777],[.287,.75],[.309,.704],[.294,.66],[.267,.633],[.273,.669],[.25,.723],[.175,.744],[.103,.73],[.061,.696]],.010,.004,0,0,z+side*.011);
   for(let i=0;i<2;i++){
    let yy=.80+i*.07;
    const arc=[[.085,yy-.04,z+side*.014],[.163,yy+.015,z+side*.014],[.233,yy+.023,z+side*.014],[.293,yy+.004,z+side*.014]];
    curve('metal','brass',arc,.006,{},13);
    for(let k=0;k<4;k++){let x=.122+.043*k;let y=yy-.028+.044*Math.sin(k/3*PI*.75);cageArch(x,y,z+side*.009,.026,.033,.009,side);}
   }
   const shards=[[[.080,.952],[.133,.973],[.185,.968],[.191,.948],[.152,.929],[.106,.931]],
    [[.184,.939],[.239,.958],[.282,.937],[.297,.914],[.266,.9],[.219,.912]],
    [[.263,.887],[.315,.899],[.341,.861],[.333,.837],[.282,.847]],
    [[.285,.821],[.328,.828],[.349,.799],[.327,.77],[.292,.781]],
    [[.287,.737],[.321,.748],[.329,.722],[.303,.69],[.28,.708]]];
   for(let i=0;i<shards.length;i++){
    panel('ceramic',i%2?'salt':'bone',shards[i],.012,.003,0,0,z+side*.015);
    const s=shards[i],a=s[0],b=s[2],c=s.at(-1);
    curve('metal','darkBronze',[[a[0],a[1],z+side*.024],[(a[0]+b[0])*.5+.008,(a[1]+b[1])*.5,z+side*.024],[c[0],c[1],z+side*.023]],.0014,{},7);
   }
   for(let i=0;i<4;i++){
    const yy=.795+.044*i;curve('hot','magma',[[.127+.01*i,yy,z+side*.010],[.181+.017*i,yy+.011,z+side*.012],[.206+.023*i,yy-.002,z+side*.010]],.0027,{},9);
   }
   laurel(.261,.66,z+side*.019,.069,.074,-1);laurel(-.051,.687,z+side*.014,.064,.065,-1);
   projection=null;
  }
  for(const side of [-1,1]){
   tube('metal','darkBronze',.062,.062,.031,0,.721,side*.058,{rx:PI/2},24);
   ring('metal','brass',.045,.008,0,.721,side*.075,{},TAU,26);
   projection='caldera-orb';bead('jadeCrystal','warm',.042,0,.721,side*.079,{sz:.45},2);projection=null;
  }
  clockHead=false;
  break;
 }
 case 'lantern-glaive':{
  // Art silhouette: tall dark shaft, green jade teardrop pommel, ivory
  // collar, architectural crescent cage, crystalline luminous center.
  projection='lantern-shaft';grip(-.41,.94,.032);projection=null;
  // Preserve original socket thickness at both fixed grip stations.
  for(const y of [0,.31]){
   projection='lantern-shaft';tube('grip','charcoal',.044,.044,.12,0,y,0,{},12);projection=null;
   for(const e of [-.058,.058])collar(y+e,.050,.016);
  }
  for(const y of [-.36,.55,.94])collar(y,.044,.02);
  projection='lantern-finial';lathe('metal','bronze',[[.018,-.544],[.036,-.526],[.042,-.508],[.024,-.49],[.022,-.438],[.027,-.411],[.024,-.410]]);
  lathe('shell','jade',[[.026,-.528],[.047,-.510],[.059,-.481],[.057,-.46],[.041,-.435],[.023,-.416]]);
  projection=null;
  for(let k=0;k<6;k++){
   const a=k*TAU/6;
   curve('metal','brass',[[.023*Math.sin(a),-.531,.023*Math.cos(a)],[.059*Math.sin(a),-.479,.059*Math.cos(a)],[.022*Math.sin(a),-.417,.022*Math.cos(a)]],.004,{},10);
  }
  collar(-.417,.044,.02);
  // Broad crescent negative space opens to +X; kept near pike's original head scale.
  const cres=[[-.137,1.45],[-.151,1.49],[-.122,1.536],[-.073,1.568],[-.011,1.588],[.049,1.583],[.106,1.554],[.150,1.504],[.119,1.524],[.069,1.542],[.018,1.545],[-.025,1.53],[-.052,1.498],[-.072,1.45],[-.072,1.39],[-.051,1.342],[-.015,1.31],[.04,1.301],[.090,1.316],[.135,1.355],[.151,1.386],[.135,1.329],[.095,1.286],[.034,1.259],[-.032,1.258],[-.093,1.289],[-.135,1.34],[-.149,1.391]];
  const arches=[-.118,-.092].map(cx=>[[cx-.008,1.364],[cx+.008,1.364],[cx+.008,1.420],[cx+.005,1.428],[cx,1.432],[cx-.005,1.428],[cx-.008,1.420]]);
  projection='lantern-side';panel('metal','darkBronze',cres,.069,.0025,0,0,0,{holes:arches});projection=null;
  projection='lantern-head';
  for(const side of [-1,1])panel('shell','jade',cres.map(([x,y])=>[x*.978,1.42+(y-1.42)*.97]),.006,.001,0,0,side*.037,{holes:arches.map(a=>a.map(([x,y])=>[x*.978,1.42+(y-1.42)*.97]))});
  projection=null;
  for(const s of [-1,1]){
   projection='lantern-head';
   curve('metal','brass',cres.map(([x,y])=>[x,y,s*.043]).concat([[cres[0][0],cres[0][1],s*.043]]),.005,{},60);
   laurel(-.067,1.473,s*.046,.047,.068,1);laurel(-.077,1.301,s*.046,.055,.060,1);
   // Sculptural helmet crest relief, matching the art's Roman guardian theme.
   bead('metal','brass',.035,-.091,1.478,s*.041,{sx:.72,sy:.93,sz:.30},1);
   panel('metal','edge',[[0,.036],[-.032,.020],[-.030,-.004],[-.017,.003],[0,.017],[.024,.001],[.034,.018],[.023,.032]],.006,.002,-.093,1.495,s*.052);
   // Open architecture: three separate columns leave a true see-through space.
   for(let k=-1;k<=1;k++){
    const x=-.105+k*.026;
    projection=null;
    rod('metal','bronze',[x,1.353,s*.037],[x,1.439,s*.037],.007,10);
    for(let y of [1.352,1.438])tube('metal','brass',.011,.010,.012,x,y,s*.037,{},10);
   }
   projection=null;
  }
  // Inner luminous crystal with pointed facets and layered lantern crown.
  {
   const pts=[[-.005,1.342],[.023,1.383],[.039,1.437],[.030,1.479],[.009,1.482]];
   // Distinct asymmetric tapered shard faces rather than rounded primitive.
   const data=[],rings=pts.map(([r,y],i)=>Array.from({length:6},(_,j)=>{
    const a=j*TAU/6+i*.17,rad=Math.max(.0015,r);
    return [.026+Math.cos(a)*rad*(1+.10*Math.sin(j*4+i)),y,.013*Math.sin(i*.8)+Math.sin(a)*rad*.79];
   }));
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++){
    const k=(j+1)%6;data.push(...rings[i][j],...rings[i+1][j],...rings[i][k],...rings[i][k],...rings[i+1][j],...rings[i+1][k]);
   }
   for(let j=1;j<5;j++){data.push(...rings[0][0],...rings[0][j],...rings[0][j+1],...rings.at(-1)[0],...rings.at(-1)[j+1],...rings.at(-1)[j]);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();
   projection='lantern-crystal';add('jadeCrystal','crystalGreen',g,0,0,0,{section:'lantern-crystal'});projection=null;
   for(const j of [0,2,4])curve('hot','green',rings.map(r=>r[j]),.0016,{section:'lantern-crystal'},12);
  }
  ring('metal','brass',.038,.004,.026,1.49,0,{rx:PI/2},TAU,18);
  ring('metal','bronze',.033,.004,.026,1.505,0,{rx:PI/2},TAU,18);
  for(let k=0;k<6;k++){
   const a=k*TAU/6;
   rod('metal','brass',[.026+.036*Math.sin(a),1.488,.036*Math.cos(a)],[.026+.019*Math.sin(a),1.521,.019*Math.cos(a)],.0028,8);
  }
  rod('metal','bronze',[.026,1.521,0],[.018,1.548,0],.004);
  ring('metal','darkBronze',.021,.006,.026,1.336,0,{rx:PI/2},TAU,18);
  rod('metal','bronze',[.026,1.343,0],[.026,1.302,0],.006);
  lanternNeck=true;collar(1.063,.054,.034,'bronze');
  projection=null;lathe('ceramic','bone',[[.040,1.078],[.064,1.103],[.066,1.134],[.062,1.168],[.043,1.185]]);
  projection='lantern-neck';lathe('metal','bronze',[[.038,1.183],[.053,1.213],[.056,1.239],[.057,1.27]]);
  for(const side of [-1,1]){
   projection='lantern-neck';panel('shell','jade',[[-.045,1.187],[-.071,1.235],[-.085,1.279],[-.033,1.284],[-.015,1.22]],.015,.003,0,0,side*.030);
   projection=null;curve('metal','brass',[[-.041,1.184,side*.035],[-.061,1.228,side*.042],[-.084,1.278,side*.04]],.004,{},12);
  }
  projection=null;for(const y of [1.088,1.17,1.203])collar(y,y>1.2?.052:.062,.014);

  lanternNeck=false;
  break;
 }
 case 'gateward':{
  // Shield's dominant art motif: dark 8-way face, smaller bronze spiral
  // central medallion with amber glow, embossed helmet and golden laurel.
  // Thick red-inlaid corner pads interrupt the ivory perimeter silhouette.
  gateBody=true;
  const point=(r,a)=>[r*Math.sin(a),r*Math.cos(a)];
  const outline=Array.from({length:8},(_,i)=>point(.374,(i+.5)*TAU/8));
  projection='gate-side';panel('metal','darkBronze',outline,.071,.010,0,0,.095);projection=null;
  panel('shell','graphite',outline.map(([x,y])=>[x*.98,y*.98]),.056,.006,0,0,.133);
  const z=.196;
  for(let k=0;k<8;k++){
   projection='gate-front';
   const q=outline[k],r=outline[(k+1)%8],n=[(q[0]+r[0])*.5,(q[1]+r[1])*.5],a=Math.atan2(n[1],n[0])-PI/2;
   const mix=(p,t)=>[p[0]*t+n[0]*(1-t),p[1]*t+n[1]*(1-t)];
   const l=mix(q,.92),rr=mix(r,.92),p0=l.map(v=>v*.305),p1=rr.map(v=>v*.305),p2=rr.map(v=>v*.875),p3=l.map(v=>v*.875);
   panel('metal','darkBronze',[p0,p1,p2,p3],.015,.004,0,0,z-.014);
   panel('shell','graphite',[p0.map(v=>v*.97),p1.map(v=>v*.97),p2.map(v=>v*.979),p3.map(v=>v*.979)],.015,.003,0,0,z+.001);
   for(const t of [0,1]){
    const pa=t?p1:p0,pb=t?p2:p3;
    curve('metal','bronze',[[pa[0],pa[1],z+.012],[pb[0],pb[1],z+.012]],.0036,{},6);
   }
   // Two linear perimeter strips meet a stepped art block. Their isolated
   // surfaces are beveled depth solids, not flat outlines.
   const topA=q.map(v=>v*.93),topB=r.map(v=>v*.93),inA=q.map(v=>v*.84),inB=r.map(v=>v*.84);
   panel('ceramic','bone',[topA,topB,inB,inA],.025,.004,0,0,.205);
   curve('metal','brass',[[q[0]*.973,q[1]*.973,.218],[r[0]*.973,r[1]*.973,.218]],.004,{},7);
   const [cx,cy]=n;
   const rot=(x,y)=>[cx+x*Math.cos(a)-y*Math.sin(a),cy+x*Math.sin(a)+y*Math.cos(a)];
   const pad=[[-.071,-.028],[-.076,.004],[-.050,.021],[.050,.021],[.076,.004],[.071,-.028]].map(([u,v])=>rot(u,v));
   projection=null;panel('metal','bronze',pad,.061,.005,0,0,.118);
   panel('metal','brass',pad.map(([u,v])=>[cx+(u-cx)*.91,cy+(v-cy)*.88]),.050,.003,0,0,.144);
   projection='gate-front';
   const red=[[-.053,-.027],[-.049,.007],[.049,.007],[.053,-.027]].map(([u,v])=>rot(u,v));
   panel('shell','red',red,.018,.003,0,0,.195);
   // Edge bolts connect the segmented trim visually.
   for(const u of [-.054,.054]){
    const p=rot(u,.001);
    bead('metal','bronze',.009,p[0],p[1],.221,{sz:.45},1);
   }
   for(const e of [p2,p3])bead('metal','bronze',.012,e[0]*.91,e[1]*.91,z+.015,{sz:.51},1);
   // Art laurels point outward from the hub. Gold foliage is long enough
   // to read at isometric zoom, with an embossed center stem.
   if(Math.abs(n[0])>.05||n[1]<0){
    const toward=new T.Vector2(n[0],n[1]).normalize();
    const origin=new T.Vector2(n[0]*.39,n[1]*.39);
    for(const side of [-1,1]){
     const local=(u,v)=>[origin.x+u*Math.cos(a)-v*Math.sin(a),origin.y+u*Math.sin(a)+v*Math.cos(a),z+.017];
     const path=[[0,0],[side*.019,.035],[side*.027,.073],[side*.014,.118]].map(([u,v])=>local(u,v));
     curve('metal','darkBronze',path,.0028,{},10);
     for(let i=0;i<5;i++){
      const v=.015+i*.021,u=side*(.004+.024*Math.sin(i/4*PI*.8)),p=local(u,v);
      oval('metal',i%2?'edge':'brass',p[0]+side*.002*Math.cos(a),p[1]+side*.002*Math.sin(a),p[2]+.004,.011,.020,a-side*.72);
     }
    }
   }
  }
  projection='gate-front';
  // Top centered Roman crest and raised ceremonial helmet silhouette.
  const helmY=.239,helmZ=.215;
  const helm=[[-.047,.012],[-.045,.033],[-.021,.047],[.022,.047],[.047,.031],[.044,.008],[.022,-.005],[.021,-.035],[.010,-.053],[-.012,-.045],[-.020,-.014],[-.031,-.004]];
  panel('metal','darkBronze',helm,.012,.005,0,helmY,helmZ);
  panel('metal','brass',helm.map(([x,y])=>[x*.91,y*.91]),.010,.004,0,helmY,helmZ+.009);
  panel('metal','darkBronze',[[-.031,.012],[.031,.012],[.020,-.002],[.007,.003],[-.006,-.017],[-.015,-.002],[-.024,-.004]],.006,.001,0,helmY,helmZ+.017);
  for(let i=0;i<9;i++){
   const a0=PI*.06+PI*.88*i/9,a1=PI*.06+PI*.88*(i+1)/9;
   const p=[[.047*Math.cos(a0),.047*Math.sin(a0)],[.077*Math.cos(a0),.077*Math.sin(a0)],[.077*Math.cos(a1),.077*Math.sin(a1)],[.047*Math.cos(a1),.047*Math.sin(a1)]];
   panel('metal',i%2?'bronze':'brass',p,.011,.002,0,helmY+.020,helmZ+.007);
  }
  projection=null;
  const hub=.103;
  tube('metal','darkBronze',hub,hub*1.06,.025,0,0,.232,{rx:PI/2},28);
  ring('metal','bronze',hub*.95,.007,0,0,.252,{},TAU,28);
  ring('metal','brass',hub*.83,.0048,0,0,.258,{},TAU,28);
  for(let i=0;i<12;i++){
   const a=i*TAU/12,radii=[.030,.046,.065,.082,.090];
   const path=radii.map((r,j)=>[r,a+(j/4)*.69]);
   const pts=path.map(([r,t],j)=>[r*Math.cos(t-.065-j*.012),r*Math.sin(t-.065-j*.012)])
    .concat([...path].reverse().map(([r,t],j)=>[r*Math.cos(t+.10+(4-j)*.012),r*Math.sin(t+.10+(4-j)*.012)]));
   panel('metal','bronze',pts,.013,.003,0,0,.258,{section:'gate-swirl'});
  }
  tube('metal','darkBronze',.036,.036,.013,0,0,.267,{rx:PI/2},20);
  ring('metal','edge',.030,.005,0,0,.277,{},TAU,20);
  projection='gate-orb';bead('jadeCrystal','warm',.027,0,0,.284,{sz:.50},2);projection=null;
  projection='gate-back';panel('metal','bronze',outline.map(p=>p.map(v=>v*.94)),.006,.001,0,0,.053);projection=null;
  // Rear relief ribs, medallion and leather straps; plate rear is in front
  // of the same unchanged transverse grip station.
  projection='gate-back';ring('metal','bronze',.064,.007,0,0,.047,{},TAU,22);
  for(let i=0;i<8;i++){
   const a=i*TAU/8;
   const p=point(.072,a),q=point(.285,a);
   rod('metal','bronze',[p[0],p[1],.052],[q[0],q[1],.050],.0064,10);
  }
  for(const sign of [-1,1]){
   curve('metal','bronze',[[sign*.106,-.24,.046],[sign*.143,-.1,.044],[sign*.138,.10,.044],[sign*.107,.24,.046]],.012,{},14);
   // Actual bowed strap profile with open gap near its center.
   const y0=-.117,y1=.117;
   const pts=[],uv=[],ix=[];
   for(let j=0;j<=10;j++){
    const t=j/10,y=y0+(y1-y0)*t,z=.036-.045*Math.sin(t*PI);
    pts.push(sign*.163-.024,y,z-.002,sign*.163+.024,y,z-.002,
      sign*.163+.022,y,z+.003,sign*.163-.022,y,z+.003);
    uv.push(0,t,1,t,1,t,0,t);
    if(j<10){for(let k=0;k<4;k++){const i=j*4+k,q=j*4+(k+1)%4;ix.push(i,i+4,q,q,i+4,q+4);}}
   }
   ix.push(0,1,2,0,2,3,40,42,41,40,43,42);
   const gl=new T.BufferGeometry();gl.setAttribute('position',new T.Float32BufferAttribute(pts,3));gl.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gl.setIndex(ix);gl.computeVertexNormals();
   add('grip','leather',gl);
   curve('metal','darkBronze',[[sign*.14,y0,.035],[sign*.14,0,-.010],[sign*.14,y1,.035]],.004,{},12);
   curve('metal','darkBronze',[[sign*.187,y0,.035],[sign*.187,0,-.010],[sign*.187,y1,.035]],.004,{},12);
   for(const y of [-.124,.124])panel('metal','brass',[[-.033,-.014],[.033,-.014],[.033,.014],[-.033,.014]],.014,.004,sign*.16,y,.033);
  }
  projection=null;gateBody=false;
  tube('grip','charcoal',.037,.037,.186,0,0,0,{rz:PI/2},12);
  for(const x of [-.096,.096]){
   tube('metal','darkBronze',.038,.038,.018,x,0,0,{rz:PI/2},12);
   rod('metal','darkBronze',[x,0,.012],[x,0,.048],.012,10);
  }
  break;
 }
 case 'rift-talons':{
  // Distinct from a blade-on-handle silhouette: a real hollow ornate cuff
  // surrounding the existing hand grip, with three hovering claw projections.
  // The underlying rod still seats on the old rig's grip station.
  grip(-.066,.082,.031);
  liftRiftCuff=true;
  const cx=.017;
  const cuff=[[.057,-.098],[.067,-.091],[.080,-.062],[.086,-.023],[.078,.020],[.084,.071],[.105,.112],[.108,.16],[.097,.203],[.084,.216],[.071,.208],[.085,.164],[.085,.12],[.067,.087],[.062,.02],[.070,-.029],[.062,-.064],[.052,-.091],[.057,-.098]];
  projection='rift-cuff';projectionSide='rift-side';lathe('metal','darkBronze',cuff.slice(0,10),cx,0,0,{},26);projection=null;projectionSide=null;
  lathe('metal','darkBronze',[cuff[9],...cuff.slice(10),cuff[0]],cx,0,0,{},26);
  // Open lip and wide ornamental bronze ring with laurel crest.
  for(const [y,r] of [[-.088,.065],[-.057,.078],[.164,.108],[.207,.084]])ring('metal','brass',r,.0055,cx,y,0,{rx:PI/2},TAU,28);
  for(let k=0;k<10;k++){
   const q=k*TAU/10;
   // small gilded leaf reliefs run round the open base, not a flat tube image.
   panel('metal',k%2?'bronze':'edge',[[-.020,-.008],[-.009,-.013],[.023,.009],[.009,.015],[-.005,.007]],.005,.001,cx+.073*Math.sin(q),-.073,.073*Math.cos(q),{ry:q,rz:.31});
  }
  // Cream fractured outer armor, central purple window, architectural tier.
  for(const side of [-1,1]){
   projection='rift-cuff';
   const z=side*.086;
   const border=[[-.073,-.048],[-.090,.015],[-.081,.070],[-.055,.125],[-.035,.184],[.045,.200],[.082,.162],[.092,.107],[.068,.064],[.060,-.008],[.033,-.050]];
   panel('metal','bronze',border,.016,.004,cx,0,z);
   panel('ceramic','bone',[[-.074,-.040],[-.081,.017],[-.063,.052],[-.015,.029],[.029,-.015],[.024,-.052]],.012,.003,cx,0,z+side*.011);
   panel('ceramic','salt',[[-.043,.112],[-.035,.169],[.013,.192],[.052,.174],[.056,.139],[.011,.109]],.013,.004,cx,0,z+side*.012);
   panel('shell','violet',[[-.053,.052],[-.056,.106],[-.014,.131],[.032,.102],[.065,.073],[.048,.032],[.015,.012]],.012,.003,cx,0,z+side*.014);
   curve('metal','brass',[[cx-.065,.049,z+side*.018],[cx-.069,.103,z+side*.018],[cx-.016,.142,z+side*.018],[cx+.037,.11,z+side*.017],[cx+.069,.073,z+side*.018]],.004,{},16);
   for(let k=0;k<4;k++){
    const x=-.036+k*.023;
    curve('hot','purple',[[cx+x,.050,z+side*.022],[cx+x+.014,.078,z+side*.022],[cx+x,.108,z+side*.022]],.0019,{},7);
   }
   // Roman arcade visible across the upper cuff edge.
   for(let k=0;k<4;k++)cageArch(cx-.055+.035*k,.171,z+side*.013,.028,.023,.006,side);
   laurel(cx-.021,-.018,z+side*.021,.055,.056,-1);
   laurel(cx+.036,.055,z+side*.023,.047,.067,1);
   tube('metal','darkBronze',.036,.036,.015,cx+.015,.192,z+side*.025,{rx:PI/2},20);
   ring('metal','brass',.028,.0045,cx+.015,.192,z+side*.034,{},TAU,20);
   projection='rift-orb';bead('crystal','purple',.024,cx+.015,.192,z+side*.038,{sz:.55},2);projection=null;
   projection='rift-cuff';
   projection=null;
  }
  liftRiftCuff=false;
  // Separate curved crystalline claws. Six radial vertices per section
  // preserve faceted gradients and visible thickness from every angle.
  for(let k=0;k<3;k++){
   const x=-.062+k*.083, start=.373+.009*(k%2), length=[.235,.290,.247][k],hook=[.075,.124,.091][k];
   const rings=Array.from({length:13},(_,i)=>{
    const t=i/12,w=(1-t)**.8*(.029+(k===1?.007:0))+.0015;
    const xx=x+[-.032,.015,.041][k]*Math.sin(t*PI)+[.052,.114,.073][k]*t*t+.026*Math.sin(t*PI*.5);
    const yy=start+length*t,zz=(k-1)*.026+.054*Math.sin(t*PI*1.26);
    return Array.from({length:6},(_,j)=>[xx+Math.cos(j*TAU/6)*w,yy,zz+Math.sin(j*TAU/6)*w*.78]);
   });
   const data=[],uv=[];
   function tri(a,b,c,ua,ub,uc){data.push(...a,...b,...c);uv.push(...ua,...ub,...uc);}
   const ul=(j,i)=>[j/6,(i/12)*1.25+k*.17];
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<6;j++){
    const q=(j+1)%6,a=rings[i][j],b=rings[i][q],c=rings[i+1][j],d=rings[i+1][q];tri(a,c,b,ul(j,i),ul(j,i+1),ul(j+1,i));tri(b,c,d,ul(j+1,i),ul(j,i+1),ul(j+1,i+1));
   }
   for(let i=0;i<6;i++){
    let j=(i+1)%6;
    tri([x,start,(k-1)*.026],rings[0][i],rings[0][j],[.5,0],ul(i,0),ul(i+1,0));
    const end=rings.at(-1);tri(end[j],end[i],[end.reduce((s,p)=>s+p[0],0)/6,end[0][1],end.reduce((s,p)=>s+p[2],0)/6],ul(i+1,12),ul(i,12),[.5,1.25]);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
   add('rift-facet',k===1?'lilac':'crystalLilac',g,0,0,0,{section:'rift-light'});
   curve('hot','lilac',rings.map(p=>p[0]),.0017,{section:'rift-light'},24);
   curve('hot','purple',rings.filter((_,i)=>i%2===0).map(p=>p[3]),.0019,{section:'rift-light'},20);
   for(let i=1;i<rings.length-2;i+=2){
    for(const f of [1,4]){
     curve('hot',i%4===1?'lilac':'purple',[rings[i][f],rings[i+1][(f+1)%6],rings[i+2][f]],.0012,{section:'rift-light'},5);
    }
   }
  }
  break;
 }

 }
 const nodes=new Map([['base',root]]);
 const motion=[];
 const details={
  'carillon-maul':[{'name':'carillon-chime','mode':'float','axis':'y','amplitude':.003,'speed':1.8}],
  'lantern-glaive':[{'name':'lantern-crystal','mode':'float','axis':'y','amplitude':.006,'speed':1.3}],
  'gateward':[{'name':'gate-swirl','mode':'rotate','axis':'z','speed':.22}],
  'rift-talons':[{'name':'rift-light','mode':'float','axis':'y','amplitude':.003,'speed':1.9}]
 }[id]??[];
 for(const d of details){const node=new T.Group();node.name=d.name;root.add(node);nodes.set(d.name,node);motion.push({...d,base:0});}
 if(motion.length)root.userData.arsenalIdleMotion=motion;
 for(const [key,b] of batches){
  if(!b.index.length)continue;
  const used=new Uint8Array(b.p.length/3);for(const i of b.index)used[i]=1;
  const count=used.reduce((a,v)=>a+v,0);
  if(count<used.length){
   const remap=new Int32Array(used.length),p=[],n=[],rgb=[],uv=[];
   for(let i=0;i<used.length;i++)if(used[i]){
    remap[i]=p.length/3;p.push(b.p[i*3],b.p[i*3+1],b.p[i*3+2]);n.push(b.n[i*3],b.n[i*3+1],b.n[i*3+2]);rgb.push(b.rgb[i*3],b.rgb[i*3+1],b.rgb[i*3+2]);uv.push(b.uv[i*2],b.uv[i*2+1]);
   }
   b.index=b.index.map(i=>remap[i]);b.p=p;b.n=n;b.rgb=rgb;b.uv=uv;
  }
  const g0=new T.BufferGeometry();g0.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g0.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g0.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g0.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
  const g=g0;g.setIndex(b.index);
  g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,getMat(T,b.role));mesh.name=key;mesh.castShadow=false;mesh.receiveShadow=b.role!=='hot';(nodes.get(b.section)??root).add(mesh);
 }
 return root;
}
export function createHeavyProp(T,id,{mirror=false}={}){
 if(!HEAVY_PROP_IDS.includes(id))throw new RangeError('Unknown heavy concept: '+id);
 let byId=cache.get(T);if(!byId){byId=new Map();cache.set(T,byId);}
 if(!byId.has(id))byId.set(id,template(T,id));
 const p=byId.get(id).clone(true);if(mirror)p.scale.x=-1;
 p.userData.armamentId=id; p.userData.conceptId=id;return p;
}

// Offline art packets: same authored depth meshes, quantized only below
// visible precision. Browser selects one model at a time and decodes that
// packet; no whole-roster startup fetch and no mesh primitive construction.
const primeCache=new WeakMap();
function readPacked(bytes,record,count,stride,scale,integer=false){
 if(!record||!Number.isSafeInteger(record.offset)||!Number.isSafeInteger(record.length)||record.offset<0||record.length<0||record.offset+record.length>bytes.length)
  throw Error('Invalid visual packet range');
 const values=integer?new Uint32Array(count):new Float32Array(count),last=new Int32Array(stride);
 let at=record.offset,end=at+record.length;
 for(let i=0;i<count;i++){
  let v=0,mul=1,steps=0,c;
  do{
   if(at>=end||steps++>5)throw Error('Truncated visual packet varint');
   c=bytes[at++];v+=(c&127)*mul;mul*=128;
  }while(c&128);
  const d=v%2?-(v+1)/2:v/2,j=i%stride,n=last[j]+d;
  if(!Number.isSafeInteger(n)||n< -2147483648||n>2147483647||integer&&n<0)throw Error('Invalid visual packet number');
  last[j]=n;values[i]=n/scale;
 }
 if(at!==end)throw Error('Trailing visual packet bytes');
 return values;
}
export function decodeHeavyPacket(T,buffer,expectedId){
 const data=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);
 if(data.length>8_000_000||data.length<10||String.fromCharCode(...data.subarray(0,4))!=='IAH1')throw Error('Invalid heavy visual packet');
 const n=new DataView(data.buffer,data.byteOffset,data.byteLength).getUint32(4,true);
 if(n<2||n>65536||8+n>=data.length)throw Error('Invalid heavy visual packet header');
 const header=JSON.parse(new TextDecoder().decode(data.subarray(8,8+n))),payload=data.subarray(8+n);
 if(header.id!==expectedId||!HEAVY_PROP_IDS.includes(header.id)||!Array.isArray(header.meshes)||header.meshes.length<1||header.meshes.length>24)throw Error('Wrong heavy visual packet');
 const root=new T.Group(),groups=new Map([['base',root]]);
 root.name=titles[header.id];
 if(Array.isArray(header.motion))root.userData.arsenalIdleMotion=header.motion.map(d=>({...d}));
 for(const m of header.meshes){
  if(!Number.isSafeInteger(m.count)||m.count<3||m.count>100000||!Number.isSafeInteger(m.indexCount)||m.indexCount<3||m.indexCount%3||m.indexCount>200000)throw Error('Invalid heavy visual packet mesh');
  const position=readPacked(payload,m.arrays.position,m.count*3,3,1e6),
   normal=readPacked(payload,m.arrays.normal,m.count*3,3,32767),
   uv=m.arrays.uv?readPacked(payload,m.arrays.uv,m.count*2,2,65536):null,
   color=m.arrays.color?readPacked(payload,m.arrays.color,m.count*3,3,65535):null,
   indices=readPacked(payload,m.arrays.index,m.indexCount,1,1,true);
  let max=0;for(let i=0;i<indices.length;i++){if(indices[i]>=m.count)throw Error('Visual packet index exceeds vertex count');max=Math.max(max,indices[i]);}
  const meshGeom=new T.BufferGeometry();
  meshGeom.setAttribute('position',new T.BufferAttribute(position,3));meshGeom.setAttribute('normal',new T.BufferAttribute(normal,3));
  if(uv)meshGeom.setAttribute('uv',new T.BufferAttribute(uv,2));if(color)meshGeom.setAttribute('color',new T.BufferAttribute(color,3));
  meshGeom.setIndex(new T.BufferAttribute(max<65536?new Uint16Array(indices):indices,1));
  meshGeom.computeBoundingBox();meshGeom.computeBoundingSphere();
  if(!groups.has(m.group)){if(typeof m.group!=='string'||m.group.length>50)throw Error('Invalid heavy visual group');const g=new T.Group();g.name=m.group;groups.set(m.group,g);root.add(g);}
  const mat=getMat(T,m.key);if(mat.vertexColors&&!color||mat.map&&!uv)throw Error('Missing required heavy shader attribute');
  const mesh=new T.Mesh(meshGeom,mat);mesh.name=m.name;mesh.castShadow=false;mesh.receiveShadow=m.key!=='hot';groups.get(m.group).add(mesh);
 }
 return root;
}
export function cacheHeavyPacket(T,id,buffer){
 let byId=cache.get(T);if(!byId){byId=new Map();cache.set(T,byId);}
 const root=decodeHeavyPacket(T,buffer,id);byId.set(id,root);return root;
}
async function fetchHeavyPacket(id){
 const result=await transferHeavyPacket(id,new URL('./arsenal-models/heavy/',import.meta.url),{timeout:HEAVY_ASSET_TIMEOUT});
 return result?.bytes??null;
}
export async function primeHeavy(T,id){
 if(!HEAVY_PROP_IDS.includes(id))return false;
 let byId=cache.get(T);if(!byId){byId=new Map();cache.set(T,byId);}
 if(typeof document==='undefined'){if(!byId.has(id))byId.set(id,template(T,id));return true;}
 let jobs=primeCache.get(T);if(!jobs){jobs=new Map();primeCache.set(T,jobs);}
 if(jobs.has(id))return jobs.get(id);
 const job=(async()=>{
  try{
   if(!byId.has(id)){
    const packet=await fetchHeavyPacket(id);
    if(!packet)return false;
    cacheHeavyPacket(T,id,packet);
   }
   // All required source material maps for the selected model are already
   // requested by decode. Do not commit equipment while textures are missing.
   return await heavyTexturesReady(T,id);
  }catch{return false;}
 })();
 jobs.set(id,job);
 const ok=await job;if(!ok)jobs.delete(id);return ok;
}
