// Rain, snow and what they do: how the town looks, how the tires grip, and what happens to a truck on wet grass.
import * as THREE from 'three';
import { terrUniforms, terrGLSL } from './terrain.js';
import { Kit } from './models.js';
import { canvasTex } from './util.js';
import { WX } from './wx.js';

const uWx = { value: { x: 0, y: 0, z: 0, w: 0 } }; // x wet, y snow; a plain object, so every material shares this one
export const KINDS = {
  clear: { name: 'Clear' },
  after: { name: 'Just rained', wet: .75, mud: 1, gray: .45, fog: .0018 },
  rain: { name: 'Rain', wet: 1, mud: 1, gray: .9, fog: .0036, rain: 1 },
  snow: { name: 'Snow', snow: 1, gray: .8, fog: .0046, flakes: 1 }
};
const TIPS = {
  after: 'It just quit raining. Roads are still wet and the grass is soft.',
  rain: 'Roads are slick. Brake early, and stay off the wet grass or you will sink.',
  snow: 'Roads are snow covered. Slow down, and give yourself three times the room to stop.'
};

// Every built-in material learns to get wet and to hold snow on whatever faces up. Called once, before anything is drawn.
export function installWeather() {
  const C = THREE.ShaderChunk; C.clipping_planes_pars_fragment += '\nuniform vec4 uWx;\n';
  C.normal_fragment_maps += `
#if defined(STANDARD) && !defined(DRY)
  if(uWx.x+uWx.y>.001){
    vec3 wn=(vec4(nonPerturbedNormal,0.)*viewMatrix).xyz, wp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; float up=wn.y;
    float nz=.5+.25*sin(wp.x*.71+sin(wp.z*.53)*1.7)+.25*sin(wp.z*.83+sin(wp.x*.37)*2.1), fine=fract(sin(dot(floor(wp.xz*9.),vec2(12.99,78.23)))*43758.5);
    float w=uWx.x*smoothstep(.2,.8,up); diffuseColor.rgb*=1.-.42*w; roughnessFactor=mix(roughnessFactor,.44,w*.9);
    #ifdef ROAD
      roughnessFactor=mix(roughnessFactor,.10,w*smoothstep(.62,.80,nz));
      normal=normalize(mix(normal,nonPerturbedNormal,w*smoothstep(.62,.8,nz)));
    #endif
    float s=uWx.y*smoothstep(.42,.72,up+(nz-.5)*.12);
    #ifdef ROAD
      float tr=1.-smoothstep(.16,.42,abs(abs(abs(vEd.x)-1.7)-.8)); s*=mix(.93,.30,tr*step(vEd.y,90.))-.12*nz;
    #endif
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90)*(.93+.07*fine),s); roughnessFactor=mix(roughnessFactor,.86,s); metalnessFactor*=1.-s; normal=normalize(mix(normal,nonPerturbedNormal,s*.8));
  }
#endif
`;
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) u.uWx = uWx; }
}
// People stay clean and dry; nobody wants a snow drift on their shoulders.
export const dry = o => o.traverse(m => { for (const q of [].concat(m.material || [])) if (q.isMeshStandardMaterial && !q.defines.DRY) { q.defines.DRY = 1; q.needsUpdate = true; } });

