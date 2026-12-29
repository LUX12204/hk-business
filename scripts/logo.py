"""Lisse le tracé du logo (segments -> courbes) sans toucher aux vrais angles, et pose le slogan actuel
« Nous vous facilitons la vie » (sources/logo/slogan.txt) à la place de l'ancien.
Usage : python scripts/logo.py   (écrit sources/logo/*-lisse.svg)"""
import re,math,os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
src=open(D+'/sources/logo/Logo-HK-Business-violet.svg',encoding='utf-8').read()
vb=re.search(r'viewBox="([^"]+)"',src)[1]; d=re.search(r' d="([^"]+)"',src)[1]
def lisse(pts,petit=False):
    n=len(pts); f=lambda i:pts[i%n]
    lon=lambda i:math.dist(f(i),f(i+1))
    def angle(i):
        a,b,c=f(i-1),f(i),f(i+1)
        t=math.atan2(c[1]-b[1],c[0]-b[0])-math.atan2(b[1]-a[1],b[0]-a[0])
        return abs((t+math.pi)%(2*math.pi)-math.pi)
    lim=60 if petit else 38
    coin=[math.degrees(angle(i))>lim for i in range(n)]
    def droit(i):   # un long segment reste droit
        L=lon(i); return L>(9 if petit else 26)
    def tang(i):
        if coin[i%n]: return None
        if droit(i-1) and not droit(i): a,b=f(i-1),f(i)
        elif droit(i) and not droit(i-1): a,b=f(i),f(i+1)
        elif droit(i) and droit(i-1): return None
        else: a,b=f(i-1),f(i+1)
        L=math.dist(a,b) or 1; return ((b[0]-a[0])/L,(b[1]-a[1])/L)
    o=f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(n):
        p,q=f(i),f(i+1); L=lon(i)
        if droit(i) or L<.01: o+=f'L{q[0]:.1f} {q[1]:.1f}'; continue
        ch=((q[0]-p[0])/L,(q[1]-p[1])/L); a=tang(i) or ch; b=tang(i+1) or ch
        o+=f'C{p[0]+a[0]*L/3:.1f} {p[1]+a[1]*L/3:.1f} {q[0]-b[0]*L/3:.1f} {q[1]-b[1]*L/3:.1f} {q[0]:.1f} {q[1]:.1f}'
    return o+'Z'
rubans,lettres=[],[]
for s in re.findall(r'M[^Z]*Z',d):
    P=[tuple(map(float,x)) for x in re.findall(r'(-?[\d.]+) (-?[\d.]+)',s)]
    P=[p for i,p in enumerate(P) if math.dist(p,P[i-1])>.05]
    if max(p[0] for p in P)<=200: rubans.append(lisse(P))
    elif min(p[1] for p in P)<275: lettres.append(lisse(P))   # plus bas : l'ancien slogan, laissé de côté
lettres.append(open(D+'/sources/logo/slogan.txt').read())
corps=''.join(f'<path d="{r}"/>' for r in rubans)+f'<path fill-rule="evenodd" d="{"".join(lettres)}"/>'
for nom,c in(('violet','#760280'),('blanc','#ffffff')):
    open(f'{D}/sources/logo/Logo-HK-Business-{nom}-lisse.svg','w',encoding='utf-8').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="{c}"><title>HK Business</title>{corps}</svg>')
h=open(D+'/site/index.html',encoding='utf-8').read()
h=re.sub(r'<symbol id="logo".*?</symbol>',lambda _:f'<symbol id="logo" viewBox="{vb}">{corps}</symbol>',h,flags=re.S)
open(D+'/site/index.html','w',encoding='utf-8',newline='\n').write(h)
open(D+'/site/favicon.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" rx="72" fill="#760280"/><g fill="#fff" transform="translate(97 57) scale(1.03)">'+''.join(f'<path d="{r}"/>' for r in rubans)+'</g></svg>')
print(len(rubans),len(lettres),len(corps))
