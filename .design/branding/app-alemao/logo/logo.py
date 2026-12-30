"""Draws the logo directions as SVG files and one overview page. python3 logo.py
Direction A is the logo. With CHROME=/path/to/chrome it also draws the app icons from it into app/assets."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
here = Path(__file__).resolve().parent
F = TTFont(here.parents[3] / 'app/assets/fonts/LibreCaslonCondensed-Medium.ttf')
GS, CM, UPM = F.getGlyphSet(), F.getBestCmap(), F['head'].unitsPerEm
INK, W, RED, BROWN, YEL, MINT, SKY, ROSE = '#1F1C1A', '#FFFFFF', '#DC3F4A', '#84412C', '#FFD56B', '#A8E0BD', '#A2D2F4', '#F8C5D6'

def word(text, x, y, size, fill=INK, track=0):
    k, out = size / UPM, ''
    for ch in text:
        g = CM[ord(ch)]; p = SVGPathPen(GS, lambda v: f'{v:.0f}'); GS[g].draw(p)
        out += f'<path transform="translate({x:.1f} {y}) scale({k:.5f} {-k:.5f})" d="{p.getCommands()}" fill="{fill}"/>'
        x += GS[g].width * k + track
    return out, x

def eye(x, y, r=1, look=2, dark=INK, white=W):
    return f'<ellipse cx="{x}" cy="{y}" rx="{13*r}" ry="{18*r}" fill="{white}"/><ellipse cx="{x+look*r}" cy="{y+2*r}" rx="{5.5*r}" ry="{8*r}" fill="{dark}"/>'

# A: the Dackel carries the name. Origin: chest at x=0, back at y=0, facing right.
def head(col=BROWN, ear=INK, dark=INK, collar=RED, white=W):
    return (f'<path d="M-46 52 C-40 20 -30 -20 -14 -52 C-4 -80 22 -96 50 -88 C66 -84 74 -72 92 -66 L136 -54 C150 -50 150 -32 136 -30 L78 -26 C56 -24 46 -10 42 12 C38 36 34 52 18 66 Z" fill="{col}"/>'
            f'<path d="M-24 -12 L44 6 L40 24 L-30 6 Z" fill="{collar}"/><ellipse cx="142" cy="-46" rx="11" ry="9" fill="{ear}"/>'
            f'<path d="M100 -38 q12 5 24 0" stroke="{dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
            + eye(55, -62, .78, 4, dark, white) +
            f'<path d="M14 -84 C-14 -84 -34 -50 -36 -14 C-38 16 -6 22 6 -4 C16 -28 30 -58 14 -84 Z" fill="{ear}"/>')
EAR = 'M14 -84 C-14 -84 -34 -50 -36 -14 C-38 16 -6 22 6 -4 C16 -28 30 -58 14 -84 Z'
# In one color the ear needs a line around it, or the head looks like a duck.
ear_line = lambda col: f'<path d="{EAR}" fill="none" stroke="{col}" stroke-width="6"/>'
neck = lambda col: f'<path d="M-36 -10 C-42 40 -84 110 -170 230 H66 C66 140 50 70 42 8 Z" fill="{col}"/>'
def dog(length, col=BROWN, ear=INK, dark=INK, collar=RED, white=W):
    x0 = -length
    legs = ''.join(f'<path d="M{x} 60 h30 v46 h12 q6 0 6 10 h-44 q-4 0 -4 -6 Z" fill="{col}"/>' for x in (x0 + 8, x0 + 58, -62, -12))
    tail = f'<path d="M{x0+14} 22 C{x0-24} 14 {x0-40} -18 {x0-34} -52" stroke="{col}" stroke-width="13" fill="none" stroke-linecap="round"/>'
    body = f'<path d="M{x0+30} 0 H-20 C20 0 34 24 34 48 C34 72 18 84 -10 84 H{x0+34} C{x0-14} 84 {x0-14} 0 {x0+30} 0 Z" fill="{col}"/>'
    return tail + legs + body + head(col, ear, dark, collar, white)

# B: the letter D is one of the cast. Origin: top left of the body, 190 high, feet at y=218.
def mister(body=INK, white=W, shoe=RED, legs=True, scarf=RED):
    b = f'<path d="M0 0 H56 C114 0 146 38 146 95 C146 152 114 190 56 190 H0 Z" fill="{body}"/>'
    l = (f'<path d="M34 186 V212 M86 184 V210" stroke="{body}" stroke-width="11" fill="none"/>'
         f'<path d="M28 206 h12 c4 8 16 8 24 12 h-36 Z" fill="{shoe}"/><path d="M80 204 h12 c4 8 16 10 24 14 h-36 Z" fill="{shoe}"/>') if legs else ''
    return l + b + eye(56, 72, 1.3, 5, body, white) + eye(100, 72, 1.3, 5, body, white) + f'<path d="M58 126 q20 17 42 2" stroke="{white}" stroke-width="6" fill="none" stroke-linecap="round"/>'

def blob(cx, cy, r, fill=W):
    return f'<path transform="translate({cx} {cy}) scale({r/100})" fill="{fill}" d="M4 -100 C62 -102 101 -56 99 2 C98 60 58 99 0 99 C-60 100 -101 58 -99 -2 C-98 -58 -54 -98 4 -100 Z"/>'

def lock_a(mono=None):
    w, x = word('Dran', 0, 0, 250, mono or INK)
    L = x + 46
    d = dog(L, *( [mono, mono, 'none', 'none', 'none'] if mono else []))
    if mono: d = dog(L, mono, mono, BG[mono], BG[mono], BG[mono]) + ear_line(BG[mono])
    return f'<g transform="translate(60 200)">{w}<g transform="translate({x+40:.0f} 8)">{d}</g></g>', x + 280, 350
BG = {INK: W, W: INK}
def lock_b(mono=None):
    c = mono or INK
    w, x = word('ran', 164, 218, 330, c)
    return f'<g transform="translate(30 30)">{mister(c, BG[c], mono or RED)}{w}</g>', x + 60, 280
def lock_c(mono=None):
    out = ''
    for i, (ch, col, rot, dy) in enumerate(zip('Dran', (YEL, MINT, SKY, ROSE), (-7, 3, -2, 4), (-26, 6, 0, 8))):
        z = 150 if ch == 'D' else 176; g, x = word(ch, 0, 0, z); g, _ = word(ch, -x / 2, 52 if ch == 'D' else 40, z, BG[mono] if mono else INK)
        out += f'<g transform="translate({100+i*138} {150+dy}) rotate({rot})"><rect x="-62" y="-88" width="124" height="176" rx="22" fill="{mono or col}"/>{"" if mono else blob(0,0,50)}{g}</g>'
    return out, 614, 290
def icon(kind, mono=None):
    """A 200 x 200 square; the phone cuts it to its own shape, so everything stays inside the middle."""
    c = mono or INK; bg = BG[c] if mono else YEL
    base = f'<rect width="200" height="200" fill="{bg}"/>' + ('' if mono else blob(100, 100, 74))
    if kind == 'a': art = f'<g transform="translate(74 124) scale(.66)">{neck(mono or BROWN)}{head(*([c, c, bg, bg, bg] if mono else []))}{ear_line(bg) if mono else ""}</g>'
    if kind == 'b': art = f'<g transform="translate(55 36) scale(.62)">{mister(c, bg if mono else W, mono or RED)}</g>'
    if kind == 'c':
        g, x = word('D', 0, 0, 124); g, _ = word('D', -x / 2, 43, 124, bg if mono else c)
        art = f'<g transform="translate(100 100) rotate(-7)"><rect x="-46" y="-64" width="92" height="128" rx="16" fill="{mono or YEL}"/>{g}</g>'
        if not mono: base = f'<rect width="200" height="200" fill="{SKY}"/>' + blob(100, 100, 78)
    return base + art
def svg(inner, w, h, style=''): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" style="{style}">{inner}</svg>'
LOCK = dict(a=lock_a, b=lock_b, c=lock_c)
cols = ''
for k, name, bg in (('a', 'A  Der lange Dran', YEL), ('b', 'B  Herr D', MINT), ('c', 'C  Vier Karten', '#FFFDF8')):
    (here / f'{k}-logo.svg').write_text(svg(*LOCK[k]())); (here / f'{k}-icon.svg').write_text(svg(icon(k), 200, 200))
    ic = lambda px, r='50%', m=None: svg(icon(k, m), 200, 200, f'width:{px}px;height:{px}px;border-radius:{r};flex:none')
    cols += f'''<section><h2>{name}</h2><div class="big" style="background:{bg}">{svg(*LOCK[k](), 'width:86%;max-height:220px')}</div>
<div class="row">{ic(150)}{ic(110,'26%')}{ic(48)}{ic(28)}{ic(18)}</div>
<div class="two"><div>{svg(*LOCK[k](INK),'width:80%;max-height:90px')}</div><div style="background:{INK}">{svg(*LOCK[k](W),'width:80%;max-height:90px')}</div></div></section>'''
(here / 'overview.html').write_text(f'''<!doctype html><meta charset="utf-8"><style>*{{box-sizing:border-box;margin:0}}body{{width:1680px;padding:36px;background:#FFFDF8;display:flex;gap:28px;font:600 24px system-ui;color:{INK}}}section{{flex:1}}h2{{font-size:26px;margin-bottom:14px}}.big{{height:320px;border-radius:30px;display:grid;place-items:center;border:1px solid #EFEAE1}}.row{{display:flex;align-items:center;gap:20px;margin:26px 0}}.two{{display:flex;gap:14px}}.two div{{flex:1;height:130px;border-radius:20px;display:grid;place-items:center;border:1px solid #EFEAE1}}</style>{cols}''')

# The app icons. Android shows only the middle 72 of 108 parts, so those pictures are drawn on a larger square.
import os, subprocess, tempfile
if os.environ.get('CHROME'):
    place = lambda inner: f'<g transform="translate(74 124) scale(.66)">{inner}</g>'
    pet, sun = place(neck(BROWN) + head()), blob(100, 100, 74)
    field = f'<rect x="-50" y="-50" width="300" height="300" fill="{YEL}"/>'
    cut = place(neck('#fff') + head('#fff', '#fff', '#000', '#000', '#000') + ear_line('#000'))
    mono = f'<mask id="m" maskUnits="userSpaceOnUse" x="-50" y="-50" width="300" height="300">{cut}</mask><rect x="-50" y="-50" width="300" height="300" fill="#000" mask="url(#m)"/>'
    near, far = '0 0 200 200', '-50 -50 300 300'
    for name, px, box, inner in (('icon', 1024, near, field + sun + pet), ('favicon', 48, near, field + sun + pet), ('android-icon-background', 1024, far, field + sun),
                                 ('android-icon-foreground', 1024, far, pet), ('splash-icon', 1024, far, sun + pet), ('android-icon-monochrome', 1024, far, mono)):
        with tempfile.TemporaryDirectory() as tmp:
            page = Path(tmp) / 'p.html'
            page.write_text(f'<meta charset="utf-8"><style>*{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="{box}">{inner}</svg>')
            subprocess.run([os.environ['CHROME'], '--headless', '--hide-scrollbars', '--default-background-color=00000000', f'--window-size={px},{px}', f"--screenshot={here.parents[3] / 'app/assets' / (name + '.png')}", page.as_uri()], check=True, stderr=subprocess.DEVNULL)
