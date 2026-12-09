"""Private upper-body rig laboratory using exact existing legacy components.
Not a release candidate: the source has inconsistent frames, no finger rig,
and flat materials. Do not attach the old face or export to public/.
"""
import bpy,sys,pathlib,json,hashlib,math
import numpy as np
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private directory required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
src=root/"public/jia/source/JIA_02_Character3D_Base.glb"
raw=src.read_bytes()
if hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()!="3cc0c76e00faa9526ce751ba26e134b41bdfe2ca":raise ValueError("Legacy source changed")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
objects={o.name:o for o in bpy.context.scene.objects if o.type=="MESH"}
required=("Torso","Shirt","ArmL_Upper","ArmL_Fore","ArmR_Upper","ArmR_Fore","HandL","HandR")
if not all(n in objects for n in required):raise ValueError("Missing legacy components")
# Freeze world-space vertices; source is Z-up inside glTF. Blender's importer
# converts glTF coordinates to (x,-z,y); undo that conversion for this lab.
def coords(o):
    return np.array([tuple(o.matrix_world@v.co) for v in o.data.vertices])
def rawcoords(o):
    a=coords(o)
    return np.column_stack((a[:,0],a[:,2],-a[:,1]))
def endpoints(a):
    center=a.mean(axis=0);_,_,vt=np.linalg.svd(a-center,full_matrices=False)
    direction=vt[0];projection=(a-center)@direction
    return [center+direction*projection.min(),center+direction*projection.max()]
pieces={}
for n in required:
    o=objects[n];a=rawcoords(o)
    if not np.isfinite(a).all() or len(a)<3:raise ValueError("Invalid component "+n)
    pieces[n]=(a,[tuple(p.vertices) for p in o.data.polygons])
# Inventory all actual mesh components before removing legacy face and extras.
inventory={k:sum(1 for n in objects if n.startswith(prefix)) for k,prefix in [("hairCap","HairCap"),("braids","Braid_"),("glasses","Glasses"),("eyes","Eye"),("hands","Hand"),("arms","Arm")]}
for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
# Separate lab skeleton, source segments placed by endpoint matching only.
# No claim of subject-calibrated proportions. Use raw legacy Z-up positions.
arm=bpy.data.armatures.new("JIA_LAB_BODY");rig=bpy.data.objects.new("JIA_LAB_BODY",arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
rootbone=arm.edit_bones.new("JIA_LAB_ROOT");rootbone.head=(0,0,1);rootbone.tail=(0,0,2)
assignment={"Torso":"JIA_LAB_ROOT","Shirt":"JIA_LAB_ROOT"}
for side in ("L","R"):
    upper="Arm"+side+"_Upper";fore="Arm"+side+"_Fore";hand="Hand"+side
    a,b=sorted(endpoints(pieces[upper][0]),key=lambda x:-x[2])
    ends=endpoints(pieces[fore][0]);near=min(ends,key=lambda x:np.linalg.norm(x-b));far=max(ends,key=lambda x:np.linalg.norm(x-b))
    delta=b-near;fa,ff=pieces[fore];pieces[fore]=(fa+delta,ff);wrist=far+delta
    ha,hf=pieces[hand];he=min(endpoints(ha),key=lambda x:np.linalg.norm(x-wrist));pieces[hand]=(ha+wrist-he,hf)
    shoulder=arm.edit_bones.new("JIA_SHOULDER_"+side);shoulder.head=a;shoulder.tail=b;shoulder.parent=rootbone
    elbow=arm.edit_bones.new("JIA_ELBOW_"+side);elbow.head=b;elbow.tail=wrist;elbow.parent=shoulder;elbow.use_connect=True
    handbone=arm.edit_bones.new("JIA_LAB_HAND_"+side);handbone.head=wrist;handbone.tail=wrist+(wrist-b)*.25;handbone.parent=elbow;handbone.use_connect=True
    assignment.update({upper:shoulder.name,fore:elbow.name,hand:handbone.name})
bpy.ops.object.mode_set(mode="OBJECT")
parts={}
for n,(v,f) in pieces.items():
    mesh=bpy.data.meshes.new("LAB_"+n);mesh.from_pydata(v.tolist(),[],f);mesh.update()
    o=bpy.data.objects.new("LAB_"+n,mesh);bpy.context.collection.objects.link(o);o.parent=rig
    group=o.vertex_groups.new(name=assignment[n]);group.add(list(range(len(v))),1.,"REPLACE")
    mod=o.modifiers.new("LabSkin","ARMATURE");mod.object=rig;parts[n]=o
def evaluated(o):
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg)
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
before={n:evaluated(o) for n,o in parts.items()}
motions={}
for side in ("L","R"):
    bone=rig.pose.bones["JIA_ELBOW_"+side];bone.rotation_mode="XYZ";bone.rotation_euler.x=math.radians(30)
    bpy.context.view_layer.update()
    hand="Hand"+side;opposite="Hand"+("R" if side=="L" else "L")
    change=float(np.max(np.linalg.norm(evaluated(parts[hand])-before[hand],axis=1)))
    drift=float(np.max(np.linalg.norm(evaluated(parts[opposite])-before[opposite],axis=1)))
    if not change>1e-3 or drift>1e-6:raise ValueError("Rig isolation failure "+side)
    motions[side]={"handMoves":True,"oppositeHandFixed":True}
    bone.rotation_euler.x=0.;bpy.context.view_layer.update()
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in parts.values():o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/"jia-body-lab.glb"),export_format="GLB",use_selection=True)
# Independent round trip on the actual serialized GLB, not the pre-export rig.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-body-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Unexpected reimport armature count")
rig=rigs[0]
if len(rig.data.bones)!=7:raise ValueError("Missing exported joints")
parts={}
for n in required:
    o=bpy.data.objects.get("LAB_"+n)
    if o is None or o.type!="MESH":raise ValueError("Missing exported mesh "+n)
    if not any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers):raise ValueError("Missing exported skin "+n)
    group=o.vertex_groups.get(assignment[n])
    if group is None or any(not any(w.group==group.index and w.weight>.99 for w in vertex.groups) for vertex in o.data.vertices):raise ValueError("Missing exported rigid weights "+n)
    parts[n]=o
before={n:evaluated(o) for n,o in parts.items()}
roundtrip={}
for side in ("L","R"):
    opposite="Hand"+("R" if side=="L" else "L")
    hand="Hand"+side
    for role in ("SHOULDER","ELBOW","LAB_HAND"):
        bone=rig.pose.bones["JIA_"+role+"_"+side]
        bone.rotation_mode="XYZ";bone.rotation_euler.x=math.radians(30)
        bpy.context.view_layer.update()
        change=float(np.max(np.linalg.norm(evaluated(parts[hand])-before[hand],axis=1)))
        drift=float(np.max(np.linalg.norm(evaluated(parts[opposite])-before[opposite],axis=1)))
        if not np.isfinite([change,drift]).all() or change<=1e-3 or drift>1e-6:raise ValueError("Exported rig isolation failure "+role+side)
        roundtrip[role+"_"+side]={"handMoves":True,"oppositeHandFixed":True}
        bone.rotation_euler.x=0.;bpy.context.view_layer.update()
report={"roundtripSkinVerified":True,"roundtripMotion":roundtrip,"status":"UNQUALIFIED_LEGACY_BODY_LAB","sourceParts":len(parts),"jointCount":len(rig.data.bones),"inventory":inventory,"motionIsolation":motions,"faceSubstitution":False,"fingerRig":False,"appearanceQualified":False,"visualReview":False,"releaseReady":False}
print("JIA_BODY_LAB "+json.dumps(report,allow_nan=False))
