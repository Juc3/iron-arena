exec(open('marshal-body-v7-correctives/weights_experiment.py').read().split("for f in [0")[0])
w=weights(1.2)
for a in [8,10,13,15,17,19,21,23,25]:
 clear()
 for s in ['l','r']:arm(s,a,0,12)
 trans['temp']=np.array([pb[n].matrix @ rig.data.bones[n].matrix_local.inverted() for n in names],np.float32)
 V=skin(w,'temp');pairs,ratio,lo,hi=test(V);new=pairs-baseline;extras=np.array([F[i] for pair in new for i in pair]).flatten().astype(int)
 print('SHOULDER',a,len(new),np.round(ratio,3),lo,hi,'REST-REGION',P[extras].min(0) if len(extras) else None,P[extras].max(0) if len(extras) else None,flush=True)
 if a==13:
  np.savez(root/'shoulder13.npz',P=P,F=F,V=V,W=w,ids=extras)
