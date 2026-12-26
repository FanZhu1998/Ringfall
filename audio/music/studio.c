// per-sample kernels for the music: oscillators, ladder filter, plucked strings, compressor
#include <math.h>
#include <stdlib.h>
#include <string.h>
static inline double blep(double t,double d){ if(t<d){ t/=d; return t+t-t*t-1; } if(t>1-d){ t=(t-1)/d; return t*t+t+t+1; } return 0; }
// a stack of detuned band-limited saws with their own pan
void saws(long n,const double*f,int K,const double*cents,const double*ph,const double*gl,const double*gr,double fs,double*L,double*R){
  for(int k=0;k<K;k++){ double p=ph[k],r=pow(2,cents[k]/1200)/fs,a=gl[k],b=gr[k];
    for(long i=0;i<n;i++){ double d=f[i]*r; p+=d; if(p>=1)p-=1; double v=2*p-1-blep(p,d); L[i]+=v*a; R[i]+=v*b; } }
}
void pulse(long n,const double*f,const double*pw,double ph,double fs,double*y){
  double p=ph; for(long i=0;i<n;i++){ double d=f[i]/fs,w=pw[i]; p+=d; if(p>=1)p-=1; double q=p+1-w; if(q>=1)q-=1; y[i]+=(p<w?1:-1)+blep(p,d)-blep(q,d); }
}
// 4-pole ladder, zero-delay feedback, saturating input
void ladder(const double*x,const double*fc,const double*res,double drv,long n,double fs,double*y){
  double a=0,b=0,c=0,d=0;
  for(long i=0;i<n;i++){ double f=fc[i]; if(f<15)f=15; if(f>fs*.44)f=fs*.44; double g=tan(M_PI*f/fs),G=g/(1+g),k=4*res[i],G2=G*G,S=(G2*G*a+G2*b+G*c+d)/(1+g);
    double u=tanh((x[i]*drv-k*S)/(1+k*G2*G2)),v,o;
    v=(u-a)*G; o=v+a; a=o+v; v=(o-b)*G; o=v+b; b=o+v; v=(o-c)*G; o=v+c; c=o+v; v=(o-d)*G; o=v+d; d=o+v; y[i]=o*(1+k*.45); }
}
// state-variable filter with moving cutoff and q. 0 low 1 band 2 high
void svf(const double*x,const double*fc,const double*q,long n,int mode,double fs,double*y){
  double a=0,b=0; for(long i=0;i<n;i++){ double f=fc[i]; if(f<10)f=10; if(f>fs*.45)f=fs*.45; double k=1/q[i],g=tan(M_PI*f/fs),a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3; a=2*v1-a; b=2*v2-b; y[i]=mode==0?v2:mode==1?k*v1:x[i]-k*v1-v2; }
}
// plucked strings: each event is its own delay loop. t60 sets the ring, damp how fast the top dies
void strings(long n,double fs,int E,const double*on,const double*off,const double*f,const double*vel,const double*t60,const double*damp,const double*pick,const double*bend,unsigned seed,double*y){
  srand(seed); int M=1<<13; double*b=malloc(M*sizeof(double));
  for(int e=0;e<E;e++){ long s=(long)on[e],o=(long)off[e]; double P=fs/f[e]; int w=(int)P+2; memset(b,0,M*sizeof(double));
    double lp=0,cut=.25+.6*vel[e]; double*x=calloc(w*2+64,sizeof(double)); for(int i=0;i<w;i++){ double r=rand()/(double)RAND_MAX*2-1; lp+=(r-lp)*cut; x[i]=lp; }
    int pk=(int)(P*pick[e]); double z=0,dc=0,g=pow(10,-3*P/fs/t60[e]),gq=pow(10,-3*P/fs/.035),dm=damp[e];
    for(long i=0;s+i<n;i++){ long t=s+i; double Q=P*(1-bend[e]*exp(-i/(fs*.03))),p=i-Q; long j=(long)floor(p); double fr=p-j,v=j>=0?b[j&(M-1)]*(1-fr)+b[(j+1)&(M-1)]*fr:0; z+=(v-z)*(1-dm); double q=t<o?g:gq,u=z*q+(i<w?x[i]:0)-(i>=pk&&i-pk<w?x[i-pk]:0)*.9; b[i&(M-1)]=u; dc+=(u-dc)*.0008; y[t]+=(u-dc)*vel[e]; if(t>o+(long)(fs*.12))break; }
    free(x); } free(b);
}
// gain curve of a compressor reading `key` (linear level)
void comp(const double*key,long n,double thr,double ratio,double knee,double att,double rel,double fs,double*g){
  double e=0,A=1-exp(-1/(att*fs)),B=1-exp(-1/(rel*fs)); for(long i=0;i<n;i++){ double l=20*log10(key[i]+1e-9)-thr,o; if(l<-knee/2)o=0; else if(l>knee/2)o=l*(1-1/ratio); else { double u=l+knee/2; o=(1-1/ratio)*u*u/(2*knee); } e+=(o-e)*(o>e?A:B); g[i]=pow(10,-e/20); }
}
void crush(const double*x,long n,double step,double levels,double*y){ double p=1,h=0; for(long i=0;i<n;i++){ p+=1; if(p>=step){ p-=step; h=floor(x[i]*levels+.5)/levels; } y[i]=h; } }
void modes(int K,const double*st,const double*f,const double*drop,const double*dec,const double*amp,const double*pan,long n,double fs,double*L,double*R){
  for(int k=0;k<K;k++){ long s=(long)(st[k]*fs); double ph=0,e=amp[k],g=exp(-1/(dec[k]*fs)),fr=f[k],gf=exp(-drop[k]/fs),l=cos((pan[k]+1)*M_PI/4),r=sin((pan[k]+1)*M_PI/4); int a=18; for(long i=s<0?0:s;i<n;i++){ double at=i-s<a?(double)(i-s)/a:1,v=sin(ph)*e*at; L[i]+=v*l; R[i]+=v*r; ph+=2*M_PI*fr/fs; fr*=gf; e*=g; if(e<1e-5)break; } }
}
void comb(const double*x,const double*d,double fb,double damp,double mix,long n,double*y){
  int M=1<<14; double*b=calloc(M,sizeof(double)),lp=0; for(long i=0;i<n;i++){ double p=i-d[i]; long j=(long)floor(p); double f=p-j,o=j>=0?b[j&(M-1)]*(1-f)+b[(j+1)&(M-1)]*f:0; lp+=(o-lp)*(1-damp); b[i&(M-1)]=x[i]+fb*lp; y[i]=x[i]*(1-mix)+o*mix; } free(b);
}
void limit(double*L,double*R,long n,double ceil,double rel,double fs){
  int W=88; double g=1,rr=1-exp(-1/(rel*fs)); double*need=malloc(n*sizeof(double)),*m=malloc(n*sizeof(double)); for(long i=0;i<n;i++){ double p=fmax(fabs(L[i]),fabs(R[i])); need[i]=p>ceil?ceil/p:1; }
  for(long i=0;i<n;i++){ double v=1; for(long j=i;j<i+W&&j<n;j++) if(need[j]<v)v=need[j]; m[i]=v; }
  for(long i=0;i<n;i++){ if(m[i]<g) g+=(m[i]-g)*.08; else g+=(m[i]-g)*rr; double h=fmin(g,need[i]); L[i]*=h; R[i]*=h; } free(need); free(m);
}
