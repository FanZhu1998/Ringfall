import sys, os, json, numpy as np
from kit import *
from scipy.io import wavfile
U=lambda a,b,n=None: rng.uniform(a,b,n)
logn=lambda mid,octs,n: mid*2**(rng.standard_normal(n)*octs)

def explosion(size, metal=0., sec=None):
    sec=sec or .85+size*1.15; t=T(sec)
    def body():
        e=(.95*np.exp(-t/(.032+.034*size))+.27*np.exp(-t/(.15+.25*size)))*(1-np.exp(-t/.0008))
        fc=(240+(9000-1500*size)*np.exp(-t/(.045+.07*size))+1100*np.exp(-t/(.1+.32*size)))*wander(sec,14,.7,1.35)
        return flt(pink(sec)*1.5+white(sec)*.6,fc,.8)*e*wander(sec,24,.6,1.3)
    x=drive(wide(body)*2.4,2.6)*(1.25+.25*size)
    x+=st(hp(white(sec)*np.exp(-t/.0026)*5.5,1100))
    for at in U(.008,.03+.03*size,2+int(size*2)): put(x,st(hp(white(.05)*np.exp(-T(.05)/.004)*3.2,800),U(-.7,.7)),at)
    x+=st(drive(osc(glide(sec,215,46,.028))*ad(sec,.001,.075+.05*size),2.2))*.85
    x+=st(drive(osc(glide(sec,90,27,.11+.08*size))*ad(sec,.004,.2+.32*size),1.7))*.75
    x+=drive(wide(lambda:flt(white(sec),glide(sec,900,260,.12+.1*size),1.1,'bp')*ad(sec,.002,.1+.13*size))*3,3.)*.55     # the part a phone can play
    k=int(30+70*size); s=.03+rng.exponential(.18+.33*size,k)
    x+=grit(sec,s,logn(1900,.8,k),U(1.5,6,k),U(.003,.02,k),U(0,1,k)**2*.9*np.exp(-s/(.4+.8*size)),U(-.9,.9,k))
    k=int(8+22*size); s=.05+rng.exponential(.2+.3*size,k); x+=modes(sec,s,logn(620,.7,k),U(.008,.04,k),U(0,1,k)**2*.45*np.exp(-s/(.3+.5*size)),U(-.8,.8,k))
    if metal:
        k=18; x+=modes(sec,U(0,.09,k),logn(1300,1.,k),U(.07,.42,k),U(.02,.12,k)*metal,U(-.8,.8,k),U(0,.5,k))
        k=34; s=.02+rng.exponential(.12,k); x+=grit(sec,s,U(3000,8500,k),U(3,9,k),U(.002,.012,k),U(0,.7,k)*metal,U(-.9,.9,k))
    return fade(room(x,.7+size*1.1,.15+.06*size,3800,.012),.18)

def laser(i):
    sec=.34; t=T(sec); k=[1,1.06,.95,1.03,.975][i]; a=[-.62,-.6,-.64,-.61,-.63][i]
    exc=np.zeros(N(sec)); exc[:N(.0016)]=rng.standard_normal(N(.0016))*np.hanning(N(.0016)); exc[0]=2.5; exc=lp(exc,9500,1)
    cable=disperse(exc,a,int(820/k)); cable/=np.abs(cable).max(); cable*=(.25+.75*(1-np.exp(-t/.02)))*np.exp(-t/.075)
    cable=comb(cable,N(.0011)*(1+.25*np.sin(2*np.pi*21*t)),.45,.3,.4)
    f=glide(sec,2350*k,190*k,.026)*(1+.012*np.sin(2*np.pi*88*t)); zap=drive((osc(f)+.35*osc(f*1.007,'tri'))*ad(sec,.0008,.052),3.2)
    punch=drive(osc(glide(sec,240,62,.013))*ad(sec,.0008,.032),2.)
    air=flt(white(sec),glide(sec,7800,1500,.03),1.2,'bp')*ad(sec,.0005,.03)*2.2
    snap=hp(white(sec)*np.exp(-t/.0011)*2.4,2600)
    x=st(drive(cable*1.1+zap*.62+punch*.6+air*.35+snap*.5,1.5))
    return fade(room(x,.22,.16,6500,.006),.05)

def chip(i):
    sec=.2; k=9; base=[2100,2700,1750,3200,2350][i]; f=base*np.array([1,1.38,1.91,2.47,3.2,.52,.71,4.1,2.83])*U(.95,1.05,k); t=T(sec)
    x=modes(sec,U(0,.004,k),f,U(.005,.024,k),U(.12,.5,k),U(-.3,.3,k)); x+=st(flt(white(sec),glide(sec,6500,1800,.006),.9,'bp')*np.exp(-t/.006)*2.2)
    x+=st(osc(glide(sec,330,130,.01))*ad(sec,.0008,.022))*.8
    s=.004+rng.exponential(.018,14); x+=grit(sec,s,logn(3600,.5,14),U(3,8,14),U(.002,.007,14),U(0,.5,14),U(-.6,.6,14))
    return fade(room(drive(x,1.4),.18,.14,6000),.03)

def shatter(size):  # 1 pebble, 2 boulder, 3 berg
    sec=[0,.62,.95,1.5][size]; t=T(sec); mid=[0,4300,2900,2000][size]
    x=st(hp(white(sec)*np.exp(-t/.003)*3,900))
    for at in U(.012,.05+.02*size,1+size): put(x,st(hp(white(.03)*np.exp(-T(.03)/.0025)*1.8,1200),U(-.5,.5)),at)
    k=int(150*size**1.3); s=rng.exponential(.045+.05*size,k); x+=grit(sec,s,logn(mid,.65,k),U(2,9,k),U(.0015,.012,k),U(0,1,k)**1.5*1.05*np.exp(-s/(.12+.16*size)),U(-.85,.85,k))   # crunch
    k=int(16+14*size); s=.01+rng.exponential(.1+.09*size,k); x+=modes(sec,s,logn(4600-500*size,.45,k),U(.025,.15,k),U(0,1,k)**2*.3*np.exp(-s/(.12+.1*size)),U(-.9,.9,k),U(0,.3,k))                       # splinters ringing
    x+=drive(wide(lambda:flt(pink(sec),glide(sec,3200,260,.05+.03*size),.8)*ad(sec,.001,.04+.05*size))*2.2,2.2)*.5
    x+=st(drive(osc(glide(sec,190-28*size,44,.03+.012*size))*ad(sec,.001,.05+.05*size),1.8))*(.3+.16*size)
    return fade(room(x,.35+.3*size,.16+.05*size,5500,.008),.1)

