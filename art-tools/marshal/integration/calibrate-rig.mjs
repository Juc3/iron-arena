/** Offline rest-pose calibration. No gameplay files or deployed runtime touched.
 * Run Node against the external glTF JSON/GLB for a specific model version.
 * Computes rest world coordinates (m) and local axes, preserving explicit q.
 */
import * as T from '../preview/vendor/three.module.min.js';
import {readFile,writeFile} from 'node:fs/promises';
const file=process.argv[2],out=process.argv[3];
const raw=await readFile(file);
let doc;
if(raw.toString('ascii',0,4)==='glTF'){const n=raw.readUInt32LE(12);doc=JSON.parse(raw.subarray(20,20+n).toString())}else doc=JSON.parse(raw);
const nodes=doc.nodes.map(n=>{
 const obj=new T.Object3D();obj.name=n.name??'';
 if(n.matrix){obj.matrix.fromArray(n.matrix);obj.matrix.decompose(obj.position,obj.quaternion,obj.scale)}
 else{if(n.translation)obj.position.fromArray(n.translation);if(n.rotation)obj.quaternion.fromArray(n.rotation);if(n.scale)obj.scale.fromArray(n.scale)}
 return obj;
});
for(let i=0;i<nodes.length;i++)for(const k of doc.nodes[i].children??[])nodes[i].add(nodes[k]);
const root=nodes.find(x=>x.name==='MarshalRig');if(!root)throw Error('Missing MarshalRig');
root.updateWorldMatrix(true,true);
const pairs=[['hips','pelvis'],['torso','torso'],['head','head'],...['L','R'].flatMap(s=>[
 ['shoulder_'+s,'upper_arm.'+s],['elbow_'+s,'forearm.'+s],['wrist_'+s,'hand.'+s],['thigh_'+s,'thigh.'+s],['knee_'+s,'shin.'+s],['ankle_'+s,'foot.'+s]
])];
const calibration={};
for(const [old,name] of pairs){
 const node=root.getObjectByName(name);if(!node)throw Error('Missing bone '+name);
 const wp=node.getWorldPosition(new T.Vector3()),wq=node.getWorldQuaternion(new T.Quaternion()),pq=node.parent.getWorldQuaternion(new T.Quaternion());
 calibration[old]={bone:name,localPosition:node.position.toArray(),restLocalQuaternion:node.quaternion.toArray(),restWorldQuaternion:wq.toArray(),restParentWorldQuaternion:pq.toArray(),worldPosition:wp.toArray()};
}
const len=(a,b)=>new T.Vector3().fromArray(calibration[a].worldPosition).distanceTo(new T.Vector3().fromArray(calibration[b].worldPosition));
const metrics={oldShoulderWidth:.74,newShoulderWidth:len('shoulder_L','shoulder_R'),oldUpperArm:.319,newUpperArm:len('shoulder_L','elbow_L'),oldForeGrip:Math.hypot(.335,.042),newForearmToWrist:len('elbow_L','wrist_L'),oldThigh:.438,newThigh:len('thigh_L','knee_L'),oldShin:.426,newShin:len('knee_L','ankle_L'),oldHipWidth:.318,newHipWidth:len('thigh_L','thigh_R')};
const report={pairs:calibration,metrics,notes:['Actual data from GLTF rest matrices. No motion validation.','Existing robot shoulder width/boots/hand socket differ. A passive rotational retarget is inadequate for exact grip and foot contact; recalibrate IK chain lengths and retarget mesh components first.']};
if(out)await writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify(metrics,null,2));
