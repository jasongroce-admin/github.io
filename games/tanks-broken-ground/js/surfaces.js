// Realistic surfaces: scanned ground and metal (Quixel Megascans, shrunk) and wall materials drawn in code.
// Two stacks of pictures share one layout. uSC: colour, with height in alpha. uSD: slope across, slope up, roughness, and
// how open the spot is to the sky. Add ?off=scan to see the game without them.
import * as THREE from 'three';
import {GFX} from './gfx.js';
import {save} from './core.js';
// Off on phones, and wherever the player picks the old look. The Smooth setting gets smaller pictures, one look-up where High
// takes three, and no traced depth.
if(!save.surf||matchMedia('(pointer:coarse)').matches)GFX.scan=0;
export const LITE=save.gfx==='smooth';
export const LAYERS=['grass','tracks','rubble','burnt','rock','brick','plaster','stone','concrete','wood','roof','slate'];
const url=(n,k)=>new URL(`../tex/${n}-${k}.webp`,import.meta.url).href;
const px=async(u,n)=>{const q=await fetch(u);if(!q.ok)throw new Error('missing '+u);const b=await q.blob(),im=await createImageBitmap(b,{colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=n||im.width;c.height=n?im.height*n/im.width:im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data;return{w:c.width,h:c.height,d};};
const arr=(data,N,L,srgb)=>{const t=new THREE.DataArrayTexture(data,N,N,L);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t;};
export const S={uSC:{value:null},uSD:{value:null},uMC:{value:null},uFine:{value:LITE?0:1}};
export let INFO={};
export const ready=GFX.scan?(async()=>{INFO=await(await fetch(new URL('../tex/info.json',import.meta.url))).json();
  const all=await Promise.all(LAYERS.map(n=>Promise.all([px(url(n,'c'),LITE?512:0),px(url(n,'d'))]))),N=LITE?512:all[0][0].w,L=LAYERS.length,C=new Uint8Array(N*N*4*L),D=new Uint8Array(N*N*4*L);
  all.forEach(([c,d],l)=>{const o=l*N*N*4,K=N*d.w/(2*N);const s=d.w/2/N;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,X=x*s|0,Y=y*s|0,T=d.w/2,at=(a,b)=>d.d[((b*T+Y)*d.w+a*T+X)*4];C[o+i]=c.d[i];C[o+i+1]=c.d[i+1];C[o+i+2]=c.d[i+2];C[o+i+3]=at(0,0);D[o+i]=at(1,0);D[o+i+1]=at(0,1);D[o+i+2]=at(1,1);D[o+i+3]=at(0,2);}});
  S.uSC.value=arr(C,N,L,true);S.uSD.value=arr(D,N,L);
  const[c,d]=await Promise.all([px(url('rust','c')),px(url('rust','d'))]),M=new Uint8Array(c.w*c.w*4);for(let y=0;y<c.w;y++)for(let x=0;x<c.w;x++){const i=(y*c.w+x)*4,s=d.w/2/c.w;M[i]=c.d[i];M[i+1]=c.d[i+1];M[i+2]=c.d[i+2];M[i+3]=d.d[((y*s|0)*d.w+(x*s|0))*4];}
  const t=S.uMC.value=new THREE.DataTexture(M,c.w,c.w);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=8;t.needsUpdate=true;})().catch(e=>{console.warn('surfaces: old look kept,',e.message);GFX.scan=0;}):Promise.resolve();
const v3=n=>`vec3(${INFO[n].mean.map(v=>v.toFixed(4)).join(',')})`;
// A scan's own detail: its colour over its average, so every battle keeps its own palette.
export const HEAD=()=>`precision highp sampler2DArray;uniform sampler2DArray uSC,uSD;uniform float uFine;
vec3 sDet(vec3 s,vec3 m,float sat){vec3 r=s/m;return clamp(mix(vec3(dot(r,vec3(.3333))),r,sat),.12,3.);}
vec2 sSl(vec4 d){return (d.rg-.5)*3.;}
vec2 hx2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
// No visible repeat: three turned and shifted copies of the picture, one for each corner of a triangle, and the higher one wins.
struct Hex{vec2 o1,o2,o3;mat2 r1,r2,r3;vec3 w;};
mat2 hRot(vec2 v){float a=(hx2(v+7.3).x-.5)*6.2832*SPIN;float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
Hex hexOf(vec2 uv,float k){vec2 st=mat2(1.,0.,-.57735,1.1547)*uv*k;ivec2 b=ivec2(floor(st));vec3 t=vec3(fract(st),0.);t.z=1.-t.x-t.y;float s=step(0.,-t.z),q=2.*s-1.;Hex h;h.w=vec3(-t.z*q,s-t.y*q,s-t.x*q);vec2 v1=vec2(b)+vec2(s),v2=vec2(b)+vec2(s,1.-s),v3=vec2(b)+vec2(1.-s,s);h.r1=hRot(v1);h.r2=hRot(v2);h.r3=hRot(v3);h.o1=hx2(v1);h.o2=hx2(v2);h.o3=hx2(v3);return h;}
struct Sf{vec4 c;vec2 s;float r,a;};
${LITE?`float hexH(Hex h,vec2 uv,float l,vec2 gx,vec2 gy){return textureGrad(uSC,vec3(uv,l),gx,gy).a;}
Sf hexS(Hex h,vec2 uv,float l,vec2 gx,vec2 gy){vec4 d=textureGrad(uSD,vec3(uv,l),gx,gy);Sf s;s.c=textureGrad(uSC,vec3(uv,l),gx,gy);s.s=sSl(d);s.r=d.b;s.a=d.a;return s;}
`:`float hexH(Hex h,vec2 uv,float l,vec2 gx,vec2 gy){vec3 a=vec3(textureGrad(uSC,vec3(h.r1*uv+h.o1,l),h.r1*gx,h.r1*gy).a,textureGrad(uSC,vec3(h.r2*uv+h.o2,l),h.r2*gx,h.r2*gy).a,textureGrad(uSC,vec3(h.r3*uv+h.o3,l),h.r3*gx,h.r3*gy).a),w=pow(h.w,vec3(3.))*(.25+a);return dot(a,w)/(w.x+w.y+w.z);}
Sf hexS(Hex h,vec2 uv,float l,vec2 gx,vec2 gy){vec2 x1=h.r1*gx,y1=h.r1*gy,x2=h.r2*gx,y2=h.r2*gy,x3=h.r3*gx,y3=h.r3*gy;vec3 u1=vec3(h.r1*uv+h.o1,l),u2=vec3(h.r2*uv+h.o2,l),u3=vec3(h.r3*uv+h.o3,l);
  vec4 c1=textureGrad(uSC,u1,x1,y1),c2=textureGrad(uSC,u2,x2,y2),c3=textureGrad(uSC,u3,x3,y3),d1=textureGrad(uSD,u1,x1,y1),d2=textureGrad(uSD,u2,x2,y2),d3=textureGrad(uSD,u3,x3,y3);
  vec3 w=pow(h.w,vec3(5.))*(.2+vec3(c1.a,c2.a,c3.a));w/=w.x+w.y+w.z;Sf s;s.c=c1*w.x+c2*w.y+c3*w.z;s.s=sSl(d1)*h.r1*w.x+sSl(d2)*h.r2*w.y+sSl(d3)*h.r3*w.z;s.r=d1.b*w.x+d2.b*w.y+d3.b*w.z;s.a=d1.a*w.x+d2.a*w.y+d3.a*w.z;return s;}
`}Sf mixS(Sf a,Sf b,float k){a.c=mix(a.c,b.c,k);a.s=mix(a.s,b.s,k);a.r=mix(a.r,b.r,k);a.a=mix(a.a,b.a,k);return a;}
`;
export const MEANS=()=>LAYERS.map((n,i)=>`const vec3 M${i}=${v3(n)};`).join('')+'\n';
export const RUSTM=()=>v3('rust');
await ready; // the shaders are built from the averages in info.json
