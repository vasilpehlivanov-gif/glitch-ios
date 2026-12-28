#if DEBUG
import Foundation
import WebKit

/// Only in test builds: runs a script from the Documents folder and asks the computer outside for screenshots.
@MainActor
enum SelfTest {
    static let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    private static var started = false

    static func start(_ web: WKWebView?) {
        guard !started, let script = try? String(contentsOf: folder.appendingPathComponent("test.js"), encoding: .utf8) else { return }
        started = true
        web?.evaluateJavaScript(script) { _, error in if let error { log("script " + error.localizedDescription) } }
    }

    /// The same check on a page opened straight from a file.
    static var second: WKWebView?
    static func filePage(_ bridge: Bridge, _ web: WKWebView?) {
        let config = WKWebViewConfiguration()
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "glitch")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        config.setValue(true, forKey: "allowUniversalAccessFromFileURLs")
        let view = WKWebView(frame: web?.bounds ?? .zero, configuration: config)
        second = view
        web?.superview?.addSubview(view)
        view.loadFileURL(folder.appendingPathComponent("page.html"), allowingReadAccessTo: folder)
    }

    static func log(_ text: String) {
        let url = folder.appendingPathComponent("log.txt"), line = Data((text + "\n").utf8)
        if let handle = try? FileHandle(forWritingTo: url) { handle.seekToEndOfFile(); handle.write(line); try? handle.close() } else { try? line.write(to: url) }
    }

    static func shot(_ name: String) async {
        let want = folder.appendingPathComponent("shot-want"), done = folder.appendingPathComponent("shot-done")
        try? FileManager.default.removeItem(at: done)
        try? Data(name.utf8).write(to: want, options: .atomic)
        for _ in 0..<100 where !FileManager.default.fileExists(atPath: done.path) { try? await Task.sleep(nanoseconds: 100_000_000) }
    }
}
#endif