def whine(i):  # an engine letting go
    sec=.75; t=T(sec); f=glide(sec,[1500,1250][i],85,.2)*(1+.09*np.sin(2*np.pi*np.cumsum(glide(sec,34,9,.3))/SR))
    x=flt(osc(f,'saw')*.5+osc(f*1.012,'sq')*.3+osc(f*.5,'saw')*.4,f*2.6+300,2.2)*ad(sec,.006,.26); x+=flt(white(sec),f*2+200,3,'bp')*ad(sec,.004,.2)*1.4
    gate=(wander(sec,70)>.62)*1.; x+=hp(white(sec),2600)*lp(gate,900,1)*np.exp(-t/.22)*1.1
    return fade(room(st(drive(x,2.2)),.6,.25,4500),.1)

def flyby(big,i):
    sec=1.25 if big else .62; t=T(sec); tp=.36 if big else .17; w=.105 if big else .046; k=[1,1.18,.86,1.07][i]
    dop=1-.42*np.tanh((t-tp)/(w*1.1)); e=1/(1+((t-tp)/w)**2)**np.where(t<tp,1.5,.95)
    def take():
        lo=flt(pink(sec),(230 if big else 520)*k*dop,.9,'bp')*2.4; hi=flt(white(sec),(1100 if big else 2500)*k*dop,.8,'bp')*(.7 if big else 1.)
        return comb(lo+hi,N(.0026)*(2-dop)*k+8,.42,.35,.38)*e*wander(sec,34,.7,1.2)
    x=drive(wide(take)*2,1.6)
    x+=st(osc((66 if big else 118)*k*dop,'tri')*e**1.4)*(.8 if big else .3)
    return fade(room(x,.5,.14,5000),.08,.01)

def hurt(i):
    sec=1.25; t=T(sec); k=30; f=(92 if i else 104)*np.arange(1,k+1)**1.33*U(.96,1.04,k)
    x=modes(sec,U(0,.003,k),f,np.clip(.62/np.arange(1,k+1)**.6,.04,.5),.5/np.arange(1,k+1)**.42,U(-.5,.5,k),U(0,.12,k)); x=drive(x,2.4)*.8
    x+=drive(wide(lambda:flt(pink(sec)+white(sec)*.5,300+7500*np.exp(-t/.05),.8)*ad(sec,.0008,.11))*3,3.4)*.9
    x+=st(drive(osc(glide(sec,120,33,.09))*ad(sec,.001,.3),2.2))*.9
    arc=lp((wander(sec,120)>.55)*1.,1500,1)*wander(sec,30,.2,1); hum=osc(np.full(N(sec),100.),'saw')*.4+white(sec)                                                                         # shield arcing over
    x+=wide(lambda:hp(hum*arc,1500)*np.exp(-t/.3)*(1-np.exp(-t/.02))*1.2)
    k=46; s=.01+rng.exponential(.13,k); x+=modes(sec,s,U(3800,9200,k),U(.01,.07,k),U(0,1,k)**2*.2,U(-.95,.95,k))
    return fade(room(x,1.1,.24,4500,.01),.2)

def boost_on():
    sec=1.7; t=T(sec)
    fc=180+4600*(1-np.exp(-t/.07))*np.exp(-t/.42)+500
    x=drive(wide(lambda:flt(pink(sec)*1.4+white(sec)*.4,fc*wander(sec,20,.75,1.3),.9)*(1-np.exp(-t/.03))*(.75*np.exp(-t/.22)+.25*np.exp(-t/.7))*wander(sec,38,.65,1.2))*3,2.8)
    x+=st(drive(osc(48+34*np.exp(-((t-.12)/.09)**2))*ad(sec,.02,.36),2.))*.9
    f=80+300*(1-np.exp(-t/.28)); s=flt(osc(f,'saw')+osc(f*1.008,'saw')+osc(f*1.5,'saw')*.5,500+f*6,1.4); x+=st(drive(s*(1-np.exp(-t/.09))*np.exp(-t/.5),1.6))*.34
    x+=st(hp(white(sec)*np.exp(-t/.003)*2,1500))*.6
    return fade(room(x,.8,.18,5000),.25)
def boost_off():
    sec=.85; t=T(sec); x=drive(wide(lambda:flt(pink(sec),glide(sec,3000,220,.16),.9)*ad(sec,.012,.17)*wander(sec,26,.7,1.2))*2.2,1.8)
    k=16; s=.02+rng.exponential(.12,k); x+=grit(sec,s,logn(500,.4,k),U(1,3,k),U(.01,.03,k),U(.1,.5,k),U(-.4,.4,k)); f=glide(sec,330,70,.2); x+=st(flt(osc(f,'saw'),f*3,1)*ad(sec,.01,.2))*.25
    return fade(room(x,.5,.16,4000),.15)
def roll(i):
    sec=.62; t=T(sec); L=np.zeros((2,N(sec)))
    for at,pn,g in ((.02,-.75,1.),(.2,.75,.85)):
        s=.34; u=T(s); tp=.12; e=1/(1+((u-tp)/.045)**2)**1.3; y=comb(flt(white(s)+pink(s),(700+2100*e)*(1+.12*i),1.1,'bp')*e,N(.0016)*(1.4-e*.7)+4,.5,.3,.4); q=np.linspace(pn,-pn,N(s)); put(L,np.stack([y*np.cos((q+1)*np.pi/4),y*np.sin((q+1)*np.pi/4)])*2.4,at)
    f=380+210*np.sin(np.pi*np.clip(t/.42,0,1)); servo=osc(f+osc(f*.5)*140,'tri')*np.sin(np.pi*np.clip(t/.44,0,1))**.6*(.7+.3*osc(np.full(N(sec),52.)))
    return fade(room(drive(L,1.5)+st(flt(servo,2200))*.17,.35,.14,5000),.08)
