"""Temporal garment atlas preserving raw actual qualified spatial fields at
observed contact samples. Smooth anticipatory/recovery weights only outside
contact interval; interpolate continuous common maps between 120Hz source
samples rather than over-pulling with temporal maxima. Exact replay needed."""
import pathlib,json,hashlib
p=pathlib.Path(__file__).parent;out=p/'raw-phase';out.mkdir(exist_ok=True)
r=sorted([json.loads(l)for l in (p/'common-shear-sweep-sunken-crown-forward-roll-all-rows.jsonl').read_text().splitlines()],key=lambda q:2*q['i']+(q['kind']=='mid'));assert len(r)==79
def s(t):t=max(0,min(1,t));return t*t*(3-2*t)
fields=[]
for i,q in enumerate(r):
 m=q['metrics'];pin=m['pinY']-.001
 if 35<=i<=43:
  d=json.loads((p/'coupled-fields'/f'{i:03d}.json').read_text()) if i!=40 else json.loads((p/'f40-refined-coupled-field.json').read_text())
  fields.append({'type':'coupled','field':d['field'],'planar':d['planarField'],'pinY':d['field']['pinY'],'fi':i,'scale':1})
 else:
  fields.append({'type':'common','profile':m['profile'],'amp':m['amp'],'pinY':pin,'fi':i,'scale':1})
# Original source dock becomes visible at f3, first actual contact f7.
# Small anticipatory motion from authored dock phase, no raw contact pose altered.
first,last=14,51
for i in range(6,first):
 fields[i]={'type':'fade','source':fields[first],'pinY':fields[i]['pinY'],'scale':s((i-6)/(first-6)),'fi':i}
# Last contact f25 mid, source returns held f37. Recover to exact original.
for i in range(last+1,67):
 fields[i]={'type':'fade','source':fields[last],'pinY':fields[i]['pinY'],'scale':1-s((i-last)/(67-last)),'fi':i}
idx=[]
for i,m in enumerate(fields):
 m['rollU']=r[i]['rollU'];txt=json.dumps(m,separators=(',',':'));(out/f'{i:03d}.json').write_text(txt);idx.append({'fi':i,'sha256':hashlib.sha256(txt.encode()).hexdigest(),'rollU':m['rollU']})
(out/'manifest.json').write_text(json.dumps({'schema':'raw-qualified-shared-cloak-movement-v1','scope':'Private exact Sunken forward0 source-local inner cloak, 79 measured native/mid phase maps, anticipatory/recovery only outside actual contact, continuous common map interpolation. Not released pending exact independent/replay/material QA.','samples':79,'index':idx},indent=2))
