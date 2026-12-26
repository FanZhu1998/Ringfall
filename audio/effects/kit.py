import numpy as np, ctypes, os
from scipy.signal import fftconvolve, resample_poly, butter, sosfilt
SR=44100; L_=ctypes.CDLL(os.path.join(os.path.dirname(os.path.abspath(__file__)),'libdsp.so')); D=ctypes.POINTER(ctypes.c_double)
p=lambda a:a.ctypes.data_as(D); c=lambda a:np.ascontiguousarray(np.asarray(a,dtype=np.float64)); d=ctypes.c_double
rng=np.random.default_rng(7)
N=lambda s:int(round(s*SR)); T=lambda s:np.arange(N(s))/SR
def arr(v,n): return c(np.broadcast_to(v,(n,)).copy())
def flt(x,fc,q=.7,mode='lp'): x=c(x); y=np.zeros_like(x); f=arr(fc,len(x)); L_.svf(p(x),p(f),d(q),len(x),{'lp':0,'bp':1,'hp':2}[mode],p(y)); return y
def disperse(x,a,n): x=c(x); y=np.zeros_like(x); L_.disperse(p(x),len(x),d(a),int(n),p(y)); return y
def comb(x,delay,fb=.6,damp=.2,mix=.5): x=c(x); y=np.zeros_like(x); dl=arr(delay,len(x)); L_.comb(p(x),p(dl),d(fb),d(damp),d(mix),len(x),p(y)); return y
def modes(sec,st,f,dec,amp,pan=0,drop=0):
    f=c(np.atleast_1d(f)); K=len(f); n=N(sec); L=np.zeros(n); R=np.zeros(n); a=[arr(v,K) for v in (st,)]+[f]+[arr(v,K) for v in (drop,dec,amp,pan)]
    L_.modes(K,p(a[0]),p(a[1]),p(a[2]),p(a[3]),p(a[4]),p(a[5]),n,p(L),p(R)); return np.stack([L,R])
def grit(sec,st,f,q,dec,amp,pan=0):
    st=c(np.atleast_1d(st)); K=len(st); n=N(sec); L=np.zeros(n); R=np.zeros(n); a=[st]+[arr(v,K) for v in (f,q,dec,amp,pan)]
    L_.grit(K,*[p(v) for v in a],int(rng.integers(1<<30)),n,p(L),p(R)); return np.stack([L,R])
def limit(x,ceil=.94,rel=.08): L=c(x[0]); R=c(x[1]); L_.limit(p(L),p(R),len(L),d(ceil),d(rel)); return np.stack([L,R])
def white(s): return rng.standard_normal(N(s))*.33
def colour(s,k):  # k=.5 pink, 1 brown
    n=N(s); X=np.fft.rfft(rng.standard_normal(n)); f=np.maximum(np.fft.rfftfreq(n,1/SR),18); x=np.fft.irfft(X/f**k,n); return x/np.std(x)*.3
pink=lambda s:colour(s,.5); brown=lambda s:colour(s,1.)
def wander(s,hz,lo=0.,hi=1.):  # slow random curve
    k=max(4,int(s*hz)+4); v=rng.random(k); x=np.linspace(0,k-1.001,N(s)); i=x.astype(int); f=x-i; f=f*f*(3-2*f); return lo+(hi-lo)*(v[i]*(1-f)+v[np.minimum(i+1,k-1)]*f)
def ad(s,a,dec): t=T(s); return (1-np.exp(-t/max(a,1e-5)))*np.exp(-t/dec)
def glide(s,f0,f1,tau): return f1+(f0-f1)*np.exp(-T(s)/tau)
def osc(f,shape='sin',ph=0.):
    x=np.cumsum(f)/SR+ph
    if shape=='sin': return np.sin(2*np.pi*x)
    x=x%1; return {'saw':2*x-1,'sq':np.sign(.5-x),'tri':4*np.abs(x-.5)-1}[shape]
def drive(x,g,os=4): u=resample_poly(x,os,1,axis=-1); return resample_poly(np.tanh(u*g),1,os,axis=-1)[...,:x.shape[-1]]/np.tanh(min(g,3))
def st(x,pan=0.): a=(pan+1)*np.pi/4; return np.stack([x*np.cos(a),x*np.sin(a)])*1.2
def wide(f): return np.stack([f(),f()])  # two different takes, left and right
def put(dst,src,at=0.,g=1.): i=N(at); m=min(src.shape[-1],dst.shape[-1]-i); dst[...,i:i+m]+=src[...,:m]*g; return dst
def hp(x,f,o=2): return sosfilt(butter(o,f,'hp',fs=SR,output='sos'),x,axis=-1)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lp',fs=SR,output='sos'),x,axis=-1)
_ir={}
def room(x,rt=.5,wet=.2,bright=6000,pre=.004):  # stereo room: noise whose top dies faster than its bottom
    key=(rt,bright)
    if key not in _ir:
        n=N(rt*1.25); t=np.arange(n)/SR; h=[]
        for _ in range(2):
            w=rng.standard_normal(n); lo=lp(w,bright*.18,1)*np.exp(-6.9*t/rt); hi=lp(w-lp(w,bright*.18,1),bright,1)*np.exp(-6.9*t/(rt*.5)); e=lo*1.6+hi; e[:N(.002)]*=np.linspace(0,1,N(.002)); h.append(e)
        h=np.array(h); _ir[key]=h/np.sqrt((h**2).sum(1).mean())
    h=_ir[key]; n=x.shape[-1]; y=np.stack([fftconvolve(x[i],h[i])[:n] for i in (0,1)]); k=N(pre); y=np.concatenate([np.zeros((2,k)),y[:,:n-k]],1) if k else y
    return x+wet*y
def fade(x,out=.03,in_=0.):
    n=x.shape[-1]; k=min(N(out),n); x=x.copy(); x[...,n-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    if in_: j=N(in_); x[...,:j]*=np.linspace(0,1,j)
    return x
def loud(x):  # loudest 50 ms, weighted towards what a phone speaker can play
    y=hp(x,200,2); w=N(.05); n=max(1,y.shape[-1]//(w//2)-1); return max(np.sqrt((y[:,i*w//2:i*w//2+w]**2).mean()) for i in range(n))
def punch(x,amt=.8):  # lift the attacks: compare a fast level reading with a slow one
    m=np.abs(x).max(0); one=lambda f:sosfilt(butter(1,f,'lp',fs=SR,output='sos'),m); g=np.clip(one(90)/(one(7)*1.25+one(90)*.12+1e-4),.62,2.3)**amt; g=np.convolve(g,np.hanning(65)/np.hanning(65).sum(),'same'); return x*g
def master(x,target=-15.,low=40,amt=.7,ceil=.92):
    x=punch(hp(x,low,2),amt); x=x/max(loud(x),1e-9)*10**(target/20); return limit(x,ceil,.05)