def deflect(i):
    sec=.75; t=T(sec); exc=np.zeros(N(sec)); exc[:N(.001)]=rng.standard_normal(N(.001)); exc[0]=2; up=disperse(lp(exc,8000,1),[.66,.62,.69][i],620); up/=np.abs(up).max()
    k=9; f=[1180,1390,1030][i]*np.array([1,1.51,2.19,2.98,3.87,.5,4.93,1.02,2.21]); x=modes(sec,.012,f,U(.07,.34,k),.32/np.arange(1,k+1)**.4,U(-.6,.6,k),U(-.35,.1,k)); x*=1+.35*np.sin(2*np.pi*31*t)
    x+=st(drive(up*np.exp(-t/.11)*1.3,1.6))*.9; x+=st(hp(white(sec)*np.exp(-t/.002)*2,2000)); x+=st(osc(glide(sec,420,120,.02))*ad(sec,.001,.03))*.7
    return fade(room(comb(x[0],N(.0009)*(1+.5*np.sin(2*np.pi*6*t))+3,.4,.2,.3)[None]*np.array([[1],[.8]])+x*.6,.7,.22,7000),.12)
def foe_shot(i):
    sec=.42; t=T(sec); k=[1,.92,1.09][i]; f=glide(sec,330*k,78*k,.075); m=osc(f*1.51)*f*(1.2+6*np.exp(-t/.05)); x=drive(osc(np.maximum(f+m,1))*ad(sec,.002,.075),2.4)
    x=flt(x,400+4200*np.exp(-t/.07),1.3); fz=flt(white(sec),glide(sec,2300,420,.09)*k,1.6,'bp')*(.55+.45*osc(np.full(N(sec),72.*k),'saw'))*ad(sec,.003,.07)*2.4
    x=st(x+fz*.8+drive(osc(glide(sec,150,48,.03))*ad(sec,.001,.08),2)*.8)
    return fade(room(drive(x,1.4),.4,.18,4500),.08)
def charge():
    sec=.56; t=T(sec); r=np.clip(t/.47,0,1); f=170*2**(2.3*r**1.4); a=r**1.8*(t<.485)*(1-.55*(.5+.5*np.sin(2*np.pi*np.cumsum(11+30*r)/SR)))
    x=osc(f+osc(f*2.01)*f*.8*r)*a+flt(white(sec),f*5+300,2.5,'bp')*a*1.2+osc(f*1.5,'tri')*a*.35
    return fade(room(np.stack([x,np.roll(x,N(.0013))]),.35,.2,6000),.03)
def missile(i):
    sec=1.05; t=T(sec); k=[1,1.1,.92,1.04][i]; kk=9; x=modes(sec,U(0,.006,kk),logn(620,.6,kk)*k,U(.008,.03,kk),U(.1,.45,kk),U(-.3,.3,kk))*1.1; on=np.clip((t-.04)/.012,0,1)*(t>.04); u=np.maximum(t-.04,0)
    def motor(): return flt(pink(sec)*1.2+white(sec)*.7,(620+5200*np.exp(-u/.05)+1500*np.exp(-u/.28))*k*wander(sec,30,.75,1.25),1.1)*on*(.7*np.exp(-u/.07)+.45*np.exp(-u/.3))*wander(sec,58,.4,1.3)
    x+=drive(wide(motor)*3,2.6); f=glide(sec,2100*k,520*k,.24); x+=st(flt(white(sec),f,9,'bp')*on*np.exp(-u/.24)*2.6)*.7; x+=st(drive(osc(glide(sec,170,52,.04))*np.roll(ad(sec,.002,.07),N(.04))*on,2.))*.7
    k2=40; s=.05+rng.exponential(.16,k2); x+=grit(sec,s,logn(2600,.6,k2),U(1,4,k2),U(.001,.005,k2),U(0,.8,k2)*np.exp(-s/.3),U(-.6,.6,k2))
    return fade(room(x,.6,.18,5000,.01),.2)
def nuke_arm():  # clunk, falling whistle, and the air being sucked out just before the bang at .5 s
    sec=.5; t=T(sec); k=16; x=modes(sec,U(0,.008,k),logn(260,.9,k),U(.02,.12,k),U(.1,.5,k),U(-.4,.4,k)); x+=st(hp(white(sec)*np.exp(-t/.004)*1.6,700)); r=t/sec
    f=1900*2**(-1.5*r)*(1+.006*np.sin(2*np.pi*9*t)); x+=st(osc(f)*np.sin(np.pi*np.clip(r*1.05,0,1))**1.2)*.32
    x+=wide(lambda:flt(white(sec)+pink(sec),200*2**(5.2*r**1.5),1.4,'bp')*np.exp((r-1)*6.5)*2.6); x+=st(osc(38*2**(1.6*r))*np.exp((r-1)*4))*.8
    x[:,-N(.012):]*=np.linspace(1,0,N(.012)); return x
def nuke():
    sec=5.8; t=T(sec)
    x=wide(lambda:white(sec)*np.exp(-t/.006)*4)
    def blast(): return flt(white(sec)+pink(sec)*1.4,300+13000*np.exp(-t/.1)+1500*np.exp(-t/.7),.7)*(1-np.exp(-t/.0008))*(1.15*np.exp(-t/.12)+.26*np.exp(-t/.6))*wander(sec,20,.7,1.25)
    x+=drive(wide(blast)*4,5.)*1.1
    x+=st(drive(osc(glide(sec,82,21,.33))*ad(sec,.003,1.15),3.))*1.0; put(x,st(drive(osc(glide(4.,62,19,.4))*ad(4.,.01,1.1),2.4)),.42,.75)
    def roll_(): return flt(brown(sec)*1.6+pink(sec)*.8,(120+1300*np.exp(-t/1.1))*wander(sec,5,.55,1.6),.9)*(1-np.exp(-np.maximum(t-.05,0)/.12))*np.exp(-t/1.35)*wander(sec,6.5,.25,1.3)
    x+=drive(wide(roll_)*3.,2.2)*.62
    def front(): u=np.maximum(t-.1,0); return comb(flt(white(sec),6500*np.exp(-u/.45)+350,1.,'bp')*np.exp(-((t-.42)/.34)**2),N(.011)*np.exp(-u/.3)+N(.0007),.72,.25,.55)*2.2     # the shock front going away from you
    x+=drive(wide(front),1.6)*.85
    braam=sum(osc(np.full(N(sec),f*dt),'saw',U(0,1))*g for f,g in ((36.71,1.),(73.42,.9),(110.,.55),(146.83,.45),(174.61,.22)) for dt in (.9965,1.0035)); braam=flt(braam,120+2600*(1-np.exp(-t/.05))*np.exp(-t/.8),1.2)*(1-np.exp(-t/.02))*np.exp(-t/1.5)
    x+=np.stack([drive(braam*.6,2.2),drive(np.roll(braam,N(.009))*.6,2.2)])*.42
    k=150; s=.1+rng.exponential(.8,k); x+=grit(sec,s,logn(1100,1.,k),U(1.5,6,k),U(.004,.03,k),U(0,1,k)**2*.8*np.exp(-s/1.4),U(-1,1,k)); k=60; s=.12+rng.exponential(.9,k); x+=modes(sec,s,logn(330,.8,k),U(.012,.06,k),U(0,1,k)**2*.4,U(-1,1,k))
    x+=modes(sec,.05,[58.3,87.3,116.5,117.2,174.6,233.1,311.1],[3.4,2.9,2.6,2.6,2.,1.6,1.1],.05,U(-.8,.8,7))
    shape=np.interp(t,[0,.28,.62,1.15,1.9,3.2,5.8],[1.5,1.35,.42,.6,.42,.2,.1]); return fade(room(x*shape,3.2,.24,3200,.02),1.2)   # bang, a held breath, then the thunder
