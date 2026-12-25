// Isolated visual proxy only. Never mutates gameplay driver holder, prop, camera,
// hand/wrist bones, hit tracing root, phase, focus state or geometry attributes.
// A qualified hand-local grip frame is REQUIRED by any future integration.
const EPS=1e-6;
function finiteMatrix(M){return M?.isMatrix4&&M.elements.every(Number.isFinite);}
function vals(q){return q.toArray().every(Number.isFinite)&&Math.abs(q.lengthSq()-1)<EPS;}
function rigid(T,M,label,allowUniformScale=true){
 if(!finiteMatrix(M))throw Error(label+' matrix invalid');
 const p=new T.Vector3(),r=new T.Quaternion(),s=new T.Vector3();M.decompose(p,r,s);
 if(s.x<=EPS||s.y<=EPS||s.z<=EPS||Math.max(Math.abs(s.x-s.y),Math.abs(s.y-s.z))>EPS*Math.max(1,s.x)||!vals(r))throw Error(label+' must be proper uniformly scaled rigid frame');
 if(!allowUniformScale&&Math.abs(s.x-1)>EPS)throw Error(label+' must not scale');
 const rebuilt=new T.Matrix4().compose(p,r,s);
 if(rebuilt.elements.some((x,i)=>Math.abs(x-M.elements[i])>EPS*Math.max(1,Math.abs(M.elements[i]))))throw Error(label+' contains shear or perspective');
 return {p,r,s};
}
export function authoredStationFrame(T,station){
 const p=new T.Vector3(...station.position),axis=new T.Vector3(...station.axis);
 if(!Number.isFinite(p.lengthSq())||Math.abs(axis.lengthSq()-1)>EPS)throw Error('Invalid authored station');
 // Grip-frame +Y is the shaft/handle direction, +Z is authored front.
 const z=new T.Vector3(0,0,1);z.addScaledVector(axis,-z.dot(axis)).normalize();
 if(z.lengthSq()<1-EPS)throw Error('Unsupported authored station axis');
 const x=axis.clone().cross(z).normalize();const mat=new T.Matrix4().makeBasis(x,axis,z);mat.setPosition(p);return mat;
}
export function worldGripFrame(T,handWorld,handLocal){
 rigid(T,handWorld,'handWorld');rigid(T,handLocal,'handLocal',false);
 return new T.Matrix4().multiplyMatrices(handWorld,handLocal);
}
// Exactly compose the visual holder around the measured hand-local contact.
// The turn quaternion is about the *grip frame origin*, never wrist or prop origin.
// The original holder's positive uniform world scale remains unchanged. Mirrors
// are local to actual source prop child; no reflection in hand grip frame.
export function solveVisualHolder(T,{handWorld,handLocal,station,holderWorld,turn=null}){
 const hg=rigid(T,worldGripFrame(T,handWorld,handLocal),'grip world');
 const src=rigid(T,holderWorld,'source holder');const st=rigid(T,authoredStationFrame(T,station),'authored station',false);
 const adj=turn?turn.clone():new T.Quaternion();if(!vals(adj))throw Error('Invalid visual grip rotation');
 const q=hg.r.clone().multiply(adj).multiply(st.r.clone().invert()).normalize();
 const origin=hg.p.clone().sub(st.p.clone().multiply(src.s).applyQuaternion(q));
 const matrix=new T.Matrix4().compose(origin,q,src.s);
 const contact=st.p.clone().applyMatrix4(matrix);
 if(contact.distanceTo(hg.p)>EPS)throw Error('Visual anchor residual');
 return {matrix,gripWorld:hg.p.clone(),contact,holderScale:src.s.clone(),gripQ:hg.r.clone(),stationQ:st.r.clone(),turn:adj};
}
export function supportResidual(T,{holderMatrix,station,handWorld,handLocal}){
 const expected=new T.Vector3(...station.position).applyMatrix4(holderMatrix),actual=new T.Vector3().setFromMatrixPosition(worldGripFrame(T,handWorld,handLocal));
 return {expected,actual,distance:expected.distanceTo(actual)};
}
// Proxy mirrors actual art and internal animated local transforms. Source art is
// kept intact; an eventual renderer must suppress only the source render layer
// separately while keeping original trace nodes. This fixture intentionally
// never changes source visibility/layers. No new mesh is authored here.
export function createVisualProxy(T,source,visualParent){
 if(!source?.isObject3D||!source.parent||!visualParent?.isObject3D||source.parent===visualParent)throw Error('Separate visual parent required');
 const holder=new T.Group();holder.name='private-visual-relic-proxy';visualParent.add(holder);
 const root=source.clone(true);holder.add(root);const pairs=[];
 function pair(a,b){
  if(a.children.length!==b.children.length)throw Error('Original visual tree changed');
  pairs.push([a,b]);for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i]);
 }
 pair(source,root);
 function sync(){
  for(const [a,b] of pairs){
   // Copy local matrices exactly, including mirrored child scale and animation.
   b.visible=a.visible;b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale);
   b.matrixAutoUpdate=a.matrixAutoUpdate;b.matrix.copy(a.matrix);b.matrixWorldNeedsUpdate=true;
  }
  holder.visible=source.parent.visible&&source.visible;
 }
 function place(worldMatrix){
  rigid(T,worldMatrix,'visual holder world');visualParent.updateWorldMatrix(true,false);
  const local=visualParent.matrixWorld.clone().invert().multiply(worldMatrix);const p=rigid(T,local,'visual parent local');
  holder.position.copy(p.p);holder.quaternion.copy(p.r);holder.scale.copy(p.s);holder.updateMatrix();holder.updateWorldMatrix(false,true);
 }
 function destroy(){holder.removeFromParent();holder.clear();}
 return {holder,root,pairs,sync,place,destroy};
}
