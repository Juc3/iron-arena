"""Exact per-source piece ranges and local-space bounds for reversible armor sliders."""
import pathlib,json,struct,numpy as np,collections,re
P=pathlib.Path(__file__).resolve().parent;r=json.loads((P/'marshal-runtime-packed.report.json').read_text());src=pathlib.Path(r['source']);b=src.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);nodes=j['nodes'];pa={k:i for i,o in enumerate(nodes)for k in o.get('children',[])};skin=j['skins'][0];joint_names=[nodes[i]['name']for i in skin['joints']];map_node={o['name']:o for o in nodes if 'mesh'in o};dt={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'};sizes={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];return np.frombuffer(b,dtype=dt[a['componentType']],count=a['count']*sizes[a['type']],offset=20+n+8+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],sizes[a['type']])
def group(name):
 side='L' if re.search(r'_L(?:_|$)',name) else 'R' if re.search(r'_R(?:_|$)',name) else ''
 if name.startswith('Armor_Torso_Gorget'):return 'gorget'
 if name.startswith('Armor_Torso_Fauld') or name.startswith('Armor_Lower_Fauld'):return 'waist armor'
 if name.startswith('Armor_Torso_Sash'):return 'sash'
 if name.startswith('Armor_Torso'):return 'chest armor'
 if name.startswith('Armor_Shoulders'):return 'shoulder '+side
 if name.startswith('Armor_Arms'):return 'forearm '+side
 if name.startswith('Armor_Gauntlets'):return 'gauntlet '+side
 if name.startswith('Armor_Lower_Cuisse'):return 'thigh '+side
 if name.startswith('Armor_Lower_Tasset'):return 'tasset '+side
 if name.startswith('Armor_Lower_Kneecop'):return 'knee '+side
 if name.startswith('Armor_Lower_Greave'):return 'shin '+side
 if name.startswith('Armor_Lower_Sabaton'):return 'sabatons '+side
 if name.startswith('Marshal_Regalia_Boots'):return 'underboot '+side
 if name.startswith('Marshal_Regalia_Belt'):return 'belt'
 if name.startswith('Character_Historian'):return 'historian accessories'
 if name.startswith('Character_Cloak_'):return 'cloak attachments'
 return None
pieces={}; groups=collections.defaultdict(list)
for batch,ranges in r['batches'].items():
 for sr in ranges['sourceRanges']:
  name=sr['node'];g=group(name)
  if not g:continue
  p=j['meshes'][map_node[name]['mesh']]['primitives'][sr['sourcePrimitive']];a=arr(p['attributes']['POSITION']);jo=arr(p['attributes']['JOINTS_0']);we=arr(p['attributes']['WEIGHTS_0']);piece=pieces.setdefault(name,{'group':g,'boundsMin':[1e9]*3,'boundsMax':[-1e9]*3,'jointAccum':[0.]*53,'ranges':[]});piece['boundsMin']=np.minimum(piece['boundsMin'],a.min(0)).tolist();piece['boundsMax']=np.maximum(piece['boundsMax'],a.max(0)).tolist();ww=np.bincount(jo.reshape(-1),weights=we.reshape(-1),minlength=53);piece['jointAccum']=(np.array(piece['jointAccum'])+ww).tolist();piece['ranges'].append({'batch':batch,'vertexStart':sr['vertexStart'],'vertexCount':sr['vertexCount'],'indexStart':sr['indexStart'],'indexCount':sr['indexCount']})
for name,p in pieces.items():
 p['piecePivot']=((np.array(p['boundsMin'])+p['boundsMax'])*.5).tolist();p['dominantBone']=joint_names[int(np.argmax(p.pop('jointAccum')))];groups[p['group']].append(name)
gs={}
for name,items in groups.items():
 lo=np.array([pieces[n]['boundsMin']for n in items]).min(0);hi=np.array([pieces[n]['boundsMax']for n in items]).max(0);gs[name]={'pieces':sorted(items),'groupPivot':((lo+hi)*.5).tolist(),'boundsMin':lo.tolist(),'boundsMax':hi.tolist()}
meta={'sourceSha256':r['sourceSha256'],'packedSha256':r['sha256'],'pieceCount':len(pieces),'groupCount':len(gs),'coordinateSpace':'glTF Y-up character bind-space; all mesh nodes identity under exact canonical rig; uniform positive scale only','defaultRange':[.85,1.15],'pieces':dict(sorted(pieces.items())),'groups':dict(sorted(gs.items()))}
(P/'marshal-armor-controls.json').write_text(json.dumps(meta,separators=(',',':')));print('pieces',len(pieces),'groups',len(gs),sorted(gs))