def warp():
    sec=4.8; t=T(sec); r=np.clip(t/1.32,0,1); up=(t<1.32)*1.
    x=wide(lambda:flt(white(sec)+pink(sec),170*2**(5.3*r**1.25),1.3,'bp')*np.exp((r-1)*3.4)*up*2.2)
    for m in (146.83,220.,293.66,349.23,440.): f=m*.5*2**(2.*r**1.6); s=osc(f,'saw',U(0,1))+osc(f*1.006,'saw',U(0,1)); x+=st(flt(s,300+7000*r**2.2,1.1)*np.exp((r-1)*2.6)*up*(1-.6*(.5+.5*np.sin(2*np.pi*np.cumsum(5+22*r**2)/SR)*up)),U(-.7,.7))*.17
    b=explosion(2.1,0.,3.6); put(x,b,1.32,1.); put(x,st(drive(osc(glide(3.6,84,24,.35))*ad(3.6,.003,.95),2.6)),1.32,.8)
    f=np.array([293.66,440.,587.33,659.25,880.,1174.66,1318.5,1760.,2349.3]); 
    for j,at in enumerate((1.33,1.4,1.47)): x+=modes(sec,at,f*(1+.0015*(j-1)),1.5/(f/293.66)**.5,.085/(f/293.66)**.35,U(-.9,.9,9))
    x+=wide(lambda:flt(white(sec),5200+2600*wander(sec,3),.8,'bp')*(t>1.32)*np.exp(-np.maximum(t-1.32,0)/.9)*.22)
    return fade(room(x,2.8,.3,5200,.015),.9)
def launch():
    sec=3.0; t=T(sec); x=np.zeros((2,N(sec)))
    for at,g in ((0.,1.),(.14,.85)): k=20; put(x,modes(.6,U(0,.004,k),logn(480,1.,k),U(.012,.09,k),U(.1,.6,k),U(-.5,.5,k))+st(hp(white(.6)*np.exp(-T(.6)/.003)*2,900))+st(osc(glide(.6,170,55,.02))*ad(.6,.001,.05)),at,g)
    u=np.maximum(t-.3,0); on=(t>.3)*1.; f=160+1350*(1-np.exp(-t/.55)); x+=st(flt(osc(f)+.3*osc(f*2.01)+.25*osc(f*1.5,'tri'),4000)*(1-np.exp(-t/.4))*np.exp(-np.maximum(t-1.3,0)/.5))*.1
    x+=drive(wide(lambda:flt(pink(sec)*1.5+white(sec)*.35,(200+4300*(1-np.exp(-u/.16))*np.exp(-u/.9)+350)*wander(sec,18,.75,1.3),.9)*on*(1-np.exp(-u/.05))*(.6*np.exp(-u/.45)+.4*np.exp(-u/1.2))*wander(sec,34,.55,1.25))*3.4,3.)
    x+=st(drive(osc(34+30*(1-np.exp(-u/.25)))*on*(1-np.exp(-u/.05))*np.exp(-u/.9),2.4))*.85
    return fade(room(x,1.5,.22,4200),.6)
def crash():
    sec=3.9; t=T(sec); x=np.zeros((2,N(sec))); put(x,explosion(1.9,1.2,3.9)); put(x,explosion(.8,1.),.2,.7); put(x,explosion(1.2,1.),.47,.8)
    f=glide(sec,170,38,.7); g=flt(osc(f+osc(f*1.41)*f*2.4,'saw'),f*7+200,2.5)*np.exp(-((t-.75)/.55)**2); x+=np.stack([drive(g,2.5),drive(np.roll(g,N(.011)),2.5)])*.4
    k=70; s=.1+rng.exponential(.6,k); x+=modes(sec,s,logn(2300,.9,k),U(.02,.2,k),U(0,1,k)**2*.2,U(-1,1,k))
    return fade(room(x,2.4,.24,3600),.8)
def loop(sec,make,pre=.12):  # a seamless loop with a little run-in and run-out for the encoder
    X=.6; y=make(sec+X); n=N(sec); k=N(X); w=np.linspace(0,np.pi/2,k); a=y[...,:n].copy(); a[...,:k]=a[...,:k]*np.sin(w)+y[...,n:n+k]*np.cos(w); return np.concatenate([a[...,-N(pre):],a,a[...,:N(pre)]],-1)
def engine_idle(s):
    t=T(s); q=lambda f:np.round(f*4)/4
    air=wide(lambda:flt(pink(s),760*wander(s,3,.85,1.2),.7)+flt(pink(s),q(410),5,'bp')*1.1+flt(pink(s),q(940),6,'bp')*.7+flt(white(s),2600,1.2,'bp')*.12)
    air*=wander(s,30,.72,1.15); low=osc(np.full(N(s),q(55)),'saw')+osc(np.full(N(s),q(55.5)),'saw')+osc(np.full(N(s),q(110.25)),'sq')*.5; low=drive(flt(low,520,1.1)*.5*(1+.22*np.sin(2*np.pi*11*t)),1.8)
    whine=osc(np.full(N(s),q(1180)))*.03+osc(np.full(N(s),q(1772)))*.018+osc(np.full(N(s),q(591)))*.03
    return drive(air*1.6,1.5)*.85+st(low)*.42+st(whine)
