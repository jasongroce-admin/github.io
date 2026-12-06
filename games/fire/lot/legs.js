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
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const smoothed=(previous,target,dt,k)=>previous+(target-previous)*(1-Math.exp(-dt*k));
export function legState(p,yaw=-.90){
 const d=heading(yaw);
 return {boots:[footTarget(p,d,0,-.045),footTarget(p,d,1,.045)], dirs:[d,d],dir:d,
  swing:1,phase:0,walking:false,idle:0,begin:null,landing:null,base:0,replant:null,
  roll:[0,0], hips:P(0,0,0), sway:0, brake:false,groundStyle:false,pelvisTurn:0,
  landingLoad:0,supportBlend:0,turnLoad:0,push:0,bracedStyle:false};
}
export function walkFeet(r,p,dx,dz,jog,dt,yaw,braced=false,sideInput=0,strafe=false,backing=false,grounded=false){
 const travel=Math.hypot(dx,dz), speed=travel/Math.max(dt,.001), prev=r.dir;
 r.groundStyle=grounded;r.bracedStyle=braced||backing;r.landingLoad=smoothed(r.landingLoad,0,dt,13);
 const travelDir=travel>.001?P(dx/travel,0,dz/travel):prev;
 const facing=yaw===undefined?travelDir:heading(yaw);
 const travelDot=dot(prev,travelDir);
 const reverse=speed>.35&&travelDot<-.42;
 const corner=grounded&&r.walking&&!braced&&!backing&&speed>.33&&travelDot<.38;
 const moving=speed>.16;
 if(moving)r.idle=0;else r.idle+=dt;
 const rate=1-Math.exp(-dt*(braced?15:19));
 r.dir=moving?turn(prev,travelDir,reverse?1:corner?.73:rate):prev;
 const targetYaw=theta(facing),courseYaw=theta(r.dir);
 r.turnLoad=smoothed(r.turnLoad,grounded&&moving?clamp(angleDelta(targetYaw,courseYaw),-.92,.92):0,dt,11);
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
 const start=(index,placed=false)=>{
  r.swing=index;r.phase=0;r.begin=copy(r.boots[index]);r.fromDir=r.dirs[index];
  r.base=reach;r.brake=false;
  r.landing=place(add(p,mul(r.dir,lead*(placed?.67:1))),index);
 };
 if(moving&&(!r.walking||reverse||corner)){
  const nearest=(i)=>Math.hypot(r.boots[i].x-p.x,r.boots[i].z-p.z)+r.boots[i].y*4;
  const stopping=nearest(0)<=nearest(1)?0:1;
  const leadFoot=strafe&&sideInput>.92?(dot(travelDir,right)>0?1:0):r.swing;
  let next=reverse||corner||r.replant?1-stopping:leadFoot;
  if(grounded){
   const [l,rh]=r.boots.map(f=>f.y);
   // Continue the raised pivot foot into a stride; never leave the
   // other foot suspended in mid-air as a new input arrives.
   if(Math.max(l,rh)>.006)next=l>rh?0:1;
  }
  start(next,corner);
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
  const cadence=grounded?1.98+Math.min(1.70,speed*.59)+(jog?.27:0):0;
  const extensionLoad=easing(clamp((extension-.355)/.19,0,1));
  const catchUp=strafe?dt*12*clamp((extension-.37)/.16,0,1):grounded?dt*(cadence+3.1*extensionLoad):0;
  r.phase=Math.min(1,r.phase+(r.brake?dt/(grounded?.189:.155):Math.max(travel/r.base,dt*1.65,catchUp)));
  const t=r.phase;
  if(!r.brake&&t<.78){
   const turnStep=grounded?1-Math.min(.38,Math.abs(r.turnLoad)*.54):1;
   const expected=add(p,mul(travelDir,grounded?(Math.min(.49,speed*(1-t)/cadence)+lead)*turnStep:r.base*(1-t)+lead));
   const target=place(expected,i);
   r.landing=blend(r.landing,target,rate*(1-t*.62));
  }
  const liftT=clamp((t-.045)/.91,0,1);
  // Release the heel, float the ankle past the support, then set the
  // forward heel down. Short brace/back steps are intentionally flatter.
  const stepTime=grounded?Math.pow(liftT,1.18):liftT;
  const shape=Math.sin(Math.PI*stepTime)**1.65;
  const lift=r.brake?.028:(backing?.055:jog?.105:braced?.054:.075)*(1-.24*lateral);
  const boot=blend(r.begin,r.landing,swingEase(t));
  boot.y=r.begin.y*(1-easing(t))+shape*lift;
  r.dirs[i]=turn(r.fromDir,stepDir,easing(t));r.boots[i]=boot;
  r.roll[i]=r.brake?0:shape*(backing?.087-.16*liftT:grounded?.36*liftT-.132:.24*liftT-.102);
  if(t===1){
   r.roll[i]=0;boot.y=0;
   if(grounded)r.landingLoad=Math.max(r.landingLoad,r.brake?.75:clamp(speed/2.85,.14,1));
   if(r.brake){r.walking=false;r.phase=0;r.swing=1-i;r.idle=0;}
   else start(1-i);
  }
 }
 // A slight weight transfer, not separate left/right bouncing. Stabilize
 // hip position and height continuously as the planted foot takes the load.
 const support=r.boots[1-r.swing],side=P(facing.z,0,-facing.x);
 r.supportBlend=smoothed(r.supportBlend,r.walking?1:0,dt,13);
 const weightShift=clamp(dot(sub(support,p),side)*(grounded?.27:.22),grounded?-.034:-.028,grounded?.034:.028);
 const foreLoad=grounded&&r.walking?r.brake?-.025:.020*(1-2*r.phase):0;
 const shift=add(mul(side,weightShift*r.supportBlend),mul(facing,foreLoad));
 r.hips=blend(r.hips,shift,1-Math.exp(-dt*14));
 const strideYaw=grounded?clamp(r.turnLoad*.11+(r.swing===0?1:-1)*Math.sin(r.phase*Math.PI)*.041,-.11,.11):0;
 r.pelvisTurn=smoothed(r.pelvisTurn,strideYaw*r.supportBlend,dt,13);
 const push=grounded&&r.walking&&!braced&&!backing&&!strafe&&!r.brake?easing(clamp((r.phase-.54)/.45,0,1)):0;
 r.push=smoothed(r.push,push,dt,19);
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
// During late stance the toe remains at the exact old contact while the
// heel peels off; at the start of stance the heel stays planted and the
// toe lowers. Only the lifted end and ankle change, not the footprint.
function bootRoll(state,i){
 if(!state.groundStyle||!state.walking||state.brake||state.bracedStyle||i===state.swing)return state.roll[i];
 const ph=state.phase,heelContact=.217*(1-easing(clamp(ph/.39,0,1)));
 return heelContact-state.push*.29;
}
const ankleFor=(state,foot,i)=>{const roll=bootRoll(state,i);return add(foot,add(mul(state.dirs[i],-roll*.086),P(0,.113+Math.max(0,-roll)*.079,0)));};
export function pelvisPose(root,yaw,state){
 const f=heading(yaw+(state.pelvisTurn||0)),right=P(f.z,0,-f.x);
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
 const f=heading(yaw),hip=heading(yaw+(state.pelvisTurn||0)),right=P(hip.z,0,-hip.x),pelvis=pelvisPose(root,yaw,state);
 return state.boots.map((foot,i)=>{
  const dir=state.dirs[i],offset=i===0?-hipHalf:hipHalf,tilt=bootRoll(state,i);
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
  let i=errors[0]>errors[1]?0:1;
  if(state.idle<.060)return;
  if(errors[i]<.090){
   const yawError=state.dirs.map(dir=>Math.abs(angleDelta(theta(dir),yaw)));
   // A boot can already be close enough in position and still visibly
   // point the wrong way. Finish a true turn with a small planted pivot.
   if(!state.groundStyle||Math.max(...yawError)<.274)return;
   i=yawError[0]>yawError[1]?0:1;
  }
  state.replant={i,from:copy(state.boots[i]),to:defaultPose[i],fromDir:state.dirs[i],toDir:d,time:0};
 }
 const r=state.replant;
 if(state.groundStyle&&r.time<.56){
  r.to=blend(r.to,defaultPose[r.i],1-Math.exp(-dt*14));
  r.toDir=turn(r.toDir,d,1-Math.exp(-dt*15));
 }
 r.time=Math.min(1,r.time+dt/.214);
 const t=swingEase(r.time),boot=blend(r.from,r.to,t);
 boot.y=Math.sin(r.time*Math.PI)**1.6*.053;state.boots[r.i]=boot;
 state.dirs[r.i]=turn(r.fromDir,r.toDir,t);
 if(state.groundStyle){
  const right=P(d.z,0,-d.x),support=state.boots[1-r.i],weight=Math.sin(Math.PI*r.time)**.72;
  const shift=clamp(dot(sub(support,p),right)*.37,-.036,.036)*weight;
  state.hips=blend(state.hips,mul(right,shift),1-Math.exp(-dt*17));
  const pelvis=clamp(angleDelta(theta(state.dirs[1-r.i]),yaw)*.16,-.115,.115)*weight;
  state.pelvisTurn=smoothed(state.pelvisTurn,pelvis,dt,16);
 }
 if(r.time===1){boot.y=0;state.replant=null;}
}
export function segmentSpritePose(from,to,worldWidth){
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
 if(length<1)return null;
 return {x:from.x,y:from.y,length,angle:Math.atan2(dy,dx)-Math.PI/2,
  width:(from.k*.56+to.k*.44)*worldWidth};
}
