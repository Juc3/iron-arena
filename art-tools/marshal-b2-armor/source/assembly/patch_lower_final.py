"""Exact rigid translation of sabaton vertex payloads to match lower-v4-final; no other GLB bytes altered except metadata/bounds."""
import struct,json,pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;f=P/'marshal-armored-v8.glb';src=P.parent/'marshal-body-v8-lower/lower-v4-final.blend';options=json.loads((src.parent/'toe-fit-options.json').read_text())
shift={k:float(v['selected_shift_mm'])/1000 for k,v in options.items()}
raw=f.read_bytes();n,t=struct.unpack_from('<II',raw,12);j=json.loads(raw[20:20+n]);sz,t=struct.unpack_from('<II',raw,20+n);b=bytearray(raw[28+n:28+n+sz])
changed={};nodes=[]
for node in j['nodes']:
 name=node.get('name','')
 if 'mesh' not in node or not name.startswith('Armor_Lower_Sabaton_'):continue
 side=name.rsplit('_',1)[-1];dz=shift[side];nodes.append(name)
 for p in j['meshes'][node['mesh']]['primitives']:
  idx=p['attributes']['POSITION']
  if idx in changed:assert changed[idx]==dz;continue
  a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3'
  off=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',12);ys=[]
  for i in range(a['count']):
   pos=off+i*st+4;y=struct.unpack_from('<f',b,pos)[0];struct.pack_into('<f',b,pos,y+dz);ys.append(struct.unpack_from('<f',b,pos)[0])
  assert len(ys)==a['count']
  a['min'][1]=min(ys);a['max'][1]=max(ys)
  changed[idx]=dz
assert nodes and changed
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4);raw=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b
f.write_bytes(raw);man=json.loads((P/'assembly-manifest.json').read_text())
for module in man['armor_sources']:
 if 'v8-lower' in module['path']:module['path']=str(src);module['sha256']=hashlib.sha256(src.read_bytes()).hexdigest()
for name in nodes:
 dz=shift[name.rsplit('_',1)[-1]]
 for k in [0,1]:man['mesh'][name]['bounds'][k][2]+=dz
man['final_glb_sha256']=hashlib.sha256(raw).hexdigest();man['lowerFinalSabatonFit']={'source':str(src),'shiftM':shift,'nodes':nodes};(P/'assembly-manifest.json').write_text(json.dumps(man,indent=2))
r={'source_blend_sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'candidate_sha256':hashlib.sha256(raw).hexdigest(),'nodes':nodes,'position_accessors':len(changed),'shiftsM':shift}
(P/'lower-final-patch.json').write_text(json.dumps(r,indent=2));print(r)
