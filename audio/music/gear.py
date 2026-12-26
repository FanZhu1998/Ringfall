"""The instruments: drums, basses, guitars, leads, voices. All made from scratch here, no samples."""
from studio import *
from scipy.signal import fftconvolve
T=tt; ex=lambda t,tau:np.exp(-t/tau); sn=lambda f,ph=0.:np.sin(phase(np.asarray(f,dtype=float),SR)+ph); U=lambda a,b,n=None:rng.uniform(a,b,n)
norm=lambda x,p=1.:x/np.abs(x).max()*p
def st(x): return x if x.ndim==2 else np.stack([x,x])
def tail(x,rt,bright,wet,pre=.003,gate=None,seed=5):  # a one-shot in a room; gate cuts the room off short, the 80s way
    x=st(x); h=_ir_(rt,bright,pre,seed); w=np.stack([fftconvolve(x[c],h[c]) for c in (0,1)]); n=w.shape[1]
    if gate: t=np.arange(n)/SR; w=w*np.clip((gate-t)/.03,0,1)**.7; n=min(n,int((gate+.03)*SR)); w=w[:,:n]
    y=np.zeros((2,max(n,x.shape[1]))); y[:,:n]+=w[:,:n]*wet; y[:,:x.shape[1]]+=x; return y
import studio
_ir_=lambda *a:studio._c.setdefault(('s',)+a,studio._ir(*a))

# ----- drums
def kick(hard=1.,sec=.4,ring=.165,f0=49.,click=1.):
    t=T(sec); b=sn(f0+215*ex(t,.0085)+62*ex(t,.036))*(1-ex(t,.0005))*np.exp(-(t/ring)**1.7); b=shape(b,1.4+1.9*hard)
    k=eq(noise(sec),('bp',820,0,.7))*ex(t,.011)*1.7; c=hp(noise(sec),3000)*ex(t,.0013)*2.4+sn(np.full(len(t),2150.))*ex(t,.002)*.5
    return fade(norm(eq(shape(b+k*.45+c*.5*click,1.5),('pk',290,-4.5,1.1),('pk',100,2,1.),('pk',3300,2.5,1.),('hp',30))),.03)
def slam(sec=.38,ring=.2,f0=49.,dirt=7.):  # the boss's: overdriven until it growls
    t=T(sec); b=sn(f0+360*ex(t,.0065)+80*ex(t,.03))*(1-ex(t,.0004))*np.exp(-(t/ring)**2.3); b=lp(shape(b,dirt,bias=.3),5200,1); b=shape(eq(b,('pk',170,3,.8),('pk',420,-3,1.)),2.4)
    c=hp(noise(sec),2600)*ex(t,.0016)*3+eq(noise(sec),('bp',1300,0,.8))*ex(t,.009)*2.2
    return fade(norm(eq(shape(b+c*.42,1.4),('pk',60,1.5,1.),('pk',2900,3,.9),('hp',30))),.03)
def snare(i=0,size=1.,sec=.5,f=174.6):
    t=T(sec); k=[1,1.006,.994][i%3]; b=sn(f*k+52*ex(t,.007))*ex(t,.08*size)+.55*sn(f*1.8*k+90*ex(t,.009))*ex(t,.045*size)
    n=eq(noise(sec),('hp',850),('pk',2000,4,.8),('hs',9000,-2))*(.85*ex(t,.045*size)+.3*ex(t,.15*size))*2.5; cr=hp(noise(sec),2400)*ex(t,.002)*3.2
    cl=np.zeros(len(t))
    for d,g,tau in ((0,.6,.006),(.0095,.7,.006),(.018,1.,.07*size)): u=t-d; cl+=eq(noise(sec),('bp',1450,0,.75),('hp',700))*(u>0)*np.exp(-np.maximum(u,0)/tau)*g*2.6
    m=modes(sec,np.array([538,829,1377,2110])*k,[.06,.045,.03,.02],[.3,.22,.16,.1]).mean(0); x=shape(b*.95+n*.6+cr*.4+cl*.45+m*.5,2.3)
    return norm(eq(tail(fade(x,.05),.55,7500,.34,.004,.19*size+.03,11),('hp',95),('pk',420,-2.5,1.)))
