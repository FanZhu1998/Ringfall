/* ==========================================================================
   WORLD
   three.js handles matrices and buffers. The look comes from the shaders here:
   one sun, two-tone airbrush shading, coloured haze, a little spray grain.
   Colours are authored and blended as you see them (no colour management).
   The ship flies towards -z; the world slides past it towards +z.
   ========================================================================== */
THREE.ColorManagement.enabled = false;
const V3 = THREE.Vector3;
const FLOOR = -9;                 // height of the ring plane
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One palette per sector. */
const MOODS = [
  { name: 'The Shallows',
    zenith: '#0a3744', mid: '#36898c', haze: '#f9d0a0', deep: '#0a2b35', cloudA: '#f7b688', cloudB: '#24656e', sunCol: '#ffe2ae',
    p0: '#fbe7c2', p1: '#e9a469', p2: '#b14c2c', p3: '#fff3da', pShade: '#174a58', air: '#ffdcae', ringA: '#efd6ad', ringB: '#3f7c80',
    rockA: '#f3e9d6', rockB: '#a9b9b2', key: '#fff6e4', shade: '#5a5560', fill: '#0a2a30', bounce: '#7d6a50', rim: '#8fd6d2',
    gateA: '#ea4527', gateB: '#fff4e0', star: 1, cloud: .85, ring: 1, phase: -.1, sun: [.66, .34, -.42] },
  { name: 'Rustwater',
    zenith: '#3f0f1e', mid: '#b2412c', haze: '#fbc57f', deep: '#290c17', cloudA: '#f58d55', cloudB: '#661a2a', sunCol: '#ffd694',
    p0: '#e4f3ea', p1: '#8fc7c4', p2: '#3a7e8f', p3: '#ffffff', pShade: '#4b1a2b', air: '#ffe0b0', ringA: '#f0c092', ringB: '#7d3029',
    rockA: '#f6d3a8', rockB: '#c4694a', key: '#fff0d6', shade: '#5b3f4a', fill: '#260d18', bounce: '#7a4a30', rim: '#ffb27a',
    gateA: '#0f5560', gateB: '#fff1d6', star: .8, cloud: .95, ring: .9, phase: .25, sun: [-.62, .3, -.5] },
  { name: 'Night side',
    zenith: '#03131a', mid: '#0b3a45', haze: '#3b8f93', deep: '#020c11', cloudA: '#1c6a72', cloudB: '#051f28', sunCol: '#bff2ea',
    p0: '#7fb8b2', p1: '#3c7a80', p2: '#164650', p3: '#c9efe6', pShade: '#020e14', air: '#a9f0e6', ringA: '#79b9b3', ringB: '#123c46',
    rockA: '#b8d8d0', rockB: '#4f8387', key: '#d9f7ee', shade: '#27434c', fill: '#04161c', bounce: '#23545a', rim: '#7fe8dc',
    gateA: '#ff5a34', gateB: '#ffe9cc', star: 1.5, cloud: .7, ring: .85, phase: -.36, sun: [.5, .2, -.84] },
  { name: 'Whiteout', smoke: '#7d9fac',
    zenith: '#5fa9be', mid: '#bfe0e4', haze: '#ffffff', deep: '#7fb3bf', cloudA: '#ffffff', cloudB: '#8fc3cf', sunCol: '#ffffff',
    p0: '#ffffff', p1: '#d3e7ec', p2: '#93bccb', p3: '#ffffff', pShade: '#6b9fb2', air: '#ffffff', ringA: '#ffffff', ringB: '#9fc6cf',
    rockA: '#34566a', rockB: '#1b3342', key: '#ffffff', shade: '#6d7f8c', fill: '#12303c', bounce: '#6d8b94', rim: '#dff6fa',
    gateA: '#ea4527', gateB: '#12303c', star: 0, cloud: .9, ring: 1, phase: .4, sun: [-.4, .55, -.5] },
  { name: 'Afterglow',
    zenith: '#36183f', mid: '#c4526b', haze: '#ffd2a2', deep: '#261029', cloudA: '#f59a86', cloudB: '#5c2450', sunCol: '#ffe3b6',
    p0: '#f8e6c6', p1: '#2f7f86', p2: '#0f4653', p3: '#fff3da', pShade: '#2b1533', air: '#ffd9b6', ringA: '#ffdcb4', ringB: '#7c3a58',
    rockA: '#f0c6b4', rockB: '#8d4d68', key: '#fff1de', shade: '#5a4258', fill: '#24102a', bounce: '#7d5054', rim: '#ff9fa0',
    gateA: '#0f5b63', gateB: '#fff0d8', star: 1, cloud: .9, ring: 1, phase: .12, sun: [.6, .26, -.55] }
];
const M = {};                                   // live palette, shared by every material
for (const [k, v] of Object.entries(MOODS[0])) if (k !== 'name' && k !== 'smoke') M[k] = { value: typeof v === 'string' ? new THREE.Color(v) : typeof v === 'number' ? v : new V3(...v).normalize() };
function setMood(from, to, t) {
  for (const k in M) {
    const a = from[k], b = to[k], u = M[k];
    if (typeof a === 'string') u.value.set(a).lerp(new THREE.Color(b), t);
    else if (typeof a === 'number') u.value = lerp(a, b, t);
    else u.value.set(...a).lerp(new V3(...b), t).normalize();
  }
  sunAt.copy(M.sun.value); lampAt.set(sunAt.x * .95, sunAt.y + .42, .5).normalize(); // solids are lit from the sun's side, but over your shoulder
}
/* drift from whatever is showing towards another palette, for flicking through the sectors */
const driftC = new THREE.Color, driftV = new V3;
function driftMood(to, k) {
  for (const key in M) { const b = to[key], u = M[key]; if (typeof b === 'string') u.value.lerp(driftC.set(b), k); else if (typeof b === 'number') u.value = lerp(u.value, b, k); else u.value.lerp(driftV.set(...b).normalize(), k).normalize(); }
  sunAt.copy(M.sun.value); lampAt.set(sunAt.x * .95, sunAt.y + .42, .5).normalize();
}
const sunAt = new V3, lampAt = new V3, spun = (out, v, a) => { const c = Math.cos(a), s = Math.sin(a); out.value.set(v.x * c - v.z * s, v.y, v.z * c + v.x * s); };

const U = {                                     // everything else the shaders share
  uTime: { value: 0 }, uBend: { value: 0 }, uTurn: { value: 0 }, uTravel: { value: 0 }, uStretch: { value: 1 },
  uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 }, lamp: { value: new V3(0, 1, 0) },
  uNova: { value: new THREE.Vector4(0, 0, 0, 0) }, uWave: { value: new THREE.Vector2(0, 0) }, // the nearest big explosion lights everything around it; a nuke also sends a ring across the floor
  uFlare: { value: 0 }, uDawn: { value: new THREE.Vector4(0, 0, -1, 0) }                       // whites out the sky with everything solid left black against it, and warms the horizon afterwards
};

const canvas = $('view');
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
gl.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .4, 3000);

/* ----- shared shader code ----- */
const COMMON = `
uniform float uBend, uTime, uFlare; uniform vec3 haze, sun, key, sunCol;
/* the course curves: things ahead slide sideways with the square of their distance */
vec4 course(vec4 v){ float d=max(-v.z-10.,0.); v.x-=uBend*d*d; return v; }
float grain(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453)-.5; }
`;
const NOISE = `
varying vec2 vUv;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(1.,0.);
  return mix(mix(mix(h3(i),h3(i+e.xyy),f.x),mix(h3(i+e.yxy),h3(i+e.xxy),f.x),f.y),mix(mix(h3(i+e.yyx),h3(i+e.xyx),f.x),mix(h3(i+e.yxx),h3(i+e.xxx),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
`;
const PREMUL = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const shader = (vert, frag, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader: COMMON + vert, fragmentShader: COMMON + frag, uniforms: { ...U, ...M, ...uniforms }, ...rest });

/* Draw a noise shader once into a texture, so the big shapes on screen stay cheap. */
function bake(w, h, frag, wrap = THREE.RepeatWrapping) {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, wrapS: wrap, wrapT: wrap });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: NOISE + frag, depthTest: false }));
  q.frustumCulled = false; s.add(q);
  const paint = () => { gl.setRenderTarget(rt); gl.render(s, cam); gl.setRenderTarget(null); };
  paint(); canvas.addEventListener('webglcontextrestored', () => setTimeout(paint)); // phones drop the drawing context now and then
  return rt.texture;
}
const cloudTex = bake(1024, 512, `void main(){
  vec3 p=vec3(vUv*vec2(5.4,2.7),1.7), w=vec3(fbm(p*1.1+3.1),fbm(p*1.1+8.7),fbm(p+5.));
  float a=fbm(p+2.1*w), b=fbm(p+2.1*w+vec3(.11,.09,0.)), wisp=fbm(p*vec3(2.,6.,1.)+w*3.);
  gl_FragColor=vec4(smoothstep(.40,.70,a+.10*(wisp-.5)), clamp(.42+(a-b)*5.5+(wisp-.5)*.25,0.,1.), wisp, 1.); }`, THREE.MirroredRepeatWrapping);
const bandTex = bake(1024, 512, `void main(){
  float lon=vUv.x*6.28318, lat=(vUv.y-.5)*3.14159; vec3 s=vec3(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon));
  float storm=0.; vec3 c[4]; c[0]=vec3(1.9,.30,.17); c[1]=vec3(3.4,-.22,.10); c[2]=vec3(4.9,.48,.09); c[3]=vec3(.6,.12,.07);
  float swirl=0.;
  for(int i=0;i<4;i++){ float dx=lon-c[i].x; dx-=6.28318*floor(dx/6.28318+.5); vec2 d=vec2(dx*cos(lat),(lat-c[i].y)*2.1)/c[i].z; float r=length(d); storm=max(storm,smoothstep(1.,.35,r)); swirl+=exp(-r*r*.5)*.05*sign(lat-c[i].y); }
  float turb=fbm(vec3(s.xz*3.1,s.y*15.)+2.)-.5, fine=fbm(vec3(s.xz*8.,s.y*42.))-.5;
  float y=s.y+turb*.06+fine*.022+swirl;
  float b=n3(vec3(y*9.,1.3,4.))*.55+n3(vec3(y*23.,7.3,2.))*.3+n3(vec3(y*64.,2.3,8.))*.15;
  gl_FragColor=vec4(b,fbm(vec3(s.xz*6.,y*55.)),storm,1.); }`);
bandTex.generateMipmaps = false;
const grainTex = bake(256, 256, `void main(){ float a=0.; for(int i=0;i<4;i++){ float k=pow(2.,float(i)); vec2 u=vUv*16.*k; vec2 g=floor(u),f=fract(u); f=f*f*(3.-2.*f); float w=16.*k;
  #define H(o) h3(vec3(mod(g+o,w),float(i)*7.))
  a+=mix(mix(H(vec2(0.,0.)),H(vec2(1.,0.)),f.x),mix(H(vec2(0.,1.)),H(vec2(1.,1.)),f.x),f.y)*.5/pow(1.7,float(i)); } gl_FragColor=vec4(vec3(a*.62),1.); }`);

/* ----- sky: haze at the horizon, airbrushed gas above it, the deep below ----- */
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(`
  uniform mat3 uCam; uniform vec2 uTan; varying vec3 vDir;
  void main(){ vDir=uCam*vec3(position.xy*uTan,-1.); gl_Position=vec4(position.xy,1.,1.); }`, `
  uniform sampler2D uCloud; uniform vec3 zenith,mid,deep,cloudA,cloudB; uniform float cloud,uTurn; uniform vec4 uDawn; varying vec3 vDir;
  void main(){
    vec3 d=normalize(vDir); float e=d.y, az=atan(d.x,-d.z)+uTurn;
    vec3 c=mix(haze,mid,smoothstep(.0,.34,e)); c=mix(c,zenith,smoothstep(.20,.74,e));
    vec4 k=texture2D(uCloud,vec2(az*.30+.5,e*.72+.06));
    float m=k.r*cloud*smoothstep(.03,.24,e);
    c=mix(c,mix(cloudB,cloudA,smoothstep(.15,.95,k.g)),m*.85);
    float s=max(dot(d,sun),0.);
    c+=sunCol*(smoothstep(.9988,.9994,s)*.9+pow(s,90.)*.32+pow(s,9.)*.16);
    c=mix(c,haze,exp(-abs(e)*15.)*.8);
    c=mix(c,deep,smoothstep(-.005,-.16,e));
    float g=max(dot(d,uDawn.xyz),0.); c=mix(c,c*vec3(.95,.62,.45)+vec3(.62,.24,.08),(pow(g,7.)*.75+pow(g,2.)*.2)*uDawn.w);
    c=mix(c,mix(vec3(1.,.83,.50),vec3(1.,.99,.94),pow(g,4.)),uFlare);
    gl_FragColor=vec4(c+grain(gl_FragCoord.xy)*.04,1.); }`,
  { uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uCloud: { value: cloudTex } }, { depthTest: false, depthWrite: false }));
