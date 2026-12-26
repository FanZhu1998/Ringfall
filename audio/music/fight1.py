"""FIGHT 1, "Neon Undertow": 125 bpm, D phrygian. A clipped sequencer bass, a broken beat, drop-D guitars.
Three lanes of the same sixteen bars: cruise, fight, rage."""
from desk import *
g=Grid(125,16,swing=.06)
CH=[[50,53,57,60]]*6+[[46,50,53,57],[48,51,55,58]]+[[43,46,50,53]]*2+[[46,50,53,57],[45,49,52,55]]+[[50,53,57,60]]*2+[[51,55,58,62],[44,48,51,55]]   # the chord in every bar, for the game's own chimes
R1='D1! . D1 D2 . D1 D1 . D1! D2 . D1 Eb1 . D2 C1 |'; R2='D1! . D1 D2 . D1 D1 . Ab1! . G1 . F1 . Eb1 . |'; R4='D1! . D1 D2 . D1 D1 . .:8 |'
BB='Bb0! . Bb0 Bb1 . Bb0 Bb0 . Bb0! Bb1 . Bb0 C1 . Bb1 D1 |'; CC='C1! . C1 C2 . C1 C1 . C1! C2 . Eb1 . C1 C2 C#1 |'
G1='G1! . G1 G2 . G1 G1 . G1! G2 . G1 Ab1 . G2 F1 |'; G2_='G1! . G1 G2 . G1 G1 . Bb1! . Ab1 . G1 . F1 . |'; AA='A1! . A1 A2 . A1 A1 . C#2! . A1 . Bb1 . A1 G1 |'
EB='Eb1! . Eb1 Eb2 . Eb1 Eb1 . Eb1! Eb2 . Eb1 F1 . Eb2 D1 |'; AF='Ab1! . Ab1 Ab2 . Ab1 Ab1 . A1! A1 . A1 . A1:2~ . |'
BASS=g.song([R1,R2,R1,R4,R1,R2,BB,CC,G1,G2_,BB,AA,R1,R2,EB,AF])
body,sub=ebm(g,BASS); dark,dsub=ebm(g,BASS,lo=60,hi=620,res=.3,dirt=1.8,top=2600,fm=.9)
TALK=g.song(['.:16 '*3+'.:8 D1:2 F1:1 D1:1 Ab1:2~ G1:1 Eb1:1 |'+'.:16 '*3+'.:12 Eb1:2 C#1:2~ |'+'.:16 '*3+'.:8 A1:2 C#2:1 A1:1 Bb1:2~ A1:1 G1:1 |'+'.:16 '*3+'.:8 A1:3 A1:1 C#2:2~ E1:2~ |'])
growl=talk(g,TALK,4,5.5)
LOW=g.song(['D1:32 D1:28 F1:4~ D1:32 Bb0:16~ C1:16~ G1:32~ Bb0:16~ A0:16~ D1:32~ Eb1:16~ Ab1:8~ A1:8~'])
wall=reese(g,LOW,620,420,2)
CHUG="D2' D2' . D2' . D2' D2' . D2' . D2' D2' Eb2 . D2' . | D2' D2' . D2' . D2' D2' . Ab2 . G2 . F2 . Eb2 . |"
RIFF=g.song([CHUG,"D2' D2' . D2' . D2' D2' . D2' . D2' D2' Eb2 . D2' . | D2:6! . D2' D2:4! F2:2! Eb2:2! |",CHUG,"Bb1:6! . Bb1' Bb1:3! . Bb1' Bb1' C2:2 | C2:6! . C2' C2:4! Eb2:2! C#2:2! |",
 "G1' G1' . G1' . G1' G1' . G1' . G1' G1' Ab1 . G1' . | G1' G1' . G1' . G1' G1' . Bb1 . Ab1 . G1 . F1 . |","Bb1:6! . Bb1' Bb1:3! . Bb1' Bb1' C2:2 | A1:6! . A1' A1:4! Bb1:2! A1:2! |",CHUG,"Eb2:6! . Eb2' Eb2:3! . Eb2' Eb2' F2:2 | Ab1:6! . Ab1' A1:6! . . |"])
