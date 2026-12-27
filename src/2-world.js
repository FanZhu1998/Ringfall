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

/* One palette per sector, all of them dark: the light comes from the nebula behind (see NEBULAE), the sun and the rings. The last line of each is the film stock: tints for the shadows and the highlights, contrast,
   saturation, exposure, how thick the mist over the rings is and how strongly the sun cuts through it. */
const MOODS = [
  { name: 'The Shallows',
    zenith: '#0a1a24', mid: '#17606f', haze: '#2b3b41', deep: '#05090d', cloudA: '#b98f77', cloudB: '#1d2a33', sunCol: '#ffe6bd',
    p0: '#fbe7c2', p1: '#d99a63', p2: '#8f4027', p3: '#fff3da', pShade: '#071620', air: '#9fd8e0', ringA: '#efd6ad', ringB: '#3f7c80', iceA: '#fff3df', iceB: '#c3ab8d', iceC: '#cfe6e4',
    rockA: '#fdf6ea', rockB: '#c3cdd2', key: '#f2e6d4', shade: '#3c4452', fill: '#081c24', rim: '#8fd6d2',
    gateA: '#ea4527', gateB: '#fff4e0', star: 1, ring: 1, phase: -.1, lit: [.66, .34, -.42],
    lo: '#6f828c', hi: '#8a8079', con: .30, sat: 1.06, expo: 1, mist: .8, shaft: .55 },
  { name: 'Rustwater',
    zenith: '#1c0810', mid: '#7a2320', haze: '#40221d', deep: '#0c0508', cloudA: '#b5694a', cloudB: '#2b1216', sunCol: '#ffd394',
    p0: '#e4f3ea', p1: '#7fb0b0', p2: '#2f606e', p3: '#ffffff', pShade: '#1a0a12', air: '#ffb98a', ringA: '#f0c092', ringB: '#7d3029', iceA: '#ffe3c6', iceB: '#b5805f', iceC: '#ffcfc4',
    rockA: '#ffe3c6', rockB: '#c98a6c', key: '#f2ddc0', shade: '#4a323a', fill: '#1c0a12', rim: '#ff9a6a',
    gateA: '#0f5560', gateB: '#fff1d6', star: 1, ring: .9, phase: .25, lit: [-.62, .3, -.5],
    lo: '#7c7684', hi: '#8c8075', con: .32, sat: 1.04, expo: 1, mist: 1, shaft: .6 },
  { name: 'Night side',
    zenith: '#03101a', mid: '#0c3f5a', haze: '#12303c', deep: '#020609', cloudA: '#4f7f95', cloudB: '#08161f', sunCol: '#c9f0ff',
    p0: '#7fb8b2', p1: '#3c7a80', p2: '#164650', p3: '#c9efe6', pShade: '#01080d', air: '#8fe4ff', ringA: '#79b9b3', ringB: '#123c46', iceA: '#cdeef0', iceB: '#5a8a92', iceC: '#b0caff',
    rockA: '#d6f0ea', rockB: '#7fb0b6', key: '#cfe6ea', shade: '#22394a', fill: '#041019', rim: '#7fd8ff',
    gateA: '#ff5a34', gateB: '#ffe9cc', star: 1.25, ring: .85, phase: -.36, lit: [.5, .2, -.84],
    lo: '#76828e', hi: '#7f8684', con: .28, sat: 1.04, expo: 1.08, mist: .9, shaft: .7 },
  { name: 'Whiteout',
    zenith: '#0a1026', mid: '#33539a', haze: '#2a3658', deep: '#04060e', cloudA: '#8fa6cc', cloudB: '#141b30', sunCol: '#eaf3ff',
    p0: '#ffffff', p1: '#c3d6e6', p2: '#7f9fc0', p3: '#ffffff', pShade: '#070b1a', air: '#b9d4ff', ringA: '#ffffff', ringB: '#8fb0d8', iceA: '#f4f8ff', iceB: '#94abc9', iceC: '#e6dcff',
    rockA: '#dfe8f6', rockB: '#8ea6c8', key: '#e6ecf6', shade: '#343f60', fill: '#0a1024', rim: '#a9c8ff',
    gateA: '#ea4527', gateB: '#eef4ff', star: 1.1, ring: 1, phase: .4, lit: [-.4, .55, -.5],
    lo: '#757f92', hi: '#82817e', con: .30, sat: 1.02, expo: .98, mist: .55, shaft: .5 },
  { name: 'Afterglow',
    zenith: '#150a22', mid: '#6d2358', haze: '#3a2140', deep: '#08040c', cloudA: '#b2688f', cloudB: '#221029', sunCol: '#ffe0c4',
    p0: '#f8e6c6', p1: '#2f7f86', p2: '#0f4653', p3: '#fff3da', pShade: '#120719', air: '#ffb4d6', ringA: '#ffdcb4', ringB: '#7c3a58', iceA: '#ffecea', iceB: '#b591a4', iceC: '#dcc9ff',
    rockA: '#f4e6ea', rockB: '#a18fb8', key: '#f0dfd8', shade: '#40304f', fill: '#180a20', rim: '#f09ad0',
    gateA: '#0f5b63', gateB: '#fff0d8', star: 1, ring: 1, phase: .12, lit: [.6, .26, -.55],
    lo: '#7a7490', hi: '#8c7f7a', con: .30, sat: 1.04, expo: 1, mist: .9, shaft: .55 }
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
  shineFrom(M.lit.value);
}
/* drift from whatever is showing towards another palette, for flicking through the sectors */
const driftC = new THREE.Color, driftV = new V3;
function driftMood(to, k) {
  for (const key in M) { const b = to[key], u = M[key]; if (typeof b === 'string') u.value.lerp(driftC.set(b), k); else if (typeof b === 'number') u.value = lerp(u.value, b, k); else u.value.lerp(driftV.set(...b).normalize(), k).normalize(); }
  shineFrom(M.lit.value);
}
/* Two lights, like a film set. The key comes from the sun's side but over your shoulder, so everything ahead of you is
   readable. The sun itself stands in the picture beside the planet and does the rims, the glare and the shafts of light. */
