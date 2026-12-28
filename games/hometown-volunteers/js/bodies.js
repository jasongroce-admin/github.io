// Curved vehicle bodies. Each body is a smooth skin stretched over cross-sections,
// with doors, glass, lamps and grille painted on from the side, top, front and back.
import * as THREE from 'three';
import { clamp, lerp, LITE, smooth } from './util.js';
import { fxPatch } from './materials.js';

// Smooth curve through [z, value] points that never overshoots them.
export function curve(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return z => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (z > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (z - P[i][0]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; };
}
export function grid(rows, part) { // rows of points to a smooth-shaded skin
  const R = rows.length, C = rows[0].length, P = new Float32Array(R * C * 3), I = []; rows.forEach((r, i) => r.forEach((p, j) => P.set(p, (i * C + j) * 3)));
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(R * C).fill(part), 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const polar = (a, n) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), r = (c ** n + s ** n) ** (-1 / n); return [c * r, s * r]; };
// Lower body from sill to deck. corner: how tightly the ends turn; round: how square the shoulder is.
export function hull({ z0, z1, half, low, deck, round = 4.2, corner = 9, nose = () => 0, tail = () => 0, wheels = [], wr = 0, flare = .03, crease = .016, waist = .5, N = 96, x = 0 }) {
  const rows = [], M = 15, m = (z0 + z1) / 2, hl = (z1 - z0) / 2; for (let i = 0; i <= N; i++) {
    const t = -Math.cos(i / N * Math.PI), e = lerp(t, i / N * 2 - 1, .45), z = m + e * hl, w = half(z) * Math.max(0, 1 - Math.abs(e) ** corner) ** (1 / 2.7), top = deck(z), lo = low(z), yc = lerp(lo, top, waist), side = [];
    for (let j = 0; j <= 9; j++) { const y = lerp(lo, yc, j / 9), q = 1 - j / 9; side.push([w * (1 - .075 * q ** 2.4), y]); }
    for (let j = 1; j <= M; j++) { const [c, s] = polar(j / M * Math.PI / 2, round); side.push([w * c, yc + (top - yc) * s]); }
    const pts = side.map(([X, y]) => { const k = smooth(.7, 1, Math.abs(e)), edge = X / (w || 1); if (edge > .85) { for (const wz of wheels) { const d = Math.hypot(z - wz, y - wr) - wr - .07; X += flare * Math.exp(-((d / .085) ** 2)); } X -= crease * Math.exp(-(((y - lerp(lo, top, .46)) / .085) ** 2)) * (1 - k); } return [X, y, z - (e > 0 ? nose(y) : -tail(y)) * k]; });
    rows.push([...pts.map(p => [x + p[0], p[1], p[2]]), ...pts.slice(0, -1).reverse().map(p => [x - p[0], p[1], p[2]])]);
  } const g = grid(rows, 0), n = g.attributes.normal, C = rows[0].length; for (let j = 0; j < C; j++) { n.setXYZ(j, 0, 0, -1); n.setXYZ(N * C + j, 0, 0, 1); } return g; // the two end seams face straight out
}
// Cabin: windshield, roof and back glass in one skin, leaning in toward the roof.
export function cabin({ z0, z1, half, base, roof, lean = .3, round = 4, bow = .16, N = 60 }) {
  const rows = [], M = 20; for (let i = 0; i <= N; i++) {
    const u = i / N, z = lerp(z0, z1, u), g = half(z), b = base(z), H = Math.max(.002, roof(z) - b), pts = [];
    for (let j = 0; j <= M; j++) { const [c, s] = polar(j / M * Math.PI / 2, round), y = b + H * s, X = (g - lean * (y - b)) * c, f = u > .5 ? smooth(.45, .9, u) : -smooth(.55, .1, u) * .55; pts.push([X, y, z - bow * f * (X / g) ** 2]); }
    rows.push([...pts, ...pts.slice(0, -1).reverse().map(p => [-p[0], p[1], p[2]])]);
  } return grid(rows, 1);
}
// Artwork: four views on one sheet, drawn in metres. Clear = body paint. The second sheet holds shine and lamps.
export function artwork({ z0, z1, H, X }, draw, K = 2) {
  if (LITE) K /= 2;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 1024 * K; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), s = b.getContext('2d'); s.fillStyle = 'rgb(80,0,0)'; s.fillRect(0, 0, 1024 * K, 1024 * K);
  const V = { side: [0, 0, 1024, 512, z0, z1, H], top: [0, 512, 1024, 256, z0, z1, X], front: [0, 768, 512, 256, 0, X, H], back: [512, 768, 512, 256, 0, X, H] };
  const view = n => { const [x, y, w, h, a0, a1, top] = V[n], pen = {}; for (const [k, c] of [['g', g], ['s', s]]) { pen[k] = f => { c.save(); c.setTransform(K, 0, 0, K, x, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(x * K, y * K, w * K, h * K); c.clip(); c.setTransform(w * K / (a1 - a0), 0, 0, -h * K / top, x * K - a0 * w * K / (a1 - a0), (y + h) * K); f(c); c.restore(); }; }
    const ax = n === 'side' ? -1 : n === 'top' ? 1 : 0, past = P => ax < 0 ? P : P.map(p => p[ax] === 0 ? (ax ? [p[0], -.05] : [-.05, p[1]]) : p); // run past the center line, so the two mirrored halves meet with no seam
    const path = (P0, r = 0) => c => { const P = past(P0); c.beginPath(); if (!r) { P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); } else { const n = P.length; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], o = P[(i + n - 1) % n], k = (u) => { const l = Math.hypot(u[0] - p[0], u[1] - p[1]) || 1, d = Math.min(r, l / 2); return [p[0] + (u[0] - p[0]) / l * d, p[1] + (u[1] - p[1]) / l * d]; }, A = k(o), B = k(q); i ? c.lineTo(...A) : c.moveTo(...A); c.quadraticCurveTo(...p, ...B); } } c.closePath(); };
    pen.fill = (P, color, rough = .5, head = 0, tail = 0, r = 0) => { const p = path(P, r); pen.g(c => { p(c); c.fillStyle = color; c.fill(); }); pen.s(c => { p(c); c.fillStyle = `rgb(${rough * 255 | 0},${head * 255 | 0},${tail * 255 | 0})`; c.fill(); }); };
    pen.line = (P, w = .012, color = 'rgba(4,4,5,.82)') => pen.g(c => { c.beginPath(); past(P).forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = w; c.strokeStyle = color; c.lineJoin = 'round'; c.stroke(); });
    pen.text = (t, x, y, h, color, flip = 1, font = '800') => pen.g(c => { c.translate(x, y); c.scale(flip * h / 100, -h / 100); c.font = `${font} 100px "Arial Narrow",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, 0, 0); }); return pen; };
  draw(view); const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; return { art: T(a, true), shine: T(b, false), box: new THREE.Vector4(z0, z1, H, X) };
}
export function skin(art, color, { wheels = [], wr = 0, cut = .065, fx = null, brake = { value: .25 }, lamps = { value: 1 }, open = { value: new THREE.Vector2() }, pass = '' } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .36, metalness: .28, clearcoat: 1, clearcoatRoughness: .035, side: THREE.FrontSide }), W = [0, 1, 2].map(i => wheels[i] ?? 99); if (fx) fxPatch(m, { instanced: false, fx }); const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (fx) prev(sh, r); Object.assign(sh.uniforms, { uArt: { value: art.art }, uShine: { value: art.shine }, uBox: { value: art.box }, uWell: { value: new THREE.Vector4(...W, wr) }, uCut: { value: cut }, uBrake: brake, uLamp: lamps, uOpen: open });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart; varying vec3 vBP,vBN; varying float vPt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP=position; vBN=normal; vPt=aPart;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBP,vBN; varying float vPt; uniform sampler2D uArt,uShine; uniform vec4 uBox,uWell; uniform float uCut,uBrake,uLamp; uniform vec2 uOpen; vec4 bArt; vec3 bShine;
      void bodyArt(){ vec3 n=normalize(vBN), dx=dFdx(vBP), dy=dFdy(vBP); vec2 s,o,p,gx,gy; float X=abs(vBP.x), sg=sign(vBP.x);
        if(vPt<.5&&vBP.y<uWell.w*2.+.3) for(int i=0;i<3;i++) if(length(vec2(vBP.z-uWell[i],vBP.y-uWell.w))<uWell.w+uCut) discard;
        float side=vPt<.5?.60:.52; s=vec2(1.,1.);
        if(abs(n.x)>side){ s=vec2(1./(uBox.y-uBox.x),.5/uBox.z); o=vec2(-uBox.x*s.x,.5); p=vec2(vBP.z,vBP.y); gx=vec2(dx.z,dx.y); gy=vec2(dy.z,dy.y); }
        else if(abs(n.z)>.62&&(vPt<.5||n.y<.25)){ s=vec2(.5/uBox.w,.25/uBox.z); o=vec2(n.z>0.?0.:.5,0.); p=vec2(X,vBP.y); gx=vec2(dx.x*sg,dx.y); gy=vec2(dy.x*sg,dy.y); }
        else { s=vec2(1./(uBox.y-uBox.x),.25/uBox.w); o=vec2(-uBox.x*s.x,.25); p=vec2(vBP.z,X); gx=vec2(dx.z,dx.x*sg); gy=vec2(dy.z,dy.x*sg); }
        vec2 u=o+p*s; bArt=textureGrad(uArt,u,gx*s,gy*s); bShine=textureGrad(uShine,u,gx*s,gy*s).rgb; if(uOpen.y>uOpen.x&&vPt<.5&&n.y>.7&&X<.80&&vBP.z>uOpen.x-1.15&&vBP.z<uOpen.y+.2) discard; if(uOpen.y>uOpen.x&&vPt>.5&&vBP.x>0.&&vBP.z>uOpen.x&&vBP.z<uOpen.y&&abs(n.x)>side&&bArt.a>.9&&bShine.r<.08) discard;
        ${pass ? 'bool hole=bArt.a>.9&&bShine.r<.02;' : ''} ${pass === 'glass' ? 'if(!hole||bShine.g<.2) discard; bArt.a=0.;' : pass ? 'if(hole) discard;' : ''} }`)
      .replace('#include <color_fragment>', 'bodyArt(); diffuseColor.rgb=mix(diffuseColor.rgb,bArt.rgb,bArt.a);\n#include <color_fragment>')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,max(.04,bShine.r),bArt.a);')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,${pass ? '0.' : 'bShine.r>.10&&bShine.r<.2?.95:0.'},bArt.a);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.93,.80)*${pass ? '0.' : 'bShine.g'}*bArt.a*2.6*uLamp+vec3(1.,.035,.02)*bShine.b*bArt.a*uBrake*3.;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat*=1.-bArt.a*smoothstep(.3,.6,bShine.r);'); };
  if (pass) { const go = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { go(sh, r); if (pass === 'glass') sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float tint=bShine.g>.75?.60:bShine.g>.5?.38:.10; diffuseColor.a=clamp(tint+max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))*.9,0.,.97);\n#include <opaque_fragment>`); }; }
  m.customProgramCacheKey = () => 'body' + (fx ? 'fx' : '') + pass; m.userData.brake = brake; m.userData.open = open; return m;
}

