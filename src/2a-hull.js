/* ==========================================================================
   THE SHIP AND ITS WINGMEN
   Hard-surface models, built from code: armour plates over a dark metal frame,
   with pipes, vents and machinery showing in the gaps between them. Bare metal
   is brushed, so everything it mirrors is drawn out into streaks. How much of
   the sky each corner can see is measured once, at the start.
   ========================================================================== */

/* what things are made of: colour, metal or not, roughness, how strongly it's brushed */
const FINISH = {
  armour: [[.76, .74, .69], 0, .50, 0], slate: [[.44, .46, .47], 0, .52, 0], coal: [[.115, .125, .135], 0, .58, 0], amber: [[.90, .56, .10], 0, .48, 0], rust: [[.52, .17, .09], 0, .48, 0],
  titan: [[.78, .75, .70], 1, .30, .85], steel: [[.74, .76, .78], 1, .25, .8], gun: [[.40, .42, .445], 1, .38, .6], burnt: [[.77, .73, .67], 1, .32, .85], glass: [[.03, .045, .05], 0, .05, 0], lamp: [[1, 1, 1], 0, .5, 0]
};

/* ----- the surface: a full set of maps for physically based shading, painted once -----
   hullA: how it slopes (red, green), how rough it is (blue), how deep in a corner or groove (alpha).
   hullB: where the paint has gone (red), grime and streaks (green), how one panel's tone differs from the next (blue), and pores and fine dust (alpha).
   The plating is cut up at random: big panels into smaller ones, some with a hatch in them, louvres, a honeycomb grille or a rib. Air never touches this ship, but exhaust and coolant run back along it, so stains trail towards +v */
const HULLMAP = `
  float h1(float k){ return h3(vec3(k,k*.37+1.,4.)); }
  float box_(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  /* everything about one spot. m: roughness, depth, bare metal, grime. x: tone, pores */
  float hull(vec2 u, bool all, out vec4 m, out vec2 x){
    vec2 lo=vec2(0.), hi=vec2(1.); float k=1.;
    for(int i=0;i<9;i++){ vec2 s=hi-lo; if(i>4&&h1(k*3.1)<.26) break; if(min(s.x,s.y)<.045) break; float t=mix(.28,.72,floor(h1(k*1.7+3.)*6.)/5.); if(s.x*mix(.6,1.5,h1(k*2.3))>s.y){ float c=lo.x+s.x*t; if(u.x<c){ hi.x=c; k=k*2.; } else { lo.x=c; k=k*2.+1.; } } else { float c=lo.y+s.y*t; if(u.y<c){ hi.y=c; k=k*2.; } else { lo.y=c; k=k*2.+1.; } } k=mod(k,8191.); }
    vec2 size=hi-lo, c=(lo+hi)*.5, p=u-c, h=size*.5; float id=h1(k*5.3+1.), kind=h1(k*9.1+2.), small=min(size.x,size.y), cut=small*.10*step(.55,h1(k*7.7)), d=-box_(p,h,cut); if(cut>0.) d=min(d,(h.x+h.y-cut*1.6-abs(p.x)-abs(p.y))*.7071);
    float seam=smoothstep(.0006,.0042,d), lip=smoothstep(.0042,.0095,d), z=(id-.5)*.010-(1.-seam)*.030-(1.-lip)*.005, deep=(1.-seam)*.9, rough=.0, edge=1.-smoothstep(.0,.014,d);
    vec2 q=abs(p); /* screws along the rim */ vec2 rim_=h-.0155, near_=rim_.x-q.x<rim_.y-q.y?vec2(rim_.x-q.x,p.y):vec2(rim_.y-q.y,p.x); float gap=small>.13?.042:.030, r=length(vec2(near_.x,mod(near_.y+gap*.5,gap)-gap*.5)), screw=small>.07&&h1(k*4.3)>.35?smoothstep(.0052,.0038,r):0.; z+=screw*.006*(1.-.8*smoothstep(.0016,.0004,abs(r-.0022))); deep=max(deep,smoothstep(.0085,.005,r)*(1.-screw)*.5*step(.07,small));
    if(kind>.86&&small>.09){ float v=(size.x>size.y?p.x:p.y)/.0125, on=smoothstep(.022,.026,d), f=fract(v); z-=on*(.012*smoothstep(0.,.75,f)*(1.-smoothstep(.88,1.,f))); deep=max(deep,on*smoothstep(.15,.8,f)*.85); }
    else if(kind>.74&&small>.10){ vec2 g=p/.0105; g.x*=1.1547; g.y+=mod(floor(g.x),2.)*.5; g=abs(mod(g,1.)-.5); float hex=abs(max(g.x*1.5+g.y,g.y*2.)-1.), on=smoothstep(.020,.024,d); hex=smoothstep(.12,.30,hex); z-=on*hex*.014; deep=max(deep,on*hex*.95); }
    else if(kind>.52&&small>.10){ float b=box_(p,h*.55,small*.09), e=smoothstep(.0,.0035,abs(b)); z-=(1.-e)*.018; z+=smoothstep(.003,-.003,b)*.005; deep=max(deep,(1.-e)*.8); rough-=.10*step(b,0.); vec2 o=abs(p)-h*.55+small*.13; float s4=smoothstep(.0062,.0046,length(o)); z+=s4*.005; }
    else if(kind>.38){ float b=min(q.x,q.y)-.006, a=smoothstep(.0035,-.001,b)*smoothstep(.018,.024,d); z+=a*.011; }
    float grit=fb(u,64.,60.), blot=fb(u,6.,20.), smear=np(vec2(u.x,u.y*.08),150.,5.)*.6+np(vec2(u.x*2.,u.y*.1),170.,8.)*.4, back=u.y-lo.y;
    x=vec2(id,grit); m=vec4(0.); if(!all) return z+(blot-.5)*.006;
    float run=smoothstep(.42,.80,smear)*exp(-back*9.)*(.25+.75*h1(k*6.1))+smoothstep(.50,.85,np(vec2(u.x,u.y*.04),220.,9.))*exp(-back*3.)*.45, grime=clamp(run*.95+deep*.55+(1.-smoothstep(.0,.05,d))*.22*smoothstep(.35,.65,blot)+smoothstep(.52,.80,blot)*.30,0.,1.);
    float line_=np(vec2(u.x,u.y*.05+.31),128.,70.)*np(vec2(u.x*.5,u.y),12.,71.), cross_=np(vec2(u.x*.05+.17,u.y),128.,72.)*np(vec2(u.x,u.y*.5),12.,73.), scratch=smoothstep(.66,.80,max(line_,cross_));
    float chip=smoothstep(.60,.64,grit*.55+blot*.26+edge*.17*smoothstep(.40,.62,fb(u,9.,33.))+screw*.05); m=vec4(clamp(.38+(id-.5)*.30+(blot-.5)*.34+(grit-.5)*.12+grime*.24+rough-scratch*.10,.05,1.),clamp(deep,0.,1.),clamp(chip+scratch*.45,0.,1.),grime); return z+(blot-.5)*.006-chip*.004-scratch*.0015; }`;
const hullA = bake(1024, 1024, HULLMAP + `void main(){ const float e=1./1024.; vec4 m,n; vec2 x; float a=hull(vUv+vec2(e,0.),false,n,x), b=hull(vUv-vec2(e,0.),false,n,x), c=hull(vUv+vec2(0.,e),false,n,x), d=hull(vUv-vec2(0.,e),false,n,x); hull(vUv,true,m,x); gl_FragColor=vec4(clamp(vec2(a-b,c-d)*26.*.5+.5,0.,1.),m.x,1.-m.y); }`, THREE.RepeatWrapping, { ...finer, anisotropy: 4 });
const hullB = bake(1024, 1024, HULLMAP + `void main(){ vec4 m; vec2 x; hull(vUv,true,m,x); gl_FragColor=vec4(m.z,m.w,x); }`, THREE.RepeatWrapping, { ...finer, anisotropy: 4 });

/* ----- how it's lit. The same light as everything else, with three extras: reflections stretched across the brushing,
   edges worn to bare metal, and light that only gets where the bake says it can ----- */
const HULL_V = `
  attribute vec4 aTint,aMat,aWay,aSky; uniform float uFlash; uniform vec3 lamp; flat varying vec3 vX,vY,vZ; varying vec3 vC,vE,vO,vP,vA; varying vec4 vM,vK; varying vec2 vT,vS; // vP: normal, vA: brushing, both as the model has them. vS: can the key light and the sun get here? vK: distance, glow, flash, open sky
  #ifdef USE_INSTANCING
  attribute float iFlash;
  #endif
  void main(){
    mat4 m=modelMatrix; float f=uFlash;
    #ifdef USE_INSTANCING
    m=modelMatrix*instanceMatrix; f=iFlash;
    #endif
    vX=normalize(m[0].xyz); vY=normalize(m[1].xyz); vZ=normalize(m[2].xyz); vC=aTint.rgb; vM=aMat;
    #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
    #endif
    vO=position; vP=normal; vA=aWay.xyz; vT=uv;
    vec3 b=mat3(vX,vY,vZ)*aSky.xyz; float c=sqrt(max(1.-aSky.w,0.)); vS=smoothstep(vec2(c-.42),vec2(c+.12),vec2(dot(b,lamp),dot(b,sun)));
    vec4 w=m*vec4(position,1.); vE=cameraPosition-w.xyz; vec4 v=course(viewMatrix*w); vK=vec4(-v.z,aTint.a*4.,f,aSky.w); gl_Position=projectionMatrix*v; }`;
