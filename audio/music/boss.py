"""BOSS, "Harvest": 150 bpm, still in D so the siren and the bang stay in tune with it, but everything else is different:
an overdriven kick on every beat, a rolling bass between the kicks, galloping guitars, horns and a choir on an old
four-note doom motif, a 303 line that keeps opening. Two lanes: hunt, and frenzy for when the core is exposed."""
from desk import *
g=Grid(150,16)
CH=[[50,53,57,60],[50,53,58,62],[51,55,60,62],[50,53,57,60]]+[[50,53,57,60],[50,53,58,62],[51,55,58,62],[49,52,57,61]]+[[46,50,53,57],[44,48,51,55],[43,46,50,53],[45,49,52,58]]+[[50,53,57,60],[50,53,58,62],[51,55,58,62],[45,49,52,58]]
def roll(r,a=None,b=None,c=None): n=lambda x:x or r; return f". {r} {r}! {r} . {r} {r}! {r} . {r} {r}! {r} . {n(a)} {n(b)}! {n(c)} |"
D_=roll('D1'); BASS=g.song([D_+roll('D1','F1','Eb1','D1')+D_+roll('D1','D1','Eb1','C1'),D_+roll('D1','F1','Eb1','D1')+roll('Eb1','Eb1','F1','Eb1')+roll('C#1','C#1','E1','C#1'),roll('Bb0','Bb0','C1','Bb0')+roll('Ab0','Ab0','Bb0','Ab0')+roll('G0','G0','Ab0','G0')+roll('A0','A0','C#1','E1'),D_+roll('D1','F1','Eb1','D1')+roll('Eb1','Eb1','F1','Eb1')+roll('A0','C#1','E1','A1')])
body,sub=ebm(g,BASS,lo=110,hi=3300,res=.38,dec=.06,drv=2.6,dirt=4.4,top=7600,gate=.7,fm=3.6,hold=.35)
G1="D2:2! D2' D2' D2' . D2' D2' D2' . D2' D2' F2:2! Eb2:2! |"; G2="D2:2! D2' D2' D2' . D2' D2' D2' . D2' D2' Ab2:2! G2:2! |"
RIFF=g.song([G1,G2,G1,"Eb2:4! D2:2! C2:2! D2' D2' C#2:2! D2:4! |",G1,G2,"Eb2:2! Eb2' Eb2' Eb2' . Eb2' Eb2' Eb2' . Eb2' Eb2' G2:2! F2:2! |","E2:3! . E2' E2' C#2:2! C#2' C#2' C#2:2! . .:3 |",
 "Bb1:8! Bb1' Bb1' Bb1:2! C2:4! | Ab1:8! Ab1' Ab1' Ab1:2! Bb1:4! | G1:8! G1' G1' G1:2! Ab1:4! | A1:8! A1' A1' A1:2! C#2:4! |",G1,G2,"Eb2:2! Eb2' Eb2' Eb2' . Eb2' Eb2' Eb2' . Eb2' Eb2' G2:2! F2:2! |","A1' A1' A1:2! A1' A1' A1:2! A1' A1' A1' A1' C#2' C#2' . . |"])
