/* ==========================================================================
   THE NEBULA
   What stands behind everything: gas and dust light years deep, and a few hot
   stars that light it from inside. It is a real volume. For every spot of sky
   a ray is followed through it: gas shines where starlight reaches it, dust
   blocks the view, and a bright skin forms where the light eats into the dust.
   That's far too much work for every frame, so each sector's sky is painted
   once, a small tile at a time: first a quick rough one, then in full, and
   while you fly the next sector's is painted ahead.
   ========================================================================== */
const SCREEN = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/* a full-screen drawing step into a texture (or, with no target, onto the screen) */
function pass(frag, uniforms, rest = {}) {
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader: 'precision highp sampler3D; varying vec2 vUv;' + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...rest }));
  m.frustumCulled = false; s.add(m); gl.compile(s, cam); return { u: uniforms, m: m.material, draw(target = null) { gl.setRenderTarget(target); gl.render(s, cam); } };
}
/* a block of tiling gradient noise in four sizes, coarse in red to finest in the last channel. Folded in half it makes billows with sharp creases */
const smokeTex = (() => {
  let seed = 7; const chance = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; // always the same noise, or the skies would come out differently every time
  const n = 64, d = new Uint8Array(n ** 3 * 4);
  [4, 8, 16, 32].forEach((cells, channel) => {
    const g = new Float32Array(cells ** 3 * 3), at = [], next = [], w = [], f = [];
    for (let i = 0; i < g.length; i += 3) { const a = chance() * TAU, z = chance() * 2 - 1, r = Math.sqrt(1 - z * z); g[i] = Math.cos(a) * r; g[i + 1] = Math.sin(a) * r; g[i + 2] = z; }
    for (let i = 0; i < n; i++) { const q = i * cells / n + .25 * cells / n, k = Math.floor(q), t = q - k; at.push(k); next.push((k + 1) % cells); f.push(t); w.push(t * t * t * (t * (t * 6 - 15) + 10)); }
    const dot = (x, y, z, a, b, c) => { const i = ((z * cells + y) * cells + x) * 3; return g[i] * a + g[i + 1] * b + g[i + 2] * c; };
    for (let z = 0, o = channel; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
      const X = at[x], Y = at[y], Z = at[z], x1 = next[x], y1 = next[y], z1 = next[z], a = f[x], b = f[y], c = f[z], u = w[x], v = w[y];
      const lo = lerp(lerp(dot(X, Y, Z, a, b, c), dot(x1, Y, Z, a - 1, b, c), u), lerp(dot(X, y1, Z, a, b - 1, c), dot(x1, y1, Z, a - 1, b - 1, c), u), v), hi = lerp(lerp(dot(X, Y, z1, a, b, c - 1), dot(x1, Y, z1, a - 1, b, c - 1), u), lerp(dot(X, y1, z1, a, b - 1, c - 1), dot(x1, y1, z1, a - 1, b - 1, c - 1), u), v);
      d[o] = clamp(.5 + lerp(lo, hi, w[z]) * .72, 0, 1) * 255;
    }
  });
  const t = new THREE.Data3DTexture(d, n, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
})();

/* one for each palette, in the same order. Shape first:
   seed: which stretch of the noise. stars: direction in degrees, distance and strength of the hot ones inside. dust: height of the banks, how much it varies, how rough,
   how it slopes towards you. gas: haze, curtains, how thin those are, scale. hole: a bubble blown clear, by direction, distance and radius. lane: dark lanes in front: amount,
   how narrow, middle and spread. towers: x, z, height and radius of up to three pillars. glow: light from all round on the dust.
   Then colour: hot gas close to the stars, cool gas in two hues that share the sky between them, the dust, the glare of the core, and the empty sky. Each has its strength, and the power it is raised to: more means more contrast. dim: how bright it all is. Skies stay dark, so that a fight stands out against them */
const sky3 = (az, el, r, w) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new V4(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r, -Math.cos(a) * Math.cos(e) * r, w); };
const NEBULAE = [
  { seed: [.13, .42, .77], stars: [[5, 20, 3.2, 1], [-13, 25, 3.7, .5]], dust: [.42, .85, .95, .14], gas: [.16, .9, .08, 1], hole: [4, 19, 3.2, .55], lane: [.8, 5, 1.5, .8], towers: [], glow: .10,
    hot: ['#3bcaed', 1.45, 1.5], cool: ['#ff9351', '#f96682', 1.15, 4.2], dustC: ['#e4a578', .42], core: ['#ddffff', .45, 3.5], empty: '#080f16', turn: .4, dim: .72 },
  { seed: [.61, .12, .37], stars: [[11, 26, 3, 1.2], [-9, 24, 3.7, .5]], dust: [.18, .55, .95, .12], gas: [.2, .8, .085, 1], hole: [9, 24, 3, .55], lane: [.7, 5, 1.4, .9], towers: [[-.45, -3.1, 1.25, .2], [.22, -3.5, .95, .15], [.85, -3.3, .8, .17]], glow: .09,
    hot: ['#ffb85f', 1.7, 1.7], cool: ['#ff5139', '#dd396c', 1.1, 4.6], dustC: ['#dd8258', .36], core: ['#fff5d5', .36, 6], empty: '#110a0d', turn: 1.2, dim: .56 },
  { seed: [.31, .72, .17], stars: [[-4, 21, 2.7, 1], [12, 14, 4.2, .8]], dust: [-.5, .5, .8, .12], gas: [.02, 1.5, .045, 1.25], hole: [-2, 18, 3, .8], lane: [.5, 6, 1.4, 1], towers: [], glow: .05,
    hot: ['#33d5e1', 1.8, 1.5], cool: ['#397df8', '#2cb4cf', 1.5, 1.9], dustC: ['#5899b4', .25], core: ['#e4ffff', .5, 3], empty: '#070d15', turn: 2, dim: .58 },
  { seed: [.83, .27, .52], stars: [[4, 17, 3, 1.3], [-8, 22, 3.4, .8], [14, 24, 3.6, .5]], dust: [-.1, .6, .9, .12], gas: [.3, 1, .1, .9], hole: [4, 17, 3, .25], lane: [.8, 5, 1.2, .8], towers: [], glow: .07,
    hot: ['#add8ff', 2, .72], cool: ['#5187ff', '#9566f9', 1.3, 2.6], dustC: ['#728cbd', .22], core: ['#ffffff', .75, 1.2], empty: '#0a0d18', turn: 2.8, dim: .60 },
  { seed: [.07, .91, .23], stars: [[3, 20, 3.2, 1.1], [7, 18, 3.3, .5]], dust: [.05, .7, .95, .12], gas: [.22, .9, .085, 1], hole: [4, 19, 3.2, .72], lane: [1, 5, 1.2, .9], towers: [], glow: .08,
    hot: ['#ffad8c', 1.7, 1.35], cool: ['#f53ead', '#9551ff', 1.15, 4.4], dustC: ['#bd72bd', .3], core: ['#fff2e4', .5, 4], empty: '#0d0915', turn: 3.6, dim: .60 }
];
const nebula = { pane: { value: new V4(-.56, -.035, 1 / 1.12, 1 / .84) }, fade: { value: 0 }, dip: { value: 0 }, front: 0, moods: [-1, -1], fine: [false, false], job: null, going: 0, rate: 1 }; // pane: which part of the sky the sheets cover: left and bottom edge, one over width and height, in radians
{
  const VOLUME = `uniform sampler3D uVol; uniform vec4 uWin; uniform vec3 uSeed; uniform vec4 uStar[3],uBody,uGas,uHole,uLane,uCol[3]; uniform float uAmb;
    #define NEAR 1.7
    #define FAR 5.4
    #define GRID vec3(64.,48.,40.)
    vec4 vol(vec3 p){ return texture(uVol,p)*2.-1.; }
    vec4 A,B,C,Wp; float big,det,R,hole;
    /* how deep inside solid dust p is. Below 0: how far outside */
    float body(vec3 p, bool fine_){
      vec3 q=p*.20*uGas.w+uSeed; Wp=vol(q*.41+.31); q+=Wp.xyz*.15; A=vol(q); B=vol(q*3.3+Wp.yzx*.09); C=fine_?vol(q*11.7+B.xyz*.05):vec4(0.);
      big=A.x*.60+A.y*.32+A.z*.16; det=B.x*.36+B.y*.22+B.z*.13+C.x*.13+C.y*.08+C.z*.05; float bill=abs(B.x)*.40+abs(B.y)*.28+abs(B.z)*.15+abs(C.x)*.15+abs(C.y)*.09+abs(C.z)*.04;
      float e=uBody.x+(Wp.y*.7+big)*uBody.y+det*uBody.z*.5-bill*uBody.z*.55-p.y+uBody.w*(p.z+3.3);
      for(int i=0;i<3;i++) if(uCol[i].w>0.){ vec2 o=p.xz-uCol[i].xy-vec2(Wp.x,Wp.z)*.35-big*.10; float h=p.y/uCol[i].z, r=uCol[i].w*(1.15-.55*h+.35*smoothstep(.75,.95,h))*smoothstep(1.08,.92,h+big*.12); e=max(e,(r-length(o)+det*uBody.z*.30-bill*uBody.z*.42)*1.2); }
      R=length(p-uHole.xyz); hole=smoothstep(uHole.w*.55,uHole.w*1.25,R+big*.5+det*.12); e-=(1.-hole)*.6;
      if(fine_&&e>-.12&&e<.16){ vec4 f=vol(q*35.+C.yzx*.06); e+=(f.x*.034+f.y*.02+f.z*.011-abs(f.x)*.022)*uBody.z; } return e; }
    vec3 ray(vec2 u){ float az=mix(uWin.x,uWin.y,u.x), el=mix(uWin.z,uWin.w,u.y); return vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); }`;
  const shape = { uVol: { value: smokeTex }, uWin: { value: new V4 }, uSeed: { value: new V3 }, uStar: { value: [0, 1, 2].map(() => new V4) }, uBody: { value: new V4 }, uGas: { value: new V4 }, uHole: { value: new V4 }, uLane: { value: new V4 }, uCol: { value: [0, 1, 2].map(() => new V4) }, uAmb: { value: 0 } };
  const type = HDR ? THREE.HalfFloatType : THREE.UnsignedByteType, target = o => new THREE.WebGLRenderTarget(4, 4, { type, depthBuffer: false, ...o });
  /* first, coarsely, how much dust lies between every place in the volume and each of the stars. The volume's slices lie side by side in one picture, 8 across and 5 up */
  const shadow = target(); shadow.setSize(512, 240);
  const cast = pass(VOLUME + `void main(){ vec2 c=floor(gl_FragCoord.xy/GRID.xy), u=gl_FragCoord.xy/GRID.xy-c; float t=NEAR*pow(FAR/NEAR,(c.x+c.y*8.+.5)/GRID.z); vec3 p=ray(u)*t, dep=vec3(0.);
      for(int k=0;k<3;k++) if(uStar[k].w>0.){ vec3 l=uStar[k].xyz-p; float r=length(l), st=min(r,1.6)/9.; l/=r; for(int h=0;h<9;h++) dep[k]+=smoothstep(-.02,.12,body(p+l*(float(h)+.5)*st,false))*st; }
      gl_FragColor=vec4(exp(-dep*3.6),1.); }`, shape);
  const march = frag => VOLUME + `uniform sampler2D uShadow; uniform float uTurnA; uniform ivec2 uSteps;
    vec3 seen(vec3 p){ float t=length(p), s=log(t/NEAR)/log(FAR/NEAR)*GRID.z-.5, i=clamp(floor(s),0.,GRID.z-2.), f=clamp(s-i,0.,1.); vec3 d=p/t; vec2 u=(vec2(atan(d.x,-d.z),asin(d.y))-uWin.xz)/(uWin.yw-uWin.xz); u=clamp(u,.5/GRID.xy,1.-.5/GRID.xy);
      vec3 a=texture2D(uShadow,(vec2(mod(i,8.),floor(i/8.))+u)/vec2(8.,5.)).rgb; i+=1.; return mix(a,texture2D(uShadow,(vec2(mod(i,8.),floor(i/8.))+u)/vec2(8.,5.)).rgb,f); }
    /* gas hangs in thin curtains: seen edge-on they are bright lines, seen flat they hardly show. Smaller ones hang in the bigger ones. Call it after body */
    float gas(vec3 p){
      float z=uGas.z, f1=A.x*.75+A.y*.30+B.x*.17+B.y*.08+C.x*.05, f2=A.y*.62-A.z*.35+Wp.x*.3+B.y*.19+C.y*.05+.05, f3=B.x*.6-B.z*.5+A.w*.4+C.z*.15;
      float s1=exp(-f1*f1/(z*z)), s2=exp(-f2*f2/(z*z*.7)), s3=exp(-f3*f3/(z*z*2.2)), wisp=.45+.8*abs(C.x*.6+B.w*.5)+.5*max(det,0.), q=(R+big*.55+det*.16-uHole.w)/(uHole.w*.14);
      float haze_=smoothstep(-.25,.65,big+det*.5), silk=(s1*(.35+.9*s3)+s2*(.25+.9*s3)*.8)*wisp*smoothstep(-.7,.25,big+Wp.z*.4);
      return (haze_*haze_*uGas.x+silk*uGas.y+exp(-q*q)*wisp*uGas.y*.8)*mix(.10,1.,hole); }
    float lane(vec3 p){ float f=A.y*.5+Wp.x*.45+B.z*.22+B.w*.10+C.y*.07, v=(p.y-uLane.z)/uLane.w; return uLane.x*smoothstep(1.,.35,abs(f)*uLane.y-det*.5+v*v)*smoothstep(-.35,.15,big+B.x*.3); }
    void main(){
      vec3 d=ray(vUv); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uTurnA*vec2(37.3,17.9),vec2(.06711056,.00583715)))+uTurnA*.618), t=NEAR+j*.06, T=1.; vec3 s=vec3(0.);
      for(int i=0;i<uSteps.x;i++){
        vec3 p=d*t; float e=body(p,true), g=gas(p), n=lane(p), D=smoothstep(-.005,.085,e), dt=(e<0.?clamp(-e*.5,.0105,.070):.0125)*t*.32*(.8+.4*fract(j+float(i)*.618))*float(uSteps.y); t+=dt; if(t>FAR) break; g*=1.-D;
        vec3 I=vec3(0.), to=vec3(0.); for(int k=0;k<3;k++) if(uStar[k].w>0.){ vec3 l=uStar[k].xyz-p; float r2=dot(l,l); I[k]=uStar[k].w/(.05+r2); to+=l*inversesqrt(r2)*I[k]; }
        vec3 see=clamp(seen(p+normalize(to+1e-4)*.045),0.,1.); float far_=dot(I,see), ion=dot(I,see*see*see*see*sqrt(see)); /* harder light is stopped sooner */
        float rim_=D*(1.-D)*4., x=ion/(1.+ion*.16), hot=smoothstep(.35,3.2,ion/(g*1.7+rim_*2.6+.32)), em=g*x*1.05+rim_*x*3.4, ao=0.; if(D>.02) ao=clamp((e-body(p+vec3(.03,.10,.06),false))*3.6+.10,0.,1.);
        s+=T*dt*vec3(em*hot,em*(1.-hot),D*(far_*(.5+ao)+ao*uAmb)*4.5+g*(.05+far_*.12)+n*(1.-D)*far_*.35);
        float T0=T; T*=exp(-dt*(D*26.+g*.55+n*4.)); for(int k=0;k<3;k++) if(uStar[k].w>0.){ float at=dot(uStar[k].xyz,d); if(at>t-dt&&at<=t){ vec3 o=uStar[k].xyz-d*at; float q=dot(o,o); s.x+=T0*uStar[k].w*(.0016/(q+.0011)+.012/(q+.05)); } } // a halo round each star, if it isn't behind anything
        if(T<.012) break; }
      ${frag} }`;
  const store = HDR ? 'gl_FragColor=vec4(s,T);' : 'gl_FragColor=vec4(sqrt(s*.45),T);'; // without the range for bright light, roots keep the dark parts smooth
  const paint = pass(march(store), { ...shape, uShadow: { value: shadow.texture }, uTurnA: { value: 0 }, uSteps: { value: new THREE.Vector2(130, 1) } }, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 1 });
  /* then the colours, which turn it into a finished sheet */
  const c3 = () => ({ value: new THREE.Color }), ink = pass(`uniform sampler2D uRaw; uniform vec4 uWin,uPow,uGain; uniform vec3 hot,coolA,coolB,dustC,core,empty; uniform float uPhase,uCore;
    void main(){ vec2 q=.8/vec2(textureSize(uRaw,0)); vec4 n=texture2D(uRaw,vUv)*.36+(texture2D(uRaw,vUv+vec2(q.x,q.y*.4))+texture2D(uRaw,vUv-vec2(q.x,q.y*.4))+texture2D(uRaw,vUv+vec2(-q.x*.4,q.y))+texture2D(uRaw,vUv+vec2(q.x*.4,-q.y)))*.16; /* a touch of softness takes the grain out */ ${HDR ? '' : 'n.rgb=n.rgb*n.rgb/.45;'} vec2 a=mix(uWin.xz,uWin.yw,vUv); float z=smoothstep(-.35,.35,sin(a.x*3.1+a.y*2.3+uPhase)*.5+sin(a.x*1.3-a.y*4.1)*.4), k=max(n.x-uCore,0.); n=max(n,0.);
      vec3 c=hot*hot*pow(n.x,uPow.x)*uGain.x+mix(coolA*coolA,coolB*coolB,z)*pow(n.y,uPow.y)*uGain.y+dustC*dustC*pow(n.z,1.25)*uGain.z+core*core*k*k*uGain.w; c=c*uPow.z+empty*empty; c/=1.+c*.42;
      c=sqrt(c); c=mix(c,c*c*(3.-2.*min(c,1.)),.35); float y=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(y),c,1.12),0.); float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); gl_FragColor=vec4(c+(r-.5)/255.,n.w); }`,
    { uRaw: { value: null }, uWin: shape.uWin, uPow: { value: new V4 }, uGain: { value: new V4 }, hot: c3(), coolA: c3(), coolB: c3(), dustC: c3(), core: c3(), empty: c3(), uPhase: { value: 0 }, uCore: { value: 0 } });
  const raw = target(), rough = target(), sheets = [0, 1].map(() => target({ wrapS: THREE.MirroredRepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); nebula.sheets = sheets; raw.scissorTest = true;

  /* cut the sheets to the shape of the window. A tall screen sees a narrow piece of sky, so it gets it sharper */
  const small = matchMedia('(pointer: coarse)').matches;
  nebula.size = () => {
    const wide = clamp(Math.atan(Math.tan(view.fov * Math.PI / 360) * cam.aspect) + .2, .5, 1.1), w = wide > .75 ? small ? 1536 : 2048 : 1088, high = .80, h = Math.round(w * high / wide / 2 / 16) * 16; if (raw.width === w && nebula.wide === wide) return;
    if (nebula.wide && Math.abs(wide - nebula.wide) < .06) return; nebula.wide = wide; nebula.dip.value = lerp(.10, 0, view.tall); shape.uWin.value.set(-wide, wide, -.035, -.035 + high); nebula.pane.value.set(-wide, -.035 - nebula.dip.value, .5 / wide, 1 / high); // wide screens don't see far up, so there it all stands a little lower
    raw.setSize(w, h); rough.setSize(w >> 2, h >> 2); for (const s of sheets) s.setSize(w, h); nebula.moods.fill(-1); nebula.job = null; if (nebula.at >= 0) { const at = nebula.at; nebula.at = -1; nebula.show(at, true); }
  };
  function pose(i) {
    const n = NEBULAE[i]; shape.uSeed.value.set(...n.seed); shape.uBody.value.set(...n.dust); shape.uGas.value.set(...n.gas); shape.uHole.value.copy(sky3(...n.hole)); shape.uLane.value.set(...n.lane); shape.uAmb.value = n.glow;
    for (let k = 0; k < 3; k++) { shape.uStar.value[k].copy(n.stars[k] ? sky3(...n.stars[k]) : ZERO4); shape.uCol.value[k].set(...(n.towers[k] || [0, 0, 1, 0])); }
  }
  const ZERO4 = new V4(0, 0, 0, 0);
  function print(i, from, to) {
    const n = NEBULAE[i], u = ink.u; u.uRaw.value = from.texture; u.hot.value.set(n.hot[0]); u.coolA.value.set(n.cool[0]); u.coolB.value.set(n.cool[1]); u.dustC.value.set(n.dustC[0]); u.core.value.set(n.core[0]); u.empty.value.set(n.empty); u.uPow.value.set(n.hot[1], n.cool[2], n.dim, 0); u.uGain.value.set(n.hot[2], n.cool[3], n.dustC[1], n.core[2]); u.uCore.value = n.core[1]; u.uPhase.value = n.turn;
    ink.draw(to); gl.setRenderTarget(null);
  }
  const back = () => 1 - nebula.front, turnTo = (k, now) => { nebula.front = k; nebula.going = now ? 0 : 1; if (now) nebula.fade.value = k; };
  const tell = () => nebula.sets.value.set(...nebula.moods); // the stars want to know as well
  /* a rough version in one go, for right now */
  function sketch(i) { pose(i); cast.draw(shadow); paint.u.uSteps.value.set(72, 2); paint.u.uTurnA.value = 0; paint.m.blendAlpha = 1; paint.draw(rough); const k = back(); print(i, rough, sheets[k]); nebula.moods[k] = i; nebula.fine[k] = false; tell(); return k; }
  /* this is the sky to show. now: no fading over */
  nebula.show = (i, now) => { nebula.wish = [i, now]; };
  function grant([i, now]) {
    if (nebula.at === i) { if (now) turnTo(nebula.front, true); return; } nebula.at = i; const k = nebula.moods.indexOf(i); if (nebula.job && nebula.job.i !== i) nebula.job = null;
    turnTo(k >= 0 ? k : sketch(i), now); if (!nebula.fine[nebula.front] && !nebula.job) nebula.job = { i, tile: 0, turn: 0 };
  };
  /* and this one comes next: paint it while there's time */
  nebula.ahead = i => { nebula.soon = i; };
  const TURNS = HDR ? 3 : 1;
  /* a little work every frame: size is how many dots across a tile is */
  nebula.work = (dt, size = 128, tiles = 1) => {
    if (nebula.wish) { const w = nebula.wish; nebula.wish = null; grant(w); }
    const f = nebula.fade; if (nebula.going) { const k = nebula.front; f.value = clamp(f.value + (k ? 1 : -1) * dt / .55, 0, 1); if (f.value === k) nebula.going = 0; }
    if (!nebula.job) { const i = nebula.soon, k = nebula.moods.indexOf(i); if (nebula.going || !(i >= 0) || k >= 0 && nebula.fine[k] || !nebula.fine[nebula.front]) return; nebula.job = { i, tile: 0, turn: 0 }; }
    const j = nebula.job; if (!j.size) { j.size = size; pose(j.i); cast.draw(shadow); gl.setRenderTarget(null); return; }
    if (j.turn < TURNS) {
      const across = Math.ceil(raw.width / j.size), all = across * Math.ceil(raw.height / j.size); gl.autoClear = false; paint.u.uSteps.value.set(130, 1); paint.u.uTurnA.value = j.turn; paint.m.blendAlpha = 1 / (j.turn + 1);
      for (let n = 0; n < tiles && j.tile < all; n++, j.tile++) { raw.scissor.set(j.tile % across * j.size, Math.floor(j.tile / across) * j.size, j.size, j.size); paint.draw(raw); }
      gl.autoClear = true; gl.setRenderTarget(null); if (j.tile >= all) { j.tile = 0; j.turn++; } return;
    }
    if (nebula.going) return; // wait for the last change of sky to finish
    const k = back(); print(j.i, raw, sheets[k]); nebula.moods[k] = j.i; nebula.fine[k] = true; tell(); if (j.i === nebula.at) turnTo(k); nebula.job = null;
  };
  nebula.finish = () => { for (let n = 0; n < 4000 && (nebula.wish || nebula.job || nebula.going || !nebula.fine[nebula.front]); n++) nebula.work(1, 256, 4); }; // all at once, for tests
  canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { nebula.moods.fill(-1); nebula.job = null; const i = nebula.at; nebula.at = -1; if (i >= 0) nebula.show(i, true); }));
}