gtr=guitar(g,RIFF)
HOOK=g.song(['A4:3 D5:3 Eb5:2~ D5:3 C5:3 A4:2 | D5:6 .:2 Ab4:3 A4:3~ F4:2 | A4:3 D5:3 Eb5:2~ F5:3 Eb5:3 C5:2 | D5:8! D4:2~ .:6 |','A4:3 D5:3 Eb5:2~ D5:3 C5:3 A4:2 | D5:6 .:2 Ab4:3 A4:3~ F4:2 | F5:3! D5:3 Bb4:2 F5:3 G5:3~ F5:2 | Eb5:3 C5:3 G4:2 C5:3 Eb5:3 G5:2~ |',
 'G5:6! F5:2 D5:3 Bb4:3 D5:2 | G5:3 Ab5:3~ G5:2 F5:3 D5:3 F5:2 | F5:6! D5:2 Bb4:4 D5:4 | E5:6! C#5:2 A4:4 E5:4~ |','A5:6! G5:2 F5:3 Eb5:3 D5:2 | D5:3 Eb5:3~ F5:2 D5:8 | G5:3! Eb5:3 Bb4:2 G5:3 Ab5:3~ G5:2 | Ab5:6! A5:6~ .:4 |'])
scream=scorch(lead(g,HOOK),9.,.7)
CALL=g.song(['.:128','G4:12 F4:4~ | D4:16 | F4:10 G4:6~ | E4:8 A4:8~ | D5:12! C5:4~ | A4:8 .:8 | G4:8 Bb4:8~ | C5:6 C#5:8~ .:2 |']); siren=lead(g,CALL,500,2100,.3,2.,.12,34,9,.7)
ARP=g.song([('D3 A3 D4 F3 A3 D4 G4 A3 D3 A3 F4 A3 D4 A3 C4 A3 |'*6,0),'Bb2 F3 Bb3 D3 F3 Bb3 D4 F3 Bb2 F3 A3 F3 D4 F3 C4 F3 | C3 G3 C4 Eb3 G3 C4 Eb4 G3 C3 G3 Bb3 G3 Eb4 G3 C#4 G3 |','G2 D3 G3 Bb2 D3 G3 Bb3 D3 G2 D3 A3 D3 G3 D3 F3 D3 |'*2,'Bb2 F3 Bb3 D3 F3 Bb3 D4 F3 Bb2 F3 A3 F3 D4 F3 C4 F3 | A2 E3 A3 C#3 E3 A3 C#4 E3 A2 E3 G3 E3 C#4 E3 Bb3 E3 |','D3 A3 D4 F3 A3 D4 G4 A3 D3 A3 F4 A3 D4 A3 C4 A3 |'*2,'Eb3 Bb3 Eb4 G3 Bb3 Eb4 F4 Bb3 Eb3 Bb3 G4 Bb3 Eb4 Bb3 D4 Bb3 | Ab2 Eb3 Ab3 C3 Eb3 Ab3 C4 Eb3 A2 E3 A3 C#3 E3 A3 C#4 E4 |'])
arp=pluck(g,ARP)
air=g.zero()
for i,c in enumerate(CH): g.put(air,pad([c[0],c[1]+12,c[2],c[3]+12],g.bar*1.02,800,.35,.8),i*16)
hits=g.zero(); K={'Dm':(62,65,69),'Fm':(65,68,72),'Eb':(63,67,70),'Bb':(58,62,65),'Bb+':(70,74,77),'Cm':(60,63,67),'Gm':(67,70,74),'F':(65,69,72),'A7':(57,61,67),'Ab':(68,72,75),'A':(69,73,76)}
for bar,pat in {0:'0Dm',1:'3Dm 6Dm 11Fm 14Eb',3:'0Dm 3Dm',4:'3Dm 6Dm',5:'3Dm 6Dm 11Fm 14Eb',6:'0Bb 3Bb 6Bb',7:'0Cm 6Cm 12Eb',8:'3Gm 6Gm 11Bb+',9:'3Gm 6Gm 10Bb+ 14F',10:'0Bb 3Bb 10Bb',11:'0A7 6A7 8A7 12Bb',13:'3Dm 6Dm 11Fm 14Eb',14:'0Eb 3Eb 6Eb 11Eb',15:'0Ab 6A'}.items():
    for w in pat.split(): m=re.fullmatch(r'(\d+)(.+)',w); g.put(hits,stab(K[m[2]]),bar*16+int(m[1]),1.+.15*(m[1]=='0'))