gtr=guitar(g,RIFF,seed=4)
T4="D2! D2 D2 D2 F2! D2 D2 D2 D2! D2 Eb2 D2 C2! D2 D2 D2 |"
trem=guitar(g,g.song([(T4*3+"Eb2! Eb2 Eb2 Eb2 D2! D2 C2 C2 D2! D2 C#2 C#2 D2! D2 D2 D2 |",12),(T4*2+"Eb2! Eb2 Eb2 Eb2 G2! Eb2 Eb2 Eb2 F2! Eb2 Eb2 Eb2 D2! Eb2 F2 G2 | E2! E2 E2 E2 C#2! C#2 E2 E2 G2! G2 E2 E2 . . . . |",12),("Bb1! Bb1 Bb1 Bb1 D2! D2 D2 D2 F2! F2 F2 F2 D2! D2 C2 C2 | Ab1! Ab1 Ab1 Ab1 C2! C2 C2 C2 Eb2! Eb2 Eb2 Eb2 C2! C2 Bb1 Bb1 | G1! G1 G1 G1 Bb1! Bb1 Bb1 Bb1 D2! D2 D2 D2 Bb1! Bb1 Ab1 Ab1 | A1! A1 A1 A1 C#2! C#2 C#2 C#2 E2! E2 E2 E2 G2! G2 E2 E2 |",12),(T4*2+"Eb2! Eb2 Eb2 Eb2 G2! Eb2 Eb2 Eb2 F2! Eb2 Eb2 Eb2 D2! Eb2 F2 G2 | A2! A2 G2 G2 F2! F2 E2 E2 C#2! C#2 E2 E2 A2! A2 . . |",12)]),chord=(0,),seed=6,ring=1.2,tight=160)
low=reese(g,g.song(['D1:32 D1:16 Eb1:8 D1:8 D1:32 Eb1:16~ C#1:16~ Bb0:16~ Ab0:16~ G0:16~ A0:16~ D1:32~ Eb1:16~ A0:16~']),520,380,4,.25,3.2,20)
ACID=g.song([("D3! D3 F3 D3 Ab3! D3 G3~ F3 D3 Eb3 D3 D4! D3 C4~ D3 Eb3 | D3! D3 D4 D3 Eb3! D3 F3~ Ab3~ G3 D3 F3 D3! Eb3 D3 C3~ D3 |",0)]*4+["Bb2! Bb2 D3 Bb2 F3! Bb2 E3~ D3 Bb2 C3 Bb2 Bb3! Bb2 Ab3~ Bb2 C3 | Ab2! Ab2 C3 Ab2 Eb3! Ab2 D3~ C3 Ab2 Bb2 Ab2 Ab3! Ab2 G3~ Ab2 Bb2 | G2! G2 Bb2 G2 D3! G2 C3~ Bb2 G2 Ab2 G2 G3! G2 F3~ G2 Ab2 | A2! A2 C#3 A2 E3! A2 G3~ E3 A2 Bb2 A2 A3! A2 G3~ C#3 E3 |"]+["D3! D3 F3 D3 Ab3! D3 G3~ F3 D3 Eb3 D3 D4! D3 C4~ D3 Eb3 | D3! D3 D4 D3 Eb3! D3 F3~ Ab3~ G3 D3 F3 D3! Eb3 D3 C3~ D3 | Eb3! Eb3 G3 Eb3 Bb3! Eb3 Ab3~ G3 Eb3 F3 Eb3 Eb4! Eb3 D4~ Eb3 F3 | A3! A3 C#4 A3 E4! A3 D4~ C#4 A3 Bb3 A3 A4! A3 G4~ E4 C#4 |"])
ACID=ACID[:0]+[n for n in g.fill(ACID,g.n)]; tb=acid(g,ACID[:],cut=[.25,.35,.55,.8,.35,.5,.75,1.,.4,.55,.8,1.05,.5,.7,.95,1.2])
# the doom motif: horns and a choir, two notes a bar
MOT=[([50,57,65],[48,55,63]),([50,57,65],[46,53,62]),([48,55,63],[44,51,60]),([50,57,62],None)]; MO2=[([50,57,65],[48,55,63]),([50,57,65],[46,53,62]),([51,58,67],[51,58,65]),([49,57,64],[49,57,64])]
SUS=[[46,53,58,65],[44,51,60,63],[43,50,58,62],[45,52,61,64]]; END=[([50,57,65],[48,55,63]),([50,57,65],[46,53,62]),([51,58,67],[51,58,70]),([49,57,64],[52,61,69])]
hornp=g.zero(); chp=g.zero(); chh=g.zero()
def sing(b,pair,up=0):
    a,c=pair; n=g.sec*(16 if c is None else 8)
    for k,m in ((0,a),(8,c)):
        if m: g.put(hornp,brass([m[0]-12,m[0],m[1],m[2]],n*1.02,2900,.045,3.2,n*.9),b*16+k); g.put(chp,choir([v+up for v in m]+[m[2]+12+up],n*.96,'a' if k==0 else 'o',.07,.35,4),b*16+k)
