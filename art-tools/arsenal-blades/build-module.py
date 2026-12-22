"""Embed original artwork traces in an OFFLINE procedural reconstruction.

Requires explicit output location. This never replaces the lazy runtime by
default; runtime-template.js is a different file used in deployed builds.
"""
from pathlib import Path
import argparse,json
p=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output',required=True,type=Path)
out=parser.parse_args().output.resolve()
if out == p.parents[1]/'dist'/'arsenal-blades.js':
    raise SystemExit('Use a temporary source path; runtime is the lazy decoder.')
out.parent.mkdir(parents=True,exist_ok=True)
template=(p/'blade-template.js').read_text()
data=json.loads((p/'trace-data.json').read_text())
out.write_text(template.replace('/* ART_TRACES */',json.dumps(data,separators=(',',':'))))
