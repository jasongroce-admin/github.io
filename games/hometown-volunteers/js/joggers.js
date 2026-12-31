// Runners in Hometown Volunteers: the town's own bodies, faces, skin and hair, with fitted running clothes sewn from the body itself.
// A Person whose look has `run` wears one of these: Person moves it, a Runner here dresses it and adds what belongs to a runner.
// Soft motion (Lightweight Soft-Body Animation) moves hair, ribbon, laces and hems, and the whole body a little, more for a larger body.
import * as THREE from 'three';
import { clamp, damp, smooth, lerp } from './util.js';
import { swaying } from './sway.js';
import { H, shapeOf, drape, sew, geo, armShare, normals } from './human.js';
import { fit, skinMat, hairMat, skinOf, eyePic, pic } from './fitted.js';
import { closeup } from './closeup.js';
import { Face } from './face.js';
import { SoftBody } from './softbody-three.js';
import { Hands } from './joghands.js';
import { shirt, looseLegs, beard, manly } from './menswear.js';
import { mold } from './build.js';
import { Moves } from './moves.js';
import { womanly, crown, brows, hairline, gentleNeck, level, settle, snug, Clear } from './figure.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, X1 = new V3(1, 0, 0), Y1 = new V3(0, 1, 0), Z1 = new V3(0, 0, 1), I4 = new THREE.Matrix4();
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, col = c => new THREE.Color(c);

