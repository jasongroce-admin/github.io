// Long hair made as one piece. Every strand starts at the part and runs on to its own end: the middle ones fall forward as light bangs,
// the next ones frame the face, and the rest go over the sides and the back and lie on the shoulders. One picture of strands covers all of it.
import * as THREE from 'three';
import { H } from './human.js';
import { skinned } from './wardrobe.js';
import { clamp, lerp, smooth, LITE } from './util.js';
import { pinMask, soften as follow } from './softbody.js';

const V3 = THREE.Vector3, PI = Math.PI, rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
// Red: how light a strand is. Green: how long it stays (its middle outlasts its edges, so every strand ends in a point).
let pic; const picture = () => pic ||= (() => {
  const W = 1024, H = 256, d = new Uint8Array(W * H * 4), r = rng(4711), S = []; for (let x = 0; x < W;) { const w = 3 + r() * r() * 11; S.push([x, w, .62 + r() * .38, r()]); x += w; } const end = S[S.length - 1]; end[1] = W - end[0];
  const at = new Uint16Array(W); S.forEach((s, i) => { for (let x = Math.floor(s[0]); x < Math.min(W, s[0] + s[1]); x++) at[x] = i; });
  for (let y = 0; y < H; y++) { const v = y / H * PI * 2; for (let x = 0; x < W; x++) { const X = ((x + 5 * Math.sin(v + x / W * PI * 4) + 2.5 * Math.sin(v * 2 + x / W * PI * 10)) % W + W) % W, s = S[at[Math.floor(X)]], e = 1 - Math.abs((X - s[0]) / s[1] * 2 - 1) ** 2, i = (y * W + x) * 4; d[i] = 255 * clamp(s[2] * (.80 + .20 * e) + .05 * Math.sin(v * 3 + s[3] * 20)); d[i + 1] = 255 * clamp(s[3] * .72 + .28 * e); d[i + 2] = 0; d[i + 3] = 255; } }
  const t = new THREE.DataTexture(d, W, H); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})();
