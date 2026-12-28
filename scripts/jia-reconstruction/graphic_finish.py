"""Private graphic finishing candidate from the validated integrated GLB.
Reuse exact legacy hair/accessories, not the legacy face. Authored look-dev
materials and provisional fit are NOT measured PBR or visual approval.
"""
import bpy,sys,pathlib,json,math,hashlib,struct
import numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private workspace required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-integrated-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Missing integrated rig")
rig=rigs[0]
def bound(o,r):return o.type=="MESH" and any(m.type=="ARMATURE" and m.object==r for m in o.modifiers)
parts=[o for o in bpy.context.scene.objects if bound(o,rig)]
if len(parts)!=20 or len(rig.data.bones)!=38:raise ValueError("Integrated baseline incomplete")
face=next(o for o in parts if o.data.shape_keys)
def positions(o,key=None):
    return np.array([tuple(o.matrix_world@v.co) for v in (key.data if key is not None else o.data.vertices)])
keys=face.data.shape_keys.key_blocks;base=positions(face,keys[0])
morphs={k.name:positions(face,k)-base for k in list(keys)[1:]}
if len(morphs)!=13:raise ValueError("Face morph count")
width=float(np.ptp(base[:,0]));height=float(np.ptp(base[:,2]))
if min(width,height)<=1e-6:raise ValueError("Invalid face bounds")
look=json.loads((out/"lookdev-private.json").read_text());skin=look["skinLinear"]
if len(skin)!=3 or not all(math.isfinite(x) and 0<=x<=1 for x in skin):raise ValueError("Invalid skin palette")
def principled(mat):
    mat.use_nodes=True
    return next(n for n in mat.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
# Keep original base-color atlas and facial geometry. Add authored normal and roughness inputs.
fm=face.data.materials[0];bsdf=principled(fm);nodes=fm.node_tree.nodes;links=fm.node_tree.links
if not bsdf.inputs["Base Color"].is_linked:raise ValueError("Observed facial texture lost")
source_image=bsdf.inputs["Base Color"].links[0].from_node.image
if source_image is None:raise ValueError("Missing source atlas")
def pixels(im):
    a=np.empty(len(im.pixels),np.float32);im.pixels.foreach_get(a);return a
source_pixels=pixels(source_image)
source_size=tuple(source_image.size)
def texture(name,path):
    node=nodes.new("ShaderNodeTexImage");node.label=name
    node.image=bpy.data.images.load(str(out/path));node.image.colorspace_settings.name="Non-Color";node.image.pack()
    return node
normal=texture("Authored photo microcontrast","face-authored-normal.png")
normal_node=nodes.new("ShaderNodeNormalMap");normal_node.inputs["Strength"].default_value=1.
links.new(normal.outputs["Color"],normal_node.inputs["Color"]);links.new(normal_node.outputs["Normal"],bsdf.inputs["Normal"])
rough=texture("Authored skin roughness","face-authored-roughness.png");links.new(rough.outputs["Color"],bsdf.inputs["Roughness"])
bsdf.inputs["Metallic"].default_value=0.
skinmat=bpy.data.materials.new("JIA_LAB_SKIN_MATCHED");sb=principled(skinmat);sb.inputs["Base Color"].default_value=(*skin,1);sb.inputs["Roughness"].default_value=.62;sb.inputs["Metallic"].default_value=0
for o in parts:
    if o==face or o.name=="LAB_Shirt":continue
    # Uniform palette derived from observed cheek pixels, not scanned body texture.
    o.data.materials.clear();o.data.materials.append(skinmat)
    for poly in o.data.polygons:poly.use_smooth=True
# Restore only exact legacy hair and accessories. Hash pin is the body-lab source.
src=root/"public/jia/source/JIA_02_Character3D_Base.glb";raw=src.read_bytes()
if hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()!="3cc0c76e00faa9526ce751ba26e134b41bdfe2ca":raise ValueError("Legacy source changed")
old=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(src))
new=[o for o in bpy.context.scene.objects if o not in old]
source={o.name:o for o in new if o.type=="MESH"}
hair=[o for n,o in source.items() if n.startswith(("HairCap","Braid_"))]
glasses=[o for n,o in source.items() if n.startswith("Glasses")]
cap=[o for n,o in source.items() if n.startswith("HairCap")]
if len(hair)!=109 or len(glasses)!=4 or len(cap)!=1:raise ValueError("Legacy appearance inventory changed")
def rawcoords(o):
    a=positions(o);return np.column_stack((a[:,0],a[:,2],-a[:,1]))
