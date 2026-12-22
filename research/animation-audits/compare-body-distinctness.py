#!/usr/bin/env python3
"""Quantify body-only silhouette separation between sibling actions.
Equal pose landmarks/viewport, props hidden; metric is difference in mask union,
not quality or animation semantics. No subjective judgement inferred."""
from pathlib import Path
from itertools import combinations
import sys,json
import numpy as np
B,C=map(Path,sys.argv[1:3])
def change(a,b):
 a=np.load(a)['masks'].astype(bool);b=np.load(b)['masks'].astype(bool)
 if a.shape!=b.shape:raise ValueError('mismatched phase/viewport')
 intersection=np.logical_and(a,b).sum(axis=(1,2));union=np.logical_or(a,b).sum(axis=(1,2))
 if not union.all():raise ValueError('empty mask')
 return 1-intersection/union
rows=[];per=[]
for family in ('rivet','anvil','survey','weavers','aegis'):
 for angle in ('game','side'):
  files=sorted(C.glob(f'{family}*-{angle}-masks.npz'))
  for a in files:
   if not (B/a.name).exists(): continue
   v=change(B/a.name,a)
   per.append({'poseSet':a.stem,'meanVersusBaseline':round(float(v.mean()*100),3),'peakVersusBaseline':round(float(v.max()*100),3)})
  for a,b in combinations(files,2):
   if not (B/a.name).exists() or not (B/b.name).exists():continue
   old=change(B/a.name,B/b.name);new=change(a,b)
   rows.append({'family':family,'angle':angle,'pair':[a.stem,b.stem],'baselineMeanSeparation':round(float(old.mean()*100),3),'candidateMeanSeparation':round(float(new.mean()*100),3),'baselineMin':round(float(old.min()*100),3),'candidateMin':round(float(new.min()*100),3)})
print(json.dumps({'perAction':per,'pairwise':rows},indent=2))
