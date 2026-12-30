/* ==========================================================================
   THE ENGINES' FIRE
   There's no air out here, so nothing glows but the gas itself: no halo round
   the ship and no bow wave. Every nozzle throws a jet of plasma straight back,
   and all the jets there are, the wingmen's too, take two instanced draw calls:
   - the body: a tube along each jet. For every dot the light of all the gas
     along that line of sight is worked out in one go, so it has depth from
     every side
   - the threads: up to two thousand streaks of gas, each as long as the way it
     flies while the shutter is open. The graphics chip knows where every one
     of them is without being told
   Gas stays where it was thrown out, so the jets bend as you steer and wind
   round each other as you roll. Boost makes them longer, hotter and faster.
   ========================================================================== */
const jets = (() => {
  const JETS = 5, LAGS = 8, THREADS = 2600, KEEP = 40, FAST = 83; // FAST: how quickly the gas leaves. The ship leans into a turn at just the angle that goes with it
  const list = (n, f) => ({ value: Array.from({ length: n }, f) }), uJet = list(JETS, () => new V4), uBurn = list(JETS, () => new V4), uWake = list(JETS * LAGS / 2, () => new V4), uFlow = { value: 0 }, uKick = { value: 0 }, uMany = { value: new V3(1, 1, 1) };
  const GAS = `
#define JETS ${JETS}
#define LAGS ${LAGS}
uniform vec4 uJet[JETS],uBurn[JETS],uWake[JETS*LAGS/2]; uniform float uFlow; // uJet: where the nozzle is, and how wide. uBurn: how long the jet is, how hard the engine works, a number of its own, how bright. uWake: how far off the straight line the gas is by now
vec2 wake(int j, int i){ i=clamp(i,0,LAGS-1); vec4 w=uWake[j*(LAGS/2)+i/2]; return i%2==0?w.xy:w.zw; }
/* the middle of jet j, u of the way down it */
vec3 jet(int j, float u){ float k=clamp(u,0.,1.)*float(LAGS-1); int i=min(int(k),LAGS-2); float f=k-float(i); vec2 a=wake(j,i-1), b=wake(j,i), c=wake(j,i+1), d=wake(j,i+2); return vec3(uJet[j].xy+b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a))),uJet[j].z+u*uBurn[j].x); }
vec3 along(int j, float u){ return normalize(jet(j,min(u+.05,1.))-jet(j,max(u-.05,0.))); }
/* what colour it burns: harder means hotter, from amber through white to blue */
vec3 burns(vec3 idle, vec3 full, float push){ vec3 w=vec3(max(idle.r,full.b)*.92)*vec3(1.,.95,.93); return push<.35?mix(idle,w,push/.35):mix(w,full,smoothstep(.35,.95,push)); }
/* with nothing around to hold it, the gas swells a little as it gets out, then thins away */
float wide(int j, float u){ return uJet[j].w*(.74+.40*smoothstep(0.,.09,u))*(1.-.62*u); }`;

  /* the body */
  const rings = 22, sides = 12, at = [0, 0, 0], ix = [], tube = new THREE.InstancedBufferGeometry(); for (let j = 0; j <= rings; j++) for (let i = 0; i < sides; i++) at.push(Math.cos(i / sides * TAU), Math.sin(i / sides * TAU), (j / rings) ** 1.6); at.push(0, 0, 1);
  for (let i = 0; i < sides; i++) { const n = (i + 1) % sides; ix.push(0, 1 + n, 1 + i, at.length / 3 - 1, 1 + rings * sides + i, 1 + rings * sides + n); for (let j = 0; j < rings; j++) { const a = 1 + j * sides; ix.push(a + i, a + n, a + sides + n, a + i, a + sides + n, a + sides + i); } }
  tube.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); tube.setIndex(ix); tube.instanceCount = 0;
  const own = { uJet, uBurn, uWake, uFlow, uKick, uMany, uSmoke: { value: smokeTex } }, glass = { ...PREMUL, transparent: true, depthWrite: false };
  const body = new THREE.Mesh(tube, shader(GAS + `
    flat varying int vJ; varying vec3 vW,vA,vT; varying float vS;
    void main(){ int j=gl_InstanceID; float u=position.z; vec3 T=along(j,u), X=normalize(cross(vec3(0.,1.,0.),T)), Y=cross(T,X); vJ=j; vS=u; vT=T; vA=jet(j,u); vW=vA+(X*position.x+Y*position.y)*(wide(j,u)*2.2+.03); gl_Position=uBurn[j].w>0.?projectionMatrix*course(viewMatrix*vec4(vW,1.)):vec4(2.,2.,2.,1.); }`, GAS + `
    precision highp sampler3D; uniform sampler3D uSmoke; flat varying int vJ; varying vec3 vW,vA,vT; varying float vS;
    float past(float x){ return .5+.5*x/sqrt(1.+x*x); } // the share of a soft edged cloud that lies beyond a line
    void main(){
      vec4 B=uBurn[vJ]; float L=B.x, push=B.y, u=vS, q=0., t=0.; vec3 D=normalize(vW-cameraPosition), T=normalize(vT), A=vA, w; float b=dot(D,T), n=max(1.-b*b,.003);
      for(int i=0;i<2;i++){ w=cameraPosition-A; float d=dot(D,w), e=dot(T,w), g=(e-b*d)/n; t=(b*e-d)/n; w+=D*t-T*g; q=u*L+g; u=clamp(q/L,0.,1.); if(i<1) A=jet(vJ,u); } // where this line of sight passes closest to the middle of the jet. The jet bends, so look once more from there
      float r2=dot(w,w), x=inversesqrt(n), lean=abs(b)*x, R=wide(vJ,u), see=past((t-3.)*.8)*smoothstep(1.5,7.,t);
      #define THICK(rho) ((rho)*x/(1.+(rho)*x/(L*.45))*exp(-r2/((rho)*(rho)))*past(q/((rho)*lean+.03)*1.4))
      vec3 p=vec3(w.xy/uJet[vJ].w*.11+B.z*.37,q*.028-uFlow*.375); float g=texture(uSmoke,p).b*.6+texture(uSmoke,p*vec3(1.9,1.9,1.5)+.31).a*.4, rag=smoothstep(.34,.66,g), away=1.-u;
      float core=THICK(R*.25*(1.-.5*u))*exp(-u*mix(5.,3.4,push))*away, gas=THICK(R*.55)*away*sqrt(sqrt(away))*exp(-u*1.05)*mix(1.,.35+1.3*rag,smoothstep(0.,.35,u)*.8), veil=THICK(R*.95)*away*away*mix(1.,rag*2.,smoothstep(0.,.5,u));
      vec3 c=burns(vec3(1.,.80,.50),vec3(.80,.92,1.),push)*core*mix(26.,12.,push)+burns(vec3(1.,.42,.13),mix(vec3(.36,.72,1.),vec3(.20,.38,1.),smoothstep(.04,.55,u)),push)*gas*mix(3.,2.7,push)+burns(vec3(.9,.22,.06),vec3(.26,.20,1.),push)*veil*mix(.5,.8,push);
      c*=see*B.w; float a=clamp(core*7.+gas*3.4+veil*.9,0.,.94)*see; if(a+c.b<.004) discard; gl_FragColor=vec4(c,a); }`, own, { ...glass, side: THREE.BackSide }));

  /* the threads */
  const quad = new THREE.InstancedBufferGeometry(), S = new Float32Array(THREADS * 4), K = new Float32Array(THREADS * 2); { const g = 1.13498; /* evenly scattered in every direction at once, without clumps: after Roberts */ for (let i = 0; i < THREADS; i++) for (let k = 0; k < 6; k++) { const v = (.5 + i * g ** -(k + 1)) % 1; if (k < 4) S[i * 4 + k] = v; else K[i * 2 + k - 4] = v; } }
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); quad.setIndex([0, 1, 3, 0, 3, 2]); quad.setAttribute('iSeed', new THREE.InstancedBufferAttribute(S, 4)); quad.setAttribute('iMore', new THREE.InstancedBufferAttribute(K, 2)); quad.instanceCount = 0;
  const threads = new THREE.Mesh(quad, shader(GAS + RIBBON + `
    attribute vec4 iSeed; attribute vec2 iMore; uniform vec3 uMany; uniform float uKick; varying vec4 vC; varying vec2 vQ;
    void main(){ int id=gl_InstanceID, ours=int(uMany.x), j=id<ours?(id%9<4?0:id%9<8?1:2):3+(id-ours)/int(uMany.y);
      vec4 B=uBurn[j]; float L=B.x, push=B.y, m=(10.+floor(iSeed.z*12.))/16., wild=step(.88-.45*uKick,iMore.x), p=fract(iSeed.x+uFlow*m), u=p*mix(.5,1.,iSeed.z), long_=mix(.16,1.9,push)*m*(.6+.8*iSeed.z), v=max(u-long_/L,0.);
      float a=iSeed.w*6.2832, r=uJet[j].w*mix(sqrt(iMore.x)*.72,.45+iMore.y*.45,wild); vec2 o=vec2(cos(a+u*1.4),sin(a+u*1.4))*r*(1.+u*mix(.1,1.9,wild)), o2=vec2(cos(a+v*1.4),sin(a+v*1.4))*r*(1.+v*mix(.1,1.9,wild));
      float w=mix(.010,.024,iMore.y)*mix(1.,.6,u)*(uJet[j].w>.2?1.:.7); vec3 h=jet(j,u)+vec3(o,0.), k=jet(j,v)+vec3(o2,0.); gl_Position=ribbon(h,k,w,1.); if(B.w<=0.) gl_Position=vec4(2.,2.,2.,1.); vQ=position.xy; float px=w*uPx/gl_Position.w, d=length(h-cameraPosition);
      vC=vec4(mix(burns(vec3(1.,.70,.34),vec3(.62,.86,1.),push),burns(vec3(1.,.30,.08),vec3(.32,.28,1.),push),smoothstep(.1,.8,u))*mix(1.1,2.3,push*(1.-u)),smoothstep(0.,.05,p)*(1.-p)*sqrt(1.-p)*(.07+.93*pow(iSeed.y,3.))*max(px,.5)/max(px,1.)*smoothstep(1.5,7.,d)*B.w*mix(.45,1.,push)*uMany.z); }`, `
    varying vec4 vC; varying vec2 vQ; void main(){ float b=max(1.-abs(vQ.x),0.), a=b*b*(3.-2.*b)*smoothstep(1.,.6,abs(vQ.y))*vC.a; gl_FragColor=vec4(vC.rgb*a,a*.35); }`, own, { ...glass, side: THREE.DoubleSide }));
  for (const m of [body, threads]) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); }

  /* where every nozzle has been lately */
  const T = new Float64Array(KEEP).fill(-9), H = new Float32Array(JETS * KEEP * 2); let head = 0, n = 0;
  const spot = (j, ago, k) => { let i = head, t = T[head] - ago; for (let s = 1; s < KEEP; s++) { const o = (head + KEEP - s) % KEEP; if (T[o] <= t || s === KEEP - 1 || T[o] < 0) { const f = T[i] > T[o] ? clamp((T[i] - t) / (T[i] - T[o]), 0, 1) : 0, a = (j * KEEP + i) * 2 + k, b = (j * KEEP + o) * 2 + k; return lerp(H[a], H[b], f); } i = o; } return H[(j * KEEP + head) * 2 + k]; };
  return {
    body, threads, lit: false, get count() { return quad.instanceCount; },
    /* once per picture, before the jets are put. kick: the engines light with a jolt, and it's over in a third of a second */
    get kick() { return uKick.value; },
    tick(t, push, on) { const dt = clamp(t - T[head], 0, .1); /* the game's own time: when that slows down, so does the fire */ if (dt) { head = (head + 1) % KEEP; T[head] = t; } if (on && !this.lit) uKick.value = 1; this.lit = on; uKick.value *= Math.exp(-dt * 6); uFlow.value = (uFlow.value + dt * lerp(5, 6.5, push)) % 16; n = 0; for (const b of uBurn.value) b.w = 0; },
    /* m: where the engine's owner is. x, y, z: the mouth of the nozzle on it. r: how wide that is */
    put(j, m, x, y, z, r, long, push, bright = 1) {
      if (j >= JETS) return; const e = m.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], h = (j * KEEP + head) * 2, was = (j * KEEP + (head + KEEP - 1) % KEEP) * 2;
      if (Math.hypot(X - H[was], Y - H[was + 1]) > 4) for (let i = 0; i < KEEP; i++) { H[(j * KEEP + i) * 2] = X; H[(j * KEEP + i) * 2 + 1] = Y; } // somebody else's place: start afresh
      H[h] = X; H[h + 1] = Y; uJet.value[j].set(X, Y, Z, r); uBurn.value[j].set(long, Math.min(1, push), j * .618 % 1, bright);
      const s1 = long / (LAGS - 1), kx = e[8] / Math.max(.2, e[10]) - (spot(j, s1 / FAST, 0) - X) / s1, ky = e[9] / Math.max(.2, e[10]) - (spot(j, s1 / FAST, 1) - Y) / s1; // it leaves the way the nozzle points, then settles onto the trail
      for (let i = 0; i < LAGS; i++) { const s = s1 * i, k = 2.2 * (1 - Math.exp(-s / 2.2)), ox = spot(j, s / FAST, 0) - X + kx * k; let oy = spot(j, s / FAST, 1) - Y + ky * k; if (oy > 0) oy *= .55 / (1 + oy * .25); /* never up into the camera's face */ const w = uWake.value[j * LAGS / 2 + (i >> 1)]; if (i & 1) { w.z = ox; w.w = oy; } else { w.x = ox; w.y = oy; } }
      n = Math.max(n, j + 1);
    },
    flush(push) { const share = [.22, .35, .5, 1][film.level], ours = Math.round(THREADS * .77 * share * lerp(.35, 1, Math.min(1, push))), each = Math.round(THREADS * .115 * share); uMany.value.set(ours, each, Math.min(1.4, (.5 / share) ** .5)); /* the fewer, the brighter */ tube.instanceCount = n; quad.instanceCount = n ? ours + Math.max(0, n - 3) * each : 0; body.visible = threads.visible = n > 0; }
  };
})();