// ---------- cars ----------
const flat = v => () => v;
export const CAR = {
  sedan: { L: 4.85, W: 1.85, wr: .335, wz: [1.42, -1.4], low: .19, deck: [[-2.43, .84], [-2.25, 1.0], [-1.8, 1.06], [-1.1, 1.045], [0, .99], [.95, .975], [1.5, .915], [2.0, .8], [2.3, .68], [2.43, .6]], roof: [[-1.98, 1.03], [-1.45, 1.26], [-.85, 1.41], [-.2, 1.46], [.25, 1.42], [.7, 1.26], [1.34, .95]], doors: [1.02, -.02, -1.0], wing: .95 },
  suv: { L: 4.65, W: 1.88, wr: .365, wz: [1.38, -1.36], low: .25, deck: [[-2.33, .98], [-2.2, 1.09], [-1.5, 1.11], [0, 1.07], [.9, 1.07], [1.45, 1.02], [1.95, .92], [2.2, .8], [2.33, .7]], roof: [[-2.24, 1.05], [-2.05, 1.40], [-1.75, 1.60], [-1.0, 1.695], [-.2, 1.7], [.2, 1.65], [.6, 1.46], [1.2, 1.06]], doors: [.93, -.08, -1.02], wing: .9, hatch: 1 },
  patrol: { L: 4.95, W: 1.98, wr: .375, wz: [1.48, -1.44], low: .22, deck: [[-2.33, .98], [-2.2, 1.09], [-1.5, 1.11], [0, 1.07], [.9, 1.07], [1.45, 1.02], [1.95, .92], [2.2, .8], [2.33, .7]], roof: [[-2.24, 1.05], [-2.05, 1.40], [-1.75, 1.60], [-1.0, 1.695], [-.2, 1.7], [.2, 1.65], [.6, 1.46], [1.2, 1.06]], doors: [.93, -.08, -1.02], wing: .9, hatch: 1, livery: 1 },
  pickup: { L: 5.85, W: 2.03, wr: .405, wz: [1.88, -1.82], low: .37, round: 6, deck: [[-2.93, 1.2], [-2.8, 1.25], [-1, 1.26], [1.15, 1.25], [1.8, 1.21], [2.45, 1.13], [2.75, 1.02], [2.93, .9]], roof: [[-1.12, 1.2], [-1.04, 1.62], [-.86, 1.84], [-.3, 1.92], [.3, 1.91], [.62, 1.80], [1.0, 1.52], [1.42, 1.22]], doors: [1.12, .12, -.88], wing: 1.1, bed: [-2.8, -1.16], bow: .1 },
  // crew cab chassis truck: the painted shell stops behind the cab, a flat deck is built on behind it
  ram: { like: 'pickup', flat: -.98, L: 6.1, W: 2.03, wr: .455, wz: [2.02, -1.72], low: .52, round: 5.2, deck: [[-1.0, 1.42], [-.6, 1.43], [1.35, 1.43], [1.75, 1.425], [2.3, 1.39], [2.75, 1.33], [2.95, 1.24], [3.05, 1.12]], roof: [[-.99, 1.42], [-.96, 1.76], [-.84, 2.0], [-.3, 2.10], [.75, 2.09], [1.08, 1.98], [1.42, 1.70], [1.84, 1.41]], doors: [1.5, .42, -.62], wing: 1.46, bow: .1, ram: 1 },
  van: { L: 5.12, W: 1.99, wr: .35, wz: [1.56, -1.5], low: .19, deck: [[-2.56, 1.0], [-2.45, 1.1], [-1.5, 1.12], [.6, 1.06], [1.2, 1.04], [1.8, .93], [2.3, .78], [2.56, .62]], roof: [[-2.5, 1.05], [-2.34, 1.46], [-2.05, 1.69], [-1.3, 1.77], [0, 1.76], [.55, 1.68], [1.0, 1.44], [1.66, 1.0]], doors: [1.18, .18, -.98], wing: 1.2, hatch: 1 }
};
const DARK = '#0b0f13', TRIM = '#141516';
const built = {};
export function carParts(name, K) {
  if (built[name]) return built[name]; const S = CAR[name], type = S.like || name, L2 = S.L / 2, deck = curve(S.deck), roof = curve(S.roof), rz0 = S.roof[0][0], rz1 = S.roof.at(-1)[0], hw = S.W / 2;
  const half = curve([[-L2, hw * .95], [-L2 * .7, hw * .985], [-.3, hw], [L2 * .55, hw * .985], [L2, hw * .92]]), g = [
    hull({ z0: S.flat ?? -L2, z1: L2, half, low: z => S.low + .10 * smooth(L2 - .55, L2, Math.abs(z)), deck, round: S.round || 4, corner: type === 'pickup' ? 13 : 9, nose: y => .02 + .34 * Math.max(0, y - .52) ** 1.35 + .10 * Math.max(0, .42 - y), tail: S.flat ? () => 0 : y => .10 * Math.max(0, y - .85) + .16 * Math.max(0, .45 - y), wheels: S.wz, wr: S.wr }),
    cabin({ z0: rz0, z1: rz1, half: z => half(z) - .055, base: z => deck(z) - .07, roof: z => Math.max(roof(z), deck(z) - .068), lean: type === 'pickup' ? .24 : .30, bow: S.bow ?? .2 })];
  const box = { z0: -L2 - .05, z1: L2 + .05, H: 2.1, X: 1.1 }, [d0, d1, d2] = S.doors, art = artwork(box, view => {
    const s = view('side'), t = view('top'), f = view('front'), b = view('back'), belt = z => deck(z) + .012;
    // sills, arches and door cuts
    if (S.livery) { s.fill([[d2 - .09, S.low], [d0, S.low], [d0 + .015, 1.12], [d2 - .10, 1.12]], '#f1f1ee', .3); s.fill([[-L2, .70], [L2, .60], [L2, .635], [-L2, .755]], '#c9a441', .25); t.fill([[-1.7, 0], [-1.7, .6], [.45, .6], [.45, 0]], '#f1f1ee', .3); }
    s.fill([[-L2, 0], [L2, 0], [L2, S.low + .14], [L2 - .7, S.low + .06], [-L2 + .7, S.low + .06], [-L2, S.low + .16]], TRIM, .75); for (const wz of S.wz) { const P = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 1.3 - .47; P.push([wz + Math.cos(a) * (S.wr + .085), S.wr + Math.sin(a) * (S.wr + .085)]); } s.line(P, type === 'pickup' || type === 'suv' || type === 'patrol' ? .07 : .022, '#101112'); }
    const y0 = S.low + .13, cut = z => s.line([[z, y0], [z + .015, (y0 + belt(z)) / 2], [z, belt(z) + .02]]); cut(d0); cut(d1); if (type === 'pickup') cut(d2); else { const wz = S.wz[1], r = S.wr + .1; const P = [[d2 - .10, belt(d2) + .02]]; for (let i = 0; i < 8; i++) { const a = 1.1 - i * .16; P.push([wz + Math.cos(a) * r, S.wr + Math.sin(a) * r]); } P.push([wz + r + .1, y0]); s.line(P); } s.line([[d0, y0], [type === 'pickup' ? d2 : S.wz[1] + S.wr + .2, y0]]);
    for (const z of [d1 + .17, d2 + (type === 'pickup' ? .17 : .16)]) s.fill([[z - .11, deck(z) - .165], [z + .11, deck(z) - .165], [z + .11, deck(z) - .115], [z - .11, deck(z) - .115]], 'rgba(8,8,9,.55)', .4, 0, 0, .02);
    if (S.bed) { s.line([[-1.13, y0 + .1], [-1.13, 1.25]], .018); s.line([[-2.86, 1.225], [-1.15, 1.225]], .03, '#121314'); } s.line([[-L2 + .06, .62], [S.wz[1] - S.wr - .1, .6]], .01, 'rgba(5,5,6,.6)');
    // side glass, following the roof line, split at the pillars
    const top = z => roof(z) - .085 - .03 * smooth(rz1 - .6, rz1, z), lo = z => belt(z) + .035, glass = (a, c) => { const P = []; for (let i = 0; i <= 20; i++) { const z = lerp(a, c, i / 20); if (top(z) > lo(z) + .02) P.push([z, top(z)]); } if (P.length < 3) return; s.fill([...P, [P.at(-1)[0], lo(P.at(-1)[0])], [P[0][0], lo(P[0][0])]], S.ram ? '#3a464e' : DARK, .04, 0, 0, .035); }; const zf = rz1 - .34, zr = rz0 + (S.hatch ? .22 : .34); const frame = []; for (let i = 0; i <= 30; i++) { const z = lerp(zr - .03, zf + .04, i / 30); frame.push([z, Math.max(lo(z) - .02, top(z) + .022)]); } s.fill([...frame, [zf + .04, lo(zf) - .025], [zr - .03, lo(zr) - .025]], '#090a0b', .3, 0, 0, .03); glass(d1 + .045, zf); if (S.hatch) { glass(d2 + .02, d1 - .045); glass(zr, d2 - .07); } else glass(zr, d1 - .045);
    // hood, windshield and back glass from above
    const X = z => half(z); t.line([[rz1 + .06, X(rz1) - .12], [L2 - .35, X(L2) - .24], [L2 - .22, 0]], .014); t.line([[rz1 + .06, X(rz1) - .12], [rz1 + .07, 0]], .05, '#0c0d0e'); t.line([[rz1 - .1, .34], [L2 - .5, .26]], .012, 'rgba(0,0,0,.16)');
    const g1 = S.roof.at(-3)[0], wsT = lerp(S.roof.at(-3)[0], S.roof.at(-4)[0], .35); t.fill([[rz1 - .01, 0], [rz1 - .06, X(rz1) - .2], [rz1 - .16, X(rz1) - .15], [wsT - .05, X(wsT) - .28], [wsT, X(wsT) - .4], [wsT + .06, 0]], S.ram ? '#36424a' : DARK, .04, 0, 0, .03); void g1;
    const rb = S.roof[0][0], rt = S.hatch ? S.roof[2][0] - .02 : S.roof[2][0] - .16; if (type !== 'pickup') { t.fill([[rb + (S.hatch ? .03 : .06), 0], [rb + (S.hatch ? .05 : .1), X(rb) - .22], [rt, X(rt) - .3], [rt, 0]], DARK, .04, 0, 0, .03); t.line([[rb - .03, 0], [rb - .03, X(rb) - .1]], .014); } else { if (S.bed) t.fill([[S.bed[0], 0], [S.bed[0], hw - .13], [S.bed[1], hw - .13], [S.bed[1], 0]], '#0d0e0f', .8, 0, 0, .02); if (S.bed) for (let i = 1; i < 4; i++) t.line([[lerp(...S.bed, i / 4), 0], [lerp(...S.bed, i / 4), hw - .13]], .012, 'rgba(70,72,75,.5)'); }
    if (type === 'suv' || type === 'van') for (const k of [1]) t.line([[rt - .02, X(0) - .36], [wsT, X(0) - .36]], .03, '#17181a'); if (type === 'sedan') t.fill([[-.75, 0], [-.75, .4], [.02, .42], [.02, 0]], '#0c0f12', .05, 0, 0, .06);
    // face
    const hy = deck(L2 - .12) - .045, gy = type === 'pickup' ? .62 : .5, lampH = type === 'pickup' ? .2 : .125; const lamp = (p, back) => { p.fill(back[0], back[1], .06, 0, 0, .03); };
    f.fill([[0, S.low], [hw, S.low], [hw, S.low + .17], [hw - .3, S.low + .2], [.55, S.low + .13], [0, S.low + .13]], TRIM, .75); f.fill([[0, gy], [hw * (type === 'pickup' ? .62 : .5), gy + .02], [hw * .60, hy - .03], [0, hy - .01]], '#0a0b0c', .5, 0, 0, .04); for (let i = 0; i < (type === 'pickup' ? 3 : 5); i++) { const y = lerp(gy + .05, hy - .06, (i + .5) / (type === 'pickup' ? 3 : 5)); f.fill([[0, y - .009], [hw * .54, y - .006], [hw * .54, y + .010], [0, y + .013]], type === 'pickup' ? '#c9ccce' : '#4b4f52', .14); }
    f.line([[0, hy], [hw * .6, hy - .02]], .016, '#d3d6d8'); f.fill([[.0, gy - .19], [.48, gy - .19], [.52, gy - .06], [0, gy - .05]], '#0b0c0d', .7, 0, 0, .02); f.fill([[0, gy - .165], [.155, gy - .165], [.155, gy - .07], [0, gy - .07]], '#d9dcda', .5);
    const F = [[hw * .60, hy - lampH - .01], [hw * 1.02, hy - lampH + .03], [hw * 1.02, hy + .045], [hw * .8, hy + .015], [hw * .60, hy - .015]]; f.fill(F, '#20262b', .05, 0, 0, .025); f.fill([[hw * .64, hy - lampH + .02], [hw * .77, hy - lampH + .025], [hw * .77, hy - .02], [hw * .64, hy - .03]], '#f4f6f8', .06, .62, 0, .03); f.fill([[hw * .80, hy - lampH + .04], [hw * .9, hy - lampH + .05], [hw * .9, hy], [hw * .8, hy - .01]], '#eef0f2', .06, .25, 0, .03); f.line([[hw * .62, hy - .008], [hw * .98, hy + .03]], .012, '#fdfdfd'); f.fill([[hw * .74, S.low + .2], [hw * .88, S.low + .22], [hw * .88, S.low + .28], [hw * .74, S.low + .27]], '#cfd3d6', .1, .1, 0, .02);
    s.fill([[L2 - .52, hy + .0], [L2 + .05, hy - lampH + .03], [L2 + .05, hy + .03], [L2 - .42, hy + .055]], '#c3c9ce', .06, .12, 0, .02); s.fill([[L2 - .62, .62], [L2 - .5, .62], [L2 - .5, .655], [L2 - .62, .655]], '#c56a13', .2, 0, .0, .01);
    if (S.ram) { // heavy-duty Chevrolet face: a barred grille split by a body-color band, stacked lamps with amber outer ends
      const G0 = gy - .02, G1 = hy + .05, w = hw * .56, mid = (G0 + G1) / 2; for (const [a, c] of [[G0, mid - .045], [mid + .045, G1]]) { f.fill([[0, a], [w, a + .01], [w, c - .01], [0, c]], '#cfd3d6', .12, 0, 0, .02); f.fill([[0, a + .025], [w - .025, a + .03], [w - .025, c - .03], [0, c - .025]], '#0a0b0c', .5, 0, 0, .015); for (let i = 1; i < 4; i++) f.line([[0, lerp(a, c, i / 4)], [w - .03, lerp(a, c, i / 4)]], .008, '#4b4f53'); }
      const a = w + .025, y0 = gy - .02, y1 = hy + .035; f.fill([[a, y0], [hw * 1.03, y0 + .02], [hw * 1.03, y1 - .02], [a, y1]], '#aeb6bb', .05, 0, 0, .025); f.line([[a, (y0 + y1) / 2], [hw * 1.03, (y0 + y1) / 2]], .014, '#1b1e20'); for (const [p, q] of [[y0 + .03, (y0 + y1) / 2 - .02], [(y0 + y1) / 2 + .02, y1 - .03]]) { f.fill([[a + .02, p], [a + .2, p + .003], [a + .2, q], [a + .02, q]], '#e9eef1', .05, .5, 0, .03); f.fill([[a + .23, p + .005], [hw * 1.03, p + .01], [hw * 1.03, q - .005], [a + .23, q]], '#e58a1f', .08, .28, 0, .02); } s.fill([[L2 - .34, y0 + .05], [L2 + .05, y0 + .02], [L2 + .05, y1 - .01], [L2 - .34, y1 - .04]], '#aeb6bb', .06, .08, 0, .02); s.fill([[L2 - .32, y0 + .07], [L2 - .1, y0 + .06], [L2 - .1, y1 - .04], [L2 - .32, y1 - .06]], '#e58a1f', .08, .2, 0, .02);
    } else if (S.ramOld) { f.fill([[0, gy + .02], [.045, gy + .02], [.045, hy - .02], [0, hy - .02]], '#d9dcde', .14); f.fill([[0, (gy + hy) / 2 - .035], [hw * .6, (gy + hy) / 2 - .03], [hw * .6, (gy + hy) / 2 + .035], [0, (gy + hy) / 2 + .035]], '#d9dcde', .14); f.line([[0, gy], [hw * .6, gy + .01], [hw * .63, hy - .03], [0, hy]], .035, '#d9dcde'); }
    if (S.flat) { b.fill([[0, 1.5], [.62, 1.5], [.56, 1.95], [0, 1.96]], DARK, .04, 0, 0, .05); s.fill([[S.flat - .1, S.low], [d2, S.low], [d2, S.low + .1], [S.flat - .1, S.low + .1]], TRIM, .75); return; }
    // back
    const ty = deck(-L2 + .12) - .06, th = S.hatch ? .24 : type === 'pickup' ? .34 : .15; b.fill([[0, 0], [hw + .1, 0], [hw + .1, S.low + .19], [0, S.low + .15]], TRIM, .75); b.fill([[hw * (type === 'pickup' ? .84 : .56), ty - th], [hw * 1.05, ty - th - .02], [hw * 1.05, ty + .02], [hw * (type === 'pickup' ? .84 : .58), ty]], '#7e0d10', .06, 0, .8, .03); b.fill([[hw * (type === 'pickup' ? .86 : .62), ty - th * .62], [hw * .95, ty - th * .62], [hw * .95, ty - th * .45], [hw * (type === 'pickup' ? .86 : .62), ty - th * .45]], '#e9e6e2', .06, .06, .2, .01);
    const lip = type === 'pickup' ? .62 : S.hatch ? .55 : .66; b.line([[0, lip], [hw * (type === 'pickup' ? .82 : .72), lip], [hw * (type === 'pickup' ? .82 : .74), ty + .1]], .014); b.fill([[0, lip + (type === 'pickup' ? -.24 : .07)], [.155, lip + (type === 'pickup' ? -.24 : .07)], [.155, lip + (type === 'pickup' ? -.15 : .165)], [0, lip + (type === 'pickup' ? -.15 : .165)]], '#e4e6e2', .5); if (type === 'pickup') { b.fill([[0, .4], [hw, .4], [hw, .58], [.3, .58], [.28, .5], [0, .5]], '#b9bdc0', .14, 0, 0, .02); b.fill([[0, 1.05], [.11, 1.05], [.11, 1.12], [0, 1.12]], '#111', .5); } else b.line([[0, lip + .21], [hw * .5, lip + .22]], .02, '#c9ccce'); s.fill([[-L2 - .05, ty - th], [-L2 + .3, ty - th + .04], [-L2 + (type === 'pickup' ? .1 : .4), ty + .01], [-L2 - .05, ty + .02]], '#7e0d10', .06, 0, .7, .02);
    if (S.hatch) t.line([[rt - .03, 0], [rt - .02, X(rt) - .26]], .02, 'rgba(5,5,5,.7)');
  }, K); return built[name] = { S, g, art, half, deck, roof };
}

