"""Matched native-time studio review image deltas (diagnostic, not quality gate).

Usage: python compare-native-playback.py <playback-dir> [<playback-dir> ...]
Requires Pillow + NumPy off-device. Each supplied directory needs a manifest
from audit-animation-render.mjs and actual numbered composite PNGs. The two
side-by-side camera/lighting-matched panels share the same background; the
text header is excluded. Pixel differences include prop/body/shadow and do
not measure collision, true joint smoothness or physical phone performance.
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

threshold=15
out=[]
for folder in map(Path,sys.argv[1:]):
    m=json.loads((folder/'playback-manifest.json').read_text())
    for action in m['actions']:
        changed=[]; transition={'before':[],'after':[]}; prior=None; dims=None
        for i in range(action['start'],action['start']+action['count']):
            im=np.array(Image.open(folder/f'{i:05}.png').convert('RGB'),dtype=np.int16)
            h,w=im.shape[:2];half=w//2
            assert m.get('oneAngle',False),'single-angle native comparison expected'
            # Header is always 24 (timeline) + 30 (matched panel title).
            a,b=im[54:,:half],im[54:,half:];assert a.shape==b.shape
            dims=(a.shape[1],a.shape[0]);changed.append(int(np.count_nonzero(np.max(np.abs(a-b),axis=-1)>threshold)))
            if prior is not None:
                for j,(v,key) in enumerate([(a,'before'),(b,'after')]):
                    transition[key].append(int(np.count_nonzero(np.max(np.abs(v-prior[j]),axis=-1)>threshold)))
            prior=(a,b)
        idx=int(np.argmax(changed)); area=dims[0]*dims[1]
        out.append(dict(action=action['action'],fps=m['fps'],tempo=m['tempo'],source=m.get('candidate'),frames=len(changed),panel=dims,
                        meanChangedPx=float(np.mean(changed)),maxChangedPx=max(changed),meanChangedFraction=float(np.mean(changed)/area),
                        peakFrameRelative=idx,meanAdjacentChangedPx={k:float(np.mean(v)) for k,v in transition.items()},
                        peakAdjacentChangedPx={k:max(v) for k,v in transition.items()}))
print(json.dumps({'thresholdMaxRgb':threshold,'note':'diagnostic matched RGB change, not isolated silhouette/collision/device motion proof','rows':out},indent=2))
