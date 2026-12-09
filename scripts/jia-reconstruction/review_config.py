"""Portable Cycles CPU preview settings for distro Blender without OIDN.
Accept a Blender scene or a synthetic test double; no global user preferences.
"""
def configure_cpu_review(scene):
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=32
    scene.cycles.use_denoising=False
    if hasattr(scene.cycles,"use_preview_denoising"):
        scene.cycles.use_preview_denoising=False
    # Blender releases expose layer denoising differently. Disable both.
    for layer in scene.view_layers:
        cycles=getattr(layer,"cycles",None)
        if cycles is not None and hasattr(cycles,"use_denoising"):
            cycles.use_denoising=False
    scene.use_nodes=False # no compositor denoise node
    scene.render.resolution_x=256
    scene.render.resolution_y=256
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.film_transparent=True
    return {"engine":"CYCLES","device":"CPU","samples":32,"denoising":False}
