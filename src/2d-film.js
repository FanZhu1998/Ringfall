/* ==========================================================================
   THE FILM
   How the scene becomes a picture:
   1. the scene goes onto film that holds light far brighter than white
   2. whatever is brighter than white spills over into its surroundings
   3. sunlight is followed through the gaps between things, and through the fine
      dust round the rings, which explosions and beams light up as well
   4. everything racing past is smeared for as long as the shutter is open
   5. the film's own curve, the sector's colours, a vignette and moving grain
   Slower devices get the same film with less of each. See STOCKS and `watch`.
   ========================================================================== */
const view = { dist: 12, fov: 58, unit: .02, w: 11, top: 7, bottom: -5.6, dpr: 1, planet: [-.2, .1, .4], tall: 0, fly: 0, px: new THREE.Vector2(1, 1) }; // framing: how far the ship can roam and where the camera sits
/* most: how sharp the 3D picture ever gets, as a share of the screen's own sharpness (the last step always runs at full sharpness, and brings the detail back up).
   bloom: how many times the light spreads. light: grain of the volumetric light (1/light of the picture), rays: its steps towards the sun, mist: through the dust.
   ice: share of each kind of ring ice, dust: of the smallest. smear: how many times the motion blur looks along the way things move, at most */
const STOCKS = [
  { cost: .62, most: .74, bloom: 0, light: 0, rays: 0, mist: 0, ice: [.45, .5, .4], dust: .35, smear: 0 },
  { cost: .8, most: .74, bloom: 4, light: 5, rays: 12, mist: 0, ice: [.7, .7, .7], dust: .6, smear: 7 },
  { cost: 1, most: .80, bloom: 5, light: 4, rays: 14, mist: 0, ice: [.9, .9, 1], dust: .85, smear: 12 },
  { cost: 2, most: 1, bloom: 6, light: 3, rays: 20, mist: 9, ice: [1, 1, 1], dust: 1, smear: 18 }
];
const DISTANT = `float distant(float a){ return a<-.5?clamp(-8.-a,.12,3.)*100.:min(100./max(a,.0001)-20.,4000.); }`; // reads the distance back out of the fourth channel
const film = { level: 0, scale: 1, drive: 0 }; // scale: how much of that sharpness is in use right now. It moves a little all the time, see `pace`. drive: how far you fly while the shutter is open
{
  const type = HDR ? THREE.HalfFloatType : THREE.UnsignedByteType, sheet = o => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, ...o });
  film.full = sheet({ depthBuffer: true, samples: HDR ? HDR > 1 ? HDR : 0 : 4 });
  film.mips = Array.from({ length: 6 }, () => sheet()); film.light = sheet(); film.rays = sheet(); lens.rays.u.uScene.value = film.full.texture;
  const px = () => ({ value: new THREE.Vector2(1, 1) }), tex = t => ({ value: t || null }), uFit = film.fit = px(), uEdge = px(); // the picture may fill only part of the film: how much of it, and where the last pixel inside is
  lens.rays.u.uFit = uFit;

  /* spreading: halve the picture again and again, then add the halves back together from the smallest up. The first step only lets through what is brighter than white, and notes where the sky is open */
  const squeeze = first => pass(`uniform sampler2D uTex; uniform vec2 uPx${first ? ',uFit,uEdge' : ''};
    ${first ? `vec4 T(float x, float y){ vec4 c=texture2D(uTex,min(vUv*uFit+vec2(x,y)*uPx,uEdge)); vec3 l=c.rgb*c.rgb; float m=max(l.r,max(l.g,l.b)), k=clamp(m-.62,0.,.9); k=k*k/1.8; if(!(m<1e5)) return vec4(0.); return vec4(min(l*max(k,m-1.07)/max(m,.0001),vec3(40.)),clamp(1.-abs(c.a)*6.,0.,1.)); }
    vec4 W(vec4 q){ return vec4(q.rgb,1.)/(1.+max(q.r,max(q.g,q.b))); }` : 'vec4 T(float x, float y){ return texture2D(uTex,vUv+vec2(x,y)*uPx); }'}
    void main(){ vec4 a=T(-2.,2.),b=T(0.,2.),c=T(2.,2.),d=T(-2.,0.),e=T(0.,0.),f=T(2.,0.),g=T(-2.,-2.),h=T(0.,-2.),i=T(2.,-2.),j=T(-1.,1.),k=T(1.,1.),l=T(-1.,-1.),m=T(1.,-1.);
      vec4 A=(j+k+l+m)*.25, B=(a+b+d+e)*.25, C=(b+c+e+f)*.25, D=(d+e+g+h)*.25, E=(e+f+h+i)*.25;
      ${first ? 'vec4 s=W(A)*.5+(W(B)+W(C)+W(D)+W(E))*.125; gl_FragColor=vec4(s.rgb/s.a,A.a); }' : 'gl_FragColor=A*.5+(B+C+D+E)*.125; }'}`, { uTex: tex(), uPx: px(), ...(first && { uFit, uEdge }) });
  const first = squeeze(true), rest = squeeze(false);
  const spread = pass(`uniform sampler2D uTex; uniform vec2 uPx; uniform float uAmount; vec3 T(float x, float y){ return texture2D(uTex,vUv+vec2(x,y)*uPx).rgb; }
    void main(){ gl_FragColor=vec4((T(0.,0.)*4.+(T(-1.,0.)+T(1.,0.)+T(0.,-1.)+T(0.,1.))*2.+T(-1.,-1.)+T(1.,-1.)+T(-1.,1.)+T(1.,1.))*uAmount/16.,0.); }`, { uTex: tex(), uPx: px(), uAmount: { value: 1 } },
  { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true });

  /* volumetric light */
  const beam = pass(COMMON + DISTANT + `uniform sampler2D uPic,uSky; uniform sampler3D uSmoke; uniform mat3 uCam; uniform vec2 uTan,uShape,uFit; uniform vec3 uEye,uSunOn; uniform ivec2 uSteps; uniform float uTravel,mist,shaft,uJump;
    void main(){
      vec3 d=uCam*vec3((vUv*2.-1.)*uTan,-1.); float len=length(d); d/=len; float near=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+uJump), z=distant(texture2D(uPic,vUv*uFit).a), reach=min(z*len,420.), s=max(dot(d,sun),0.); vec3 sum=vec3(0.);
      if(uSunOn.z>0.){ // walk from here to the sun and see how much of the way is open sky
        vec2 go=(uSunOn.xy-vUv)/float(uSteps.x), at=vUv+go*near; float open_=0., w=1., all=0.; for(int i=0;i<uSteps.x;i++){ vec2 in_=step(abs(at-.5),vec2(.5)); open_+=mix(.75,texture2D(uSky,at).a,in_.x*in_.y)*w; all+=w; w*=1.02; at+=go; }
        open_/=all; vec2 a=(vUv-uSunOn.xy)*uShape; float r=length(a); a/=max(r,.001); float ray=texture(uSmoke,vec3(a*.62+.5,uTime*.004+uTravel/4600.)).r*.6+texture(uSmoke,vec3(a*1.7,.3-uTime*.006)).r*.4; // the dust isn't even, so neither are the shafts
        ray=mix(1.,.30+1.5*smoothstep(.36,.64,ray),smoothstep(.02,.16,r)); sum+=lin(sunCol)*open_*open_*ray*(pow(s,3.5)*.20+pow(s,12.)*.32+pow(s,90.)*.12)*uSunOn.z*shaft*(1.-exp(-reach*.014)); }
      if(uSteps.y>0){ // the mist: only the part of the line of sight that runs through the layer
        float y=uEye.y+9., top=9., a=0., b=min(reach,340.); if(d.y<0.){ a=max(0.,(top-y)/d.y); b=min(b,-y/d.y); } else if(y>top) b=0.; else b=min(b,(top-y)/max(d.y,.0001));
        if(b>a){ float left=1., n=float(uSteps.y); vec3 day=lin(sunCol)*(.07+.55*pow(s,5.)+1.9*pow(s,40.))+lin(haze)*.10;
          for(int i=0;i<uSteps.y;i++){ float u=(float(i)+near)/n, t=a+(b-a)*u*u, dt=(b-a)*(2.*u+.08)/n; vec3 p=uEye+d*t; float k=max(t/len-10.,0.); p+=uCam[0]*uBend*k*k; // straighten the course out again
            float h=max(p.y+9.,0.); vec3 w=texture(uSmoke,vec3(p.x*.0104,h*.03-uTime*.005,(uTravel-p.z)*48./4600.)).rgb; float thick=(max(w.r*.66+w.g*.34-.42,0.)*6.+.07)*exp(-h*.40)*mist*dt*.034; vec3 glow=day;
            for(int j=0;j<LAMPS;j++){ float pw; lampDir(j,p,pw); glow+=uShine[j]*pw*.55; }
            sum+=glow*thick*left; left*=exp(-thick*1.3); } } }
      gl_FragColor=vec4(sum*(1.-uFlare),min(z,400.)*.01); }`, { ...U, ...M, uPic: tex(film.full.texture), uSky: tex(film.mips[0].texture), uSmoke: { value: smokeTex }, uCam: { value: new THREE.Matrix3 }, uTan: px(), uShape: px(), uFit, uEye: { value: new V3 }, uSunOn: { value: new V3 }, uSteps: { value: new THREE.Vector2(8, 8) }, uJump: { value: 0 } });

  /* motion blur, at half the sharpness, since it's blurred anyway. The way everything goes at a spot is the same, only how far differs: the nearer, the further. What flies along with you isn't part of it.
     The answer is the smeared colour and how much of the picture it takes the place of. swift: how far something that near comes while the shutter is open, as a share of the way from the vanishing point */
  film.swept = sheet();
  const sweep = pass(`uniform sampler2D uPic; uniform vec2 uFit,uEdge,uDot; uniform vec3 uGo; uniform ivec2 uSmear; uniform float uSeed; float swift(float a){ a=max(a,0.); return a/(100.+(uGo.z-20.)*a); }
    void main(){ vec4 here=texture2D(uPic,min(vUv*uFit,uEdge)); gl_FragColor=vec4(0.); if(here.a<-.5) return;
      vec2 go=(vUv-.5)*uGo.z+uGo.xy; float lim=1./(11.+uGo.z), own=min(swift(here.a),lim), most=own, dots=length(go/uDot), jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588238,vec2(.06711056,.00583715)))); if(dots*lim<1.2) return;
      bool fast=uGo.z>.8; if(fast) for(int i=0;i<4;i++) own=max(own,min(swift(texture2D(uPic,clamp(vUv+vec2(i<2?-1.2:1.2,i%2==0?-1.2:1.2)*uDot,0.,1.)*uFit).a),lim)); most=own; // the edge of something quick is as quick as the rest of it
      for(int i=0;i<uSmear.y;i++) most=max(most,min(swift(texture2D(uPic,clamp(vUv+go*lim*((float(i)+jit)/float(uSmear.y)-.5),0.,1.)*uFit).a),lim)); // is anything quicker about to sweep over this spot?
      float far_=dots*most; if(far_<1.2) return;
      int n=int(clamp(far_*.5,3.,float(uSmear.x))); vec3 mine=min(here.rgb,1e3), sum=vec3(0.); float cover=0.; mine*=mine; // whatever passes over this spot covers it for a part of the time. For the rest, it shows what's there
      for(int i=0;i<n;i++){ float t=((float(i)+jit)/float(n)-.5)*most; vec4 q=texture2D(uPic,min(clamp(vUv+go*t,0.,1.)*uFit,uEdge)); float reach=max(own,min(swift(q.a),lim)), w=q.a<-.5||!(q.r+q.g+q.b<1e5)?0.:clamp((reach*.5-abs(t))/(reach*.2)+.3,0.,1.); if(w>0.) sum+=q.rgb*q.rgb*w; cover+=w; }
      sum+=mix(mine,sum/max(cover,.01),fast?smoothstep(.45,.9,own/most)*min(cover,1.):0.)*(float(n)-cover); // but what races past itself never stands still in the smear
      float share=max(smoothstep(1.2,3.5,own*dots),min(cover/float(n)*5.,1.)*smoothstep(1.2,3.5,far_)); /* where nothing passes, the sharp picture stays */ gl_FragColor=vec4(sqrt(sum/float(n))*share,share); }`, { uPic: tex(film.full.texture), uFit, uEdge, uDot: { value: new THREE.Vector2(1, 1) }, uGo: { value: new V3 }, uSmear: { value: new THREE.Vector2(0, 4) }, uSeed: { value: 0 } });

  /* the film's own curve and the sector's colours turn every brightness into another one. That's the same sum all over the picture, so it's done once
     for 32 x 32 x 32 colours, side by side in one small picture, and looked up there. Roots are stored, up to 4 times white */
  film.table = new THREE.WebGLRenderTarget(1024, 32, { depthBuffer: false });
  const grade = pass(`uniform vec3 lo,hi; uniform float con,sat;
    /* mid-tones pass straight through, darks sink a little, brights roll off towards white (after Uchimura) */
    vec3 curve(vec3 x){ vec3 toe=.22*pow(x/.22,vec3(1.33)), high=1.-.468*exp(-2.137*(x-.532)), a=1.-smoothstep(0.,.22,x), b=step(.532,x); return toe*a+x*(1.-a-b)+high*b; }
    void main(){ vec2 at=floor(gl_FragCoord.xy); vec3 c=vec3(mod(at.x,32.),at.y,floor(at.x/32.))/31.*2.; c=sqrt(curve(c*c)); float y=dot(c,vec3(.30,.59,.11)); c=mix(vec3(y),c,sat); c=mix(c,c*c*(3.-2.*c),con); c+=(lo-.5)*(1.-y)*(1.-y)*.62+(hi-.5)*y*y*.5; gl_FragColor=vec4(c,1.); }`, { lo: M.lo, hi: M.hi, con: M.con, sat: M.sat });

  /* developing it, at the screen's full sharpness. There are three versions of this step: plain, plain with a finer lens for fast devices, and one with a blast bending the picture */
  const develop = (lensed, fine) => pass(`uniform sampler2D uPic,uBloom,uLight,uRays,uOpen,uTable; uniform vec2 uGrid,uAt,uShape,uFit,uEdge,uDot; uniform vec4 uShock,uVeil; uniform vec3 uTone,uSunOn,sunCol; uniform float uFull,uSeed,uSharp,expo; uniform vec2 uGlow; uniform ivec2 uSmear; uniform sampler2D uSwept; uniform vec4 uRip[3];
    vec3 raw(vec2 p){ return texture2D(uPic,min(p*uFit,uEdge)).rgb; }${lensed ? '' : DISTANT}

    vec3 pic(vec2 p){ ${lensed ? 'p=1.-abs(1.-abs(p)); ' : ''}vec3 c=raw(p); if(!(c.r+c.g+c.b<1e5)) return vec3(0.); return c*c; }
    vec3 graded(vec3 c){ c=min(c*15.5,30.999); float k=floor(c.b); vec2 at=vec2((c.r+.5)/1024.,(c.g+.5)/32.); return mix(texture2D(uTable,at+vec2(k*.03125,0.)).rgb,texture2D(uTable,at+vec2((k+1.)*.03125,0.)).rgb,c.b-k); }
    void main(){
      vec2 p=vUv, k=vUv-.5; vec3 c;
      ${lensed ? `vec2 d=(vUv-uAt)*uShape; float r=length(d); vec2 n=d/max(r,.0001)/uShape; float q=(r-uShock.x)/uShock.y, front=q>0.?exp(-q*q*5.):exp(-q*q*.4), push=min(uShock.z*front,r*.36)-uTone.z*r*exp(-r*r*4.); if(push<0.){ vec2 e=n+vec2(n.x<0.?-1e-4:1e-4,n.y<0.?-1e-4:1e-4); e=(step(0.,e)-vUv)/e; float room=max(min(e.x,e.y),1e-4); push=-room*(1.-exp(push/room)); } /* sucked in, but never past the edge of the picture */ p=vUv-n*push; vec2 h=n*min(uShock.z*front,r*.3)*.14;
      c=vec3(pic(p-h).r,pic(p).g,pic(p+h).b); if(uShock.w>.002){ float jit=fract(52.98292*fract(dot(gl_FragCoord.xy,vec2(.0671106,.0058372)))); for(int i=1;i<9;i++) c+=pic(p-n*(r*uShock.w*(float(i)-jit)/8.)); c/=9.; } // uneven steps, or single pieces of ice turn into strings of beads
      vec3 ray=texture2D(uRays,vUv).rgb*uTone.y; c+=ray*ray*.9+ray*.12+vec3(.55,.78,1.)*front*front*uShock.z*3.;` : `for(int i=0;i<3;i++){ if(uRip[i].w<=0.) break; vec2 q=(p-uRip[i].xy)*uShape; float r=length(q), b=(r-uRip[i].z)/(uRip[i].z*.20+.004); p-=q/max(r,1e-4)/uShape*(b>0.?exp(-b*b*4.):exp(-b*b*.7))*uRip[i].w; } p=clamp(p,0.,1.);
      vec4 here=texture2D(uPic,min(p*uFit,uEdge)); bool still=true; c=here.rgb; if(!(c.r+c.g+c.b<1e5)) c=vec3(0.);
      if(uSmear.x>0&&here.a>-.5){ vec4 b=(texture2D(uSwept,p+vec2(-2.,-1.)*uDot)+texture2D(uSwept,p+vec2(1.,-2.)*uDot)+texture2D(uSwept,p+vec2(2.,1.)*uDot)+texture2D(uSwept,p+vec2(-1.,2.)*uDot))*.25; c=c*(1.-b.a)+b.rgb; still=b.a<.5; } // what the motion blur made of this spot
      ${fine ? 'if(still){ vec2 o=k*dot(k,k)*.006; c.r=min(raw(p-o).r,1e3); c.b=min(raw(p+o).b,1e3); }' : ''}
      if(still&&uSharp>0.){ vec3 l=raw(p-vec2(uDot.x,0.)), r=raw(p+vec2(uDot.x,0.)), u=raw(p+vec2(0.,uDot.y)), d=raw(p-vec2(0.,uDot.y)), lo_=min(c,min(min(l,r),min(u,d))), hi_=max(c,max(max(l,r),max(u,d))); c=clamp(c+(c*4.-l-r-u-d)*uSharp,lo_,hi_); } // what the enlarging took away: every edge back to as steep as it was, but never beyond
      c*=c;`}
      if(uFull>.5){ c+=texture2D(uBloom,p).rgb*uGlow.x${lensed ? '*.7' : ''};
        ${fine ? 'float z=min(distant(here.a)*.01,4.), all=.0001; vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec4 q=texture2D(uLight,p+vec2(i<2?-.9:.9,i==0||i==2?-.9:.9)*uGrid); float w=1./(.03+abs(q.a-z)); s+=q.rgb*w; all+=w; } c+=s/all*uGlow.y;' : 'c+=texture2D(uLight,p).rgb*uGlow.y;'}
        if(uSunOn.z>0.){ vec2 g=(p-uSunOn.xy)*uShape; if(abs(g.y)<.12) c+=mix(sunCol*sunCol,vec3(.30,.62,1.),.55)*texture2D(uOpen,uSunOn.xy).a*uSunOn.z*smoothstep(.56,.48,max(abs(uSunOn.x-.5),abs(uSunOn.y-.5)))*(exp(-abs(g.y)*110.-abs(g.x)*3.2)*.42+exp(-abs(g.y)*34.-g.x*g.x*9.)*.07); } } // a streak across the glass, for as long as the sun is really in view
      ${lensed ? 'c=mix(c,uVeil.rgb*uVeil.rgb,uVeil.a)*uTone.x*uTone.x;' : ''}
      vec2 v=k*vec2(min(1.15,uShape.x*.9+.35),1.); c*=expo*(1.-.50*smoothstep(.10,.52,dot(v,v)));
      c=graded(sqrt(max(c,0.)));
      vec3 g=fract(vec3(gl_FragCoord.xyx+uSeed*vec3(7.,3.,7.))*vec3(.1031,.1030,.0973)); g+=dot(g,g.yxz+33.33); vec2 two=fract((g.xx+g.yz)*g.zy); c+=(two.x+two.y-1.)*(.021-.011*c.g);
      gl_FragColor=vec4(c,1.); }`, { ...lens.glass.u, uSunOn: beam.u.uSunOn, sunCol: M.sunCol, uOpen: tex(film.mips[3].texture), uTable: tex(film.table.texture), expo: M.expo, uPic: tex(film.full.texture), uBloom: tex(film.mips[0].texture), uLight: tex(film.light.texture), uRays: tex(film.rays.texture), uFit, uEdge, uGrid: film.grid, uDot: film.dot, uFull: film.lit, uSeed: film.seed, uSharp: film.sharp, uGlow: film.glow, uSmear: film.smear, uSwept: tex(film.swept.texture), uRip: { value: ripples } });
  Object.assign(film, { go: sweep.u.uGo, smear: sweep.u.uSmear, grid: px(), dot: px(), lit: { value: 0 }, seed: { value: 0 }, sharp: { value: 0 }, glow: { value: new THREE.Vector2(.42, .32) } }); // glow: how much of the spilled light and of the light in the air shows
  const plainPrint = develop(false, false), finePrint = develop(false, true), blastPrint = develop(true, false);

  /* cut the film to size: at the start, when the window changes and when the level changes. Changing `scale` alone costs nothing, it just uses less of the same film */
  film.size = () => {
    const s = STOCKS[film.level], big = gl.getDrawingBufferSize(phase2), W = Math.max(8, Math.round(big.x * s.most)), H = Math.max(8, Math.round(big.y * s.most)), n = film.full; n.setSize(W, H); n.scissorTest = true;
    const many = HDR ? Math.min(HDR > 1 ? HDR : 0, film.level < 3 || W * H > 1.5e6 ? 2 : 4) : 4; if (n.samples !== many) { n.samples = many; n.dispose(); }
    let w = W, h = H; film.mips.forEach((m, i) => { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); if (i < s.bloom) m.setSize(w, h); else m.setSize(4, 4); });
    const q = s.light || W; film.light.setSize(Math.max(4, Math.round(W / q)), Math.max(4, Math.round(H / q))); film.rays.setSize(W >> 2, H >> 2); if (s.smear) film.swept.setSize(W >> 1, H >> 1); else film.swept.setSize(4, 4);
    ship.fine.visible = film.level > 0;
    film.grid.value.set(1 / film.light.width, 1 / film.light.height); film.lit.value = s.bloom ? 1 : 0; beam.u.uSteps.value.set(s.rays, s.mist);
  };
  /* everything painted on the sky goes where the camera goes */
  const phase2 = new THREE.Vector2, dir = new V3, invQ = new THREE.Quaternion, turned = { value: new V3 }, phase = new V3;
  function aim(W, H) {
    const t = Math.tan(cam.fov * Math.PI / 360), u = sky.material.uniforms, [y0, high, rad] = view.planet, yaw = y0 + (view.pan || 0), up = high + (view.lift || 0); u.uCam.value.setFromMatrix4(cam.matrixWorld); u.uTan.value.set(t * cam.aspect, t); U.uRes.value.set(W, H); U.uPx.value = H / 2 / t;
    for (const [m, y, e, r] of [[planet, yaw, up, rad], [moon, yaw + rad * 1.32, up + rad * 1.0, rad * .075]]) {
      const a = y - U.uTurn.value; dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); m.position.copy(cam.position).addScaledVector(dir, 2000); m.scale.setScalar(2000 * r * 1.4); m.lookAt(cam.position); m.updateMatrixWorld();
      if (m === planet) placeGlobe(a, r); spun(turned, phase.set(litAt.x, litAt.y, M.phase.value).normalize(), (view.pan || 0) - U.uTurn.value); m.material.uniforms.uToSun.value.copy(turned.value).applyQuaternion(invQ.copy(m.quaternion).invert());
    }
  }
  film.shoot = () => {
    if (film.dry) return; // for tests: move everything, draw nothing
    const s = STOCKS[film.level], n = film.full, W = Math.max(8, Math.round(n.width * film.scale)), H = Math.max(8, Math.round(n.height * film.scale)); n.viewport.set(0, 0, W, H); n.scissor.set(0, 0, W, H); uFit.value.set(W / n.width, H / n.height); uEdge.value.set((W - .5) / n.width, (H - .5) / n.height); film.dot.value.set(1 / W, 1 / H); film.sharp.value = film.level < 2 ? 0 : lerp(.10, .24, smooth(1, .5, W / view.px.x)); cam.updateMatrixWorld(); placeSun(); spun(U.sun, sunAt, -U.uTurn.value); spun(U.lamp, lampAt, -U.uTurn.value); planet.material.uniforms.uSpin.value = .1 + U.uTime.value * .0011;
    wedge.look(); belt.slide(G.travel, s.ice, H / 2 / Math.tan(cam.fov * Math.PI / 360)); swarm.slide(G.travel, s.dust * (calm ? .4 : 1));
    { const e = cam.matrixWorldInverse.elements, t = Math.tan(cam.fov * Math.PI / 360) * 2, S = calm ? 0 : film.drive, far = clamp(S / 3, 0, 1); film.go.value.set(e[8] * S / t / cam.aspect, e[9] * S / t, e[10] * S); film.smear.value.set(S > (film.level < 3 ? .8 : .15) ? Math.round(s.smear * lerp(.6, 1, film.scale) * (1 + .6 * far)) : 0, Math.round((film.level > 1 ? 4 : 3) * (1 + .75 * far))); } // slower devices only do it while you boost. The longer the smear, the closer it has to look
    aim(W, H); mixLight(); if (!(film.shots = (film.shots || 0) % 6)) mirror.pass.draw(mirror); film.shots++; gl.setRenderTarget(film.full); gl.render(scene, cam);
    if (s.bloom) {
      const m = film.mips; first.u.uTex.value = n.texture; first.u.uPx.value.set(1 / n.width, 1 / n.height); first.draw(m[0]);
      const t = Math.tan(cam.fov * Math.PI / 360), b = beam.u, v = dir.copy(U.sun.value).transformDirection(cam.matrixWorldInverse), ahead = -v.z; b.uCam.value.setFromMatrix4(cam.matrixWorld); b.uTan.value.set(t * cam.aspect, t); b.uShape.value.set(cam.aspect, 1); b.uEye.value.copy(cam.position); b.uSunOn.value.set(.5 + v.x / Math.max(.05, ahead) / t / cam.aspect * .5, .5 + v.y / Math.max(.05, ahead) / t * .5, smooth(.15, .5, ahead) * (1 - U.uFlare.value)); b.uJump.value = calm ? 0 : (b.uJump.value + .618034) % 1; beam.draw(film.light);
      for (let i = 1; i < s.bloom; i++) { rest.u.uTex.value = m[i - 1].texture; rest.u.uPx.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); rest.draw(m[i]); }
      gl.autoClear = false; for (let i = s.bloom - 1; i > 0; i--) { spread.u.uTex.value = m[i].texture; spread.u.uPx.value.set(1 / m[i].width, 1 / m[i].height); spread.u.uAmount.value = i === s.bloom - 1 ? .62 : .78; spread.draw(m[i - 1]); } gl.autoClear = true;
    }
    grade.draw(film.table); film.seed.value = sweep.u.uSeed.value = calm ? 0 : U.uTime.value * 60 % 61; if (film.smear.value.x && !lens.on) { sweep.u.uDot.value.copy(film.dot.value); sweep.draw(film.swept); } if (lens.on) lens.rays.draw(film.rays); else lens.glass.u.uShape.value.set(cam.aspect, 1); (lens.on ? blastPrint : film.level > 2 ? finePrint : plainPrint).draw(null);
  };
}
function frame() {
  const w = innerWidth, h = innerHeight, a = w / h, tall = view.tall = clamp((1.15 - a) / .65, 0, 1);
  view.dist = lerp(11.5, 15.5, tall); view.fov = lerp(58, 70, tall);
  view.w = lerp(11, 5.8, tall); view.top = lerp(6.6, 8.6, tall); view.bottom = -5.6;
  view.planet = [lerp(-.36, -.09, tall), lerp(.06, .10, tall), lerp(.33, .27, tall)]; // yaw, height, angular radius
  view.unit = 2 * view.dist * Math.tan(view.fov * Math.PI / 360) / h;
  const W = Math.floor(w * view.dpr), H = Math.floor(h * view.dpr); if (canvas.width !== W || canvas.height !== H || gl.getPixelRatio() !== view.dpr) gl.setDrawingBufferSize(w, h, view.dpr); view.px.set(W, H); // even the same size again would wipe the picture
  cam.aspect = a; cam.updateProjectionMatrix(); film.size(); nebula.size();
}

/* ----- lights that things in the scene throw on everything near them. Only the few that matter most are used ----- */
const lampList = [];
/* from here, reaching so far, in this colour, this strong. A line of light runs on by dx, dy, dz */
function shine(x, y, z, reach, c, power, dx = 0, dy = 0, dz = 0) { if (z > -230 && power > .02) lampList.push([power * reach / (45 - Math.min(z, 0)), x, y, z, reach, c, power, dx, dy, dz]); }
function setLamps() {
  lampList.sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < LAMPS; i++) { const l = lampList[i], s = U.uShine.value[i]; if (!l) { s.set(0, 0, 0); continue; } const [, x, y, z, reach, c, power, dx, dy, dz] = l; U.uFrom.value[i].set(x, y, z, reach); U.uAlong.value[i].set(dx, dy, dz); s.set(c[0] * c[0], c[1] * c[1], c[2] * c[2]).multiplyScalar(power); }
  lampList.length = 0;
}
