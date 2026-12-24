from pathlib import Path
import sys,hashlib,gzip,json
dest=Path(sys.argv[1]);dest.mkdir(parents=True,exist_ok=True)
for filename in sys.argv[2:]:
 src=Path(filename);raw=src.read_bytes();data=gzip.compress(raw,compresslevel=6,mtime=0)
 name=src.name;parts=[]
 for i,start in enumerate(range(0,len(data),768*1024)):
  fn=f'{name}.gzip.part{i:03d}';(dest/fn).write_bytes(data[start:start+768*1024]);parts.append(fn)
 manifest={'filename':name,'sha256':hashlib.sha256(raw).hexdigest(),'size':len(raw),'compressed_sha256':hashlib.sha256(data).hexdigest(),'compressed_size':len(data),'encoding':'gzip','parts':parts}
 (dest/(name+'.json')).write_text(json.dumps(manifest,indent=2)+'\n')
 assert gzip.decompress(b''.join((dest/p).read_bytes()for p in parts))==raw
 print(name,len(raw),len(parts),manifest['sha256'])
