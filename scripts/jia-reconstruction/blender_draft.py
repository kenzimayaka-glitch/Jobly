"""Convert private landmark surface to an unqualified GLB using Blender.
Experimental partial multi-view color atlas; no complete PBR or upper-body rig, no claim of likeness. Never put the result in public/ or an APK.
"""
import bpy, json, pathlib, sys
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1: raise ValueError("Private workspace directory required")
out=pathlib.Path(args[0]).resolve()
root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents: raise ValueError("Private output must be outside repository")
data=json.loads((out/"draft.json").read_text())
if data["status"]!="UNQUALIFIED_PARTIAL_FACE_SURFACE": raise ValueError("Unexpected input")
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new("JIA_DRAFT_UNQUALIFIED")
mesh.from_pydata(data["vertices"],[],data["triangles"])
mesh.update()
if mesh.validate(verbose=False): raise ValueError("Invalid topology")
obj=bpy.data.objects.new("JIA_DRAFT_UNQUALIFIED",mesh)
bpy.context.collection.objects.link(obj)
uvs=data["loopUV"]
if len(uvs)!=len(mesh.polygons): raise ValueError("UV count mismatch")
uv_layer=mesh.uv_layers.new(name="DraftSourceProjection")
for poly in mesh.polygons:
    poly.use_smooth=True
    for corner,li in enumerate(poly.loop_indices):
        uv_layer.data[li].uv=uvs[poly.index][corner]
material=bpy.data.materials.new("JIA_DRAFT_PARTIAL_ATLAS_COLOR")
material.use_nodes=True
nodes=material.node_tree.nodes
bsdf=nodes.get("Principled BSDF")
tex=nodes.new("ShaderNodeTexImage")
tex.image=bpy.data.images.load(str(out/"draft-face-color.png"))
tex.image.pack()
material.node_tree.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value=0.7
bsdf.inputs["Metallic"].default_value=0.0
mesh.materials.append(material)
# Experimental head-only skin, never a qualified full bust.
arm=bpy.data.armatures.new("JIA_DRAFT_ARMATURE")
rig=bpy.data.objects.new("JIA_DRAFT_ARMATURE",arm)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bone=arm.edit_bones.new("JIA_DRAFT_HEAD")
bone.head=(0,0,0);bone.tail=(0,0.5,0)
bpy.ops.object.mode_set(mode="OBJECT")
group=obj.vertex_groups.new(name="JIA_DRAFT_HEAD")
group.add(list(range(len(mesh.vertices))),1.0,"REPLACE")
modifier=obj.modifiers.new("DraftHeadSkin","ARMATURE");modifier.object=rig
obj.parent=rig
if data.get("morphs"):
    obj.shape_key_add(name="Basis")
    for name,deltas in data["morphs"].items():
        if len(deltas)!=len(mesh.vertices): raise ValueError("Morph size mismatch")
        key=obj.shape_key_add(name=name)
        for i,delta in enumerate(deltas): key.data[i].co=mesh.vertices[i].co+Vector(delta)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"jia-draft-unqualified.glb"),export_format="GLB",use_selection=True)
print("UNQUALIFIED_DRAFT_EXPORTED")
