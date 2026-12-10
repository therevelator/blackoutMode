package expo.modules.lightmeter

import android.content.Context
import android.util.Size
import android.view.ViewGroup
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

class LightMeterView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onLevel by EventDispatcher()
  private val previewView = PreviewView(context).apply {
    scaleType = PreviewView.ScaleType.FILL_CENTER
    // TextureView inside RN layouts avoids SurfaceView z-order problems.
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
  }
  private var provider: ProcessCameraProvider? = null
  private var camera: Camera? = null
  private var executor: ExecutorService? = null
  private var active = false

  init {
    addView(previewView, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
  }

  // React Native doesn't lay out native children by itself.
  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    previewView.layout(0, 0, r - l, b - t)
  }

  fun setActive(on: Boolean) {
    if (on == active) return
    active = on
    if (on) start() else stop()
  }

  private fun start() {
    val owner = appContext.currentActivity as? LifecycleOwner ?: return
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      if (!active) return@addListener
      val p = try { future.get() } catch (e: Exception) { return@addListener }
      provider = p
      val exec = Executors.newSingleThreadExecutor()
      executor = exec
      val preview = Preview.Builder().build().also { it.setSurfaceProvider(previewView.surfaceProvider) }
      val analysis = ImageAnalysis.Builder()
        .setResolutionSelector(
          ResolutionSelector.Builder()
            .setResolutionStrategy(ResolutionStrategy(Size(640, 480), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER))
            .build()
        )
        .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
        .build()
      analysis.setAnalyzer(exec) { img ->
        val level = brightCentre(img)
        val t = img.imageInfo.timestamp / 1_000_000.0
        img.close()
        post { if (active) onLevel(mapOf("level" to level, "t" to t)) }
      }
      try {
        p.unbindAll()
        val cam = p.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
        camera = cam
        // Darker picture: the scene drops, a torch stays bright.
        val range = cam.cameraInfo.exposureState.exposureCompensationRange
        if (cam.cameraInfo.exposureState.isExposureCompensationSupported) {
          cam.cameraControl.setExposureCompensationIndex(range.lower)
        }
      } catch (e: Exception) {
        // camera busy or no permission: nothing to report
      }
    }, ContextCompat.getMainExecutor(context))
  }

  private fun stop() {
    try { provider?.unbindAll() } catch (e: Exception) {}
    provider = null
    camera = null
    executor?.shutdown()
    executor = null
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    active = false
    stop()
  }

  /** Mean of the brightest 3% of pixels in the centre box of the Y (luma) plane. */
  private fun brightCentre(img: ImageProxy): Double {
    val plane = img.planes[0]
    val buf = plane.buffer
    val rowStride = plane.rowStride
    val pixStride = plane.pixelStride
    val w = img.width
    val h = img.height
    val box = minOf(w, h) / 5
    val x0 = (w - box) / 2
    val y0 = (h - box) / 2
    val hist = IntArray(256)
    var n = 0
    var y = y0
    while (y < y0 + box) {
      var x = x0
      val row = y * rowStride
      while (x < x0 + box) {
        hist[buf.get(row + x * pixStride).toInt() and 0xff]++
        n++
        x += 2
      }
      y += 2
    }
    val want = maxOf(1, n * 3 / 100)
    var got = 0
    var sum = 0L
    var v = 255
    while (v >= 0 && got < want) {
      val take = minOf(hist[v], want - got)
      sum += take.toLong() * v
      got += take
      v--
    }
    return sum.toDouble() / got
  }
}
