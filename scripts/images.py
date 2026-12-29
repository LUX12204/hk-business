"""Finition des photos : agrandissement x4 (Real-ESRGAN) -> 4K, logos des polos, version téléphone, relief, fichiers web.
Usage : python scripts/images.py <dossier des x4> <dossier des masques> [nom ...]
Sorties : sources/images-4k/*.jpg (maîtres 4K) et site/img/*  (l : ordinateur, p : téléphone)
Toutes les positions sont en pixels de la photo d'origine (sources/photos-originales)."""
import sys,os,cv2,numpy as np
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
X4,MSK=sys.argv[1:3]; ESSAI=os.environ.get('ESSAI')   # ESSAI=1 : cadrage seulement, petites tailles, sans les x4
O=D+'/sources/photos-originales'
# logos illisibles des polos, refaits avec le vrai logo : (x, y, largeur, angle, écrasement horizontal[, demi-largeur et demi-hauteur à effacer])
LOGOS={
 'immeuble':[(537,396,35,8,.9),(660,402,55,5,1),(1011,448,39,6,1),(1163,408.5,42,7,1)],
 'accueil':[(866.5,562,38,3,1)],
 'event':[(294.5,181,49,-8,.95),(509.5,323,31,-8,.95),(600.5,337,14,8,.75,12,12)],
 'digital':[(102.5,430,52,11,1),(435.5,436,68,9,1),(884,444,34,2,1),(1057.5,298,32,2,1),(1194,317,36,4,1),(1476.5,472,30,2,1),(944.5,503,19,0,1)],
 'media':[(257,313,76,-15,.95),(350,310,28,8,.6,19,25),(578.5,395,40,-4,.95),(718,393,31,11,.75,21,23),(1640,315,62,4,.95)],
 'affaires':[],
 'ferme':[(481,234,51,6,.95),(758.5,252,59,9,1)]}
# version téléphone : bord gauche et largeur gardés ; le sol est prolongé vers le bas, sous les textes
TEL={'immeuble':(316,1024),'accueil':(327,1000),'event':(195,1130),'digital':(690,970),'media':(405,960),'affaires':(125,1180),'ferme':(105,870)}
# hauteur ajoutée en haut (ordinateur, téléphone), pour que le menu ne couvre ni les têtes ni les enseignes
HAUT={'immeuble':(0,0),'accueil':(75,75),'event':(60,100),'digital':(0,0),'media':(85,125),'affaires':(60,110),'ferme':(75,120)}
FLOU={'digital':.35,'media':.25}   # prolongement moins étalé quand des jambes touchent le bas
# relief : (profondeur du mur, ligne du sol, profondeur au bas de l'image)
# (un mur trop loin des personnes fait onduler les lignes droites autour d'elles)
SOL={'immeuble':(.45,662,1),'accueil':(.45,830,.9),'event':(.5,745,.9),'digital':(.45,600,.8),'media':(.45,860,.7),'affaires':(.62,690,.95),'ferme':(.5,610,.95)}
BAS=940   # ferme : en dessous commence le texte de l'affiche

L=np.asarray(Image.open(D+'/sources/enseigne/logo.png').convert('RGBA'))[...,3].copy()
L[890:,690:]=0; L=Image.fromarray(L)         # sans le slogan, illisible à cette taille