// ---------- where things are on this body ----------
function places(S) {
  const J = n => S.J[H.id[n]], k = S.tall; let by = 0, bz = -9; for (let i = 0; i < H.wn; i++) { const y = S.P[i * 3 + 1], z = S.P[i * 3 + 2]; if (y > J('chest').y + .03 * k && y < J('uarmL').y - .03 * k && z > bz && armShare(H.first[i]) < .1) { bz = z; by = y; } }
  let cr = 9; for (let i = 0; i < H.wn; i++) if (Math.abs(S.P[i * 3]) < .012 && S.P[i * 3 + 1] > .6 * k) cr = Math.min(cr, S.P[i * 3 + 1]);
  const hip = J('thighL').y, knee = J('shinL').y; return { k, by, cr, waist: J('spine1').y + .105 * k, band: by - .088 * k, ankle: J('footL').y + .055 * k, sock: J('footL').y + .052 * k, hem: lerp(hip, knee, .46), sh: J('uarmL'), knee, hip, J };
}
// A body carries weight at the belly and sides first, then hips, thighs, back and upper arms, a little at the calves and under the chin. Neck, hands, ankles and feet hardly change.
function fuller(S, n) {
  if (!n) return S; const J = q => S.J[H.id[q]], k = S.tall, P = S.P, N = S.N, w = J('spine1').y + .085 * k, D = new Float32Array(P.length / 3), g = (d, r) => Math.exp(-(d * d) / (r * r * k * k)); for (let i = 0; i < D.length; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], e = x > 0 ? 'L' : 'R', arm = armShare(H.first[i]), nz = N[i * 3 + 2], nx = Math.abs(N[i * 3]), t = J('thigh' + e), s = J('shin' + e), f = J('foot' + e), u = J('uarm' + e), a = J('farm' + e); let d = 0;
    const trunk = (1 - smooth(.15, .6, arm)) * smooth(t.y - .10 * k, t.y + .02 * k, y); d += trunk * (.052 * g(y - w + .035 * k, .13) * smooth(-.1, .8, nz) + .026 * g(y - w + .03 * k, .13) * nx + .020 * g(y - w - .04 * k, .16) * smooth(.1, -.6, nz) + (.030 + .016 * nx) * smooth(w, w + .09 * k, y) * smooth(u.y + .05 * k, u.y - .05 * k, y)) + (1 - arm) * .012 * smooth(.2, -.5, nz) * g(y - u.y, .07) + .014 * (1 - arm) * g(y - t.y, .12) * nx;
    const q = (t.y - y) / (t.y - s.y); if (q > -.1 && q < 1.1) d += .024 * smooth(-.1, .2, q) * smooth(1.05, .6, q); const c = (s.y - y) / (s.y - f.y); if (c > 0 && c < 1) d += .010 * smooth(0, .25, c) * smooth(.85, .4, c);
    if (arm > .1) { p0.set(x, y, z).sub(u); p1.copy(a).sub(u); const v = p0.dot(p1) / p1.lengthSq(); d += arm * (.022 * smooth(-.1, .25, v) * smooth(1.05, .6, v) + .006 * smooth(.9, 1.2, v) * smooth(1.75, 1.3, v)); } const hd = J('head'); d += .005 * g(y - hd.y - .015 * k, .035) * smooth(-.02, .05, z - hd.z); D[i] = d * n * k; }
  for (let r = 0; r < 3; r++) { const E = Float32Array.from(D); for (let i = 0; i < D.length; i++) { const M = H.near[i]; if (!M.length) continue; let t = 0; for (const j of M) t += E[j]; D[i] = E[i] * .4 + t / M.length * .6; } } for (let i = 0; i < D.length; i++) for (let a = 0; a < 3; a++) P[i * 3 + a] += N[i * 3 + a] * D[i]; S.N = normals(P, H.skin); return S;
}
const smin = (a, b, r) => { const h = clamp(.5 + .5 * (b - a) / r); return b * (1 - h) + a * h - r * h * (1 - h); }, smax = (a, b, r) => -smin(-a, -b, r);
// Each piece is one signed number a point: above zero is cloth, below is skin. The same number trims the skin underneath.
function cutters(B, L) {
  const k = B.k, a = B.sh; return {
    top: (p, v) => { if (armShare(v) > .55) return -.05; const x = Math.abs(p[0]) / k, y = (p[1] - a.y) / k, f = smooth(-.03, .035, (p[2] - a.z) / k), arm = a.x / k; // f: 1 at the front, 0 at the back
      const neck = lerp(.004, -.052, f), si = lerp(.046, .058, f), so = lerp(.066 + .05 * smooth(-.01, .06, y), arm - .045, f), pit = lerp(-.128, -.066, smooth(-.03, .09, (p[2] - a.z) / k));
      return smin((p[1] - B.band) / k, smin(Math.min(smax(x - si, neck - y, .035), .085 - y), smax(so - x, pit - y, .045), .012), .008) * k; },
    legs: (p, v) => armShare(v) > .4 ? -.05 : Math.min(B.waist - p[1], p[1] - (L.shorts ? B.hem : B.ankle)),
    sock: p => B.sock + (L.sock || 0) * k - p[1]
  };
}
// The same cuts for the graphics card, so every edge is a clean line however coarse the body's triangles are. vQ is the skin point under the cloth, w its share of arm.
const CUTS = `
uniform vec4 uSh,uCut,uT,uK2,uF;
float smn(float a,float b,float r){float h=clamp(.5+.5*(b-a)/r,0.,1.);return mix(b,a,h)-r*h*(1.-h);}
float smx(float a,float b,float r){return -smn(-a,-b,r);}
float cTop(vec4 q){float k=uSh.w,x=abs(q.x)/k,y=(q.y-uSh.y)/k,f=smoothstep(-.03,.035,(q.z-uSh.z)/k),arm=uSh.x/k;float neck=mix(.004,-.052,f),si=mix(.046,.058,f),so=mix(.066+.05*smoothstep(-.01,.06,y),arm-.045,f),pit=mix(-.128,-.066,smoothstep(-.03,.09,(q.z-uSh.z)/k));
 return smn((q.y-uCut.x)/k,smn(min(smx(x-si,neck-y,.035),.085-y),smx(so-x,pit-y,.045),.012),.008)*k-smoothstep(.45,.65,q.w)*.1;}
float cLegs(vec4 q){return min(uCut.y-q.y,q.y-uCut.z)-smoothstep(.3,.5,q.w)*.1;}
float cSock(vec4 q){return uCut.w-q.y;}
float legW(vec3 p){float t=p.y>uK2.y?(p.y-uK2.y)/(uT.y-uK2.y):(p.y-uF.y)/(uK2.y-uF.y);t=clamp(t,0.,1.);vec3 a=p.y>uK2.y?mix(uK2.xyz,uT.xyz,t):mix(uF.xyz,uK2.xyz,t);float up=smoothstep(uT.w-.01,uT.y+.05,p.y);return abs(atan(p.z-a.z+.012*up,abs(p.x)-mix(a.x,.02,up)))/3.14159265;}`;
const cutU = B => { const v = (p, w) => ({ value: new THREE.Vector4(p.x, p.y, p.z, w) }); return { uSh: v(B.sh, B.k), uCut: { value: new THREE.Vector4(B.band, B.waist, B.lo, B.sockTop) }, uT: v(B.J('thighL'), B.cr), uK2: v(B.J('shinL'), 0), uF: v(B.J('footL'), 0) }; };
// ---------- cloth ----------
const FLOWER = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rnd(41); for (let i = 0; i < 46; i++) { const x = r() * 512, y = r() * 512, R = 14 + r() * 24, n = 5, a0 = r() * 6; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.save(); g.translate(x + ox, y + oy); if (i % 3) { g.fillStyle = `rgba(255,0,0,1)`; for (let j = 0; j < n; j++) { g.beginPath(); g.ellipse(Math.cos(a0 + j * 6.283 / n) * R * .55, Math.sin(a0 + j * 6.283 / n) * R * .55, R * .5, R * .34, a0 + j * 6.283 / n, 0, 7); g.fill(); } g.fillStyle = 'rgba(0,0,255,1)'; g.beginPath(); g.arc(0, 0, R * .2, 0, 7); g.fill(); } else { g.fillStyle = 'rgba(0,255,0,1)'; g.rotate(a0); g.beginPath(); g.ellipse(0, 0, R * .9, R * .26, 0, 0, 7); g.fill(); } g.restore(); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; let flowers;
const STYLE = { plain: 0, side: 1, fade: 2, floral: 3, speckle: 4 };
function cloth(o, part, B, bend) { // part 0 legs, 1 top, 2 socks
  const m = new THREE.MeshPhysicalMaterial({ roughness: .78, specularIntensity: .35, sheen: .35, sheenRoughness: .5, sheenColor: col(o.a).lerp(col('#ffffff'), .45), side: THREE.DoubleSide, alphaToCoverage: true }), V = value => ({ value }); flowers ||= FLOWER(); m.userData.plain = o.a;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { cA: V(col(o.a)), cB: V(col(o.b)), cC: V(col(o.c || o.b)), cD: V(col(o.d || o.b)), uS: V(STYLE[o.style] || 0), uEdge: V(new THREE.Vector4(B.waist, B.lo, B.band, B.k)), uKnee: V(new THREE.Vector3(B.knee, B.hip, B.cr)), uBend: bend, uFl: V(flowers) }, cutU(B));
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 q0;varying vec3 vR;varying vec4 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vQ=vec4(position,q0.w);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
#define PART ${part}
varying vec3 vR;varying vec4 vQ;uniform vec3 cA,cB,cC,cD;uniform float uS;uniform vec4 uEdge;uniform vec3 uKnee;uniform vec4 uBend;uniform sampler2D uFl;float gH=0.,gFar,vE;vec2 vL;${CUTS}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ln(float d,float w){float a=fwidth(d)+1e-6;return 1.-smoothstep(w,w+a*1.2,abs(d));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float k=uEdge.w,y=vR.y;vec3 c=cA;vE=PART==0?cLegs(vQ):PART==1?cTop(vQ):cSock(vQ);float fw=fwidth(vE)+1e-6;diffuseColor.a=clamp(vE/fw+.5,0.,1.);if(diffuseColor.a<.02)discard;vL=vec2(PART==0?legW(vQ.xyz):0.,y);float px=length(fwidth(vR));gFar=smoothstep(.0011,.0003,px);
 #if PART==0
  float w=vL.x,bandd=uEdge.x-.062*k-y,hem=y-uEdge.y-.012*k,wd=w+.03*sin(y*9.);
  if(uS==1.||uS==2.)c=mix(cA,cB,uS==2.?smoothstep(uKnee.y,uEdge.y+.05,y)*.95:0.);
  if(uS==3.){vec3 f=texture2D(uFl,vec2(w*1.55,y*4.1)).rgb;c=mix(c,cB,f.r);c=mix(c,cC,f.g);c=mix(c,cD,f.b);}
  if(uS==4.){float q=n3(vR*310.);c=mix(c,cB,smoothstep(.72,.78,q)*.8);c=mix(c,cC,smoothstep(.16,.10,q)*.6);}
  float pan=.17+.05*smoothstep(uKnee.x-.1,uKnee.y,y);if(uS==1.&&bandd>0.)c=mix(cB,c,smoothstep(pan-.003,pan+.003,w));
  float seam=min(abs(w-pan)*.22,min(abs(bandd),abs(hem)));if(uS==0.||uS==3.)seam=min(abs(w-pan)*.22,seam);
  if(bandd<0.)c=mix(cA,cC,uS==0.?0.:.0);
  float st=ln(seam-.0016*k,.0005*k)*step(.35,fract((abs(w-pan)*.22<min(abs(bandd),abs(hem))?y:vR.x+vR.z)*260.));c*=1.-.22*ln(seam,.0006*k);c=mix(c,c*1.25+.02,st*.6*gFar);gH-=.0004*gFar*(1.-smoothstep(0.,.0016*k,seam));
 #elif PART==1
  float bandd=y-uEdge.z-.030*k;if(uS==3.){vec3 f=texture2D(uFl,vec2(vR.x*3.4+vR.z*1.2,y*4.1)).rgb;c=mix(c,cB,f.r);c=mix(c,cC,f.g);c=mix(c,cD,f.b);}
  if(uS==4.){float q=n3(vR*310.);c=mix(c,cB,smoothstep(.72,.78,q)*.8);c=mix(c,cC,smoothstep(.16,.10,q)*.6);}
  float side=smoothstep(.0,.006,abs(vR.x)-(.105+.10*max(0.,.0+y-uEdge.z-.09))*k);if(uS==1.||uS==2.)c=mix(c,cB,side*step(0.,bandd));
  if(bandd<0.)c=cC;float trim=1.-smoothstep(.0055*k,.0062*k,vE);if(bandd>0.)c=mix(c,cC,trim);
  float seam=min(abs(bandd),bandd>0.?abs(vE-.0062*k):9.);c*=1.-.2*ln(seam,.0006*k);gH-=.0004*gFar*(1.-smoothstep(0.,.0016*k,seam));
 #else
  float rib=.5+.5*sin(atan(vR.z,abs(vR.x)-.166)*70.);float cuff=smoothstep(.030*k,.028*k,vE);c=mix(cA,cB,smoothstep(.012,.0125,vE)*smoothstep(.0195,.019,vE));c*=1.-.16*rib*cuff*gFar;gH+=.0004*rib*cuff*gFar;
 #endif
 float kn=sin((PART==0?vL.x*620.:(vR.x+vR.z)*1900.))*sin(y*1900.);c*=1.+.07*kn*gFar;gH+=.00005*kn*gFar;
 #if PART==0
  // folds appear where the leg is bent: behind the knee and at the front of the hip
  float sd=vR.x>0.?0.:1.,kb=vR.x>0.?uBend.x:uBend.y,hb=vR.x>0.?uBend.z:uBend.w,inn=smoothstep(.0,.25,vL.x);
  float kf=exp(-pow((y-uKnee.x)/(.062*k),2.))*smoothstep(.01,-.03,vR.z-.02)*kb,hf=exp(-pow((y-uKnee.y+.03*k-abs(vR.x)*.35)/(.045*k),2.))*smoothstep(.02,.06,vR.z)*hb,af=exp(-pow((y-uEdge.y-.03*k)/(.03*k),2.))*step(uEdge.y,uKnee.x)*.55;
  float wob=n3(vR*vec3(18.,30.,18.))*2.4;float fold=(kf*sin((y+vR.x*.18)*330./k+wob*2.)+hf*sin((y-abs(vR.x)*.5)*300./k+wob*2.)*.8+af*sin((y+vR.z*.25)*420./k+wob*3.)*.5);gH+=fold*.0011*smoothstep(.004,.0012,px);c*=1.+fold*.07;
 #endif
 c*=1.+(n3(vR*46.)-.5)*.05;diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr);}`);
  }; m.customProgramCacheKey = () => 'jogcloth' + part; return m;
}

// ---------- living skin: flushed joints, freckles, moles, a scar, soft shade where cloth meets skin ----------
function marked(m0, M) {
  const m = m0.clone(), prev = m0.onBeforeCompile, key = m0.customProgramCacheKey(), V = value => ({ value }); m.onBeforeCompile = (s, r) => { prev.call(m, s, r); Object.assign(s.uniforms, { uMole: V(M.moles), uScar: V(M.scar), uDeep: V(M.deep), uFlush: M.flush, uHair: V(M.hair), uMo: V(M.mouth) }, M.cut);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mk;attribute float arm;attribute float hl;varying float vHl;varying vec3 vMk;varying vec4 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMk=mk;vHl=hl;vQ=vec4(position,arm);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMk;varying float vHl;uniform vec3 uHair,uMo;varying vec4 vQ;${CUTS}
uniform vec4 uMole[14];uniform vec4 uScar[2];uniform float uDeep,uFlush;`).replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
{vec3 q=vRs,c=diffuseColor.rgb;{vec3 e=vec3(abs(vQ.x),vQ.yz)-vec3(uSh.x*.95,uSh.y-.075*uSh.w,uSh.z);float a=exp(-dot(e,e)/(.0045*uSh.w))*.95;c=mix(c,textureLod(map,vMapUv,4.5).rgb*diffuse,smoothstep(.25,.6,a));}float px=length(fwidth(q)),cv=max(cTop(vQ),max(cLegs(vQ),cSock(vQ)));if(cv>.0045)discard;vec3 warm=mix(vec3(1.05,.74,.68),vec3(.86,.72,.68),uDeep);c*=mix(vec3(1.),warm,clamp(vMk.x*(.55+.35*uFlush),0.,1.));
 if(vMk.y>.01&&px<.004){for(int j=0;j<2;j++){float g=j==0?150.:240.;vec3 p=q*g+float(j)*9.7,i=floor(p),f=fract(p);float a=hs(i+3.1),b=hs(i+8.7),R=.13+.22*b;vec3 o=.5+.22*(vec3(hs(i+1.3),hs(i+5.9),hs(i+2.2))-.5);float d=length(f-o),e=1.-smoothstep(R*.55,R+px*g*.5,d);c*=1.-vec3(.16,.30,.38)*e*step(1.-vMk.y*.55,a)*(.5+.5*b);}}
 for(int i=0;i<14;i++){float d=length(q-uMole[i].xyz),R=uMole[i].w;if(d<R*2.)c*=mix(vec3(1.),mix(vec3(.36,.24,.20),vec3(.42,.38,.36),uDeep),(1.-smoothstep(R*.55,R+px,d))*min(1.,R*R*3./(px*px+1e-9)));}
 {vec3 ab=uScar[1].xyz-uScar[0].xyz;float t=clamp(dot(q-uScar[0].xyz,ab)/max(1e-6,dot(ab,ab)),0.,1.);float d=length(q-uScar[0].xyz-ab*t);c=mix(c,c*vec3(1.22,1.10,1.10)+.02,(1.-smoothstep(.0006,.0018+px,d))*uScar[0].w);}
 c*=mix(vec3(1.),vec3(.62,.48,.44),clamp(vMk.z+.5*smoothstep(-.012,.0,cv),0.,1.));
 {float X=abs(q.x)/uMo.y,Y=(q.y-uMo.x)/uMo.z-.0060*smoothstep(.1,1.35,X),top=.0088*(1.-pow(min(X,1.),2.2))-.0016*exp(-X*X/.012)+.0002;float up=smoothstep(top+.0007,top-.0009,Y)*smoothstep(-.0035,-.001,Y)*step(X,1.)*smoothstep(uMo.z*.05,uMo.z*.07,q.z-uSh.z);c=mix(c,c*vec3(.93,.60,.57),up*.8);}
 if(vHl>.01){float a=atan(q.x,q.z-uSh.z)*1.,s=hs(vec3(floor(a*430.+sin(q.y*90.)*1.5),floor(q.y*70.+hs(vec3(floor(a*430.),1.,2.))*5.),3.)),s2=hs(vec3(floor(a*230.-q.y*60.),floor(q.y*45.),7.));float near=smoothstep(.0035,.0009,px);float f=clamp(vHl*1.25-.62*mix(.45,mix(s,s2,.4),near),0.,1.);s2=mix(.45,s2,near);c=mix(c,uHair*(.72+.5*s2),smoothstep(.12,.6,f)*.95);}
 diffuseColor.rgb=c;}`);
  }; m.customProgramCacheKey = () => 'marks' + key; return m;
}
function skinMarks(g, S, B, L, cut) {
  const P = g.attributes.position, N = g.attributes.normal, A = new Float32Array(P.count * 3), under = new Float32Array(P.count), k = S.tall, J = B.J, d = (p, q, r) => Math.exp(-(p.distanceToSquared(q)) / (r * r * k * k)), p = new V3(), n = new V3(), f = L.freckles || 0, near = [];
  const kn = ['L', 'R'].flatMap(s => [2, 3, 4, 5].map(i => J(`f${i}1${s}`)));
  for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); const s = p.x > 0 ? 'L' : 'R', q = [Math.abs(p.x), p.y, p.z];
    const elbow = d(p, J('farm' + s), .05), knee = d(p, J('shin' + s), .07), kk = Math.max(...kn.map(o => d(p, o, .012))), pit = d(p, new V3(J('uarm' + s).x * .92, J('uarm' + s).y - .07 * k, J('uarm' + s).z), .035);
    A[i * 3] = clamp(elbow * smooth(.1, -.5, n.z) * .8 + knee * smooth(.2, .8, n.z) * .38 + kk * .7 + d(p, J('uarm' + s), .08) * smooth(.3, .9, n.y) * .25);
    const face = p.y > J('head').y, ch = face ? smooth(.055, .02, Math.abs(p.y - J('head').y - .035 * k)) * smooth(.06, .1, p.z) : 0, sh = smooth(B.by + .02, B.by + .10, p.y) * (face ? 0 : 1) * (.45 + .55 * Math.max(0, n.y)), arm = Math.abs(p.x) > J('farmL').x * .9 && !face ? .5 * smooth(-.6, .3, n.y) : 0; A[i * 3 + 1] = f * clamp(Math.max(ch, sh * .7, arm * .8, .035));
    const c = Math.max(cut.top(q, 0), cut.legs(q, 0), cut.sock(q)), body = Math.abs(p.x) < J('uarmL').x * 1.05 || p.y < B.waist, ed = body ? smooth(-.011 * k, .0, c) : 0; A[i * 3 + 2] = clamp(pit * .45 + elbow * smooth(.3, .9, n.z) * .22 + knee * smooth(-.3, -.9, n.z) * .25); near.push(c);
    const w = g.attributes.arm.getX(i); under[i] = Math.max(cut.top(q, 0) - smooth(.45, .65, w) * .1, Math.min(B.waist - p.y, p.y - B.lo) - smooth(.3, .5, w) * .1, B.sockTop - p.y); }
  g.setAttribute('cv', new THREE.BufferAttribute(under, 1)); // how deep the skin lies under cloth, for the plain skin in standin.js
  g.setAttribute('mk', new THREE.BufferAttribute(A, 3)); for (let i = 0; i < P.count; i++) A[i * 3 + 2] = clamp(A[i * 3 + 2]);
  const r = rnd(L.seed * 7919 + 13), moles = []; for (let t = 0; moles.length < 14 && t < 4000; t++) { const i = r() * P.count | 0; if (near[i] > -.02) continue; p.fromBufferAttribute(P, i); const hd = p.y > J('head').y - .02, eyes = hd && Math.abs(p.y - J('head').y - .065 * k) < .03; if (eyes || (hd && moles.filter(m => m.y > J('head').y - .02).length > 1) || Math.abs(p.x) > J('handL').x) continue; if (moles.length >= (L.moles ?? 8)) { moles.push(new THREE.Vector4(9, 9, 9, .0001)); continue; } moles.push(new THREE.Vector4(p.x, p.y, p.z, (.0007 + r() * r() * .0012) * k)); } while (moles.length < 14) moles.push(new THREE.Vector4(9, 9, 9, .0001));
  let scar = [new THREE.Vector4(9, 9, 9, 0), new THREE.Vector4(9, 9.01, 9, 0)]; if (L.scar) { const K = J('shinL'); let best = null; for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const e = p.distanceTo(new V3(K.x + .015, K.y - .035 * k, K.z + .06)); if (!best || e < best[0]) best = [e, p.clone()]; } const a = best[1]; scar = [new THREE.Vector4(a.x - .008, a.y + .004, a.z, 1), new THREE.Vector4(a.x + .010, a.y - .006, a.z, 1)]; }
  return { moles, scar };
}

function shoes(w) { const m = new THREE.MeshStandardMaterial({ map: pic('sneaker'), roughness: .66, side: THREE.DoubleSide }), V = value => ({ value }); m.userData.plain = w.shoe || '#ffffff'; m.onBeforeCompile = s => { Object.assign(s.uniforms, { sA: V(col(w.shoe || '#ffffff')), sB: V(col(w.legs.a).lerp(col('#20242c'), .25)), sC: V(col(w.lace || w.legs.b)), sS: V(col(w.sockColor || '#f4f4f0')), sD: V(col(w.legs.b)) });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sA,sB,sC,sS,sD;').replace('#include <map_fragment>', `#include <map_fragment>
{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1));vec2 u=vMapUv;if(u.x>.765&&u.y<.15){float v=(u.y)/.15;c=sS*(.62+1.25*l)*(1.-.12*sin(u.x*900.)*(1.-smoothstep(.0004,.002,fwidth(u.x))));c=mix(c,sD*(.7+l),smoothstep(.72,.73,v)*smoothstep(.82,.81,v));}
 else{float green=smoothstep(.02,.08,c.g-max(c.r,c.b)),dark=1.-smoothstep(.03,.16,l);vec3 a=mix(sA*l*1.45,sB*(.55+l*9.),dark*step(.0,1.));c=mix(a,sC*(.35+1.8*l),green);}diffuseColor.rgb=c;}`); }; m.customProgramCacheKey = () => 'jogshoe'; return m; }
// ---------- laces and ribbon: small strips that ride one bone and hang from a soft anchor ----------
function strip(paths, wide, bone, thin) { const P = [], U = [], I = [], S = []; for (const { pts, s0 = 0, s1 = .49, side } of paths) { const c = new THREE.CatmullRomCurve3(pts), n = 14, b = P.length / 3, q = new V3(), t = new V3(); for (let i = 0; i <= n; i++) { c.getPoint(i / n, q); c.getTangent(i / n, t); const w = side.clone().addScaledVector(t, -side.dot(t)).normalize().multiplyScalar(wide / 2); for (const e of [-1, 1]) { P.push(q.x + w.x * e, q.y + w.y * e, q.z + w.z * e); U.push(e * .5 + .5, i / n); S.push(lerp(s0, s1, (i / n) ** .8)); } if (i) { const a = b + i * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } } }
  const m = P.length / 3, g = geo(P, null, U, Array.from({ length: m * 4 }, (_, i) => i % 4 ? 0 : bone), Array.from({ length: m * 4 }, (_, i) => i % 4 ? 0 : 1), I); g.userData.s = S; return g; }

// ---------- the body ----------
const OLD = { bun: 'ponytail01', long: 'long01', bob: 'bob02', shaggy: 'short02', bald: '' };
/** What a town look means for a runner: a size from 0 slim to 1 heavy sets the whole body, and the softness with it. */
export function runLook(L) {
  const r = L.run, z = r.size ?? clamp(.38 - (L.shape.slim || 0) * .38 + (L.shape.heavy || 0) * .55), sh = { ...L.shape, slim: clamp((.38 - z) / .38), heavy: clamp((z - .40) / .35), full: clamp((z - .52) / .48) };
  return { seed: L.seed || 5, moles: 8, freckles: .1, ...r, tall: L.tall, skin: L.skin, hair: L.hair || '#3a2a1e', eyes: L.eyes, beard: L.beard, style: r.style ?? OLD[L.hairStyle] ?? 'short04', shape: { ...sh, ...r.shape } };
}
const bodies = new Map();
/** The body alone. It is the same one each time for the same look, so read it and never change it. */
export function runBody(L) { const k = JSON.stringify([L.shape, L.tall, L.run?.size, L.run?.shape]); if (!bodies.has(k)) bodies.set(k, build(runLook(L))); return bodies.get(k); }
function build(look) { const full = look.shape.full || 0, body = fuller(mold(shapeOf(look), look.shape), full); return look.shape.female > .5 ? womanly(snug(body, full), look.shape.female, full, .30 * (look.shape.heavy || 0), 1 - .8 * (look.shape.asian || 0)) : manly(body, look.shape.heavy ? shapeOf({ ...look, shape: { ...look.shape, heavy: 0 } }) : null); }
export const copy = S => ({ ...S, P: Float32Array.from(S.P), N: Float32Array.from(S.N) });

// ---------- the clothes and the living details ----------
export class Runner {
  /** look: { shape, tall, skin, hair, style, eyes, freckles, moles, scar, seed }, fit: { shorts, legs, top, shoe, sock } */
  constructor(host, L0) {
    this.host = host; const look = runLook(L0), wear = look.wear; if (L0.jacket) { this.simple(look); return; }
    this.look = look; this.wear = wear; const man = this.man = !(look.shape?.female > .5), S = this.S = host.S, P = this, B = this.B = places(S); this.rig = host.rig; this.root = host.root; const T = this.part = {}; this.bend = { value: new THREE.Vector4() }; this.flush = { value: 0 };
    const L = { shorts: wear.shorts, sock: wear.sock ?? (wear.shorts ? .07 : .02) }, low0 = man && (S.fuller = look.shape?.full || 0, B.waist -= .035 * B.k, B.hem = lerp(B.hip, B.knee, .60)), cut = this.cut = cutters(B, L); if (man) cut.top = () => -.05; B.lo = L.shorts ? B.hem : B.ankle; B.sockTop = B.sock + L.sock * B.k; const none = () => 's', J = B.J, k = B.k;
    const put = (g, m, shade = true) => { const q = new THREE.SkinnedMesh(g, m); q.frustumCulled = false; q.castShadow = shade; q.receiveShadow = true; q.bind(this.rig.skeleton, I4); this.root.add(q); host.skins.push(q); return q; };
    // rounds a shape over a real distance (r, in metres), so close-set points can't leave a peak in the cloth
    const area = new Float32Array(H.wn); for (const key of H.skin) { const t = H.A['tri_' + key]; for (let i = 0; i < t.length; i += 3) { const v = [0, 1, 2].map(j => H.weld[t[i + j]] * 3), e = p0.fromArray(S.P, v[1]).sub(p1.fromArray(S.P, v[0])).cross(p2.fromArray(S.P, v[2]).sub(p1)).length() / 6; for (const j of v) area[j / 3] += e; } }
    const even = (S0, on, r, times = 2) => { const W = S0.P, ids = [], w = []; for (let i = 0; i < H.wn; i++) { const o = on(i); if (o > -1) { ids.push(i); w.push(Math.max(0, o)); } } const c = 3 * r, grid = new Map(), key = (x, y, z) => x * 73856093 ^ y * 19349663 ^ z * 83492791; for (let t = 0; t < times; t++) { grid.clear(); const N = normals(W, H.skin), O = Float32Array.from(W); for (const i of ids) { const g = key(Math.floor(W[i * 3] / c), Math.floor(W[i * 3 + 1] / c), Math.floor(W[i * 3 + 2] / c)); grid.has(g) ? grid.get(g).push(i) : grid.set(g, [i]); }
      ids.forEach((i, n) => { if (!w[n]) return; const a = i * 3, x = W[a], y = W[a + 1], z = W[a + 2], X = Math.floor(x / c), Y = Math.floor(y / c), Z = Math.floor(z / c); let sx = 0, sy = 0, sz = 0, nx = 0, ny = 0, nz = 0, sw = 0; for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let g = -1; g < 2; g++) for (const j of grid.get(key(X + e, Y + f, Z + g)) || []) { const b = j * 3; if (N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] < -.2) continue; const d = (W[b] - x) ** 2 + (W[b + 1] - y) ** 2 + (W[b + 2] - z) ** 2, q = Math.exp(-d / (2 * r * r)) * area[j]; sx += q * W[b]; sy += q * W[b + 1]; sz += q * W[b + 2]; nx += q * N[b]; ny += q * N[b + 1]; nz += q * N[b + 2]; sw += q; }
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const h = ((sx / sw - x) * nx + (sy / sw - y) * ny + (sz / sw - z) * nz) * w[n]; O[a] += nx * h; O[a + 1] += ny * h; O[a + 2] += nz * h; }); W.set(O); } return S0; };
    const at = i => [S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]], held = (f, a, b) => i => { const v = H.first[i], c = f(at(i), v) / k; return c < -.05 ? -2 : smooth(a, b, c); };
    const plump = look.shape?.full || 0;
    // under a snug top the body itself takes the garment's smooth, even shape, skin included
    even(S, i => { const p = at(i), v = H.first[i]; return armShare(v) > .5 || p[1] < B.band - .06 * k || p[1] > B.sh.y + .03 * k || p[2] < B.sh.z - .02 * k ? -2 : smooth(-.03, .004, cut.top(p, v) / k); }, (.036 + .010 * plump) * k, 3 + Math.round(4 * plump)); S.N = normals(S.P, H.skin);
    const SB = man ? { ...B, band: 99, hem: Math.max(B.hem + .10 * k, B.cr - .02 * k) } : B, veil = man ? { ...cutters(SB, L), top: cut.top } : cut, T0 = man ? shirt(S, B, wear.top) : null;
    // skin: it tucks in a little where cloth holds it
    const tuck = Float32Array.from(S.P); H.first.forEach((v, i) => { const p = [S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]], c = Math.max(veil.top(p, v), veil.legs(p, v), veil.sock(p)), t = (veil.sock(p) > -.02 * k ? .0012 : .004) * smooth(-.002 * k, .014 * k, c) * k; if (t > 0) for (let a = 0; a < 3; a++) tuck[i * 3 + a] -= S.N[i * 3 + a] * t; else if (T0?.hide[v]) for (let a = 0; a < 3; a++) tuck[i * 3 + a] -= S.N[i * 3 + a] * .004 * k; });
    const tl = look.tone || look, tone = skinOf(tl), deep = tl.shape?.african || 0; T.face = put(sew({ P: tuck, N: S.N, S }, H.skin, T0 ? (c, n, v) => v.every(q => T0.hide[q]) ? null : 's' : none, 'own', null, (p, v) => .05 * k - Math.max(veil.top(p, v), veil.legs(p, v), veil.sock(p))), skinMat({ map: pic(tone.n), color: tone.c }));
    T.eyes = put(fit(S, 'eye', { head: 1 }), new THREE.MeshPhysicalMaterial({ map: pic(eyePic(look.eyes)), color: new THREE.Color(1.5, 1.5, 1.5), roughness: .12, clearcoat: 1 }), false);
    T.lash = put(fit(S, 'lash', { head: 1 }), new THREE.MeshStandardMaterial({ map: pic('lash'), color: 0x15100c, opacity: man ? .45 : 1, transparent: true, depthWrite: false, side: THREE.DoubleSide }), false);
    T.brow = put(brows(fit(S, look.brow || (man ? 'brow2' : 'brow1'), { head: 1, push: .0014 }), k), new THREE.MeshStandardMaterial({ map: pic(look.brow || (man ? 'brow2' : 'brow1')), color: col(look.browColor || look.hair).multiplyScalar(.75), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .9, opacity: .62 }), false);
    const hy = J('head').y, hz = J('head').z; if (look.style) T.hair = put(crown(fit(S, look.style, { head: 1, cut: look.style === 'bob02' ? p => Math.max(p[1] - hy - .088 * k - .03 * smooth(.03, -.01, Math.abs(p[0]) / k), hz + .055 * k - p[2], (Math.abs(p[0]) - .062 * k) * .8) : undefined }), S, look.style.startsWith('ponytail') ? 1 : .5), hairMat(look.style, look.hair));
    // clothes
    const tailor = (D, keys, f) => { const q = []; D.S = S; const g = sew(D, keys, none, (r, p) => { q.push(p); return [p[0], p[1]]; }, (p, v) => { q.at(-1).arm = armShare(v); return []; }, (p, v) => f(p, v) + .06 * k), a = new Float32Array(q.length * 4); q.forEach((p, i) => a.set([...p, p.arm || 0], i * 4)); g.setAttribute('q0', new THREE.BufferAttribute(a, 4)); return g; };
    // firm cloth evens out the body under it, so what you see is the garment and not every bump beneath
    const firm = (f, rounds) => { const W = Float32Array.from(S.P), N = new Float32Array(W.length), on = H.first.map((v, i) => smooth(-.005, .03, f([S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]], v) / k)); for (let r = 0; r < rounds; r++) { N.set(W); for (let i = 0; i < H.wn; i++) { if (!on[i] || !H.near[i].length) continue; for (let a = 0; a < 3; a++) { let t = 0; for (const j of H.near[i]) t += W[j * 3 + a]; N[i * 3 + a] = lerp(W[i * 3 + a], t / H.near[i].length, .6 * on[i]); } } W.set(N); } return { ...S, P: W }; };
    // near its edges a garment always lies just outside the real skin
    const clear = (D, f, o, d0 = .045, d1 = .02) => { // first give back, evenly, the size that the smoothing took away
      let G = new Float32Array(H.wn); for (let i = 0; i < H.wn; i++) { const a = i * 3; for (let q = 0; q < 3; q++) G[i] += (S.P[a + q] - D.P[a + q]) * S.N[a + q]; G[i] += o * k; } for (let r = 0; r < 14; r++) { const E = Float32Array.from(G); for (let i = 0; i < H.wn; i++) { const M = H.near[i]; if (!M.length) continue; let t = 0; for (const j of M) t += E[j]; G[i] = E[i] * .4 + t / M.length * .6; } } for (let i = 0; i < H.wn; i++) if (G[i] > 0) for (let q = 0; q < 3; q++) D.P[i * 3 + q] += S.N[i * 3 + q] * G[i]; for (let i = 0; i < H.wn; i++) { const c = f(at(i), H.first[i]) / k, w = smooth(d0, d1, c) * (c > -.06 ? 1 : 0); if (!w) continue; const a = i * 3; let e = o * k; for (let q = 0; q < 3; q++) e += (S.P[a + q] - D.P[a + q]) * S.N[a + q]; if (e > 0 || e < -.001 * k) for (let q = 0; q < 3; q++) D.P[a + q] += S.N[a + q] * e * w; } D.N = normals(D.P, H.skin); return D; };
    const legs = man ? looseLegs(S, B, L.shorts) : drape(even(firm((p, v) => cut.legs(p, v) - Math.max(0, B.cr - .06 * k - p[1]) * 2, 10), i => S.P[i * 3 + 1] < B.cr - .1 * k ? -2 : held(cut.legs, 0, .03)(i) * smooth(B.cr - .06 * k, B.cr, S.P[i * 3 + 1]), .028 * k, 3), p => (.0030 + (L.shorts ? .0022 * smooth(B.hem + .05, B.hem, p[1]) : 0)) * k, 4, .85, B.cr + .035 * k, B.waist + .02 * k); if (!man) clear(legs, cut.legs, .0028); T.pants = put(tailor(legs, ['body', 'shins', 'feet'], cut.legs), cloth(wear.legs, 0, B, this.bend), false);
    if (man) T.shirt = put(T0.geometry, T0.material); else { const top = drape(even(firm(cut.top, 8 + Math.round(10 * plump)), held(cut.top, .004, .05), (.034 + .008 * plump) * k, 3 + Math.round(3 * plump)), () => .0040 * k, 3, .8, B.band + .015 * k, B.sh.y - .015 * k); even(top, held(cut.top, .02, .05), .02 * k, 1); top.N = normals(top.P, H.skin); clear(top, cut.top, .0032, .02, .006); T.shirt = put(tailor(top, ['body', 'uparms', 'head'], cut.top), cloth(wear.top, 1, B, this.bend), false); }
    const sk = drape(S, p => lerp(.0018, -.005, smooth(J('footL').y + .0 * k, J('footL').y - .03 * k, p[1])) * k, 3); T.sock = put(tailor(sk, ['shins', 'feet'], cut.sock), cloth({ a: wear.sockColor || '#f4f4f0', b: wear.legs.b }, 2, B, this.bend), false);
    { const g = fit(S, 'sneaker', {}), u = g.attributes.uv, I = g.index.array, o = []; for (let i = 0; i < I.length; i += 3) if (![0, 1, 2].some(j => u.getX(I[i + j]) > .765 && u.getY(I[i + j]) < .15)) o.push(I[i], I[i + 1], I[i + 2]); g.setIndex(o); T.boot = put(g, shoes(wear)); }
    // finer shapes, a face that blinks, then the marks on top
    { const g = T.face.geometry, a = new Float32Array(g.attributes.position.count), id = H.armB, I = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let i = 0; i < a.length; i++) for (let j = 0; j < 4; j++) if (id.has(I.getComponent(i, j))) a[i] += W.getComponent(i, j); g.setAttribute('arm', new THREE.BufferAttribute(a, 1)); }
    const line = T.hair?.geometry; closeup(this, true); { const h = line ? hairline(T.face.geometry, line, S) : new Float32Array(T.face.geometry.attributes.position.count); if (man) h.fill(0); if (look.beard) beard(T.face.geometry, S, look.beard).forEach((q, i) => { h[i] = Math.max(h[i], q); }); T.face.geometry.setAttribute('hl', new THREE.BufferAttribute(h, 1)); } this.moving = new Face(this); const M = skinMarks(T.face.geometry, S, B, look, veil); T.face.material = marked(T.face.material, { ...M, mouth: new V3(...(S.mouth || [0, 1, 1])), hair: col(look.hair), deep, flush: this.flush, cut: cutU(SB) }); T.face.customDepthMaterial = undefined;
    // small loose things
    const lace = new THREE.MeshStandardMaterial({ color: col(wear.lace || '#ffffff'), emissive: col(wear.lace || '#ffffff').multiplyScalar(.3), roughness: .85, side: THREE.DoubleSide }), A = [], rest = b => this.rig.skeleton.boneInverses[this.rig.bones.indexOf(b)], bone = n => this.rig.bones[H.id[n]]; this.laces = [];
    const shoe = T.boot.geometry.attributes.position; for (const s of 'LR') { const e = s === 'L' ? 1 : -1, F = J('foot' + s), want = new V3(F.x, 0, F.z + .066 * k); let y = 0, z = want.z; for (let i = 0; i < shoe.count; i++) if (Math.abs(shoe.getX(i) - want.x) < .014 && Math.abs(shoe.getZ(i) - want.z) < .012) y = Math.max(y, shoe.getY(i)); const o = new V3(F.x, y + .004, z), v = (a, b, c) => new V3(o.x + a * k, o.y + b * k, o.z + c * k), ix = A.length; A.push({ bone: bone('foot' + s), at: o.toArray(), freq: 4.2, zeta: .2, max: .03 * k, inertia: .55, swing: .05 * k });
      const loops = [-1, 1].flatMap(d => [{ pts: [v(0, 0, 0), v(.016 * d, .008, .004), v(.031 * d, .001, .008), v(.027 * d, -.008, .003), v(.010 * d, -.002, 0), v(0, 0, 0)], s1: .30, side: new V3(0, .3, 1) }, { pts: [v(0, 0, 0), v(.011 * d, .003, .010), v(.022 * d, -.007, .018), v(.030 * d, -.021, .020)], side: new V3(0, .3, 1) }]), q = put(strip(loops, .0065 * k, H.id['foot' + s]), lace, false); this.laces.push([q, ix]); }
    const hp = J('head'), pony = look.style === 'ponytail01', bob = look.style === 'bob02', long = look.style === 'long01'; let pi = -1, ri = -1;
    if (pony) { const P0 = T.hair.geometry.attributes.position; let lo = 9; for (let i = 0; i < P0.count; i++) lo = Math.min(lo, P0.getY(i)); const top = new V3(0, hp.y - .008 * k, hp.z - .128 * k), len = top.y - lo; this.tail = { top, len, lo }; pi = A.length; A.push({ bone: bone('head'), at: top.toArray(), freq: 1.55, zeta: .13, max: len * .85, inertia: .42, swing: len });
      ri = A.length; A.push({ bone: bone('head'), at: [0, top.y + .012 * k, top.z - .012 * k], freq: 2.1, zeta: .12, max: .09 * k, inertia: .5, swing: .10 * k }); const o = new V3(0, top.y + .014 * k, top.z - .018 * k), v = (a, b, c) => new V3(o.x + a * k, o.y + b * k, o.z + c * k); const m = new THREE.MeshPhysicalMaterial({ color: col(wear.ribbon || wear.legs.b), roughness: .5, sheen: .6, sheenColor: col('#ffffff'), side: THREE.DoubleSide });
      this.ribbon = put(strip([-1, 1].flatMap(d => [{ pts: [v(0, 0, 0), v(.022 * d, .015, -.006), v(.040 * d, .004, -.004), v(.024 * d, -.008, -.002), v(0, 0, 0)], s1: .16, side: new V3(0, .25, 1) }, { pts: [v(0, 0, 0), v(.012 * d, -.018, -.012), v(.020 * d, -.050, -.014), v(.032 * d, -.095, -.008)], side: new V3(1, .2 * d, .4) }]), .013 * k, H.id.head), m); }
    let bi = -1; if (bob) { bi = A.length; for (const [x, z] of [[.075, .01], [-.075, .01], [0, -.075]]) A.push({ bone: bone('head'), at: [x * k, hp.y - .045 * k, hp.z + z * k], radius: .10 * k, freq: 2.3, zeta: .2, max: .020 * k, inertia: .5 }); }
    if (long) for (const [x, y, z] of [[.075, -.13, -.02], [-.075, -.13, -.02], [0, -.17, -.09]]) A.push({ bone: bone('head'), at: [x * k, hp.y + y * k, hp.z + z * k], radius: .15 * k, freq: 1.8, zeta: .18, max: .045 * k, inertia: .5 });
    let hi = -1; if (L.shorts) { hi = A.length; for (const s of 'LR') for (const z of [.075, -.075]) A.push({ bone: bone('thigh' + s), at: [lerp(J('shin' + s).x, J('thigh' + s).x, .5), B.hem, J('thigh' + s).z + z * k], radius: .10 * k, freq: 5, zeta: .28, max: .0045 * k, inertia: .3 }); }
    this.full = look.shape?.full || 0; const size = this.size = clamp(.16 + (look.shape?.heavy || 0) * .30 + (look.shape?.full || 0) * .54 - (look.shape?.slim || 0) * .16), fat = (.06 + .94 * size ** 1.25) * (1 - .6 * (look.fit || 0)), flesh = [], soft = (b, x, y, z, radius, max, freq) => { flesh.push([A.length, x, y, z]); A.push({ bone: bone(b), at: [x, y, z], radius: radius * k, freq: freq * (1.25 - .35 * size), zeta: .17, max: max * fat * k, inertia: .16 + .84 * fat }); };
    { const surf = (x, y, z) => { let b = null, bd = 9; for (let i = 0; i < H.wn; i++) { const e = (S.P[i * 3] - x) ** 2 + (S.P[i * 3 + 1] - y) ** 2 + (S.P[i * 3 + 2] - z) ** 2; if (e < bd) { bd = e; b = i; } } return [S.P[b * 3], S.P[b * 3 + 1], S.P[b * 3 + 2]]; }, hipz = J('hips').z, mid = B.waist + .01 * k; soft('spine1', ...surf(0, mid - .01 * k, 1), .17, .020, 2.7); for (const [n, e] of [['L', 1], ['R', -1]]) { const t = J('thigh' + n), s = J('shin' + n), u = J('uarm' + n), f = J('farm' + n), m = (a, b, q) => new V3().lerpVectors(a, b, q); soft('spine1', ...surf(e, mid + .02 * k, hipz), .13, .014, 2.9); soft('hips', ...surf(e, t.y + .03 * k, t.z), .13, .010, 3.1); let q = m(t, s, .42); soft('thigh' + n, q.x + e * .02 * k, q.y, q.z + .03 * k, .17, .013, 3.3); q = m(u, f, .45); soft('uarm' + n, q.x, q.y - .02 * k, q.z - .02 * k, .11, .012, 3.6); q = m(s, J('foot' + n), .3); soft('shin' + n, q.x, q.y, q.z - .03 * k, .10, .005, 4.4); soft('head', e * .045 * k, J('head').y + .015 * k, J('head').z + .075 * k, .055, .0028, 5); } }
    this.soft = new SoftBody({ anchors: A, links: [], rest }); for (const [q, i] of this.laces) { const s = q.geometry.userData.s; this.soft.add(q, (x, y, z, j) => 2 + i + s[j], { shadow: false }); }
    if (pony) { const t = this.tail, s = this.ribbon.geometry.userData.s; this.soft.add(T.hair, (x, y, z) => { const d = (t.top.y - y) / t.len; return z < t.top.z + .06 * k && d > 0 ? 2 + pi + Math.min(.49, d * .49) * smooth(0, .12, d) * smooth(t.top.z + .06 * k, t.top.z + .03 * k, z) : 0; }); this.soft.add(this.ribbon, (x, y, z, j) => 2 + ri + s[j]); }
    if (long) this.soft.add(T.hair, (x, y, z) => smooth(hp.y - .01 * k, hp.y - .16 * k, y));
    if (bob) this.soft.add(T.hair, (x, y, z) => smooth(hp.y + .06 * k, hp.y - .04 * k, y));
    // Weight a body carries: belly and sides most, then hips, thighs and upper arms, a little at calves and cheeks. It grows with size. Neck, hands, ankles and feet stay still.
    // Snug cloth holds what it covers, and skin and cloth share one rule, so they never part at an edge. Nothing is placed on the chest or seat: they go along with the torso and hips.
    for (const [o, x, y, z] of flesh) A[o].at = [x, y, z]; const sum = [0, 0, 0], tissue = (x, y, z) => { const c = Math.max(cut.top([Math.abs(x), y, z], 0), cut.legs([Math.abs(x), y, z], 0)), held = 1 - .5 * smooth(-.012 * k, .02 * k, c); let up = smooth(B.by - .03 * k, B.band - .01 * k, y); const ax = Math.abs(x), arm = smooth(.0, .05 * k, ax - B.sh.x), head = y > J('head').y - .02 * k; up = Math.max(up, arm, head ? 1 : 0); return up * held * smooth(J('footL').y + .06 * k, J('footL').y + .16 * k, y); };
    if (flesh.length) { this.soft.add(T.face, tissue); this.soft.add(T.shirt, (x, y, z) => tissue(x, y, z), { shadow: false }); this.soft.add(T.pants, (x, y, z) => Math.max(tissue(x, y, z), hi >= 0 ? smooth(B.hem + .07 * k, B.hem, y) * .6 : 0), { shadow: false }); }
    this.anch = { pi, ri }; this.softOn = true;
    this.clear = new Clear(S, this.size); this.hands = new Hands(this.rig, S); this.per = { L: 1, R: 1 }; this.go = 0; this.watched();
  }
  /** How far the nearest camera that drew this runner was. Far off or out of sight, the fine work is skipped. */
  watched(T = this.part) { this.seen = 0; this.far = 99; T.face.onBeforeRender = (r, s, cam) => { const e = cam.matrixWorld.elements, p = this.rig.p('chest'); this.seen = Math.min(this.seen || 99, Math.hypot(e[12] - p.x, e[13] - p.y, e[14] - p.z)); }; }
  /** In a coat and long trousers: a runner's body, neck, arms and hands in the town's own clothes, which the caller puts on. */
  simple(look) { this.plain = 1; this.look = look; this.S = this.host.S; this.rig = this.host.rig; this.full = look.shape.full; this.size = clamp(.16 + look.shape.heavy * .30 + look.shape.full * .54 - look.shape.slim * .16); this.clear = new Clear(this.S, this.size); this.hands = new Hands(this.rig, this.S); this.per = { L: 1, R: 1 }; this.go = 0; }
  // The next four are called by Person.update, in this order.
  neck() { gentleNeck(this.rig, this.roll || 0); }
  /** Jumping, leaping and rolling over: what this runner is up to by themselves (moves.js), and how much of the pose it is. */
  act(dt) { return this.plain ? null : (this.moves ||= new Moves(this)).tick(dt); }
  mix(m) { let s = 0; for (const k in m) s += m[k]; s ||= 1; this.air = ((m.jumper || 0) + (m.leap || 0)) / s; return this.roll = (m.rollover || 0) / s; }
  // the lowest point of the body as it is posed now, with or without the arms
  low(noArms) { const g = this.rig, A = H.A, P = this.S.P, J = this.S.J; if (!this.feel) { const pick = this.feel = []; for (let i = 0; i < H.wn; i += 9) pick.push(H.first[i]); for (const n of ['handL', 'handR', 'farmL', 'farmR', 'shinL', 'shinR', 'footL', 'footR']) { let b = 0, bd = 9; for (let i = 0; i < H.wn; i++) { const e = J[H.id[n]].distanceTo(p0.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); if (e < bd) { bd = e; b = i; } } pick.push(H.first[b]); } }
    let m = 9; for (const v of this.feel) { if (noArms && armShare(v) > .4) continue; const i = H.weld[v] * 3; let y = 0; for (let k = 0; k < 4; k++) { const w = A.weight[v * 4 + k]; if (!w) continue; const b = A.bone[v * 4 + k], j = J[b]; p0.set(P[i] - j.x, P[i + 1] - j.y, P[i + 2] - j.z).applyQuaternion(g.W[b]); y += w / 255 * (p0.y + g.X[b].y); } if (y < m) m = y; } return m; }
  planRoll() { const g = this.rig; return this.clear.plan(g, H.clips.rollover.T, t => { g.begin(); g.add('rollover', t, 1); g.end(); gentleNeck(g, 1); g.solve(0, 0, 0); const floor = this.low(true); settle(g, this.S, 1, floor); return floor; }); }
  /** Before the head turns to look at someone: the face looks ahead and sits level, whatever the captured move does. */
  face(w) { level(this.rig, w * (1 - (this.roll || 0)) * (1 - .35 * (this.air || 0)), .02, .16, this.host.yaw); }
  /** Arms swing beside the ribs, not into them. fw: the way they face. */
  spread(fw, go) { const p = this.host; if (this.busy = !!(p.down || p.sit || p.carry || p.reach || p.prop || p.hold || p.cough || p.wave || p.aim || p.side?.busy || this.roll > .3)) return; const run = this.go = smooth(1.5, 2.6, Math.hypot(p.vx, p.vz)) * go; for (const [s, e] of [['L', 1], ['R', -1]]) { this.rig.turn('uarm' + s, Y1, e * run * (.22 + .22 * this.size)); this.rig.turn('uarm' + s, fw, e * (.03 + .07 * this.full + run * .09)); } }
  /** After the fingers: loose natural hands wherever they hold nothing, and arms kept out of the body. */
  arms(dt) { const p = this.host, g = this.rig, d = this.seen || 99; this.far = damp(this.far, d, d < this.far ? 99 : 4, dt); this.seen = 0; if (p.down || p.sit) this.go = 0; if (this.far > 30 && !(this.roll + this.air > .02)) return; const run = smooth(3, 3.8, Math.hypot(p.vx, p.vz)), G = g.grips; for (const s of 'LR') this.per[s] = damp(this.per[s], (G[s] === 'rest' || G[s] === 'limp') && !p.side?.busy ? 1 : 0, 12, dt); this.hands.update(g, dt, { soft: this.go * (1 - run), loose: this.go * run, ease: (1 - this.go) * (1 - (this.air || 0)), open: (1 - this.go) * (this.air || 0) }, this.per);
    const { roll = 0, air = 0 } = this; if (roll > .3) settle(g, this.S, roll, this.low(true)); if (roll > .02) this.clear.follow(g, this.moves.now?.k === 'rollover' ? this.moves.now.t : H.clips.rollover.T, roll, p.yaw); if (this.far < 12 && (!this.busy || roll > .3)) this.clear.fix(g, dt, roll);
    if (roll + air > .02) { const lo = this.low(roll > .3) - .002, up = Math.max(-lo, 0) * (1 - roll) - lo * roll - (air > .02 ? p.root.position.y * air : 0); if (up) for (const x of g.X) x.y += up; } }
  /** After the bones are placed: folds, warm skin, the living face, and what swings. */
  after(dt) { if (this.plain) return; const g = this.rig, p = this.host, low = p.down || p.sit; if (!(dt > 0)) return; const near = this.far < 16; this.flush.value = damp(this.flush.value, this.go > .3 || low ? 1 : .35, .3, dt); for (const [q] of this.laces) q.visible = near; if (this.ribbon) this.ribbon.visible = this.far < 40; this.part.lash.visible = this.far < 25;
    if (!near) { this.soft.update(dt, 0); return; } this.root.updateMatrixWorld(true);
    const kb = (a, b, c) => p0.copy(g.p(a)).sub(g.p(b)).angleTo(p1.copy(g.p(c)).sub(g.p(b))), be = this.bend.value; be.set(...'LR'.split('').map(s => clamp((Math.PI - kb('thigh' + s, 'shin' + s, 'foot' + s)) / 1.3)), ...'LR'.split('').map(s => clamp((Math.PI - kb('chest', 'thigh' + s, 'shin' + s) - .25) / 1.2)));
    if (!p.moving && this.far < 10) { this.moving.mood.smile = low ? 0 : .45; this.moving.mood.frown = low ? .5 : -.1; this.moving.update(dt); } this.soft.update(dt, swaying() ? 1 : 0); this.hang(p.down ? 1 : this.roll || 0); }
  // A ponytail falls toward the real ground when the head tips over, and lies on it instead of going through it.
  hang(roll) { const { pi, ri } = this.anch; if (pi < 0) return; const h = this.rig.w('head'), inv = q0.copy(h).invert(), U = this.soft.U.sbOff.value, down = p1.set(0, -1, 0).applyQuaternion(inv), t = this.tail, L = t.len, o = U[pi], g = p2.copy(down).multiplyScalar(L); g.y += L; const tip = 1 - clamp(-down.y); g.multiplyScalar(smooth(.12, .7, tip)); if (down.z > 0) g.z *= .15; o.add(g); // it cannot fold through the skull
    const base = p3.copy(t.top).sub(this.S.J[H.id.head]).applyQuaternion(h).add(this.rig.p('head')); for (let n = 0; n < 6; n++) { const l = o.length(), th = Math.min(l / L, 1.4), dir = l > 1e-5 ? p4.copy(o).setY(0).normalize() : p4.set(0, 0, -1); const tipP = p5.set(dir.x * Math.sin(th) * L, -Math.cos(th) * L, dir.z * Math.sin(th) * L).applyQuaternion(h).add(base); const need = .035 - tipP.y; if (need <= 0 || roll < .05) break; o.addScaledVector(p4.set(0, 1, 0).applyQuaternion(inv).setY(0).normalize(), Math.min(.05, need)); o.addScaledVector(p4.set(1, 0, 0), .01 * Math.sign(o.x || 1)); }
    if (ri >= 0) U[ri].addScaledVector(o, .35 * (.1 / L)); }
}
const p0 = new V3(), p1 = new V3(), p2 = new V3(), p3 = new V3(), p4 = new V3(), p5 = new V3(), q0 = new Q4();
