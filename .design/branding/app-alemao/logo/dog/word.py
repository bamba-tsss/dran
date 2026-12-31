# -*- coding: utf-8 -*-
"""The name, always small: dran. Drawn for this logo from the round body and the straight neck of the dog.
Units: x-height 500, baseline y=0, going up is negative. d and a share one round shape."""
T,X,A,W,OV=124,500,745,478,10   # stroke, x-height, height of the d, width of a round letter, overshoot
def box(x,y0,y1,w=T,r=22): return f'M{x+r:g} {y0:g}H{x+w-r:g}Q{x+w:g} {y0:g} {x+w:g} {y0+r:g}V{y1-r:g}Q{x+w:g} {y1:g} {x+w-r:g} {y1:g}H{x+r:g}Q{x:g} {y1:g} {x:g} {y1-r:g}V{y0+r:g}Q{x:g} {y0:g} {x+r:g} {y0:g}Z'
def oval(cx,cy,rx,ry,back=False,k=.5523):
    """back turns the direction, so the shape becomes a hole."""
    s=-1 if back else 1
    return (f'M{cx-rx:g} {cy:g}C{cx-rx:g} {cy-s*ry*k:g} {cx-rx*k:g} {cy-s*ry:g} {cx:g} {cy-s*ry:g}C{cx+rx*k:g} {cy-s*ry:g} {cx+rx:g} {cy-s*ry*k:g} {cx+rx:g} {cy:g}'
            f'C{cx+rx:g} {cy+s*ry*k:g} {cx+rx*k:g} {cy+s*ry:g} {cx:g} {cy+s*ry:g}C{cx-rx*k:g} {cy+s*ry:g} {cx-rx:g} {cy+s*ry*k:g} {cx-rx:g} {cy:g}Z')
def round_(x,top):
    ry,rx=X/2+OV,212                       # narrower than it looks, so a clear notch stays beside the stem
    return oval(x+rx,-X/2,rx,ry)+oval(x+246,-X/2,122,ry-T+6,True), box(x+W-T,-top,0)
def arch(x,w,cut=None):
    """The bow of n; r is the same bow, cut off early."""
    ti=T-16; o=x+w; i=o-T
    if cut: return (f'M{x+T-20:g} -330C{x+T+10:g} -455 {x+T+70:g} -510 {x+T+150:g} -510C{x+T+165:g} -510 {x+T+175:g} -509 {x+T+184:g} -507'
                    f'Q{x+T+200:g} -503 {x+T+200:g} -486V-408Q{x+T+200:g} -388 {x+T+180:g} -390C{x+T+170:g} -392 {x+T+160:g} -392 {x+T+146:g} -392C{x+T+60:g} -392 {x+T:g} -335 {x+T:g} -235L{x+T-20:g} -200Z')
    return (f'M{x+T-20:g} -330C{x+T+8:g} -450 {x+T+80:g} -510 {x+T+170:g} -510C{o-50:g} -510 {o:g} -440 {o:g} -318V-16Q{o:g} 0 {o-16:g} 0H{i+16:g}Q{i:g} 0 {i:g} -16V-290'
            f'C{i:g} -362 {i-30:g} -398 {i-88:g} -398C{x+T+42:g} -398 {x+T:g} -345 {x+T:g} -262L{x+T-20:g} -200Z')
def letters(gap=(84,22,84)):
    P=[]; x=0
    P+=[*round_(x,A)]; x+=W+gap[0]
    P+=[box(x,-X,0),arch(x,0,True)]; x+=T+200+gap[1]
    P+=[*round_(x,X)]; x+=W+gap[2]
    P+=[box(x,-X,0),arch(x,452)]; x+=452
    return P,x
def word(fill='#1F1C1A'):
    P,w=letters(); return ''.join(f'<path d="{p}" fill="{fill}"/>' for p in P),w