export class Weather {
  constructor(G, { sky, env, mobile }) {
    this.G = G; this.sky = sky; this.env = env; this.k = KINDS.clear; this.fog0 = { c: G.scene.fog.color.clone(), d: G.scene.fog.density }; this.sun0 = G.sun.color.clone(); this.hemi0 = G.hemi.color.clone();
    const mk = (n, snow) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const S = new Float32Array(n * 4); for (let i = 0; i < S.length; i++) S[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...terrUniforms, uT: { value: 0 }, uV: { value: new THREE.Vector3() } }, vertexShader: terrGLSL + `attribute vec4 aS; uniform float uT; uniform vec3 uV; varying vec2 vU; varying float vA;
        void main(){ vU=uv; vec3 box=vec3(34.,15.,34.); float sp=${snow ? '1.1+aS.w*.7' : '9.5+aS.w*2.5'}; vec3 p=aS.xyz*box; p.y-=uT*sp; ${snow ? 'p.x+=sin(uT*.8+aS.w*40.)*.6+uT*.5; p.z+=cos(uT*.7+aS.w*23.)*.6;' : 'p.x+=uT*1.1;'}
          p=mod(p-cameraPosition,box)-box*.5+cameraPosition; float gr=terr(p.xz); vec3 vel=${snow ? 'vec3(0.)' : 'vec3(1.1,-sp,0.)-uV*.55'}; vec4 a=viewMatrix*vec4(p,1.); float d=length(a.xyz); vA=smoothstep(1.3,2.6,d)*smoothstep(17.,9.,d)*step(gr,p.y);
          ${snow ? 'float s=.012+.012*aS.w; a.xy+=position.xy*s*2.;' : 'vec3 v=(viewMatrix*vec4(vel,0.)).xyz*.045; vec3 sd=normalize(cross(v,a.xyz)+1e-5); a.xyz+=v*position.y+sd*position.x*max(.007,d*.0016);'} gl_Position=projectionMatrix*a; }`,
        fragmentShader: `varying vec2 vU; varying float vA; void main(){ ${snow ? 'float a=smoothstep(.5,.15,length(vU-.5))*.9; vec3 c=vec3(.92,.95,1.);' : 'float a=(1.-abs(vU.x-.5)*2.)*smoothstep(0.,.4,vU.y)*.5; vec3 c=vec3(.78,.84,.92);'} gl_FragColor=vec4(c,a*vA); }` });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 12; o.visible = false; G.scene.add(o); return o; };
    this.rain = mk(mobile ? 1600 : 4200, false); this.flakes = mk(mobile ? 1500 : 3800, true); this.t = 0;
  }
  pick(def, rnd) { // lessons stay clear, a call can ask for its own weather, the rest is up to the player or to luck
    if (def?.wx) return def.wx; if (!def || def.kind.startsWith('Train')) return 'clear'; let p = null; try { p = localStorage.getItem('hv-weather'); } catch { } p = new URLSearchParams(location.search).get('wx') || p; if (KINDS[p]) return p; if (new URLSearchParams(location.search).has('seed')) return 'clear'; const r = rnd(); return r < .74 ? 'clear' : r < .84 ? 'after' : r < .93 ? 'rain' : 'snow';
  }
  set(id) {
    const G = this.G, k = this.k = KINDS[id] || KINDS.clear; WX.kind = id; WX.wet = k.wet || 0; WX.snow = k.snow || 0; WX.mud = k.mud || 0; const g = k.gray || 0; this.sky.userData.u.uGray.value = g; G.scene.fog.color.copy(this.fog0.c).lerp(new THREE.Color(k.snow ? 0xb9c1ca : 0x8f979d), Math.min(1, g * 1.1)); G.scene.fog.density = k.fog || this.fog0.d; G.sun.color.copy(this.sun0).lerp(new THREE.Color(0xdfe6ee), g); G.hemi.color.copy(this.hemi0); G.scene.environment = this.env(g > .6 ? .85 : g > .2 ? .45 : 0); this.light(G.room);
    this.told = !TIPS[id]; this.sunk = 0; this.leaf(!!k.snow);
  }
  leaf(bare) { for (const k of ['leaf', 'leafFar']) { const m = this.G.town.reg.kinds[k]?.mat; if (m && !!m.defines.BARE !== bare) { bare ? m.defines.BARE = 1 : delete m.defines.BARE; m.needsUpdate = true; } } if (this.G.blades) this.G.blades.visible = !bare && (this.G.low || 0) < 4; }
  light(R) { const G = this.G, g = this.k.gray || 0; uWx.value.x = R ? 0 : WX.wet; uWx.value.y = R ? 0 : WX.snow; for (const m of G.town.ground) m.visible = !R; G.scene.environmentIntensity = R ? R.amb || .20 : .85 + g * .1; G.hemi.intensity = R ? R.hemi || .25 : .55 + g * .6; const H = G.hemi; H.userData.c ||= [H.color.getHex(), H.groundColor.getHex()]; H.color.setHex(R?.warm || H.userData.c[0]); H.groundColor.setHex(R?.warm ? 0xb9aa92 : H.userData.c[1]); G.sun.intensity = R ? 0 : 3.5 * (1 - g * .86); G.post.rays = this.canRay() && g < .3; this.rain.visible = !R && !!this.k.rain; this.flakes.visible = !R && !!this.k.flakes; }
  canRay() { this.ray0 ??= this.G.post.rays; return this.ray0 && (this.G.low || 0) < 2; }
  tick(dt) {
    const G = this.G; this.t += dt; if (WX.wet + WX.snow > 0 && (this.dryT = (this.dryT || 0) - dt) < 0) { this.dryT = 1; for (const o of G.scene.children) if (o.userData.person && o.visible) dry(o); for (const p of Object.values(G.faces?.p || {})) dry(p.root || p.p?.root || p); } for (const o of [this.rain, this.flakes]) if (o.visible) { o.material.uniforms.uT.value = this.t; const e = G.state === 'drive' ? G.eng : null; o.material.uniforms.uV.value.set(e ? Math.sin(e.yaw) * e.v : 0, 0, e ? Math.cos(e.yaw) * e.v : 0); }
    if (!this.told && G.state === 'drive' && Math.abs(G.eng.v) > 1) { this.told = true; G.hint(TIPS[WX.kind]); } if (G.state === 'drive') this.mud(); { const c = G.cam.position; G.closed.show(c.x, c.z); }
  }
  // Wet grass. Rock it back and forth the way you would at home, or call for a pull.
  mud() { const G = this.G, c = G.eng.ch, on = c.sink > .8; if (on && !this.sunk) { this.sunk = G.time; G.stuck = (G.stuck || 0) + 1; G.hint(G.touch ? 'You are stuck. Rock it: Brake, then Gas, and again. Or tap Call for a pull.' : 'You are stuck in the mud. Rock it: [S], then [W], and again. Or press [Y] for a pull.'); } else if (this.sunk && c.sink < .25) { this.sunk = 0; G.hint('You rocked it loose. Get back on the road.'); } }
  prompt() { const G = this.G; return G.state === 'drive' && this.sunk && !G.fading ? ['Y', 'Call for a pull', 'yes'] : null; }
  tow() { const G = this.G, e = G.eng; if (!this.prompt()) return false; const r = G.town.roadAt(e.x, e.z, 90, true); if (!r) return false; G.radio('You', 'Dispatch, I am stuck in the grass. Can somebody bring a tractor?'); G.fade(() => { const yaw = Math.atan2(r.seg.b[0] - r.seg.a[0], r.seg.b[1] - r.seg.a[1]); e.place(r.px - Math.cos(yaw) * 1.7, r.pz + Math.sin(yaw) * 1.7, yaw); e.ch.sink = 0; this.sunk = 0; G.chase = yaw; G.radio('Neighbor with a tractor', 'There you go. Took me five minutes to get here. Stay off the grass after a rain!'); }); return true; }
}

