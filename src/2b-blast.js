/* ==========================================================================
   THE NUKE
   A warhead going off in empty space. There's no air to burn and no ground to
   throw up, so there is no fireball that rises and no mushroom. What there is:
   - a flash so bright that everything solid stands black against it
   - the warhead itself, turned to plasma: a ball that races apart evenly in all
     directions, hollows out, and tears into a shell of glowing threads, blue
     inside, violet and orange further out where it has cooled
   - fingers of gas and burning scrap flying off straight, for good
   - one flat ring of light, and a thin shell of radiation far ahead of it all,
     which lights up the ice, the rocks and the nebula as it passes
   - a lens over the finished picture: it bends light at the front and throws
     rays from the centre. It only runs while a blast is on
   ========================================================================== */
const nova = new THREE.Group(); nova.visible = false; scene.add(nova);
{
  const fine = matchMedia('(pointer: coarse)').matches ? 256 : 384; // how finely the plasma is drawn
  nova.film = new THREE.WebGLRenderTarget(fine, fine, { depthBuffer: false, type: HDR ? THREE.HalfFloatType : THREE.UnsignedByteType });
  nova.march = pass(`
    uniform sampler3D uSmoke; uniform vec3 uEye,uRight,uUp; uniform float uSpan,uSeed,uAge,uRoll; uniform vec4 uBall; // radius, heat, how much has worn away, brightness
    vec4 vol(vec3 p){ return texture(uSmoke,p)*2.-1.; }
    void main(){
      vec3 at=uRight*((vUv.x*2.-1.)*uSpan)+uUp*((vUv.y*2.-1.)*uSpan), d=normalize(at-uEye); gl_FragColor=vec4(0.);
      float R=uBall.x, S=R*1.42, B=dot(uEye,d), k=B*B-dot(uEye,uEye)+S*S; if(k<0.) return; k=sqrt(k); float t=max(-B-k,1.), end=-B+k; if(end<=t) return;
      float n=36., dt=(end-t)/n, T=1.; t+=dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uRoll); vec3 sum=vec3(0.);
      for(int i=0;i<36;i++){
        vec3 p=uEye+d*t; t+=dt; float r=length(p), x=r/R; vec3 o=p/max(r,.01);
        vec4 a=vol(o*.34+uSeed), b=vol(o*.90+a.xyz*.11+vec3(uSeed*2.,x*.09-uAge*.02,0.)), c=vol(o*1.75+b.xyz*.10+x*.17);
        float edge=.86+a.x*.27+a.y*.12+b.x*.07, y=(x-edge)/(.050+.09*uBall.y), web=1.-min(abs(b.y*.86+c.x*.34)*2.6,1.), hair=1.-min(abs(c.y*.9+b.z*.28)*2.3,1.); web*=web*web; hair*=hair*hair; // threads on the shell, and finer ones between them
        float wear=smoothstep(uBall.z-.34,uBall.z+.16,.5+a.w*.55+b.x*.45+web*.22), skin=exp(-y*y*(y<0.?.55:1.6));
        float gold=skin*(3.4*web+1.5*hair*(.14+web))*wear, veil=skin*(.13+.24*max(b.z,0.))*wear, glow=smoothstep(edge+.03,edge*.35,x)*(.10+.22*max(a.z+b.y*.7,0.)+.34*hair*web)*(1.-uBall.y)*wear, finger=smoothstep(1.42,.92,x)*smoothstep(-.2,1.3,y)*pow(clamp(a.z*.45+b.z*.80+c.y*.30+.03,0.,1.),2.)*2.4*wear, core=exp(-x*x*(3.+uAge*6.))*uBall.y*uBall.y;
        vec3 hot=vec3(.60,.76,1.), lit=mix(vec3(1.,.38,.06),vec3(1.,.09,.075),smoothstep(.6,3.4,uAge+y*.5))*gold+vec3(.46,.05,.70)*veil+vec3(.025,.30,1.)*glow*1.7+vec3(1.,.13,.05)*finger*.75; float e=gold+veil+finger*.8;
        lit=mix(lit,hot*e,clamp(uBall.y*1.5-.1,0.,1.))+hot*core*5.; lit+=vec3(.5,.42,.30)*pow(min(gold,2.),3.)*.10;
        sum+=T*lit*(1.+2.2*uBall.y)*dt/R*uBall.w; T*=exp(-(e*.75+glow*.12+core*2.)*dt/R*(1.7+2.*uBall.y)); if(T<.03) break;
      }
      gl_FragColor=vec4(sum,1.-T); }`, { uSmoke: { value: smokeTex }, uEye: { value: new V3 }, uRight: { value: new V3 }, uUp: { value: new V3 }, uSpan: { value: 1 }, uSeed: { value: 0 }, uAge: { value: 0 }, uRoll: { value: 0 }, uBall: { value: new V4(1, 1, 0, 1) } },
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 1 }); // each frame is laid over the last ones, so the grain of a few steps melts away
  const glass = { ...PREMUL, transparent: true, depthWrite: false, side: THREE.DoubleSide }, add = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; nova.add(o); return o; };
  /* the plasma's picture, standing where the blast was */
  nova.cloud = add(new THREE.PlaneGeometry(1, 1), shader(`varying vec2 vUv; uniform float uSpan; void main(){ vUv=uv; vec4 v=course(viewMatrix*modelMatrix*vec4(0.,0.,0.,1.)); v.xy+=(uv*2.-1.)*uSpan; gl_Position=projectionMatrix*v; }`, `
    varying vec2 vUv; uniform sampler2D uFilm; uniform float uShow; void main(){ vec4 c=texture2D(uFilm,vUv); gl_FragColor=vec4(sqrt(max(c.rgb,0.)),c.a*.8)*uShow; }`, { uFilm: { value: nova.film.texture }, uSpan: nova.march.u.uSpan, uShow: { value: 1 } }, glass), 2);
  /* the flat ring: a sheet of light, brightest at its edge, combed outwards */
  nova.disc = add(new THREE.RingGeometry(.3, 1, 112, 6), shader(`varying vec2 vQ; varying float vD; uniform float uWide; void main(){ vQ=position.xy; vec4 v=course(viewMatrix*modelMatrix*vec4(position*uWide,1.)); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    precision highp sampler3D; varying vec2 vQ; varying float vD; uniform sampler3D uSmoke; uniform float uAge,uShow;
    void main(){ float r=length(vQ); vec2 o=vQ/r; vec4 n=texture(uSmoke,vec3(o*1.3,r*.22-uAge*.12))*2.-1., m=texture(uSmoke,vec3(o*4.6,r*.10+uAge*.05))*2.-1.; float comb=.45+.9*abs(m.y)+n.x*.8, lip=exp(-pow((r-.972)/.018,2.)), body=pow(r,7.)*smoothstep(1.,.965,r)*max(comb,0.);
      float a=clamp(lip*(.55+.5*n.y)+body*.55,0.,1.)*uShow*smoothstep(4.,40.,vD); vec3 c=mix(mix(vec3(.42,.36,1.),vec3(.35,.80,1.),smoothstep(.7,.98,r)),vec3(1.),lip*.65); gl_FragColor=vec4(c*a*(1.+lip*1.3),a*.25); }`, { uSmoke: { value: smokeTex }, uAge: { value: 0 }, uWide: { value: 1 }, uShow: { value: 1 } }, glass), 8);
  nova.shell = add(new THREE.IcosahedronGeometry(1, 18), shader(`varying vec3 vN,vE; varying float vD; uniform float uSize; void main(){ vec4 w=modelMatrix*vec4(position*uSize,1.); vN=mat3(modelMatrix)*normal; vE=cameraPosition-w.xyz; vec4 v=course(viewMatrix*w); vD=-v.z; gl_Position=projectionMatrix*v; }`, `
    varying vec3 vN,vE; varying float vD; uniform float uAge; void main(){ float e=1.-abs(dot(normalize(vN),normalize(vE))), a=(pow(e,9.)*.85+pow(e,2.2)*.06)*smoothstep(1.7,.2,uAge)*smoothstep(1.,18.,vD); vec3 c=mix(vec3(.88,.95,1.),vec3(.36,.58,1.),smoothstep(.15,.9,uAge)); gl_FragColor=vec4(c*a*1.25,a*.25); }`, { uAge: { value: 0 }, uSize: { value: 1 } }, glass), 9);
}

