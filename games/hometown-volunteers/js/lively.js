// Livelier people: hands that rest instead of gripping air, wrists in line with the arm, a coat hem that lifts with the knee,
// wet eyes, skin with pores and uneven color, and eyes on the patient while the hands work. One switch turns all of it off.
import * as THREE from 'three';
import { H } from './human.js';
import { hang } from './wardrobe.js';
import { clamp, damp, smooth } from './util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, UP = new V3(0, 1, 0), all = new Set();
export const lively = { on: true, fine: true }; try { lively.on = localStorage.getItem('hv-lively') !== 'old'; } catch { }
/** Runs f now and again whenever the switch is used. */
export const onLively = f => { all.add(f); f(); };
/** New or old people, for everyone at once. */
export function setLively(on) { lively.on = on; try { localStorage.setItem('hv-lively', on ? 'new' : 'old'); } catch { } for (const f of all) f(); }
/** A computer that had to give up detail gets the plain faces back. The hands cost nothing and stay. */
export function lighten(low) { const f = low < 3; if (f !== lively.fine) { lively.fine = f; for (const g of all) g(); } }

// ---------- hands ----------
// Every finger bone's turn for a hand at rest: fingers side by side with a soft curl, thumb along the first finger. fist 1 is at ease, more closes it.
function rested(p, fist) {
  const g = p.rig, J = p.S.J, out = {}; for (const s of 'LR') { const R = g.rest[s], ac = R.across, th = ac.clone().negate(), set = out[s] = {};
    for (let f = 1; f <= 5; f++) { const id = i => H.id[`f${f}${i}${s}`], pt = [1, 2, 3].map(i => J[id(i)]); pt.push(new V3(...H.B.tips[s][f]).multiplyScalar(p.S.tall || 1)); let prev = new Q4();
      for (let i = 1; i <= 3; i++) { const d = pt[i].clone().sub(pt[i - 1]).normalize(); let D; if (f === 1) D = [R.fwd.clone().multiplyScalar(.80).addScaledVector(R.palm, .42).addScaledVector(th, .34), R.fwd.clone().multiplyScalar(.92).addScaledVector(R.palm, .42).addScaledVector(th, .02), R.fwd.clone().multiplyScalar(.90).addScaledVector(R.palm, .48).addScaledVector(th, -.12)][i - 1].normalize();
        else { const b = R.fwd.clone().addScaledVector(ac, [.075, .02, -.045, -.115][f - 2]).normalize(), a = [[.54, .74, .44], [.58, .78, .45], [.61, .80, .46], [.64, .82, .47]][f - 2].slice(0, i).reduce((x, y) => x + y * fist, 0); D = b.clone().multiplyScalar(Math.cos(a)).addScaledVector(R.palm, Math.sin(a)).normalize(); }
        const q = new Q4().setFromUnitVectors(d, D); set[id(i)] = prev.clone().invert().multiply(q); prev = q; } } } return out;
}
const d = new V3(), pl = new V3(), a = new V3(), b = new V3(), basis = (x, y) => new M4().makeBasis(x, y, x.clone().cross(y));
/** Call after the arms are placed: straightens the wrist of any hand that holds nothing. */
export function wrists(p, dt, g, fw, rt, go) {
  const W = p.ease ||= { L: 0, R: 0 }; for (const s of 'LR') {
    d.copy(g.p('hand' + s)).sub(g.p('farm' + s)).normalize(); const free = lively.on && !p.down && !p.sit && !p.wave && g.grips[s] === 'rest' && !(p.side?.busy); // a hand on the hip stays there
    W[s] = damp(W[s], free ? Math.max(clamp(go * 1.6), smooth(.55, .85, -d.y)) : 0, 9, dt || .016); const w = W[s]; if (w < .01) continue;
    const R = g.rest[s], e = s === 'L' ? 1 : -1; pl.copy(rt).multiplyScalar(e).addScaledVector(UP, -.35).addScaledVector(fw, -.15); pl.addScaledVector(d, -pl.dot(d)).normalize(); a.copy(R.fwd); b.copy(R.palm); b.addScaledVector(a, -b.dot(a)).normalize();
    const D = d.clone().multiplyScalar(.995).addScaledVector(pl, .09).normalize(), P = pl.clone().addScaledVector(D, -pl.dot(D)).normalize(); g.hand(s, new Q4().setFromRotationMatrix(basis(D, P)).multiply(new Q4().setFromRotationMatrix(basis(a, b)).invert()), w); }
}
// How the fingers close on a charged hose. Turns of each finger bone inside the hand, from Handcraft's "Handle" and "Rail", (c) 2026 Kevin Ngo, MIT License (HANDCRAFT-LICENSE.txt).
const HOSE = {"f11L":[-0.165,-0.247,0.49,0.819],"f12L":[0.112,-0.341,0.57,0.739],"f13L":[0.245,-0.359,0.559,0.706],"f21L":[0.057,0.021,0.02,0.998],"f22L":[0.184,-0.182,-0.158,0.953],"f23L":[-0.261,0.292,0.263,-0.882],"f31L":[0.015,-0.065,-0.071,0.995],"f32L":[-0.256,0.301,0.381,-0.836],"f33L":[-0.345,0.407,0.539,-0.652],"f41L":[-0.034,-0.068,-0.099,0.992],"f42L":[-0.225,0.295,0.49,-0.789],"f43L":[-0.31,0.375,0.68,-0.548],"f51L":[-0.114,0.032,0.092,0.989],"f52L":[0.071,-0.117,-0.288,0.948],"f53L":[-0.193,0.241,0.582,-0.752],"f11R":[0.176,-0.186,0.527,-0.811],"f12R":[-0.19,-0.235,0.639,-0.707],"f13R":[-0.39,-0.197,0.635,-0.638],"f21R":[0.107,0.034,0.032,0.993],"f22R":[0.37,0.413,0.394,0.733],"f23R":[0.465,0.555,0.544,0.424],"f31R":[0.071,0.126,0.154,0.977],"f32R":[0.366,0.426,0.544,0.623],"f33R":[0.446,0.511,0.681,0.276],"f41R":[-0.013,0.092,0.145,0.985],"f42R":[0.28,0.356,0.588,0.67],"f43R":[0.363,0.419,0.753,0.353],"f51R":[-0.109,-0.028,-0.077,0.991],"f52R":[0.119,0.166,0.398,0.894],"f53R":[0.246,0.29,0.692,0.614]};
let hose = null; const q0 = new Q4(), q1 = new Q4();
/** Call after the fingers are set. */
export function fingers(p, dt, g, go) {
  const W = p.ease, T = p.byTool?.[0], on = lively.on && T?.visible && !p.tool ? 1 : 0; p.hoseW = damp(p.hoseW || 0, on, 12, dt || .016);
  if (p.hoseW > .01) { hose ||= Object.entries(HOSE).map(([k, v]) => [H.id[k], new Q4(...v).normalize(), k.at(-1), k[2] === '1']); for (const s of 'LR') { let prev = null; for (const [id, q, k, first] of hose) { if (k !== s) continue; q0.copy(q); if (!first) q0.premultiply(q1.copy(prev).invert()); g.L[id].slerp(q0, p.hoseW); prev = q; } g.redo(H.id['hand' + s]); } }
  if (!W || W.L < .01 && W.R < .01) return; p.restL ||= [rested(p, 1), rested(p, 1.5)]; const run = smooth(2, 3.6, Math.hypot(p.vx || 0, p.vz || 0)) * go;
  for (const s of 'LR') { if (W[s] < .01) continue; const A = p.restL[0][s], B = p.restL[1][s]; for (const k in A) g.L[k].slerp(q0.copy(A[k]).slerp(B[k], run), W[s]); g.redo(H.id['hand' + s]); }
}
/** Eyes on the person being helped. */
export function gaze(p, dt, g) {
  const on = lively.on && p.reach && p.gaze ? 1 : 0; p.gazeW = damp(p.gazeW || 0, on, 5, dt || .016); if (p.gazeW < .01 || !p.gaze) return;
  for (const [n, k] of [['neck', .5], ['head', .9]]) { const f = new V3(0, 0, 1).applyQuaternion(g.w('head')), w = p.gaze.clone().sub(g.p('head')).normalize(), ax = f.clone().cross(w), an = Math.atan2(ax.length(), f.dot(w)); if (an > .02) g.turn(n, ax.normalize(), Math.min(an * k, .7) * p.gazeW); }
}

