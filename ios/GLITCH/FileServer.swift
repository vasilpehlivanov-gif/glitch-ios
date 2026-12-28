import Foundation
import UniformTypeIdentifiers
import WebKit

/// Where GLITCH keeps the videos, photos and songs that were added.
enum Store {
    static let media: URL = {
        let url = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("Media", isDirectory: true)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        var copy = url
        try? copy.setResourceValues(values)
        return url
    }()
    static let temp: URL = {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("glitch", isDirectory: true)
        try? FileManager.default.removeItem(at: url)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }()

    /// Paths look like "m/abc.mov" (kept) or "t/abc.m4a" (temporary).
    static func url(_ path: String) -> URL? {
        let parts = path.split(separator: "/", maxSplits: 1).map(String.init)
        guard parts.count == 2, !parts[1].contains(".."), !parts[1].contains("/") else { return nil }
        return parts[0] == "m" ? media.appendingPathComponent(parts[1]) : parts[0] == "t" ? temp.appendingPathComponent(parts[1]) : nil
    }

    static func size(_ url: URL) -> Int { (try? url.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0 }
    static func type(_ url: URL) -> String { UTType(filenameExtension: url.pathExtension)?.preferredMIMEType ?? "application/octet-stream" }
}

/// Answers glitch://localhost/... with files from the app and from the media folder, in pieces when a video asks for a range.
final class FileServer: NSObject, WKURLSchemeHandler {
    private let queue = DispatchQueue(label: "glitch.files", qos: .userInitiated, attributes: .concurrent)
    var films: [String: Film] = [:] // main thread only
    private var live = Set<ObjectIdentifier>() // main thread only
    private let www = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let key = ObjectIdentifier(task)
        live.insert(key)
        let request = task.request
        if let path = request.url?.path, path.hasPrefix("/frame/") { return frame(task, key, request, films[String(path.dropFirst(7))]) }
        queue.async { [weak self] in self?.answer(task, key, request) }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { live.remove(ObjectIdentifier(task)) }

    /// One finished picture of an export. The answer comes when it is in the file, so the page never runs ahead.
    private func frame(_ task: WKURLSchemeTask, _ key: ObjectIdentifier, _ request: URLRequest, _ film: Film?) {
        queue.async { [self] in
            var problem: String?
            do {
                guard let film else { throw Problem("The export has ended.") }
                guard let body = request.httpBody ?? request.httpBodyStream.map(Self.read) else { throw Problem("A picture did not arrive.") }
                try film.add(body)
            } catch { problem = error.localizedDescription }
            let text = Data((problem ?? "ok").utf8)
            _ = send(key) {
                task.didReceive(HTTPURLResponse(url: request.url!, statusCode: problem == nil ? 200 : 500, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain; charset=utf-8", "Content-Length": "\(text.count)"])!)
                task.didReceive(text)
                task.didFinish()
                live.remove(key)
            }
        }
    }

    private static func read(_ stream: InputStream) -> Data {
        stream.open()
        defer { stream.close() }
        var data = Data(), part = [UInt8](repeating: 0, count: 1 << 20)
        while true {
            let n = stream.read(&part, maxLength: part.count)
            if n <= 0 { return data }
            data.append(part, count: n)
        }
    }

    /// Runs `work` on the main thread if the page still waits for this answer.
    private func send(_ key: ObjectIdentifier, _ work: () -> Void) -> Bool {
        DispatchQueue.main.sync {
            guard live.contains(key) else { return false }
            work()
            return true
        }
    }

    private func file(for url: URL) -> URL? {
        let path = url.path(percentEncoded: false)
        if path.hasPrefix("/media/") { return Store.url(String(path.dropFirst(7))) }
        let file = www.appendingPathComponent(path == "/" ? "index.html" : String(path.dropFirst())).standardizedFileURL
        return file.path.hasPrefix(www.standardizedFileURL.path) ? file : nil
    }

    private func answer(_ task: WKURLSchemeTask, _ key: ObjectIdentifier, _ request: URLRequest) {
        guard let url = request.url, let file = file(for: url), let handle = try? FileHandle(forReadingFrom: file) else {
            _ = send(key) {
                task.didReceive(HTTPURLResponse(url: request.url!, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Length": "0"])!)
                task.didFinish()
                live.remove(key)
            }
            return
        }
        defer { try? handle.close() }
        let total = Store.size(file)
        var first = 0, last = max(0, total - 1), status = 200
        if let range = request.value(forHTTPHeaderField: "Range"), range.hasPrefix("bytes=") {
            let ends = range.dropFirst(6).split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false).map(String.init)
            if let a = Int(ends[0]) {
                first = min(a, last)
                if ends.count > 1, let b = Int(ends[1]) { last = min(b, last) }
            } else if ends.count > 1, let tail = Int(ends[1]) {
                first = max(0, total - tail)
            }
            status = 206
        }
        let length = total == 0 ? 0 : last - first + 1
        var headers = ["Content-Type": Store.type(file), "Content-Length": "\(length)", "Accept-Ranges": "bytes", "Cache-Control": "no-cache", "Access-Control-Allow-Origin": "*"]
        if headers["Content-Type"] == "text/html" { headers["Content-Type"] = "text/html; charset=utf-8" }
        if status == 206 { headers["Content-Range"] = "bytes \(first)-\(last)/\(total)" }
        #if DEBUG
        if url.path.hasPrefix("/media/") { NSLog("GLITCH-NET %@ %@ -> %d %d-%d/%d", file.lastPathComponent, request.value(forHTTPHeaderField: "Range") ?? "whole", status, first, last, total) }
        #endif
        guard send(key, { task.didReceive(HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!) }) else { return }
        try? handle.seek(toOffset: UInt64(first))
        var left = length
        while left > 0 {
            guard let data = try? handle.read(upToCount: min(left, 512 * 1024)), !data.isEmpty else { break }
            left -= data.count
            guard send(key, { task.didReceive(data) }) else {
                #if DEBUG
                NSLog("GLITCH-NET %@ stopped with %d left", file.lastPathComponent, left)
                #endif
                return
            }
        }
        _ = send(key) {
            task.didFinish()
            live.remove(key)
        }
    }
}
