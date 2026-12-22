"""Reopen saved editable source and assert portable packed art metadata."""
import bpy,json,re,sys
from pathlib import Path
report=Path(sys.argv[sys.argv.index('--')+1])
bad=re.compile(r'https?://|file:/|/workspace/|/home/|/tmp/|[A-Za-z]:\\Users\\',re.I)
def walk(x):
 if isinstance(x,str):assert not bad.search(x),f'Unexpected absolute/private metadata: {x}'
 elif hasattr(x,'items'):
  for a,b in x.items():walk(str(a));walk(b)
 elif isinstance(x,(list,tuple)):
  for y in x:walk(y)
assert not bpy.data.libraries,'Externally linked Blender library'
assert not bpy.data.texts,'Unexpected script/text blocks'
images=[]
for img in bpy.data.images:
 if img.source=='FILE':
  assert img.packed_file and img.filepath.startswith('//textures/'),f'Image not portable: {img.name} {img.filepath}'
  walk(img.filepath);images.append({'name':img.name,'path':img.filepath,'packedBytes':img.packed_file.size,'size':list(img.size)})
for collection in (bpy.data.objects,bpy.data.meshes,bpy.data.materials,bpy.data.scenes,bpy.data.worlds,bpy.data.images,bpy.data.collections):
 for item in collection:
  walk(item.name);walk(dict(item.items()))
for scene in bpy.data.scenes:assert scene.render.filepath.startswith('//');walk(scene.render.filepath)
for screen in bpy.data.screens:
 for area in screen.areas:
  for space in area.spaces:
   if space.type=='FILE_BROWSER' and space.params:
    walk(space.params.directory.decode('utf-8','replace'));walk(space.params.filename)
r={'metadataClean':True,'externalLibraries':len(bpy.data.libraries),'textBlocks':len(bpy.data.texts),'images':images,'meshObjects':len([o for o in bpy.data.objects if o.type=='MESH']),'namedEmpties':len([o for o in bpy.data.objects if o.type=='EMPTY']),'materials':len(bpy.data.materials)}
report.write_text(json.dumps(r,indent=2)+'\n');print('ARCANA_REOPENED',len(images),r['meshObjects'],r['namedEmpties'])
