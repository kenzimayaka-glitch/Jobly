"""Private common-skeleton assembly using the actual two validated draft GLBs.
Provisional shoulder-based placement only, not a calibrated neck or complete head.
No legacy face, artificial PBR, release approval, or published artifact.
"""
import bpy,sys,pathlib,json,math
import numpy as np
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-body-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Expected one body rig")
rig=rigs[0]
BODY_NAMES=("LAB_Torso","LAB_Shirt","LAB_ArmL_Upper","LAB_ArmL_Fore","LAB_ArmR_Upper","LAB_ArmR_Fore","LAB_HandL","LAB_HandR")
FACE_NAME="JIA_ASSEMBLY_FACE_DRAFT"
def bound_to(o,r):
    return o.type=="MESH" and any(m.type=="ARMATURE" and m.object==r for m in o.modifiers)
def inventory(r,names):
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    by_name={o.name:o for o in meshes}
    missing=[n for n in names if n not in by_name or not bound_to(by_name[n],r)]
    unexpected=[o.name for o in meshes if bound_to(o,r) and o.name not in names]
    if missing or unexpected:raise ValueError("Skinned inventory mismatch: "+json.dumps({"missing":missing,"unexpected":unexpected}))
    # glTF import can create non-skinned Blender display helpers. Do not count
    # them as body geometry, and never select them for the next export.
    print("JIA_ASSEMBLY_INVENTORY "+json.dumps({"expected":len(names),"skinned":len(names),"unboundMeshCount":sum(not bound_to(o,r) for o in meshes)}),flush=True)
    return [by_name[n] for n in names]
body=inventory(rig,BODY_NAMES)
def positions(o,key=None):
    points=key.data if key is not None else o.data.vertices
    return np.array([tuple(o.matrix_world@v.co) for v in points])
left=rig.matrix_world@rig.data.bones["JIA_SHOULDER_L"].head_local
right=rig.matrix_world@rig.data.bones["JIA_SHOULDER_R"].head_local
width=(left-right).length
if width<=1e-6:raise ValueError("Degenerate shoulders")
# The legacy torso extended above the shoulders by about a head and
# displaced the reconstructed chin. Fit the two cloth shells before skinning.
shoulder_z=(left.z+right.z)/2
top_z=shoulder_z+width*.105
for cloth in body[:2]:
    vv=positions(cloth);lo=vv[:,2].min();hi=vv[:,2].max()
    low_z=shoulder_z-1.31*width
    before=(hi-shoulder_z)/width
    inv=cloth.matrix_world.inverted()
    for v,p in zip(cloth.data.vertices,vv):
        q=(p[2]-lo)/(hi-lo)
        if cloth.name=="LAB_Torso":
            # Round chest proportions with coverage approaching the sleeves.
            p[0]*=1.-.14*max(0,1.-q*1.6)
        p[2]=low_z+q*(top_z-low_z)
        v.co=inv@Vector(p)
    cloth.data.update()
    print("JU_COLLAR",cloth.name,round(before,4),round((positions(cloth)[:,2].max()-shoulder_z)/width,4))
bpy.context.view_layer.update()
old=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-draft-unqualified.glb"))
new=[o for o in bpy.context.scene.objects if o not in old]
heads=[o for o in new if o.type=="MESH" and o.data.shape_keys]
if len(heads)!=1:raise ValueError("Expected actual reconstructed face")
face=heads[0];keys=face.data.shape_keys.key_blocks;names=[k.name for k in list(keys)[1:]]
if len(names)!=13:raise ValueError("Morph count")
base=positions(face,keys[0]);original={n:positions(face,keys[n])-base for n in names}
span=float(np.ptp(base[:,0]))
if span<=1e-6:raise ValueError("Degenerate face width")
# Uniform scale and rigid rotation only; proportion is an explicit lab guess.
scale=width*.40/span
chin=Vector((float((base[:,0].min()+base[:,0].max())/2),float(base[:,1].min()),float(np.median(base[:,2]))))
target=(left+right)*.5+Vector((0,0,width*.12))
rotation=Matrix.Rotation(math.pi/2,4,"X")
transform=Matrix.Translation(target)@rotation@Matrix.Scale(scale,4)@Matrix.Translation(-chin)
# A distance-to-torso objective alone placed the mouth inside the shirt.
# Preserve rigid facial shape but fit the chin to the actual collar envelope.
# Body-only visibility is a placement constraint; the full runtime gate also
# tests the hair, glasses and neck. Never hide or delete the wardrobe.
from mathutils.bvhtree import BVHTree
torso=positions(body[0]);shirt=positions(body[1]);collar_cloud=np.concatenate([torso,shirt])
placed=np.array([tuple(transform@Vector(x)) for x in base])
bottom=placed[placed[:,2]<=np.quantile(placed[:,2],.10)]
def distance(points):
    return float(np.median([np.linalg.norm(torso-x,axis=1).min() for x in points])/width)
