import * as THREE from 'three';
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapAngle = a => Math.atan2(Math.sin(a), Math.cos(a));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];

// Point in polygon and distance to a segment, both on the ground plane.
export function inPoly(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
export function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l);
  const px = a[0] + dx * t, pz = a[1] + dz * t; return { d: Math.hypot(x - px, z - pz), t, px, pz };
}

// ---------- procedural textures, all drawn at load so the game ships no image files ----------
export function noiseGrid(n, oct, seed) { // tileable fractal noise 0..1
  const r = rng(seed), out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0, f = 4; o < oct; o++, f *= 2, amp *= .55) {
    const g = Float32Array.from({ length: f * f }, r); tot += amp;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * f, v = y / n * f, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
      const I = (i + 1) % f, J = (j + 1) % f;
      out[y * n + x] += amp * lerp(lerp(g[j * f + i], g[j * f + I], s), lerp(g[J * f + i], g[J * f + I], s), t);
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
export function noiseTexture() {
  const n = 256, ch = [noiseGrid(n, 5, 11), noiseGrid(n, 6, 23), noiseGrid(n, 4, 37), noiseGrid(n, 7, 41)], d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = clamp((ch[k][i] - .5) * 1.7 + .5) * 255;
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
// Phones close a page that asks for too much memory, so they get pictures at half size and no second copies.
export const LITE = typeof matchMedia !== 'undefined' && (matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search));
export function halve(c) { const o = document.createElement('canvas'); o.width = Math.ceil(c.width / 2); o.height = Math.ceil(c.height / 2); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); c.width = c.height = 0; return o; }
export function canvasTex(w, h, draw, { srgb = true, repeat = true, aniso = 8 } = {}) {
  let c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); if (LITE && Math.max(w, h) >= 1024) c = halve(c);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
}
// Build matching colour and normal maps from per-pixel height and shade.
function surface(n, fn, strength) {
  const H = new Float32Array(n * n), c = document.createElement('canvas'), m = document.createElement('canvas');
  c.width = c.height = m.width = m.height = n;
  const cx = c.getContext('2d'), mx = m.getContext('2d'), ci = cx.createImageData(n, n), mi = mx.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const [h, r, g, b] = fn(x / n, 1 - y / n, x, y), i = y * n + x; H[i] = h;
    ci.data[i * 4] = r; ci.data[i * 4 + 1] = g; ci.data[i * 4 + 2] = b; ci.data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * strength, dy = (H[((y + n - 1) % n) * n + x] - H[((y + 1) % n) * n + x]) * strength;
    const l = 1 / Math.hypot(dx, dy, 1);
    mi.data[i * 4] = (-dx * l * .5 + .5) * 255; mi.data[i * 4 + 1] = (-dy * l * .5 + .5) * 255; mi.data[i * 4 + 2] = (l * .5 + .5) * 255; mi.data[i * 4 + 3] = 255;
  }
  cx.putImageData(ci, 0, 0); mx.putImageData(mi, 0, 0);
  const T = (cv, s) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: T(c, true), normalMap: T(m, false) };
}
export function makeSurfaces() {
  const N = 256, a = noiseGrid(N, 6, 3), b = noiseGrid(N, 7, 8), at = (g, x, y) => g[(y & 255) * N + (x & 255)];
  const S = {};
  // Siding: 6 laps per 0.9 m tile, light so the paint colour comes from the instance.
  S.siding = surface(N, (u, v, x, y) => { const p = v * 6 % 1, n = at(a, x >> 2, y * 3), k = 222 + n * 26 - (p < .1 ? 92 * (1 - p / .1) : 0) + p * 8 - at(b, x, y) * 14; return [p < .06 ? 0 : 1 - p * .55, k, k, k]; }, 1.6);
  S.brick = surface(N, (u, v, x, y) => {
    const row = Math.floor(v * 12), fx = (u * 4 + (row % 2) * .5) % 1, fy = v * 12 % 1, mort = fx < .045 || fy < .13, id = at(b, (Math.floor(u * 4 + (row % 2) * .5) % 4) * 37 + row * 91, row * 53), n = at(a, x * 2, y * 2);
    if (mort) { const k = 168 + n * 40; return [0, k, k * .97, k * .92]; } const k = .62 + id * .5 + n * .22; return [.8 + n * .3, 168 * k, 82 * k, 62 * k]; }, 2.2);
  S.block = surface(N, (u, v, x, y) => { const row = Math.floor(v * 4), fx = (u * 2 + (row % 2) * .5) % 1, fy = v * 4 % 1, m = fx < .025 || fy < .05, n = at(b, x * 2, y * 2), k = (m ? 150 : 205) + n * 34; return [m ? 0 : .8 + n * .3, k, k, k * .98]; }, 2);
  S.metal = surface(N, (u, v, x, y) => { const p = u * 4 % 1, r = p < .12 ? Math.sin(p / .12 * 3.14) : 0, k = 214 - at(a, x, y >> 3) * 24 + r * 14; return [r, k, k, k]; }, 1.6);
  S.shingle = surface(N, (u, v, x, y) => { const row = Math.floor(v * 8), fy = v * 8 % 1, off = at(b, row * 67, row * 31), fx = (u * 6 + off * 4) % 1, id = at(b, Math.floor(u * 6 + off * 4) * 41 + 7, row * 77), gap = fx < .05 && fy < .9, k = (gap ? 95 : 165) + id * 80 - (fy > .9 ? 60 : 0) + (at(a, x * 5, y * 5) - .5) * 70; return [gap ? .2 : 1 - fy * .6, k, k, k]; }, 1.5);
  S.wood = surface(N, (u, v, x, y) => { const p = u * 4 % 1, g = at(a, x * 4, y >> 2), k = .62 + g * .5 - (p < .05 ? .35 : 0) + at(b, Math.floor(u * 4) * 61, 3) * .2; return [p < .05 ? 0 : 1 + g * .2, 178 * k, 140 * k, 98 * k]; }, 1.4);
  const rr = rng(77), speck = Float32Array.from({ length: N * N }, rr);
  // Furrowed bark: long plates of ridge between dark cracks that split and join on the way up.
  { const X = 7, Y = 3; S.bark = surface(N, (u, v, x, y) => { const U = (u + (at(a, x, y >> 1) - .5) * .10) * X, V = (v + (at(b, x >> 1, y) - .5) * .10) * Y; const iu = Math.floor(U), iv = Math.floor(V); let d1 = 9, d2 = 9, id = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const cu = ((iu + i) % X + X) % X, cv = ((iv + j) % Y + Y) % Y, n = cv * X + cu, dx = iu + i + clamp((at(a, n * 67 + 9, n * 23) - .3) * 2.4) - U, dy = (iv + j + clamp((at(b, n * 41, n * 87 + 3) - .3) * 2.4) - V) * .55, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = n; } else if (d < d2) d2 = d; } const e = clamp((d2 - d1) * 2.6), g = at(b, x * 5, y), h = at(a, x * 3, y >> 1), s = speck[y * N + x], t = at(b, id * 31 + 7, 40), k = .62 + e * .42 + (g - .5) * .55 + (h - .5) * .35 + (s - .5) * .22 + (t - .5) * .24; return [e * .75 + g * .5 + h * .3 + s * .12, 228 * k, 215 * k, 198 * k]; }, 3.2); }
  // Flat stones of every shape, sand with a red cast, with grit packed between them.
  { const M = 6, J = []; for (let i = 0; i < M * M; i++) J.push([at(b, i * 71 + 5, i * 13), at(a, i * 37, i * 91 + 9), at(b, i * 19, i * 57 + 3)]); S.flag = surface(N, (u, v, x, y) => { const U = (u + (at(a, x, y) - .5) * .03) * M, V = (v + (at(a, y, x) - .5) * .03) * M, iu = Math.floor(U), iv = Math.floor(V); let d1 = 9, d2 = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const n = (((iv + j) % M + M) % M) * M + ((iu + i) % M + M) % M, q = J[n], dx = iu + i + .12 + clamp((q[0] - .3) * 2.2) * .76 - U, dz = iv + j + .12 + clamp((q[1] - .3) * 2.2) * .76 - V, d = Math.hypot(dx, dz); if (d < d1) { d2 = d1; d1 = d; id = n; } else if (d < d2) d2 = d; } const e = d2 - d1, joint = e < .09, t = J[id][2], n = speck[y * N + x], m = at(a, x * 2, y), k = joint ? .52 + n * .3 : .80 + (n - .5) * .10 + (m - .5) * .34 + (t - .5) * .30, red = joint ? 0 : clamp((at(b, id * 29 + 3, 11) - .38) * 3); return [joint ? n * .15 : .8 + clamp((e - .09) * 6) * .3 + m * .12, (204 + red * 2) * k, (178 - red * 34) * k, (143 - red * 30) * k]; }, 1.5); }
  S.asphalt = surface(N, (u, v, x, y) => { const n = speck[y * N + x], m = at(a, x, y), k = 104 + (n - .5) * 38 + (m - .5) * 34 + (n > .965 ? 42 : 0); return [n, k * .93, k, k * .9]; }, .55);
  S.concrete = surface(N, (u, v, x, y) => { const n = speck[y * N + x], m = at(a, x, y), j = v * 2 % 1 < .02 || u < .01, k = 176 + (n - .5) * 22 + (m - .5) * 50 - (j ? 42 : 0); return [j ? 0 : .9 + n * .1, k, k * .975, k * .92]; }, .6);
  S.gravel = surface(N, (u, v, x, y) => { const n = speck[(y >> 1) * N + (x >> 1)] * .55 + speck[y * N + x] * .45, m = at(a, x, y), k = .62 + n * .42 + m * .3; return [n * 1.2, 168 * k, 156 * k, 138 * k]; }, 1.8);
  S.grass = surface(N, (u, v, x, y) => { const n = speck[y * N + x] * .5 + speck[(y >> 2) * N + x] * .5, m = at(a, x, y), k = .5 + n * .55 + m * .45; return [n, 96 * k, 112 * k, 54 * k]; }, .8);
  return S;
}
export function leafTexture() {
  return canvasTex(256, 256, (g, w) => {
    const r = rng(5); g.clearRect(0, 0, w, w); // several sprigs with gaps between, so the edge of a crown looks ragged
    for (let k = 0; k < 17; k++) { const a = r() * 6.28, d = 12 + r() * 68, X = 128 + Math.cos(a) * d, Y = 128 + Math.sin(a) * d;
      for (let i = 0; i < 30; i++) { const b = r() * 6.28, e = Math.sqrt(r()) * 33, x = X + Math.cos(b) * e, y = Y + Math.sin(b) * e, s = 4 + r() * 5, l = 120 + r() * 125 - y * .14; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `rgb(${l | 0},${l | 0},${l * .84 | 0})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .8, s, 0); g.quadraticCurveTo(0, s * .8, -s, 0); g.fill(); g.restore(); } }
  }, { repeat: false });
}
export function windowTexture(lit) {
  return canvasTex(128, 128, (g, w) => {
    const s = g.createLinearGradient(0, 0, w, w); s.addColorStop(0, lit ? '#6b4d28' : '#101820'); s.addColorStop(.5, lit ? '#a87a3a' : '#1b2731'); s.addColorStop(1, lit ? '#4e381f' : '#0b1015');
    g.fillStyle = s; g.fillRect(0, 0, w, w); g.fillStyle = lit ? 'rgba(255,226,170,.5)' : 'rgba(196,204,204,.20)';
    g.fillRect(0, 0, 30, w); g.fillRect(w - 30, 0, 30, w); g.strokeStyle = 'rgba(0,0,0,.18)';
    for (let i = 4; i < 30; i += 7) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(w - i, 0); g.lineTo(w - i, w); g.stroke(); }
  }, { repeat: false });
}

// The department shield, redrawn from photos: arched KENNARD, crossed axes behind a red cross with 17, FIRE DEPT below.
// Draws in a 384 x 480 space. light = the white truck badge, otherwise the navy patch with a gold edge.
export function shield(g, light) {
  const ink = light ? '#56646b' : '#ecd98c', edge = light ? '#6f7a80' : '#e6d48a', S = q => { g.beginPath(); g.moveTo(14 + q, 66 + q * .7); g.quadraticCurveTo(192, -18 + q * 1.7, 370 - q, 66 + q * .7); g.quadraticCurveTo(384 - q, 300, 192, 472 - q * 1.5); g.quadraticCurveTo(q, 300, 14 + q, 66 + q * .7); g.closePath(); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; S(0); g.fillStyle = light ? '#eef0ef' : '#171b2c'; g.fill(); S(9); g.strokeStyle = edge; g.lineWidth = 6; g.stroke();
  g.fillStyle = ink; g.font = '900 52px "Arial Black",Arial,sans-serif'; [...'KENNARD'].forEach((c, i) => { const q = (i - 3) / 3; g.save(); g.translate(192 + q * 132, 66 + q * q * 25); g.rotate(q * .30); g.scale(.86, 1); g.fillText(c, 0, 0); g.restore(); });
  for (const s of [-1, 1]) { g.save(); g.translate(192, 232); g.rotate(s * .80); g.fillStyle = '#a8703c'; g.fillRect(-6, -150, 12, 300); g.fillStyle = '#c91c22'; g.beginPath(); g.moveTo(-12, -156); g.lineTo(12, -156); g.lineTo(s * 40, -166); g.lineTo(s * 40, -108); g.lineTo(s * 10, -122); g.lineTo(-s * 26, -130); g.lineTo(-s * 26, -148); g.closePath(); g.fill(); g.strokeStyle = light ? '#8b9499' : '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(s * 42, -167); g.lineTo(s * 42, -107); g.stroke(); g.restore(); }
  g.save(); g.translate(192, 232); const oct = r => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.2832; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.06); } g.closePath(); }; oct(90); g.fillStyle = '#c2161b'; g.fill(); g.strokeStyle = '#f08a3c'; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.rotate(Math.PI / 4 + i * Math.PI / 2); g.fillStyle = '#f08a3c'; g.fillRect(40, -7, 48, 14); g.restore(); }
  g.beginPath(); g.arc(0, 0, 47, 0, 7); g.fillStyle = '#f6efdc'; g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = '#fff'; g.font = '900 17px Arial'; g.fillText('RESCUE', 0, -64); g.font = '900 32px Arial'; g.fillText('17', 0, 68); if (light) { g.fillStyle = '#17181a'; g.font = '900 60px Arial'; g.fillText('17', 0, 3); } else { g.fillStyle = '#7b2a22'; g.fillRect(-6, -30, 12, 60); g.fillRect(-30, -6, 60, 12); g.fillStyle = '#31456b'; for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } } g.restore();
  g.fillStyle = ink; g.font = '900 22px Arial'; g.fillText('EST', 72, 236); g.font = '900 35px Arial'; g.fillText('FIRE', 192, 364); g.fillText('DEPT', 192, 402);
}
