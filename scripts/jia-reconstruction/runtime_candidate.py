"""Export a private runtime-contract candidate; actual visibility evidence.
No publication, no approval, no hiding of character geometry.
"""
import bpy,sys,pathlib,json,math,hashlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-surface-finish-unqualified.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Expected one rig")
rig=rigs[0]
parts=[o for o in bpy.context.scene.objects if o.type=="MESH" and any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers)]
if len(parts)!=14 or len(rig.data.bones)!=38:raise ValueError("Baseline lost")
rename={"JIA_ASSEMBLY_FACE_DRAFT":"JIA_FACE_LOCKED","JIA_NECK_BRIDGE_LAB":"JIA_NECK","LAB_Shirt":"JIA_WARDROBE","JIA_HAIR_DRAFT":"JIA_HAIR","JIA_ACCESSORIES_DRAFT":"JIA_ACCESSORIES","JIA_EYE_LEFT_DRAFT":"JIA_EYE_LEFT","JIA_EYE_RIGHT_DRAFT":"JIA_EYE_RIGHT"}
by_name={o.name:o for o in parts}
for old,new in rename.items():
    o=by_name[old];o.name=new;o.data.name=new
# Mesh names and node names are part of the runtime contract, not release approval.
bpy.ops.object.select_all(action="DESELECT")
for o in [rig,*parts]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
asset=out/"jia-runtime-unqualified.glb"
bpy.ops.export_scene.gltf(filepath=str(asset),export_format="GLB",use_selection=True,export_texcoords=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Runtime rig lost")
rig=rigs[0]
parts={o.name:o for o in bpy.context.scene.objects if o.type=="MESH" and any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers)}
if len(parts)!=14 or len(rig.data.bones)!=38:raise ValueError("Runtime mesh inventory")
face=parts["JIA_FACE_LOCKED"];neck=parts["JIA_NECK"]
fk=face.data.shape_keys.key_blocks;nk=neck.data.shape_keys.key_blocks
names=[k.name for k in list(fk)[1:]]
if len(names)!=13 or set(names)!=set(k.name for k in list(nk)[1:]):raise ValueError("Neck contract")
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
def pose(weights):
    for n in names:fk[n].value=nk[n].value=weights.get(n,0.)
    bpy.context.view_layer.update()
pose({});base=evaluated(face);width=float(np.ptp(base[:,0]))
if width<=1e-6:raise ValueError("Face width")
pose({"jawOpen":1.});opened=evaluated(face);delta=np.linalg.norm(opened-base,axis=1)
if delta.max()<=width*1e-5:raise ValueError("Jaw is stationary")
# Sample the truly moving facial triangles, using centroid ray visibility in
# the actual combined scene. No coordinates or private images emitted.
face.data.calc_loop_triangles()
tris=np.asarray([tuple(t.vertices) for t in face.data.loop_triangles],dtype=int)
moving=delta[tris].mean(axis=1)
samples=tris[np.argsort(moving)[-min(80,len(tris)):]]
samples=samples[moving[np.argsort(moving)[-min(80,len(tris)):]]>width*1e-5]
if len(samples)<5:raise ValueError("Insufficient moving surface samples")
# Scene rendered as exported; include even non-skinned imported mesh helpers
# in visibility measurements, never hide geometry to make a test pass.
all_meshes=[o for o in bpy.context.scene.objects if o.type=="MESH" and not o.hide_render]
cloud=np.concatenate([evaluated(o) for o in parts.values()]);span=float(max(np.ptp(cloud,axis=0)))
def visibility(points,angle=0):
    trees={}
    for o in all_meshes:
        obj=o.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=obj.data
        vv=[obj.matrix_world@v.co for v in mesh.vertices];ff=[tuple(p.vertices) for p in mesh.polygons]
        if vv and ff:trees[o.name]=BVHTree.FromPolygons(vv,ff)
    result={};visible=0
    for point in points:
        target=Vector(point);yaw=math.radians(angle);direction=Vector((-math.sin(yaw),math.cos(yaw),0));origin=target-direction*span*3;hits=[]
        for name,t in trees.items():
            loc,_,_,d=t.ray_cast(origin,direction,span*6)
            if loc is not None:hits.append((d,name))
        if not hits:result["noHit"]=result.get("noHit",0)+1;continue
        d,name=min(hits)
        if name==face.name and abs(d-span*3)<=width*.015:visible+=1
        else:result[name]=result.get(name,0)+1
    return {"samples":len(points),"visible":visible,"occluders":result}
opened_views={str(a):visibility(opened[samples].mean(axis=1),a) for a in (-15,0,15)}
pose({});neutral_views={str(a):visibility(base[samples].mean(axis=1),a) for a in (-15,0,15)}
opened_report=opened_views["0"];neutral_report=neutral_views["0"]
# Frame both states at exactly the same position and size. Raw pixel delta
# establishes visible motion; cannot establish resemblance or aesthetics.
scene=bpy.context.scene;configure_cpu_review(scene)
scene.render.resolution_x=512;scene.render.resolution_y=512
scene.world=bpy.data.worlds.new("RuntimeWorld");scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.25,.25,.25,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.65
focus=np.concatenate([base,opened]);center=Vector((focus.min(axis=0)+focus.max(axis=0))/2)
def aim(o,t):o.rotation_euler=(t-o.location).to_track_quat("-Z","Y").to_euler()
camera_data=bpy.data.cameras.new("RuntimeCamera");camera=bpy.data.objects.new("RuntimeCamera",camera_data);scene.collection.objects.link(camera);scene.camera=camera
camera_data.type="ORTHO";camera_data.ortho_scale=float(max(np.ptp(focus,axis=0)))*1.45
camera.location=center+Vector((0,-span*3,0));aim(camera,center)
for name,direction,power in (("Key",(1,-2,2),130),("Fill",(-1,-1,1),65)):
    light=bpy.data.lights.new(name,"AREA");light.energy=power*span*span;light.size=span*.8
    o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=center+Vector(direction)*span;aim(o,center)
def render(label,weights):
    pose(weights);p=out/("runtime_"+label+".png");scene.render.filepath=str(p);bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(str(p),check_existing=False)
    try:
        pixels=np.empty(len(im.pixels),dtype=np.float32);im.pixels.foreach_get(pixels)
        if tuple(im.size)!=(512,512) or not np.isfinite(pixels).all():raise ValueError("Invalid render")
        return pixels.reshape(512,512,4)
    finally:bpy.data.images.remove(im)
a=render("neutral",{});b=render("open",{"jawOpen":1.})
diff=np.max(np.abs(a-b),axis=2);changed=float(np.mean(diff>.025))
report={"privateRuntimeCandidate":True,"meshes":len(parts),"bones":len(rig.data.bones),"faceMorphs":len(names),"neckMorphs":len(names),"neutralVisibility":neutral_report,"openVisibility":opened_report,"visibilityByAngle":{"neutral":neutral_views,"open":opened_views},"changedPixelFraction":changed,"maxJawDisplacementOverFaceWidth":float(delta.max()/width),"visibleMotionQualified":all(r["visible"]>=5 for r in [*neutral_views.values(),*opened_views.values()]) and changed>=.001,"visualReview":False,"releaseReady":False}
print("JIA_RUNTIME_CANDIDATE "+json.dumps(report,allow_nan=False),flush=True)
# Let structural and visual evidence be independently reported. A failed
# visibility gate is an explicit blocking result, not an approval.
(out/"runtime-evidence-private.json").write_text(json.dumps(report))