const litAt = new V3, sunAt = new V3, lampAt = new V3, spun = (out, v, a) => { const c = Math.cos(a), s = Math.sin(a); out.value.set(v.x * c - v.z * s, v.y, v.z * c + v.x * s); };
function shineFrom(v) { litAt.copy(v); lampAt.set(v.x * .95, v.y + .42, .5).normalize(); }
const SUNS = { // azimuth and height in degrees for a sun on the left and one on the right: wide screens, tall ones, and the title of each
  wide: [[-41, 8.6], [24, 13]], tall: [[-16.5, 16.5], [13.2, 12.5]], wideTitle: [[2.6, 7], [45, 13]], tallTitle: [[-17.2, 8], [14.6, 8]]
};
function placeSun() {
  const at = [0, 0], right = smooth(-.3, .3, litAt.x), tall = view.tall, fly = smooth(0, 1, view.fly);
  for (const i of [0, 1]) { const on = k => lerp(SUNS[k][0][i], SUNS[k][1][i], right); at[i] = lerp(lerp(on('wideTitle'), on('tallTitle'), tall), lerp(on('wide'), on('tall'), tall), fly) * Math.PI / 180; }
  at[1] *= lerp(.68, 1.22, clamp((litAt.y - .2) / .35, 0, 1)); sunAt.set(Math.sin(at[0]) * Math.cos(at[1]), Math.sin(at[1]), -Math.cos(at[0]) * Math.cos(at[1]));
}

/* the light everything else is lit by, worked out once a frame instead of at every pixel (see COMMON). Sunlight on ice is whiter than the sun looks */
const squared = (c, k = 1, white = 0) => [c.r, c.g, c.b].map(v => lerp(v, 1, white) ** 2 * k), whole = new V3;
function mixLight() {
  const key = squared(M.key.value), sun = squared(M.sunCol.value, 1, .45), sky = squared(M.shade.value), air = squared(driftC.copy(M.mid.value).lerp(M.zenith.value, .35)), ice = squared(M.iceA.value), l = Math.max(0, U.lamp.value.y), h = Math.max(0, U.sun.value.y);
  U.uKeyL.value.set(...key); U.uSunL.value.set(...sun); U.uSkyL.value.set(...sky);
  U.uUpL.value.set(...ice.map((v, i) => v * (key[i] * l * .9 + sun[i] * (h * 1.05 + .52)) * .36));
  U.uDayL.value.set(...key.map((v, i) => (v * l * .9 + sun[i] * (h * 1.4 + .62) + sky[i] * .16 + air[i] * .34) * .66)); U.uNightL.value.set(...key.map((v, i) => v * l * .05 + sky[i] * .07 + air[i] * .26));
}
/* the planet's shadow: it stands on the rings' own level, just far enough away that the edge of its shadow passes beside you and runs up to its foot */
function placeGlobe(yaw, rad) {
  const s = U.sun.value, dx = Math.sin(yaw), dz = -Math.cos(yaw), apart = Math.acos(clamp(dx * s.x + dz * s.z, -1, 1)), wide = Math.sin(Math.min(rad, apart - .05)), D = clamp(230 / (Math.sin(apart) - wide), 900, 4000);
  U.uGlobe.value.set(cam.position.x + dx * D, FLOOR, cam.position.z + dz * D, D * wide);
}

const LAMPS = 4, V4 = THREE.Vector4, spots = f => ({ value: Array.from({ length: LAMPS }, f) });
const U = {                                     // everything else the shaders share
  uTime: { value: 0 }, uBend: { value: 0 }, uTurn: { value: 0 }, uTravel: { value: 0 }, uStretch: { value: 1 },
  uRes: { value: new THREE.Vector2(1, 1) }, uPx: { value: 1 }, lamp: { value: new V3(0, 1, 0) }, sun: { value: new V3(0, 0, -1) },
  uNova: { value: new V4(0, 0, 0, 0) }, uWave: { value: new THREE.Vector2(0, 0) }, // the nearest big explosion lights everything around it; a nuke also sends a ring across the floor
  uBlast: { value: new V3(1, .6, .22) },                                           // its colour: fire, or the blue-white of the nuke
  uFlare: { value: 0 }, uDawn: { value: new V4(0, 0, -1, 0) },                     // whites out the sky with everything solid left black against it, and warms the horizon afterwards
  uFrom: spots(() => new V4(0, -999, 0, 1)), uAlong: spots(() => new V3), uShine: spots(() => new V3), // the brightest few lights in the scene right now: a point or a line, how far each reaches, its colour
  uKeyL: { value: new V3 }, uSunL: { value: new V3 }, uSkyL: { value: new V3 }, uUpL: { value: new V3 }, uDayL: { value: new V3 }, uNightL: { value: new V3 }, uGlobe: { value: new V4(0, 0, -1e4, 1) }, // see mixLight
  uBlur: { value: 0 }, uRing: { value: 0 }                                         // how far everything slides past while the shutter is open, and which stretch of the rings this is
};

const canvas = $('view');
const gl = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); // the edges are smoothed in the film target instead
gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.debug.checkShaderErrors = !!window.ringfallTest; // asking for errors makes everything wait
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .4, 3000);
/* can this device draw brighter than white? Lights can then be as bright as they like, and the film decides how they look. If it can't, the game still runs, on a plainer film */
const HDR = (() => {
  const g = gl.getContext(); if (!g.RGBA16F || !(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'))) return 0;
  const f = g.createFramebuffer(), b = g.createRenderbuffer(), most = [...(g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA16F, g.SAMPLES) || [])]; let ok = 0;
  g.bindFramebuffer(g.FRAMEBUFFER, f); g.bindRenderbuffer(g.RENDERBUFFER, b);
  for (const n of [4, 2, 0]) { if (n && !most.includes(n)) continue; if (n) g.renderbufferStorageMultisample(g.RENDERBUFFER, n, g.RGBA16F, 16, 16); else g.renderbufferStorage(g.RENDERBUFFER, g.RGBA16F, 16, 16); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, b); if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE) { ok = n || 1; break; } }
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindRenderbuffer(g.RENDERBUFFER, null); g.deleteFramebuffer(f); g.deleteRenderbuffer(b); g.getError(); return ok; // how many samples per pixel it can take
})();

/* ----- shared shader code -----
   Colours are kept as you would see them on screen, but may go far above 1. Anything that adds light up squares them
   first and takes the root afterwards. The picture's fourth channel says how near whatever solid thing is there is: 0 for open sky, 1 at 80
   units, 2 at 30. Things that fly along with you are below 0. Upside down like that, a dot shared by something near and something far counts as near. */