def engine_boost(s):
    t=T(s); q=lambda f:np.round(f*4)/4
    roar=wide(lambda:flt(pink(s)*1.3+white(s)*.6,(1500+1500*wander(s,9))*wander(s,40,.8,1.25),.8)+flt(pink(s),q(640),3.5,'bp')*1.3+flt(pink(s),q(1250),4,'bp')*.8)*wander(s,46,.55,1.3)
    k=int(s*46); x=drive(roar*2.6,3.)+grit(s,U(0,s-.02,k),logn(1500,.7,k),U(1,3,k),U(.002,.008,k),U(0,1,k)**2*1.1,U(-.7,.7,k))
    low=osc(np.full(N(s),q(82.5)),'saw')+osc(np.full(N(s),q(83.25)),'saw')+osc(np.full(N(s),q(41.25)),'saw'); return x*.9+st(drive(flt(low,700,1.)*.6,2.4))*.5
def chime(i):  # struck glass, pitch C6, replayed at whatever pitch the music wants
    sec=1.9; b=1046.5*[1,1.0012][i]; r=np.array([1,2.003,2.76,4.07,5.42,6.8,8.9,1.0025,.5]); x=modes(sec,0,b*r,np.array([1.,.62,.42,.26,.17,.11,.07,.9,.5]),np.array([1,.36,.2,.15,.09,.06,.04,.6,.1])*.4,U(-.7,.7,9))
    x+=st(flt(white(sec),6200,2,'bp')*np.exp(-T(sec)/.004))*.6; return fade(room(x,1.6,.3,8000,.012),.4)
def gate_air():
    sec=.7; t=T(sec); e=1/(1+((t-.1)/.05)**2)**np.where(t<.1,1.6,.8); x=wide(lambda:comb(flt(pink(sec)*1.5+white(sec)*.5,350+2400*e,.9,'bp')*e,N(.0035)*(1.5-e)+6,.55,.3,.45))*2.4; x+=st(osc(glide(sec,120,58,.06))*np.roll(ad(sec,.004,.09),N(.07)))*.7
    return fade(room(drive(x,1.5),.6,.2,5000),.15)
def tap(i):
    sec=.12; x=modes(sec,[0,0,.0015,.046,.047],[1850*(1+.1*i),3150,520,2300,4100],[.006,.004,.012,.004,.003],[.7,.45,.6,.35,.2],0); x+=st(white(sec)*np.exp(-T(sec)/.0012)); return fade(room(x,.12,.1,6000),.03)
def ready():
    sec=.7; x=modes(sec,[0,0,.09,.09,.09],[784,1568,1174.7,2349.3,3524],[.16,.09,.3,.18,.1],[.5,.2,.6,.24,.1],[-.2,.2,.2,-.2,0]); x+=st(hp(white(sec)*np.exp(-T(sec)/.0015),3000)); return fade(room(x,.7,.25,7000),.2)

# ----- version 3: the shock front, bigger guns, new enemies
def nuke_wave():  # the front goes over the hull: a slap of air, a roar that sweeps down as it passes, grit on metal
    sec=2.1; t=T(sec); u=np.maximum(t-.09,0); e=np.where(t<.09,(t/.09)**2,np.exp(-u/.3)); tail=np.exp(-u/.75)*(t>.05)
    x=drive(wide(lambda:comb(flt(white(sec)+pink(sec)*1.5,420+6800*e**.8,.9,'bp')*(e+.17*tail)*wander(sec,26,.6,1.25),N(.0045)*(1.4-e)+9,.6,.25,.45))*3.2,2.6)
    x+=st(drive(osc(glide(sec,98,27,.16))*ad(sec,.014,.42),2.6))
    k=130; s=.07+rng.exponential(.26,k); x+=grit(sec,s,logn(2600,.9,k),U(1.5,6,k),U(.003,.02,k),U(0,1,k)**2*.9*np.exp(-s/.6),U(-1,1,k))
    k=26; s=.09+rng.exponential(.25,k); x+=modes(sec,s,logn(900,.9,k),U(.02,.14,k),U(0,1,k)**2*.32,U(-1,1,k))
    return fade(room(x,1.4,.2,4200),.4)
def plasma(i):  # a fatter bolt for upgraded guns: a bark, a chest thump and a ringing tail
    sec=.46; t=T(sec); v=1+.05*(i-1.5); f=(2500*np.exp(-t/.016)+640*np.exp(-t/.085)+150)*v
    x=osc(f+osc(f*.5)*f*.6*np.exp(-t/.05))*ad(sec,.0006,.1)+.5*osc(f*1.503+osc(f*2.01)*f*.8*np.exp(-t/.03),'tri')*ad(sec,.0006,.07); x=drive(st(x),2.2)
    x+=st(drive(osc(glide(sec,215,56,.035))*ad(sec,.001,.08),2.4))*.95; x+=wide(lambda:flt(white(sec),7600*np.exp(-t/.03)+900,1.1,'bp')*np.exp(-t/.028))*1.1; x+=wide(lambda:flt(white(sec),2300*v,9,'bp')*np.exp(-t/.11))*.45
    return fade(room(x,.5,.16,5200),.08)
def beam(s):  # the lances while they burn: a buzzing chord, sizzle and sparks
    t=T(s); o=lambda f,k='saw':osc(np.full(N(s),np.round(f*2)/2),k)
    a=drive(flt(o(110)+o(110.5)+o(165)*.7+o(220.5)*.6+o(330)*.35,2000+1000*wander(s,12),1.3)*.5,2.4)*(1+.22*np.sin(2*np.pi*22*t)); k=int(s*52)
    return st(a)*.5+wide(lambda:flt(white(s),5200,1.1,'bp')*wander(s,60,.2,1.4))*.55+grit(s,U(0,s-.02,k),logn(4200,.6,k),U(2,6,k),U(.001,.005,k),U(0,1,k)**2*1.1,U(-.8,.8,k))+st(o(55,'sin'))*.45
def rack():  # new hardware: a short servo, then two heavy latches
    sec=1.; t=T(sec); f=380+980*np.clip(t/.22,0,1)**1.5; x=st(flt(osc(f,'saw')+.4*osc(f*2.02,'sq'),2600,1.2)*np.sin(np.pi*np.clip(t/.26,0,1))**.7)*.17
    for at,g,pan,b in ((.24,.75,-.3,820),(.37,1.,.3,560)): k=22; q=.6; put(x,modes(q,U(0,.004,k),logn(b,.9,k),U(.02,.16,k),U(.15,.7,k),pan+U(-.3,.3,k))+st(hp(white(q)*np.exp(-T(q)/.0025)*2.2,1200),pan)+st(osc(glide(q,165,58,.02))*ad(q,.001,.06)),at,g)
    return fade(room(x,.7,.2,5200),.2)
