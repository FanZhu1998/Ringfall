/* ==========================================================================
   EXPLOSIONS
   Built in layers, the way effect artists do it. The layering, the timing and
   the counter-moving double flash were worked out from the sample effects that
   come with Effekseer (github.com/effekseer/Effekseer, samples CC0); the code
   and the shapes are Ringfall's own.
   - two flashes: a big one that collapses while a small spiky one bursts open
   - a thin shock ring, tilted at random, that also bends the picture behind it
   - arcs of glowing gas whirling round the middle
   - fire: every puff is a card that looks into the block of noise. It starts
     white, cools through its own colour, and is eaten away from the edges
   - sparks, scrap that trails fire, and embers that outlive it all
   There's no air out here, so nothing rises: it all flies apart evenly.
   ========================================================================== */
const flames = new Quads(300, { iPos: 3, iPuff: 4, iTint: 4 }, `
  attribute vec3 iPos; attribute vec4 iPuff,iTint; varying vec2 vQ,vN; varying vec4 vP,vT; varying float vFar;
  void main(){ float a=iPuff.z*40.+iPuff.y*(iPuff.z-.5)*2.4, c=cos(a), s=sin(a); vQ=position.xy; vN=mat2(c,s,-s,c)*position.xy; vP=iPuff; vT=iTint; vec4 v=course(viewMatrix*vec4(iPos,1.)); vFar=-v.z; v.xy+=vN*iPuff.x; gl_Position=projectionMatrix*v; }`, `
  precision highp sampler3D; uniform sampler3D uSmoke; uniform vec3 cloudA,cloudB,lamp; varying vec2 vQ,vN; varying vec4 vP,vT; varying float vFar; // vP: size, age, seed, heat. vT: what colour it burns, and how much of it is smoke
  /* how a hot gas of this colour glows: dark and deep at first, then its own colour, then white */
  vec3 ember(float h, vec3 t){ vec3 c=mix(t*t*.30,t*.95,smoothstep(.08,.44,h)); c=mix(c,mix(t,vec3(1.,.88,.62),.42)*1.75,smoothstep(.42,.74,h)); return mix(c,vec3(1.,.95,.86)*3.6,smoothstep(.76,1.12,h))*smoothstep(0.,.14,h); }
  void main(){ float r=dot(vQ,vQ); if(r>=1.) discard; float age=vP.y, seed=vP.z, body=1.-r;
    vec3 p=vec3(vQ*(.150-.045*age)+vec2(seed*7.3,seed*3.1),seed*5.+age*.16); vec4 n=texture(uSmoke,p)*2.-1., m=vec4(0.); float gone=mix(-.02,1.28,age*sqrt(age)); if(body*1.05+n.x*.30+.30<gone) discard; if(vFar<120.) m=texture(uSmoke,p*2.7+n.xyz*.05)*2.-1.; // the finest folds only up close
    float puff=min(abs(n.y)*1.25+abs(n.z)*.75+abs(m.y)*.40+abs(m.z)*.25,1.2), f=body*1.05+puff*.50+n.x*.30-.30, a=smoothstep(gone,gone+.10+.12*age,f), lip=1.-smoothstep(gone,gone+.30,f);
    float hot=vP.w*(1.-age*1.30)+(.40-puff)*.95+body*.22+lip*.22*(1.-age)*step(.01,vP.w)-.26; vec3 q=normalize(vec3(vN,sqrt(body)+.25)), l=(viewMatrix*vec4(lamp,0.)).xyz; float lit=clamp(.34+.52*dot(q,l)+(puff-.42)*.75,0.,1.);
    vec3 t=vT.rgb*vT.rgb, c=lin(vP.w>.01?mix(cloudB*.30,mix(cloudA,vT.rgb,.35)*.62,lit*lit*(3.-2.*lit)):vT.rgb*mix(vec3(.20,.22,.27),vec3(.92,.90,.88),lit*lit)), g=ember(vP.w>.01?hot:0.,t); float fire=smoothstep(.04,.30,vP.w>.01?hot:0.); c=mix(c*vT.a,g,fire);
    a*=smoothstep(0.,.03,age)*(1.-smoothstep(.72,1.,age))*mix(.62*vT.a,1.,fire)*smoothstep(5.,25.,vFar); c=mix(sqrt(c),haze,smoothstep(130.,370.,vFar)*(1.-fire*.6)); gl_FragColor=vec4(c*a,a*mix(.95,.80,fire)); }`, { order: 2, uniforms: { uSmoke: { value: smokeTex } } });

