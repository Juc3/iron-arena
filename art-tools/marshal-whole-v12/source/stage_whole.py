#!/usr/bin/env python3
"""Stage an exact GLB in bounded regular-file chunks, with actual matching render posters."""
import argparse,hashlib,json,struct,os,shutil
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--runtime',default=str(Path(__file__).parent/'runtime'))
p.add_argument('--glb',required=True);p.add_argument('--label',required=True)
for key in ('hero','front','side','back','portrait'):p.add_argument('--'+key)
p.add_argument('--hide-node',action='append',default=[]);p.add_argument('--show-node',action='append',default=[])
p.add_argument('--chunk-mib',type=int,default=8)
args=p.parse_args();assert args.hero or args.front,'At least one exact hero/front still required';runtime=Path(args.runtime).resolve();assets=runtime/'assets';assets.mkdir(parents=True,exist_ok=True);src=Path(args.glb).resolve()
chunk_size=args.chunk_mib*1024*1024
assert 1<=args.chunk_mib<=12,'chunk cap 12MiB'
with src.open('rb') as f:
 magic,version,size=struct.unpack('<4sII',f.read(12));assert magic==b'glTF' and version==2 and size==src.stat().st_size
 n,kind=struct.unpack('<I4s',f.read(8));assert kind==b'JSON'
 g=json.loads(f.read(n))
assert not any('uri' in x and not x['uri'].startswith('data:') for x in g.get('buffers',[])+g.get('images',[])),'GLB has external asset references'
assert not set(args.hide_node)&set(args.show_node),'overlapping visibility instructions'
for name in args.hide_node+args.show_node:assert sum(n.get('name')==name for n in g.get('nodes',[]))==1,('missing/ambiguous node',name)
triangles=0
for m in g.get('meshes',[]):
 for prim in m['primitives']:
  assert prim.get('mode',4)==4,'unexpected primitive topology'
  a=g['accessors'][prim.get('indices',prim['attributes']['POSITION'])];assert a['count']%3==0
  triangles+=a['count']//3
joints=len({i for skin in g.get('skins',[]) for i in skin['joints']})
directory=assets/'parts';directory.mkdir(exist_ok=True);sha=hashlib.sha256();parts=[]
with src.open('rb') as f:
 while chunk:=f.read(chunk_size):
  sha.update(chunk);partsha=hashlib.sha256(chunk).hexdigest()
  name=f'chunk-{len(parts):03d}-{partsha[:12]}.bin';dest=directory/name
  if not dest.exists() or dest.stat().st_size!=len(chunk) or hashlib.sha256(dest.read_bytes()).hexdigest()!=partsha:
   tmp=dest.with_suffix('.staging');tmp.write_bytes(chunk);os.replace(tmp,dest)
  parts.append({'file':'assets/parts/'+name,'bytes':len(chunk),'sha256':partsha})
digest=sha.hexdigest()
def stage_poster(src,key):
 src=Path(src).resolve();assert src.is_file() and src.stat().st_size>10000,src
 ext=src.suffix.lower();assert ext in ('.png','.jpg','.jpeg','.webp'),src
 dest=assets/('whole-'+key+ext)
 if src!=dest:
  tmp=dest.with_suffix(dest.suffix+'.staging');tmp.unlink(missing_ok=True)
  try:os.link(src,tmp)
  except OSError:shutil.copyfile(src,tmp)
  os.replace(tmp,dest)
 return 'assets/'+dest.name
posters={key:stage_poster(getattr(args,key),key) for key in ('hero','front','side','back','portrait') if getattr(args,key)}
poster_hashes={key:hashlib.sha256((runtime/file).read_bytes()).hexdigest() for key,file in posters.items()}
# Name only exact, disjoint logical armor components; all 116 authored armor nodes are accounted for.
import re
armor_names=[x['name'] for x in g.get('nodes',[]) if x.get('name','').startswith('Armor_')]
defs={}
def add(group,label,name,anchor='center'):
 d=defs.setdefault(group,{'id':group,'label':label,'nodes':[],'anchor':anchor});d['nodes'].append(name)
for name in armor_names:
 side=re.search(r'_(L|R)(?:_|$)',name);letter=side.group(1) if side else None
 sideid=letter.lower() if letter else None;sidetitle={'L':'Left','R':'Right'}.get(letter)
 if name.startswith('Armor_Torso_Gorget_'):add('gorget','Collar / gorget',name)
 elif name.startswith('Armor_Torso_Fauld_') or name=='Armor_Lower_Fauld_Center':add('waist','Waist plates',name)
 elif name.startswith('Armor_Torso_'):add('torso','Chest & back plates',name)
 elif name.startswith('Armor_Shoulders_') and letter:add('shoulder-'+sideid,sidetitle+' shoulder',name)
 elif name.startswith('Armor_Arms_') and letter:add('forearm-'+sideid,sidetitle+' forearm & elbow',name)
 elif name.startswith('Armor_Gauntlets_') and letter:add('gauntlet-'+sideid,sidetitle+' gauntlet',name)
 elif name.startswith(('Armor_Lower_Cuisse_','Armor_Lower_Tasset_')) and letter:add('thigh-'+sideid,sidetitle+' thigh plates',name)
 elif name.startswith(('Armor_Lower_Kneecop_','Armor_Lower_Greave_KneeLame_')) and letter:add('knee-'+sideid,sidetitle+' knee plates',name)
 elif name.startswith('Armor_Lower_Greave_') and letter:add('shin-'+sideid,sidetitle+' shin plates',name)
 elif name.startswith('Armor_Lower_Sabaton_') and letter:add('boot-'+sideid,sidetitle+' boot armor',name,'sole')
 else:raise ValueError('Unassigned armor node '+name)
order=['torso','gorget','waist']+[k+'-'+side for k in ['shoulder','forearm','gauntlet','thigh','knee','shin','boot'] for side in ['l','r']]
armor_groups=[defs[k] for k in order if k in defs]
assert len(armor_names)==sum(len(d['nodes']) for d in armor_groups)
j={'model':{'label':args.label,'byteLength':size,'sha256':digest,'parts':parts,'posters':posters,'posterHashes':poster_hashes,'hideNodes':args.hide_node,'showNodes':args.show_node,'expectedTriangles':triangles,'expectedJoints':joints,'customization':{'groups':armor_groups,'range':[85,115],'neutralOnly':True}}}
# Verify concatenated exact bytes and individual parts independently from staged data.
check=hashlib.sha256()
for part in parts:
 b=(runtime/part['file']).read_bytes();assert len(b)==part['bytes'] and hashlib.sha256(b).hexdigest()==part['sha256'];check.update(b)
assert check.hexdigest()==digest and sum(x['bytes'] for x in parts)==size
temp=assets/'review.json.staging';temp.write_text(json.dumps(j,indent=2)+'\n');os.replace(temp,assets/'review.json')
print(json.dumps(j,indent=2))
