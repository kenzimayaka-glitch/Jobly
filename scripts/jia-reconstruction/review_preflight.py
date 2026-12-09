"""Render a synthetic cube using the same CPU settings before touching real sources."""
import bpy,sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from review_config import configure_cpu_review
scene=bpy.context.scene
configure_cpu_review(scene)
scene.render.resolution_x=32;scene.render.resolution_y=32;scene.cycles.samples=1
bpy.ops.render.render()
if scene.cycles.use_denoising:raise RuntimeError("Denoising unexpectedly enabled")
print("JIA_CPU_PREFLIGHT_OK")
