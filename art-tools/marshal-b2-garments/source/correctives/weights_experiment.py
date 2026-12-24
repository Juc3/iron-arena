exec(open('marshal-body-v7-correctives/experiment.py').read().split("# DQ plus")[0])
names=[b.name for b in rig.data.bones];ind={n:i for i,n in enumerate(names)};W=np.zeros((len(P),len(names)),np.float32)
for v in body.data.vertices:
 for g in v.groups:
  n=body.vertex_groups[g.group].name
  if n in ind:W[v.index,ind[n]]=g.weight
Ph=np.c_[P,np.ones(len(P))].astype(np.float32)
trans={}
for k in poses:
 apply(k);trans[k]=np.array([pb[n].matrix @ rig.data.bones[n].matrix_local.inverted() for n in names],np.float32)
def skin(w,k):
 M=np.einsum('vb,bxy->vxy',w,trans[k])
 return np.einsum('vxy,vy->vx',M,Ph)[:,:3]
def weights(f):
 w=W.copy()
 for s in ['l','r']:
  for n1,n2,rad in [('upperarm','lowerarm',.10),('thigh','calf',.14)]:
   a=n1+'_'+s;b=n2+'_'+s;ba=rig.data.bones[a];bb=rig.data.bones[b]
   ia=ind[a];ib=ind[b];center=np.array(bb.head_local)
   d=np.array((ba.tail_local-ba.head_local).normalized()+(bb.tail_local-bb.head_local).normalized());d/=np.linalg.norm(d)
   pos=P-center;ax=pos@d; dist=np.linalg.norm(pos,axis=1);mask=(w[:,ia]+w[:,ib]>.90)&(dist<rad*1.5)
   r=rad*f
   t=np.clip(.5+ax/(2*r),0,1);t=t*t*(3-2*t)
   fade=np.clip((rad*1.5-dist)/(rad*.35),0,1);fade=fade*fade*(3-2*fade)
   wsum=w[:,ia]+w[:,ib];wt=np.where(mask,wsum*t*fade+w[:,ib]*(1-fade),w[:,ib])
   w[:,ib]=wt;w[:,ia]=wsum-wt
 return w
for f in [0,.4,.6,.8,1.0,1.2]:
 w= W if f==0 else weights(f)
 for k in ['left_flex_90','left_flex_120','knee_90','knee_115','crouch']:
  V=skin(w,k);pairs,ratio,lo,hi=test(V);print('W',f,k,len(pairs-baseline),np.round(ratio,3),lo,hi,flush=True)
