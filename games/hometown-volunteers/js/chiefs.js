// The two people who train you, as talking heads. They have titles only, no names.
import * as THREE from 'three';
import { Person } from './person.js';
import { H } from './human.js';
import { uTerO } from './terrain.js';
import { CHIEFS } from './looks.js';
export class Faces {
  constructor(renderer, env) {
    this.R = renderer; const S = this.s = new THREE.Scene(); S.environment = env || null; S.environmentIntensity = .5; S.background = new THREE.Color(0x39434a); S.add(new THREE.HemisphereLight(0xe6eef5, 0x5b5044, 1.0)); const k = new THREE.DirectionalLight(0xfff0dd, 2.6), r = new THREE.DirectionalLight(0xbfd6ff, 1.6); k.position.set(1.4, 2.6, 2.4); r.position.set(-2, 2.2, -1.6); S.add(k, r); this.c = new THREE.PerspectiveCamera(24, 1, .1, 10); this.p = {}; this.open = 0; this.t = 0;
  }
  get(who) { if (this.p[who]) return this.p[who]; const p = this.p[who] = new Person(this.s, 'civilian', { look: CHIEFS[who] }); p.place(0, 0, 0); p.act = 'idle'; for (let i = 0; i < 20; i++) p.update(.05); this.own(p); return p; }
  // The talking head gets its own copy of every material. Sharing them with the people in town made the renderer switch
  // each one between two sets of lights twice a picture, which is what stuttered whenever a chief spoke.
  own(p) { const M = new Map(), copy = m => { if (!M.has(m)) { const q = m.clone(); q.defines = { ...m.defines }; for (const k of ['onBeforeCompile', 'customProgramCacheKey']) if (Object.prototype.hasOwnProperty.call(m, k)) q[k] = m[k]; M.set(m, q); } return M.get(m); }; p.root.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material); }); }
  // Built while the page loads, so the first words do not wait for it.
  warm(who) { const p = this.get(who); this.R.setRenderTarget(null); this.R.compile(this.s, this.c); void p; }
  // Draws one chief straight into the hole left in the card.
  draw(el, who, dt, talking) {
    if (!CHIEFS[who]) return; const b = el.getBoundingClientRect(); if (b.width < 8) return; const p = this.get(who), R = this.R; if (p.skins.some(m => m.material.map && !m.material.map.image)) return; // the pictures are still loading
    for (const k in this.p) this.p[k].root.visible = this.p[k] === p; this.t += dt;
    p.watch = { x: Math.sin(this.t * .4) * .25, z: 4 }; p.update(dt); const T = this.t, want = typeof talking === 'number' ? talking * 1.25 : talking ? Math.max(0, .35 + .4 * Math.sin(T * 13.1) + .35 * Math.sin(T * 21.7 + 1) + .2 * Math.sin(T * 7.3)) * (Math.sin(T * 1.9) > -.86 ? 1 : 0) : 0; this.open += (Math.min(1, want) - this.open) * Math.min(1, dt * 18); const jaw = p.rig.bones[H.id.jaw]; this.j ??= jaw.quaternion.clone(); jaw.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.open * .17); p.root.updateMatrixWorld(true);
    const e = p.eye, c = this.c; c.aspect = b.width / b.height; c.updateProjectionMatrix(); this.fx = this.fx === undefined ? e.x : this.fx + (e.x - this.fx) * .1; c.position.set(this.fx + .16, e.y + .0, e.z + .98); c.lookAt(this.fx, e.y - .045, e.z - .05);
    const y = uTerO.value.y, H2 = innerHeight; uTerO.value.y = 0; const au = R.shadowMap.autoUpdate, ac = R.autoClear; R.shadowMap.autoUpdate = false; R.setRenderTarget(null); R.setViewport(b.left, H2 - b.bottom, b.width, b.height); R.setScissor(b.left, H2 - b.bottom, b.width, b.height); R.setScissorTest(true); R.autoClear = true; R.render(this.s, c); R.setScissorTest(false); R.setViewport(0, 0, innerWidth, H2); R.shadowMap.autoUpdate = au; R.autoClear = ac; uTerO.value.y = y;
  }
}