def ghost(i=0): t=T(.12); return fade(norm(shape(sn(220+40*ex(t,.01))*ex(t,.03)+eq(noise(.12),('bp',2600,0,.6))*ex(t,.022)*2.2,1.6)),.02)
def hat(i=0,open=0.,sec=None):
    sec=sec or (.4 if open else .1); t=T(sec); q=sum(np.sign(np.sin(2*np.pi*f*[2.02,2.1,1.95,2.06][i%4]*t+j)) for j,f in enumerate((205.3,304.4,369.6,522.7,540.,800.)))*.16
    x=eq(q+noise(sec)*1.5,('hp',6800),('hp',5200),('pk',9200,4,1.2),('lp',15000)); return fade(norm(x*(ex(t,open)*(1-.3*ex(t,.01)) if open else ex(t,.014)+.18*ex(t,.045))),.02)
def ride(i=0): t=T(.7); r=np.random.default_rng(50+i%2); k=90; return fade(norm(modes(.7,r.uniform(1900,11500,k),r.uniform(.05,.35,k),r.uniform(.1,1,k)**2*.5,r.uniform(-.5,.5,k))+pan(hp(noise(.7),7000)*(ex(t,.16)*.5+ex(t,.004)*1.4),0)),.1)
def crash(sec=2.8,seed=3): t=T(sec); r=np.random.default_rng(seed); k=220; return fade(norm(modes(sec,r.uniform(1300,13000,k),r.uniform(.15,1.1,k),r.uniform(.1,1,k)**2*.07,r.uniform(-.9,.9,k))+np.stack([hp(noise(sec),3200)*(ex(t,.55)+.8*ex(t,.05)) for _ in (0,1)])*1.2),.6)
def tom(f=110.,sec=.42): t=T(sec); return fade(norm(shape(sn(f*(1+1.15*ex(t,.019)))*ex(t,.13)+eq(noise(sec),('bp',f*9,0,.8))*ex(t,.012)*1.7,2.2)),.05)
def pipe(f=420.,sec=.7,seed=1): r=np.random.default_rng(seed); t=T(sec); m=np.array([1,2.756,5.404,8.933,1.51,3.72,6.6]); x=modes(sec,f*m*r.uniform(.98,1.02,7),np.array([.22,.14,.08,.05,.12,.09,.05]),np.array([.6,.5,.4,.25,.4,.3,.2]),r.uniform(-.4,.4,7)); return fade(norm(shape(x+st(hp(noise(sec),1500)*ex(t,.003)*1.6),1.8)),.1)
def tick(f=1900.): t=T(.05); return fade(norm(sn(np.full(len(t),f))*ex(t,.004)+hp(noise(.05),4000)*ex(t,.0025)*1.2),.01)
def shaker(i=0): t=T(.09); return fade(norm(eq(noise(.09),('bp',6500,0,.8))*np.sin(np.pi*np.clip(t/.075,0,1))**1.6),.01)
def boom(sec=2.6,f=38.): t=T(sec); return fade(norm(shape(sn(f+75*ex(t,.05)+26*ex(t,.3))*ex(t,.75)*(1-ex(t,.002)),2.)+eq(noise(sec),('lp',900))*ex(t,.05)*1.3),.5)
def riser(sec,lo=300,hi=7500,tone=0): # wind that climbs, with a rising note inside; stops dead
    t=T(sec); u=t/sec; x=np.stack([svf(noise(sec)*2,lo*(hi/lo)**(u**1.3),2.2,'bp') for _ in (0,1)])*(u**2.1)
    if tone: L,R=saws(hz(tone+12*u**1.5),[-14,0,13],[.5,.6,.3],[.3,.6,.5],fs=SR); x+=np.stack([svf(L,400+5200*u**2,1.2),svf(R,400+5200*u**2,1.2)])*(u**2.4)*.28
    return norm(x*np.clip((1-u)*sec/.012,0,1))
