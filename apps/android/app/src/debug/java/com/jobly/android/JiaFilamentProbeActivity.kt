package com.jobly.android

import android.os.Bundle
import android.view.Choreographer
import android.view.SurfaceView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import com.google.android.filament.utils.ModelViewer
import com.google.android.filament.utils.Utils
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Debug-only native GPU probe. Synthetic triangle, never a substitute avatar. */
class JiaFilamentProbeActivity : ComponentActivity() {
    private var viewer: ModelViewer? = null
    private var active = false
    private var initialized = false
    private var lastFrame = 0L
    private val callback = object : Choreographer.FrameCallback {
        override fun doFrame(frameTimeNanos: Long) {
            if (!active) return
            if (frameTimeNanos - lastFrame >= 33_000_000L) {
                viewer?.render(frameTimeNanos)
                lastFrame = frameTimeNanos
            }
            Choreographer.getInstance().postFrameCallback(this)
        }
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val status = TextView(this).apply { text = "Laboratoire Filament — géométrie synthétique, pas J’IA" }
        val surface = SurfaceView(this)
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(status)
            addView(surface, LinearLayout.LayoutParams(-1, 0, 1f))
        })
        try {
            Utils.init()
            val model = ModelViewer(surface)
            viewer = model
            model.loadModelGlb(probeGlb())
            check(model.asset != null)
            model.transformToUnitCube()
            surface.setOnTouchListener(model)
            initialized = true
            status.text = "Filament initialisé — triangle technique (non facial)"
        } catch (_: Throwable) {
            status.text = "Filament indisponible sur cet appareil"
        }
    }
    override fun onResume() {
        super.onResume()
        active = initialized && viewer != null
        if (active) Choreographer.getInstance().postFrameCallback(callback)
    }
    override fun onPause() {
        active = false
        Choreographer.getInstance().removeFrameCallback(callback)
        super.onPause()
    }
    override fun onDestroy() {
        // ModelViewer owns engine teardown on SurfaceView detach.
        active = false
        Choreographer.getInstance().removeFrameCallback(callback)
        viewer = null
        super.onDestroy()
    }
    private fun probeGlb(): ByteBuffer {
        val json = """{"asset":{"version":"2.0"},"extensionsUsed":["KHR_materials_unlit"],"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0}],"meshes":[{"primitives":[{"attributes":{"POSITION":0},"material":0}]}],"materials":[{"doubleSided":true,"extensions":{"KHR_materials_unlit":{}},"pbrMetallicRoughness":{"baseColorFactor":[0.9,0.65,0.03,1],"metallicFactor":0,"roughnessFactor":0.7}}],"buffers":[{"byteLength":36}],"bufferViews":[{"buffer":0,"byteLength":36,"target":34962}],"accessors":[{"bufferView":0,"componentType":5126,"count":3,"type":"VEC3","min":[-0.5,-0.5,0],"max":[0.5,0.5,0]}]}"""
        val padded = json.padEnd((json.length + 3) / 4 * 4, ' ').toByteArray(Charsets.UTF_8)
        val buffer = ByteBuffer.allocateDirect(12 + 8 + padded.size + 8 + 36).order(ByteOrder.LITTLE_ENDIAN)
        buffer.putInt(0x46546C67).putInt(2).putInt(buffer.capacity())
        buffer.putInt(padded.size).putInt(0x4E4F534A).put(padded)
        buffer.putInt(36).putInt(0x004E4942)
        floatArrayOf(-0.5f,-0.5f,0f,0.5f,-0.5f,0f,0f,0.5f,0f).forEach { buffer.putFloat(it) }
        buffer.flip()
        return buffer
    }
}
