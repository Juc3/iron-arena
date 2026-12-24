"""Review exact authored model under a warmer concept-matched setup. Does not edit meshes."""
import bpy, os
from mathutils import Vector
from pathlib import Path
home=Path(__file__).resolve().parent
s=bpy.context.scene
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.17,.16,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.45
for n,c,e in [('Large warm key',(1,.87,.71),410),('Cool broad fill',(.86,.91,1),165),('Amber rear rim',(1,.67,.41),245),('Silver top',(.94,.93,.86),180)]:
    l=bpy.data.lights.get(n)
    if l:l.color=c;l.energy=e
s.cycles.use_denoising=False;s.cycles.samples=int(os.getenv('SAMPLES','32'));s.render.resolution_percentage=int(os.getenv('RENDER_PERCENT','75'))
cam=s.camera
views=[('hero',(3,-6,2.0),(0,0,1.04),2.3),('front',(0,-6,1.25),(0,0,1.04),2.3),('back',(0,6,1.4),(0,0,1.04),2.3),('iso',(4,-5,5),(0,0,1.05),2.65),('face',(1,-4,2.05),(0,-.025,1.85),.48)]
for name,pos,target,scale in views:
    cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=scale
    s.render.filepath=str(home/f'review-{name}.png');bpy.ops.render.render(write_still=True)