// ---------- fire engine cab ----------
let truck; export function cabParts(cb, K) {
  if (truck) return truck; const nose = cb + 3.46, half = curve([[cb - .05, 1.16], [cb + 1.9, 1.17], [cb + 2.5, 1.175], [nose, 1.10]]), hood = curve([[cb + 2.0, .86], [cb + 2.6, .82], [nose, .64]]), g = [
    hull({ z0: cb - .05, z1: nose, half, low: () => .60, deck: curve([[cb, 1.86], [cb + 2.05, 1.86], [cb + 2.35, 1.72], [cb + 2.62, 1.46], [cb + 3.1, 1.37], [nose, 1.20]]), round: 4.6, corner: 11, wheels: [cb + 2.72], wr: .52, flare: .05, crease: .012, nose: y => .30 * Math.max(0, y - .75) ** 1.3 }),
    hull({ z0: cb + 1.95, z1: nose + .1, half: hood, low: () => .92, deck: curve([[cb + 1.95, 1.95], [cb + 2.5, 1.90], [cb + 3.0, 1.79], [cb + 3.35, 1.63], [nose + .1, 1.54]]), round: 3, corner: 12, crease: 0, nose: y => .26 * Math.max(0, y - .95) ** 1.4 }),
    cabin({ z0: cb - .02, z1: cb + 2.52, half: () => 1.145, base: () => 1.76, roof: curve([[cb - .02, 1.78], [cb + .05, 2.5], [cb + .22, 2.74], [cb + .7, 2.80], [cb + 1.55, 2.80], [cb + 1.86, 2.70], [cb + 2.1, 2.40], [cb + 2.52, 1.80]]), lean: .075, round: 7, bow: .24 })];
  const art = artwork({ z0: cb - .1, z1: nose + .2, H: 3, X: 1.3 }, view => {
    const s = view('side'), t = view('top'), f = view('front'), line = P => s.line(P, .016), D = [[cb + 1.12, cb + 2.12], [cb + .10, cb + 1.0]];
    s.fill([[cb - .1, 0], [nose + .2, 0], [nose + .2, .70], [cb - .1, .70]], '#26282a', .6); s.fill([[cb - .1, 1.12], [cb + 2.05, 1.12], [cb + 2.2, 1.12], [cb + 2.2, 1.28], [cb - .1, 1.28]], '#f1ead2', .3); s.fill([[cb - .1, 1.31], [cb + 2.2, 1.31], [cb + 2.2, 1.34], [cb - .1, 1.34]], '#d9a833', .2);
    for (const [a, b] of D) { line([[a, .74], [b - .02, .74], [b, .9], [b, 1.82], [b - (a > cb + .5 ? .17 : 0), 2.62], [a, 2.62], [a, .74]]); const slope = a > cb + .5; s.fill([[a + .09, 1.86], [b - .06, 1.86], [slope ? b - .20 : b - .06, 2.54], [a + .09, 2.54]], '#0a0e12', .04, 0, 0, .07); s.line([[a + .09, 1.86], [b - .06, 1.86], [slope ? b - .20 : b - .06, 2.54], [a + .09, 2.54], [a + .09, 1.86]], .028, '#08090a'); s.fill([[a + .06, 1.60], [a + .26, 1.60], [a + .26, 1.68], [a + .06, 1.68]], '#17191a', .5, 0, 0, .02); }
    const wz = cb + 2.72, P = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 3.6 - .23; P.push([wz + Math.cos(a) * .615, .52 + Math.sin(a) * .615]); } s.line(P, .05, '#cfd3d6'); for (let i = 0; i < 4; i++) s.fill([[cb + 2.32, 1.5 + i * .035 - .2], [cb + 2.52, 1.5 + i * .035 - .2], [cb + 2.52, 1.515 + i * .035 - .2], [cb + 2.32, 1.515 + i * .035 - .2]], 'rgba(5,5,5,.6)', .6);
    t.fill([[cb + 2.60, 0], [cb + 2.45, .62], [cb + 2.33, .93], [cb + 1.98, .90], [cb + 1.92, .5], [cb + 1.93, 0]], '#0a0e12', .04, 0, 0, .05); t.line([[cb + 1.92, .0], [cb + 2.5, .0]], .05, '#0a0b0c'); t.line([[cb + 2.2, .3], [cb + 2.46, .72]], .02, '#050505'); t.line([[cb + 2.62, .3], [nose, .24]], .012, 'rgba(0,0,0,.28)');
    f.fill([[0, 1.90], [1.02, 1.90], [.98, 2.62], [0, 2.66]], '#0a0e12', .04, 0, 0, .07); f.fill([[0, .92], [.60, .95], [.53, 1.47], [0, 1.50]], '#c9cdd0', .14, 0, 0, .05); f.fill([[0, .96], [.55, .985], [.49, 1.43], [0, 1.455]], '#0a0b0c', .5, 0, 0, .04); for (let i = 0; i < 7; i++) f.fill([[0, 1.0 + i * .063], [.535 - i * .006, 1.005 + i * .063], [.535 - i * .006, 1.027 + i * .063], [0, 1.025 + i * .063]], '#d5d8da', .14); f.fill([[0, 1.36], [.2, 1.36], [.2, 1.43], [0, 1.43]], '#c9a13a', .15);
    f.fill([[.66, .93], [1.08, .97], [1.10, 1.27], [.72, 1.23]], '#1d2226', .05, 0, 0, .06); f.fill([[.70, .98], [.86, .99], [.87, 1.17], [.72, 1.16]], '#f4f6f8', .06, .75, 0, .06); f.fill([[.89, 1.0], [1.0, 1.01], [1.01, 1.17], [.90, 1.17]], '#e9edf0', .06, .3, 0, .05); f.fill([[1.03, 1.0], [1.10, 1.0], [1.10, 1.2], [1.04, 1.2]], '#d2741a', .1, 0, 0, .02); s.fill([[nose - .30, .98], [nose + .2, .96], [nose + .2, 1.24], [nose - .16, 1.24]], '#aeb6bc', .06, .15, 0, .05); f.fill([[0, 0], [1.3, 0], [1.3, .7], [0, .7]], '#26282a', .6);
  }, K); return truck = { g, art };
}
