"""Private authored finger rig using source-fitted segment lengths.
Separate experimental hands, not subject surface reconstruction or anatomical-side approval.
No replacement of the validated body asset, no public output.
"""
import bpy,sys,pathlib,json,math
import numpy as np
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
fit=json.loads((out/"hand-fit-private.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
arm=bpy.data.armatures.new("JIA_FINGER_LAB");rig=bpy.data.objects.new("JIA_FINGER_LAB",arm);bpy.context.collection.objects.link(rig)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode="EDIT")
specs={};digits=("THUMB","INDEX","MIDDLE","RING","PINKY")
for label,sign in (("Left",-1),("Right",1)):
    lengths=np.asarray(fit[label],dtype=float).reshape(5,4)
    if not np.isfinite(lengths).all() or np.any(lengths<=0):raise ValueError("Invalid segment fit")
    wrist=Vector((sign*1.5,0,0));rootbone=arm.edit_bones.new("LAB_PALM_"+label);rootbone.head=wrist;rootbone.tail=wrist+Vector((0,1,0))
    for i,digit in enumerate(digits):
        direction=Vector((sign*(-.72 if i==0 else (i-2)*.12),.69 if i==0 else 1,0)).normalized()
        palm_dir=Vector((sign*(-.72 if i==0 else (i-2)*.20),.65 if i==0 else 1,0)).normalized()
        point=wrist+palm_dir*float(lengths[i,0]);parent=rootbone
        chain=[]
        for j in range(3):
            end=point+direction*float(lengths[i,j+1]);name="LAB_"+label+"_"+digit+"_"+str(j)
            bone=arm.edit_bones.new(name);bone.head=point;bone.tail=end;bone.parent=parent;bone.use_connect=j>0
            chain.append((name,point.copy(),end.copy()));parent=bone;point=end
        specs[label+"_"+digit]=chain
bpy.ops.object.mode_set(mode="OBJECT")
def finger_mesh(name,chain):
    # Connected tube with weighted shared rings; stylized surface, not scanned skin.
    vertices=[];faces=[];rings=[]
    direction=(chain[0][2]-chain[0][1]).normalized()
    u=direction.cross(Vector((0,0,1))).normalized();w=direction.cross(u).normalized()
    radius=min(.075,min((b-a).length for _,a,b in chain)*.28)
    for j,(bone,a,b) in enumerate(chain):
        for t in ((0.,.5) if j<2 else (0.,.5,1.)):
            center=a+(b-a)*t;ring=[]
            for k in range(8):
                theta=2*math.pi*k/8;ring.append(len(vertices));vertices.append(tuple(center+radius*(1-.13*j)*(math.cos(theta)*u+math.sin(theta)*w)))
            rings.append((ring,j,t))
    for (a,_,_),(b,_,_) in zip(rings,rings[1:]):
        for k in range(8):faces.append((a[k],a[(k+1)%8],b[(k+1)%8],b[k]))
    faces.extend([tuple(reversed(rings[0][0])),tuple(rings[-1][0])])
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=rig
    groups=[o.vertex_groups.new(name=x[0]) for x in chain]
    for ring,j,t in rings:
        if j>0 and t==0:
            groups[j-1].add(ring,.5,"REPLACE");groups[j].add(ring,.5,"REPLACE")
        else:groups[j].add(ring,1.,"REPLACE")
    mod=o.modifiers.new("FingerSkin","ARMATURE");mod.object=rig
    return o
parts={n:finger_mesh(n,c) for n,c in specs.items()}
bpy.ops.object.select_all(action="DESELECT")
for o in [rig,*parts.values()]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/"jia-finger-lab.glb"),export_format="GLB",use_selection=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-finger-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Finger rig missing")
rig=rigs[0]
if len(rig.data.bones)!=32:raise ValueError("Expected 30 finger bones and 2 palm anchors")
parts={n:bpy.data.objects.get(n) for n in specs}
for n,o in parts.items():
    if o is None or not any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers):raise ValueError("Missing finger skin "+n)
    if any(abs(sum(w.weight for w in v.groups)-1)>1e-5 for v in o.data.vertices):raise ValueError("Invalid skin weights "+n)
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
base={n:evaluated(o) for n,o in parts.items()}
passed=0
for name,chain in specs.items():
    for bone_name,_,_ in chain:
        b=rig.pose.bones[bone_name];b.rotation_mode="XYZ";b.rotation_euler.x=.4;bpy.context.view_layer.update()
        if np.max(np.linalg.norm(evaluated(parts[name])-base[name],axis=1))<=1e-5:raise ValueError("Finger did not move "+bone_name)
        if any(not np.allclose(evaluated(o),base[n],atol=1e-6,rtol=0) for n,o in parts.items() if n!=name):raise ValueError("Adjacent finger drift "+bone_name)
        b.rotation_euler.x=0.;bpy.context.view_layer.update();passed+=1
# Pointing exercise: index stays extended; other digits bend independently.
for label in ("Left","Right"):
    for digit in ("MIDDLE","RING","PINKY"):
        for j in range(3):
            b=rig.pose.bones["LAB_"+label+"_"+digit+"_"+str(j)];b.rotation_mode="XYZ";b.rotation_euler.x=.45
    bpy.context.view_layer.update()
    if not np.allclose(evaluated(parts[label+"_INDEX"]),base[label+"_INDEX"],atol=1e-6,rtol=0):raise ValueError("Pointing index drift")
    for digit in ("MIDDLE","RING","PINKY"):
        for j in range(3):rig.pose.bones["LAB_"+label+"_"+digit+"_"+str(j)].rotation_euler.x=0.
    bpy.context.view_layer.update()
print("JIA_FINGER_LAB "+json.dumps({"fingerMeshes":len(parts),"joints":len(rig.data.bones),"isolatedJointChecks":passed,"indexIsolation":True,"sourceFittedLengths":True,"anatomicalSideVerified":False,"surfaceQualified":False,"bodyIntegrated":False,"visualReview":False,"releaseReady":False}))
