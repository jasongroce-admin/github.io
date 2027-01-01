// A ball cap that looks sewn: six panels that hug the head, a taller front, a button on top, and a curved brim with thickness.
// Crown, brim and button are one shape and one draw. It used to be three flat pieces.
import * as THREE from 'three';
import { canvasTex, smooth } from './util.js';
const TAU = Math.PI * 2, FRONT = .58; let shape = null, art = null; const paint = new Map();

// White cloth, tinted by each cap's own color: twill, panel seams with a stitch on both sides, eyelets, and rows of stitching round the brim.
const cloth = () => art ||= canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const x = (i * 97.3) % w, y = (i * 57.7 + (i * i) % 31) % h, v = i % 3 ? 205 : 250; g.strokeStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 4); g.stroke(); }
  const c = h * FRONT, dash = (on, k) => { g.setLineDash(on ? [5, 4] : []); g.lineWidth = k; }; for (let i = 0; i <= 6; i++) { const x = i / 6 * w; dash(0, 5); g.strokeStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c); g.stroke(); dash(1, 1.6); g.strokeStyle = 'rgba(255,255,255,.8)'; for (const d of [-9, 9]) { g.beginPath(); g.moveTo(x + d, 0); g.lineTo(x + d, c); g.stroke(); } const e = x + w / 12; dash(0, 2); g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.ellipse(e, c * .62, 5, 4, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(e, c * .62, 9, 7, 0, 0, TAU); g.stroke(); }
  dash(1, 1.6); g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(0, 15); g.lineTo(w, 15); g.stroke(); const b = c + 8, n = h - b; g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, b, w, n); for (let i = 1; i < 7; i++) { const y = b + n * .5 * i / 7; g.strokeStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const q = g.createLinearGradient(0, b + n * .5, 0, h); q.addColorStop(0, 'rgba(0,0,0,.12)'); q.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = q; g.fillRect(0, b + n * .5, w, n * .5); // under the brim
}, { repeat: false });

const N = 2.2, LOW = -.011, TOP = .086, edge = b => LOW - .030 * smooth(.05, .8, b);
// a: 0 at the back, going round; t: 0 at the hem, 1 at the button
function crown(a, t) {
  const s = -Math.sin(a), z = -Math.cos(a), f = Math.max(0, z), b = Math.max(0, -z), lo = edge(b), n = N + .2 * f * f, u = Math.sin(t * Math.PI / 2), y = lo + (TOP - lo) * u, h = Math.max(0, (y - LOW) / (TOP - LOW)), r = Math.max(0, 1 - h ** n) ** (1 / n) * (1 - .025 * smooth(0, .03, LOW - y)), seam = 1 - .008 * Math.exp(-((((a / TAU * 6 + .5) % 1 - .5) / .035) ** 2));
  return [s * .0945 * r * seam, y, (z > 0 ? z * .117 : z * .129) * r * seam];
}
function brim(s, t) { const A = s * 1.08, p = crown(Math.PI + A, 0), q = Math.max(0, 1 - Math.abs(s) ** 2.6) ** .6, L = .082 * q, bend = Math.min(1, t) * s * s * q; p[0] *= 1.006; p[2] = p[2] * 1.006 + L * t; p[1] += .003 - .030 * bend - .010 * t * t * q; return p; }
function build() {
  const P = [], U = [], I = [], grid = (nu, rows, at) => { const o = P.length / 3; rows.forEach((r, i) => { for (let j = 0; j <= nu; j++) { const [p, u] = at(j / nu, r); P.push(...p); U.push(...u); if (i && j) { const c = o + i * (nu + 1) + j, d = c - nu - 1; I.push(d - 1, d, c - 1, d, c, c - 1); } } }); };
  grid(72, [0, .05, .12, .22, .34, .47, .6, .72, .83, .92, .97, 1], (u, t) => [crown(u * TAU, t), [u, 1 - FRONT + FRONT * t]]);
  // top of the brim, over the edge, and back underneath
  const up = 1 - FRONT - .016; grid(36, [[0, 0], [.2, 0], [.45, 0], [.7, 0], [.9, 0], [1, 0], [1.015, .5], [1, 1], [.6, 1], [.25, 1], [0, 1]], (u, [t, d]) => { const s = u * 2 - 1, p = brim(s, t); p[1] -= .0027 * d * (1 - s ** 8); return [p, [u, d < .6 ? up * (1 - .5 * Math.min(1, t)) : up * .5 * Math.min(1, t)]]; });
  grid(14, [0, .4, .75, 1], (u, t) => { const r = .0078 * Math.cos(t * Math.PI / 2), a = -u * TAU; return [[Math.sin(a) * r, TOP - .0012 + .0046 * Math.sin(t * Math.PI / 2), Math.cos(a) * r], [.09, .6]]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < 12; i++) { const a = i * 73, b = a + 72, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), l = Math.hypot(...v) || 1; for (const q of [a, b]) N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); } return g;
}
// How big this head is where a cap sits, in meters: the cap is cut to the head above the ears, like a real one. hem is the front edge, across the forehead.
export function capFit(S, c) {
  const k = S.tall, P = S.P, hem = c.y + .035 * k; let w = 0, f = -9, b = 9, top = 0; for (let i = 0; i < P.length; i += 3) { const x = Math.abs(P[i]), y = P[i + 1] - hem, z = P[i + 2]; if (y < 0 || x > .12 * k) continue; top = Math.max(top, y); if (y > .012 * k && y < .036 * k) { w = Math.max(w, x); b = Math.min(b, z); } if (y < .03 * k) f = Math.max(f, z); }
  const F = { hem, h: top + .005, rx: w * .985 + .002, z: b + (f - b) * .524 }; F.rf = f + .004 - F.z; F.rb = F.z - b + .005; return F;
}
/** Presses hair, or the skin of the head, down under the cap. Behind the ears the scalp goes in deeper and lower than the hair, so it never shows through. */
export const capTuck = (F, skin, tight) => p => {
  const z = p[2] - F.z, r0 = z > 0 ? F.rf : F.rb, low = F.hem - .028 * smooth(.05, .8, -z / (Math.hypot(z, p[0]) || 1)), wide = smooth(-.012, -.032, z), t = skin ? smooth(low - .003 - .060 * wide, low + .006 - .030 * wide, p[1]) : smooth(low - (tight ? .002 + .033 * wide : .035), low + .004, p[1]), d = skin ? .005 + .004 * wide : .0025; if (!t || skin && !wide && Math.abs(p[0]) > .06 && p[1] < F.hem + .012) return p;
  const y = Math.max(0, p[1] - F.hem), r = (Math.hypot(p[0] / (F.rx - d), z / (r0 - d)) ** N + (y / (F.h - d)) ** N) ** (1 / N); if (r <= 1) return p; const s = 1 + (1 / r - 1) * t; return [p[0] * s, p[1] - y + y * s, F.z + z * s];
};
/** The cap as one mesh, cut to a head. Place it at the head bone; the numbers are where it sits on the body at rest. */
export function ballcap(color, F) {
  const key = color + ''; if (!paint.has(key)) paint.set(key, new THREE.MeshStandardMaterial({ color, map: cloth(), roughness: .92, side: THREE.DoubleSide, bumpMap: cloth(), bumpScale: .6 }));
  const m = new THREE.Mesh(shape ||= build(), paint.get(key)), sy = F.h / (TOP - LOW); m.scale.set(F.rx / .0945, sy, (F.rf + F.rb) / .246); m.position.y = -LOW * sy; m.castShadow = m.receiveShadow = true; return m;
}
