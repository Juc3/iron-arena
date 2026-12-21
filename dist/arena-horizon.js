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
  let result;
  parent.traverse?.(o => {
    if (!result && o.isInstancedMesh && o.geometry?.type === 'CircleGeometry' &&
        o.geometry.parameters.radius === 1 && o.material?.map) result = o.material;
  });
  return result;
}
function makeGround(T, parent) {
  const source = diskMaterial(parent);
  const material = source?.clone() ?? new T.MeshStandardMaterial({color:0x98887c, roughness:1});
  material.name = 'Foundry horizon · continuous ash and spoil';
  material.vertexColors = true;
  const geometry = new T.BufferGeometry();
  const vertices = [0, horizonHeight(0, 0), 0], uv = [.5, .5], colors = [1, 1, 1], indices = [];
  for (const r of RINGS.slice(1)) {
    for (let i = 0; i < HORIZON_SECTORS; i++) {
      const a = TAU * i / HORIZON_SECTORS, x = Math.sin(a) * r, z = Math.cos(a) * r;
      const near = smooth(26.3, 37, r), far = smooth(40, 94, r);
      const broad = waves(x, z) * .16 + Math.sin(a * 11 + r * .19) * .045;
      const wash = 1 - near * .21 + broad * near - far * .11;
      const moss = near * (.054 + .041 * Math.sin(a * 7 + r * .21));
      vertices.push(x, horizonHeight(x, z), z);
      uv.push(.5 + x / 52, .5 - z / 52); // exact UV continuation from original circle
      colors.push(wash + moss * .37, wash + moss * .60, wash + far * .066);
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
  mesh.name = 'Continuous apron, ash fields and distant spoil banks';
  return mesh;
}

export function makeArenaHorizon(T, parent) {
  const group = new T.Group();
  group.name = 'The Outer Foundry · ruined district beyond the training grounds';
  const ground = makeGround(T, parent);
  parent.add(group); group.add(ground);
  const geo = {
    box: new T.BoxGeometry(1, 1, 1),
    shaft: new T.CylinderGeometry(.38, .5, 1, 7, 1, false),
    stone: new T.IcosahedronGeometry(1, 0),
    roof: new T.CylinderGeometry(.57, .57, 1, 3, 1, false),
  };
  geo.roof.rotateX(-Math.PI / 2);
  const surfaces = new T.MeshStandardMaterial({color:0xffffff, roughness:.93, metalness:.035});
  surfaces.name = 'Foundry horizon · masonry and oxidized remnants';
  const bins = new Map(Object.keys(geo).map(k => [k, []]));
  const counts = {apron:0, district:0, silhouette:0};
  const palette = {
    masonry:[0x807469,0x6c645c,0x8b7968,0x635f57,0x8a8274,0x786a60],
    iron:[0x4c5351,0x5e534b,0x635850,0x654e42,0x4f5554],
    debris:[0x5e5954,0x72675f,0x7d6d62,0x77746b],
    banks:[0x796d68,0x716963,0x8c8076,0x7f7972],
    aperture:[0x3c3837,0x514238,0x715343,0x644c3e],
  };
  let seed = 0x91eece4d;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pick = list => list[Math.floor(rng() * list.length)];
  const obj = new T.Object3D(), col = new T.Color();
  function at(layer, a, x, z, kind, colors, w, h, d, bottom=0, turn=0, pitch=0, roll=0) {
    const sy = Math.sin(a), cy = Math.cos(a);
    const X = x * cy + z * sy, Z = z * cy - x * sy;
    obj.position.set(X, horizonHeight(X, Z) + bottom + h * .5, Z);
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
  for(let i=0;i<44;i++){
    const a=i*TAU/44+(rng()-.5)*.051, r=27.9+rng()*5.6;
    if(Math.abs(Math.sin(a*2))<.13)continue; // keep rail gaps readable
    const w=.44+rng()*1.37, h=.23+rng()*.82;
    at('apron',a,(rng()-.5)*1.6,r,'stone',palette.debris,w,h,.6+rng()*1.09,-.16,rng(),rng()*.3);
    if(i%3===0)at('apron',a,-.8,r+1.67,'box',palette.masonry,1.55,.72,1.15,-.23,rng()*.3,0,.12);
  }
  for(let i=0;i<19;i++){
    const a=i*TAU/19+(rng()-.5)*.14, z=37+rng()*18, x=(rng()-.5)*6;
    const w=3.8+rng()*3.1, d=3.3+rng()*4, h=2.5+rng()*3.1;
    at('district',a,x,z,'box',palette.masonry,w,h,d,-.28,rng()*.10);
    if(i%4!==1)at('district',a,x,z,'roof',palette.iron,w*1.20,1.19+rng()*1.14,d*1.04,h-.20);
    else {
      // Collapsed roof edge and one standing beam painted as an unlit silhouette.
      at('district',a,x-w*.36,z,'box',palette.iron,.14,1.67,d*.95,h-.39,0,0,.23);
      at('district',a,x+w*.33,z-d*.21,'box',palette.masonry,.65,1.47,1.41,h-.33,.13,0,-.31);
    }
    for(const s of [-1,1])at('district',a,x+s*w*.285,z-d*.50-.06,'box',palette.aperture,.43,.90,.17,h*.54);
    const chimWidth=.72+rng()*.54, chimH=4.8+rng()*5.1;
    if(i%3!==2){
      at('district',a,x+w*.53,z+d*.31,'shaft',palette.masonry,chimWidth,chimH,chimWidth,-.18,0,0,(rng()-.5)*.09);
      at('district',a,x+w*.53,z+d*.31,'shaft',palette.iron,chimWidth*1.19,.28,chimWidth*1.19,chimH-.37);
    }else at('district',a,x+w*.51,z+d*.51,'stone',palette.iron,1.4,.57,.93,-.15,.3,.1);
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
    at('silhouette',a,x,z,'stone',palette.banks,8+rng()*13,2.7+rng()*6.4,7+rng()*16,-2.5,rng(),.21);
    if(i%3!==0){
      at('silhouette',a,x+1.8,z+2.7,'box',palette.masonry,5+rng()*5,3.3+rng()*5.1,6+rng()*5,-1.15,.12);
      if(i%3===1)at('silhouette',a,x-.8,z+3.6,'shaft',palette.iron,1.36,8.5+rng()*4.6,1.36,-.24,0,0,.05);
    }
  }
  let instances=0, triangles=ground.geometry.index.count/3;
  for(const [name, bin] of bins){
    if(!bin.length)continue;
    const geometry=geo[name], mesh=new T.InstancedMesh(geometry,surfaces,bin.length);
    mesh.name='Outer Foundry · '+name+' batch';
    for (const [i, entry] of bin.entries()){
      mesh.setMatrixAt(i,entry.matrix); mesh.setColorAt(i,col.setHex(entry.color));
    }
    mesh.computeBoundingBox(); mesh.computeBoundingSphere(); group.add(mesh);
    triangles+=(geometry.index?.count??geometry.attributes.position.count)*bin.length/3;
    instances+=bin.length;
  }
  return {group, audit:Object.freeze({
    radius:HORIZON_RADIUS, batches:group.children.length, instances, triangles, shadows:0,
    areas:Object.freeze(counts), collisions:0, runtimeUpdates:0, underlapY:horizonHeight(26,0)
  })};
}