sky.renderOrder = -100; sky.frustumCulled = false; scene.add(sky);

/* stars: mostly pinpricks, a few with airbrushed cross-flares */
{
  const n = 520, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const az = rand(-Math.PI, Math.PI), e = Math.asin(rand(.05, .98)) ** 1.05, big = i % 24 === 0;
    p.set([Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)], i * 3);
    s.set([big ? rand(11, 21) : rand(1.1, 2.9), big ? 1 : 0], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(s, 2));
  const stars = new THREE.Points(g, shader(`
    attribute vec2 aStar; uniform float uTurn,uPx,star; uniform vec2 uRes; varying float vA,vBig;
    void main(){ float c=cos(uTurn),s=sin(uTurn); vec3 p=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.); gl_Position.z=gl_Position.w*.9999;
      vBig=aStar.y; vA=star*smoothstep(.12,.55,position.y)*(.6+.4*sin(uTime*(1.+aStar.x)+position.x*40.));
      gl_PointSize=aStar.x*max(uRes.y,uRes.x)/900.; }`, `
    varying float vA,vBig;
    void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q);
      vec2 k=max(1.-abs(q),0.); float a=vBig>.5 ? exp(-r*r*60.)+.8*(max(0.,1.-abs(q.x)*14.)*pow(k.y,2.5)+max(0.,1.-abs(q.y)*14.)*pow(k.x,2.5))+.22*pow(max(0.,1.-r),3.) : smoothstep(1.,.2,r);
      a=min(a,1.)*min(vA,1.); gl_FragColor=vec4(vec3(1.,.97,.9)*a,a*.6); }`, {}, { ...PREMUL, depthTest: false, depthWrite: false }));
  stars.renderOrder = -95; stars.frustumCulled = false; scene.add(stars);
}

/* the planet and its moon: flat discs shaded as spheres, so the limb is always smooth */
const DISC = [`
  varying vec2 vQ; varying vec3 vDir;
  void main(){ vQ=position.xy*1.4; vec4 w=modelMatrix*vec4(position,1.); vDir=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }`, `
  uniform sampler2D uBands; uniform vec3 p0,p1,p2,p3,pShade,air,uSunL; uniform float uMoon,uSpin,uTilt; varying vec2 vQ; varying vec3 vDir;
  void main(){
    float r=length(vQ), px=fwidth(r), in_=1.-smoothstep(1.-px,1.+px*.5,r);
    vec3 n=vec3(vQ,sqrt(max(1.-r*r,0.))); float c=cos(uTilt),s=sin(uTilt);
    vec3 q=vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s);
    vec2 uv=vec2(atan(q.x,q.z)/6.28318+uSpin,asin(clamp(q.y,-1.,1.))/3.14159+.5);
    vec3 t=texture2D(uBands,uv).rgb, col;
    if(uMoon>.5){ float m=texture2D(uBands,uv*vec2(2.,1.3)+.3).g; col=mix(p1,p0,smoothstep(.3,.62,m)); }
    else { col=mix(p2,p1,smoothstep(.30,.47,t.r)); col=mix(col,p0,smoothstep(.47,.66,t.r)); col=mix(col,p3,t.b*.85); col*=.9+.2*t.g;
      float shadow=0.; float ly=q.y+.10; shadow=smoothstep(.075,.055,abs(ly+.005))*.5+smoothstep(.028,.018,abs(ly-.115))*.35; col*=1.-shadow*.55; }
    float l=dot(n,uSunL), lit=smoothstep(-.16,.62,l+(t.g-.5)*.10);
    col=mix(mix(pShade,col*pShade*1.6,.35),col*key,lit);
    float limb=pow(1.-n.z,3.); col=mix(col,air,limb*(.15+.75*lit)*(1.-uMoon*.7));
    float halo=exp(-max(r-1.,0.)*(uMoon>.5?26.:10.))*smoothstep(-.55,.75,dot(vQ/max(r,.001),uSunL.xy))*.6;
    float e=normalize(vDir).y; col=mix(col,haze,exp(-max(e,0.)*13.)*.92);
    vec3 o=mix(air*halo*.75,mix(col+grain(gl_FragCoord.xy)*.05,vec3(1.,.93,.76),uFlare*.93),in_);
    gl_FragColor=vec4(o,mix(halo*.7,1.,in_))*smoothstep(-.012,.004,e); }`];
const disc = (moon, order) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(...DISC, { uBands: { value: bandTex }, uSunL: { value: new V3() }, uMoon: { value: moon }, uSpin: { value: .1 }, uTilt: { value: moon ? .3 : .2 } }, { ...PREMUL, depthTest: false, depthWrite: false, extensions: { derivatives: true } }));
  m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m;
};
const planet = disc(0, -90), moon = disc(1, -89);

