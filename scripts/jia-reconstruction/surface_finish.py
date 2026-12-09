"""Continuous hand skin and expression-following neck seam, private draft.
This operates on the actual graphic GLB; never replaces the facial surface.
Authored reconstruction, not a scan or human approval. No public artifacts.
"""
import bpy,bmesh,sys,pathlib,json,math
import numpy as np
from mathutils import Vector,Matrix
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-graphic-finish-unqualified.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Expected graphic rig")
rig=rigs[0]
def bound(o,r):return o.type=="MESH" and any(m.type=="ARMATURE" and m.object==r for m in o.modifiers)
parts={o.name:o for o in bpy.context.scene.objects if bound(o,rig)}
if len(parts)!=24 or len(rig.data.bones)!=38:raise ValueError("Graphic baseline incomplete")
face=parts["JIA_ASSEMBLY_FACE_DRAFT"];neck=parts["JIA_NECK_BRIDGE_LAB"]
def positions(o,key=None):
    return np.array([tuple(o.matrix_world@v.co) for v in (key.data if key is not None else o.data.vertices)])
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
keys=face.data.shape_keys.key_blocks;base=positions(face,keys[0])
morphs={k.name:positions(face,k)-base for k in list(keys)[1:]}
width=float(np.ptp(base[:,0]))
if len(morphs)!=13 or width<=1e-6:raise ValueError("Face baseline")
def activate(o):
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
def topology(o):
    # glTF splits UV/material seams. Weld only coincident neutral positions
    # in an audit copy; never change the serialized skin for this check.
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    seen=set();components=0
    for v in bm.verts:
        if v in seen:continue
        components+=1;stack=[v];seen.add(v)
        while stack:
            for e in stack.pop().link_edges:
                for n in e.verts:
                    if n not in seen:seen.add(n);stack.append(n)
    r={"components":components,"boundaryEdges":sum(e.is_boundary for e in bm.edges),"nonManifoldEdges":sum(not e.is_manifold for e in bm.edges),"vertices":len(bm.verts),"faces":len(bm.faces)}
    bm.free();return r
def valid_closed(r):return r["components"]==1 and r["nonManifoldEdges"]==0 and r["boundaryEdges"]==0
def bone_head(n):return rig.matrix_world@rig.data.bones[n].head_local
def mesh_data(o):
    return [tuple(v) for v in positions(o)],[tuple(p.vertices) for p in o.data.polygons]
def add_ball(vertices,faces,center,radius):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=radius,matrix=Matrix.Translation(center))
    bm.verts.index_update();offset=len(vertices)
    vertices.extend(tuple(v.co) for v in bm.verts)
    faces.extend(tuple(offset+v.index for v in f.verts) for f in bm.faces);bm.free()