for i in range(4): sing(i,MOT[i]); sing(4+i,MO2[i]); sing(12+i,END[i])
for i,m in enumerate(SUS): g.put(hornp,brass([m[0]-12,m[0],m[1],m[2]],g.bar*1.02,2600,.09,3.,g.bar*.8),(8+i)*16); g.put(chp,choir([v for v in m]+[m[3]+12],g.bar*.97,'a',.25,.5,4),(8+i)*16)
SCR=g.song(['F5:4! Eb5:4 F5:4 D5:4 | Eb5:4! C5:4 D5:6 A4:2 | F5:4! Eb5:4 F5:4 Ab5:4~ | G5:4 F5:2 Eb5:2 D5:8 |','F5:4! Eb5:4 F5:4 D5:4 | Eb5:4! C5:4 D5:6 D5:2 | G5:4! F5:4 G5:4 Eb5:4 | E5:2 F5:2~ E5:2 C#5:2 A4:6~ .:2 |','D6:8! C6:4 Bb5:4 | C6:8! Bb5:4 Ab5:4 | Bb5:8! Ab5:4 G5:4 | A5:4! C#6:4~ E6:8~ |','F5:2! F5:2 Eb5:2 F5:2 D5:4 A5:4~ | Ab5:4! F5:4 D5:6 F5:2 | G5:3! F5:3 Eb5:2 Bb5:4~ G5:4 | A5! Bb5 A5 Bb5 A5 Bb5 A5 Bb5 C#6:4~ E6:2~ .:2 |'])
scr=scorch(lead(g,SCR,1000,5200,.3,4.2,.035,34,15,.6,.93,.4,9500),12.,.75); scr8=lead(g,[[a,n,m-12,v,s,h] for a,n,m,v,s,h in SCR],700,3000,.25,3.2,.035,20,9,.8)
# drums: full kicks on the beat, short dry ones in between so that a gallop stays a gallop
B4='X...X...X...X... '; HALF='X.......X.X..... '
KH=(B4*4)+(B4*3+'X...X...X....... ')+(B4*4)+(B4*3+'X...X...X...X... '); KH2=('................ '*3+'..........xx..x. ')+('................ '*4)+('................ '*2+'..........xx..x. '+'..............xx ')+('................ '*3+'..xx..xx........ ')
G2='..xx..xx..xx..xx '; NO='................ '; KFZ=(B4*4)+(B4*3+'X...X...X....... ')+(B4*4)+(B4*3+'X...X...X....... '); KFZ2=(NO+'..........xx..xx '+NO+G2)+(NO+G2+NO+'..x...x......... ')+(G2*3+'.xxx.xxx.xxx.xxx ')+(NO+G2+G2+'..x.x..x........ ')
SH='....X.......X... '*3+'....X.......X..x '+'....X.......X... '*3+'....X..X..X.X... '+'....X.......X... '*2+'....X.......X..x '+'x...X...x.x.Xxxx '+'....X.......X... '*3+'....X..xx.x.xxX. '
SKN='..X...X...X...X. '; SF=('....X.......X... '*3+'....X..x....X.xx ')+(SKN*3+'..X...X...X.X... ')+('....X.......X... '*3+'....X...X...XxXx ')+(SKN*3+'X.X.X.X.xxxxXXX. ')
big=[snare(i,1.3,.55,174.6) for i in range(3)]; kick_=[slam(.36,.17)]; tight=[slam(.16,.062,56.,5.)]; kh=g.drums(KH,kick_)+g.drums(KH2,tight,.8); kz=g.drums(KFZ,kick_)+g.drums(KFZ2,tight,.66); sh=g.drums(SH,big); sz=g.drums(SF,big); gh=g.drums('..-...-..-..-..- ',[ghost() for _ in range(3)])
hc=g.drums('x-o-x-o-x-o-x-o- ',[hat(i) for i in range(4)],pans=[-.3,.25,-.1,.35]); ho=g.drums('..X...X...X...X. ',[hat(i,.1,.24) for i in range(3)],pans=[.12]); rd=g.drums('X...X...X...X... ',[ride(i) for i in range(2)],pans=[-.35]); cl=g.drums('....X.......X... ',[snare(1,.6,.3,250.)])
bh=[hat(i,.05,.16) for i in range(4)]; brk=g.drums('X..x..x...X..x.. X..x..x..x.x.... ',[kick(.5,.22,.07,66,.6)])+g.drums('....X..o.o..X..o ....X..o..o.X.oo ',[snare(1,.7,.35,220)])*.8+g.drums('xoxoxoxoxoxoxoxo ',bh)*.34; brk=around(lambda q:compress(shape(hp(crush(q,14000,8),300),2.6),-20,5,.004,.07,6),brk)
tm=g.zero(); tp='x..x..x.x..x..x. x..x..x.x.xx.xxx '.replace(' ','')
for i in range(g.n):
    c=tp[i%32]
    if c=='x': g.put(tm,pan(tom([92,118,146][(i*7)%3]),[-.5,0,.5][(i*7)%3]),i,.7+.3*(i%4==0),rng.uniform(-.001,.001))
