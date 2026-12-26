// small DSP kernels for the sound bank: everything per-sample lives here
#include <math.h>
#include <stdlib.h>
#define FS 44100.0
// state-variable filter with a cutoff that can move every sample. mode 0 low, 1 band, 2 high
void svf(const double*x,const double*fc,double q,int n,int mode,double*y){
  double a=0,b=0,k=1/q;
  for(int i=0;i<n;i++){ double f=fc[i]; if(f<10)f=10; if(f>20000)f=20000; double g=tan(M_PI*f/FS),a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3; a=2*v1-a; b=2*v2-b; y[i]=mode==0?v2:mode==1?k*v1:x[i]-k*v1-v2; }
}
// chain of N first-order allpasses: smears a click into a chirp, the way a struck steel cable does
void disperse(const double*x,int n,double a,int N,double*y){
  double*s=calloc(2*N,sizeof(double));
  for(int i=0;i<n;i++){ double v=x[i]; for(int k=0;k<N;k++){ double o=a*v+s[2*k]-a*s[2*k+1]; s[2*k]=v; s[2*k+1]=o; v=o; } y[i]=v; }
  free(s);
}
// feedback comb with a moving delay (samples) and damping: flanges, tubes, metal
void comb(const double*x,const double*d,double fb,double damp,double mix,int n,double*y){
  int M=1<<14; double*b=calloc(M,sizeof(double)),lp=0;
  for(int i=0;i<n;i++){ double p=i-d[i]; int j=(int)floor(p); double f=p-j,o=j>=0?b[j&(M-1)]*(1-f)+b[(j+1)&(M-1)]*f:0; lp+=(o-lp)*(1-damp); b[i&(M-1)]=x[i]+fb*lp; y[i]=x[i]*(1-mix)+o*mix; }
  free(b);
}
// many decaying partials, each with its own start, pitch, pitch fall, decay, level and pan
void modes(int K,const double*st,const double*f,const double*drop,const double*dec,const double*amp,const double*pan,int n,double*L,double*R){
  for(int k=0;k<K;k++){ int s=(int)(st[k]*FS); double ph=0,e=amp[k],g=exp(-1/(dec[k]*FS)),fr=f[k],gf=exp(-drop[k]/FS),l=cos((pan[k]+1)*M_PI/4),r=sin((pan[k]+1)*M_PI/4); int a=22;
    for(int i=s<0?0:s;i<n;i++){ double at=i-s<a?(double)(i-s)/a:1,v=sin(ph)*e*at; L[i]+=v*l; R[i]+=v*r; ph+=2*M_PI*fr/FS; fr*=gf; e*=g; if(e<1e-5)break; } }
}
// clicks through a band-pass: grit, gravel, sparks
void grit(int K,const double*st,const double*f,const double*q,const double*dec,const double*amp,const double*pan,unsigned seed,int n,double*L,double*R){
  srand(seed);
  for(int k=0;k<K;k++){ int s=(int)(st[k]*FS); double g=tan(M_PI*fmin(f[k],19000)/FS),kk=1/q[k],a1=1/(1+g*(g+kk)),a2=g*a1,a=0,b=0,e=amp[k],de=exp(-1/(dec[k]*FS)),l=cos((pan[k]+1)*M_PI/4),r=sin((pan[k]+1)*M_PI/4);
    for(int i=s;i<n;i++){ double x=(rand()/(double)RAND_MAX*2-1)*e,v3=x-b,v1=a1*a+a2*v3,v2=b+a2*a+g*a2*v3; a=2*v1-a; b=2*v2-b; double v=kk*v1; L[i]+=v*l; R[i]+=v*r; e*=de; if(e<amp[k]*1e-3)break; } }
}
// look-ahead limiter on a stereo pair
void limit(double*L,double*R,int n,double ceil,double rel){
  int W=88; double g=1,rr=1-exp(-1/(rel*FS)); double*need=malloc(n*sizeof(double)); for(int i=0;i<n;i++){ double p=fmax(fabs(L[i]),fabs(R[i])); need[i]=p>ceil?ceil/p:1; }
  double*m=malloc(n*sizeof(double)); for(int i=0;i<n;i++){ double v=1; for(int j=i;j<i+W&&j<n;j++) if(need[j]<v)v=need[j]; m[i]=v; }
  for(int i=0;i<n;i++){ if(m[i]<g) g+= (m[i]-g)*.08; else g+=(m[i]-g)*rr; double h=fmin(g,need[i]); L[i]*=h; R[i]*=h; }
  free(need); free(m);
}
