import cv2, numpy as np
U='/root/.claude/uploads/a0cb1fc6-b876-5842-a1e9-b1af77b9809b/'
F=dict(cay='62282502',ok='42a6901e',araba='409e4f76',silah='812d98ec',kubbe='51ab10fc',divan='505370c0')
im={k:cv2.imread(U+v+'-image.jpg') for k,v in F.items()}
# çaylı: bıyık bölgesi
a=im['cay']; s=1.024; x0,x1,y0,y1=[int(v*s) for v in (1000,1280,470,600)]
r=a[y0:y1,x0:x1]; cv2.imwrite('b0.png',cv2.resize(r,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC))
# dudak üstü yakın planlar, ızgaralı
C=dict(ok=(530,1225,300),araba=(575,1112,200),silah=(573,858,90),kubbe=(925,628,190),divan=(1127,742,110),divanb=(772,772,110),divana=(500,725,130),divand=(1415,825,150))
D=dict(cay=2000,ok=1125,araba=1126,silah=1170,kubbe=1600,divan=2000)
out=[]
for k,(x,y,h) in C.items():
    b='divan' if k.startswith('divan') else k; g=im[b]; f=g.shape[1]/D[b]; x,y,h=x*f,y*f,h*f
    M=np.float32([[200/h,0,200-x*200/h],[0,200/h,200-y*200/h]]); q=cv2.warpAffine(g,M,(400,400),flags=cv2.INTER_CUBIC)
    for i in range(0,400,50): cv2.line(q,(i,0),(i,400),(0,255,255) if i==200 else (255,255,255),1); cv2.line(q,(0,i),(400,i),(0,255,255) if i==200 else (255,255,255),1)
    cv2.putText(q,f'{k} {x:.0f},{y:.0f} h{h:.0f}',(5,390),0,.6,(0,0,255),2); out.append(q)
cv2.imwrite('yer.png',np.vstack([np.hstack(out[:4]),np.hstack(out[4:])]))
