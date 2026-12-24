"""Exact V9 GLB viewer pose renders with declared cloak corrective weights."""
import pathlib,sys,json
P=pathlib.Path(__file__).resolve().parent;root=P.parent
script=(root/'marshal-body-v8-audit/audit_armor.py').read_text().split('def skin_stats(o):')[0]
sys.argv=['render','--',str(P/'marshal-complete-v9.glb'),str(P/'pose-proof')]
exec(compile(script,'audit_pose_definitions','exec'))
# Hide full inspection duplicate to match dressed runtime. Hide none of the active clothes.
body.hide_set(True);body.hide_render=True
manifest=json.loads((P/'assembly-manifest.json').read_text())
def pose_corrective(k):
 targets=manifest['cloakPoseMorphs']
 label={'viewer_stride':'stride','viewer_crouch':'crouch'}.get(k)
 active=targets['targets'].get(label)
 for name in targets['meshNodes']:
  o=bpy.data.objects[name];keys=o.data.shape_keys.key_blocks
  for n in targets['nodeTargets'][name]:keys[n].value=1.0 if n==active else 0.0
 bpy.context.view_layer.update()
# Use same studio camera as final neutral exact render.
source=(P/'render_assembly.py').read_text()
settings=source[source.index("scene=bpy.context.scene"):source.index("def reset():")]
isglb=True
exec(compile(settings,'studio_settings','exec'))
scene.cycles.samples=10
for k,label in [('authored_guard','guard'),('viewer_stride','stride'),('viewer_crouch','crouch')]:
 apply(k);pose_corrective(k)
 render('verified-'+label,(3,-5,1.55),target=(0,0,.93),scale=2.12,px=(520,720))
