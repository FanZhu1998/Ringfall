"""pictures of sound: wave, log-frequency spectrogram and the balance across the spectrum"""
import sys; from studio import *
from PIL import Image, ImageDraw
def picture(x,path,bar=None,w=1500,h=330,title=''):
    m=x.mean(0) if x.ndim==2 else x; n=4096; hop=max(1,(len(m))//w); win=np.hanning(n); pad_=np.pad(m,(n//2,n)); F=np.geomspace(32,16000,h); fr=np.arange(n//2+1)*SR/n; out=np.empty((h,w))
    for i in range(w): s=np.abs(np.fft.rfft(pad_[i*hop:i*hop+n]*win))/n*4; s2=np.sqrt(np.convolve(s**2,[.25,.5,.25],'same')); out[:,i]=np.interp(F,fr,s2)
    v=dB(out)+20*np.log10(np.sqrt(F/300))[:,None]; v=np.clip((v+78)/62,0,1)[::-1]; c=np.stack([np.clip(v*2.2-.5,0,1),np.clip(v*1.7-.75,0,1)**1.2,np.clip(np.sin(v*2.4)*.8,0,1)*(1-v*.35)+np.clip(v*4-3,0,1)*.6],-1); wh=70; im=np.zeros((h+wh+16,w,3)); im[16:h+16]=c
    pk=np.array([np.abs(x[...,i*hop:i*hop+hop]).max() for i in range(w)]); rm=np.array([np.sqrt((x[...,i*hop:i*hop+hop]**2).mean()) for i in range(w)]); yy=np.abs(np.arange(wh)-wh/2)[:,None]/(wh/2); im[h+16:][yy<pk[None]]=[.25,.4,.55]; im[h+16:][yy<rm[None]]=[.9,.75,.4]
    I=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(I)
    if bar:
        for k in range(int(len(m)/SR/bar)+1): X=int(k*bar*SR/hop); d.line([(X,16),(X,h+wh+16)],fill=(255,255,255) if k%4==0 else (120,120,120)); d.text((X+3,18),str(k+1),fill=(255,255,255))
    for f in (50,100,200,500,1000,2000,5000,10000): Y=16+h-1-int(np.log(f/32)/np.log(16000/32)*h); d.line([(0,Y),(7,Y)],fill=(255,255,255)); d.text((9,Y-6),f'{f}',fill=(200,200,200))
    d.text((4,2),title,fill=(255,255,255)); I.save(path)
def bars(x,label=''): v=thirds(x); print(f'{label:10}'+' '.join(f'{int(f) if f>99 else f:>5}' for f in THIRDS)); print(' '*10+' '.join(f'{a:5.0f}' for a in v))