// ---------- the turnout coat ----------
// Below the belt the cloth follows the thigh under it, so a raised knee lifts the hem instead of poking through.
export function hem(T, S) {
  const J = S.J, hip = J[H.id.thighL].y, hx = Math.abs(J[H.id.thighL].x), L = H.id.thighL, R = H.id.thighR, C = H.id.hips;
  for (const k of ['coat', 'skirt']) { const g = T[k].geometry; if (g.userData.hem) continue; g.userData.hem = 1; const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, was = [I.array.slice(), W.array.slice()];
    for (let i = 0; i < P.count; i++) { if ([0, 1, 2, 3].some(j => W.getComponent(i, j) > .05 && /arm|hand|farm|^f\d|fart/.test(H.names[I.getComponent(i, j)]))) continue; const down = smooth(hip + .06, hip - .10, P.getY(i)); if (down <= 0) continue; const l = down * smooth(-hx * .75, hx * .75, P.getX(i)); I.setXYZW(i, L, R, C, C); W.setXYZW(i, l, down - l, 1 - down, 0); }
    const now = [I.array.slice(), W.array.slice()], put = () => { const v = lively.on ? now : was; I.array.set(v[0]); W.array.set(v[1]); I.needsUpdate = W.needsUpdate = true; }; all.add(put); put(); }
}

