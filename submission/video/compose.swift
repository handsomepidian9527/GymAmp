// Composes demo.mp4 from recorded frames, title cards, burned-in captions and the narration track.
// usage: compose <timeline.json> <narration.m4a> <out.mp4>
import AVFoundation
import AppKit
import CoreGraphics
import Foundation

struct Frame: Decodable { let file: String; let t: Double }
struct Cue: Decodable { let start: Double; let end: Double; let text: String }
struct Segment: Decodable {
    let kind: String
    let start: Double
    let end: Double
    let frames: [Frame]?
    let title: String?
    let subtitle: String?
    let lines: [String]?
    let mono: Bool?
}
struct Timeline: Decodable { let w: Int; let h: Int; let fps: Int; let total: Double; let cues: [Cue]; let segments: [Segment] }

let args = CommandLine.arguments
guard args.count == 4 else { print("usage: compose <timeline.json> <narration.m4a> <out.mp4>"); exit(2) }
let tl = try JSONDecoder().decode(Timeline.self, from: Data(contentsOf: URL(fileURLWithPath: args[1])))
let audioURL = URL(fileURLWithPath: args[2])
let finalURL = URL(fileURLWithPath: args[3])
let silentURL = finalURL.deletingLastPathComponent().appendingPathComponent("work/video-only.mp4")
try? FileManager.default.removeItem(at: silentURL)
try? FileManager.default.removeItem(at: finalURL)

let W = tl.w, H = tl.h
let bandH: CGFloat = 190
let bg = CGColor(red: 0.106, green: 0.110, blue: 0.118, alpha: 1)
let orange = NSColor(red: 1, green: 0.478, blue: 0.102, alpha: 1)
let cream = NSColor(red: 0.92, green: 0.90, blue: 0.84, alpha: 1)

func drawText(_ s: String, font: NSFont, color: NSColor, rect: CGRect, align: NSTextAlignment = .center, lineSpacing: CGFloat = 4) {
    let p = NSMutableParagraphStyle()
    p.alignment = align
    p.lineSpacing = lineSpacing
    p.lineBreakMode = .byWordWrapping
    let a = NSAttributedString(string: s, attributes: [.font: font, .foregroundColor: color, .paragraphStyle: p])
    a.draw(with: rect, options: [.usesLineFragmentOrigin, .usesFontLeading], context: nil)
}

func measure(_ s: String, font: NSFont, width: CGFloat) -> CGFloat {
    let p = NSMutableParagraphStyle()
    p.lineBreakMode = .byWordWrapping
    p.lineSpacing = 4
    let a = NSAttributedString(string: s, attributes: [.font: font, .paragraphStyle: p])
    return ceil(a.boundingRect(with: CGSize(width: width, height: 10000), options: [.usesLineFragmentOrigin, .usesFontLeading]).height)
}

var imageCache: (String, CGImage)? = nil
func loadImage(_ path: String) -> CGImage? {
    if let c = imageCache, c.0 == path { return c.1 }
    guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return nil }
    imageCache = (path, img)
    return img
}

func roundedPath(_ r: CGRect, _ radius: CGFloat) -> CGPath { CGPath(roundedRect: r, cornerWidth: radius, cornerHeight: radius, transform: nil) }

