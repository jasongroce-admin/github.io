// Thermal camera. It draws the real scene by surface temperature: smoke is invisible to it, glass is a mirror to it,
// and it can only read the outside of a wall. A wall with fire behind it shows because the wall itself gets warm.
import * as THREE from 'three';
import { terrGLSL, terrUniforms } from './terrain.js';
import { clamp, smooth } from './util.js';
const V3 = THREE.Vector3, M = new THREE.Matrix4(), W = 256, H = 192;
export const surfaceT = c => { // what the outside of this patch would read, in Celsius
  const o = c.obj; if (c.mat === 'glass') return c.broken || c.fallen ? Math.max(18, o?.gasT || 18) : Math.max(c.T, 18 + ((o?.gasT || 18) - 18) * .3); let t = Math.max(c.T, c.on ? 480 + c.I * 260 : 0, 18 + Math.max(0, c.core - 60) * .55);
  if (o?.enclosed && !c.inner && o.gasT > 30) { let r = 0; for (const i of c.room || []) r = Math.max(r, i.I); const up = c.role === 'roof' || c.role === 'tri' ? 1 : clamp((c.p[1] - .3) / 2.6); t = Math.max(t, 18 + (o.gasT - 18) * (c.fallen || c.pulled ? .8 : .27) * (.35 + .65 * up) * (.3 + .7 * r)); } if (c.wet > .15 && !c.on) t = Math.min(t, 18 + (t - 18) * .35); return t; };