an=g.zero()
for k in range(8):
    for s,f,p in ((6,740,.4),(14,740,-.4),(22,622,.5),(29,932,-.5)): g.put(an,pipe(f,.6,k%3)*np.array([[1-max(0,p)],[1+min(0,p)]]),s+32*k,.9)
fl=g.zero()
for s,f in ((120,180),(121,180),(122,150),(123,120),(248,190),(249,160),(250,130),(251,100)): g.put(fl,pan(tom(f),(f-140)/80),s,.85)
fx=g.zero()
for b in (0,4,8,12): g.put(fx,crash(2.2,30+b),b*16,.75)
for b in (0,8): g.put(fx,boom(),b*16,.5); g.put(fx,dive((50,57,62,69),.7,19,700,7500),b*16,.6)
for b in (7,15): g.put(fx,riser(g.sec*14,350,8500,50),b*16,.75); c=suck(g.sec*10); g.put(fx,c,(b+1)*16%g.n-10+(g.n if (b+1)*16==g.n else 0),.8)
al=g.zero(); a_=alarm(g.bar*.98)
for b in (3,8,9,10,11,15): g.put(al,pan(a_,-.35 if b%2 else .35),b*16)
vo=g.zero()
for s in (60,124,125.5,188,252): g.put(vo,shout(150,.3,10,int(s)),s)
vz=g.zero()
for b in list(range(8,12))+[4,5,6]:
    for k in (4,12): g.put(vz,shout(158,.28,10,b*3+k),b*16+k)
P={'kick':Part(kh,-11.2,eq=[('hp',36),('pk',52,-2,1.2),('pk',148,-2.5,2.)]),'kick2':Part(kz,-11.2,eq=[('hp',36),('pk',52,-2,1.2),('pk',148,-2.5,2.)]),'snare':Part(sh,-13.2,room=.16,hall=.05),'snare2':Part(sz,-12.8,room=.16,hall=.05),'ghost':Part(gh,-29,room=.2),'break':Part(brk,-20.5,.3,room=.1),'hats':Part(hc,-23.6),'open':Part(ho,-23.5,.25),'ride':Part(rd,-25),'clap':Part(cl,-20,hall=.12),
 'toms':Part(tm,-19.8,.3,room=.25),'anvil':Part(an,-23.6,hall=.35,echo=.2),'fill':Part(fl,-16.6,room=.25),'fx':Part(fx,-19,.2,hall=.12),'alarm':Part(al,-22,.3,hall=.25,echo=.12),'vox':Part(vo,-17.5,hall=.25,echo=.15),'vox2':Part(vz,-17.5,.2,hall=.25),
 'bass':Part(body,-16,.85),'sub':Part(sub,-23,.95),'low':Part(low,-20,.85,eq=[('hp',120)]),'gtr':Part(gtr,-16.6,.7,room=.07,eq=[('hp',95)]),'trem':Part(trem,-19.5,.6,room=.1,eq=[('hp',300)]),'acid':Part(tb,-18.6,.6,hall=.06,echo=.16),
 'horns':Part(hornp,-15.8,.6,hall=.22,eq=[('hp',90)]),'choir':Part(chp,-15.6,.5,hall=.42,eq=[('hp',220)]),'scream':Part(scr,-15.8,.35,hall=.16,echo=.16,eq=[('hp',300)]),'octave':Part(scr8,-20.5,.3,hall=.1,eq=[('hp',200)])}