/* ----- the rings: grooves run with the flight and bend round the planet ----- */
const profileTex = (() => {
  const n = 2048, d = new Uint8Array(n * 4), v = Array.from({ length: 700 }, () => Math.random());
  const nz = x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return lerp(v[((i % 700) + 700) % 700], v[(((i + 1) % 700) + 700) % 700], s); };
  const gaps = Array.from({ length: 16 }, () => [Math.random() * n, rand(5, 34)]);
  for (let i = 0; i < n; i++) {
    const u = i / n * 700, wrap = f => nz(u * f);
    let a = wrap(.02) * .4 + wrap(.09) * .32 + wrap(.3) * .18 + wrap(1) * .22;
    for (const [c, w] of gaps) { const q = Math.abs(i - c); if (q < w) a *= .22 + .78 * smooth(.62, 1, q / w); }
    d.set([clamp(a * 1.15, 0, 1) * 255, wrap(.05) * 255, 0, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, n, 1); t.wrapS = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
const rings = (() => {
  const rows = 84, p = [], ix = [];
  for (let i = 0; i <= rows; i++) { const z = i < 6 ? 640 - i * 104 : 16 - 1090 * ((i - 6) / (rows - 6)) ** 2; p.push(-900, FLOOR, z, 900, FLOOR, z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, shader(`
    varying vec3 vW; varying float vD;
    void main(){ vW=position; vec4 v=course(viewMatrix*vec4(position,1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    uniform sampler2D uProfile,uGrain; uniform vec3 ringA,ringB,deep; uniform float uTravel,ring; uniform vec4 uNova; uniform vec2 uWave; varying vec3 vW; varying float vD;
    void main(){
      float x=vW.x, s=uTravel-vW.z, near=1.-smoothstep(20.,190.,vD);
      float a=texture2D(uProfile,vec2(x*.00115+.31,.5)).r, b=texture2D(uProfile,vec2(x*.0083+.1,.5)).r, c=texture2D(uProfile,vec2(x*.041,.5)).r;
      float g=a*.52+b*.36+mix(.5,c,near)*.18;
      float st=texture2D(uGrain,vec2(x*.034,s*.002)).r, fine=texture2D(uGrain,vec2(x*.46,s*.006)).r;
      g+=(st-.5)*.14+(fine-.5)*.34*near;
      vec3 V=normalize(vW-cameraPosition);
      float sheen=pow(max(dot(vec3(V.x,-V.y,V.z),sun),0.),10.);
      vec3 col=mix(ringB,ringA,smoothstep(.22,.78,g))+sunCol*sheen*(.05+.22*g);
      float al=ring*(.42+.58*smoothstep(.12,.5,g));
      float h=smoothstep(40.,760.,vD); h=1.-(1.-h)*(1.-h);
      al=mix(al,1.,h); col=mix(col,haze,h);
      float bd=length(vW.xz-uNova.xz), bw=abs(bd-uWave.x)/(4.+uWave.x*.07); float crest=exp(-bw*bw)*uWave.y, hot=uNova.w*22./(bd+26.);
      col+=vec3(1.,.74,.42)*(hot*(.22+g*.42)+crest*(.9+g*.9)); al=min(1.,al+hot*.5+crest);
      col+=grain(gl_FragCoord.xy)*.05; col=mix(col,vec3(1.,.90,.66)*(.82+.24*g),uFlare); al=mix(al,1.,uFlare);
      gl_FragColor=vec4(col*al,al); }`, { uProfile: { value: profileTex }, uGrain: { value: grainTex } }, { ...PREMUL, depthWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = -80; m.frustumCulled = false; scene.add(m); return m;
})();

/* ----- painted solids: ship, ice, enemies, gates ----- */
const SOLID_V = `
  attribute float aGlow; varying vec3 vN,vC,vE; varying float vD,vG,vF; varying vec2 vT; uniform float uFlash;
  #ifdef USE_INSTANCING
  attribute float iFlash;
  #endif
  void main(){
    vec4 p=vec4(position,1.); vec3 n=normal; vC=color; vF=uFlash;
    #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vF=iFlash;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
    #endif
    vec4 w=modelMatrix*p; vN=mat3(modelMatrix)*n; vE=cameraPosition-w.xyz; vG=aGlow; vT=uv;
    vec4 v=course(viewMatrix*w); vD=-v.z; gl_Position=projectionMatrix*v; }`;
const SOLID_F = `
  varying vec3 vN,vC,vE; varying float vD,vG,vF; varying vec2 vT; uniform vec3 shade,fill,bounce,rim,lamp; uniform float uGloss; uniform vec2 uFog; uniform vec4 uNova;
  #ifdef SKIN
  uniform sampler2D uSkin; uniform vec3 zenith,mid,ringA,ringB; uniform float uIron;
  /* what the hull mirrors: the sky's own colours above, the ring grooves below, a hard bright line between them */
  vec3 around(vec3 d){ vec3 up=mix(mix(haze,mid,smoothstep(.02,.35,d.y)),zenith,smoothstep(.25,.85,d.y)), dn=mix(ringA,ringB,smoothstep(-.35,.5,sin(d.x/max(-d.y,.06)*2.6)))*.8;
    vec3 c=mix(dn,up,smoothstep(-.03,.02,d.y)); c+=haze*exp(-abs(d.y)*26.)*.35; return c+sunCol*(smoothstep(.93,.99,dot(d,lamp))*1.1+pow(max(dot(d,sun),0.),24.)*.5); }
  #endif
  void main(){
    vec3 n=normalize(vN), e=normalize(vE), b=vC;
    #ifdef SKIN
    b*=texture2D(uSkin,vT).rgb;
    #endif
    float l=dot(n,lamp), lit=smoothstep(-.22,.66,l);
    vec3 c=mix(b*shade+fill,b*key,lit);
    c+=b*bounce*max(-n.y,0.)*.6;
    c+=rim*pow(1.-max(dot(n,e),0.),3.)*(.2+.5*max(n.y,0.))*.6;
    c+=sunCol*pow(max(dot(reflect(-e,n),lamp),0.),22.)*uGloss;
    vec3 to=uNova.xyz-(cameraPosition-vE); float far=length(to); c+=b*vec3(1.,.76,.44)*uNova.w*(.25+.75*max(dot(n,to/far),0.))*46./(far+16.); // lit by the blast
    #ifdef SKIN
    float bare=max(-vG,0.), fres=pow(1.-max(dot(n,e),0.),4.); c=mix(c,around(reflect(-e,n))*mix(vec3(1.),b*1.3,step(.01,bare)*.7),bare+(1.-bare)*(.07+.5*fres)); // paint is a little shiny, bare metal and glass a lot
    if(uIron>0.){ // invincible: chrome runs from the nose to the tail, and mirrors the sky with a slow drift of colour
      float front=uIron*8.-4.6-(cameraPosition.z-vE.z), on=smoothstep(0.,.6,front), edge=pow(1.-max(dot(n,e),0.),2.5); vec3 m=around(reflect(-e,n)); float grey=dot(m,vec3(.3,.5,.2)); m=mix(vec3(grey),m,.55)*vec3(1.04,1.,.93); m=smoothstep(.12,.92,m)*1.12+edge*.35+(.02+.11*edge)*cos(6.2832*(dot(n,vec3(.35,.6,.2))*1.3+uTime*.3+vec3(0.,.33,.67)))+sunCol*pow(max(dot(reflect(-e,n),lamp),0.),40.);
      c=mix(c,m,on*.95)+vec3(1.,.93,.75)*exp(-front*front*9.)*step(uIron,.995); }
    #endif
    c=mix(c,b*1.12+.06,max(vG,0.));
    c=mix(c,vec3(1.,.97,.9),vF);
    c=mix(c,haze,smoothstep(uFog.x,uFog.y,vD));
    c=mix(c,vec3(.055,.03,.04)+vec3(1.,.66,.30)*pow(1.-max(dot(n,e),0.),3.)*(.35+max(dot(n,to/far),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,vD)));
    gl_FragColor=vec4(c+grain(gl_FragCoord.xy)*.045,1.); }`;
const solid = (gloss = .1, skin) => shader(SOLID_V, SOLID_F, { uGloss: { value: gloss }, uFlash: { value: 0 }, uFog: { value: new THREE.Vector2(110, 345) }, ...(skin && { uSkin: { value: skin }, uIron: { value: 0 } }) }, { vertexColors: true, defines: skin ? { SKIN: 1 } : {} });

/* ----- modelling helpers ----- */
/* skin a list of cross-sections (each the same number of points) and close the ends */
function loft(sections) {
  const out = [], a = new V3, b = new V3, n = new V3, mean = r => r.reduce((m, p) => [m[0] + p[0] / r.length, m[1] + p[1] / r.length, m[2] + p[2] / r.length], [0, 0, 0]);
  const tri = (p, q, r, o) => { // o is inside: flip any face that looks inwards
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b);
    if (n.x * (p[0] - o[0]) + n.y * (p[1] - o[1]) + n.z * (p[2] - o[2]) < 0) out.push(...p, ...r, ...q); else out.push(...p, ...q, ...r);
  };
  const mid = sections.map(mean);
  sections.forEach((s, i) => {
    const t = sections[i + 1]; if (!t) return;
    const o = mid[i].map((v, k) => (v + mid[i + 1][k]) / 2);
    s.forEach((p, j) => { const k = (j + 1) % s.length; tri(p, s[k], t[k], o); tri(p, t[k], t[j], o); });
  });
  for (const [i, k] of [[0, 1], [sections.length - 1, sections.length - 2]]) sections[i].forEach((p, j) => tri(mid[i], p, sections[i][(j + 1) % sections[i].length], mid[k]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
}
const hull8 = (z, w, h, y = 0, x = 0) => [[.5, 1], [1, .3], [.92, -.45], [.42, -.8], [-.42, -.8], [-.92, -.45], [-1, .3], [-.5, 1]].map(([a, b]) => [a * w + x, b * h + y, z]);
const tube = (z0, z1, r0, r1, x = 0, y = 0, n = 14) => new THREE.CylinderGeometry(r1, r0, z1 - z0, n, 1).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2);
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/* round off the shading wherever faces meet at less than the crease */
function soften(p, n, crease) {
  const at = new Map, out = new Float32Array(n.length);
  for (let i = 0; i < p.length; i += 3) { const k = `${Math.round(p[i] * 900)},${Math.round(p[i + 1] * 900)},${Math.round(p[i + 2] * 900)}`; if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  for (const list of at.values()) for (const i of list) { let x = 0, y = 0, z = 0; for (const j of list) if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] > crease) { x += n[j]; y += n[j + 1]; z += n[j + 2]; } const l = Math.hypot(x, y, z) || 1; out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l; }
  return out;
}
/* merge parts into one mesh: [geometry, colour, glow (below 0 is mirror finish), painted by the livery?, crease for smooth shading] */
function fuse(parts) {
  const P = [], N = [], C = [], G = [], T = [];
  for (const [geo, colour, glow = 0, skin = 0, crease = 0] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
    const p = g.attributes.position.array, flat = g.attributes.normal.array, n = crease ? soften(p, flat, crease) : flat, c = new THREE.Color(colour);
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); G.push(glow);
      if (!skin) T.push(.996, .996); else T.push(Math.abs(flat[i + 1]) > .4 ? (p[i] + 2.8) * PAINT / 2048 : (1290 + (p[i + 1] + .7) * PAINT) / 2048, (p[i + 2] + 3.7) * PAINT / 1440); // from above, or from the side
    }
  }
  const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('aGlow', G, 1); set('uv', T, 2); return g;
}
const PAINT = 226; // livery pixels per ship unit
const INK = '#14201f', CREAM = '#fff0d6', CORAL = '#e84a2a', HULL = '#f8b81a';

/* ----- the ship -------------------------------------------------------------
   A smooth lofted hull with polished paint and parts that move: the outer wings
   sweep back under boost, the canards tip as you climb, the engine petals open,
   the guns recoil. The six missiles on the wings are the ones you have left, and
   the bomb on its back is there when the nuke is ready.
   The paint is one 2D canvas: seen from above on the left, from the side on the
   right, both drawn in ship units with the nose at the top.
   --------------------------------------------------------------------------- */
const liveryCanvas = document.createElement('canvas'); liveryCanvas.width = 2048; liveryCanvas.height = 1440;
const livery = new THREE.CanvasTexture(liveryCanvas); livery.flipY = false; livery.anisotropy = 8;
function paintShip() {
  const c = liveryCanvas.getContext('2d'), k = PAINT, both = f => { for (const s of [1, -1]) { c.save(); c.scale(s, 1); f(s); c.restore(); } }; let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const block = (f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); }, poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(q => c.lineTo(...q)); c.fill(); };
  const seam = (x0, y0, x1, y1) => { // a panel joint: dark line, light edge, rivets alongside
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * .011, ny = (x1 - x0) / l * .011;
    for (const [col, m] of [['rgba(18,28,28,.62)', 0], ['rgba(255,250,232,.38)', 1]]) { c.strokeStyle = col; c.lineWidth = .0095; c.beginPath(); c.moveTo(x0 + nx * m, y0 + ny * m); c.lineTo(x1 + nx * m, y1 + ny * m); c.stroke(); }
    c.fillStyle = 'rgba(18,28,28,.45)'; for (let d = .03; d < l; d += .055) for (const m of [-2.6, 3.4]) c.fillRect(x0 + (x1 - x0) * d / l + nx * m - .004, y0 + (y1 - y0) * d / l + ny * m - .004, .008, .008);
  };
  const type = (t, x, y, size, col, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px "Saira Stencil One", Impact, sans-serif`; c.fillText(t, 0, 0); c.restore(); };
  const hazard = (x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); block(CREAM, x, y, w, h); for (let q = x - h; q < x + w; q += .11) poly(INK, [q, y + h], [q + h, y], [q + h + .055, y], [q + .055, y + h]); c.restore(); };
  const roundel = (x, y, q) => { c.fillStyle = INK; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.save(); c.translate(x, y); c.rotate(-.35); for (const [col, w, a, b] of [[HULL, .28, 1.75, .5], [INK, .16, 1.95, .58]]) { c.strokeStyle = col; c.lineWidth = q * w; c.beginPath(); c.ellipse(0, 0, q * a, q * b, 0, 0, TAU); c.stroke(); } c.restore(); };
  c.setTransform(1, 0, 0, 1, 0, 0); block('#fff', 0, 0, 2048, 1440); block(HULL, 0, 0, 1835, 1440);

  // from above
  c.setTransform(k, 0, 0, k, 2.8 * k, 3.7 * k);
  const le = x => -.26 + (x - 1.2) * .85; // the wing's leading edge
  both(s => {
    const band = (f, a, b, x0 = 1.24, x1 = 2.9) => poly(f, [x0, le(x0) + a], [x1, le(x1) + a], [x1, le(x1) + b], [x0, le(x0) + b]);
    band(INK, -.3, .105); band(CREAM, .105, .14); band(CREAM, .47, .5); band(INK, .5, .69); band(CREAM, .69, .72);
    block(CREAM, 2.2, -.6, .05, 3); block(CORAL, 2.25, -.6, .6, 3); hazard(1.27, 1.3, .93, .13);
    for (const a of [.3, .82]) seam(1.27, le(1.27) + a, 2.72, le(2.72) + a); for (const x of [1.5, 1.95]) seam(x, le(x) + .14, x, 1.5); seam(1.27, 1.27, 2.7, 1.32);
    block(CREAM, .5, -.24, .78, .2); block(INK, .5, -.04, .78, .035); for (const y of [1.26, 1.4]) block(INK, .5, y, .78, .075); block('rgba(40,36,34,.55)', .5, 1.66, .78, .6); // engine bands and scorched tail
    for (let i = 0; i < 6; i++) block('rgba(18,28,28,.8)', .72, .3 + i * .09, .32, .036); for (const y of [.18, .92, 1.16]) seam(.52, y, 1.24, y);
    poly(INK, [.2, -2.55], [1.02, -.5], [.9, -.5], [.2, -2.2]); poly(CREAM, [.2, -2.2], [.9, -.5], [.85, -.5], [.2, -2.07]); // strakes
  });
  type('07', -1.72, .98, .5, INK); roundel(1.73, .96, .155); type('NO STEP', 1.72, 1.225, .06, INK); type('NO STEP', -1.72, 1.225, .06, INK); type('DANGER', .88, -.12, .07, CORAL); type('DANGER', -.88, -.12, .07, CORAL);
  block(INK, -.15, -3.7, .3, 6.4); block(CREAM, -.215, -3.7, .035, 6.4); block(CREAM, .18, -3.7, .035, 6.4); // spine stripe
  block(CORAL, -1, -3.7, 2, .82); block(CREAM, -1, -2.88, 2, .05); block(INK, -1, -2.83, 2, .025);
  for (const y of [-2.5, -2.15, -.35, .15, .62, 1.08, 1.55]) seam(-.5, y, .5, y); both(() => { seam(.3, -2.5, .42, 1.9); type('RESCUE', .335, -.78, .055, CORAL, Math.PI / 2); });

  // from the side: x is height now
  c.setTransform(k, 0, 0, k, 1290 + .7 * k, 3.7 * k);
  block(INK, -.7, -3.7, .66, 6.4); block(CREAM, -.04, -3.7, .03, 6.4); block(CORAL, -.7, -3.7, 1.2, .82); block(CREAM, -.7, -2.88, 1.2, .05); block(INK, -.7, -2.83, 1.2, .025);
  block(CREAM, -.03, -.24, .6, .2); block(INK, -.03, -.04, .6, .035); for (const y of [1.26, 1.4]) block(INK, -.03, y, .6, .075); block('rgba(40,36,34,.55)', -.2, 1.66, .78, .6);
  for (const y of [-2.4, -1.7, -1.2, .3, .7, 1.1]) seam(-.25, y, .5, y); hazard(.0, .82, .2, .16);
  block(CREAM, .585, -.2, 1.2, 3); poly(INK, [.6, 1.0], [1.14, 1.42], [1.14, 1.62], [.6, 1.2]); poly(CORAL, [1.1, 0], [1.7, 0], [1.7, 3], [1.1, 3]); block(INK, 1.075, 0, .025, 3); roundel(.8, 1.62, .07); seam(.6, 1.72, 1.1, 1.9); seam(.84, .8, .84, 2);

  // wear: streaks along the airflow, chips, soot by the engines
  c.setTransform(k, 0, 0, k, 2.8 * k, 3.7 * k);
  for (let i = 0; i < 520; i++) { c.fillStyle = r() > .55 ? `rgba(255,248,230,${.12 + r() * .3})` : `rgba(48,34,18,${.08 + r() * .2})`; c.fillRect(-2.8 + r() * 8, -3.6 + r() * 6, .005 + r() * .012, .03 + r() * .26); }
  for (let i = 0; i < 260; i++) { const x = 1.24 + r() * 1.5; c.fillStyle = `rgba(214,222,214,${.4 + r() * .5})`; c.fillRect((r() > .5 ? 1 : -1) * x, le(x) - .02 + r() * r() * .1, .01 + r() * .025, .008 + r() * .02); }
  const soot = c.createLinearGradient(0, 1.2, 0, 2.3); soot.addColorStop(0, 'rgba(24,22,20,0)'); soot.addColorStop(1, 'rgba(24,22,20,.6)'); block(soot, -1.28, 1.2, 2.56, 1.4); c.setTransform(k, 0, 0, k, 1290 + .7 * k, 3.7 * k); block(soot, -.7, 1.2, 1.27, 1.4);
  c.setTransform(1, 0, 0, 1, 0, 0); block('#fff', 1836, 0, 212, 1440); // plain white, for parts with their own colour
  livery.needsUpdate = true;
}
const oval = (z, w, top, bot, y = 0, x = 0, p = 2.3, n = 22) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / p; return [Math.sign(c) * Math.abs(c) ** e * w + x, Math.sign(s) * Math.abs(s) ** e * (s > 0 ? top : bot) + y, z]; }); // cross-section: p 2 is round, higher is boxier
const disk = (z, r, x = 0, y = 0, n = 14) => oval(z, r, r, r, y, x, 2, n);
/* a wing section from leading to trailing edge; tilt stands it up for winglets and fins */
const foil = (x, y, z0, z1, t, tilt = 0) => { const u = [0, .025, .1, .28, .55, .8, 1], k = v => 10 * (.2969 * Math.sqrt(v) - .126 * v - .3516 * v * v + .2843 * v ** 3 - .1036 * v ** 4), at = (v, d) => [x - Math.sin(tilt) * d, y + Math.cos(tilt) * d, lerp(z0, z1, v)]; return [...u.map(v => at(v, t * k(v))), ...u.slice(1, -1).reverse().map(v => at(v, -t * k(v)))]; };
const STEEL = '#8d9b98', GUNMETAL = '#3b4846', MINT = '#a8ffe9', EDGE = .55;
const missileOf = (nose, band, tail, lit = 0) => fuse([[loft([disk(-.48, .004), disk(-.38, .03), disk(-.27, .046), disk(-.2, .048)]), nose, lit, 0, EDGE], [loft([disk(-.2, .048), disk(.08, .048)]), CREAM, 0, 0, EDGE], [loft([disk(.08, .05), disk(.14, .05)]), band, lit, 0, EDGE], [loft([disk(.14, .048), disk(.36, .048), disk(.4, .036)]), CREAM, 0, 0, EDGE],
  [box(.006, .19, .13, 0, 0, .31), INK], [box(.19, .006, .13, 0, 0, .31), INK], [box(.006, .11, .06, 0, 0, -.08), GUNMETAL], [box(.11, .006, .06, 0, 0, -.08), GUNMETAL], [loft([disk(.4, .03), disk(.41, .03)]), tail, 1]]);
const MISSILES = [missileOf(CORAL, INK, '#ffb04a'), missileOf('#35d6c0', '#14635f', '#c9fff2', .7), missileOf('#ffc933', '#b3240f', '#fff1c4', .8)], missileGeo = MISSILES[0]; // standard, hunter, storm
const ship = new THREE.Group(), NOZZLES = [[-.88, .2, 2.32, 1], [.88, .2, 2.32, 1], [0, .1, 2.34, .5]], GUNS = [1.12, -.22, -2.05];
{
  const paint = solid(.32, livery), moving = (parts, x, y, z) => { const m = new THREE.Mesh(fuse(parts).translate(-x, -y, -z), paint); m.position.set(x, y, z); m.frustumCulled = false; ship.add(m); return m; };
  const dome = (z, w, h, y) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; }), CAN = [[-2.15, .04, .03, .03], [-1.86, .17, .19, .06], [-1.5, .235, .33, .11], [-1.1, .26, .4, .17], [-.7, .24, .37, .24], [-.35, .17, .25, .32], [-.08, .05, .05, .4]];
  const canopy = (z, grow = 0, squat = 1) => { let i = 0; while (i < CAN.length - 2 && CAN[i + 1][0] < z) i++; const a = CAN[i], b = CAN[i + 1], t = (z - a[0]) / (b[0] - a[0]); return dome(z, lerp(a[1], b[1], t) + grow, lerp(a[2], b[2], t) * squat + grow, lerp(a[3], b[3], t)); };
  const hull = [
    [loft([oval(-3.5, .012, .012, .012, -.17), oval(-3.25, .085, .055, .05, -.165), oval(-2.9, .16, .1, .085, -.15), oval(-2.4, .25, .16, .12, -.12), oval(-1.9, .33, .22, .16, -.08), oval(-1.3, .41, .3, .2, -.03), oval(-.7, .47, .36, .24), oval(0, .52, .4, .27, .03), oval(.7, .52, .4, .28, .05), oval(1.3, .45, .36, .26, .07), oval(1.8, .34, .28, .22, .09), oval(2.12, .25, .21, .19, .1)]), '#fff', 0, 1, EDGE],
    [loft([disk(-4.05, .006, 0, -.17, 6), disk(-3.45, .018, 0, -.17, 6)]), STEEL, -.5], [new THREE.IcosahedronGeometry(.08, 2).translate(0, -.27, -2.4), STEEL, -.7, 0, EDGE],
    [loft(CAN.map(a => dome(...a))), '#0c3540', -.62, 0, EDGE], [loft([-2.1, -1.8, -1.4, -1, -.6, -.3, -.12].map(z => canopy(z, .022, .34))), INK, 0, 0, EDGE], // glass, and the sill it sits in
    ...[[-1.66, -1.6], [-1.02, -.97], [-.5, -.46]].map(([a, b]) => [loft([canopy(a, .012), canopy(b, .012)]), CREAM, 0, 0, EDGE]),
    [loft([oval(-.25, .05, .03, .05, .44), oval(0, .12, .1, .1, .43), oval(.5, .15, .12, .1, .42), oval(1.2, .13, .12, .1, .39), oval(1.8, .07, .08, .06, .34), oval(2.1, .02, .02, .02, .31)]), '#fff', 0, 1, EDGE],
    ...[0, 1, 2].map(i => [box(.15, .02, .045, 0, .505 - i * .022, 1.38 + i * .12), '#ff7a3a', .9]), [box(.014, .24, .06, 0, .5, 1.96), INK],
    [loft([disk(2.08, .22, 0, .1, 18), disk(2.34, .165, 0, .1, 18)]), GUNMETAL, -.4, 0, EDGE], [loft([disk(2.345, .13, 0, .1, 16), disk(2.35, .13, 0, .1, 16)]), '#ff8a3c', 1]
  ];
  for (const s of [1, -1]) hull.push(
    [loft([foil(.24 * s, -.06, -2.55, .2, .045), foil(.62 * s, -.05, -1.35, .3, .04), foil(1.02 * s, -.03, -.5, .4, .025)]), '#fff', 0, 1, EDGE], // strake
    [loft([oval(-.85, .2, .17, .19, .1, .8 * s, 5), oval(-.5, .25, .22, .24, .12, .82 * s, 4.5), oval(0, .31, .29, .29, .15, .85 * s, 3.4), oval(.5, .365, .355, .35, .18, .87 * s, 2.6), oval(1, .385, .385, .38, .2, .88 * s, 2.1), oval(1.5, .385, .385, .385, .2, .88 * s, 2), oval(1.9, .36, .36, .36, .2, .88 * s, 2)]), '#fff', 0, 1, EDGE], // intake running into the engine
    [loft([oval(-.9, .222, .192, .212, .1, .795 * s, 5), oval(-.8, .232, .2, .222, .1, .803 * s, 5)]), CREAM, 0, 0, EDGE], [loft([oval(-.912, .172, .142, .162, .1, .795 * s, 5), oval(-.9, .172, .142, .162, .1, .795 * s, 5)]), '#071012'], [box(.03, .36, .5, .575 * s, .1, -.62), INK],
    [loft([disk(1.88, .365, .88 * s, .2, 22), disk(2.03, .345, .88 * s, .2, 22)]), GUNMETAL, -.4, 0, EDGE],
    ...[[2.0, .31, '#a8331a', .85], [2.012, .21, '#ffa63e', 1], [2.024, .1, '#fff1d0', 1]].map(([z, q, col, g]) => [loft([disk(z, q, .88 * s, .2, 20), disk(z + .006, q, .88 * s, .2, 20)]), col, g]),
    [loft([foil(.5 * s, .02, -1, 1.55, .1), foil(.9 * s, 0, -.55, 1.5, .085), foil(1.28 * s, -.03, -.2, 1.42, .07)]), '#fff', 0, 1, EDGE], // fixed wing root
    [loft([foil(.98 * s, .48, .62, 1.85, .05, 1.4 * s), foil(1.1 * s, .84, .94, 1.98, .04, 1.3 * s), foil(1.2 * s, 1.12, 1.22, 2.1, .028, 1.3 * s), foil(1.27 * s, 1.32, 1.42, 2.17, .012, 1.3 * s)]), '#fff', 0, 1, EDGE], // tail fin
    [loft([foil(.94 * s, -.1, .9, 1.7, .035, 1.8 * s), foil(1.1 * s, -.44, 1.28, 1.86, .014, 1.9 * s)]), INK, 0, 0, EDGE], [box(.03, .03, .1, 1.27 * s, 1.33, 2.14), s > 0 ? '#ff5a3a' : MINT, 1],
    [box(.014, .03, .62, .522 * s, .1, .35), MINT, 1], ...[0, 1, 2, 3].map(i => [box(.03, .17, .035, .478 * s, .14, -.62 + i * .1), INK]),
    [loft([oval(-.55, .05, .05, .05, -.22, 1.12 * s), oval(-.2, .1, .1, .1, -.21, 1.12 * s), oval(.6, .1, .1, .1, -.18, 1.12 * s), oval(1.05, .03, .03, .03, -.16, 1.12 * s)]), CREAM, 0, 0, EDGE]);
  ship.body = moving(hull, 0, 0, 0);
  const wx = 1.22, wy = -.02, wz = .62, RAILS = [[1.44, -.045, .66], [1.76, -.075, .86], [2.08, -.1, 1.04]];
  ship.wings = [1, -1].map(s => moving([
    [loft([foil(1.2 * s, -.025, -.26, 1.4, .068), foil(1.6 * s, -.06, .08, 1.42, .055), foil(2.05 * s, -.1, .46, 1.46, .042), foil(2.38 * s, -.11, .74, 1.52, .034, .12 * s), foil(2.53 * s, -.05, .9, 1.58, .028, .6 * s), foil(2.62 * s, .1, 1.05, 1.66, .024, 1.1 * s), foil(2.68 * s, .36, 1.23, 1.76, .018, 1.35 * s), foil(2.72 * s, .58, 1.38, 1.85, .01, 1.4 * s)]), '#fff', 0, 1, EDGE],
    [loft([[1.27, -.03, -.2], [1.6, -.06, .08], [2.05, -.1, .46], [2.4, -.108, .755]].map(([x, y, z]) => [[x * s, y + .016, z], [x * s, y, z - .022], [x * s, y - .016, z], [x * s, y, z + .012]])), MINT, 1], // light along the leading edge
    [loft([oval(.45, .01, .01, .01, -.11, 2.42 * s, 2, 10), oval(.68, .06, .06, .06, -.11, 2.42 * s, 2, 10), oval(1.6, .062, .062, .062, -.11, 2.42 * s, 2, 10), oval(1.9, .02, .02, .02, -.11, 2.42 * s, 2, 10)]), INK, 0, 0, EDGE],
    ...RAILS.map(([x, y, z]) => [box(.035, .07, .62, x * s, y + .075, z), INK]), [box(.03, .06, .09, 2.72 * s, .6, 1.82), s > 0 ? '#ff5a3a' : MINT, 1]
  ], wx * s, wy, wz));
  ship.rack = [...RAILS, [1.6, .05, .77], [1.92, .02, .96], [2.22, 0, 1.13]].flatMap(([x, y, z]) => [1, -1].map((s, i) => { const m = new THREE.Mesh(missileGeo, paint); m.position.set((x - wx) * s, y + .16 - wy, z - wz); m.frustumCulled = false; ship.wings[i].add(m); return m; })); // the last six stack on top once you've upgraded
  ship.canards = moving([1, -1].map(s => [loft([foil(.24 * s, -.06, -2.06, -1.52, .03), foil(.66 * s, -.03, -1.84, -1.44, .022), foil(1.0 * s, 0, -1.62, -1.38, .008)]), CORAL, 0, 0, EDGE]), 0, -.05, -1.75);
  ship.guns = [1, -1].map(s => moving([[tube(-1.98, -.5, .034, .042, 1.12 * s, -.22, 12), STEEL, -.5, 0, EDGE], [tube(-1.2, -.36, .062, .075, 1.12 * s, -.22, 14), INK, 0, 0, EDGE], [tube(-2.05, -1.88, .056, .056, 1.12 * s, -.22, 12), GUNMETAL, -.35, 0, EDGE], [tube(-1.26, -1.18, .08, .08, 1.12 * s, -.22, 14), HULL, 0, 0, EDGE], [tube(-.98, -.92, .08, .08, 1.12 * s, -.22, 14), CREAM, 0, 0, EDGE]], 1.12 * s, -.22, 0));
  /* what each gun upgrade bolts on: a second barrel, a chin gun, plasma coils, outboard guns, and finally the lances */
  const hang = (parent, parts, x, y, z) => { const m = new THREE.Mesh(fuse(parts).translate(-x, -y, -z), paint); m.frustumCulled = false; m.visible = false; parent.add(m); return m; }, coil = (x, y, z, r = .1) => [new THREE.TorusGeometry(r, .026, 6, 16).translate(x, y, z), MINT, 1];
  const chin = [[loft([oval(-2.95, .03, .03, .03, -.4), oval(-2.6, .09, .07, .07, -.36), oval(-1.8, .12, .1, .1, -.32), oval(-1.2, .05, .05, .04, -.28)]), INK, 0, 0, EDGE], [tube(-3.35, -2.5, .036, .044, 0, -.39, 12), STEEL, -.5, 0, EDGE], [tube(-3.38, -3.24, .058, .058, 0, -.39, 12), GUNMETAL, -.35, 0, EDGE], [tube(-2.3, -2.22, .115, .115, 0, -.345, 14), HULL, 0, 0, EDGE]];
  ship.kit = [[], [],
    [1, -1].map((s, i) => hang(ship.guns[i], [[tube(-1.72, -.4, .03, .038, 1.12 * s, -.385, 12), STEEL, -.5, 0, EDGE], [tube(-1.78, -1.62, .05, .05, 1.12 * s, -.385, 12), GUNMETAL, -.35, 0, EDGE], [box(.13, .2, .3, 1.12 * s, -.31, -.98), INK], [box(.14, .05, .1, 1.12 * s, -.31, -1.0), HULL]], 1.12 * s, -.22, 0)),
    [hang(ship, chin, 0, 0, 0)],
    [...[1, -1].map((s, i) => hang(ship.guns[i], [coil(1.12 * s, -.22, -1.78), coil(1.12 * s, -.22, -1.6, .115), coil(1.12 * s, -.22, -1.42, .13), [tube(-1.4, -.5, .1, .12, 1.12 * s, -.22, 14), INK, 0, 0, EDGE], [tube(-2.12, -1.98, .07, .07, 1.12 * s, -.22, 12), CREAM, 0, 0, EDGE]], 1.12 * s, -.22, 0)), hang(ship, [coil(0, -.39, -3.12, .085), coil(0, -.385, -2.96, .095), ...[1, -1].flatMap(s => [-.13, .13].map(o => [loft([-.1, .6, 1.5].map(z => [[-.018, 0], [.018, 0], [.018, .02], [-.018, .02]].map(([a, b]) => [.88 * s + o + a, .572 + b, z]))), MINT, 1]))], 0, 0, 0)],
    [1, -1].map((s, i) => hang(ship.wings[i], [[loft([oval(-.6, .02, .02, .02, -.26, 1.94 * s), oval(-.2, .085, .085, .085, -.25, 1.94 * s), oval(.7, .085, .085, .085, -.23, 1.94 * s), oval(1.1, .03, .03, .03, -.21, 1.94 * s)]), HULL, 0, 0, EDGE], [tube(-1.25, -.3, .03, .04, 1.94 * s, -.26, 12), STEEL, -.5, 0, EDGE], coil(1.94 * s, -.26, -1.02, .075), coil(1.94 * s, -.26, -.88, .085), [box(.04, .14, .5, 1.94 * s, -.16, .3), INK]], wx * s, wy, wz)),
    [1, -1].map(s => hang(ship, [...[1, -1].flatMap(u => [[loft([[-2.45, .012, .02], [-1.8, .035, .06], [-.2, .05, .085], [1.45, .03, .05]].map(([z, w, h]) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [.88 * s + u * .15 + a, .8 + b, z]))), CREAM], [box(.016, .05, 3.2, .88 * s + u * .1, .8, -.6), MINT, 1], [box(.05, .17, .22, .88 * s + u * .13, .66, .3), INK], [box(.05, .17, .22, .88 * s + u * .13, .66, 1.1), INK]]),
      [tube(-1.7, 1.2, .035, .05, .88 * s, .79, 10), '#eafff9', 1], coil(.88 * s, .8, -1.5, .2), coil(.88 * s, .8, -.8, .22), coil(.88 * s, .8, -.1, .24)], 0, 0, 0)) // rails along the top of the engines
  ];
  /* late tech, one more pair for every level. Turrets: on the wing roots, the fins, the outer wings. Lightning coils: on the winglets, the engines, the wing leading edge */
  const turret = (x, y, z, r = .1) => [[new THREE.SphereGeometry(r, 12, 8, 0, TAU, 0, Math.PI * .62).translate(x, y, z), HULL, 0, 0, EDGE], [tube(z - r * 2.7, z - r * .5, r * .2, r * .26, x, y + r * .42, 8), GUNMETAL, -.4, 0, EDGE], [tube(z - r * 2.85, z - r * 2.6, r * .34, r * .34, x, y + r * .42, 8), '#c9ecff', 1], [new THREE.TorusGeometry(r * 1.05, r * .16, 5, 14).rotateX(Math.PI / 2).translate(x, y - r * .1, z), INK]];
  const ring3 = (x, y, z, r, t = .024) => [new THREE.TorusGeometry(r, t, 6, 18).translate(x, y, z), '#b3a2ff', 1], on = (list, f) => [1, -1].map((s, i) => hang(list ? list[i] : ship, f(s), list ? wx * s : 0, list ? wy : 0, list ? wz : 0));
  ship.tech = { ward: [on(null, s => turret(1.3 * s, .13, .02, .12)), on(null, s => turret(1.22 * s, 1.26, 1.62, .1)), on(ship.wings, s => turret(2.36 * s, -.03, .98, .1))],
    arc: [on(ship.wings, s => [ring3(2.725 * s, .5, 1.52, .1), ring3(2.725 * s, .5, 1.64, .125), ring3(2.725 * s, .5, 1.76, .1), [new THREE.SphereGeometry(.055, 10, 8).translate(2.725 * s, .5, 1.38), '#efeaff', 1]]), on(null, s => [ring3(.88 * s, .2, 1.02, .425, .03), ring3(.88 * s, .2, 1.24, .425, .03)]), on(ship.wings, s => [ring3(1.62 * s, -.05, .12, .1), ring3(2.06 * s, -.09, .48, .09)])] };
  ship.arm = (guns, look, ward, arc) => { ship.kit.forEach((list, i) => list.forEach(m => { m.visible = i > 1 && guns >= i; })); ship.rack.forEach(m => { m.geometry = MISSILES[look]; }); for (const [list, v] of [[ship.tech.ward, ward], [ship.tech.arc, arc]]) list.forEach((pair, i) => pair.forEach(m => { m.visible = v > i; })); };
  const petal = (a, col) => { const ring = (z, q) => { const d = TAU / 14 * .43, at = (g, h) => [Math.cos(a + h) * g, Math.sin(a + h) * g, z]; return [at(q, -d), at(q, d), at(q - .03, d), at(q - .03, -d)]; }; return [loft([ring(1.98, .35), ring(2.2, .325), ring(2.44, .262)]), col, -.5]; };
  ship.petals = [1, -1].map(s => { const m = moving(Array.from({ length: 14 }, (_, i) => petal(i / 14 * TAU, i % 2 ? '#64726f' : '#495653')), 0, 0, 0); m.position.set(.88 * s, .2, 0); return m; });
  ship.bomb = moving([[loft([disk(.02, .02, 0, .67), disk(.12, .09, 0, .67), disk(.28, .128, 0, .67)]), CORAL, 0, 0, EDGE], [loft([disk(.28, .128, 0, .67), disk(.42, .128, 0, .67)]), CREAM, 0, 0, EDGE], [loft([disk(.42, .13, 0, .67), disk(.54, .13, 0, .67)]), INK, 0, 0, EDGE], [loft([disk(.54, .134, 0, .67), disk(.6, .134, 0, .67)]), '#ff6a3c', 1], [loft([disk(.6, .128, 0, .67), disk(.95, .128, 0, .67), disk(1.14, .06, 0, .67)]), HULL, 0, 0, EDGE], [box(.4, .014, .2, 0, .67, 1.08), INK], [box(.014, .3, .2, 0, .72, 1.08), INK]], 0, 0, 0);
  paintShip(); document.fonts?.load('40px "Saira Stencil One"').then(paintShip, () => {});

  /* flames: a soft sheath with shock diamonds and a thin hot core */
  const flame = core => shader(`varying vec2 vQ; varying float vN; void main(){ vQ=uv; vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); vN=abs(dot(n,normalize(cameraPosition-w.xyz))); gl_Position=projectionMatrix*course(viewMatrix*w); }`, `
    varying vec2 vQ; varying float vN; uniform float uBoost;
    void main(){ float t=1.-vQ.y, f=.82+.18*sin(uTime*71.+t*17.)*sin(uTime*43.), beat=t*mix(16.,27.,uBoost)-uTime*34., dia=.62+.38*sin(beat);
      float a=pow(1.-t,${core ? '1.1' : '1.7'})*smoothstep(${core ? '.0,.5' : '.05,.8'},vN)*f*mix(1.,dia,smoothstep(.06,.3,t)*(.35+.65*uBoost));
      vec3 c=${core ? 'mix(vec3(1.,.80,.46),vec3(.86,1.,.98),uBoost)' : 'mix(mix(vec3(1.,.34,.10),vec3(.22,.80,.95),uBoost),vec3(1.,.90,.66),pow(1.-t,4.)*vN)'};
      gl_FragColor=vec4(c*a,a*${core ? '.7' : '.3'}); }`, { uBoost: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  ship.fire = [flame(false), flame(true)];
  const cone = new THREE.CylinderGeometry(.25, .03, 1, 18, 10, true).rotateX(-Math.PI / 2).translate(0, 0, .5);
  ship.flames = NOZZLES.map(([x, y, z, size]) => ship.fire.map((mat, i) => { const m = new THREE.Mesh(cone, mat); m.position.set(x, y, z - .12); m.renderOrder = 5 + i; m.size = size * (i ? .5 : 1); m.frustumCulled = false; ship.add(m); return m; }));

  /* the shield: hexagons that light up in a ring from wherever you were hit */
  ship.bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 14), shader(`varying vec3 vO,vN,vE; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, `
    varying vec3 vO,vN,vE; uniform vec3 uHit; uniform float uSince,uOn,uWarm;
    float hexes(vec2 p){ p.x*=1.1547; p.y+=mod(floor(p.x),2.)*.5; p=abs(fract(p)-.5); return abs(max(p.x*1.5+p.y,p.y*2.)-1.); }
    void main(){ vec3 o=normalize(vO); float rimv=pow(1.-abs(dot(normalize(vN),normalize(vE))),2.4), d=acos(clamp(dot(o,normalize(uHit)),-1.,1.));
      vec2 q=vec2(atan(o.x,o.z)*2.9,o.y*4.6); float edge=smoothstep(.16,.02,hexes(q)), wave=exp(-pow((d-uSince*4.2)*2.4,2.))*exp(-uSince*1.5), hot=exp(-d*2.6)*exp(-uSince*4.);
      float a=(rimv*.42+edge*(.13+wave*1.1)+wave*.28+hot*.8)*uOn; vec3 c=mix(mix(vec3(.40,.95,.88),vec3(1.,.80,.42),uWarm),vec3(1.,.97,.86),clamp(wave+hot,0.,1.));
      gl_FragColor=vec4(c*a,a*.35); }`, { uHit: { value: new V3(0, 0, -1) }, uSince: { value: 9 }, uOn: { value: 0 }, uWarm: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ship.bubble.scale.set(3.3, 1.7, 3.9); ship.bubble.position.z = -.4; ship.bubble.renderOrder = 7; ship.bubble.frustumCulled = false; ship.add(ship.bubble);
  /* the bow wave when you charge while invincible: a hood of hot light streaming back from the nose */
  const hood = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(4.3 * Math.sqrt(i / 14), -5.8 + 7.2 * i / 14)), 48).rotateX(Math.PI / 2);
  ship.ram = new THREE.Mesh(hood, shader(`varying vec2 vQ; varying vec3 vN,vE; void main(){ vQ=uv; vec4 w=modelMatrix*vec4(position,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; gl_Position=projectionMatrix*course(viewMatrix*w); }`, `
    varying vec2 vQ; varying vec3 vN,vE; uniform sampler2D uGrain; uniform float uOn;
    void main(){ float e=1.-abs(dot(normalize(vN),normalize(vE))), u=vQ.y, s=texture2D(uGrain,vec2(vQ.x*5.,u*.07-uTime*.55)).r*.65+texture2D(uGrain,vec2(vQ.x*12.,u*.14-uTime*1.2)).r*.5;
      float a=min(1.,(pow(e,2.)*2.3+.05)*smoothstep(1.,.6,u)*smoothstep(.34,.74,s+.22*(1.-u)))*uOn; vec3 c=mix(vec3(1.,.98,.90),mix(vec3(1.,.70,.26),vec3(1.,.90,.70),.5+.5*sin(uTime*5.+vQ.x*18.85)),smoothstep(.05,.6,u)); gl_FragColor=vec4(c*a,a*.62); }`, { uGrain: { value: grainTex }, uOn: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  ship.ram.renderOrder = 8; ship.ram.frustumCulled = false; ship.ram.visible = false; ship.add(ship.ram);
  ship.scale.setScalar(.94); scene.add(ship);
}
/* put every moving part where it belongs. push is boost, kick counts down after each gun fires */
ship.flex = (t, push, lift, kick, missiles, bomb) => {
  const sweep = Math.min(1, push) * .56;
  ship.wings.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.set(0, -s * sweep, s * (clamp(lift * .012, -.1, .13) + .012 * Math.sin(t * 2.1))); });
  ship.canards.rotation.x = clamp(lift * -.05, -.45, .45); ship.guns.forEach((m, i) => { m.position.z = kick[i] * .3; });
  ship.petals.forEach(m => m.scale.set(1 + push * .2, 1 + push * .2, 1 - push * .06)); ship.rack.forEach((m, i) => { m.visible = i < missiles; }); ship.bomb.visible = bomb;
  for (const m of ship.fire) m.uniforms.uBoost.value = Math.min(1, push);
  ship.flames.forEach((pair, i) => pair.forEach((m, j) => m.scale.set(m.size * (1 + push * .3), m.size * (1 + push * .3), (j ? 1.7 + push * 3.2 : 2.7 + push * 4.4) * (.55 + .45 * NOZZLES[i][3]) * (.93 + .07 * Math.sin(t * 60 + i * 2)))));
};

/* ----- things that come in numbers are drawn as instanced herds ----- */
const dummy = new THREE.Object3D(), tint = new THREE.Color(), AHEAD = new V3(0, 0, -1), heading = new V3;
class Herd {
  constructor(geo, mat, max) {
    this.m = new THREE.InstancedMesh(geo, mat, max); this.max = max; this.n = 0;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    this.flash = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); geo.setAttribute('iFlash', this.flash);
    this.m.frustumCulled = false; this.m.count = 0; scene.add(this.m);
  }
  put(x, y, z, size, rx = 0, ry = 0, rz = 0, colour = null, flash = 0) {
    if (this.n >= this.max) return;
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz);
    if (size.length) dummy.scale.set(...size); else dummy.scale.setScalar(size);
    dummy.updateMatrix(); this.m.setMatrixAt(this.n, dummy.matrix);
    if (colour) this.m.setColorAt(this.n, colour);
    this.flash.array[this.n++] = flash;
  }
  aim(x, y, z, size, dx, dy, dz, spin = 0) { // nose along a direction
    if (this.n >= this.max) return;
    dummy.position.set(x, y, z); dummy.quaternion.setFromUnitVectors(AHEAD, heading.set(dx, dy, dz).normalize()); dummy.rotateZ(spin); dummy.scale.setScalar(size); dummy.updateMatrix(); this.m.setMatrixAt(this.n, dummy.matrix); this.flash.array[this.n++] = 0;
  }
  flush() { const { m, n } = this; m.count = n; m.visible = n > 0; if (n) for (const a of [m.instanceMatrix, m.instanceColor, this.flash]) { a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}

/* ice: a lumpy ball with a few craters pressed into it */
function rockGeo(detail, seed, craters) {
  const v = Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); });
  const at = (x, y, z) => v[((x * 73 ^ y * 179 ^ z * 283) & 4095)];
  const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j), h = smooth(0, 1, z - k); return lerp(lerp(lerp(at(i, j, k), at(i + 1, j, k), f), lerp(at(i, j + 1, k), at(i + 1, j + 1, k), f), g), lerp(lerp(at(i, j, k + 1), at(i + 1, j, k + 1), f), lerp(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), f), g), h); };
  const pits = Array.from({ length: craters }, (_, i) => ({ d: new V3(v[i * 3] - .5, v[i * 3 + 1] - .5, v[i * 3 + 2] - .5).normalize(), a: .28 + v[i + 90] * .42, k: .1 + v[i + 120] * .12 }));
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, d = new V3, col = [];
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = .72 + n3(d.x * 1.4 + 9, d.y * 1.4 + 9, d.z * 1.4 + 9) * .46 + n3(d.x * 3.1 + 20, d.y * 3.1 + 20, d.z * 3.1 + 20) * .2;
    for (const c of pits) { const t = Math.acos(clamp(d.dot(c.d), -1, 1)) / c.a; if (t < 1.25) r += t < 1 ? -c.k * (1 - t * t) : c.k * .35 * (1 - Math.abs(t - 1.12) / .13); }
    p.setXYZ(i, d.x * r, d.y * r, d.z * r); const s = clamp(.66 + (r - .8) * .9, .5, 1); col.push(s, s, s);
  }
  g.computeVertexNormals(); g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2));
  return g;
}
const plain = solid(.06), glossy = solid(.3);
const rockHerds = [new Herd(rockGeo(2, 1, 3), plain, 110), new Herd(rockGeo(2, 5, 4), plain, 110), new Herd(rockGeo(3, 9, 7), plain, 60)];
const moonlet = new THREE.Mesh(rockGeo(5, 14, 22), solid(.04)); moonlet.frustumCulled = false; moonlet.visible = false; scene.add(moonlet);
moonlet.material.uniforms.uFog.value.set(170, 420);

