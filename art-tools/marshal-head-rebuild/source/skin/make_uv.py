import pathlib,struct,json,numpy as np
from scipy.ndimage import distance_transform_edt,gaussian_filter
root=pathlib.Path(__file__).resolve().parent
r=(root.parent/'marshal-body-v10-head/mint-old-man-original.glb').read_bytes();l=struct.unpack_from('<I',r,12)[0];j=json.loads(r[20:20+l]);b=r[28+l:]
def a(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
 return np.frombuffer(b,{'5126':np.float32,'5125':np.uint32,'5123':np.uint16}[str(a['componentType'])],count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],n)
p=a(0).copy()[:,[0,2,1]];p[:,1]*=-1
print('raw',p.min(0),p.max(0))
p-=p.mean(0);th=np.deg2rad(-5);M=np.array([[1,0,0],[0,np.cos(th),-np.sin(th)],[0,np.sin(th),np.cos(th)]])
p=p@M.T;p*=.32/(p[:,2].max()-p[:,2].min());p[:,2]+=1.85-p[:,2].max();p[:,0]-=(p[:,0].max()+p[:,0].min())/2;p[:,1]+=-.045-(p[:,1].max()+p[:,1].min())/2
print('normalized',p.min(0),p.max(0))
uv=a(2)*2048-.5;F=a(3).reshape(-1,3);N=2048
pos=np.full((N,N,3),np.nan,np.float32)
for i in F:
 t=uv[i];lo=np.maximum(0,np.ceil(t.min(0)).astype(int));hi=np.minimum(N-1,np.floor(t.max(0)).astype(int))
 if np.any(lo>hi):continue
 X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));v=np.stack([X-t[0,0],Y-t[0,1]],-1);u=t[1]-t[0];w=t[2]-t[0];d=u[0]*w[1]-u[1]*w[0]
 if abs(d)<1e-7:continue
 s=(v[...,0]*w[1]-v[...,1]*w[0])/d;t2=(u[0]*v[...,1]-u[1]*v[...,0])/d;m=(s>=-.0001)&(t2>=-.0001)&(s+t2<=1.0001)
 pos[Y[m],X[m]]=p[i[0]]+s[m,None]*(p[i[1]]-p[i[0]])+t2[m,None]*(p[i[2]]-p[i[0]])
valid=np.isfinite(pos[...,0]);print('covered',valid.sum(),valid.mean());_,ind=distance_transform_edt(~valid,return_indices=True);pos=pos[tuple(ind)]
np.savez_compressed(root/'uv-pos.npz',pos=pos,valid=valid)