digits=("THUMB","INDEX","MIDDLE","RING","PINKY")
hand_reports={}
for label,side in (("Left","L"),("Right","R")):
    palm=parts["LAB_Hand"+side];sources=[palm]+[parts[label+"_"+d] for d in digits]
    pv=positions(palm);span=float(np.linalg.norm(np.ptp(pv,axis=0)))
    if span<=1e-5:raise ValueError("Invalid palm")
    palm_bvh=BVHTree.FromPolygons([Vector(v) for v in pv],[tuple(p.vertices) for p in palm.data.polygons])
    src_points=[];src_weights=[];vertices=[];faces=[];radii=[]
    for o in sources:
        vv,ff=mesh_data(o);offset=len(vertices);vertices.extend(vv);faces.extend(tuple(offset+i for i in f) for f in ff)
        for v,xyz in zip(o.data.vertices,vv):
            w={o.vertex_groups[g.group].name:g.weight for g in v.groups if g.weight>0 and o.vertex_groups[g.group].name in rig.data.bones}
            if not w:raise ValueError("Unweighted source")
            src_points.append(Vector(xyz));src_weights.append(w)
    # Bridge the actual local gaps using small root volumes, not a global
    # dilation that would fuse fingertips. Reuse the existing finger geometry.
    for digit,o in zip(digits,sources[1:]):
        n="JIA_INDEX_"+side if digit=="INDEX" else "LAB_"+label+"_"+digit+"_0"
        head=bone_head(n);v=positions(o);d=np.linalg.norm(v-np.array(head),axis=1)
        radius=float(np.median(np.sort(d)[:8]));radius=max(radius,span/120)
        radii.append(radius)
        contact,_,_,_=palm_bvh.find_nearest(head)
        if contact is None:raise ValueError("Missing palm contact")
        # One sphere at root and overlapping spheres toward the closest palm.
        distance=(contact-head).length;steps=max(1,int(math.ceil(distance/(radius*.55))))
        for i in range(steps+1):
            add_ball(vertices,faces,head.lerp(contact,i/steps),radius*1.35)
    mesh=bpy.data.meshes.new("JIA_HAND_"+side+"_CONTINUOUS");mesh.from_pydata(vertices,[],faces);mesh.update()
    o=bpy.data.objects.new(mesh.name,mesh);bpy.context.collection.objects.link(o)
    # Heal duplicated source seams before volumetric union.
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    activate(o);mesh.remesh_voxel_size=max(span/200,min(min(radii)/3,span/80));mesh.use_remesh_preserve_volume=True
    bpy.ops.object.voxel_remesh()
    mesh=o.data
    # Mild smoothing on the unified surface; keep the fine digit geometry.
    sm=o.modifiers.new("SurfaceFinish","SMOOTH");sm.factor=.28;sm.iterations=3
    bpy.ops.object.modifier_apply(modifier=sm.name)
    r=topology(o)
    if not valid_closed(r):raise ValueError("Hand is not a single closed surface "+side+" "+json.dumps(r))
    # Transfer source weights by local nearest samples, normalized and limited
    # to four influences; fingers retain independent bones.
    kd=KDTree(len(src_points))
    for i,x in enumerate(src_points):kd.insert(x,i)
    kd.balance()
    groups={n:o.vertex_groups.new(name=n) for n in sorted({n for w in src_weights for n in w})}
    for v in mesh.vertices:
        total={}
        for _,i,distance in kd.find_n(v.co,4):
            factor=1/max(distance,span*1e-5)**2
            for n,w in src_weights[i].items():total[n]=total.get(n,0)+w*factor
        ranked=sorted(total.items(),key=lambda x:-x[1])[:4];denom=sum(w for _,w in ranked)
        for n,w in ranked:groups[n].add([v.index],w/denom,"REPLACE")
    for p in mesh.polygons:p.use_smooth=True
    mesh.materials.append(palm.data.materials[0])
    activate(o);bpy.ops.object.mode_set(mode="EDIT")
    try:
        bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.02)
    finally:bpy.ops.object.mode_set(mode="OBJECT")
    o.parent=rig;o.matrix_parent_inverse=rig.matrix_world.inverted();o.matrix_world=Matrix.Identity(4)
    mod=o.modifiers.new("ContinuousHandSkin","ARMATURE");mod.object=rig
    for old in sources:parts.pop(old.name);bpy.data.objects.remove(old,do_unlink=True)
    parts[o.name]=o
    hand_reports[side]={"topologyBeforeExport":r,"voxelSizeOverPalmSpan":float(mesh.remesh_voxel_size/span)}
# Transfer all 13 expression displacements to the neck at the exact
# mandibular contacts. Fade smoothly toward the collar; no face edit.
draft=json.loads((out/"draft.json").read_text())
transform=Matrix(json.loads((out/"face-alignment-private.json").read_text())["transform"])
jaw_ids=(172,136,150,149,176,148,152,377,400,378,379,365,397)
jaw_source=np.array([tuple(transform@Vector(draft["vertices"][i])) for i in jaw_ids])
jaw_idx=[int(np.argmin(np.linalg.norm(base-x,axis=1))) for x in jaw_source]
jaw=base[jaw_idx];nv=positions(neck)
# The exact exported top arc is duplicated only by UV splits. Preserve every
# occurrence; transfer the same delta to coincident seam vertices.
matches=[]
for i,x in enumerate(jaw):
    ids=np.flatnonzero(np.linalg.norm(nv-x,axis=1)<1e-5)
    if not len(ids):raise ValueError("Lost neutral jaw contact")
    matches.extend((int(v),i) for v in ids)
