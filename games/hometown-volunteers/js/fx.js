// Flames, smoke, steam, water streaks, sparks, sky and fire light.
import * as THREE from 'three';
import { shared } from './materials.js';
import { terrGLSL, terrUniforms } from './terrain.js';
import { clamp, lerp } from './util.js';

export class Puffs { // sorted camera-facing sprites: 0 flame, 1 smoke or steam
  constructor(scene, noise, max) {
    this.max = max; this.n = 0; this.p = Array.from({ length: max }, () => ({ on: false })); this.free = this.p.map((_, i) => i);
    const g = this.g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = A('aP', 4); this.aD = A('aD', 4); this.aC = A('aC', 4); g.instanceCount = 0;
    this.u = { ...terrUniforms, uN: { value: noise }, uTime: shared.uTime, uSun: { value: new THREE.Color(1, .8, .6) }, uFog: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: terrGLSL + `attribute vec4 aP,aD,aC; varying vec2 vU; varying vec4 vD,vC; varying float vZ;
        void main(){ vU=uv; vD=aD; vC=aC; vec4 mv=viewMatrix*vec4(aP.x,aP.y+terr(aP.xz),aP.z,1.); float s=aP.w; vec2 q=position.xy;
          if(aD.x<.5){ q.y=(q.y+.5)*1.9-.35; q.x*=1.35; vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; vec3 rt=normalize(cross(up,vec3(0.,0.,1.))+vec3(1e-4,0.,0.)); mv.xyz+=(rt*q.x+up*q.y)*s; mv.xyz+=normalize(-mv.xyz)*.35; }
          else { float a=aD.y*6.28+aD.z*.9*(aD.y-.5); mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); mv.xy+=r*q*s; }
          vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uN; uniform float uTime; uniform vec3 uSun,uFog; varying vec2 vU; varying vec4 vD,vC; varying float vZ;
        void main(){ vec2 c=vU-.5; float near=smoothstep(.25,1.4,vZ);
          if(vD.x<.5){ // flame: vD = type, seed, age, heat. rising, torn tongues
            float t=uTime*(.75+vD.y*.4)+vD.y*17.; float w=texture2D(uN,vec2(vU.x*.32+vD.y*7.,vU.y*.26-t*.52)).r-.5; float w2=texture2D(uN,vec2(vU.x*.8+vD.y*3.,vU.y*.55-t*.95)).g-.5;
            float n3=texture2D(uN,vec2(vU.x*1.7+vD.y*5.,vU.y*1.05-t*1.35)).a-.5; float u=vU.y, x=c.x+(w*.55+w2*.22)*(.1+u*1.2);
            float d=.62+w*1.05+w2*.75+n3*.42-u*(1.02+w2*.6)-x*x*(5.2+u*7.); d*=smoothstep(0.,.24,u+w2*.12)*smoothstep(.5,.36,abs(c.x)); float body=smoothstep(.03,.36,d)*sin(clamp(vD.z*.94+.06,0.,1.)*3.14); if(body<.012) discard;
            float h=clamp(d*1.55-u*.35+w2*.35,0.,1.)*vD.w; vec3 col=mix(vec3(.42,.035,.004),vec3(1.25,.27,.018),smoothstep(.04,.42,h)); col=mix(col,vec3(1.9,.86,.16),smoothstep(.40,.95,h));
            float a=body*near*vC.a; gl_FragColor=vec4(col*a*.92,a*.72); }
          else { float r=length(c)*2.; vec4 n=texture2D(uN,vU*.42+vec2(vD.y*5.,vD.y*9.)); float m=n.r*.62+n.g*.38; float d=smoothstep(1.,.12,r+(.52-m)*1.15); if(d<.01) discard;
            vec2 q=vU*.42+vec2(vD.y*5.,vD.y*9.); float lit=clamp(.5+(texture2D(uN,q+vec2(0.,.035)).r-n.r)*-2.4+c.y*.75,0.,1.);
            vec3 col=vC.rgb*mix(.46,1.18,lit)*mix(vec3(1.),uSun,lit*.55); col+=vec3(1.5,.42,.06)*vD.w*smoothstep(.45,1.,m)*(1.-r*.6); col=mix(uFog,col,exp(-vZ*.0016));
            float a=d*vC.a*near; gl_FragColor=vec4(col*a,a); }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh); this.order = [];
  }
  add(type, x, y, z, vx, vy, vz, size, grow, life, r, g, b, a, heat = 0) {
    const i = this.free.pop(); if (i === undefined) return; const p = this.p[i];
    p.on = true; p.i = i; p.type = type; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.life = life; p.t = 0; p.r = r; p.gr = g; p.b = b; p.a = a; p.heat = heat; p.seed = Math.random();
  }
  get full() { return this.free.length < this.max * .08; }
  update(dt, wind, cam) {
    const o = this.order; o.length = 0;
    for (const p of this.p) { if (!p.on) continue; p.t += dt; if (p.t >= p.life) { p.on = false; this.free.push(p.i); continue; }
      const k = p.type ? 1 - Math.exp(-dt * .9) : 0; p.vx += (wind[0] - p.vx) * k; p.vz += (wind[1] - p.vz) * k; p.vy *= 1 - (p.type ? .22 : .0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt;
      p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; o.push(p); }
    o.sort((a, b) => b.d - a.d); let i = 0;
    for (const p of o) { const u = p.t / p.life, a = p.type ? p.a * Math.min(1, u * 7) * (1 - u) ** 1.25 : p.a; this.aP.setXYZW(i, p.x, p.y, p.z, p.s); this.aD.setXYZW(i, p.type, p.seed, p.type ? p.t : u, p.type ? p.heat * Math.max(0, 1 - u * 5) : p.heat); this.aC.setXYZW(i, p.r, p.gr, p.b, a); i++; }
    this.g.instanceCount = i; for (const a of [this.aP, this.aD, this.aC]) { a.clearUpdateRanges(); a.addUpdateRange(0, i * 4); a.needsUpdate = true; }
  }
}
export class Streaks { // water drops and sparks, stretched along their motion
  constructor(scene, max) {
    this.max = max; this.p = []; const g = this.g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.aA = A('aA', 4); this.aB = A('aB', 4); this.aC = A('aC', 4); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...terrUniforms }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: terrGLSL + `attribute vec4 aA,aB,aC; varying vec2 vU; varying vec4 vC; varying float vK; void main(){ vU=uv; vC=aC; vK=aB.w; float tH=terr(aA.xz); vec3 a=(viewMatrix*vec4(aA.x,aA.y+tH,aA.z,1.)).xyz,b=(viewMatrix*vec4(aB.x,aB.y+tH,aB.z,1.)).xyz; vec3 d=b-a; vec3 s=normalize(cross(d,mix(a,b,.5))+vec3(1e-5)); float w=max(aA.w,-a.z*.0011); vec3 p=mix(a,b,uv.y)+s*(uv.x-.5)*w; gl_Position=projectionMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK; void main(){ float x=abs(vU.x-.5)*2.; float a=(1.-x*x)*smoothstep(0.,.18,vU.y)*smoothstep(1.,.7,vU.y)*vC.a; vec3 c=vC.rgb*(1.+.5*pow(1.-x,3.)); gl_FragColor=vec4(c*a,a*vK);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 11; scene.add(this.mesh);
  }
  add(o) { if (this.p.length < this.max) this.p.push({ t: 0, drag: .05, grav: 9.81, w: .02, len: .045, a: 1, k: 1, ...o }); }
  update(dt, wind) {
    let n = 0; const P = this.p; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t > p.life || p.y < (p.low || 0)) { P[i] = P[P.length - 1]; P.pop(); continue; }
      const rx = p.vx - wind[0] * (p.spark ? 1 : .5), rz = p.vz - wind[1] * (p.spark ? 1 : .5), s = Math.hypot(rx, p.vy, rz) * p.drag * dt; p.vx -= rx * Math.min(1, s); p.vy -= p.vy * Math.min(1, s) + p.grav * dt; p.vz -= rz * Math.min(1, s); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
    for (const p of P) { const w = p.w * (1 + p.t * (p.spread || 0)), L = p.len; this.aA.setXYZW(n, p.x - p.vx * L, p.y - p.vy * L, p.z - p.vz * L, w); this.aB.setXYZW(n, p.x, p.y, p.z, p.k); const f = p.a * Math.min(1, (p.life - p.t) * 5 + .15); this.aC.setXYZW(n, p.r, p.g, p.b, f); n++; }
    this.g.instanceCount = n; for (const a of [this.aA, this.aB, this.aC]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}
export class Decals { // wet ground and scorch, newest replaces oldest
  constructor(scene, noise, max, color, opacity) {
    const m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: .42, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -.6, polygonOffsetUnits: -14 }); m.onBeforeCompile = s => { s.uniforms.uN = { value: noise }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ=uv-.5; vW=(instanceMatrix*vec4(position,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; varying vec2 vW; uniform sampler2D uN;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a*=smoothstep(.5,.2,length(vQ)+(texture2D(uN,vW*.19).r-.5)*.5);'); };
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, max); this.m.count = 0; this.m.frustumCulled = false; this.m.receiveShadow = true; this.i = 0; this.max = max; this.r = []; scene.add(this.m); this.M = new THREE.Matrix4();
  }
  add(x, z, s, cap = 3.2) { for (let k = 0; k < this.r.length; k++) { const q = this.r[k]; if (Math.hypot(q[0] - x, q[1] - z) < q[2] * .28) { q[2] = Math.min(cap, q[2] + .02); this.set(k); return; } } const i = this.i++ % this.max; this.r[i] = [x, z, s]; this.m.count = Math.min(this.max, this.i); this.set(i); }
  set(i) { const [x, z, s] = this.r[i]; this.m.setMatrixAt(i, this.M.makeScale(s, 1, s).setPosition(x, .075 + (i % 20) * .0006, z)); this.m.instanceMatrix.needsUpdate = true; }
}
export function makeSky(scene, noise, sun, night = 0, photo = null) {
  const u = { uN: { value: noise }, uSun: { value: sun.clone().normalize() }, uTime: shared.uTime, uNight: { value: night }, uGray: { value: 0 }, uSky: { value: photo } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 20), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
    fragmentShader: `${photo ? '#define PHOTO' : ''}
      varying vec3 vD; uniform sampler2D uN,uSky; uniform vec3 uSun; uniform float uTime,uNight,uGray; void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); float s=max(dot(d,uSun),0.);
      vec3 zen=vec3(.105,.235,.52), mid=vec3(.36,.52,.74), hor=vec3(.70,.79,.88); vec3 c=mix(mid,zen,smoothstep(.06,.62,h)); c=mix(mix(hor,vec3(.63,.66,.72),1.-smoothstep(-.5,.9,dot(normalize(d.xz+1e-4),normalize(uSun.xz)))),c,smoothstep(-.02,.24,h));
      c+=vec3(1.,.93,.82)*pow(s,7.)*.16+vec3(1.,.8,.55)*pow(s,90.)*.7+vec3(12.,9.,6.)*smoothstep(.99993,.99997,s);
      #ifdef PHOTO
        { float az=atan(d.z,d.x)-atan(uSun.z,uSun.x); vec3 p=pow(textureLod(uSky,vec2(az/6.2831853+.5,clamp(asin(clamp(d.y,0.,1.))/1.5707963,.001,.999)),0.).rgb,vec3(2.2)); p=min(p/max(1.-p,.03),vec3(14.)); c=mix(p,vec3(.60,.69,.80),.55*exp(-h*13.)); c+=vec3(12.,9.,6.)*smoothstep(.99993,.99997,s); }
      #else
      if(h>.015){ vec2 q=d.xz/(h+.13)*.085+uTime*.00045; float n=texture2D(uN,q).r*.6+texture2D(uN,q*2.7).g*.4; float k=smoothstep(.50,.76,n)*smoothstep(.015,.17,h); float n2=texture2D(uN,q+uSun.xz*.012).r; vec3 cl=mix(vec3(.66,.70,.76),vec3(1.22,1.2,1.18),clamp(.55+(n-n2)*3.5+pow(s,3.)*.6,0.,1.)); c=mix(c,cl,k*.82); }
      #endif
      float a=atan(d.z,d.x); float t=.010+.013*texture2D(uN,vec2(a*1.1,.3)).r+.007*texture2D(uN,vec2(a*7.,.7)).g; c=mix(c,vec3(.175,.185,.165)+vec3(.20,.13,.08)*pow(s,3.),smoothstep(t,t-.0035,d.y));
      { float n=texture2D(uN,d.xz/(h+.22)*.06+uTime*.0009).r*.6+texture2D(uN,d.xz/(h+.22)*.17+uTime*.0014).g*.4; vec3 g=mix(vec3(.50,.54,.58),vec3(.27,.31,.36),smoothstep(.0,.7,h))*(.72+n*.62); c=mix(c,mix(g,vec3(.17,.18,.18),smoothstep(t,t-.0035,d.y)),uGray); }
      c=mix(c,vec3(.012,.018,.036)+c*.022,uNight); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = -10; m.userData.u = u; scene.add(m); return m;
}
export class FireLights { // a few real lights that follow the biggest flames
  constructor(scene, n) { this.l = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xff8c40, 0, 34, 1.7); scene.add(l); l.userData = { p: new THREE.Vector3(), i: 0 }; return l; }); }
  update(dt, em, cam, t) {
    const best = em.filter(e => e.lit > 5).sort((a, b) => b.lit / (40 + (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2) - a.lit / (40 + (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2)); const used = [];
    for (const l of this.l) { const e = best.find(e => used.every(u => Math.hypot(u.x - e.x, u.z - e.z) > 5)); const u = l.userData; if (e) { used.push(e); u.p.set(e.x, e.y + .5, e.z); if (u.i < 1) l.position.copy(u.p); u.i = lerp(u.i, Math.min(60, 9 + e.lit * .1), Math.min(1, dt * 3)); } else u.i *= 1 - Math.min(1, dt * 3); l.position.lerp(u.p, Math.min(1, dt * 2)); l.intensity = u.i * (.8 + .13 * Math.sin(t * 11 + l.id) + .11 * Math.sin(t * 23.7 + l.id * 3)); }
    const f = this.fill, l = this.l[0]; if (f && !used.length) { l.color.setHex(f.c || 0xfff0de); l.position.copy(f.p); l.intensity = f.i; l.userData.i = 0; this.lent = true; } else if (this.lent) { l.color.setHex(0xff8c40); l.intensity = 0; this.lent = false; } // a soft light in front of a face, lent when nothing burns
  }
}
