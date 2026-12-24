"""Read V8 exact GLB, trim references to meshes not part of eight-collar probe.
Keep actual skin/mesh bytes, transforms, indices, material references unchanged.
This derived read-only probe avoids loading full body geometry; source not changed.
"""
import pathlib,struct,json,hashlib
P=pathlib.Path(__file__).resolve().parent.parent
src=P/'marshal-body-v8-assembly/marshal-armored-v8.glb';out=pathlib.Path(__file__).resolve().parent/'collar-probe.glb'
d=src.read_bytes();n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n]);b=d[20+n:]
prefixes=('Armor_Torso_Gorget','Armor_Shoulders_Cap','Marshal_Regalia_Mantle_ShoulderFold','Marshal_Regalia_Mantle_Draped','Marshal_Regalia_Mantle_Oxblood')
keep=[]
for node in j['nodes']:
 if 'mesh' not in node:continue
 if node.get('name','').startswith(prefixes):keep.append(node['name']);continue
 for k in ('mesh','skin','weights'):node.pop(k,None)
assert len(keep)==8,keep
s=json.dumps(j,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
output=struct.pack('<4sII',b'glTF',2,20+len(s)+len(b))+struct.pack('<I4s',len(s),b'JSON')+s+b
out.write_bytes(output)
print('kept',keep,'source sha',hashlib.sha256(d).hexdigest(),'output sha',hashlib.sha256(output).hexdigest(),'binary bytes identical',b==output[20+len(s):])
