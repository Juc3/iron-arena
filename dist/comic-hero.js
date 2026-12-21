// Original Ink & Brass geometry: authored facet borders and shape accents.
// Fits the existing rigid joints; never alters handling, sockets or pose.
export function makeComicHero(T,hero){
 const {head,legs}=hero.rig;
 const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.92,metalness:.04});
 material.name='Praetor · painted comic armor';const groups=[];
 function cap(joint,label,ring,{side=1,colors,centre,ink=[],tilt=0, shoulder=false}){
  // Preserve the outer silhouette while clearing the torso on cross-body moves.
  if(shoulder){
   const xOut=x=>.091+(x-.033)*(.271-.091)/(.271-.033);
   ring=ring.map(([x,y,z])=>[xOut(x),y,z]);centre=[xOut(centre[0]),centre[1],centre[2]];
   ink=ink.map(([color,...coords])=>[color,...coords.map(([x,z])=>[xOut(x),z])]);
  }
  const p=[],c=[],tint=new T.Color();
  const push=(a,b,d,h)=>{tint.setHex(h);for(const [x,y,z] of [a,b,d]){p.push(x*side,y,z);c.push(tint.r,tint.g,tint.b);}};
  function face(a,b,d,h,up=true){const n=(b[2]-a[2])*(d[0]-a[0])-(b[0]-a[0])*(d[2]-a[2]);if((n*side>=0)!==up)[b,d]=[d,b];push(a,b,d,h);}
  const inner=(s,dy)=>ring.map(([x,y,z])=>[centre[0]+(x-centre[0])*s,y+dy,centre[2]+(z-centre[2])*s]);
  const mid=inner(.885,.009),core=inner(.806,.012);
  const bottom=ring.map(([x,y,z])=>[x,y-.037,z]),floor=[centre[0],Math.min(...bottom.map(x=>x[1]))-.002,centre[2]];
  const wall=(a,b,d)=>side<0?push(a,d,b,colors.wall):push(a,b,d,colors.wall);
  for(let i=0;i<ring.length;i++){
   const n=(i+1)%ring.length;
   wall(ring[i],bottom[i],bottom[n]);wall(ring[i],bottom[n],ring[n]);
   face(ring[i],ring[n],mid[n],colors.bevel);face(ring[i],mid[n],mid[i],colors.bevel);
   face(mid[i],mid[n],core[n],colors.ink);face(mid[i],core[n],core[i],colors.ink);
   face(core[i],core[n],centre,colors.segments[i%colors.segments.length]);face(bottom[i],bottom[n],floor,colors.wall,false);
  }
  const inkHullVertexCount=p.length/3;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();
  const probe=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),sample=new T.Vector3();
  for(const [color,...coords] of ink){
   const v=[];for(const [x,z] of coords){ray.set(sample.set(x*side,.78,z),down);const h=ray.intersectObject(probe,false)[0];if(h)v.push([x,h.point.y+.002,z]);}
   if(v.length===3)face(...v,color);
  }
  probe.material.dispose();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();if(tilt)geo.rotateX(tilt);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name=label;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.comicHeroPanel=true;mesh.userData.inkHullVertexCount=inkHullVertexCount;
  joint.add(mesh);groups.push(mesh);
 }
 const K=0x211c27;
 cap(head,'COMIC · rake-cut visor crown',
  [[-.114,.239,.147],[.114,.239,.147],[.141,.249,.077],[.101,.303,-.080],[.060,.342,-.170],[-.056,.342,-.173],[-.107,.302,-.086],[-.140,.252,.069]],{
  centre:[-.003,.320,-.018],colors:{wall:0x263740,bevel:0xc15c40,ink:K,segments:[0xefaf69,0xb54639,0xc95f47,0x906363,0x793443,0xa8463c,0xc8593b,0xdd7851]},
  ink:[[K,[-.063,.019],[.074,.020],[-.057,.005]],[0xffe0a3,[-.022,-.103],[.014,-.153],[-.002,-.102]],[0xffdfaa,[.026,.077],[.086,.053],[.053,.054]]]});
 for(const {s,shoulder} of legs)cap(shoulder,'COMIC · '+(s<0?'amber sentinel':'teal service')+' pauldron',
  [[.041,.085,.111],[.149,.097,.122],[.238,.044,.070],[.271,.002,-.051],[.214,.066,-.163],[.111,.111,-.185],[.057,.116,-.126],[.033,.104,-.035]],{
  side:s,shoulder:true,centre:[.132,.143,-.038],colors:s<0?
   {wall:0x473031,bevel:0xde7751,ink:K,segments:[0xcb8152,0xa84f34,0x943b31,0xd77b55,0xefac64,0xe2a369,0xc16e4e,0xc6815d]}:
   {wall:0x213940,bevel:0x7ea4a0,ink:K,segments:[0x88b0a5,0x417d82,0x32606e,0x568b90,0x85b5b4,0xb1c2ae,0x769590,0x6b9a99]},
  ink:[[0xffe6ae,[.080,-.099],[.130,-.142],[.110,-.094]],[0xffe6ae,[.109,-.073],[.169,-.122],[.142,-.066]],[K,[.130,-.033],[.210,-.088],[.177,-.042]],[K,[.150,.034],[.217,.046],[.183,.018]]]});
 // Single angled silhouette panel below each knee, with a large identification
 // slash visible from the default rear-quarter camera. Ankles stay clear.
 for(const {s,knee} of legs)cap(knee,'COMIC · tapered calf shield',[
  [.043,.156,-.102],[.148,.154,-.105],[.170,.139,-.162],
  [.136,.146,-.319],[.079,.157,-.343],[.039,.154,-.286]
 ],{side:s,tilt:-Math.PI/2,centre:[.103,.190,-.223],colors:s<0?
  {wall:0x312329,bevel:0xc0714e,ink:K,segments:[0xc4754c,0x9f4c35,0xac6141,0x7a3d32,0xa9593c,0xbe7547]}:
  {wall:0x202e38,bevel:0x779a9f,ink:K,segments:[0x689197,0x3d6777,0x4a7a87,0x466474,0x63818a,0x779e9e]},
  ink:[[0xffe1a6,[.066,-.194],[.135,-.238],[.075,-.231]],[K,[.088,-.269],[.127,-.284],[.092,-.278]]]});
 return {groups,set(enabled){for(const mesh of groups)mesh.visible=!!enabled;},stats:()=>({panels:groups.length,extraPasses:0,triangles:groups.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)})};
}