/* ----- the lens: rays thrown from the centre of the blast, and what the shock does to the picture. The film puts them on ----- */
const lens = { on: false };
{
  const v2 = () => ({ value: new THREE.Vector2(.5, .5) });
  lens.rays = pass(`uniform sampler2D uScene; uniform vec2 uAt,uShape,uFit;
    void main(){ vec3 s=vec3(0.); float w=1., all=0., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
      for(int i=0;i<22;i++){ vec2 p=mix(vUv,uAt,(float(i)+j)/22.*.86); vec3 c=min(texture2D(uScene,p*uFit).rgb,vec3(1.4)); vec2 d=(p-uAt)*uShape; float b=smoothstep(.62,1.,dot(c,vec3(.5,.4,.1)))*exp(-dot(d,d)*9.); s+=c*b*w; all+=w; w*=.965; }
      gl_FragColor=vec4(s/all*vec3(.66,.83,1.),1.); }`, { uScene: { value: null }, uAt: v2(), uShape: v2(), uFit: v2() });
  /* uShock: radius of the front, its width, how hard it bends light, how far the picture smears outwards. uTone: exposure, rays, pull towards the centre */
  lens.glass = { u: { uAt: lens.rays.u.uAt, uShape: lens.rays.u.uShape, uShock: { value: new V4(0, .1, 0, 0) }, uVeil: { value: new V4(1, 1, 1, 0) }, uTone: { value: new V3(1, 0, 0) } } };
}