# drums
K8='X.....X.X......x X.....X...X..... X.....X.X......x X..x..X...X...X. X.....X.X......x X.....X...X..... X.....X.X......x '; KF=K8+'X..x..X...X..... '+K8+'X..x..X.x....... '; KR='X...X...X...X..x X...X.x.X...X... X...X...X...X..x X...X.x.X..xX.x. '*3+'X...X...X...X..x X...X.x.X...X... X...X...X...X..x X...X...x....... '; KC='X.......x....... X.......x.....o. '
SN='....X.......X... '*7+'....X..x..X.X... '+'....X.......X... '*7+'....X...x.xxxXX. '; GH='...-...-.-....-. ...-..-..-.-..-- '
kf=g.drums(KF,[kick()]); kr=g.drums(KR,[kick(1.25)]); kc=lp(g.drums(KC,[kick(.6,ring=.2,click=.3)]),2400); sn_=g.drums(SN,[snare(i) for i in range(3)]); gh=g.drums(GH,[ghost() for _ in range(3)])
bk=kick(.5,.22,.07,66,.6); bs=snare(1,.7,.35,220); bh=[hat(i,.05,.16) for i in range(4)]
brk=g.drums('X.x.......xx.... X.x.....x..x..x. X.x.......xx.... x..x....x.X..... ',[bk])+g.drums('....X..o.o..X..o ....X..o.o....X. ....X..o.o..X..o ....X.o..o..X.oo ',[bs])*.8+g.drums('x.o.x.ox.ox.x.o. x.o.x.o.xo..x.ox ',bh)*.34
brk=around(lambda q:compress(shape(hp(crush(q,15000,9),240),2.2),-20,5,.004,.07,6),brk)
hc=g.drums('x-o-x-o-x-o-x-ox x-o-x-o-x-oox-o- ',[hat(i) for i in range(4)],pans=[-.25,.2,-.1,.3]); ho=g.drums('..X...X...X...X. ',[hat(i,.1,.24) for i in range(3)],pans=[.15]); rd=g.drums('X...x...X...x... ',[ride(i) for i in range(2)],pans=[-.3]); sh_=g.drums('oxoxoxoxoxoxoxox ',[shaker(i) for i in range(5)],pans=[.45,-.35])
mt=g.zero()
for i,(s,f,p) in enumerate([(7,392,-.5),(23,392,.5),(30,523,.3),(39,392,-.5),(55,311,.5),(59,466,-.2),(62,523,.6)]):
    for k in range(4): g.put(mt,pipe(f,.7,i%4)*np.array([[1-max(0,p)],[1+min(0,p)]]),s+64*k,.8+.2*(i%2))
