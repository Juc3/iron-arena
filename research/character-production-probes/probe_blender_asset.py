import bpy,pathlib,json,hashlib,collections,sys,math
from mathutils import Vector
root=pathlib.Path(__file__).resolve().parent
src=bpy.data.objects.get('GEO-body_male_realistic')
assert src and src.type=='MESH'
data={'object':src.name,'base_vertices':len(src.data.vertices),'base_faces':len(src.data.polygons),'uv_layers':list(t.name for t in src.data.uv_layers),'armature_modifiers':sum(m.type=='ARMATURE' for m in src.modifiers),'scene_loaded':True,'multi':[]}
mr=next(m for m in src.modifiers if m.type=='MULTIRES')
for l in range(mr.total_levels+1):
 mr.levels=l;bpy.context.view_layer.update();dep=bpy.context.evaluated_depsgraph_get();ev=src.evaluated_get(dep);me=ev.to_mesh();me.calc_loop_triangles();data['multi'].append({'level':l,'verts':len(me.vertices),'tris':len(me.loop_triangles)})
 ev.to_mesh_clear()
print('OFFICIAL_STUDIO',json.dumps(data),flush=True)
(root/'official-blender-asset.json').write_text(json.dumps(data,indent=2))
# Extract mesh from official asset into private diagnostic scene for render/compare, no external scripts executed.
mr.levels=2;bpy.context.view_layer.update();dep=bpy.context.evaluated_depsgraph_get();ev=src.evaluated_get(dep);me=ev.to_mesh();v=[tuple(x.co) for x in me.vertices];f=[tuple(x.vertices) for x in me.polygons];ev.to_mesh_clear()
# Export neutral-only reference geometry in a research file. No final character.
with (root/'official-studio-realistic-male-l2.obj').open('w') as out:
 out.write('# Blender Studio Human Base Meshes v1.4.1, CC0, level 2\n')
 for x in v:out.write('v %.8f %.8f %.8f\n'%x)
 for x in f:out.write('f '+' '.join(str(i+1) for i in x)+'\n')
