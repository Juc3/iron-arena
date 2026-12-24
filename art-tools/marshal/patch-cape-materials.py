"""Reconcile the left/right exterior cape colors to the approved rear view.
Only the glTF material assignments are changed; binary vertex/texture data remains exact.
Run from Blender for the packed authoring file, or ordinary Python for the GLB.
"""
from pathlib import Path
import sys,json,struct,hashlib
home=Path(__file__).resolve().parent
if '--blend' in sys.argv:
    import bpy
    for prefix,names in [('Regalia_Mantle_Left',('Regalia_OxbloodLining','Regalia_CharcoalLining')),('Regalia_Mantle_Right',('Regalia_CharcoalMantle','Regalia_OxbloodLining'))]:
        matches=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith(prefix)]
        assert len(matches)==1,(prefix,len(matches))
        o=matches[0]
        assert len(o.data.materials)==2
        for i,name in enumerate(names):o.data.materials[i]=bpy.data.materials[name]
    bpy.ops.wm.save_as_mainfile(filepath=str(home/'marshal-final.blend'))
else:
    p=home/'marshal-v3.glb';d=p.read_bytes();n,typ=struct.unpack_from('<I4s',d,12);assert typ==b'JSON';j=json.loads(d[20:20+n]);unchanged=d[20+n:]
    mats={m['name']:i for i,m in enumerate(j['materials'])}
    for prefix,old,new in [
      ('Regalia_Mantle_Left',('Regalia_CharcoalMantle','Regalia_OxbloodLining'),('Regalia_OxbloodLining','Regalia_CharcoalLining')),
      ('Regalia_Mantle_Right',('Regalia_OxbloodLining','Regalia_CharcoalLining'),('Regalia_CharcoalMantle','Regalia_OxbloodLining'))]:
        matches=[m for m in j['meshes'] if m.get('name','').startswith(prefix)]
        assert len(matches)==1,(prefix,len(matches))
        q=matches[0]['primitives'];assert [x['material'] for x in q]==[mats[x] for x in old]
        for a,name in zip(q,new):a['material']=mats[name]
    raw=json.dumps(j,separators=(',',':'),ensure_ascii=True).encode();raw+=b' '*((-len(raw))%4)
    f=struct.pack('<4sII',b'glTF',2,20+len(raw)+len(unchanged))+struct.pack('<I4s',len(raw),b'JSON')+raw+unchanged
    out=home/'marshal-final.glb';out.write_bytes(f)
    assert out.read_bytes()[20+len(raw):]==unchanged
    print('final bytes',len(f),'sha256',hashlib.sha256(f).hexdigest(),'binary unchanged',hashlib.sha256(unchanged).hexdigest())
