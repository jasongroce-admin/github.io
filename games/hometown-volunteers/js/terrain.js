// Real ground heights. The game itself is played on a flat plan; every vertex is then lifted by the height of the ground
// under it, on the graphics card, so roads, houses, people, cars, water and shadows all follow the hills together.
// Heights: USGS 3D Elevation Program laser scan, public domain. Buildings get level ground, the way a builder grades a lot.
import * as THREE from 'three';

const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
export const uTerO = { value: { x: 0, y: 0, z: 0 } }, uTerr = { value: null }; // x: ground under the camera, y: on
const GLSL = `
uniform highp sampler2D uTerr; uniform vec3 uTerO;
float terF(ivec2 p){ return texelFetch(uTerr,p,0).r; }
float terTri(vec2 g,ivec2 o,ivec2 n){ ivec2 i=ivec2(clamp(floor(g),vec2(0.),vec2(n-2))); vec2 f=g-vec2(i); i+=o; float b=terF(i+ivec2(1,0)), c=terF(i+ivec2(0,1)); if(f.x+f.y<=1.){ float a=terF(i); return a+f.x*(b-a)+f.y*(c-a); } float d=terF(i+ivec2(1,1)); return d+(1.-f.x)*(c-d)+(1.-f.y)*(b-d); }
float terr(vec2 p){ if(uTerO.y<.5) return 0.; vec2 t=(p-vec2(TX0,TZ0))/TC, a=(p-vec2(AX0,AZ0))/AC; float h=0.; if(t.x>=0.&&t.y>=0.&&t.x<=float(TNX-1)&&t.y<=float(TNZ-1)) h=terTri(t,ivec2(0),ivec2(TNX,TNZ)); else if(a.x>=0.&&a.y>=0.&&a.x<=float(ANX-1)&&a.y<=float(ANZ-1)) h=terTri(a,ivec2(0,TNZ),ivec2(ANX,ANZ)); return h-uTerO.x; }
`;
const D = { TX0: -820, TZ0: -740, TC: 2.5, TNX: 497, TNZ: 553, AX0: -1500, AZ0: -1500, AC: 10, ANX: 301, ANZ: 301 };
const fl = n => Number.isInteger(n) ? n + '.' : String(n), F = GLSL.replace(/\b(TX0|TZ0|TC|AX0|AZ0|AC)\b/g, k => fl(D[k])).replace(/\b(TNX|TNZ|ANX|ANZ)\b/g, k => D[k]);
export const terrGLSL = F;

// Every built-in material learns to follow the ground. Called once, before anything is drawn.
export function installTerrain() {
  const C = THREE.ShaderChunk; for (const k of ['batching_pars_vertex', 'logdepthbuf_pars_vertex']) C[k] += `\n#ifndef TERR_FN\n#define TERR_FN${F}#endif\n`;
  C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', '#ifdef TERR_FN\n mvPosition = modelMatrix * mvPosition; mvPosition.y += terr(mvPosition.xz); mvPosition = viewMatrix * mvPosition;\n#else\n mvPosition = modelViewMatrix * mvPosition;\n#endif');
  C.worldpos_vertex = C.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifdef TERR_FN\n worldPosition.y += terr(worldPosition.xz);\n#endif');
  uTerr.value = new THREE.DataTexture(new Uint16Array(D.TNX * (D.TNZ + D.ANZ)), D.TNX, D.TNZ + D.ANZ, THREE.RedFormat, THREE.HalfFloatType); uTerr.value.needsUpdate = true;
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) { u.uTerr = uTerr; u.uTerO = uTerO; } }
}
// For hand-written shaders: declare it, and hand over the uniforms.
export const terrUniforms = { uTerr, uTerO };

