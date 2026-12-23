#!/usr/bin/env python3
"""Compare matched binary silhouette masks from two studio audit runs."""
from pathlib import Path
import sys,json
import numpy as np
base,candidate=map(Path,sys.argv[1:3])
rows=[]
for a in sorted(base.glob("*-masks.npz")):
 b=candidate/a.name
 if not b.exists():continue
 A=np.load(a)["masks"].astype(bool);B=np.load(b)["masks"].astype(bool)
 if A.shape!=B.shape:raise ValueError(f"Unmatched viewport or stages: {a.name}")
 union=np.logical_or(A,B).sum(axis=(1,2));intersection=np.logical_and(A,B).sum(axis=(1,2))
 if not union.all():raise ValueError(f"Missing silhouette: {a.name}")
 change=1-intersection/union
 rows.append({"poseSet":a.name.replace("-masks.npz",""),"percentSilhouetteChange":[round(float(v*100),3) for v in change],"peakChange":round(float(max(change)*100),3),"meanActionChange":round(float(change[1:-1].mean()*100),3)})
print(json.dumps(rows,indent=2))
