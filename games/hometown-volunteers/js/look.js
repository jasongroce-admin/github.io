// The finer points of the picture: uneven wear on walls and roads, softer shadows farther from what casts them, light through
// leaves, puddles that mirror the street, beams in hazy air, blur with speed, drifting leaves and dust. See post.js for the
// passes drawn after the scene. Phones keep the cheap ones and skip what costs a second look at the town.
import * as THREE from 'three';
import { terrGLSL, terrUniforms } from './terrain.js';
import { LITE } from './util.js';

export const uGfx = { value: { x: LITE ? 0 : 1, y: 0, z: 0, w: 0 } }; // x soft shadows, y mirror on, z mirror is for the pond
const uMir = { value: null }, uMirM = { value: new THREE.Matrix4() }, V2 = THREE.Vector2;

// Called once, before any material is built.
export function installLook() {
  const C = THREE.ShaderChunk, swap = (k, a, b) => { if (!C[k].includes(a)) { console.warn('look: ' + k + ' changed'); return; } C[k] = C[k].replace(a, b); };
  const own = '\n#ifndef GFX_U\n#define GFX_U\nuniform vec4 uGfx;\n#endif\n'; C.shadowmap_pars_fragment = own + C.shadowmap_pars_fragment; C.clipping_planes_pars_fragment += own + '#ifdef SURF\nuniform sampler2D uLk; uniform vec3 uTerO;\n#endif\n#ifdef MIRROR\nuniform sampler2D uMir; uniform mat4 uMirM; float gMir=0.; vec3 gMirP=vec3(0.);\n#endif\n';
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) u.uGfx = uGfx; }
  // Noise in the world, not in the picture: no two metres of road or siding wear the same. It moves color, shine and bumps.
  C.normal_fragment_maps += `
#if defined(STANDARD) && defined(SURF)
  { vec3 kp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition+vec3(0.,uTerO.x,0.), kn=abs((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz); bool flr=kn.y>.55; vec2 kq=flr?kp.xz:vec2(kn.x>kn.z?kp.z:kp.x,kp.y);
    vec4 ka=texture2D(uLk,kq/vec2(flr?23.:17.,23.)), kb=texture2D(uLk,kq/(flr?vec2(5.3):vec2(2.1,9.7))+.37); float wear=(ka.r-.5)*.9+(kb.g-.5)*.8, lm=dot(diffuseColor.rgb,vec3(.3,.6,.1));
    diffuseColor.rgb*=1.+wear*.34; diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,1.,.94),clamp(ka.b*2.-.8,0.,1.));
    roughnessFactor=clamp(roughnessFactor-.10-.42*smoothstep(-.02,.34,wear)-.22*(lm-.35),.34,1.);
    #ifndef LOWSURF
      vec4 kc=texture2D(uLk,kq/1.13); vec3 kt=flr?vec3(kc.r-.5,0.,kc.g-.5):vec3(kn.z*(kc.r-.5),kc.g-.5,kn.x*(kc.r-.5)); normal=normalize(normal+(viewMatrix*vec4(kt*.16+(flr?vec3(ka.g-.5,0.,ka.b-.5)*.05:vec3(0.)),0.)).xyz);
    #endif
  }
#endif
`;
  // Wet road and pond: the mirrored picture is laid over the lit surface, stronger the flatter you look at it.
  C.opaque_fragment = `
#ifdef MIRROR
  if(gMir>.002&&uGfx.y>.5){ vec4 mp=uMirM*vec4(gMirP,1.); vec2 mu=mp.xy/mp.w*.5+.5; vec3 vN=(vec4(normal-nonPerturbedNormal,0.)*viewMatrix).xyz; mu+=vN.xz*vec2(.05,.10); if(mp.w>0.&&all(greaterThan(mu,vec2(.002)))&&all(lessThan(mu,vec2(.998)))){ float st=mix(.02,.003,clamp(gMir,0.,1.)); vec3 mc=(texture2D(uMir,mu).rgb*2.+texture2D(uMir,mu+vec2(0.,st)).rgb+texture2D(uMir,mu-vec2(0.,st)).rgb)*.25; float fr=.05+.95*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.); outgoingLight=mix(outgoingLight,min(mc,vec3(6.)),clamp(fr*gMir,0.,.92)); } }
#endif
` + C.opaque_fragment;
  // Shadows are crisp at a boot and soft under a tree. Four looks ask whether whatever blocks the sun is well above this
  // spot, four more whether it is far above, and that sets how wide the edge is.
  swap('shadowmap_pars_fragment', 'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', `float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				if ( uGfx.x > .5 && shadowMapSize.x > 1200. ) {
					float mz = 1. / 219., mx = 1. / 88., hi = 0., far_ = 0.;
					for ( int i = 0; i < 4; i ++ ) { vec2 o = vogelDiskSample( i, 4, phi ); hi += 1. - textureLod( shadowMap, vec3( shadowCoord.xy + o * .16 * mx, shadowCoord.z - 2.2 * mz ), 0. ); far_ += 1. - textureLod( shadowMap, vec3( shadowCoord.xy + o * .40 * mx, shadowCoord.z - 7. * mz ), 0. ); }
					float wide = .035 + .10 * hi * .25 + .24 * far_ * .25; shadow = 0.; float sl = ( hi + far_ > 0. ) ? wide * 1.1 * mz : 0.;
					for ( int i = 0; i < 9; i ++ ) shadow += textureLod( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 9, phi ) * wide * mx, shadowCoord.z - sl ), 0. );
					shadow /= 9.;
					#ifdef LEAF
						shadow = .30 + .70 * shadow;
					#endif
					return mix( 1.0, shadow, shadowIntensity );
				}`);
  // Leaves and grass let some sun through, and it comes out yellow-green.
  swap('lights_physical_pars_fragment', 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
	#ifdef LEAF
		float thru = saturate( - dot( geometryNormal, directLight.direction ) * .75 + .25 ), into = pow( saturate( - dot( geometryViewDir, directLight.direction ) ), 3. );
		reflectedLight.directDiffuse += directLight.color * diffuseBRDF * vec3( 1.15, 1.02, .42 ) * thru * ( .34 + .9 * into );
	#endif`);
}
const wrap = (m, f, tag) => { const old = m.onBeforeCompile, own = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile'), key = m.customProgramCacheKey; const was = key.call(m); m.onBeforeCompile = (s, r) => { if (own) old.call(m, s, r); f(s); }; m.customProgramCacheKey = () => tag + (Object.prototype.hasOwnProperty.call(m, '_k') ? m._k : was); };
// Marks the surfaces made from photographs, wherever they are used.
export function wear(scene, S, noise) {
  const maps = new Set(); for (const k of ['siding', 'shingle', 'brick', 'block', 'metal', 'asphalt', 'gravel', 'concrete']) if (S[k]?.normalMap) maps.add(S[k].normalMap); const done = new Set(), T = { value: noise };
  scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && !done.has(m) && maps.has(m.normalMap)) { done.add(m); m.defines.SURF = 1; if (LITE) m.defines.LOWSURF = 1; const road = !LITE && m.defines.ROAD; if (road) m.defines.MIRROR = 1; wrap(m, s => { s.uniforms.uLk = T; if (road) mirrorUniforms(s); }, 'lk'); m.needsUpdate = true; } }); return done.size;
}
export const mirrorUniforms = s => { s.uniforms.uMir = uMir; s.uniforms.uMirM = uMirM; };

