#!/usr/bin/env python3
"""Stage exact approved candidate in separate review runtime, not live gameplay."""
import argparse,hashlib,json,os,shutil
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--runtime',default=str(Path(__file__).parent/'runtime'))
p.add_argument('--glb',required=True)
p.add_argument('--label',required=True)
for key in ('front','hero','side','back','iso'): p.add_argument('--'+key)
p.add_argument('--default',choices=('v10','v11'),default='v11')
args=p.parse_args();root=Path(args.runtime).resolve();assets=root/'assets';manifest=assets/'review.json'
j=json.loads(manifest.read_text())
def stage(src,name):
 src=Path(src).resolve();assert src.is_file() and src.stat().st_size>0,src
 dest=assets/name
 if src==dest:return 'assets/'+name
 temp=dest.with_suffix(dest.suffix+'.staging');temp.unlink(missing_ok=True)
 try:os.link(src,temp)
 except OSError:shutil.copyfile(src,temp)
 os.replace(temp,dest);return 'assets/'+name
def sha(src):
 h=hashlib.sha256()
 with open(src,'rb') as f:
  for chunk in iter(lambda:f.read(1048576),b''):h.update(chunk)
 return h.hexdigest()
with open(args.glb,'rb') as f:assert f.read(4)==b'glTF','Not GLB'
posters={}
for key in ('front','hero','side','back','iso'):
 src=getattr(args,key)
 if src:
  ext=Path(src).suffix.lower();assert ext in ('.png','.jpg','.jpeg','.webp'),src
  posters[key]=stage(src,'v11-'+key+ext)
assert 'hero' in posters or 'front' in posters,'At least one actual render required'
j['candidate']={'id':'v11','label':args.label,'file':stage(args.glb,'v11.glb'),'posters':posters,'sha256':sha(args.glb)}
j['default']=args.default
out=manifest.with_suffix('.json.staging');out.write_text(json.dumps(j,indent=2)+'\n');os.replace(out,manifest)
print(json.dumps(j['candidate'],indent=2))
