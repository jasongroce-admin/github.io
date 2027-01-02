// Ruts in wet dirt. GroundsJS (Max Liebscher, Apache 2.0, see grounds/) works out how the earth gives way, heaps up and fills
// with water around the player's tank. The ground shader in terrain.js reads the result as a picture, so mud appears only where
// a battle's own dirt is wet, and grass and paving keep their look. Further off, the plain track marks in ground.js take over.
import * as THREE from 'three';
import {createField} from './grounds/field.js';
import {dirtyTiles} from './grounds/terrain.js';
import {GFX} from './gfx.js';
import {LITE,ready} from './surfaces.js';
import {save} from './core.js';
await ready;
export const MUD=!!GFX.scan&&save.mud;
const N=LITE?384:768,SIZE=LITE?22:28,DEPTH=.085,HALF=SIZE/2-1.2,ZERO=170;
// uMF: middle of the patch, how far it reaches. uMP: how muddy (0 is dry), depth, size of a cell, cells across.
export const mudU={uMT:{value:null},uMF:{value:new THREE.Vector4(0,0,HALF,0)},uMP:{value:new THREE.Vector4(0,DEPTH,SIZE/N,N)}};
export const MUDH=MUD?'#define MUD\nuniform sampler2D uMT;uniform vec4 uMF,uMP;float mudNear(vec2 p){vec2 q=abs(p-uMF.xy);return smoothstep(uMF.z,uMF.z-3.,max(q.x,q.y));}\n':'';
export class Mud{
  constructor(ter){this.ter=ter;const px=this.px=new Uint8Array(N*N*4);for(let i=0;i<px.length;i+=4)px[i]=ZERO;const tex=()=>{const t=new THREE.DataTexture(px,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;return t;};
    this.src=tex();this.tex=mudU.uMT.value=tex();this.tex.needsUpdate=true;this.dirty=dirtyTiles(N);this.box=new THREE.Box2();this.on=0;this.t=0;
    const q=v=>v<0?0:v>255?255:v;
    this.f=createField({material:'mud',relief:0,depth:DEPTH,size:SIZE,resolution:N,write:(k,d)=>{const p=k*4;this.dirty.mark(k);px[p]=q(ZERO+d[p+1]/DEPTH*ZERO+.5);px[p+1]=q(d[p+2]*255);px[p+2]=q(d[p+3]/DEPTH*900);}}).api;}
  clear(){this.f.clear();this.px.fill(0);for(let i=0;i<this.px.length;i+=4)this.px[i]=ZERO;this.dirty.clear();this.tex.needsUpdate=true;this.on=mudU.uMP.value.x=0;}
  tick(dt,p){const u=this.ter.u,w=this.ter.map?.snow?0:Math.min(1,Math.max(0,(u.uWet.value-.1)*4));this.on=mudU.uMP.value.x=w;if(!w||!p)return;
    // The window follows in steps, so most frames move nothing.
    if(Math.max(Math.abs(p.x-this.f.x),Math.abs(p.z-this.f.z))>.5)this.f.move(p.x,p.z);mudU.uMF.value.x=this.f.x;mudU.uMF.value.y=this.f.z;this.t+=dt;if(this.t>.05){this.f.step(Math.min(.05,this.t)*(LITE?.5:.7));this.t=0;}}
  press(x,z,fx,fz){if(!this.on||Math.max(Math.abs(x-this.f.x),Math.abs(z-this.f.z))>HALF)return;this.f.stamp({kind:'track',x,z,fromX:fx,fromZ:fz,dx:x-fx,dz:z-fz,pressure:.9});}
  sync(r){if(!this.on)return;if(this.tex.version!==this.seen||this.r!==r){this.tex.needsUpdate=true;this.seen=this.tex.version;this.r=r;this.dirty.clear();return;}
    if(!this.dirty.upload((x,y,X,Y)=>{this.box.min.set(x,y);this.box.max.set(X,Y);r.copyTextureToTexture(this.src,this.tex,this.box,this.box.min);})){this.tex.needsUpdate=true;this.seen=this.tex.version;}}
}