/* where a point in the world lands once the course has bent it: view space first, then the screen */
const bentAt = new V3;
function bent(x, y, z) { bentAt.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(-bentAt.z - 10, 0); bentAt.x -= U.uBend.value * d * d; return bentAt; }

/* everything the blast looks like, from its age q in seconds. Below 0 the warhead is still on its way */
nova.pose = (b, q) => {
  const fly = q < 0, flare = U.uFlare, dawn = U.uDawn.value, g = lens.glass.u; nova.visible = !fly;
  const v = bent(b.x, b.y, b.z), D = -v.z, t = Math.tan(cam.fov * Math.PI / 360); lens.rays.u.uShape.value.set(cam.aspect, 1); lens.rays.u.uAt.value.set(.5 + v.x / D / t / cam.aspect * .5, .5 + v.y / D / t * .5);
  if (fly) { // light drains towards the warhead just before it goes
    const k = smooth(-.3, 0, q); flare.value = 0; lens.on = k > 0 && !calm; g.uTone.value.set(1 - .62 * k * k, 0, .34 * k * k); g.uShock.value.set(0, .1, 0, 0); g.uVeil.value.w = 0; return;
  }
  const end = smooth(2.7, 4.6, q), m = nova.march.u, tall = view.w < 8, R = (tall ? 27 : 38) * (1 - Math.exp(-q * 5.2)) + q * (tall ? 5.5 : 7.5) + 1; nova.position.set(b.x, b.y, b.z);
  // the plasma
  m.uBall.value.set(R, Math.exp(-q * 2.3), lerp(-.5, 1.25, smooth(.9, 4.7, q)), 2.1 * Math.exp(-q * .46)); m.uRoll.value = (m.uRoll.value + .618) % 1; m.uAge.value = q; m.uSeed.value = b.seed; m.uSpan.value = R * 1.42 * D / Math.max(24, D - R * 1.3);
  m.uEye.value.set(cam.position.x - b.x, cam.position.y - b.y, cam.position.z - b.z); m.uRight.value.setFromMatrixColumn(cam.matrixWorld, 0); m.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
  nova.cloud.material.uniforms.uShow.value = 1 - end * end; const first = nova.seen !== b; nova.seen = b; nova.march.m.blendAlpha = first ? 1 : q < .3 ? .7 : .34; gl.autoClear = first; nova.march.draw(nova.film); gl.autoClear = true;
  // the ring and the shell of radiation
  const d = nova.disc.material.uniforms; d.uAge.value = q; d.uWide.value = 20 + 210 * (1 - Math.exp(-q * 1.5)); d.uShow.value = 1.1 * Math.exp(-q * 1.25) * (1 - smooth(2, 3, q)); nova.disc.visible = q < 3; nova.disc.rotation.set(-1.22, .30 - b.seed * .6, 0);
  const s = nova.shell.material.uniforms; s.uAge.value = q; s.uSize.value = b.R; nova.shell.visible = q < 1.7;
  // light on everything else: blue-white at first, then the colours of the cooling gas
  flare.value = (calm ? .35 : 1) * Math.exp(-(q ** 1.5) * 26); U.uNova.value.set(b.x, b.y, b.z, 2.6 * Math.exp(-q * 2.6) + .85 * Math.exp(-q * .8)); const cool = smooth(.2, 2.2, q); U.uBlast.value.set(lerp(.55, .80, cool), lerp(.78, .34, cool), lerp(1.1, .85, cool)); U.uWave.value.set(b.R * .95, .9 * Math.exp(-q * 1.2));
  bentAt.copy(v).normalize().transformDirection(cam.matrixWorld); dawn.set(bentAt.x, bentAt.y, bentAt.z, 1.0 * Math.exp(-q * 1.5) * (1 - end));
  // the lens: a ring round the front until it reaches you, then a hard shove outwards
  const near = b.R / D, ring = near < .995 ? .5 * Math.tan(Math.asin(near)) / t : 9, past = b.hit === undefined ? 9 : q - b.hit; lens.on = q < 2.4 && !calm;
  g.uShock.value.set(ring, .05 + near * .16, .062 * smooth(0, .1, near) * (near < .995 ? 1 : 0), .3 * Math.exp(-past * 9));
  g.uTone.value.set(1 - .34 * Math.exp(-q * 1.5) * smooth(.02, .14, q) * (1 - smooth(1.8, 2.4, q)), .55 * Math.exp(-q * 1.5) * (1 - flare.value) * (1 - smooth(1.6, 2.4, q)), 0); g.uVeil.value.set(.70, .84, 1, .42 * Math.exp(-past * 11)); // the camera stops down for the flash, then opens up again. The front veils the glass for a moment as it goes by
};
nova.rest = () => { nova.visible = false; lens.on = false; U.uFlare.value = 0; U.uDawn.value.w = 0; U.uWave.value.y = 0; };
