"""Localized V8 cloth-only radial fitting over actual upper plate meshes. No source B2 or V7 game files edited."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def _bvh(obs):
 verts=[];faces=[]
 for o in obs:
  offset=len(verts);verts.extend(v.co.copy() for v in o.data.vertices)
  o.data.calc_loop_triangles();faces.extend(tuple(offset+i for i in t.vertices) for t in o.data.loop_triangles)
 return BVHTree.FromPolygons(verts,faces,all_triangles=True)
def fit_mantle(armor,base_objects):
 # Exclude decorative thin inlay geometry and moving distal arms; fit against load-bearing torso and shoulder shells.
 fitted=[o for o in armor if (o.name.startswith('Armor_Torso_') and 'Sash' not in o.name) or o.name.startswith('Armor_Shoulders_')]
 assert fitted
 armortree=_bvh(fitted)
 info={}
 def spread(shifts,nu,nv):
  # Preserve minimum required movement; smooth only to feather transitions to adjacent cloth vertices.
  a=np.asarray(shifts,dtype=np.float64).reshape(nv+1,nu+1)
  for _ in range(8):
   p=np.pad(a,1,mode='edge');avg=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4
   a=np.maximum(a,avg*.96)
  return a.ravel()
 def fit(name,nu,nv,mode,extra_tree=None):
  o=next(x for x in base_objects if x.name==name);vs=o.data.vertices;K=(nu+1)*(nv+1)
  original=[v.co.copy() for v in vs]
  assert len(vs)==2*K,(o.name,len(vs),K)
  shifts=[];directions=[]
  for i in range(K):
   p=vs[i].co.copy();inner=vs[K+i].co.copy()
   if mode=='rear':
    direction=Vector((0,1,0));origin=Vector((p.x,1.0,p.z))
    # Sample a local cell footprint, not only the vertex ray, to account for curved plate protrusions
    # between the garment grid vertices and actual decorative raised metal details.
    hits=[]
    for dx,dz in [(0,0),(.008,0),(-.008,0),(0,.008),(0,-.008),(.006,.006),(-.006,.006),(.006,-.006),(-.006,-.006)]:
     q=origin+Vector((dx,0,dz))
     h0=armortree.ray_cast(q,-direction)[0]
     if h0 is not None:hits.append(h0)
    h=max(hits,key=lambda v:v.y) if hits else None
    if extra_tree:
     h2=extra_tree.ray_cast(origin,-direction)[0]
     if h2 is not None and (h is None or h2.y>h.y):h=h2
    move=max(0,h.y+.014-min(p.y,inner.y)) if h is not None else 0
   else:
    pivot=Vector((p.x,0,1.4));direction=(p-pivot).normalized()
    h=armortree.ray_cast(pivot+direction*.55,-direction)[0]
    move=max(0,(h-pivot).dot(direction)+.009-min((p-pivot).dot(direction),(inner-pivot).dot(direction))) if h is not None else 0
   shifts.append(move);directions.append(direction)
  deltas=spread(shifts,nu,nv)
  for i,(d,dir) in enumerate(zip(deltas,directions)):
   vs[i].co+=dir*float(d);vs[K+i].co+=dir*float(d)
  # Keep V7 exact coordinates as morph Basis and move only when armor is present.
  fitted=[v.co.copy() for v in vs]
  for i,p in enumerate(original):vs[i].co=p
  o.data.update()
  o.shape_key_add(name='Basis',from_mix=False)
  morph=o.shape_key_add(name='ArmorFit_V8',from_mix=False)
  for i,p in enumerate(fitted):morph.data[i].co=p
  morph.value=1.0
  o.data.update()
  info[name]={'modified_vertices':int(2*np.count_nonzero(deltas>1e-6)),'max_displacement_m':float(deltas.max()),'mean_displacement_m':float(deltas.mean()),'mode':mode,'body_unchanged':True,'weight_unchanged':True}
  return o
 cloak=fit('Marshal_Regalia_Mantle_DrapedWool',98,58,'rear')
 # Use fitted cape coordinates without applying the morph or changing its Basis.
 dep=bpy.context.evaluated_depsgraph_get();bpy.context.view_layer.update()
 evaluated=cloak.evaluated_get(dep)
 fit('Marshal_Regalia_Mantle_OxbloodPanel',30,38,'rear',_bvh([evaluated]))
 for suffix in ['L','R']:fit('Marshal_Regalia_Mantle_ShoulderFold_'+suffix,30,24,'radial')
 return info