def logo(im,k,x,y,l,ang,sx,zx=0,zy=0):
    zx,zy=zx or l*.6,zy or l*.44; m=max(l*.72,zx*1.3,zy*2.1)*k; h,w=im.shape[:2]; X0,Y0,X1,Y1=int(max(0,x*k-m)),int(max(0,y*k-m*.62)),int(min(w,x*k+m)),int(min(h,y*k+m*.62))
    z=im[Y0:Y1,X0:X1].copy(); yy,xx=np.mgrid[Y0:Y1,X0:X1]
    # 1. on efface l'ancien : seuls les pixels clairs, pour garder les plis du tissu
    b=z.astype(int); clair=(b[...,1]>70)&(b.max(2)-b.min(2)<150)
    zone=(np.abs(xx-x*k)<zx*k)&(np.abs(yy-y*k)<zy*k)
    # (une tache claire qui sort de la zone, c'est le décor ou la peau : on n'y touche pas)
    nb,et,st,_=cv2.connectedComponentsWithStats(clair.astype(np.uint8)); dehors=np.unique(et[~zone]); clair&=~np.isin(et,dehors)
    q=cv2.dilate(clair.astype(np.uint8)*255,cv2.getStructuringElement(2,(int(k*1.3)*2+1,)*2))
    f=cv2.inpaint(z,q,5,cv2.INPAINT_TELEA); g=cv2.GaussianBlur(f,(0,0),k*.9); a=cv2.GaussianBlur(q,(0,0),k*.4)[...,None]/255.
    z=z*(1-a)+(g+np.random.default_rng(1).normal(0,1.5,z.shape[:2])[...,None])*a
    # 2. on pose le vrai logo, teinté par la lumière du tissu
    c=L.resize((max(8,round(l*k*sx)),max(4,round(l*k*L.height/L.width))),Image.LANCZOS).rotate(-ang,Image.BICUBIC,expand=True)
    A=Image.new('L',(X1-X0,Y1-Y0)); A.paste(c,(round(x*k-c.width/2)-X0,round(y*k-c.height/2)-Y0)); A=cv2.GaussianBlur(np.asarray(A),(0,0),k*.16)[...,None]/255.*.95
    lum=cv2.GaussianBlur(z.astype(np.float32),(0,0),k*2).mean(2,keepdims=True); lum=np.clip(.93+(lum-lum.mean())/255*1.1,.78,1)
    im[Y0:Y1,X0:X1]=np.clip(z*(1-A)+np.array([246,240,243])*lum*A,0,255).astype(np.uint8)

