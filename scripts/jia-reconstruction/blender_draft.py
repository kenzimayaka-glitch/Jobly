"""Convert private landmark surface to an unqualified GLB using Blender.
No texture, no rig, no claim of likeness. Never put the result in public/ or an APK.
"""
import bpy, json, pathlib, sys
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
for poly in mesh.polygons: poly.use_smooth=True
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/"jia-draft-unqualified.glb"),export_format="GLB",use_selection=True)
print("UNQUALIFIED_DRAFT_EXPORTED")
