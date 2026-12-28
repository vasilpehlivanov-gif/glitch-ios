import AVFoundation
import SwiftUI

@main
struct GlitchApp: App {
    init() {
        // music plays even when the ring switch is off
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: [])
    }

    var body: some Scene {
        WindowGroup { RootView() }
    }
}

/// The editor fills the screen. The glass bars float above it.
struct RootView: View {
    @StateObject private var bars = BarModel()

    var body: some View {
        GeometryReader { geo in
            ZStack {
                Color.black.ignoresSafeArea()
                EditorView(bars: bars).ignoresSafeArea()
                if #available(iOS 26.0, *), BarModel.glass {
                    GlassBars(model: bars)
                }
            }
            .onAppear { bars.insets = geo.safeAreaInsets }
            .onChange(of: geo.safeAreaInsets) { _, new in bars.insets = new }
        }
        .ignoresSafeArea(.keyboard)
        .preferredColorScheme(bars.scheme)
        .persistentSystemOverlays(bars.state.dock == nil && bars.state.bar == nil ? .hidden : .automatic)
    }
}