capv=rawcoords(cap[0]);capwidth=float(np.ptp(capv[:,0]))
if capwidth<=1e-6:raise ValueError("Invalid hair cap width")
headscale=width*1.10/capwidth
center=capv.mean(axis=0)
target=np.array([(base[:,0].min()+base[:,0].max())/2,np.median(base[:,1])+.12*width,base[:,2].max()+.10*height-(capv[:,2].max()-center[2])*headscale])
# Place eyewear independently on the observed eye line, never modify facial geometry.
draft=json.loads((out/"draft.json").read_text());transform=Matrix(json.loads((out/"face-alignment-private.json").read_text())["transform"])
eyes=np.array([tuple(transform@Vector(draft["vertices"][i])) for i in (33,133,362,263)])
eyecenter=eyes.mean(axis=0);eyewidth=float(np.ptp(eyes[:,0]))
gv=np.concatenate([rawcoords(o) for o in glasses]);gwidth=float(np.ptp(gv[:,0]))
if min(eyewidth,gwidth)<=1e-6:raise ValueError("Invalid eyewear reference")
gscale=eyewidth*1.18/gwidth;gcenter=(gv.min(axis=0)+gv.max(axis=0))/2
gtarget=eyecenter.copy();gtarget[1]-=.04*width
# The legacy cap, locks, ends and eyewear have distinct local origins.
# Rebase every source component before joining. Preserve every original vertex.
def local_fit(o,origin,scale_to):
    a=rawcoords(o)
    return (a-(a.max(0)+a.min(0))/2)*np.asarray(scale_to)/np.maximum(np.ptp(a,axis=0),1e-7)+origin
def fitted(o,center,target,scale,mirror):
    n=o.name
    if n.startswith("Glasses"):
        if not n.startswith("GlassesBridge"):
            side=1 if mirror else -1
            mid=gtarget+np.array([side*.278*eyewidth,-.060*width,0])
            return local_fit(o,mid,[.485*eyewidth,.023*width,.421*eyewidth])
        if n=="GlassesBridge":
            return local_fit(o,gtarget+np.array([0,-.06*width,0]),[.092*eyewidth,.023*width,.028*width])
        side=1 if n.endswith("_a") else -1
        return local_fit(o,gtarget+np.array([side*.046*eyewidth,-.06*width,0]),[.025*width,.029*width,.029*width])
    if n.startswith('HairCap'):
        # Fit behind the reconstructed brow and ears. Do not alter facial landmarks.
        return local_fit(o,np.array([target[0],target[1]+.10*width,base[:,2].max()-.13*height]),[1.085*width,.74*width,.493*height])
    fields=n.split("_");side=int(fields[1]);lock=int(fields[2]);segment=int(fields[3])
    angle=(lock-4)*.221
    top=base[:,2].max()+.055*height
    length=(1.08+.055*math.cos(lock*2)+(.09 if side<0 else 0))*height
    def along(t):
        return np.array([target[0]+side*width*(.18+.408*math.sin(min(1,t*3)*math.pi/2)+.045*math.sin(t*9+lock*.45)-.088*abs(angle)),
             target[1]+width*(.397*math.sin(angle)+.043*math.cos(9*t+lock)),
             top-length*t])
    lo,hi=(0,.609) if segment==0 else (.609,1)
    if len(fields)==5:
        # End pieces in the original GLB are origin-local, not absolute positions.
        return local_fit(o,along(lo if fields[4]=='a' else hi),[.118*width,.132*width,.122*width])
    a=rawcoords(o)
    u=(a[:,2].max()-a[:,2])/np.ptp(a[:,2])
    rings=np.where(u<.5,0,1)
    for r in [0,1]:
        mask=rings==r
        xy=a[mask,:2];a[mask,:2]=(xy-xy.mean(0))*.116*width/max(np.ptp(xy,axis=0))
    a[:,2]=0.
    return a+np.array([along(lo+(hi-lo)*t) for t in u])