if len(set(v for v,_ in matches))!=len(matches):raise ValueError("Ambiguous jaw contact")
neck.shape_key_add(name="Basis")
top=jaw.mean(axis=0);torso=positions(parts["LAB_Torso"]);lower=torso[int(np.argmin(np.linalg.norm(torso-top,axis=1)))]
axis=top-lower;denom=float(axis@axis)
if denom<=1e-10:raise ValueError("Degenerate neck axis")
inv=neck.matrix_world.inverted().to_3x3()
for name,d in morphs.items():
    k=neck.shape_key_add(name=name);displacements=d[jaw_idx]
    for i,x in enumerate(nv):
        dist=np.linalg.norm(jaw-x,axis=1);near=np.argsort(dist)[:3]
        weights=1/np.maximum(dist[near],width*1e-5)**2
        delta=np.average(displacements[near],axis=0,weights=weights)
        t=float(np.clip((x-lower)@axis/denom,0,1));fade=t*t*(3-2*t)
        k.data[i].co=neck.data.vertices[i].co+inv@Vector(delta*fade)
    for i,j in matches:k.data[i].co=neck.data.vertices[i].co+inv@Vector(displacements[j])
# Check expressions, including compound speech, in actual evaluated skin.
# Match neutral positions after export instead of assuming vertex order.
activate(rig)
for o in parts.values():o.select_set(True)
asset=out/"jia-surface-finish-unqualified.glb"
bpy.ops.export_scene.gltf(filepath=str(asset),export_format="GLB",use_selection=True,export_texcoords=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Final rig missing")
rig=rigs[0];parts={o.name:o for o in bpy.context.scene.objects if bound(o,rig)}
if len(parts)!=14 or len(rig.data.bones)!=38:raise ValueError("Continuous candidate inventory "+str(len(parts)))
face=parts["JIA_ASSEMBLY_FACE_DRAFT"];neck=parts["JIA_NECK_BRIDGE_LAB"]
fk=face.data.shape_keys.key_blocks;nk=neck.data.shape_keys.key_blocks
v=positions(face,fk[0]);indices=[]
for point in v:
    ds=np.linalg.norm(base-point,axis=1);i=int(ds.argmin())
    if ds[i]>1e-5:raise ValueError("Face changed")
    indices.append(i)
for name,d in morphs.items():
    if name not in fk or name not in nk or not np.allclose(positions(face,fk[name])-v,d[indices],atol=1e-5,rtol=0):raise ValueError("Lost expression "+name)
nv=positions(neck,nk[0]);fi=[int(np.argmin(np.linalg.norm(v-x,axis=1))) for x in jaw]
ni=[np.flatnonzero(np.linalg.norm(nv-x,axis=1)<1e-5) for x in jaw]
if any(not len(ids) for ids in ni):raise ValueError("Lost exported jaw seam")
poses=[{}]+[{n:1.} for n in morphs]+[{"jawOpen":1.,"mouthClose":1.},{"jawOpen":.6,"mouthFunnel":.5,"mouthPucker":.3}]
max_gap=0.
for weights in poses:
    for name in morphs:fk[name].value=nk[name].value=weights.get(name,0.)
    bpy.context.view_layer.update()
    a=evaluated(face);b=evaluated(neck)
    max_gap=max(max_gap,max(float(np.max(np.linalg.norm(b[ids]-a[i],axis=1))) for i,ids in zip(fi,ni)))
for name in morphs:fk[name].value=nk[name].value=0.
bpy.context.view_layer.update()
if max_gap>1e-5:raise ValueError("Expression seam opens "+str(max_gap))
baseline={n:evaluated(o) for n,o in parts.items()}
def pose(name,x):
    b=rig.pose.bones[name];b.rotation_mode="XYZ";b.rotation_euler.x=x;bpy.context.view_layer.update()
for label,side in (("Left","L"),("Right","R")):
    name="JIA_HAND_"+side+"_CONTINUOUS";o=parts[name];r=topology(o)
    if not valid_closed(r):raise ValueError("Serialized hand topology invalid")
    if any(abs(sum(g.weight for g in v.groups)-1)>1e-5 for v in o.data.vertices):raise ValueError("Unnormalized hand skin")
    if not o.data.uv_layers:raise ValueError("Missing hand UV")
    active={o.vertex_groups[g.group].name for v in o.data.vertices for g in v.groups if g.weight>.05}
    if len(active)<16:raise ValueError("Lost finger weights "+side)
    moved=0
    for digit in digits:
        for j in range(3):
            n="JIA_INDEX_"+side if digit=="INDEX" and j==0 else "LAB_"+label+"_"+digit+"_"+str(j)
            pose(n,.35)
            if np.max(np.linalg.norm(evaluated(o)-baseline[name],axis=1))<=1e-6:raise ValueError("Inactive finger "+n)
            if any(not np.allclose(evaluated(x),baseline[k],atol=1e-6,rtol=0) for k,x in parts.items() if k!=name):raise ValueError("Finger leaked to another component")
            pose(n,0.);moved+=1
    pose("JIA_ELBOW_"+side,.3)
    if np.max(np.linalg.norm(evaluated(o)-baseline[name],axis=1))<=1e-6:raise ValueError("Hand does not follow elbow")
    pose("JIA_ELBOW_"+side,0.)
    hand_reports[side].update({"topologyAfterExport":r,"jointChecks":moved,"activeBoneWeights":len(active)})
# Render actual fused hands, close-up head and frontal views under the
# same camera policy. Pixel checks reject blank images, not aesthetic defects.
scene=bpy.context.scene;configure_cpu_review(scene);scene.render.resolution_x=768;scene.render.resolution_y=768
scene.world=bpy.data.worlds.new("SurfaceWorld");scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.25,.25,.25,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.65
cloud=np.concatenate(list(baseline.values()));center=Vector((cloud.min(axis=0)+cloud.max(axis=0))/2);span=float(max(np.ptp(cloud,axis=0)))
def aim(o,target):o.rotation_euler=(target-o.location).to_track_quat("-Z","Y").to_euler()
cam=bpy.data.cameras.new("SurfaceCamera");camera=bpy.data.objects.new("SurfaceCamera",cam);scene.collection.objects.link(camera);scene.camera=camera;cam.type="ORTHO"
for name,direction,power in (("Key",(1,-2,2),130),("Fill",(-1,-1,1),65),("Rim",(0,2,1),75)):
    light=bpy.data.lights.new(name,"AREA");light.energy=power*span*span;light.size=span*.8
    o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=center+Vector(direction)*span;aim(o,center)
render_metrics={}
def render(name,angle,target,size,reframe=False):
    yaw=math.radians(angle);camera.location=target+Vector((math.sin(yaw),-math.cos(yaw),0))*span*3;aim(camera,target)
    path=out/("surface_"+name+".png");scene.render.filepath=str(path)
    # A narrow crop can be entirely opaque because the collar fills the frame.
    # Keep the same scene/angle and acceptance thresholds; permit a bounded
    # wider shot only for the two jaw closeups. Never hide occluding geometry.
    trials=[]
    for factor in ((1.,1.35,1.8,2.4) if reframe else (1.,)):
        cam.ortho_scale=size*factor;bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(str(path),check_existing=False)
        try:
            pix=np.empty(len(im.pixels),dtype=np.float32);im.pixels.foreach_get(pix);pix=pix.reshape(-1,4)
            finite=bool(np.isfinite(pix).all());vis=pix[:,3]>.5
            coverage=float(vis.mean());contrast=float(np.std(pix[vis,:3])) if finite and vis.any() else 0.
            metrics={"scaleFactor":factor,"coverage":coverage,"contrast":contrast,"finite":finite,"size":list(im.size)}
            trials.append(metrics)
            accepted=tuple(im.size)==(768,768) and finite and .01<=coverage<=.98 and contrast>=.005
        finally:bpy.data.images.remove(im)
        if accepted:
            render_metrics[name]={"accepted":metrics,"trials":trials};return
    raise ValueError("Invalid render "+name+" "+json.dumps(trials,allow_nan=False))
for angle in (-15,0,15):render("front_"+str(angle),angle,center,span*1.45)
for side in ("L","R"):
    h=baseline["JIA_HAND_"+side+"_CONTINUOUS"];c=Vector((h.min(axis=0)+h.max(axis=0))/2);size=float(max(np.ptp(h,axis=0)))*1.7
    render("hand_"+side,0,c,size)
head=np.concatenate([baseline[face.name],baseline[neck.name]]);c=Vector((head.min(axis=0)+head.max(axis=0))/2);size=float(max(np.ptp(head,axis=0)))*1.5
render("jaw_neutral",0,c,size,reframe=True)
fk["jawOpen"].value=nk["jawOpen"].value=1.;bpy.context.view_layer.update();render("jaw_open",0,c,size,reframe=True)
print("JIA_SURFACE_FINISH "+json.dumps({"meshes":len(parts),"bones":len(rig.data.bones),"faceMorphs":len(morphs),"handSurfaces":hand_reports,"jawContactSamples":len(jaw),"expressionCases":len(poses),"maxJawSeamGap":max_gap,"privateRenders":7,"renderMetrics":render_metrics,"renderSize":768,"handTopologyContinuous":True,"jawContactDuringExpressions":True,"wholeBodySkinSeamsQualified":False,"visualReview":False,"releaseReady":False},allow_nan=False))