/* gates: striped hoops with four lamps. The two stripe colours follow the palette */
const GATE_R = 3.7;
const gateHerds = [0, 1].map(k => new Herd(fuse([...Array(8)].map((_, i) => [new THREE.TorusGeometry(GATE_R, .3, 7, 4, TAU / 16).rotateZ((i * 2 + k) * TAU / 16), '#fff', .25]).concat(k ? [] : [0, 1, 2, 3].map(i => [new THREE.OctahedronGeometry(.34).translate(0, GATE_R + .5, 0).rotateZ(i * TAU / 4 + TAU / 32), '#fff', 1]))), glossy, 26));
/* the jump gate at the end of each sector, with the next sector's sky showing through */
const jump = new THREE.Group();
{
  const parts = []; for (let i = 0; i < 28; i++) parts.push([new THREE.TorusGeometry(13, .95, 6, 3, TAU / 28).rotateZ(i * TAU / 28), i % 2 ? INK : HULL]);
  for (let i = 0; i < 6; i++) parts.push([box(2.4, 3, 2.6, 0, 14.4, 0).rotateZ(i * TAU / 6), i % 2 ? CREAM : CORAL], [box(.9, .5, .3, 0, 14.6, 1.4).rotateZ(i * TAU / 6), '#fff1cf', 1]);
  parts.push([new THREE.TorusGeometry(12, .14, 5, 60), '#fff1cf', 1]);
  const m = new THREE.Mesh(fuse(parts), solid(.2)); m.frustumCulled = false; jump.add(m);
  jump.film = shader(`varying vec2 vQ; varying float vD; void main(){ vQ=position.xy/12.; vec4 v=course(viewMatrix*modelMatrix*vec4(position,1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    varying vec2 vQ; varying float vD; uniform vec3 uA,uB;
    void main(){ float r=length(vQ), an=atan(vQ.y,vQ.x), w=sin(an*3.+r*9.-uTime*3.)*.5+.5, q=sin(an*7.-r*15.-uTime*5.)*.5+.5;
      vec3 c=mix(uB,uA,smoothstep(.1,.95,r+.2*w)); c+=uB*pow(1.-r,2.)*.6+vec3(1.,.96,.86)*pow(q,9.)*.22*r;
      float a=.86*smoothstep(1.,.96,r); c=mix(c,haze,smoothstep(150.,380.,vD)*.8);
      gl_FragColor=vec4(c*a,a); }`, { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const f = new THREE.Mesh(new THREE.CircleGeometry(12, 48), jump.film); f.frustumCulled = false; f.renderOrder = 1; jump.add(f);
  jump.visible = false; scene.add(jump);
}

/* scrappers. Darts fly at you in formation, gunners hang back and shoot, mines just wait */
const dartGeo = (() => {
  const w = (x, z0, z1, y, t) => [[x, y, z0], [x, y + t, lerp(z0, z1, .5)], [x, y, z1], [x, y - t, lerp(z0, z1, .5)]], p = [
    [loft([hull8(2, .05, .05), hull8(1.1, .34, .24), hull8(-.3, .5, .36), hull8(-1.2, .3, .24)]), '#7e1526'], [loft([hull8(1.25, .2, .1, .16), hull8(.5, .3, .2, .26), hull8(-.2, .2, .12, .3)]), '#ffb03a', 1], [tube(-1.4, -1.2, .16, .2, 0, 0, 8), '#ff7a3a', 1]];
  for (const s of [1, -1]) p.push([loft([w(.4 * s, .9, -1, 0, .14), w(1.5 * s, .1, -1, .2, .08), w(2 * s, -.2, -1.1, .55, .04)]), INK], [loft([w(1.5 * s, .1, -1, .21, .085), w(2 * s, -.2, -1.1, .56, .05)]), CREAM]);
  return fuse(p);
})();
const gunnerGeo = (() => {
  const p = [[loft([hull8(1.1, .5, .42), hull8(.7, .95, .8), hull8(-.4, 1.15, .95), hull8(-1.2, .7, .6)]), '#f1e2c6'], [loft([hull8(1.18, .42, .36), hull8(1.02, .6, .52)]), INK], [new THREE.IcosahedronGeometry(.36, 1).translate(0, .02, 1.16), '#ff4a26', 1],
    [box(2.1, .22, .5, 0, .1, .1), '#a31f2c'], [loft([hull8(.4, .1, .1, 1), hull8(-.9, .22, .1, 1.05)]), '#a31f2c'], [box(.06, 1.1, .06, .1, 1.5, -.5), INK], [box(.16, .16, .16, .1, 2.05, -.5), '#ff4a26', 1], [tube(-1.5, -1.2, .3, .4, 0, 0, 10), INK]];
  for (const s of [1, -1]) p.push([loft([hull8(-.2, .3, .3, 0, 1.6 * s), hull8(.5, .36, .34, 0, 1.75 * s), hull8(1.2, .2, .2, -.05, 1.6 * s)]), INK], [loft([hull8(1.1, .22, .24, -.05, 1.64 * s), hull8(2, .05, .06, -.1, 1.25 * s)]), '#a31f2c'], [box(.8, .14, .4, 1.2 * s, .1, .1), '#f1e2c6']);
  return fuse(p);
})();
const mineGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, 0), a = g.attributes.position, seen = new Set, p = [[new THREE.IcosahedronGeometry(.92, 1), '#1b2a2c'], [new THREE.TorusGeometry(.95, .1, 5, 20).rotateX(Math.PI / 2), '#ff4a26', 1]], up = new V3(0, 1, 0), q = new THREE.Quaternion, d = new V3;
  for (let i = 0; i < a.count; i++) { d.fromBufferAttribute(a, i).normalize(); const k = d.toArray().map(v => v.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); p.push([new THREE.ConeGeometry(.2, .75, 5).translate(0, 1.2, 0).applyQuaternion(q.setFromUnitVectors(up, d)), '#a31f2c']); }
  return fuse(p);
})();
const missileHerds = MISSILES.map((g, i) => new Herd(g.clone(), glossy, i ? 60 : 24));

