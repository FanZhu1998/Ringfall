"""FIGHT 2, "Chrome Teeth": a 144 bpm shuffle, three to the beat, D minor with a flat fifth. Fuzz guitar and bass stomp in
unison, a siren of a lead answers. The same three lanes as the first track, over sixteen bars."""
from desk import *
g=Grid(144,16,steps=12)
CH=[[50,53,57,60]]*7+[[48,51,55,58]]+[[43,46,50,53]]*2+[[46,50,53,57],[45,49,52,58]]+[[50,53,57,60]]*2+[[46,50,53,57],[45,49,52,58]]
# twelve steps a bar: beats fall on 1, 4, 7, 10
A='D1! . D1 D1 . D1 F1! . D1 G1 . G#1 |'; B='D1! . D1 D1 . D1 A1! . G#1 G1 . F1 |'; C_='D1! . D1 D1 . F1 . . . . . . |'
BS=g.song([A,B,A,C_,A,B,A,'C1! . C1 C1 . C1 D#1! . C1 F1 . F#1 |','G1! . G1 G1 . G1 A#1! . G1 C2 . C#2 |','G1! . G1 G1 . G1 D2! . C#2 C2 . A#1 |','A#0! . A#0 A#0 . A#0 D1! . A#0 F1 . F#1 |','A0! . A0 A0 . A0 C#1! . A0 E1 . G1 |',A,B,'A#0! . A#0 A#0 . A#0 D1! . A#0 F1 . F#1 |','A0! . A0 C#1 . C#1 E1! . G1 . . . |'])
body,sub=ebm(g,BS,lo=90,hi=2300,res=.3,dec=.12,drv=2.8,dirt=4.6,top=6200,gate=.8,fm=1.4,hold=.7,glide=.03); dark,dsub=ebm(g,BS,lo=60,hi=560,res=.25,dirt=1.9,top=2400,fm=.7,gate=.8)
def oct_(s): return re.sub(r'([A-G]#?)(\d)',lambda m:m[1]+str(int(m[2])+1),s)
gA="D2! . D2' D2' . D2' F2! . D2' G2 . G#2 |"; gB="D2! . D2' D2' . D2' A2! . G#2 G2 . F2 |"; gC="D2! . D2' D2' . F2:6! . |"
RF=g.song([gA,gB,gA,"D2! . D2' D2' . F2:6! . |",gA,gB,gA,"C2! . C2' C2' . C2' D#2! . C2' F2 . F#2 |","G1! . G1' G1' . G1' A#1! . G1' C2 . C#2 |","G1! . G1' G1' . G1' D2! . C#2 C2 . A#1 |","A#1:5! A#1' D2:3! F2:2 F#2 |","A1:5! A1' C#2:3! E2:2 G2 |",gA,gB,"A#1:5! A#1' D2:3! F2:2 F#2 |","A1! . A1' C#2 . C#2' E2! . G2 . . . |"])
gtr=guitar(g,RF,34,3,feel=.003,second=2.1)
TK=g.song(['.:12 '*3+'.:5 F1:2! D1:2~ G#1:3~ |'+'.:12 '*3+'.:6 D#1:3! F#1:3~ |'+'.:12 '*3+'.:6 C#2:3! E2:3~ |'+'.:12 '*3+'.:8 G1:2! C#2:2~ |']); growl=talk(g,TK,3,6.5,((420,980),(720,2500)),3.4)
# the answer: a lead that bends up into its notes
LD=g.song(['.:6 A4:2 C5:1 D5:3~ | F5:5! D5:1 C5:3 A4:3 | .:3 D5:3 F5:2 D5:1 G5:3~ | G#5:3! G5:2 F5:1 D5:6 |','.:6 A4:2 C5:1 D5:3~ | F5:5! D5:1 C5:3 A4:3 | .:3 D5:3 F5:2 G5:1 A5:3~ | G5:3! D#5:3 C5:2 D#5:1 G4:3 |','A#5:6! G5:3 D5:3 | A#5:3! A5:2 G5:1 F5:3 D5:3 | F5:6! D5:3 A#4:3 | E5:3! C#5:3 A4:3 E5:3~ |','A5:5! C6:1~ A5:3 F5:3 | D5:3! F5:2 G5:1 G#5:3~ A5:3~ | A#5:5! A5:1 F5:3 D5:3 | E5:3! G5:3 A5:3~ .:3 |'])
hook=scorch(lead(g,LD,800,4600,.34,3.6,.075,32,13,.7,.95,.3),11.,.75)
CALL=g.song(['.:48 .:48 D5:9! C5:3~ | A#4:12~ | F5:9! D5:3~ | C#5:12~ | D5:9! F5:3~ | A5:12~ | A#5:9! A5:3~ | G5:6~ E5:4~ .:2 |']); far=lead(g,CALL,450,1900,.3,2.,.14,36,10,.7)
ORG=g.song(['D3 . F3 A3 . D4 C4 . A3 F3 . A3 | D3 . F3 A3 . D4 D#4 . D4 A3 . F3 |'*3+'D3 . F3 A3 . D4 C4 . A3 F3 . A3 | C3 . D#3 G3 . C4 A#3 . G3 D#3 . G3 |','G2 . A#2 D3 . G3 F3 . D3 A#2 . D3 | G2 . A#2 D3 . G3 A3 . A#3 D3 . A#2 | A#2 . D3 F3 . A#3 A3 . F3 D3 . F3 | A2 . C#3 E3 . A3 G3 . E3 C#3 . E3 |','D3 . F3 A3 . D4 C4 . A3 F3 . A3 | D3 . F3 A3 . D4 D#4 . D4 A3 . F3 | A#2 . D3 F3 . A#3 A3 . F3 D3 . F3 | A2 . C#3 E3 . A3 G3 . E3 C#3 . E3 |'])
arp=pluck(g,ORG,240,2100,.4,.11,.8)
air=g.zero()
for i,c in enumerate(CH): g.put(air,pad([c[0],c[1]+12,c[2],c[3]+12],g.bar*1.02,760,.35,.8),i*12)
hits=g.zero(); K={'Dm':(62,65,69),'F':(65,69,72),'Gm':(67,70,74),'Bb':(58,62,65),'Bb+':(70,74,77),'A7':(57,61,67),'Cm':(60,63,67),'Ab':(68,72,75)}
for bar,pat in {0:'2Dm 5Dm',2:'2Dm 5Dm 8F',3:'0Dm 5F',4:'2Dm 5Dm',5:'2Dm 5Dm 8Ab',6:'2Dm 5Dm 8F',7:'0Cm 5Cm',8:'2Gm 5Gm 8Bb+',9:'2Gm 5Gm',10:'0Bb 5Bb',11:'0A7 5A7',12:'2Dm 5Dm 8F',14:'0Bb 5Bb',15:'0A7 3A7 6A7'}.items():
    for w in pat.split(): m=re.fullmatch(r'(\d+)(.+)',w); g.put(hits,stab(K[m[2]],.3,380,4600,.08),bar*12+int(m[1]))
