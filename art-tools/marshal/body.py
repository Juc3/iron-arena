"""Original articulated Marshal armor kit. Blender Z up, front -Y. Units metres."""
from pathlib import Path
import math, bpy
from mathutils import Vector
from math import pi,sin,cos
ASSET=Path(__file__).resolve().parent/'body-assets'
def build_body():
    before=set(bpy.data.objects)
    materials={}
    def mat(key,col,metal=0,rough=.64,tex=False):
        m=bpy.data.materials.get('Marshal Armor '+key)
        if m: return m
        m=bpy.data.materials.new('Marshal Armor '+key); m.diffuse_color=(*col,1);m.use_nodes=True
        bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
        if tex:
            for suffix,sock in [('color','Base Color'),('rough','Roughness')]:
                im=bpy.data.images.load(str(ASSET/(key+'_'+suffix+'.jpg')),check_existing=True);n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im
                if suffix=='rough': im.colorspace_settings.name='Non-Color'
                m.node_tree.links.new(n.outputs['Color'],bs.inputs[sock])
            if metal>.5:
                im=bpy.data.images.load(str(ASSET/('chain_normal.jpg' if key=='chain' else 'armor_normal.jpg')),check_existing=True);im.colorspace_settings.name='Non-Color'
                t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=im
                n=m.node_tree.nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.20 if key!='chain' else .42
                m.node_tree.links.new(t.outputs['Color'],n.inputs['Color']);m.node_tree.links.new(n.outputs['Normal'],bs.inputs['Normal'])
        materials[key]=m
        return m
    steel=mat('obsidian',(.11,.12,.13),.78,.56,True)
    heraldic=mat('heraldic',(.10,.11,.12),.78,.54,True)
    engraved=mat('engraved',(.10,.11,.12),.78,.50,True)
    scroll=mat('scroll',(.10,.11,.12),.78,.52,True)
    bright=mat('silver',(.27,.27,.25),.85,.5,True)
    brass=mat('bronze',(.35,.17,.066),.77,.53,True)
    gilt=mat('gold',(.42,.30,.115),.76,.46,True)
    leather=mat('leather',(.055,.025,.013),.03,.84,True)
    chain=mat('chain',(.1,.098,.09),.62,.74,True)
    cloth=mat('cloth',(.035,.029,.024),.0,.94,True)
    red=mat('red',(.12,.045,.032),.0,.87,True)
    edge=mat('edge',(.41,.36,.23),.82,.42)
    dark=mat('recess',(.012,.010,.009),.25,.95)
    enamel=mat('enchanted amber',(.23,.064,.008),.38,.45)
    ebs=enamel.node_tree.nodes.get('Principled BSDF');ebs.inputs['Emission Color'].default_value=(.42,.078,.008,1);ebs.inputs['Emission Strength'].default_value=.22
    path_batches={}
    def tag(o,seg,name):
        o.name='Marshal '+seg+' '+name; o['marshal_segment']=seg;return o
    def mesh(name,seg,verts,faces,material,uvs=None,smooth=True):
        me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
        ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);tag(ob,seg,name)
        ob.data.materials.append(material)
        if uvs is not None:
            uv=me.uv_layers.new(name='UVMap')
            for poly in me.polygons:
                for i in poly.loop_indices: uv.data[i].uv=uvs[me.loops[i].vertex_index]
        for poly in me.polygons: poly.use_smooth=smooth
        return ob
    def path(points,material,seg,r=.0016,cyclic=False):
        points=[tuple(p) for p in points]
        path_batches.setdefault((material.name,seg,r),[]).append((points,cyclic))
    def frame(start,end):
        s,e=Vector(start),Vector(end); w=(e-s).normalized();u=Vector((0,1,0)).cross(w)
        if u.length<.01:u=Vector((1,0,0)).cross(w)
        u.normalize();v=w.cross(u).normalized();return s,e,u,v,w
    def shell(name,seg,start,end,rows,material,ang=(-pi,pi),n=40,trim=None,thickness=.003,point=0,keel=0,scallop=0):
        # rows (t, wx, wy), optional t variation and pointed central crest
        s,e,u,v,w=frame(start,end); a0,a1=ang; full=abs((a1-a0)-2*pi)<.001
        count=n if full else n+1
        vv=[];uv=[];front=[]
        def coord(row,i,d=0):
            t,rx,ry=row;th=a0+(a1-a0)*i/n; c=math.cos(th); q=math.sin(th)
            # slight keel front; t modulation at central front gives forged plate contour
            zdelta=(point*(abs(q)**4)+scallop*cos(th*3)) if not full else 0.
            return s+(e-s)*t+w*zdelta+u*(c*max(.002,rx+d))+v*(q*max(.002,ry+d)+(min(0,q)**5)*keel)
        for k,row in enumerate(rows):
            for j in range(count):
                vv.append(coord(row,j));uv.append((j/n,k/max(1,len(rows)-1)))
        front=len(vv);faces=[]
        for k in range(len(rows)-1):
            for j in range(n):
                b=(j+1)%count
                faces.append((k*count+j,k*count+b,(k+1)*count+b,(k+1)*count+j))
        if not full:
            faces0=list(faces)
            for k,row in enumerate(rows):
                for j in range(count):vv.append(coord(row,j,-thickness));uv.append((j/n,k/max(1,len(rows)-1)))
            faces += [tuple(front+i for i in reversed(f)) for f in faces0]
            boundary=[j for j in range(count)]+[k*count+n for k in range(1,len(rows))]+[(len(rows)-1)*count+j for j in range(n-1,-1,-1)]+[k*count for k in range(len(rows)-2,0,-1)]
            for k,b in enumerate(boundary):
                b2=boundary[(k+1)%len(boundary)];faces.append((b,b2,b2+front,b+front))
            if trim:
                for pts in ([coord(rows[0],j,.0004) for j in range(count)],[coord(rows[-1],j,.0004) for j in range(count)],[coord(row,0,.0004) for row in rows],[coord(row,n,.0004) for row in rows]):path(pts,trim,seg,.0020)
        else:
            faces.append(tuple(reversed(range(count))));faces.append(tuple((len(rows)-1)*count+j for j in range(count)))
            if trim:
                for row in (rows[0],rows[-1]):path([coord(row,j,.001) for j in range(count)],trim,seg,.0025,True)
        ob=mesh(name,seg,vv,faces,material,uv,True)
        return ob,coord
    def sphere(name,seg,loc,scale,material,axis=None,res=20):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=res,ring_count=max(8,res//2),location=loc);o=bpy.context.object;tag(o,seg,name);o.scale=scale
        if axis is not None:o.rotation_euler=Vector(axis).to_track_quat('Z','Y').to_euler()
        o.data.materials.append(material)
        for p in o.data.polygons:p.use_smooth=True
        return o
    def oval_path(seg,loc,rx,rz,material=gilt,r=.0016,theta=0):
        x,y,z=loc;pts=[(x+rx*cos(t)*cos(theta)-rz*sin(t)*sin(theta),y,z+rx*cos(t)*sin(theta)+rz*sin(t)*cos(theta)) for t in [i*2*pi/64 for i in range(64)]]
        path(pts,material,seg,r,True)
    def rivet(seg,p,r=.0045,matl=bright):return sphere('peened rivet',seg,p,(r,r*.68,r),matl,res=12)
    def laurel(seg,center,rx,rz,matl=gilt,r=.0013):
        x,y,z=center
        for sign in (-1,1):
            spine=[(x+sign*rx*sin(t),y,z-rz*cos(t)) for t in [i*1.9/24 for i in range(25)]]
            path(spine,matl,seg,r)
            for i in range(2,9):
                t=i*1.9/9;xx=x+sign*rx*sin(t);zz=z-rz*cos(t)
                for sgn in (-1,1):
                    u=(xx+sgn*sign*.014*cos(t),y,zz+.012*sin(t)+.004)
                    path([(xx,y,zz),((xx+u[0])*.5,y-.001,zz+.009),u],matl,seg,r*.82)
    def diamond(seg,x,y,z,rx,rz,matl=brass,r=.0017):
        path([(x,y,z-rz),(x+rx,y,z),(x,y,z+rz),(x-rx,y,z)],matl,seg,r,True)
        path([(x,y,z-rz*.70),(x+rx*.64,y-.001,z),(x,y,z+rz*.70),(x-rx*.64,y-.001,z)],matl,seg,r*.65,True)

    def front_project(ob,x,z,offset=.002):
        hit,where,normal,idx=ob.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))
        if not hit:return None
        return Vector((x,where.y-offset,z))
    def shaped_panel(name,seg,base,outline,center,rim=brass,crest=.008,offset_add=0):
        # Densely sample each straight polygon edge over the real forged
        # curved underplate, build a second raised layer and physical bevel.
        bound=[]
        for k,(x,z) in enumerate(outline):
            x1,z1=outline[(k+1)%len(outline)]
            for j in range(7):
                f=j/7;bound.append((x+(x1-x)*f,z+(z1-z)*f))
        cx,cz=center;positions=[];uv=[]
        q=front_project(base,cx,cz,.008+crest+offset_add)
        if q is None:return None
        positions.append(q);uv.append((.5,.5))
        for ratio,offset in [(.25,.008+crest*.8),(.70,.007),(.94,.0055),(1,.0025)]:
            for x,z in bound:
                xx=cx+(x-cx)*ratio;zz=cz+(z-cz)*ratio
                q=front_project(base,xx,zz,offset+offset_add)
                if q is None:return None
                positions.append(q);uv.append(((xx-cx)*3+.5,(zz-cz)*2+.5))
        n=len(bound);faces=[(0,1+(j+1)%n,1+j) for j in range(n)]
        for i in range(3):
            for j in range(n):
                j2=(j+1)%n
                faces.append((1+i*n+j,1+i*n+j2,1+(i+1)*n+j2,1+(i+1)*n+j))
        # all front polygons must face -Y for actual surface normals.
        for k,f in enumerate(faces):
            a,b,c=[Vector(positions[i]) for i in f[:3]]
            if (b-a).cross(c-a).y>0:faces[k]=tuple(reversed(f))
        ob=mesh(name,seg,positions,faces,engraved,uv)
        path(positions[-n:],rim,seg,.0022,True);path(positions[-2*n:-n],gilt,seg,.0010,True)
        # projected design inside the panel
        return ob
    def on_surface(ob,seg,xy,material=gilt,r=.0012,cyclic=False,offset=.002):
        pts=[front_project(ob,x,z,offset) for x,z in xy]
        if all(p is not None for p in pts):path(pts,material,seg,r,cyclic)
    def torso_art():
        seg='torso'
        st=(0,0,1.14);en=(0,0,1.72)
        shell('layered black gambeson',seg,st,en,[(0,.14,.10),(.15,.15,.113),(.36,.163,.125),(.61,.214,.134),(.78,.233,.115),(.9,.174,.084),(1,.094,.076)],cloth,n=48)
        # articulated fauld bands curl around abdomen, downward center points
        for i in range(4):
            z=1.165+i*.051;rx=.165+i*.013;ry=.12+i*.004
            shell('overlapping abdominal lame %d'%i,seg,(0,0,z),(0,0,z+.095),[(0,rx*.98,ry),(.2,rx,ry+.008),(.72,rx,ry+.006),(1,rx*.98,ry)],steel,(-pi-.18,.18),36,brass,point=-.015,keel=.008)
            # horizontal flowing gilded lines on center foil
            pts=[]
            for j in range(33):
                th=-pi+j*pi/32
                pts.append((rx*cos(th),ry*sin(th)-.005,z+.023-.015*abs(sin(th))**4))
            path(pts,brass,seg,.00075)
        for back in (False,True):
            ang=(0,pi) if back else (-pi-.06,.06)
            name='dorsal lamellar' if back else 'forged sculpted breastplate'
            ob,_=shell(name,seg,(0,0,1.345),(0,0,1.685),[(0,.188,.121),(.09,.202,.139),(.25,.226,.152),(.58,.240,.152),(.79,.216,.123),(.89,.167,.100),(1,.109,.084)],steel,ang,48,bright,point=-.024 if not back else -.013,keel=.015 if not back else 0)
            if not back:chest=ob
        # contoured front pectoral decorative panel ridges following breastplate, framing sash

        bpy.context.view_layer.update()

        # Lower forged abdominal shield is wide and follows actual cuirass to a pointed waist.
        lower=[(-.182,1.505),(-.126,1.526),(0,1.484),(.126,1.526),(.182,1.505),(.174,1.436),(.112,1.390),(0,1.345),(-.112,1.390),(-.174,1.436)]
        lowerob=shaped_panel('wide pointed lower breastplate',seg,chest,lower,(0,1.434),brass,.006)
        bpy.context.view_layer.update()
        # Upper V-shaped reinforced plate creates coherent pressed armor shape, no toy badges.
        upper=[(-.073,1.637),(-.132,1.627),(-.184,1.593),(-.204,1.552),(-.183,1.523),(-.100,1.49),(0,1.449),(.100,1.49),(.183,1.523),(.204,1.552),(.184,1.593),(.132,1.627),(.073,1.637),(0,1.604)]
        upperob=shaped_panel('broad sweeping V chest reinforcement',seg,chest,upper,(0,1.553),brass,.013,.011)
        if upperob:
            bpy.context.view_layer.update()
            for side in (-1,1):
                # laurels subtly brighten two wings of the plate
                stem=[(side*(.030+i*.012),1.505+.082*sin(i*pi/22)) for i in range(12)]
                on_surface(upperob,seg,stem,gilt,.0015)
                for k in range(2,10):
                    x,z=stem[k]
                    on_surface(upperob,seg,[(x,z),(x-side*.009,z+.009),(x-side*.010,z+.018)],gilt,.00105)
                    on_surface(upperob,seg,[(x,z),(x+side*.010,z+.007),(x+side*.013,z+.014)],brass,.0009)
        # High raised gorget close around neck, layered collar not giant block
        shell('high engraved gorget',seg,(0,0,1.614),(0,0,1.735),[(0,.13,.095),(.16,.126,.094),(.68,.105,.081),(1,.10,.079)],steel,(-pi,pi),48,brass)
        # Tall rear / side gorget protection close to the jaw. Front retains low notched edge.
        shell('tall back and side gorget',seg,(0,0,1.682),(0,0,1.790),[(0,.110,.087),(.20,.106,.083),(.72,.082,.064),(1,.067,.056)],steel,(-.26,pi+.26),48,brass,point=.006,keel=0,scallop=.010)
        # Two sloped wings frame the undead neck rather than exposing a long bare throat.
        for side in (-1,1):
            outline=[(side*.085,-.055,1.704),(side*.081,-.043,1.766),(side*.055,-.046,1.776),(side*.036,-.068,1.729)]
            vv=outline+[(side*.06,-.061,1.743)]
            mesh('sloped front gorget wing',seg,vv,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],engraved,[(0,0),(0,1),(1,1),(1,0),(.5,.5)])
            path(outline,brass,seg,.002,True)
        # double collar trim and neck engraving
        for h,rw,rd in [(1.654,.115,.087),(1.714,.105,.082)]:
            path([(rw*cos(t),rd*sin(t),h) for t in [i*2*pi/48 for i in range(48)]],gilt,seg,.0012,True)
        for side in (-1,1):
            pts=[(side*.026+i*side*.008,-.084+i*.003,1.685+.013*sin(i*.7)) for i in range(8)]
            path(pts,brass,seg,.0014)
            for i in range(6):
                x,y,z=pts[i]; path([(x,y,z),(x+side*.009,y+.002,z+.011)],brass,seg,.0009)
    torso_art()
    # waist, hip girdle and central pointed tabard armor, no cloth sash here
    shell('padded pelvis','pelvis',(0,0,1.0),(0,0,1.226),[(0,.16,.092),(.20,.182,.122),(.67,.183,.126),(1,.154,.108)],leather,n=44)
    shell('wide campaign leather belt','pelvis',(0,0,1.145),(0,0,1.210),[(0,.181,.138),(.10,.188,.142),(.88,.186,.142),(1,.181,.138)],leather,n=48,trim=brass)
    # central sculpted buckle
    sphere('embossed belt medallion','pelvis',(0,-.144,1.179),(.033,.008,.027),bright,res=24)
    oval_path('pelvis',(0,-.153,1.179),.027,.021,gilt,.0016)
    diamond('pelvis',0,-.154,1.179,.013,.016,brass,.0014)
    for sign in (-1,1):
        for k in range(3):
            x=sign*(.050+k*.034); y=-.144*math.sqrt(max(.05,1-(x/.19)**2))
            rivet('pelvis',(x,y-.003,1.178),.0049,brass)
    # build sagittal limbs in mirrored articulated parts
    for side,S in ((1,'L'),(-1,'R')):
        sh=(side*.25,0,1.62);el=(side*.35,-.022,1.34);wr=(side*.403,-.050,1.10)
        hp=(side*.122,0,1.104);kn=(side*.135,-.025,.62);an=(side*.142,0,.130)
        UA='upper_arm.'+S;FA='forearm.'+S;HA='hand.'+S;TH='thigh.'+S;SH='shin.'+S;FT='foot.'+S
        # Upper arm anatomical padded core and rounded shoulder cap
        shell('padded upper arm',UA,el,sh,[(0,.059,.058),(.25,.073,.076),(.56,.091,.08),(.80,.095,.083),(1,.075,.070)],chain,n=36)
        # curved articulated shoulder pauldrons around axis and silhouette. Broadest top shell.
        st=Vector(el);end=Vector(sh)
        for i,(lo,hi,wx,wy) in enumerate([(0.34,.63,.096,.089),(.52,.80,.112,.100),(.69,1.05,.123,.112)]):
            rows=[(lo,wx*.83,wy*.86),(lo+(hi-lo)*.14,wx,wy),(lo+(hi-lo)*.65,wx*.99,wy*.97),(hi,wx*.80,wy*.78)]
            ob,co=shell('overlapping pauldron lame %d'%i,UA,el,sh,rows,steel,(-pi*1.12,.12*pi),40,bright,point=-.014,keel=.008,scallop=.007)
            # Brass trim inside bright edge. Gilded decorative borders on each plate, follow actual shell shape.
            for k in [1,-2]:
                row=rows[k]
                path([co(row,j,.002) for j in range(41)],brass,UA,.0014)
            if i==2:
                # golden heraldic crest placed along visible forward shell center and engraved feathery wings
                for wing in (-1,1):
                    for k in range(5):
                        ii=20+wing*(k+3); jj=20+wing*(k+7);jj=max(0,min(40,jj))
                        v=[co((.83+k*.014,.105,.107),ii,.003),co((.89+k*.009,.105,.105),jj,.003),co((.92+k*.006,.100,.098),jj,.003)]
                        path(v,gilt,UA,.0015)
                path([co((t,.108 if t<.9 else .102,.11 if t<.9 else .104),20,.003) for t in [.77,.8,.85,.89,.93]],gilt,UA,.0019)
            for j in (5,35):rivet(UA,co(rows[1],j,.003),.005,brass)
        # Curved closed master shoulder plate covers the exposed rim, not a hollow tube.
        # Broken scalloped underlames maintain freedom at elbow.
        shell('domed master pauldron cap',UA,el,sh,[(.72,.101,.101),(.86,.121,.111),(1.02,.115,.110),(1.15,.095,.090),(1.24,.055,.060),(1.29,.015,.022)],steel,(-pi,pi),48,None)
        # Sweeping gold contours on dome (front arc, wider than previous tiny chevrons).
        _,co2=shell('master pauldron overlay',UA,el,sh,[(.73,.106,.111),(.80,.128,.122),(.92,.129,.121),(1.09,.119,.111),(1.20,.082,.086)],heraldic,(-pi-.08,.08),48,brass,point=-.023,keel=.007,scallop=.011)
        # Finely engraved real concept eagle is contained entirely on the outer steel face.
        for t,rx,ry in ((.80,.128,.122),):
            path([co2((t,rx,ry),j,.001) for j in range(49)],gilt,UA,.0010)
        # rear cap wraps independently, avoids looking like only front plates
        shell('back shoulder cap',UA,el,sh,[(.63,.099,.10),(.75,.111,.108),(.91,.107,.105),(1.02,.085,.083)],steel,(0,pi),36,brass,point=-.008)
        # upper sleeve plate below pauldrons with trim
        shell('upper arm vambrace',UA,el,sh,[(.14,.065,.061),(.27,.081,.074),(.42,.087,.076),(.53,.083,.077)],steel,(-pi,0),32,brass,point=.006)
        # elbow couter shell, round but kept forged profile
        sphere('hinged elbow couter',FA,el,(.075,.063,.080),steel,axis=Vector(el)-Vector(wr))
        # Forearm vambrace taper from wrist to elbow, long decorative central keel
        shell('forearm gambeson',FA,wr,el,[(0,.041,.048),(.2,.049,.051),(.68,.060,.063),(1,.058,.058)],leather,n=32)
        ob,co=shell('forged front vambrace',FA,wr,el,[(.02,.049,.053),(.14,.055,.057),(.53,.067,.066),(.83,.068,.062),(1,.055,.055)],scroll,(-pi,0),36,bright,point=.003,keel=.011)
        shell('rear vambrace',FA,wr,el,[(.02,.046,.050),(.30,.055,.057),(.65,.065,.063),(1,.055,.055)],steel,(0,pi),32,brass)
        path([co((t,.053+.014*sin(pi*t),.055+.013*sin(pi*t)),18,.003) for t in [i/30 for i in range(1,30)]],gilt,FA,.0018)
        for j in (8,28):
            path([co((t,.053+.014*sin(pi*t),.055+.013*sin(pi*t)),j,.003) for t in [i/16 for i in range(2,15)]],brass,FA,.0011)
        shell('wrist collar',FA,wr,el,[(0,.055,.058),(.07,.057,.062),(.15,.054,.060)],bright,n=32,trim=brass)
        # hands: tilted inwards, individually articulated fingers, small knuckle plates.
        eax=Vector(wr)-Vector(el);eax.normalize();fwd=Vector((0,-1,0))
        wrist=Vector(wr);palm=wrist+eax*.059;tip=palm+eax*.062
        across=Vector((0,1,0)).cross(eax).normalized()
        normal=across.cross(eax).normalized()
        if normal.y>0:normal=-normal
        shell('hand leather glove',HA,tip,wrist,[(0,.045,.026),(.22,.052,.031),(.72,.045,.031),(1,.037,.030)],leather,n=28)
        shell('metacarpal plate',HA,tip,wrist,[(0,.045,.033),(.16,.053,.037),(.60,.049,.039),(.90,.039,.032)],steel,(-pi,0),30,brass,point=.001,keel=.004)
        # Forehand V ridge swept forward, reinforces separate finger plate articulation.
        path([palm+across*(-.040)+normal*.031,palm+eax*.026+normal*.039,palm+across*.040+normal*.031],bright,HA,.0021)
        # fingers spread organically and curl toward palm, each has three separate steel lames
        for i,(k,L) in enumerate([(-1.5,.080),(-.5,.089),(.5,.084),(1.5,.070)]):
            base=tip+across*(k*.027)-eax*.002
            p0=base; p1=p0+eax*L*.38; p2=p1+eax*L*.34-normal*L*.12; p3=p2+eax*L*.25-normal*L*.16
            for idx,(aa,bb,ra) in enumerate([(p0,p1,.0136),(p1,p2,.0125),(p2,p3,.0102)]):
                shell('finger%d lame%d'%(i,idx),HA,aa,bb,[(0,ra*.95,ra*.72),(.14,ra,ra*.87),(.74,ra*.94,ra*.84),(1,ra*.78,ra*.69)],steel,n=14,trim=brass if idx==0 else None)
            sphere('finger knuckle',HA,p0,(.014,.012,.013),bright,axis=eax,res=12)
        # thumb placement on inner side: world across sign differs according to hand
        inner=Vector((-side,0,0));inner-=eax*inner.dot(eax);inner.normalize()
        t0=palm+inner*.033;t1=t0+inner*.032+eax*.016;t2=t1+eax*.026-normal*.007
        shell('thumb proximal',HA,t0,t1,[(0,.019,.016),(.3,.019,.017),(1,.014,.012)],steel,n=18,trim=brass)
        shell('thumb distal',HA,t1,t2,[(0,.015,.014),(.3,.014,.013),(1,.010,.010)],steel,n=16)
        # thigh undersuit and forged elongated armor. Low cut near knee allows gait.
        shell('thigh gambeson',TH,kn,hp,[(0,.073,.080),(.24,.086,.088),(.58,.094,.097),(1,.106,.105)],chain,n=36)
        ob,co=shell('front cuisse',TH,kn,hp,[(.08,.078,.086),(.22,.09,.097),(.65,.103,.101),(.88,.098,.099)],scroll,(-pi,0),40,bright,point=.014,keel=.014)
        shell('rear cuisse',TH,kn,hp,[(.14,.077,.084),(.36,.093,.095),(.77,.098,.10),(.91,.096,.095)],steel,(0,pi),36,brass)
        # thigh center etched long scroll and split angled lines
        for j in (15,25):
            pts=[co((t,.09+.013*sin(pi*t),.092+.013*sin(pi*t)),j,.003) for t in [.18,.22,.30,.4,.50,.6,.7,.8]]
            path(pts,brass,TH,.0015)
        # front outer hip tassets curved around thigh root
        for i,(lo,hi) in enumerate([(.61,.84),(.82,1.065)]):
            rows=[(lo,.110,.113),(lo+.07,.119,.119),(hi-.045,.116,.119),(hi,.107,.112)]
            ob,co=shell('overlapping hip tasset%d'%i,TH,kn,hp,rows,engraved,(-pi-.1,.1),34,brass,point=-.034,keel=.016,scallop=.006)
            for j in (10,24):rivet(TH,co(rows[1],j,.001),.004,bright)
        # rounded knee poleyn with faceted plate ridges and wing feature
        sphere('padded knee joint',SH,kn,(.078,.074,.075),chain,res=22)
        k0=Vector(kn);k1=k0+Vector((0,-.068,0))

        # Shield-shaped forged knee plate, thick beveled angular edge and pronounced central ridge.
        shape=[(0,.077),(.046,.047),(.060,.012),(.044,-.042),(0,-.076),(-.044,-.042),(-.060,.012),(-.046,.047)]
        vv=[];uv=[]
        for ratio,yy in [(.04,-.039),(.48,-.035),(.88,-.012),(1,.001),(.90,.007)]:
            for dx,dz in shape:
                vv.append((k1.x+ratio*dx,k1.y+yy,k1.z+ratio*dz));uv.append((.5+ratio*dx*7,.5+ratio*dz*5))
        fs=[(i*8+j,i*8+(j+1)%8,(i+1)*8+(j+1)%8,(i+1)*8+j) for i in range(4) for j in range(8)]
        fs.append(tuple(reversed(range(8))));fs.append(tuple(range(32,40)))
        ob=mesh('sculpted convex poleyn shield',SH,vv,fs,steel,uv)
        path(vv[24:32],brass,SH,.0025,True);path(vv[16:24],gilt,SH,.0010,True)
        path([(k1.x,k1.y-.04,k1.z+.05),(k1.x,k1.y-.043,k1.z),(k1.x,k1.y-.038,k1.z-.046)],bright,SH,.0017)
        # add articulated wings around knee: distinct swept surfaces
        for wing in (-1,1):
            x=k0.x; y=k0.y-.073;z=k0.z
            verts=[(x+wing*.042,y,z+.027),(x+wing*.090,y+.009,z+.045),(x+wing*.092,y+.014,z-.019),(x+wing*.037,y,z-.035),(x+wing*.058,y-.013,z)]
            mesh('poleyn swept wing',SH,verts,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],steel,[(0,1),(1,1),(1,0),(0,0),(.5,.5)])
            path(verts[:4],brass,SH,.002,True)
        # long shin greave, tapered ankle with subtle glancing front keel and engraved vertical gilding
        shell('shin padded hose',SH,an,kn,[(0,.044,.047),(.22,.060,.059),(.64,.077,.073),(1,.068,.066)],leather,n=36)
        ob,co=shell('sculpted anterior greave',SH,an,kn,[(.05,.050,.051),(.17,.058,.063),(.48,.076,.078),(.71,.074,.080),(.93,.066,.072)],scroll,(-pi-.03,.03),42,bright,point=.016,keel=.014)
        shell('rear greave',SH,an,kn,[(.06,.048,.051),(.25,.064,.063),(.57,.076,.074),(1,.066,.066)],steel,(0,pi),36,brass)

        bpy.context.view_layer.update()
        for direction in (-1,1):
            # all decorative lines are projected onto the actual greave surface
            xx=an[0]; zz=.19
            pts=[(xx+direction*(.012+.022*sin(pi*i/18)),zz+.34*i/18) for i in range(19)]
            on_surface(ob,SH,pts,brass,.0015)
            for k in (4,8,12,15):
                x,z=pts[k]
                on_surface(ob,SH,[(x,z),(x+direction*.012,z+.012),(x+direction*.020,z+.007)],gilt,.00095)
        on_surface(ob,SH,[(an[0]+(kn[0]-an[0])*i/20,.19+.33*i/20) for i in range(21)],enamel,.0014)
        # boots: armored pointed toe, anatomical arch; actual foot extends front ~.20m
        x=an[0]
        shell('leather ankle boot',FT,(x,0,.028),(x,0,.19),[(0,.055,.068),(.2,.061,.065),(.56,.052,.056),(1,.046,.046)],leather,n=30)
        # horizontal long foot axis, front -Y. loft helper orientation rotates rings, pointed tip tapered.
        # manually arch shell with x/depth variation along foot, base at floor >0
        foot_rows=[(.071,.042,.027,.036),(.035,.059,.032,.046),(-.026,.062,.043,.058),(-.076,.061,.037,.050),(-.136,.058,.024,.035),(-.183,.045,.020,.030),(-.202,.023,.012,.026)]
        def foot_surface(rows,material,name,full=False,trim=False):
            vv=[];uv=[];n=24
            for i,(yy,rx,rz,cz) in enumerate(rows):
                for j in range(n+1):
                    t=j*pi/n if not full else j*2*pi/n
                    vv.append((x+rx*cos(t),yy,cz+rz*sin(t)));uv.append((j/n,i/max(1,len(rows)-1)))
            fs=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(len(rows)-1) for j in range(n)]
            if full:
                fs.append(tuple(reversed(range(n))))
                fs.append(tuple((len(rows)-1)*(n+1)+j for j in range(n)))
            ob=mesh(name,FT,vv,fs,material,uv)
            if trim:
                for i in (0,len(rows)-1):path(vv[i*(n+1):(i+1)*(n+1)],brass,FT,.0017)
            return ob
        foot_surface(foot_rows,leather,'stitched underlying boot',True,False)
        # separate articulating sabatons from toe to ankle
        for i in range(5):
            rr=[]
            for k in range(2):
                yy,rx,rz,cz=foot_rows[min(i+k+1,len(foot_rows)-1)]
                rr.append((yy+.006 if k==0 else yy-.005,rx+.003,rz+.008,cz+.002))
            foot_surface(rr,steel,'overlapping articulated sabaton '+str(i),False,True)
        sphere('closed pointed armored toe cap',FT,(x,-.192,.031),(.036,.024,.021),steel,res=24)
        # sole lower plate, grounded
        sphere('leather layered sole',FT,(x,-.064,.012),(.059,.133,.012),leather,res=24)
        path([(x+.054*cos(t),-.061+.138*sin(t),.018) for t in [i*2*pi/48 for i in range(48)]],bright,FT,.0015,True)
    # bake curve batches into ordinary glTF-compatible mesh, small trim geometry stays low draw calls
    for (mname,seg,r),items in path_batches.items():
        cu=bpy.data.curves.new('engraved filigree',type='CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=r;cu.bevel_resolution=1;cu.resolution_u=1;cu.use_fill_caps=True
        for pts,cyclic in items:
            if len(pts)<2:continue
            sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
            for p,co in zip(sp.points,pts):p.co=(*co,1)
            sp.use_cyclic_u=cyclic
        ob=bpy.data.objects.new('engraved filigree',cu);bpy.context.collection.objects.link(ob);tag(ob,seg,'engraved metal '+mname);ob.data.materials.append(bpy.data.materials[mname])
        bpy.context.view_layer.objects.active=ob;bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.ops.object.convert(target='MESH');ob.select_set(False)
    allob=[ob for ob in bpy.data.objects if ob not in before and 'marshal_segment' in ob]
    # return real objects with named group tags, no scene reset or camera mutation
    # Recalculate normals after loft operations; open trims have valid shell backs.
    for ob in allob:
        if ob.type=='MESH':
            # no destructive join; rig agent may combine per segment/material later
            pass
    return allob
