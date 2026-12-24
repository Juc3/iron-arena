import pathlib,hashlib,json,subprocess
P=pathlib.Path(__file__).resolve().parent.parent
base=P/'iron-arena-effects-refined-preview'; candidate=P/'marshal-body-v12-game/dist'
commit=subprocess.check_output(['git','-C',str(base),'rev-parse','HEAD'],text=True).strip()
assert commit=='8e8918201aa72d1249400c87f4a3ca1194f163ae'
assert not subprocess.check_output(['git','-C',str(base),'status','--porcelain'])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
x={p.relative_to(base/'dist').as_posix():p for p in (base/'dist').rglob('*')if p.is_file()}
y={p.relative_to(candidate).as_posix():p for p in candidate.rglob('*')if p.is_file()}
changed=sorted(k for k in x.keys()&y.keys()if sha(x[k])!=sha(y[k]));new=sorted(y.keys()-x.keys());deleted=sorted(x.keys()-y.keys())
assert not deleted
assert set(changed)<={'game.js','index.html','arena.css'}
manifest=json.loads((candidate/'marshal/manifest.json').read_text());acc=hashlib.sha256();size=0
for row in manifest['parts']:
 p=candidate/'marshal'/row['file']; assert p.stat().st_size==row['bytes'];acc.update(p.read_bytes());size+=p.stat().st_size
assert size==manifest['bytes']==51270888 and acc.hexdigest()==manifest['sha256']=='7f3dd07c97df193b9ac5104cf9bdfee7e89a0f1dd258e24428d6887bd79d0ddc'
assert sha(candidate/'marshal/armor-controls.json')==sha(P/'marshal-body-v12-game-research/marshal-armor-controls.json')
out={'baseline_commit':commit,'unchanged_files':len(x)-len(changed),'changed':changed,'deleted':deleted,'added':new,'exact_asset_sha256':acc.hexdigest(),'asset_bytes':size,'candidate_hashes':{k:sha(y[k])for k in changed+new}}
pathlib.Path(__file__).with_name('deployment-diff.json').write_text(json.dumps(out,indent=2))
print(json.dumps({k:v for k,v in out.items()if k!='candidate_hashes'},indent=2))