const HULL_F = `
  #ifdef GHOST
  uniform float uSolid;
  #define DONE(c) vec4((c)*uSolid,uSolid)
  #else
  #define DONE(c) vec4(c,uHeld>0.?-8.-d*.01:nearness(d))
  #endif
  flat varying vec3 vX,vY,vZ; varying vec3 vC,vE,vO,vP,vA; varying vec4 vM,vK; varying vec2 vT,vS; uniform vec3 fill,rim,lamp,zenith,mid,iceA,iceB; uniform vec2 uFog; uniform vec4 uNova; uniform sampler2D uMap,uWear,uGrain,uTags,uMirror; uniform float uIron,uPush,uTile,uHeld;
  /* what a surface sees when it looks along d: the sky's picture, from a blurrier copy the rougher it is */
  vec3 around(vec3 d, float r){ return textureLod(uMirror,vec2(atan(d.x,-d.z)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),r*5.2).rgb; }
  /* one light's shine on brushed metal: the highlight is wide across the scratches (s) and narrow along them (t) */
  float gleam(vec3 n, vec3 e, vec3 l, vec3 s, vec3 t, vec2 a, float r){ vec3 h=normalize(l+e); float hs=dot(s,h)/a.x, ht=dot(t,h)/a.y, hn=max(dot(n,h),0.), q=hs*hs+ht*ht+hn*hn, lh=max(dot(l,h),0.); return min(1./(max(.1,lh*lh)*(r+.5)*a.x*a.y*q*q*4.),14.); }
  void main(){
    mat3 M=mat3(vX,vY,vZ); vec3 o=normalize(vP), e=normalize(vE), b=vC, p=cameraPosition-vE; float metal=vM.x, rough=vM.y, brush=vM.z, soot=vM.w, d=vK.x, g=vK.y, open_=vK.w, close=1.-smoothstep(24.,60.,d*min(uTile*1.39,1.));
    if(g>.63){ // a lamp is only bright: none of what follows would show on it
      g=mix(min(g,.8),g,smoothstep(2.,9.,d)); vec3 hot=mix(b,vec3(.62,1.,.97)*max(b.r,max(b.g,b.b)),soot*uPush*.85), c=mix(hot*g*(1.+soot*uPush*.9),vec3(1.15,1.1,1.),vK.z); float fog=smoothstep(uFog.x,uFog.y,d); c=mix(c,haze*.62+sunCol*pow(max(dot(-e,sun),0.),24.)*.3,fog*.35);
      vec3 far_=uNova.xyz-p; c=mix(c,vec3(.020,.026,.045)+vec3(.58,.78,1.)*pow(1.-max(dot(normalize(mat3(vX,vY,vZ)*o),e),.03),3.)*(.35+max(dot(normalize(mat3(vX,vY,vZ)*o),normalize(far_)),0.)),uFlare*(1.-.55*fog)); gl_FragColor=DONE(c); return; }
    if(vT.x>-.5){ vec4 t=texture2D(uTags,vT); b=mix(b,t.rgb,t.a*.92); } // stencils
    /* where a surface turns sharply there's an edge, and edges are where paint wears off first */
    vec3 nx=dFdx(vP), ny=dFdy(vP), px=dFdx(vO), py=dFdy(vO); float lip=smoothstep(45.,120.,sqrt((dot(nx,nx)+dot(ny,ny))/(dot(px,px)+dot(py,py)+1e-10)));
    /* the maps, laid on from whichever side it faces most, always with the flight along v. Then the brushing */
    vec3 w=abs(o); vec4 q,r4; vec3 slope; vec2 uv,ux,uy; int side_=w.y>=w.x&&w.y>=w.z?0:w.x>=w.z?1:2; if(side_==0){ uv=vO.xz*uTile+.31; ux=px.xz; uy=py.xz; } else if(side_==1){ uv=vO.yz*uTile; ux=px.yz; uy=py.yz; } else { uv=vO.xy*uTile+.63; ux=px.xy; uy=py.xy; }
    q=textureGrad(uMap,uv,ux*uTile,uy*uTile); r4=textureGrad(uWear,uv,ux*uTile,uy*uTile); slope=side_==0?vec3(q.r-.5,0.,q.g-.5):side_==1?vec3(0.,q.r-.5,q.g-.5):vec3(q.rg-.5,0.);
    float bare=metal, paint=1.-metal; slope*=1.9*close*(1.-bare*.6); vec3 t=vA-o*dot(vA,o); t=dot(t,t)>1e-4?normalize(t):vec3(1.,0.,0.); vec3 k=cross(o,t);
    vec2 st=vec2(dot(vO,t)*.45,dot(vO,k)*6.); float hair=(texture2D(uGrain,st).r*.55+texture2D(uGrain,st*vec2(2.1,3.7)+.37).r*.45-.47)*brush*close;
    vec3 n=normalize(M*(o-(slope-o*dot(slope,o))+k*hair*.45)), T=normalize(M*t), S=normalize(M*k);
    float groove=(1.-q.a)*close*(1.-bare*.55), grime=r4.g*close*(1.-bare*.35), chip=clamp(smoothstep(.25,.75,r4.r)*close*1.05+lip*.9,0.,1.)*paint*step(g,.05)*(1.-soot*.5), coat=paint*smoothstep(.565,.515,vM.y)*(1.-soot); // coat: a clear varnish over the paint, which the matt parts don't have
    b*=1.+(r4.b-.5)*.30*close; b*=(1.+hair*.5)*(1.+lip*metal*.55); b=mix(b,b*vec3(.42,.38,.35),grime*.50*(1.-.6*soot)); b=mix(b,mix(vec3(.30,.15,.09),vec3(.62,.62,.61),smoothstep(.30,.62,r4.r+lip)),chip*.86); // a rim of primer shows where the paint has chipped down to the metal
    rough=clamp(rough+(q.b-.40)*.62*close*(1.-bare*.45)+hair*.22-lip*.10,.05,1.); metal=mix(metal,1.,chip*smoothstep(.45,.75,r4.r+lip)); rough=mix(rough,.36,chip*.7);
    b*=1.-soot*.80; rough=clamp(rough+soot*.30+smoothstep(50.,200.,d)*.25,.05,1.); metal*=1.-soot*.45; float bend=min((dot(nx,nx)+dot(ny,ny))*.6,.25); rough=sqrt(sqrt(rough*rough*rough*rough+bend)); // an edge that turns within a dot or two shines softly, or it would glitter as it moves
    float ao=open_*(1.-.72*groove), nv=max(dot(n,e),.03), a=max(rough*rough,.004); vec2 al=max(a*vec2(1.+2.4*brush,1.-.72*brush),.004); coat*=(1.-chip)*(1.-grime*.7)*(1.-groove);
    vec3 A=lin(b)*(1.-metal), F0=mix(vec3(.045),lin(b),metal), sunC=lin(sunCol); float kl=dot(n,lamp), sl=dot(n,sun), kd=clamp((kl+.18)/1.18,0.,1.)*vS.x, sd=clamp((sl+.12)/1.12,0.,1.)*vS.y;
    vec3 sky_=around(n,1.)*1.6; vec3 c=A*(uKeyL*kd*1.12+sunC*sd*.7+(sky_+uSkyL*.45*(.75+.25*n.y)+uUpL*.6*(.5-.5*n.y))*ao)+lin(fill)*ao*(1.-metal*.6)*.8+(A+F0*metal*rough)*vec3(.92,.97,1.)*.33*nv*ao; // the last of these is a soft light from behind the camera: your own ships have to stand out in every sky
    c+=F0*(uKeyL*gleam(n,e,lamp,S,T,al,rough)*max(kl,0.)*vS.x+sunC*gleam(n,e,sun,S,T,al,rough)*max(sl,0.)*1.6*vS.y);
    /* the sky in it, smeared across the brushing */
    vec4 kk=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float f4=min(kk.x*kk.x,exp2(-9.28*nv))*kk.x+kk.y; vec2 ab=vec2(-1.04,1.04)*f4+kk.zw; vec3 seen;
    if(brush>.05){ vec3 B=normalize(mix(n,normalize(e-T*dot(e,T)),brush*.42)); float q3=brush*.24; seen=(around(reflect(-e,normalize(B+S*q3)),rough)+around(reflect(-e,normalize(B-S*q3)),rough))*.5; } else seen=around(reflect(-e,n),rough);
    float shut=clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.), Ess=ab.x+ab.y; c+=seen*(F0*ab.x+ab.y)*(1.+F0*(1./max(Ess,.35)-1.))*shut;
    c+=F0*metal*ao*rough*(uSkyL*(.75+.25*n.y)+uUpL*(.5-.5*n.y)+uKeyL*.22)*.9; // rough metal gathers light from everywhere
    if(coat>.02){ // the varnish: smooth, so it mirrors the sky sharply, most of all at a glancing angle
      vec3 nc=normalize(mix(M*o,n,.35)); float vc=max(dot(nc,e),.02), f=(.04+.96*pow(1.-vc,5.))*coat, rc=.10+.22*r4.a*close; vec3 h=normalize(lamp+e), h2=normalize(sun+e); float a4=max(rc*rc*rc*rc,.0012)+bend*.5, u1=max(dot(nc,h),0.), u2=max(dot(nc,h2),0.), d1=u1*u1*(a4-1.)+1., d2=u2*u2*(a4-1.)+1.;
      c=c*(1.-f)+around(reflect(-e,nc),rc)*f*shut+(uKeyL*min(a4/(d1*d1),30.)*max(dot(nc,lamp),0.)*vS.x+sunC*min(a4/(d2*d2),30.)*max(dot(nc,sun),0.)*vS.y)*f*.55; }
    c+=lin(rim)*pow(1.-nv,3.)*(.35+.65*max(n.y,0.))*(1.-metal*.5)*ao;
    for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,p,pw); float nl=dot(n,l); vec3 h=normalize(l+e); float hs=dot(S,h)/(al.x+.05), hn=max(dot(n,h),0.); c+=uShine[i]*pw*(A*max(nl*.8+.2,0.)+F0*max(nl,0.)*.55/(rough+.12)*exp2(-(hs*hs*.5+(1.-hn)*9./(rough*rough+.05))))*mix(open_,1.,.4); } // a cheaper shine for these
    vec3 to=uNova.xyz-p; float gap=length(to); c+=(A+F0*.5)*uBlast*uNova.w*uNova.w*(.2+.8*max(dot(n,to/gap),0.))*1150./((gap+16.)*(gap+16.)); // lit by the blast
    c=sqrt(max(c,0.));
    if(uIron>0.){ // invincible: chrome runs from the nose to the tail, and mirrors the sky with a slow drift of colour
      float front=uIron*8.-4.6-p.z, on=smoothstep(0.,.6,front), edge=pow(1.-nv,2.5); vec3 R=reflect(-e,n), m=sqrt(around(R,.02)); float grey=dot(m,vec3(.3,.5,.2)); m=mix(vec3(grey),m,.55)*vec3(1.04,1.,.93); m=smoothstep(.12,1.05,m)*.98*(.35+.65*open_)+edge*.24+(.03+.12*edge)*cos(6.2832*(dot(n,vec3(.35,.6,.2))*1.3+uTime*.3+vec3(0.,.33,.67)))+sunCol*(pow(max(dot(R,lamp),0.),40.)*.9+pow(max(dot(R,sun),0.),90.)*1.4);
      c=mix(c,m,on*.95*step(g,.05))+vec3(1.,.93,.75)*1.4*exp(-front*front*9.)*step(uIron,.995); }
    if(g>0.){ vec3 hot=mix(b,vec3(.62,1.,.97)*max(b.r,max(b.g,b.b)),soot*uPush*.85); c=mix(c,hot*g*(1.+soot*uPush*.9),min(g*1.6,1.)); } // lamps, and the engines' insides (those have soot): far brighter than white, and bluer when you push them
    c=mix(c,vec3(1.15,1.1,1.),vK.z);
    c=mix(c,haze*.62+sunCol*pow(max(dot(-e,sun),0.),24.)*.3,smoothstep(uFog.x,uFog.y,d)*(1.-.65*min(g,1.))); // lamps shine through it
    c=mix(c,vec3(.020,.026,.045)+vec3(.58,.78,1.)*pow(1.-nv,3.)*(.35+max(dot(n,to/gap),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,d)));
    gl_FragColor=DONE(c); }`; // below 0: it stays sharp while the world rushes by

/* uHeld: 0 for what stands still out there while you fly past, so that it blurs like the ice does. uFlash whites it out when hit, uIron is the chrome of invincibility, uPush is how hard the engines work */
const metalwork = (more = {}, rest) => shader(HULL_V, HULL_F, { uMirror: { value: mirror.texture }, uMap: { value: hullA }, uWear: { value: hullB }, uGrain: { value: grainTex }, uTags: { value: tagTex }, uTile: { value: .72 }, uFlash: { value: 0 }, uIron: { value: 0 }, uPush: { value: 0 }, uHeld: { value: 1 }, uFog: { value: new THREE.Vector2(110, 345) }, ...more }, rest);

