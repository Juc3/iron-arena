"""Deterministic exact skin-preserving GLB presentation batching; no mesh decimation.
Only hidden Body_Inspection is omitted. All visible attribute bytes are copied.
Morphing cloak nodes kept as authored including sparse position/normal targets.
"""
import pathlib,json,struct,hashlib,collections,copy,sys,math
import numpy as np
from PIL import Image
import io
ROOT=pathlib.Path(__file__).resolve().parent
src=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/'marshal-body-v12-assembly/marshal-complete-v12.glb'
out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'marshal-runtime-packed.glb'
b=src.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);binary=memoryview(b)[20+n+8:]
assert len(j['skins'])==1 and not j.get('animations') and len(j['buffers'])==1
original_nodes=j['nodes'];original_meshes=j['meshes'];skin=j['skins'][0]; rig_index=next(i for i,o in enumerate(original_nodes)if o['name']=='MarshalStudio53Rig');joint_ids=skin['joints'];assert len(joint_ids)==53
parent={k:i for i,o in enumerate(original_nodes)for k in o.get('children',[])}
meshnodes=[(i,o)for i,o in enumerate(original_nodes)if 'mesh'in o]
assert all(o.get('skin')==0 and parent[i]==rig_index and not any(k in o for k in ('matrix','translation','rotation','scale','children'))for i,o in meshnodes)
assert sum(o['name']=='Body_Inspection' for _,o in meshnodes)==1
DTYPES={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; ARITY={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
new=copy.deepcopy(j);new['accessors']=[];new['bufferViews']=[];new['meshes']=[];new['nodes']=[];new['images']=[];new['textures']=[]
result=bytearray();view_cache={};acc_cache={};report={};groups=collections.defaultdict(list);preserve=[];dropped=[]
def view_bytes(i):
 v=j['bufferViews'][i];assert v.get('buffer',0)==0;return binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def append_view(data,**extra):
 while len(result)%4:result.append(0)
 off=len(result);result.extend(data);idx=len(new['bufferViews']);new['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data),**extra});return idx
def copy_view(i):
 if i not in view_cache:
  v=j['bufferViews'][i];extra={k:copy.deepcopy(x)for k,x in v.items()if k not in ('buffer','byteOffset','byteLength')};view_cache[i]=append_view(view_bytes(i),**extra)
 return view_cache[i]
def copy_accessor(i):
 if i not in acc_cache:
  a=copy.deepcopy(j['accessors'][i]);
  if 'bufferView'in a:a['bufferView']=copy_view(a['bufferView'])
  if 'sparse'in a:
   for k in ('indices','values'):a['sparse'][k]['bufferView']=copy_view(a['sparse'][k]['bufferView'])
  acc_cache[i]=len(new['accessors']);new['accessors'].append(a)
 return acc_cache[i]
def arr(i):
 a=j['accessors'][i];assert 'sparse'not in a;v=j['bufferViews'][a['bufferView']];assert 'byteStride'not in v;size=ARITY[a['type']];return np.frombuffer(view_bytes(a['bufferView']),dtype=DTYPES[a['componentType']],count=a['count']*size,offset=a.get('byteOffset',0)).reshape(a['count'],size)
def signature(i):
 a=j['accessors'][i];return (a['componentType'],a['type'],a.get('normalized',False))
def new_acc(data,typ,ctype,normalized=False,target=34962,bounds=False):
 data=np.ascontiguousarray(data);assert data.dtype==np.dtype(DTYPES[ctype]);v=append_view(data.tobytes(),target=target);a={'bufferView':v,'componentType':ctype,'count':len(data),'type':typ};
 if normalized:a['normalized']=True
 if bounds:a['min']=data.min(0).tolist();a['max']=data.max(0).tolist()
 idx=len(new['accessors']);new['accessors'].append(a);return idx
# Dedup byte-identical embedded image data (e.g. V12 neck and head share all three ash maps).
image_map={};hashes={};images_report=[]
for i,im in enumerate(j['images']):
 raw=view_bytes(im['bufferView']);h=hashlib.sha256(raw).hexdigest()
 assert 'uri'not in im
 if h not in hashes:
  newim=copy.deepcopy(im);newim['bufferView']=copy_view(im['bufferView']);hashes[h]=len(new['images']);new['images'].append(newim)
  x=Image.open(io.BytesIO(raw));images_report.append({'source':i,'name':im.get('name'),'size':list(x.size),'hash':h,'bytes':len(raw)})
 image_map[i]=hashes[h]
# Keep sampler and extensions exactly, remap texture source. Dedup only identical source/sampler/extensions.
texture_map={};tex_hash={}
for i,t in enumerate(j['textures']):
 q=copy.deepcopy(t);assert 'extensions'not in q; q['source']=image_map[q['source']]
 key=json.dumps({k:v for k,v in q.items()if k!='name'},sort_keys=True)
 if key not in tex_hash:tex_hash[key]=len(new['textures']);new['textures'].append(q)
 texture_map[i]=tex_hash[key]
def remap_material(x):
 if isinstance(x,list):
  for y in x:remap_material(y)
 elif isinstance(x,dict):
  for k,v in x.items():
   if k.endswith('Texture') and isinstance(v,dict) and 'index'in v:v['index']=texture_map[v['index']]
   remap_material(v)
for mat in new['materials']:remap_material(mat)
# Retain actual skinned morph source nodes as-is; prune inspection-only hidden body.
for i,o in meshnodes:
 m=original_meshes[o['mesh']]
 if o['name']=='Body_Inspection':dropped.append((i,o,m));continue
 if any('targets'in p for p in m['primitives']):preserve.append((i,o,m));continue
 for k,p in enumerate(m['primitives']):
  assert p.get('mode',4)==4 and not p.get('extensions') and 'indices'in p
  sig=tuple((name,signature(a))for name,a in sorted(p['attributes'].items())); key=(p.get('material'),sig,p.get('mode',4))
  groups[key].append((i,o,m,k,p))
# Preserve all non-mesh nodes; remap joint and scene indices exactly.
keep=[i for i,o in enumerate(original_nodes)if 'mesh'not in o]+[i for i,_,_ in preserve]
node_map={i:k for k,i in enumerate(keep)};assert all(i in node_map for i in joint_ids) and rig_index in node_map
for i in keep:
 o=copy.deepcopy(original_nodes[i]);o['children']=[node_map[k]for k in o.get('children',[])if k in node_map]
 if not o['children']:o.pop('children')
 new['nodes'].append(o)
new['skins'][0]['joints']=[node_map[i]for i in joint_ids];new['skins'][0]['inverseBindMatrices']=copy_accessor(skin['inverseBindMatrices'])
if 'skeleton'in skin:new['skins'][0]['skeleton']=node_map[skin['skeleton']]
for sc in new['scenes']:sc['nodes']=[node_map[i]for i in sc['nodes']]
# Morph primitives use sparse accessors. Copy byte-for-byte and preserve target names/defaults.
for idx,o,m in preserve:
 mm=copy.deepcopy(m)
 for p in mm['primitives']:
  p['attributes']={k:copy_accessor(i)for k,i in p['attributes'].items()};p['indices']=copy_accessor(p['indices']);p['targets']=[{k:copy_accessor(i)for k,i in t.items()}for t in p['targets']]
 new['nodes'][node_map[idx]]['mesh']=len(new['meshes']);new['meshes'].append(mm)
rig=new['nodes'][node_map[rig_index]];rig.setdefault('children',[])
# Concatenate vertices within compatible attribute/material cohorts; index rebasing only.
single_labels=collections.Counter(rows[0][1]['name']for rows in groups.values()if len(rows)==1)
for k,((mat,sig,mode),rows)in enumerate(groups.items()):
 counts=[j['accessors'][p['attributes']['POSITION']]['count']for _,_,_,_,p in rows];attributes={};source_ranges=[];vbase=0;ibase=0;indices=[]
 for (i,o,m,pindex,p),count in zip(rows,counts):
  a=arr(p['indices']).astype(np.uint32).reshape(-1);assert len(a)%3==0 and a.max()<count
  indices.append(a+vbase);source_ranges.append({'node':o['name'],'mesh':m['name'],'sourcePrimitive':pindex,'vertexStart':vbase,'vertexCount':count,'indexStart':ibase,'indexCount':len(a)})
  vbase+=count;ibase+=len(a)
 for name,(ct,typ,norm)in sig:
  arrays=[arr(p['attributes'][name])for _,_,_,_,p in rows];assert all(len(a)==n for a,n in zip(arrays,counts));a=np.concatenate(arrays,axis=0);attributes[name]=new_acc(a,typ,ct,norm,bounds=name=='POSITION')
 ix=np.concatenate(indices);ctype=5123 if vbase<=65536 else 5125;ix=ix.astype(DTYPES[ctype]);ixid=new_acc(ix,'SCALAR',ctype,target=34963)
 pp={'attributes':attributes,'indices':ixid,'mode':mode}
 if mat is not None:pp['material']=mat
 label=rows[0][1]['name'] if len(rows)==1 else f'MarshalBatch_{mat:02d}_{k:02d}'
 if label in single_labels and single_labels[label]>1:label+=f'_Mat{mat:02d}_{k:02d}'
 node={'name':label,'mesh':len(new['meshes']),'skin':0,'extras':{'marshalRuntimeBatch':True,'originalNodeCount':len(set(x['node']for x in source_ranges))}}
 new['meshes'].append({'name':label+' mesh','primitives':[pp]});rig['children'].append(len(new['nodes']));new['nodes'].append(node)
 report[label]={'material':mat,'attributes':[x[0]for x in sig],'vertexCount':vbase,'indexCount':ibase,'sourceRanges':source_ranges,'nodeIndex':len(new['nodes'])-1}
while len(result)%4:result.append(0)
new['buffers']=[{'byteLength':len(result)}];new['asset']['generator']='Marshal exact runtime presentation batching; preserved source skin, images, and visible mesh data'
js=json.dumps(new,separators=(',',':')).encode();js+=b' '*( (-len(js))%4 );payload=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(result))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(result),b'BIN\0')+result;out.write_bytes(payload)
# Validate exact roundtrip slice-by-slice, not only counts.
loaded=out.read_bytes();ln=struct.unpack_from('<I',loaded,12)[0];ll=json.loads(loaded[20:20+ln]);lb=memoryview(loaded)[20+ln+8:]
def larr(i):
 a=ll['accessors'][i];v=ll['bufferViews'][a['bufferView']];return np.frombuffer(lb,dtype=DTYPES[a['componentType']],count=a['count']*ARITY[a['type']],offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],ARITY[a['type']])