const COMMON = `
uniform float uBend, uTime, uFlare; uniform vec3 haze, sun, key, sunCol, uBlast;
/* the course curves: things ahead slide sideways with the square of their distance */
vec4 course(vec4 v){ float d=max(-v.z-10.,0.); v.x-=uBend*d*d; return v; }
vec3 lin(vec3 c){ return c*c; }
float nearness(float d){ return 1./(d*.01+.2); }
/* the scene's light, already squared: the key light, the sun as ice sees it, the sky, what the rings throw up, and what the rings themselves look like in sunlight and in shadow */
uniform vec3 uKeyL,uSunL,uSkyL,uUpL,uDayL,uNightL; uniform vec4 uGlobe;
/* the planet's shadow lies across the rings: 1 in sunlight, 0 behind the planet */
float daylight(vec3 p){ vec3 c=uGlobe.xyz-p; float t=dot(c,sun); return t<0.?1.:smoothstep(.955,1.045,length(c-sun*t)/uGlobe.w); }
/* the nearest point of light i, as seen from p: which way it is, and how strong it is there */
#define LAMPS ${LAMPS}
uniform vec4 uFrom[LAMPS]; uniform vec3 uAlong[LAMPS], uShine[LAMPS];
vec3 lampDir(int i, vec3 p, out float power){ vec3 a=p-uFrom[i].xyz, b=uAlong[i], l=b*clamp(dot(a,b)/max(dot(b,b),.0001),0.,1.)-a; float d=dot(l,l), r=uFrom[i].w*uFrom[i].w; power=r/(d+r); power*=power*1.7; return l*inversesqrt(d+.0001); }
`;
const NOISE = `
varying vec2 vUv;
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(1.,0.);
  return mix(mix(mix(h3(i),h3(i+e.xyy),f.x),mix(h3(i+e.yxy),h3(i+e.xxy),f.x),f.y),mix(mix(h3(i+e.yyx),h3(i+e.xyx),f.x),mix(h3(i+e.yxx),h3(i+e.xxx),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+vec3(17.1,3.7,9.2); a*=.5; } return s; }
/* the same kind of noise, but it repeats: w is how many cells fit across the picture, k picks a different one */
float hp(vec2 i, float w, float k){ return h3(vec3(mod(i,w)+.5,k)); }
float np(vec2 u, float w, float k){ vec2 p=u*w,i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hp(i,w,k),hp(i+vec2(1.,0.),w,k),f.x),mix(hp(i+vec2(0.,1.),w,k),hp(i+1.,w,k),f.x),f.y); }
float fb(vec2 u, float w, float k){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*np(u,w,k+float(i)*7.); w*=2.; a*=.5; } return s; }
/* cells: the distance to the nearest centre and to the second nearest, and the number of the cell */
vec3 cells(vec2 u, float w, float k){ vec2 p=u*w,i=floor(p),f=fract(p); vec3 r=vec3(9.,9.,0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)), c=o+vec2(hp(i+o,w,k),hp(i+o,w,k+3.))-f; float d=dot(c,c); if(d<r.x) r=vec3(d,r.x,hp(i+o,w,k+5.)); else if(d<r.y) r.y=d; } return vec3(sqrt(r.xy),r.z); }
`;
/* blending for anything you can see through. It leaves the distance in the fourth channel alone */
const PREMUL = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const shader = (vert, frag, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader: COMMON + vert, fragmentShader: COMMON + frag, uniforms: { ...U, ...M, ...uniforms }, ...rest });

/* Draw a noise shader once into a texture, so the big shapes on screen stay cheap. */
const unpainted = [];
function bake(w, h, frag, wrap = THREE.RepeatWrapping, more = {}, uniforms = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, wrapS: wrap, wrapT: wrap, ...more });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: NOISE + frag, uniforms, depthTest: false }));
  q.frustumCulled = false; s.add(q);
  const paint = () => { gl.setRenderTarget(rt); gl.render(s, cam); gl.setRenderTarget(null); };
  gl.compile(s, cam); unpainted.push(paint); // the brush is ordered now and used just before the first picture, so the graphics chip can get them all ready side by side
  canvas.addEventListener('webglcontextrestored', () => setTimeout(paint)); // phones drop the drawing context now and then
  rt.texture.paint = paint; return rt.texture;
}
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
const grainTex = bake(256, 256, `
  float grain(vec2 at, float cells, float seed){ float a=0.; for(int i=0;i<4;i++){ float w=cells*pow(2.,float(i)); vec2 u=at*w, g=floor(u), f=fract(u); f=f*f*(3.-2.*f);
    #define H(o) h3(vec3(mod(g+o,w),float(i)*7.+seed))
    a+=mix(mix(H(vec2(0.,0.)),H(vec2(1.,0.)),f.x),mix(H(vec2(0.,1.)),H(vec2(1.,1.)),f.x),f.y)*.5/pow(1.7,float(i)); } return a*.62; }
  void main(){ gl_FragColor=vec4(grain(vUv,16.,0.),grain(vUv,48.,3.),0.,1.); }`);

/* Surfaces. Each picture holds a whole material: how the surface slopes (red across, green along), how rough it is (blue) and,
   in the last channel, how worn or how deep it is there. They repeat, and are laid on from three sides, so nothing needs unwrapping. */
const finer = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2 }, slopes = `
  void main(){ const float e=1./512.; float r,w,x; vec2 u=vUv; float a=height(u+vec2(e,0.),r,w), b=height(u-vec2(e,0.),r,w), c=height(u+vec2(0.,e),r,w), d=height(u-vec2(0.,e),r,w); height(u,r,w);
    gl_FragColor=vec4(clamp(vec2(a-b,c-d)*DEPTH*.5+.5,0.,1.),r,w); }`;
/* ice: lumps and frost, with cracks that wander, fork and fade out, and pits where grit has landed */
const iceTex = bake(512, 512, `
  #define DEPTH 20.
  float height(vec2 u, out float rough, out float deep){
    vec2 q=u+(vec2(fb(u,3.,1.),fb(u,3.,2.))-.5)*.36+(vec2(np(u,17.,3.),np(u,17.,4.))-.5)*.035;
    float lumps=fb(u,3.,10.), knobs=fb(u,11.,17.), grit=fb(u,36.,40.); vec3 big=cells(q,3.,5.), small=cells(q+.13,8.,6.), pit=cells(u,13.,7.);
    float where_=fb(u,3.,80.), split=(1.-smoothstep(.0,.045,big.y-big.x))*smoothstep(.44,.60,where_), hair=(1.-smoothstep(.0,.045,small.y-small.x))*smoothstep(.50,.62,fb(u,5.,90.)), hole=pit.z>.7?smoothstep(.36,.08,pit.x)*(.4+pit.z*.6):0.;
    float ridge=1.-abs(knobs*2.-1.); 
    float h=lumps*.70+knobs*.24+ridge*.06+grit*.10-split*.11-hair*.035-hole*.085;
    rough=clamp(.22+grit*.50+knobs*.34-split*.34-hair*.14,.08,1.); deep=clamp(-.08+lumps*.62+knobs*.44+grit*.44-split*.42-hair*.16-hole*.36,0.,1.); return h; }` + slopes, THREE.RepeatWrapping, finer);
