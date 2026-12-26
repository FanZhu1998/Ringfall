"""the mixing desk: balance the parts, make room for the kick, add space, master, and cut the lanes together"""
from gear import *
from view import picture, bars
import json, subprocess
from scipy.io import wavfile
os.makedirs('work',exist_ok=True)  # loops on their way to the mp3s, and pictures of them
# how a modern hard electronic record sits across the spectrum, third by third
CURVE=np.array([-11,-6.5,-2.5,-1,-1,-1.6,-2.6,-3.8,-4.8,-5.6,-6.4,-7.2,-7.8,-8.3,-8.7,-9,-9.4,-9.8,-10.4,-11.2,-12.2,-13.6,-15.2,-17.2,-19.4,-22.4,-26,-33.])
class Part:
    def __init__(s,x,lu,duck=.0,room=0.,hall=0.,echo=0.,eq=None,only=None): s.x,s.lu,s.duck,s.room,s.hall,s.echo,s.eq,s.only=x,lu,duck,room,hall,echo,eq,only
PROBE={}
def heard(g):  # in how much of its playing time does each part own at least a few bands of the spectrum?
    names=list(PROBE); n=4096; hop=2205; F=np.fft.rfftfreq(n,1/SR); ed=np.geomspace(60,12000,41); W=np.array([(F>=a)&(F<b) for a,b in zip(ed[:-1],ed[1:])],float); w=np.hanning(n); E=[]
    for k in names: m=PROBE[k].mean(0); m=np.pad(m,(0,n)); fr=np.stack([m[i:i+n]*w for i in range(0,g.L,hop)]); E.append((np.abs(np.fft.rfft(fr,axis=1))**2)@W.T+1e-9)
    E=np.array(E); tot=E.sum(0); out=[]
    for k,e in zip(names,E): on=e.sum(1)>e.sum(1).max()*1e-3; own=(e>(tot-e)*.63).sum(1); own2=(e>(tot-e)*.2).sum(1); out.append((k,(own[on]>=3).mean()*100,own2[on].mean()))
    print('   heard: '+'  '.join(f'{k} {a:.0f}%/{b:.0f}' for k,a,b in out)); PROBE.clear()
DRUMS=('kick','snare','ghost','break','hats','open','ride','shake','ticks','fill','crash','toms','clap','soft','anvil')
def mix(g,parts,lane,kicks,snares=(),curve=.5,drive=1.25,out=-11.,show=None,rel=.15,hallrt=2.3,cuts=(),stutter=(),bed=0.,snap=.32,probe=False):
    """lane: {part: change in dB, or (change, 'which bars')}. drums and everything else go through separate buses,
    so the bed can be squeezed without flattening the hits. cuts: (step, length) where the bed drops dead.
    stutter: (step, length, slice in steps)"""
    duck=g.duck(kicks,1.,.035,rel); sd=1-snap*(1-g.duck(snares,1.,.05,.09)) if len(snares) else 1.; B=g.zero(); D=g.zero(); r=g.zero(); h=g.zero(); e=g.zero(); report=[]
    for name,v in lane.items():
        p=parts[name]; v,only=(v if isinstance(v,tuple) else (v,p.only)); x=p.x; drum=name.rstrip('0123456789') in DRUMS
        if p.eq: x=around(lambda q:eq(q,*p.eq),x)
        x=x*un(p.lu-lufs(x)+v+(0 if drum else bed))
        if only: x=g.only(x,only)
        if p.duck: x=x*(1-p.duck*(1-duck))
        if probe: PROBE[name]=around(lambda q:x,x) if 0 else x.copy()
        if drum: D+=x
        else: x=x*sd; B+=x
        report.append((name,lufs(x)))
        if p.room: r+=x*p.room
        if p.hall: h+=x*p.hall
        if p.echo: e+=x*p.echo
    for a,n in cuts:
        i,j=int(g.at(a)*SR),int(g.at(a+n)*SR); m=np.ones(g.L); k=int(.004*SR); m[i:j]=0; m[i-k:i]=np.linspace(1,0,k); m[max(0,j-60):j]=np.linspace(0,1,60); B*=m
    B=around(lambda q:compress(q,dB(np.sqrt((q**2).mean()))+3,2.6,.012,.12,8),B); C_=around(lambda q:compress(shape(q,2.6),-24,5,.002,.06,6),D); D=D+C_*.22
    k=1-.55*(1-duck); wet=space(r,.55,7000,.004,2)*.9+space(h,hallrt,4600,.022,3,.6)*k; ec=echo(e,g.sec*3,.46,6,3000,380)*k; x=B+D+wet+ec+space(ec,hallrt,4000,.02,3,.6)*.18
    for a,n,sl in stutter:
        i=int(g.at(a)*SR); w=int(sl*g.sec*SR); s=x[:,i:i+w].copy(); q=min(80,w//8); s[:,:q]*=np.linspace(0,1,q); s[:,-q:]*=np.linspace(1,0,q)
        for c in range(int(round(n/sl))): x[:,i+c*w:i+c*w+w]=s*(.72+.28*(c%2==0))
    x=around(lambda q:eq(q,('hp',30)),x); x,d=match(x,CURVE,curve); x=x*un(-15-lufs(x))
    x=around(lambda q:compress(q,-11,1.7,.025,.16,8),x); x=x*un(-13-lufs(x)); x=around(lambda q:shape(q,drive,4)/np.tanh(drive)*.9,x)
    x=around(lambda q:eq(q,('hp',28),('lp',17500)),x); x=x*un(out-lufs(x)); x=around(lambda q:limit(q,.94,.05),x)
    if show: print(show,' '.join(f'{n} {l:.0f}' for n,l in report)); print('   loudness',round(lufs(x),1),'peak',round(dB(np.abs(x).max()),1),'crest',round(dB(np.abs(x).max())-dB(np.sqrt((x**2).mean())),1),'width',round(float(np.std(x[0]-x[1])/np.std(x[0]+x[1])),2),'eq',' '.join(f'{v:.0f}' for v in d))
    return x
def save(x,path): wavfile.write(path,SR,(np.clip(x,-1,1).T*32767).astype(np.int16))
