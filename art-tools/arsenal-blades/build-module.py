"""Put the visual artist's traced reference data into the synchronous prop module."""
from pathlib import Path
import json
p=Path(__file__).resolve().parent
out=p.parents[1]/'dist'/'arsenal-blades.js'
template=(p/'blade-template.js').read_text()
data=json.loads((p/'trace-data.json').read_text())
out.write_text(template.replace('/* ART_TRACES */',json.dumps(data,separators=(',',':'))))
