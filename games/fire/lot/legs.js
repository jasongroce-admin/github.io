const P=(x,y,z)=>({x,y,z}), add=(a,b)=>P(a.x+b.x,a.y+b.y,a.z+b.z), sub=(a,b)=>P(a.x-b.x,a.y-b.y,a.z-b.z);
const mul=(a,f)=>P(a.x*f,a.y*f,a.z*f), dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const norm=a=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a));
const blend=(a,b,t)=>add(a,mul(sub(b,a),t));
const copy=a=>P(a.x,a.y,a.z);
const easing=t=>t*t*(3-2*t);
export const THIGH=.464, SHIN=.449;
const hipHalf=.076, width=.080;
function footTarget(root,dir,index,lead=0,track=width){
 const lateral=index===0?-track:track;
 return P(root.x+dir.x*lead+dir.z*lateral,0,root.z+dir.z*lead-dir.x*lateral);
}
const heading=yaw=>P(Math.sin(yaw),0,Math.cos(yaw));
const theta=v=>Math.atan2(v.x,v.z), turn=(a,b,t)=>heading(theta(a)+Math.atan2(Math.sin(theta(b)-theta(a)),Math.cos(theta(b)-theta(a)))*t);
const swingEase=t=>t*t*t*(10+t*(-15+6*t));
export function legState(p,yaw=-.90){
 const d=heading(yaw);
 return {boots:[footTarget(p,d,0,-.045),footTarget(p,d,1,.045)], dirs:[d,d],dir:d,
  swing:1,phase:0,walking:false,idle:0,begin:null,landing:null,base:0,replant:null,
  roll:[0,0], hips:P(0,0,0), sway:0, brake:false};
}
export function walkFeet(r,p,dx,dz,jog,dt,yaw,braced=false,sideInput=0,strafe=false,backing=false,grounded=false){
 const travel=Math.hypot(dx,dz), speed=travel/dt, prev=r.dir;
 const travelDir=travel>.001?P(dx/travel,0,dz/travel):prev;
 const facing=yaw===undefined?travelDir:heading(yaw);
 const reverse=speed>.35&&dot(prev,travelDir)<-.42;
 const moving=speed>.16;
 if(moving)r.idle=0;else r.idle+=dt;
 const rate=1-Math.exp(-dt*(braced?15:19));
 r.dir=moving?turn(prev,travelDir,reverse?1:rate):prev;
 const turnCut=clamp((1-dot(facing,r.dir))*.63,0,1);
 const lateral=Math.max(sideInput,turnCut);
 const reach=(grounded?clamp((jog?.52:.44)+speed*.15,.44,jog?.92:.85):clamp((jog?.48:.40)+speed*.123,.40,jog?.84:.75))*(1-lateral*.235);
 const track=width-lateral*.012, lead=reach*((grounded?.33:.47)-lateral*.085);
 const stepDir=braced||strafe||backing?facing:turn(facing,r.dir,.24);
 const right=P(facing.z,0,-facing.x);
 const place=(root,index)=>{
  let target=footTarget(root,stepDir,index,0,track);
  const sign=index===0?-1:1,inward=.065-dot(sub(target,root),right)*sign;
  if(inward>0)target=add(target,mul(right,inward*sign));
  if(!strafe||sideInput<.92)return target;
  const strideSide=index===0?-1:1, planted=r.boots[1-index];
  const excess=.087-dot(sub(target,planted),right)*strideSide;
  return excess>0?add(target,mul(right,excess*strideSide)):target;
 };
 const start=(index)=>{
  r.swing=index;r.phase=0;r.begin=copy(r.boots[index]);r.fromDir=r.dirs[index];
  r.base=reach;r.brake=false;
  r.landing=place(add(p,mul(r.dir,lead)),index);
 };
 if(moving&&(!r.walking||reverse)){
  const nearest=(i)=>Math.hypot(r.boots[i].x-p.x,r.boots[i].z-p.z)+r.boots[i].y*4;
  const stopping=nearest(0)<=nearest(1)?0:1;
  const leadFoot=strafe&&sideInput>.92?(dot(travelDir,right)>0?1:0):r.swing;
  start(reverse||r.replant?1-stopping:leadFoot);
  r.replant=null;r.walking=true;
 }
 if(r.walking){
  const i=r.swing;
  if(!moving&&!r.brake){
   r.brake=true;r.phase=Math.min(.92,r.phase);
   r.fromDir=r.dirs[i];r.begin=copy(r.boots[i]);r.landing=footTarget(p,facing,i,i===0?-.045:.045);
   r.phase=0;
  }
  if(moving&&r.brake)start(i);
  const anchor=r.boots[1-i],extension=Math.hypot(p.x-anchor.x,p.z-anchor.z);
  const cadence=grounded?1.88+Math.min(2.58,speed*.68)+(jog?.21:0):0;
  const catchUp=strafe?dt*12*clamp((extension-.37)/.16,0,1):grounded?dt*(cadence+3.7*clamp((extension-.376)/.154,0,1)):0;
  r.phase=Math.min(1,r.phase+(r.brake?dt/(grounded?.175:.155):Math.max(travel/r.base,dt*1.65,catchUp)));
  const t=r.phase;
  if(!r.brake&&t<.78){
   const expected=add(p,mul(travelDir,grounded?Math.min(.49,speed*(1-t)/cadence)+lead:r.base*(1-t)+lead));
   const target=place(expected,i);
   r.landing=blend(r.landing,target,rate*(1-t*.62));
  }
  const liftT=clamp((t-.045)/.91,0,1);
  const shape=Math.sin(Math.PI*liftT)**1.65;
  const lift=r.brake?.028:(backing?.055:jog?.105:braced?.054:.075)*(1-.24*lateral);
  const boot=blend(r.begin,r.landing,swingEase(t));
  boot.y=r.begin.y*(1-easing(t))+shape*lift;
  r.dirs[i]=turn(r.fromDir,stepDir,easing(t));r.boots[i]=boot;
  r.roll[i]=r.brake?0:shape*(backing?.087-.16*liftT:grounded?.36*liftT-.132:.24*liftT-.102);
  if(t===1){
   r.roll[i]=0;boot.y=0;
   if(r.brake){r.walking=false;r.phase=0;r.swing=1-i;r.idle=0;}
   else start(1-i);
  }
 }
 // A slight weight transfer, not separate left/right bouncing. Stabilize
 // hip position and height continuously as the planted foot takes the load.
 const support=r.boots[1-r.swing],side=P(facing.z,0,-facing.x);
 const weightShift=clamp(dot(sub(support,p),side)*.22,-.028,.028);
 const shift=r.walking?mul(side,weightShift):P(0,0,0);
 r.hips=blend(r.hips,shift,1-Math.exp(-dt*14));
 const extent=Math.max(...r.boots.map((foot,i)=>{
  if(foot.y>.028)return 0;
  const origin=add(p,add(r.hips,mul(side,i===0?-hipHalf:hipHalf)));
  return Math.hypot(origin.x-foot.x,origin.z-foot.z);
 }));
 const vertical=Math.sqrt(Math.max(.72**2,.91**2-extent**2))+.109;
 const down=r.walking?clamp(vertical-1.012,-.064,.004):0;
 r.sway+=(down-r.sway)*(1-Math.exp(-dt*21));
}
// At an abrupt control change the character cannot move its body past a
// locked boot before it has put the other boot down. Trim only motion away
// from that boot; going toward the boot remains immediately responsive.
export function supportMotion(state,root,dx,dz,grounded=false){
 if(!state.walking)return {x:dx,z:dz};
 const boot=state.boots[1-state.swing];
 const x=root.x-boot.x,z=root.z-boot.z,away=Math.hypot(x,z);
 const projected=Math.hypot(x+dx,z+dz);
 const safe=grounded?.48:.49;
 if(projected<=safe||projected<=away)return {x:dx,z:dz};
 const gain=1-clamp((projected-safe)/(grounded?.16:.09),0,1)*(grounded?.64:.73);
 const ux=x/(away||1),uz=z/(away||1),out=Math.max(0,dx*ux+dz*uz)*(1-gain);
 return {x:dx-ux*out,z:dz-uz*out};
}
export function jointLeg(hip,ankle,pole,a=.485,b=.460){
 const span=sub(ankle,hip),d=Math.max(.0001,Math.hypot(span.x,span.y,span.z)),axis=norm(span);
 let across=sub(pole,mul(axis,dot(pole,axis)));
 if(Math.hypot(across.x,across.y,across.z)<.01)across=P(axis.z,0,-axis.x);
 across=norm(across);
 // Lengths are fixed in the normal envelope. At a hard corner, stay joined
 // rather than letting the boot leave its exact floor contact.
 const x=clamp((a*a-b*b+d*d)/(2*d),0,d);
 const height=Math.sqrt(Math.max(0,a*a-x*x));
 return add(hip,add(mul(axis,x),mul(across,height)));
}
const ankleFor=(state,foot,i)=>add(foot,add(mul(state.dirs[i],-state.roll[i]*.098),P(0,.113,0)));
export function pelvisPose(root,yaw,state){
 const f=heading(yaw),right=P(f.z,0,-f.x);
 const center=add(root,state.hips);
 let height=1.012+state.sway;
 // For a corner or diagonal, solve one reachable hip height from both
 // ankles before drawing anything; feet stay where they planted. Leave a
 // little flex even at full extension. The coat uses this same height.
 const span=THIGH+SHIN-.008;
 for(let i=0;i<2;i++){
  const ankle=ankleFor(state,state.boots[i],i);
  const line=add(center,mul(right,i===0?-hipHalf:hipHalf));
  const horizontal2=(ankle.x-line.x)**2+(ankle.z-line.z)**2;
  height=Math.min(height,ankle.y-root.y+Math.sqrt(Math.max(0,span*span-horizontal2)));
 }
 return add(center,P(0,height,0));
}
export function worldLegs(root,yaw,state,pace){
 const f=heading(yaw),right=P(f.z,0,-f.x),pelvis=pelvisPose(root,yaw,state);
 return state.boots.map((foot,i)=>{
  const dir=state.dirs[i],offset=i===0?-hipHalf:hipHalf,tilt=state.roll[i];
  const hip=add(pelvis,mul(right,offset)),ankle=ankleFor(state,foot,i);
  const knee=jointLeg(hip,ankle,turn(f,dir,pace*.18),THIGH,SHIN);
  const toe=add(foot,add(mul(dir,.174),P(0,Math.max(0,tilt*.12),0)));
  const heel=add(foot,add(mul(dir,-.104),P(0,Math.max(0,-tilt*.084),0)));
  return {hip,knee,ankle,foot,toe,heel};
 });
}
export function setStandingFeet(state,p,yaw,speed,dt){
 if(speed>.16||state.walking)return;
 const d=heading(yaw);
 const defaultPose=state.boots.map((_,i)=>footTarget(p,d,i,i===0?-.045:.045));
 if(!state.replant){
  const right=P(d.z,0,-d.x);
  const errors=state.boots.map((b,i)=>Math.hypot(defaultPose[i].x-b.x,defaultPose[i].z-b.z)
   +(1-dot(state.dirs[i],d))*.195+Math.max(0,.025-dot(sub(b,p),right)*(i===0?-1:1))*.8);
  const i=errors[0]>errors[1]?0:1;
  if(state.idle<.060||errors[i]<.090)return;
  state.replant={i,from:copy(state.boots[i]),to:defaultPose[i],fromDir:state.dirs[i],toDir:d,time:0};
 }
 const r=state.replant;r.time=Math.min(1,r.time+dt/.214);
 const t=swingEase(r.time),boot=blend(r.from,r.to,t);
 boot.y=Math.sin(r.time*Math.PI)**1.6*.053;state.boots[r.i]=boot;
 state.dirs[r.i]=turn(r.fromDir,r.toDir,t);
 if(r.time===1){boot.y=0;state.replant=null;}
}
export function segmentSpritePose(from,to,worldWidth){
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
 if(length<1)return null;
 return {x:from.x,y:from.y,length,angle:Math.atan2(dy,dx)-Math.PI/2,
  width:(from.k*.56+to.k*.44)*worldWidth};
}