/* rings and arcs of light, standing at any angle in space. iWay: which way it's turned. iRing: radius, how thin, brightness, and 0 for a whole ring or where its arcs are */
const hoops = new Quads(220, { iPos: 3, iWay: 4, iRing: 4, iCol: 3 }, `
  attribute vec3 iPos,iCol; attribute vec4 iWay,iRing; varying vec2 vQ; varying vec4 vR; varying vec3 vC;
  void main(){ vQ=position.xy; vR=iRing; vC=iCol; vec3 p=vec3(position.xy*iRing.x,0.); p+=2.*cross(iWay.xyz,cross(iWay.xyz,p)+iWay.w*p); vec4 v=course(viewMatrix*vec4(iPos+p,1.)); vR.z*=smoothstep(3.,16.,-v.z); gl_Position=projectionMatrix*v; }`, `
  precision highp sampler3D; uniform sampler3D uSmoke; varying vec2 vQ; varying vec4 vR; varying vec3 vC;
  void main(){ float r=length(vQ); if(r>=1.) discard; float w=max(vR.y,fwidth(r)*1.3), q=(r-.93+w)/w, line=q>0.?exp(-q*q*2.2):exp(-q*q*.30), veil=pow(r,5.)*(1.-smoothstep(.90,1.,r))*.09; vec2 o=vQ/max(r,.001);
    float n=texture(uSmoke,vec3(o*.42,vR.w*.37+vR.x*.01)).y*2.-1.; if(vR.w!=0.){ float a=dot(o,vec2(cos(vR.w*9.),sin(vR.w*9.))), b=texture(uSmoke,vec3(o*.23,vR.w)).x*2.-1.; line*=smoothstep(-.15,.95,a+b*1.1); veil=0.; } else line*=.84+.40*n;
    float a=clamp(line+veil,0.,1.)*vR.z*smoothstep(1.,.985,r), solid_=clamp(line,0.,1.)*vR.z; vec3 c=mix(vC,vec3(1.,.98,.95),clamp(line*line*.7,0.,1.))*(1.+1.1*line); gl_FragColor=vec4(c*a,solid_*.35); }`, { order: 5, uniforms: { uSmoke: { value: smokeTex } } });

/* the spiky flash: uneven rays round a white-hot point */
const flares = new Quads(60, { iPos: 3, iBang: 3, iCol: 3 }, `
  attribute vec3 iPos,iBang,iCol; varying vec2 vQ; varying vec3 vB,vC;
  void main(){ vQ=position.xy; vB=iBang; vC=iCol; vec4 v=course(viewMatrix*vec4(iPos,1.)); vB.z*=smoothstep(4.,24.,-v.z); v.xy+=position.xy*iBang.x; gl_Position=projectionMatrix*v; }`, `
  precision highp sampler3D; uniform sampler3D uSmoke; varying vec2 vQ; varying vec3 vB,vC; // vB: size, seed, brightness
  void main(){ float r=length(vQ); if(r>=1.) discard; vec2 o=vQ/max(r,.001); float n=texture(uSmoke,vec3(o*.55,vB.y)).z*2.-1., m=texture(uSmoke,vec3(o*.30,vB.y+.4)).y*2.-1., reach=clamp(.42+m*1.3,.12,1.), ray=pow(clamp(.45+n*1.15,0.,1.),3.5)*pow(max(1.-r/reach,0.),1.6);
    float core=exp(-r*r*60.)*1.6+exp(-r*r*10.)*.28, a=clamp(ray*1.7+core,0.,1.)*vB.z; vec3 c=mix(vC,vec3(1.,.98,.95),clamp(core+ray*.6,0.,1.))*(1.+min(core+ray,1.)*1.6); gl_FragColor=vec4(c*a,a*.25); }`, { order: 6, uniforms: { uSmoke: { value: smokeTex } } });

/* scrap: torn plates and bits of frame */
const scrapHerd = new Herd((() => { const f = new Forge; f.add(slab([[-1, -.5], [-.2, -.72], [.35, -.42], [1.05, -.5], [.8, .1], [1, .52], [.1, .42], [-.45, .7], [-.9, .3]], -.05, .05, .03), 'gun').add(slab([[-.7, -.3], [.6, -.28], [.5, .2], [-.6, .28]], .04, .13, .04), 'coal').add(brick(.1, .1, 0, 2.1, .1, .12, .02), 'steel'); return f.done(0, 0, 0); })(), metalwork({ uTile: { value: .35 } }), 150);

