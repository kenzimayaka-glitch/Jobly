"""Private integration trial: retain verified assembly and fit actual exported finger rig.
Legacy hand becomes a provisional palm; neck is a weighted geometric bridge,
not a subject-calibrated anatomical surface. No public asset or release.
"""
import bpy,sys,pathlib,json,math
import numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-assembly-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Expected assembled body rig")
rig=rigs[0]
def bound(o,r):return o.type=="MESH" and any(m.type=="ARMATURE" and m.object==r for m in o.modifiers)
body=[o for o in bpy.context.scene.objects if bound(o,rig)]
if len(body)!=9 or len(rig.data.bones)!=8:raise ValueError("Assembly baseline missing")
face=next(o for o in body if o.data.shape_keys)
def positions(o,key=None):
    return np.array([tuple(o.matrix_world@v.co) for v in (key.data if key is not None else o.data.vertices)])
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
base_face=positions(face,face.data.shape_keys.key_blocks[0])
morphs={k.name:positions(face,k)-base_face for k in list(face.data.shape_keys.key_blocks)[1:]}
old=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-finger-lab.glb"))
new=[o for o in bpy.context.scene.objects if o not in old]
frigs=[o for o in new if o.type=="ARMATURE"]
if len(frigs)!=1:raise ValueError("Missing finger source rig")
fr=frigs[0];digits=[o for o in new if bound(o,fr)]
if len(digits)!=10 or len(fr.data.bones)!=32:raise ValueError("Missing qualified finger chains")
# Match wrist-to-palm axis to actual legacy wrist and distal palm. Labels
# are provisional and not anatomical side certification.
transforms={};new_names={};bone_specs=[];fit_report={}
fit=json.loads((out/"hand-fit-private.json").read_text())
digit_names=("THUMB","INDEX","MIDDLE","RING","PINKY")
for label,side in (("Left","L"),("Right","R")):
    palm=bpy.data.objects["LAB_Hand"+side]
    wrist_bone=rig.data.bones["JIA_LAB_HAND_"+side]
    wrist=rig.matrix_world@wrist_bone.head_local
    pv=positions(palm);center=Vector(pv.mean(axis=0));axis=center-wrist
    if axis.length<=1e-6:raise ValueError("Degenerate palm axis")
    axis.normalize()
    lateral=axis.cross(Vector((0,0,1)))
    if lateral.length<1e-5:lateral=axis.cross(Vector((0,1,0)))
    lateral.normalize()
    axial=(pv-np.array(wrist))@np.array(axis)
    transverse=(pv-np.array(center))@np.array(lateral)
    extent=float(np.ptp(axial));half=float(np.ptp(transverse))*.5
    if min(extent,half)<=1e-6:raise ValueError("Degenerate palm dimensions")
    # Use the real joint-head separations, never importer-generated bone tails
    # as a scale reference. Each finger root is fitted to the actual palm surface.
    ratios=np.asarray(fit[label],dtype=float).reshape(5,4)
    for i,digit in enumerate(digit_names):
        src_bones=[fr.data.bones["LAB_"+label+"_"+digit+"_"+str(j)] for j in range(3)]
        heads=[fr.matrix_world@b.head_local for b in src_bones]
        source_dir=heads[1]-heads[0]
        source_length=(heads[1]-heads[0]).length+(heads[2]-heads[1]).length
        if source_length<=1e-6:raise ValueError("Degenerate source finger chain")
        # Midpoint of the measured palm length is a provisional anthropometric
        # scale. Use actual palm extent, not world-space face width.
        scale=extent*.72*float(ratios[i,1]+ratios[i,2])/source_length
        spread=(-1 if side=="L" else 1)*(-.9 if i==0 else (i-2.5)*.24)
        direction=(axis*(.50 if i==0 else 1)+lateral*spread).normalized()
        target_offset=(-.88 if i==0 else (i-2.5)*.48)*half*(-1 if side=="L" else 1)
        target_axial=float(np.quantile(axial,.57 if i==0 else .91))
        ideal=np.array(wrist)+np.array(axis)*target_axial+np.array(lateral)*target_offset
        # Snap root to actual surface vertex, then slightly inset into the palm.
        # This produces contact/overlap, not a claim of welded skin.
        contact=pv[int(np.argmin(np.linalg.norm(pv-ideal,axis=1)))]
        obj=bpy.data.objects[label+"_"+digit]
        sv=positions(obj);dist=np.linalg.norm(sv-np.array(heads[0]),axis=1)
        ring=sv[np.argsort(dist)[:8]]
        ring_radius=float(np.median(np.linalg.norm(ring-np.array(heads[0]),axis=1)))*scale
        inset=min(ring_radius*.65,extent*.04)
        root_target=Vector(contact)-direction*inset
        rotation=source_dir.normalized().rotation_difference(direction).to_matrix().to_4x4()
        trans=Matrix.Translation(root_target)@rotation@Matrix.Scale(scale,4)@Matrix.Translation(-heads[0])
        transforms[label+"_"+digit]=trans
        names=[]
        for j,b in enumerate(src_bones):
            name="JIA_INDEX_"+side if digit=="INDEX" and j==0 else b.name
            names.append(name);new_names[b.name]=name
            parent=wrist_bone.name if j==0 else names[j-1]
            # Real child head for first two ends; last end from source mesh axis
            # and fitted ratio rather than the glTF importer's decorative tail.
            tail=heads[j+1] if j<2 else heads[j]+source_dir.normalized()*((heads[2]-heads[1]).length*float(ratios[i,3]/ratios[i,2]))
            bone_specs.append((name,parent,trans@heads[j],trans@tail))
        fit_report[label+"_"+digit]={"rootToPalmOverPalmLength":float(np.min(np.linalg.norm(pv-np.array(root_target),axis=1))/extent),"scale":float(scale)}
        if fit_report[label+"_"+digit]["rootToPalmOverPalmLength"]>.05:raise ValueError("Detached finger root")
