import {newFootRig,updateFootRig} from './animation.js';
import {WALK,WALL,legalWalk} from './motion.js';
export const W=1200,H=620,GROUND=524,G=250,STEP=1/60;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const hypot=Math.hypot;
const match=(x,y,z,r=1)=>((x-z.x)/(z.rx*r))**2+((y-z.y)/(z.ry*r))**2<=1;
const zone=(name,x,y,rx,ry,initial,delay=0)=>({name,x,y,rx,ry,initial,delay});
export const CALLS=[
 {name:'Porch Fire',area:'01 / RESIDENTIAL',goal:'Cool the cottage and escort the resident back to the engine.',scene:'cottage',resident:443,wind:-8,tanker:36,capacity:100,
  zones:[zone('Roof',240,315,39,36,56),zone('Porch',375,447,43,39,67),zone('Oak',559,387,53,53,43,9)]},
 {name:'Fire at the Workshop',area:'02 / OUTBUILDING',goal:'Stop the fire at the workshop before it spreads to the tree.',scene:'workshop',resident:null,wind:22,tanker:30,capacity:87,
  zones:[zone('Workshop roof',298,348,53,38,65),zone('Workshop door',341,449,48,47,69),zone('Oak',562,389,49,52,49,10),zone('Woodpile',483,483,34,25,42,16)]},
 {name:'Wind Through the Orchard',area:'03 / EXPOSURE',goal:'Use the wide spray to cool the exposure. Escort the resident back to the engine.',scene:'orchard',resident:375,wind:53,tanker:28,capacity:92,
  zones:[zone('West tree',233,363,50,56,74),zone('Center tree',418,378,58,61,62,7),zone('East tree',550,369,48,59,53,13),zone('Shed door',621,463,36,42,52,18)]}
];
export function create(index=0){
 const c=CALLS[index];if(!c)throw new RangeError('Call not built');
 return {index,c,t:0,water:c.capacity,truck:937,truckOdo:0,person:860,footRig:newFootRig(860,WALK),depth:WALK,vx:0,vz:0,heading:{x:-1,z:0},gait:0,mounted:true,facing:-1,mode:'jet',status:'active',score:0,tanker:'en route',
  resident:c.resident===null?null:{x:c.resident,z:WALK+15,status:'waiting',gait:0,facing:1},zones:c.zones.map(z=>({...z,heat:z.delay?5:z.initial,wet:0,pending:z.delay>0,lit:!z.delay,held:0,credited:false})),
  drops:[],contact:null,calm:0,shot:0,reserve:0,seed:123,pressing:false};
}
export function nozzle(s){return s.mounted?{x:s.truck-46,y:450}:{x:s.person+(s.facing>0?12:-12),y:GROUND-39};}
export function toggleMount(s,view='third'){
 if(s.status!=='active')return false;
 if(s.mounted){s.mounted=false;s.person=s.truck-48;s.depth=WALK;s.vx=s.vz=0;s.footRig=newFootRig(s.person,s.depth);return true;}
 if(!canMount(s,view))return false;
 s.mounted=true;s.vx=s.vz=0;return true;
}
export function canMount(s,view){return Math.hypot(s.person-(s.truck-48),view==='side'?0:s.depth-WALK)<=60;}
function rnd(s){s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296;}
export function solve(s,target,spatial=false){
 const p=nozzle(s); const mode=s.mode==='fan'?'fan':'jet';
 const range=mode==='fan'?340:s.mounted?655:575;
 const tx=clamp(target.x,18,W-18),ty=clamp(target.y,80,GROUND+9);
 const fromZ=s.mounted?WALK:s.depth;
 const d=hypot(tx-p.x,ty-p.y,spatial?(WALL-fromZ)*.56:0);
 if(d<2)return {p,x:p.x,y:p.y,vx:0,vy:0,t:0,fromZ,z:fromZ};
 const k=Math.min(1,range/d), x=p.x+(tx-p.x)*k,y=p.y+(ty-p.y)*k;
 const t=clamp(Math.min(range,d)/(mode==='fan'?430:555),.09,1.15);
 const wind=s.c.wind*(mode==='fan'?1:.39);
 return {p,x,y,t,fromZ,z:fromZ+(WALL-fromZ)*k,vx:(x-p.x-.5*wind*t*t)/t,vy:(y-p.y-.5*G*t*t)/t};
}
export function step(s,input={},dt=STEP){
 if(s.status!=='active')return;
 s.t+=dt;
 const direction=clamp(input.move??0,-1,1),prevX=s.person,prevZ=s.depth;
 if(s.mounted){
  const prev=s.truck;s.truck=clamp(s.truck+direction*202*dt,680,1090);s.truckOdo+=s.truck-prev;
 }
 else if(input.walk){
  const basis=input.walk, fast=input.view==='first'?148:183, response=1-Math.exp(-dt*11);
  const damping=(basis.x||basis.z)?response:1-Math.exp(-dt*17);
  const scale=Math.max(1,hypot(basis.x,basis.z));
  s.vx+=(basis.x/scale*fast-s.vx)*damping;s.vz+=(basis.z/scale*fast-s.vz)*damping;
  const next=legalWalk(s.person+s.vx*dt,s.depth+s.vz*dt,s.truck);
  const dx=next.x-s.person,dz=next.z-s.depth;
  s.person=next.x;s.depth=next.z;s.gait+=hypot(dx,dz)/10;
  if(hypot(dx,dz)>.35)s.heading={x:dx/hypot(dx,dz),z:dz/hypot(dx,dz)};
  if(Math.abs(dx)>.25)s.facing=dx>0?1:-1;
 }else {
  const next=legalWalk(s.person+direction*185*dt,s.depth,s.truck);
  s.gait+=Math.abs(next.x-s.person)/10;
  s.vx=direction*185;s.vz=0;s.person=next.x;
  if(direction){s.facing=direction>0?1:-1;s.heading={x:direction,z:0};}
 }
 if(!s.mounted)updateFootRig(s.footRig,s.person,s.depth,s.person-prevX,s.depth-prevZ,dt);
 if(!s.mounted&&input.spray&&input.aim){
  const dx=input.aim.x-s.person,dz=WALL-s.depth,n=hypot(dx,dz)||1;
  s.heading={x:dx/n,z:dz/n};s.facing=dx>=0?1:-1;
 }
 const n=nozzle(s), fan=s.mode==='fan';
 s.tanker=s.t>=s.c.tanker+3?'on scene':s.t>=s.c.tanker?'approaching':'en route';
 if(s.tanker==='on scene'&&s.truck>=874)s.water=clamp(s.water+16*dt,0,s.c.capacity);
 if(s.resident){
  const r=s.resident;
  if(r.status==='waiting'&&!s.mounted&&Math.hypot(s.person-r.x,input.view==='side'?0:(s.depth-r.z)*.86)<48){r.status='following';s.score+=30;}
  if(r.status==='following'){
   const goalX=s.mounted?s.truck-48:s.person,goalZ=s.mounted||input.view==='side'?WALK:s.depth;
   const dx=goalX-r.x,dz=goalZ-r.z,d=hypot(dx,dz);r.moving=d>24;
   if(d>24){const t=Math.min(d-23,151*dt)/d;r.x+=dx*t;r.z+=dz*t;r.gait+=d*t/9;if(Math.abs(dx)>3)r.facing=Math.sign(dx);}
   if(hypot(r.x-(s.truck-48),r.z-WALK)<62){r.status='safe';s.score+=70;}
  }
 }
 s.pressing=Boolean(input.spray&&input.aim&&s.water>.05);
 if(s.pressing){
  s.water=Math.max(0,s.water-(fan?6.7:5.25)*dt);
  s.shot+=dt*(fan?82:58);
  const spatial=input.view==='first'||input.view==='third';
  const shot=solve(s,input.aim,spatial);
  while(s.shot>=1){
   s.shot-=1;if(!shot.t||s.drops.length>=285)continue;
   const j=(rnd(s)-.5)*(fan?1.29:.16), cs=Math.cos(j),sn=Math.sin(j);
   s.drops.push({x:n.x,y:n.y,px:n.x,py:n.y,vx:shot.vx*cs-shot.vy*sn,vy:shot.vx*sn+shot.vy*cs,life:shot.t+.35,fan,spent:false,targetX:shot.x,targetY:shot.y,z:shot.fromZ,pz:shot.fromZ,vz:(shot.z-shot.fromZ)/shot.t,spatial});
  }
 }else s.shot=0;
 for(let i=s.drops.length-1;i>=0;i--){
  const d=s.drops[i];d.life-=dt;
  if(d.life<=0||d.y>GROUND+21||d.x< -60||d.x>W+60){s.drops.splice(i,1);continue;}
  d.px=d.x;d.py=d.y;d.pz=d.z;d.vx+=s.c.wind*(d.fan?1:.39)*dt;d.vy+=G*dt;
  d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
  if(d.spent||(d.spatial&&Math.abs(d.z-WALL)>(d.fan?39:31)))continue;
  // Sweep the segment, so fast particles do not phase through narrow targets.
  for(const z of s.zones){
   // Only the intended impact neighborhood absorbs a droplet. An invisible
   // volume farther up the flight path should not block the aimed shot.
   if(hypot(d.targetX-z.x,d.targetY-z.y)>Math.max(z.rx,z.ry)+(d.fan?90:41))continue;
   if(![0,.5,1].some(t=>match(d.px+(d.x-d.px)*t,d.py+(d.y-d.py)*t,z,d.fan?1.17:1)))continue;
   z.heat=Math.max(0,z.heat-(d.fan?1.28:2.26));z.wet=Math.min(1,z.wet+(d.fan?.104:.053));
   s.contact={x:d.x,y:d.y,t:s.t};d.spent=true;d.life=Math.min(d.life,.10);
   d.vx*=.19;d.vy*=.12;d.vz*=.14;break;
  }
 }
 const heat=s.zones.map(z=>z.heat);
 s.zones.forEach((z,i)=>{
  z.wet=Math.max(0,z.wet-dt*(z.lit?.068:.030));
  if(z.pending){
   if(s.t<z.delay)return;
   const exposure=s.zones.some((other,j)=>j!==i&&heat[j]>34&&(hypot(z.x-other.x,z.y-other.y)<370));
   if(!exposure){z.pending=false;z.heat=0;if(!z.credited){z.credited=true;s.score+=45;}return;}
   if(z.wet>.38){z.heat=Math.max(0,z.heat-dt*9);if(s.t>z.delay+5){z.pending=false;z.heat=0;if(!z.credited){z.credited=true;s.score+=45;}}return;}
   z.pending=false;z.heat=Math.max(19,z.initial*(1-z.wet));z.lit=true;
  }
  let share=0;
  s.zones.forEach((other,j)=>{if(j!==i&&heat[j]>35&&hypot(z.x-other.x,z.y-other.y)<180)share+=heat[j]*.013;});
  if(z.lit){
   z.heat=clamp(z.heat+dt*(2.0*(1-z.heat/113)-z.wet*14+share*(1-z.wet)),0,105);
   if(z.heat<13)z.lit=false;
  }else{
   z.heat=clamp(z.heat+dt*(share*(1-z.wet)-1.8-z.wet*6),0,105);
   if(z.heat>26&&z.wet<.32)z.lit=true;
  }
  if(z.heat<=11&&!z.lit){
   z.held+=dt;
   if(z.held>1.1&&!z.credited){z.credited=true;s.score+=60;}
  }else z.held=0;
 });
 const ready=s.zones.every(z=>!z.pending&&z.held>1.15);
 s.calm=ready?s.calm+dt:0;
 if(s.calm>1.05&&(!s.resident||s.resident.status==='safe'))s.status='clear';
}
export function hose(s){
 const n=nozzle(s), root={x:s.truck+36,y:GROUND-13};
 const span=n.x-root.x, sag=GROUND+8+Math.sin(s.t*2.4)*Math.min(2,Math.abs(span)*.012);
 return [root,{x:root.x+span*.10,y:GROUND+5},{x:root.x+span*.16,y:sag},{x:root.x+span*.36,y:sag},
 {x:root.x+span*.56,y:sag},{x:n.x-span*.13,y:sag+2},{x:n.x-Math.sign(span||-1)*7,y:n.y+15},n];
}