def lance_charge():  # a sniper winding up: you have as long as this lasts
    sec=1.25; t=T(sec); r=t/sec; f=205*2**(3.3*r**1.6); trem=.6+.4*np.sin(2*np.pi*np.cumsum(9+40*r**2)/SR)
    x=st(flt(osc(f,'saw')+osc(f*1.007,'saw'),800+7000*r**2,2.2)*(.2+.8*r**1.5)*trem)*.34+st(osc(f*3.01)*r**2)*.2+wide(lambda:flt(white(sec),600*2**(3.6*r),3,'bp')*r**1.4)*1.4; x[:,-N(.015):]*=np.linspace(1,0,N(.015)); return x
def lance_shot(i):  # and the beam: a crack like a whip, then the air closing behind it
    sec=1.25; t=T(sec); f=(2100*np.exp(-t/.045)+320*np.exp(-t/.28)+68)*(1+.06*i); x=drive(st(osc(f+osc(f*1.51)*f*1.3*np.exp(-t/.2),'saw')*ad(sec,.0006,.2)),2.5)*.55
    x+=wide(lambda:white(sec)*np.exp(-t/.004)*2.6); x+=drive(wide(lambda:flt(white(sec)+pink(sec),900+9000*np.exp(-t/.05),.8)*ad(sec,.001,.24))*3.,2.6)*.8; x+=st(drive(osc(glide(sec,150,36,.09))*ad(sec,.001,.26),2.4))*.9
    x+=wide(lambda:comb(flt(white(sec),3200*np.exp(-t/.4)+300,1.2,'bp')*ad(sec,.05,.3),N(.006)*np.exp(-t/.4)+20,.7,.2,.5))*1.0; return fade(room(x,1.3,.24,4800),.35)
def ping(i):  # shots bouncing off armour
    sec=.55; f=[760,930,1140][i]; r=np.array([1,1.53,2.32,2.91,4.1,5.43,6.8]); x=modes(sec,0,f*r,np.array([.17,.14,.11,.08,.06,.045,.03]),np.array([.8,.7,.6,.5,.4,.35,.3]),U(-.3,.3,7))+st(hp(white(sec)*np.exp(-T(sec)/.0014)*2.4,2200))
    x+=st(osc(glide(sec,3600,1500,.12))*ad(sec,.004,.1))*.15; return fade(room(x,.5,.16,7000),.1)
def heavy(i):  # a cannon on something big
    sec=1.; t=T(sec); f=(760*np.exp(-t/.05)+92)*(1+.07*i); x=drive(wide(lambda:flt(white(sec)+pink(sec)*1.3,300+6500*np.exp(-t/.03)+900*np.exp(-t/.2),.8)*ad(sec,.0008,.17))*3.4,3.)
    x+=st(drive(osc(glide(sec,190,42,.06))*ad(sec,.001,.22),2.6)); x+=st(osc(f+osc(f*2.4)*f*1.6*np.exp(-t/.1))*ad(sec,.001,.13))*.45; return fade(room(x,.9,.2,4200),.25)
def mites(i):  # a handful of small angry motors
    sec=.95; t=T(sec); x=np.zeros((2,N(sec)))
    for k in range(6): f=(470+165*k)*(1.05-.1*i)*(1+.09*np.sin(2*np.pi*(6.5+1.7*k)*t+k)+.06*wander(sec,7,-1,1)); x+=st(flt(osc(f,'sq')*(np.sin(2*np.pi*(34+6*k)*t)>-.2),2900,1.4),U(-.8,.8))*.13
    return fade(room(x*np.sin(np.pi*np.clip(t/sec,0,1))**.6,.4,.15,6000),.1)
def siren():  # something very large is coming: two foghorn calls with an alarm over the top
    sec=3.1; t=T(sec); x=np.zeros((2,N(sec)))
    for at,g in ((0.,.9),(1.3,1.)):
        q=1.55; u=T(q); env=np.minimum(1,u/.06)*np.where(u<1.,1,np.exp(-(u-1.)/.14)); b=sum(osc(np.full(N(q),f*d),'saw',U(0,1))*w for f,w in ((36.71,1.),(55.,.8),(73.42,.9),(110.,.6),(146.83,.35)) for d in (.996,1.004)); b=flt(b,170+1700*np.minimum(1,u/.35)**1.4,1.5)*env
        put(x,np.stack([drive(b*.5,2.6),drive(np.roll(b,N(.008))*.5,2.6)]),at,g*.8); f=np.where((u*2.6)%1<.5,440.,587.33); put(x,st(flt(osc(f,'sq')+.5*osc(f*1.005,'sq'),2400,1.1)*env)*.13,at,g)
    return fade(room(x,2.4,.3,3600,.02),.6)
def boss_down():  # it comes apart in steps, then all at once
    sec=5.6; t=T(sec); x=np.zeros((2,N(sec)))
    for at,size,g in ((0.,.8,.6),(.3,.6,.5),(.52,1.,.65),(.86,.7,.6),(1.06,1.2,.75),(1.32,.8,.7),(1.8,2.6,1.25)): put(x,explosion(size,1.2,min(3.8,1.2+size)),at,g)
    f=glide(sec,150,46,.9)*(1+.05*np.sin(2*np.pi*3.1*t)); g=flt(osc(f+osc(f*1.41)*f*2.2,'saw'),f*6+200,2.6)*np.exp(-((t-.9)/.7)**2); x+=np.stack([drive(g,2.4),drive(np.roll(g,N(.012)),2.4)])*.34   # metal giving way
    put(x,st(drive(osc(glide(3.6,90,21,.4))*ad(3.6,.003,1.),2.8)),1.8,1.); k=110; s=1.85+rng.exponential(.75,k); x+=modes(sec,s,logn(1500,1.,k),U(.02,.22,k),U(0,1,k)**2*.3,U(-1,1,k)); return fade(room(x,2.8,.26,3400),1.)

