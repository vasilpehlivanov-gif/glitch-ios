import Accelerate
import AVFoundation

/// Writes pictures from the page into an MP4 with the iPhone's own H.264 encoder.
final class Film {
    let url = Store.temp.appendingPathComponent(UUID().uuidString.prefix(6) + " film.mp4")
    private let writer: AVAssetWriter
    private let input: AVAssetWriterInput
    private let adaptor: AVAssetWriterInputPixelBufferAdaptor
    private let width: Int, height: Int, fps: Int
    private var count = 0
    private let lock = NSLock()

    init(width: Int, height: Int, fps: Int, bitrate: Int) throws {
        guard width > 0, height > 0, fps > 0 else { throw Problem("This size cannot be exported.") }
        (self.width, self.height, self.fps) = (width, height, fps)
        writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
        input = AVAssetWriterInput(mediaType: .video, outputSettings: [
            AVVideoCodecKey: AVVideoCodecType.h264,
            AVVideoWidthKey: width,
            AVVideoHeightKey: height,
            AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bitrate, AVVideoMaxKeyFrameIntervalKey: fps * 2, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel],
            AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
        ])
        input.expectsMediaDataInRealTime = false
        adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height])
        writer.add(input)
        writer.shouldOptimizeForNetworkUse = true
        guard writer.startWriting() else { throw writer.error ?? Problem("The video could not be started.") }
        writer.startSession(atSourceTime: .zero)
    }

    func add(_ rgba: Data) throws {
        lock.lock()
        defer { lock.unlock() }
        guard rgba.count == width * height * 4 else { throw Problem("A picture has the wrong size.") }
        var waited = 0
        while !input.isReadyForMoreMediaData {
            if writer.status != .writing || waited > 6000 { throw writer.error ?? Problem("The video encoder stopped answering.") }
            usleep(5000)
            waited += 1
        }
        var made: CVPixelBuffer?
        guard let pool = adaptor.pixelBufferPool, CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made) == kCVReturnSuccess, let buffer = made else { throw writer.error ?? Problem("There is not enough memory for this size.") }
        CVPixelBufferLockBaseAddress(buffer, [])
        rgba.withUnsafeBytes { raw in
            var from = vImage_Buffer(data: UnsafeMutableRawPointer(mutating: raw.baseAddress!), height: vImagePixelCount(height), width: vImagePixelCount(width), rowBytes: width * 4)
            var to = vImage_Buffer(data: CVPixelBufferGetBaseAddress(buffer), height: vImagePixelCount(height), width: vImagePixelCount(width), rowBytes: CVPixelBufferGetBytesPerRow(buffer))
            vImagePermuteChannels_ARGB8888(&from, &to, [2, 1, 0, 3], vImage_Flags(kvImageNoFlags))
        }
        CVPixelBufferUnlockBaseAddress(buffer, [])
        guard adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(count), timescale: CMTimeScale(fps))) else { throw writer.error ?? Problem("There is not enough free space on this iPhone.") }
        count += 1
    }

    func finish() async throws {
        input.markAsFinished()
        writer.endSession(atSourceTime: CMTime(value: CMTimeValue(count), timescale: CMTimeScale(fps)))
        await writer.finishWriting()
        guard writer.status == .completed else { throw writer.error ?? Problem("The video could not be finished.") }
    }

    func cancel() {
        writer.cancelWriting()
        try? FileManager.default.removeItem(at: url)
    }
}
