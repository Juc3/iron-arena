import {registerEclipsePhotoClone} from './eclipse-photo-materials.js';
// Scenic exterior only. All reachable movement, attacks, lock-on and
// navigation remain inside the existing arena. No shadow or update callbacks.
export const HORIZON_RADIUS = 512;
export const HORIZON_SECTORS = 80;
const TAU = Math.PI * 2;
const RINGS = [0, 13, 22, 24.75, 26.25, 28.5, 31, 35, 40, 46, 54, 64, 76, 92, 112, 138, 174, 232, 340, HORIZON_RADIUS];
const smooth = (a, b, value) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const waves = (x, z) => .51 * Math.sin(x * .097 + z * .038) +
  .32 * Math.sin(z * .144 - x * .064) + .17 * Math.cos((x + z) * .271);
export function horizonHeight(x, z) {
  const r = Math.hypot(x, z);
  // Constant and just beneath the 26 m original floor at the underlap.
  // The hills live beyond that ring and cannot intersect practice markings.
  const outer = smooth(26.3, 57, r), far = smooth(75, 142, r);
  const drop = .07 * smooth(26.3, 32, r);
  return -.027 - drop - outer * (.72 + .80 * waves(x, z)) +
    far * (1.08 * Math.sin(x * .043 - z * .017) + .73 * Math.cos(z * .051 + x * .02));
}
function diskMaterial(parent) {
  let legacy, eclipse;
  parent.traverse?.(o => {
    if (!o.isInstancedMesh || o.geometry?.type!=='CircleGeometry'||!o.material?.map) return;
    if(o.geometry.parameters.radius===26&&o.geometry.userData.arenaSurface==='floor')eclipse=o.material;
    else if(o.geometry.parameters.radius===1&&!legacy)legacy=o.material;
  });
  return {source:eclipse??legacy,worldTiled:!!eclipse};
}
function makeGround(T, parent) {
  const {source,worldTiled} = diskMaterial(parent);
  const material = source?.clone() ?? new T.MeshStandardMaterial({color:0x515b68, roughness:.93});
  registerEclipsePhotoClone(material);
  material.name = 'Eclipse Crucible · continuous volcanic apron and spoil';
  material.vertexColors = true;
  const geometry = new T.BufferGeometry();
  const uvOffset=worldTiled?0:.5,uvScale=worldTiled?4:52;
  const vertices = [0, horizonHeight(0, 0), 0], uv = [uvOffset,uvOffset], colors = [1, 1, 1], indices = [];
  for (const r of RINGS.slice(1)) {
    for (let i = 0; i < HORIZON_SECTORS; i++) {
      const a = TAU * i / HORIZON_SECTORS, x = Math.sin(a) * r, z = Math.cos(a) * r;
      const near = smooth(26.3, 37, r), far = smooth(40, 94, r);
      const broad = waves(x, z) * .16 + Math.sin(a * 11 + r * .19) * .045;
      const wash = 1 - near * .38 + broad * near - far * .15;
      const moss = near * (.027 + .018 * Math.sin(a * 7 + r * .21));
      vertices.push(x, horizonHeight(x, z), z);
      uv.push(uvOffset + x / uvScale, uvOffset - z / uvScale); // same metre-space basalt atlas beside the court
      colors.push(wash - near*.035 + moss * .23, wash + moss * .38, wash + near*.045 + far * .066);
    }
  }
  for (let i = 0; i < HORIZON_SECTORS; i++) indices.push(0, 1 + i, 1 + (i + 1) % HORIZON_SECTORS);
  for (let ring = 1; ring < RINGS.length - 1; ring++) {
    const start = 1 + ring * HORIZON_SECTORS, inner = start - HORIZON_SECTORS;
    for (let i = 0; i < HORIZON_SECTORS; i++) {
      const j = (i + 1) % HORIZON_SECTORS;
      indices.push(inner + i, start + i, start + j, inner + i, start + j, inner + j);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  geometry.userData.arenaSurface = 'floor';
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Continuous basalt apron, spoil banks and night skyline';
  return mesh;
}

export function makeArenaHorizon(T, parent) {
  const group = new T.Group();
  group.name = 'Eclipse Crucible · ruined industrial capital';
  const ground = makeGround(T, parent);
  parent.add(group); group.add(ground);
  const geo = {
    box: new T.BoxGeometry(1, 1, 1),
    shaft: new T.CylinderGeometry(.38, .5, 1, 7, 1, false),
    stone: new T.IcosahedronGeometry(1, 0),
    aperture: new T.BoxGeometry(1, 1, 1),
  };
  const surfaces = new T.MeshStandardMaterial({color:0xffffff, roughness:.93, metalness:.035});
  surfaces.name = 'Eclipse horizon · cold basalt masonry and oxidized iron';
  const glow = new T.MeshStandardMaterial({color:0x8c3c17, emissive:0xab3d0c, emissiveIntensity:.78, roughness:.95, metalness:0});
  glow.name = 'Eclipse horizon · furnace glazing, no light emitters';
  const bins = new Map(Object.keys(geo).map(k => [k, []]));
  const counts = {apron:0, district:0, silhouette:0};
  const palette = {
    masonry:[0x526071,0x48515e,0x5b6572,0x414953,0x646d76,0x535b64],
    iron:[0x38434d,0x4d535c,0x58595d,0x4c4643,0x454d58],
    debris:[0x434c58,0x555b64,0x62636a,0x4d535a],
    banks:[0x414b5b,0x4c5362,0x526170,0x45525f],
    aperture:[0xffc16f,0xcb8249,0xffae54,0x9e4825],
  };
  let seed = 0x91eece4d;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = list => list[Math.floor(rng() * list.length)];
  const obj = new T.Object3D(), col = new T.Color();
  function at(layer, a, x, z, kind, colors, w, h, d, bottom=0, turn=0, pitch=0, roll=0, fixedGround=null) {
    const sy = Math.sin(a), cy = Math.cos(a);
    const X = x * cy + z * sy, Z = z * cy - x * sy;
    obj.position.set(X, (fixedGround??horizonHeight(X, Z)) + bottom + h * .5, Z);
    obj.rotation.set(pitch, a + turn, roll);
    obj.scale.set(w, h, d); obj.updateMatrix();
    bins.get(kind).push({matrix:obj.matrix.clone(), color:pick(colors)});
    counts[layer]++;
  }
  // Broken spokes continue the training ring's rail language, but are outside
  // every control/target boundary and only indicate where the district came from.
  for (let n = 0; n < 4; n++) {
    const a = n * Math.PI / 2;
    for (let j = 0; j < 6; j++) {
      const r = 26.55 + j * 2.02;
      at('apron',a,0,r,'box',palette.debris,2.76,.059,1.98,-.045);
      for (const x of [-.67,.67]) if ((j+n*3)%7!==5)
        at('apron',a,x,r,'box',palette.iron,.091,.065,1.91,.014,(rng()-.5)*.04);
      if(j<4)at('apron',a,0,r+.45,'box',palette.masonry,1.94,.037,.12,.028);
    }
    // Fallen arch at alternate exterior approaches, with daylight through it.
    if(n%2===0){
      const z=36.2;
      for(const sign of [-1,1]) {
        at('district',a,sign*1.93,z,'box',palette.masonry,.87,2.60,1.03,-.15,0,0,sign*.033);
        for(let q=0;q<3;q++){
          const ang=(q+.15)*Math.PI/9;
          if(sign>0&&q===2)continue;
          at('district',a,sign*1.93*Math.cos(ang),z,'box',palette.masonry,
            .56,.61,1.02,1.95+1.93*Math.sin(ang),0,0,sign*ang);
        }
      }
    }
  }
  // Irregular retained plinths, slag and cut-throughs around the exterior walk.
  for(let i=0;i<32;i++){
    const a=i*TAU/32+(rng()-.5)*.051, r=27.9+rng()*5.6;
    if(Math.abs(Math.sin(a*2))<.13)continue; // keep rail gaps readable
    const w=.44+rng()*1.37, h=.23+rng()*.82;
    at('apron',a,(rng()-.5)*1.6,r,'stone',palette.debris,w,h,.6+rng()*1.09,-.16,rng(),rng()*.3);
    if(i%3===0)at('apron',a,-.8,r+1.67,'box',palette.masonry,1.55,.72,1.15,-.23,rng()*.3,0,.12);
  }
  // Ruined capital: a narrow stepped skyline, vertical ribbed furnaces,
  // partially collapsed coronas and warm inset furnace slits. Tall forms read
  // at isometric distance; attach every part to its central terrain/foundation.
  for(let i=0;i<19;i++){
    const a=i*TAU/19+(rng()-.5)*.11, z=37+rng()*16, x=(rng()-.5)*5;
    const w=3.9+rng()*2.6, d=3.8+rng()*2.1, h=5.8+rng()*5.9;
    const base=horizonHeight(x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a));
    const body=(dx,dz,kind,pal,width,height,depth,bottom,turn=0,pitch=0,roll=0)=>
      at('district',a,x+dx,z+dz,kind,pal,width,height,depth,bottom,turn,pitch,roll,base);
    // Deep foundation eliminates floating feet even on sloped spoil. Tapered
    // stepped silhouettes resemble fortress-factories, not suburban gables.
    body(0,0,'box',palette.masonry,w*1.19,1.04,d*1.15,-.85);
    body(0,0,'box',palette.masonry,w,h,d,-.32);
    body(0,0,'box',palette.iron,w*1.12,.28,d*1.10,h-.50);
    const upper=2.2+rng()*2.4;
    if(i%4!==2){
      body(0,.20,'box',palette.masonry,w*.67,upper,d*.69,h-.29);
      body(0,.2,'box',palette.iron,w*.74,.32,d*.78,h+upper-.55);
      if(i%3!==1)body(-w*.15,.17,'box',palette.masonry,w*.17,1.30+rng()*1.65,d*.24,h+upper-.31);
    }else{
      // Broken crown with a leaning amputated tower rib planted against body.
      body(-w*.32,0,'box',palette.masonry,w*.27,upper*.85,d*.78,h-.44,0,0,-.09);
      body(w*.29,.2,'box',palette.masonry,w*.19,upper*.38,d*.65,h-.43,0,0,.06);
    }
    // Vertical ribs, attached to the tower face; warm windows beyond combat
    // range have no actual light sources and remain fogged in every weather.
    for(const side of [-1,1]){
      body(side*w*.36,-d*.5,'box',palette.iron,.39,h*.82,.43,.03);
      body(side*w*.17,-d*.5-.025,'aperture',palette.aperture,w*.12,1.30,.15,h*.28);
      if(i%2===0)body(side*w*.17,-d*.5-.025,'aperture',palette.aperture,w*.12,.96,.15,h*.57);
    }
    if(i%3===0)body(w*.5,.10,'aperture',palette.aperture,.10,1.24,d*.16,h*.34);
    const chimWidth=.85+rng()*.49, chimH=8.1+rng()*6.4;
    if(i%3!==2){
      body(w*.53,d*.31,'shaft',palette.masonry,chimWidth,chimH,chimWidth,-.45);
      body(w*.53,d*.31,'shaft',palette.iron,chimWidth*1.22,.39,chimWidth*1.22,chimH-.76);
    }
    if(i%5===1){
      // Fixed hoist gantry: posts, lintel, diagonal braces, dangling counterweight.
      const z2=z+6.3;
      for(const s of [-1,1]){
        at('district',a,x+s*2.2,z2,'box',palette.iron,.29,6.05,.31,-.20);
        at('district',a,x+s*1.66,z2,'box',palette.iron,.20,2.13,.24,3.91,0,0,s*.52);
      }
      at('district',a,x,z2,'box',palette.iron,5.05,.29,.39,5.59);
      at('district',a,x+.91,z2,'box',palette.iron,.09,1.77,.09,3.86);
      at('district',a,x+.91,z2,'box',palette.iron,.43,.46,.46,3.61);
    }
  }
  // Broad low shapes behind the workshop silhouettes blend into the world's
  // existing atmosphere. Keep their angular placement varied across orbit.
  for(let i=0;i<26;i++){
    const a=i*TAU/26+(rng()-.5)*.13, z=63+rng()*36, x=(rng()-.5)*13;
    at('silhouette',a,x,z,'stone',palette.banks,8+rng()*13,3.1+rng()*5.4,7+rng()*16,-2.5,rng(),.21);
    if(i%3!==0){
      at('silhouette',a,x+1.8,z+2.7,'box',palette.masonry,5+rng()*5,9.3+rng()*7.8,6+rng()*5,-1.15,.12);
      if(i%3===1)at('silhouette',a,x-.8,z+3.6,'shaft',palette.iron,1.55,16.5+rng()*5.1,1.55,-.74,0,0,.05);
    }
  }
  let instances=0, triangles=ground.geometry.index.count/3;
  for(const [name, bin] of bins){
    if(!bin.length)continue;
    const geometry=geo[name], mesh=new T.InstancedMesh(geometry,name==='aperture'?glow:surfaces,bin.length);
    mesh.name='Eclipse capital · '+name+' batch';
    for (const [i, entry] of bin.entries()){
      mesh.setMatrixAt(i,entry.matrix); mesh.setColorAt(i,col.setHex(entry.color));
    }
    mesh.computeBoundingBox(); mesh.computeBoundingSphere(); group.add(mesh);
    triangles+=(geometry.index?.count??geometry.attributes.position.count)*bin.length/3;
    instances+=bin.length;
  }
  return {group, audit:Object.freeze({
    radius:HORIZON_RADIUS, batches:group.children.length, instances, triangles, shadows:0,
    areas:Object.freeze(counts), furnaceWindows:bins.get('aperture').length, collisions:0, runtimeUpdates:0, underlapY:horizonHeight(26,0)
  })};
}
