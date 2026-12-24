from pathlib import Path
import json,struct,collections,sys,math
p=Path(sys.argv[1]);data=p.read_bytes()
magic,ver,total=struct.unpack_from('<4sII',data)
assert magic==b'glTF' and ver==2 and total==len(data)
ln,tag=struct.unpack_from('<I4s',data,12);assert tag==b'JSON'
j=json.loads(data[20:20+ln])
nodes=j.get('nodes',[]);meshes=j.get('meshes',[]);accessors=j.get('accessors',[])
cnt=collections.Counter();tris=0
for m in meshes:
    for q in m['primitives']:
        assert q.get('mode',4)==4
        count=accessors[q['indices']]['count'] if 'indices'in q else accessors[q['attributes']['POSITION']]['count']
        assert count%3==0
        tris+=count//3
        cnt[q.get('material',-1)]+=1
        for k in ('POSITION','NORMAL'):
            assert k in q['attributes'],(m.get('name'),k)
print(json.dumps({'bytes':len(data),'triangles':tris,'mesh_count':len(meshes),'primitive_draws':sum(cnt.values()),'material_count':len(j.get('materials',[])),'texture_count':len(j.get('textures',[])),'embedded_images':sum('bufferView'in im for im in j.get('images',[])),'external_images':sum('uri'in im and not im['uri'].startswith('data:') for im in j.get('images',[])),'named_nodes':[n.get('name') for n in nodes if n.get('name','') in ('MarshalRig','pelvis','torso','head','upper_arm.L','upper_arm.R','forearm.L','forearm.R','hand.L','hand.R','thigh.L','thigh.R','shin.L','shin.R','foot.L','foot.R')],'animation_count':len(j.get('animations',[])), 'material_maps':[{'name':m.get('name'),'baseColor':bool(m.get('pbrMetallicRoughness',{}).get('baseColorTexture')),'normal':bool(m.get('normalTexture')),'metalRough':bool(m.get('pbrMetallicRoughness',{}).get('metallicRoughnessTexture'))} for m in j.get('materials',[])]},indent=2))
