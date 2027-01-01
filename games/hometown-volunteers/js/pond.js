// The pond at Kennard Lake Estates: level water with a muddy edge, a gravel lane down from Brandon Drive, and the way to the
// neighbors' dock. This small part is always here. The dock itself and the fishing load when somebody comes near.
import * as THREE from 'three';
import { clamp, LITE, segDist, wrapAngle } from './util.js';
import { atEase } from './pets.js';
import { shared } from './materials.js';
import { mirrorUniforms } from './look.js';
import { terrGLSL, terrUniforms } from './terrain.js';

// True heights, in metres on the town's own scale. The laser scan saw the top of the water at about -2.7.
export const WATER = -2.6, DECK = WATER + .36, DOCK = { x: -645, half: .8, land: 40.9, top: 39.5, foot: 32, neck: 20, lip: 16.4, left: -649, right: -641 };
// The way in starts at the corner where Brandon Drive turns from north to west. GATE is the small picnic spot there.
export const GATE = { x: -547.4, z: 105.6, table: { x: -547.2, z: 104.6, yaw: .5 }, bin: [-543.5, 108.0], sign: [-557.2, 109.6, .25] };
const LANE = [[-552.6, 120.6], [-553.6, 113], [-557.5, 104.5], [-568, 95], [-588, 84], [-608, 72], [-624, 61.5], [-636, 54.5], [-643, 51]], PAD = [-645.5, 50.6, 4.4, 3.6], REST = [-547.4, 105.6, 7.2, 6], MID = [-647, -6], FAR = 330, IN = .24;
const near = w => /Lake Estates/.test(w.name || '');