// The town again from below the road, small and every other picture, only while there is water to see it in.
export class Mirror {
  constructor(G) { this.G = G; this.on = !LITE; this.cam = new THREE.PerspectiveCamera(); this.cam.rotation.order = 'YXZ'; this.n = 0; this.ponds = (G.town.data.water || []).map(w => { let x = 0, z = 0; for (const q of w.poly) { x += q[0]; z += q[1]; } x /= w.poly.length; z /= w.poly.length; return { x, z, up: w.up, r: Math.max(...w.poly.map(q => Math.hypot(q[0] - x, q[1] - z))) }; }); }
  render(cam, wet) {
    const G = this.G, R = G.renderer, p = cam.position, T = G.town.terrain; const pond = this.ponds.find(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 90), use = this.on && G.extras && !G.room && (wet > .3 || pond); uGfx.value.y = use ? 1 : 0; if (!use) { if (this.rt && !this.on) { this.rt.dispose(); this.rt = null; } return; }
    const s = R.getDrawingBufferSize(new V2()), w = Math.max(64, s.x * .4 | 0), h = Math.max(64, s.y * .4 | 0); if (!this.rt || this.rt.width !== w || this.rt.height !== h) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: true }); uMir.value = this.rt.texture; this.n = 0; } if (this.n++ % 2) return;
    const y = pond && wet <= .3 ? (pond.up ?? T.h(pond.x, pond.z) + .02) - T.h(p.x, p.z) : T.h(p.x - cam.matrixWorld.elements[8] * 8, p.z - cam.matrixWorld.elements[10] * 8) - T.h(p.x, p.z) + .03, c = this.cam; if (p.y < y + .2) return; uGfx.value.z = pond && wet <= .3 ? 1 : 0;
    c.fov = cam.fov; c.aspect = cam.aspect; c.near = .3; c.far = cam.far; c.updateProjectionMatrix(); c.position.set(p.x, 2 * y - p.y, p.z); c.rotation.set(-cam.rotation.x, cam.rotation.y, -cam.rotation.z); c.updateMatrixWorld(); uMirM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const off = [], info = G.sections.info; for (const o of G.scene.children) { if (!o.visible) continue; const q = info.get(o); if (o.userData.flat || q && !q.keep && q.r < 18 && Math.hypot(o.position.x + q.x - p.x, o.position.z + q.z - p.z) - q.r > 75) { o.visible = false; off.push(o); } } for (const m of G.town.ground || []) if (m.visible) { m.visible = false; off.push(m); } for (const m of [G.blades]) if (m?.visible) { m.visible = false; off.push(m); }
    const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; uGfx.value.y = 0; uMir.value = null; R.setRenderTarget(this.rt); R.render(G.scene, c); R.setRenderTarget(null); uMir.value = this.rt.texture; uGfx.value.y = 1; R.shadowMap.autoUpdate = au; for (const o of off) o.visible = true;
  }
}

