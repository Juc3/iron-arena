"""Reconstruct byte-identical runtime GLBs and portable packed .blend files."""
import hashlib, json
from pathlib import Path
root = Path(__file__).resolve().parent
models = root / 'models'
for name in ('candidate-a','candidate-b'):
    for manifest_name,suffix,out in ((name+'.json','.glb',root/'preview'/'assets'),(name+'.portable.blend.json','.blend',root/'authoring')):
        meta=json.loads((models/manifest_name).read_text())
        out.mkdir(parents=True,exist_ok=True)
        parts=[]
        for part in meta['parts']:
            b=(models/part['file']).read_bytes()
            assert len(b)==part['bytes'] and hashlib.sha256(b).hexdigest()==part['sha256'],part['file']
            parts.append(b)
        data=b''.join(parts)
        assert len(data)==meta['size'] and hashlib.sha256(data).hexdigest()==meta['sha256']
        target=out/(name+suffix)
        target.write_bytes(data)
        print(target.relative_to(root),len(data),meta['sha256'])
