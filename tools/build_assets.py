#!/usr/bin/env python3
"""Bundle the web app (web/layout.html + css/js/json/media) into one offline HTML
and copy it into the Android assets folder.

Run from the repository root:  python3 tools/build_assets.py
Output: app/src/main/assets/loiq/index.html
"""
import json, re, sys
from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / 'web'
CO = WEB / 'compiled'
OUT = ROOT / 'app' / 'src' / 'main' / 'assets' / 'loiq' / 'index.html'

def read(p): return Path(p).read_text(encoding='utf-8')

def data(p):
    mime = {'.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
            '.jpg': 'image/jpeg', '.png': 'image/png'}[p.suffix]
    return 'data:' + mime + ';base64,' + b64encode(p.read_bytes()).decode()

def j(o):
    return json.dumps(o, separators=(',', ':'), ensure_ascii=False).replace('<', r'\u003c').replace('>', r'\u003e')

def num(p):
    m = re.sub(r'\D', '', p.stem)
    return int(m) if m else 0

def main():
    if not (CO / 'texts_full.json').exists():
        sys.exit('web/compiled/texts_full.json not found — keep the prebuilt asset instead.')
    out = read(WEB / 'layout.html')
    rep = {}
    fonts = {'Lora': 'Lora', 'Onest': 'Onest', 'SourceSerif4': 'Source Serif'}
    rep['FONTS'] = '\n'.join(
        '@font-face{font-family:"%s";font-style:normal;font-weight:400 700;font-display:swap;src:url(%s) format("woff2");}' % (n, data(CO / (k + '.woff2')))
        for k, n in fonts.items())
    imgs = {'hero': '.paint.heroArt', 'poetbook': '.b13 .coverArt', 'motherbook': '.b3 .coverArt,.paint.momArt',
            'lovebook': '.b11 .coverArt', 'homeland': '.b1 .coverArt,.paint.homeArt', 'tarona': '.b12 .coverArt',
            'endure': '.b4 .coverArt', 'days': '.b5 .coverArt', 'paths': '.b6 .coverArt', 'timebook': '.b2 .coverArt',
            'valley': '.poetBanner,.landscape,.wall', 'paper': '.papergrain,.b7 .coverArt,.b8 .coverArt,.b9 .coverArt',
            'splashface': '.splashFace'}
    files = {'paper': 'paper.jpg', 'splashface': 'photo19.webp'}
    rep['IMAGES'] = '\n'.join(s + '{background-image:url(' + data(CO / files.get(n, n + '.webp')) + ')}' for n, s in imgs.items())
    rep['CSS'] = read(WEB / 'style.css')
    rep['JS'] = read(WEB / 'app.js')
    rep['JS2'] = read(WEB / 'backbridge.js')
    ds = {p.stem: json.load(open(p, encoding='utf-8')) for p in CO.glob('*.json')}
    ds.pop('soundlinks', None)
    ds['texts'] = json.load(open(CO / 'texts_full.json', encoding='utf-8'))
    ds.pop('texts_full', None)
    ds['photos'] = {p.stem.replace('photo', ''): data(p) for p in sorted(CO.glob('photo*.webp'), key=num)}
    brand = ROOT / 'web' / 'brand.json'
    if brand.exists():
        ds['brand'] = json.load(open(brand, encoding='utf-8'))
    rep['DATA'] = j(ds)
    rep['AUDIO'] = j({p.stem.replace('track', ''): data(p) for p in sorted(CO.glob('track*.mp3'), key=num)})
    for k, v in rep.items():
        out = out.replace('@@' + k + '@@', v)
    if '@@' in out:
        sys.exit('Unreplaced placeholders remain')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(out, encoding='utf-8')
    print(OUT, round(OUT.stat().st_size / 1e6, 1), 'MB')

if __name__ == '__main__':
    main()
