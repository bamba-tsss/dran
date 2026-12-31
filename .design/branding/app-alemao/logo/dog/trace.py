# -*- coding: utf-8 -*-
"""Turns the owner's three pictures into curves, without changing the drawing.
Every pixel gets its color from the nearest clean area, the edges are followed, and Bezier curves are laid on them.
    python3 trace.py FOLDER      FOLDER holds "logo 2.jpg", "logo 3.jpg", "Logo 4.jpg" (private, not in the repo). Writes shapes.json."""
import sys,json,math
from pathlib import Path
import numpy as np
from PIL import Image
def labels(f,pal,tol):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); p=np.array(pal,float)
    d=np.stack([np.sqrt(((a-c)**2).sum(2)) for c in p],2); n=d.argmin(2); L=np.where(d.min(2)<np.array(tol)[n],n,-1)
    # a clean area is at least 5 x 5; single stray pixels do not count
    for c in range(len(pal)):
        m=L==c; k=m.copy()
        for dy in range(-2,3):
            for dx in range(-2,3): k&=np.roll(m,(dy,dx),(0,1))
        g=np.zeros_like(k)
        for dy in range(-2,3):
            for dx in range(-2,3): g|=np.roll(k,(dy,dx),(0,1))
        L[m&~g]=-1
    for _ in range(200):
        if not (L<0).any(): break
        N=L.copy()
        for s,ax in ((1,0),(-1,0),(1,1),(-1,1)):
            r=np.roll(L,s,ax); t=(N<0)&(r>=0); N[t]=r[t]
        L=N
    return L
def grow(m,n):
    for i in range(n):
        o=m.copy()
        for s,ax in ((1,0),(-1,0),(1,1),(-1,1)): o|=np.roll(m,s,ax)
        m=o
    return m
def blur(m,s):
    r=int(s*4); k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum(); a=m.astype(float)
    for ax in (0,1): a=sum(w*np.roll(a,i-r,ax) for i,w in enumerate(k))
    return a
def loops(a,H=.5):
    a=np.pad(a,1); b=a>H; nxt={}
    for y,x in zip(*np.where(~((b[:-1,:-1]==b[1:,:-1])&(b[:-1,:-1]==b[:-1,1:])&(b[:-1,:-1]==b[1:,1:])))):
        y,x=int(y),int(x); v=[a[y,x],a[y,x+1],a[y+1,x+1],a[y+1,x]]; p=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]; I=[];O=[]
        for i in range(4):
            j=(i+1)%4
            if (v[i]>H)!=(v[j]>H):
                t=(H-v[i])/(v[j]-v[i]); q=(p[i][0]+(p[j][0]-p[i][0])*t,p[i][1]+(p[j][1]-p[i][1])*t); (O if v[i]>H else I).append(((min(p[i],p[j]),max(p[i],p[j])),q))
        for (k1,q1),(k2,_) in zip(I,O): nxt[k1]=(k2,q1)
    while nxt:
        k=next(iter(nxt)); P=[]
        while k in nxt: k2,q=nxt.pop(k); P.append((q[0]-.5,q[1]-.5)); k=k2
        yield np.array(P)
def bez(q,t): t=np.asarray(t)[:,None]; u=1-t; return u**3*q[0]+3*u*u*t*q[1]+3*u*t*t*q[2]+t**3*q[3]
unit=lambda v:v/(np.hypot(*v) or 1)
def fit(P,t1,t2,e):
    """Schneider's curve fitting: one cubic if it is close enough, else split and try again."""
    if len(P)<4:
        d=np.hypot(*(P[-1]-P[0]))/3; return [np.array([P[0],P[0]+t1*d,P[-1]+t2*d,P[-1]])]
    u=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; L=u[-1]; u=u/L
    for it in range(12):
        b0,b1,b2,b3=(1-u)**3,3*u*(1-u)**2,3*u*u*(1-u),u**3
        A1,A2=t1*b1[:,None],t2*b2[:,None]; R=P-(P[0]*(b0+b1)[:,None]+P[-1]*(b2+b3)[:,None])
        c=np.array([[(A1*A1).sum(),(A1*A2).sum()],[(A1*A2).sum(),(A2*A2).sum()]]); r=np.array([(A1*R).sum(),(A2*R).sum()]); D=np.linalg.det(c)
        a,b=np.linalg.solve(c,r) if abs(D)>1e-9 else (0,0)
        if a<L*.02 or b<L*.02 or a>L*1.2 or b>L*1.2: a=b=L/3
        q=np.array([P[0],P[0]+t1*a,P[-1]+t2*b,P[-1]]); E=((bez(q,u)-P)**2).sum(1); m=int(E.argmax())
        if E[m]<e*e: return [q]
        d1=3*np.diff(q,axis=0); d2=2*np.diff(d1,axis=0); v=1-u
        p1=(v*v)[:,None]*d1[0]+(2*u*v)[:,None]*d1[1]+(u*u)[:,None]*d1[2]; p2=v[:,None]*d2[0]+u[:,None]*d2[1]; z=bez(q,u)-P
        den=(p1*p1).sum(1)+(z*p2).sum(1); u=np.clip(u-np.where(abs(den)>1e-9,(z*p1).sum(1)/np.where(den==0,1,den),0),0,1); u=np.maximum.accumulate(u)
    m=min(max(m,2),len(P)-3) if len(P)>5 else len(P)//2
    w=min(12,m,len(P)-1-m); t=unit(P[m-w]-P[m+w])
    return fit(P[:m+1],t1,t,e)+fit(P[m:],-t,t2,e)