def suck(sec=1.4): return norm(crash(sec,9)[:,::-1]*np.linspace(0,1,int(sec*SR))**1.4)   # a cymbal played backwards

# ----- basses
def ebm(g,notes,lo=80,hi=2600,res=.42,dec=.085,drv=2.2,dirt=3.2,top=6800,gate=.62,fm=2.2,hold=.5,glide=.022,mix=.45):
    """the engine of the track: a clipped, barking sequencer bass. returns (body, sub)"""
    l=Line(g,notes,glide,gate); a=l.env(.0012,.15,hold,.016,.7); fe=l.env(.0008,dec,.05,.03,1.7)
    s2,_=saws(l.f*2,[-6,0,7],[.5,.6,.5]); s1,_=saws(l.f,[-4,5],[.5,.5]); p=pulse(l.f*2,.32); m=np.sin(phase(l.f*2)+fm*l.env(.0004,.045,.1,.02)*np.sin(phase(l.f*2)))
    y=ladder((s2*.6+s1*.55+p*.3+m*.7)*a*.55,lo+hi*fe+l.f*1.3,res,drv); y=eq(y,('hp',66),('pk',850,3.5,.8),fs=FS); y=np.tanh(y*dirt+.2)-np.tanh(.2); y=eq(y,('lp',top),('lp',top*1.3),('pk',320,-3.5,1.),('pk',1800,2.5,.9),fs=FS)
    u=np.tanh((np.sin(phase(l.f))*.8+np.sin(phase(l.f*2))*.55)*l.env(.003,.4,.75,.025,.3)*1.5); mid,sb=l.out(y,u); return wide(mid,mix=mix),pan(lp(sb,150))
def reese(g,notes,cut=700,swing=450,rate=2.,res=.2,dirt=2.6,det=16,glide=.05,gate=.98):
    """a wide, beating wall of low saws"""
    l=Line(g,notes,glide,gate); a=l.env(.006,.5,.9,.04,.4); k=np.arange(l.n)/FS/g.bar; c=cut+swing*np.sin(2*np.pi*k*rate)
    L,R=saws(l.f*2,[-det,-det*.45,0,det*.5,det],[.8,.5,.6,.3,.35],[.35,.3,.6,.5,.8]); q,_=saws(l.f,[-3,4],[.4,.4]); ch=[]
    for v in (L,R): y=ladder((v*.6+q*.5)*a*.5,c+l.f,res,1.8); y=np.tanh(eq(y,('hp',60),fs=FS)*dirt); ch.append(eq(y,('lp',5200),('pk',260,-3,1.),('pk',1100,3,.8),fs=FS))
    return l.out(*ch)
def talk(g,notes,rate,depth=5.,vow=((500,1100),(320,2200)),dirt=3.,glide=.03,gate=.95,ratio=1.,seed=0):
    """a growl that seems to say something: fm through two moving formants. rate = movements a bar"""
    l=Line(g,notes,glide,gate); a=l.env(.003,.6,.85,.03,.4); k=np.arange(l.n)/FS/g.bar; w=.5-.5*np.cos(2*np.pi*k*rate); f=l.f*2; mod=np.sin(phase(f*ratio))*depth*(.25+.75*w); x=np.sin(phase(f)+mod)+.5*np.sin(phase(f*1.004)+mod*1.2); (a1,a2),(b1,b2)=vow
    y=svf(x*a,a1+(b1-a1)*w,3.,'bp',FS)+.8*svf(x*a,a2+(b2-a2)*w,3.5,'bp',FS)+.35*x*a; y=np.tanh(eq(y,('hp',90),fs=FS)*dirt); y=eq(y,('lp',7500),fs=FS); return wide(l.out(y)[0],mix=.6)
