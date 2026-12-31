import cv2, numpy as np
exec(open('hazir.py').read().split('# çaylı')[0])
a=im['cay'].copy(); X0,Y0,X1,Y1=1024,470,1300,625; r=a[Y0:Y1,X0:X1].astype(np.float32); H,W=r.shape[:2]
# b0.png: x0=1024,y0=481, 4 kat. Bıyığın dış çizgisi (b0 koordinatı → tam boy)
def P(l): return np.array([[1024+x/4-X0,481+y/4-Y0] for x,y in l],np.float32)
sol=P([(505,70),(440,70),(375,120),(345,165),(225,160),(150,210),(95,290),(60,410),(110,420),(170,360),(250,320),(330,265),(420,235),(505,212),(528,170)])
sag=P([(585,80),(660,85),(735,125),(800,150),(930,135),(1010,200),(1005,260),(1070,385),(1010,370),(930,320),(850,285),(760,280),(690,245),(610,222),(560,190),(562,120)])
m=np.zeros((H*4,W*4),np.uint8)
for p in (sol,sag): cv2.fillPoly(m,[np.round(p*4).astype(np.int32)],255)
m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
lum=cv2.cvtColor(r.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
# saydamlık: poligon (yumuşak) × koyuluk
al=cv2.GaussianBlur(m,(0,0),1.6)*np.clip((112-lum)/52,0,1); al=np.clip(al*1.25,0,1)
sp=np.dstack([np.minimum(r*0.9,70),al*255]).astype(np.uint8)
ys,xs=np.where(al>.2); bx=(xs.min()-3,ys.min()-3,xs.max()+4,ys.max()+4); print('sprite kutu',bx[0]+X0,bx[1]+Y0,bx[2]+X0,bx[3]+Y0)
sp=sp[bx[1]:bx[3],bx[0]:bx[2]]; cv2.imwrite('biyik.png',cv2.resize(sp,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC))
# tıraşlı dudak üstü: maskeyi genişlet, çevreden doldur, ince doku ekle
mk=(cv2.dilate((cv2.GaussianBlur(m,(0,0),1)>.12).astype(np.uint8),np.ones((5,5),np.uint8))*255).astype(np.uint8)
lip=np.zeros((H,W),np.uint8); cv2.fillPoly(lip,[np.round(P([(235,372),(330,325),(430,285),(480,270),(540,292),(610,268),(700,300),(800,330),(880,352),(860,385),(700,455),(560,480),(400,470),(300,430)])).astype(np.int32)],255)
orta=P([(495,40),(600,40),(600,262),(540,285),(495,262)])
kose=np.zeros((H,W),np.uint8); cv2.fillPoly(kose,[np.round(P([(60,300),(230,250),(330,300),(238,365),(240,430),(150,470),(70,440)])).astype(np.int32)],255); cv2.fillPoly(kose,[np.round(P([(1080,300),(900,250),(800,300),(890,350),(880,420),(980,470),(1080,440)])).astype(np.int32)],255)
cv2.fillPoly(kose,[np.round(orta).astype(np.int32)],255); mk=np.maximum(mk,kose); mk[cv2.erode(lip,np.ones((3,3),np.uint8))>0]=0
iyi=((mk==0)&(lip==0)&(lum>118)).astype(np.float32)
s=np.zeros_like(r); top=np.zeros((H,W,1),np.float32)
for sg,k in ((8,1),(20,.05),(45,.002)):
    ww=cv2.GaussianBlur(iyi,(0,0),sg)[...,None]; s+=k*cv2.GaussianBlur(r*iyi[...,None],(0,0),sg); top+=k*ww
s=s/np.maximum(top,1e-6); s=cv2.GaussianBlur(s,(0,0),4)*.97
rng=np.random.default_rng(3); g=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),.8)*5
w=cv2.GaussianBlur((mk/255).astype(np.float32),(0,0),2.2)[...,None]; f=r*(1-w)+(s+g[...,None])*w
c=a.copy(); c[Y0:Y1,X0:X1]=np.clip(f,0,255); cv2.imwrite('tiras.jpg',c[200:760,850:1500]); al2=(np.clip(cv2.GaussianBlur((mk/255).astype(np.float32),(0,0),2.5)*1.4,0,1)*255); al2[lip>0]*=.55
cv2.imwrite('yama.png',np.dstack([np.clip(f,0,255),al2]).astype(np.uint8)); print('yama',X0,Y0,W,H)
bg=np.full((sp.shape[0]*2,sp.shape[1]*2,3),(180,220,240),np.uint8); big=cv2.imread('biyik.png',-1).astype(np.float32); A=big[...,3:]/255; bg=(bg*(1-A)+big[...,:3]*A).astype(np.uint8); cv2.imwrite('bak.png',np.vstack([cv2.resize(bg,(650,int(650*bg.shape[0]/bg.shape[1]))),cv2.imread('tiras.jpg')]))
