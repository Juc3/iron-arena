import bpy,sys,pathlib,json,hashlib,collections,struct
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]); expected=collections.Counter()
for p in root.glob('*.glb'):
 data=p.read_bytes();jlen=struct.unpack('<I',data[12:16])[0];g=json.loads(data[20:20+jlen]);raw=data[28+jlen:]
 for im in g['images']:
  v=g['bufferViews'][im['bufferView']];i=v.get('byteOffset',0);b=raw[i:i+v['byteLength']];expected[hashlib.sha256(b).hexdigest()]+=1
actual=collections.Counter(hashlib.sha256(bytes(im.packed_file.data)).hexdigest() for im in bpy.data.images if im.source=='FILE')
assert actual==expected,(actual,expected)
counts={}
for name in ['glass-choir','cinder-orrery','null-canticle','sable-codex','thunder-reliquary']:
 col=bpy.data.collections[name]; meshes=[o for o in col.objects if o.type=='MESH'];
 for o in meshes:o.data.calc_loop_triangles()
 counts[name]=sum(len(o.data.loop_triangles) for o in meshes)
assert counts=={'glass-choir':15092,'cinder-orrery':24512,'null-canticle':23428,'sable-codex':24588,'thunder-reliquary':21872},counts
out={'packedFilesByteExact':True,'imageCount':sum(actual.values()),'triangleCounts':counts}
pathlib.Path('blender-packed-parity.json').write_text(json.dumps(out,indent=2)+'\n');print('archive parity',out)