initial_distance=distance(bottom)
trees=[BVHTree.FromPolygons([Vector(v) for v in positions(o)],[tuple(p.vertices) for p in o.data.polygons]) for o in body]
# Use moving mouth triangles, exactly as in the downstream runtime recipe.
face.data.calc_loop_triangles()
tris=np.array([tuple(t.vertices) for t in face.data.loop_triangles],dtype=int)
opened=placed+original["jawOpen"]@np.array(transform.to_3x3()).T
delta=np.linalg.norm(opened-placed,axis=1);moving=delta[tris].mean(axis=1)
ids=np.argsort(moving)[-min(80,len(tris)):]
samples=tris[ids[moving[ids]>width*1e-5]]
if len(samples)<5:raise ValueError("Insufficient mobile face geometry")
samples_by_state=[x[samples].mean(axis=1) for x in (placed,opened)]
def clear_count(points,offset,angle):
    direction=Vector((-math.sin(angle),math.cos(angle),0))
    count=0
    for xyz in points:
        pt=Vector(xyz)+offset
        origin=pt-direction*width*8
        # Any body intersection in front of the facial sample is an occlusion.
        if all(tree.ray_cast(origin,direction,width*8-width*.002)[0] is None for tree in trees):count+=1
    return count
def score(offset):
    return min(clear_count(points,offset,math.radians(a)) for points in samples_by_state for a in (-15,0,15))
baseline_clear=score(Vector((0,0,0)))
# Set a positive clearance from the highest torso/wardrobe point, not a
# percentile which could leave a collar covering the jaw.
top=float(collar_cloud[:,2].max())
lift=max(0.,top+width*.07-float(bottom[:,2].min()))
if lift>width*1.5:raise ValueError("Collar geometry is incompatible with plausible head placement")
candidates=[]
for extra in (0.,.05,.10,.15):
    for dy in (0.,-.05,.05,-.10,.10):
        offset=Vector((0,dy*width,lift+extra*width))
        count=score(offset)
        candidates.append((count,offset.length,offset))
clear,_,shift=max(candidates,key=lambda v:(v[0],-v[1]))
if clear<len(samples):raise ValueError("Body still obscures face in placement trial")
transform=Matrix.Translation(shift)@transform;target+=shift
placement={"baselineMedianDistance":initial_distance,"selectedMedianDistance":distance(bottom+np.array(shift)),"translationOverShoulderWidth":shift.length/width,"minimumClearSamplesBefore":baseline_clear,"minimumClearSamplesAfter":clear,"sampleCount":len(samples),"collarClearanceQualified":True,"anatomicalSeamQualified":False}
world=face.matrix_world.copy()
face.parent=None
for mod in list(face.modifiers):face.modifiers.remove(mod)
face.vertex_groups.clear()
face.data.transform(transform@world,shape_keys=True)
face.matrix_world=Matrix.Identity(4)
for o in new:
    if o!=face:bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.object.select_all(action="DESELECT");rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode="EDIT")
bone=rig.data.edit_bones.new("JIA_HEAD");inv=rig.matrix_world.inverted()
bone.head=inv@target;bone.tail=inv@(target+Vector((0,0,width*.25)));bone.parent=rig.data.edit_bones["JIA_LAB_ROOT"]
bpy.ops.object.mode_set(mode="OBJECT")
face.name=FACE_NAME;face.parent=rig;face.matrix_parent_inverse=rig.matrix_world.inverted();face.matrix_world=Matrix.Identity(4)
group=face.vertex_groups.new(name="JIA_HEAD");group.add(list(range(len(face.data.vertices))),1.,"REPLACE")
mod=face.modifiers.new("AssemblyHeadSkin","ARMATURE");mod.object=rig
bpy.context.view_layer.update()
expected=np.array([tuple(transform@Vector(p)) for p in base])
actual=positions(face,keys[0])
if not np.allclose(expected,actual,atol=1e-5):raise ValueError("Face placement changed")
linear=np.array(transform.to_3x3())
for n in names:
    if not np.allclose(positions(face,keys[n])-actual,original[n]@linear.T,atol=1e-5):raise ValueError("Face morph altered "+n)