/* ----- the explosions going on right now ----- */
let booms = []; const DICE = Float32Array.from({ length: 1024 }, () => Math.random()), WHIRL = [];
for (let i = 0; i < 64; i++) { const q = new THREE.Quaternion().setFromAxisAngle(new V3(rand(-1, 1), rand(-1, 1), rand(-.4, .4)).normalize(), rand(.35, 1.35)); WHIRL.push([q.x, q.y, q.z, q.w]); }
const FLAT = [0, 0, 0, 1], FUEL = hexes('#ff7426'), WHITE = [1, .97, .92];
function hexes(c) { tint.set(c); return [tint.r, tint.g, tint.b]; }
/* how one looks at its age. Everything about a piece follows from its number, so nothing has to be kept */
function drawBoom(b) {
  const { x, y, z, size: s, t, seed, fire, c } = b, D = k => DICE[(seed + k * 7) & 1023], burn = b.burn, q = b.far ? .6 : 1;
  if (fire) {
    if (t < .15) { const k = t / .15; flares.put(x, y, z, s * (3 + 5.4 * easeOut(k)), D(1) * 9, (1 - k) ** .8, ...burn); glow(x, y, z, s * (3.9 * (1 - k) + .5), 0, WHITE, .75 * (1 - k)); }
    if (t < .42) { const k = t / .42; hoops.put(x, y, z, ...b.ring, s * (.5 + 5.4 * easeOut(k)), .05 + .05 * (1 - k), (1 - k) ** 1.5 * .85, 0, ...burn); }
    if (s > 1.9 && t > .06 && t < .6) { const k = (t - .06) / .54; hoops.put(x, y, z, ...WHIRL[(seed + 9) & 63], s * (.5 + 4.2 * easeOut(k)), .04, (1 - k) ** 1.6 * .8, 0, ...burn); }
    for (let i = 0, n = Math.round(6 * q); i < n; i++) { const L = .20 + D(i + 40) * .34, k = (t - D(i + 50) * .07) / L; if (k > 0 && k < 1) hoops.put(x, y, z, ...WHIRL[(seed + i * 5) & 63], s * (.8 + D(i + 60) * .8 + 1.9 * easeOut(k)), .055, Math.sin(Math.PI * Math.min(1, k * 1.6 + .2)) * .7, .3 + D(i + 70) * 2 + k * .16, ...burn); }
  } else if (t < .3) { const k = t / .3; hoops.put(x, y, z, ...b.ring, s * (.8 + 2.4 * easeOut(k)), .045, (1 - k) ** 1.6 * .55, 0, ...c); }
  /* fire, or dust. The first two sit in the middle, the others are thrown out and brake */
  const n = Math.round((fire ? 6 + Math.min(s, 3) * 3.4 : 4 + Math.min(s, 3) * 1.6) * q), out = s * (fire ? 2.1 : 1.35);
  for (let i = 0; i < n; i++) {
    const late = i < 2 ? 0 : D(i) * (fire ? .10 : .03) * (1 + s * .3), L = (fire ? .55 + D(i + 9) * .75 : .45 + D(i + 9) * .6) * (.8 + Math.min(s, 3.5) * .13), k = (t - late) / L; if (k <= 0 || k >= 1) continue;
    const a = D(i + 20) * TAU, u = D(i + 30) * 2 - 1, r = Math.sqrt(1 - u * u), far = i < 2 ? .16 : (.35 + .9 * D(i + 80)), d = out * far * (1 - Math.exp(-(t - late) * (fire ? 5.5 : 4))) + s * (i < 2 ? 0 : .12), big = s * (i < 2 ? 1.25 : .62 + .62 * D(i + 90)) * (.5 + .8 * easeOut(Math.min(1, k * 1.7)));
    flames.put(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, z + u * d, big, k, D(i + 100), fire ? 1.18 - (i < 2 ? 0 : D(i + 110) * .22) : 0, ...(fire ? burn : c), fire ? .75 : 1);
  }
  /* embers, or splinters of ice: a last glitter that hangs about */
  for (let i = 0, m = Math.round((fire ? 5 + s * 3 : 3 + s * 2) * q); i < m; i++) { const L = .7 + D(i + 200) * .9, k = t / L; if (k >= 1) continue; const a = D(i + 210) * TAU, u = D(i + 220) * 2 - 1, r = Math.sqrt(1 - u * u), d = s * (1 + 2.6 * D(i + 230)) * (1 - Math.exp(-t * 3.2)), w = .5 + .5 * Math.sin(t * (22 + 20 * D(i + 240)) + i * 2); glow(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, z + u * d, (.16 + .22 * D(i + 250)) * (.6 + s * .3) * (1 - k * .5), 2, fire ? burn : WHITE, (1 - k) * w * (fire ? 1 : .8)); }
}
function stepBooms(dt, world) { for (const b of booms) { b.t += dt; if (b.t > b.max || b.z > 10) { b.dead = 1; continue; } b.x += b.vx * dt; b.y += b.vy * dt; b.z += (b.vz + world * .82) * dt; const k = 1 - dt * 1.6; b.vx *= k; b.vy *= k; b.vz *= k; } keep(booms, alive); }
/* shock rings bend the light that passes through them. The film needs to know where they are on the screen: middle, radius, and how strongly */
const ripples = [0, 1, 2].map(() => new V4(0, 0, 1, 0)); let rippling = 0;
function aimRipples() {
  let n = 0; if (!calm && !lens.on && film.level > 0) for (const b of booms) if (b.fire && b.t < .42 && b.size > .9 && n < 3 && b.z < -4) { const v = bent(b.x, b.y, b.z), D = -v.z, t = Math.tan(cam.fov * Math.PI / 360), k = b.t / .42; if (D < 3) continue; ripples[n++].set(.5 + v.x / D / t / cam.aspect * .5, .5 + v.y / D / t * .5, b.size * (.5 + 5.4 * easeOut(k)) / D / t * .5, .020 * (1 - k) ** 1.5 * Math.min(1, b.size * 9 / D)); }
  for (rippling = n; n < 3; n++) ripples[n].w = 0;
}
