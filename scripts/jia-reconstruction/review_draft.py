"""Reimport the exported private GLB and exercise actual shape keys.
Produces local-only render previews. Automated checks never approve likeness.
Run with Blender --background --factory-startup --python-exit-code 1 --python ... -- PRIVATE_DIR
"""
import bpy,json,pathlib,sys,math
import numpy as np
from mathutils import Vector
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
from morph_geometry import AreaGuard
from lip_recovery import PAIRS,gap_stats
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve()
root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private workspace must be outside repository")
data=json.loads((out/"draft.json").read_text())
if data["status"]!="UNQUALIFIED_PARTIAL_FACE_SURFACE":raise ValueError("Draft only")
expected=set(data["morphs"])
if len(expected)!=13:raise ValueError("Expected 13 named draft morphs")
preview=out/"review"
preview.mkdir(mode=0o700,exist_ok=False)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-draft-unqualified.glb"))
meshes=[o for o in bpy.context.scene.objects if o.type=="MESH" and o.data.shape_keys]
if len(meshes)!=1:raise ValueError("Unexpected imported morph mesh")
obj=meshes[0];keys=obj.data.shape_keys.key_blocks
if not expected.issubset(set(keys.keys())):raise ValueError("Missing imported shape keys")
base=np.array([tuple(obj.matrix_world@x.co) for x in keys[0].data])
if not np.isfinite(base).all():raise ValueError("Invalid imported geometry")
obj.data.calc_loop_triangles()
tri=np.array([tuple(t.vertices) for t in obj.data.loop_triangles],dtype=int)
def normals(v):return np.cross(v[tri[:,1]]-v[tri[:,0]],v[tri[:,2]]-v[tri[:,0]])
base_norm=normals(base);base_area=np.linalg.norm(base_norm,axis=1)
good=base_area>1e-10
if not np.any(good):raise ValueError("No usable triangles")
audit={}
imported_deltas={}
for name in sorted(expected):
    coords=np.array([tuple(obj.matrix_world@x.co) for x in keys[name].data])
    d=coords-base
    if not np.isfinite(coords).all() or np.linalg.norm(d,axis=1).max()<1e-5:raise ValueError("Empty or invalid morph: "+name)
    imported_deltas[name]=d
    area=np.linalg.norm(normals(coords),axis=1)
    # Relative triangle orientation is an anomaly indicator, not proof of self-intersection.
    dot=np.sum(normals(coords)*base_norm,axis=1)
    audit[name]={"nonzero":True,"maxDisplacement":float(np.linalg.norm(d,axis=1).max()),"nearCollapsedTriangles":int(np.count_nonzero(good&(area<base_area*.05))),"normalReversalIndicators":int(np.count_nonzero(good&(dot<0)))}
# Repeat the continuous guard on the actual exported float32 geometry.
guard=AreaGuard(base,tri)
for name,d in imported_deltas.items():
    minimum=float(np.min(guard.path_min(d)))
    audit[name]["minProjectedAreaRatio"]=minimum
    if minimum<.08:raise ValueError("Exported morph violates continuous geometry margin: "+name)
speech_min=float(np.min(guard.speech_min(imported_deltas)))
if speech_min<.08:raise ValueError("Exported speech hull violates geometry margin")
# Import may reorder/duplicate vertices at UV seams. Match original landmark
# coordinates to nearest imported neutral vertices, not imported vertex indices.
source=np.array(data["vertices"],dtype=float)
indices={}
for i in {i for pair in PAIRS for i in pair}:
    distances=np.linalg.norm(base-source[i],axis=1)
    idx=int(np.argmin(distances))
    if distances[idx]>1e-5:raise ValueError("Unable to map exported lip landmark")
    indices[i]=idx
imported_pairs=tuple((indices[a],indices[b]) for a,b in PAIRS)
imported_open=base+imported_deltas["jawOpen"]
imported_gap=gap_stats(imported_open+imported_deltas["mouthClose"],imported_pairs)
if data.get("lipRecovery") and any(abs(imported_gap[k]-data["lipRecovery"]["afterRecovery"][k])>1e-5 for k in ("rms","max")):raise ValueError("Lip gap changed on export")
scene=bpy.context.scene
settings=configure_cpu_review(scene)
scene.world=bpy.data.worlds.new("ReviewWorld");scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.25,.25,.25,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.6
lo=base.min(axis=0);hi=base.max(axis=0);center=Vector((lo+hi)/2);span=float(max(hi-lo))
# Stable render orientation: source draft coordinates Y up, Z forward. Explicit camera roll.
world_up=Vector((0,1,0))
if span<=0:raise ValueError("Invalid bounds")
# glTF importer converts back to Blender world axes; exported draft faces +Z
# in Blender source coordinates, so use +Z and +Y up, not orbital rear views.
camera_data=bpy.data.cameras.new("ReviewCamera");camera=bpy.data.objects.new("ReviewCamera",camera_data);scene.collection.objects.link(camera);scene.camera=camera
camera_data.type="ORTHO";camera_data.ortho_scale=span*1.45
def aim(o,target):
    # Construct camera/light basis with actual world +Y as vertical.
    from mathutils import Matrix
    back=(o.location-target).normalized();right=world_up.cross(back).normalized();vertical=back.cross(right).normalized()
    o.rotation_euler=Matrix((right,vertical,back)).transposed().to_euler()
for name,pos,power,size in [("Key",(1,1,2),100,1.5),("Fill",(-1,.5,1.5),55,1.8)]:
    light=bpy.data.lights.new(name,"AREA");light.energy=power*span*span;light.shape="DISK";light.size=size*span
    o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=center+Vector(pos)*span;aim(o,center)
def render(label,angle,weights):
    for name in expected:keys[name].value=float(weights.get(name,0.))
    bpy.context.view_layer.update()
    yaw=math.radians(angle);camera.location=center+Vector((math.sin(yaw),0,math.cos(yaw)))*span*3
    aim(camera,center);path=preview/(label+".png")
    scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
    if not path.is_file() or path.stat().st_size==0:raise ValueError("Missing preview: "+label)
    image=bpy.data.images.load(str(path),check_existing=False)
    try:
        pix=np.array(image.pixels[:],dtype=float).reshape(-1,4)
        visible=pix[:,3]>.5;coverage=float(np.mean(visible))
        if image.size[0]!=256 or image.size[1]!=256 or not np.isfinite(pix).all() or not .02<=coverage<=.90 or float(np.std(pix[visible,:3]))<.005:raise ValueError("Blank or invalid foreground: "+label)
    finally:bpy.data.images.remove(image)
    print("JIA_PREVIEW_OK "+label+" foreground="+str(round(coverage,4)),flush=True)
    return label
rendered=[render("neutral_front",0,{}),render("neutral_left15",-15,{}),render("neutral_right15",15,{})]
for name in sorted(expected):rendered.append(render(name,0,{name:1.}))
rendered.append(render("jaw_open_lips_closed",0,{"jawOpen":1.,"mouthClose":1.}))
report={"status":"UNQUALIFIED_ARTIST_REVIEW_REQUIRED","importedMorphs":len(expected),"renderCount":len(rendered),"dimensions":[256,256],"angles":[-15,0,15],"visualReview":False,"renderSettings":settings,"baselineDegenerateTriangles":int(np.count_nonzero(~good)),"geometryIndicators":audit,"speechHullMinProjectedAreaRatio":speech_min,"continuousGuardPassed":True,"importedLipGap":imported_gap,"visualReview":False}
(preview/"report.json").write_text(json.dumps(report,allow_nan=False))
print("JIA_DRAFT_REVIEW "+json.dumps(report,allow_nan=False))
