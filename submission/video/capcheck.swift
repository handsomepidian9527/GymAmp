import AVFoundation
import AppKit
// usage: capcheck <video> <subtitles.srt>. For each cue midpoint, checks the caption band: text must not touch its edges.
let a = CommandLine.arguments
let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
print("duration \(String(format: "%.2f", CMTimeGetSeconds(asset.duration))) s, video tracks \(asset.tracks(withMediaType: .video).count), audio tracks \(asset.tracks(withMediaType: .audio).count)")
let size = asset.tracks(withMediaType: .video).first!.naturalSize
print("size \(Int(size.width))x\(Int(size.height))")
func sec(_ t: String) -> Double { let p = t.split(whereSeparator: { $0 == ":" || $0 == "," }).map { Double($0)! }; return p[0]*3600 + p[1]*60 + p[2] + p[3]/1000 }
let blocks = try String(contentsOfFile: a[2]).trimmingCharacters(in: .whitespacesAndNewlines).components(separatedBy: "\n\n")
let g = AVAssetImageGenerator(asset: asset); g.requestedTimeToleranceBefore = .zero; g.requestedTimeToleranceAfter = .zero
var bad = 0
for b in blocks {
    let l = b.components(separatedBy: "\n")
    let r = l[1].components(separatedBy: " --> ")
    let s = sec(r[0]), e = sec(r[1])
    for (label, t) in [("start+0.3", s + 0.3), ("mid", (s + e) / 2), ("end-0.1", e - 0.1)] {
        let img = try g.copyCGImage(at: CMTime(seconds: t, preferredTimescale: 600), actualTime: nil)
        let rep = NSBitmapImageRep(cgImage: img)
        let W = rep.pixelsWide, H = rep.pixelsHigh
        let bandTop = H - 190
        func bright(_ x: Int, _ y: Int) -> Bool { let c = rep.colorAt(x: x, y: y)!.usingColorSpace(.deviceRGB)!; return c.redComponent > 0.6 && c.greenComponent > 0.6 && c.blueComponent > 0.6 }
        var edge = 0, rows = 0
        var minY = H, maxY = 0, minX = W, maxX = 0
        for y in bandTop..<H { for x in stride(from: 0, to: W, by: 1) where bright(x, y) {
            minY = min(minY, y); maxY = max(maxY, y); minX = min(minX, x); maxX = max(maxX, x) } }
        rows = maxY - minY + 1
        if minY - bandTop < 14 || H - 1 - maxY < 14 || minX < 20 || W - 1 - maxX < 20 { edge = 1 }
        // The cue text must also be present (some bright pixels in the band)
        if maxY < minY { edge = 2 }
        if edge != 0 { bad += 1 }
        if label == "mid" { print(String(format: "cue %2@ text box x %d–%d, y %d–%d (band top %d, height %d): %@", l[0] as NSString, minX, maxX, minY - bandTop, maxY - bandTop, 0, rows, edge == 0 ? "ok" : "CLIPPED/EMPTY")) }
        else if edge != 0 { print("cue \(l[0]) \(label): CLIPPED/EMPTY") }
    }
}
print(bad == 0 ? "all \(blocks.count) cues fit inside the caption band (3 samples each)" : "\(bad) problems")
