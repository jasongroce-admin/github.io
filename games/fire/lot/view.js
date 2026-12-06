import {point as P,add,sub,mul,dot,cross,normal,cast,trace,dist,clamp} from './world.js';
export const WIDTH=1280, HEIGHT=680, MID=WIDTH*.5, CY=HEIGHT*.485;
export const horizontal=yaw=>P(Math.sin(yaw),0,Math.cos(yaw));
export function camera(p,yaw,pitch,mode,bob=0,subject=p){
 const lens=730,chest=add(p,P(0,1.55+bob,0));
 let direction=horizontal(yaw),right=horizontal(yaw+Math.PI/2),eye=chest,adjusted=false;
 if(mode==='third'){
  const shoulderOffset=add(mul(direction,-4.7),add(mul(right,1.23),P(0,1.45,0)));
  eye=add(chest,shoulderOffset);
  const samples=[.075,.94,1.75].map(y=>add(subject,P(0,y,0)));
  const intercept=e=>samples.some(a=>trace(a,e,false));
  if(intercept(eye)){
   // Orbit along the same boom radius instead of snapping onto the
   // firefighter. Keep her boots and helmet visible in tight spaces.
   const trial=[];
   for(const a of [.41,-.41,.72,-.72,1.06,-1.06,1.40,-1.40,1.72,-1.72,2.04,-2.04,2.44,-2.44]){
    const cs=Math.cos(a),sn=Math.sin(a);
    trial.push(add(chest,P(shoulderOffset.x*cs+shoulderOffset.z*sn,shoulderOffset.y,shoulderOffset.z*cs-shoulderOffset.x*sn)));
   }
   const chosen=trial.find(e=>!intercept(e));
   if(chosen)eye=chosen;
   else {
    const h=trace(chest,eye,false);
    eye=add(chest,mul(normal(shoulderOffset),h?Math.max(.21,dist(chest,h.p)-.15):.7));
   }
   const fromEye=sub(subject,eye),planar=Math.max(.06,Math.hypot(fromEye.x,fromEye.z));
   yaw=Math.atan2(fromEye.x,fromEye.z)+Math.atan((WIDTH*.067)/lens);
   pitch=Math.atan2(fromEye.y,planar)+Math.atan((HEIGHT*.905-CY)/lens);
   direction=horizontal(yaw);right=horizontal(yaw+Math.PI/2);adjusted=true;
  }
 }
 if(mode==='third'){
  const feet=sub(subject,eye),forward=dot(direction,feet);
  if(forward>.12){
   const pitchLimit=Math.atan2(feet.y,forward)+Math.atan((HEIGHT*.944-CY)/lens);
   pitch=Math.min(pitch,pitchLimit);
  }
 }
 const face=normal(P(direction.x*Math.cos(pitch),Math.sin(pitch),direction.z*Math.cos(pitch)));
 const up=cross(face,right);
 return {eye,face,right,up,lens,cx:MID,cy:CY,mode,adjusted};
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
// Point the camera toward an objective without moving the player or changing
// collision. A blocked view remains blocked; no ray is moved through walls.
export function frameTarget(root,target,mode){
 let yaw=Math.atan2(target.x-root.x,target.z-root.z),pitch=0;
 for(let i=0;i<10;i++){
  const c=camera(root,yaw,pitch,mode),q=project(c,target);
  if(!q)break;
  if(Math.hypot(q.x-MID,q.y-CY)<1.1)break;
  const wantYaw=Math.atan2(target.x-c.eye.x,target.z-c.eye.z);
  const yawDelta=Math.atan2(Math.sin(wantYaw-yaw),Math.cos(wantYaw-yaw));
  yaw+=clamp(yawDelta,-.42,.42)*.78;
  pitch=clamp(pitch-Math.atan((q.y-CY)/c.lens)*.82,-.70,.68);
 }
 return {yaw,pitch};
}
