"""Reconstruct the archived exact Marshal GLB into the static loader's expected chunks."""
from pathlib import Path
import hashlib,json,subprocess,sys
root=Path(__file__).resolve().parent
subprocess.run([sys.executable,str(root/'reconstruct.py')],check=True)
a=root/'reconstructed'/'marshal-runtime-packed.glb'
target=root.parent.parent/'dist'/'marshal'
manifest=json.loads((target/'manifest.json').read_text())
r=a.read_bytes();assert len(r)==manifest['bytes'] and hashlib.sha256(r).hexdigest()==manifest['sha256']
s=0
for p in manifest['parts']:
 (target/p['file']).write_bytes(r[s:s+p['bytes']]);s+=p['bytes']
assert s==len(r)
print('Verified exact playable asset reconstructed.')