def path(field,e=1.,least=60,turn=42):
    """field: above 0 is inside, below 0 is outside; the edge is where it crosses 0."""
    d='';n=0
    for P in loops(field,0.):
        s=np.hypot(*np.diff(np.r_[P,P[:1]],axis=0).T); L=s.sum()
        if L<least: continue
        c=np.r_[0,np.cumsum(s)]; N=int(L/1.5); w=np.arange(N)*L/N; Q=np.r_[P,P[:1]]; P=np.stack([np.interp(w,c,Q[:,0]),np.interp(w,c,Q[:,1])],1)   # even steps of 1.5
        def bend(k):
            a=P-np.roll(P,k,0); b=np.roll(P,-k,0)-P; return abs((np.arctan2(b[:,1],b[:,0])-np.arctan2(a[:,1],a[:,0])+math.pi)%(2*math.pi)-math.pi)
        g=bend(6); f=bend(2)          # a real corner is sharp on both scales, a round line end is not
        C=[i for i in range(N) if g[i]>math.radians(turn) and max(f[(i+j)%N] for j in range(-2,3))>math.radians(38) and g[i]==max(g[(i+j)%N] for j in range(-9,10))]
        smooth=not C
        if smooth: C=[int(P[:,1].argmin())]
        first=True
        for i,s0 in enumerate(C):
            e0=C[(i+1)%len(C)] if len(C)>1 else s0; m=(e0-s0)%N or N; S=P[(s0+np.arange(m+1))%N]
            if smooth: t1=unit(P[(s0+9)%N]-P[(s0-9)%N]); t2=-t1
            else:
                j=min(9,m); t1,t2=unit(S[j]-S[0]),unit(S[-1-j]-S[-1])
            for q in fit(S,t1,t2,e):
                if first: d+=f'M{q[0][0]:.1f} {q[0][1]:.1f}'; first=False
                d+='C'+' '.join(f'{x:.1f} {y:.1f}' for x,y in q[1:]); n+=1
        d+='Z'
    return d,n
