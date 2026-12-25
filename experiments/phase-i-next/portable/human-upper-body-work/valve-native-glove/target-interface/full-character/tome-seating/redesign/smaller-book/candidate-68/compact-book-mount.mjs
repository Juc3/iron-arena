// Isolated reversible visual accessory adapter. No gameplay/rig edits.
// Source book attributes, indices and source material objects retained exactly.
export function installCompactBookMount({THREE:T,gltf,parent,spec}){
 if(!gltf?.scene||!gltf?.parser?.associations||!parent||spec?.version!=='compact-68-rim-clasp-v1')throw Error('invalid isolated mount inputs');
 const d=spec.design,parts=spec.parts,lookup=new Map(),sourceBookSet=new Set(d.sourceBookParts),removed=new Map(),sourceByName=new Map(),restored=[];
 gltf.scene.traverse(m=>{if(!m.isMesh)return;const a=gltf.parser.associations.get(m);if(a?.meshes!==undefined)lookup.set(a.meshes+':'+(a.primitives??0),m);});
 const find=(r)=>{const m=lookup.get(r.meshIndex+':'+r.primitive);if(!m||!m.geometry?.index||!m.geometry?.attributes.position)throw Error('original mesh range missing '+r.batch);return m;};
 const bookRoot=new T.Group();bookRoot.name='IsolatedCompactBookRigid';bookRoot.matrixAutoUpdate=false;
 const mountRoot=new T.Group();mountRoot.name='IsolatedCompactBookMount';mountRoot.add(bookRoot);
 const sliceAttribute=(a,r)=>{if(a.isInterleavedBufferAttribute)throw Error('unsupported interleaved source attribute');const b=new T.BufferAttribute(a.array.slice(r.vertexStart*a.itemSize,(r.vertexStart+r.vertexCount)*a.itemSize),a.itemSize,a.normalized);return b;};
 let positionError=0,sourceVertices=0,sourceTriangles=0;
 for(const [name,p] of Object.entries(parts)){
  if(!name.startsWith('Character_Historian_Tome_'))continue;
  if(p.ranges.length!==1)throw Error('unexpected multi-range book part '+name);
  const r=p.ranges[0],m=find(r),g=m.geometry,idx=g.index.array,pa=g.attributes.position;
  if(r.vertexCount!==p.vertices.length||r.indexCount!==p.triangles.length*3)throw Error('source geometry range count mismatch '+name);
  const ix=Uint32Array.from(idx.slice(r.indexStart,r.indexStart+r.indexCount),i=>i-r.vertexStart);
  const expected=p.triangles.flat();if(ix.length!==expected.length||ix.some((v,i)=>v!==expected[i]))throw Error('exact source index mapping mismatch '+name);
  for(let i=0;i<r.vertexCount;i++){const a=new T.Vector3().fromBufferAttribute(pa,r.vertexStart+i),b=new T.Vector3().fromArray(p.vertices[i]);positionError=Math.max(positionError,a.distanceTo(b));}
  if(positionError>0.000002)throw Error('source position mapping mismatch '+name);
  if(!removed.has(m))removed.set(m,new Uint8Array(idx.length));removed.get(m).fill(1,r.indexStart,r.indexStart+r.indexCount);sourceByName.set(name,m);
  if(!sourceBookSet.has(name))continue;
  const bg=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))if(!/^skin(Index|Weight)/i.test(k)&&!/^_?JOINTS|^_?WEIGHTS/i.test(k))bg.setAttribute(k,sliceAttribute(a,r));
  bg.setIndex(new T.BufferAttribute(ix,1));bg.computeBoundingBox();bg.computeBoundingSphere();
  const mesh=new T.Mesh(bg,m.material);mesh.name=name;bookRoot.add(mesh);sourceVertices+=r.vertexCount;sourceTriangles+=r.indexCount/3;
 }
 const belt=find(parts.Marshal_Regalia_Belt_Main.ranges[0]),pelvisSource=sourceByName.get('Character_Historian_Tome_BackBoard'),leather=sourceByName.get('Character_Historian_Tome_Harness_0')?.material,bronze=sourceByName.get('Character_Historian_Tome_HarnessRing_0')?.material;
 if(!belt.isSkinnedMesh||!pelvisSource.isSkinnedMesh||!leather||!bronze)throw Error('original rig/material missing');
 if(leather.name!==spec.sourceMaterials.leather||bronze.name!==spec.sourceMaterials.bronze)throw Error('source material identity mismatch');
 const matrix=(m,name)=>{const i=m.skeleton.bones.findIndex(b=>b.name===name);if(i<0)throw Error('missing original bone '+name);return m.matrixWorld.clone().multiply(m.bindMatrixInverse).multiply(m.skeleton.bones[i].matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix);};
 const mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
 const frame=(q,n)=>{const x=q[1].clone().sub(q[0]).normalize(),z=n[0].clone().add(n[1]);z.addScaledVector(x,-z.dot(x)).normalize();const y=z.clone().cross(x).normalize();return new T.Matrix4().makeBasis(x,y,z);};
 const anchorQ=d.anchors.map(a=>new T.Vector3().fromArray(a.neutralAnchor)),anchorN=d.anchors.map(a=>new T.Vector3().fromArray(a.neutralNormal)),B0=frame(anchorQ,anchorN),C0=mid(...anchorQ),D=new T.Matrix4().fromArray(d.bookRigidNeutralTransform);
 const supportMeshes=new Map();
 function tube(name,points,width,thick,sideHint,closed=false){
  const v=[],idx=[];for(let i=0;i<points.length;i++){const t=points[closed?(i+1)%points.length:Math.min(points.length-1,i+1)].clone().sub(points[closed?(i+points.length-1)%points.length:Math.max(0,i-1)]).normalize(),x=sideHint.clone().addScaledVector(t,-sideHint.dot(t)).normalize(),y=t.clone().cross(x).normalize();for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push(...points[i].clone().addScaledVector(x,u*(Array.isArray(width)?width[i]:width)/2).addScaledVector(y,w*(Array.isArray(thick)?thick[i]:thick)/2).toArray());if(i)for(let j=0;j<4;j++){const a=4*(i-1)+j,b=4*(i-1)+(j+1)%4,c=4*i+(j+1)%4,d=4*i+j;idx.push(a,b,c,a,c,d)}}
  if(closed){const k=4*(points.length-1);for(let j=0;j<4;j++){const a=k+j,b=k+(j+1)%4,c=(j+1)%4,d=j;idx.push(a,b,c,a,c,d)}}else{idx.push(0,2,1,0,3,2);const k=4*(points.length-1);idx.push(k,k+1,k+2,k,k+2,k+3);}
  return{name,pos:new Float32Array(v),indices:idx};
 }
 function update(){
  parent.updateMatrixWorld(true);const pelvisM=matrix(pelvisSource,'pelvis'),beltM=matrix(belt,'pelvis'),spine=matrix(belt,'spine_01');for(let k=0;k<16;k++)beltM.elements[k]=.5*(beltM.elements[k]+spine.elements[k]);
  const q=anchorQ.map(v=>v.clone().applyMatrix4(beltM)),nm=new T.Matrix3().getNormalMatrix(beltM),n=[],errors=[];
  for(const a of d.anchors){const rg=parts[a.piece].ranges[0],m=find(rg),v=a.vertexIDs.map(i=>{const v=m.localToWorld(m.getVertexPosition(rg.vertexStart+i,new T.Vector3()));return new T.Vector3(Math.fround(v.x),Math.fround(v.y),Math.fround(v.z));}),b=new T.Vector3().fromArray(a.barycentric),surface=v[0].clone().multiplyScalar(b.x).addScaledVector(v[1],b.y).addScaledVector(v[2],b.z),pred=new T.Vector3().fromArray(a.neutralSurface).applyMatrix4(beltM),nn=new T.Triangle(...v).getNormal(new T.Vector3()),expected=new T.Vector3().fromArray(a.neutralNormal).applyMatrix3(nm).normalize();if(nn.dot(expected)<0)nn.negate();n.push(nn);errors.push(pred.distanceTo(surface));}
  const scale=new T.Vector3().setFromMatrixColumn(pelvisM,0).length(),R=frame(q,n).multiply(B0.clone().invert()).scale(new T.Vector3(scale,scale,scale)),F=new T.Matrix4().makeTranslation(...mid(...q).toArray()).multiply(R).multiply(new T.Matrix4().makeTranslation(...C0.clone().negate().toArray())),W=F.clone().multiply(D),inv=mountRoot.matrixWorld.clone().invert();
  bookRoot.matrix.copy(inv.clone().multiply(W));bookRoot.matrixWorldNeedsUpdate=true;
  const r=d.route,bookscale=d.atlas.scale*scale,side=new T.Vector3(1,0,0).transformDirection(W),up=new T.Vector3(0,1,0).transformDirection(W),normal=new T.Vector3(0,0,1).transformDirection(W),rows=[];
  for(let i=0;i<2;i++){const a=d.anchors[i],q0=new T.Vector3().fromArray(a.neutralAnchor),angle=a.deg*Math.PI/180,out=new T.Vector3(Math.sin(angle),0,Math.cos(angle)),mid=q0.clone().addScaledVector(out,r.outwardM).add(new T.Vector3(0,r.riseM,0)).applyMatrix4(beltM),source=parts['Character_Historian_Tome_HarnessRing_'+d.ringIndices[i]],ringCenter=new T.Vector3().fromArray(source.piecePivot).applyMatrix4(W),end=ringCenter.clone().addScaledVector(up,.006*bookscale),nn=normal.clone();if(end.clone().sub(mid).dot(nn)<0)nn.negate();const gap=r.loopPlaneOffsetM*scale,outer=(Math.max(...source.vertices.map(v=>v[1]))-source.piecePivot[1])*bookscale+r.loopOuterMarginM*scale-.006*bookscale,back=end.clone().addScaledVector(nn,-gap),front=end.clone().addScaledVector(nn,gap),topF=front.clone().addScaledVector(up,outer),topB=back.clone().addScaledVector(up,outer),stem=[q[i].clone(),mid,back],loop=[back,end,front,topF,topB];
   rows.push(tube('NewLeatherYoke_'+i,stem,[r.rootWidthM*scale,...stem.slice(1).map(()=>r.strapWidthM*scale)],[r.rootThicknessM*scale,...stem.slice(1).map(()=>r.strapThicknessM*scale)],side));rows.push(tube('NewLeatherRingLoop_'+i,loop,r.strapWidthM*scale,r.strapThicknessM*scale,side,true));
  }
  const cp=d.clipStations.map(a=>new T.Vector3().fromArray(a.neutralAnchor).applyMatrix4(beltM));rows.push(tube('NewBronzeRimClasp',cp,r.clipWidthM*scale,r.clipThicknessM*scale,new T.Vector3(0,1,0).transformDirection(beltM)));
  for(const row of rows){let m=supportMeshes.get(row.name);if(!m){const bg=new T.BufferGeometry();bg.setAttribute('position',new T.BufferAttribute(new Float32Array(row.pos.length),3));bg.setIndex(row.indices);m=new T.Mesh(bg,row.name.includes('Bronze')?bronze:leather);m.name=row.name;mountRoot.add(m);supportMeshes.set(row.name,m);}const pos=m.geometry.attributes.position,v=new T.Vector3();for(let i=0;i<pos.count;i++){v.fromArray(row.pos,i*3).applyMatrix4(inv);pos.setXYZ(i,v.x,v.y,v.z);}pos.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();}
  mountRoot.updateMatrixWorld(true);
  return{W,anchorBarycentricErrorM:errors,worldRows:rows,anchorWorld:q};
 }
 // Only indices of the original tome and mount are removed from clones. Existing
 // body vertex attributes, material objects, original geometry buffers and rig stay untouched.
 for(const [m,mask] of removed){const old=m.geometry,idx=old.index.array,kept=Uint32Array.from(idx.filter((_,i)=>!mask[i]));if(old.groups.length)throw Error('unexpected grouped primitive, abort before commit');const g=old.clone();g.setIndex(new T.BufferAttribute(kept,1));restored.push({m,old,g,before:idx.length,after:kept.length});}
 for(const z of restored)z.m.geometry=z.g;parent.add(mountRoot);
 const restore=()=>{parent.remove(mountRoot);for(const z of restored){z.m.geometry=z.old;z.g.dispose();}mountRoot.traverse(o=>{if(o.isMesh)o.geometry.dispose();});};
 let initial;try{initial=update();}catch(e){restore();throw e;}
 return{mountRoot,bookRoot,supportMeshes,update,restore,initial,report:{sourceVertices,sourceTriangles,positionError,sourcePrimitives:restored.map(z=>({name:z.m.name,before:z.before,after:z.after})),sourceMaterials:{leather:leather.name,bronze:bronze.name}}};
}