# ----- version 4: the invincible ship
def iron():  # paint turns to chrome: struck metal runs up the hull, a sweep, then it locks solid
    sec=1.9; t=T(sec); x=np.zeros((2,N(sec)))
    for j,f in enumerate((220,330,440,660,880,1320,1760,2640)): put(x,modes(1.6,0,f*np.array([1,1.003,2.01,2.76,4.07]),np.array([1.1,1.0,.6,.42,.25])/(1+j*.12),np.array([.5,.5,.26,.18,.1])*.3,U(-.7,.7,5)),.05*j,1.)
    x+=wide(lambda:flt(white(sec),420*2**(4.1*np.clip(t/.52,0,1)),4.5,'bp')*np.exp(-((t-.44)/.19)**2))*1.5; x+=st(osc(110*2**(2*np.clip(t/.5,0,1))+osc(np.full(N(sec),9.))*3)*np.exp(-((t-.36)/.2)**2))*.3
    put(x,st(drive(osc(glide(1.2,132,44,.07))*ad(1.2,.0015,.34),2.4)),.5,1.); k=26; put(x,modes(1.2,U(0,.005,k),logn(740,.8,k),U(.05,.5,k),U(.15,.7,k)*.45,U(-.6,.6,k)),.5,.9)
    return fade(room(x*(1-.22*np.sin(2*np.pi*7*t)*(t>.6)),1.6,.26,8000),.5)
def smash(i):  # hull against hull: a crack, sheet metal tearing, and a thump you feel
    sec=1.3; t=T(sec); x=wide(lambda:white(sec)*np.exp(-t/.0035)*3); x+=drive(wide(lambda:flt(white(sec)+pink(sec)*1.4,350+8500*np.exp(-t/.05)+900*np.exp(-t/.3),.7)*ad(sec,.0006,.17))*3.6,3.4)
    k=34; x+=modes(sec,U(0,.02,k),logn(600*(1+.13*i),.95,k),U(.03,.36,k),U(.15,1,k)*.42,U(-.7,.7,k)); f=glide(sec,540-60*i,140,.22)*(1+.18*wander(sec,60,-1,1)); x+=st(flt(osc(f+osc(f*1.37)*f*2.6,'saw'),2400,1.4)*np.exp(-((t-.09)/.11)**2))*.5
    x+=st(drive(osc(glide(sec,155,33,.07))*ad(sec,.0008,.27),2.8))*1.15; k=60; s=.04+rng.exponential(.2,k); x+=grit(sec,s,logn(2600,.8,k),U(2,8,k),U(.003,.02,k),U(0,1,k)**2*.8*np.exp(-s/.5),U(-1,1,k)); return fade(room(x,1.1,.2,5200),.3)
def iron_off():  # the chrome drains away
    sec=1.; t=T(sec); f=880*2**(-2.6*(t/.7)); x=st(osc(f)*np.exp(-t/.3))*.3+st(osc(f*1.5,'tri')*np.exp(-t/.22))*.14; x+=wide(lambda:flt(white(sec),3800*2**(-3.4*np.clip(t/.6,0,1)),3,'bp')*np.exp(-t/.28))*.9
    put(x,modes(.5,U(0,.004,14),logn(520,.8,14),U(.02,.14,14),U(.1,.5,14),U(-.4,.4,14)),.42,.6); return fade(room(x,.8,.2,6000),.25)

# ----- version 5: late-sector tech
def zap(i):  # lightning jumping from one hull to the next: a crack, then it buzzes and spits until it lets go
    sec=.42; t=T(sec); k=[1,1.12,.9,1.05][i]; x=st(hp(white(sec)*np.exp(-t/.0016)*4.2,1500)); env=np.exp(-t/.1)*(1-np.exp(-t/.001))
    f=(118*k)*(1+.35*wander(sec,46,-1,1)); buzz=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)-.35)*(.55+.45*wander(sec,90)); x+=drive(wide(lambda:flt(buzz*env*.9+white(sec)*env*.5,glide(sec,7600*k,2300,.05),1.3)),2.6)*.62
    gate=(wander(sec,130)>.56)*1.; x+=wide(lambda:hp(white(sec),2400)*lp(gate,2600,1)*np.exp(-t/.12))*2.
    n=26; s=rng.exponential(.07,n); x+=grit(sec,s,logn(4300,.5,n),U(5,14,n),U(.002,.009,n),U(.2,1,n)*1.1*np.exp(-s/.2),U(-.8,.8,n))
    fm=osc(1450*k*2**(-1.1*np.clip(t/.16,0,1))+osc(np.full(N(sec),233.*k))*900*np.exp(-t/.07))*ad(sec,.0008,.06); x+=st(fm)*.4; x+=st(drive(osc(glide(sec,210,58,.02))*ad(sec,.0008,.05),2.))*.5
    return fade(room(x,.35,.18,7500,.006),.09)
def ward(i):  # a turret no bigger than your fist: a tick, a thin line of light, a pop where it lands
    sec=.2; t=T(sec); k=[1,1.12,.91,1.05][i]; f=glide(sec,6100*k,1750*k,.011); x=st(drive((osc(f)+.3*osc(f*1.5,'tri'))*ad(sec,.0005,.021),2.2))*.6
    x+=st(hp(white(sec)*np.exp(-t/.0009)*2.6,3200)); x+=st(flt(white(sec),glide(sec,9000,3600,.02),2.,'bp')*ad(sec,.0006,.014)*1.8)
    p=.034+.004*i; j=10; put(x,modes(.15,U(0,.003,j),logn(2500*k,.5,j),U(.006,.03,j),U(.1,.4,j),U(-.3,.3,j)),p,1.); put(x,st(flt(white(.1),glide(.1,5200,1100,.01),.8,'bp')*ad(.1,.0006,.013)*2.2),p,1.)
    return fade(room(x,.22,.16,8000,.004),.05)
