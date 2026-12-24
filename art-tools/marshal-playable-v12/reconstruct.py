from pathlib import Path
import hashlib,json,gzip
r=Path(__file__).resolve().parent
for f in sorted((r/'parts').glob('*.json')):
 m=json.loads(f.read_text());b=b''.join((f.parent/p).read_bytes()for p in m['parts'])
 assert len(b)==m['compressed_size'] and hashlib.sha256(b).hexdigest()==m['compressed_sha256']
 if m['encoding']=='gzip':b=gzip.decompress(b)
 assert len(b)==m['size'] and hashlib.sha256(b).hexdigest()==m['sha256']
 (r/'reconstructed').mkdir(exist_ok=True);p=r/'reconstructed'/m['filename'];p.write_bytes(b)
 print(p.name,len(b),m['sha256'])