/* the stencils: one small sheet of them, drawn once */
const TAGS = { 7: [0, 0, 160, 128], step: [160, 0, 176, 40], danger: [336, 0, 176, 40], rescue: [160, 40, 176, 40], jet: [336, 40, 176, 40], ring: [0, 128, 128, 128], warn: [160, 80, 48, 48], data: [208, 80, 128, 48], hatch: [128, 128, 384, 32], bars: [336, 80, 176, 48] };
const tagSheet = document.createElement('canvas'); tagSheet.width = 512; tagSheet.height = 256; const tagTex = new THREE.CanvasTexture(tagSheet); tagTex.flipY = false; tagTex.anisotropy = 4;
const paintTags = () => {
  const c = tagSheet.getContext('2d'), ink = '#1d2224', type = (t, k, size, col = ink) => { const [x, y, w, h] = TAGS[k]; c.fillStyle = col; c.font = `${size}px "Saira Stencil One", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x + w / 2, y + h * .54); }; c.clearRect(0, 0, 512, 256);
  type('07', 7, 128); type('NO STEP', 'step', 32); type('DANGER', 'danger', 32, '#a8341c'); type('RESCUE', 'rescue', 32, '#a8341c'); type('JET BLAST', 'jet', 30, '#a8341c');
  c.lineWidth = 9; c.strokeStyle = ink; c.beginPath(); c.arc(64, 192, 27, 0, TAU); c.fill(); c.beginPath(); c.ellipse(64, 192, 56, 15, -.4, 0, TAU); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#d8d4c8'; c.beginPath(); c.ellipse(64, 192, 47, 9.5, -.4, .1, Math.PI - .1); c.stroke(); // a planet and its ring
  c.fillStyle = '#c8861a'; c.beginPath(); c.moveTo(184, 84); c.lineTo(205, 122); c.lineTo(163, 122); c.fill(); c.fillStyle = ink; c.fillRect(182, 97, 4, 13); c.fillRect(182, 113, 4, 4);
  for (let i = 0; i < 4; i++) { c.fillRect(212, 86 + i * 10, 46 + (i * 37) % 52, 4); c.fillRect(306, 86 + i * 10, 20, 4); } for (let i = 0; i < 9; i++) c.fillRect(342 + i * 18, 88, i % 3 ? 5 : 10, 32);
  c.save(); c.beginPath(); c.rect(128, 128, 384, 32); c.clip(); c.fillStyle = '#c8861a'; c.fillRect(128, 128, 384, 32); c.fillStyle = ink; for (let x = 90; x < 520; x += 44) { c.beginPath(); c.moveTo(x, 162); c.lineTo(x + 34, 126); c.lineTo(x + 56, 126); c.lineTo(x + 22, 162); c.fill(); } c.restore(); tagTex.needsUpdate = true;
};
paintTags(); document.fonts?.load('40px "Saira Stencil One"').then(paintTags, () => {});

/* ----- modelling tools. A shape is a flat list of triangle corners that face outwards: x y z, x y z, x y z, ... ----- */
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], to = (a, b, d) => plus(a, unit(minus(b, a)), d); // to: from a towards b, by d
const quad = (o, a, b, c, d) => { o.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]); }; // corners run anticlockwise, seen from outside
const raw = g => (g.index ? g.toNonIndexed() : g).attributes.position.array, lift_ = (x, y, z) => (u, v, h) => [x + u, y + h, z + v]; // lift_: flat on its back at that spot
const handed = (place, u, v, h) => { const p = place(u, v, h), way = cross(minus(place(u + .01, v, h), p), minus(place(u, v + .01, h), p)), up = minus(place(u, v, h + .01), p); return way[0] * up[0] + way[1] * up[1] + way[2] * up[2]; }; // below 0 if that place is a mirror image
/* a plate with bevelled edges: an outline on the flat (u, v), from height lo up to hi, put in place by a function of u, v and height */
function slab(outline, lo, hi, bevel, place = lift_(0, 0, 0), closed = false) {
  const n = outline.length, o = []; let area = 0; outline.forEach((p, i) => { const q = outline[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }); const pts = area < 0 ? outline.slice().reverse() : outline;
  const inner = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ax = (a[1] - p[1]) / la, ay = (p[0] - a[0]) / la, bx = (p[1] - b[1]) / lb, by = (b[0] - p[0]) / lb, k = bevel / Math.max(.3, 1 + ax * bx + ay * by); return [p[0] + (ax + bx) * k, p[1] + (ay + by) * k]; });
  const top = inner.map(p => place(p[0], p[1], hi)), rim = pts.map(p => place(p[0], p[1], hi - bevel)), foot = pts.map(p => place(p[0], p[1], lo)), faces = n === 4 ? [[0, 1, 2], [0, 2, 3]] : THREE.ShapeUtils.triangulateShape(inner.map(p => new THREE.Vector2(...p)), []);
  const far = (i, j) => Math.hypot(...minus(top[i], top[j])), nu = n === 4 ? Math.min(4, Math.ceil(Math.max(far(0, 1), far(3, 2)) / .3)) : 1, nv = n === 4 ? Math.min(4, Math.ceil(Math.max(far(1, 2), far(0, 3)) / .3)) : 1; // big faces get a few corners of their own in the middle, or the shade along their edges would cover them whole
  if (nu * nv > 1) { const at = (i, j) => { const u = i / nu, v = j / nv, q = [0, 1].map(k => lerp(lerp(inner[0][k], inner[1][k], u), lerp(inner[3][k], inner[2][k], u), v)); return place(q[0], q[1], hi); }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) quad(o, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
  for (const [a, b, c] of faces) { if (nu * nv === 1) o.push(...top[a], ...top[b], ...top[c]); if (closed) o.push(...foot[a], ...foot[c], ...foot[b]); }
  pts.forEach((_, i) => { const j = (i + 1) % n; if (bevel) quad(o, rim[i], rim[j], top[j], top[i]); quad(o, foot[i], foot[j], rim[j], rim[i]); });
  if (handed(place, pts[0][0], pts[0][1], lo) < 0) for (let i = 0; i < o.length; i += 9) for (let k = 3; k < 6; k++) { const q = o[i + k]; o[i + k] = o[i + k + 3]; o[i + k + 3] = q; } // that place is a mirror image
  return o;
}
const brick = (x, y, z, w, h, d, bevel = .01) => slab([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], -h / 2, h / 2, bevel, lift_(x, y, z), true);
/* a surface through cross-sections [z, [x, y], [x, y], ...] whose points go round clockwise, seen from behind. at(z, k): k edges on from the first point. Smooth from nose to tail, creased at every edge */
function skin(sections, closed = false) {
  const last = sections.length - 1, n = sections[0].length - 1;
  return (z, k) => {
    let i = 0; while (i < last - 1 && z > sections[i + 1][0]) i++;
    const A = sections[Math.max(0, i - 1)], B = sections[i], C = sections[i + 1], D = sections[Math.min(last, i + 2)], d = C[0] - B[0], t = clamp((z - B[0]) / d, 0, 1), u = t * t * (3 - 2 * t), m = t * (t - 1) * (t - 1) * d / (C[0] - A[0]), q = t * t * (t - 1) * d / (D[0] - B[0]);
    if (closed) k = (k % n + n) % n; const j = Math.min(Math.floor(k), closed ? n - 1 : n - 2), f = k - j, a = j + 1, b = (j + 1) % n + 1, one = (e, w) => B[e][w] + (C[e][w] - B[e][w]) * u + (C[e][w] - A[e][w]) * m + (D[e][w] - B[e][w]) * q;
    return [lerp(one(a, 0), one(b, 0), f), lerp(one(a, 1), one(b, 1), f), z];
  };
}
const grid = (at, as, ks) => { const P = as.map(a => ks.map(k => at(a, k))), n = as.length - 1, m = ks.length - 1; return [P, P.map((r, i) => r.map((_, j) => unit(cross(minus(P[Math.min(i + 1, n)][j], P[Math.max(i - 1, 0)][j]), minus(r[Math.min(j + 1, m)], r[Math.max(j - 1, 0)])))))]; }, raise = (P, N, h) => P.map((r, i) => r.map((p, j) => plus(p, N[i][j], h)));
const cover = (o, P) => { for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[0].length - 1; j++) quad(o, P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]); return o; };
const wrap = (at, as, ks, h = 0) => { const [P, N] = grid(at, as, ks), o = cover([], raise(P, N, h)); o.under = 1; return o; }, steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/* an armour plate that follows such a surface from a0 to a1, across the edges ks, standing `high` off it. An end can be slanted: [where it is at the first edge, where at the last] */
function plate(at, a0, a1, ks, high, { na = 3, gap = .007, bevel = .011, sink = .03 } = {}) {
  const A = [].concat(a0), B = [].concat(a1), m = ks.length - 1, at2 = (f, k) => { const w = (k - ks[0]) / (ks[m] - ks[0]); return at(lerp(lerp(A[0], A[A.length - 1], w), lerp(B[0], B[B.length - 1], w), f), k); }, [P, N] = grid(at2, steps(0, 1, na), ks);
  const inset = d => { const Q = P.map((r, i) => i === 0 ? r.map((p, j) => to(p, P[1][j], d)) : i === na ? r.map((p, j) => to(p, P[na - 1][j], d)) : r); return Q.map(r => r.map((p, j) => j === 0 ? to(p, r[1], d) : j === m ? to(p, r[m - 1], d) : p)); };
  const I = inset(gap), top = raise(inset(gap + bevel), N, high), rim = raise(I, N, high - bevel), foot = raise(I, N, -sink), o = cover([], top);
  for (const [out, inn] of [[rim, top], [foot, rim]]) { for (let i = 0; i < na; i++) { quad(o, out[i][0], out[i + 1][0], inn[i + 1][0], inn[i][0]); quad(o, inn[i][m], inn[i + 1][m], out[i + 1][m], out[i][m]); } for (let j = 0; j < m; j++) { quad(o, out[0][j], inn[0][j], inn[0][j + 1], out[0][j + 1]); quad(o, inn[na][j], out[na][j], out[na][j + 1], inn[na][j + 1]); } }
  return o;
}
/* a turned part: [radius, z] all along its outline, from the front round the outside to the back, and on into any hollow. Its axis runs along z unless `place` says otherwise */
const lathe = (profile, n, place = (x, y, z) => [x, y, z], from = 0, till = TAU) => cover([], profile.map(([r, z]) => Array.from({ length: n + 1 }, (_, j) => { const a = from + (till - from) * j / n; return place(Math.cos(a) * r, -Math.sin(a) * r, z); }))), off = (x, y, z = 0) => (a, b, c) => [a + x, b + y, c + z];
/* a pipe through some points, bent round the corners */
function pipe(path, r, n = 6, bend = .05) {
  const line = []; path.forEach((p, i) => { const a = path[i - 1], b = path[i + 1]; if (!a || !b) return line.push(p); const d = Math.min(bend, Math.hypot(...minus(p, a)) * .45, Math.hypot(...minus(b, p)) * .45), s = to(p, a, d), e = to(p, b, d); for (const t of [0, .5, 1]) line.push(plus(plus(plus([0, 0, 0], s, (1 - t) * (1 - t)), p, 2 * t * (1 - t)), e, t * t)); });
  let up = null; return cover([], line.map((p, i) => { const d = unit(minus(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)])); if (!up) up = Math.abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; const side = unit(cross(d, up)); up = cross(side, d); return Array.from({ length: n + 1 }, (_, j) => { const a = j / n * TAU; return plus(plus(p, side, Math.cos(a) * r), up, Math.sin(a) * r); }); }));
}
/* where a facet of such a surface is flat enough to build on: u runs along z, v across it from edge k0 */
const facet = (at, k0, k1, z) => { const w = Math.hypot(...minus(at(z, k1), at(z, k0))), f = (u, v, h) => { const k = k0 + (k1 - k0) * v / w, p = at(u, k), n = unit(cross(minus(at(u + .02, k), at(u - .02, k)), minus(at(u, k1), at(u, k0)))); return plus(p, n, h); }; f.w = w; return f; };

/* corners in the same place share one shading direction wherever their faces meet at a shallow angle. Big faces have most say in it, so they stay flat and the light rolls round the bevels */
function knit(s, crease) {
  const n = s.length / 3, C = new Float32Array(n), at = new Map, P = [], N = [], I = [], F = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i += 9) { const c = cross([s[i + 3] - s[i], s[i + 4] - s[i + 1], s[i + 5] - s[i + 2]], [s[i + 6] - s[i], s[i + 7] - s[i + 1], s[i + 8] - s[i + 2]]); F[i] = c[0]; F[i + 1] = c[1]; F[i + 2] = c[2]; C[i / 3] = Math.hypot(...c); }
  for (let c = 0; c < n; c++) { if (C[c - c % 3] < 1e-9) continue; const i = c * 3, key = ((Math.round(s[i] * 4e3) + 4e4) * 8e4 + Math.round(s[i + 1] * 4e3) + 4e4) * 8e4 + Math.round(s[i + 2] * 4e3) + 4e4, l = at.get(key); if (l) l.push(c); else at.set(key, [c]); }
  const spot = new Uint32Array(n);
  for (const list of at.values()) { const made = []; for (const c of list) { const f = (c - c % 3) * 3, l = C[c - c % 3]; let x = 0, y = 0, z = 0; for (const d of list) { const g = (d - d % 3) * 3; if (g === f || F[f] * F[g] + F[f + 1] * F[g + 1] + F[f + 2] * F[g + 2] > crease * l * C[d - d % 3]) { x += F[g]; y += F[g + 1]; z += F[g + 2]; } } const q = Math.hypot(x, y, z) || 1; x /= q; y /= q; z /= q; let v = -1; for (const m of made) if (N[m * 3] * x + N[m * 3 + 1] * y + N[m * 3 + 2] * z > .9995) v = m; if (v < 0) { v = P.length / 3; P.push(s[c * 3], s[c * 3 + 1], s[c * 3 + 2]); N.push(x, y, z); made.push(v); } spot[c] = v; } }
  for (let c = 0; c < n; c++) if (C[c - c % 3] >= 1e-9) I.push(spot[c]); return { P, N, I };
}
/* collects shapes and what each is made of, then makes one mesh of them all */
class Forge {
  constructor() { this.parts = []; }
  /* tint: a colour instead of the finish's own. glow: 1 is white, 4 the brightest. soot: burnt, 0 to 1. way: which way it was brushed, a direction or [x, y] for round and round that point. hue(x, y, z): changes the colour from place to place */
  add(shape, finish, { tint, glow = 0, soot = 0, way = [0, 0, 1], crease = .45, hue } = {}) { this.parts.push({ shape, finish: FINISH[finish], tint, glow, soot, way, crease, hue, side: 1, shade: 1 + ((this.parts.length * 47) % 13 - 6) * .009 }); return this; }
  /* a stencil, on a patch of the same finish. It reads the right way round on whichever side of the ship it ends up */
  tag(name, place, u, v, w, finish, turn = 0) {
    const [x, y, a, b] = TAGS[name], h = w * b / a, c = Math.cos(turn), s = Math.sin(turn), at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => place(u + (i * w * c - j * h * s) / 2, v + (i * w * s + j * h * c) / 2, .0015)), o = [], right = handed(place, u, v, 0) > 0; quad(o, ...(right ? at : [at[0], at[3], at[2], at[1]])); this.add(o, finish);
    Object.assign(this.parts[this.parts.length - 1], { shade: 1, uv: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => [(x + (right ? 1 - i : i) * a) / 512, (y + j * b) / 256]), at }); return this; }
  both(f) { const n = this.parts.length; f(); for (const p of this.parts.slice(n)) this.parts.push({ ...p, side: -1 }); return this; } // and the same again on the other side
  done(x = 0, y = 0, z = 0) {
    this.parts.sort((a, b) => (a.shape.under || 0) - (b.shape.under || 0)); // whatever lies under the plates comes last, so most of it is never shaded
    let V = 0, T = 0; const made = this.parts.map(p => { const m = p.shape.made ||= knit(p.shape, p.crease); V += m.P.length / 3; T += m.I.length; return m; }), pos = new Float32Array(V * 3), nor = new Int16Array(V * 4), tint_ = new Uint8Array(V * 4), mat = new Uint8Array(V * 4), way = new Int8Array(V * 4), open = new Int8Array(V * 4), uv = new Float32Array(V * 2).fill(-1), index = new Uint32Array(T), col = new THREE.Color; let v = 0, t = 0;
    this.parts.forEach((p, k) => {
      const m = made[k], [base, metal, rough, brush] = p.finish, n = m.P.length / 3, sd = p.side, c = p.tint ? col.set(p.tint).toArray() : base;
      for (let i = 0; i < n; i++) {
        const X = m.P[i * 3], Y = m.P[i * 3 + 1], Z = m.P[i * 3 + 2], j = v + i, h = p.hue ? p.hue(X, Y, Z) : [1, 1, 1]; let w = p.way; if (w.length === 2) w = unit([w[1] - Y, X - w[0], 0]); else if (w.call) w = w(X, Y, Z);
        pos[j * 3] = X * sd - x; pos[j * 3 + 1] = Y - y; pos[j * 3 + 2] = Z - z; nor[j * 4] = m.N[i * 3] * 32767 * sd; nor[j * 4 + 1] = m.N[i * 3 + 1] * 32767; nor[j * 4 + 2] = m.N[i * 3 + 2] * 32767;
        for (let q = 0; q < 3; q++) tint_[j * 4 + q] = clamp(c[q] * p.shade * h[q], 0, 1) * 255; tint_[j * 4 + 3] = p.glow * 63.75; mat[j * 4] = metal * 255; mat[j * 4 + 1] = rough * 255; mat[j * 4 + 2] = brush * 255; mat[j * 4 + 3] = p.soot * 255; way[j * 4] = w[0] * 127 * sd; way[j * 4 + 1] = w[1] * 127; way[j * 4 + 2] = w[2] * 127;
        open[j * 4] = m.N[i * 3] * 127 * sd; open[j * 4 + 1] = m.N[i * 3 + 1] * 127; open[j * 4 + 2] = m.N[i * 3 + 2] * 127; open[j * 4 + 3] = 127; // until it's measured, everything sees the whole sky
        if (p.uv) { let near = 0, best = 9; p.at.forEach((a, q) => { const d = Math.abs(a[0] - X) + Math.abs(a[1] - Y) + Math.abs(a[2] - Z); if (d < best) { best = d; near = q; } }); uv[j * 2] = sd < 0 ? p.uv[near ^ 1][0] : p.uv[near][0]; uv[j * 2 + 1] = p.uv[near][1]; } // lettering still reads the right way round over there
      }
      for (let i = 0; i < m.I.length; i += 3) { index[t++] = v + m.I[i]; index[t++] = v + m.I[i + (sd < 0 ? 2 : 1)]; index[t++] = v + m.I[i + (sd < 0 ? 1 : 2)]; } v += n;
    });
    const g = new THREE.BufferGeometry(), set = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm)); set('position', pos, 3); set('normal', nor, 4, true); set('aTint', tint_, 4, true); set('aMat', mat, 4, true); set('aWay', way, 4, true); set('aSky', open, 4, true); set('uv', uv, 2); g.setIndex(new THREE.BufferAttribute(V < 65536 ? new Uint16Array(index) : index, 1)); return g;
  }
}
/* machinery for the gaps between plates: a rectangle w by d is split into smaller and smaller ones, and something stands in each: a box, a stepped box, a row of fins, a drum, a stub of pipe */
function gear(f, place, u, v, w, d, seed, { cell = .1, tall = .05 } = {}) {
  let s = seed * 7919 + 13; const r = () => (s = s * 16807 % 2147483647) / 2147483647, pick = (...a) => a[Math.floor(r() * a.length)], rect = (u, v, w, d) => [[u, v], [u + w, v], [u + w, v + d], [u, v + d]], flat = { crease: 2 };
  const split = (u, v, w, d) => {
    if (Math.max(w, d) > cell * (1.2 + r()) && Math.max(w, d) > cell * .9) { const k = .32 + r() * .36; if (w > d) { split(u, v, w * k, d); split(u + w * k, v, w * (1 - k), d); } else { split(u, v, w, d * k); split(u, v + d * k, w, d * (1 - k)); } return; }
    const g = .006 + r() * .006, h = tall * (.3 + r() * .7), kind = r(), a = u + g, b = v + g, W = w - 2 * g, D = d - 2 * g; if (W < .012 || D < .012 || kind < .08) return;
    const fin = pick('gun', 'gun', 'coal', 'steel', 'slate', 'titan');
    if (kind < .46) { { const big = Math.max(W, D) > .07; f.add(slab(rect(a, b, W, D), -.01, h, big ? .006 : 0, place), fin, big ? {} : flat); } if (r() > .5 && W > .03 && D > .03) f.add(slab(rect(a + W * .2, b + D * .2, W * .6, D * .6), h - .004, h + .012, 0, place), pick('steel', 'coal', 'gun', 'armour'), flat); }
    else if (kind < .68) { const long = W > D, n = Math.max(2, Math.min(7, Math.round((long ? W : D) / .019))), q = (long ? W : D) / n; f.add(slab(rect(a, b, W, D), -.01, h * .35, 0, place), 'coal', flat); for (let i = 0; i < n; i++) f.add(slab(long ? rect(a + q * (i + .2), b, q * .55, D) : rect(a, b + q * (i + .2), W, q * .55), 0, h * .8, 0, place), 'gun', flat); }
    else if (kind < .86) { const long = W > D, R = Math.min(W, D, tall * 1.3) * .42, c = long ? b + D / 2 : a + W / 2, L = long ? W : D, o = long ? a : b, turn = (x, y, z) => long ? place(o + z, c + x, R + y) : place(c - x, o + z, R + y); f.add(lathe([[0, 0], [R * .8, 0], [R, .012], [R, L - .012], [R * .8, L], [0, L]], 8, turn), pick('steel', 'titan', 'gun', 'slate'), { crease: .6 }); f.add(lathe([[R * 1.12, L * .3], [R * 1.12, L * .3 + .012]], 8, turn), 'coal', { crease: .6 }); }
    else for (let i = 0; i < 3; i++) f.add(slab(rect(a + W * (.05 + r() * .55), b + D * (.05 + r() * .55), Math.min(.03, W * .35), Math.min(.03, D * .35)), -.01, h * (.5 + r() * .5), 0, place), fin, flat);
  }; split(u, v, w, d); return f;
}

/* ----- how much of the sky each corner can see, and which way the open part lies. The model is drawn from 64 sides into one sheet of depth pictures, then every corner looks itself up in all of them. It's done once, at the start ----- */
const measure = (() => {
  const LOOK = `uniform vec3 uMid; uniform float uReach;
    void sideOf(int i, out vec3 r, out vec3 u, out vec3 d){ float y=1.-(float(i)+.5)/32., a=float(i)*2.399963, q=sqrt(1.-y*y); d=vec3(cos(a)*q,y,sin(a)*q); r=normalize(cross(d,abs(y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))); u=cross(r,d); }
    vec2 spotOn(int i, vec2 q){ return (vec2(float(i-(i/8)*8),float(i/8))+q*.49+.5)/8.; }`, SIZE = 1536;
  const sheet = new THREE.WebGLRenderTarget(SIZE, SIZE, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(SIZE, SIZE) }), room = { uMid: { value: new V3 }, uReach: { value: 1 } };
  const draw = new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, uniforms: { ...room, uFirst: { value: 0 } }, vertexShader: LOOK + 'uniform int uFirst; void main(){ int i=gl_InstanceID+uFirst; vec3 r,u,d; sideOf(i,r,u,d); vec3 p=(position-uMid)/uReach; gl_Position=vec4(spotOn(i,vec2(dot(r,p),dot(u,p)))*2.-1.,-dot(d,p),1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
  const ask = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...room, uDeep: { value: sheet.depthTexture }, uAt: { value: new V3 }, uFrom: { value: 0 }, uRows: { value: 1 } }, vertexShader: LOOK + `uniform highp sampler2D uDeep; uniform vec3 uAt; uniform float uFrom,uRows; varying vec4 vSky;
    void main(){ vec3 n=normalize(normal), p=(position+uAt+n*.014-uMid)/uReach, sum=vec3(0.); float all=0., seen=0.;
      for(int i=0;i<64;i++){ vec3 r,u,d; sideOf(i,r,u,d); float k=dot(n,d); if(k<=.02) continue; all+=k; float z=texture2D(uDeep,spotOn(i,vec2(dot(r,p),dot(u,p)))).r*2.-1.; if(-dot(d,p)<z+.006){ sum+=d*k; seen+=k; } }
      float q=length(sum), at=float(gl_VertexID)+uFrom; vSky=vec4((q>.01?sum/q:n)*.5+.5,seen/max(all,.001)); gl_PointSize=1.; gl_Position=vec4((mod(at,256.)+.5)/128.-1.,(floor(at/256.)+.5)/uRows*2.-1.,0.,1.); }`, fragmentShader: 'varying vec4 vSky; void main(){ gl_FragColor=vSky; }' });
  const a = new THREE.Scene, b = new THREE.Scene, shape = new THREE.InstancedBufferGeometry, all = new THREE.Mesh(shape, draw), dots = new THREE.Points(new THREE.BufferGeometry, ask); shape.instanceCount = 8; shape.setAttribute('position', new THREE.Float32BufferAttribute(9, 3)); all.frustumCulled = dots.frustumCulled = false; dots.geometry.setAttribute('position', shape.attributes.position); a.add(all); b.add(dots); gl.compile(a, cam); gl.compile(b, cam);
  /* both are lists of [geometry, x, y, z]: who wants to know, and what stands in the light */
  const job = (list, solids, reach = 4.6, mid = [0, 0, -.6]) => {
    let V = 0, T = 0; for (const [g] of solids) { V += g.attributes.position.count; T += g.index.count; } const P = new Float32Array(V * 3), I = new Uint32Array(T); V = T = 0;
    for (const [g, x, y, z] of solids) { const p = g.attributes.position.array, q = g.index.array; for (let i = 0; i < p.length; i += 3) { P[V * 3 + i] = p[i] + x; P[V * 3 + i + 1] = p[i + 1] + y; P[V * 3 + i + 2] = p[i + 2] + z; } for (let i = 0; i < q.length; i++) I[T + i] = q[i] + V; V += p.length / 3; T += q.length; }
    const g = new THREE.InstancedBufferGeometry, was = gl.autoClear; g.instanceCount = 8; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); all.geometry = g; room.uReach.value = reach; room.uMid.value.set(...mid); gl.setRenderTarget(sheet); for (let i = 0; i < 64; i += 8) { draw.uniforms.uFirst.value = i; draw.uniformsNeedUpdate = true; gl.render(a, cam); gl.autoClear = false; gl.getContext().flush(); } gl.autoClear = was; g.dispose(); // eight sides at a time: phones sort all the triangles of a picture before they draw any
    let n = 0; for (const [q] of list) n += q.attributes.position.count; const rows = Math.ceil(n / 256), out = new THREE.WebGLRenderTarget(256, rows, { depthBuffer: false }), px = new Uint8Array(1024 * rows); ask.uniforms.uRows.value = rows; gl.setRenderTarget(out); gl.clear(); gl.autoClear = false; n = 0;
    for (const [q, x, y, z] of list) { const h = new THREE.BufferGeometry; h.setAttribute('position', q.attributes.position); h.setAttribute('normal', q.attributes.normal); dots.geometry = h; ask.uniforms.uAt.value.set(x, y, z); ask.uniforms.uFrom.value = n; ask.uniformsNeedUpdate = true; gl.render(b, cam); n += q.attributes.position.count; }
    gl.autoClear = was; gl.readRenderTargetPixels(out, 0, 0, 256, rows, px); gl.setRenderTarget(null); out.dispose(); n = 0;
    for (const [q] of list) { const s = q.attributes.aSky, c = q.attributes.position.count * 4; if (px[n * 4] + px[n * 4 + 1] + px[n * 4 + 2]) for (let i = 0; i < c; i++) s.array[i] = i % 4 === 3 ? px[n * 4 + i] >> 1 : px[n * 4 + i] - 128; s.needsUpdate = true; n += c / 4; }
  };
  job.done = () => sheet.dispose(); return job;
})();

/* missiles: standard, hunter, storm */
const MISSILES = [['#c9c3b6', '#2b2f31', 'amber', 0], ['#5f6f6e', '#a8ffe9', 'slate', 1.6], ['#a67a2c', '#ffd9a0', 'coal', 1.6]].map(([body, eye, band, lit]) => {
  const f = new Forge, R = .048, o = { tint: body };
  f.add(lathe([[0, -.5], [.012, -.49], [.03, -.42], [.043, -.32], [R, -.24], [R, -.05]], 12), 'armour', o).add(lathe([[0, -.503], [.014, -.494], [.026, -.448]], 10), lit ? 'lamp' : 'glass', lit ? { tint: eye, glow: lit } : {}).add(lathe([[R, -.05], [R + .004, -.045], [R + .004, .02], [R, .025]], 12), band, { crease: .6 }).add(lathe([[R, .025], [R, .32], [R + .003, .325], [R + .003, .35], [R, .355], [.04, .4], [.036, .4]], 12), 'armour', o).add(lathe([[.036, .4], [.028, .37]], 10), 'coal').add(lathe([[.028, .37], [0, .37]], 10), 'lamp', { tint: '#ffb060', glow: 1.4 });
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, turn = (u, z, h) => [Math.cos(a) * u - Math.sin(a) * h, Math.sin(a) * u + Math.cos(a) * h, z]; f.add(slab([[.045, .2], [.105, .3], [.105, .385], [.045, .385]], -.0035, .0035, .002, turn, true), 'gun').add(slab([[.045, -.2], [.08, -.15], [.08, -.12], [.045, -.12]], -.003, .003, .002, turn, true), 'steel'); }
  return f.done();
});

/* ----- the ship -------------------------------------------------------------
   A long faceted nose, armoured engine pods either side of a bay that carries the
   bomb, and wings that ride on a turntable. The parts that move: the outer wings
   sweep back under boost, the canards tip as you climb, the engine petals open,
   the guns recoil. The six missiles on the wings are the ones you have left.
   --------------------------------------------------------------------------- */
const eight = (z, x, y, w, h, c) => [z, [x - w + c, y + h], [x + w - c, y + h], [x + w, y + h - c], [x + w, y - h + c], [x + w - c, y - h], [x - w + c, y - h], [x - w, y - h + c], [x - w, y + h - c]]; // an oblong with its corners cut off
const HOT = '#ffb070', ship = new THREE.Group(), NOZZLES = [[-.88, .2, 2.32, 1], [.88, .2, 2.32, 1], [0, .1, 2.34, .5]];
/* titanium that has been hot: straw, then violet, then blue towards the end */
const blued = (z0, z1) => (x, y, z) => { const t = clamp((z - z0) / (z1 - z0), 0, 1), k = [[1, 1, 1], [1.12, .93, .68], [.94, .68, .60], [.62, .64, .92], [.50, .53, .60]], i = Math.min(3, Math.floor(t * 4)), f = t * 4 - i; return k[i].map((v, q) => lerp(v, k[i + 1][q], f)); };
{
  const paint = metalwork(), F = skin([ // half the body: ridge, shoulder, waist, keel, belly
    [-3.5, [0, -.155], [.006, -.156], [.014, -.17], [.008, -.184], [0, -.185]], [-3.2, [0, -.1], [.03, -.105], [.1, -.17], [.055, -.225], [0, -.23]], [-2.85, [0, -.045], [.055, -.052], [.175, -.16], [.1, -.25], [0, -.255]], [-2.4, [0, .035], [.085, .028], [.26, -.135], [.155, -.265], [0, -.27]],
    [-1.9, [0, .13], [.12, .122], [.34, -.105], [.21, -.265], [0, -.27]], [-1.3, [0, .25], [.155, .24], [.42, -.065], [.26, -.25], [0, -.258]], [-.7, [0, .345], [.18, .333], [.475, -.03], [.3, -.25], [0, -.258]], [0, [0, .405], [.205, .392], [.515, 0], [.33, -.24], [0, -.25]],
    [.7, [0, .415], [.21, .402], [.515, .02], [.33, -.225], [0, -.235]], [1.3, [0, .39], [.19, .378], [.455, .045], [.29, -.185], [0, -.195]], [1.8, [0, .335], [.15, .325], [.35, .075], [.22, -.12], [0, -.13]], [2.15, [0, .285], [.115, .276], [.255, .1], [.16, -.07], [0, -.08]]]);
  const C = skin([ // half the canopy: ridge, upper edge, side, sill
    [-2.2, [0, .085], [.012, .083], [.03, .07], [.035, .045]], [-1.95, [0, .205], [.05, .198], [.115, .13], [.125, .085]], [-1.55, [0, .335], [.085, .322], [.175, .225], [.19, .155]], [-1.1, [0, .415], [.1, .4], [.205, .29], [.22, .215]], [-.65, [0, .44], [.1, .427], [.2, .325], [.215, .275]], [-.3, [0, .435], [.085, .425], [.17, .35], [.185, .325]], [-.05, [0, .42], [.06, .415], [.12, .385], [.13, .365]]]);
  const E = skin([eight(-1.02, .795, .1, .19, .185, .045), eight(-.5, .82, .12, .25, .235, .07), eight(0, .85, .15, .31, .3, .1), eight(.5, .87, .18, .362, .352, .13), eight(1, .88, .2, .385, .385, .15), eight(1.6, .88, .2, .385, .385, .155), eight(1.96, .88, .2, .37, .37, .152)], true); // an engine pod, from the intake to the nozzle. Edges: 0 1 on top, 2 3 outside, 4 5 below, 6 7 inside
  const b = new Forge, grey = { crease: 2 };

  /* body: a dark frame, plates over it, gaps between them */
  b.both(() => {
    b.add(wrap(F, steps(-3.45, 2.15, 15), [0, 1, 2, 3, 4], -.022), 'gun', { crease: .8 });
    b.add(plate(F, -3.5, -3.2, [0, 1, 2], .003, { gap: 0 }), 'titan', { way: [0, -.17] }).add(plate(F, -3.5, -3.2, [2, 3, 4], .003, { gap: 0 }), 'titan', { way: [0, -.17] });
    b.add(plate(F, -3.18, -2.74, [0, 1], .006, { gap: .004 }), 'coal').add(plate(F, -2.72, -2.22, [0, 1], .008), 'coal'); // dull black in front of the pilot, against glare
    b.add(plate(F, -3.18, [-2.62, -2.5], [1, 2], .008), 'armour').add(plate(F, [-2.6, -2.48], [-1.86, -1.7], [1, 2], .012), 'armour').add(plate(F, [-1.84, -1.68], [-1.1, -.98], [1, 2], .015), 'slate').add(plate(F, [-1.08, -.96], [-.42, -.42], [1, 2], .015), 'armour');
    b.add(plate(F, -3.18, -2.3, [2, 3], .008), 'slate').add(plate(F, -2.28, [-1.3, -1.4], [2, 3], .012), 'armour').add(plate(F, [-1.28, -1.38], [-.4, -.5], [2, 3], .012), 'slate').add(plate(F, [-.38, -.48], .8, [2, 3], .008), 'slate').add(plate(F, .82, 2.08, [2, 3], .008), 'coal');
    b.add(plate(F, -3.18, -1.6, [3, 4], .006, { gap: .003 }), 'slate').add(plate(F, -1.58, .3, [3, 4], .006, { gap: .003 }), 'coal').add(plate(F, .32, 2.1, [3, 4], .006, { gap: .003 }), 'slate');
    b.add(plate(F, .02, .56, [.68, 1, 1.42], .02), 'armour').add(plate(F, .58, 1.18, [.68, 1, 1.42], .02), 'armour').add(plate(F, 1.2, 2.08, [.05, 1, 1.5], .016, { na: 4 }), 'slate'); // the lip of the bay
    const side = facet(F, 1.45, 2, .6), nose = facet(F, 1, 2, -1.4); gear(b, side, -.36, .01, 1.0, side.w - .02, 3, { cell: .085, tall: .035 }); gear(b, side, .7, .01, 1.1, side.w * .8, 8, { cell: .08, tall: .03 });
    b.add(pipe([[.36, .245, -.5], [.425, .27, -.2], [.435, .29, .9], [.37, .26, 1.7], [.3, .2, 2.1]], .02), 'steel').add(pipe([[.4, .2, -.46], [.475, .2, -.2], [.48, .22, .8], [.42, .2, 1.5], [.33, .13, 2.08]], .014), 'rust').add(pipe([[.33, .3, -.42], [.385, .33, -.2], [.39, .345, .7], [.33, .31, 1.6]], .011), 'coal'); // fuel and power, along the gap between body and engines
    b.tag('rescue', nose, -1.42, nose.w * .5, .2, 'slate', 0).tag('warn', nose, -.72, nose.w * .4, .075, 'armour').tag('data', nose, -2.2, nose.w * .52, .1, 'armour');
    b.add(slab([[.4, -1.3], [.5, -1.23], [1.02, -.62], [1.02, -.2], [.42, -.2]], -.045, -.012, .009), 'slate').add(slab([[.46, -1.16], [.98, -.56], [.98, -.4], [.46, -.94]], -.02, .001, .008), 'armour'); // strake
  });
  b.add(lathe([[0, -4.08], [.006, -4.07], [.0085, -3.8], [.017, -3.78], [.019, -3.46], [0, -3.46]], 8, off(0, -.17)), 'steel', { way: [0, -.17] }); // probe
  b.add(lathe([[0, -.105], [.05, -.09], [.082, -.045], [.085, 0]], 12, (x, y, z) => [x, -.262 + z, -y - 2.4]), 'glass', { crease: .3 }).add(lathe([[.092, -.03], [.1, -.02], [.1, .02]], 12, (x, y, z) => [x, -.262 + z, -y - 2.4]), 'steel', { way: (x, y, z) => unit([-(z + 2.4), 0, x]) }); // the eye under the nose

  /* cockpit: flat panes in a dark frame, and a fairing behind */
  b.both(() => {
    b.add(wrap(C, steps(-2.19, -.05, 9), [0, 1, 2, 3], -.012), 'coal', { crease: .8 });
    for (const [p, q] of [[-2.14, -1.63], [-1.61, -1.13], [-1.11, -.66]]) b.add(plate(C, p, q, [0, 1], .002, { gap: .001, bevel: .006, na: 2 }), 'glass').add(plate(C, p, q, [1, 2], .002, { gap: .008, bevel: .006, na: 2 }), 'glass');
    b.add(plate(C, -2.12, -.66, [2, 3], .006, { gap: .004, na: 5 }), 'slate').add(plate(C, -.64, -.07, [0, 1, 2, 3], .008), 'armour');
  });

  /* the bay on its back: rails and clamps for the bomb, machinery under it, vents behind */
  gear(b, lift_(0, .385, 0), -.13, 0, .26, 1.16, 21, { cell: .075, tall: .055 });
  b.both(() => {
    b.add(brick(.172, .5, .59, .04, .13, 1.2, .009), 'gun').add(brick(.176, .572, .59, .058, .022, 1.22, .007), 'armour');
    for (const z of [.14, .56, .98]) b.add(slab([[.165, .43], [.165, .58], [.125, .625], [.112, .61], [.14, .56], [.14, .43]], -.035, .035, .006, (u, v, h) => [u, v, z + h], true), 'steel', { way: [1, 0, 0] }).add(brick(.205, .5, z, .03, .07, .1, .006), 'coal');
  });
  const H = skin([[1.19, [0, .6], [.1, .59], [.17, .5], [.185, .34]], [1.6, [0, .585], [.095, .575], [.155, .48], [.17, .32]], [2, [0, .5], [.075, .49], [.12, .42], [.135, .27]], [2.18, [0, .44], [.06, .43], [.1, .38], [.115, .25]]]);
  b.both(() => { b.add(wrap(H, steps(1.19, 2.18, 4), [0, 1, 2, 3], -.012), 'gun', { crease: .8 }).add(plate(H, 1.2, 1.36, [.02, 1, 2, 3], .008, { na: 2 }), 'armour').add(plate(H, 1.38, 2.0, [1.1, 2, 3], .008), 'armour').add(plate(H, 2.02, 2.17, [.02, 1, 2, 3], .008, { na: 1 }), 'slate'); });
  b.add(slab([[-.18, .34], [-.165, .5], [-.1, .585], [.1, .585], [.165, .5], [.18, .34]], 0, .012, .004, (u, v, h) => [u, v, 1.18 - h]), 'coal');
  for (let i = 0; i < 7; i++) b.add(brick(0, .595 - i * .0105, 1.42 + i * .085, .16 - i * .005, .02, .034, .004), 'gun', { way: [1, 0, 0] }).add(brick(0, .575 - i * .0105, 1.458 + i * .085, .13 - i * .005, .012, .03, 0), 'lamp', { tint: HOT, glow: .85 }); // louvres, hot underneath
  for (let i = 0; i < 6; i++) b.add(brick(-.065 + i * .026, .34, 2.18, .008, .14, .03, 0), 'steel', grey); b.add(brick(0, .34, 2.165, .16, .15, .01, 0), 'lamp', { tint: '#ff7a3a', glow: .5 });

  /* engine pods */
  b.both(() => {
    b.add(wrap(E, steps(-.84, 1.95, 11), [0, 1, 2, 3, 4, 5, 6, 7, 8], -.036), 'gun', { crease: .8 });
    /* intake: a raked mouth with a dark duct and the compressor at the bottom of it */
    const lip = [-1.02, -.84], M = (k, k2, a, c, h, f, o) => b.add(plate(E, a, c, k2 === undefined ? [k, k + 1] : [k, k2], h, { na: 2, ...o }), f);
    for (const [k, a, c] of [[0, -1.02, -1.02], [1, -1.02, -1.02], [2, -1.02, -.86], [3, -.86, -.84], [4, -.84, -.84], [5, -.84, -.86], [6, -.86, -1.02], [7, -1.02, -1.02]]) M(k, undefined, [a, c], [a + .1, c + .1], .008, 'titan', { gap: .0005, na: 1, sink: .05 });
    b.add(cover([], [-.62, -.98].map(z => Array.from({ length: 9 }, (_, k) => { const p = E(z, k), cx = .8, cy = .11; return [lerp(p[0], cx, .16), lerp(p[1], cy, .16), z + (k > 2.5 && k < 6.5 && z < -.9 ? .14 : 0)]; }))), 'coal', { crease: .8 }).add(slab(Array.from({ length: 12 }, (_, i) => [.81 + Math.cos(i / 12 * TAU) * .2, .115 + Math.sin(i / 12 * TAU) * .19]), 0, .01, 0, (u, v, h) => [u, v, -.62 - h]), 'coal');
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = Math.cos(a), s = Math.sin(a); b.add(slab([[.05, -.02], [.19, -.045], [.19, .045], [.05, .02]], 0, .012, 0, (u, v, h) => [.81 + c * u - s * v, .115 + s * u + c * v, -.66 - h - v * .5]), 'steel', grey); } b.add(lathe([[0, -.78], [.03, -.75], [.055, -.68], [.055, -.62]], 10, off(.81, .115)), 'titan', { way: [.81, .115] });
    /* front: armour */
    const cut = [[0, 'armour'], [1, 'armour'], [2, 'armour'], [3, 'slate'], [4, 'slate'], [5, 'slate'], [6, 'slate'], [7, 'armour']];
    for (const [k, f] of cut) M(k, undefined, k === 2 ? [-.9, -.74] : k === 3 || k === 4 || k === 5 ? [-.74, -.74] : k === 6 ? [-.74, -.9] : -.9, k === 1 ? [-.16, -.08] : k === 2 ? [-.08, -.2] : k === 7 ? [-.24, -.16] : k === 0 ? -.16 : -.2, .012, f);
    for (const [k, f] of [[0, 'armour'], [1, 'armour'], [2, 'slate'], [3, 'slate'], [4, 'coal'], [5, 'slate'], [6, 'slate'], [7, 'slate']]) M(k, undefined, k === 1 ? [-.14, -.06] : k === 2 ? [-.06, -.18] : k === 7 ? [-.22, -.14] : k === 0 ? -.14 : -.18, .56, .014, f);
    const top = facet(E, 0, 1, .3), deck = facet(E, 0, 1, 1), slope = facet(E, 1, 2, 1), wall = facet(E, 2, 3, 1), inner = facet(E, 7, 8, 1);
    for (let i = 0; i < 6; i++) b.add(slab([[.02 + i * .052, .08], [.05 + i * .052, .08], [.05 + i * .052, .34], [.02 + i * .052, .34]], .008, .018, .004, top), 'coal'); b.tag('danger', top, -.02, top.w * .5, .2, 'armour', Math.PI / 2).tag('data', facet(E, 2, 3, .2), .1, .15, .14, 'slate');
    /* middle: the engine itself, with its covers off */
    for (const [z, w] of [[.6, .05], [.96, .035], [1.3, .05]]) b.add(plate(E, z, z + w, [0, 1, 2, 3, 4, 5, 6, 7, 8], -.004, { na: 1, gap: 0, bevel: .008, sink: .03 }), 'steel', { way: [.88, .2] });
    gear(b, (u, v, h) => deck(u, v, h - .036), .66, .015, .29, deck.w - .03, 5, { cell: .085, tall: .05 }); gear(b, (u, v, h) => deck(u, v, h - .036), 1.0, .015, .29, deck.w - .03, 9, { cell: .075, tall: .05 });
    gear(b, (u, v, h) => slope(u, v, h - .036), .66, .01, .29, slope.w - .02, 12, { cell: .08, tall: .045 }); gear(b, (u, v, h) => slope(u, v, h - .036), 1.0, .01, .29, slope.w - .02, 14, { cell: .08, tall: .045 }); gear(b, (u, v, h) => inner(u, v, h - .036), .66, .01, .63, inner.w - .02, 17, { cell: .09, tall: .04 }); gear(b, (u, v, h) => wall(u, v, h - .036), .66, .01, .63, wall.w - .02, 19, { cell: .11, tall: .04 });
    b.add(plate(E, .57, 1.37, [.36, .64], .012, { gap: .002 }), 'armour').add(plate(E, .57, 1.37, [1.72, 2, 2.2], .012, { gap: .002 }), 'armour'); // two straps hold it together
    b.add(pipe([[.72, .57, .52], [.72, .605, .64], [.72, .605, 1.3], [.72, .57, 1.44]], .016), 'steel').add(pipe([[1.03, .57, .52], [1.04, .592, .66], [1.1, .55, .8], [1.1, .55, 1.2], [1.04, .592, 1.32], [1.03, .57, 1.44]], .013), 'titan');
    /* rear: bare metal, blued by the heat */
    for (const [k, f] of [[0, 'titan'], [1, 'titan'], [2, 'titan'], [3, 'titan'], [4, 'gun'], [5, 'gun'], [6, 'titan'], [7, 'titan']]) M(k, undefined, 1.38, 1.9, .012, f, { na: 5 }), b.parts[b.parts.length - 1].hue = (x, y, z) => { const t = smooth(1.55, 1.9, z); return [1 - t * .22, 1 - t * .17, 1]; };
    for (let i = 0; i < 5; i++) b.add(slab([[1.5 + i * .06, .07], [1.53 + i * .06, .07], [1.53 + i * .06, .39], [1.5 + i * .06, .39]], .006, .024, .006, facet(E, 0, 1, 1.6)), 'gun', { way: [1, 0, 0] });
    b.add(plate(E, 1.9, 1.98, [0, 1, 2, 3, 4, 5, 6, 7, 8], .004, { na: 1, gap: 0, bevel: .01, sink: .05 }), 'steel', { way: [.88, .2] }).add(cover([], [k => E(1.96, k), k => { const a = Math.PI / 2 - (k - .5) / 8 * TAU; return [.88 + Math.cos(a) * .345, .2 + Math.sin(a) * .345]; }].map(f => steps(0, 8, 24).map(k => [...f(k).slice(0, 2), 1.982]))), 'gun', { way: [.88, .2] });
    for (let k = 0; k < 8; k++) { const p = E(1.96, k), q = [lerp(.88, p[0], .93), lerp(.2, p[1], .93)]; b.add(lathe([[.017, 0], [.017, .018], [.01, .024], [0, .024]], 6, off(q[0], q[1], 1.98)), 'steel'); }
    /* down the nozzle: burnt walls, hotter the deeper you look, and the ring that holds the flame */
    b.add(lathe([[.35, 1.975], [.35, 2.0], [.325, 2.01], [.312, 2.0]], 24, off(.88, .2)), 'steel', { way: [.88, .2] });
    [[[.312, 2.0], [.29, 1.9], '#6b5248', .22], [[.29, 1.9], [.262, 1.8], '#c0522a', .6], [[.262, 1.8], [.238, 1.7], '#ff7a30', 1.1], [[.238, 1.7], [.225, 1.62], '#ffa860', 1.7]].forEach(([p, q, col, g]) => b.add(lathe([p, q], 24, off(.88, .2)), 'lamp', { tint: col, glow: g, soot: 1 })); b.add(lathe([[.225, 1.62], [.12, 1.6]], 20, off(.88, .2)), 'lamp', { tint: '#ffc890', glow: 2.3, soot: 1 }).add(lathe([[.12, 1.6], [0, 1.6]], 16, off(.88, .2)), 'lamp', { tint: '#fff0d8', glow: 3.2, soot: 1 });
    for (const [r, z] of [[.17, 1.74], [.085, 1.72]]) b.add(lathe([[r - .012, z], [r, z - .012], [r + .012, z], [r, z + .012], [r - .012, z]], 20, off(.88, .2)), 'coal'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; b.add(slab([[.03, -.006], [.25, -.006], [.25, .006], [.03, .006]], 0, .02, 0, (u, v, h) => [.88 + Math.cos(a) * u - Math.sin(a) * v, .2 + Math.sin(a) * u + Math.cos(a) * v, 1.73 + h]), 'coal', grey); } b.add(lathe([[.034, 1.7], [.034, 1.76], [0, 1.79]], 10, off(.88, .2)), 'gun');
  });
  /* the small engine in the middle, and what's packed round it */
  b.add(lathe([[.19, 2.0], [.2, 2.04], [.2, 2.1], [.182, 2.12], [.182, 2.16], [.19, 2.17], [.165, 2.34], [.15, 2.345], [.145, 2.33]], 20, off(0, .1)), 'burnt', { way: [0, .1], hue: blued(2.0, 2.4) }); [[[.145, 2.33], [.125, 2.2], '#7a4a34', .35], [[.125, 2.2], [.105, 2.08], '#ff7a30', 1.1], [[.105, 2.08], [0, 2.06], '#ffd9a8', 2.6]].forEach(([p, q, col, g]) => b.add(lathe([p, q], 18, off(0, .1)), 'lamp', { tint: col, glow: g, soot: 1 }));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(slab([[-.02, 2.14], [.02, 2.14], [.016, 2.32], [-.016, 2.32]], 0, .012, .004, (u, v, h) => { const r = lerp(.196, .17, (v - 2.14) / .18) + h; return [Math.cos(a) * r - Math.sin(a) * u, .1 + Math.sin(a) * r + Math.cos(a) * u, v]; }), 'gun', { hue: blued(2.05, 2.5) }); }
  const back = (u, v, h) => [u, v, 2.09 + h]; b.add(slab([[-.26, -.06], [-.36, .1], [-.3, .28], [.3, .28], [.36, .1], [.26, -.06]], 0, .02, .008, back), 'gun'); b.both(() => { gear(b, back, .2, -.02, .13, .27, 31, { cell: .06, tall: .06 }); b.add(pipe([[.3, .24, 1.9], [.3, .24, 2.14], [.24, .2, 2.16], [.2, .16, 2.12]], .014), 'steel'); });

  /* wings. The fixed part is a sleeve; the outer wing turns inside it on a round table, so nothing opens up when it sweeps back */
  const wx = 1.22, wy = -.02, wz = .62, le = x => x < 1.609 ? .62 - Math.sqrt(Math.max(0, .36 - (x - wx) ** 2)) : .163 + (x - 1.609) * .85, te = x => 1.36 + (x - 1.24) * .16, thick = x => lerp(.05, .02, clamp((x - 1.25) / 1.2, 0, 1)), level = x => -.02 - (x - 1.2) * .085;
  const Q = (x, v) => [x, lerp(le(x), te(x), v)], over = (x, z, h) => { const c = te(x) - le(x), v = (z - le(x)) / c; return [x, level(x) + thick(x) * clamp(Math.min(v / .2, (1 - v) / .24), 0, 1) + h, z]; }, under = (x, z, h) => { const p = over(x, z, h); return [x, 2 * level(x) - p[1], z]; };
  const pane = (x0, x1, v0, v1) => [Q(x0, v0), Q(x1, v0), Q(x1, v1), Q(x0, v1)], RAILS = [[1.44, -.045, .66], [1.76, -.075, .86], [2.08, -.1, 1.04]];
  b.both(() => {
    const sleeve = [[.55, -.95], [.98, -.74], [1.17, -.5], [1.54, -.03], [1.5, .12], [1.37, .34], [1.345, 1.12], [1.2, 1.44], [.9, 1.5], [.55, 1.5]], core = [[.55, -.9], [.97, -.7], [1.16, -.47], [1.5, -.02], [1.46, .1], [1.33, .34], [1.31, 1.1], [1.18, 1.4], [.9, 1.46], [.55, 1.46]];
    b.add(slab(core, -.075, .035, .01), 'gun').add(slab([[.6, -.9], [.97, -.72], [1.155, -.49], [1.3, -.31], [1.2, -.2], [.6, -.3]], .03, .058, .012), 'armour').add(slab([[.6, -.28], [1.205, -.18], [1.315, -.29], [1.535, -.025], [1.495, .115], [1.365, .33], [1.35, .5], [.6, .5]], .03, .058, .012), 'slate').add(slab([[.6, .515], [1.35, .515], [1.34, 1.115], [1.2, 1.43], [.9, 1.49], [.6, 1.49]], .03, .058, .012), 'armour').add(slab(sleeve, -.108, -.072, .012), 'slate');
    b.tag('warn', lift_(0, .058, 0), 1.02, -.52, .08, 'armour').add(slab([[1.02, -.655], [1.2, -.44], [1.5, -.06], [1.47, -.05], [1.17, -.425], [1.0, -.635]], -.03, -.008, .002, (x, z, h) => [x + .012, h, z - .016]), 'lamp', { tint: MINT, glow: 1.15 }); // a strip of light along its leading edge

    /* gun pods */
    const G = skin([eight(-.68, 1.12, -.22, .055, .06, .022), eight(-.5, 1.12, -.215, .085, .09, .03), eight(.4, 1.12, -.2, .09, .1, .032), eight(1.08, 1.12, -.17, .045, .05, .018)], true);
    b.add(wrap(G, steps(-.68, 1.08, 6), [0, 1, 2, 3, 4, 5, 6, 7, 8], -.008), 'gun', { crease: .8 }); for (const [a, c, f] of [[-.66, -.3, 'armour'], [-.28, .2, 'slate'], [.22, 1.04, 'armour']]) b.add(plate(G, a, c, [7, 8, 9, 10, 11], .008), f).add(plate(G, a, c, [3, 4, 5, 6, 7], .006), 'slate');
    b.add(slab(Array.from({ length: 8 }, (_, k) => G(-.68, k).slice(0, 2)), 0, .01, .004, (u, v, h) => [u, v, -.67 - h]), 'steel'); for (let i = 0; i < 4; i++) b.add(brick(1.215, -.2, -.2 + i * .09, .012, .07, .04, .003), 'coal');

    /* tail fins and the small ones below */
    const fin = (A, B) => { const d = unit([B[0] - A[0], B[1] - A[1], 0]); return (u, z, h) => [A[0] + d[0] * u + d[1] * h, A[1] + d[1] * u - d[0] * h, z]; }, T = fin([.98, .5], [1.27, 1.33]), T2 = (u, z, h) => T(u, z, -h);
    b.add(slab([[0, .64], [0, 1.86], [.86, 2.16], [.86, 1.44]], -.016, .016, .003, T, true), 'gun'); for (const t of [T, T2]) {
      b.add(slab([[.01, .645], [.01, .8], [.85, 1.525], [.85, 1.445]], .004, .024, .012, t), 'titan', { way: unit([.33, .5, .8]) }).add(slab([[.02, .82], [.02, 1.4], [.5, 1.67], [.5, 1.235]], .01, .03, .008, t), 'armour').add(slab([[.515, 1.248], [.515, 1.678], [.585, 1.718], [.585, 1.31]], .01, .03, .008, t), 'amber').add(slab([[.6, 1.322], [.6, 1.726], [.85, 1.865], [.85, 1.54]], .01, .03, .008, t), 'armour').add(slab([[.03, 1.425], [.03, 1.845], [.42, 1.985], [.42, 1.645]], .008, .025, .008, t), 'slate').add(slab([[.435, 1.655], [.435, 1.99], [.84, 2.145], [.84, 1.88]], .008, .025, .008, t), 'slate');
      for (const u of [.12, .38, .66]) b.add(slab([[u, 1.38 + u * .56], [u, 1.5 + u * .53], [u + .03, 1.515 + u * .53], [u + .03, 1.395 + u * .56]], .01, .045, .006, t), 'gun'); } // hinges
    b.tag(7, (u, z, h) => T(u, z, h + .03), .27, 1.3, .28, 'armour', Math.PI / 2).tag(7, (u, z, h) => T2(u, z, h + .03), .27, 1.3, .28, 'armour', Math.PI / 2);
    b.add(brick(.985, .565, 1.24, .085, .07, 1.36, .02), 'slate').add(lathe([[0, 1.3], [.012, 1.32], [.027, 1.4], [.03, 1.46], [.03, 2.12], [.022, 2.2], [0, 2.2]], 10, off(1.272, 1.335)), 'gun', { crease: .5 }).add(lathe([[.031, 1.5], [.034, 1.51], [.034, 1.6], [.031, 1.61]], 10, off(1.272, 1.335)), 'steel', { way: [1.272, 1.335] });
    const V = fin([.94, -.17], [1.12, -.47]); b.add(slab([[0, .95], [0, 1.72], [.34, 1.88], [.34, 1.36]], -.012, .012, .006, V, true), 'coal').add(slab([[.02, 1.05], [.02, 1.66], [.31, 1.81], [.31, 1.4]], .008, .02, .006, V), 'slate');
  });
  for (const s of [1, -1]) b.add(brick(1.272 * s, 1.335, 2.205, .042, .042, .03, .008), 'lamp', { tint: s > 0 ? '#ff4a2c' : MINT, glow: 2.4 });

  /* light lines: the ones that say whose side it's on */
  b.both(() => { b.add(plate(E, -.7, .5, [1.96, 2.1], .004, { gap: 0, bevel: .002 }), 'lamp', { tint: MINT, glow: 1.1 }).add(plate(F, -2.1, -1.2, [1.93, 2.06], .010, { gap: 0, bevel: .002 }), 'lamp', { tint: MINT, glow: 1.1 }); });

  /* everything that moves is a mesh of its own, hung where it turns */
  const solids = [], list = [], hang = (f, x, y, z, parent = ship, X = 0, Y = 0, Z = 0) => { const g = f.done(x, y, z), m = new THREE.Mesh(g, paint); m.position.set(x - X, y - Y, z - Z); m.frustumCulled = false; parent.add(m); list.push([g, x, y, z]); return m; }, fixed = (...a) => { const m = hang(...a); solids.push(list[list.length - 1]); return m; };
  const fine = new Forge, across = s => { let most = 0; for (let k = 0; k < 3; k++) { let lo = 9, hi = -9; for (let i = k; i < s.length; i += 3) { if (s[i] < lo) lo = s[i]; if (s[i] > hi) hi = s[i]; } most = Math.max(most, hi - lo); } return most; }; b.parts = b.parts.filter(p => p.glow || p.uv || across(p.shape) > .085 || !fine.parts.push(p));
  ship.body = fixed(b, 0, 0, 0); ship.fine = fixed(fine, 0, 0, 0); // the smallest bits and pieces are a mesh of their own, which the slowest devices leave out
  const wing = new Forge; {
    const w = wing, st = [1.0, 1.25, 1.45, 1.609, 2.0, 2.47], ring = (p, y) => p.map(([x, z]) => y(x, z, -.012)), way = unit([1, 0, .85]), P = st.map(x => { const c = v => Q(x, v); return [...[0, .2, .76, 1].map(v => over(...c(v), 0)), ...[1, .76, .2, 0].map(v => under(...c(v), 0))]; }); w.add(cover([], P.map(r => [...r].reverse())), 'gun', { crease: .8 });
    w.add(slab([[1.04, .1], [1.22, .02], [1.45, .066], [1.609, .163], [1.7, .5], [1.62, .9], [1.36, 1.1], [1.04, 1.1]], -.02, .006, .004, over), 'coal'); // the turntable
    w.add(lathe([[.43, 0], [.445, .018], [.49, .018], [.505, 0]], 34, (x, y, z) => [wx + x, level(wx + x) + thick(wx + x) + .004 + z, wz + y], -.7, 1.15), 'steel', { way: (x, y, z) => unit([z - wz, 0, wx - x]) });
    for (const [x0, x1, f] of [[1.62, 1.99, 'armour'], [2.005, 2.26, 'slate'], [2.275, 2.46, 'armour']]) w.add(slab(pane(x0, x1, .215, .745), -.02, .012, .009, over), f);
    w.add(slab([Q(1.36, .5), Q(1.6, .44), Q(1.6, .745), Q(1.36, .745)], -.02, .011, .009, over), 'armour');
    for (const [x0, x1] of [[1.612, 1.98], [1.995, 2.46]]) w.add(slab(pane(x0, x1, .004, .19), -.004, .012, .008, over), 'titan', { way }).add(slab(pane(x0, x1, .004, .19), -.004, .012, .008, under), 'titan', { way });
    w.add(slab(pane(1.64, 2.44, .197, .208), -.02, .004, .001, over), 'lamp', { tint: MINT, glow: 1.5 }).add(slab(pane(1.5, 2.6, .990, 1.012), -.009, .009, .002, over), 'lamp', { tint: MINT, glow: 1.7 }); // the light in the seam behind the leading edge
    for (const [x0, x1, f] of [[1.36, 1.86, 'slate'], [1.875, 2.44, 'armour']]) w.add(slab(pane(x0, x1, .785, .995), -.004, .011, .008, over), f).add(slab(pane(x0, x1, .785, .995), -.004, .008, .006, under), 'slate');
    for (const x of [1.5, 1.74, 2.0, 2.3]) w.add(slab([[x - .016, Q(x, .7)[1]], [x + .016, Q(x, .7)[1]], [x + .012, Q(x, .93)[1]], [x - .012, Q(x, .93)[1]]], 0, .036, .008, over), 'gun'); // what moves the flaps
    for (const [x0, x1, f] of [[1.36, 1.9, 'slate'], [1.915, 2.46, 'coal']]) w.add(slab(pane(x0, x1, .21, .76), -.02, .008, .008, under), f);
    w.add(slab([Q(2.29, .3), Q(2.36, .3), Q(2.36, .7), Q(2.29, .7)], .01, .0145, .001, over), 'amber').tag('step', over, 1.8, Q(1.8, .66)[1], .17, 'armour').tag('ring', over, 1.86, Q(1.86, .42)[1], .15, 'armour').tag('hatch', over, 1.62, Q(1.62, .9)[1], .3, 'slate');
    /* missile rails */
    for (const [x, y, z] of RAILS) w.add(brick(x, y + .082, z, .03, .052, .6, .006), 'gun').add(brick(x, y + .058, z + .02, .05, .02, .5, .006), 'steel', { way: [1, 0, 0] });
    /* wingtip: a slim pod, the blade standing on it, a small one hanging under it */
    w.add(lathe([[0, .5], [.01, .53], [.026, .68], [.038, .85], [.038, 1.6], [.026, 1.74], [0, 1.78]], 10, off(2.485, -.125)), 'gun', { crease: .6 }).add(lathe([[.0385, .8], [.042, .81], [.042, .94], [.0385, .95]], 10, off(2.485, -.125)), 'steel', { way: [2.485, -.125] }).add(lathe([[.0385, 1.44], [.042, 1.45], [.042, 1.56], [.0385, 1.57]], 10, off(2.485, -.125)), 'titan', { way: [2.485, -.125] });
    const blade = (A, B) => { const d = unit([B[0] - A[0], B[1] - A[1], 0]); return (u, z, h) => [A[0] + d[0] * u + d[1] * h, A[1] + d[1] * u - d[0] * h, z]; }, W = blade([2.485, -.11], [2.72, .6]), W2 = (u, z, h) => W(u, z, -h), D = blade([2.49, -.14], [2.6, -.42]);
    w.add(slab([[0, .9], [0, 1.68], [.75, 1.92], [.75, 1.52]], -.011, .011, .003, W, true), 'gun'); for (const t of [W, W2]) w.add(slab([[.03, .93], [.03, 1.03], [.73, 1.6], [.73, 1.53]], .004, .017, .009, t), 'titan', { way: unit([.33, .7, .6]) }).add(slab([[.05, 1.06], [.05, 1.42], [.54, 1.65], [.54, 1.46]], .006, .02, .007, t), 'armour').add(slab([[.555, 1.473], [.555, 1.657], [.6, 1.677], [.6, 1.51]], .006, .02, .007, t), 'amber').add(slab([[.615, 1.523], [.615, 1.685], [.735, 1.74], [.735, 1.62]], .006, .02, .007, t), 'armour').add(slab([[.05, 1.44], [.05, 1.66], [.735, 1.895], [.735, 1.76]], .005, .016, .006, t), 'slate');
    w.add(slab([[0, 1.05], [0, 1.58], [.3, 1.68], [.3, 1.4]], -.009, .009, .005, D, true), 'slate');
  }
  const flipped = f => { const g = new Forge; g.parts = f.parts.map(p => ({ ...p, side: -1 })); return g; }; // the same thing for the left side
  ship.wings = [1, -1].map(s => { const f = s > 0 ? wing : flipped(wing), q = new Forge; q.parts = f.parts.slice(); q.add(brick(2.722 * s, .605, 1.83, .03, .05, .15, .008), 'lamp', { tint: s > 0 ? '#ff4a2c' : MINT, glow: 2.4 }); return fixed(q, wx * s, wy, wz); });
  ship.rack = [...RAILS, [1.6, .05, .77], [1.92, .02, .96], [2.22, 0, 1.13]].flatMap(([x, y, z]) => [1, -1].map((s, i) => { const m = new THREE.Mesh(MISSILES[0], paint); m.position.set((x - wx) * s, y + .16 - wy, z - wz); m.frustumCulled = false; ship.wings[i].add(m); return m; })); // the last six stack on top once you've upgraded
  { const f = new Forge; f.both(() => f.add(slab([[.27, -2.05], [.52, -1.98], [1.0, -1.62], [1.0, -1.42], [.66, -1.46], [.27, -1.54]], -.063, -.037, .009, lift_(0, 0, 0), true), 'gun').add(slab([[.3, -1.99], [.5, -1.935], [.8, -1.71], [.8, -1.475], [.66, -1.49], [.3, -1.56]], -.045, -.026, .008), 'armour').add(slab([[.815, -1.7], [.985, -1.575], [.985, -1.44], [.815, -1.46]], -.045, -.026, .008), 'amber').add(slab([[.27, -2.05], [.52, -1.98], [1.0, -1.62], [1.0, -1.59], [.52, -1.94], [.27, -2.0]], -.07, -.024, .006), 'titan', { way: unit([1, 0, .7]) }).add(lathe([[0, -.03], [.06, -.03], [.06, .02], [.05, .03], [0, .03]], 14, (x, y, z) => [.31 + z, -.05 + x, -1.75 + y]), 'steel', { way: (x, y, z) => unit([0, z + 1.75, -y - .05]) })); ship.canards = fixed(f, 0, -.05, -1.75); }
  /* the guns slide back when they fire */
  const barrel = (x, y, z0, z1, r = .028) => [[0, z0 + .05], [r * .55, z0 + .05], [r * .62, z0], [r * 1.5, z0], [r * 1.65, z0 + .015], [r * 1.65, z0 + .13], [r * 1.35, z0 + .15], [r, z0 + .16], [r * 1.12, z1]], tube_ = (f, x, y, z0, z1, r) => f.add(lathe(barrel(x, y, z0, z1, r), 12, off(x, y)), 'steel', { way: [x, y] });
  const jacket = (f, x, y, a, c, r) => { f.add(lathe([[r * .7, a - .01], [r, a + .02], [r, c - .02], [r * .8, c]], 8, off(x, y)), 'gun', { crease: .8 }); for (let i = 0; i < 3; i++) f.add(lathe([[r * 1.005, a + .06 + i * (c - a) * .28], [r * 1.12, a + .075 + i * (c - a) * .28], [r * 1.12, a + .115 + i * (c - a) * .28], [r * 1.005, a + .13 + i * (c - a) * .28]], 8, off(x, y)), i ? 'coal' : 'amber', { crease: .8 }); };
  ship.guns = [1, -1].map(s => { const f = new Forge, x = 1.12 * s; tube_(f, x, -.22, -2.05, -.45); jacket(f, x, -.22, -1.3, -.52, .058); f.add(brick(x, -.145, -.9, .03, .03, .5, .006), 'coal'); return fixed(f, x, -.22, 0); });
  /* the petals round each nozzle open under boost: plates outside, a hot liner inside */
  const petals = new Forge; {
    const cone = z => z < 2.16 ? lerp(.352, .347, (z - 1.99) / .17) : lerp(.347, .268, ((z - 2.16) / .3) ** 1.2), at = (z, k) => { const a = k / 12 * TAU, r = cone(z); return [Math.cos(a) * r, -Math.sin(a) * r, z]; }, way = [0, 0, 1];
    petals.add(lathe([[.334, 1.99], [.33, 2.16], [.252, 2.45], [.246, 2.45], [.312, 2.14], [.318, 1.995]], 24), 'coal', { crease: .6, soot: .4 });
    for (let i = 0; i < 12; i++) petals.add(plate(at, 1.99, 2.462, [i + .07, i + .5, i + .93], .010, { na: 4, gap: 0, bevel: .006, sink: .01 }), 'burnt', { way, hue: blued(2.06, 2.44) }).add(pipe([[Math.cos((i + .5) / 12 * TAU) * .362, -Math.sin((i + .5) / 12 * TAU) * .362, 1.98], [Math.cos((i + .5) / 12 * TAU) * .366, -Math.sin((i + .5) / 12 * TAU) * .366, 2.12]], .009, 5), 'steel');
    petals.add(lathe([[.2455, 2.449], [.29, 2.2], [.312, 2.05]], 24), 'lamp', { tint: '#7a4028', glow: .32, soot: 1 });
  }
  ship.petals = [1, -1].map(s => { const f = new Forge; f.parts = petals.parts.map(p => ({ ...p, side: s })); return fixed(f, 0, 0, 0, ship, -.88 * s, -.2, 0); });
  solids.slice(-2).forEach((q, i) => { q[1] = i ? -.88 : .88; q[2] = .2; });
  /* the bomb */
  { const f = new Forge, o = off(0, .67), way = [0, .67]; f.add(lathe([[0, .0], [.03, .01], [.075, .06], [.112, .15], [.126, .26], [.126, .34]], 18, o), 'coal').add(lathe([[.126, .34], [.133, .345], [.133, .4], [.126, .405]], 18, o), 'steel', { way }).add(lathe([[.126, .405], [.126, .72]], 18, o), 'rust').add(lathe([[.1262, .52], [.1262, .575]], 18, o), 'lamp', { tint: '#ff7a3c', glow: 1.6 }).add(lathe([[.126, .72], [.133, .725], [.133, .79], [.126, .795], [.118, .88], [.07, 1.02], [.066, 1.12], [.05, 1.13], [0, 1.13]], 18, o), 'titan', { way });
    for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; f.add(slab([[.08, .86], [.19, 1.0], [.19, 1.14], [.06, 1.14]], -.006, .006, .003, (u, z, h) => [Math.cos(a) * u - Math.sin(a) * h, .67 + Math.sin(a) * u + Math.cos(a) * h, z], true), 'gun'); } f.add(lathe([[.17, 1.06], [.195, 1.065], [.195, 1.12], [.17, 1.125], [.17, 1.06]], 18, o), 'coal'); ship.bomb = hang(f, 0, 0, 0); }

  /* what each gun upgrade bolts on: a second barrel, a chin gun, plasma coils, outboard guns, and finally the lances */
  const extra = (parent, build, x = 0, y = 0, z = 0) => { const f = new Forge; build(f); const m = hang(f, x, y, z); if (parent) { parent.add(m); m.position.set(0, 0, 0); } m.visible = false; return m; }, two = f => [1, -1].map((s, i) => f(s, i));
  const coil = (f, x, y, z, r = .1, col = MINT, n = 8) => { const o = off(x, y, z); f.add(lathe([[r * .82, -.03], [r * 1.08, -.03], [r * 1.18, -.018], [r * 1.18, -.008]], n, o), 'gun', { crease: .8 }).add(lathe([[r * 1.12, -.008], [r * 1.12, .008]], n, o), 'lamp', { tint: col, glow: 1.9, crease: .8 }).add(lathe([[r * 1.18, .008], [r * 1.18, .018], [r * 1.08, .03], [r * .82, .03], [r * .82, -.03]], n, o), 'gun', { crease: .8 }); };
  const chin = skin([eight(-2.98, 0, -.392, .035, .035, .012), eight(-2.6, 0, -.36, .085, .075, .028), eight(-1.8, 0, -.325, .115, .1, .036), eight(-1.15, 0, -.29, .05, .05, .018)], true);
  ship.kit = [[], [],
    two((s, i) => extra(ship.guns[i], f => { const x = 1.12 * s; tube_(f, x, -.385, -1.8, -.4, .025); f.add(brick(x, -.31, -.98, .11, .2, .3, .02), 'slate').add(brick(x, -.31, -.98, .125, .05, .2, .01), 'armour').add(brick(x, -.385, -.62, .075, .08, .34, .015), 'gun'); }, 1.12 * s, -.22, 0)),
    [extra(null, f => { f.add(wrap(chin, steps(-2.98, -1.15, 6), [0, 1, 2, 3, 4, 5, 6, 7, 8], -.006), 'gun', { crease: .8 }); for (const k of [2, 6]) f.add(plate(chin, -2.9, -2.06, [k - .98, k, k + 1, k + 1.98], .008), 'slate').add(plate(chin, -2.04, -1.2, [k - .98, k, k + 1, k + 1.98], .008), 'armour'); tube_(f, 0, -.39, -3.38, -2.6, .03); })],
    [...two((s, i) => extra(ship.guns[i], f => { const x = 1.12 * s; coil(f, x, -.22, -1.8, .078); coil(f, x, -.22, -1.62, .09); coil(f, x, -.22, -1.44, .102); for (const a of [0, 2.09, 4.19]) f.add(brick(x + Math.cos(a) * .07, -.22 + Math.sin(a) * .07, -1.58, .018, .018, .6, .004), 'titan'); }, 1.12 * s, -.22, 0)), extra(null, f => { coil(f, 0, -.39, -3.1, .066); coil(f, 0, -.39, -2.96, .078); two(s => [-.13, .13].forEach(q => f.add(brick(.88 * s + q, .565, -.02, .03, .026, .9, .006), 'gun').add(brick(.88 * s + q, .581, -.02, .012, .008, .84, 0), 'lamp', { tint: MINT, glow: 1.7 }))); })],
    two((s, i) => extra(ship.wings[i], f => { const x = 1.94 * s, P = skin([eight(-.62, x, -.26, .035, .035, .012), eight(-.3, x, -.255, .075, .075, .026), eight(.6, x, -.235, .078, .08, .028), eight(1.12, x, -.215, .03, .03, .01)], true); f.add(wrap(P, steps(-.62, 1.12, 6), [0, 1, 2, 3, 4, 5, 6, 7, 8], -.004), 'gun', { crease: .8 }); for (const [a, c, k] of [[-.6, .1, 'armour'], [.12, 1.08, 'slate']]) f.add(plate(P, a, c, [7, 8, 9, 10, 11], .008), k); tube_(f, x, -.26, -1.27, -.4, .024); coil(f, x, -.26, -1.02, .062); coil(f, x, -.26, -.88, .072); f.add(brick(x, -.165, .3, .035, .12, .5, .008), 'gun'); }, wx * s, wy, wz)),
    two(s => extra(null, f => { const x = .88 * s; for (const u of [1, -1]) f.add(slab([[-2.46, .77], [-2.2, .745], [-.3, .71], [1.3, .74], [1.46, .77], [1.46, .82], [1.2, .865], [-.3, .885], [-2.2, .845], [-2.46, .815]], -.026, .026, .014, (z, y, h) => [x + u * .135 + h, y, z], true), 'slate').add(slab([[-2.1, .765], [-.3, .735], [-.3, .862], [-2.1, .826]], .02, .034, .008, (z, y, h) => [x + u * (.135 + h), y, z]), 'armour').add(slab([[-.26, .735], [1.2, .755], [1.2, .845], [-.26, .862]], .02, .034, .008, (z, y, h) => [x + u * (.135 + h), y, z]), 'armour').add(brick(x + u * .104, .8, -.6, .01, .03, 3.3, 0), 'lamp', { tint: MINT, glow: 1.5 }).add(brick(x + u * .13, .665, .3, .04, .15, .2, .01), 'gun').add(brick(x + u * .13, .665, 1.1, .04, .15, .2, .01), 'gun');
      f.add(lathe([[.02, -1.7], [.03, -1.6], [.042, 1.1], [.02, 1.2]], 8, off(x, .8)), 'lamp', { tint: '#e2fff8', glow: 2 }); coil(f, x, .8, -1.5, .185); coil(f, x, .8, -.8, .2); coil(f, x, .8, -.1, .21); }))]; // rails along the top of the engines
  /* late tech, one more pair for every level. Turrets: on the wing roots, the fins, the outer wings. Lightning coils: on the winglets, the engines, the wing leading edge */
  const turret = (f, x, y, z, r = .1) => { const o = (a, c, h) => [x + a, y + h, z - c]; f.add(lathe([[r * 1.25, -r * .5], [r * 1.25, -r * .15], [r * 1.12, 0], [r * .9, 0]], 12, o), 'gun', { crease: .8 }).add(lathe([[r * .98, 0], [r * .92, r * .42], [r * .55, r * .78], [0, r * .82]], 8, o), 'armour', { crease: .8 }).add(brick(x, y + r * .42, z - r * .7, r * .62, r * .5, r * .9, .012), 'slate'); for (const u of [-.18, .18]) f.add(lathe([[r * .1, -r * 2.7], [r * .13, -r * .8]], 6, off(x + u * r, y + r * .42, z)), 'steel').add(lathe([[0, -r * 2.8], [r * .16, -r * 2.8], [r * .16, -r * 2.5], [r * .1, -r * 2.45]], 6, off(x + u * r, y + r * .42, z)), 'lamp', { tint: '#c9ecff', glow: 1.7 }); };
  const VIOLET = '#b3a2ff', outer = (s, f) => extra(ship.wings[s > 0 ? 0 : 1], f, wx * s, wy, wz), onE = z => (a, k) => E(z + a, k);
  ship.tech = { ward: [two(s => extra(null, f => turret(f, 1.3 * s, .075, .02, .12))), two(s => extra(null, f => turret(f, 1.235 * s, 1.34, 1.62, .1))), two(s => outer(s, f => turret(f, 2.36 * s, -.085, .98, .1)))],
    arc: [two(s => outer(s, f => { for (const [z, r] of [[1.52, .085], [1.64, .105], [1.76, .085]]) coil(f, 2.725 * s, .5, z, r, VIOLET); f.add(lathe([[0, 1.32], [.04, 1.35], [.05, 1.4], [.03, 1.46]], 8, off(2.725 * s, .5)), 'lamp', { tint: '#efeaff', glow: 2.2 }); })), two(s => extra(null, f => { for (const z of [.74, 1.13]) { const n = f.parts.length; f.add(plate(onE(z), -.05, .05, [0, 1, 2, 3, 4, 5, 6, 7, 8], .05, { na: 1, gap: 0, bevel: .014, sink: 0 }), 'gun').add(plate(onE(z), -.014, .014, [0, 1, 2, 3, 4, 5, 6, 7, 8], .054, { na: 1, gap: 0, bevel: .002, sink: 0 }), 'lamp', { tint: VIOLET, glow: 1.8 }); for (const p of f.parts.slice(n)) p.side = s; } })), two(s => outer(s, f => { coil(f, 1.7 * s, -.05, .2, .08, VIOLET); coil(f, 2.1 * s, -.09, .54, .072, VIOLET); }))] };
  ship.arm = (guns, look, ward, arc) => { ship.kit.forEach((l, i) => l.forEach(m => { m.visible = i > 1 && guns >= i; })); ship.rack.forEach(m => { m.geometry = MISSILES[look]; }); for (const [l, v] of [[ship.tech.ward, ward], [ship.tech.arc, arc]]) l.forEach((pair, i) => pair.forEach(m => { m.visible = v > i; })); };
  /* the ship itself in the light, then whatever can be bolted on, with the ship and all of it in the light */
  unpainted.push(() => { measure(solids, solids); const more = list.filter(l => !solids.includes(l)); measure(more, list); measure(MISSILES.map((g, i) => [g, 0, 0, 0]), [[MISSILES[0], 0, 0, 0]], .6, [0, 0, 0]); });

  /* the shield: hexagons that light up in a ring from wherever you were hit */
  ship.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 14), shader(`varying vec3 vO,vN,vE; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vO,vN,vE; uniform vec3 uHit; uniform float uSince,uOn,uWarm;
    float hexes(vec2 p){ p.x*=1.1547; p.y+=mod(floor(p.x),2.)*.5; p=abs(fract(p)-.5); return abs(max(p.x*1.5+p.y,p.y*2.)-1.); }
    void main(){ vec3 o=normalize(vO); float rimv=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.4), d=acos(clamp(dot(o,normalize(uHit)),-1.,1.));
      vec2 q=vec2(atan(o.x,o.z)*2.9,o.y*4.6); float edge=smoothstep(.16,.02,hexes(q)), wave=exp(-pow((d-uSince*4.2)*2.4,2.))*exp(-uSince*1.5), hot=exp(-d*2.6)*exp(-uSince*4.);
      float a=(rimv*.42+edge*(.13+wave*1.1)+wave*.28+hot*.8)*uOn; vec3 c=mix(mix(vec3(.40,.95,.88),vec3(1.,.80,.42),uWarm),vec3(1.,.97,.86),clamp(wave+hot,0.,1.));
      gl_FragColor=vec4(c*a*(1.+wave*.7+hot*.6),a*.35); }`, { uHit: { value: new V3(0, 0, -1) }, uSince: { value: 9 }, uOn: { value: 0 }, uWarm: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ship.bubble.scale.set(3.3, 1.7, 3.9); ship.bubble.position.z = -.4; ship.bubble.renderOrder = 7; ship.bubble.frustumCulled = false; ship.add(ship.bubble);
  /* the bow wave when you charge while invincible: a hood of hot light streaming back from the nose */
  const hood = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(4.3 * Math.sqrt(i / 14), -5.8 + 7.2 * i / 14)), 48).rotateX(Math.PI / 2);
  ship.ram = new THREE.Mesh(hood, shader(`varying vec2 vQ; varying vec3 vN,vE; void main(){ vQ=uv; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; gl_Position=projectionMatrix*course(viewMatrix*w); }`, `
    varying vec2 vQ; varying vec3 vN,vE; uniform sampler2D uGrain; uniform float uOn;
    void main(){ float e=1.-abs(dot(normalize(vN),normalize(vE))), u=vQ.y, s=texture2D(uGrain,vec2(vQ.x*5.,u*.07-uTime*.55)).r*.65+texture2D(uGrain,vec2(vQ.x*12.,u*.14-uTime*1.2)).r*.5;
      float a=min(1.,(pow(e,2.)*2.3+.05)*smoothstep(1.,.6,u)*smoothstep(.34,.74,s+.22*(1.-u)))*uOn; vec3 c=mix(vec3(1.,.98,.90),mix(vec3(1.,.70,.26),vec3(1.,.90,.70),.5+.5*sin(uTime*5.+vQ.x*18.85)),smoothstep(.05,.6,u)); gl_FragColor=vec4(c*a*(1.+a*.7),a*.62); }`, { uGrain: { value: grainTex }, uOn: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ship.ram.renderOrder = 8; ship.ram.frustumCulled = false; ship.ram.visible = false; ship.add(ship.ram);
  ship.scale.setScalar(.94); scene.add(ship);
}
/* put every moving part where it belongs. push is boost, kick counts down after each gun fires */
ship.flex = (t, push, lift_, kick, missiles, bomb) => {
  const sweep = Math.min(1, push) * .56;
  ship.wings.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.set(0, -s * sweep, s * (clamp(lift_ * .012, -.1, .13) + .012 * Math.sin(t * 2.1))); });
  ship.canards.rotation.x = clamp(lift_ * -.05, -.45, .45); ship.guns.forEach((m, i) => { m.position.z = kick[i] * .3; });
  ship.petals.forEach(m => m.scale.set(1 + push * .2, 1 + push * .2, 1 - push * .06)); ship.rack.forEach((m, i) => { m.visible = i < missiles; }); ship.bomb.visible = bomb;
  ship.body.material.uniforms.uPush.value = Math.min(1, push);
};


/* ----- the same metalwork in numbers: missiles in flight, wingmen, and the star that turns you to chrome ----- */
const herdMetal = metalwork({ uTile: { value: 1.5 } }), missileHerds = MISSILES.map((g, i) => new Herd(g.clone(), herdMetal, i ? 60 : 24));
/* engine fire: a cloud of glowing gas, followed along the line of sight, so it has depth from every side, straight down the nozzle included. Bright cells sit in it where the gas overshoots and is squeezed together again */
const plumes = (() => {
  const max = 14, g = new THREE.CylinderGeometry(1, 1, 1, 12, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), fire = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), m4 = new THREE.Matrix4; g.setAttribute('iFire', fire);
  const m = new THREE.InstancedMesh(g, shader(`attribute vec4 iFire; flat varying vec3 vEye,vBig; flat varying vec4 vF; varying vec3 vP; void main(){ mat4 m=modelMatrix*instanceMatrix; vEye=(inverse(m)*vec4(cameraPosition,1.)).xyz; vBig=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz)); vP=position; vF=iFire; gl_Position=projectionMatrix*course(viewMatrix*m*vec4(position,1.)); }`, `
    flat varying vec3 vEye,vBig; flat varying vec4 vF; varying vec3 vP; uniform sampler2D uGrain; // vF: how hard it burns, a number of its own, where the nozzle ends, how many bright cells
    void main(){ vec3 o=vEye, d=vP-o; float A=dot(d.xy,d.xy), B=dot(o.xy,d.xy), C=dot(o.xy,o.xy)-1., out_=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-6), end=d.z>0.?(1.-o.z)/d.z:-o.z/min(d.z,-1e-6), t0=1., t1=max(min(out_,end),1.), dt=(t1-t0)/12., near=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), step_=dt*length(d*vBig); vec3 c=vec3(0.); float left=1., push=vF.x, tm=uTime+vF.y*7., see=o.z>vF.z?smoothstep(.80,.68,length(o.xy+d.xy*(vF.z-o.z)/min(d.z,-1e-5))):0.; // the walls of the nozzle hide what's inside it, unless you look in through its mouth
      vec3 hot=mix(vec3(1.,.74,.40),vec3(.46,.84,1.),push), cool=mix(vec3(1.,.27,.06),vec3(.10,.50,1.),push); float beat=.90+.06*sin(tm*83.)+.04*sin(tm*131.);
      for(int i=0;i<12;i++){ vec3 p=o+d*(t0+dt*(float(i)+near)); float s=clamp(p.z,0.,1.), r2=dot(p.xy,p.xy), cell=.5+.5*cos(s*vF.w*6.2832), R=mix(.50,.80,smoothstep(0.,.16,s))*(1.-s*.62), Rc=R*(.26+.22*cell)*(1.-s*.35), core=exp(-r2/(Rc*Rc))*(exp(-s*3.4)*(.55+1.9*cell*cell*smoothstep(0.,.08,s))+2.6*exp(-s*26.)), veil=exp(-r2/(R*R*.42))*(1.-s)*(1.-s)*(.75+.25*cell);
        float in_=p.z<vF.z?see:1., a=core*8.*in_, b=veil*.55*in_, k=(a+b)*step_, pass_=exp(-k); c+=left*(hot*a*3.1+cool*b*2.6)*step_*(k>.001?(1.-pass_)/k:1.); left*=pass_; } // front to back, so what's in front partly hides what's behind
      float stir=texture2D(uGrain,vec2(atan(vP.x,vP.y)*.32,vP.z*.5-tm*2.6)).r; c*=beat*(.72+.56*stir); if(c.r+c.g+c.b<.004) discard; gl_FragColor=vec4(c,(1.-left)*.8); }`, { uGrain: { value: grainTex } }, { ...PREMUL, transparent: true, depthWrite: false }), max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 5; m.count = 0; scene.add(m); const at = new THREE.Matrix4;
  return { m, n: 0, put(world, x, y, z, wide, long, push, seed, mouth, cells = 5) { if (this.n >= max) return; m4.makeScale(wide, wide, long).setPosition(x, y, z); m.setMatrixAt(this.n, at.multiplyMatrices(world, m4)); fire.setXYZW(this.n++, push, seed, mouth / long, cells); }, flush() { m.count = this.n; m.visible = this.n > 0; this.n = 0; m.instanceMatrix.needsUpdate = fire.needsUpdate = true; } };
})();
/* the escorts: a pilotless cousin of the ship, with a sensor where the cockpit would be */
const droneGeo = (() => {
  const f = new Forge, B = skin([[-1.34, [0, .002], [.01, 0], [.024, -.012], [.012, -.025], [0, -.026]], [-1.02, [0, .052], [.045, .047], [.112, -.005], [.06, -.06], [0, -.062]], [-.55, [0, .12], [.075, .112], [.188, 0], [.11, -.095], [0, -.1]], [-.1, [0, .168], [.09, .158], [.232, .01], [.14, -.105], [0, -.11]], [.4, [0, .162], [.09, .152], [.215, .02], [.14, -.095], [0, -.1]], [.74, [0, .138], [.075, .13], [.165, .03], [.11, -.07], [0, -.075]]]);
  const flat = (x, z, h) => [x, .005 + (x - .2) * .09 + h, z], le = x => -.36 + (x - .2) * .88, te = x => .6 + (x - .2) * .2, Q = (x, v) => [x, lerp(le(x), te(x), v)], pane = (a, b, c, d) => [Q(a, c), Q(b, c), Q(b, d), Q(a, d)], low = (x, z, h) => flat(x, z, -h);
  f.both(() => {
    f.add(wrap(B, steps(-1.33, .74, 7), [0, 1, 2, 3, 4], -.014), 'gun', { crease: .8 }).add(plate(B, -1.33, -1.1, [0, 1, 2], .003, { na: 2, gap: 0 }), 'titan', { way: [0, -.01] }).add(plate(B, -1.33, -1.1, [2, 3, 4], .003, { na: 2, gap: 0 }), 'titan', { way: [0, -.01] });
    f.add(plate(B, -1.08, -.72, [0, 1], .006, { na: 2 }), 'coal').add(plate(B, -.7, -.1, [.02, 1], .01), 'armour').add(plate(B, -1.08, [-.58, -.5], [1, 2], .008), 'armour').add(plate(B, [-.56, -.48], [.08, .16], [1, 2], .012), 'slate').add(plate(B, [.1, .18], .72, [1, 2], .012), 'armour').add(plate(B, -1.08, -.2, [2, 3], .008), 'slate').add(plate(B, -.18, .72, [2, 3], .008), 'coal').add(plate(B, -1.08, .72, [3, 4], .006), 'slate').add(plate(B, -.08, .72, [.62, 1, 1.25], .014), 'armour');
    f.add(plate(B, -.98, -.6, [1.86, 2.02], .012, { gap: 0, bevel: .002 }), 'lamp', { tint: MINT, glow: 1.3 });
    f.add(slab([[.12, -.44], [.24, -.36], [.4, -.18], [.4, .6], [.12, .6]], -.022, .02, .012, flat), 'gun').add(slab([Q(.2, 0), Q(1.12, 0), Q(1.12, 1), Q(.2, 1)], -.012, .012, .011, flat, true), 'gun');
    f.add(slab(pane(.24, 1.1, .015, .17), 0, .02, .008, flat), 'titan', { way: unit([1, 0, .88]) }).add(slab(pane(.26, .6, .2, .72), 0, .022, .008, flat), 'armour').add(slab(pane(.615, .86, .2, .72), 0, .022, .008, flat), 'slate').add(slab(pane(.875, .93, .2, .72), 0, .022, .008, flat), 'amber').add(slab(pane(.945, 1.1, .2, .72), 0, .022, .008, flat), 'armour').add(slab(pane(.3, 1.08, .76, .98), 0, .018, .007, flat), 'slate').add(slab(pane(.26, 1.08, .03, .97), 0, .02, .01, low), 'slate').add(slab(pane(.3, 1.06, .177, .193), 0, .015, .001, flat), 'lamp', { tint: MINT, glow: 1.5 });
    const t = (A, C) => { const d = unit([C[0] - A[0], C[1] - A[1], 0]); return (u, z, h) => [A[0] + d[0] * u + d[1] * h, A[1] + d[1] * u - d[0] * h, z]; }, T = t([.15, .13], [.36, .5]), W = t([1.11, .08], [1.2, .3]);
    f.add(slab([[0, .12], [0, .72], [.42, .9], [.42, .56]], -.01, .01, .003, T, true), 'gun'); for (const s of [1, -1]) f.add(slab([[.03, .19], [.03, .5], [.4, .74], [.4, .585]], .004, .018, .007, (u, z, h) => T(u, z, h * s)), 'armour').add(slab([[.03, .53], [.03, .7], [.4, .875], [.4, .76]], .004, .015, .006, (u, z, h) => T(u, z, h * s)), 'slate'); f.add(slab([[0, .44], [0, .82], [.23, .94], [.23, .72]], -.01, .01, .007, W, true), 'slate').add(brick(1.2, .31, .9, .022, .03, .1, .006), 'lamp', { tint: MINT, glow: 2.2 });
    f.add(lathe([[0, -.76], [.012, -.76], [.013, -.8], [.027, -.8], [.029, -.7], [.018, -.69], [.018, -.3]], 8, off(.44, -.045)), 'steel', { way: [.44, -.045] }).add(brick(.44, -.04, -.06, .075, .07, .6, .02), 'slate').add(lathe([[.03, -.42], [.034, -.4], [.034, -.34], [.03, -.33]], 8, off(.44, -.045)), 'coal'); // guns
    f.add(pipe([[.19, .11, -.1], [.215, .1, .1], [.2, .1, .55], [.15, .08, .74]], .011), 'steel');
  });
  gear(f, lift_(0, .15, 0), -.055, -.06, .11, .74, 41, { cell: .06, tall: .035 });
  f.add(lathe([[0, -.09], [.045, -.075], [.066, -.03], [.068, .02]], 12, (x, y, z) => [x, -.095 + z, -y - .82]), 'glass', { crease: .3 }).add(lathe([[.072, -.03], [.08, -.02], [.08, .03]], 12, (x, y, z) => [x, -.09 + z, -y - .82]), 'steel');
  f.add(lathe([[.158, .68], [.162, .7], [.162, .76], [.146, .78]], 12, off(0, .02)), 'steel', { way: [0, .02], crease: .8 }); const cone = (z, k) => { const a = k / 9 * TAU, r = lerp(.148, .108, clamp((z - .78) / .24, 0, 1)); return [Math.cos(a) * r, .02 - Math.sin(a) * r, z]; }; for (let i = 0; i < 9; i++) f.add(plate(cone, .775, 1.02, [i + .06, i + .5, i + .94], .008, { na: 2, gap: 0, bevel: .005, sink: .008 }), 'burnt', { hue: blued(.76, 1.02) });
  [[[.104, 1.015], [.13, .8], '#7a4a34', .4], [[.13, .8], [.1, .7], '#ff8a40', 1.3], [[.1, .7], [0, .69], '#ffe0b8', 2.8]].forEach(([p, q, col, g]) => f.add(lathe([p, q], 14, off(0, .02)), 'lamp', { tint: col, glow: g, soot: 1 })); f.add(lathe([[.14, .78], [.1, 1.012]], 12, off(0, .02)), 'coal');
  return f.done();
})();
const wingmen = new Herd(droneGeo, herdMetal, 10);
const starMetal = metalwork(), dropHerds = {}; starMetal.uniforms.uIron.value = 1;
for (const [k, [parts]] of Object.entries(pickups)) { const f = new Forge; if (k === 'iron') parts.forEach(([g]) => f.add(raw(g), 'steel', { crease: 2 })); dropHerds[k] = new Herd(k === 'iron' ? f.done() : fuse(parts), k === 'iron' ? starMetal : steady, 8); }
unpainted.push(() => measure([[droneGeo, 0, 0, 0]], [[droneGeo, 0, 0, 0]], 1.8, [0, .1, -.15]));
const chores = []; // what can wait. Enemies and the like are built and measured one at a time while the title is up, so the game itself is ready sooner