def acid(g,notes,lo=180,hi=3600,res=.86,dec=.12,dirt=4.,gate=.6,glide=.045,cut=None):
    l=Line(g,notes,glide,gate); a=l.env(.001,.25,.5,.012,.5); fe=l.env(.001,dec,0,.04,2.2); s,_=saws(l.f,[0],[1.]); p=pulse(l.f,.45); sweep=1. if cut is None else np.interp(np.arange(l.n)%(l.n//2),np.linspace(0,l.n//2,len(cut)),cut)
    y=ladder((s*.7+p*.3)*a*.6,(lo+hi*fe)*sweep+l.f*.5,res,1.3); y=np.tanh(eq(y,('hp',140),fs=FS)*dirt+.15)-np.tanh(.15); y=eq(y,('lp',8200),('pk',2400,2,.8),fs=FS); return l.out(y,y)

# ----- guitars: string models through a hot amp and a cabinet, played twice, one on each side
GT=np.interp(np.log(THIRDS),np.log([31.5,63,80,100,125,160,200,250,315,400,500,630,1000,1600,2000,2500,3150,4000,5000,6300,8000,10000,16000]),[-40,-16,-7,-1,0,0,-.5,-1.5,-3,-4.5,-5.5,-6,-6,-6,-5.5,-5,-6,-8.5,-13,-20,-29,-37,-55])
def guitar(g,notes,gain=30.,seed=1,ring=4.,chord=(0,7,12),tight=95,pre=(700,4,.7),bright=3200,bias=.12,mt60=.34,mdamp=.33,odamp=.24,spread=.0024,second=1.6,feel=.0022):
    out=[]
    for side in (0,1):
        r=np.random.default_rng(seed*10+side); n=2*g.L*OS; E=[]
        for k in (0,1):
            for a,ln,m,v,sl,sh in notes:
                j=max(0,r.normal(0,feel)+.003); mute=sh<1
                for q,c in enumerate(chord): E.append(((g.at(a)+k*g.L/SR+j+q*spread*r.uniform(.5,1.3))*FS,(g.at(a)+k*g.L/SR+ln*g.sec*(.86 if mute else .98))*FS,hz(m+c+r.normal(0,.03)),min(1.,v*(.85 if mute else .8))*r.uniform(.88,1.06)*(1. if q<2 else .65),mt60*r.uniform(.8,1.2) if mute else ring,mdamp if mute else odamp,r.uniform(.12,.2),.010 if mute else .018))
        E=np.array(E).T; y=np.zeros(n); LIB.strings(ll(n),dd(FS),E.shape[1],*[ptr(C(e)) for e in E],int(seed*77+side*13+1),ptr(y))
        y=y/6; y=eq(y,('hp',tight),('pk',*pre),('lp',bright,0,.6),fs=FS); y=shape(y,gain,4,bias); y=shape(eq(y,('hp',60),('lp',6500,0,.7),fs=FS),second,2,.08); out.append(resample_poly(y,1,OS)[g.L:2*g.L])
    x=np.stack(out); x,_=match(x,GT,1.,24.); x=around(lambda q:compress(q,dB(np.abs(q).max())-14,2.5,.012,.09,8),x); return np.stack([x[0]+.1*x[1],x[1]+.1*x[0]])

# ----- leads, stabs, pads, voices
def lead(g,notes,lo=900,hi=3800,res=.22,dirt=2.6,glide=.05,vib=26,det=12,sqr=.5,gate=.94,dec=.35,top=8500):
    l=Line(g,notes,glide,gate,vib); a=l.env(.004,.6,.82,.05,.5); fe=l.env(.004,dec,.4,.1); L,R=saws(l.f,[-det,-det*.4,1,det*.45,det],[.7,.9,.9,.45,.25],[.25,.45,.9,.9,.7]); p=pulse(l.f*.5,.48)*sqr; ch=[]
    for v in (L,R): y=ladder((v*.55+p*.5)*a*.6,lo+hi*fe+l.f,res,1.8); y=np.tanh(eq(y,('hp',220),fs=FS)*dirt); ch.append(eq(y,('lp',top),('pk',2600,2,.8),fs=FS))
    return l.out(*ch)
LT=np.interp(np.log(THIRDS),np.log([31.5,125,200,315,500,800,1250,2000,3150,4000,5000,6300,8000,10000,16000]),[-60,-34,-18,-8,-2.5,-.5,0,-1,-2.5,-4.5,-8,-14,-22,-32,-50])
def scorch(x,gain=9.,mix=.6,seed=0):
    """the same line again through a cranked guitar amp, a different take on each side, folded back in with the clean one"""
    m=x.mean(0); m=m/np.sqrt((m[np.abs(m)>1e-4]**2).mean()) if np.abs(m).max()>0 else m; out=[]
    for c,(d,b) in enumerate(((0,.22),(.0063,-.16))): y=around(lambda q:eq(q,('hp',240),('pk',900+260*c,6,.8),('lp',5200)),m); y=shape(y,gain,8,b); y=around(lambda q:eq(q,('hp',160),('lp',6500)),y); y=shape(y,1.8,4); out.append(np.roll(y,int(d*SR)))
    y,_=match(np.stack(out),LT,1.,26.); y=y*un(lufs(x)-lufs(y)); return x*(1-mix*.45)+np.stack([y[0]+.35*y[1],y[1]+.35*y[0]])*mix*.8

def pluck(g,notes,lo=260,hi=2400,res=.35,dec=.09,gate=.7,det=6,dirt=1.4): l=Line(g,notes,.01,gate); a=l.env(.001,.16,0.,.03,.7); fe=l.env(.0008,dec,0,.05,1.3); L,R=saws(l.f,[-det,det],[.8,.3],[.3,.8]); p=pulse(l.f,.3)*.5; return l.out(*[np.tanh(ladder((v+p)*a*.5,lo+hi*fe+l.f*.6,res,1.3)*dirt) for v in (L,R)])
def chordal(notes,sec,det=(-13,-4,5,12),fs=FS): f=np.ones(int(sec*fs)); L=np.zeros(len(f)); R=L.copy()
def stack(ms,sec,cents=(-13,-4,5,12)):  # several notes of several saws, wide, at the synth rate
    n=int(sec*FS); L=np.zeros(n); R=np.zeros(n)
    for m in ms: a,b=saws(np.full(n,hz(m)),list(cents),np.linspace(.9,.3,len(cents)),np.linspace(.3,.9,len(cents))); L+=a; R+=b
    return L/np.sqrt(len(ms)*len(cents)),R/np.sqrt(len(ms)*len(cents))
down=lambda *c:np.stack([resample_poly(v,1,OS) for v in c])
def stab(ms,sec=.34,lo=350,hi=5200,dec=.07,res=.3,dirt=2.2,grit=1): # a chord off an old sampler
    t=np.arange(int(sec*FS))/FS; e=(1-ex(t,.0008))*np.minimum(1,np.exp(-(t-sec*.45)/.05)); x=down(*[np.tanh(ladder(v*e*.7,lo+hi*ex(t,dec),res,1.6)*dirt) for v in stack(ms,sec)]); x=crush(x,26000,10) if grit else x; return fade(norm(hp(x,190)),.02)
def pad(ms,sec,cut=900,att=.5,rel=.7,rich=(-15,-5,6,14)): t=np.arange(int((sec+rel)*FS))/FS; e=np.minimum(1,t/att)**1.3*np.minimum(1,np.exp(-(t-sec)/(rel*.35))); w=1+.25*np.sin(2*np.pi*t*.31+ms[0]); return fade(hp(down(*[ladder(v*e*.5,cut*w,.12,1.) for v in stack(ms,sec+rel,rich)]),130),.05)
def brass(ms,sec,open_=2600,att=.05,dirt=3.,fall=.8,cents=(-11,-3,4,10)): # a wall of low horns, blown until it tears
    t=np.arange(int(sec*FS))/FS; e=(1-ex(t,att*.4))*np.where(t<sec*.55,1,np.exp(-(t-sec*.55)/(sec*.16))); c=110+open_*(1-ex(t,att))*(.25+.75*ex(t,fall)); x=down(*[eq(np.tanh(eq(ladder(v*e*.7,c,.2,1.8),('hp',55),fs=FS)*dirt),('lp',6000),('pk',240,-2.5,1.),fs=FS) for v in stack(ms,sec,cents)]); return fade(norm(x),.05)
VOW={'a':((730,1.),(1090,.6),(2440,.32),(3400,.18)),'o':((450,1.),(800,.5),(2830,.12),(3500,.08)),'e':((530,1.),(1840,.45),(2480,.35),(3500,.15)),'i':((300,1.),(2200,.35),(3000,.3),(3700,.12)),'u':((325,1.),(700,.3),(2530,.05),(3500,.03))}
def choir(ms,sec,vow='a',att=.18,rel=.5,voices=5):  # a crowd on each note, none of them quite together
    n=int((sec+rel)*SR); t=np.arange(n)/SR; L=np.zeros(n); R=np.zeros(n)
    for m in ms:
        for k in range(voices):
            f=hz(m+rng.normal(0,.07))*(1+.006*np.sin(2*np.pi*U(4.6,6.2)*t+U(0,6))*np.clip((t-.2)/.5,0,1)+.004*np.interp(t,np.arange(0,t[-1]+.3,.2),rng.normal(0,1,len(np.arange(0,t[-1]+.3,.2))))); a,_=saws(f,[0],[1.],fs=SR); d=U(0,.045); e=np.clip((t-d)/att,0,1)**1.4*np.minimum(1,np.exp(-(t-sec)/(rel*.3))); p=U(-.9,.9); a=(a+noise((n+1)/SR)[:n]*.12)*e; L+=a*np.cos((p+1)*np.pi/4); R+=a*np.sin((p+1)*np.pi/4)
    out=[]
    for v in (L,R): out.append(sum(svf(v,f,f/(70+f*.045),'bp')*g for f,g in VOW[vow]))
    return fade(norm(hp(np.array(out),140)),.05)
def shout(f=165.,sec=.32,crowd=9,seed=0):  # "hey!" from a crowd
    r=np.random.default_rng(seed); n=int(sec*SR); t=np.arange(n)/SR; out=np.zeros((2,n))
    for k in range(crowd):
        ff=f*2**(r.normal(0,.16))*(1+.22*np.exp(-t/.05)-.25*np.clip((t-.14)/.18,0,1)); a,_=saws(ff,[0],[1.],fs=SR); d=r.uniform(0,.022); u=np.maximum(t-d,0); e=(1-np.exp(-u/.012))*np.exp(-(u/.17)**2.5); w=np.clip(u/.2,0,1); s=(a*1.1+r.standard_normal(n)*(.5*np.exp(-u/.02)+.12))*e; F=[(560-200*w,1.),(1750+350*w,.6),(2500+300*w,.4),(3600,.2)]; p=r.uniform(-.9,.9); out+=np.stack([sum(svf(s,q,7,'bp')*g for q,g in F)]*2)*np.array([[np.cos((p+1)*np.pi/4)],[np.sin((p+1)*np.pi/4)]])
    return fade(norm(shape(norm(out),2.4)),.03)

def dive(ms=(50,57,62),sec=.7,fall=14,lo=500,hi=6500,dirt=4.):  # a chord thrown off a roof
    t=np.arange(int(sec*FS))/FS; e=(1-ex(t,.001))*np.exp(-(t/(sec*.62))**3); L=np.zeros(len(t)); R=L.copy()
    for m in ms: a,b=saws(hz(m-fall*np.clip(t/sec,0,1)**1.6),[-15,-4,5,14],[.8,.6,.5,.3],[.3,.5,.6,.8]); L+=a; R+=b
    return fade(norm(down(*[eq(np.tanh(ladder(v*e*.4,lo+hi*ex(t,sec*.45),.35,1.6)*dirt),('hp',120),('lp',8500),fs=FS) for v in (L,R)])),.03)
def alarm(sec,a=69,b=74,rate=2.6): t=T(sec); f=hz(np.where((t*rate)%1<.5,a,b)); return norm(eq(pulse(f,.5,fs=SR)*.6+pulse(f*1.005,.4,fs=SR)*.4,('hp',400),('pk',1500,5,.9),('lp',4200)))
