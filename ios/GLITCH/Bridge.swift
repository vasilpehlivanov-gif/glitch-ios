import AVFoundation
import Photos
import PhotosUI
import SwiftUI
import UIKit
import UniformTypeIdentifiers
import WebKit

struct Problem: LocalizedError {
    let text: String
    init(_ text: String) { self.text = text }
    var errorDescription: String? { text }
}

/// Everything the page asks the phone to do.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    let files = FileServer()
    let bars: BarModel
    weak var web: WKWebView?
    private var saving: [String: (FileHandle, URL, String)] = [:]
    private var picker: Picker?
    private var films: [String: Film] = [:]
    private let haptics = UIImpactFeedbackGenerator(style: .light), notice = UINotificationFeedbackGenerator()

    init(bars: BarModel) { self.bars = bars }

    nonisolated func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        MainActor.assumeIsolated {
            guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any], let name = body["name"] as? String else { return replyHandler(nil, "Unknown request") }
            let args = body["args"] as? [String: Any] ?? [:]
            Task { @MainActor in
                do { replyHandler(try await self.handle(name, args), nil) } catch { replyHandler(nil, error.localizedDescription) }
            }
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if url.scheme == "glitch" || url.scheme == "about" || url.scheme == "blob" { return .allow }
        if url.scheme == "https" { await UIApplication.shared.open(url) }
        return .cancel
    }

    private var top: UIViewController? {
        var c = web?.window?.rootViewController
        while let next = c?.presentedViewController { c = next }
        return c
    }

    private func handle(_ name: String, _ args: [String: Any]) async throws -> Any? {
        func text(_ key: String) -> String { args[key] as? String ?? "" }
        func file(_ key: String) throws -> URL {
            guard let url = Store.url(text(key)), FileManager.default.fileExists(atPath: url.path) else { throw Problem("The file is no longer there.") }
            return url
        }
        switch name {
        case "ready":
            #if DEBUG
            SelfTest.start(web)
            #endif
            var info = bars.insetInfo
            info["media"] = await MediaServer.shared.start()
            return info
        case "mediaBase":
            return await MediaServer.shared.start()
        case "chrome":
            bars.update(text("json"))
        case "haptic":
            switch text("style") {
            case "soft": UISelectionFeedbackGenerator().selectionChanged()
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            case "success": notice.notificationOccurred(.success)
            default: haptics.impactOccurred(intensity: 0.7)
            }
        case "pick":
            let one = Picker()
            picker = one
            defer { picker = nil }
            return try await one.pick(kind: text("kind"), many: args["many"] as? Bool ?? true, from: top) { [weak self] in
                self?.bars.run("window.glitchBusy && window.glitchBusy()")
            }
        case "extractAudio":
            guard let out = try await Sound.extract(try file("path")) else { return nil }
            return ["path": out]
        case "mux":
            let out = try await Sound.join(video: try file("video"), audio: try file("audio"), name: text("name"))
            return ["path": out, "size": Store.size(Store.url(out)!)]
        case "filmStart":
            let id = UUID().uuidString
            films[id] = try Film(width: args["width"] as? Int ?? 0, height: args["height"] as? Int ?? 0, fps: args["fps"] as? Int ?? 30, bitrate: args["bitrate"] as? Int ?? 8_000_000)
            files.films = films
            return ["id": id]
        case "filmEnd":
            let film = films.removeValue(forKey: text("id"))
            files.films = films
            guard args["ok"] as? Bool == true else { film?.cancel(); return nil }
            guard let film else { throw Problem("The video could not be written.") }
            try await film.finish()
            return ["path": "t/" + film.url.lastPathComponent, "size": Store.size(film.url)]
        case "rename":
            let url = try file("path"), new = url.deletingLastPathComponent().appendingPathComponent(UUID().uuidString.prefix(6) + " " + text("name").replacingOccurrences(of: "/", with: " "))
            try FileManager.default.moveItem(at: url, to: new)
            return ["path": "t/" + new.lastPathComponent]
        case "saveStart":
            let id = UUID().uuidString, clean = text("name").replacingOccurrences(of: "/", with: " "), folder = Store.temp
            let url = folder.appendingPathComponent(id.prefix(6) + " " + clean)
            FileManager.default.createFile(atPath: url.path, contents: nil)
            saving[id] = (try FileHandle(forWritingTo: url), url, clean)
            return ["id": id]
        case "saveChunk":
            guard let (handle, _, _) = saving[text("id")], let data = Data(base64Encoded: text("data")) else { throw Problem("The file could not be written.") }
            do { try handle.write(contentsOf: data) } catch { throw Problem("There is not enough free space on this iPhone.") }
        case "saveEnd":
            guard let (handle, url, _) = saving.removeValue(forKey: text("id")) else { throw Problem("The file could not be written.") }
            try handle.close()
            return ["path": "t/" + url.lastPathComponent]
        case "toPhotos":
            let url = try file("path")
            let status = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
            guard status == .authorized || status == .limited else { throw Problem("GLITCH may not save to Photos. Allow it in the iPhone's Settings, under GLITCH.") }
            try await PHPhotoLibrary.shared().performChanges { PHAssetCreationRequest.forAsset().addResource(with: .video, fileURL: url, options: nil) }
        case "share":
            let url = try file("path"), folder = Store.temp.appendingPathComponent(UUID().uuidString, isDirectory: true)
            // the file is shared under its plain name
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let nice = folder.appendingPathComponent(String(url.lastPathComponent.dropFirst(7)))
            try FileManager.default.linkItem(at: url, to: nice)
            let sheet = UIActivityViewController(activityItems: [nice], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = web
            sheet.popoverPresentationController?.sourceRect = CGRect(x: (web?.bounds.midX ?? 0), y: (web?.bounds.maxY ?? 0) - 80, width: 1, height: 1)
            top?.present(sheet, animated: true)
        case "deleteMedia":
            if let url = Store.url(text("path")) { try? FileManager.default.removeItem(at: url) }
        case "storage":
            let all = (try? FileManager.default.contentsOfDirectory(at: Store.media, includingPropertiesForKeys: [.fileSizeKey])) ?? []
            return ["bytes": all.reduce(0) { $0 + Store.size($1) }]
        case "keepAwake":
            UIApplication.shared.isIdleTimerDisabled = args["on"] as? Bool ?? false
        case "log", "failed":
            NSLog("GLITCH %@", text("text"))
            #if DEBUG
            SelfTest.log(name + " " + text("text"))
            #endif
        #if DEBUG
        case "filePage":
            SelfTest.filePage(self, web)
        case "shot":
            await SelfTest.shot(text("name"))
        #endif
        default:
            throw Problem("Unknown request")
        }
        return nil
    }
}

