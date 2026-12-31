# Kısa komik efektler; video müziğinin altında kalacak kadar hafif.
import numpy as np, json, sys, wave
sr=44100; rng=np.random.default_rng(5)
def T(d): return np.arange(int(d*sr))/sr
def ton(f,d,a=8): t=T(d); f=np.broadcast_to(f,t.shape) if np.ndim(f)==0 else f; return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-a*t)
def gur(d,a,lo=0,hi=20000):
    x=rng.normal(0,1,int(d*sr)); X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/sr); X[(f<lo)|(f>hi)]=0; x=np.fft.irfft(X,len(x)); return x/np.abs(x).max()*np.exp(-a*T(d))
def top(*l):
    n=max(int(o*sr)+len(x) for o,x in l); y=np.zeros(n)
    for o,x in l: y[int(o*sr):int(o*sr)+len(x)]+=x
    return y
def yum(x,a=.004,b=.02): n=int(a*sr); m=int(b*sr); x=x.copy(); x[:n]*=np.linspace(0,1,n); x[-m:]*=np.linspace(1,0,m); return x
t=T(.32)
E={'pat':top((0,gur(.12,40,200,5000)),(0,.9*ton(130*np.exp(-T(.2)*9)+50,.2,16))),
 'sak':top((0,gur(.05,70,2500,12000)),(0,.35*ton(3100,.12,40)),(.075,.9*gur(.06,60,3000,13000)),(.075,.4*ton(4200,.16,34))),
 'pop':ton(320+900*np.minimum(T(.13)/.09,1)**2,.13,14),
 'boing':(np.sin(2*np.pi*np.cumsum(190+110*np.sin(2*np.pi*13*T(.42))*np.exp(-4*T(.42))+140*T(.42))/sr))*np.exp(-6*T(.42)),
 'cin':top((0,.6*ton(2093,.7,6)),(.0,.35*ton(4186,.5,9)),(.11,.6*ton(2637,.8,6))),
 'dut':top(*[(o,.5*np.sign(ton(392,.13,2))*.4+.4*ton(494,.13,2)) for o in (0,.18)]),
 'firca':top(*[(i*.19,gur(.16,9,900,5000)*np.sin(np.pi*T(.16)/.16)) for i in range(6)]),
 'viz':yum(np.sign(np.sin(2*np.pi*np.cumsum(118+5*np.sin(2*np.pi*5*T(1.7)))/sr))*.3+gur(1.7,0,400,3000)*.12,.08,.2),
 'hapsu':top((0,.0*T(.01)),(0,yum(gur(.42,5,900,9000),.01,.1)),(0,.5*yum(ton(520*np.exp(-T(.3)*3),.3,7),.01,.05))),
 'yazici':top(*[(i*.135,.6*gur(.09,16,1200,7000)+.25*ton(880 if i%2 else 740,.09,16)) for i in range(16)]),
 'gum':top((0,ton(95*np.exp(-T(.6)*5)+38,.6,7)),(0,.6*gur(.3,14,60,1600))),
 'sap':top((0,gur(.09,45,500,7000)),(0,.6*ton(240*np.exp(-T(.15)*8)+90,.15,20))),
 'tik':ton(1175,.16,22),
 'cirt':yum(gur(.55,3.2,1200,9000)*(.55+.45*np.sign(np.sin(2*np.pi*np.cumsum(60+130*T(.55))/sr))),.005,.12)}
E={k:v/np.abs(v).max() for k,v in E.items()}
S=json.load(open('ses.json')); 
for s,l in S.items():
    y=np.zeros(int(39.2*sr))
    for a,k,v in l:
        x=E[k]*v; i=int(a*sr); n=min(len(x),len(y)-i); y[i:i+n]+=x[:n]
    y=np.tanh(y*.9)*.34; w=wave.open(f'efekt-{s}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y*32767).astype(np.int16).tobytes()); w.close()
