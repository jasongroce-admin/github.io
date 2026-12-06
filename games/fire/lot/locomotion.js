// Only view/input and foot/hip motion helpers. Fire and rescue share one world.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const angleOf=(x,z)=>Math.atan2(x,z);
export function faceToward(now,target,amount){
 return wrap(now+clamp(wrap(target-now),-amount,amount));
}
export function buildMomentum(value,input,velocity,braced,dt){
 const n=Math.hypot(input.x,input.z);
 if(braced||n<.12)return Math.max(0,value-dt*(braced?3.5:2.7));
 const speed=Math.hypot(velocity.x,velocity.z);
 const heading=speed>.28?(input.x*velocity.x+input.z*velocity.z)/(n*speed):1;
 // A fresh step, hard turn, or reverse must earn the running cadence.
 if(heading<.22)return Math.max(0,value-dt*4.2);
 const start=Math.abs(n)>.62?1:.62;
 return Math.min(start,value+dt*(heading<.68?.51:1.33));
}
export function velocityStep(v,input,view,spray,jog,dt,sideInput=0,momentum=.55){
 const stride=Math.hypot(input.x,input.z),unit=Math.max(1,stride);
 const m=clamp(momentum,0,1),ramp=m*m*(3-2*m);
 const base=spray?(view==='first'?1.42:1.38):
  jog?(1.92+ramp*(view==='first'?1.58:1.82)):
  (1.36+ramp*(view==='first'?1.17:1.29));
 const speed=base*(1-sideInput*(spray?.15:.21));
 const tx=input.x/unit*speed,tz=input.z/unit*speed;
 const dot=(tx*v.x+tz*v.z),opposite=dot<-.08;
 const speed0=Math.hypot(v.x,v.z),targetSpeed=Math.hypot(tx,tz);
 const heading=targetSpeed*speed0>.07?dot/(targetSpeed*speed0):1;
 // Keep release more responsive than acceleration; faster turn braking is
 // intentional so a quick pivot does not carry the player past a corner.
 const alpha=1-Math.exp(-dt*(!stride?20:opposite?21:spray?16:11.5));
 let x0=v.x,z0=v.z;
 // Redirecting burns the old sideways momentum before a new stride.
 // Keep the component along the requested direction; never steal the
 // first-frame response to the new direction or lengthen the stop.
 if(!spray&&!opposite&&heading<.72&&targetSpeed>.16){
  const ux=tx/targetSpeed,uz=tz/targetSpeed,along=x0*ux+z0*uz;
  const brake=1-Math.exp(-dt*8*(.72-heading));
  x0-=(x0-ux*along)*brake;z0-=(z0-uz*along)*brake;
 }
 const x=x0+(tx-x0)*alpha,z=z0+(tz-z0)*alpha;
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
