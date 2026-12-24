"""Inspect neutral neck surface ring closure from exact GLB position data.
Counts only edges with both endpoints in neck band; face eye holes and removed
garment-covered parts intentionally excluded. If exact head/body bridge separate
mesh pieces, coincident spatial edges are welded for this diagnostic.
"""
import sys,pathlib,numpy as np,json,collections
P=pathlib.Path(__file__).resolve().parent.parent;sys.path.insert(0,str(P/'marshal-body-v11-audit'))
from check_candidate import Asset
b=Asset(sys.argv[1]);out=pathlib.Path(sys.argv[2])
nodes={n['name']:n for n in b.nodes if 'mesh'in n}
head=[k for k in nodes if k.startswith('V10_HeadB_ElderDonor')]
seam=[k for k in nodes if 'seam'in k.lower() or 'neckbridge'in k.lower() or 'necktransition'in k.lower() or 'neck_bridge'in k.lower()]
def verts_faces(name):
 n=nodes[name];m=b.j['meshes'][n['mesh']]
 v=[];f=[];weights=[];offset=0
 joint_names=[b.nodes[i]['name']for i in b.j['skins'][n['skin']]['joints']]if 'skin'in n else [];order=sorted(joint_names)
 for p in m['primitives']:
  x=b.accessor(p['attributes']['POSITION']);ind=b.accessor(p['indices'],False).reshape(-1,3).astype(np.int64)+offset;offset+=len(x);v.append(x);f.append(ind)
  if joint_names:
   a=p['attributes'];ji=b.accessor(a['JOINTS_0'],False);wg=b.accessor(a['WEIGHTS_0']);sw=np.zeros((len(x),len(joint_names)),np.float32);remap=np.array([order.index(k)for k in joint_names]);np.add.at(sw,(np.repeat(np.arange(len(x)),ji.shape[1]),remap[ji].ravel()),wg.ravel());weights.append(sw)
  else:weights.append(np.zeros((len(x),53),np.float32))
 return np.concatenate(v),np.concatenate(f),np.concatenate(weights)
def welded_edges(names,bands,eps=1e-6):
 v=[];f=[];weights=[];offset=0
 for n in names:
  x,ind,w=verts_faces(n);v.append(x);f.append(ind+offset);weights.append(w);offset+=len(x)
 x=np.concatenate(v);tris=np.concatenate(f);weld,remap=np.unique(np.round(x/eps).astype(np.int64),axis=0,return_inverse=True)
 tf=remap[tris];edges=np.concatenate([tf[:,[0,1]],tf[:,[1,2]],tf[:,[2,0]]]);edges=np.sort(edges,axis=1);edges=edges[np.all(edges[:,0:1]!=edges[:,1:2],axis=1)];all_edges,count=np.unique(edges,axis=0,return_counts=True);pts=weld*eps
 ww=np.concatenate(weights);mn=np.full((len(weld),ww.shape[1]),np.inf,np.float32);mx=np.full_like(mn,-np.inf);np.minimum.at(mn,remap,ww);np.maximum.at(mx,remap,ww);vals=np.sum(mx-mn,axis=1)
 results={}
 for lo,hi in bands:
  both=np.all((pts[all_edges,1]>=lo)&(pts[all_edges,1]<=hi),axis=1);edge_band=all_edges[both];counts=count[both]
  close=pts[edge_band[counts==1]];coords=close.reshape(-1,3);drift=vals[(pts[:,1]>=lo)&(pts[:,1]<=hi)]
  results[str((lo,hi))]={'nodes':names,'band_m':[lo,hi],'edge_count':int(len(edge_band)),'boundary_edges':int((counts==1).sum()),'nonmanifold_edges':int((counts>2).sum()),'duplicate_weld_vertex_weight_L1_variation_max':float(drift.max())if len(drift)else 0,'duplicate_weld_vertices_weight_variation_over_1e-4':int((drift>1e-4).sum()),'boundary_coordinate_bbox_m':[coords.min(0).tolist(),coords.max(0).tolist()]if len(coords)else None}
 return results
report={'asset':pathlib.Path(sys.argv[1]).name,'head_nodes':head,'seam_nodes':seam,'body_layer_bounds':{},'combined_diagnostic':{}}
for layer in ['Body_ClothedSkin','Body_Inspection']:
 if layer not in nodes:continue
 x,ind,w=verts_faces(layer);report['body_layer_bounds'][layer]={'min':x.min(0).tolist(),'max':x.max(0).tolist(),'vertices_above_1p65m':int((x[:,1]>1.65).sum()),'tris':len(ind)}
 for k,r in welded_edges([layer]+head+seam,[(1.54,1.62),(1.56,1.60),(1.57,1.595),(1.58,1.59)]).items():report['combined_diagnostic'][layer+k]=r
out.write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
