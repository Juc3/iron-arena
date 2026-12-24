"""Focused invariant gate for glTF skin data. Not a full Khronos validation.
Usage: python audit_glb_skin.py path/to/model.glb [more ...]
"""
import json,struct,sys,math,pathlib,collections
sizes={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
dimensions={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
def audit(path):
 f=path.open('rb');magic,version,total=struct.unpack('<4sII',f.read(12));assert magic==b'glTF' and version==2 and total==path.stat().st_size
 chunks={}
 while f.tell()<total:
  n,t=struct.unpack('<II',f.read(8));chunks[t]=f.read(n)
 j=json.loads(chunks[0x4E4F534A]);bin=chunks.get(0x004E4942,b'')
 def accessor(idx):
  a=j['accessors'][idx];view=j['bufferViews'][a['bufferView']];fmt,n=sizes[a['componentType']];k=dimensions[a['type']];stride=view.get('byteStride',n*k);offset=view.get('byteOffset',0)+a.get('byteOffset',0);rows=[]
  assert offset+(a['count']-1)*stride+k*n<=len(bin)
  for i in range(a['count']):
   x=struct.unpack_from('<'+fmt*k,bin,offset+i*stride)
   if a.get('normalized'):
    if fmt in ['B','H','I']:x=tuple(v/(2**(n*8)-1) for v in x)
    elif fmt in ['b','h']:x=tuple(max(v/(2**(n*8-1)-1),-1) for v in x)
   rows.append(x)
  return rows
 errors=[];active=0;verts=0;prims=0;nonfinite=0;maxerr=0.;outidx=0;unweighted=0;active_skins=set()
 for node in j.get('nodes',[]):
  if 'mesh' not in node:continue
  if 'skin' not in node:continue
  active+=1;active_skins.add(node['skin'])
  s=j['skins'][node['skin']];nj=len(s['joints'])
  if 'inverseBindMatrices' in s:
   ib=accessor(s['inverseBindMatrices'])
   if len(ib)!=nj or any(not all(math.isfinite(v) for v in row) for row in ib):errors.append('bad inverse bind data')
  for p in j['meshes'][node['mesh']]['primitives']:
   prims+=1;at=p['attributes']
   if 'JOINTS_0' not in at or 'WEIGHTS_0' not in at:errors.append('missing skin attribute on skinned primitive');continue
   js,ws=accessor(at['JOINTS_0']),accessor(at['WEIGHTS_0'])
   if len(js)!=len(ws) or len(ws)!=j['accessors'][at['POSITION']]['count']:errors.append('accessor count mismatch')
   for ids,values in zip(js,ws):
    verts+=1
    if not all(math.isfinite(w) for w in values):nonfinite+=1;continue
    if sum(values)<=1e-10:unweighted+=1
    maxerr=max(maxerr,abs(sum(values)-1))
    outidx+=sum(i<0 or i>=nj for i in ids)
    if any(w<0 for w in values):errors.append('negative weight')
 if active==0:errors.append('no active skinned mesh node (orphan skin is not skinning)')
 if outidx:errors.append('joint palette index out of range')
 if nonfinite or unweighted or maxerr>1e-5:errors.append('invalid weights')
 return {'file':path.name,'mesh_count':len(j.get('meshes',[])),'defined_skins':len(j.get('skins',[])),'used_skins':len(active_skins),'active_skinned_nodes':active,'skinned_primitives':prims,'skinned_vertices':verts,'max_weight_sum_error':maxerr,'invalid_joint_indices':outidx,'unweighted':unweighted,'nonfinite':nonfinite,'errors':sorted(set(errors)),'pass':not errors}
if __name__=='__main__':
 args=sys.argv[1:];require='--require' in args;results=[audit(pathlib.Path(p)) for p in args if p!='--require'];print(json.dumps(results,indent=2))
 if require and (not results or any(not r['pass'] for r in results)):sys.exit(1)
