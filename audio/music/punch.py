"""how far do the drums stand out of the finished mix? average level just after a hit against just before it, per band"""
from studio import *
def punch(x,g,steps,label):
    m=x.mean(0); out=[]
    for lo,hi in ((30,150),(150,2000),(2000,10000)):
        b=lp(hp(m,lo,4),hi,4); e=[]
        for s in steps: i=int(g.at(s)*SR); a=np.take(b,np.arange(i-int(.03*SR),i-int(.004*SR)),mode='wrap'); c=np.take(b,np.arange(i,i+int(.035*SR)),mode='wrap'); e.append(dB(np.sqrt((c**2).mean()))-dB(np.sqrt((a**2).mean())))
        out.append(np.mean(e))
    bed=np.array([dB(np.sqrt((np.take(m,np.arange(int(g.at(s)*SR),int(g.at(s)*SR)+int(.04*SR)),mode='wrap')**2).mean())) for s in range(g.n)]); hit=np.mean(bed[[int(s) for s in steps]]); rest=np.mean(np.delete(bed,[int(s) for s in steps]))
    print(f'{label:22} jump low {out[0]:5.1f}  mid {out[1]:5.1f}  high {out[2]:5.1f} dB | hit steps {hit:5.1f}, other steps {rest:5.1f}, difference {hit-rest:4.1f}')
