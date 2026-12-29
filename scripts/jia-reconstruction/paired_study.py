"""Two study assemblies. Inputs, renders, RIFF audio and models stay in the private job directory."""
import sys,pathlib,bpy,math,json,hashlib
from mathutils import Vector,Matrix
import numpy as np
out=pathlib.Path(sys.argv[-1]).resolve()
root=pathlib.Path.cwd().resolve()
if root==out or root in out.parents or not out.is_dir():raise ValueError("Private workspace required")
catalog=json.loads((root/"assets/jia/ultra/appearance-catalog.json").read_text())["references"]
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def choose(ref):
    rec=next(r for r in catalog if r['reviewId']==ref)
    raw=(root/rec['paths'][0]).read_bytes()
    assert hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\x00"+raw).hexdigest()==rec['sha']
    return rec
def load(path):
    global rig,meshes,face,neck
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    rig,=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
    meshes={o.name:o for o in bpy.context.scene.objects if o.type=="MESH"}
    face=meshes["JIA_FACE_LOCKED"];neck=meshes["JIA_NECK"]
    assert len(rig.data.bones)==38
def verts(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    v=np.empty(len(e.data.vertices)*3,np.float32);e.data.vertices.foreach_get("co",v)
    m=np.array(e.matrix_world)
    return v.reshape((-1,3))@m[:3,:3].T+m[:3,3]
def bounds(v):
    return (v.max(0)+v.min(0))/2,np.ptp(v,axis=0)
def material(name,rgb,metal=0,rough=.57):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF")
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
def bind(o,name,bone,mat):
    o.name=name;o.data.name=name
    o.data.materials.clear();o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    group=o.vertex_groups.new(name=bone);group.add(list(range(len(o.data.vertices))),1.,'REPLACE')
    o.parent=rig;o.matrix_parent_inverse=rig.matrix_world.inverted();o.matrix_world=Matrix.Identity(4)
    o.modifiers.new("JIA fit","ARMATURE").object=rig
    return o
def loop(name,center,rad,tube,mat,bone,vertical=False):
    # Elliptic swept section, no changes to face UVs, blend shapes or weights.
    pts=[];polys=[];n=48;k=10
    for i in range(n):
        t=2*math.pi*i/n
        for j in range(k):
            a=2*math.pi*j/k
            x=(rad[0]+tube[0]*math.cos(a))*math.cos(t)
            y=(rad[1]+tube[0]*math.cos(a))*math.sin(t)
            z=tube[1]*math.sin(a)
            pts.append(tuple(center+np.array([x,z,y] if vertical else [x,y,z])))
            l=(i+1)%n;h=(j+1)%k
            q=(i*k+j,l*k+j,l*k+h,i*k+h)
            polys.append(q[::-1] if vertical else q)
    me=bpy.data.meshes.new(name);me.from_pydata(pts,[],polys);me.update()
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    return bind(o,name,bone,mat)
def fit(o,m):
    for v in o.data.vertices:v.co=o.matrix_world.inverted()@m@o.matrix_world@v.co
    o.data.update()
def clear_cheeks(hair,fc,fd,second):
    # Calibrate the silhouette independently of the identity mesh. Do not
    # delete components or push the head towards the camera.
    w,h=fd[0],fd[2]
    src=hair.matrix_world;inv=src.inverted()
    faceBefore=verts(face)
    changed=0
    for vert in hair.data.vertices:
        pt=src@vert.co
        y=(pt.y-fc[1])/w
        z=(pt.z-fc[2])/h
        x=(pt.x-fc[0])/w
        q=max(0.,min(1.,(.55-z)/.32))
        smooth=q*q*(3.-2.*q)
        if not second:
            pt.x+=w*x*(.12 if x<0 else .18)*smooth
            pt.y+=w*(.13 if x<0 else .21)*smooth
        else:
            pt.y+=w*.14*smooth
            pt.z+=h*.039*max(0.,min(1.,(.51-z)/.4))
        vert.co=inv@pt;changed+=1
    hair.data.update()
    bpy.context.view_layer.update()
    assert np.allclose(faceBefore,verts(face),atol=1e-6)
    print('JU_FIT',int(second),changed,'faceUnchanged=true')
def tailor_sleeves(jacket):
    """Re-fit the original left and right chains in rest space, never the face.
    Use the imported shoulder span for scale, carry *all* hand joint pivots
    through the same transform as the closed, weighted hand surface.
    """
    import bmesh
    neutral=verts(face)
    world=rig.matrix_world.copy(); inv=world.inverted()
    joint=lambda n:world@rig.data.bones[n].head_local
    span=(joint("JIA_SHOULDER_L")-joint("JIA_SHOULDER_R")).length
    edits={}
    for side,sign in (("L",-1),("R",1)):
        upper="JIA_SHOULDER_"+side;lower="JIA_ELBOW_"+side;wrist="JIA_LAB_HAND_"+side
        shoulder=joint(upper);old=joint(wrist)
        elbow=shoulder+Vector((.135*sign,-.125,-.765))*span
        cuff=shoulder+Vector((-.182*sign,-.72,-.81))*span
        hand=meshes["JIA_HAND_"+side+"_CONTINUOUS"]
        points=verts(hand)
        axis=Vector(points.mean(0))-old
        assert axis.length>1e-4
        axis.normalize()
        # Existing fingers pointed laterally away from a crossed wrist. Place
        # the palms forward, slightly towards each other and down, thumbs up.
        direct=Vector((-.51*sign,-.79,-.35)).normalized()
        across=axis.cross(Vector((0,0,1))).normalized()
        up=Vector((0,0,1));up=(up-direct*direct.dot(up)).normalized()
        dest=up*sign
        basis=Matrix((axis,across,axis.cross(across))).transposed()
        mapped=Matrix((direct,dest,direct.cross(dest))).transposed()
        length=max((Vector(p)-old).dot(axis) for p in points)
        assert length>span*.1
        ratio=span*.405/length
        mat=Matrix.Translation(cuff)@(mapped@basis.transposed()).to_4x4()@Matrix.Scale(ratio,4)@Matrix.Translation(-old)
        edits[side]=(upper,lower,wrist,shoulder,elbow,cuff,mat)
        fit(hand,mat)
    bpy.ops.object.select_all(action="DESELECT");rig.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for side,(upper,lower,wrist,a,b,c,mat) in edits.items():
        bones=rig.data.edit_bones
        fingers=list(bones[wrist].children_recursive)
        assert len(fingers)==15
        old={bone.name:(bone.head.copy(),bone.tail.copy()) for bone in fingers}
        for bone in fingers:bone.use_connect=False
        bones[wrist].use_connect=False;bones[lower].use_connect=False
        for name,h,t in [(upper,a,b),(lower,b,c),(wrist,c,c+Vector((-.05 if side=="R" else .05,-.08,-.03)))]:
            bones[name].head=inv@h;bones[name].tail=inv@t
        for name,(h,t) in old.items():
            bones[name].head=inv@mat@world@h;bones[name].tail=inv@mat@world@t
    bpy.ops.object.mode_set(mode="OBJECT")
    for side,(upper,lower,wrist,a,b,c,mat) in edits.items():
        for piece in ("Upper","Fore"):
            bpy.data.objects.remove(meshes.pop("LAB_Arm"+side+"_"+piece),do_unlink=True)
        # A single sleeve across the elbow. Continuous weights at shoulder and
        # elbow. The end rings wrap inside the shoulder and distal cuff.
        centres=[];rings=36;sides=32
        for i in range(rings+1):
            t=i/rings
            u=(b-a).normalized();v=(c-b).normalized()
            if t<.39:pt=a.lerp(b,(t-.10)*.77/.29)
            elif t>.61:pt=b.lerp(c,.225+.775*(t-.61)/.39)
            else:
                q=(t-.39)/.22
                pt=b.lerp(a,.23)*(1-q)**2+b*(2*q*(1-q))+b.lerp(c,.225)*q*q
            centres.append(pt)
        vs=[];fs=[];weights=[]
        def smooth(v):
            v=min(1.,max(0.,v));return v*v*(3-2*v)
        for i,pt in enumerate(centres):
            t=i/rings
            axis=(centres[min(i+1,rings)]-centres[max(0,i-1)]).normalized()
            if i==0:normal=axis.cross(Vector((0,1,0))).normalized()
            normal=(normal-axis*axis.dot(normal)).normalized()
            tangent=axis.cross(normal)
            # Round shoulder cap, tailored taper, subtle tension at elbow and cuff.
            r=span*(.178-.065*t+.007*math.exp(-((t-.95)/.023)**2))
            if t<.13:r*=math.sqrt(max(.018,1-((t-.13)/.13)**2))
            arm=smooth((t-.035)/.22);bend=smooth((t-.36)/.29)
            for k in range(sides):
                w=2*math.pi*k/sides
                pleat=1+.028*math.sin(4*w+.6)*smooth(t*6)+.026*math.cos(64*t+2*math.cos(w))*math.exp(-((t-.52)/.14)**2)
                vs.append(tuple(pt+(normal*math.cos(w)+tangent*(1.06*math.sin(w)))*r*pleat))
                weights.append((1-arm,arm*(1-bend),arm*bend))
                if i:
                    j=i*sides+k;l=i*sides+(k+1)%sides
                    fs.append((j-sides,l-sides,l,j))
        fs.extend([tuple(reversed(range(sides))),tuple(range(rings*sides,(rings+1)*sides))])
        me=bpy.data.meshes.new("Sleeve."+side);me.from_pydata(vs,[],fs);me.update()
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        assert all(e.is_manifold for e in bm.edges)
        bm.to_mesh(me);bm.free()
        o=bpy.data.objects.new("JU_SLEEVE_"+side,me);bpy.context.collection.objects.link(o)
        o.parent=rig;o.matrix_parent_inverse=rig.matrix_world.inverted();o.matrix_world=Matrix.Identity(4)
        o.data.materials.append(jacket)
        for p in me.polygons:p.use_smooth=len(p.vertices)==4
        for n,bone in enumerate(["JIA_LAB_ROOT",upper,lower]):
            group=o.vertex_groups.new(name=bone)
            for idx,wt in enumerate(weights):
                if wt[n]>0:group.add([idx],wt[n],"REPLACE")
        o.modifiers.new("Fitted sleeve","ARMATURE").object=rig
        bpy.context.view_layer.update()
        hv=verts(meshes["JIA_HAND_"+side+"_CONTINUOUS"])
        assert np.min(np.linalg.norm(hv-np.asarray(c),axis=1))<.10*span
        assert np.allclose(verts(face),neutral,atol=1e-5)
        print("JU_SLEEVE",side,"loops",rings+1,"handChain",15,"lengthRatio",round((c-b).length/(b-a).length,3),"faceStable",True)

def style(second):
    gold=material("Gold",(.82,.49,.082),.8,.26)
    navy=material("Sapphire",(.017,.063,.225))
    pearl=material("Ivory",(.855,.85,.79))
    sun=material("Canary",(.97,.614,.021))
    jacket=pearl if second else navy
    for name,o in meshes.items():
        if name in ("JIA_WARDROBE","LAB_Torso") or name.startswith("LAB_Arm"):
            for i in range(len(o.data.materials)):o.data.materials[i]=jacket
    tailor_sleeves(jacket)
    # Use observed dark hair color only on the hair mesh, separately from the face.
    hm=material("JU_curls",(.031,.016,.012),0,.70)
    for i in range(len(meshes["JIA_HAIR"].data.materials)):meshes["JIA_HAIR"].data.materials[i]=hm
    jacket_body=meshes['JIA_WARDROBE']
    fc,fd=bounds(verts(face));tc,td=bounds(verts(jacket_body))
    w=fd[0];h=fd[2];head="JIA_HEAD";base="JIA_LAB_ROOT"
    for s in [-1,1]:
        center=fc+np.array([s*w*.527,0,-h*.251])
        loop("JU_hoop_"+str(s),center,(.068*w,.099*w),(.008*w,.008*w),gold,head,True)
    # Preserve the imported frame geometry, use satin rather than a mirror
    # finish on the temples under a diffuse-only environment.
    brass=material("JU_satin_gold",(.88,.50,.115),.36,.32)
    frames=meshes["JIA_ACCESSORIES"]
    for j in range(len(frames.data.materials)):frames.data.materials[j]=brass
    # Follow the true garment cross-sections with an inset and two raised lapels.
    cloud=verts(jacket_body)
    def front(x,z):
        d=((cloud[:,0]-x)/td[0])**2+((cloud[:,2]-z)/td[2])**2
        near=np.argsort(d)[:max(4,len(d)//32)]
        return float(cloud[near,1].min()-.009*w)
    for s in [0,-1,1]:
        vs=[];ps=[]
        for i in range(18):
            q=i/17;z=tc[2]+td[2]*(.42-q*.73)
            for j in range(5):
                u=j/4
                x=tc[0]+td[0]*((2*u-1)*(.16-.14*q) if s==0 else s*(.16-.14*q+u*(.052+.064*math.sin(q*math.pi))))
                vs.append((x,front(x,z)-w*.019*math.sin(u*math.pi),z))
                if i and j:
                    a=i*5+j;idx=(a-6,a-1,a,a-5);ps.append(idx if s>=0 else idx[::-1])
        me=bpy.data.meshes.new("Inset");me.from_pydata(vs,[],ps);me.update()
        o=bpy.data.objects.new("Inset",me);bpy.context.collection.objects.link(o)
        bind(o,"JU_lapel_"+str(s),base,(sun if second else pearl) if s==0 else jacket)
    x=tc[0]+td[0]*.206;z=tc[2]+td[2]*.245
    loop("JU_pin",np.array([x,front(x,z)-w*.027,z]),(.041*w,.041*w),(.009*w,.009*w),gold,base,True)
    hair=meshes['JIA_HAIR']
    if second:
        # Move coherent curl sections as units. Keep the cap attached to the head.
        src=hair.matrix_world;inv=src.inverted()
        adj=[[] for v in hair.data.vertices]
        for edge in hair.data.edges:
            a,b=edge.vertices;adj[a].append(b);adj[b].append(a)
        seen=set();sections=[]
        for first in range(len(adj)):
            if first in seen:continue
            part=[first];seen.add(first)
            for i in part:
                for j in adj[i]:
                    if j not in seen:part.append(j);seen.add(j)
            sections.append(part)
        count=0
        for sect in sections:
            pts=np.array([tuple(src@hair.data.vertices[i].co) for i in sect])
            mid,span=bounds(pts)
            if span[0]>.82*w:continue
            count+=1
            for i,pt in zip(sect,pts):
                normalized=(pt-fc)/fd
                u=(.56-normalized[2])/1.33
                p=np.array([fc[0]+(pt[0]-fc[0])*(.54+.38*math.sin(min(1,max(0,u))*math.pi)),
                    fc[1]+.07*w+(pt[1]-fc[1])*.89,
                    fc[2]+h*(.41+.51*u)])
                hair.data.vertices[i].co=inv@Vector(p)
        assert count>10
        hair.data.update()
        loop("JU_headband",fc+np.array([0,.04*w,.349*h]),(.552*w,.507*w),(.035*w,.071*h),sun,head)
        for s in [-1,1]:
            loop("JU_knot_"+str(s),fc+np.array([(-.305+s*.074)*w,-.39*w,.413*h]),(.075*w,.037*w),(.016*w,.025*w),sun,head,True)
    else:
        c=fc+np.array([0,.1*w,-.602*h])
        loop("JU_scarf",c,(.354*w,.367*w),(.052*w,.071*h),gold,base)
        loop("JU_trim",c+np.array([0,0,.036*h]),(.399*w,.411*w),(.009*w,.009*w),navy,base)
    clear_cheeks(hair,fc,fd,second)
    # Keep each triangle, including flat end caps. BMesh.remove_doubles
    # discarded some duplicate triangles and forced the high-cost fallback.
    # These solid-colour curls have one head transform and no textured seams.
    src=hair.data
    start=len(src.vertices);old_tri=len(src.polygons)
    before=bounds(verts(hair))
    head_group=hair.vertex_groups.get("JIA_HEAD")
    if head_group is not None and all(all(g.group==head_group.index or g.weight==0 for g in v.groups)
        and any(g.group==head_group.index and g.weight==1 for g in v.groups) for v in src.vertices):
        indices={};vertices=[];faces=[];seen=set();caps=0;slots=[]
        for poly in src.polygons:
            original=[tuple(src.vertices[i].co) for i in poly.vertices]
            mapped=[]
            for point in original:
                if point not in indices:
                    indices[point]=len(vertices);vertices.append(point)
                mapped.append(indices[point])
            key=tuple(sorted(mapped))
            if len(set(mapped))!=len(mapped) or key in seen:
                mapped=list(range(len(vertices),len(vertices)+len(original)))
                vertices.extend(original);caps+=1
            seen.add(key)
            faces.append(mapped);slots.append(poly.material_index)
            assert [vertices[i] for i in mapped]==original
        dedup=bpy.data.meshes.new("JU_Curls")
        dedup.from_pydata(vertices,[],faces);dedup.update()
        for mat in src.materials:dedup.materials.append(mat)
        for poly,index in zip(dedup.polygons,slots):
            poly.material_index=index;poly.use_smooth=True
        hair.data=dedup
        group=hair.vertex_groups.get("JIA_HEAD") or hair.vertex_groups.new(name="JIA_HEAD")
        group.add(list(range(len(vertices))),1.,"REPLACE")
        bpy.context.view_layer.update()
        assert len(dedup.polygons)==old_tri and len(dedup.vertices)<=start+caps*3
        assert all(np.allclose(x,y,atol=1e-5) for x,y in zip(before,bounds(verts(hair))))
        print("JU_CURL_INDEX",int(second),start,len(vertices),old_tri,caps,"trianglesExact=true")
    else:print("JU_CURL_KEEP",int(second),start,"multipleTransforms")
    assert len(hair.data.polygons)==old_tri
    # Keep the 2048 color atlas. Reduce only the two derived shader maps in
    # mobile exports. The full-resolution authoring inputs are not overwritten.
    images={}
    for mat in face.data.materials:
        if mat and mat.use_nodes:
            for node in mat.node_tree.nodes:
                if node.type=="TEX_IMAGE" and node.image:images[node.image.name]=node.image
    for im in images.values():
        if im.colorspace_settings.name in ("Non-Color","Linear") and tuple(im.size)==(2048,2048):
            im.scale(1024,1024);im.pack()
    print("JU_TEXTURE",int(second),sorted([list(im.size) for im in images.values()]))
    bpy.context.view_layer.update()
def export(p):
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.type in ("MESH","ARMATURE"):o.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.export_scene.gltf(filepath=str(p),export_format="GLB",use_selection=True,export_texcoords=True,export_animations=False)
def pose(angles={},values={}):
    for b in rig.pose.bones:
        if b.name.startswith("JIA_"):
            b.rotation_mode='XYZ';b.rotation_euler=(math.radians(angles.get(b.name,0)),0,0)
    for o in [face,neck]:
        for k in list(o.data.shape_keys.key_blocks)[1:]:k.value=values.get(k.name,0)
    bpy.context.view_layer.update()
def review(name,ref,p):
    load(p)
    sizes=sorted([list(i.size) for i in bpy.data.images if i.type=='IMAGE' and i.size[0]>0])
    assert [2048,2048] in sizes
    print('JU_REIMPORT',name,len(meshes['JIA_HAIR'].data.vertices),sizes)
    neutral=verts(face);fc,fd=bounds(neutral)
    keys=[k.name for k in list(face.data.shape_keys.key_blocks)[1:]]
    assert len(keys)==13
    # Measure actual skin positions and shape keys after reimport.
    sweeps={}
    for key in keys:
        seq=[]
        for weight in [0,.5,1,.5,0]:
            pose(values={key:weight});seq.append(float(np.linalg.norm(verts(face)-neutral,axis=1).max()))
        assert seq[-1]<1e-5 and seq[2]>1e-7,key
        sweeps[key]=seq
    hands=[meshes["JIA_HAND_"+s+"_CONTINUOUS"] for s in ("L","R")]
    rest=[verts(x) for x in hands];peaks=[0.,0.]
    def gesture(t):
        return {k:mag*math.sin(math.pi*max(0.,min(1.,(t-start)/duration)))**2 for k,mag,start,duration in [
          ('JIA_HEAD',5,1,2),('JIA_SHOULDER_R',-16,3,2.5),('JIA_ELBOW_R',-23,3,2.5),
          ('JIA_ELBOW_L',-26,5.5,2.5),('JIA_INDEX_L',-9,5.5,2.5),('JIA_SHOULDER_L',-13,5.5,2.5),
          ('JIA_INDEX_R',-8,8,2.5)]}
    timeline=[]
    for f in range(360):
        t=f/30;g=gesture(t)
        g["JIA_ELBOW_R"]-=26*math.sin(math.pi*max(0.,min(1.,(t-8)/2.5)))**2
        pose(g);timeline.append(g)
        if f%6==0 or f==359:
            motions=[float(np.max(np.linalg.norm(verts(o)-r,axis=1))) for o,r in zip(hands,rest)]
            peaks=list(map(max,peaks,motions))
    assert min(peaks)>.001 and max(motions)<1e-5
    (out/(name+"-rig.json")).write_text(json.dumps(timeline))
    pose()
    cloud=np.concatenate([verts(o) for o in meshes.values()]);center,dim=bounds(cloud)
    span=max(dim)
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4
    scene.cycles.use_denoising=False
    for layer in scene.view_layers:layer.cycles.use_denoising=False
    scene.render.resolution_percentage=100;scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
    scene.world=bpy.data.worlds.new("Studio");scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.55
    def aim(o):o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new("Camera");c=bpy.data.objects.new("Camera",cam);scene.collection.objects.link(c);scene.camera=c
    cam.type='ORTHO';cam.ortho_scale=max(dim[2],math.hypot(dim[0],dim[1])*4/3)*1.12
    for label,d,power in [('key',(-1,-2,2),55),('fill',(2,-1,1),24),('edge',(-1,1,1.2),34)]:
        l=bpy.data.lights.new(label,"AREA");l.energy=power*span*span;l.size=span
        o=bpy.data.objects.new(label,l);scene.collection.objects.link(o);o.location=Vector(center)+Vector(d)*span;aim(o)
    renders={}
    for a in [-15,0,15]:
        c.location=Vector(center)+Vector((math.sin(math.radians(a)),-math.cos(math.radians(a)),0))*3*span;aim(c)
        for state in ('neutral','smile','gesture'):
            if state=='gesture' and a:continue
            pose(timeline[127] if state=='gesture' else {},{"mouthSmileLeft":.85,"mouthSmileRight":.85} if state=='smile' else {})
            scene.render.resolution_x=1080;scene.render.resolution_y=1440
            file=out/(name+'_'+str(a)+'_'+state+'.png')
            scene.render.filepath=str(file);bpy.ops.render.render(write_still=True)
            renders[file.name]=sha(file)
            # Same mesh, angle, studio and expression. Independent close view for diagnostics.
            if state!='gesture':
                original=c.matrix_world.copy();scale=cam.ortho_scale
                cam.ortho_scale=max(fd[2]*1.65,fd[0]*2.0)
                c.location=Vector(fc)+Vector((math.sin(math.radians(a)),-math.cos(math.radians(a)),0))*3*span
                c.rotation_euler=(Vector(fc)-c.location).to_track_quat('-Z','Y').to_euler()
                scene.render.resolution_x=576;scene.render.resolution_y=768
                portrait=out/(name+'_'+str(a)+'_'+state+'_face.png')
                scene.render.filepath=str(portrait);bpy.ops.render.render(write_still=True)
                renders[portrait.name]=sha(portrait)
                c.matrix_world=original;cam.ortho_scale=scale
                bpy.context.view_layer.update()
    # A separate authored action for non-interactive review only. Never play
    # diagnostic keyframes on the Android model during a user conversation.
    pose();scene.render.fps=30
    for f,g in enumerate(timeline):
        for label,degrees in g.items():
            bone=rig.pose.bones[label];bone.rotation_mode="XYZ";bone.rotation_euler.x=math.radians(degrees)
            bone.keyframe_insert(data_path="rotation_euler",index=0,frame=f+1)
    for o in (face,neck):
        for i,key in enumerate(keys):
            k=o.data.shape_keys.key_blocks[key]
            for frame,value in [(1,0.),(361+i*60,0.),(391+i*60,1.),(421+i*60,0.)]:
                k.value=value;k.keyframe_insert(data_path="value",frame=frame)
    scene.frame_start=1;scene.frame_end=360+60*len(keys)+1;scene.frame_set(1)
    proof=out/(name+"-motion.blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(proof),compress=True,copy=True)
    print("JU_MOTION",name,scene.frame_end-1,sha(proof),flush=True)
    return dict(source=ref,motion=sha(proof),glb=sha(p),bytes=p.stat().st_size,frames=len(timeline),peaks=peaks,rest=max(motions),morphs=len(sweeps),renders=renders,rig=sha(out/(name+"-rig.json")),independentReview=False,releaseReady=False)
reports={}
for name,ref in [('P0','JU-89b43d215644'),('P1','JU-5afb67a573fb')]:
    choose(ref);load(out/'jia-runtime-unqualified.glb')
    p=out/(name+'.glb');style(name=='P1');export(p)
    reports[name]=review(name,ref,p)
    print("JU_ASSEMBLY",name, json.dumps({k:v for k,v in reports[name].items() if k!='renders'}),flush=True)
(out/"review.json").write_text(json.dumps(reports,sort_keys=True))
