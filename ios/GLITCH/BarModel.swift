import SwiftUI

/// What the page wants to see in the bars. See mobile/web/js/chrome.js.
struct BarState: Decodable, Equatable {
    struct Item: Decodable, Equatable, Identifiable {
        var id: String
        var label: String
        var sf: String
        var on: Bool
        var off: Bool
        var main: Bool
        var wide: Bool
    }
    struct Bar: Decodable, Equatable {
        var left: [Item]
        var right: [Item]
    }
    struct Dock: Decodable, Equatable {
        var kind: String
        var key: String
        var back: Bool?
        var items: [Item]
    }
    var theme = "system"
    var accent = "#ff2e4d"
    var calm = false
    var bar: Bar?
    var dock: Dock?
}

@MainActor
final class BarModel: ObservableObject {
    @Published var state = BarState()
    @Published var insets = EdgeInsets() { didSet { if insets != oldValue { sendInsets() } } }
    /// Real glass needs iOS 26. Older iPhones get bars drawn by the page.
    static let glass: Bool = {
        #if DEBUG
        if ProcessInfo.processInfo.environment["GLITCH_PLAIN"] != nil { return false }
        #endif
        if #available(iOS 26.0, *) { return true }
        return false
    }()
    var run: (String) -> Void = { _ in }

    var scheme: ColorScheme? { state.theme == "dark" ? .dark : state.theme == "light" ? .light : nil }
    var accent: Color { Color(hex: state.accent) }

    /// Space the page keeps free for the bars. Before iOS 26 the page draws the bars itself.
    var insetInfo: [String: Any] {
        var info: [String: Any] = ["top": insets.top, "bottom": insets.bottom, "bar": 54, "dock": 78]
        info["glass"] = Self.glass
        return info
    }

    func sendInsets() {
        guard let data = try? JSONSerialization.data(withJSONObject: insetInfo), let text = String(data: data, encoding: .utf8) else { return }
        run("window.glitchInsets && window.glitchInsets(\(text))")
    }

    func tap(_ id: String) { run("window.glitchTap(\"\(id)\")") }

    func update(_ json: String) {
        guard let new = try? JSONDecoder().decode(BarState.self, from: Data(json.utf8)), new != state else { return }
        if new.calm { state = new } else { withAnimation(.spring(response: 0.42, dampingFraction: 0.74)) { state = new } }
    }
}

extension Color {
    init(hex: String) {
        let n = UInt32(hex.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) ?? 0xFF2E4D
        self.init(red: Double(n >> 16 & 255) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255)
    }
}