// ---------- the edge of the map ----------
export class Closed {
  constructor(G, list) {
    this.G = G; this.q = list.map(c => ({ x: c.pos[0], z: c.pos[1], fx: c.faces[0], fz: c.faces[1], w: c.width, road: c.road }));
    const sign = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "Arial Narrow", Arial, sans-serif'; g.fillText('ROAD', w / 2, 82); g.fillText('CLOSED', w / 2, 180, 440); }), stripe = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6410f'; for (let x = -40; x < w + 40; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 64, 0); g.lineTo(x + 32, 0); g.fill(); } });
    const M = new THREE.MeshStandardMaterial({ map: stripe, roughness: .5, emissive: 0xffffff, emissiveMap: stripe, emissiveIntensity: .12 }), S = new THREE.MeshStandardMaterial({ map: sign, roughness: .5, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: .15 });
    for (const c of this.q) { const o = new THREE.Group(), k = new Kit(), half = c.w / 2 + 1.1, n = 3, W = half * 2 / n; for (let i = 0; i < n; i++) { const x = -half + W * (i + .5); for (const s of [-1, 1]) { k.box('alu', .06, 1.62, .06, x + s * W * .36, .81, 0, .01); k.box('alu', .07, .06, 1.3, x + s * W * .36, .05, 0, .01); k.box('amber', .16, .16, .09, x + s * W * .36, 1.74, 0, .04); } for (const y of [.55, .98, 1.41]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W * .94, .2, .03), M); b.position.set(x, y, .05); o.add(b); } } const p = new THREE.Mesh(new THREE.BoxGeometry(1.52, .76, .03), S); p.position.set(0, 1.28, .09); o.add(p, k.build()); o.position.set(c.x, 0, c.z); o.rotation.y = Math.atan2(c.fx, c.fz); o.traverse(m => { m.castShadow = true; }); G.scene.add(o); c.o = o; }
  }
  // Nothing drives past the signs, on the road or around them.
  hold(e) {
    const G = this.G, half = e.L / 2 + .4; let n = null, over = 0; for (const c of this.q) { const dx = e.x - c.x, dz = e.z - c.z, a = dx * c.fx + dz * c.fz, s = Math.abs(dx * c.fz - dz * c.fx); if (s < 60 && a < half && a > -60 && half - a > over) { over = half - a; n = [c.fx, c.fz]; } }
    const B = [[-2085 - e.x, 1, 0], [e.x - 1985, -1, 0], [-1935 - e.z, 0, 1], [e.z - 2085, 0, -1]]; for (const [o, x, z] of B) if (o > over) { over = o; n = [x, z]; } if (!n) return; e.x += n[0] * over; e.z += n[1] * over; const f = Math.sin(e.yaw) * n[0] + Math.cos(e.yaw) * n[1]; if (e.v * f < 0) { const v = Math.abs(e.v); if (v > 2) G.bump?.(v * .5); e.v = -e.v * .12; e.ch.vx = e.v; e.ch.vy = 0; } if (G.time - (this.said || -20) > 9) { this.said = G.time; G.hint('Road closed. The game map ends here, so turn around.'); }
  }
  show(x, z) { for (const c of this.q) c.o.visible = Math.hypot(c.x - x, c.z - z) < 700; }
}