# drums: a stomp
k8='X..X.xX..X.. X..X..X.xX.x X..X.xX..X.. X..X..X..... X..X.xX..X.. X..X..X.xX.x X..X.xX..X..  '; KF=k8+'X..X..X..... '+k8+'X..X..X..... '; KR=('X.xX..X.xX.x X..X.xX.xX.. '*3+'X.xX..X.xX.x X..X..X..... ')*2; KC='X.....x..... X.....x....o '
SN='...X.....X.. '*3+'...X..x..XxX '+'...X.....X.. '*3+'...X..X..XxX '+'...X.....X.. '*3+'...X..x..XxX '+'...X.....X.. '*3+'...X..XxXXXX '
kf=g.drums(KF,[kick(1.2,ring=.15)]); kr=g.drums(KR,[kick(1.4,ring=.13)]); kc=lp(g.drums(KC,[kick(.6,ring=.2,click=.3)]),2400); sn_=g.drums(SN,[snare(i,1.15,.55,174.6) for i in range(3)]); gh=g.drums('.-..-..-..-- ',[ghost() for _ in range(3)])
hc=g.drums('xoxxoxxoxxox ',[hat(i) for i in range(4)],pans=[-.25,.2,-.1,.3]); ho=g.drums('..x..x..x..x ',[hat(i,.09,.22) for i in range(3)],pans=[.15]); rd=g.drums('X..X..X..X.. ',[ride(i) for i in range(2)],pans=[-.3])
bh=[hat(i,.05,.16) for i in range(4)]; brk=g.drums('X....x..x... X..x....xx.. ',[kick(.5,.22,.07,66,.6)])+g.drums('...X.oo..X.o ...X.o.o.X.o ',[snare(1,.7,.35,220)])*.8+g.drums('x.ox.ox.ox.o ',bh)*.36; brk=around(lambda q:compress(shape(hp(crush(q,15000,9),240),2.4),-20,5,.004,.07,6),brk)
tm=g.zero(); tp='X..x.xx.xx.x X.xx.xx..xxx '.replace(' ','')
for i in range(g.n):
    c=tp[i%24]
    if c in 'Xx': g.put(tm,pan(tom([88,112,140][(i*5)%3]),[-.55,0,.55][(i*5)%3]),i,1. if c=='X' else .7)
an=g.zero()
for k in range(8):
    for s,f,p in ((5,523,.45),(11,523,-.45),(17,440,.5),(20,659,-.5)): g.put(an,pipe(f,.65,k%3)*np.array([[1-max(0,p)],[1+min(0,p)]]),s+24*k)