def pulse(i):  # the roll lets go of a wall of force: it draws breath, thumps, and rushes outwards
    sec=1.15; t=T(sec); k=[1,.92][i]; h=.05; u=np.maximum(0,t-h); on=(t>=h)*1.; x=wide(lambda:flt(white(sec),500+4200*np.clip(t/h,0,1)**2,2.5,'bp')*np.clip(t/h,0,1)**2*(t<h))*1.6
    x+=st(drive(osc(np.where(t<h,60,40*k+230*k*np.exp(-u/.035)))*on*np.exp(-u/.2)*(1-np.exp(-u/.001)),2.6))*1.2; x+=st(hp(white(sec)*on*np.exp(-u/.003)*2.6,900))
    x+=drive(wide(lambda:flt(white(sec)+pink(sec),420+6800*np.exp(-u/.16),1.,'bp')*on*np.exp(-u/.17)*(1-np.exp(-u/.012))*(1+.35*np.sin(2*np.pi*27*u)))*2.6,2.2)*.75
    f=np.where(t<h,300,(980*k)*2**(-1.6*np.clip(u/.4,0,1))); y=osc(f+osc(f*1.5)*f*.9*np.exp(-u/.2))*on*np.exp(-u/.16); x+=np.stack([y,np.roll(y,N(.007))])*.24
    n=16; x+=modes(sec,h+U(0,.02,n),logn(1500*k,.6,n),U(.06,.3,n),U(.04,.2,n),U(-.8,.8,n)); return fade(room(x,1.,.24,6000),.3)

SOUNDS={  # name: (loudness in dB, low cut in Hz, attack lift, [takes])
 'laser':(-15,95,.45,[lambda i=i:laser(i) for i in range(5)]), 'chip':(-17,150,.5,[lambda i=i:chip(i) for i in range(5)]),
 'shatter1':(-16,130,.8,[lambda:shatter(1)]*4), 'shatter2':(-15,75,.8,[lambda:shatter(2)]*3), 'shatter3':(-14,45,.8,[lambda:shatter(3)]*2),
 'boomS':(-14.5,48,.5,[lambda:explosion(.45)]*3), 'boomM':(-13.5,40,.5,[lambda:explosion(1.,.8)]*3), 'boomL':(-12.5,32,.5,[lambda:explosion(1.8,.5)]*2), 'foeDown':(-13.5,42,.5,[lambda:explosion(.7,1.4)]*3), 'whine':(-17,120,.3,[lambda i=i:whine(i) for i in range(2)]),
 'flyby':(-16,110,.2,[lambda i=i:flyby(0,i) for i in range(4)]), 'flybyBig':(-15,45,.2,[lambda i=i:flyby(1,i) for i in range(2)]), 'hurt':(-12.5,40,.8,[lambda i=i:hurt(i) for i in range(2)]),
 'boostOn':(-13.5,42,.7,[boost_on]), 'boostOff':(-17,90,.3,[boost_off]), 'roll':(-15.5,170,.2,[lambda i=i:roll(i) for i in range(2)]), 'deflect':(-16,150,.6,[lambda i=i:deflect(i) for i in range(3)]),
 'foeShot':(-15.5,65,.5,[lambda i=i:foe_shot(i) for i in range(3)]), 'charge':(-17,130,0,[charge]), 'missile':(-14.5,65,.5,[lambda i=i:missile(i) for i in range(4)]), 'nukeArm':(-14,35,.2,[nuke_arm]), 'nuke':(-9,24,.35,[nuke]),
 'warp':(-12,30,.3,[warp]), 'launch':(-13.5,36,.5,[launch]), 'crash':(-11,30,.5,[crash]), 'chime':(-17,200,.2,[lambda i=i:chime(i) for i in range(2)]), 'gateAir':(-17,60,.2,[gate_air]), 'tap':(-19,200,0,[lambda i=i:tap(i) for i in range(2)]), 'ready':(-19,200,0,[ready]),
 'nukeWave':(-10.5,28,.4,[nuke_wave]), 'plasma':(-14.5,70,.5,[lambda i=i:plasma(i) for i in range(4)]), 'rack':(-14.5,70,.4,[rack]), 'lanceCharge':(-15.5,120,0,[lance_charge]), 'lanceShot':(-12.5,40,.5,[lambda i=i:lance_shot(i) for i in range(2)]),
 'ping':(-16.5,220,.5,[lambda i=i:ping(i) for i in range(3)]), 'heavy':(-13.5,42,.5,[lambda i=i:heavy(i) for i in range(2)]), 'mites':(-17.5,220,.1,[lambda i=i:mites(i) for i in range(2)]), 'siren':(-12.5,34,0,[siren]), 'bossDown':(-9.5,26,.35,[boss_down]), 'beam':(-17.5,60,0,[lambda:loop(2.,beam)]),
 'engine':(-18,70,0,[lambda:loop(4.,engine_idle)]), 'afterburner':(-16,55,0,[lambda:loop(4.,engine_boost)]),
 'iron':(-13,48,.3,[iron]), 'smash':(-11.5,34,.6,[lambda i=i:smash(i) for i in range(3)]), 'ironOff':(-16,80,.2,[iron_off]),
 'zap':(-16.5,110,.4,[lambda i=i:zap(i) for i in range(4)]), 'ward':(-17.5,260,.4,[lambda i=i:ward(i) for i in range(4)]), 'pulse':(-13,38,.4,[lambda i=i:pulse(i) for i in range(2)])
}
if __name__=='__main__':
    os.makedirs('wav',exist_ok=True)
    only=sys.argv[1:] ; out=[np.zeros((2,N(.3)))]; out[0][:,N(.1):N(.103)]=.8; at=N(.3); table={}; report=[]
    for name,(target,low,amt,takes) in SOUNDS.items():
        if only and name not in only: continue
        table[name]=[]
        for j,f in enumerate(takes):
            x=master(f(),target,low,amt); wavfile.write(f'wav/{name}{j}.wav',SR,(x.T*32767).astype(np.int16))
            y=hp(x,450,4); report.append((f'{name}{j}',x.shape[1]/SR,20*np.log10(loud(x)),20*np.log10(max(1e-9,loud(y))),20*np.log10(np.abs(x).max()),20*np.log10(np.sqrt((x**2).mean()))))
            table[name].append([round(at/SR,4),round(x.shape[1]/SR,4)]); gap=np.zeros((2,N(.07))); out+=[x,gap]; at+=x.shape[1]+gap.shape[1]
    for r in report: print(f'{r[0]:12}{r[1]:6.2f}s  loud {r[2]:6.1f}  phone {r[3]:6.1f}  peak {r[4]:5.1f}  avg {r[5]:6.1f}')
    if not only:
        full=np.concatenate(out,1); wavfile.write('sounds.wav',SR,(full.T*32767).astype(np.int16)); json.dump(table,open('table.json','w'),separators=(',',':')); print('total',round(full.shape[1]/SR,1),'s')
