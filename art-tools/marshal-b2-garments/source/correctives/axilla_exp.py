exec(open('marshal-body-v7-correctives/weights_experiment.py').read().split("for f in [0")[0])
w=weights(1.2)
# Transfer fraction of arm weight into existing torso influences; smooth localized mask on rest axilla.
def axw(factor,spread):
 a=w.copy()
 for s in ['l','r']:
  sg=1 if s=='l' else -1
  ia=ind['upperarm_'+s]; torso=[ind[n] for n in names if n.startswith('spine_') or n=='pelvis' or n.startswith('clavicle')]
  center=np.array([sg*.19,.025,1.33]);d=(P-center)/np.array([.055,.07,.075])*spread
  t=np.clip(1.-np.linalg.norm(d,axis=1),0,1);mask=t*t*(3-2*t)
  # transfer toward torso weighted sources
  dt=a[:,ia]*factor*mask
  if factor<0:dt=np.maximum(dt,-a[:,torso].sum(1)*.7)
  ts=a[:,torso].sum(1)
  valid=ts>.05;dt*=valid
  a[:,ia]-=dt;a[:,torso]+=dt[:,None]*a[:,torso]/np.maximum(ts[:,None],1e-8)
 return a
for fac in [-.5,.5,1.0,-1.0]:
 a=axw(fac,1.)
 for k in ['relaxed','left_raise','right_raise','left_flex_120','crouch']:
  V=skin(a,k);pairs,ratio,lo,hi=test(V);print('AX',fac,k,len(pairs-baseline),np.round(ratio,3),lo,hi,flush=True)