tk=g.drums('..x.xo..x.x. .x..x.ox..xo ',[tick(1700),tick(2300),tick(1250)],pans=[-.6,.5,.2,-.3,.7]); sh_=g.drums('oxxoxxoxxoxx ',[shaker(i) for i in range(5)],pans=[.45,-.35])
data=g.zero()
for s,l in ((10,2),(22,1),(35,1),(46,2),(58,2),(71,1),(82,2),(94,1)):
    n=int(l*g.sec*SR); b=crush(np.stack([noise(1)[:n],noise(1)[:n]])*np.repeat(rng.random(l*6)>.35,n//(l*6)+1)[:n],float(U(2500,9000)),4); g.put(data,fade(hp(b,900),.003),s); g.put(data,fade(hp(b[::-1],900),.003),s+96)
fx=g.zero(); fl=g.zero(); vox=g.zero()
for b in (0,8): g.put(fx,crash(2.8,3+b),b*12,.8); g.put(fx,boom()*.9,b*12,.5)
for b in (7,15): g.put(fx,riser(g.sec*9,tone=50),b*12+3,.75)
for s in (0,48,96,144): g.put(fx,dive((50,57,62),.75,17),s,.5)
for s in (96,192): g.put(fx,suck(g.sec*7),(s-7)%192,.9)
for s,f in ((92,150),(93,130),(94,105),(95,85),(44,150),(45,120),(47,95),(140,150),(141,120),(143,95)): g.put(fl,pan(tom(f),(f-115)/80),s,.85)
for s in (45,93,141,189): g.put(vox,shout(148,.32,9,s),s)
more=g.zero()
for b in (4,12): g.put(more,crash(2.4,20+b),b*12,.7)
P={'kick':Part(kf,-13.6,eq=[('hp',36),('pk',52,-2.5,1.2)]),'kick4':Part(kr,-13,eq=[('hp',36),('pk',52,-2.5,1.2)]),'soft':Part(kc,-19),'snare':Part(sn_,-13.6,room=.14,hall=.04),'ghost':Part(gh,-26,room=.2),'break':Part(brk,-21,.25,room=.12),'hats':Part(hc,-23.5),'open':Part(ho,-25,.2),'ride':Part(rd,-26),'shake':Part(sh_,-30),'toms':Part(tm,-20,.3,room=.25),'metal':Part(an,-24.5,hall=.4,echo=.25),'ticks':Part(tk,-31,hall=.2,echo=.3),'data':Part(data,-26.5,echo=.12),
 'bass':Part(body,-15.8,.6),'sub':Part(sub,-22.5,.85),'dark':Part(dark,-19,.6),'dsub':Part(dsub,-24.5,.85),'talk':Part(growl,-16.5,.35,room=.1,echo=.06),'gtr':Part(gtr,-16,.45,room=.08,eq=[('hp',95)]),'lead':Part(hook,-15.4,.25,hall=.16,echo=.18,eq=[('hp',260)]),'call':Part(far,-19.5,.3,hall=.35,echo=.3,eq=[('hp',240)]),'arp':Part(arp,-22.8,.55,hall=.2,echo=.3,eq=[('hp',220)]),
 'pad':Part(air,-26.5,.7,hall=.3,eq=[('hp',200)]),'stab':Part(hits,-20.5,.2,hall=.14,echo=.12),'fx':Part(fx,-20,.2,hall=.12),'fill':Part(fl,-17,room=.2),'crash':Part(more,-21.5,.1),'vox':Part(vox,-17,hall=.25,echo=.2)}
LANES={
 'cruise':({'soft':0,'dark':0,'dsub':0,'arp':.8,'pad':0,'ticks':1,'metal':-2.5,'shake':-1,'hats':(-7.5,'0000111100001111'),'call':(-5.5,'0000000011110000'),'data':-4.5,'fx':(-5,'1000000100000001')},g.steps_of(KC),(),-15.5,{}),
 'fight':({'kick':0,'snare':0,'ghost':0,'break':(0,'0000111111111111'),'hats':0,'open':-1,'metal':-1,'data':0,'bass':0,'sub':0,'talk':0,'stab':1,'gtr':(-1,'0011111100111111'),'arp':(0,'0000111111111111'),'call':0,'pad':0,'fx':0,'fill':0,'vox':0},g.steps_of(KF),g.steps_of('...X.....X.. '),-11.5,dict(cuts=[(94,2),(190,2)],stutter=[(141,3,.5)])),
 'rage':({'kick4':0,'snare':.5,'break':0,'hats':0,'open':1,'ride':0,'toms':(0,'0001000100010001'),'metal':(0,'0010001000100010'),'bass':0,'sub':0,'talk':0,'gtr':.8,'lead':0,'stab':0,'fx':0,'fill':0,'crash':0,'vox':1},g.steps_of(KR),g.steps_of('...X.....X.. '),-10.6,dict(cuts=[(94,2),(190,2)],stutter=[(141,3,.5)]))}
if __name__=='__main__':
    from punch import punch
    S2=g.steps_of('...X.....X.. ')
    for n,(lane,k,s,out,o) in LANES.items(): x=mix(g,P,lane,k,s,out=out,show=n,**o); np.save(f'work/f2-{n}.npy',x.astype(np.float32)); picture(x,f'work/f2-{n}.png',g.bar,title='fight 2 '+n); punch(x,g,[q for q in k if q%3==0],n+' kick'); punch(x,g,S2,n+' snare')