def component_group(objects,name,center,target,scale):
    copies=[]
    rim=next((item for item in glasses if not item.name.startswith("GlassesBridge")),None)
    if rim is None:raise ValueError("Missing rim")
    for idx,source_obj in enumerate(objects+([rim] if name=="JIA_ACCESSORIES_DRAFT" else [])):
        coords=fitted(source_obj,center,target,scale,idx==len(objects))
        if not np.isfinite(coords).all():raise ValueError("Component placement")
        mesh=source_obj.data.copy()
        if mesh.shape_keys:raise ValueError("Unexpected legacy appearance morph")
        for vert,point in zip(mesh.vertices,coords):vert.co=Vector(point)
        mesh.update()
        obj=bpy.data.objects.new("FINISH_COMPONENT",mesh);bpy.context.collection.objects.link(obj);copies.append(obj)
    bpy.ops.object.select_all(action="DESELECT")
    for o in copies:o.select_set(True)
    bpy.context.view_layer.objects.active=copies[0]
    if len(copies)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=name;o.data.name=name
    o.parent=rig;o.matrix_parent_inverse=rig.matrix_world.inverted();o.matrix_world=Matrix.Identity(4)
    group=o.vertex_groups.new(name="JIA_HEAD");group.add(list(range(len(o.data.vertices))),1.,"REPLACE")
    mod=o.modifiers.new("AppearanceHeadSkin","ARMATURE");mod.object=rig
    return o
hair_obj=component_group(hair,"JIA_HAIR_DRAFT",center,target,headscale)
glass_obj=component_group(glasses,"JIA_ACCESSORIES_DRAFT",gcenter,gtarget,gscale)
for o in new:bpy.data.objects.remove(o,do_unlink=True)
parts.extend([hair_obj,glass_obj])
hair_ratio=np.ptp(positions(hair_obj),axis=0)/width
glass_ratio=np.ptp(positions(glass_obj),axis=0)/width
print("JU_ALIGNMENT",json.dumps(dict(hair=hair_ratio.tolist(),frames=glass_ratio.tolist(),rims=2)))
assert hair_ratio.max()<2.65 and glass_ratio[1]<.1 and glass_ratio[2]<.7
# Independent authored eyeball geometry, fitted to the actual eyelid landmark
# positions. No old face/eye mesh, no claim of iris color or gaze fidelity.
eye_materials=[]
for name,color,roughness in (("Sclera",(.80,.78,.73),.32),("Iris",(.055,.030,.018),.38),("Pupil",(.008,.008,.008),.23)):
    mat=bpy.data.materials.new("JIA_EYE_DRAFT_"+name);bs=principled(mat)
    bs.inputs["Base Color"].default_value=(*color,1);bs.inputs["Roughness"].default_value=roughness
    eye_materials.append(mat)
eye_names=[]
for label,corner_ids,lid_ids in (("LEFT",(362,263),(386,374)),("RIGHT",(33,133),(159,145))):
    corners=np.array([tuple(transform@Vector(draft["vertices"][i])) for i in corner_ids])
    lids=np.array([tuple(transform@Vector(draft["vertices"][i])) for i in lid_ids])
    mid=corners.mean(axis=0);eye_width=float(np.linalg.norm(corners[1]-corners[0]));eye_height=float(np.linalg.norm(lids[1]-lids[0]))
    if min(eye_width,eye_height)<=1e-6:raise ValueError("Degenerate eye landmarks")
    # Provisional spherical ocular volume, centered behind the eyelid plane.
    radius=eye_width*.53;center_eye=Vector(mid)+Vector((0,radius*.65,0))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=radius,location=center_eye)
    eye=bpy.context.object;name="JIA_EYE_"+label+"_DRAFT";eye.name=name;eye.data.name=name
    # Transform mesh to world positions before binding, without moving the head.
    eye.data.transform(eye.matrix_world);eye.matrix_world=Matrix.Identity(4)
    for mat in eye_materials:eye.data.materials.append(mat)
    for poly in eye.data.polygons:
        c=sum((eye.data.vertices[i].co for i in poly.vertices),Vector())/len(poly.vertices)
        d=(c-center_eye).normalized();front=-d.y
        poly.material_index=2 if front>.985 else 1 if front>.90 else 0
        poly.use_smooth=True
    eye.parent=rig;eye.matrix_parent_inverse=rig.matrix_world.inverted();eye.matrix_world=Matrix.Identity(4)
    g=eye.vertex_groups.new(name="JIA_HEAD");g.add(list(range(len(eye.data.vertices))),1.,"REPLACE")
    mod=eye.modifiers.new("OcularHeadSkin","ARMATURE");mod.object=rig
    parts.append(eye);eye_names.append(name)
# Quantify existing connector gaps before claiming skin seam closure.
# Separate skinned surfaces remain separate; this is a diagnostic, not welding.
def nearest_summary(a,b):
    d=np.array([np.linalg.norm(b-x,axis=1).min() for x in a])
    return {"medianOverFaceWidth":float(np.median(d)/width),"p90OverFaceWidth":float(np.quantile(d,.9)/width)}