/* things worth collecting. Each has its own shape inside a gimbal ring, and its own colour of light */
const hoop = (r, colour, turn = 'X') => [new THREE.TorusGeometry(r, .11, 6, 30)['rotate' + turn](Math.PI / 2), colour, .3], bolt3 = (x, z, r, colour) => [loft([hull8(z - 1.2, .06, .06, 0, x * 1.05), hull8(z - .5, r, r, 0, x), hull8(z + .8, r * 1.1, r * 1.1, 0, x * .8)]), colour, .55];
const wingmanGeo = (() => { // the little escort that flies beside you
  const p = [[loft([oval(-1.25, .02, .02, .02, 0), oval(-.9, .11, .08, .07, 0), oval(-.2, .2, .16, .13, 0), oval(.55, .2, .15, .13, .01), oval(.95, .13, .1, .1, .02)]), HULL, 0, 0, EDGE], [loft([oval(-.72, .02, .02, .02, .08), oval(-.4, .1, .12, .05, .1), oval(.02, .05, .04, .05, .15)]), '#0c3540', 0, 0, EDGE], [loft([disk(.95, .1, 0, .02), disk(1, .1, 0, .02)]), '#c9fff2', 1], [box(.1, .012, 1.1, 0, .158, .15), INK]];
  for (const s of [1, -1]) p.push([loft([foil(.12 * s, 0, -.35, .7, .04), foil(.62 * s, -.05, .1, .78, .025), foil(1.02 * s, .1, .42, .9, .01)]), INK, 0, 0, EDGE], [loft([foil(1.0 * s, .09, .36, .92, .02), foil(1.12 * s, .3, .52, .98, .008)]), CORAL, 0, 0, EDGE], [tube(-.75, .15, .025, .035, .42 * s, -.05, 8), STEEL], [box(.5, .014, .05, .5 * s, -.005, .02), MINT, 1]);
  return fuse(p);
})();
const starGeo = (() => { // five points, faceted front and back
  const v = [], pts = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .47 : 1.12; return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), g = new THREE.BufferGeometry();
  pts.forEach((p, i) => { const q = pts[(i + 1) % 10]; v.push(...p, ...q, 0, 0, .44, ...q, ...p, 0, 0, -.44); }); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
})();
const strike5 = (() => { // a bolt of lightning, cut from plate
  const s = new THREE.Shape([[.12, 1.15], [-.62, -.08], [-.1, -.08], [-.34, -1.15], [.62, .22], [.08, .22], [.56, 1.15]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: .34, bevelEnabled: false }).translate(0, 0, -.17);
})();
const pickups = {
  guns: [[...[-.62, .62].map(x => bolt3(x, .2, .15, CORAL)), bolt3(0, -.15, .2, HULL), hoop(1.35, CREAM)], '#ffb52e'],
  missiles: [[...[-.42, .42].flatMap(x => [[loft([disk(-1.05, .01, x), disk(-.8, .1, x), disk(-.5, .17, x), disk(-.35, .18, x)]), CORAL, .5, 0, EDGE], [loft([disk(-.35, .18, x), disk(.7, .18, x), disk(.8, .13, x)]), CREAM, .35, 0, EDGE], [box(.02, .6, .34, x, 0, .6), INK, .2], [box(.6, .02, .34, x, 0, .6), INK, .2]]), hoop(1.35, CORAL)], '#ff5a30'],
  shield: [[[new THREE.OctahedronGeometry(.62).scale(1, 1.3, 1), '#9ff3e4', .8], hoop(1.15, CREAM, 'Z'), hoop(1.15, '#2a8f95', 'Y')], '#7ff0dc'],
  wing: [[hoop(1.45, MINT)], '#c9fff2'], // with a real wingman drawn inside it
  cell: [[[new THREE.IcosahedronGeometry(.74, 3), INK, .1, 0, EDGE], ...[0, 1, 2].map(i => [new THREE.CylinderGeometry(.62, .62, .1, 12, 1, false, i * TAU / 3, TAU / 6).rotateX(Math.PI / 2).translate(0, 0, .55), '#ffd23c', 1]), [new THREE.IcosahedronGeometry(.13, 1).translate(0, 0, .66), '#ffd23c', 1], hoop(1.3, '#d63a1c', 'Z'), hoop(1.3, '#d63a1c')], '#ff4a24'],
  iron: [[[starGeo, '#fff7e2', -.42], hoop(1.5, '#ffffff', 'Z')], '#e6d4ff'], // chrome, with a halo that shifts through every colour
  arc: [[[strike5, '#e8e0ff', 1], hoop(1.4, '#6a4dff', 'Z'), hoop(1.4, '#6a4dff', 'Y')], '#a390ff'],
  ward: [[[new THREE.IcosahedronGeometry(.6, 2), HULL, .1, 0, EDGE], [tube(-.95, -.4, .13, .2, 0, 0, 12), INK, .1], [tube(-1.02, -.94, .15, .15, 0, 0, 12), '#dff4ff', 1], [new THREE.TorusGeometry(.63, .07, 6, 22).rotateX(Math.PI / 2), INK, .1], hoop(1.35, '#8fd6ff', 'Z'), ...[0, 1, 2, 3].map(i => [box(.13, .56, .13, 0, 1.35, 0).rotateZ(i * TAU / 4), CREAM, .6])], '#8fd6ff'], // a turret in a gunsight
  over: [[...[0, 1, 2].map(i => [new THREE.OctahedronGeometry(.34).scale(1, 3.1, 1).rotateZ(i * TAU / 6), i ? '#ffd23c' : '#fff4cf', 1]), hoop(1.3, HULL, 'Z')], '#fff0b0']
};
const dropHerds = {}; for (const [k, [parts]] of Object.entries(pickups)) dropHerds[k] = new Herd(fuse(parts), k === 'iron' ? solid(.6, livery) : glossy, 8);
const wingmen = new Herd(wingmanGeo, glossy, 10);
/* a supply pod: shoot it open */
const podHerd = new Herd(fuse([[tube(-1.5, 1.5, 1, 1, 0, 0, 6), HULL], [tube(-1.62, -1.15, 1.14, 1.14, 0, 0, 6), INK], [tube(1.15, 1.62, 1.14, 1.14, 0, 0, 6), INK], [tube(-1.7, -1.6, .8, .95, 0, 0, 6), CREAM], [tube(1.6, 1.7, .95, .8, 0, 0, 6), CREAM], [tube(-.5, .5, 1.05, 1.05, 0, 0, 6), '#fff6dc', 1],
  ...[0, 1, 2, 3, 4, 5].flatMap(i => [[box(.12, .16, 3.0, 0, 1.0, 0).rotateZ((i + .5) * TAU / 6), INK], [box(.3, .1, .5, 0, .9, .82).rotateZ(i * TAU / 6), CORAL]]), ...[1, -1].flatMap(s => [[box(1.1, .1, .5, 1.5 * s, 0, .9), CREAM], [tube(.4, 1.5, .16, .2, 2.05 * s, 0, 8), INK], [tube(1.5, 1.56, .15, .15, 2.05 * s, 0, 8), '#ff8a3c', 1]])]), glossy, 8);