func render(_ ctx: CGContext, t: Double) {
    ctx.setFillColor(bg)
    ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
    let gc = NSGraphicsContext(cgContext: ctx, flipped: false)
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = gc
    defer { NSGraphicsContext.restoreGraphicsState() }

    guard let seg = tl.segments.last(where: { $0.start <= t }) else { return }
    if seg.kind == "live", let frames = seg.frames, !frames.isEmpty {
        let local = t - seg.start
        var idx = 0
        var lo = 0, hi = frames.count - 1
        while lo <= hi { let m = (lo + hi) / 2; if frames[m].t <= local { idx = m; lo = m + 1 } else { hi = m - 1 } }
        if let img = loadImage(frames[idx].file) {
            let availH = CGFloat(H) - bandH - 36
            let scale = availH / CGFloat(img.height)
            let dw = CGFloat(img.width) * scale
            let rect = CGRect(x: (CGFloat(W) - dw) / 2, y: bandH + 12, width: dw, height: availH)
            ctx.saveGState()
            ctx.addPath(roundedPath(rect, 26)); ctx.clip()
            ctx.interpolationQuality = .high
            ctx.draw(img, in: rect)
            ctx.restoreGState()
            ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.18)); ctx.setLineWidth(2)
            ctx.addPath(roundedPath(rect, 26)); ctx.strokePath()
        }
    } else if seg.kind == "card" {
        let pad: CGFloat = 50
        let width = CGFloat(W) - pad * 2
        var y = CGFloat(H) - 330
        let titleFont = NSFont.systemFont(ofSize: 78, weight: .heavy)
        drawText(seg.title ?? "", font: titleFont, color: cream, rect: CGRect(x: pad, y: y, width: width, height: 100))
        ctx.setFillColor(orange.cgColor)
        ctx.fill(CGRect(x: CGFloat(W) / 2 - 60, y: y - 14, width: 120, height: 6))
        y -= 70
        let subFont = NSFont.systemFont(ofSize: 32, weight: .medium)
        let subH = measure(seg.subtitle ?? "", font: subFont, width: width)
        drawText(seg.subtitle ?? "", font: subFont, color: cream, rect: CGRect(x: pad, y: y - subH, width: width, height: subH))
        y -= subH + 56
        let mono = seg.mono ?? false
        let lineFont = mono ? NSFont.monospacedSystemFont(ofSize: 25, weight: .regular) : NSFont.systemFont(ofSize: 30, weight: .regular)
        let body = (seg.lines ?? []).joined(separator: "\n")
        let bodyH = measure(body, font: lineFont, width: width - (mono ? 50 : 0))
        if mono {
            let box = CGRect(x: pad, y: y - bodyH - 50, width: width, height: bodyH + 50)
            ctx.setFillColor(CGColor(red: 0.72, green: 0.76, blue: 0.64, alpha: 1))
            ctx.addPath(roundedPath(box, 14)); ctx.fillPath()
            drawText(body, font: lineFont, color: NSColor(red: 0.11, green: 0.14, blue: 0.08, alpha: 1),
                     rect: CGRect(x: pad + 25, y: box.minY + 25, width: width - 50, height: bodyH), align: .left)
        } else {
            drawText(body, font: lineFont, color: NSColor(white: 0.78, alpha: 1), rect: CGRect(x: pad, y: y - bodyH, width: width, height: bodyH))
        }
    }

    // Burned-in caption
    if let cue = tl.cues.first(where: { $0.start <= t && t < $0.end + 0.2 }) {
        ctx.setFillColor(CGColor(red: 0, green: 0, blue: 0, alpha: 0.82))
        ctx.fill(CGRect(x: 0, y: 0, width: CGFloat(W), height: bandH))
        let font = NSFont.systemFont(ofSize: 33, weight: .semibold)
        let width = CGFloat(W) - 70
        let h = measure(cue.text, font: font, width: width)
        drawText(cue.text, font: font, color: .white, rect: CGRect(x: 35, y: (bandH - h) / 2, width: width, height: h))
    }
}

// ---- Video-only pass ----
let writer = try AVAssetWriter(outputURL: silentURL, fileType: .mp4)
let settings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 2_200_000, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoMaxKeyFrameIntervalKey: 40],
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
writer.add(input)
guard writer.startWriting() else { print("writer failed: \(String(describing: writer.error))"); exit(1) }
writer.startSession(atSourceTime: .zero)

let n = Int((tl.total * Double(tl.fps)).rounded(.up))
let cs = CGColorSpaceCreateDeviceRGB()
for i in 0..<n {
    while !input.isReadyForMoreMediaData { usleep(2000) }
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
    guard let buf = pb else { print("no pixel buffer"); exit(1) }
    CVPixelBufferLockBaseAddress(buf, [])
    let ctx = CGContext(data: CVPixelBufferGetBaseAddress(buf), width: W, height: H, bitsPerComponent: 8,
                        bytesPerRow: CVPixelBufferGetBytesPerRow(buf), space: cs,
                        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    render(ctx, t: Double(i) / Double(tl.fps))
    CVPixelBufferUnlockBaseAddress(buf, [])
    adaptor.append(buf, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: CMTimeScale(tl.fps)))
}
input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
guard writer.status == .completed else { print("finish failed: \(String(describing: writer.error))"); exit(1) }
print("video pass done: \(n) frames")

// ---- Mux narration ----
let comp = AVMutableComposition()
let vAsset = AVURLAsset(url: silentURL), aAsset = AVURLAsset(url: audioURL)
guard let vSrc = vAsset.tracks(withMediaType: .video).first, let aSrc = aAsset.tracks(withMediaType: .audio).first,
      let vDst = comp.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
      let aDst = comp.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else { print("track load failed"); exit(1) }
let vRange = CMTimeRange(start: .zero, duration: vAsset.duration)
try vDst.insertTimeRange(vRange, of: vSrc, at: .zero)
try aDst.insertTimeRange(CMTimeRange(start: .zero, duration: min(aAsset.duration, vAsset.duration)), of: aSrc, at: .zero)
guard let export = AVAssetExportSession(asset: comp, presetName: AVAssetExportPresetPassthrough) else { print("no export session"); exit(1) }
export.outputURL = finalURL
export.outputFileType = .mp4
export.shouldOptimizeForNetworkUse = true
let sem2 = DispatchSemaphore(value: 0)
export.exportAsynchronously { sem2.signal() }
sem2.wait()
guard export.status == .completed else { print("export failed: \(String(describing: export.error))"); exit(1) }
print("wrote \(finalURL.path)")
