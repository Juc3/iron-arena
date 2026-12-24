"""Read-only independent GLB material, joints, and head geometry audit (no Blender re-export)."""
import sys, pathlib, json, collections
import numpy as np
old=pathlib.Path(__file__).resolve().parent.parent/'marshal-body-v10-audit'/'check_bind_contract.py'
code=old.read_text();ns={};exec(code[:code.index('A=process(sys.argv[1])')],ns)
read,acc,transforms=ns['read'],ns['acc'],ns['transforms']

def analyze(p):
 raw,j,b=read(p);pa,world=transforms(j);out={'source':str(p),'materials':[],'skins':[],'head_meshes':[]}
 for i,m in enumerate(j.get('materials',[])):
  out['materials'].append({'index':i,'name':m.get('name'),'alphaMode':m.get('alphaMode','OPAQUE'),'baseAlpha':m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[3],'texture':bool('baseColorTexture' in m.get('pbrMetallicRoughness',{})),'normal':bool('normalTexture' in m)})
 for i,s in enumerate(j.get('skins',[])):
  names=[j['nodes'][k].get('name') for k in s['joints']];out['skins'].append({'index':i,'joint_count':len(names),'head_like':[n for n in names if 'head' in n.lower() or 'neck' in n.lower()],'unique_names':len(set(names))})
 for n in j.get('nodes',[]):
  if 'mesh' not in n:continue
  name=n.get('name','');mesh=j['meshes'][n['mesh']];lower=name.lower()
  if not any(x in lower for x in ('head','skin','eye','face','hair','beard','brow','mustache','moustache','scalp','lash','groom','neck','body_inspection')):continue
  names=[j['nodes'][k].get('name') for k in j['skins'][n['skin']]['joints']] if 'skin' in n else []
  r={'name':name,'skin':n.get('skin'),'primitives':[]}
  for x in mesh['primitives']:
   a=x['attributes'];pos=acc(j,b,a['POSITION']);pr={'verts':len(pos),'finite':bool(np.all(np.isfinite(pos))),'bounds':[pos.min(0).tolist(),pos.max(0).tolist()],'material':out['materials'][x['material']] if 'material' in x else None}
   if 'indices' in x:
    ind=acc(j,b,x['indices']).reshape(-1,3);tri=pos[ind];norm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);pr['triangles']=len(ind);pr['zero_area_tris']=int(np.sum(np.linalg.norm(norm,axis=1)<1e-12));pr['indices_valid']=bool(ind.max()<len(pos))
   if names and 'JOINTS_0' in a:
    joints=acc(j,b,a['JOINTS_0']);wg=acc(j,b,a['WEIGHTS_0']);wacc=j['accessors'][a['WEIGHTS_0']];wg=wg.astype(np.float64)
    if wacc.get('normalized') and wacc['componentType']!=5126:wg/=np.iinfo(ns['D'][wacc['componentType']]).max
    weight_sum=wg.sum(1);pr['weight_max_error']=float(np.max(abs(weight_sum-1)));pr['bad_joint_refs']=int((joints>=len(names)).sum());used={names[int(k)]:float(wg[joints==k].sum()) for k in np.unique(joints) if k<len(names)};pr['weights_used']={k:round(v,6) for k,v in sorted(used.items()) if v>1e-6}
   r['primitives'].append(pr)
  out['head_meshes'].append(r)
 return out
r=analyze(sys.argv[1]);out=json.dumps(r,indent=2);pathlib.Path(sys.argv[2]).write_text(out);print('Head parts:',[n['name'] for n in r['head_meshes']]);print('Skins:',r['skins']);print('Transparent head parts:',[(m['name'],pr['material']['alphaMode']) for m in r['head_meshes'] for pr in m['primitives'] if pr['material'] and pr['material']['alphaMode']!='OPAQUE'])