/* a derelict freighter for scenery */
const hulk = (() => {
  const S = [[-46, .8, .6], [-38, 4.6, 3], [-30, 6, 4.2], [-22, 6.6, 5], [-10, 7.4, 5.4], [2, 7.6, 5.6], [12, 7.2, 5.4], [22, 6.4, 5], [32, 6.8, 5.4], [40, 5, 4]], C = [CORAL, CREAM, INK, HULL, INK, HULL, INK, CREAM, '#3c7f86'], p = [];
  for (let i = 0; i < C.length; i++) p.push([loft([hull8(...S[i]), hull8(...S[i + 1])]), C[i]]);
  p.push([box(5, 5, 9, 0, 7.4, 20), CREAM], [box(3.4, 3, 5, 0, 11, 21), CORAL], [box(3.6, .5, .2, 0, 11.4, 18.4), '#fff1cf', 1], [box(.3, 8, .3, 0, 15, 22), INK], [box(2, .3, .3, 0, 17, 22), INK]);
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) p.push([tube(-24 + i * 10, -15.5 + i * 10, 2.1, 2.1, 9 * s, -1, 10), i % 2 ? '#3c7f86' : CORAL], [box(2, .8, 1.4, 7.4 * s, -1, -20 + i * 10), INK]);
    for (let i = 0; i < 14; i++) p.push([box(.12, .5, .9, 7.35 * s, 2.3, -16 + i * 2.6), '#ffe9b8', i % 5 ? 1 : 0]);
    p.push([tube(39, 44, 2.2, 2.8, 2.8 * s, 0, 12), '#2b3634']);
  }
  const m = new THREE.Mesh(fuse(p), solid(.12)); m.material.uniforms.uFog.value.set(150, 400); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();

