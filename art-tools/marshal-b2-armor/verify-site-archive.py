import hashlib, tarfile, pathlib, sys, json
archive=pathlib.Path(sys.argv[1]);runtime=pathlib.Path(sys.argv[2]);declared=json.loads((runtime/'assets'/'candidates.json').read_text())
with tarfile.open(archive) as t:
 ms={m.name.removeprefix('./'):m for m in t.getmembers() if m.isfile()}
 files=[p for p in runtime.rglob('*') if p.is_file()]
 for p in files:
  name='dist/'+str(p.relative_to(runtime));assert name in ms,name
  assert hashlib.sha256(t.extractfile(ms[name]).read()).digest()==hashlib.sha256(p.read_bytes()).digest(),name
  assert ms[name].size <= 25*1024*1024, name
 print('Verified',len(files),'exact runtime files; largest',max(m.size for m in ms.values()))
for c in declared['candidates']:
 assert (runtime/'assets'/c['file']).exists(),c['file']
 if c['file'].endswith('.gltf'):
  data=json.loads((runtime/'assets'/c['file']).read_text())
  for b in data['buffers']:
   p=runtime/'assets'/b['uri'];assert p.stat().st_size==b['byteLength'],p
 print(c['label'],c['file'])
