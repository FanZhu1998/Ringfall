"""A small studio for writing the game's music offline: grid, synths, guitars, drums, effects, mastering.
Everything is rendered as an exact loop: notes wrap round the end, echoes and reverb are circular, and
anything with a memory is run twice so the second pass starts where the first one ended."""
import numpy as np, ctypes, os, re
from scipy.signal import resample_poly, butter, sosfilt, sosfreqz
SR=44100; OS=2; FS=SR*OS
LIB=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libstudio.so')); PD=ctypes.POINTER(ctypes.c_double)
ptr=lambda a:a.ctypes.data_as(PD); C=lambda a:np.ascontiguousarray(np.asarray(a,dtype=np.float64)); dd=ctypes.c_double; ll=ctypes.c_long
rng=np.random.default_rng(2077)
hz=lambda m:440*2**((np.asarray(m,dtype=float)-69)/12); dB=lambda v:20*np.log10(np.maximum(v,1e-9)); un=lambda d:10**(d/20)
SEMI={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s): m=re.fullmatch(r'([A-G])([#b]?)(-?\d)',s); return SEMI[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
full=lambda v,n:C(np.broadcast_to(v,(n,)).copy())

# ----- kernels
def ladder(x,fc,res=.2,drv=1.,fs=FS): x=C(x); n=len(x); y=np.empty(n); LIB.ladder(ptr(x),ptr(full(fc,n)),ptr(full(res,n)),dd(drv),ll(n),dd(fs),ptr(y)); return y
def svf(x,fc,q=.7,mode='lp',fs=SR): x=C(x); n=len(x); y=np.empty(n); LIB.svf(ptr(x),ptr(full(fc,n)),ptr(full(q,n)),ll(n),{'lp':0,'bp':1,'hp':2}[mode],dd(fs),ptr(y)); return y
def saws(f,cents,gl,gr=None,ph=None,fs=FS):
    f=C(f); K=len(cents); L=np.zeros(len(f)); R=np.zeros(len(f)); ph=C(rng.random(K) if ph is None else ph); LIB.saws(ll(len(f)),ptr(f),K,ptr(C(cents)),ptr(ph),ptr(C(gl)),ptr(C(gl if gr is None else gr)),dd(fs),ptr(L),ptr(R)); return L,R
def pulse(f,pw=.5,ph=0.,fs=FS): f=C(f); y=np.zeros(len(f)); LIB.pulse(ll(len(f)),ptr(f),ptr(full(pw,len(f))),dd(ph),dd(fs),ptr(y)); return y
sine=lambda f,ph=0.,fs=FS:np.sin(2*np.pi*(np.cumsum(f)/fs+ph)); phase=lambda f,fs=FS:2*np.pi*np.cumsum(f)/fs
def compress(x,thr=-18,ratio=4,att=.01,rel=.1,knee=6,key=None,makeup=0.,fs=SR): k=C(np.abs(x if key is None else key).max(0)); g=np.empty(len(k)); LIB.comp(ptr(k),ll(len(k)),dd(thr),dd(ratio),dd(knee),dd(att),dd(rel),dd(fs),ptr(g)); return x*g*un(makeup)
def crush(x,rate=11025,bits=8,fs=SR):
    def one(v): v=C(v); y=np.empty(len(v)); LIB.crush(ptr(v),ll(len(v)),dd(fs/rate),dd(2**(bits-1)),ptr(y)); return y
    return one(x) if x.ndim==1 else np.stack([one(v) for v in x])
def limit(x,ceil=.97,rel=.06): L=C(x[0]); R=C(x[1]); LIB.limit(ptr(L),ptr(R),ll(len(L)),dd(ceil),dd(rel),dd(SR)); return np.stack([L,R])
def modes(sec,f,dec,amp,pan=0,st=0,drop=0): f=C(np.atleast_1d(f)); K=len(f); n=int(sec*SR); L=np.zeros(n); R=np.zeros(n); a=[full(v,K) for v in (st,)]+[f]+[full(v,K) for v in (drop,dec,amp,pan)]; LIB.modes(K,*[ptr(v) for v in a],ll(n),dd(SR),ptr(L),ptr(R)); return np.stack([L,R])
def comb(x,d,fb=.5,damp=.3,mix=.5): x=C(x); y=np.empty(len(x)); LIB.comb(ptr(x),ptr(full(d,len(x))),dd(fb),dd(damp),dd(mix),ll(len(x)),ptr(y)); return y

# ----- shaping
def shape(x,g,os=4,bias=0.,out=1.): u=resample_poly(x,os,1,axis=-1); y=np.tanh(u*g+bias)-np.tanh(bias); return resample_poly(y,1,os,axis=-1)[...,:x.shape[-1]]*out
def fold(x,g,os=4): u=resample_poly(x,os,1,axis=-1)*g; return resample_poly(np.sin(u*1.5707963*.8),1,os,axis=-1)[...,:x.shape[-1]]
def bq(kind,f,g=0.,q=.707,fs=SR):
    w=2*np.pi*f/fs; A=10**(g/40); c,s=np.cos(w),np.sin(w); al=s/(2*q); r=2*np.sqrt(A)*al
    b,a={'pk':((1+al*A,-2*c,1-al*A),(1+al/A,-2*c,1-al/A)),'hp':(((1+c)/2,-(1+c),(1+c)/2),(1+al,-2*c,1-al)),'lp':(((1-c)/2,1-c,(1-c)/2),(1+al,-2*c,1-al)),'bp':((al,0,-al),(1+al,-2*c,1-al)),
         'ls':((A*((A+1)-(A-1)*c+r),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-r)),((A+1)+(A-1)*c+r,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-r)),
         'hs':((A*((A+1)+(A-1)*c+r),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-r)),((A+1)-(A-1)*c+r,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-r))}[kind]
    return np.array([[b[0]/a[0],b[1]/a[0],b[2]/a[0],1,a[1]/a[0],a[2]/a[0]]])
