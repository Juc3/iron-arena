"""Pack exact test/authoring artifacts into individually hash-reconstructible Git blobs."""
import hashlib,json,sys
from pathlib import Path
r=Path(__file__).resolve().parent/'parts';r.mkdir(exist_ok=True)
for f in map(Path,sys.argv[1:]):
 data=f.read_bytes();sha=hashlib.sha256(data).hexdigest();parts=[]
 for i,off in enumerate(range(0,len(data),768*1024)):
  p=r/f'{f.name}.part{i:02d}';p.write_bytes(data[off:off+768*1024]);parts.append(p.name)
 (r/f'{f.name}.json').write_text(json.dumps({'filename':f.name,'size':len(data),'sha256':sha,'parts':parts},indent=2))
 print(f.name,len(data),len(parts),sha)