export class Thermal {
  constructor(G) {
    this.G = G; this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter }); this.cam = new THREE.PerspectiveCamera(46, W / H, .1, 300); this.t = 0; this.spot = 18;
    // everything that is not on fire: air temperature, a little warmer where the sun has been on it
    this.cold = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...terrUniforms, uSun: { value: G.sunDir } }, vertexShader: terrGLSL + `attribute vec4 aFx; varying vec3 vN; varying float vD, vM, vGone; varying vec3 vW;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ vGone=(aFx.w>.62&&aFx.x>.01)?1.:0.; vM=0.;
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #ifdef USE_SKINNING
        vM=1.;
      #endif
      vec4 p=vec4(transformed,1.); vec3 nn=objectNormal;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p; nn=mat3(instanceMatrix)*nn;
      #endif
      p=modelMatrix*p; vW=p.xyz; vN=normalize(mat3(modelMatrix)*nn+1e-6); p.y+=terr(p.xz); p=viewMatrix*p; vD=-p.z; gl_Position=projectionMatrix*p; }`,
      fragmentShader: `uniform vec3 uSun; varying vec3 vN,vW; varying float vD,vM,vGone; void main(){ if(vGone>.5) discard; float s=dot(normalize(vN),uSun); float t=13.+7.*max(0.,s)+3.*vN.y+sin(vW.x*3.1+vW.y*5.)*.35+sin(vW.z*2.7-vW.y*3.)*.35; if(vM>.5) t=29.+3.*vN.y; if(vW.y<.06) t=12.5+sin(vW.x*.9)*sin(vW.z*1.1)*.9; t=mix(t,9.,1.-exp(-vD*.012)); gl_FragColor=vec4(t,0.,0.,1.); }` });
    // heated patches, one quad each, shaded across toward their neighbors so walls show a real gradient and the studs behind them
    const n = this.max = 900, g = this.g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), A = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.aT = A('aT', 4); this.aK = A('aK', 3); this.aC = A('aC', 3); this.aU = A('aU', 3); this.aV = A('aV', 3); g.instanceCount = 0;
    this.hot = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { ...terrUniforms }, vertexShader: terrGLSL + `attribute vec4 aT; attribute vec3 aK,aC,aU,aV; varying float vT,vK; varying vec2 vQ; varying vec3 vP; void main(){ vec2 q=position.xy; vQ=q; vK=aK.x; vT=aT.x+q.x*aT.y+q.y*aT.z+(q.y*q.y+q.x*q.x)*aT.w; vec3 p=aC+aU*q.x+aV*q.y; vP=vec3(dot(p,normalize(aU)),p.y,0.); float tH=terr(aC.xz); p.y+=tH; vec4 m=viewMatrix*vec4(p,1.); if(aK.y>.5){ float s=aK.z; m=viewMatrix*vec4(aC.x,aC.y+tH,aC.z,1.); m.xy+=q*s; } vK=aK.y>.5?2.:aK.x; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying float vT,vK; varying vec2 vQ; varying vec3 vP; void main(){ float t=vT; if(vK>1.5){ float d=length(vQ)*2.; if(d>1.) discard; t*=1.-d*.55; if(t<40.) discard; } else if(vK>.5&&t<330.){ float s=smoothstep(.40,.47,abs(fract(vP.x/.4064)-.5)); t-=(t-16.)*.20*s; } gl_FragColor=vec4(t,0.,0.,1.); }` })); this.hot.frustumCulled = false; this.hot.visible = false; G.scene.add(this.hot); this.hot.userData.tic = 1;
    const f = this.view = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uT: { value: this.rt.texture }, uR: { value: new THREE.Vector2(12, 60) }, uTime: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }',
      // Gray up to 500 F, then the yellow, orange and red bands in common use (500, 800 and 1,000 F).
      fragmentShader: `uniform sampler2D uT; uniform vec2 uR; uniform float uTime; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uTime*7.13)*43758.5453); } void main(){ vec2 px=1./vec2(${W}.,${H}.); float t=texture2D(uT,vU).r*.5+.125*(texture2D(uT,vU+px*vec2(1.,0.)).r+texture2D(uT,vU-px*vec2(1.,0.)).r+texture2D(uT,vU+px*vec2(0.,1.)).r+texture2D(uT,vU-px*vec2(0.,1.)).r); t+=(h(floor(vU*vec2(${W}.,${H}.)))-.5)*min(60.,uR.y-uR.x)*.05+(h(vec2(floor(vU.y*${H}.),1.))-.5)*min(60.,uR.y-uR.x)*.015;
        float g=.07+.33*smoothstep(4.,36.,t)+.56*pow(clamp((t-34.)/(uR.y-30.),0.,1.),.8); vec3 c=vec3(g); float F=t*1.8+32.; vec3 y=mix(vec3(1.,.93,.45),vec3(1.,.80,.05),smoothstep(500.,780.,F)), o=mix(vec3(1.,.60,.05),vec3(1.,.36,.02),smoothstep(800.,1000.,F)), r=mix(vec3(.95,.12,.04),vec3(.62,.0,.02),smoothstep(1000.,1500.,F)); c=mix(c,y,smoothstep(485.,515.,F)); c=mix(c,o,smoothstep(785.,815.,F)); c=mix(c,r,smoothstep(985.,1015.,F)); gl_FragColor=vec4(c,1.);
      }` })); f.frustumCulled = false; this.vs = new THREE.Scene(); this.vs.add(f); this.vc = new THREE.Camera(); this.el = document.getElementById('tic');
  }
  collect() { // hot patches facing the camera
    const G = this.G, c0 = this.cam.position; let n = 0; const put = (t, dx, dy, q, k, s, sz, c, u, v) => { if (n >= this.max) return; this.aT.setXYZW(n, t, dx, dy, q); this.aK.setXYZ(n, k, s, sz); this.aC.setXYZ(n, ...c); this.aU.setXYZ(n, ...u); this.aV.setXYZ(n, ...v); n++; }; const L = [];
    for (const o of G.inc.objs) { if (Math.hypot(o.c[0] - c0.x, o.c[2] - c0.z) > 90) continue; for (const c of o.cells) c.ts = c.inner ? c.on ? 520 + c.I * 260 : Math.max(c.T, c.core * .8, o.gasT * .55) : surfaceT(c); for (const c of o.cells) { if (c.inner) { if (c.ts > 60 && !c.gone) put(c.ts, 0, 0, 0, 0, 1, 2.3, c.p, [1, 0, 0], [0, 1, 0]); continue; } if (c.ts < 21 && !c.up.some(b => b.ts > 24)) continue; const p = c.panel; if (!p) { put(c.ts, 0, 0, 0, 0, 1, o.type === 'car' ? 1.7 : 1.5, c.p, [1, 0, 0], [0, 1, 0]); continue; } if (c.fallen && c.role !== 'win' && c.role !== 'door') continue; const av = (B, f) => { let s = 0, k = 0; for (const b of B) if (!f || f(b)) { s += b.ts ?? c.ts; k++; } return k ? (s / k + c.ts) / 2 : c.ts; }, sd = b => (b.p[0] - c.p[0]) * p.u[0] + (b.p[1] - c.p[1]) * p.u[1] + (b.p[2] - c.p[2]) * p.u[2], ok = b => b.mat !== 'glass' && !b.fallen, gl = c.mat === 'glass', r = gl ? c.ts : av(c.side, b => ok(b) && sd(b) > 0), l = gl ? c.ts : av(c.side, b => ok(b) && sd(b) < 0), up = gl ? c.ts : av(c.up, ok), dn = gl ? c.ts : av(c.down, ok); L.push([c, p, r - l, up - dn]); } }
    for (const [c, p, dx, dy] of L) { const s = c.role === 'tri' ? .72 : 1.01; put(c.ts, dx, dy, 0, c.role === 'wall' && !c.pulled ? 1 : 0, 0, 0, p.c, p.u.map(v => v * p.su * s), p.v.map(v => v * p.sv * s)); }
    this.g.instanceCount = n; for (const a of [this.aT, this.aK, this.aC, this.aU, this.aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  read() { // the spot in the middle of the screen
    const G = this.G, d = new V3(0, 0, -1).applyQuaternion(this.cam.quaternion), o = this.cam.position; let p = [o.x, o.y, o.z], best = null, dist = 30; for (let t = .4; t < 30; t += .5) { const q = [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t], h = q[1] < 0 ? { p: q } : G.inc.hit(...p, ...q, true); if (h) { best = h; dist = t; break; } p = q; } const c = best?.cell; this.cell = c || null; this.dist = dist; const t = c ? c.ts ?? surfaceT(c) : best?.obj?.gasT ?? 15; this.spot += (t - this.spot) * .5; return this.spot;
  }
  say() { const c = this.cell, F = this.spot * 1.8 + 32, d = Math.round(this.dist * 3.28); if (this.dist > 14) return `Too far for a true reading (${d} ft). Get closer`; if (!c) return 'Reads surfaces only, not the air'; if (c.on || F > 900) return 'Flame'; if (c.role === 'win' && c.broken && F > 300) return 'Hot gas coming out the opening'; if (c.pulled || c.open) return F > 200 ? 'Open and still hot. Needs water' : 'Open and cooling'; if (F > 160 && (c.role === 'wall' || c.role === 'roof' || c.role === 'tri')) return 'Warm wall. Likely fire behind it, check from another side'; if (c.wet > .15) return 'Wet surface reads cool. It can hide heat'; if (c.mat === 'glass') return 'Glass reflects. It hides what is behind it'; return F > 105 ? 'Warmer than it should be' : 'Normal'; }
  update(dt) { // about 12 pictures a second, the way a real one stutters
    const G = this.G, R = G.renderer; this.t -= dt; const c = this.cam; c.position.copy(G.view3 ? G.me.eye : G.cam.position); c.quaternion.copy(G.cam.quaternion); c.updateMatrixWorld(); if (this.t <= 0) {
      this.t = .083; this.collect(); this.read(); const S = G.scene, off = []; for (const o of S.children) { if (!o.visible || o === this.hot) continue; const m = o.material; if (o === G.me.root || m && (m.transparent || m.isShaderMaterial || o === G.blades) || o.isLight && false) { o.visible = false; off.push(o); } } this.hot.visible = true; const bg = S.background, au = R.shadowMap.autoUpdate, fog = S.fog; S.background = null; S.fog = null; R.shadowMap.autoUpdate = false; const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setRenderTarget(this.rt); R.setClearColor(new THREE.Color(-8, 0, 0), 1); R.clear(); const mats = this.hot.material; S.overrideMaterial = this.cold; this.hot.visible = false; R.autoClear = false; R.render(S, c); S.overrideMaterial = null; const vis = []; for (const o of S.children) if (o.visible && o !== this.hot) { o.visible = false; vis.push(o); } this.hot.visible = true; R.render(S, c); this.hot.visible = false; for (const o of vis) o.visible = true; for (const o of off) o.visible = true; R.autoClear = true; R.setRenderTarget(null); R.setClearColor(cc, ca); S.background = bg; S.fog = fog; R.shadowMap.autoUpdate = au; void mats;
      { let k = null; for (const o of G.inc.objs) for (const c of o.cells) if (!c.fallen && !c.inner && c.core > 190 && (!k || c.core > k.core)) k = c; G.hotAt = k ? { x: k.p[0], y: k.p[1] + .4, z: k.p[2] } : null; } let hi = 34; for (let i = 0; i < this.g.instanceCount; i++) hi = Math.max(hi, this.aT.getX(i)); const u = this.view.material.uniforms.uR.value; const top = clamp(hi * .8, 60, 260); u.x += (Math.min(9, top * .08) - u.x) * .2; u.y += (top - u.y) * .2; }
    const r = this.el.getBoundingClientRect(); if (r.width < 4) return; this.view.material.uniforms.uTime.value = Math.floor(G.time * 12) % 97; const y = innerHeight - r.bottom; R.setViewport(r.left, y, r.width, r.height); R.setScissor(r.left, y, r.width, r.height); R.setScissorTest(true); R.autoClear = false; R.render(this.vs, this.vc); R.autoClear = true; R.setScissorTest(false); R.setViewport(0, 0, innerWidth, innerHeight);
  }
}
void smooth; void M;
