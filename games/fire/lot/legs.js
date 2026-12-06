const P=(x,y,z)=>({x,y,z}), add=(a,b)=>P(a.x+b.x,a.y+b.y,a.z+b.z), sub=(a,b)=>P(a.x-b.x,a.y-b.y,a.z-b.z);
const mul=(a,f)=>P(a.x*f,a.y*f,a.z*f), dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const norm=a=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a));
const plane=a=>P(a.x,0,a.z);
const blend=(a,b,t)=>add(a,mul(sub(b,a),t));
const copy=a=>P(a.x,a.y,a.z);
const easing=t=>t*t*(3-2*t);
function footTarget(root,dir,index,lead=0){
 const lateral=index===0?-.128:.128;
 return P(root.x+dir.x*lead+dir.z*lateral,0,root.z+dir.z*lead-dir.x*lateral);
}
export function legState(p){
 const d=P(-.78,0,.62);
 return {boots:[footTarget(p,d,0,-.06),footTarget(p,d,1,.07)],dir:d,swing:1,phase:0,walking:false,idle:0,begin:null,landing:null,base:0,replant:null};
}
export function walkFeet(r,p,dx,dz,jog,dt){
 const travel=Math.hypot(dx,dz);
 if(travel<.0027){
  r.idle+=dt;
  if(r.walking&&r.idle>.072){
   const boot=r.boots[r.swing];boot.y=Math.max(0,boot.y-dt*3.4);
   if(!boot.y){r.walking=false;r.phase=0;r.swing=1-r.swing;}
  }
  return;
 }
 r.idle=0;r.replant=null;
 const direction=P(dx/travel,0,dz/travel),reverse=dot(r.dir,direction)<-.38;
 r.dir=reverse?direction:norm(blend(r.dir,direction,.47));
 function next(index){
  r.swing=index;r.begin=copy(r.boots[index]);r.base=jog?.70:.55;
  r.landing=footTarget(p,r.dir,index,r.base+.157);
 }
 if(!r.walking||reverse){
  r.walking=true;r.phase=0;
  const nearest=(a)=>Math.hypot(a.x-p.x,a.z-p.z)+a.y*.85;
  next(reverse?(nearest(r.boots[0])<nearest(r.boots[1])?1:0):r.swing);
 }
 r.phase+=travel/r.base;
 if(r.phase>=1){
  r.boots[r.swing]=copy(r.landing);r.phase%=1;next(1-r.swing);
 }
 if(r.phase<.58){
  const desired=footTarget(p,r.dir,r.swing,r.base*(1-r.phase)+.155);
  r.landing=blend(r.landing,desired,.18);
 }
 const t=clamp(r.phase,0,1),step=blend(r.begin,r.landing,easing(t));
 step.y=Math.sin(t*Math.PI)*(jog?.172:.112);r.boots[r.swing]=step;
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
export function worldLegs(root,yaw,state,pace){
 const f=P(Math.sin(yaw),0,Math.cos(yaw)), right=P(f.z,0,-f.x);
 return state.boots.map((foot,i)=>{
  const off=i===0?-.102:.102,hip=add(root,add(mul(right,off),P(0,.943+Math.sin(state.phase*Math.PI)*.018*pace,0)));
  const ankle=add(foot,P(0,.121,0));
  // Knees follow the forward leg plane. Only the toe can splay slightly;
  // a side-facing pose must not steer either knee outward.
  const turn=norm(add(f,mul(right,i===0?-.035:.035)));
  const knee=jointLeg(hip,ankle,f,.451,.436);
  const toe=add(foot,mul(turn,.18)),heel=add(foot,mul(f,-.115));
  return {hip,knee,ankle,foot,toe,heel};
 });
}

export function setStandingFeet(state,p,yaw,speed,dt){
 if(speed>.105||state.walking){state.replant=null;return;}
 const d=P(Math.sin(yaw),0,Math.cos(yaw));
 const defaultPose=state.boots.map((b,i)=>footTarget(p,d,i,i===0?-.052:.052));
 if(!state.replant){
  const errors=state.boots.map((b,i)=>Math.hypot(defaultPose[i].x-b.x,defaultPose[i].z-b.z));
  const i=errors[0]>errors[1]?0:1;
  if(state.idle<.13||errors[i]<.21)return;
  state.replant={i,from:copy(state.boots[i]),to:defaultPose[i],time:0};
 }
 const r=state.replant;r.time=Math.min(1,r.time+dt/.245);
 const boot=blend(r.from,r.to,easing(r.time));
 boot.y=Math.sin(r.time*Math.PI)*.074;state.boots[r.i]=boot;
 if(r.time===1){boot.y=0;state.replant=null;}
}
export function segmentSpritePose(from,to,worldWidth){
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
 if(length<1)return null;
 return {x:from.x,y:from.y,length,angle:Math.atan2(dy,dx)-Math.PI/2,
  width:(from.k*.56+to.k*.44)*worldWidth};
}
