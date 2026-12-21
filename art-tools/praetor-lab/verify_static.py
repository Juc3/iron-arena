from pathlib import Path
from html.parser import HTMLParser
import json, struct, sys
d=Path(sys.argv[1])
for name in ['index.html','original-rig.js','pilot.js','pilot.css','vendor/loaders/GLTFLoader.js','praetor.glb','praetor-original.glb']:
    assert (d/name).is_file(),name
class Html(HTMLParser):
    def __init__(self):super().__init__();self.ids=set()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids,a['id']
            self.ids.add(a['id'])
        for key in ('src','href'):
            if a.get(key,'').startswith('./'):assert (d/a[key]).is_file(),a[key]
h=Html();h.feed((d/'index.html').read_text())
assert {'original','pilot','viewport','replay','scrub','rotate','zoom'}<=h.ids
def glb(name):
    b=(d/name).read_bytes()
    magic,version,total,n,kind=struct.unpack_from('<4sIIII',b)
    assert (magic,version,total,kind)==(b'glTF',2,len(b),0x4e4f534a)
    return json.loads(b[20:20+n])
g=glb('praetor.glb'); original=glb('praetor-original.glb')
assert len(g['animations'])==1
clip,=g['animations']; targets={(x['target']['node'],x['target']['path']) for x in clip['channels']}
assert len(targets)==len(clip['channels'])>=20
tri=sum(g['accessors'][p['indices']]['count']//3 for m in g['meshes'] for p in m['primitives'])
assert tri<20000
assert len(original['meshes'])>0
print(f'HTML assets, controls, both GLB containers and {len(targets)} unique tracks verified; {tri:,} triangles for the rebuilt mesh.')
