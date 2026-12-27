import SwiftUI
import WebKit

/// The editor itself: the same engine as the PC app, running from files inside the app. Nothing is loaded from the internet.
struct EditorView: UIViewRepresentable {
    let bars: BarModel

    func makeCoordinator() -> Bridge { Bridge(bars: bars) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(context.coordinator.files, forURLScheme: "glitch")
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "glitch")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.suppressesIncrementalRendering = true
        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.backgroundColor = .black
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.scrollView.isScrollEnabled = false
        web.allowsLinkPreview = false
        web.isInspectable = true
        web.navigationDelegate = context.coordinator
        context.coordinator.web = web
        bars.run = { [weak web] script in web?.evaluateJavaScript(script, completionHandler: nil) }
        web.load(URLRequest(url: URL(string: "glitch://localhost/index.html")!))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}
}