/* ----- the sky: the nebula's sheet, the sun, a thin glow of dust along the horizon, and only a faint gleam below the rings ----- */
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(`
  uniform mat3 uCam; uniform vec2 uTan; varying vec3 vDir;
  void main(){ vDir=uCam*vec3(position.xy*uTan,-1.); gl_Position=vec4(position.xy,1.,1.); }`, `
  uniform sampler2D uSheetA,uSheetB,uGrain; uniform vec3 deep; uniform float uFade,uTurn; uniform vec4 uPane,uDawn; varying vec3 vDir;
  vec4 gas(vec2 a){ vec2 u=(a-uPane.xy)*uPane.zw; return uFade<=0.?textureLod(uSheetA,u,0.):uFade>=1.?textureLod(uSheetB,u,0.):mix(textureLod(uSheetA,u,0.),textureLod(uSheetB,u,0.),uFade); }
  void main(){
    vec3 d=normalize(vDir); float e=d.y, el=asin(clamp(e,-1.,1.)), az=atan(d.x,-d.z)+uTurn, s=max(dot(d,sun),0.), g=max(dot(d,uDawn.xyz),0.);
    vec4 n=gas(e<0.?vec2(az*.7+1.4,.78+el*.6):vec2(az,el)); vec3 c=n.rgb*n.rgb; float y=dot(c,vec3(.3,.6,.1));
    c*=1.+(texture2D(uGrain,vec2(az,el)*5.3).r-.47)*.8*smoothstep(.0,.12,y); if(e<0.) c=c*.13+deep*deep; /* threads too fine for the sheet. Below the rings there's another piece of sky, far dimmer: it must never look like a reflection */
    c+=(c*3.4+.010)*vec3(.62,.78,1.)*(.18+pow(g,4.)*1.5)*uDawn.w; // a blast lights up the gas behind it
    c+=sunCol*sunCol*(smoothstep(.99985,.99992,s)*14.+pow(s,9000.)*2.2+pow(s,900.)*.13+pow(s,80.)*.022+pow(s,9.)*.008);
    c=sqrt(c); c=mix(c,haze+sunCol*pow(s,24.)*.3,exp(-abs(e)*(e<0.?9.:15.))*.9);
    c=mix(c,mix(vec3(.50,.70,1.),vec3(1.)*1.06,pow(g,3.)),uFlare); gl_FragColor=vec4(c,0.); }`,
  { uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uSheetA: { value: nebula.sheets[0].texture }, uSheetB: { value: nebula.sheets[1].texture }, uGrain: { value: grainTex }, uPane: nebula.pane, uFade: nebula.fade }, { depthWrite: false }));
