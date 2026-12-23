"""Read-only comparison of matched before/after studio playback frames.
Usage: python compare-native-studio-playback.py playback-dir [...]; uses supplied manifests.
Raw pixel difference includes body+prop+lighting/non-silhouette; not GPU FPS/perceptual test.
"""
import json,sys,itertools,collections
from pathlib import Path
import numpy as np
from PIL import Image
rows=[];family_pairs=[];sources=[]
def delta(a,b):
 d=np.max(np.abs(a.astype(np.int16)-b.astype(np.int16)),axis=2)
 return {'changed15':int((d>15).sum()),'meanMaxChannelDelta':float(d.mean())}
def crop(im,side):
 # One-angle panel consists of two square panels side by side, header above.
 H,W=im.shape[:2];size=W//2;return im[H-size:,side*size:(side+1)*size]
for source in sys.argv[1:]:
 root=Path(source);m=json.loads((root/'playback-manifest.json').read_text());sources.append({k:m.get(k) for k in ['reference','candidate','fps','tempo','oneAngle','frames']})
 all_cache={}
 for a in m['actions']:
  seq=[]
  # actual renderer source pads .18s before and .15s after each move.
  offset=round(.18*a['fps'])
  for n in range(a['count']):
   t=np.floor((n-offset)/a['fps']*a['tempo']*60+1e-8)/60
   im=np.asarray(Image.open(root/f"{a['start']+n:05}.png").convert('RGB'))
   seq.append((float(t),[crop(im,side) for side in [0,1]]))
  all_cache[a['action']]=(a,seq)
  for side in [0,1]:
   steps=[]
   for (t0,x),(t1,y) in zip(seq,seq[1:]):
    if t1<=0 or t0>=a['duration']:continue
    steps.append(delta(x[side],y[side]))
   q=[x['changed15'] for x in steps]
   rows.append({'source':m['candidate'],'action':a['action'],'side':'original' if side==0 else 'candidate','fps':a['fps'],'tempo':a['tempo'],'steps':len(q),'meanChanged15PerStep':float(np.mean(q)),'p95Changed15PerStep':float(np.quantile(q,.95)),'maxChanged15PerStep':max(q),'totalChanged15':sum(q)})
 families=collections.defaultdict(list)
 for name in all_cache:families[name.split('-')[0]].append(name)
 for family,actions in families.items():
  for n1,n2 in itertools.combinations(actions,2):
   a1,s1=all_cache[n1];a2,s2=all_cache[n2]
   for fraction in [.20,.40,.60,.80]:
    f1=min(s1,key=lambda x:abs(x[0]-fraction*a1['duration']));f2=min(s2,key=lambda x:abs(x[0]-fraction*a2['duration']))
    for side in [0,1]:
     family_pairs.append({'source':m['candidate'],'family':family,'a':n1,'b':n2,'normalizedTime':fraction,'side':'original' if side==0 else 'candidate',**delta(f1[1][side],f2[1][side])})
summary={}
for family in sorted(set(x['family'] for x in family_pairs)):
 summary[family]={}
 for side in ['original','candidate']:
  r=[x for x in rows if x['action'].startswith(family+'-') and x['side']==side];p=[x for x in family_pairs if x['family']==family and x['side']==side]
  summary[family][side]={'meanAdjacentFrameChangedPixels':float(np.mean([x['meanChanged15PerStep'] for x in r])),'maxAdjacentFrameChangedPixels':max(x['maxChanged15PerStep'] for x in r),'meanSameFamilyNormalizedTimeChangedPixels':float(np.mean([x['changed15'] for x in p]))}
print(json.dumps({'scope':'matched actual studio renderer frames at authored native wall duration, one camera. Pixel delta threshold 15 of max RGB in square view, text cropped. Distinctness uses normalized whole-action fractions (not equal gameplay phase); includes props, body and local lighting. Not real gameplay FPS, perceptual evaluation, or independent silhouette mask. Some sources are earlier R4B, exact revision listed.','sources':sources,'summary':summary,'actions':rows,'pairs':family_pairs},indent=2))