/* hull plate: panels cut into panels, with seams, rivets, louvres and scratches. The last channel is where the paint has gone */
const plateTex = bake(512, 512, `
  #define DEPTH 9.
  float h1(float k){ return h3(vec3(k,k*.37+1.,4.)); }
  float height(vec2 u, out float rough, out float worn){
    vec2 lo=vec2(0.), hi=vec2(1.); float k=1.;
    for(int i=0;i<6;i++){ vec2 s=hi-lo; if(i>2&&h1(k*3.1)<.22) break; float t=mix(.3,.7,floor(h1(k*1.7+3.)*5.)/4.); if(s.x*mix(.7,1.3,h1(k*2.3))>s.y){ float c=lo.x+s.x*t; if(u.x<c){ hi.x=c; k=k*2.; } else { lo.x=c; k=k*2.+1.; } } else { float c=lo.y+s.y*t; if(u.y<c){ hi.y=c; k=k*2.; } else { lo.y=c; k=k*2.+1.; } } }
    vec2 d=min(u-lo,hi-u), size=hi-lo; float edge=min(d.x,d.y), id=h1(k*5.3+1.), seam=smoothstep(.0,.0095,edge), lip=smoothstep(.0095,.020,edge);
    vec2 along=d.x<d.y?vec2(d.x,u.y-lo.y):vec2(d.y,u.x-lo.x); vec2 rv=vec2(along.x-.030,mod(along.y,.050)-.025); float rivet=smoothstep(.0085,.0050,length(rv))*step(.10,min(size.x,size.y));
    float vent=id>.84&&min(size.x,size.y)>.1?smoothstep(.034,.042,edge)*(.5+.5*sin((size.x>size.y?u.x:u.y)*190.)):0.;
    float dirt=fb(u,5.,20.), fine=fb(u,34.,60.), long_=np(vec2(u.x,u.y*.06+.31),90.,70.)*np(vec2(u.x*.5,u.y),14.,71.), cross_=np(vec2(u.x*.06+.17,u.y),90.,72.)*np(vec2(u.x,u.y*.5),14.,73.);
    float scratch=smoothstep(.70,.80,max(long_,cross_))*smoothstep(.45,.6,fine), chip=smoothstep(.625,.665,fine*.60+dirt*.28+(1.-smoothstep(.0,.026,edge))*.15*smoothstep(.42,.62,fb(u,7.,33.))+rivet*.04);
    worn=clamp(chip+scratch*.55,0.,1.); rough=clamp(.36+(id-.5)*.34+(dirt-.5)*.42+(fine-.5)*.16+(1.-seam)*.4+vent*.12-chip*.06,.08,1.);
    return id*.012-(1.-seam)*.075-(1.-lip)*.012+rivet*.024-vent*.045-chip*.008-scratch*.003+dirt*.02; }` + slopes, THREE.RepeatWrapping, finer);

/* the planet and its moon: flat discs shaded as spheres, so the limb is always smooth */
const DISC = [`
  varying vec2 vQ; varying vec3 vDir;
  void main(){ vQ=position.xy*1.4; vec4 w=modelMatrix*vec4(position,1.); vDir=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w*.9998; }`, `
  uniform sampler2D uBands; uniform vec3 p0,p1,p2,p3,pShade,air,uToSun; uniform float uMoon,uSpin,uTilt; varying vec2 vQ; varying vec3 vDir;
  void main(){
    float r=length(vQ), px=fwidth(r), in_=1.-smoothstep(1.-px,1.+px*.5,r);
    vec3 n=vec3(vQ,sqrt(max(1.-r*r,0.))); float c=cos(uTilt),s=sin(uTilt);
    vec3 q=vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s);
    vec2 uv=vec2(atan(q.x,q.z)/6.28318+uSpin,asin(clamp(q.y,-1.,1.))/3.14159+.5);
    vec3 t=texture2D(uBands,uv).rgb, col;
    if(uMoon>.5){ float m=texture2D(uBands,uv*vec2(2.,1.3)+.3).g; col=mix(p1,p0,smoothstep(.3,.62,m)); }
    else { col=mix(p2,p1,smoothstep(.30,.47,t.r)); col=mix(col,p0,smoothstep(.47,.66,t.r)); col=mix(col,p3,t.b*.85); col*=.9+.2*t.g;
      float shadow=0.; float ly=q.y+.10; shadow=smoothstep(.075,.055,abs(ly+.005))*.5+smoothstep(.028,.018,abs(ly-.115))*.35; col*=1.-shadow*.55; }
    float l=dot(n,uToSun), lit=smoothstep(-.16,.62,l+(t.g-.5)*.10);
    col=mix(mix(pShade,col*pShade*1.6,.35),col*key,lit);
    float limb=pow(1.-n.z,3.); col=mix(col,air,limb*(.15+.75*lit)*(1.-uMoon*.7)); col+=air*pow(limb,2.5)*lit*lit*.4*(1.-uMoon);
    float halo=exp(-max(r-1.,0.)*(uMoon>.5?26.:10.))*smoothstep(-.55,.75,dot(vQ/max(r,.001),uToSun.xy))*.6;
    float e=normalize(vDir).y; col=mix(col,haze,exp(-max(e,0.)*13.)*.92);
    vec3 o=mix(air*halo*.75,mix(col,vec3(.84,.92,1.),uFlare*.93),in_);
    gl_FragColor=vec4(o,mix(halo*.7,1.,in_))*smoothstep(-.012,.004,e); }`];
const disc = (moon, order) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(...DISC, { uBands: { value: bandTex }, uToSun: { value: new V3() }, uMoon: { value: moon }, uSpin: { value: .1 }, uTilt: { value: moon ? .3 : .2 } }, { ...PREMUL, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, extensions: { derivatives: true } })); // these do count as solid: sunlight has to come round them
  m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m;
};
const planet = disc(0, 110), moon = disc(1, 111); // the sky and all that hangs in it is drawn after everything solid, so nothing is worked out for the parts that are covered

/* ----- the rings: ringlets run with the flight and bend round the planet -----
   One line across them holds everything: how much ice there is (red) and what shade it has (green). Broad soft bands first, then
   finer ones, busy in some stretches and smooth in others, and gaps with a sharp side and a soft one, as moons leave them */