def eq(x,*bands,fs=SR): return sosfilt(np.concatenate([bq(b[0],*b[1:],fs=fs) for b in bands]),x,axis=-1)
hp=lambda x,f,o=2,fs=SR:sosfilt(butter(o,f,'hp',fs=fs,output='sos'),x,axis=-1); lp=lambda x,f,o=2,fs=SR:sosfilt(butter(o,f,'lp',fs=fs,output='sos'),x,axis=-1)
def around(fn,x,warm=1.5): k=min(x.shape[-1],int(warm*SR)); return fn(np.concatenate([x[...,-k:],x],-1))[...,k:]   # run something with a memory round the loop
def pan(x,p=0.): a=(p+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])*1.4142
def fade(x,o=.01,i=0.): x=x.copy(); k=min(int(o*SR),x.shape[-1]); x[...,-k:]*=np.linspace(1,0,k)**1.5; j=int(i*SR); x[...,:j]*=np.linspace(0,1,j) if j else 1; return x
noise=lambda sec:rng.standard_normal(int(sec*SR))*.33; tt=lambda sec:np.arange(int(sec*SR))/SR
def wide(x,ms=(7.,11.),depth=.9,rate=.35,mix=.5,low=350): # chorus on the upper part only, so the low end stays in the middle
    lo=lp(x,low,2); hi=x-lo; n=x.shape[-1]; t=np.arange(n)/SR; out=[]
    for c,m in enumerate(ms): d=(m+depth*np.sin(2*np.pi*(rate*(1+.13*c)*t+.25*c)))*SR/1000; src=hi if x.ndim==1 else hi[c]; out.append((lo if x.ndim==1 else lo[c])+src*(1-mix*.5)+np.interp((np.arange(n)-d)%n,np.arange(n+1),np.append(src,src[0]))*mix*(1 if c else -1))
    return np.stack(out)

# ----- loudness, the way broadcasters measure it
def _k(): f,G,Q=1681.974450955533,3.999843853973347,.7071752369554196; K=np.tan(np.pi*f/SR); Vh=10**(G/20); Vb=Vh**.4996667741545416; a0=1+K/Q+K*K; s1=[(Vh+Vb*K/Q+K*K)/a0,2*(K*K-Vh)/a0,(Vh-Vb*K/Q+K*K)/a0,1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]; f,Q=38.13547087602444,.5003270373238773; K=np.tan(np.pi*f/SR); a0=1+K/Q+K*K; return np.array([s1,[1,-2,1,1,2*(K*K-1)/a0,(1-K/Q+K*K)/a0]])
KW=_k()
def lufs(x,gate=True):
    y=sosfilt(KW,x if x.ndim==2 else np.stack([x,x]),axis=-1); w,h=int(.4*SR),int(.1*SR); c=np.concatenate([[0],np.cumsum((y**2).sum(0))]); i=np.arange(0,max(1,y.shape[1]-w),h); e=(c[np.minimum(i+w,y.shape[1])]-c[i])/w
    if gate: e=e[-.691+10*np.log10(e+1e-12)>-70]; e=e[10*np.log10(e+1e-12)>10*np.log10(e.mean()+1e-12)-10] if len(e) else np.array([1e-9])
    return -.691+10*np.log10(e.mean()+1e-12)