sky.renderOrder = 100; sky.frustumCulled = false; scene.add(sky);

/* stars: most of them faint, a few bright ones with the spikes a telescope gives them, and a young cluster in the heart of each nebula. Dust hides them */
{
  const n = 2100, own = 70, all = n + own * NEBULAE.length, p = new Float32Array(all * 3), q = new Float32Array(all * 4), hues = ['#ffb784', '#ffd9b0', '#fff1dc', '#ffffff', '#dbe8ff', '#a9c8ff'].map(c => new THREE.Color(c)), tint_ = new Float32Array(all * 3), mark = new Float32Array(all);
  for (let i = 0; i < all; i++) {
    const set = i < n ? -1 : Math.floor((i - n) / own), c = set < 0 ? null : NEBULAE[set].stars[(i - n) % own % 5 ? 0 : 1], r = Math.sqrt(-2 * Math.log(1 - rand(0, .998))) * (c ? .055 : 0), w = rand(TAU);
    const az = c ? c[0] * Math.PI / 180 + Math.cos(w) * r : rand(-Math.PI, Math.PI), e = c ? c[1] * Math.PI / 180 + Math.sin(w) * r * .8 : Math.asin(rand(.01, .98)) * (i % 5 === 4 ? -1 : 1), mag = rand() ** (c ? 2.4 : 5), big = mag > (c ? .82 : .93);
    p.set([Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)], i * 3); q.set([big ? lerp(9, 24, rand() ** 2) : 1.15 + mag * 1.7, big ? 1 : 0, big ? 1 : .24 + mag * .9, rand(TAU)], i * 4);
    const h = c ? hues[3 + Math.floor(rand(3))] : hues[Math.floor(rand(6))]; tint_.set([h.r, h.g, h.b], i * 3); mark[i] = set;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(q, 4)); g.setAttribute('aTint', new THREE.BufferAttribute(tint_, 3)); g.setAttribute('aSet', new THREE.BufferAttribute(mark, 1));
  const stars = new THREE.Points(g, shader(`
    attribute vec4 aStar; attribute vec3 aTint; attribute float aSet; uniform sampler2D uSheetA,uSheetB; uniform vec4 uPane; uniform vec2 uSets,uRes; uniform float uFade,uTurn,uDip,star; varying vec3 vC; varying float vBig;
    void main(){ float c=cos(uTurn),s=sin(uTurn), el=asin(position.y); vec3 o=position; if(aSet>=0.){ el-=uDip; o=vec3(o.xz*cos(el)/max(length(o.xz),.001),sin(el)).xzy; } vec3 p=vec3(o.x*c+o.z*s,o.y,o.z*c-o.x*s);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.); gl_Position.z=gl_Position.w*.9999; vBig=aStar.y;
      vec2 u=(vec2(atan(position.x,-position.z),el)-uPane.xy)*uPane.zw; float open_=el<0.?.5:mix(textureLod(uSheetA,u,0.).a,textureLod(uSheetB,u,0.).a,uFade), set=aSet<0.?1.:mix(uSets.x==aSet?1.:0.,uSets.y==aSet?1.:0.,uFade);
      vC=aTint*aTint*aStar.z*star*set*mix(sqrt(clamp(open_,0.,1.)),1.,aSet<0.?0.:.6)*smoothstep(.015,.10,abs(position.y))*(.85+.15*sin(uTime*(1.+aStar.x*.3)+aStar.w)); if(set<=0.) gl_Position=vec4(2.,2.,2.,1.);
      gl_PointSize=aStar.x*max(uRes.y,uRes.x)/900.; }`, `
    varying vec3 vC; varying float vBig;
    void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q), a; if(vBig<.5) a=smoothstep(1.,.15,r); else { vec2 k=max(1.-abs(q),0.), w=abs(q)*22.; a=exp(-r*r*90.)*3.+(exp(-w.x)*pow(k.y,3.)+exp(-w.y)*pow(k.x,3.))*.75+.16*pow(max(1.-r,0.),4.); }
      vec3 c=sqrt(vC*a); float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c,min(m,1.)*.8); }`, { uSheetA: sky.material.uniforms.uSheetA, uSheetB: sky.material.uniforms.uSheetB, uPane: nebula.pane, uFade: nebula.fade, uDip: nebula.dip, uSets: nebula.sets = { value: new THREE.Vector2(-9, -9) } }, { ...PREMUL, depthWrite: false }));
  stars.renderOrder = 105; stars.frustumCulled = false; scene.add(stars);
}

