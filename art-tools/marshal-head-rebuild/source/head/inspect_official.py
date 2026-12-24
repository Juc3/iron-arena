import bpy
p='character-pipeline-research/official-human-base.blend'
with bpy.data.libraries.load(p,link=False) as (src,dst):print('OBJECTS',src.objects)
