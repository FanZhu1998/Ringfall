/* ==========================================================================
   THE NUKE
   Four layers:
   - a cloud, marched through a small block of 3D noise at low resolution. It
     starts as a fireball and rolls up into a mushroom
   - a wall of dust that races out over the rings and past the ship
   - a thin pressure shell
   - a lens over the finished picture: it bends light at the shock front and
     throws rays from the centre. It only runs while a blast is on
   ========================================================================== */
const SCREEN = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/* a full-screen drawing step into a texture (or, with no target, onto the screen) */
function pass(frag, uniforms, rest = {}) {
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: SCREEN, fragmentShader: 'precision highp sampler3D; varying vec2 vUv;' + frag, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...rest }));
  m.frustumCulled = false; s.add(m); gl.compile(s, cam); return { u: uniforms, draw(target = null) { gl.setRenderTarget(target); gl.render(s, cam); } };
}
/* tiling gradient noise in three sizes: red coarse, green middling, blue fine. Folded in half it makes billows with sharp creases */
const smokeTex = (() => {
  const n = 48, d = new Uint8Array(n ** 3 * 4);
  [6, 12, 24].forEach((cells, channel) => {
    const g = new Float32Array(cells ** 3 * 3), at = [], next = [], w = [], f = [];
    for (let i = 0; i < g.length; i += 3) { const a = rand(TAU), z = rand(-1, 1), r = Math.sqrt(1 - z * z); g[i] = Math.cos(a) * r; g[i + 1] = Math.sin(a) * r; g[i + 2] = z; }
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

/* fire and smoke from every other explosion: each puff is a card that looks into the same block of noise. It burns white in the creases, cools through orange and thins away as smoke */
const flames = new Quads(110, { iPos: 3, iPuff: 3 }, `
  attribute vec3 iPos,iPuff; varying vec2 vQ,vN; varying vec2 vP; varying float vFar;
  void main(){ float a=iPuff.z*40.+iPuff.y*.9, c=cos(a), s=sin(a); vQ=position.xy; vN=mat2(c,s,-s,c)*position.xy; vP=iPuff.yz; vec4 v=course(viewMatrix*vec4(iPos,1.)); vFar=-v.z; v.xy+=vN*iPuff.x; gl_Position=projectionMatrix*v; }`, `
  precision highp sampler3D; uniform sampler3D uSmoke; uniform vec3 cloudA,cloudB,lamp; varying vec2 vQ,vN; varying vec2 vP; varying float vFar;
  void main(){ float r=dot(vQ,vQ); if(r>=1.) discard; float age=vP.x, seed=vP.y, body=1.-r; vec3 t=abs(texture(uSmoke,vec3(vQ*.15+vec2(seed*7.3,seed*3.1),seed*5.+age*.2)).rgb*2.-1.); float puff=min(dot(t,vec3(.55,.30,.15))*1.9,1.15);
    float a=smoothstep(0.,.42,body*1.3+(puff-.62)*1.05-age*age*1.25), hot=1.42-age*2.5-puff*.60+body*.38; vec3 n=vec3(vN,sqrt(body)), l=(viewMatrix*vec4(lamp,0.)).xyz; float lit=clamp(.42+.46*dot(n,l)+(puff-.5)*.55,0.,1.);
    vec3 c=mix(cloudB*.34+.03,mix(cloudA,haze,.35)*.82,lit*lit), f=mix(vec3(.50,.05,.03),vec3(1.,.33,.07),smoothstep(.10,.38,hot)); f=mix(f,vec3(1.,.70,.22),smoothstep(.36,.70,hot)); f=mix(f,vec3(1.,.97,.86),smoothstep(.72,1.15,hot)); f*=1.05+.95*smoothstep(.25,1.1,hot);
    c=mix(c,f,smoothstep(.04,.30,hot)); c=mix(c,haze,smoothstep(110.,345.,vFar)); a*=(1.-age*age*age)*mix(.96,.6,smoothstep(.25,.75,age)); gl_FragColor=vec4(c*a,a); }`, { order: 2, uniforms: { uSmoke: { value: smokeTex } } });

const nova = new THREE.Group(); nova.visible = false; scene.add(nova);
{
  const roomy = matchMedia('(pointer: coarse)').matches ? [232, 216] : [336, 312]; // how finely the cloud is drawn
  nova.film = new THREE.WebGLRenderTarget(...roomy, { depthBuffer: false, type: HDR ? THREE.HalfFloatType : THREE.UnsignedByteType });
  nova.march = pass(`
    uniform sampler3D uSmoke; uniform vec3 uEye,uRight,uUp,uSpan,uLamp,uSeed,uLight,uDark; uniform vec4 uCap,uFoot; uniform float uHeat,uThick;
    float puff; vec3 face; // set by field(): 0 in a crease, towards 1 on top of a billow; and which way the cloud as a whole faces there
    /* above 0 is inside. uCap: ring radius, thickness, height, how far it has rolled. uFoot: stem radius, skirt radius, skirt height, how much has worn away */
    float field(vec3 p){
      float r=length(p.xz); vec2 o=p.xz/max(r,.01), q=vec2(r-uCap.x,p.y-uCap.z);
      float l=length(q)/uCap.y, a=uCap.w*exp(-l*l*.28), c=cos(a), s=sin(a); vec2 w=vec2(q.x*c-q.y*s,q.x*s+q.y*c); // unroll the ring to find where this bit of smoke came from
      vec3 t=abs(texture(uSmoke,vec3(o.x*(uCap.x+w.x),w.y,o.y*(uCap.x+w.x))*.0118+uSeed).rgb*2.-1.); puff=min(dot(t,vec3(.60,.28,.12))*1.9,1.15); face=vec3(o.x*q.x,q.y,o.y*q.x)/(length(q)+.01);
      float cap=max(1.-length(q/vec2(uCap.y*1.12,uCap.y)),1.-length(vec2(r/(uCap.x+uCap.y*.5),q.y/(uCap.y*.94))));
      float h=clamp(p.y/uCap.z,0.,1.), stem=p.y<uCap.z?1.-r/(uFoot.x*(.72+1.9*exp(-h*7.)+.75*smoothstep(.45,1.,h))):-1., skirt=1.-length(vec2((r-uFoot.y)/(uFoot.y*.42+4.),p.y/uFoot.z));
      float low=max(stem*.85,skirt*.8); if(low>cap) face=vec3(o.x,.25,o.y); return max(cap,low)+(puff-.55)*.62-uFoot.w-.8*smoothstep(2.5,-5.,p.y); }
    void main(){
      vec3 at=uRight*((vUv.x*2.-1.)*uSpan.x)+uUp*(vUv.y*(uSpan.y+uSpan.z)-uSpan.z), d=normalize(at-uEye)+1e-5; gl_FragColor=vec4(0.);
      float R=max(uCap.x+uCap.y*1.62,uFoot.y*1.7+7.), top=uCap.z+uCap.y*1.5, a=dot(d.xz,d.xz), b=dot(uEye.xz,d.xz), k=b*b-a*(dot(uEye.xz,uEye.xz)-R*R); if(k<0.) return;
      k=sqrt(k); float y0=(-5.-uEye.y)/d.y, y1=(top-uEye.y)/d.y, t=max((-b-k)/a,min(y0,y1)), end=min((-b+k)/a,max(y0,y1)); if(end<=t) return;
      float dt=(end-t)/38.; t+=dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec4 sum=vec4(0.);
      for(int i=0;i<38;i++){
        vec3 p=uEye+d*t; float f=field(p), n=puff; vec3 w=face; t+=dt; if(f<=0.) continue;
        float lit=clamp(.40+dot(w,uLamp)*.34+(f-field(p+uLamp*8.))*.95,0.,1.), hot=uHeat+.12-n*.72+min(f,.7)*.4*min(1.,uHeat*1.4)-.22*min(uHeat,1.)*smoothstep(.2,1.,p.y/top), under=smoothstep(uCap.z+uCap.y*.5,uCap.z-uCap.y*1.1,p.y);
        vec3 c=mix(uDark,uLight,lit*lit*(3.-2.*lit)); c+=vec3(1.,.34,.10)*under*min(uHeat,1.)*.75*(.3+.7*(1.-n));
        vec3 fire=mix(vec3(.55,.05,.04),vec3(1.,.33,.08),smoothstep(.16,.42,hot)); fire=mix(fire,vec3(1.,.72,.24),smoothstep(.40,.72,hot)); fire=mix(fire,vec3(1.,.98,.90),smoothstep(.74,1.2,hot)); fire*=1.+.12*smoothstep(.2,.5,hot)+.5*smoothstep(.6,1.4,hot); // the core burns brighter than white
        c=mix(c,fire,smoothstep(.12,.36,hot)); float al=1.-exp(-f*dt*uThick); sum+=vec4(min(c,1.7)*al,al)*(1.-sum.a); if(sum.a>.98) break;
      }
      gl_FragColor=sum; }`, { uSmoke: { value: smokeTex }, uEye: { value: new V3 }, uRight: { value: new V3 }, uUp: { value: new V3 }, uSpan: { value: new V3(1, 1, 1) }, uLamp: { value: new V3 }, uSeed: { value: new V3 }, uLight: { value: new THREE.Color }, uDark: { value: new THREE.Color }, uCap: { value: new V4(1, 1, 1, 0) }, uFoot: { value: new V4(1, 1, 1, 0) }, uHeat: { value: 1 }, uThick: { value: .5 } });
  const glass = { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }, add = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; nova.add(o); return o; };
  /* the cloud's picture, standing where the blast was */
  nova.cloud = add(new THREE.PlaneGeometry(1, 1), shader(`varying vec2 vUv; uniform vec3 uSpan; void main(){ vUv=uv; vec4 v=course(viewMatrix*modelMatrix*vec4(0.,0.,0.,1.)); v.xy+=vec2((uv.x*2.-1.)*uSpan.x,uv.y*(uSpan.y+uSpan.z)-uSpan.z); gl_Position=projectionMatrix*v; }`, `
    varying vec2 vUv; uniform sampler2D uFilm; uniform float uShow; void main(){ vec4 c=texture2D(uFilm,vUv); gl_FragColor=c*uShow; }`, { uFilm: { value: nova.film.texture }, uSpan: nova.march.u.uSpan, uShow: { value: 1 } }, glass), 2);
  /* the dust: three rings of billows, one behind the other */
  const skirt = new THREE.CylinderGeometry(1, 1, 1, 128, 1, true).translate(0, .5, 0);
  nova.dust = add(skirt, shader(`varying vec3 vQ; varying float vD; uniform vec3 uWall; void main(){ vQ=position; vec4 v=course(viewMatrix*modelMatrix*vec4(position*vec3(uWall.x,uWall.y,uWall.x),1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    precision highp sampler3D; varying vec3 vQ; varying float vD; uniform sampler3D uSmoke; uniform vec3 uWall,ringA,ringB; uniform float uAge,uHeat;
    void main(){ vec2 o=normalize(vQ.xz); float s=.012*uWall.x+1.2, a=0.; vec3 c=vec3(0.);
      for(int i=0;i<3;i++){ float k=float(i); vec3 t=abs(texture(uSmoke,vec3(o.x*s+k*.37,vQ.y*.34-uAge*(.34+k*.1),o.y*s+k*.21)).rgb*2.-1.); float n=min(dot(t,vec3(.55,.3,.15))*1.9,1.1), top=.34+n*.6-k*.09, e=(top-vQ.y)/top;
        float al=smoothstep(0.,.42,e)*smoothstep(0.,.16,vQ.y+n*.1-.03)*(.62-k*.08), lip=1.-smoothstep(.0,.5,e); vec3 w=mix(mix(ringB*.34,ringA*.8,n),vec3(1.,.66,.30),clamp(lip*.6+uHeat*(.15+.5*(1.-n)),0.,.9));
        c+=w*al*(1.-a); a+=al*(1.-a); }
      float fade=uWall.z*smoothstep(3.,34.,vD); c=mix(c,haze*a,smoothstep(150.,420.,vD)*.75); gl_FragColor=vec4(c,a)*fade; }`, { uSmoke: { value: smokeTex }, uWall: { value: new V3(1, 1, 0) }, uAge: { value: 0 }, uHeat: { value: 1 } }, glass), 8);
  nova.shell = add(new THREE.IcosahedronGeometry(1, 18), shader(`varying vec3 vN,vE; varying float vD; uniform float uSize; void main(){ vec4 w=modelMatrix*vec4(position*uSize,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; vec4 v=course(viewMatrix*w); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    varying vec3 vN,vE; varying float vD; uniform float uAge; void main(){ float e=1.-abs(dot(normalize(vN),normalize(vE))), a=(pow(e,7.)*.8+pow(e,1.8)*.07)*smoothstep(1.7,.2,uAge)*smoothstep(1.,18.,vD); vec3 c=mix(vec3(1.,.96,.84),vec3(.66,.95,.92),smoothstep(.2,1.1,uAge)); gl_FragColor=vec4(c*a*1.15,a*.35); }`, { uAge: { value: 0 }, uSize: { value: 1 } }, glass), 9);
}

/* ----- the lens: rays thrown from the centre of the blast, and what the shock does to the picture. The film puts them on ----- */
const lens = { on: false };
{
  const v2 = () => ({ value: new THREE.Vector2(.5, .5) });
  lens.rays = pass(`uniform sampler2D uScene; uniform vec2 uAt,uShape,uFit;
    void main(){ vec3 s=vec3(0.); float w=1., all=0., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      for(int i=0;i<22;i++){ vec2 p=mix(vUv,uAt,(float(i)+j)/22.*.86); vec3 c=min(texture2D(uScene,p*uFit).rgb,vec3(1.4)); vec2 d=(p-uAt)*uShape; float b=smoothstep(.62,1.,dot(c,vec3(.5,.4,.1)))*exp(-dot(d,d)*9.); s+=c*b*w; all+=w; w*=.965; }
      gl_FragColor=vec4(s/all*vec3(1.,.82,.52),1.); }`, { uScene: { value: null }, uAt: v2(), uShape: v2(), uFit: v2() });
  /* uShock: radius of the front, its width, how hard it bends light, how far the picture smears outwards. uTone: exposure, rays, pull towards the centre */
  lens.glass = { u: { uAt: lens.rays.u.uAt, uShape: lens.rays.u.uShape, uShock: { value: new V4(0, .1, 0, 0) }, uVeil: { value: new V4(1, 1, 1, 0) }, uTone: { value: new V3(1, 0, 0) } } };
}

/* where a point in the world lands once the course has bent it: view space first, then the screen */
const bentAt = new V3;
function bent(x, y, z) { bentAt.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(-bentAt.z - 10, 0); bentAt.x -= U.uBend.value * d * d; return bentAt; }

/* everything the blast looks like, from its age q in seconds. Below 0 the warhead is still on its way */
nova.pose = (b, q) => {
  const fly = q < 0, flare = U.uFlare, dawn = U.uDawn.value, g = lens.glass.u; nova.visible = !fly;
  const v = bent(b.x, fly ? b.y : FLOOR + 10, b.z), D = -v.z, t = Math.tan(cam.fov * Math.PI / 360); lens.rays.u.uShape.value.set(cam.aspect, 1); lens.rays.u.uAt.value.set(.5 + v.x / D / t / cam.aspect * .5, .5 + v.y / D / t * .5);
  if (fly) { // light drains towards the warhead just before it goes
    const k = smooth(-.3, 0, q); flare.value = 0; lens.on = k > 0 && !calm; g.uTone.value.set(1 - .62 * k * k, 0, .34 * k * k); g.uShock.value.set(0, .1, 0, 0); g.uVeil.value.w = 0; return;
  }
  const grow = 1 - Math.exp(-q * 7), rise = 1 - Math.exp(-Math.max(0, q - .1) * .95), over = smooth(.3, 1.8, q), end = smooth(2.9, 4.6, q), m = nova.march.u, tall = view.w < 8, [spread, fat, high] = tall ? [18, 18, 66] : [31, 22, 51];
  nova.position.set(b.x, FLOOR, b.z);
  // the cloud
  m.uCap.value.set(spread * smooth(.2, 2, q) + q * 1.4, lerp((tall ? 31 : 38) * grow, fat + q * 1.3, over), 5 + high * rise, 3.6 * smooth(.35, 3, q));
  m.uFoot.value.set((2 + 8 * smooth(.1, .8, q)) * fat / 20, (6 + 40 * (1 - Math.exp(-q * 1.9))) * fat / 20, 3 + 11 * (1 - Math.exp(-q * 2.2)), 1.2 * end - .06);
  m.uHeat.value = 1.75 * Math.exp(-q * .68); m.uThick.value = .34; const c = m.uCap.value, f = m.uFoot.value, wideR = Math.max(c.x + c.y * 1.5, f.y * 1.65 + 6), near1 = D / Math.max(30, D - wideR); m.uSpan.value.set(wideR * near1 + 2, (c.z + c.y * 1.45) * near1 + 2, 12); // the near side of the cloud looms, so its picture has to be bigger than it is
  m.uEye.value.set(cam.position.x - b.x, cam.position.y - FLOOR, cam.position.z - b.z); m.uRight.value.setFromMatrixColumn(cam.matrixWorld, 0); m.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
  m.uLight.value.copy(M.cloudA.value).lerp(M.haze.value, .35); m.uDark.value.copy(M.cloudB.value).multiplyScalar(.42).lerp(tint.set('#2a1418'), .5); m.uSeed.value.set(b.seed, b.seed * 1.7, b.seed * .6); m.uLamp.value.copy(U.sun.value); m.uLamp.value.set(m.uLamp.value.x * 1.3, m.uLamp.value.y + .55, .12).normalize();
  nova.cloud.material.uniforms.uShow.value = 1 - end * end; nova.march.draw(nova.film);
  // the dust and the shell ride on the front
  const w = nova.dust.material.uniforms; w.uWall.value.set(b.R * .96, 10 + 24 * smooth(0, .75, q), smooth(0, .06, q) * (1 - smooth(1.15, 2, q))); w.uAge.value = q; w.uHeat.value = Math.exp(-q * 2.1); nova.dust.visible = q < 2;
  const s = nova.shell.material.uniforms; s.uAge.value = q; s.uSize.value = b.R; nova.shell.visible = q < 1.7; nova.shell.position.y = 6;
  // light on everything else
  flare.value = (calm ? .35 : 1) * Math.exp(-(q ** 1.5) * 26); U.uNova.value.set(b.x, FLOOR + 10 + m.uCap.value.z * .5, b.z, 2.6 * Math.exp(-q * 2.6) + .9 * Math.exp(-q * .8)); U.uWave.value.set(b.R * .95, .8 * Math.exp(-q * 1.2));
  bentAt.copy(v).normalize().transformDirection(cam.matrixWorld); dawn.set(bentAt.x, bentAt.y, bentAt.z, .9 * Math.exp(-q * .75) * (1 - end));
  // the lens: a ring round the front until it reaches you, then a hard shove outwards
  const near = b.R / D, ring = near < .995 ? .5 * Math.tan(Math.asin(near)) / t : 9, past = b.hit === undefined ? 9 : q - b.hit; lens.on = q < 2.4 && !calm;
  g.uShock.value.set(ring, .05 + near * .16, .062 * smooth(0, .1, near) * (near < .995 ? 1 : 0), .3 * Math.exp(-past * 9));
  g.uTone.value.set(1 - .32 * Math.exp(-q * 1.5) * smooth(.02, .14, q) * (1 - smooth(1.8, 2.4, q)), .62 * Math.exp(-q * 1.3) * (1 - flare.value) * (1 - smooth(1.6, 2.4, q)), 0); g.uVeil.value.set(M.ringA.value.r, M.ringA.value.g * .92, M.ringA.value.b * .8, .5 * Math.exp(-past * 11)); // the camera stops down for the flash, then opens up again. The dust veils the glass for a moment as the front goes by
};
nova.rest = () => { nova.visible = false; lens.on = false; U.uFlare.value = 0; U.uDawn.value.w = 0; U.uWave.value.y = 0; };