/** Before the town is laid out: a lane to the dock, and this pond is left for us to draw. */
export function prepare(data) {
  const w = (data.water || []).find(near); if (!w) return data; w.up = WATER; data.roads.push({ id: 'rpond', kind: 'drive', width: 3.2, pts: LANE });
  data.trees = (data.trees || []).filter(t => !(t[0] > -652 && t[0] < -637 && t[1] > 28 && t[1] < 64)); return data;
}
/** A shape given in true heights over the town's flat plan, made ready for the lift that every vertex gets. */
export function level(T, g, up = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + up - T.h(p.getX(i), p.getZ(i))); p.needsUpdate = true; return g; }
/** How high the boards are here, or null off the dock. */
export function boards(T, x, z, e = 0) {
  const d = DOCK, a = Math.abs(x - d.x); if (z > d.lip - e && z < d.neck + e && x > d.left - e && x < d.right + e || a < d.half + e && z >= d.neck && z <= d.foot) return DECK;
  if (a < d.half + e && z > d.foot && z < d.land) { const top = T.h(d.x, d.land) + .05; return z > d.top ? top : DECK + (top - DECK) * (z - d.foot) / (d.top - d.foot); } return null;
}
// Water and mud are cut along the ground's own triangles, so they bend nowhere.
function sheet(T, box, keep, y) {
  const C = 2.5, X0 = -820, Z0 = -740, i0 = Math.floor((box[0] - X0) / C), i1 = Math.ceil((box[2] - X0) / C), j0 = Math.floor((box[1] - Z0) / C), j1 = Math.ceil((box[3] - Z0) / C), P = [], N = [], I = [], id = new Map(), v = (i, j) => { const k = j * 999 + i; if (id.has(k)) return id.get(k); const x = X0 + i * C, z = Z0 + j * C, n = P.length / 3; P.push(x, y(x, z), z); N.push(0, 1, 0); id.set(k, n); return n; };
  for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { if (![0, 1].some(a => [0, 1].some(b => keep(T.h(X0 + (i + a) * C, Z0 + (j + b) * C))))) continue; const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 6; return g;
}
const RINGS = LITE ? 5 : 9;
export class Pond {
  constructor(G) {
    this.G = G; const T = G.town, w = (T.data.water || []).find(near); this.w = w; if (!w) return; this.T = T.terrain; this.rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 9, 0)); this.ring = 0; this.o = new THREE.Group(); this.o.name = 'pond'; this.surface();
    const old = T.homeFloor; T.homeFloor = (x, z) => this.floor(x, z) || old?.(x, z); this.dry = null; this.game = null; this.soon = null;
  }
  // ---------- the water ----------
  surface() {
    this.sky = { value: new THREE.Color(.75, .84, .92) };
    const T = this.T, noise = this.G.noise, xs = this.w.poly.map(p => p[0]), zs = this.w.poly.map(p => p[1]), box = [Math.min(...xs) - 8, Math.min(...zs) - 8, Math.max(...xs) + 8, Math.max(...zs) + 8], frag = 'varying vec2 vP; uniform sampler2D uN; uniform float uTime;\n' + terrGLSL + '\nfloat deep(vec2 p){ return ' + WATER.toFixed(2) + '-terr(p)-uTerO.x; }', put = (m, s) => { Object.assign(s.uniforms, terrUniforms, { uN: { value: noise }, uTime: shared.uTime }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=(modelMatrix*vec4(position,1.)).xz;'); };
    const mud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8 }); mud.onBeforeCompile = s => { put(mud, s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + frag).replace('#include <map_fragment>', `
      vec4 n=texture2D(uN,vP/4.7), k=texture2D(uN,vP/.83); float d=-deep(vP)+(n.r-.5)*.26, e=smoothstep(.46,.12,d); diffuseColor.rgb=mix(vec3(.205,.165,.105),vec3(.085,.068,.045),smoothstep(.22,-.02,d))*(.74+k.g*.5); roughnessFactorMud=mix(1.,.42,smoothstep(.16,.0,d)); diffuseColor.a=e;`).replace('void main() {', 'float roughnessFactorMud=1.;\nvoid main() {').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=roughnessFactorMud;'); };
    const M = this.mud = new THREE.Mesh(sheet(T, box, h => h < WATER + .75, () => .012), mud); M.receiveShadow = true; M.userData.flat = true; M.renderOrder = -2; M.name = 'shore';
    const m = new THREE.MeshStandardMaterial({ color: 0x2a3a2c, roughness: .07, metalness: 0, envMapIntensity: 1.7, transparent: true, depthWrite: false }); if (!LITE) m.defines.MIRROR = 1;
    m.onBeforeCompile = s => { put(m, s); mirrorUniforms(s); s.uniforms.uRing = { value: this.rings }; s.uniforms.uSky = this.sky; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${frag} uniform vec4 uRing[${RINGS}]; uniform vec3 uSky;`).replace('#include <map_fragment>', `
      float dp=deep(vP), mid=smoothstep(33.,8.,distance(vP,vec2(${MID[0]}.,${MID[1]}.)*vec2(1.,1.))); vec4 mk=texture2D(uN,vP/27.+uTime*.0012); diffuseColor.rgb=mix(vec3(.105,.108,.052),vec3(.030,.058,.046),mid*.8+mk.r*.2)*(.86+mk.g*.28); diffuseColor.a=smoothstep(-.005,.055,dp)*mix(.80,.985,smoothstep(.03,.14,dp));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 r=texture2D(uN,vP/3.7+uTime*vec2(.016,.010)).rg+texture2D(uN,vP.yx/1.5-uTime*vec2(.022,.013)).gb-1.; vec2 w=r*.055*(.45+texture2D(uN,vP/41.-uTime*.004).r); for(int i=0;i<${RINGS};i++){ vec4 q=uRing[i]; if(q.z<5.){ vec2 o=vP-q.xy; float d=length(o)+1e-3, f=q.z*1.05, b=d-f; w+=o/d*sin(b*17.)*exp(-b*b*(7./(1.+q.z)))*q.w*exp(-q.z*.85)*smoothstep(0.,.12,d); } } normal=normalize(normal+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz);
      #ifdef MIRROR
       gMir=uGfx.z; gMirP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
      #endif
      }`).replace('#include <opaque_fragment>', `
      { float off=1.;
      #ifdef MIRROR
       off=1.-step(.5,uGfx.y);
      #endif
       vec3 v=normalize(vViewPosition), rd=(vec4(reflect(-v,normal),0.)*viewMatrix).xyz; float fr=.03+.90*pow(1.-clamp(dot(normal,v),0.,1.),3.6), up=clamp(rd.y,0.,1.); vec2 cp=vP/190.+rd.xz/(up+.16)*.16; float cl=smoothstep(.50,.72,texture2D(uN,cp).r*.7+texture2D(uN,cp*3.1).a*.3)*smoothstep(0.,.10,up);
       vec3 sky=mix(uSky*1.02,uSky*vec3(.36,.55,.92),smoothstep(0.,.55,up)); sky=mix(sky,uSky*1.25,cl*.7); outgoingLight=mix(outgoingLight,sky,fr*off*.94); } // a plain sky lies on the water where the second look at the town is switched off
      #include <opaque_fragment>`); };
    const S = this.sheet = new THREE.Mesh(sheet(T, box, h => h < WATER + .02, (x, z) => WATER - T.h(x, z)), m); S.userData.flat = true; S.renderOrder = -1; S.receiveShadow = true; S.name = 'water'; this.o.add(M, S); this.G.scene.add(this.o);
    const spread = ([X, Z, A, B]) => { const p = new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), u = p.attributes.uv, q = p.attributes.position, nn = p.attributes.normal; for (let i = 0; i < u.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.hypot(x, z), r = 1 + Math.sin(Math.atan2(z, x) * 3 + 1) * .05; q.setXYZ(i, X + x * A * r, .014, Z + z * B * r); u.setXY(i, q.getX(i) / 3, q.getZ(i) / 3); nn.setXYZ(i, 1.2 + a * (A - 1), 1, A + .5); } return p; };
    const path = this.G.town.ribbon([[DOCK.x, 48.6], [DOCK.x, DOCK.land - .3]], 0, 2.1, .016, 3), mat = this.G.town.mats.gravel; for (const g of [spread(PAD), spread(REST), path]) { const o = new THREE.Mesh(T.drape(g), mat); o.receiveShadow = true; o.userData.flat = true; this.o.add(o); }
  }
  /** A ring that spreads from a spot, k strong. */
  ripple(x, z, k = .3) { const r = this.rings[this.ring = (this.ring + 1) % RINGS]; r.set(x, z, 0, k); }
  /** How high the water stands over the ground plan at a spot. */
  y(x, z) { return WATER - this.T.h(x, z); }
  wet(x, z, pad = 0) { return this.T.h(x, z) < WATER - pad; }
  floor(x, z) { if (x < -650 || x > -640 || z < 16 || z > 42) return 0; const b = boards(this.T, x, z); return b === null ? 0 : Math.max(.02, b - this.T.h(x, z)); }
  get far() { const p = this.G.state === 'foot' ? this.G.me : this.G.eng; return p ? Math.min(Math.hypot(p.x - DOCK.x, p.z - 20), Math.hypot(p.x - GATE.x, p.z - GATE.z)) : 1e9; }
  // ---------- you ----------
  /** Nobody walks on the water: you stay on the boards or the bank. */
  push(p) {
    if (!this.w || p.x < -700 || p.x > -600 || p.z < -60 || p.z > 50) { this.dry = null; return; } const ok = (x, z) => { const d = DOCK; if (x > d.left + IN && x < d.right - IN && z > d.lip + IN && z < d.neck - IN || Math.abs(x - d.x) < d.half - IN && z > d.neck - IN - .1 && z < d.land) return !this.game?.blocks(x, z); return !this.wet(x, z, .03) && !this.game?.blocks(x, z); };
    const q = this.dry; if (ok(p.x, p.z) || !q) { if (!q && !ok(p.x, p.z)) { for (let r = .4; r < 45; r += .4) for (let a = 0; a < 6.28; a += .4) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (ok(x, z)) { p.x = x; p.z = z; this.dry = { x, z }; return; } } return; } this.dry = { x: p.x, z: p.z }; return; }
    if (ok(p.x, q.z)) p.z = q.z; else if (ok(q.x, p.z)) p.x = q.x; else { p.x = q.x; p.z = q.z; } this.dry = { x: p.x, z: p.z };
  }
  /** A truck stops at the water's edge instead of driving in. */
  park() { const G = this.G, e = G.eng; if (G.state !== 'drive' || Math.hypot(e.x - MID[0], e.z - MID[1]) > 70) { this.bank = null; return; } const s = Math.sin(e.yaw), c = Math.cos(e.yaw), l = (e.L || 6) / 2, bad = [-l, 0, l].some(f => this.wet(e.x + s * f, e.z + c * f, .02)) || boards(this.T, e.x + s * l, e.z + c * l, .6) !== null; if (!bad) { this.bank = [e.x, e.z, e.yaw]; return; } if (!this.bank) return; [e.x, e.z] = this.bank; e.yaw = this.bank[2]; if (Math.abs(e.v) > 2) G.bump?.(Math.abs(e.v) * .5); e.v = -Math.sign(e.v) * Math.min(1, Math.abs(e.v) * .15); if (!this.said) { this.said = 1; G.hint('That is the pond. The goose would never let you forget it.'); } }
  // ---------- every frame ----------
  // Add ?fish to the address and free roam starts beside the picnic table, for trying things out.
  hop = /[?&]fish\b/.test(globalThis.location?.search || '');
  tick(dt) {
    if (!this.w) return; const G = this.G, far = this.far; for (const r of this.rings) r.z += dt; if (G.scene.fog) this.sky.value.copy(G.scene.fog.color); this.o.visible = !G.room; this.park();
    if (far < FAR && !this.soon && !G.room) { this.soon = import('./fishing.js').then(m => m.open(this)).then(g => { this.game = g; }).catch(e => { console.warn(e); G.after?.(20, () => { this.soon = null; }); }); } this.game?.tick(dt, far); if (this.hop && G.state === 'foot' && atEase(G) && !G.fading) { this.hop = false; const t = GATE.table; const x = t.x - 1.6, z = t.z + 1.8; G.me.place(x, z, Math.atan2(t.x - x, t.z - z)); G.yaw = G.me.yaw; }
  }
  steer(I) { this.game?.steer(I); }
  facing(dt) { return this.game?.facing(dt) ?? null; }
  near(m) { return this.game?.near(m) || null; }
  marks() { return this.game?.marks() || []; }
  get on() { return !!this.game?.on; }
  get busy() { return !!this.game?.busy; }
  get wide() { return this.game?.wide || 0; }
  /** Put the rod down at once, for a call or when you go somewhere else. */
  drop() { this.game?.leave(true); }
}