LANES={
 'hunt':({'kick':0,'snare':0,'break':(-1,'1111000011111111'),'hats':0,'open':0,'ride':(0,'0000000000001111'),'toms':(0,'0000111100010001'),'anvil':(0,'1111000011110000'),'fill':0,'fx':0,'alarm':0,'vox':0,'bass':0,'sub':0,'low':(-2,'0000000011110000'),'gtr':0,'acid':(0,'0000111100001111'),'horns':0,'choir':(0,'0000111111111111')},KH,SH,-10.4,dict(cuts=[(124,4),(252,4)],stutter=[(188,4,.5)])),
 'frenzy':({'kick2':1,'snare2':0,'break':(-1,'1111000011110000'),'hats':0,'open':(1,'1111000011110000'),'ride':0,'toms':(-1,'0001000100010001'),'anvil':(-1,'0000111100001111'),'fill':0,'fx':1,'alarm':0,'vox':0,'vox2':0,'bass':-1.2,'sub':0,'gtr':(1.6,'1111000011110000'),'trem':(3,'0000111100001111'),'horns':(0,'0000000011111111'),'choir':(1,'0000000011110000'),'scream':-.4,'octave':0},KFZ,SF,-9.8,dict(cuts=[(124,4),(254,2)],stutter=[(188,4,.5)]))}
def intro():  # two bars while the siren sounds: a drop into the dark, drums closing in, a breath, then the beat
    q=Grid(150,4); D=q.zero(); B=q.zero(); q.put(B,boom(2.8,34.),0,.9); q.put(B,brass([26,38,45,50],2.2,2200,.04,3.4,1.4),0,.5); q.put(D,crash(2.6,41),0,.6); r=riser(g.sec*30,220,9000,38); q.put(B,r,0,.9)
    at=0.; k=0
    for s,v in [(s,.45+.02*i) for i,s in enumerate((0,3,6,8,11,14))]+[(16+i*.5 if i>8 else 16+i*1.,.55+.03*i) for i in range(9)]+[(24.5+i*.5,.75+.025*i) for i in range(11)]: q.put(D,pan(tom([84,104,128][k%3]),[-.5,.5,0][k%3]),s,v*.9); k+=1
    for i in range(14): q.put(D,big[i%3],23+i*.5,(.18+.05*i))
    for s in (0,4,8,12,16,18,20,22,24,25,26,27,28,29): q.put(D,slam(.3,.13),s,.8)
    q.put(D,shout(150,.32,12,9),30,.9); q.put(B,suck(g.sec*8),24,.7); x=B*.8+D*.75; x=x+space(D,.9,6000,.004,8)*.18+space(B,2.4,4000,.02,3)*.12; n=int(round(g.bar*2*SR)); x=x[:,:n]; k=int(1.4*g.sec*SR)
    x=eq(x,('hp',34)); x=compress(x,-14,2.4,.01,.12,8); x=x*un(-11.5-lufs(x)); x=limit(np.tanh(x*1.2)/1.0,.94,.05); x[:,n-k:]*=np.linspace(1,0,k)**.6*.0+np.exp(-np.arange(k)/SR/.05); return x
if __name__=='__main__':
    from punch import punch
    for n,(lane,k,s,out,o) in LANES.items(): ks=g.steps_of(k); ss=g.steps_of(s); x=mix(g,P,lane,ks,ss,out=out,show=n,rel=.12,hallrt=2.,**o); np.save(f'work/b-{n}.npy',x.astype(np.float32)); picture(x,f'work/b-{n}.png',g.bar,title='boss '+n); bars(x); punch(x,g,[q for q in ks if q%4==0],n+' kick'); punch(x,g,ss,n+' snare')
    x=intro(); np.save('work/b-intro.npy',x.astype(np.float32)); print('intro',x.shape[1]/SR,round(lufs(x),1),round(dB(np.abs(x).max()),1)); picture(x,'work/b-intro.png',g.bar/4,title='boss intro, a line every beat')