// ---------- faces seen up close ----------
function pores(m0, E, man) {
  const m = m0.clone(), prev = m0.onBeforeCompile, k0 = m0.customProgramCacheKey(), V = value => ({ value });
  m.onBeforeCompile=(s,r)=>{prev.call(m,s,r);Object.assign(s.uniforms,{uEL:V(E.eye.L),uLip:V(new V3(0,E.lip,E.lipZ)),uMan:V(man?1:0)});
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRs;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRs=position;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRs;uniform vec3 uEL,uLip;uniform float uMan;float gP=0.,gOil=0.;
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float pore(vec3 p){if(length(fwidth(p))>1.2)return 1.;vec3 i=floor(p),f=fract(p);float d=1.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 o=vec3(a,b,c),h=vec3(hs(i+o),hs(i+o+7.3),hs(i+o+3.7));d=min(d,length(o+h-f));}return d;}
float bl(float d,float s){return exp(-d*d/(s*s));}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 q=vRs;q.x=abs(q.x);float ey=q.y-uEL.y,ly=q.y-uLip.y,front=smoothstep(uEL.z-.07,uEL.z-.01,q.z);
 float nose=bl(q.x,.013)*bl(ly-.036,.016)*front,cheek=bl(q.x-.045,.02)*bl(ly-.04,.022)*front,brow=bl(q.x,.04)*bl(ey-.045,.02)*front,ear=smoothstep(uEL.z-.055,uEL.z-.075,q.z)*bl(ey,.04)*smoothstep(.06,.075,q.x);
 float lips=bl(ly,.0065)*bl(q.x,.021)*front,under=bl(length(vec2(q.x-uEL.x,(ey+.0165)*1.8)),.017)*front;
 float n1=ns(q*55.),n2=ns(q*170.+4.),n3=ns(q*520.+9.);
 vec3 c=diffuseColor.rgb;c*=1.+(n1-.5)*vec3(.10,.22,.24)+(n2-.5)*vec3(.07,.15,.17)+(n3-.5)*.10;
 c*=mix(vec3(1.),vec3(1.04,.80,.76),clamp(nose*.8+cheek*.65*(.6+.8*n1)+ear*.6,0.,1.));c*=mix(vec3(1.),vec3(1.0,.985,.90),brow*.6);c*=mix(vec3(1.),vec3(.86,.78,.82),under*.7);
 float jaw=uMan*front*smoothstep(.014,-.004,ly-.0)*smoothstep(-.085,-.06,ly);jaw=max(jaw,uMan*front*bl(ly-.0145,.008)*step(q.x,.034));c*=mix(vec3(1.),vec3(.80,.84,.90),jaw*(1.-lips)*.55);
 float fr=smoothstep(.80,.9,ns(q*330.+20.))*(cheek+nose+.25);c*=1.-fr*vec3(.03,.07,.09);diffuseColor.rgb=c;
 float w=clamp(nose*1.3+cheek+brow*.8+.22,0.,1.)*(1.-lips);gP=(1.-smoothstep(.10,.42,pore(q*1050.)))*w;diffuseColor.rgb*=1.-gP*.07;gOil=clamp(nose+brow*.9+lips*1.1,0.,1.);}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 q=vRs;float h=gP*-.00006+ns(q*420.)*.00006+ns(q*1300.)*.00003;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-gr*1.);}`)
   .replace('#include <lights_physical_fragment>','roughnessFactor=clamp(roughnessFactor*(1.-gOil*.30)+gP*.2,.28,1.);\n#include <lights_physical_fragment>');};
  m.customProgramCacheKey = () => 'live' + k0; return m;
}
function iris(m0) {
  const m = new THREE.MeshPhysicalMaterial({ map: m0.map, vertexColors: true, roughness: .42, clearcoat: .85, clearcoatRoughness: .07, envMapIntensity: 1 });
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
float eh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float en(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=vec2(mod(i.x,w),i.y),b=vec2(mod(i.x+1.,w),i.y);return mix(mix(eh(a),eh(b),f.x),mix(eh(a+vec2(0,1)),eh(b+vec2(0,1)),f.x),f.y);}`)
     .replace('#include <map_fragment>',`#include <map_fragment>
{vec2 u=vMapUv-.5;float r=length(u)/.2457,an=(atan(u.y,u.x)/6.28318+.5);vec3 c=diffuseColor.rgb;
 float f=en(vec2(an*150.+en(vec2(an*24.,r*5.),24.)*2.2,r*3.),150.)*.6+en(vec2(an*64.,r*6.),64.)*.4,cr=en(vec2(an*17.,r*7.),17.);
 float in1=1.-smoothstep(.96,1.05,r),pu=smoothstep(.40,.47,r);
 vec3 ir=c*(.45+2.6*f*f)*mix(1.,.62,smoothstep(.62,.80,cr));ir=mix(ir,ir*vec3(1.75,1.25,.75),(1.-smoothstep(.46,.66,r))*.7);
 ir*=1.+1.15*smoothstep(.05,-.95,u.y/.2457)*smoothstep(.4,.8,r);ir*=1.-.80*smoothstep(.80,.99,r);
 vec3 wh=c*vec3(.80,.735,.70);wh=mix(wh,wh*vec3(1.02,.66,.60),smoothstep(1.12,1.62,r+.12*en(vec2(an*20.,r*4.),20.)));wh*=1.-.30*(1.-smoothstep(1.,1.16,r));
 diffuseColor.rgb=mix(wh,mix(c,ir,pu),in1);}`);};m.customProgramCacheKey = () => 'eye2'; return m;
}
let wet; const tear = () => wet ||= new THREE.MeshPhysicalMaterial({ color: 0, transparent: true, blending: THREE.AdditiveBlending, roughness: .05, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 3.2, depthWrite: false });
/** Gives a talking face its wet eyes and living skin. Returns the function that takes them away for good. */
export function freshen(face) {
  const p = face.p, T = p.part, E = face.m, G = hang(p, 'head', new V3()), f = T.face.geometry.attributes.position, q = new V3(), eyes = 'LR'.split('').map(s => [T['fine' + s + 0], T['fine' + s + 1], T['spark' + s]]).filter(e => e[0]);
  for(const s of'LR'){const c=E.eye[s],r=E.r,top=new Map();for(let i=0;i<f.count;i++){q.fromBufferAttribute(f,i);const dx=q.x-c.x,dy=q.y-c.y,dz=q.z-c.z;if(dz<r*.3||Math.abs(dx)>r*.8||dy>-r*.05||dy<-r*.85)continue;if(Math.hypot(dx,dy,dz)>r*1.16)continue;const j=Math.round(dx/r*8);if(!top.has(j)||top.get(j)[1]<dy)top.set(j,[dx,dy]);}
    let S0=0,S2=0,S4=0,Y=0,Y2=0;for(const[x,y]of top.values()){const z=x*x;S0++;S2+=z;S4+=z*z;Y+=y;Y2+=y*z;}const D=S0*S4-S2*S2;if(S0<5||!D)continue;const A=(Y*S4-Y2*S2)/D,B=(S0*Y2-S2*Y)/D,pts=[];for(let i=0;i<=24;i++){const x=(i/12-1)*r*.80,y=Math.min(-r*.08,A+B*x*x)+.00015,k=r*1.075;pts.push(new V3(c.x+x,c.y+y,c.z+Math.sqrt(Math.max(0,k*k-x*x-y*y))));}
    const o=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.00055,8),tear());o.renderOrder=6;G.add(o);}
  const old = { skin: T.face.material, e: eyes.map(([a, b, s]) => ({ a: a.material, b: [b.material.envMapIntensity, b.material.roughness], s: s?.material.opacity })) }, now = { skin: null, e: [] };
  const put = () => { const on = lively.on && lively.fine; G.visible = on; if (on && !now.skin) { now.skin = pores(old.skin, E, (p.look?.shape?.female || 0) < .5); now.e = eyes.map(([a]) => iris(a.material)); }
    T.face.material = on ? now.skin : old.skin; eyes.forEach(([a, b, s], i) => { const m = on ? now.e[i] : old.e[i].a; if (a.material !== m) { m.map = a.material.map; a.material = m; m.needsUpdate = true; } b.material.envMapIntensity = on ? 1.5 : old.e[i].b[0]; b.material.roughness = on ? .015 : old.e[i].b[1]; if (s) s.material.opacity = on ? .95 : old.e[i].s; }); };
  all.add(put); put(); return () => { all.delete(put); now.skin?.dispose(); for (const m of [...now.e, ...old.e.map(e => e.a)]) m.dispose(); G.traverse(o => o.geometry?.dispose()); G.removeFromParent(); };
}