def bas(im,H,etale):
    """prolonge le sol jusqu'à la hauteur H, de plus en plus flou et sombre"""
    h,w=im.shape[:2]; n=H-h; r=im[h-10:h].mean(0,keepdims=True).astype(np.float32)
    s=[max(1,w*v*etale) for v in(.002,.02,.08,.2)]; F=[cv2.GaussianBlur(r,(0,0),v,borderType=cv2.BORDER_REPLICATE)[0] for v in s]
    t=np.linspace(0,1,n)[:,None,None]; u=np.clip(t*5,0,1)*3; e=np.zeros((n,w,3),np.float32)
    for i in range(4): e+=F[i][None]*np.clip(1-np.abs(u-i),0,1)
    g=np.random.default_rng(2); e+=cv2.resize(g.normal(0,1,(n//40+2,w//40+2)).astype(np.float32),(w,n),interpolation=cv2.INTER_CUBIC)[...,None]*3*np.clip(t*8,0,1)+g.normal(0,1.8,(n,w,1)).astype(np.float32)
    v=np.clip((t-.04)/.9,0,1); v=v*v*(3-2*v)*.75; e=e*(1-v)+np.array([48,1,43],np.float32)*v
    return np.vstack([im,np.clip(e,0,255).astype(np.uint8)])

def haut(a,m):
    if not m: return a
    b=a[:max(1,m//25)].mean(0,keepdims=True).astype(np.float32); b=cv2.GaussianBlur(b.reshape(1,a.shape[1],-1),(0,0),max(1,m/14)).reshape(b.shape)
    b=np.repeat(b,m,0)
    if a.dtype==np.uint8: b+=np.random.default_rng(3).normal(0,1.5,b.shape[:2]+(1,))
    return np.vstack([np.clip(b,0,255).astype(a.dtype),a])

def relief(n,h,w):
    mur,y0,fin=SOL[n]; y=np.arange(h,dtype=np.float32)[:,None]; s=lambda v:mur+(fin-mur)*np.clip((v-y0)/(h-y0),0,1)
    d=np.repeat(s(y),w,1); m=cv2.imread(f'{MSK}/{n}.png',0); m=m[:h]
    if m.shape!=(h,w): m=cv2.copyMakeBorder(m,0,h-m.shape[0],0,0,cv2.BORDER_REPLICATE)
    if n=='accueil': m[:395]=0; cv2.fillPoly(m,[np.array([(425,668),(1232,668),(1175,h),(483,h)])],255)
    m=cv2.dilate((m>110).astype(np.uint8),np.ones((7,7),np.uint8)); c,e,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,c):
        if st[i,4]<900: continue
        d=np.where(e==i,np.maximum(d,max(s(st[i,1]+st[i,3])*.92,mur+.15)),d)
    if n=='digital':   # la table du premier plan
        t=np.zeros((h,w),np.uint8); cv2.fillPoly(t,[np.array([(990,905),(1430,735),(w,770),(w,h),(990,h)])],1); d=np.where(t>0,1,d)
    return cv2.GaussianBlur(d.astype(np.float32),(0,0),14)

def fini(n):
    org=cv2.imread(f'{O}/{n}.png')
    im=cv2.resize(org,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC) if ESSAI else cv2.imread(f'{X4}/{n}.png')
    if im is None: raise SystemExit(f'agrandissement manquant : {X4}/{n}.png')
    H,W=im.shape[:2]; k=W/org.shape[1]; org=org[:round(H/k)]
    im=cv2.addWeighted(im,.9,cv2.resize(org,(W,H),interpolation=cv2.INTER_LANCZOS4),.1,0)
    for b in LOGOS[n]: logo(im,k,*b)
    h,w=org.shape[:2]; d=relief(n,h,w)
    if n=='ferme': im=im[:int(BAS*k)]; d=d[:BAS]
    (tl,tp),(x,lt)=HAUT[n],TEL[n]
    l,dl=haut(im,round(tl*k)),haut(d,tl); p,dp=haut(im[:,int(x*k):int((x+lt)*k)],round(tp*k)),haut(d[:,x:x+lt],tp)
    if n=='ferme':      # prolongée à droite par son reflet
        l=np.hstack([l,l[:,::-1][:,:int(256*k)]]); dl=np.hstack([dl,dl[:,::-1][:,:256]])
    hl=round(dl.shape[1]*9/16) if n=='ferme' else h; l,dl=l[:round(hl*k)],dl[:hl]
    for suf,a,b,tailles in(('l',l,dl,(3840,2560,1280)),('p',p,dp,(2160,1440,720))):
        if ESSAI: tailles=tailles[2:]
        tw=tailles[0]; a=cv2.resize(a,(tw,round(a.shape[0]*tw/a.shape[1])),interpolation=cv2.INTER_AREA)
        if suf=='p':
            hb=round(b.shape[1]*1.75); b=np.vstack([b,np.repeat(b[-1:],hb-b.shape[0],0)]); a=bas(a,round(tw*1.75),FLOU.get(n,1))
        P=Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGR2RGB)); t=[]
        if not ESSAI: P.save(f'{D}/sources/images-4k/{n}-{suf}.jpg',quality=95,subsampling=0)
        for v,qu in zip(tailles,(86,84,80)):
            f=f'{D}/site/img/{n}-{suf}-{v}.webp'; (P if v==tw else P.resize((v,round(P.height*v/tw)),1)).save(f,quality=qu,method=4); t.append(f'{v}:{os.path.getsize(f)//1024}Ko')
        dw=512 if suf=='l' else 228; Image.fromarray((np.clip(b,0,1)*255).astype(np.uint8)).resize((dw,round(b.shape[0]*dw/b.shape[1])),1).save(f'{D}/site/img/{n}-{suf}-d.jpg',quality=90)
        if n+suf=='immeublel' and not ESSAI: P.crop((500,170,500+2840,170+1491)).resize((1200,630),1).save(D+'/site/og.jpg',quality=86)   # aperçu WhatsApp, Facebook
        print(n,suf,P.size,*t,flush=True)

for n in sys.argv[3:] or LOGOS: fini(n)
