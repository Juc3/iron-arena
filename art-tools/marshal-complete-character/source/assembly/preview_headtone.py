# Preview copy only; original final GLB unchanged until root decision.
import json,struct,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent; f=P/'marshal-complete-v9.glb';raw=f.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);sz,t=struct.unpack_from('<II',raw,20+n);b=raw[28+n:28+n+sz];changed=[]
for node in j['nodes']:
 if 'mesh' not in node:continue
 for p in j['meshes'][node['mesh']]['primitives']:
  name=j['materials'][p['material']].get('name','')
  if name.startswith(('Marshal V9 / aged weathered human skin PBR','Marshal V9 / amber grey sclera eyes')):
   dropped=[k for k in list(p['attributes']) if k.startswith('COLOR_')]
   for k in dropped:p['attributes'].pop(k)
   changed.append({'node':node['name'],'material':name,'removed':dropped})
assert len(changed)==4
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
out=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b
(P/'preview-headtone.glb').write_bytes(out)
(P/'headtone-patch-preview.json').write_text(json.dumps({'parentSHA':hashlib.sha256(raw).hexdigest(),'previewSHA':hashlib.sha256(out).hexdigest(),'changed':changed,'binaryPayloadUnchanged':True},indent=2))
print(changed,flush=True)
