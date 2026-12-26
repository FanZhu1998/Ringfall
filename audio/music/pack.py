"""joins the finished loops into one mp3 per track, and prints the table the game reads them with"""
from desk import *
import boss, fight1, fight2, sys
PAD=.25; Q=sys.argv[1] if len(sys.argv)>1 else '160k'
def edge(g):  # what you hear when the fight steps up a level: air rushing in, then a slam on the bar line
    r=norm(np.pad(suck(1.25)*.75,((0,0),(0,0)))+riser(1.25,500,8000)*.7)*.55
    n=int(2.6*SR); h=np.zeros((2,n)); a=crash(2.6,77)*.5; b=boom(2.6,40.)*.62; d=dive((50,57,62),.75,17)*.4; h[:,:a.shape[1]]+=a[:,:n]; h+=st(b)[:,:n]; h[:,:d.shape[1]]+=d; return r,fade(limit(h*.8,.7,.05),.5)
def pack(name,g,loops,chords,extra):
    out=[np.zeros((2,int(.4*SR)))]; out[0][:,int(.1*SR):int(.103*SR)]=.8; at=out[0].shape[1]; T={'bar':round(g.L/SR/g.bars,7),'bars':g.bars,'steps':g.steps,'lanes':[]}; p=int(PAD*SR)
    for x in loops: y=np.concatenate([x[:,-p:],x,x[:,:p]],1); y[:,:200]*=np.linspace(0,1,200); y[:,-200:]*=np.linspace(1,0,200); T['lanes'].append(round((at+p)/SR,5)); out+=[y,np.zeros((2,2205))]; at+=y.shape[1]+2205
    for k,x in extra.items(): T[k]=[round(at/SR,5),round(x.shape[1]/SR,5)]; out+=[x,np.zeros((2,2205))]; at+=x.shape[1]+2205
    T['chords']=[[m-12 for m in c] for c in chords]; full=np.concatenate(out,1); save(full*.97,f'work/{name}.wav'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'work/{name}.wav','-c:a','libmp3lame','-b:a',Q,'-joint_stereo','1','-map_metadata','-1','-id3v2_version','0',f'{name}.mp3'],check=True)
    print(f"// {name}: {full.shape[1]/SR:.1f} s, {os.path.getsize(name+'.mp3')/1e6:.2f} MB"); return T
L=lambda *n:[np.load(f'work/{f}.npy').astype(float) for f in n]
if __name__=='__main__':
    r,h=edge(fight1.g); T={}
    T['fight1']=pack('fight1',fight1.g,L('f1-cruise','f1-fight','f1-rage'),fight1.CH,{'rise':r,'hit':h})
    T['fight2']=pack('fight2',fight2.g,L('f2-cruise','f2-fight','f2-rage'),fight2.CH,{'rise':r,'hit':h})
    T['boss']=pack('boss',boss.g,L('b-hunt','b-frenzy'),boss.CH,{'intro':L('b-intro')[0],'rise':r,'hit':h})
    json.dump(T,open('table.json','w'),separators=(',',':')); print(json.dumps(T,separators=(',',':')))
