# GLITCH for iPhone

The GLITCH music video editor, made for touch, with Liquid Glass bars on iOS 26.

**Get the app:** open [Releases](../../releases) and download `GLITCH.ipa`. Install it with AltStore, SideStore or Sideloadly. It needs iOS 17 or newer.

GitHub builds the app again after every change (see the Actions tab). Screenshots from the last test in the iPhone simulator are on the `test-results` branch.

| Folder | What is inside |
| --- | --- |
| `web/` | The engine shared with the PC app: effects, transitions, animations, titles, fonts |
| `mobile/web/` | The touch interface |
| `ios/` | The iPhone app: glass bars, Photos, sound, saving |
| `tools/` | `build_mobile.py` joins the engine and the interface, `make_xcodeproj.py` writes the Xcode project |

The fonts belong to their makers. Their licenses are in `web/licenses`.