tk=g.drums('..x..x.o..x.xo.x ..x..xo...xx..ox ',[tick(1700),tick(2300),tick(1250)],pans=[-.6,.5,.2,-.3,.7])
data=g.zero()   # bursts of static, like a line being cut into
for s,l in ((14,2),(30,1),(47,1),(62,2),(78,2),(94,1),(108,3),(126,2)):
    n=int(l*g.sec*SR); b=crush(np.stack([noise(1)[:n],noise(1)[:n]])*np.repeat(rng.random(l*8)>.35,n//(l*8)+1)[:n],float(U(2500,9000)),4); g.put(data,fade(hp(b,900),.003),s); g.put(data,fade(hp(b[::-1],900),.003),s+128)
fx=g.zero(); fl=g.zero()
for b in (0,8): g.put(fx,crash(2.8,3+b),b*16,.8); g.put(fx,boom()*.9,b*16,.55)
for b in (7,15): r=riser(g.sec*12,tone=50); g.put(fx,r,b*16+4,.75)
for s,f in ((122,170),(123,170),(125,130),(126,100),(127,82)): g.put(fl,pan(tom(f),(f-120)/90),s,.9)
for s,f in ((58,150),(59,120),(62,95)): g.put(fl,pan(tom(f),(f-120)/90),s,.7); g.put(fl,pan(tom(f),(f-120)/90),s+128,.7)
for s in (0,64,128,192): g.put(fx,dive((50,57,62),.8,17),s,.55)
for s in (128,256): c=suck(g.sec*9); g.put(fx,c,(s-9)%256,.9)
vox=g.zero()
for s in (124,252): g.put(vox,shout(150,.32,9,s),s)
more=g.zero()
for b in (4,12): g.put(more,crash(2.4,20+b),b*16,.7)
P={'kick':Part(kf,-13.8,eq=[('hp',36),('pk',52,-2.5,1.2)]),'kick4':Part(kr,-13.4,eq=[('hp',36),('pk',52,-2.5,1.2)]),'soft':Part(kc,-19),'snare':Part(sn_,-14.4,room=.12,hall=.03),'ghost':Part(gh,-26,room=.2),'break':Part(brk,-19.8,.25,room=.12),
 'hats':Part(hc,-23.5),'open':Part(ho,-24.2,.2),'ride':Part(rd,-26),'shake':Part(sh_,-30),'metal':Part(mt,-24.5,hall=.4,echo=.25),'ticks':Part(tk,-31,hall=.2,echo=.3),'data':Part(data,-26.5,echo=.12),
 'bass':Part(body,-16.4,.62),'sub':Part(sub,-22.5,.85),'dark':Part(dark,-19.5,.6),'dsub':Part(dsub,-24.5,.85),'talk':Part(growl,-16.5,.35,room=.1,echo=.06),'wall':Part(wall,-20,.65,eq=[('hp',110)]),
 'gtr':Part(gtr,-17.6,.4,room=.07,eq=[('hp',95)]),'lead':Part(scream,-15.4,.25,hall=.16,echo=.2,eq=[('hp',260)]),'call':Part(siren,-20,.3,hall=.35,echo=.3,eq=[('hp',240)]),'arp':Part(arp,-23.4,.55,hall=.2,echo=.32,eq=[('hp',220)]),
 'pad':Part(air,-26.5,.7,hall=.3,eq=[('hp',200)]),'stab':Part(hits,-20.5,.2,hall=.14,echo=.12),'fx':Part(fx,-20,.2,hall=.12),'vox':Part(vox,-17,hall=.25,echo=.2),'fill':Part(fl,-17.5,room=.2),'crash':Part(more,-21.5,.1)}
LANES={
 'cruise':({'soft':0,'dark':0,'dsub':0,'arp':1,'pad':0,'ticks':1,'metal':-2.5,'shake':-1,'hats':(-7.5,'0000111100001111'),'call':(-5.5,'0000000011110000'),'data':-4.5,'fx':(-5,'1000000100000001')},g.steps_of(KC),-15.5,{}),
 'fight':({'kick':0,'snare':0,'ghost':0,'break':0,'hats':0,'open':-1,'metal':-1,'data':0,'bass':1.4,'sub':0,'talk':.5,'stab':1,'gtr':(-1.5,'0000001100110011'),'wall':(-1.5,'0000000011110011'),'arp':(0,'0000111111111111'),'call':(0,'0000000011111111'),'pad':0,'fx':0,'fill':0,'vox':0},g.steps_of(KF),-11.5,dict(cuts=[(126,2),(254,2)],stutter=[(188,4,.5)])),
 'rage':({'kick4':0,'snare':.5,'break':0,'hats':0,'open':1,'ride':0,'metal':(0,'0001000100010001'),'bass':.5,'sub':0,'talk':0,'wall':0,'gtr':.8,'lead':(0,'1111001111111111'),'stab':(0,'1111111111111111'),'fx':0,'fill':0,'crash':0,'vox':1},g.steps_of(KR),-10.6,dict(cuts=[(126,2),(254,2)],stutter=[(188,4,.5)]))}
if __name__=='__main__':
    import time; t=time.time()
    from punch import punch
    S2=g.steps_of('....X.......X... ')
    for n,(lane,k,out,o) in LANES.items(): x=mix(g,P,lane,k,S2 if n!='cruise' else (),out=out,show=n,**o); punch(x,g,[s for s in k if s%4==0],n+' kick'); punch(x,g,S2,n+' snare'); np.save(f'work/f1-{n}.npy',x.astype(np.float32)); picture(x,f'work/f1-{n}.png',g.bar,title='fight 1 '+n); bars(x)
    print(round(time.time()-t,1),'s mix')
