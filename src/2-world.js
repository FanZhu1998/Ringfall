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

/* One palette per sector. The last line of each is the film stock: tints for the shadows and the highlights, contrast,
   saturation, exposure, how thick the mist over the rings is and how strongly the sun cuts through it. */
const MOODS = [
  { name: 'The Shallows',
    zenith: '#0a3744', mid: '#36898c', haze: '#f9d0a0', deep: '#0a2b35', cloudA: '#f7b688', cloudB: '#24656e', sunCol: '#ffe2ae',
    p0: '#fbe7c2', p1: '#e9a469', p2: '#b14c2c', p3: '#fff3da', pShade: '#174a58', air: '#ffdcae', ringA: '#efd6ad', ringB: '#3f7c80', iceA: '#fff5e4', iceB: '#ccb79b', iceC: '#d9eeea',
    rockA: '#fdf6ea', rockB: '#c3cdd2', key: '#fff6e4', shade: '#5a5560', fill: '#0a2a30', rim: '#8fd6d2',
    gateA: '#ea4527', gateB: '#fff4e0', star: 1, cloud: .85, ring: 1, phase: -.1, lit: [.66, .34, -.42],
    lo: '#6d8791', hi: '#8a8077', con: .34, sat: 1.1, expo: .98, mist: .8, shaft: .9 },
  { name: 'Rustwater',
    zenith: '#3f0f1e', mid: '#b2412c', haze: '#fbc57f', deep: '#290c17', cloudA: '#f58d55', cloudB: '#661a2a', sunCol: '#ffd694',
    p0: '#e4f3ea', p1: '#8fc7c4', p2: '#3a7e8f', p3: '#ffffff', pShade: '#4b1a2b', air: '#ffe0b0', ringA: '#f0c092', ringB: '#7d3029', iceA: '#ffe8cf', iceB: '#c08e6f', iceC: '#ffd3d0',
    rockA: '#ffe3c6', rockB: '#c98a6c', key: '#fff0d6', shade: '#5b3f4a', fill: '#260d18', rim: '#ffb27a',
    gateA: '#0f5560', gateB: '#fff1d6', star: .8, cloud: .95, ring: .9, phase: .25, lit: [-.62, .3, -.5],
    lo: '#7f7888', hi: '#8c8175', con: .38, sat: 1.06, expo: .96, mist: 1, shaft: 1.1 },
  { name: 'Night side',
    zenith: '#03131a', mid: '#0b3a45', haze: '#3b8f93', deep: '#020c11', cloudA: '#1c6a72', cloudB: '#051f28', sunCol: '#bff2ea',
    p0: '#7fb8b2', p1: '#3c7a80', p2: '#164650', p3: '#c9efe6', pShade: '#020e14', air: '#a9f0e6', ringA: '#79b9b3', ringB: '#123c46', iceA: '#d3f3ec', iceB: '#5f9295', iceC: '#b9d2ff',
    rockA: '#d6f0ea', rockB: '#7fb0b6', key: '#d9f7ee', shade: '#27434c', fill: '#04161c', rim: '#7fe8dc',
    gateA: '#ff5a34', gateB: '#ffe9cc', star: 1.5, cloud: .7, ring: .85, phase: -.36, lit: [.5, .2, -.84],
    lo: '#78848c', hi: '#7f8684', con: .3, sat: 1.04, expo: 1.12, mist: .9, shaft: 1.25 },
  { name: 'Whiteout', smoke: '#7d9fac',
    zenith: '#5fa9be', mid: '#bfe0e4', haze: '#ffffff', deep: '#123140', cloudA: '#ffffff', cloudB: '#8fc3cf', sunCol: '#ffffff',
    p0: '#ffffff', p1: '#d3e7ec', p2: '#93bccb', p3: '#ffffff', pShade: '#6b9fb2', air: '#ffffff', ringA: '#ffffff', ringB: '#9fc6cf', iceA: '#ffffff', iceB: '#a9c8d3', iceC: '#fbe9dc',
    rockA: '#4b7389', rockB: '#2c4c60', key: '#ffffff', shade: '#6d7f8c', fill: '#12303c', rim: '#dff6fa',
    gateA: '#ea4527', gateB: '#12303c', star: 0, cloud: .9, ring: 1, phase: .4, lit: [-.4, .55, -.5],
    lo: '#75848e', hi: '#82807c', con: .42, sat: .96, expo: .84, mist: .55, shaft: .7 },
  { name: 'Afterglow',
    zenith: '#36183f', mid: '#c4526b', haze: '#ffd2a2', deep: '#261029', cloudA: '#f59a86', cloudB: '#5c2450', sunCol: '#ffe3b6',
    p0: '#f8e6c6', p1: '#2f7f86', p2: '#0f4653', p3: '#fff3da', pShade: '#2b1533', air: '#ffd9b6', ringA: '#ffdcb4', ringB: '#7c3a58', iceA: '#fff0e6', iceB: '#c9a9ad', iceC: '#e3d2ff',
    rockA: '#f4e6ea', rockB: '#a18fb8', key: '#fff1de', shade: '#5a4258', fill: '#24102a', rim: '#dca6c4',
    gateA: '#0f5b63', gateB: '#fff0d8', star: 1, cloud: .9, ring: 1, phase: .12, lit: [.6, .26, -.55],
    lo: '#7a7490', hi: '#8c7f78', con: .36, sat: 1.06, expo: .96, mist: .9, shaft: .8 }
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
  U.uDayL.value.set(...key.map((v, i) => v * l * .9 + sun[i] * (h * 1.4 + .62) + sky[i] * .16 + air[i] * .34)); U.uNightL.value.set(...key.map((v, i) => v * l * .05 + sky[i] * .07 + air[i] * .26));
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
   first and takes the root afterwards. The picture's fourth channel holds the distance to whatever solid thing is there. */
const COMMON = `
uniform float uBend, uTime, uFlare; uniform vec3 haze, sun, key, sunCol;
/* the course curves: things ahead slide sideways with the square of their distance */
vec4 course(vec4 v){ float d=max(-v.z-10.,0.); v.x-=uBend*d*d; return v; }
vec3 lin(vec3 c){ return c*c; }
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

/* ----- sky: haze at the horizon, airbrushed gas above it, the deep below. The sun is far brighter than white; cloud in front of it glows at the edges ----- */
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(`
  uniform mat3 uCam; uniform vec2 uTan; varying vec3 vDir;
  void main(){ vDir=uCam*vec3(position.xy*uTan,-1.); gl_Position=vec4(position.xy,1.,1.); }`, `
  uniform sampler2D uCloud; uniform vec3 zenith,mid,deep,cloudA,cloudB; uniform float cloud,uTurn; uniform vec4 uDawn; varying vec3 vDir;
  void main(){
    vec3 d=normalize(vDir); float e=d.y, g=max(dot(d,uDawn.xyz),0.);
    if(e<-.16){ vec3 c=mix(deep,deep*vec3(.95,.62,.45)+vec3(.62,.24,.08),(pow(g,7.)*.75+g*g*.2)*uDawn.w); g*=g; gl_FragColor=vec4(mix(c,mix(vec3(1.,.83,.50),vec3(1.,.99,.94)*1.06,g*g),uFlare),40.); return; } // below the rings there's only the deep
    float az=atan(d.x,-d.z)+uTurn;
    vec3 c=mix(haze,mid,smoothstep(.0,.34,e)); c=mix(c,zenith,smoothstep(.20,.74,e));
    vec4 k=texture2D(uCloud,vec2(az*.30+.5,e*.72+.06));
    float m=k.r*cloud*smoothstep(.03,.24,e), s=max(dot(d,sun),0.), veil=1.-m*.62;
    c=mix(c,mix(cloudB,cloudA,smoothstep(.15,.95,k.g)),m*.85);
    c+=sunCol*((smoothstep(.99956,.99976,s)*3.1+pow(s,2600.)*1.1)*veil+pow(s,420.)*.34+pow(s,60.)*.22+pow(s,9.)*.15); // the disc, its glare, and the glow of the air round it
    c+=sunCol*k.g*m*(1.-m*.55)*(pow(s,26.)*.75+pow(s,7.)*.16);                                                       // silver linings
    c=mix(c,haze+sunCol*pow(s,24.)*.3,exp(-abs(e)*15.)*.8);
    c=mix(c,deep,smoothstep(-.005,-.16,e));
    c=mix(c,c*vec3(.95,.62,.45)+vec3(.62,.24,.08),(pow(g,7.)*.75+pow(g,2.)*.2)*uDawn.w);
    c=mix(c,mix(vec3(1.,.83,.50),vec3(1.,.99,.94)*1.06,pow(g,4.)),uFlare);
    gl_FragColor=vec4(c,40.*(1.-m*.6)); }`,
  { uCam: { value: new THREE.Matrix3() }, uTan: { value: new THREE.Vector2() }, uCloud: { value: cloudTex } }, { depthTest: false, depthWrite: false }));
sky.renderOrder = -100; sky.frustumCulled = false; scene.add(sky);

/* stars: mostly pinpricks, a few with airbrushed cross-flares */
{
  const n = 680, p = new Float32Array(n * 3), s = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const az = rand(-Math.PI, Math.PI), down = i % 4 === 3, e = Math.asin(rand(.05, .98)) * (down ? -1 : 1), big = i % 24 === 0;
    p.set([Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)], i * 3);
    s.set([big ? rand(11, 21) : rand(1.1, 2.9), big ? 1 : 0], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(s, 2));
  const stars = new THREE.Points(g, shader(`
    attribute vec2 aStar; uniform float uTurn,uPx,star; uniform vec2 uRes; varying float vA,vBig;
    void main(){ float c=cos(uTurn),s=sin(uTurn); vec3 p=vec3(position.x*c+position.z*s,position.y,position.z*c-position.x*s);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.); gl_Position.z=gl_Position.w*.9999;
      vBig=aStar.y; vA=star*smoothstep(.12,.55,abs(position.y))*(.6+.4*sin(uTime*(1.+aStar.x)+position.x*40.));
      gl_PointSize=aStar.x*max(uRes.y,uRes.x)/900.; }`, `
    varying float vA,vBig;
    void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q);
      vec2 k=max(1.-abs(q),0.); float a=vBig>.5 ? exp(-r*r*60.)+.8*(max(0.,1.-abs(q.x)*14.)*pow(k.y,2.5)+max(0.,1.-abs(q.y)*14.)*pow(k.x,2.5))+.22*pow(max(0.,1.-r),3.) : smoothstep(1.,.2,r);
      a=min(a,1.)*min(vA,1.); gl_FragColor=vec4(vec3(1.,.97,.9)*a*(1.+a*.9),a*.6); }`, {}, { ...PREMUL, depthTest: false, depthWrite: false }));
  stars.renderOrder = -95; stars.frustumCulled = false; scene.add(stars);
}

/* the planet and its moon: flat discs shaded as spheres, so the limb is always smooth */
const DISC = [`
  varying vec2 vQ; varying vec3 vDir;
  void main(){ vQ=position.xy*1.4; vec4 w=modelMatrix*vec4(position,1.); vDir=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }`, `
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
    vec3 o=mix(air*halo*.75,mix(col,vec3(1.,.93,.76),uFlare*.93),in_);
    gl_FragColor=vec4(o,mix(halo*.7,1.,in_))*smoothstep(-.012,.004,e); }`];
const disc = (moon, order) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader(...DISC, { uBands: { value: bandTex }, uToSun: { value: new V3() }, uMoon: { value: moon }, uSpin: { value: .1 }, uTilt: { value: moon ? .3 : .2 } }, { ...PREMUL, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthTest: false, depthWrite: false, extensions: { derivatives: true } })); // these do count as solid: sunlight has to come round them
  m.renderOrder = order; m.frustumCulled = false; scene.add(m); return m;
};
const planet = disc(0, -90), moon = disc(1, -89);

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
   there's so much of it in the way that it closes up into bright silk. The pieces you can tell apart are real shapes, see `fields` and `swarm` */
const rings = (() => {
  const rows = 84, p = [], ix = [];
  for (let i = 0; i <= rows; i++) { const z = i < 6 ? 640 - i * 104 : 16 - 1090 * ((i - 6) / (rows - 6)) ** 2; p.push(-900, FLOOR, z, 900, FLOOR, z); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, shader(`
    varying vec3 vW; varying float vD;
    void main(){ vW=position; vec4 v=course(viewMatrix*vec4(position,1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    uniform sampler2D uProfile,uGrain; uniform vec3 iceA,iceB,iceC; uniform float uTravel,uRing,uStill; uniform vec4 uNova; uniform vec2 uWave; varying vec3 vW; varying float vD;
    vec2 ringlets(float x){ return texture2D(uProfile,vec2(x,.5)).rg; }
    void main(){
      vec3 V=normalize(vW-cameraPosition); float dip=max(-V.y,.012), near=1.-smoothstep(60.,420.,vD), close=1.-smoothstep(16.,120.,vD), h=smoothstep(140.,980.,vD);
      float X=vW.x+uRing; vec2 a=ringlets(X*.00115), b=ringlets(X*.0083), c=ringlets(X*.041);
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
        col+=vec3(1.,.74,.42)*(hot*(.22+g*.42)+crest*(.9+g*.9)); al=min(1.,al+crest); col=mix(col,vec3(1.,.90,.66)*(.82+.24*g),uFlare); al=mix(al,1.,uFlare); }
      if(al<.004) discard; gl_FragColor=vec4(col*al,al); }`,
  { uProfile: { value: profileTex }, uGrain: { value: grainTex }, uStill: { value: 1 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide })); // drawn after everything solid, so whatever floats below is seen through it
  m.renderOrder = -80; m.frustumCulled = false; scene.add(m); return m;
})();

/* ----- solids: ship, ice, enemies, gates. Physically based: base colour, roughness, metalness and relief, under a key light,
   the sun, the sky all round and the brightest few lights in the scene ----- */
const SOLID_V = `
  attribute float aGlow; uniform float uFlash; varying vec3 vC,vE,vO,vM,vX,vY,vZ; varying vec4 vK; varying vec2 vT; // vX to vZ: which way it's turned. vK: distance, glow, flash, height above the rings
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
    vec4 w=m*vec4(position,1.); vE=cameraPosition-w.xyz; vT=uv; vec4 v=course(viewMatrix*w); vK=vec4(-v.z,aGlow,f,w.y-FLOOR); gl_Position=projectionMatrix*v; }`.replaceAll('FLOOR', `(${FLOOR}.)`);
const SOLID_F = `
  varying vec3 vC,vE,vO,vM,vX,vY,vZ; varying vec4 vK; varying vec2 vT;
  uniform vec3 shade,fill,rim,lamp,zenith,mid,iceA,iceB; uniform vec2 uFog; uniform vec4 uNova,uMat; uniform sampler2D uMap; // uMat: roughness, metalness, relief, repeats per unit
  #ifdef SKIN
  uniform sampler2D uSkin,uCoat; uniform float uIron;
  #endif
  /* what a surface sees when it looks along d: the sky's own colours above, the ring grooves below, a bright line between them. The rougher it is, the more they run together */
  vec3 around(vec3 d, float r){ vec3 up=mix(mix(haze,mid,smoothstep(.02-r*.2,.35+r*.3,d.y)),zenith,smoothstep(.25-r*.2,.85,d.y)), dn=mix(iceA,iceB*.6,mix(smoothstep(-.35,.5,sin(d.x/max(-d.y,.06)*2.6)),.5,min(1.,r*2.2)))*.8;
    return mix(dn,up,smoothstep(-.03-r*.6,.02+r*.6,d.y))+haze*exp(-abs(d.y)*mix(26.,5.,r))*.35*(1.-r*.7); }
  /* one light's shine on a rough surface (GGX), cheap enough for a phone */
  float gleam(vec3 n, vec3 e, vec3 l, float r){ vec3 h=normalize(l+e); float a=r*r, a2=a*a, nh=max(dot(n,h),0.), lh=max(dot(l,h),0.), d=nh*nh*(a2-1.)+1.00001; return min(a2/(max(.1,lh*lh)*(r+.5)*d*d*4.),24.); }
  void main(){
    mat3 vR=mat3(vX,vY,vZ); vec3 o=normalize(vM), n=normalize(vR*o), e=normalize(vE), b=vC, p=cameraPosition-vE; float rough=uMat.x, metal=0., ao=1., d=vK.x, g=vK.y;
    #ifdef SKIN
    if(vT.x<.9){ // the livery: one picture for the paint and one for the coat it's in
      b*=texture2D(uSkin,vT).rgb; vec4 q=texture2D(uCoat,vT); vec2 s=(q.rg-.5)*1.7; vec3 t=vT.x>.62?vec3(0.,s):vec3(s.x,0.,s.y); n=normalize(vR*(o-(t-o*dot(t,o)))); rough=q.b; metal=q.a; b=mix(b,vec3(.80,.80,.77),metal*.75);
    } else
    #endif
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
      #ifdef SKIN
      c+=uShine[i]*pw*F0*gleam(n,e,l,max(rough,.2))*max(nl,0.)*.7;
      #endif
    }
    vec3 to=uNova.xyz-p; float gap=length(to); c+=(A+F0*.5)*vec3(1.,.60,.22)*uNova.w*uNova.w*(.2+.8*max(dot(n,to/gap),0.))*1150./((gap+16.)*(gap+16.)); // lit by the blast
    c=sqrt(max(c,0.));
    #ifdef SKIN
    if(uIron>0.){ // invincible: chrome runs from the nose to the tail, and mirrors the sky with a slow drift of colour
      float front=uIron*8.-4.6-p.z, on=smoothstep(0.,.6,front), edge=pow(1.-nv,2.5); vec3 m=around(R,.02); float grey=dot(m,vec3(.3,.5,.2)); m=mix(vec3(grey),m,.55)*vec3(1.04,1.,.93); m=smoothstep(.16,1.12,m*mix(1.,.52,smoothstep(-.3,.8,R.z)))*.98+edge*.24+(.03+.12*edge)*cos(6.2832*(dot(n,vec3(.35,.6,.2))*1.3+uTime*.3+vec3(0.,.33,.67)))+sunCol*(pow(max(dot(R,lamp),0.),40.)*.9+pow(max(dot(R,sun),0.),90.)*1.4); // the sky behind you is the dark one, which is what gives the metal its shape
      c=mix(c,m,on*.95)+vec3(1.,.93,.75)*1.4*exp(-front*front*9.)*step(uIron,.995); }
    #endif
    vec3 hue=b/max(max(b.r,max(b.g,b.b)),.01); float lit=max(g,0.); c=mix(c,b*1.08+.04+hue*hue*hue*1.25*smoothstep(.62,1.,lit)*max(b.r,max(b.g,b.b)),lit); // lamps are brighter than white, but keep their colour
    c=mix(c,vec3(1.15,1.1,1.),vK.z);
    c=mix(c,haze+sunCol*pow(max(dot(-e,sun),0.),24.)*.3,smoothstep(uFog.x,uFog.y,d));
    c=mix(c,vec3(.055,.03,.04)+vec3(1.,.66,.30)*pow(1.-nv,3.)*(.35+max(dot(n,to/gap),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,d)));
    gl_FragColor=vec4(c,d*.01); }`;
/* ice you have to dodge: the same light as on the ring's own pieces, but close enough to see lumps, pits, and cracks that go down into old blue ice */
const ROCK_F = `
  varying vec3 vC,vE,vO,vM,vX,vY,vZ; varying vec4 vK; varying vec2 vT; uniform vec3 rim,lamp; uniform vec2 uFog; uniform vec4 uNova,uMat; uniform sampler2D uMap;
  void main(){
    mat3 vR=mat3(vX,vY,vZ); vec3 o=normalize(vM), n=normalize(vR*o), e=normalize(vE), b=lin(vC), p=cameraPosition-vE, f=cross(dFdx(vE),dFdy(vE)); f*=(dot(f,e)<0.?-1.:1.)*inversesqrt(dot(f,f)+1e-20); float d=vK.x, deep=.55, far=1.-smoothstep(60.,130.,d);
    if(far>0.){ // the surface, laid on from three sides
      vec3 w=abs(o); w=w*w*w; w/=w.x+w.y+w.z; vec4 x=texture2D(uMap,vO.zy*uMat.w), y=texture2D(uMap,vO.xz*uMat.w+.31), z=texture2D(uMap,vO.xy*uMat.w+.63);
      vec3 t=(vec3(0.,x.g-.5,x.r-.5)*w.x+vec3(y.r-.5,0.,y.g-.5)*w.y+vec3(z.r-.5,z.g-.5,0.)*w.z)*uMat.z*far; n=normalize(vR*(o-(t-o*dot(t,o)))); deep=mix(deep,x.a*w.x+y.a*w.y+z.a*w.z,far); }
    n=normalize(n+f*.45); float kl=dot(n,lamp), sl=dot(n,sun), nv=clamp(dot(n,e),0.,1.), to=max(-dot(e,sun),0.), edge=1.-nv, ao=.40+.95*deep;
    b*=mix(vec3(.30,.56,.80),vec3(1.12,1.07,1.),smoothstep(.10,.62,deep));
    vec3 c=uKeyL*max(kl*.86+.14,0.)+uSunL*(max(sl*.9+.1,0.)*1.5+edge*edge*(.12+1.5*to*to*to))+uSkyL*(.50+.38*n.y)+uUpL*mix(.55-.5*n.y,.9-.4*n.y,smoothstep(3.,-.6,vK.w));
    for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,p,pw); c+=uShine[i]*pw*max(dot(n,l)*.75+.25,0.); }
    vec3 at=uNova.xyz-p; float gap=length(at); c+=vec3(1.,.60,.22)*uNova.w*uNova.w*(.2+.8*max(dot(n,at/gap),0.))*1150./((gap+16.)*(gap+16.)); // lit by the blast
    c*=b*ao; c+=mix(b,lin(rim),.35)*uSunL*pow(clamp(dot(-e,normalize(sun+n*.4)),0.,1.),3.)*(.3+.5*deep); // the sun comes through where it's thin
    vec3 r=reflect(-e,n); c+=(uSunL*pow(max(dot(r,sun),0.),22.)*.6+uKeyL*pow(max(dot(r,lamp),0.),14.)*.22)*ao; // wet-looking faces
    c=sqrt(max(c,0.)); c=mix(c,vec3(1.15,1.1,1.),vK.z);
    c=mix(c,haze+sunCol*pow(to,24.)*.3,smoothstep(uFog.x,uFog.y,d));
    c=mix(c,vec3(.055,.03,.04)+vec3(1.,.66,.30)*edge*edge*edge*(.35+max(dot(n,at/gap),0.)),uFlare*(1.-.55*smoothstep(uFog.x,uFog.y*1.1,d)));
    gl_FragColor=vec4(c,d*.01); }`;
/* kinds: 'ICE' and 'PLATE' (painted hull; metal is how badly the paint is worn). A skin is a painted picture laid over the whole thing */
const solid = (kind, { rough = .45, metal = .5, relief = 1.6, tile = .3, skin, coat, defines, ...more } = {}) => shader(SOLID_V, kind === 'ICE' ? ROCK_F : SOLID_F, { uMat: { value: new V4(rough, metal, relief, tile) }, uMap: { value: kind === 'ICE' ? iceTex : plateTex }, uFlash: { value: 0 }, uFog: { value: new THREE.Vector2(110, 345) }, ...(skin && { uSkin: { value: skin }, uCoat: { value: coat }, uIron: { value: 0 } }), ...more }, { vertexColors: true, defines: { ...(skin && { SKIN: 1 }), ...defines } });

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
/* The same drawing is done twice: once in paint, once as the coat it's in, where red is height, green is roughness and blue is bare metal */
const COAT = { [HULL]: 'rgb(128,84,0)', [INK]: 'rgb(124,128,0)', [CREAM]: 'rgb(131,100,0)', [CORAL]: 'rgb(129,92,0)', '#fff': 'rgb(128,96,0)' };
function paintShip(sheet, coat) {
  const c = sheet.getContext('2d'), k = PAINT, zoom = sheet.width / 2048, tone = (f, as) => coat ? as || COAT[f] || f : f, base = (...m) => c.setTransform(m[0] * zoom, 0, 0, m[3] * zoom, m[4] * zoom, m[5] * zoom), both = f => { for (const s of [1, -1]) { c.save(); c.scale(s, 1); f(s); c.restore(); } }; let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const block = (f, x, y, w, h, as) => { c.fillStyle = tone(f, as); c.fillRect(x, y, w, h); }, poly = (f, ...p) => { c.fillStyle = tone(f); c.beginPath(); p.forEach(q => c.lineTo(...q)); c.fill(); };
  const seam = (x0, y0, x1, y1) => { // a panel joint: dark line, light edge, rivets alongside
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * .011, ny = (x1 - x0) / l * .011;
    for (const [col, m, as] of [['rgba(18,28,28,.62)', 0, 'rgb(34,190,0)'], ['rgba(255,250,232,.38)', 1, 'rgb(142,80,70)']]) { c.strokeStyle = tone(col, as); c.lineWidth = .0095; c.beginPath(); c.moveTo(x0 + nx * m, y0 + ny * m); c.lineTo(x1 + nx * m, y1 + ny * m); c.stroke(); }
    c.fillStyle = tone('rgba(18,28,28,.45)', 'rgb(196,96,90)'); for (let d = .03; d < l; d += .055) for (const m of [-2.6, 3.4]) c.fillRect(x0 + (x1 - x0) * d / l + nx * m - .004, y0 + (y1 - y0) * d / l + ny * m - .004, .008, .008);
  };
  const type = (t, x, y, size, col, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = tone(col); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px "Saira Stencil One", Impact, sans-serif`; c.fillText(t, 0, 0); c.restore(); };
  const hazard = (x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); block(CREAM, x, y, w, h); for (let q = x - h; q < x + w; q += .11) poly(INK, [q, y + h], [q + h, y], [q + h + .055, y], [q + .055, y + h]); c.restore(); };
  const roundel = (x, y, q) => { c.fillStyle = tone(INK); c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.save(); c.translate(x, y); c.rotate(-.35); for (const [col, w, a, b] of [[HULL, .28, 1.75, .5], [INK, .16, 1.95, .58]]) { c.strokeStyle = tone(col); c.lineWidth = q * w; c.beginPath(); c.ellipse(0, 0, q * a, q * b, 0, 0, TAU); c.stroke(); } c.restore(); };
  base(1, 0, 0, 1, 0, 0); block('#fff', 0, 0, 2048, 1440); block(HULL, 0, 0, 1835, 1440);

  // from above
  base(k, 0, 0, k, 2.8 * k, 3.7 * k);
  const le = x => -.26 + (x - 1.2) * .85; // the wing's leading edge
  both(s => {
    const band = (f, a, b, x0 = 1.24, x1 = 2.9) => poly(f, [x0, le(x0) + a], [x1, le(x1) + a], [x1, le(x1) + b], [x0, le(x0) + b]);
    band(INK, -.3, .105); band(CREAM, .105, .14); band(CREAM, .47, .5); band(INK, .5, .69); band(CREAM, .69, .72);
    block(CREAM, 2.2, -.6, .05, 3); block(CORAL, 2.25, -.6, .6, 3); hazard(1.27, 1.3, .93, .13);
    for (const a of [.3, .82]) seam(1.27, le(1.27) + a, 2.72, le(2.72) + a); for (const x of [1.5, 1.95]) seam(x, le(x) + .14, x, 1.5); seam(1.27, 1.27, 2.7, 1.32);
    block(CREAM, .5, -.24, .78, .2); block(INK, .5, -.04, .78, .035); for (const y of [1.26, 1.4]) block(INK, .5, y, .78, .075); block('rgba(40,36,34,.55)', .5, 1.66, .78, .6, 'rgb(128,190,0)'); // engine bands and scorched tail
    for (let i = 0; i < 6; i++) block('rgba(18,28,28,.8)', .72, .3 + i * .09, .32, .036, 'rgb(20,220,0)'); for (const y of [.18, .92, 1.16]) seam(.52, y, 1.24, y);
    poly(INK, [.2, -2.55], [1.02, -.5], [.9, -.5], [.2, -2.2]); poly(CREAM, [.2, -2.2], [.9, -.5], [.85, -.5], [.2, -2.07]); // strakes
  });
  type('07', -1.72, .98, .5, INK); roundel(1.73, .96, .155); type('NO STEP', 1.72, 1.225, .06, INK); type('NO STEP', -1.72, 1.225, .06, INK); type('DANGER', .88, -.12, .07, CORAL); type('DANGER', -.88, -.12, .07, CORAL);
  block(INK, -.15, -3.7, .3, 6.4); block(CREAM, -.215, -3.7, .035, 6.4); block(CREAM, .18, -3.7, .035, 6.4); // spine stripe
  block(CORAL, -1, -3.7, 2, .82); block(CREAM, -1, -2.88, 2, .05); block(INK, -1, -2.83, 2, .025);
  for (const y of [-2.5, -2.15, -.35, .15, .62, 1.08, 1.55]) seam(-.5, y, .5, y); both(() => { seam(.3, -2.5, .42, 1.9); type('RESCUE', .335, -.78, .055, CORAL, Math.PI / 2); });

  // from the side: x is height now
  base(k, 0, 0, k, 1290 + .7 * k, 3.7 * k);
  block(INK, -.7, -3.7, .66, 6.4); block(CREAM, -.04, -3.7, .03, 6.4); block(CORAL, -.7, -3.7, 1.2, .82); block(CREAM, -.7, -2.88, 1.2, .05); block(INK, -.7, -2.83, 1.2, .025);
  block(CREAM, -.03, -.24, .6, .2); block(INK, -.03, -.04, .6, .035); for (const y of [1.26, 1.4]) block(INK, -.03, y, .6, .075); block('rgba(40,36,34,.55)', -.2, 1.66, .78, .6, 'rgb(128,190,0)');
  for (const y of [-2.4, -1.7, -1.2, .3, .7, 1.1]) seam(-.25, y, .5, y); hazard(.0, .82, .2, .16);
  block(CREAM, .585, -.2, 1.2, 3); poly(INK, [.6, 1.0], [1.14, 1.42], [1.14, 1.62], [.6, 1.2]); poly(CORAL, [1.1, 0], [1.7, 0], [1.7, 3], [1.1, 3]); block(INK, 1.075, 0, .025, 3); roundel(.8, 1.62, .07); seam(.6, 1.72, 1.1, 1.9); seam(.84, .8, .84, 2);

  // wear: streaks along the airflow, chips, soot by the engines
  base(k, 0, 0, k, 2.8 * k, 3.7 * k);
  for (let i = 0; i < 520; i++) { { const light = r() > .55, q = light ? .12 + r() * .3 : .08 + r() * .2; c.fillStyle = light ? tone(`rgba(255,248,230,${q})`, `rgba(118,60,150,${q * 1.6})`) : tone(`rgba(48,34,18,${q})`, `rgba(126,210,0,${q})`); } c.fillRect(-2.8 + r() * 8, -3.6 + r() * 6, .005 + r() * .012, .03 + r() * .26); }
  for (let i = 0; i < 260; i++) { const x = 1.24 + r() * 1.5; { const q = .4 + r() * .5; c.fillStyle = tone(`rgba(214,222,214,${q})`, `rgba(92,72,255,${q + .1})`); } c.fillRect((r() > .5 ? 1 : -1) * x, le(x) - .02 + r() * r() * .1, .01 + r() * .025, .008 + r() * .02); }
  const soot = c.createLinearGradient(0, 1.2, 0, 2.3); soot.addColorStop(0, tone('rgba(24,22,20,0)', 'rgba(128,240,0,0)')); soot.addColorStop(1, tone('rgba(24,22,20,.6)', 'rgba(128,240,0,.8)')); block(soot, -1.28, 1.2, 2.56, 1.4); base(k, 0, 0, k, 1290 + .7 * k, 3.7 * k); block(soot, -.7, 1.2, 1.27, 1.4);
  base(1, 0, 0, 1, 0, 0); block('#fff', 1836, 0, 212, 1440); // plain white, for parts with their own colour
}
/* the coat's heights become slopes, once, on the graphics chip */
const coatCanvas = document.createElement('canvas'); coatCanvas.width = 1024; coatCanvas.height = 720; const coatRaw = new THREE.CanvasTexture(coatCanvas); coatRaw.flipY = false;
const coat = bake(1024, 720, `uniform sampler2D uRaw; void main(){ vec2 e=vec2(1./1024.,1./720.); vec4 q=texture2D(uRaw,vUv); float a=texture2D(uRaw,vUv+vec2(e.x,0.)).r-texture2D(uRaw,vUv-vec2(e.x,0.)).r, b=texture2D(uRaw,vUv+vec2(0.,e.y)).r-texture2D(uRaw,vUv-vec2(0.,e.y)).r; gl_FragColor=vec4(clamp(vec2(a,b)*.9+.5,0.,1.),q.g,q.b); }`, THREE.ClampToEdgeWrapping, finer, { uRaw: { value: coatRaw } });
const paintAll = () => { paintShip(liveryCanvas); paintShip(coatCanvas, true); livery.needsUpdate = coatRaw.needsUpdate = true; coat.paint(); };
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
  const paint = solid('PLATE', { rough: .34, metal: .7, relief: 1.1, tile: .9, skin: livery, coat }), moving = (parts, x, y, z) => { const m = new THREE.Mesh(fuse(parts).translate(-x, -y, -z), paint); m.position.set(x, y, z); m.frustumCulled = false; ship.add(m); return m; };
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
  paintAll(); document.fonts?.load('40px "Saira Stencil One"').then(paintAll, () => {});

  /* flames: a soft sheath with shock diamonds and a thin hot core */
  const flame = core => shader(`varying vec2 vQ; varying float vN; void main(){ vQ=uv; vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); vN=abs(dot(n,normalize(cameraPosition-w.xyz))); gl_Position=projectionMatrix*course(viewMatrix*w); }`, `
    varying vec2 vQ; varying float vN; uniform float uBoost;
    void main(){ float t=1.-vQ.y, f=.82+.18*sin(uTime*71.+t*17.)*sin(uTime*43.), beat=t*mix(16.,27.,uBoost)-uTime*34., dia=.62+.38*sin(beat);
      float a=pow(clamp(1.-t,0.,1.),${core ? '1.1' : '1.7'})*smoothstep(${core ? '.0,.5' : '.05,.8'},vN)*f*mix(1.,dia,smoothstep(.06,.3,t)*(.35+.65*uBoost));
      vec3 c=${core ? 'mix(vec3(1.,.80,.46),vec3(.86,1.,.98),uBoost)' : 'mix(mix(vec3(1.,.34,.10),vec3(.22,.80,.95),uBoost),vec3(1.,.90,.66),pow(clamp(1.-t,0.,1.),4.)*vN)'};
      gl_FragColor=vec4(c*a*${core ? '(1.45+uBoost*.55)' : '(1.+.35*a)'},a*${core ? '.7' : '.3'}); }`, { uBoost: { value: 0 } }, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide });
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

