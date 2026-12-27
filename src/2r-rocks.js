/* ==========================================================================
   ROCKS
   Four shapes of rock, each a map of how far the surface stands from the middle,
   wrapped round a ball. The maps are drawn once, on the graphics chip, and then
   push the corners of a plain ball into shape. A second map, worked out from the
   first, tells the light how every spot leans, so that even a rock of twenty
   triangles shows its craters. Obstacles, the ice of the rings and the great
   boulders you fly past are all these four, turned and stretched.
   ========================================================================== */
const TILE = 512, WRAP = `
  /* a ball unfolded onto a square, and back. Past its edges the square carries on as if it were folded over, so the seams don't show */
  vec3 ballAt(vec2 p){ if(abs(p.x)>1.) p=vec2(sign(p.x)*(2.-abs(p.x)),-p.y); if(abs(p.y)>1.) p=vec2(-p.x,sign(p.y)*(2.-abs(p.y))); vec3 d=vec3(p,1.-abs(p.x)-abs(p.y)); if(d.z<0.) d.xy=(1.-abs(d.yx))*vec2(d.x<0.?-1.:1.,d.y<0.?-1.:1.); return normalize(d); }
  vec2 squareAt(vec3 d, float kind){ d/=abs(d.x)+abs(d.y)+abs(d.z); vec2 p=d.z<0.?(1.-abs(d.yx))*vec2(d.x<0.?-1.:1.,d.y<0.?-1.:1.):d.xy; return (vec2(mod(kind,2.),floor(kind*.5+.01))+.5+p*.484375)*.5; } // the four maps lie two by two, each with a margin of eight dots
`, near4 = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
/* how far out the surface is, in red and green: 0 to 2 */
const rockHigh = bake(TILE * 2, TILE * 2, WRAP + `
  float some(float a, float b){ return h3(vec3(a*7.13+.5,b*3.71+2.3,a*1.7+b*9.1)); }
  vec3 way(float a, float b){ float z=some(a,b)*2.-1., t=some(a+.37,b+5.)*6.2832; return vec3(sqrt(1.-z*z)*vec2(cos(t),sin(t)),z); }
  float rough(vec3 p, int n){ float a=.5,s=0.,w=0.; for(int i=0;i<6;i++){ if(i>=n) break; s+=a*n3(p); w+=a; p=p*2.07+vec3(17.1,3.7,9.2); a*=.52; } return s/w; }
  void main(){
    vec2 cell=floor(vUv*2.); float k=cell.x+cell.y*2.; vec3 d=ballAt((fract(vUv*2.)-.5)/.484375), s=vec3(k*17.3+3.,k*5.1+9.,k*11.7+1.), w=d+(vec3(n3(d*1.7+s),n3(d*1.7+s+9.),n3(d*1.7+s+23.))-.5)*.45;
    float r=.66+n3(w*1.25+s+30.)*.56+n3(w*2.6+s+40.)*.24, fresh=0., dent=0.;
    int cuts=k<.5?12:k<1.5?3:k<2.5?9:2, pits=k<.5?4:k<1.5?15:k<2.5?5:30; // splinter, potato, crag, moon
    for(int i=0;i<12;i++){ if(i>=cuts) break; float q=dot(d,way(float(i)+1.,k+.1)); if(q>.12){ float b=mix(.70,1.,some(float(i)+20.,k))/q+(rough(d*4.+float(i)*3.,3)-.5)*.05, h=clamp(.5+.5*(b-r)/.05,0.,1.); r=mix(b,r,h)-.05*h*(1.-h); fresh=mix(1.,fresh,h); } } // flat faces where pieces broke off
    for(int i=0;i<30;i++){ if(i>=pits) break; float a=mix(.66,.075,pow(float(i)/float(pits),.55))*(.75+.5*some(float(i)+80.,k)), t=acos(clamp(dot(d,way(float(i)+50.,k+.3)),-1.,1.))/a+(n3(d*5.+s)-.5)*.16; if(t<1.8){ float in_=1.-smoothstep(.72,1.,t); r=mix(r,r-a*.05,in_*.5)+a*((t<1.?(t*t*t-1.)*.24:0.)+.075*exp(-(t-1.)*(t-1.)*26.)); dent=max(dent,in_); } } // craters, biggest first
    float ridge=1.-abs(rough(w*2.1+s,5)*2.-1.), calm=1.-.55*fresh; r+=(ridge*ridge-.62)*(k>1.5&&k<2.5?.20:.07)*calm+(rough(d*5.5+s,4)-.5)*.095*calm*(1.-.4*dent)+(rough(d*16.+s,2)-.5)*.030;
    r*=k<.5?1.036:k<1.5?.917:k<2.5?.971:.934; // all four are .95 across on average, which is what you bump into
    float h=clamp(r*.5,0.,.99999)*255.; gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.); }`, THREE.ClampToEdgeWrapping, near4);