// Leaves on the wind and dust that catches the sun. One small batch each, wrapped around the camera like the rain is.
export class Drift {
  constructor(G) {
    this.G = G; const mk = (n, leaf) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), S = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (let i = 0; i < S.length; i++) S[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...terrUniforms, uT: { value: 0 }, uSun: { value: G.sunDir } }, vertexShader: terrGLSL + `attribute vec4 aS; uniform float uT; uniform vec3 uSun; varying vec2 vU; varying float vA; varying vec3 vC;
        void main(){ vU=uv; vec3 box=${leaf ? 'vec3(46.,9.,46.)' : 'vec3(13.,5.,13.)'}, p=aS.xyz*box; float r=aS.w*6.283;
          ${leaf ? 'p.y-=uT*(.55+aS.w*.5); p.x+=uT*.7+sin(uT*1.3+r)*.7; p.z+=cos(uT*1.1+r*2.)*.7;' : 'p.y+=sin(uT*.31+r)*.3; p.x+=uT*.12+sin(uT*.23+r*3.)*.4; p.z+=cos(uT*.19+r*5.)*.4;'}
          p=mod(p-cameraPosition,box)-box*.5+cameraPosition; float d=distance(p,cameraPosition), gr=terr(p.xz); vA=step(gr+.03,p.y)*${leaf ? 'smoothstep(1.2,3.,d)*smoothstep(23.,16.,d)' : 'smoothstep(.6,1.4,d)*smoothstep(6.5,3.5,d)'};
          vec3 look=normalize(p-cameraPosition); ${leaf ? `vC=mix(mix(vec3(.62,.20,.05),vec3(.80,.46,.08),fract(aS.w*7.)),vec3(.42,.30,.12),step(.8,fract(aS.w*13.)))*(.55+.45*abs(sin(uT*3.+r))); float a=uT*2.2+r, b=uT*1.7+r*3.; vec3 X=vec3(cos(a),sin(b)*.5,sin(a)), Y=normalize(cross(X,vec3(sin(b),.6,cos(b)))); vec4 q=viewMatrix*vec4(p+(X*position.x+Y*position.y)*(.05+.035*aS.w),1.);` : 'vC=vec3(1.,.93,.78)*1.4; vA*=.05+.55*pow(max(dot(look,uSun),0.),5.); vec4 q=viewMatrix*vec4(p,1.); q.xy+=position.xy*(.005+.006*aS.w);'} gl_Position=projectionMatrix*q; }`,
        fragmentShader: `varying vec2 vU; varying float vA; varying vec3 vC; void main(){ vec2 q=vU-.5; ${leaf ? 'float w=.34*(1.-pow(abs(q.x)*2.,1.7)); if(abs(q.y)>w||vA<.02) discard; vec3 c=vC*(.8+.4*smoothstep(.03,.0,abs(q.y))); float a=vA;' : 'float a=smoothstep(.5,.1,length(q))*vA; vec3 c=vC;'} gl_FragColor=vec4(c,a); }` });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 11; o.visible = false; G.scene.add(o); return o; };
    this.leaves = mk(LITE ? 26 : 80, true); this.dust = mk(LITE ? 60 : 260, false); this.t = 0;
  }
  tick(dt) { const G = this.G, k = G.wx.k, clear = !G.room && !k.rain && !k.snow; this.t += dt; this.leaves.visible = clear; this.dust.visible = clear && !k.gray; for (const o of [this.leaves, this.dust]) o.material.uniforms.uT.value = this.t; }
}