/// The iPhone's own photo picker and file picker. Picked things are copied into GLITCH.
@MainActor
final class Picker: NSObject, PHPickerViewControllerDelegate, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    private var done: CheckedContinuation<[NSItemProvider], Never>?
    private var chosen: CheckedContinuation<[URL], Never>?

    func pick(kind: String, many: Bool, from host: UIViewController?, busy: () -> Void) async throws -> [[String: Any]] {
        guard let host else { return [] }
        var out: [[String: Any]] = []
        if kind == "media" {
            var config = PHPickerConfiguration()
            config.filter = .any(of: [.videos, .images])
            config.selectionLimit = many ? 0 : 1
            config.selection = .ordered
            config.preferredAssetRepresentationMode = .current
            let view = PHPickerViewController(configuration: config)
            view.delegate = self
            view.presentationController?.delegate = self
            let items = await withCheckedContinuation { c in done = c; host.present(view, animated: true) }
            if !items.isEmpty { busy() }
            for item in items { out.append(try await Picker.take(item)) }
        } else {
            let types: [UTType] = kind == "audio" ? [.audio, .movie] : [.json, UTType(filenameExtension: "glitch") ?? .data, .data]
            let view = UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true)
            view.allowsMultipleSelection = many
            view.delegate = self
            view.presentationController?.delegate = self
            let urls = await withCheckedContinuation { c in chosen = c; host.present(view, animated: true) }
            if !urls.isEmpty { busy() }
            for url in urls { out.append(try Picker.keep(url, name: url.lastPathComponent)) }
        }
        return out
    }

    nonisolated func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        MainActor.assumeIsolated {
            picker.dismiss(animated: true)
            done?.resume(returning: results.map(\.itemProvider))
            done = nil
        }
    }
    nonisolated func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        MainActor.assumeIsolated { chosen?.resume(returning: urls); chosen = nil }
    }
    nonisolated func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        MainActor.assumeIsolated { chosen?.resume(returning: []); chosen = nil }
    }
    nonisolated func presentationControllerDidDismiss(_ controller: UIPresentationController) {
        MainActor.assumeIsolated {
            done?.resume(returning: []); done = nil
            chosen?.resume(returning: []); chosen = nil
        }
    }

    private static func take(_ item: NSItemProvider) async throws -> [String: Any] {
        let video = item.hasItemConformingToTypeIdentifier(UTType.movie.identifier), type = video ? UTType.movie : UTType.image
        let name = item.suggestedName ?? (video ? "Video" : "Photo")
        return try await withCheckedThrowingContinuation { c in
            _ = item.loadFileRepresentation(forTypeIdentifier: type.identifier) { url, error in
                guard let url else { return c.resume(throwing: Problem(error?.localizedDescription ?? "This file could not be read.")) }
                do { c.resume(returning: try keep(url, name: name + "." + url.pathExtension.lowercased())) } catch { c.resume(throwing: error) }
            }
        }
    }

    /// Copies a file into the media folder. Photos the web view may not know become JPEG.
    nonisolated static func keep(_ url: URL, name: String) throws -> [String: Any] {
        let access = url.startAccessingSecurityScopedResource()
        defer { if access { url.stopAccessingSecurityScopedResource() } }
        var ext = url.pathExtension.lowercased(), name = name
        let id = UUID().uuidString.prefix(13).lowercased()
        if let type = UTType(filenameExtension: ext), type.conforms(to: .image), !["jpg", "jpeg", "png", "gif", "webp"].contains(ext), let picture = UIImage(contentsOfFile: url.path), let data = picture.jpegData(compressionQuality: 0.95) {
            ext = "jpg"
            name = (name as NSString).deletingPathExtension + ".jpg"
            try data.write(to: Store.media.appendingPathComponent("\(id).\(ext)"))
        } else {
            do { try FileManager.default.copyItem(at: url, to: Store.media.appendingPathComponent("\(id).\(ext)")) } catch { throw Problem("\(name) could not be copied. Check the free space on this iPhone.") }
        }
        let file = Store.media.appendingPathComponent("\(id).\(ext)")
        return ["path": "m/\(id).\(ext)", "name": name, "type": Store.type(file), "size": Store.size(file)]
    }
}

