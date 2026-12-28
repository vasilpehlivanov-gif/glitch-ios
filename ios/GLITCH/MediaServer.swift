import Foundation
import Network

/// Hands videos to the page the way a normal web server would, only inside this iPhone (127.0.0.1).
/// Apple's video player reads much further ahead from here than from an app's own address scheme.
final class MediaServer {
    static let shared = MediaServer()
    private let queue = DispatchQueue(label: "glitch.media", qos: .userInitiated, attributes: .concurrent)
    private let secret = UUID().uuidString.lowercased()
    private var listener: NWListener?
    private(set) var base: String?

    /// Starts the server, or starts it again after iOS has closed it in the background.
    func start() async -> String? {
        if let listener, case .ready = listener.state { return base }
        listener?.cancel()
        let settings = NWParameters.tcp
        let old = base.flatMap { URL(string: $0)?.port }.flatMap { NWEndpoint.Port(rawValue: UInt16($0)) }
        settings.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: old ?? .any)
        settings.allowLocalEndpointReuse = true
        guard let new = try? NWListener(using: settings) else { return nil }
        listener = new
        new.newConnectionHandler = { [weak self] link in
            guard let self else { return }
            link.start(queue: self.queue)
            self.listen(link, Data())
        }
        let ok: Bool = await withCheckedContinuation { done in
            var told = false
            new.stateUpdateHandler = { state in
                switch state {
                case .ready: if !told { told = true; done.resume(returning: true) }
                case .failed, .cancelled: if !told { told = true; done.resume(returning: false) }
                default: break
                }
            }
            new.start(queue: DispatchQueue(label: "glitch.media.state"))
        }
        guard ok, let port = new.port else { return nil }
        base = "http://127.0.0.1:\(port.rawValue)/\(secret)/"
        return base
    }

    private func listen(_ link: NWConnection, _ before: Data) {
        link.receive(minimumIncompleteLength: 1, maximumLength: 16384) { [weak self] data, _, ended, error in
            guard let self, error == nil, let data, !data.isEmpty else { return link.cancel() }
            var all = before
            all.append(data)
            if let end = all.range(of: Data("\r\n\r\n".utf8)) {
                self.answer(link, String(decoding: all[..<end.lowerBound], as: UTF8.self), Data(all[end.upperBound...]))
            } else if all.count > 65536 || ended { link.cancel() } else { self.listen(link, all) }
        }
    }

    private func answer(_ link: NWConnection, _ head: String, _ rest: Data) {
        let lines = head.components(separatedBy: "\r\n"), first = lines[0].split(separator: " ")
        guard first.count > 1, let path = String(first[1]).removingPercentEncoding, path.hasPrefix("/\(secret)/"), let file = Store.url(String(path.dropFirst(secret.count + 2))), let handle = try? FileHandle(forReadingFrom: file) else {
            return link.send(content: Data("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".utf8), completion: .contentProcessed { _ in link.cancel() })
        }
        let total = Store.size(file)
        var from = 0, to = max(0, total - 1), partial = false
        if let line = lines.first(where: { $0.lowercased().hasPrefix("range:") }), let eq = line.firstIndex(of: "=") {
            let ends = line[line.index(after: eq)...].split(separator: "-", maxSplits: 1, omittingEmptySubsequences: false).map { Int($0.trimmingCharacters(in: .whitespaces)) }
            if let a = ends[0] { from = min(a, to); if ends.count > 1, let b = ends[1] { to = min(b, to) } } else if ends.count > 1, let tail = ends[1] { from = max(0, total - tail) }
            partial = true
        }
        let length = total == 0 ? 0 : to - from + 1
        var text = "HTTP/1.1 \(partial ? "206 Partial Content" : "200 OK")\r\nContent-Type: \(Store.type(file))\r\nContent-Length: \(length)\r\nAccept-Ranges: bytes\r\nAccess-Control-Allow-Origin: *\r\nCross-Origin-Resource-Policy: cross-origin\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n"
        if partial { text += "Content-Range: bytes \(from)-\(to)/\(total)\r\n" }
        #if DEBUG
        NSLog("GLITCH-WEB %@ %d-%d/%d", file.lastPathComponent, from, to, total)
        #endif
        try? handle.seek(toOffset: UInt64(from))
        link.send(content: Data((text + "\r\n").utf8), completion: .contentProcessed { [weak self] error in
            if error != nil || first[0] == "HEAD" { try? handle.close() }
            if error != nil { return link.cancel() }
            if first[0] == "HEAD" { self?.listen(link, rest) } else { self?.pour(link, handle, length, rest) }
        })
    }

    private func pour(_ link: NWConnection, _ handle: FileHandle, _ left: Int, _ rest: Data) {
        guard left > 0, let data = try? handle.read(upToCount: min(left, 256 * 1024)), !data.isEmpty else {
            try? handle.close()
            return left > 0 ? link.cancel() : listen(link, rest)
        }
        link.send(content: data, completion: .contentProcessed { [weak self] error in
            if error != nil { try? handle.close(); return link.cancel() }
            self?.pour(link, handle, left - data.count, rest)
        })
    }
}