if __name__=='__main__':
    F=Path(sys.argv[1]); out={}
    Y,B,K,W,R,D=(251,195,60),(158,73,36),(2,2,2),(255,255,255),(236,47,46),(138,58,28)
    def ch(f,s=1.): a=np.asarray(Image.open(F/f).convert('RGB')).astype(float); return [blur(a[:,:,i],s) for i in range(3)]
    hard=lambda m:blur(m,1.2)-.5
    def spread(L,ok):
        """Each area between the lines takes the color of its clean middle, right into the sharp tips."""
        L=np.where(ok,L,-1)
        for _ in range(60):
            N=L.copy()
            for s,ax in ((1,0),(-1,0),(1,1),(-1,1)): q=np.roll(L,s,ax); t=(N<0)&ok&(q>=0); N[t]=q[t]
            if (N==L).all(): break
            L=N
        return L
    def disc(m):
        """The eye: an ellipse with the measured middle and size."""
        y,x=np.where(m); cx,cy=x.mean(),y.mean(); rx,ry=2*x.std(),2*y.std(); k=.5523
        return (f'M{cx-rx:.1f} {cy:.1f}C{cx-rx:.1f} {cy-ry*k:.1f} {cx-rx*k:.1f} {cy-ry:.1f} {cx:.1f} {cy-ry:.1f}S{cx+rx:.1f} {cy-ry*k:.1f} {cx+rx:.1f} {cy:.1f}'
                f'S{cx+rx*k:.1f} {cy+ry:.1f} {cx:.1f} {cy+ry:.1f}S{cx-rx:.1f} {cy+ry*k:.1f} {cx-rx:.1f} {cy:.1f}Z',4)
    # 1. with outline: the black drawing lies on top as one piece, the colors reach under the lines
    L=labels(F/'logo 2.jpg',(Y,B,K,W,R),(45,28,32,40,40)); r,g,b=ch('logo 2.jpg'); T=spread(np.where((L==1)|(L==3)|(L==4)|(L==0),np.where(grow(L==2,4),-1,L),-1),r>92)
    eye=np.zeros(L.shape,bool); eye[245:352,1330:1440]=True; white=eye&(r>205)&(b>130); pupil=np.zeros(L.shape,bool); pupil[272:334,1349:1400]=True; pupil&=r<110
    whole=white|pupil; ring=np.zeros(L.shape,bool); ring[238:360,1318:1448]=True
    out['line']=[('brown',path(hard(grow((T==1)|(T==3),4)))),('red',path(hard(grow(T==4,4)))),('black',path(np.where(grow(whole,3),92.,92-r))),('white',disc(whole)),('black',disc(pupil))]
    # 2. flat
    L=labels(F/'logo 3.jpg',(Y,B,K,W,R,D),(45,14,32,40,40,14)); r,g,b=ch('logo 3.jpg')
    far=np.zeros(L.shape,bool); far[800:1330,900:1180]=far[1500:1880,1420:1660]=True              # where the two far legs are
    white=eye&(b>130); pupil=np.zeros(L.shape,bool); pupil[272:334,1349:1400]=True; pupil&=r<110; whole=white|pupil
    dog=np.where(grow(whole,3),59,132-g)
    # Where three colors meet, a trace gets confused. There the cut is set by hand, inside the color that lies on top.
    from PIL import ImageDraw
    def poly(P):
        im=Image.new('L',(8192,8192)); ImageDraw.Draw(im).polygon([((x+.5)*4,(y+.5)*4) for x,y in P],fill=255); return np.asarray(im.resize((2048,2048),Image.BOX)).astype(float)/255
    def line(P):
        """A smooth line through a few points (Catmull-Rom): the borders between two browns that are almost the same."""
        P=[np.array(p,float) for p in P]; P=[2*P[0]-P[1],*P,2*P[-1]-P[-2]]; o=[]
        for a,b,c,d in zip(P,P[1:],P[2:],P[3:]):
            for t in np.linspace(0,1,10): o.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
        return o
    chest=line([(1561,1527),(1531,1569),(1500,1606),(1487,1620),(1444,1654)]); paw=line([(1453,1777),(1473,1787.5),(1484,1806),(1486,1831)])
    belly=line([(918,881),(935,880.5),(952,881.5),(968,884),(993,892)]); thigh=line([(993,892),(995,906),(1000,932),(1016.5,980),(1050,1029),(1081,1056),(1113,1082)])
    legs=np.maximum(poly(chest+[(1444,1660),(1444,1770)]+paw+[(1486,1900),(1700,1900),(1700,1545)]),poly(belly+thigh+[(1085,1163),(1068,1265),(1066,1330),(880,1330),(880,1000),(919,940)]))
    cut=np.maximum.reduce([legs,poly([(1093,333),(1085,347),(1062,388),(1047,413),(980,440),(980,310)]),
        poly([(1586,259),(1578,275),(1598,400),(1608,600),(1628,651),(1780,665),(1780,190)]),
        poly([(1310,471),(1318,486),(1378,530),(1396,578),(1408,600),(1411,629),(1395,665),(1270,665),(1270,475)])])
    red=np.where(poly([(1473,552),(1492,546),(1512,603),(1488,609)])>.5,40,(r-g)-112)
    black=np.where(poly([(1391,573),(1420,568),(1420,620),(1394,617)])>.5,40,90-r); black=np.where(grow(whole,3),-90,black); X=np.arange(2048)[None,:]
    out['flat']=[('dark',path(np.minimum(dog,(grow(legs>.5,8)&far&((np.arange(2048)[None,:]>921)|(np.arange(2048)[:,None]>886))&~((np.arange(2048)[None,:]>1080-(np.arange(2048)[:,None]-1180)*.13)&(np.arange(2048)[:,None]>1180)&(np.arange(2048)[None,:]<1300)))*400-200.))),('brown',path(np.minimum(dog,(.5-blur(cut,.5))*120))),
                 ('black',path(np.where(X<1450,black,-90))),('red',path(red)),('black',path(np.where(X>=1450,black,-90))),('white',disc(whole)),('black',disc(pupil))]
    # 3. one color
    r,g,b=ch('Logo 4.jpg'); out['mono']=[('ink',path(126-r))]
    # The same drawing with thicker lines for small sizes. They grow inward, so the outer shape stays.
    from PIL import ImageDraw
    im=Image.fromarray(((r<126)*255).astype('uint8')).copy()
    for p in ((5,5),(1433,1725)): ImageDraw.floodfill(im,p,128)          # around the dog, and the gap between his front legs
    out_=np.asarray(im)==128; yy,xx=np.mgrid[-1024:1024,-1024:1024]
    def wide(m,t): k=np.fft.ifftshift((xx*xx+yy*yy<=t*t).astype(float)); return np.fft.irfft2(np.fft.rfft2(m.astype(float))*np.fft.rfft2(k),s=m.shape)>.5
    for name,t,least_ in (('mono-48',28,8),('mono-24',54,17)):
        ink=(r<126)|(wide(out_,t)&~out_); light=~ink&~out_
        eye_=light&(np.hypot(xx+1024-1382,yy+1024-301)<70); light=(wide(~wide(~light,least_),least_)&light)|eye_                    # slivers too thin to see are closed
        out[name]=[('ink',path(hard(~out_&~light)))]
    for k,v in out.items(): print(k,[(n,c) for n,(_,c) in v])
    (Path(__file__).parent/'shapes.json').write_text(json.dumps({k:[[n,d] for n,(d,_) in v] for k,v in out.items()},indent=0))