# glTF order is not a dependency contract: create bones first, then parents.
bpy.ops.object.select_all(action="DESELECT");rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.object.mode_set(mode="EDIT");inv=rig.matrix_world.inverted()
for name,parent,a,b in bone_specs:
    bone=rig.data.edit_bones.new(name);bone.head=inv@a;bone.tail=inv@b
for name,parent,a,b in bone_specs:rig.data.edit_bones[name].parent=rig.data.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")
for o in digits:
    label=o.name.split("_")[0];side="L" if label=="Left" else "R"
    world=o.matrix_world.copy();o.parent=None
    for mod in list(o.modifiers):o.modifiers.remove(mod)
    o.data.transform(transforms[o.name]@world);o.matrix_world=Matrix.Identity(4)
    for g in o.vertex_groups:
        if g.name in new_names:g.name=new_names[g.name]
    o.parent=rig;o.matrix_parent_inverse=rig.matrix_world.inverted();o.matrix_world=Matrix.Identity(4)
    mod=o.modifiers.new("IntegratedFingerSkin","ARMATURE");mod.object=rig
    # reuse actual palm material; no new texture claim
    o.data.materials.clear();o.data.materials.append(bpy.data.objects["LAB_Hand"+side].data.materials[0])
for o in new:
    if o not in digits:bpy.data.objects.remove(o,do_unlink=True)
