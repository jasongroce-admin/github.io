// Only view/input and foot/hip motion helpers. Fire and rescue share one world.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const angleOf=(x,z)=>Math.atan2(x,z);
export function faceToward(now,target,amount){
 return wrap(now+clamp(wrap(target-now),-amount,amount));
}
export function velocityStep(v,input,view,spray,jog,dt,sideInput=0){
 const stride=Math.hypot(input.x,input.z),unit=Math.max(1,stride);
 const base=spray?(view==='first'?1.42:1.38):jog?(view==='first'?3.30:3.52):(view==='first'?1.77:1.86);
 const speed=base*(1-sideInput*(spray?.15:.21));
 const tx=input.x/unit*speed,tz=input.z/unit*speed;
 const dot=(tx*v.x+tz*v.z),opposite=dot<-.08;
 // Keep release more responsive than acceleration; faster turn braking is
 // intentional so a quick pivot does not carry the player past a corner.
 const alpha=1-Math.exp(-dt*(!stride?20:opposite?21:spray?16:11.5));
 const x=v.x+(tx-v.x)*alpha,z=v.z+(tz-v.z)*alpha;
 return (!stride&&Math.hypot(x,z)<.075)?{x:0,z:0}:{x,z};
}
export function settleWeight(value,speed,dt){
 const target=clamp(speed/1.17,0,1),a=1-Math.exp(-dt*(target>value?15:20));
 return value+(target-value)*a;
}
export function pitchForView(pitch,view){
 return clamp(pitch+(view==='first'?.135:-.135),-.72,.69);
}
export function chasePose(last,target,dt,mode,reduced){
 if(!last||reduced)return {...target};
 const gain=1-Math.exp(-Math.min(dt,.08)*(mode==='first'?22:12));
 return {x:last.x+(target.x-last.x)*gain,y:target.y,z:last.z+(target.z-last.z)*gain};
}