/* debris: shards spin away, puffs swell and cool from cream to ink */
const shardHerd = new Herd(fuse([[new THREE.TetrahedronGeometry(1).scale(1, .55, .8), '#fff']]), plain, 160);
const puffGeo = rockGeo(2, 23, 0); puffGeo.attributes.aGlow.array.fill(.4);
const puffHerd = new Herd(puffGeo, solid(0), 110);

/* ----- light and speed: streaks (bolts, sparks), glows (flashes, hoops of light), dust ----- */
class Quads {
  constructor(max, attrs, vert, frag, extra = {}) {
    const g = new THREE.InstancedBufferGeometry(), rows = extra.rows || 1, at0 = [], ix = []; for (let i = 0; i <= rows; i++) { const y = i / rows * 2 - 1, k = i * 2; at0.push(-1, y, 0, 1, y, 0); if (i < rows) ix.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at0, 3)); g.setIndex(ix);
    this.n = 0; this.max = max; this.g = g; this.size = Object.values(attrs).reduce((a, b) => a + b); this.d = new Float32Array(max * this.size);
    this.buf = new THREE.InstancedInterleavedBuffer(this.d, this.size, 1); this.buf.setUsage(THREE.DynamicDrawUsage); let at = 0;
    for (const [k, size] of Object.entries(attrs)) { g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, size, at)); at += size; }
    this.m = new THREE.Mesh(g, shader(vert, frag, extra.uniforms, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra.mat })); this.m.frustumCulled = false; this.m.renderOrder = extra.order ?? 4; scene.add(this.m);
  }
  put() { if (this.n >= this.max) return; const o = this.n++ * this.size; for (let i = 0; i < this.size; i++) this.d[o + i] = arguments[i]; } // plain numbers, in attribute order
  flush() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) { this.buf.addUpdateRange(0, this.n * this.size); this.buf.needsUpdate = true; } this.n = 0; }
}
const RIBBON = `
  uniform vec2 uRes; uniform float uPx;
  vec4 ribbon(vec3 head, vec3 tail, float w, float least){
    vec4 a=course(viewMatrix*vec4(head,1.)), b=course(viewMatrix*vec4(tail,1.)); a.z=min(a.z,-.7); b.z=min(b.z,-.7);
    vec4 A=projectionMatrix*a, B=projectionMatrix*b; vec2 d=(A.xy/A.w-B.xy/B.w)*uRes; float l=length(d); d=l>.01?d/l:vec2(0.,1.);
    vec4 P=position.y>0.?A:B; float px=max(w*uPx/P.w,least);
    P.xy+=(vec2(-d.y,d.x)*position.x+d*position.y)*px/uRes*2.*P.w; return P; }`;
const streaks = new Quads(820, { iPos: 3, iTail: 3, iCol: 4, iFat: 2 }, RIBBON + `
  attribute vec3 iPos,iTail; attribute vec4 iCol; attribute vec2 iFat; varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ vQ=position.xy; vC=iCol; vK=iFat.y; gl_Position=ribbon(iPos,iPos+iTail,iFat.x,1.); }`, `
  varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ float b=1.-abs(vQ.x), a=b*b*(3.-2.*b)*smoothstep(1.,.75,abs(vQ.y))*smoothstep(-1.3,.3,vQ.y)*vC.a;
    gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.98,.9),smoothstep(.45,.8,b)*vK)*a,a*.75); }`);