# A bounded weighted bridge between actual torso and lower face samples.
# This is a connector proxy only; do not confuse it with closed skin.
torso=bpy.data.objects["LAB_Torso"];tv=positions(torso)
draft=json.loads((out/"draft.json").read_text())
transform=Matrix(json.loads((out/"face-alignment-private.json").read_text())["transform"])
# Canonical lower face contour, not an arbitrary cylinder top.
jaw_ids=(172,136,150,149,176,148,152,377,400,378,379,365,397)
jaw=np.array([tuple(transform@Vector(draft["vertices"][i])) for i in jaw_ids])
# Snap to the actual serialized neutral face (including quantization).
jaw=np.array([base_face[int(np.argmin(np.linalg.norm(base_face-x,axis=1)))] for x in jaw])
top=Vector(jaw.mean(axis=0))
dist=np.linalg.norm(tv-np.array(top),axis=1)
near=tv[np.argsort(dist)[:max(8,len(tv)//20)]]
bottom=Vector(near.mean(axis=0));axis=top-bottom
shoulder=(rig.matrix_world@rig.data.bones["JIA_SHOULDER_L"].head_local-rig.matrix_world@rig.data.bones["JIA_SHOULDER_R"].head_local).length
if axis.length<=1e-5 or shoulder<=1e-5:raise ValueError("Degenerate neck")
# The front arc matches the exact lower face contour; the back arc is an
# authored closure, not observed subject anatomy.
rear=[];a=jaw[-1];b=jaw[0]
for j in range(1,12):
    t=j/12;point=a*(1-t)+b*t;point[1]+=math.sin(math.pi*t)*shoulder*.12
    point[2]+=math.sin(math.pi*t)*shoulder*.055;rear.append(point)
upper=np.concatenate((jaw,np.asarray(rear)),axis=0);segments=len(upper);rings=7
lower=[]
for point in upper:
    target=np.array(bottom)+(point-np.array(top))*.55
    lower.append(tv[int(np.argmin(np.linalg.norm(tv-target,axis=1)))])
lower=np.array(lower)
# The torso may contain duplicate nearest samples. Keep the bottom ring
# nondegenerate using a narrow authored offset around the actual anchor.
for j in range(segments):
    angle=2*math.pi*j/segments
    lower[j]=np.array(bottom)+.60*(upper[j]-np.array(top))+np.array([0,0,0])
verts=[];faces=[]
for i in range(rings):
    t=i/(rings-1)
    for j in range(segments):verts.append(tuple(lower[j]*(1-t)+upper[j]*t))
for i in range(rings-1):
    for j in range(segments):
        k=(j+1)%segments;faces.append((i*segments+j,i*segments+k,(i+1)*segments+k,(i+1)*segments+j))
mesh=bpy.data.meshes.new("JIA_NECK_BRIDGE_LAB");mesh.from_pydata(verts,[],faces);mesh.update()
neck=bpy.data.objects.new("JIA_NECK_BRIDGE_LAB",mesh);bpy.context.collection.objects.link(neck);mesh.materials.append(torso.data.materials[0])
neck.parent=rig;neck.matrix_parent_inverse=rig.matrix_world.inverted();neck.matrix_world=Matrix.Identity(4)
a=neck.vertex_groups.new(name="JIA_LAB_ROOT");b=neck.vertex_groups.new(name="JIA_HEAD")
for i in range(rings):
    t=i/(rings-1);ids=list(range(i*segments,(i+1)*segments))
    if t<1:a.add(ids,1-t,"REPLACE")
    if t>0:b.add(ids,t,"REPLACE")
mod=neck.modifiers.new("NeckBridgeSkin","ARMATURE");mod.object=rig
all_parts=[*body,*digits,neck]
bpy.ops.object.select_all(action="DESELECT")
for o in [rig,*all_parts]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/"jia-integrated-lab.glb"),export_format="GLB",use_selection=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-integrated-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Integrated rig not unique")
rig=rigs[0];parts={o.name:o for o in bpy.context.scene.objects if bound(o,rig)}
if len(parts)!=20 or len(rig.data.bones)!=38:raise ValueError("Expected 20 skinned meshes and 38 bones")
for n,o in parts.items():
    if any(abs(sum(w.weight for w in v.groups)-1)>1e-5 for v in o.data.vertices):raise ValueError("Invalid weights "+n)
# Check contact after serialization, using actual evaluated surface vertices.
for label,side in (("Left","L"),("Right","R")):
    pv=positions(parts["LAB_Hand"+side]);span=float(np.linalg.norm(np.ptp(pv,axis=0)))
    for digit in digit_names:
        n=label+"_"+digit;vv=positions(parts[n]);bone=rig.data.bones["JIA_INDEX_"+side if digit=="INDEX" else "LAB_"+n+"_0"]
        anchor=np.array(rig.matrix_world@bone.head_local);ring=vv[np.argsort(np.linalg.norm(vv-anchor,axis=1))[:8]]
        gap=float(np.min(np.linalg.norm(ring[:,None,:]-pv[None,:,:],axis=2))/span)
        fit_report[n]["surfaceMinGapOverPalmSpan"]=gap
        if gap>.12:raise ValueError("Detached digit after GLB "+n)
face=parts["JIA_ASSEMBLY_FACE_DRAFT"];keys=face.data.shape_keys.key_blocks;v=positions(face,keys[0])
indices=[]
for point in v:
    d=np.linalg.norm(base_face-point,axis=1);i=int(d.argmin())
    if d[i]>1e-5:raise ValueError("Face altered")
    indices.append(i)
for n,d in morphs.items():
    if n not in keys or not np.allclose(positions(face,keys[n])-v,d[indices],atol=1e-5,rtol=0):raise ValueError("Morph changed "+n)
baseline={n:evaluated(o) for n,o in parts.items()}
neck_surface=baseline["JIA_NECK_BRIDGE_LAB"];jaw_gap=float(max(np.min(np.linalg.norm(neck_surface-x,axis=1)) for x in jaw))
if jaw_gap>1e-5:raise ValueError("Neutral jaw seam lost after GLB")
def changed(n):return float(np.max(np.linalg.norm(evaluated(parts[n])-baseline[n],axis=1)))
def pose(name,angle):
    b=rig.pose.bones[name];b.rotation_mode="XYZ";b.rotation_euler.x=angle;bpy.context.view_layer.update()
for label,side in (("Left","L"),("Right","R")):
    other="Right" if label=="Left" else "Left"
    pose("JIA_ELBOW_"+side,.3)
    if any(changed(n)<=1e-6 for n in parts if n.startswith(label+"_")):raise ValueError("Fingers fail to follow arm")
    if any(changed(n)>1e-6 for n in parts if n.startswith(other+"_")) or changed(face.name)>1e-6:raise ValueError("Arm leakage")
    pose("JIA_ELBOW_"+side,0)
    pose("JIA_INDEX_"+side,.4)
    if changed(label+"_INDEX")<=1e-6 or any(changed(n)>1e-6 for n in parts if n!=label+"_INDEX"):raise ValueError("Index isolation")
    pose("JIA_INDEX_"+side,0)
pose("JIA_HEAD",.12)
if changed("JIA_NECK_BRIDGE_LAB")<=1e-6 or changed(face.name)<=1e-6:raise ValueError("Neck proxy not moving")
if any(changed(n)>1e-6 for n in parts if n not in (face.name,"JIA_NECK_BRIDGE_LAB")):raise ValueError("Head leakage")
pose("JIA_HEAD",0)
# Actual private render of the combined asset, not just numerical checks.
# Frame the complete upper body with Z-up and frontal -Y.
scene=bpy.context.scene;configure_cpu_review(scene)
scene.world=bpy.data.worlds.new("IntegratedWorld");scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.25,.25,.25,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.6
cloud=np.concatenate(list(baseline.values()));lo=cloud.min(axis=0);hi=cloud.max(axis=0)
center=Vector((lo+hi)/2);span=float(max(hi-lo))
def aim(o,target):o.rotation_euler=(target-o.location).to_track_quat("-Z","Y").to_euler()
camera_data=bpy.data.cameras.new("IntegratedCamera");camera=bpy.data.objects.new("IntegratedCamera",camera_data);scene.collection.objects.link(camera);scene.camera=camera
camera_data.type="ORTHO";camera_data.ortho_scale=span*1.45
for name,direction,power in (("Key",(1,-2,2),100),("Fill",(-1,-1,1),55)):
    light=bpy.data.lights.new(name,"AREA");light.energy=power*span*span;light.size=span
    o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=center+Vector(direction)*span;aim(o,center)
render_count=0
for angle in (-15,0,15):
    yaw=math.radians(angle);camera.location=center+Vector((math.sin(yaw),-math.cos(yaw),0))*span*3;aim(camera,center)
    path=out/("integrated_"+str(angle)+".png");scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
    image=bpy.data.images.load(str(path),check_existing=False)
    try:
        pix=np.array(image.pixels[:]).reshape(-1,4);visible=pix[:,3]>.5
        if not np.isfinite(pix).all() or not .02<=visible.mean()<=.95 or np.std(pix[visible,:3])<.005:raise ValueError("Invalid integrated render")
    finally:bpy.data.images.remove(image)
    render_count+=1
print("JIA_INTEGRATED_LAB "+json.dumps({"meshes":len(parts),"bones":len(rig.data.bones),"fingerArmFollow":True,"indexIsolation":True,"neckProxyMotion":True,"neutralJawContact":True,"fingerContact":fit_report,"faceMorphsPreserved":len(morphs),"privateRenders":render_count,"anatomicalSideVerified":False,"skinSeamsQualified":False,"pbrQualified":False,"visualReview":False,"releaseReady":False}))