# ----- the grid
class Grid:
    def __init__(s,bpm,bars,steps=16,swing=0.): s.bpm,s.bars,s.steps,s.swing=bpm,bars,steps,swing; s.sec=240/bpm/steps; s.bar=240/bpm; s.L=int(round(s.bar*bars*SR)); s.n=bars*steps
    def zero(s): return np.zeros((2,s.L))
    def at(s,step): k=int(np.floor(step)); return step*s.sec+(s.swing*s.sec if k%2 and step==k else 0)
    def put(s,dst,src,step,g=1.,off=0.):
        src=src if src.ndim==2 else np.stack([src,src]); i=int(round((s.at(step)+off)*SR))%s.L; n=src.shape[1]; k=0
        while k<n: m=min(n-k,s.L-i); dst[:,i:i+m]+=src[:,k:k+m]*g; k+=m; i=0
        return dst
    def drums(s,pattern,hits,g=1.,tight=.0008,vary=.06,pans=None,off=0.):  # pattern: one character a step; X x o - are four levels
        p=pattern.replace(' ','').replace('|',''); p=(p*(s.n//len(p)+1))[:s.n]; out=s.zero(); k=0
        for i,c in enumerate(p):
            v={'X':1.,'x':.72,'o':.46,'-':.26}.get(c)
            if v: h=hits[k%len(hits)]; k+=1; h=h if h.ndim==2 else pan(h,pans[i%len(pans)] if pans else 0); s.put(out,h,i,g*v*(1+rng.uniform(-vary,vary)),off+rng.uniform(-tight,tight)*(v<1))
        return out
    def steps_of(s,pattern): p=pattern.replace(' ','').replace('|',''); p=(p*(s.n//len(p)+1))[:s.n]; return [i for i,c in enumerate(p) if c in 'Xx']
    def duck(s,steps,depth=.7,hold=.03,rel=.17,at=.004):  # the gap every kick leaves in everything else
        g=np.ones(s.L); n=int((hold+rel*2.2)*SR); u=np.maximum(np.arange(n)/SR-hold,0)/rel; c=1-depth*np.exp(-(u**1.6)*2.2); k=int(at*SR); c[:k]=np.linspace(1,1-depth,k)
        for st in steps:
            i=int(round(s.at(st)*SR))-int(.002*SR); j=np.arange(i,i+n)%s.L; g[j]=np.minimum(g[j],c)
        return g
    def only(s,x,bars):  # keep a part in some bars only, with a hair of fade at the edges
        b=(bars.replace(' ','')*(s.bars//len(bars.replace(' ',''))+1))[:s.bars]; n=s.L/s.bars; m=np.zeros(s.L)
        for i,c in enumerate(b):
            if c!='0' and c!='.': m[int(round(i*n)):int(round((i+1)*n))]=1 if c in '1X' else int(c)/9
        k=int(.004*SR); m=np.convolve(np.concatenate([m[-k:],m,m[:k]]),np.ones(k)/k,'same')[k:-k]; return x*m
    def notes(s,text,shift=0):  # 'D1:2 . F1! E1~'  name, :length in steps, ! accent, ~ slide in, . rest
        out=[]; at=0.
        for w in text.replace('|',' ').split():
            m=re.fullmatch(r"(\.|[A-G][#b]?-?\d)(?::([\d.]+))?([!~'-]*)",w)
            if not m: raise ValueError(w)
            n=float(m[2] or 1)
            if m[1]!='.': out.append([at,n,midi(m[1])+shift,1.25 if '!' in m[3] else .7 if '-' in m[3] else 1.,'~' in m[3],.4 if "'" in m[3] else 1.])
            at+=n
        s.len=at; return out
    def fill(s,notes,length):  # repeat a phrase to the end of the loop
        return [[a+k*length,*r] for k in range(int(np.ceil(s.n/length))) for a,*r in notes if a+k*length<s.n]
    def song(s,phrases):  # [(text, shift)] one after the other
        out=[]; at=0.
        for p in phrases: t,sh=(p,0) if isinstance(p,str) else p; q=s.notes(t,sh); out+=[[a+at,*r] for a,*r in q]; at+=s.len
        assert abs(at-s.n)<1e-6 or s.n%at<1e-6,(at,s.n); return s.fill(out,at)

class Line:
    """one voice reading a list of notes: pitch with slides, and envelopes, over two passes of the loop"""
    def __init__(s,g,notes,glide=.03,gate=.9,vib=0.,vibhz=5.4):
        s.g=g; s.n=2*g.L*OS; two=[[a+k*g.n,*r] for k in (0,1) for a,*r in notes]; s.ev=[]
        st=[int(round(g.at(a%g.n)*FS))+int(a//g.n)*g.L*OS for a,*_ in two]; lf=np.full(s.n,np.log2(hz(two[0][2])))
        for k,(a,n,m,v,sl,sh) in enumerate(two):
            i=st[k]; j=st[k+1] if k+1<len(two) else s.n; tie=k+1<len(two) and two[k+1][4]; e=min(j,i+int(n*g.sec*FS*(1 if tie else gate*sh))); s.ev.append((i,j,e,v,sl,m)); to=np.log2(hz(m)); t=np.arange(j-i)/FS; lf[i:j]=to+((lf[i-1] if i else to)-to)*np.exp(-t/glide) if sl else to
            if vib: lf[i:j]+=vib/1200*np.clip((t-.16)/.25,0,1)*np.sin(2*np.pi*vibhz*t)
        s.f=2**lf
    def env(s,a=.002,d=.1,sus=0.,r=.02,vel=1.,curve=1.):  # retriggers on every note that isn't slid into
        y=np.zeros(s.n); last=0.
        for i,j,e,v,sl,_ in s.ev:
            t=np.arange(j-i)/FS; k=e-i; h=v**vel
            x=h*np.maximum(sus,.0)+(last-h*sus)*np.exp(-t/.02) if sl else h*(1-np.exp(-t/a))*(sus+(1-sus)*np.exp(-(t/d)**curve))+last*np.exp(-t/.0015)
            if k<len(x): x[k:]*=np.exp(-(t[k:]-t[k])/r)
            y[i:j]=x; last=x[-1] if len(x) else last
        return y
    def out(s,*ch): return np.stack([resample_poly(c,1,OS)[s.g.L:2*s.g.L] for c in ch])

# ----- space
def _ir(rt,bright,pre,seed,early=1.):
    r=np.random.default_rng(seed); n=int(rt*1.3*SR); t=np.arange(n)/SR; h=[]
    for c in (0,1):
        w=r.standard_normal(n); a=lp(w,bright*.12,1); b=lp(w,bright*.4,1)-a; e=lp(w,bright,1)-lp(w,bright*.4,1); y=a*1.3*np.exp(-6.9*t/(rt*1.05))+b*np.exp(-6.9*t/(rt*.8))+e*np.exp(-6.9*t/(rt*.45)); y*=1-np.exp(-t/.006)
        for _ in range(9): y[int(r.uniform(.003,.05)*SR)]+=r.choice([-1,1])*r.uniform(3,9)*early
        h.append(np.concatenate([np.zeros(int(pre*SR)),y]))
    h=hp(np.array(h),160); return h/np.sqrt((h**2).sum(1).mean())
def circ(x,h): L=x.shape[-1]; h=h[:,:L] if h.shape[1]>=L else np.pad(h,((0,0),(0,L-h.shape[1]))); return np.fft.irfft(np.fft.rfft(x,axis=-1)*np.fft.rfft(h,axis=-1),L,axis=-1)
_c={}
def space(x,rt=2.2,bright=5000,pre=.02,seed=1,early=1.): k=(rt,bright,pre,seed,early); _c.setdefault(k,_ir(*k)); return circ(x,_c[k])
def echo(x,sec,fb=.45,n=7,bright=3200,low=300):  # ping-pong, each repeat duller than the last
    L=x.shape[-1]; h=np.zeros((2,min(L,int(sec*n*SR)+4000))); 
    for k in range(1,n+1): i=int(round(sec*k*SR)); s=np.zeros(3000); s[0]=1; s=hp(lp(s,bright*.88**k,2),low,1); h[(k+1)%2,i:i+3000]+=s[:h.shape[1]-i][:3000]*fb**(k-1)
    m=x.mean(0); return circ(np.stack([m,m]),h)

# ----- mastering
THIRDS=np.array([31.5,40,50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000,6300,8000,10000,12500,16000])
def thirds(x):
    m=x if x.ndim==2 else np.stack([x,x]); n=1<<15; w=np.hanning(n); P=0; k=max(1,(m.shape[1]-n)//(n//2)); 
    for i in range(k): P=P+(np.abs(np.fft.rfft(m[:,i*n//2:i*n//2+n]*w,axis=1))**2).sum(0)
    f=np.fft.rfftfreq(n,1/SR); return np.array([10*np.log10(P[(f>=c/2**(1/6))&(f<c*2**(1/6))].sum()/k/n/n*4+1e-15) for c in THIRDS])
def match(x,target,amount=.6,most=5.):  # ease the long-term balance towards a target curve with a gentle fixed eq
    d=target-thirds(x); d-=np.average(d,weights=np.where((THIRDS>60)&(THIRDS<8000),1,.2)); d=np.convolve(np.pad(d,2,'edge'),[.1,.2,.4,.2,.1],'valid')*amount; d=np.clip(d,-most,most); L=x.shape[-1]; f=np.fft.rfftfreq(L,1/SR); g=np.interp(np.log(np.maximum(f,20)),np.log(THIRDS),d); return np.fft.irfft(np.fft.rfft(x,axis=-1)*un(g),L,axis=-1),d