/* which way each spot faces, and in the fourth channel how open it lies: low in cracks and craters */
const rockMap = bake(TILE * 2, TILE * 2, WRAP + `
  uniform sampler2D uHigh; vec2 mid_; float high(vec2 at){ vec2 q=texture2D(uHigh,clamp(at,mid_-.2495,mid_+.2495)).rg; return (q.r*255.+q.g)/127.5; } vec3 spot(vec2 at){ return ballAt((at-mid_)*2./.484375)*high(at); }
  void main(){ mid_=(floor(vUv*2.)+.5)*.5; vec2 e=vec2(1./1024.,0.); vec3 d=ballAt((vUv-mid_)*2./.484375), n=normalize(cross(spot(vUv+e.xy)-spot(vUv-e.xy),spot(vUv+e.yx)-spot(vUv-e.yx))); if(dot(n,d)<0.) n=-n;
    float h=high(vUv), shut=0.; for(int i=0;i<24;i++){ float a=float(i)*2.4, l=1.5+float(i)*float(i)*.11; shut+=clamp((high(vUv+vec2(cos(a),sin(a))*l/1024.)-h)/(l*.0069)-.06,0.,1.2); } gl_FragColor=vec4(n*.5+.5,clamp(1.08-shut/24.*1.9,0.,1.)); }`, THREE.ClampToEdgeWrapping, { ...finer, anisotropy: 1 }, { uHigh: { value: rockHigh } });
const ROCKY = WRAP + `
  uniform sampler2D uHigh,uRocks; float tall(vec3 d, float kind){ vec2 q=textureLod(uHigh,squareAt(d,kind),0.).rg; return (q.r*255.+q.g)/127.5; }`, LEAN = `
  /* the map at that spot, as sharp as it's worth: worked out from the ball itself, because the square jumps at its seams */
  vec4 leanAt(vec3 way, float kind){ vec3 a=dFdx(way), b=dFdy(way); return textureLod(uRocks,squareAt(normalize(way),kind),clamp(.5*log2(max(dot(a,a),dot(b,b))*20000.+1e-9)-.15,0.,6.)); }`;