const profileTex = (() => {
  const n = 2048, d = new Uint8Array(n * 4), v = Array.from({ length: 1400 }, () => Math.random());
  const nz = x => { const i = Math.floor(x), f = x - i, s = f * f * f * (f * (f * 6 - 15) + 10); return lerp(v[((i % 1400) + 1400) % 1400], v[(((i + 1) % 1400) + 1400) % 1400], s); };
  const gaps = Array.from({ length: 17 }, (_, i) => [i < 5 ? (i + rand(.2, .8)) / 5 * n : Math.random() * n, i < 5 ? rand(40, 80) : rand(5, 30), rand() < .5 ? -1 : 1]);
  for (let i = 0; i < n; i++) {
    const u = i / n * 700, busy = smooth(.35, .75, nz(u * .035 + 900)), tone = nz(u * .024 + 311) * .55 + nz(u * .11 + 87) * .30 + nz(u * .45 + 533) * .15;
    let a = nz(u * .021) * .46 + nz(u * .072 + 40) * .34 + nz(u * .21 + 200) * .20 + (nz(u * .5 + 500) - .5) * (.10 + .26 * busy) + (nz(u + 700) - .5) * (.03 + .16 * busy);
    for (const [c, w, side] of gaps) { const q = (i - c) / w * side; if (q > -1 && q < 1) a *= .04 + .96 * (q > 0 ? smooth(.88, 1, q) : smooth(.35, 1, -q)); }
    d.set([clamp(a * 1.12, 0, 1) * 255, clamp(tone * 1.9 - .45, 0, 1) * 255, 0, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, n, 1); t.wrapS = THREE.MirroredRepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  t.at = u => { let x = Math.abs(u % 2); if (x > 1) x = 2 - x; return d[Math.min(n - 1, Math.floor(x * n)) * 4] / 255; }; return t;
})();
/* chance, worked out on the graphics chip from a piece's own number */
const SCATTER = `
  uint mash(uint v){ v=v*747796405u+2891336453u; v=((v>>((v>>28u)+4u))^v)*277803737u; return (v>>22u)^v; }
  float draw(inout uint h){ h=mash(h); return float(h>>8u)/16777216.; }
`;

/* Not a surface: a veil of ice dust, far wider than it is thick. From above you look down through it to the stars; at a low angle
   there's so much of it in the way that it closes up into bright silk. The pieces you can tell apart are real shapes, see `belt` and `swarm` */
const rings = (() => {
  const rows = 84, p = [], ix = [];
  for (let i = 0; i <= rows; i++) { const z = i < 6 ? 640 - i * 104 : 16 - 1090 * ((i - 6) / (rows - 6)) ** 2; p.push(-900, FLOOR, z, 900, FLOOR, z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, shader(`
    varying vec3 vW; varying float vD;
    void main(){ vW=position; vec4 v=course(viewMatrix*vec4(position,1.)); vD=-v.z; gl_Position=projectionMatrix*v;
      // drawn where it is, but as deep as a plane 16 lower: whatever floats in the dust stands in front of it, instead of looking as if it were under glass
      gl_Position.z-=projectionMatrix[3][2]*16./(max(cameraPosition.y-FLOOR,4.)+16.); }`.replace('FLOOR', `(${FLOOR}.)`), `
    uniform sampler2D uProfile,uGrain; uniform vec3 iceA,iceB,iceC; uniform float uTravel,uRing,uStill; uniform vec4 uNova; uniform vec2 uWave; varying vec3 vW; varying float vD;
    float soft_; vec2 ringlets(float x){ return texture2D(uProfile,vec2(x,.5),soft_).rg; } // far away, a gap is thinner than a dot, and would break up into dashes
    void main(){
      vec3 V=normalize(vW-cameraPosition); float dip=max(-V.y,.012), near=1.-smoothstep(60.,420.,vD), close=1.-smoothstep(16.,120.,vD), h=smoothstep(140.,980.,vD);
      soft_=smoothstep(70.,300.,vD)*1.6; float X=vW.x+uRing; vec2 a=ringlets(X*.00115), b=ringlets(X*.0083), c=ringlets(X*.041);
      float g=a.r*.46+b.r*.40+mix(.45,c.r,near*(1.-.7*close))*.21, full=smoothstep(.26,.80,g), al=0.; vec3 col=vec3(0.);
      if(full>.003){
        /* from close by, every band turns out to be made of threads. And the ice's own gravity draws it together into long slanting clumps */
        float tau=full*(.14+.46*full), thread=0.; if(close>0.){ thread=(ringlets(X*.23).r-.45)*close*uStill; tau*=1.+thread*1.35; vec2 q=vec2(vW.x*.94+(uTravel-vW.z)*.33887,(uTravel-vW.z)*.94629-vW.x*.34); tau*=1.+(texture2D(uGrain,q*vec2(.034,.0085)).r-.47)*2.2*close; }
        al=1.-exp(-tau*min(.70/dip,12.)); // the lower you look, the more of it you look through
        float shade_=a.g*.30+b.g*.42+mix(.5,c.g,near)*.28+thread*.38; vec3 ice=mix(iceB,iceA,smoothstep(.12,.62,shade_)); ice=mix(ice,iceC,smoothstep(.60,.86,shade_)*.75); // no two ringlets are quite the same ice
        float day=daylight(vW), fwd=max(dot(V,sun),0.); vec3 light=mix(uNightL,uDayL,day)+uSunL*day*pow(fwd,4.)*(.9-.5*full); // dust glows when you look towards the sun
        if(vD<240.){ vec3 lit=vec3(0.); for(int i=0;i<2;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,vW,pw); lit+=uShine[i]*pw*(l.y*.7+.3); } light+=(1.-exp(-lit))*.62; } // guns and blasts colour the ice, but never burn it out to white
        col=sqrt(light)*ice; float m=max(col.r,max(col.g,col.b)), top=.28+.5*pow(fwd,8.)*day; if(m>.68) col*=(.68+top*(1.-exp(-(m-.68)/top)))/m; } // even the densest band stays just short of white, so its threads still show
      if(h>0.){ vec3 far=haze+sunCol*pow(max(dot(V,sun),0.),24.)*.3; col=mix(col,far,h); al=mix(al,1.,h); }
      if(uNova.w+uWave.y+uFlare>0.){ float bd=length(vW.xz-uNova.xz), bw=abs(bd-uWave.x)/(4.+uWave.x*.07), crest=exp(-bw*bw)*uWave.y, hot=uNova.w*22./(bd+26.);
        col+=(uBlast*.65+.35)*(hot*(.22+g*.42)+crest*(.9+g*.9)); al=min(1.,al+crest); col=mix(col,vec3(.72,.86,1.)*(.82+.24*g),uFlare); al=mix(al,1.,uFlare); }
      if(al<.004) discard; gl_FragColor=vec4(col*al,al); }`,
  { uProfile: { value: profileTex }, uGrain: { value: grainTex }, uStill: { value: 1 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide })); // drawn after everything solid, so whatever floats below is seen through it
  m.renderOrder = -80; m.frustumCulled = false; scene.add(m); return m;
})();

/* ----- solids: ship, ice, enemies, gates. Physically based: base colour, roughness, metalness and relief, under a key light,
   the sun, the sky all round and the brightest few lights in the scene ----- */
const SOLID_V = `
  attribute float aGlow; uniform float uFlash; varying vec3 vC,vE,vO,vM,vX,vY,vZ; varying vec4 vK; // vX to vZ: which way it's turned. vK: distance, glow, flash, height above the rings
  #ifdef USE_INSTANCING
  attribute float iFlash;
  #endif
  void main(){
    mat4 m=modelMatrix; vC=color; float f=uFlash;
    #ifdef USE_INSTANCING
    m=modelMatrix*instanceMatrix; f=iFlash;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vC*=instanceColor;
    #endif
    vec3 sc=max(vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz)),1e-5); vX=m[0].xyz/sc.x; vY=m[1].xyz/sc.y; vZ=m[2].xyz/sc.z; vO=position*sc; vM=normal/sc*min(sc.x,min(sc.y,sc.z));
    vec4 w=m*vec4(position,1.); vE=cameraPosition-w.xyz; vec4 v=course(viewMatrix*w); vK=vec4(-v.z,aGlow,f,w.y-FLOOR); gl_Position=projectionMatrix*v; }`.replaceAll('FLOOR', `(${FLOOR}.)`);
const SOLID_F = `
  varying vec3 vC,vE,vO,vM,vX,vY,vZ; varying vec4 vK;
  uniform vec3 shade,fill,rim,lamp,zenith,mid,iceA,iceB; uniform float uHeld; uniform vec2 uFog; uniform vec4 uNova,uMat; uniform sampler2D uMap; // uMat: roughness, metalness, relief, repeats per unit
  /* what a surface sees when it looks along d: the sky's own colours above, the ring grooves below, a bright line between them. The rougher it is, the more they run together */
  vec3 around(vec3 d, float r){ vec3 up=mix(mix(haze,mid,smoothstep(.02-r*.2,.35+r*.3,d.y)),zenith,smoothstep(.25-r*.2,.85,d.y)), dn=mix(iceA,iceB*.6,mix(smoothstep(-.35,.5,sin(d.x/max(-d.y,.06)*2.6)),.5,min(1.,r*2.2)))*.8;
    return mix(dn,up,smoothstep(-.03-r*.6,.02+r*.6,d.y))+haze*exp(-abs(d.y)*mix(26.,5.,r))*.35*(1.-r*.7); }
  /* one light's shine on a rough surface (GGX), cheap enough for a phone */
  float gleam(vec3 n, vec3 e, vec3 l, float r){ vec3 h=normalize(l+e); float a=r*r, a2=a*a, nh=max(dot(n,h),0.), lh=max(dot(l,h),0.), d=nh*nh*(a2-1.)+1.00001; return min(a2/(max(.1,lh*lh)*(r+.5)*d*d*4.),24.); }
  void main(){
    mat3 vR=mat3(vX,vY,vZ); vec3 o=normalize(vM), n=normalize(vR*o), e=normalize(vE), b=vC, p=cameraPosition-vE; float rough=uMat.x, metal=0., ao=1., d=vK.x, g=vK.y;
    if(d<95.){ // the surface, laid on from three sides
      vec3 w=abs(o); w=w*w*w; w/=w.x+w.y+w.z; vec4 x=texture2D(uMap,vO.zy*uMat.w), y=texture2D(uMap,vO.xz*uMat.w+.31), z=texture2D(uMap,vO.xy*uMat.w+.63), q=x*w.x+y*w.y+z*w.z;
      float far=1.-smoothstep(45.,95.,d); vec3 t=(vec3(0.,x.g-.5,x.r-.5)*w.x+vec3(y.r-.5,0.,y.g-.5)*w.y+vec3(z.r-.5,z.g-.5,0.)*w.z)*uMat.z*far; n=normalize(vR*(o-(t-o*dot(t,o))));
      float worn=q.a*uMat.y*far*step(g,.05); rough=mix(rough,clamp(rough+(q.b-.38)*1.1,.08,1.),far); ao=mix(1.,.56+.44*smoothstep(.80,.52,q.b),far*.9); b*=mix(1.,.76+.62*min(q.b,.6),far); b=mix(b,vec3(.62,.63,.62),worn*.8); metal=worn; }
    if(g<-.6&&b.b>b.r*2.){ metal=0.; rough=.05; } else if(g<-.01){ metal=1.; rough=clamp(.52+g*.62+(rough-.4)*.3,.06,.6); b=mix(b,vec3(.68,.70,.70),.4); } // canopy glass, or bare metal
    rough=clamp(rough+smoothstep(50.,200.,d)*.25,.05,1.); // far away, small shiny things would sparkle
    vec3 A=lin(b)*(1.-metal), F0=mix(vec3(.045),lin(b),metal), sunC=lin(sunCol), keyC=uKeyL, R=reflect(-e,n); float nv=max(dot(n,e),.03);
    float kl=dot(n,lamp), sl=dot(n,sun), kd=clamp((kl+.18)/1.18,0.,1.), sd=clamp((sl+.12)/1.12,0.,1.);
    vec3 c=A*(keyC*kd*1.12+sunC*sd*.7+uSkyL*ao*(.75+.25*n.y)+uUpL*mix(.5-.5*n.y,.55-.2*n.y,smoothstep(3.,-.6,vK.w))*ao)+lin(fill)*ao*(1.-metal*.6); // the rings light it from below, and from all round once it's in among them
    c+=F0*(keyC*gleam(n,e,lamp,rough)*max(kl,0.)*.9+sunC*gleam(n,e,sun,rough)*max(sl,0.)*1.5);
    /* the sky in it: more of it at a glancing angle, less when rough */
    vec4 k=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float f4=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*f4+k.zw; vec3 seen=rough<.5||d<9.?lin(around(R,rough)):mix(uUpL*1.5,lin(mix(haze,mid,.6)),smoothstep(-.5,.5,R.y)); c+=seen*(F0*ab.x+ab.y)*mix(ao,1.,.3);
    c+=lin(rim)*pow(1.-nv,3.)*(.2+.5*max(n.y,0.))*.5*(1.-metal);
    for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,p,pw); float nl=dot(n,l); c+=uShine[i]*pw*A*max(nl*.8+.2,0.);
    }
    vec3 to=uNova.xyz-p; float gap=length(to); c+=(A+F0*.5)*uBlast*uNova.w*uNova.w*(.2+.8*max(dot(n,to/gap),0.))*1150./((gap+16.)*(gap+16.)); // lit by the blast
    c=sqrt(max(c,0.));
    vec3 hue=b/max(max(b.r,max(b.g,b.b)),.01); float lit=max(g,0.); c=mix(c,b*1.08+.04+hue*hue*hue*1.25*smoothstep(.62,1.,lit)*max(b.r,max(b.g,b.b)),lit); // lamps are brighter than white, but keep their colour
    c=mix(c,vec3(1.15,1.1,1.),vK.z);
    c=mix(c,haze*.62+sunCol*pow(max(dot(-e,sun),0.),24.)*.3,smoothstep(uFog.x,uFog.y,d));
    c=mix(c,vec3(.020,.026,.045)+vec3(.58,.78,1.)*pow(1.-nv,3.)*(.35+max(dot(n,to/gap),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,d)));
    gl_FragColor=vec4(c,uHeld>0.?-8.-d*.01:nearness(d)); }`;
/* ice you have to dodge: the same light as on the ring's own pieces, but close enough to see lumps, pits, and cracks that go down into old blue ice */
const ROCK_F = `
  varying vec3 vC,vE,vO,vX,vY,vZ; varying vec4 vK;
  #ifdef MAPPED
  varying vec3 vD; flat varying float vKind;
  #else
  varying vec3 vM;
  #endif
  uniform vec3 rim,lamp; uniform vec2 uFog; uniform vec4 uNova,uMat; uniform sampler2D uMap;
  void main(){
    #ifdef MAPPED
    vec4 map=leanAt(vD,vKind); vec3 o=normalize(vD), f=vec3(0.); o=normalize(o+(normalize(map.xyz*2.-1.)-o)*1.25); float open_=map.a;
    #else
    vec3 o=normalize(vM), f=cross(dFdx(vE),dFdy(vE)); f*=(dot(f,vE)<0.?-1.:1.)*inversesqrt(dot(f,f)+1e-20); float open_=1.;
    #endif
    mat3 vR=mat3(vX,vY,vZ); vec3 n=normalize(vR*o), e=normalize(vE), b=lin(vC), p=cameraPosition-vE; float d=vK.x, deep=.55, far=1.-smoothstep(60.,130.,d);
    #ifdef MAPPED
    far=1.-smoothstep(38.,75.,d);
    b*=mix(vec3(.20,.21,.235),vec3(.50,.485,.46),smoothstep(.2,.95,open_)); // rock, not snow
    #endif
    if(far>0.){ // the surface, laid on from three sides
      vec3 w=abs(o); w=w*w*w; w/=w.x+w.y+w.z; vec4 x=texture2D(uMap,vO.zy*uMat.w), y=texture2D(uMap,vO.xz*uMat.w+.31), z=texture2D(uMap,vO.xy*uMat.w+.63);
      vec3 t=(vec3(0.,x.g-.5,x.r-.5)*w.x+vec3(y.r-.5,0.,y.g-.5)*w.y+vec3(z.r-.5,z.g-.5,0.)*w.z)*uMat.z*far; n=normalize(vR*(o-(t-o*dot(t,o)))); deep=mix(deep,x.a*w.x+y.a*w.y+z.a*w.z,far); }
    n=normalize(n+f*.45); float kl=dot(n,lamp), sl=dot(n,sun), nv=clamp(dot(n,e),0.,1.), to=max(-dot(e,sun),0.), edge=1.-nv, ao=(.40+.95*deep)*(.30+.70*open_);
    b*=mix(vec3(.30,.56,.80),vec3(1.12,1.07,1.),smoothstep(.10,.62,deep*(.45+.55*open_)));
    vec3 c=uKeyL*max(kl*.86+.14,0.)+uSunL*(max(sl*.9+.1,0.)*1.5+edge*edge*(.12+1.5*to*to*to))+uSkyL*(.50+.38*n.y)+uUpL*mix(.55-.5*n.y,.9-.4*n.y,smoothstep(3.,-.6,vK.w));
    for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,p,pw); c+=uShine[i]*pw*max(dot(n,l)*.75+.25,0.); }
    vec3 at=uNova.xyz-p; float gap=length(at); c+=uBlast*uNova.w*uNova.w*(.2+.8*max(dot(n,at/gap),0.))*1150./((gap+16.)*(gap+16.)); // lit by the blast
    c*=b*ao; c+=mix(b,lin(rim),.35)*uSunL*pow(clamp(dot(-e,normalize(sun+n*.4)),0.,1.),3.)*(.3+.5*deep); // the sun comes through where it's thin
    vec3 r=reflect(-e,n); c+=(uSunL*pow(max(dot(r,sun),0.),22.)*.6+uKeyL*pow(max(dot(r,lamp),0.),14.)*.22)*ao; // wet-looking faces
    c=sqrt(max(c,0.)); c=mix(c,vec3(1.15,1.1,1.),vK.z);
    c=mix(c,haze*.62+sunCol*pow(to,24.)*.3,smoothstep(uFog.x,uFog.y,d));
    c=mix(c,vec3(.020,.026,.045)+vec3(.58,.78,1.)*edge*edge*edge*(.35+max(dot(n,at/gap),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,d)));
    gl_FragColor=vec4(c,nearness(d)); }`;
/* kinds: 'ICE' and 'PLATE' (painted hull; metal is how badly the paint is worn). held: 1 for things that keep up with you, which keeps the motion blur off them */
const solid = (kind, { rough = .45, metal = .5, relief = 1.6, tile = .3, held = 0, defines, ...more } = {}) => shader(SOLID_V, kind === 'ICE' ? ROCK_F : SOLID_F, { uMat: { value: new V4(rough, metal, relief, tile) }, uMap: { value: kind === 'ICE' ? iceTex : plateTex }, uFlash: { value: 0 }, uHeld: { value: held }, uFog: { value: new THREE.Vector2(110, 345) }, ...more }, { vertexColors: true, ...(defines && { defines }) });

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
/* merge parts into one mesh: [geometry, colour, glow (below 0 is mirror finish), 0, crease for smooth shading] */
function fuse(parts) {
  const P = [], N = [], C = [], G = [];
  for (const [geo, colour, glow = 0, , crease = 0] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
    const p = g.attributes.position.array, flat = g.attributes.normal.array, n = crease ? soften(p, flat, crease) : flat, c = new THREE.Color(colour);
    for (let i = 0; i < p.length; i += 3) {
      P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); G.push(glow);
    }
  }
  const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('aGlow', G, 1); return g;
}
const INK = '#14201f', CREAM = '#fff0d6', CORAL = '#e84a2a', HULL = '#f8b81a', MINT = '#a8ffe9', STEEL = '#8d9b98', GUNMETAL = '#3b4846', EDGE = .55;
const oval = (z, w, top, bot, y = 0, x = 0, p = 2.3, n = 22) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / p; return [Math.sign(c) * Math.abs(c) ** e * w + x, Math.sign(s) * Math.abs(s) ** e * (s > 0 ? top : bot) + y, z]; }); // cross-section: p 2 is round, higher is boxier
const disk = (z, r, x = 0, y = 0, n = 14) => oval(z, r, r, r, y, x, 2, n);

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

const plain = solid('ICE', { rough: .5, relief: 1.5, tile: .2 }), steady = solid('PLATE', { rough: .38, metal: .8, relief: 1.7, tile: .19, held: 1 });
const GATE_R = 3.7; // the hole in a gate

/* things worth collecting. Each has its own shape inside a gimbal ring, and its own colour of light */
const hoop = (r, colour, turn = 'X') => [new THREE.TorusGeometry(r, .11, 6, 30)['rotate' + turn](Math.PI / 2), colour, .3], bolt3 = (x, z, r, colour) => [loft([hull8(z - 1.2, .06, .06, 0, x * 1.05), hull8(z - .5, r, r, 0, x), hull8(z + .8, r * 1.1, r * 1.1, 0, x * .8)]), colour, .55];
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
  void main(){ float b=max(1.-abs(vQ.x),0.), a=b*b*(3.-2.*b)*smoothstep(1.,.75,abs(vQ.y))*smoothstep(-1.3,.3,vQ.y)*vC.a;
    float core=smoothstep(.45,.8,b)*vK, laser=smoothstep(.7,1.,vK); gl_FragColor=vec4(mix(vC.rgb*(1.12+.25*laser),mix(vC.rgb,vec3(1.,.98,.9),.62-.12*laser)*(1.85+1.55*laser),core)*a,a*.75); }`); // a laser's core is over three times as bright as white, and the film turns that into glow
const glows = new Quads(420, { iPos: 3, iSize: 2, iCol: 4 }, `
  attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iCol; varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ vQ=position.xy; vC=iCol; vK=iSize.y; vec4 v=course(viewMatrix*vec4(iPos,1.)); vC.a*=smoothstep(1.5,9.,-v.z); v.xy+=position.xy*iSize.x; gl_Position=projectionMatrix*v; }`, `
  varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ float r=length(vQ), a; vec2 q=abs(vQ); float m=max(q.x,q.y), w=fwidth(m)*1.4+.04;
    if(vK<.5) a=pow(max(1.-r,0.),2.3); else if(vK<1.5){ if(vK>1.2) a=smoothstep(1.,.94,r)*smoothstep(.60,.93,r); else { a=smoothstep(.72,.965,r); a=a*a*a*smoothstep(1.,.97,r)*.9; } } // a thin hoop of light, or at 1.3 a thick one for things to be afraid of
     else if(vK>2.5) a=smoothstep(w,w*.4,abs(m-.84))*step(.44,min(q.x,q.y))+smoothstep(.12,.05,q.x+q.y); else a=pow(max(1.-r,0.),3.)*.8+max(0.,1.-abs(vQ.x)*16.)*pow(max(1.-abs(vQ.y),0.),2.)+max(0.,1.-abs(vQ.y)*16.)*pow(max(1.-abs(vQ.x),0.),2.);
    a=min(a,1.)*vC.a; float core=vK<.5?smoothstep(.74,1.,1.-r)*.9:0.; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.98,.92)*2.,core)*a*(vK<2.5?1.12:1.),a*(vK<.5?.4:.8)); }`, { order: 6 });
/* a dark red shadow right behind everything fired at you, so that it stands out against bright ice and bright skies as well */
const shades = new Quads(100, { iPos: 4 }, `
  attribute vec4 iPos; varying vec3 vQ; void main(){ vec4 v=course(viewMatrix*vec4(iPos.xyz,1.)); vQ=vec3(position.xy,smoothstep(1.5,9.,-v.z)*mix(.30,.78,smoothstep(28.,80.,-v.z))); v.xy+=position.xy*iPos.w; gl_Position=projectionMatrix*v; }`, `
  varying vec3 vQ; void main(){ float r=dot(vQ.xy,vQ.xy), a=exp(-r*2.4)*smoothstep(1.,.4,r)*vQ.z; gl_FragColor=vec4(vec3(.20,.006,.02)*a,a); }`, { order: 3.5 });
/* beams: your lances and the enemy's. They follow the bend, shimmer along their length and burn far brighter than white in the middle, but only in a thin line. Where several cross they don't add up, or five of them would white out your own ship */
const beams = new Quads(34, { iFrom: 3, iTo: 3, iCol: 4, iFat: 2 }, `
  attribute vec3 iFrom,iTo; attribute vec4 iCol; attribute vec2 iFat; uniform vec2 uRes; uniform float uPx; varying vec4 vC; varying vec3 vQ;
  vec4 spot(float t){ vec4 v=course(viewMatrix*vec4(mix(iFrom,iTo,t*t),1.)); v.z=min(v.z,-.7); return projectionMatrix*v; }
  void main(){ float t=position.y*.5+.5; vec4 P=spot(t), a=spot(max(t-.03,0.)), b=spot(min(t+.03,1.)); vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; float l=length(d); d=l>.001?d/l:vec2(0.,1.);
    P.xy+=vec2(-d.y,d.x)*position.x*max(iFat.x*uPx/P.w,1.4)/uRes*2.*P.w; vC=iCol; vQ=vec3(position.x,mix(iFrom,iTo,t*t).z,iFat.y); gl_Position=P; }`, `
  varying vec4 vC; varying vec3 vQ;
  void main(){ float x=abs(vQ.x), w=.5+.5*sin(vQ.y*1.3+uTime*70.*vQ.z)*sin(vQ.y*.47+uTime*43.*vQ.z), core=smoothstep(.19,.05,x), halo=pow(max(1.-x,0.),2.4)*(.55+.45*w), a=min(1.,core+halo*.70)*vC.a; gl_FragColor=vec4(mix(vC.rgb*1.12,mix(vC.rgb,vec3(1.,1.,.96),.55)*2.5,core)*a,a*.88); }`, { order: 5, rows: 28 });
const dust = (() => {
  const n = 1000, q = new Quads(n, { iSeed: 4 }, RIBBON + `
    attribute vec4 iSeed; uniform float uTravel,uStretch; varying float vA,vSun; varying vec2 vQ;
    void main(){ vQ=position.xy; float L=230., z=mod(iSeed.z*L+uTravel,L)-L+14.; vec3 p=vec3(iSeed.x,iSeed.y,z);
      gl_Position=ribbon(p,p-vec3(0.,0.,uStretch),iSeed.w,1.); float px=iSeed.w*uPx/gl_Position.w; // never thinner than a dot either side of the middle, or it breaks up into beads. A finer one is fainter instead
      vA=smoothstep(-L+14.,-L+80.,z)*smoothstep(13.,2.,z)*(.12+.88*smoothstep(8.,34.,length(p-cameraPosition)))*max(px,.6)/max(px,1.); vSun=dot(normalize(p-cameraPosition),sun); }`, `
    uniform vec3 ringA; varying float vA,vSun; varying vec2 vQ;
    void main(){ float b=max(1.-abs(vQ.x),0.), a=b*smoothstep(1.,.5,abs(vQ.y))*vA*.6; gl_FragColor=vec4(mix(ringA,vec3(1.),.45)*a*(1.+1.6*pow(max(vSun,0.),6.))*.62,a*.42); }`, { order: 3 });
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
      varying vec3 vK,vCol; void main(){ float a=max(1.-vK.x*vK.x,0.); a*=a*vK.z; gl_FragColor=vec4(vCol*a*(1.+smoothstep(.8,1.3,vCol.r)*.5),a*.86); }`, {}, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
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