export class Terrain {
  constructor(d) {
    const t = dec(d.town.data), a = dec(d.around.data); this.t = Float32Array.from(t, v => v / 100); this.a = Float32Array.from(a, v => v / 100); const E = 220;
    // far edge of the map eases down to the flat horizon
    for (let j = 0; j < D.ANZ; j++) for (let i = 0; i < D.ANX; i++) { const m = Math.min(i, j, D.ANX - 1 - i, D.ANZ - 1 - j) * D.AC, k = Math.min(1, m / E); this.a[j * D.ANX + i] *= k * k * (3 - 2 * k); }
    // the fine grid meets the coarse one exactly along its border
    for (let j = 0; j < D.TNZ; j++) for (let i = 0; i < D.TNX; i++) { const m = Math.min(i, j, D.TNX - 1 - i, D.TNZ - 1 - j); if (m > 12) continue; const k = m / 12, n = j * D.TNX + i; this.t[n] = this.t[n] * k + this.around(D.TX0 + i * D.TC, D.TZ0 + j * D.TC) * (1 - k); }
  }
  tri(A, nx, nz, u, v) { const i = Math.max(0, Math.min(nx - 2, Math.floor(u))), j = Math.max(0, Math.min(nz - 2, Math.floor(v))), f = u - i, g = v - j, n = j * nx + i, b = A[n + 1], c = A[n + nx]; if (f + g <= 1) { const a = A[n]; return a + f * (b - a) + g * (c - a); } const e = A[n + nx + 1]; return e + (1 - f) * (c - e) + (1 - g) * (b - e); }
  around(x, z) { const u = (x - D.AX0) / D.AC, v = (z - D.AZ0) / D.AC; return u < 0 || v < 0 || u > D.ANX - 1 || v > D.ANZ - 1 ? 0 : this.tri(this.a, D.ANX, D.ANZ, u, v); }
  h(x, z) { const u = (x - D.TX0) / D.TC, v = (z - D.TZ0) / D.TC; return u < 0 || v < 0 || u > D.TNX - 1 || v > D.TNZ - 1 ? this.around(x, z) : this.tri(this.t, D.TNX, D.TNZ, u, v); }
  slope(x, z, dx, dz) { return (this.h(x + dx * 1.5, z + dz * 1.5) - this.h(x - dx * 1.5, z - dz * 1.5)) / 3; }
  // Level ground under each footprint. Footprints that share a grid square share a level.
  level(polys, pad = 1) {
    const P = new Map(), find = n => { while (P.get(n) !== n) { P.set(n, P.get(P.get(n))); n = P.get(n); } return n; }, inside = (Q, x, z) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (Q[i][1] > z !== Q[j][1] > z && x < (Q[j][0] - Q[i][0]) * (z - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) c = !c; return c; }, near = (Q, x, z, r) => { for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[j], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < r) return true; } return false; };
    for (const Q of polys) { const xs = Q.map(p => p[0]), zs = Q.map(p => p[1]), i0 = Math.floor((Math.min(...xs) - pad - D.TX0) / D.TC), i1 = Math.floor((Math.max(...xs) + pad - D.TX0) / D.TC), j0 = Math.floor((Math.min(...zs) - pad - D.TZ0) / D.TC), j1 = Math.floor((Math.max(...zs) + pad - D.TZ0) / D.TC); if (i0 < 0 || j0 < 0 || i1 > D.TNX - 2 || j1 > D.TNZ - 2) continue; let first = -1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = D.TX0 + (i + .5) * D.TC, z = D.TZ0 + (j + .5) * D.TC; if (!inside(Q, x, z) && !near(Q, x, z, pad + D.TC * .72)) continue; for (const n of [j * D.TNX + i, j * D.TNX + i + 1, (j + 1) * D.TNX + i, (j + 1) * D.TNX + i + 1]) { if (!P.has(n)) P.set(n, n); if (first < 0) first = n; const a = find(first), b = find(n); if (a !== b) P.set(b, a); } } }
    const S = new Map(); for (const n of P.keys()) { const r = find(n), s = S.get(r) || S.set(r, [0, 0]).get(r); s[0] += this.t[n]; s[1]++; } for (const n of P.keys()) { const s = S.get(find(n)); this.t[n] = s[0] / s[1]; }
  }
  upload() { const T = uTerr.value, o = T.image.data, h = THREE.DataUtils.toHalfFloat; for (let i = 0; i < this.t.length; i++) o[i] = h(this.t[i]); for (let j = 0; j < D.ANZ; j++) for (let i = 0; i < D.ANX; i++) o[(D.TNZ + j) * D.TNX + i] = h(this.a[j * D.ANX + i]); T.needsUpdate = true; uTerO.value.y = 1; for (let i = 0; i < this.t.length; i++) this.t[i] = THREE.DataUtils.fromHalfFloat(o[i]); }
  camera(x, z) { uTerO.value.x = this.h(x, z); }
  // Ground as chunks, each drawn only when it is in view.
  ground(mat, scene) {
    const mk = (x0, z0, c, nx, nz) => { const P = new Float32Array((nx + 1) * (nz + 1) * 3), N = new Float32Array(P.length), I = []; for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { P[k] = x0 + i * c; P[k + 2] = z0 + j * c; N[k + 1] = 1; } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; I.push(a, d, b, b, d, e); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((nx + 1) * (nz + 1) * 2), 2)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; g.computeBoundingSphere(); g.boundingSphere.radius += 8; scene.add(m); return m; }, out = [];
    const n = 62; for (let j = 0; j < D.TNZ - 1; j += n) for (let i = 0; i < D.TNX - 1; i += n) out.push(mk(D.TX0 + i * D.TC, D.TZ0 + j * D.TC, D.TC, Math.min(n, D.TNX - 1 - i), Math.min(n, D.TNZ - 1 - j)));
    const tx1 = D.TX0 + (D.TNX - 1) * D.TC, tz1 = D.TZ0 + (D.TNZ - 1) * D.TC, e = -D.AX0, bands = [[-e, -e, e, D.TZ0], [-e, tz1, e, e], [-e, D.TZ0, D.TX0, tz1], [tx1, D.TZ0, e, tz1]]; for (const [a, b, c, d] of bands) for (let z = b; z < d; z += 400) for (let x = a; x < c; x += 400) out.push(mk(x, z, D.AC, Math.min(40, (c - x) / D.AC), Math.min(40, (d - z) / D.AC)));
    for (const [a, b, c, d] of [[-4500, -4500, 4500, -e], [-4500, e, 4500, 4500], [-4500, -e, -e, e], [e, -e, 4500, e]]) { const nx = Math.ceil((c - a) / 500), nz = Math.ceil((d - b) / 500), g = new THREE.PlaneGeometry(c - a, d - b, nx, nz).rotateX(-Math.PI / 2).translate((a + c) / 2, 0, (b + d) / 2), m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); out.push(m); } return out;
  }
  // Cuts flat pieces (roads, walks, drives) along the ground's own triangles so they lie on it without gaps.
  drape(g, max = .3) {
    const p = g.attributes.position.array, nn = g.attributes.normal.array, uu = g.attributes.uv?.array, ix = g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, i) => i), P = [], N = [], U = [], v = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2], uu ? uu[i * 2] : 0, uu ? uu[i * 2 + 1] : 0];
    const cut = (Q, d) => { const A = [], B = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], s = d(a), t = d(b); if (s <= 1e-6) A.push(a); if (s >= -1e-6) B.push(a); if (s < -1e-6 && t > 1e-6 || s > 1e-6 && t < -1e-6) { const k = s / (s - t), m = a.map((q, j) => q + (b[j] - q) * k); A.push(m); B.push(m); } } return [A.length > 2 ? A : null, B.length > 2 ? B : null]; };
    const emit = Q => { for (let i = 2; i < Q.length; i++) for (const a of [Q[0], Q[i - 1], Q[i]]) { P.push(a[0], a[1], a[2]); N.push(a[3], a[4], a[5]); U.push(a[6], a[7]); } }, lines = (Q, k, o, c, f) => { let lo = 1e9, hi = -1e9; for (const a of Q) { lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k]); } let R = Q; for (let n = Math.floor((lo - o) / c) + 1; o + n * c < hi - 1e-5; n++) { const [A, B] = cut(R, a => a[k] - o - n * c); if (A) f(A); if (!B) return; R = B; } f(R); };
    const cells = (Q, ox, oz, c) => lines(Q, 0, ox, c, A => lines(A, 2, oz, c, B => { let mx = 0, mz = 0; for (const a of B) { mx += a[0]; mz += a[2]; } const i = Math.floor((mx / B.length - ox) / c), j = Math.floor((mz / B.length - oz) / c), s = ox + oz + (i + j + 1) * c, [X, Y] = cut(B, a => a[0] + a[2] - s); if (X) emit(X); if (Y) emit(Y); })), x1 = D.TX0 + (D.TNX - 1) * D.TC, z1 = D.TZ0 + (D.TNZ - 1) * D.TC;
    const area = Q => { let cx = 0, cz = 0; for (const a of Q) { cx += a[0]; cz += a[2]; } cx /= Q.length; cz /= Q.length; if (cx > D.TX0 && cx < x1 && cz > D.TZ0 && cz < z1) cells(Q, D.TX0, D.TZ0, D.TC); else if (Math.abs(cx) < -D.AX0 && Math.abs(cz) < -D.AZ0) cells(Q, D.AX0, D.AZ0, D.AC); else emit(Q); };
    for (let i = 0; i < ix.length; i += 3) { let Q = [[v(ix[i]), v(ix[i + 1]), v(ix[i + 2])]]; if (Q[0].some(a => a[1] > max)) { emit(Q[0]); continue; } for (const d of [a => a[0] - D.TX0, a => a[0] - x1, a => a[2] - D.TZ0, a => a[2] - z1, a => a[0] - D.AX0, a => a[0] + D.AX0, a => a[2] - D.AZ0, a => a[2] + D.AZ0]) { const R = []; for (const q of Q) { const [A, B] = cut(q, d); if (A) R.push(A); if (B) R.push(B); } Q = R; } for (const q of Q) area(q); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return o;
  }
}
// Light falls on the ground by its real slope.
export function slopes(m) { const f = m.onBeforeCompile, has = m.hasOwnProperty('onBeforeCompile'), key = m.customProgramCacheKey; m.onBeforeCompile = (s, r) => { if (has) f.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec2 q=(modelMatrix*vec4(transformed,1.)).xz; vec3 k=vec3(terr(q-vec2(2.5,0.))-terr(q+vec2(2.5,0.)),5.,terr(q-vec2(0.,2.5))-terr(q+vec2(0.,2.5))); if(normal.y>.5) vNormal=normalize((viewMatrix*vec4(normalize(k),0.)).xyz); }'); }; m.customProgramCacheKey = () => 'slope' + (has ? key.call(m) + m.name : ''); return m; }
