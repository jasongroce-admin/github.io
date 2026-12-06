import {point as P,add,sub,mul,dot,cross,normal,cast,trace,dist,clamp} from './world.js';
export const WIDTH=1280, HEIGHT=680, MID=WIDTH*.5, CY=HEIGHT*.485;
export const horizontal=yaw=>P(Math.sin(yaw),0,Math.cos(yaw));
export function camera(p,yaw,pitch,mode,bob=0){
 const direction=horizontal(yaw),right=horizontal(yaw+Math.PI/2);
 const face=normal(P(direction.x*Math.cos(pitch),Math.sin(pitch),direction.z*Math.cos(pitch)));
 const chest=add(p,P(0,1.55+bob,0));
 const shoulder=add(add(chest,mul(direction,-4.7)), add(mul(right,1.23),P(0,1.45,0)));
 let eye=mode==='first'?chest:shoulder;
 if(mode==='third'){
  const col=trace(chest,shoulder,false);
  if(col){
   // Move the camera around the engine rather than placing it deep inside
   // the truck or compositing the firefighter on top of its image.
   const alternate=[add(add(chest,mul(direction,-2.7)),add(mul(right,-1.54),P(0,1.45,0))),
    add(add(chest,mul(direction,-1.55)),add(mul(right,1.50),P(0,1.60,0)))];
   eye=alternate.find(candidate=>!trace(chest,candidate,false))
    ||add(chest,mul(normal(sub(shoulder,chest)),Math.max(.18,dist(chest,col.p)-.16)));
  }
 }
 const up=cross(face,right);
 return {eye,face,right,up,lens:mode==='first'?730:730,mode};
}
export function worldCam(c,p){const a=sub(p,c.eye);return P(dot(a,c.right),dot(a,c.up),dot(a,c.face));}
export function fromCam(c,p){return {x:MID+p.x*c.lens/p.z,y:CY-p.y*c.lens/p.z,z:p.z,k:c.lens/p.z};}
export function project(c,p){const a=worldCam(c,p);return a.z>.11?fromCam(c,a):null;}
export function ray(c,x,y){return normal(add(c.face,add(mul(c.right,(x-MID)/c.lens),mul(c.up,(CY-y)/c.lens))));}
export function pick(c,x,y){const r=ray(c,x,y);return cast(c.eye,r,55,true)||{p:add(c.eye,mul(r,42)),surface:null};}
export function clip(c,v){
 const n=.12,a=v.map(p=>worldCam(c,p)),r=[];
 for(let i=0;i<a.length;i++){
  const pre=a[(i+a.length-1)%a.length],v=a[i],b=pre.z>=n,d=v.z>=n;
  if(b!==d){const t=(n-pre.z)/(v.z-pre.z);r.push(P(pre.x+(v.x-pre.x)*t,pre.y+(v.y-pre.y)*t,n));}
  if(d)r.push(v);
 }
 return r.map(x=>fromCam(c,x));
}