seams={}
for label,side in (("Left","L"),("Right","R")):
    palm=positions(bpy.data.objects["LAB_Hand"+side])
    for digit in ("THUMB","INDEX","MIDDLE","RING","PINKY"):
        o=bpy.data.objects[label+"_"+digit];v=positions(o)
        bone=rig.data.bones["JIA_INDEX_"+side if digit=="INDEX" else "LAB_"+label+"_"+digit+"_0"]
        anchor=np.array(rig.matrix_world@bone.head_local)
        subset=v[np.argsort(np.linalg.norm(v-anchor,axis=1))[:8]]
        seams[label+"_"+digit]=nearest_summary(subset,palm)
neck=positions(bpy.data.objects["JIA_NECK_BRIDGE_LAB"])
bottom=base[base[:,2]<=np.quantile(base[:,2],.10)]
seams["neckFace"]=nearest_summary(bottom,neck)

bpy.context.view_layer.update()
# Smooth finish and UVs for newly authored neck/finger meshes, without changing topology.
uv_added=0
for o in parts:
    if o==face or o.data.uv_layers:continue
    if o in (hair_obj,glass_obj):continue # legacy flat materials; no texture claimed
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        bpy.ops.mesh.select_all(action="SELECT");bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.02)
    finally:bpy.ops.object.mode_set(mode="OBJECT")
    uv_added+=1
bpy.ops.object.select_all(action="DESELECT")
for o in [rig,*parts]:o.select_set(True)
bpy.context.view_layer.objects.active=rig
asset=out/"jia-graphic-finish-unqualified.glb"
bpy.ops.export_scene.gltf(filepath=str(asset),export_format="GLB",use_selection=True,export_texcoords=True)
# Inspect actual serialized PBR channels instead of relying on Blender node names.
raw=asset.read_bytes()
if raw[:4]!=b"glTF":raise ValueError("Invalid exported GLB")
size=struct.unpack_from("<I",raw,12)[0];doc=json.loads(raw[20:20+size])
face_nodes=[n for n in doc["nodes"] if n.get("name")=="JIA_ASSEMBLY_FACE_DRAFT" and "mesh" in n]
if len(face_nodes)!=1:raise ValueError("Missing face node")
for primitive in doc["meshes"][face_nodes[0]["mesh"]]["primitives"]:
    mat=doc["materials"][primitive["material"]];pbr=mat.get("pbrMetallicRoughness",{})
    if not all(k in pbr for k in ("baseColorTexture","metallicRoughnessTexture")) or "normalTexture" not in mat:raise ValueError("Authored PBR channels not serialized")
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(asset))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Graphic rig missing")
rig=rigs[0];parts={o.name:o for o in bpy.context.scene.objects if bound(o,rig)}
if len(parts)!=24 or len(rig.data.bones)!=38:raise ValueError("Graphic assembly incomplete")
face=parts["JIA_ASSEMBLY_FACE_DRAFT"];keys=face.data.shape_keys.key_blocks;v=positions(face,keys[0])
indices=[]
for point in v:
    d=np.linalg.norm(base-point,axis=1);i=int(d.argmin())
    if d[i]>1e-5:raise ValueError("Face geometry changed")
    indices.append(i)
for n,d in morphs.items():
    if n not in keys or not np.allclose(positions(face,keys[n])-v,d[indices],atol=1e-5,rtol=0):raise ValueError("Face morph changed "+n)
b=principled(face.data.materials[0]);im=b.inputs["Base Color"].links[0].from_node.image
if tuple(im.size)!=source_size or not np.allclose(pixels(im),source_pixels,atol=.005,rtol=0):raise ValueError("Observed atlas changed")
def evaluated(o):
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
baseline={n:evaluated(o) for n,o in parts.items()}
head=rig.pose.bones["JIA_HEAD"];head.rotation_mode="XYZ";head.rotation_euler.x=.12;bpy.context.view_layer.update()
for n in ("JIA_HAIR_DRAFT","JIA_ACCESSORIES_DRAFT",face.name,*eye_names):
    if np.max(np.linalg.norm(evaluated(parts[n])-baseline[n],axis=1))<=1e-6:raise ValueError("Appearance does not follow head")