deltas={n:positions(face,keys[n])-actual for n in names}
# Private alignment for subsequent look-development; no facial coordinates logged.
(out/"face-alignment-private.json").write_text(json.dumps({"transform":[list(row) for row in transform]},allow_nan=False))
bpy.ops.object.select_all(action="DESELECT")
for o in [rig,face,*body]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/"jia-assembly-lab.glb"),export_format="GLB",use_selection=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-assembly-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Assembly export armature incomplete")
rig=rigs[0];meshes=inventory(rig,(*BODY_NAMES,FACE_NAME));face=meshes[-1]
if not face.data.shape_keys:raise ValueError("Exported face has no morphs")
keys=face.data.shape_keys.key_blocks
if len(rig.data.bones)!=8 or not all(any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers) for o in meshes):raise ValueError("Shared skin lost")
imported=positions(face,keys[0]);indices=[]
for point in imported:
    dist=np.linalg.norm(actual-point,axis=1);i=int(dist.argmin())
    if dist[i]>1e-5:raise ValueError("Exported face moved")
    indices.append(i)
if not set(names).issubset(keys.keys()):raise ValueError("Missing face morph")
for n in names:
    if not np.allclose(positions(face,keys[n])-imported,deltas[n][indices],atol=1e-5):raise ValueError("Morph roundtrip "+n)
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
# Preserve the actual material and UV inputs on the assembled model.
appearance={}
for o in meshes:
    material_count=len([m for m in o.data.materials if m])
    if material_count<1 or not o.data.uv_layers:raise ValueError("Assembly appearance lost "+o.name)
    appearance[o.name]={"materials":material_count,"uv":True}
before=evaluated(face)
body_before={o.name:evaluated(o) for o in meshes[:-1]}
# Head-to-torso proximity is only a scale-normalized placement diagnostic,
# not a fabricated neck mesh or claim of an anatomically closed seam.
torso=body_before["LAB_Torso"];face_bottom=before[before[:,2]<=np.quantile(before[:,2],.10)]
near=np.array([np.linalg.norm(torso-x,axis=1).min() for x in face_bottom])/width
neck_diagnostic={"lowerFaceSamples":len(near),"medianNearestTorsoDistanceOverShoulderWidth":float(np.median(near)),"maxNearestTorsoDistanceOverShoulderWidth":float(near.max())}
for side in ("L","R"):
    b=rig.pose.bones["JIA_SHOULDER_"+side];b.rotation_mode="XYZ";b.rotation_euler.x=.3;bpy.context.view_layer.update()
    if not np.allclose(evaluated(face),before,atol=1e-6,rtol=0):raise ValueError("Arm motion altered face")
    b.rotation_euler.x=0.;bpy.context.view_layer.update()
b=rig.pose.bones["JIA_HEAD"];b.rotation_mode="XYZ";b.rotation_euler.x=.1;bpy.context.view_layer.update()
if np.max(np.linalg.norm(evaluated(face)-before,axis=1))<=1e-6:raise ValueError("Head skin inactive")
if any(not np.allclose(evaluated(o),body_before[o.name],atol=1e-6,rtol=0) for o in meshes[:-1]):raise ValueError("Head motion altered body")
print("JIA_ASSEMBLY_LAB "+json.dumps({"meshes":9,"joints":8,"faceMorphs":len(names),"sameSkeleton":True,"faceSimilarityTransformVerified":True,"morphRoundtrip":True,"armFaceIsolation":True,"headMoves":True,"headBodyIsolation":True,"neckDiagnostic":neck_diagnostic,"placementTrial":placement,"appearanceInputs":appearance,"neckSeamQualified":False,"subjectProportionsQualified":False,"visualReview":False,"releaseReady":False}))
