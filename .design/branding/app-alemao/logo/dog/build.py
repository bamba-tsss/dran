# -*- coding: utf-8 -*-
"""Writes every logo file. python3 build.py   With CHROME=/path/to/chrome also the PNGs; with APP=1 the icons also go into the app."""
import base64,os,subprocess,tempfile,math,sys,json,re
from pathlib import Path
sys.dont_write_bytecode=True
from word import word
here=Path(__file__).resolve().parent; root=here.parents[4]; INK,YEL='#1F1C1A','#FFD56B'
S=json.loads((here/'shapes.json').read_text())              # the owner's three drawings as curves, made by trace.py
C=dict(brown='#9E4924',dark='#893A1C',black='#000000',white='#FFFFFF',red='#EC2F2E')
def draw(k,ink=None): return ''.join(f'<path fill="{ink or C[c]}" fill-rule="evenodd" d="{d}"/>' for c,d in S[k])
line=lambda:draw('line')            # with outline: the logo and the app icon, at every size
def mascot(floor=True):
    """The owner's illustration itself, cut out along a curve (cut_mascot.py). The floor shadow is a shape of its own, see-through on any ground."""
    pic=base64.b64encode((here/'mascot.jpg').read_bytes()).decode(); cut=json.loads((here/'mascot-cut.json').read_text())
    return ('<ellipse id="floor" cx="1051" cy="1843" rx="649" ry="55" opacity=".22"/>' if floor else '')+f'<clipPath id="cut"><path clip-rule="evenodd" d="{cut}"/></clipPath><image clip-path="url(#cut)" x="300" y="110" width="1450" height="1820" href="data:image/jpeg;base64,{pic}"/>'
mono=lambda c='#000000':draw('mono',c)     # one color
pts=[tuple(map(float,m)) for m in re.findall(r'(-?[\d.]+) (-?[\d.]+)',''.join(d for _,d in S['line']))]
def at(g,x,y,r,cx=1042,cy=1020):
    """Puts the dog into a circle of radius r around x,y. cx decides which part of him counts as the middle."""
    k=r/max(math.dist(p,(cx,cy)) for p in pts); return f'<g transform="translate({x-cx*k:.2f} {y-cy*k:.2f}) scale({k:.5f})">{g}</g>'
def file(name,g,w,h,bg=None): 
    (here/f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}">'+(f'<rect width="{w:g}" height="{h:g}" fill="{bg}"/>' if bg else '')+g+'</svg>\n')
crop=lambda g:f'<g transform="translate(-300 -110)">{g}</g>'; CW,CH=1450,1820
file('dog',crop(line()),CW,CH); file('mascot',crop(mascot()),CW,CH)
for n,k in (('dog-ink','mono'),('dog-ink-48','mono-48'),('dog-ink-24','mono-24')): file(n,crop(draw(k,'#000000')),CW,CH)
file('dog-white',crop(mono('#FFFFFF')),CW,CH)
g,w=word(); file('word',f'<g transform="translate(20 765)">{g}</g>',w+40,790)
g,w=word('#FFFFFF'); file('word-white',f'<g transform="translate(20 765)">{g}</g>',w+40,790)
def lock(ink=INK,bg=None,dog=None,tile=YEL):
    """The dog sits on his own tile: he is the sign beside the name, never its first letter."""
    g,w=word(ink); t=f'<rect width="1000" height="1000" rx="240" fill="{tile}"/>'+at(dog,500,500,468)
    return t+f'<g transform="translate(1210 {500+372})">{g}</g>',1210+w,1000
file('logo',*lock(dog=line())); file('logo-on-dark',*lock('#FFFFFF',dog=line()))
file('logo-ink',*lock(dog=mono('#FFFFFF'),tile=INK)); file('logo-white',*lock('#FFFFFF',dog=mono(INK),tile='#FFFFFF'))
g,w=word(); k=.62; W=max(CW,w*k)                             # the mascot with the name: below him, or beside him on the same floor
file('mascot-above',f'<g transform="translate({(W-CW)/2:.0f} 0)">{crop(mascot())}</g><g transform="translate({(W-w*k)/2:.0f} 2420) scale({k})">{g}</g>',W,2440)
k=1.05; file('mascot-beside',f'<g transform="translate(0 1752) scale({k})">{g}</g><g transform="translate({w*k+110:.0f} 0)">{crop(mascot())}</g>',w*k+110+CW,CH)
if os.environ.get('CHROME'):
    def png(out,px,py,inner,box,bg=None):
        with tempfile.TemporaryDirectory() as t:
            f=Path(t)/'p.html'; f.write_text(f'<meta charset="utf-8"><style>*{{margin:0}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{py}" viewBox="{box}">'+(f'<rect x="-2000" y="-2000" width="9000" height="9000" fill="{bg}"/>' if bg else '')+inner+'</svg>')
            subprocess.run([os.environ['CHROME'],'--headless','--hide-scrollbars','--default-background-color=00000000',f'--window-size={px},{py}',f'--screenshot={out}',f.as_uri()],check=True,stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL)
    (here/'app').mkdir(exist_ok=True); A=here/'app'
    # Android: 108 parts, 72 visible, a circle of 66 is never cut. The dog stays inside it.
    D='0 0 108 108'; tile=at(line(),100,100,93)
    png(A/'icon.png',1024,1024,tile,'0 0 200 200',YEL); png(A/'favicon.png',48,48,at(line(),100,100,96),'0 0 200 200',YEL)
    png(A/'android-icon-background.png',1024,1024,'',D,YEL); png(A/'android-icon-foreground.png',1024,1024,at(line(),54,54,32.5,1110),D)
    png(A/'android-icon-monochrome.png',1024,1024,at(draw('mono-48','#000000'),54,54,32.5,1110),D)
    png(A/'splash-icon.png',1024,1024,at(line(),54,54,32.5,1110),D); png(A/'notification-icon.png',96,96,at(draw('mono-24','#FFFFFF'),12,12,11.8),'0 0 24 24')
    png(here/'mascot.png',1450,1820,crop(mascot()),'0 0 1450 1820')
    if os.environ.get('APP'):
        import shutil
        for f in A.glob('*.png'): shutil.copy(f,root/'app/assets'/f.name)