/* share the corners between faces, so that light runs smoothly over them and each is only worked out once */
function weld(g) {
  const p = g.attributes.position, at = new Map, keep = [], ix = [], out = new THREE.BufferGeometry();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 4e3)},${Math.round(p.getY(i) * 4e3)},${Math.round(p.getZ(i) * 4e3)}`; let j = at.get(k); if (j === undefined) { at.set(k, j = keep.length); keep.push(i); } ix.push(j); }
  for (const [name, a] of Object.entries(g.attributes)) { const s = a.itemSize, v = new Float32Array(keep.length * s); keep.forEach((i, j) => { for (let c = 0; c < s; c++) v[j * s + c] = a.array[i * s + c]; }); out.setAttribute(name, new THREE.BufferAttribute(v, s)); }
  out.setIndex(ix); out.computeVertexNormals(); return out;
}
/* ice: a lumpy ball with a few craters pressed into it and a few flat faces broken off */
function rockGeo(detail, seed, craters, breaks = 0) {
  const v = Array.from({ length: 4096 }, (_, i) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); });
  const at = (x, y, z) => v[((x * 73 ^ y * 179 ^ z * 283) & 4095)];
  const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j), h = smooth(0, 1, z - k); return lerp(lerp(lerp(at(i, j, k), at(i + 1, j, k), f), lerp(at(i, j + 1, k), at(i + 1, j + 1, k), f), g), lerp(lerp(at(i, j, k + 1), at(i + 1, j, k + 1), f), lerp(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), f), g), h); };
  const dir = i => new V3(v[i] - .5, v[i + 1] - .5, v[i + 2] - .5).normalize(), pits = Array.from({ length: craters }, (_, i) => ({ d: dir(i * 3), a: .28 + v[i + 90] * .42, k: .1 + v[i + 120] * .12 })), cuts = Array.from({ length: breaks }, (_, i) => ({ d: dir(200 + i * 3), h: .7 + v[i + 300] * .24 }));
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, d = new V3, col = [];
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = .72 + n3(d.x * 1.4 + 9, d.y * 1.4 + 9, d.z * 1.4 + 9) * .46 + n3(d.x * 3.1 + 20, d.y * 3.1 + 20, d.z * 3.1 + 20) * .2;
    for (const c of pits) { const t = Math.acos(clamp(d.dot(c.d), -1, 1)) / c.a; if (t < 1.25) r += t < 1 ? -c.k * (1 - t * t) : c.k * .35 * (1 - Math.abs(t - 1.12) / .13); }
    for (const c of cuts) { const q = d.dot(c.d); if (q > .1) r = Math.min(r, c.h / q); }
    if (detail > 4) r += (n3(d.x * 7 + 40, d.y * 7 + 40, d.z * 7 + 40) - .5) * .09 + (n3(d.x * 15 + 60, d.y * 15 + 60, d.z * 15 + 60) - .5) * .035;
    p.setXYZ(i, d.x * r, d.y * r, d.z * r); const s = clamp(.66 + (r - .8) * .9, .5, 1); col.push(s, s, s);
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.count * 2), 2));
  return weld(g);
}
const plain = solid('ICE', { rough: .5, relief: 1.5, tile: .2 }), glossy = solid('PLATE', { rough: .38, metal: .8, relief: 1.7, tile: .19 });
const rockHerds = [[8, 1, 3, 4], [8, 5, 2, 9], [12, 9, 7, 6]].map(([d, ...o], i) => new Herd(rockGeo(d, ...o), plain, i < 2 ? 80 : 40)).concat([[2, 1, 3, 4], [2, 5, 2, 9], [3, 9, 7, 6]].map((o, i) => new Herd(rockGeo(...o), plain, i < 2 ? 110 : 60))); // the last three are the same shapes, coarser, for far away
const moonlet = new THREE.Mesh(rockGeo(26, 14, 22), solid('ICE', { rough: .6, relief: 1.7, tile: .06 })); moonlet.frustumCulled = false; moonlet.visible = false; scene.add(moonlet);
moonlet.material.uniforms.uFog.value.set(170, 420);

/* where the ice is, across the rings: the same sum as in the ring shader */
const ringlet = x => { x += U.uRing.value; return smooth(.26, .72, profileTex.at(x * .00115) * .46 + profileTex.at(x * .0083) * .40 + .09); };
/* a table that turns even chances into places across the rings: many in the bright bands, few in the gaps */
const tables = [];
function places(half, even) {
  const place = new Uint16Array(256), map = new THREE.DataTexture(place, 256, 1, THREE.RedFormat, THREE.HalfFloatType), n = 512; map.minFilter = map.magFilter = THREE.LinearFilter;
  const fill = () => { const sum = [0]; for (let k = 0; k < n; k++) sum.push(sum[k] + (even ? 1 : .015 + ringlet((k / n * 2 - 1) * half))); for (let j = 0, k = 0; j < 256; j++) { const want = j / 255 * sum[n]; while (k < n - 1 && sum[k + 1] < want) k++; place[j] = THREE.DataUtils.toHalfFloat(((k + (want - sum[k]) / (sum[k + 1] - sum[k])) / n * 2 - 1) * half); } map.needsUpdate = true; };
  fill(); if (!even) tables.push(fill); return map;
}
/* which stretch of the rings to fly over: bands of different thickness below you, and a wide gap on one side only, or it looks like a road */
function newRings() {
  let best = -9, at = 0; for (let i = 0; i < 120; i++) {
    U.uRing.value = rand(0, 1700); let under = 0, uneven = 0, last = 0; const gap = [0, 0];
    for (let x = -9; x <= 9; x += .5) { const r = ringlet(x); if (Math.abs(x) <= 4) under += r / 17; if (x > -9) uneven += Math.abs(r - last); last = r; }
    for (const k of [0, 1]) for (let x = 3, run = 0; x < 9 + view.w; x += .4) { run = ringlet(k ? x : -x) < .12 ? run + .4 : 0; gap[k] = Math.max(gap[k], run); }
    const score = Math.min(under, .7) + Math.min(uneven, 6) * .1 + Math.min(Math.max(...gap), 5) * .2 - Math.min(Math.min(...gap), 3) * .3; if (score > best) { best = score; at = U.uRing.value; } }
  U.uRing.value = at; tables.forEach(f => f());
}

/* the ice you can tell apart, from boulders to stones. Procedural instancing: nothing about them is stored. Every piece works out
   from its own number, and from how far you have flown, where it floats, how big it is and how it tumbles. All it's ever told is
   which row is nearest and how far that has slid. steps: how finely they're drawn, and up to what distance */
const PIECE = [`
  attribute float aGlow; varying vec3 vN,vE,vC,vL; varying vec4 vK; // vK: distance, how much light gets down to it, sunlight or shadow
  /* uGrid: pieces to a row, first row. uCell: how far apart the rows are, end of the field, how high it reaches if it's adrift. uSize: smallest and
     largest, how thick the layer is, which field. uLane: the way through that is kept clear, and the biggest that may lie in it. uPlace: turns even chances into places */
  uniform int uRow; uniform float uSlip; uniform ivec2 uGrid; uniform vec4 uCell,uSize; uniform vec2 uLane; uniform sampler2D uPlace; uniform vec3 iceA,iceB,iceC;
  ${SCATTER}
  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    int c=gl_InstanceID%uGrid.x, r=gl_InstanceID/uGrid.x+uGrid.y; uint h=mash(uint(uRow+r)*2654435761u^mash(uint(c)*1597334677u+uint(uSize.w)));
    float x=textureLod(uPlace,vec2((float(c)+draw(h))/float(uGrid.x),.5),0.).r, z=uSlip-(float(r)+draw(h))*uCell.x, big=draw(h), y, size=mix(uSize.x,uSize.y,big*big*big*big)*smoothstep(uCell.y,uCell.y*.8,-z), sit=draw(h);
    if(uCell.z>0.){ x+=sign(x)*uLane.x; y=FLOOR+3.+sit*sit*uCell.z; } // adrift, well off to the sides
    else { float open_=smoothstep(uLane.x,uLane.x+9.,abs(x)); if(draw(h)>.45+.55*open_) return; size=mix(min(size,uLane.y),size,open_); y=FLOOR+(sit+draw(h)-1.)*uSize.z*mix(.55,1.,open_)-.2; }
    vec4 at=course(viewMatrix*vec4(x,y,z,1.)), p=projectionMatrix*at; if(size<.01||abs(p.x)>p.w+size*4.+2.) return; // nothing to see
    float warm=draw(h), a=draw(h), b=draw(h)*6.2832, t=draw(h)*6.2832; vec3 tone=mix(mix(iceB,iceA,smoothstep(0.,.45,warm)),iceC,smoothstep(.72,1.,warm)*.7); vec4 q=vec4(sqrt(1.-a)*vec2(sin(b),cos(b)),sqrt(a)*vec2(sin(t),cos(t)));
    { float w=(draw(h)-.5)*uTime*.5; q=q*cos(w)+vec4(q.w,q.z,-q.y,-q.x)*sin(w); } // tumbling
    vec3 k=vec3(.70+.60*draw(h),.55+.5*draw(h),.70+.60*draw(h))*size, d=q.xyz+q.xyz, xx=q.x*d, yy=q.y*d, w=q.w*d; float zz=q.z*d.z;
    mat3 m=mat3(vec3(1.-yy.y-zz,xx.y+w.z,xx.z-w.y),vec3(xx.y-w.z,1.-xx.x-zz,yy.z+w.x),vec3(xx.z+w.y,yy.z-w.x,1.-xx.x-yy.y));
    vec3 o=m*(position*k)+vec3(x,y,z); vN=m*(normal/k)*min(k.x,min(k.y,k.z)); vE=cameraPosition-o; vC=tone*tone*(color.r*.5+.5); vec4 v=course(viewMatrix*vec4(o,1.)); vK=vec4(-v.z,1.-.5*smoothstep(.6,-3.,o.y-FLOOR),daylight(vec3(x,y,z)),aGlow);
    vL=vec3(0.); vec3 n=normalize(vN); for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,o,pw); vL+=uShine[i]*pw*max(dot(n,l)*.75+.25,0.); }
    gl_Position=projectionMatrix*v; }`.replaceAll('FLOOR', `(${FLOOR}.)`), `
  varying vec3 vN,vE,vC,vL; varying vec4 vK; uniform vec3 lamp;
  void main(){
    vec3 e=normalize(vE), f=cross(dFdx(vE),dFdy(vE)); f*=(dot(f,e)<0.?-1.:1.)*inversesqrt(dot(f,f)+1e-20); vec3 n=normalize(normalize(vN)+f*1.3); // broken faces, each catching the light in its own way
    float kl=dot(n,lamp), sl=dot(n,sun), nv=clamp(dot(n,e),0.,1.), to=max(-dot(e,sun),0.), rim=1.-nv, day=clamp(vK.z,0.,1.);
    vec3 c=uKeyL*max(kl*.85+.15,0.)*(.35+.65*day)+uSunL*day*(max(sl*.9+.1,0.)*1.5+rim*rim*(.12+1.5*to*to*to))+uSkyL*(.45+.35*n.y)+uUpL*(.6-.5*n.y)*(.2+.8*day)+max(vL,0.); // the sun shines through the thin edges
    c=c*vC*vK.y+uSunL*day*pow(max(dot(reflect(-e,n),sun),0.),20.)*.55; c=mix(sqrt(max(c,0.)),haze+sunCol*pow(to,24.)*.3,smoothstep(130.,400.,vK.x)); // at the very edge of a face, values can overshoot below zero
    float g=dot(e,n); c=mix(c,vec3(.055,.03,.04)+vec3(1.,.66,.30)*pow(rim,3.)*.5,uFlare*(1.-.55*smoothstep(130.,440.,vK.x))); gl_FragColor=vec4(c,vK.x*.01); }`];
const fields = [
  { seed: 31, breaks: 9, steps: [[3, 40], [2, 90], [1, 200], [0, 999]], gap: 10, each: 11, far: 370, half: 150, size: [.75, 4.2], thick: 2.6 },
  { seed: 47, breaks: 8, steps: [[2, 14], [1, 62], [0, 999]], gap: 3.4, each: 14, far: 200, half: 80, size: [.24, 1.15], thick: 2.4 },
  { seed: 61, breaks: 7, steps: [[3, 40], [1, 190], [0, 999]], gap: 13, each: 5, far: 390, half: 110, size: [.35, 3.2], thick: 0, high: 34 }
].map((f, i) => {
  const rows = Math.ceil((f.far + 20) / f.gap), same = { uRow: { value: 0 }, uSlip: { value: 0 }, uCell: { value: new V4(f.gap, f.far, f.high || 0, 0) }, uSize: { value: new V4(...f.size, f.thick, i * 97 + 13) }, uLane: { value: new THREE.Vector2(14, 1.15) }, uPlace: { value: places(f.half, f.high) } };
  const batch = (detail, from, to) => {
    const src = rockGeo(detail, f.seed, 1, f.breaks), g = new THREE.InstancedBufferGeometry(); g.setIndex(src.index); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, src.attributes[k]);
    const m = new THREE.Mesh(g, shader(...PIECE, { ...same, uGrid: { value: new THREE.Vector2(f.each, from) } }, { vertexColors: true })); m.frustumCulled = false; scene.add(m); return { m, g, from, to };
  };
  let from = 0; const batches = f.steps.map(([detail, upTo]) => { const to = Math.min(rows, Math.ceil((upTo + 16) / f.gap)), b = batch(detail, from, to); from = to; return b; });
  return { batches, slide(travel, share) {
    same.uRow.value = Math.floor((travel - 14) / f.gap); same.uSlip.value = travel - same.uRow.value * f.gap; same.uLane.value.x = view.w + (f.high ? 12 : 3);
    for (const b of batches) { const n = Math.max(0, Math.min(b.to, Math.ceil(rows * share)) - b.from); b.g.instanceCount = n * f.each; b.m.visible = n > 0; }
  } };
});

/* and the dust between them: thousands of chips too small to need a shape. Each is a lit ball that smears along the flight as you race past. Some are flat and flash like glitter when they turn */
const swarm = (() => {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 3, 0, 3, 2]);
  const GAP = .8, EACH = 64, FAR = 118, rows = Math.ceil((FAR + 16) / GAP), u = { uRow: { value: 0 }, uSlip: { value: 0 }, uGrid: { value: new THREE.Vector2(EACH, rows) }, uCell: { value: new THREE.Vector2(GAP, FAR) }, uPlace: { value: places(58) } };
  const m = new THREE.Mesh(g, shader(`
    uniform int uRow; uniform float uSlip,uPx,uBlur; uniform ivec2 uGrid; uniform vec2 uCell,uRes; uniform sampler2D uPlace; uniform vec3 iceA,iceB,iceC,lamp; varying vec3 vQ,vLit,vDim; varying vec4 vC; // vLit, vDim: its colour on the bright side and on the dark side. vC: which way the light comes from, on the card, and how much of it covers the picture
    ${SCATTER}
    void main(){
      gl_Position=vec4(2.,2.,2.,1.);
      int c=gl_InstanceID%uGrid.x, r=gl_InstanceID/uGrid.x; uint h=mash(uint(uRow+r)*2654435761u^mash(uint(c)*1597334677u+977u));
      float x=textureLod(uPlace,vec2((float(c)+draw(h))/float(uGrid.x),.5),0.).r, z=uSlip-(float(r)+draw(h))*uCell.x, big=draw(h), y=float(${FLOOR})+(draw(h)+draw(h)-1.)*1.7+.1, size=mix(.028,.15,big*big*big), tone=draw(h), turn=draw(h);
      vec4 a=course(viewMatrix*vec4(x,y,z-uBlur*.2,1.)), b=course(viewMatrix*vec4(x,y,z+uBlur*.2,1.)); a.z=min(a.z,-.7); b.z=min(b.z,-.7); vec4 A=projectionMatrix*a, B=projectionMatrix*b, P=position.y>0.?A:B;
      if(abs(A.x)>A.w*1.15&&abs(B.x)>B.w*1.15) return;
      float day=daylight(vec3(x,y,z)), flash=tone>.62?pow(max(1.-abs(fract(uTime*(.22+turn*.5)+turn*9.)-.5)*9.,0.),2.)*day:0.;
      vec2 d=(A.xy/A.w-B.xy/B.w)*uRes*.5; float l=length(d), wide=size*uPx/A.w*(1.+flash*.5), px=max(wide,.85+flash*.7), run=l*.5/px; d=l>.01?d/l:vec2(0.,1.); vQ=vec3(position.x,position.y*(1.+run),run);
      P.xy+=(vec2(-d.y,d.x)*position.x+d*position.y)*px/uRes*2.*P.w; gl_Position=P;
      vec3 ice=mix(mix(iceB,iceA,smoothstep(0.,.5,tone)),iceC,smoothstep(.7,1.,tone)*.7), s=(viewMatrix*vec4(mix(lamp,sun,.35*day),0.)).xyz; ice*=ice; s=normalize(s);
      vec3 lit=ice*(uKeyL*(.4+.7*day)+uSunL*day*.9+uSkyL*.4+uUpL*.3)+uSunL*flash*7., dim=ice*(uSkyL*.45+uUpL*(.15+.4*day))+uSunL*flash*2.; float far=smoothstep(110.,345.,-a.z); vLit=mix(sqrt(lit),haze,far); vDim=mix(sqrt(dim),haze,far);
      vC=vec4(dot(s.xy,vec2(-d.y,d.x)),dot(s.xy,d),max(s.z,0.),smoothstep(uCell.y,uCell.y*.6,-z)*smoothstep(13.,6.,z)*min(1.,wide/px)); }`, `
    varying vec3 vQ,vLit,vDim; varying vec4 vC;
    void main(){ // true motion blur: how much of the time the shutter is open is a passing ball in front of this spot?
      float e=vQ.y-clamp(vQ.y,-vQ.z,vQ.z), q=vQ.x*vQ.x+e*e; if(q>=1.) discard; float h=sqrt(1.-min(vQ.x*vQ.x,1.)), run=vQ.z+.02, z=sqrt(1.-q), a=smoothstep(0.,.45,z)*clamp((min(vQ.y+h,run)-max(vQ.y-h,-run))/(2.*run),0.,1.)*vC.w;
      vec3 c=mix(vDim,vLit,smoothstep(-.15,.75,vQ.x*vC.x+e*vC.y+z*vC.z)); gl_FragColor=vec4(c*a,a); }`, u, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  return { m, slide(travel, share) { u.uRow.value = Math.floor((travel - 13) / GAP); u.uSlip.value = travel - u.uRow.value * GAP; g.instanceCount = Math.ceil(rows * Math.min(1, share * 1.15)) * Math.round(EACH * Math.min(1, share)); u.uGrid.value.x = Math.max(1, Math.round(EACH * Math.min(1, share))); m.visible = share > 0; } };
})();

/* gates: striped hoops with four lamps. The two stripe colours follow the palette */
const GATE_R = 3.7;
const gateHerds = [0, 1].map(k => new Herd(fuse([...Array(8)].map((_, i) => [new THREE.TorusGeometry(GATE_R, .3, 12, 7, TAU / 16).rotateZ((i * 2 + k) * TAU / 16), '#fff', .1, 0, .4]).concat(k ? [] : [0, 1, 2, 3].map(i => [new THREE.OctahedronGeometry(.34).translate(0, GATE_R + .5, 0).rotateZ(i * TAU / 4 + TAU / 32), '#fff', 1]))), glossy, 26));
/* the jump gate at the end of each sector, with the next sector's sky showing through */
const jump = new THREE.Group();
{
  const parts = []; for (let i = 0; i < 28; i++) parts.push([new THREE.TorusGeometry(13, .95, 6, 3, TAU / 28).rotateZ(i * TAU / 28), i % 2 ? INK : HULL]);
  for (let i = 0; i < 6; i++) parts.push([box(2.4, 3, 2.6, 0, 14.4, 0).rotateZ(i * TAU / 6), i % 2 ? CREAM : CORAL], [box(.9, .5, .3, 0, 14.6, 1.4).rotateZ(i * TAU / 6), '#fff1cf', 1]);
  parts.push([new THREE.TorusGeometry(12, .14, 5, 60), '#fff1cf', 1]);
  const m = new THREE.Mesh(fuse(parts), solid('PLATE', { rough: .36, metal: .8, relief: 1.3, tile: .12 })); m.frustumCulled = false; jump.add(m);
  jump.film = shader(`varying vec2 vQ; varying float vD; void main(){ vQ=position.xy/12.; vec4 v=course(viewMatrix*modelMatrix*vec4(position,1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    varying vec2 vQ; varying float vD; uniform vec3 uA,uB;
    void main(){ float r=length(vQ), an=atan(vQ.y,vQ.x), w=sin(an*3.+r*9.-uTime*3.)*.5+.5, q=sin(an*7.-r*15.-uTime*5.)*.5+.5;
      vec3 c=mix(uB,uA,smoothstep(.1,.95,r+.2*w)); c+=uB*pow(1.-r,2.)*.6+vec3(1.,.96,.86)*pow(q,9.)*.22*r;
      float a=.86*smoothstep(1.,.96,r); c*=1.12+.5*pow(max(1.-r,0.),2.); c=mix(c,haze,smoothstep(150.,380.,vD)*.8);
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
const dropHerds = {}; for (const [k, [parts]] of Object.entries(pickups)) dropHerds[k] = new Herd(fuse(parts), k === 'iron' ? solid('PLATE', { rough: .3, skin: livery, coat }) : glossy, 8);
dropHerds.iron.m.material.uniforms.uIron.value = 1;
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
  const m = new THREE.Mesh(fuse(p), solid('PLATE', { rough: .5, metal: 1, relief: 1.7, tile: .06 })); m.material.uniforms.uFog.value.set(150, 400); m.frustumCulled = false; m.visible = false; scene.add(m); return m;
})();

/* debris: shards that spin away */
const shardHerd = new Herd(fuse([[new THREE.TetrahedronGeometry(1).scale(1, .55, .8), '#fff']]), plain, 160);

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
    float core=smoothstep(.45,.8,b)*vK; gl_FragColor=vec4(mix(vC.rgb*1.12,mix(vC.rgb,vec3(1.,.98,.9),.62)*1.85,core)*a,a*.75); }`);
const glows = new Quads(420, { iPos: 3, iSize: 2, iCol: 4 }, `
  attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iCol; varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ vQ=position.xy; vC=iCol; vK=iSize.y; vec4 v=course(viewMatrix*vec4(iPos,1.)); vC.a*=smoothstep(1.5,9.,-v.z); v.xy+=position.xy*iSize.x; gl_Position=projectionMatrix*v; }`, `
  varying vec4 vC; varying vec2 vQ; varying float vK;
  void main(){ float r=length(vQ), a; vec2 q=abs(vQ); float m=max(q.x,q.y), w=fwidth(m)*1.4+.04;
    if(vK<.5) a=pow(max(1.-r,0.),2.3); else if(vK<1.5){ if(vK>1.2) a=smoothstep(1.,.94,r)*smoothstep(.60,.93,r); else { a=smoothstep(.72,.965,r); a=a*a*a*smoothstep(1.,.97,r)*.9; } } // a thin hoop of light, or at 1.3 a thick one for things to be afraid of
     else if(vK>2.5) a=smoothstep(w,w*.4,abs(m-.84))*step(.44,min(q.x,q.y))+smoothstep(.12,.05,q.x+q.y); else a=pow(max(1.-r,0.),3.)*.8+max(0.,1.-abs(vQ.x)*16.)*pow(max(1.-abs(vQ.y),0.),2.)+max(0.,1.-abs(vQ.y)*16.)*pow(max(1.-abs(vQ.x),0.),2.);
    a=min(a,1.)*vC.a; float core=vK<.5?smoothstep(.74,1.,1.-r)*.9:0.; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.98,.92)*1.5,core)*a*(vK<2.5?1.12:1.),a*(vK<.5?.4:.8)); }`, { order: 6 });
/* a dark red shadow right behind everything fired at you, so that it stands out against bright ice and bright skies as well */
const shades = new Quads(100, { iPos: 4 }, `
  attribute vec4 iPos; varying vec3 vQ; void main(){ vec4 v=course(viewMatrix*vec4(iPos.xyz,1.)); vQ=vec3(position.xy,smoothstep(1.5,9.,-v.z)*mix(.30,.78,smoothstep(28.,80.,-v.z))); v.xy+=position.xy*iPos.w; gl_Position=projectionMatrix*v; }`, `
  varying vec3 vQ; void main(){ float r=dot(vQ.xy,vQ.xy), a=exp(-r*2.4)*smoothstep(1.,.4,r)*vQ.z; gl_FragColor=vec4(vec3(.20,.006,.02)*a,a); }`, { order: 3.5 });
/* beams: your lances and the enemy's. They follow the bend, shimmer along their length and burn white in the middle. Where several cross they don't add up, or five of them would white out your own ship */
const beams = new Quads(34, { iFrom: 3, iTo: 3, iCol: 4, iFat: 2 }, `
  attribute vec3 iFrom,iTo; attribute vec4 iCol; attribute vec2 iFat; uniform vec2 uRes; uniform float uPx; varying vec4 vC; varying vec3 vQ;
  vec4 spot(float t){ vec4 v=course(viewMatrix*vec4(mix(iFrom,iTo,t*t),1.)); v.z=min(v.z,-.7); return projectionMatrix*v; }
  void main(){ float t=position.y*.5+.5; vec4 P=spot(t), a=spot(max(t-.03,0.)), b=spot(min(t+.03,1.)); vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; float l=length(d); d=l>.001?d/l:vec2(0.,1.);
    P.xy+=vec2(-d.y,d.x)*position.x*max(iFat.x*uPx/P.w,1.4)/uRes*2.*P.w; vC=iCol; vQ=vec3(position.x,mix(iFrom,iTo,t*t).z,iFat.y); gl_Position=P; }`, `
  varying vec4 vC; varying vec3 vQ;
  void main(){ float x=abs(vQ.x), w=.5+.5*sin(vQ.y*1.3+uTime*70.*vQ.z)*sin(vQ.y*.47+uTime*43.*vQ.z), core=smoothstep(.30,.08,x), halo=pow(max(1.-x,0.),2.4)*(.55+.45*w), a=min(1.,core+halo*.72)*vC.a; gl_FragColor=vec4(mix(vC.rgb*1.08,mix(vC.rgb,vec3(1.,1.,.96),.66)*1.5,core)*a,a*.88); }`, { order: 5, rows: 28 });
const dust = (() => {
  const n = 1000, q = new Quads(n, { iSeed: 4 }, RIBBON + `
    attribute vec4 iSeed; uniform float uTravel,uStretch; varying float vA,vSun; varying vec2 vQ;
    void main(){ vQ=position.xy; float L=230., z=mod(iSeed.z*L+uTravel,L)-L+14.; vec3 p=vec3(iSeed.x,iSeed.y,z);
      gl_Position=ribbon(p,p-vec3(0.,0.,uStretch),iSeed.w,.55); vA=smoothstep(-L+14.,-L+80.,z)*smoothstep(13.,2.,z)*(.12+.88*smoothstep(8.,34.,length(p-cameraPosition))); vSun=dot(normalize(p-cameraPosition),sun); }`, `
    uniform vec3 ringA; varying float vA,vSun; varying vec2 vQ;
    void main(){ float b=1.-abs(vQ.x), a=b*smoothstep(1.,.5,abs(vQ.y))*vA*.6; gl_FragColor=vec4(mix(ringA,vec3(1.),.45)*a*(1.+1.6*pow(max(vSun,0.),6.))*.62,a*.42); }`, { order: 3 });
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
      varying vec3 vK,vCol; void main(){ float a=1.-vK.x*vK.x; a*=a*vK.z; gl_FragColor=vec4(vCol*a*(1.+smoothstep(.8,1.3,vCol.r)*.5),a*.86); }`, {}, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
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
