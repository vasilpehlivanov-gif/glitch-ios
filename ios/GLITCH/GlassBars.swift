import SwiftUI
import UIKit

/// The bars in Apple's Liquid Glass. They bend and tint what moves below them and melt into each other when they change.
@available(iOS 26.0, *)
struct GlassBars: View {
    @ObservedObject var model: BarModel
    @Namespace private var glass

    var body: some View {
        VStack(spacing: 0) {
            if let bar = model.state.bar {
                GlassEffectContainer(spacing: 18) {
                    HStack(spacing: 8) {
                        ForEach(bar.left) { TopButton(item: $0, model: model, glass: glass) }
                        Spacer(minLength: 0)
                        ForEach(bar.right) { TopButton(item: $0, model: model, glass: glass) }
                    }
                }
                .padding(.horizontal, 12)
                .padding(.top, 5)
                .transition(.move(edge: .top).combined(with: .opacity))
            }
            Spacer(minLength: 0)
            if let dock = model.state.dock {
                GlassEffectContainer(spacing: 22) {
                    if dock.kind == "tabs" { TabDock(dock: dock, model: model, glass: glass) } else { ToolDock(dock: dock, model: model, glass: glass) }
                }
                .padding(.bottom, model.insets.bottom > 0 ? -10 : 8)
                .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .tint(model.accent)
    }
}

struct Symbol: View {
    let name: String
    var body: some View { Image(systemName: UIImage(systemName: name) == nil ? "sparkle" : name) }
}

@available(iOS 26.0, *)
private struct TopButton: View {
    let item: BarState.Item
    let model: BarModel
    let glass: Namespace.ID

    var body: some View {
        Button { model.tap(item.id) } label: {
            HStack(spacing: 7) {
                if !item.main { Symbol(name: item.sf).font(.system(size: 16, weight: .semibold)).contentTransition(.symbolEffect(.replace)) }
                if item.wide { Text(item.label).font(.system(size: 16, weight: .semibold)).contentTransition(.numericText()) }
            }
            .foregroundStyle(item.main ? Color.white : Color.primary)
            .padding(.horizontal, item.wide ? 16 : 0)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .glassEffect(item.main ? .regular.tint(model.accent).interactive() : .regular.interactive(), in: .capsule)
        .glassEffectID(item.id, in: glass)
        .disabled(item.off)
        .opacity(item.off ? 0.5 : 1)
        .accessibilityLabel(item.label)
        .accessibilityIdentifier(item.id)
    }
}

/// Edit, Explore, Settings. A drop of glass marks the open page; it can also be dragged.
@available(iOS 26.0, *)
private struct TabDock: View {
    let dock: BarState.Dock
    let model: BarModel
    let glass: Namespace.ID
    @State private var finger: CGFloat?
    private let item = CGSize(width: 98, height: 56)

    private var index: Int { dock.items.firstIndex { $0.on } ?? 0 }
    private var dropX: CGFloat {
        let last = CGFloat(dock.items.count - 1) * item.width
        guard let finger else { return CGFloat(index) * item.width }
        return min(max(finger - item.width / 2, 0), last)
    }

    var body: some View {
        ZStack(alignment: .leading) {
            Capsule()
                .fill(.primary.opacity(0.11))
                .frame(width: item.width, height: item.height)
                .scaleEffect(finger == nil ? 1 : 1.12)
                .offset(x: dropX)
                .animation(.spring(response: 0.38, dampingFraction: 0.68), value: dropX)
                .animation(.spring(response: 0.3, dampingFraction: 0.6), value: finger == nil)
            HStack(spacing: 0) {
                ForEach(Array(dock.items.enumerated()), id: \.element.id) { i, tab in
                    let lit = finger == nil ? tab.on : Int((dropX + item.width / 2) / item.width) == i
                    VStack(spacing: 3) {
                        Symbol(name: tab.sf).font(.system(size: 20, weight: .semibold)).symbolEffect(.bounce, value: tab.on)
                        Text(tab.label).font(.system(size: 11, weight: .semibold))
                    }
                    .foregroundStyle(lit ? model.accent : Color.primary)
                    .frame(width: item.width, height: item.height)
                    .contentShape(.capsule)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(tab.label)
                    .accessibilityIdentifier(tab.id)
                    .accessibilityAddTraits(tab.on ? [.isButton, .isSelected] : .isButton)
                    .accessibilityAction { model.tap(tab.id) }
                }
            }
        }
        .padding(5)
        .glassEffect(.regular.interactive(), in: .capsule)
        .glassEffectID("dock", in: glass)
        .gesture(
            DragGesture(minimumDistance: 0)
                .onChanged { finger = $0.location.x - 5 }
                .onEnded { value in
                    let i = min(max(Int((value.location.x - 5) / item.width), 0), dock.items.count - 1)
                    finger = nil
                    model.tap(dock.items[i].id)
                }
        )
    }
}

/// Tools for the whole video, or for the selected clip, title or effect.
@available(iOS 26.0, *)
private struct ToolDock: View {
    let dock: BarState.Dock
    let model: BarModel
    let glass: Namespace.ID

    var body: some View {
        HStack(spacing: 8) {
            if dock.back == true {
                Button { model.tap("back") } label: {
                    Image(systemName: "chevron.left").font(.system(size: 19, weight: .semibold)).frame(width: 50, height: 66).contentShape(.capsule)
                }
                .buttonStyle(.plain)
                .glassEffect(.regular.interactive(), in: .capsule)
                .glassEffectID("back", in: glass)
                .accessibilityLabel("Back")
                .accessibilityIdentifier("back")
            }
            ScrollView(.horizontal) {
                HStack(spacing: 0) {
                    ForEach(Array(dock.items.enumerated()), id: \.element.id) { i, tool in
                        ToolButton(tool: tool, index: i, model: model)
                    }
                }
                .padding(.horizontal, 8)
            }
            .scrollIndicators(.hidden)
            .id(dock.key)
            .frame(height: 66)
            .clipShape(.capsule)
            .glassEffect(.regular, in: .capsule)
            .glassEffectID("dock", in: glass)
        }
        .padding(.horizontal, 10)
    }
}

@available(iOS 26.0, *)
private struct ToolButton: View {
    let tool: BarState.Item
    let index: Int
    let model: BarModel
    @State private var shown = false
    @State private var taps = 0

    var body: some View {
        Button {
            taps += 1
            model.tap(tool.id)
        } label: {
            VStack(spacing: 5) {
                Symbol(name: tool.sf).font(.system(size: 20, weight: .medium)).frame(height: 24).symbolEffect(.bounce, value: taps)
                Text(tool.label).font(.system(size: 11, weight: .medium)).lineLimit(1).fixedSize()
            }
            .foregroundStyle(tool.on ? model.accent : Color.primary)
            .frame(minWidth: 66, minHeight: 66)
            .padding(.horizontal, 3)
            .contentShape(.rect)
        }
        .buttonStyle(ToolPress())
        .disabled(tool.off)
        .opacity(tool.off ? 0.4 : 1)
        .scaleEffect(shown || model.state.calm ? 1 : 0.5)
        .offset(y: shown || model.state.calm ? 0 : 26)
        .opacity(shown || model.state.calm ? 1 : 0)
        .onAppear { withAnimation(.spring(response: 0.42, dampingFraction: 0.62).delay(Double(min(index, 8)) * 0.024)) { shown = true } }
        .accessibilityIdentifier(tool.id)
    }
}

private struct ToolPress: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.scaleEffect(configuration.isPressed ? 0.82 : 1).animation(.spring(response: 0.26, dampingFraction: 0.55), value: configuration.isPressed)
    }
}
