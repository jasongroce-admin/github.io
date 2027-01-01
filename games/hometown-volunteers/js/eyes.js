// Eyes made to be looked at closely: a dished iris with fibers and a dark rim, a clear cornea bulging over it,
// a white with fine veins. Each eye turns on its own, because in a real check you look at one and then the other.
import * as THREE from 'three';
import { canvasTex, clamp, lerp, smooth } from './util.js';
import { H } from './human.js';

const TAU = Math.PI * 2, IRIS = .43, rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const ring = th => th <= .56 ? th / .56 * .32 : .32 + (th - .56) / (Math.PI - .56) * .18; // most of the picture goes to the front

function paint(color, red, pupil) {
  return canvasTex(1024, 1024, (g, w) => {
    const c = w / 2, R = ring(IRIS) * w, r = rnd(77), base = new THREE.Color(color), css = (q, k, a = 1) => { const m = q.clone().multiplyScalar(k); return `rgba(${[m.r, m.g, m.b].map(v => clamp(v < .0031 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255 | 0).join()},${a})`; };
    const s = g.createRadialGradient(c, c, R, c, c, w / 2); s.addColorStop(0, red > .5 ? '#ecd0c8' : '#efece7'); s.addColorStop(.35, red > .5 ? '#dfa89c' : '#e8e0d9'); s.addColorStop(1, '#c98d80'); g.fillStyle = s; g.fillRect(0, 0, w, w); g.lineCap = 'round';
    for (let i = 0; i < 46 + 90 * red; i++) { let a = r() * TAU, d = w * (.49 - r() * .05); const end = R + w * (.012 + r() * (.10 - .065 * red)), al = .16 + red * (.22 + .4 * r()); g.strokeStyle = `rgba(${165 + r() * 40 | 0},${38 + r() * 30 | 0},${34 + r() * 24 | 0},${al})`; let lw = 1 + r() * 2.2 + red * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); while (d > end) { a += (r() - .5) * .10; d -= w * .012; g.lineTo(c + Math.cos(a) * d, c + Math.sin(a) * d); if (r() < .12) { g.lineWidth = lw; g.stroke(); lw *= .7; g.beginPath(); g.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); } } g.lineWidth = Math.max(.6, lw); g.stroke(); }
    // iris: dark outside, fibers running in, a lighter collar round the pupil
    const P = R * pupil, q = g.createRadialGradient(c, c, P * .8, c, c, R * 1.05); q.addColorStop(0, css(base, .55)); q.addColorStop(.22, css(base.clone().lerp(new THREE.Color('#9a6a34'), .35), 1.25)); q.addColorStop(.5, css(base, 1.05)); q.addColorStop(.82, css(base, .75)); q.addColorStop(.94, css(base, .22)); q.addColorStop(1, css(base, .1, 0)); g.fillStyle = q; g.beginPath(); g.arc(c, c, R * 1.05, 0, TAU); g.fill();
    for (let i = 0; i < 620; i++) { const a = r() * TAU, d0 = lerp(P, R, r() * .35), d1 = lerp(P, R, .5 + r() * .46), k = r() < .55 ? 1.9 + r() : .25 + r() * .3; g.strokeStyle = css(base, k, .13 + r() * .22); g.lineWidth = .8 + r() * 2.4; const b = a + (r() - .5) * .07; g.beginPath(); g.moveTo(c + Math.cos(a) * d0, c + Math.sin(a) * d0); g.quadraticCurveTo(c + Math.cos((a + b) / 2 + (r() - .5) * .05) * (d0 + d1) / 2, c + Math.sin((a + b) / 2) * (d0 + d1) / 2, c + Math.cos(b) * d1, c + Math.sin(b) * d1); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = lerp(P, R, .3 + r() * .4); g.fillStyle = css(base, .28, .22); g.beginPath(); g.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, 4 + r() * 8, 2 + r() * 4, a, 0, TAU); g.fill(); }
    const e = g.createRadialGradient(c, c, P * .86, c, c, P * 1.1); e.addColorStop(0, '#030303'); e.addColorStop(.6, '#050404'); e.addColorStop(1, 'rgba(8,6,5,0)'); g.fillStyle = e; g.beginPath(); g.arc(c, c, P * 1.1, 0, TAU); g.fill();
  }, { repeat: false });
}
// One ball: rings from the front pole back. depth(th) gives the distance from the center.
function ball(c, r, depth, last, seg, rows) { const P = [], N = [], U = [], I = []; for (let i = 0; i <= rows; i++) { const t = i / rows, th = last * (.25 * t + .75 * t * t), d = r * depth(th), u = ring(th); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, x = Math.sin(th) * Math.cos(a), y = Math.sin(th) * Math.sin(a), z = Math.cos(th); P.push(c.x + x * d, c.y + y * d, c.z + z * d); N.push(x, y, z); U.push(.5 + Math.cos(a) * u, .5 + Math.sin(a) * u); if (i && j) { const q = i * (seg + 1) + j; I.push(q - seg - 2, q - 1, q, q - seg - 2, q, q - seg - 1); } } } return { P, N, U, I }; }
const iris = th => th < IRIS ? lerp(.80, 1, smooth(.0, 1, (th / IRIS) ** 4)) * lerp(1, 1.0, th) : 1, horn = th => 1.008 + .07 * smooth(IRIS + .10, .10, th);
const cx0 = a => Math.cos(a) * .3 + .7;
export class Eyes {
  constructor(face, color) {
    const m = face.m, T = face.p.part, old = T.eyes, id = H.id.head; this.color = color || '#5b4630'; this.m = m; this.set = []; this.c = { L: m.eye.L.clone().setZ(m.front.L - m.r * 1.075), R: m.eye.R.clone().setZ(m.front.R - m.r * 1.075) }; this.red = 0; this.pupil = { L: .38, R: .38 }; old.visible = false;
    for (const s of 'LR') for (const clear of [0, 1]) {
      const c = this.c[s], b = clear ? ball(c, m.r, horn, 1.3, 48, 26) : ball(c, m.r, iris, 1.75, 56, 40), g = new THREE.BufferGeometry(), n = b.P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2)); g.setIndex(b.I); if (clear) { g.computeVertexNormals(); b.N = [...g.attributes.normal.array]; } else g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4); for (let i = 0; i < n; i++) { SI[i * 4] = id; SW[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
      const mt = clear ? new THREE.MeshPhysicalMaterial({ color: 0, roughness: .035, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .10 }) : new THREE.MeshStandardMaterial({ roughness: .55, vertexColors: true });
      const q = new THREE.SkinnedMesh(g, mt); q.frustumCulled = false; q.receiveShadow = true; q.bind(old.skeleton, new THREE.Matrix4()); old.parent.add(q); if (clear) q.renderOrder = 2; this.set.push({ q, s, clear, P: Float32Array.from(b.P), N: Float32Array.from(b.N) }); T['fine' + s + clear] = q; }
    this.spark = []; for (const s of 'LR') { const n = 14, P = [], I = [], SI = [], SW = []; for (let i = 0; i <= n; i++) { P.push(0, 0, 0); SI.push(id, 0, 0, 0); SW.push(1, 0, 0, 0); if (i > 1) I.push(0, i - 1, i); } I.push(0, n, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); const q = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false })); q.frustumCulled = false; q.renderOrder = 3; q.bind(old.skeleton, new THREE.Matrix4()); old.parent.add(q); this.spark.push({ q, s }); T['spark' + s] = q; }
    this.dress(); this.turn({ L: 0, R: 0 }, 0);
  }
  dress() { const same = this.pupil.L === this.pupil.R; let one = null; for (const e of this.set) if (!e.clear) { e.q.material.map?.dispose(); e.q.material.map = same && one || (one = paint(this.color, this.red, this.pupil[e.s])); e.q.material.needsUpdate = true; } }
  bloodshot(k) { if (Math.abs(k - this.red) > .05) { this.red = k; this.dress(); } }
  pupils(l, r) { if (this.pupil.L !== l || this.pupil.R !== r) { this.pupil = { L: l, R: r }; this.dress(); } }
  show(on) { for (const e of [...this.set, ...this.spark]) e.q.visible = on; }
  // ax: radians toward the person's left for each eye, ay: up. lid: how far the upper lid has come down, for its shadow.
  turn(ax, ay, lid = 0) {
    const cy = Math.cos(ay), sy = Math.sin(ay), r = this.m.r; for (const e of this.set) { const c = this.c[e.s], cx = Math.cos(ax[e.s]), sx = Math.sin(ax[e.s]), a = e.q.geometry.attributes, p = a.position.array, n = a.normal.array, k = a.color?.array; for (let i = 0; i < p.length; i += 3) {
      let x = e.P[i] - c.x, y = e.P[i + 1] - c.y, z = e.P[i + 2] - c.z, y1 = y * cy + z * sy, z1 = z * cy - y * sy; p[i] = c.x + x * cx + z1 * sx; p[i + 1] = c.y + y1; p[i + 2] = c.z + z1 * cx - x * sx; x = e.N[i]; y = e.N[i + 1]; z = e.N[i + 2]; const ny = y * cy + z * sy, nz = z * cy - y * sy; n[i] = x * cx + nz * sx; n[i + 1] = ny; n[i + 2] = nz * cx - x * sx;
      if (k) { const v = 1 - .62 * smooth(.02 - lid * .3, .5 - lid * .3, y1 / r) - .25 * smooth(.35, .6, -y1 / r) - .3 * smooth(.6, .95, Math.abs(p[i] - c.x) / r); k[i] = v; k[i + 1] = v * (1 - .06 * (1 - v)); k[i + 2] = v * (1 - .08 * (1 - v)); } } a.position.needsUpdate = a.normal.needsUpdate = true; if (k) a.color.needsUpdate = true; }
    // the sky's reflection stays put while the eye turns under it
    for (const { q, s } of this.spark) { const c = this.c[s], p = q.geometry.attributes.position, on = lid < .8 ? 1 : 0, dot = (i, x, y) => { x += Math.sin(ax[s]) * .95 + .085; y += sy * cx0(ax[s]) + .06 - lid * .1; const z = Math.sqrt(Math.max(.05, 1 - x * x - y * y)), th = Math.acos(clamp(x * Math.sin(ax[s]) * cy + y * sy + z * Math.cos(ax[s]) * cy, -1, 1)), d = r * (horn(th) + .004) * on; p.setXYZ(i, c.x + x * d, c.y + y * d, c.z + z * d); }; dot(0, 0, 0); for (let i = 1; i <= 14; i++) dot(i, Math.cos(i / 14 * TAU) * .062, Math.sin(i / 14 * TAU) * .075); p.needsUpdate = true; }
  }
  dispose() { for (const e of this.set) { e.q.removeFromParent(); e.q.geometry.dispose(); e.q.material.map?.dispose(); e.q.material.dispose(); } for (const e of this.spark) { e.q.removeFromParent(); e.q.geometry.dispose(); e.q.material.dispose(); } }
}
