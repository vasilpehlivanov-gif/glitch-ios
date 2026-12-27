#!/usr/bin/env python3
"""Joins the shared engine (web/src) and the phone interface (mobile/web) into one page.   build_mobile.py [out dir]"""
import json, re, shutil, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
PC, PHONE = ROOT / 'web/src/js', ROOT / 'mobile/web'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'mobile/dist'
FIRST = ['compat']
SHARED = ['core', 'fx/core', 'fx/track', 'fx/lab', 'fx/glitch', 'fx/retro', 'fx/color', 'fx/light', 'fx/distort', 'fx/style', 'fx/overlay', 'fx/music', 'fx/film', 'fx/screen', 'fx/warp', 'transitions', 'anim', 'anim_more', 'engine', 'text', 'render', 'media', 'export', 'fonts',
          'ui/base', 'ui/settings', 'ui/shaders', 'ui/motion', 'ui/loading', 'ui/splash', 'ui/projects', 'ui/home', 'ui/menus', 'ui/content', 'ui/state', 'ui/player', 'ui/commands', 'ui/timeline', 'ui/library', 'ui/titles', 'ui/inspector', 'ui/helper', 'ui/dialogs']
LAST = ['bridge', 'timeline', 'sheets', 'chrome', 'exportview', 'home', 'app']
# wording: a phone is tapped, not clicked
WORDS = [(r'\b[Tt]his PC\b', 'this iPhone'), (r'\b[Tt]his computer\b', 'this iPhone'), ('Install the latest Windows updates and graphics driver, then try again.', 'Update iOS, then try again.'), (r'\bClick to listen\. Press \+', 'Tap to listen. Press +'), (r'\bClicking a card\b', 'Tapping a card'), (r'\bClick an? ', 'Tap a '), (r'\bclick an? ', 'tap a '), (r'\bClick again\b', 'Tap again'), ('Click to change.', 'Tap to change.'), ('It is in your Downloads folder.', ''), ('Shift+Delete', 'Delete'), (r' Drag its edges on the timeline to change the length\.', '')]


def main():
    fonts = json.loads((ROOT / 'web/fonts.json').read_text(encoding='utf-8'))
    parts = [(PHONE / 'js/compat.js').read_text(encoding='utf-8'), 'const FONT_LIST=' + json.dumps(fonts, ensure_ascii=False, separators=(',', ':')) + ';']
    for name in SHARED:
        t = (PC / f'{name}.js').read_text(encoding='utf-8')
        for a, b in WORDS: t = re.sub(a, b, t)
        parts.append(re.sub(r"(['`>])this iPhone", r'\1This iPhone', t))
    parts += [(PHONE / f'js/{n}.js').read_text(encoding='utf-8') for n in LAST]
    js = "'use strict';\n" + '\n'.join(p.replace("'use strict';", '', 1) for p in parts)
    if '</script' in js.lower(): sys.exit('the script contains a closing script tag')
    page = (PHONE / 'page.html').read_text(encoding='utf-8').replace('/*CSS*/', (PHONE / 'phone.css').read_text(encoding='utf-8')).replace('/*JS*/', js)
    if OUT.exists(): shutil.rmtree(OUT)
    (OUT / 'fonts').mkdir(parents=True); (OUT / 'licenses').mkdir(); (OUT / 'index.html').write_text(page, encoding='utf-8')
    for f in fonts: shutil.copy2(ROOT / 'web/fonts' / f['file'], OUT / 'fonts' / f['file'])
    for f in (ROOT / 'web/licenses').glob('*.txt'): shutil.copy2(f, OUT / 'licenses' / f.name)
    print(f'built {OUT}/index.html ({len(page) // 1024} KB), {len(fonts)} fonts')


main()
