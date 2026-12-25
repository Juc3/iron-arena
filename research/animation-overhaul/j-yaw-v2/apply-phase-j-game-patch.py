# Run only in newly isolated Phase J copy of exact Phase H, never original H/I.
from pathlib import Path
import hashlib
p=Path('game.js')
raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='998067c7d8069296794ac2f9b113b7a9639d88d42fee68fee2824595e72f9757'
s=raw.decode('utf-8')
def replace(a,b):
 global s
 assert s.count(a)==1, a
 s=s.replace(a,b)
replace("const restartEnabled=candidateQuery.get('candidateRestart')==='1';","const restartEnabled=candidateQuery.get('candidateRestart')==='1';\nconst generalEnabled=candidateQuery.get('candidateGeneral')==='1';")
replace(" if(restartEnabled&&!releaseEnabled)throw Error('Restart lab requires candidateRelease=1');"," if(generalEnabled&&!releaseEnabled)throw Error('General release lab requires candidateRelease=1');\n if(restartEnabled&&!releaseEnabled)throw Error('Restart lab requires candidateRelease=1');")
replace("canvas.dataset.candidateMotion=restartEnabled&&turnEnabled?", "canvas.dataset.candidateMotion=generalEnabled?`measured-root+${turnEnabled?'turn-':''}${restartEnabled?'restart-':''}general-lower-release-source-lab`:restartEnabled&&turnEnabled?")
replace("finiteSourceData,lowerSourceData,releaseSourceData,restartSourceData):", "finiteSourceData,lowerSourceData,releaseSourceData,restartSourceData,generalEnabled?{budgetMs:12}:null):")
p.write_text(s,encoding='utf-8')
print(hashlib.sha256(p.read_bytes()).hexdigest())
