import unittest
from types import SimpleNamespace as NS
from review_config import configure_cpu_review
class ReviewConfigTests(unittest.TestCase):
    def test_disable_scene_layer_and_compositor_denoising(self):
        scene=NS(render=NS(image_settings=NS()),cycles=NS(use_denoising=True,use_preview_denoising=True),view_layers=[NS(cycles=NS(use_denoising=True)),NS(cycles=NS(use_denoising=True))],use_nodes=True)
        report=configure_cpu_review(scene)
        self.assertFalse(scene.cycles.use_denoising)
        self.assertFalse(scene.cycles.use_preview_denoising)
        self.assertFalse(scene.use_nodes)
        self.assertTrue(all(not l.cycles.use_denoising for l in scene.view_layers))
        self.assertEqual(scene.render.engine,"CYCLES")
        self.assertEqual(scene.cycles.device,"CPU")
        self.assertTrue(scene.render.film_transparent)
        self.assertFalse(report["denoising"])
    def test_optional_layer_attributes(self):
        scene=NS(render=NS(image_settings=NS()),cycles=NS(),view_layers=[NS()],use_nodes=True)
        configure_cpu_review(scene)
        self.assertFalse(scene.cycles.use_denoising)
if __name__=="__main__":unittest.main()
