"""Confirm original nine face/eye primitives are byte-exact after frozen graft."""
import pathlib,json,sys,numpy as np
from check_candidate import Asset,BASE_NAMES,DEFAULT
a=Asset(sys.argv[3]if len(sys.argv)>3 else DEFAULT);b=Asset(sys.argv[1])
out={}
for name in BASE_NAMES:
 x=next(n for n in a.nodes if n.get('name')==name);y=next(n for n in b.nodes if n.get('name')==name)
 p1=a.j['meshes'][x['mesh']]['primitives'];p2=b.j['meshes'][y['mesh']]['primitives'];assert len(p1)==len(p2)
 rr=[]
 for pr,pc in zip(p1,p2):
  assert set(pr['attributes'])==set(pc['attributes'])
  attr={k:np.array_equal(a.accessor(v,False),b.accessor(pc['attributes'][k],False))and a.accessor(v,False).tobytes()==b.accessor(pc['attributes'][k],False).tobytes()for k,v in pr['attributes'].items()}
  ind=a.accessor(pr['indices'],False).tobytes()==b.accessor(pc['indices'],False).tobytes()
  mat=a.material(pr['material'])==b.material(pc['material'])
  rr.append({'exact_attribute_accessor_bytes':attr,'exact_index_accessor_bytes':ind,'exact_material_including_encoded_pixel_hash':mat})
 out[name]=rr
pathlib.Path(sys.argv[2]).write_text(json.dumps(out,indent=2))
assert all(all(x['exact_attribute_accessor_bytes'].values())and x['exact_index_accessor_bytes']and x['exact_material_including_encoded_pixel_hash']for row in out.values()for x in row)
print('exact byte arrays + material texture data validated for',sum(map(len,out.values())),'source primitives')