/// Sound work that is quicker and lighter in the app than in the page.
enum Sound {
    static func extract(_ url: URL) async throws -> String? {
        let asset = AVURLAsset(url: url)
        guard try await !asset.loadTracks(withMediaType: .audio).isEmpty else { return nil }
        let name = UUID().uuidString.prefix(13).lowercased() + ".m4a"
        try await export(asset, preset: AVAssetExportPresetAppleM4A, type: .m4a, to: Store.temp.appendingPathComponent(name))
        return "t/" + name
    }

    static func join(video: URL, audio: URL, name: String) async throws -> String {
        let m4a = Store.temp.appendingPathComponent(UUID().uuidString + ".m4a")
        try await export(AVURLAsset(url: audio), preset: AVAssetExportPresetAppleM4A, type: .m4a, to: m4a)
        let mix = AVMutableComposition(), film = AVURLAsset(url: video), sound = AVURLAsset(url: m4a)
        guard let v = try await film.loadTracks(withMediaType: .video).first, let a = try await sound.loadTracks(withMediaType: .audio).first,
              let vt = mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid), let at = mix.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else { throw Problem("The sound could not be added.") }
        let length = try await film.load(.duration), heard = try await sound.load(.duration)
        try vt.insertTimeRange(CMTimeRange(start: .zero, duration: length), of: v, at: .zero)
        try at.insertTimeRange(CMTimeRange(start: .zero, duration: min(length, heard)), of: a, at: .zero)
        let file = UUID().uuidString.prefix(6) + " " + name
        try await export(mix, preset: AVAssetExportPresetPassthrough, type: .mp4, to: Store.temp.appendingPathComponent(file))
        for old in [video, audio, m4a] { try? FileManager.default.removeItem(at: old) }
        return "t/" + file
    }

    private static func export(_ asset: AVAsset, preset: String, type: AVFileType, to url: URL) async throws {
        guard let session = AVAssetExportSession(asset: asset, presetName: preset) else { throw Problem("The sound could not be read.") }
        session.outputURL = url
        session.outputFileType = type
        await session.export()
        if let error = session.error { throw error }
        guard session.status == .completed else { throw Problem("The sound could not be read.") }
    }
}
