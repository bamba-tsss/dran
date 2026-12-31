# -*- coding: utf-8 -*-
"""Cuts the owner's illustration ("logo.jpg", private) out of its yellow ground. The picture itself stays untouched; only the cut is a curve.
    python3 cut_mascot.py FOLDER      Writes mascot.jpg (the picture, cropped) and mascot-cut.json (the cut)."""
import sys,json
sys.dont_write_bytecode=True
from trace import *
if __name__=='__main__':
    im=Image.open(Path(sys.argv[1])/'logo.jpg').convert('RGB'); a=np.asarray(im).astype(float); r,g,b=[blur(a[:,:,i],.8) for i in range(3)]
    ground=grow((r>140)&(g>138)&(b<130),5)                 # yellow, also under the floor shadow; the light orange on his back has far less green
    f=np.where(ground,np.clip(50-r,-60,50),50.)            # the cut runs just inside the black line, so no yellow is left on it
    d=path(f)[0]; here=Path(__file__).resolve().parent
    (here/'mascot-cut.json').write_text(json.dumps(d)); im.crop((300,110,1750,1930)).save(here/'mascot.jpg',quality=95,subsampling=0)
    print(len(d),d.count('M'),'loops',(here/'mascot.jpg').stat().st_size)
