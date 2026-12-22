"""Build an editable, offline review .blend from real runtime animation samples."""
import bpy, json, sys, math
import numpy as np
from pathlib import Path
from mathutils import Matrix, Vector
args=sys.argv[sys.argv.index('--')+1:]
source,out=map(Path,args[:2])
data=json.loads(source.read_text())
assert data['schema']==1
C=Matrix.Rotation(math.pi/2,4,'X')
Ci=C.inverted()
def convert(arr):return C@Matrix([[arr[c*4+r] for c in range(4)] for r in range(4)])@Ci
bpy.ops.wm.read_factory_settings(use_empty=True)
materials={}
for m in data['materials']:
    mat=bpy.data.materials.new(m['name']);mat.diffuse_color=(*m['color'],1)
    mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*m['color'],1)
    bs.inputs['Metallic'].default_value=m['metalness'];bs.inputs['Roughness'].default_value=m['roughness']
    bs.inputs['Emission Color'].default_value=(*m['emissive'],1);bs.inputs['Emission Strength'].default_value=m['emissiveIntensity']
    materials[m['id']]=mat
geom={g['id']:g for g in data['geometries']}
meshes={}
def mesh_for(gid,mids):
    key=(gid,tuple(mids))
    if key in meshes:return meshes[key]
    g=geom[gid];p=g['positions'];verts=[C@Vector(p[i:i+3]) for i in range(0,len(p),3)]
    ix=g['index'] or list(range(len(verts)));faces=[ix[i:i+3] for i in range(0,len(ix),3)]
    mesh=bpy.data.meshes.new(str(key));mesh.from_pydata(verts,[],faces);mesh.update()
    for mid in mids:mesh.materials.append(materials[mid])
    for poly in mesh.polygons:poly.use_smooth=True
    for group in g['groups']:
        for i in range(group['start']//3,(group['start']+group['count'])//3):
            mesh.polygons[i].material_index=group['materialIndex']
    n=g.get('normals')
    if n and len(n)==len(p):
        mesh.normals_split_custom_set_from_vertices([C.to_3x3()@Vector(n[i:i+3]) for i in range(0,len(n),3)])
    meshes[key]=mesh
    return mesh
def light(scene,name,pos,power,size,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
def studio(scene):
    def camera(name,pos,scale,point):
        d=bpy.data.cameras.new(name);d.type='ORTHO';d.ortho_scale=scale
        o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler();return o
    scene.camera=camera('Review front 3/4',(4,-5,3.3),4.9,(0,0,1.0))
    camera('Review rear 3/4',(-4,5,3.3),4.9,(0,0,1))
    camera('Review side',(5,0,2.3),4.9,(0,0,1))
    camera('Review isometric',(5,-5,6.7),5.2,(0,0,.9))
    # Ground plane and metric grid stay separate from original sampled objects.
    if 'Review floor' not in bpy.data.meshes:
        mesh=bpy.data.meshes.new('Review floor');mesh.from_pydata([(-5,-5,-.006),(5,-5,-.006),(5,5,-.006),(-5,5,-.006)],[],[(0,1,2,3)]);mesh.update()
        mat=bpy.data.materials.new('Review floor');mat.diffuse_color=(.12,.15,.19,1);mat.use_nodes=True
        mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.12,.15,.19,1)
        mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.85
        mesh.materials.append(mat)
    floor=bpy.data.objects.new('Studio floor — z=0 contact',bpy.data.meshes['Review floor']);scene.collection.objects.link(floor)
    light(scene,'warm key',(3,4,5),850,4,(1,.81,.64));light(scene,'cool fill',(-4,1,4),650,4,(.62,.79,1));light(scene,'rim',(0,-4,4),950,3,(.77,.88,1))
    world=bpy.data.worlds.new('review world');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.08,.09,.12,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;scene.world=world
    scene.render.engine='BLENDER_EEVEE_NEXT';
    if '--cpu-review' in args:
        scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.use_denoising=False
    scene.render.resolution_x=1024;scene.render.resolution_y=768;scene.render.resolution_percentage=100
    scene.render.fps=data['fps']
audit={'scenes':0,'objectKeys':0,'maxLocalError':0.,'maxWorldError':0.,'visibilityMismatch':0}
for family in data['families']:
    for action in family['actions']:
        scene=bpy.data.scenes.new(action['action']);scene['source']=data['sourceRevision'];scene['source_hashes']=json.dumps(data['hashes']);scene['review_only']=True;scene['sampling']=data.get('sampling','authored review');scene['presentation_variant']=action.get('variant',0)
        objs={};helpers={}
        for node in family['nodes']:
            mesh=mesh_for(node['geometry'],node['materials']) if node['geometry'] is not None else None
            obj=bpy.data.objects.new(node['name'],mesh);scene.collection.objects.link(obj);objs[node['id']]=obj
            obj['source_node']=node['id'];obj.rotation_mode='QUATERNION'
            helper=bpy.data.objects.new('Affine '+node['name'],None);scene.collection.objects.link(helper);helper.rotation_mode='QUATERNION';helpers[node['id']]=helper
            if node['parent'] is not None:helper.parent=objs[node['parent']];helper.matrix_parent_inverse=Matrix.Identity(4)
            obj.parent=helper;obj.matrix_parent_inverse=Matrix.Identity(4)
        tracks={t['node']:t['keys'] for t in action['tracks']};count=len(action['times'])
        for nid,keys in tracks.items():
            obj=objs[nid];helper=helpers[nid];last=None;last2=None
            # Most named pivots are exact TRS. Keep those editable with ordinary
            # stable channels. Use an affine helper only for tracks needing shear.
            def residual(key):
                m=convert(key['matrix']);l,q,s=m.decompose();r=Matrix.LocRotScale(l,q,s)
                return max(abs(m[i][j]-r[i][j]) for i in range(4) for j in range(4))
            affine=any(residual(k)>2e-6 for k in keys)
            obj['affine_helper']=affine
            for i,key in enumerate(keys):
                mat=convert(key['matrix'])
                if not affine:
                    loc,rot,scale=mat.decompose()
                    if last is not None and last.dot(rot)<0:rot.negate()
                    last=rot.copy();obj.location=loc;obj.rotation_quaternion=rot;obj.scale=scale;obj.hide_render=not key['visible']
                    if len(keys)>1:
                        for field in ['location','rotation_quaternion','scale','hide_render']:obj.keyframe_insert(field,frame=i+1)
                    continue
                arr=np.array(mat)[:3,:3];u,sv,vt=np.linalg.svd(arr)
                # Factor full affine matrices (some runtime linkage/pivots include shear).
                # Both factors are representable as native editable TRS.
                if np.linalg.det(u)<0:u[:,-1]*=-1;sv[-1]*=-1
                if np.linalg.det(vt)<0:vt[-1,:]*=-1;sv[-1]*=-1
                rot=Matrix(u.tolist()).to_quaternion();rot2=Matrix(vt.tolist()).to_quaternion()
                if last is not None and last.dot(rot)<0:rot.negate()
                if last2 is not None and last2.dot(rot2)<0:rot2.negate()
                last=rot.copy();last2=rot2.copy();helper.location=mat.translation;helper.rotation_quaternion=rot;helper.scale=Vector(sv.tolist());obj.rotation_quaternion=rot2;obj.hide_render=not key['visible']
                if len(keys)>1:
                    for field in ['location','rotation_quaternion','scale']:helper.keyframe_insert(field,frame=i+1)
                    for field in ['rotation_quaternion','hide_render']:obj.keyframe_insert(field,frame=i+1)
            for animated in (obj,helper):
                if animated.animation_data and animated.animation_data.action:
                    for fc in animated.animation_data.action.fcurves:
                        for kp in fc.keyframe_points:kp.interpolation='CONSTANT' if fc.data_path=='hide_render' else 'LINEAR'
        scene.frame_start=1;scene.frame_end=count
        old=None
        for i,phase in enumerate(action['phases']):
            if phase!=old:scene.timeline_markers.new(phase,frame=i+1);old=phase
        w,active,recovery=action['durations']
        if 'contactTicks' in action:
            for hit in action['contactTicks']:scene.timeline_markers.new('Exact hit-eligible tick '+str(hit['strikeIndex']),frame=hit['frame'])
        else:
            for k,(a,b) in enumerate(action['hitWindows']):
                scene.timeline_markers.new('Contact %s IN'%k,frame=round((w+a*active)*data['fps'])+2)
                scene.timeline_markers.new('Contact %s OUT'%k,frame=round((w+b*active)*data['fps'])+2)
        studio(scene)
        bpy.context.window.scene=scene
        for i in range(count):
            scene.frame_set(i+1);bpy.context.view_layer.update()
            worlds={}
            for node in family['nodes']:
                nid=node['id'];keys=tracks[nid];key=keys[min(i,len(keys)-1)];expected=convert(key['matrix'])
                parent=node['parent'];world=expected if parent is None else worlds[parent]@expected;worlds[nid]=world
                obj=objs[nid].evaluated_get(bpy.context.evaluated_depsgraph_get());helper=helpers[nid].evaluated_get(bpy.context.evaluated_depsgraph_get())
                local=helper.matrix_basis@obj.matrix_basis
                err=lambda x,y:max(abs(x[r][c]-y[r][c]) for r in range(4) for c in range(4))
                if err(expected,local)>audit['maxLocalError']:
                    audit['localWorst']=[action['action'],i,nid,node['name']];audit['maxLocalError']=err(expected,local)
                if err(world,obj.matrix_world)>audit['maxWorldError']:
                    audit['worldWorst']=[action['action'],i,nid,node['name']];audit['maxWorldError']=err(world,obj.matrix_world)
                audit['visibilityMismatch']+=int(obj.hide_render==key['visible']);audit['objectKeys']+=1
        scene.frame_set(1);audit['scenes']+=1
assert audit['maxLocalError']<5e-5 and audit['maxWorldError']<1e-4 and audit['visibilityMismatch']==0,audit
bpy.context.window.scene=bpy.data.scenes[[s.name for s in bpy.data.scenes if s.get('review_only')][0]]
for scene in list(bpy.data.scenes):
    if not scene.get('review_only'):bpy.data.scenes.remove(scene)
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()),compress=True)
out.with_suffix('.audit.json').write_text(json.dumps(audit,indent=2))
print('Review validation:',audit)