/* ----- what a polished hull mirrors: the whole sky in one small picture, all the way round, with the rings below. Its smaller copies are blurred, for rougher surfaces -----
   Light in it adds up as it is. Where the nebula's sheet ends it's mirrored, so there is gas behind you too */
const mirror = new THREE.WebGLRenderTarget(256, 128, { type: HDR ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
mirror.pass = pass(COMMON + `uniform sampler2D uSheetA,uSheetB; uniform vec3 iceA,iceB; uniform float uFade,uTurn; uniform vec4 uPane;
  void main(){ float az=(vUv.x-.5)*6.2831853, el=(vUv.y-.5)*3.14159265; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); float s=max(dot(d,sun),0.), e=abs(el);
    vec2 u=(vec2(az+uTurn,el)-uPane.xy)*uPane.zw; vec3 g=mix(textureLod(uSheetA,u,4.2).rgb,textureLod(uSheetB,u,4.2).rgb,uFade), up=g*g*smoothstep(1.35,.60,el)*1.7+.004;
    up+=lin(sunCol)*(pow(s,220.)*3.+pow(s,24.)*.16+pow(s,5.)*.03); up=mix(up,lin(haze),exp(-e*11.)*.85);
    float x=d.x/max(-d.y,.05), bands=.5+.5*sin(x*3.1)*sin(x*1.27+1.); vec3 down=lin(mix(iceA,iceB*.45,bands))*(uDayL*.62+.01)*(.35+.65*smoothstep(-.02,-.35,d.y)); down=mix(down,lin(haze),exp(-e*9.)*.7);
    gl_FragColor=vec4(mix(down,up,smoothstep(-.012,.012,el)),1.); }`, { ...U, ...M, uSheetA: sky.material.uniforms.uSheetA, uSheetB: sky.material.uniforms.uSheetB, uPane: nebula.pane, uFade: nebula.fade });