// Water thrown off every tire on a wet road, snow off a white one, and the headlights showing in the falling rain or snow.
const LAMPS = { engine: [.86, 1.02, 4.42], patrol: [.68, .72, 2.35], rescue: [.78, 1.12, 3.12] };
export class Wheels {
  constructor(G) { this.G = G; this.cones = new Map(); this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...terrUniforms, uN: { value: G.noise }, uT: { value: 0 }, uA: { value: 0 }, uFall: { value: 1 } }, vertexShader: terrGLSL + 'varying vec3 vP; varying vec3 vW; varying float vF; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); w.y+=terr(w.xz); vW=w.xyz; vec3 n=normalize(mat3(modelMatrix)*vec3(position.xy,0.)), v=normalize(cameraPosition-w.xyz); vF=pow(abs(dot(n,v)),1.6); gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform sampler2D uN; uniform float uT,uA,uFall; varying vec3 vP,vW; varying float vF; void main(){ float d=vP.z/15.; vec2 q=vec2(vW.x+vW.z,vW.y+uT*uFall); float n=texture2D(uN,q*vec2(.21,.05)).r*.6+texture2D(uN,q*vec2(.9,.22)).g*.7; float a=uA*vF*(1.-d)*(1.-d)*smoothstep(0.,.03,d)*(.35+n)*smoothstep(1.2,4.,distance(vW,cameraPosition)); gl_FragColor=vec4(vec3(1.,.94,.80)*a,a); }' }); }
  cone(e) { let c = this.cones.get(e); if (c) return c; const [x, y, z] = LAMPS[e.kind] || LAMPS.rescue, g = new THREE.CylinderGeometry(2.1, .09, 15, 20, 1, true).translate(0, 7.5, 0).rotateX(Math.PI / 2), o = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(g, this.m); m.position.set(s * x, y, z); m.rotation.set(.045, s * .03, 0); m.renderOrder = 12; m.scale.y = .55; o.add(m); } e.body.add(o); this.cones.set(e, o); return o; }
  throw(x, z, e, sp, k, n) { const R = Math.random, s = Math.sin(e.yaw), c = Math.cos(e.yaw), f = Math.min(1, sp / 16), snow = k.snow, g = snow ? .93 : .72; for (let i = 0; i < n; i++) this.G.puffs.add(1, x - s * R() * .5, .12 + R() * .12, z - c * R() * .5, s * sp * .30 + (R() - .5) * 1.6, .5 + f * 1.5 * R(), c * sp * .30 + (R() - .5) * 1.6, .22 + R() * .2, 1.5 + f * 1.6, .45 + R() * .5, g, g * 1.01, g * 1.04, (snow ? .5 : .26) * (.4 + f * .6), 0); }
  tick(dt) {
    const G = this.G, k = G.wx.k, e = G.eng, wet = k.rain || k.snow || k.wet, fall = k.rain || k.snow; if (fall && !G.room) this.cone(e); for (const [q, o] of this.cones) o.visible = !!fall && !G.room && q === e && !G.cab; this.m.uniforms.uT.value += dt; this.m.uniforms.uA.value = k.snow ? .7 : .45; this.m.uniforms.uFall.value = k.snow ? 1.2 : 7;
    if (!wet || G.room) return; const go = (q, rate, W) => { const sp = Math.abs(q.v || 0); if (sp < 4.5) return; for (const p of W()) if (Math.random() < dt * rate * Math.min(1.2, sp / 12)) this.throw(p.x, p.z, q, sp, k, 1); }; const lite = LITE || G.low > 1 ? .45 : 1;
    if (G.state === 'drive' && e.ch.grass < .5) go(e, 26 * lite, () => e.wheels()); for (const c of G.traffic.cars) if (!c.dead && Math.abs(c.x - e.x) < 38 && Math.abs(c.z - e.z) < 38) go(c, 11 * lite, () => { const s = Math.sin(c.yaw), n = Math.cos(c.yaw); return [-1, 1].map(i => ({ x: c.x - s * 1.4 + n * i * .75, z: c.z - n * 1.4 - s * i * .75 })); });
  }
}