old_lookup={o['name']:m for _,o,m in [(i,o,original_meshes[o['mesh']])for i,o in meshnodes]};checked=0
for label,r in report.items():
 p=ll['meshes'][ll['nodes'][r['nodeIndex']]['mesh']]['primitives'][0]
 for sr in r['sourceRanges']:
  op=old_lookup[sr['node']]['primitives'][sr['sourcePrimitive']];vstart=sr['vertexStart'];vcount=sr['vertexCount'];istart=sr['indexStart'];icount=sr['indexCount']
  for name,i in op['attributes'].items():assert np.array_equal(arr(i),larr(p['attributes'][name])[vstart:vstart+vcount]);checked+=1
  assert np.array_equal(arr(op['indices']).reshape(-1).astype(np.uint32),larr(p['indices']).reshape(-1)[istart:istart+icount].astype(np.uint32)-vstart);checked+=1
# Confirm skin inverse binds and exact named rest joints unchanged.
assert np.array_equal(arr(skin['inverseBindMatrices']),larr(ll['skins'][0]['inverseBindMatrices']))
for newi,oldi in zip(ll['skins'][0]['joints'],joint_ids):
 a=ll['nodes'][newi];bnode=original_nodes[oldi]
 assert all(a.get(k)==bnode.get(k)for k in ('name','matrix','translation','rotation','scale'))
