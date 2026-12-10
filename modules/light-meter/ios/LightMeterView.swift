import AVFoundation
import ExpoModulesCore
import UIKit

/// Back-camera preview that reports the brightness of the centre of the picture.
final class LightMeterView: ExpoView, AVCaptureVideoDataOutputSampleBufferDelegate {
  let onLevel = EventDispatcher()
  private let session = AVCaptureSession()
  private let queue = DispatchQueue(label: "blackoutmode.lightmeter")
  private var previewLayer: AVCaptureVideoPreviewLayer!
  private var configured = false
  private var active = false

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    previewLayer = AVCaptureVideoPreviewLayer(session: session)
    previewLayer.videoGravity = .resizeAspectFill
    layer.addSublayer(previewLayer)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    previewLayer.frame = bounds
  }

  func setActive(_ on: Bool) {
    if on == active { return }
    active = on
    if on {
      queue.async { [weak self] in
        guard let self else { return }
        if !self.configured { self.configure() }
        if self.configured && !self.session.isRunning { self.session.startRunning() }
      }
    } else {
      queue.async { [weak self] in self?.session.stopRunning() }
    }
  }

  override func removeFromSuperview() {
    active = false
    queue.async { [weak self] in self?.session.stopRunning() }
    super.removeFromSuperview()
  }

  private func configure() {
    guard
      let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
      let input = try? AVCaptureDeviceInput(device: device)
    else { return }
    session.beginConfiguration()
    if session.canSetSessionPreset(.vga640x480) { session.sessionPreset = .vga640x480 }
    if session.canAddInput(input) { session.addInput(input) }
    let output = AVCaptureVideoDataOutput()
    output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange]
    output.alwaysDiscardsLateVideoFrames = true
    output.setSampleBufferDelegate(self, queue: queue)
    if session.canAddOutput(output) { session.addOutput(output) }
    session.commitConfiguration()
    // Darker picture: the scene drops, a torch stays bright.
    if (try? device.lockForConfiguration()) != nil {
      device.setExposureTargetBias(device.minExposureTargetBias, completionHandler: nil)
      device.unlockForConfiguration()
    }
    configured = true
  }

  func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
    guard let pixels = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
    CVPixelBufferLockBaseAddress(pixels, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
    guard let base = CVPixelBufferGetBaseAddressOfPlane(pixels, 0)?.assumingMemoryBound(to: UInt8.self) else { return }
    let w = CVPixelBufferGetWidthOfPlane(pixels, 0)
    let h = CVPixelBufferGetHeightOfPlane(pixels, 0)
    let stride = CVPixelBufferGetBytesPerRowOfPlane(pixels, 0)
    let level = LightMeterView.brightCentre(base, w, h, stride)
    let t = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sampleBuffer)) * 1000
    DispatchQueue.main.async { [weak self] in
      guard let self, self.active else { return }
      self.onLevel(["level": level, "t": t])
    }
  }

  /// Mean of the brightest 3% of pixels in the centre box of the luma plane.
  static func brightCentre(_ p: UnsafePointer<UInt8>, _ w: Int, _ h: Int, _ stride: Int) -> Double {
    let box = min(w, h) / 5
    let x0 = (w - box) / 2
    let y0 = (h - box) / 2
    var hist = [Int](repeating: 0, count: 256)
    var n = 0
    var y = y0
    while y < y0 + box {
      var x = x0
      while x < x0 + box {
        hist[Int(p[y * stride + x])] += 1
        n += 1
        x += 2
      }
      y += 2
    }
    let want = max(1, n * 3 / 100)
    var got = 0
    var sum = 0
    var v = 255
    while v >= 0 && got < want {
      let take = min(hist[v], want - got)
      sum += take * v
      got += take
      v -= 1
    }
    return Double(sum) / Double(got)
  }
}