for n in ("LAB_Torso","LAB_Shirt","LAB_HandL","LAB_HandR"):
    if not np.allclose(evaluated(parts[n]),baseline[n],atol=1e-6,rtol=0):raise ValueError("Head movement leaked")
head.rotation_euler.x=0.;bpy.context.view_layer.update()
# Real private renders with full body and closer face, and independent wardrobe/accessory variations.
scene=bpy.context.scene;configure_cpu_review(scene);scene.render.resolution_x=512;scene.render.resolution_y=512
scene.world=bpy.data.worlds.new("FinishWorld");scene.world.use_nodes=True
scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.25,.25,.25,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value=.65
cloud=np.concatenate(list(baseline.values()));lo=cloud.min(axis=0);hi=cloud.max(axis=0)
center=Vector((lo+hi)/2);span=float(max(hi-lo))
def aim(o,target):o.rotation_euler=(target-o.location).to_track_quat("-Z","Y").to_euler()
camera_data=bpy.data.cameras.new("FinishCamera");camera=bpy.data.objects.new("FinishCamera",camera_data);scene.collection.objects.link(camera);scene.camera=camera;camera_data.type="ORTHO"
for name,direction,power in (("Key",(1,-2,2),130),("Fill",(-1,-1,1),65),("Rim",(0,2,1),75)):
    light=bpy.data.lights.new(name,"AREA");light.energy=power*span*span;light.size=span*.8
    o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=center+Vector(direction)*span;aim(o,center)
def render(label,angle,target,viewspan):
    yaw=math.radians(angle);camera.location=target+Vector((math.sin(yaw),-math.cos(yaw),0))*span*3;aim(camera,target)
    camera_data.ortho_scale=viewspan;path=out/("finish_"+label+".png");scene.render.filepath=str(path);bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(str(path),check_existing=False)
    try:
        pix=pixels(im).reshape(-1,4);vis=pix[:,3]>.5
        if tuple(im.size)!=(512,512) or not np.isfinite(pix).all() or not .01<=vis.mean()<=.98 or np.std(pix[vis,:3])<.005:raise ValueError("Invalid finish render "+label)
    finally:bpy.data.images.remove(im)
for angle in (-15,0,15):render("body_"+str(angle),angle,center,span*1.45)
headcloud=np.concatenate([baseline[face.name],baseline["JIA_HAIR_DRAFT"]]);headcenter=Vector((headcloud.min(axis=0)+headcloud.max(axis=0))/2)
headspan=float(max(np.ptp(headcloud,axis=0)))*1.5
render("face",0,headcenter,headspan)
# Exercise actual face morphs on the assembled graphic candidate; no identity score.
keys["eyeBlinkLeft"].value=1.;keys["eyeBlinkRight"].value=1.;bpy.context.view_layer.update()
render("blink",0,headcenter,headspan)
keys["eyeBlinkLeft"].value=0.;keys["eyeBlinkRight"].value=0.
keys["mouthSmileLeft"].value=.7;keys["mouthSmileRight"].value=.7;bpy.context.view_layer.update()
render("smile",0,headcenter,headspan)
keys["mouthSmileLeft"].value=0.;keys["mouthSmileRight"].value=0.;bpy.context.view_layer.update()
parts["JIA_ACCESSORIES_DRAFT"].hide_render=True
render("without_glasses",0,headcenter,headspan)
parts["JIA_ACCESSORIES_DRAFT"].hide_render=False
shirt=parts["LAB_Shirt"];original=shirt.data.materials[0];variant=original.copy()
principled(variant).inputs["Base Color"].default_value=(.025,.065,.15,1)
shirt.data.materials[0]=variant;render("wardrobe_variant",0,center,span*1.45);shirt.data.materials[0]=original
if not np.array_equal(positions(face,keys[0]),v):raise ValueError("Wardrobe altered facial geometry")
print("JIA_GRAPHIC_FINISH "+json.dumps({"skinnedMeshes":len(parts),"bones":len(rig.data.bones),"faceMorphs":len(morphs),"sourceHairComponents":len(hair),"sourceEyewearComponents":len(glasses),"headFollow":True,"baseAtlasPreserved":True,"serializedFacePBRChannels":True,"authoredPBR":True,"measuredPBR":False,"newUVs":uv_added,"privateRenders":8,"renderSize":512,"wardrobeGeometryInvariant":True,"independentEyes":len(eye_names),"eyeHeadFollow":True,"eyeGeometryQualified":False,"seamDiagnostics":seams,"skinSeamsQualified":False,"visualReview":False,"releaseReady":False}))