# Verify every copied sparse accessor and image view byte identical.
for oldi,newi in view_cache.items():v=ll['bufferViews'][newi];assert bytes(view_bytes(oldi))==bytes(lb[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])
def triangles(doc):return sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes']for p in m['primitives'])
report_all={'source':str(src),'sourceSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'output':out.name,'sha256':hashlib.sha256(payload).hexdigest(),'sourceBytes':src.stat().st_size,'packedBytes':len(payload),'sourceTriangles':triangles(j),'packedTriangles':triangles(ll),'sourcePrimitives':sum(len(m['primitives'])for m in j['meshes']),'packedPrimitives':sum(len(m['primitives'])for m in ll['meshes']),'sourceImages':len(j['images']),'packedImages':len(ll['images']),'sourceTextures':len(j['textures']),'packedTextures':len(ll['textures']),'uniqueRawRgbaMipMiB':sum(x['size'][0]*x['size'][1]*4*4/3/1024**2 for x in images_report),'sourceSkinJointCount':len(joint_ids),'packedSkinJointCount':len(ll['skins'][0]['joints']),'dropped':[{'name':o['name'],'triangles':sum(j['accessors'][p['indices']]['count']//3 for p in m['primitives'])}for _,o,m in dropped],'retainedMorphs':[{'name':o['name'],'targetNames':m.get('extras',{}).get('targetNames'),'primitives':len(m['primitives'])}for _,o,m in preserve],'sourceSliceChecks':checked,'copiedViewsVerified':len(view_cache),'exactBoneBind':True,'batches':report,'images':images_report}
assert report_all['sourceTriangles']-report_all['packedTriangles']==report_all['dropped'][0]['triangles']
assert len(report)==len(groups) and sum(v['indexCount']//3 for v in report.values())+sum(j['accessors'][p['indices']]['count']//3 for _,o,m in preserve for p in m['primitives'])==report_all['packedTriangles']
(out.with_suffix('.report.json')).write_text(json.dumps(report_all,indent=2));print(json.dumps({k:v for k,v in report_all.items()if k not in ('batches','images')},indent=2))