/* a ball of triangles whose corners are shared: 8 of them for a stone that's a few dots wide, thousands for one that's about to hit you */
const pebble = detail => {
  const p = (detail < 0 ? new THREE.OctahedronGeometry(1) : new THREE.IcosahedronGeometry(1, detail)).attributes.position.array, at = new Map, P = [], I = [], g = new THREE.BufferGeometry; for (let i = 0; i < p.length; i += 3) { const k = (Math.round(p[i] * 4e3) * 8192 + Math.round(p[i + 1] * 4e3)) * 8192 + Math.round(p[i + 2] * 4e3); let j = at.get(k); if (j === undefined) { at.set(k, j = P.length / 3); P.push(p[i], p[i + 1], p[i + 2]); } I.push(j); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
};

/* the ones you have to dodge. iFlash holds two things: which of the four shapes it is, times 4, and how white it is from being hit */
const STONE_V = `
  ${ROCKY} uniform float uFlash,uKind; varying vec3 vC,vE,vO,vX,vY,vZ,vD; varying vec4 vK; flat varying float vKind;
  #ifdef USE_INSTANCING
  attribute float iFlash;
  #endif
  void main(){
    mat4 m=modelMatrix; vC=vec3(1.); float f=uFlash; vKind=uKind;
    #ifdef USE_INSTANCING
    m=modelMatrix*instanceMatrix; vKind=floor(iFlash*.25+.01); f=iFlash-vKind*4.;
    #endif
    #ifdef USE_INSTANCING_COLOR
    vC=instanceColor;
    #endif
    float sc=max(length(m[0].xyz),1e-5); vX=m[0].xyz/sc; vY=m[1].xyz/sc; vZ=m[2].xyz/sc; vD=position; vec3 p=normalize(position); p*=tall(p,vKind); vO=p*sc;
    vec4 w=m*vec4(p,1.); vE=cameraPosition-w.xyz; vec4 v=course(viewMatrix*w); vK=vec4(-v.z,0.,f,w.y-(${FLOOR}.)); gl_Position=projectionMatrix*v; }`;
const stone = more => shader(STONE_V, `#define MAPPED\n${ROCKY}${LEAN}` + ROCK_F, { uHigh: { value: rockHigh }, uRocks: { value: rockMap }, uKind: { value: 0 }, uMat: { value: new V4(.5, .5, 1.1, .2) }, uMap: { value: iceTex }, uFlash: { value: 0 }, uFog: { value: new THREE.Vector2(110, 345) }, ...more }), rubble = stone();
const rockHerds = [[15, 44], [6, 120], [2, 200]].map(([d, most]) => new Herd(pebble(d), rubble, most)); // close by, further off, far away
const moonlet = new THREE.Mesh(pebble(26), stone({ uKind: { value: 3 }, uMat: { value: new V4(.6, .5, 1.5, .06) }, uFog: { value: new THREE.Vector2(170, 420) } })); moonlet.frustumCulled = false; moonlet.visible = false; scene.add(moonlet);

/* where the ice is, across the rings: the same sum as in the ring shader */
const ringlet = x => { x += U.uRing.value; return smooth(.26, .72, profileTex.at(x * .00115) * .46 + profileTex.at(x * .0083) * .40 + .09); };
/* a table that turns even chances into places across the rings: many in the bright bands, few in the gaps */
const tables = [];
function places(half, even) {
  const place = new Uint16Array(256), map = new THREE.DataTexture(place, 256, 1, THREE.RedFormat, THREE.HalfFloatType), n = 512, sum = []; map.minFilter = map.magFilter = THREE.LinearFilter; map.before = x => { const u = clamp(x / half * .5 + .5, 0, 1) * n, k = Math.min(n - 1, Math.floor(u)); return lerp(sum[k], sum[k + 1], u - k) / sum[n]; }; // the other way round: what share of them lies to the left of x
  const fill = () => { sum.length = 0; sum.push(0); for (let k = 0; k < n; k++) sum.push(sum[k] + (even ? 1 : .015 + ringlet((k / n * 2 - 1) * half))); for (let j = 0, k = 0; j < 256; j++) { const want = j / 255 * sum[n]; while (k < n - 1 && sum[k + 1] < want) k++; place[j] = THREE.DataUtils.toHalfFloat(((k + (want - sum[k]) / (sum[k + 1] - sum[k])) / n * 2 - 1) * half); } map.needsUpdate = true; };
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

/* the ice you can tell apart, from boulders to stones: thousands of them in six draws. Three kinds: boulders in the layer, stones in the layer, and rocks adrift above it, off to the sides.
   gap: how far apart the rows are, each: how many to a row, far: end of the field, half: how far it reaches to either side, size: smallest and largest, thick: how thick the layer is, high: how high it reaches if it's adrift */
const KINDS = [
  { gap: 8, each: 26, far: 380, half: 150, size: [.7, 4.6], thick: 2.8 },
  { gap: 2.5, each: 48, far: 230, half: 80, size: [.17, 1.2], thick: 2.6 },
  { gap: 8, each: 9, far: 390, half: 110, size: [.35, 3.4], thick: 0, high: 34 }
];
/* Nothing about a piece is stored. It works out from its own number, and from how far you have flown, where it floats, how big it is, which of the four shapes and how it tumbles.
   iCell is that number: which kind, which row, which one along the row. uRow, uSlip: which row is nearest, and how far that has slid. uSpread turns even chances into places across the rings. uLane: the way through that is kept clear */
const PIECE = [`
  ${ROCKY} attribute uint iCell; varying vec3 vD,vE,vL; varying vec4 vK; flat varying vec3 vC,vS; flat varying vec4 vQ; flat varying vec2 vKind; // vK: distance, how much light gets down to it, sunlight or shadow. vS, vQ: how it's stretched and turned. vKind: which shape, and how sharp its map needs to be
  uniform int uRow[3]; uniform float uSlip[3],uLane,uPx; uniform vec4 uCell[3],uSize[3]; uniform sampler2D uSpread; uniform vec3 iceA,iceB,iceC; // uCell: gap, far, high, each. uSize: smallest, largest, thick, seed
  ${SCATTER}
  void main(){
    int f=int(iCell>>20u), r=int((iCell>>8u)&4095u), c=int(iCell&255u); vec4 cell=uCell[f], span=uSize[f]; uint h=mash(uint(uRow[f]+r)*2654435761u^mash(uint(c)*1597334677u+uint(span.w)));
    float x=textureLod(uSpread,vec2((float(c)+draw(h))/cell.w,(float(f)+.5)/3.),0.).r, z=uSlip[f]-(float(r)+draw(h))*cell.x, big=draw(h), sit=draw(h), y, size=mix(span.x,span.y,big*big*big*big)*smoothstep(cell.y,cell.y*.8,-z);
    if(cell.z>0.){ x+=sign(x)*(uLane+9.); y=FLOOR+3.+sit*sit*cell.z; } // adrift, well off to the sides
    else { float open_=smoothstep(uLane,uLane+9.,abs(x)); draw(h); size=mix(min(size,.95),size,open_); y=FLOOR+(sit+draw(h)-1.)*span.z*mix(.5,1.,open_)-mix(.7,.2,open_); }
    float warm=draw(h), a=draw(h), b=draw(h)*6.2832, t=draw(h)*6.2832; vec3 tone=mix(mix(iceB,iceA,smoothstep(0.,.45,warm)),iceC,smoothstep(.72,1.,warm)*.7); vec4 q=vec4(sqrt(1.-a)*vec2(sin(b),cos(b)),sqrt(a)*vec2(sin(t),cos(t)));
    { float w=(draw(h)-.5)*uTime*.5; q=q*cos(w)+vec4(q.w,q.z,-q.y,-q.x)*sin(w); } // tumbling
    vec3 k=vec3(.70+.60*draw(h),.55+.5*draw(h),.70+.60*draw(h))*max(size,.001), d=normalize(position); vKind.x=floor(draw(h)*3.6); vD=position; vS=k; vQ=q; vC=tone*tone;
    vec3 u=d*k*tall(d,vKind.x), o=u+2.*cross(q.xyz,cross(q.xyz,u)+q.w*u)+vec3(x,y,z); vE=cameraPosition-o; vec4 v=course(viewMatrix*vec4(o,1.)); vK=vec4(-v.z,1.-.5*smoothstep(.6,-3.,o.y-FLOOR),daylight(vec3(x,y,z)),0.); vKind.y=clamp(log2(150.*(cameraPosition.z-z)/(max(size,.01)*uPx)),0.,6.);
    vL=vec3(0.); d/=k; vec3 n=normalize(d+2.*cross(q.xyz,cross(q.xyz,d)+q.w*d)); for(int i=0;i<LAMPS;i++){ if(uShine[i].r+uShine[i].g+uShine[i].b<=0.) break; float pw; vec3 l=lampDir(i,o,pw); vL+=uShine[i]*pw*max(dot(n,l)*.75+.25,0.); }
    gl_Position=projectionMatrix*v; }`.replaceAll('FLOOR', `(${FLOOR}.)`), `  ${ROCKY} varying vec3 vD,vE,vL; varying vec4 vK; flat varying vec3 vC,vS; flat varying vec4 vQ; flat varying vec2 vKind; uniform vec3 lamp;
  void main(){
    vec4 map=textureLod(uRocks,squareAt(vD,vKind.x),vKind.y); vec3 e=normalize(vE), u=(map.xyz*2.-1.)/vS, n=normalize(u+2.*cross(vQ.xyz,cross(vQ.xyz,u)+vQ.w*u)); float open_=map.a;
    float kl=dot(n,lamp), sl=dot(n,sun), nv=clamp(dot(n,e),0.,1.), to=max(-dot(e,sun),0.), rim=1.-nv, day=clamp(vK.z,0.,1.), lit=.35+.65*open_;
    vec3 c=uKeyL*max(kl*.88+.12,0.)*(.35+.65*day)*lit+uSunL*day*(max(sl*.92+.08,0.)*1.5*lit+rim*rim*(.08+1.3*to*to*to))+(uSkyL*(.45+.35*n.y)+uUpL*(.6-.5*n.y)*(.2+.8*day))*open_+max(vL,0.); // the sun shines through the thin edges
    c=c*vC*mix(vec3(.17,.19,.235),vec3(.58,.565,.54),smoothstep(.15,.95,open_))*vK.y+uSunL*day*pow(max(dot(reflect(-e,n),sun),0.),20.)*.35*open_; c=mix(sqrt(max(c,0.)),haze*.62+sunCol*pow(to,24.)*.3,smoothstep(130.,400.,vK.x)); // at the very edge of a face, values can overshoot below zero
    c=mix(c,vec3(.020,.026,.045)+vec3(.58,.78,1.)*pow(rim,3.)*.5,uFlare*(1.-.55*smoothstep(130.,440.,vK.x))); gl_FragColor=vec4(c,nearness(vK.x)); }`];
/* the part of the world that's in the picture, seen from above: from where to where, at a certain distance down the course */
const wedge = { rays: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ a, b, x: 0, back: 0 })), x: 0, z: 0, look() {
  const e = cam.matrixWorld.elements, t = Math.tan(cam.fov * Math.PI / 360) * 1.03; this.x = e[12]; this.z = e[14];
  for (const r of this.rays) { r.x = e[0] * t * cam.aspect * r.a + e[4] * t * r.b - e[8]; r.back = e[2] * t * cam.aspect * r.a + e[6] * t * r.b - e[10]; }
}, from: 0, to: 0, at(z) { // only ever wider than it was: call it for both ends of a row
  const d = this.z - z; if (d < 0) return; const bend = U.uBend.value * Math.max(d - 10, 0) ** 2; for (const { x, back } of this.rays) { const at = back < -.04 ? this.x + x * d / -back + bend : x * 1e6; if (at < this.from) this.from = at; if (at > this.to) this.to = at; }
} };
/* Every frame, `slide` goes along the rows, takes only the part of each that's in the picture, works out how big every piece there will look, and puts its number on the list for the shape that's just fine enough for that */
const belt = (() => {
  const place = new Float32Array(768), half16 = new Uint16Array(768), spread = new THREE.DataTexture(half16, 256, 3, THREE.RedFormat, THREE.HalfFloatType), odds = KINDS.map(() => new Float32Array(513)); spread.minFilter = spread.magFilter = THREE.LinearFilter;
  const fill = () => { KINDS.forEach((k, f) => { const sum = odds[f], n = 512; for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + (k.high ? 1 : .015 + ringlet((i / n * 2 - 1) * k.half)); for (let j = 0, i = 0; j < 256; j++) { const want = j / 255 * sum[n]; while (i < n - 1 && sum[i + 1] < want) i++; place[f * 256 + j] = ((i + (want - sum[i]) / (sum[i + 1] - sum[i])) / n * 2 - 1) * k.half; half16[f * 256 + j] = THREE.DataUtils.toHalfFloat(place[f * 256 + j]); } const all = sum[n]; for (let i = 0; i <= n; i++) sum[i] /= all; }); spread.needsUpdate = true; };
  fill(); tables.push(fill); const before = (f, x) => { const u = clamp(x / KINDS[f].half * .5 + .5, 0, 1) * 512, i = Math.min(511, Math.floor(u)); return lerp(odds[f][i], odds[f][i + 1], u - i); }; // what share of a row lies to the left of x
  const u = { uHigh: { value: rockHigh }, uRocks: { value: rockMap }, uRow: { value: [0, 0, 0] }, uSlip: { value: [0, 0, 0] }, uLane: { value: 14 }, uSpread: { value: spread }, uCell: { value: KINDS.map(k => new V4(k.gap, k.far, k.high || 0, k.each)) }, uSize: { value: KINDS.map((k, f) => new V4(...k.size, k.thick, f * 97 + 13)) } }, mat = shader(...PIECE, u);
  /* how finely a piece is drawn, once it's so many dots from its middle to its edge, and how many of those there may be */
  const lots = [[6, 95, 40], [4, 42, 120], [2, 15, 500], [1, 6, 1400], [0, 2.4, 2600], [-1, 0, 4000]].map(([detail, from, most]) => { const src = pebble(detail), g = new THREE.InstancedBufferGeometry(), list = new Uint32Array(most), a = new THREE.InstancedBufferAttribute(list, 1).setUsage(THREE.DynamicDrawUsage); g.setIndex(src.index); g.setAttribute('position', src.attributes.position); g.setAttribute('iCell', a); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return { m, g, a, list, from, most, n: 0 }; });
  const mash = v => { v = Math.imul(v, 747796405) + 2891336453 >>> 0; v = Math.imul(v >>> (v >>> 28) + 4 ^ v, 277803737); return (v >>> 22 ^ v) >>> 0; }, SPLIT = 1 / 4294967296; // the same dice as in the shader
  return { lots, u, slide(travel, shares, dots) {
    const lane = u.uLane.value = view.w + 3; for (const l of lots) l.n = 0;
    KINDS.forEach((k, f) => {
      const row = Math.floor((travel - 14) / k.gap), slip = travel - row * k.gap, rows = Math.ceil((k.far + 20) / k.gap * shares[f]), out = lane + 9, pad = k.size[1] * 1.4 + .5, seed = f * 97 + 13, [lo, hi] = k.size; u.uRow.value[f] = row; u.uSlip.value[f] = slip;
      for (let r = 0; r < rows; r++) {
        wedge.from = 1e6; wedge.to = -1e6; wedge.at(slip - r * k.gap); wedge.at(slip - (r + 1) * k.gap); if (wedge.from > wedge.to) continue; let a = wedge.from - pad, b = wedge.to + pad; if (k.high) { a = Math.sign(a) * Math.max(0, Math.abs(a) - out); b = Math.sign(b) * Math.max(0, Math.abs(b) - out); }
        const end = Math.min(k.each, Math.ceil(before(f, b) * k.each));
        for (let c = Math.max(0, Math.floor(before(f, a) * k.each)); c < end; c++) {
          let h = mash(mash((Math.imul(row + r, 2654435761) ^ mash(Math.imul(c, 1597334677) + seed >>> 0)) >>> 0)); const at = (c + h * SPLIT) / k.each * 256 - .5, i = Math.max(0, Math.min(254, Math.floor(at))), x = lerp(place[f * 256 + i], place[f * 256 + i + 1], clamp(at - i, 0, 1));
          h = mash(h); const z = slip - (r + h * SPLIT) * k.gap; h = mash(h); const big = h * SPLIT; let size = (lo + (hi - lo) * big * big * big * big) * smooth(k.far, k.far * .8, -z);
          if (!k.high) { const open = smooth(lane, lane + 9, Math.abs(x)); h = mash(mash(h)); if (h * SPLIT > .24 + .76 * open) continue; size = lerp(Math.min(size, .95), size, open); }
          const wide = size * 1.15 * dots / Math.max(4, wedge.z - z); if (wide < .45) continue; let l = 0; while (l < 5 && (wide < lots[l].from || lots[l].n >= lots[l].most)) l++; const lot = lots[l]; if (lot.n < lot.most) lot.list[lot.n++] = f << 20 | r << 8 | c;
        }
      }
    });
    for (const { m, g, a, n } of lots) { g.instanceCount = n; m.visible = n > 0; if (n) { a.addUpdateRange(0, n); a.needsUpdate = true; } }
  } };
})();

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
      vec3 lit=ice*(uKeyL*(.4+.7*day)+uSunL*day*.9+uSkyL*.4+uUpL*.3)+uSunL*flash*7., dim=ice*(uSkyL*.45+uUpL*(.15+.4*day))+uSunL*flash*2.; float far=smoothstep(110.,345.,-a.z); vLit=mix(sqrt(lit),haze*.62,far); vDim=mix(sqrt(dim),haze,far);
      vC=vec4(dot(s.xy,vec2(-d.y,d.x)),dot(s.xy,d),max(s.z,0.),smoothstep(uCell.y,uCell.y*.6,-z)*smoothstep(13.,6.,z)*min(1.,wide/px)); }`, `
    varying vec3 vQ,vLit,vDim; varying vec4 vC;
    void main(){ // true motion blur: how much of the time the shutter is open is a passing ball in front of this spot?
      float e=vQ.y-clamp(vQ.y,-vQ.z,vQ.z), q=vQ.x*vQ.x+e*e; if(q>=1.) discard; float h=sqrt(1.-min(vQ.x*vQ.x,1.)), run=vQ.z+.02, z=sqrt(1.-q), a=smoothstep(0.,.45,z)*clamp((min(vQ.y+h,run)-max(vQ.y-h,-run))/(2.*run),0.,1.)*vC.w;
      vec3 c=mix(vDim,vLit,smoothstep(-.15,.75,vQ.x*vC.x+e*vC.y+z*vC.z)); gl_FragColor=vec4(c*a,a); }`, u, { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  return { m, slide(travel, share) { u.uRow.value = Math.floor((travel - 13) / GAP); u.uSlip.value = travel - u.uRow.value * GAP; g.instanceCount = Math.ceil(rows * Math.min(1, share * 1.15)) * Math.round(EACH * Math.min(1, share)); u.uGrid.value.x = Math.max(1, Math.round(EACH * Math.min(1, share))); m.visible = share > 0; } };
})();

