from pathlib import Path
import json,hashlib
d=Path(__file__).resolve().parent
parts=d/'model-parts'
doc=json.loads((parts/'manifest.json').read_text())
out=d/doc['output']
with out.open('wb') as target:
 for part in doc['parts']:
  data=(parts/part['file']).read_bytes()
  assert len(data)==part['size'] and hashlib.sha256(data).hexdigest()==part['sha256'],part['file']
  target.write(data)
assert hashlib.sha256(out.read_bytes()).hexdigest()==doc['sha256']
print(out.name,'verified',out.stat().st_size,'bytes')