const glows = new Quads(420, { iPos: 3, iSize: 2, iCol: 4 }, `
  attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iCol; varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ vQ=position.xy; vC=iCol; vK=iSize.y; vec4 v=course(viewMatrix*vec4(iPos,1.)); vC.a*=smoothstep(1.5,9.,-v.z); v.xy+=position.xy*iSize.x; gl_Position=projectionMatrix*v; }`, `
  varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ float r=length(vQ), a; vec2 q=abs(vQ); float m=max(q.x,q.y), w=fwidth(m)*1.4+.04;
    if(vK<.5) a=pow(max(1.-r,0.),2.3); else if(vK<1.5) a=smoothstep(1.,.93,r)*smoothstep(.62,.95,r); else if(vK>2.5) a=smoothstep(w,w*.4,abs(m-.84))*step(.44,min(q.x,q.y))+smoothstep(.12,.05,q.x+q.y); else a=pow(max(1.-r,0.),3.)*.8+max(0.,1.-abs(vQ.x)*16.)*pow(max(1.-abs(vQ.y),0.),2.)+max(0.,1.-abs(vQ.y)*16.)*pow(max(1.-abs(vQ.x),0.),2.);
    a=min(a,1.)*vC.a; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.98,.92),vK<.5?smoothstep(.74,1.,1.-r)*.9:0.)*a,a*(vK<.5?.45:.8)); }`, { order: 6 });
/* beams: your lances and the enemy's. They follow the bend, shimmer along their length and burn white in the middle */
const beams = new Quads(34, { iFrom: 3, iTo: 3, iCol: 4, iFat: 2 }, `
  attribute vec3 iFrom,iTo; attribute vec4 iCol; attribute vec2 iFat; uniform vec2 uRes; uniform float uPx; varying vec4 vC; varying vec3 vQ;
  vec4 spot(float t){ vec4 v=course(viewMatrix*vec4(mix(iFrom,iTo,t*t),1.)); v.z=min(v.z,-.7); return projectionMatrix*v; }
  void main(){ float t=position.y*.5+.5; vec4 P=spot(t), a=spot(max(t-.03,0.)), b=spot(min(t+.03,1.)); vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; float l=length(d); d=l>.001?d/l:vec2(0.,1.);
    P.xy+=vec2(-d.y,d.x)*position.x*max(iFat.x*uPx/P.w,1.4)/uRes*2.*P.w; vC=iCol; vQ=vec3(position.x,mix(iFrom,iTo,t*t).z,iFat.y); gl_Position=P; }`, `
  varying vec4 vC; varying vec3 vQ;
  void main(){ float x=abs(vQ.x), w=.5+.5*sin(vQ.y*1.3+uTime*70.*vQ.z)*sin(vQ.y*.47+uTime*43.*vQ.z), core=smoothstep(.34,.10,x), halo=pow(max(1.-x,0.),2.2)*(.55+.45*w), a=min(1.,core+halo*.8)*vC.a; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,1.,.96),core)*a,a*.6); }`, { order: 5, rows: 28 });
const shadows = new Quads(120, { iPos: 3, iSize: 2 }, `
  attribute vec3 iPos; attribute vec2 iSize; varying vec2 vQ; varying float vA;
  void main(){ vQ=position.xy; vec4 v=course(viewMatrix*vec4(iPos.x+position.x*iSize.x,${(FLOOR + .05).toFixed(2)},iPos.z+position.y*iSize.x*1.15,1.)); vA=iSize.y*(1.-smoothstep(60.,190.,-v.z)); gl_Position=projectionMatrix*v; }`, `
  uniform vec3 deep; varying vec2 vQ; varying float vA; void main(){ float a=smoothstep(1.,.25,length(vQ))*vA; gl_FragColor=vec4(deep*a,a); }`, { order: -70, mat: { transparent: false } });
const dust = (() => {
  const n = 1000, q = new Quads(n, { iSeed: 4 }, RIBBON + `
    attribute vec4 iSeed; uniform float uTravel,uStretch; varying float vA; varying vec2 vQ;
    void main(){ vQ=position.xy; float L=230., z=mod(iSeed.z*L+uTravel,L)-L+14.; vec3 p=vec3(iSeed.x,iSeed.y,z);
      gl_Position=ribbon(p,p-vec3(0.,0.,uStretch),iSeed.w,.55); vA=smoothstep(-L+14.,-L+80.,z)*smoothstep(13.,2.,z); }`, `
    uniform vec3 ringA; varying float vA; varying vec2 vQ;
    void main(){ float b=1.-abs(vQ.x), a=b*smoothstep(1.,.5,abs(vQ.y))*vA*.72; gl_FragColor=vec4(mix(ringA,vec3(1.),.45)*a,a*.7); }`, { order: 3 });
  for (let i = 0; i < n; i++) { const low = i % 10 < 7; q.put(rand(-1, 1) * (low ? 62 : 34), low ? FLOOR + rand() ** 2.4 * 5 : rand(FLOOR, 15), rand(), low ? rand(.018, .06) : rand(.012, .032)); }
  q.flush(); return q;
})();

/* ribbons: missile smoke and wingtip vapour. Each is a line of points that widens and thins as it ages */
class Ribbons {
  constructor(count, len) {
    this.max = count * len * 2; this.len = len; const g = this.g = new THREE.BufferGeometry(), ix = []; this.p = new Float32Array(this.max * 3); this.d = new Float32Array(this.max * 3); this.k = new Float32Array(this.max * 3); this.c = new Float32Array(this.max * 3); this.live = []; this.n = 0;
    for (let r = 0; r < count; r++) for (let i = 0; i < len - 1; i++) { const a = (r * len + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(ix); for (const [name, arr] of [['position', this.p], ['aDir', this.d], ['aK', this.k], ['aCol', this.c]]) g.setAttribute(name, new THREE.BufferAttribute(arr, 3).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Mesh(g, shader(`attribute vec3 aDir,aK,aCol; varying vec3 vK,vCol; void main(){ vK=aK; vCol=aCol; vec4 v=course(viewMatrix*vec4(position,1.)), w=course(viewMatrix*vec4(position+aDir,1.)); vec3 n=normalize(cross(w.xyz-v.xyz,v.xyz)+vec3(0.,1e-5,0.)); v.xyz+=n*aK.x*aK.y; vK.z*=smoothstep(1.,7.,-v.z); gl_Position=projectionMatrix*v; }`, `
      varying vec3 vK,vCol; void main(){ float a=1.-vK.x*vK.x; a*=a*vK.z; gl_FragColor=vec4((vCol+grain(gl_FragCoord.xy)*.06)*a,a*.86); }`, {}, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.m.frustumCulled = false; this.m.renderOrder = 3; scene.add(this.m);
  }
  /* one ribbon: pts is [x, y, z, age] newest first; hot to cool is its colour along the way */
  put(pts, width, grow, life, alpha, hot, cool) {
    if (pts.length < 2 || (this.n + 1) * this.len * 2 > this.max) return; const base = this.n++ * this.len;
    for (let i = 0; i < this.len; i++) { const q = pts[Math.min(i, pts.length - 1)], u = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(0, Math.min(i, pts.length - 1) - 1)], age = clamp(q[3] / life, 0, 1), a = i < pts.length ? alpha * (1 - age) ** 1.5 * (i ? 1 : .4) : 0, w = width + grow * age ** .7;
      for (let s = 0; s < 2; s++) { const v = (base + i) * 2 + s, j = v * 3; this.p[j] = q[0]; this.p[j + 1] = q[1]; this.p[j + 2] = q[2]; this.d[j] = o[0] - u[0]; this.d[j + 1] = o[1] - u[1]; this.d[j + 2] = o[2] - u[2] + 1e-4; this.k[j] = s ? 1 : -1; this.k[j + 1] = w; this.k[j + 2] = a; const h = Math.min(1, age * 3.2); for (let e = 0; e < 3; e++) this.c[j + e] = lerp(hot[e], cool[e], h); } }
  }
  flush() { this.g.setDrawRange(0, this.n * (this.len - 1) * 6); this.m.visible = this.n > 0; if (this.n) for (const a of Object.values(this.g.attributes)) { a.addUpdateRange(0, this.n * this.len * 6); a.needsUpdate = true; } this.n = 0; }
}
const ribbons = new Ribbons(48, 26);

/* gunsight: two brackets on the line of fire, the far one closes on a target */
const sight = [0, 1].map(k => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(`varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*course(viewMatrix*modelMatrix*vec4(position,1.)); }`, `
    varying vec2 vQ; uniform float uLock,uShow; uniform vec3 uCol;
    void main(){ vec2 q=abs(vQ); float r=max(q.x,q.y), w=fwidth(r)*1.6+.035, edge=smoothstep(w,w*.4,abs(r-.86)), gap=step(.42,min(q.x,q.y)+.0)+uLock*step(min(q.x,q.y),.12);
      float dotd=smoothstep(.10,.05,length(vQ))*uLock, a=max(edge*min(gap,1.),dotd)*uShow;
      float o=smoothstep(w*2.9,w*1.1,abs(r-.86))*min(gap,1.)*uShow*.8;
      gl_FragColor=vec4(mix(vec3(.05,.12,.13),uCol,smoothstep(.2,.7,a))*max(a,o),max(a,o)); }`, { uLock: { value: 0 }, uShow: { value: 0 }, uCol: { value: new THREE.Color(CREAM) } }, { ...PREMUL, transparent: true, depthTest: false, depthWrite: false, extensions: { derivatives: true } }));
  m.renderOrder = 10; m.frustumCulled = false; scene.add(m); return m;
});

/* ----- framing: how far the ship can roam and where the camera sits, by screen shape ----- */
const view = { dist: 12, fov: 58, unit: .02, w: 11, top: 7, bottom: -5.6, dpr: 1, planet: [-.2, .1, .4] };
function frame() {
  const w = innerWidth, h = innerHeight, a = w / h, tall = clamp((1.15 - a) / .65, 0, 1);
  view.dist = lerp(11.5, 15.5, tall); view.fov = lerp(58, 70, tall);
  view.w = lerp(11, 5.8, tall); view.top = lerp(6.6, 8.6, tall); view.bottom = -5.6;
  view.planet = [lerp(-.30, -.09, tall), lerp(.05, .10, tall), lerp(.40, .27, tall)]; // yaw, height, angular radius
  view.unit = 2 * view.dist * Math.tan(view.fov * Math.PI / 360) / h;
  gl.setPixelRatio(view.dpr); gl.setSize(w, h, false);
  cam.aspect = a; cam.updateProjectionMatrix();
  U.uRes.value.set(w * view.dpr, h * view.dpr); lens.size();
}
/* keep the far-away things centred on the camera, then draw */
const planetDir = new V3, invQ = new THREE.Quaternion, spin = { value: new V3 }, phase = new V3;
function present() {
  cam.updateMatrixWorld();
  sky.material.uniforms.uCam.value.setFromMatrix4(cam.matrixWorld);
  const t = Math.tan(cam.fov * Math.PI / 360); sky.material.uniforms.uTan.value.set(t * cam.aspect, t); U.uPx.value = U.uRes.value.y / 2 / t;
  const [y0, high, rad] = view.planet, yaw = y0 + (view.pan || 0), up = high + (view.lift || 0);
  spun(M.sun, sunAt, -U.uTurn.value); spun(U.lamp, lampAt, -U.uTurn.value);
  for (const [m, y, e, r] of [[planet, yaw, up, rad], [moon, yaw + rad * 1.32, up + rad * 1.0, rad * .075]]) {
    const a = y - U.uTurn.value; planetDir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    m.position.copy(cam.position).addScaledVector(planetDir, 2000); m.scale.setScalar(2000 * r * 1.4); m.lookAt(cam.position);
    m.updateMatrixWorld(); spun(spin, phase.set(sunAt.x, sunAt.y, M.phase.value).normalize(), (view.pan || 0) - U.uTurn.value); m.material.uniforms.uSunL.value.copy(spin.value).applyQuaternion(invQ.copy(m.quaternion).invert());
  }
  planet.material.uniforms.uSpin.value = .1 + U.uTime.value * .0011;
  if (lens.on) lens.draw(); else gl.render(scene, cam);
}
