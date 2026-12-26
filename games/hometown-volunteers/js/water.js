// The stream itself: a rope of water that leaves the tip, arcs, frays and breaks into spray.
import * as THREE from 'three';
import { terrGLSL, terrUniforms } from './terrain.js';
import { clamp } from './util.js';
const V3 = THREE.Vector3;
let mat; function jetMat(noise, uTime) { return mat ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...terrUniforms, uN: { value: noise }, uTime },
  vertexShader: terrGLSL + `attribute vec4 aP,aT; attribute vec3 aQ; varying vec4 vQ; varying float vS;
    void main(){ vec4 a=viewMatrix*vec4(aP.x,aP.y+terr(aP.xz),aP.z,1.); vec3 t=(viewMatrix*vec4(aT.xyz,0.)).xyz; vec3 s=normalize(cross(t,-a.xyz)+vec3(1e-6)); float w=max(aP.w,-a.z*.0016); a.xyz+=s*position.x*w; vQ=vec4(position.x,aQ); vS=aT.w; gl_Position=projectionMatrix*a; }`,
  // vQ: across, travelled distance, birth time, fog 0..1
  fragmentShader: `uniform sampler2D uN; uniform float uTime; varying vec4 vQ; varying float vS;
    void main(){ float x=abs(vQ.x), d=vQ.y, f=vQ.w; float n=texture2D(uN,vec2(vQ.x*mix(.10,.9,f)+vQ.z*.37,vQ.z*mix(1.3,.55,f))).r, m=texture2D(uN,vec2(vQ.x*mix(.22,1.9,f)-vQ.z*.21,vQ.z*3.1)).r;
      float br=smoothstep(3.,20.,d); float body=smoothstep(1.,mix(.35,.0,max(br,f)),x+ (n-.5)*mix(.5,1.1,br)); float str=mix(.86,.0,br)+mix(.5,1.5,br)*smoothstep(.32,.72,n*.6+m*.5);
      float a=body*str*vS; float cone=(1.-smoothstep(.55,1.,x+(n-.5)*.5))*(.20+.9*smoothstep(.45,.75,n*.55+m*.5))/(1.+d*.10); a=clamp(mix(a,cone*vS*.62,f),0.,.94);
      vec3 c=mix(vec3(.50,.58,.66),vec3(1.05,1.03,1.),smoothstep(.3,.8,m+.25*(1.-x)))*mix(1.,.85,f); gl_FragColor=vec4(c*a,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); }
// Fog leaves the tip as a hollow cone, so it is drawn as nested cones that sag and fray.
let fogM; const fogMat = (noise, uTime) => fogM ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...terrUniforms, uN: { value: noise }, uTime, uO: { value: new V3() }, uD: { value: new V3() }, uS: { value: new THREE.Vector4() }, uA: { value: 0 } },
  vertexShader: terrGLSL + `uniform vec3 uO,uD; uniform vec4 uS; varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ float L=position.z*uS.x, r=.03+L*uS.y*position.y; vec3 u=normalize(cross(uD,vec3(0.,1.,.01))), v=cross(u,uD); float a=position.x; vec3 o=u*cos(a)+v*sin(a); float t=L/uS.z; vec3 p=uO+uD*L+o*r-vec3(0.,4.9*t*t,0.); vP=vec3(a/6.2832,position.y,L); vN=(viewMatrix*vec4(normalize(o-uD*uS.y),0.)).xyz; vec4 m=viewMatrix*vec4(p.x,p.y+terr(uO.xz),p.z,1.); vV=m.xyz; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform sampler2D uN; uniform float uTime,uA; uniform vec4 uS; varying vec3 vP,vN,vV; void main(){ float d=vP.z, f=abs(dot(normalize(vN),normalize(vV))); float s=texture2D(uN,vec2(vP.x*3.+vP.y*.7,d*.10-uTime*1.9)).r, q=texture2D(uN,vec2(vP.x*9.-vP.y,d*.22-uTime*3.3)).r; float a=smoothstep(.36,.78,s*.55+q*.5)*mix(.95,.42,smoothstep(0.,3.,d)); a*=smoothstep(0.,.25,d)*smoothstep(uS.x,uS.x*.55,d)*mix(.35,1.,smoothstep(.05,.5,f))*uA*smoothstep(.2,1.2,length(vV)); vec3 c=mix(vec3(.55,.62,.69),vec3(1.05,1.03,1.),q); gl_FragColor=vec4(c*a,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }` });
let coneG; const coneGeo = () => { if (coneG) return coneG; const P = [], I = [], S = 30, N = 14; for (const k of [.4, .72, 1]) { const b = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) P.push(j / S * 6.28319, k, i / N); for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = b + i * (S + 1) + j; I.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2); } } coneG = new THREE.BufferGeometry(); coneG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); coneG.setIndex(I); return coneG; };
export class Jet {
  constructor(scene, noise, uTime, max = 90) { this.max = max; this.n = []; const g = this.g = new THREE.BufferGeometry(), N = max * 2, P = new Float32Array(N * 3), I = []; for (let i = 0; i < max; i++) { P[i * 6] = -1; P[i * 6 + 3] = 1; if (i) { const a = i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); this.aP = new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.aT = new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.aQ = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.aP); g.setAttribute('aT', this.aT); g.setAttribute('aQ', this.aQ); g.setIndex(I); g.setDrawRange(0, 0); this.mesh = new THREE.Mesh(g, jetMat(noise, uTime)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh); const fm = this.fm = fogMat(noise, uTime).clone(); fm.uniforms.uTime = uTime; fm.uniforms.uN.value = noise; this.cone = new THREE.Mesh(coneGeo(), fm); this.cone.frustumCulled = false; this.cone.renderOrder = 10; this.cone.visible = false; scene.add(this.cone); this.fa = 0; this.time = 0; this.k = 0; }
  // on: water is flowing. land: how long this water flies before it meets something.
  update(dt, on, o, dir, speed, pt, wind, land = 3) {
    this.time += dt; const L = this.n; this.fa += ((on && pt.fog ? 1 : 0) - this.fa) * Math.min(1, dt * 12); this.cone.visible = this.fa > .02; if (on && pt.fog) { const u = this.fm.uniforms; u.uO.value.copy(o); u.uD.value.copy(dir); const reach = Math.min(speed * land * .8 + .6, 11 - pt.fog * 5); this.len = (this.len || reach) + (reach - (this.len || reach)) * .25; u.uS.value.set(this.len, pt.spread * 1.15, speed * .75, 0); } this.fm.uniforms.uA.value = this.fa; if (pt.fog > .9) { on = false; } for (const q of L) { q.t += dt; const rx = q.v.x - wind[0] * .5, rz = q.v.z - wind[1] * .5, s = Math.hypot(rx, q.v.y, rz) * pt.drag * dt; q.v.x -= rx * s; q.v.y -= q.v.y * s + 9.81 * dt; q.v.z -= rz * s; q.p.addScaledVector(q.v, dt); q.d += q.v.length() * dt; }
    while (L.length && (L.at(-1).t > L.at(-1).life || L.at(-1).p.y < -.1)) L.pop();
    if (on) { this.k -= dt; if (this.k <= 0) { this.k = .016; L.unshift({ p: o.clone(), v: dir.clone().multiplyScalar(speed), t: 0, d: 0, b: this.time, life: land, first: !this.was }); if (L.length > this.max - 1) L.length = this.max - 1; } for (const q of L) if (q.t < .1) q.life = land; } this.was = on;
    let n = 0; const W = (p, tx, ty, tz, w, a, d, b) => { for (let k = 0; k < 2; k++) { const i = n * 2 + k; this.aP.setXYZW(i, p.x, p.y, p.z, w); this.aT.setXYZW(i, tx, ty, tz, a); this.aQ.setXYZ(i, d, b, pt.fog); } n++; }; const wide = d => .017 + d * (pt.fog ? pt.spread * 1.05 : .0105) + (pt.fog ? 0 : d * d * .0004);
    if (on) W(o, dir.x, dir.y, dir.z, .016, 1, 0, this.time); for (let i = 0; i < L.length; i++) { const q = L[i], fade = clamp((q.life - q.t) * 14) * (q.first ? .2 : 1) * (i || on ? 1 : .3); W(q.p, q.v.x, q.v.y, q.v.z, wide(q.d), fade, q.d, q.b); }
    this.g.setDrawRange(0, Math.max(0, n - 1) * 6); this.mesh.visible = n > 1; if (n > 1) for (const a of [this.aP, this.aT, this.aQ]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 2 * a.itemSize); a.needsUpdate = true; }
  }
  stop() { this.n.length = 0; this.mesh.visible = this.cone.visible = false; this.fa = 0; }
}
