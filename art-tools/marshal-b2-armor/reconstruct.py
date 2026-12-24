from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parent
for manifest in sorted((root/'parts').glob('*.json')):
 m=json.loads(manifest.read_text())
 data=b''.join((manifest.parent/p).read_bytes() for p in m['parts'])
 assert len(data)==m['size'] and hashlib.sha256(data).hexdigest()==m['sha256'],manifest.name
 out=root/'reconstructed'/m['filename'];out.parent.mkdir(exist_ok=True);out.write_bytes(data)
 print(out.name,len(data),m['sha256'])
