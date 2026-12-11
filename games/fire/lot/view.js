import {point as P,LOWER,UPPER,add,sub,mul,dot,cross,normal,cast,trace,dist,clamp} from './world.js';
import {HOUSE,roofY} from './structure.js';
export const HEIGHT=680, CY=HEIGHT*.485;
export let WIDTH=1280, MID=WIDTH*.5;
export function setViewportWidth(width=1280){WIDTH=width;MID=width*.5;}
export const horizontal=yaw=>P(Math.sin(yaw),0,Math.cos(yaw));
export function camera(p,yaw,pitch,mode,bob=0,subject=p,maxBoom=1,houseFrame=0,nozzleLook=false){
 const sceneLens=(730-75*houseFrame)*Math.min(1,WIDTH/1030);
 let lens=sceneLens;
 const chest=add(p,P(0,1.55+bob,0)),direction=horizontal(yaw),right=horizontal(yaw+Math.PI/2);
 let eye=chest,adjusted=false,boomScale=1,targetBoom=1;
 if(mode==='third'){
  const boom=add(mul(direction,-4.7-houseFrame*1.25),add(mul(right,1.23+houseFrame*.38),P(0,1.45+houseFrame*.30,0)));
  const samples=[.075,.90,1.74].map(y=>add(subject,P(0,y,0)));
  const safe=t=>samples.every(a=>!trace(a,add(chest,mul(boom,t)),false));
  let f=1;
  if(!safe(1)){
   let start=0,end=1;
   for(let n=0;n<13;n++){
    const mid=(start+end)*.5;
    if(safe(mid))start=mid;else end=mid;
   }
   f=Math.max(.022,start-.014);adjusted=true;
  }
  targetBoom=f;f=Math.min(f,maxBoom);boomScale=f;
  eye=add(chest,mul(boom,f));
  const offset=sub(eye,subject),back=dot(direction,mul(offset,-1));
  if(back>.035){
   // Compress the boom, not the mouse heading. Pull the framing point
   // down smoothly as the boom compresses to fit the head and boots.
   const distanceRatio=clamp(back/4.7,0,1);
   lens=clamp(70+back*257,75,sceneLens);
   const low=Math.atan2(-offset.y,back),high=Math.atan2(1.85-offset.y,back);
   for(let n=0;n<11&&high-low>Math.atan((CY-85)/lens)+Math.atan((HEIGHT*.932-CY)/lens);n++)lens*=.91;
   const blend=1-Math.min(1,distanceRatio*1.29);
   const fit=low+Math.atan((HEIGHT*.88-CY)/lens);
   const desired=pitch*(1-blend)+blend*(fit+pitch*.24);
   const max=low+Math.atan((HEIGHT*.944-CY)/lens);
   const min=high-Math.atan((CY-88)/lens);
   // The hose view can follow a high target even when that means the
   // firefighter's boots leave frame. Other tools retain body framing.
   pitch=nozzleLook&&pitch>max?pitch:clamp(desired,Math.min(min,max),max);
  }
 }
 const face=normal(P(direction.x*Math.cos(pitch),Math.sin(pitch),direction.z*Math.cos(pitch)));
 const up=cross(face,right);
 return {eye,face,right,up,lens,cx:MID,cy:CY,mode,adjusted,boomScale,targetBoom};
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
export function frameTarget(root,target,mode,houseFrame=0,nozzleLook=false){
 let yaw=Math.atan2(target.x-root.x,target.z-root.z),pitch=0;
 for(let i=0;i<10;i++){
  const c=camera(root,yaw,pitch,mode,0,root,1,houseFrame,nozzleLook),q=project(c,target);
  if(!q)break;
  if(Math.hypot(q.x-MID,q.y-CY)<1.1)break;
  const wantYaw=Math.atan2(target.x-c.eye.x,target.z-c.eye.z);
  const yawDelta=Math.atan2(Math.sin(wantYaw-yaw),Math.cos(wantYaw-yaw));
  yaw+=clamp(yawDelta,-.42,.42)*.78;
  pitch=clamp(pitch-Math.atan((q.y-CY)/c.lens)*.82,-.70,.68);
 }
 return {yaw,pitch};
}

// Frame only the exterior face the player is beside. Concealed heat is
// never an autofocus target, nor is fire occluded by the house or engine.
export function houseFocus(s){
 const p=s.p,d=s.structure;
 if(s.status!=='active'||d?.access!=='ground'||s.safety?.fall||s.safety?.injury||d.guide)return null;
 const candidates=[
  {face:'left',gap:LOWER.x-p.x,along:p.z,min:LOWER.z,max:UPPER.z,at:(u,y)=>P(LOWER.x,y,u)},
  {face:'right',gap:p.x-UPPER.x,along:p.z,min:LOWER.z,max:UPPER.z,at:(u,y)=>P(UPPER.x,y,u)},
  {face:'front',gap:LOWER.z-p.z,along:p.x,min:LOWER.x,max:UPPER.x,at:(u,y)=>P(u,y,LOWER.z)},
  {face:'back',gap:p.z-UPPER.z,along:p.x,min:LOWER.x,max:UPPER.x,at:(u,y)=>P(u,y,UPPER.z)}
 ].filter(a=>a.gap>=.30&&a.gap<=6&&a.along>=a.min-.40&&a.along<=a.max+.40);
 const wall=candidates.sort((a,b)=>a.gap-b.gap)[0];if(!wall)return null;
 const eye=add(p,P(0,1.55,0));
 const visible=q=>{
  const hit=trace(eye,q,false,true);
  return hit?.surface===wall.face&&dist(hit.p,q)<.02;
 };
 const fire=s.zones.filter(z=>z.surface===wall.face&&z.lit&&visible(z.p)).sort((a,b)=>dist(eye,a.p)-dist(eye,b.p))[0];
 const local=clamp(wall.along,wall.min+.55,wall.max-.55),center=(wall.min+wall.max)*.5;
 const target=fire?fire.p:wall.at(local*.30+center*.70,1.53);
 if(!visible(target))return null;
 return {p:target,face:wall.face,key:wall.face+':'+(fire?.id||'wall')};
}

// Frame the surface, not a hidden pocket. Ground facing may favor an
// already visible wall fire, using the same visibility rules as wall assist.
export function ladderExitFocus(s){
 const d=s.structure,p=s.p;
 if(s.status!=='active'||d?.access!=='ground'&&d?.access!=='roof'||s.safety?.fall||s.safety?.injury)return null;
 if(d.access==='roof'){
  const x=clamp(p.x-1.65,HOUSE.ridge+.45,HOUSE.east-.42);
  return {p:P(x,roofY(x),clamp(p.z,HOUSE.front+.6,HOUSE.back-.6)),key:'roof-surface'};
 }
 const wall=houseFocus(s);
 // Favor the open shoulder angle at the foot of the ladder so the
 // nearby oak stays in the shot without blocking the center of the wall.
 if(wall?.key==='right:wall'&&Math.abs(p.z-2.7)<1&&p.x<HOUSE.east+2.5)
  return {...wall,p:P(HOUSE.east,2.25,3.75)};
 return wall||{p:P(HOUSE.east,2.12,(HOUSE.front+HOUSE.back)*.5),key:'house'};
}

// The actor is a mix of illustrated torso and polygon legs. When the
// world view squeezes against a wall, use one shared body scale so the
// two representations cannot pull apart under a wide-angle close-up.
export function figureProject(c,root){
 const foot=project(c,root);
 const raw=p=>project(c,p);
 if(!foot||c.boomScale>=.71)return raw;
 const t=clamp((.71-c.boomScale)/.28,0,1);
 const ease=t*t*(3-2*t),k=clamp(foot.k,80,167);
 const level=normal(P(c.face.x,0,c.face.z));
 return p=>{
  const v=sub(p,root),q=raw(p);
  const close={x:foot.x+dot(v,c.right)*k,y:foot.y-(v.y+dot(v,level)*.19)*k,z:foot.z,k};
  if(!q||ease>.999)return close;
  return {x:q.x+(close.x-q.x)*ease,y:q.y+(close.y-q.y)*ease,z:q.z,k:q.k+(k-q.k)*ease};
 };
}