// Hair color with the strands in it. aHair: across, along (both in strand pictures), how far to the end, how open this layer is.
function strandy(color) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: .64, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uStrand = { value: picture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aHair; varying vec4 vHair;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHair = aHair;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStrand; varying vec4 vHair;').replace('#include <color_fragment>', `#include <color_fragment>
 { vec2 st = texture2D(uStrand, vHair.xy).rg; float gone = max(vHair.w, smoothstep(mix(.80, .60, min(1., vHair.w * 3.)), 1., vHair.z) * 1.02); if (vHair.w > .05) gone = max(gone, 1.05 * smoothstep(.42, .12, abs(dot(normalize(vNormal), normalize(vViewPosition))))); if (st.g < gone) discard; // the loose layers thin out where they are seen edge on
   diffuseColor.rgb *= (.42 + .98 * st.r * st.r) * mix(.72, 1.06, smoothstep(0., .22, vHair.z)); }`); };
  m.customProgramCacheKey = () => 'onehair'; return m;
}

/** p: the person. ey: eye height. cz: middle of the head, front to back. over: meshes the hair has to lie on top of. sp: springs for the loose part. */
export function oneHair(p, { color, ey, cz, over = [], sp, sh }) {
  const S = p.S, k = S.tall, T = p.part, P = S.P, nk = S.J[H.id.neck], ids = [H.id.head, H.id.jaw], cy = ey + .012 * k, NA = 72, NE = 48;
  // ---------- how far out the head is, by direction ----------
  const dirs = []; H.first.forEach((v, i) => { let w = 0; for (let j = 0; j < 4; j++) if (ids.includes(H.A.bone[v * 4 + j])) w += H.A.weight[v * 4 + j] / 255; if (w < .5) return; const q = new V3(P[i * 3], P[i * 3 + 1] - cy, P[i * 3 + 2] - cz), R = q.length(); dirs.push([q.divideScalar(R), R]); });
  const memo = new Map(), scalp = d => { const a = Math.atan2(Math.abs(d.x), d.z), e = Math.asin(clamp(d.y, -1, 1)), I = Math.round(a / PI * 60), J = Math.round(e / PI * 60), key = I * 100 + J; if (memo.has(key)) return memo.get(key); const E = J / 60 * PI, A = I / 60 * PI, c = new V3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)); let s = 0, r = 0; for (const [q, R] of dirs) { const t = 1 - (q.x * c.x * (q.x * c.x < 0 ? -1 : 1) + q.y * c.y + q.z * c.z); if (t > .03) continue; const w = Math.exp(-t / .004); s += w; r += w * R; } const R = s > 1e-3 ? r / s : .09 * k; memo.set(key, R); return R; };
  const skull = d => { const a = Math.atan2(Math.abs(d.x), d.z) / PI * 60, e = Math.asin(clamp(d.y, -1, 1)) / PI * 60, I = Math.floor(a), J = Math.floor(e), f = a - I, g = e - J, q = (i, j) => { const E = clamp(j, -30, 30) / 60 * PI, A = i / 60 * PI; return scalp(new V3(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E))); }; return lerp(lerp(q(I, J), q(I + 1, J), f), lerp(q(I, J + 1), q(I + 1, J + 1), f), g); };
  // ---------- what the hanging part lies on: neck, coat and collar, by angle and height ----------
  const y0 = sh - .34 * k, DY = .010 * k, NY = Math.ceil((ey + .05 * k - y0) / DY), body = new Float32Array(NA * NY), put = (x, y, z) => { const j = Math.round((y - y0) / DY); if (j < 0 || j >= NY) return; const a = Math.atan2(Math.abs(x), z - cz), i = Math.min(NA - 1, Math.floor(a / PI * NA)), R = Math.hypot(x, z - cz); if (R > .24 * k) return; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const I = i + u, J = j + v; if (I >= 0 && I < NA && J >= 0 && J < NY && body[J * NA + I] < R) body[J * NA + I] = R; } };
  for (const m of over) { const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) put(A.getX(i), A.getY(i), A.getZ(i)); } H.first.forEach((v, i) => put(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]));
  const under = (a, y) => { if (a > PI) a = PI * 2 - a; const f = clamp(a / PI * NA - .5, 0, NA - 1.001), g = clamp((y - y0) / DY, 0, NY - 1.001), i = Math.floor(f), j = Math.floor(g), q = (I, J) => body[J * NA + I]; return lerp(lerp(q(i, j), q(i + 1, j), f - i), lerp(q(i, j + 1), q(i + 1, j + 1), f - i), g - j); };
  // ---------- one strand: u runs from the middle of the forehead (0) round to the middle of the back (1) ----------
  const V = LITE ? 30 : 44, U = LITE ? 54 : 84, BANG = .25, CROSS = .10, dir = (a, e) => new V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const strand = (u, side, lift) => {
    const back = smooth(BANG * .7, 1, u), th = lerp(1.18, 2.15, back), root = new V3(.010, Math.sin(th), Math.cos(th)).normalize(), A = u < BANG ? lerp(-CROSS, .88, u / BANG) : lerp(.88, PI + .06, ((u - BANG) / (1 - BANG)) ** .92), long = smooth(BANG * .72, BANG * 1.75, u);
    const wob = Math.sin(u * 47 + side * 1.3) * .5 + Math.sin(u * 23 + side * 2.1) * .5, e1 = lerp(.085 + .060 * wob - .15 * smooth(.35, .88, A), -.10, long), end = dir(A, e1), om = Math.acos(clamp(root.dot(end), -1, 1)), pts = [], so = Math.sin(om) || 1;
    const top = long > 0 ? .30 + .35 * (1 - long) : 1; let hem = lerp(ey - .01 * k, lerp(sh - .085 * k, sh - .075 * k, smooth(.5, .8, u)) + .012 * k * wob, long); const over = Math.exp(-(((A - 1.9) / .17) ** 2)); hem = lerp(hem, nk.y - .004 * k + .010 * k * wob, over); let last = null, A0 = A, r0 = 0, yb = 0;
    for (let j = 0; j <= V; j++) { const t = j / V; if (t <= top || long <= 0) { const q = long > 0 ? t / top : t, d = root.clone().multiplyScalar(Math.sin((1 - q) * om) / so).addScaledVector(end, Math.sin(q * om) / so).normalize(), puff = long > 0 ? lerp(.0125, .0160, long) : .0110, off = (lerp(.0015, puff, smooth(0, .30, q)) - (1 - long) * .0065 * smooth(.55, 1, q) + lift * smooth(.02, .25, q)) * k, R = skull(d) + off; last = new V3(d.x * R, cy + d.y * R, cz + d.z * R); r0 = Math.hypot(last.x, last.z - cz); A0 = Math.atan2(last.x, last.z - cz); if (A > 2.6 && A0 < 0) A0 += PI * 2; yb = last.y; pts.push(last); continue; }
      const q = (t - top) / (1 - top), y = lerp(yb, hem, q), B = A0 < 1.9 ? lerp(.50, 1.02, clamp((A0 - .8) / 1.1)) : lerp(2.28, PI + .06, clamp((A0 - 1.9) / 1.30)), a = lerp(A0, B, smooth(nk.y + .075 * k, sh + .005 * k, y)), R = Math.max(r0 * lerp(1, .97, smooth(0, .3, q)), lerp(0, under(a, y) + (.007 + lift) * k, a > 1.5 ? smooth(ey + .01 * k, ey - .03 * k, y) : smooth(ey - .05 * k, ey - .09 * k, y))); pts.push(new V3(Math.sin(a) * R, y, cz + Math.cos(a) * R)); }
    for (let n = 0; n < 9; n++) for (let j = 2; j < V; j++) { const a = pts[j - 1], b = pts[j], c = pts[j + 1]; b.set((a.x + b.x * 2 + c.x) / 4, (a.y + b.y * 2 + c.y) / 4, (a.z + b.z * 2 + c.z) / 4); }
    // broad, soft sections, and one slow bend toward the ends
    for (let j = 0; j <= V; j++) { const t = j / V, b = pts[j], h = Math.hypot(b.x, b.z - cz) || 1, loose = smooth(.10, .9, t), sec = (Math.sin(u * 38 + side * .9 + t * 1.6) * .6 + Math.sin(u * 71 + side * 2.3 - t * 2.2) * .4) * lerp(.0012, .0052, loose) * k * (long * .75 + .25), bend = Math.sin(t * 9 + u * 7 + side) * .0085 * k * loose * long, f = 1 + (Math.max(-.003 * k, sec) + bend * .6) / h; b.x = b.x * f + Math.cos(Math.atan2(b.x, b.z - cz)) * bend; b.z = cz + (b.z - cz) * f - Math.sin(Math.atan2(b.x, b.z - cz)) * bend; }
    // never under the collar or the coat, and it leans out to them and falls from them without a step
    if (long > 0) { const top = A0 > 1.5 ? ey - .01 * k : ey - .07 * k, ang = pts.map(b => Math.atan2(b.x, b.z - cz)), h = pts.map(b => Math.hypot(b.x, b.z - cz)), R = pts.map((b, j) => b.y > top ? h[j] : Math.max(h[j], under(Math.abs(ang[j]), b.y) + ((A0 > 1.9 ? .009 : .004) + lift) * k));
      for (let j = V - 1; j > 0; j--) R[j] = Math.max(R[j], R[j + 1] - .85 * Math.max(0, pts[j].y - pts[j + 1].y)); for (let j = 1; j <= V; j++) R[j] = Math.max(R[j], R[j - 1] - .30 * Math.max(0, pts[j - 1].y - pts[j].y)); for (let n = 0; n < 4; n++) for (let j = 1; j < V; j++) R[j] = Math.max(R[j], (R[j - 1] + R[j + 1]) / 2);
      for (let j = 1; j <= V; j++) { const f = lerp(h[j], R[j], smooth(ey + .035 * k, ey - .035 * k, pts[j].y)) / h[j]; pts[j].x *= f; pts[j].z = cz + (pts[j].z - cz) * f; } }
    return { pts, cut: A0, long };
  };
  const sheet = (lift, open, shift) => {
    const pos = [], hair = [], si = [], sw = [], ix = []; for (const side of [-1, 1]) { const base = pos.length / 3, cuts = [], ys = []; let run = 0, was = null; for (let i = 0; i <= U; i++) { const u = (i / U) ** 1.0, s = strand(u, side, lift), m = s.pts[Math.round(V * .3)]; if (was) run += Math.min(.02, was.distanceTo(m)); was = m; cuts.push(s.cut); let len = 0; s.pts.forEach((q, j) => { if (j) len += q.distanceTo(s.pts[j - 1]); pos.push(q.x * side, q.y, q.z); ys.push(q.y); hair.push(run / .16 + shift + (side > 0 ? .37 : 0), len / .42, (j / V) ** lerp(.52, 1, s.long), open * smooth(.0, .12, j / V) + (1 - smooth(0, .12, j / V)) * (open ? .2 : 0)); const h = smooth(sh + .01 * k, nk.y + .05 * k, q.y); si.push(H.id.head, H.id.chest, 0, 0); sw.push(h, 1 - h, 0, 0); }); }
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = base + i * (V + 1) + j, b = a + V + 1; if ((cuts[i] < 1.9) !== (cuts[i + 1] < 1.9) && ys[i * (V + 1) + j + 1] < nk.y + .03 * k) continue; side > 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aHair', new THREE.Float32BufferAttribute(hair, 4)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('aPin', new THREE.BufferAttribute(pinMask(g.attributes.position.array, (x, y) => smooth(nk.y, sh - .22 * k, y)), 4)); return g;
  };
  const mat = follow(strandy(color), sp), L = [[0, 0, 0], [.0030, .36, .31], [.0062, .66, .57]]; L.forEach(([lift, open, shift], i) => { const g = sheet(lift, open, shift); if (!i) { T.hair.geometry = g; T.hair.material = mat; T.hair.customDepthMaterial = follow(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), sp); } else { const q = T['hair' + (i + 1)] = skinned(p, g, mat); q.castShadow = false; } });
}
