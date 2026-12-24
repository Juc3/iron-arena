"""Exercise standalone exported head and eye weights under five controlled head/neck rotations; measures edge stretch, not full-body collision."""
import sys,pathlib,json,numpy as np
from scipy.spatial.transform import Rotation
old=pathlib.Path(__file__).resolve().parent.parent/'marshal-body-v10-audit'/'check_bind_contract.py';code=old.read_text();ns={};exec(code[:code.index('A=process(sys.argv[1])')],ns)
raw,j,b=ns['read'](sys.argv[1]);pa,world=ns['transforms'](j);skin=j['skins'][0];names=[j['nodes'][k]['name']for k in skin['joints']];jointworld={n:world[k] for k,n in zip(skin['joints'],names)};ncenter=jointworld['neck_01'][:3,3];hcenter=jointworld['head'][:3,3]

def around(axis,deg,center):
 m=np.eye(4);r=Rotation.from_rotvec(np.array(axis)*np.deg2rad(deg)).as_matrix();m[:3,:3]=r;m[:3,3]=center-r@center;return m
poses=[('neutral',(0,1,0),0,0),('yaw_l',(0,1,0),10,30),('yaw_r',(0,1,0),-10,-30),('pitch_up',(1,0,0),7,16),('pitch_down',(1,0,0),-7,-16),('tilt',(0,0,1),6,13)]
results=[]
for n in j['nodes']:
 if 'mesh' not in n or not any(x in n.get('name','').lower() for x in ('elderdonor','eye_l','eye_r')):continue
 for k,p in enumerate(j['meshes'][n['mesh']]['primitives']):
  a=p['attributes'];pos=ns['acc'](j,b,a['POSITION']).astype(float);ind=ns['acc'](j,b,p['indices']).reshape(-1,3);edges=np.concatenate([ind[:,[0,1]],ind[:,[1,2]],ind[:,[2,0]]]);edges=np.unique(np.sort(edges,axis=1),axis=0);d0=np.linalg.norm(pos[edges[:,1]]-pos[edges[:,0]],axis=1);vg=ns['acc'](j,b,a['JOINTS_0']);wg=ns['acc'](j,b,a['WEIGHTS_0']).astype(float);wacc=j['accessors'][a['WEIGHTS_0']];
  if wacc.get('normalized') and wacc['componentType']!=5126:wg/=np.iinfo(ns['D'][wacc['componentType']]).max
  mask=d0>.00005
  for pn,axis,ne,he in poses:
   nm=around(axis,ne,ncenter);hm=nm@around(axis,he,hcenter);ph=np.concatenate([pos,np.ones((len(pos),1))],1);tr={'neck_01':ph@nm.T,'head':ph@hm.T};res=np.zeros((len(pos),4))
   for ni,name in enumerate(names):
    w=(wg*(vg==ni)).sum(1)
    if np.any(w>1e-9):res+=w[:,None]*tr.get(name,ph)
   d=np.linalg.norm(res[edges[:,1],:3]-res[edges[:,0],:3],axis=1);dr=d[mask]/d0[mask];dl=np.abs(d-d0);rigidmask=(wg*(vg==names.index('head'))).sum(1)>.99999
   err=np.linalg.norm(res[rigidmask,:3]-tr['head'][rigidmask,:3],axis=1)
   results.append(dict(mesh=n['name'],primitive=k,pose=pn,edge_count=int(mask.sum()),edge_ratio_p01=float(np.quantile(dr,.01)),edge_ratio_p99=float(np.quantile(dr,.99)),edge_ratio_min=float(dr.min()),edge_ratio_max=float(dr.max()),max_edge_delta_m=float(dl.max()),head_rigid_max_error_m=float(max(err,default=0))))
pathlib.Path(sys.argv[2]).write_text(json.dumps({'source':sys.argv[1],'neck_joint':ncenter.tolist(),'head_joint':hcenter.tolist(),'results':results},indent=2))
print('poses',len(poses),'checks',len(results),'max rigid error (m)',max(r['head_rigid_max_error_m'] for r in results));print('head donor',[(r['pose'],round(r['edge_ratio_p01'],4),round(r['edge_ratio_p99'],4),round(r['max_edge_delta_m']*1000,3))for r in results if 'ElderDonor' in r['mesh']])
