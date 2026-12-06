// All numbers are pacing and collision values for a fictional exercise.
// Command's approval is a scripted state, not a real-world clearance rule.
import {HOUSE,canMount,feedback,roofMove} from './structure.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,u)=>a+(b-a)*u;
export function makeSafety(){
 return {command:'unassigned',commandWait:0,crewETA:0,exposure:0,condition:100,injury:null,edge:null,fall:null,ems:null,reportAt:0,rehabDone:false};
}
const roofZones=s=>s.zones.filter(z=>z.surface==='roof-east');
export const isOnRoof=s=>s.structure?.access==='roof';
export function commandAction(s){
 const a=s.safety,d=s.structure;
 if(!a||d.access!=='ground'||a.injury||a.fall)return false;
 if(a.command==='unassigned'&&canMount(s)){
  a.command='waiting';a.commandWait=1.3;feedback(s,'Command is checking the roof assignment and confirming the suppression crew.');return true;
 }
 if(a.command==='fallback'||(a.command==='assigned'&&roofZones(s).every(z=>z.exposed||z.stable>1.15))){
  a.command='suppression';a.crewETA=3.7;feedback(s,'Roof team clear. The assigned crew is handling suppression.');return true;
 }
 return false;
}
export function checkMount(s){
 const a=s.safety,d=s.structure;
 if(!a||d.access!=='ground')return !a?.injury&&!a?.fall;
 if(a.injury||a.fall)return false;
 if(a.command!=='assigned'){feedback(s,'Roof access is not assigned. Check in with Command at the ladder.');return false;}
 return true;
}
export function mayday(s,reason='Emergency call requested'){
 const a=s.safety;if(!a||a.ems||!a.injury)return false;
 const p={...s.p},side=p.x>HOUSE.east?'east':p.z<=HOUSE.front?'front':'back';
 a.ems={from:s.t,at:s.t+3.8,arrived:false,reason,location:p,start:{x:p.x+(side==='east'?3.7:-3.6),y:0,z:p.z+(side==='front'?-1.9:1.8)}};
 feedback(s,reason+'. Mayday relayed to Command. Rescue and EMS are responding.');
 return true;
}
export function startFall(s,side){
 const a=s.safety;if(!a||a.fall||a.injury)return;
 const p=s.p,offset=side==='east'?{x:HOUSE.east+.86,z:p.z}:side==='front'?{x:p.x,z:HOUSE.front-.91}:{x:p.x,z:HOUSE.back+.81};
 a.fall={age:0,duration:.77,p:{...p},landing:{...offset,y:0}};
 a.edge=null;s.structure.swing=0;s.structure.queued=null;
 feedback(s,'Fall in progress.');
}
export function fallStep(s,dt){
 const a=s.safety;if(!a?.fall)return false;
 const f=a.fall;f.age=Math.min(f.age+dt,f.duration);
 const u=f.age/f.duration,side=Math.min(1,u/.48);
 s.p={x:lerp(f.p.x,f.landing.x,side),y:Math.max(0,f.p.y*(1-u*u)),z:lerp(f.p.z,f.landing.z,side)};
 if(u>=1){
  a.fall=null;a.condition=Math.max(14,a.condition-48);a.injury='fracture';s.structure.access='ground';
  mayday(s,'Fall from roof; suspected leg fracture');
 }
 return true;
}
export function guardedRoofMove(s,p,dx,dz,dt){
 const a=s.safety;if(!a)return roofMove(p,dx,dz,s.zones);
 // A short platform-edge warning lets the player stop. An unsafe
 // continued input beyond a real eave transitions to a fall.
 const side=p.x+dx>2.43&&dx>.001?'east':p.z+dz<.46&&dz<-.001?'front':p.z+dz>5.67&&dz>.001?'back':null;
 if(side){
  const time=(a.edge?.side===side?a.edge.time:0)+dt;
  if(!a.edge||a.edge.side!==side)feedback(s,'Roof edge. Stop and return to the ladder.');
  a.edge={side,time};
  if(time>.53){startFall(s,side);return {...p};}
 }else a.edge=null;
 return roofMove(p,dx,dz,s.zones);
}
export function safetyStep(s,dt,atEngine){
 const a=s.safety;if(!a)return;
 const d=s.structure,zs=roofZones(s);
 if(a.command==='waiting'){
  a.commandWait-=dt;
  if(a.commandWait<=0){
   a.command=zs.some(z=>z.breached)?'fallback':'assigned';
   feedback(s,a.command==='assigned'?'Command assigned the roof assessment. The suppression crew is ready.':'Command is keeping crews off this roof. Confirm the alternate crew assignment.');
  }
 }
 if(a.command==='assigned'&&d.access==='ground'&&zs.some(z=>!z.exposed&&z.breached)){
  a.command='fallback';feedback(s,'Roof assignment withdrawn. Check with Command from the ground.');
 }
 if(a.command==='suppression'){
  a.crewETA-=dt;
  if(a.crewETA<=0){
   a.command='complete';
   for(const z of zs){z.resolvedByCrew=true;z.heat=0;z.lit=false;z.wet=.65;z.stable=0;}
   feedback(s,'Assigned crew reports the roof fire controlled.');
  }
 }
 let heat=0;
 if(!a.fall){
  for(const z of s.zones)if(z.lit){
   const dist=Math.hypot(s.p.x-z.p.x,s.p.y+1.05-z.p.y,s.p.z-z.p.z);
   heat=Math.max(heat,Math.max(0,1-dist/(d.access==='roof'?1.76:1.41))*Math.max(0,(z.heat-39)/55));
  }
 }
 a.exposure=clamp(a.exposure+dt*(heat>.10?heat*1.55:-.83),0,5);
 if(a.exposure>1.55&&heat>.13){
  a.condition=Math.max(0,a.condition-dt*heat*15);
  if(a.condition<=45&&!a.injury){a.injury='burn';mayday(s,'Firefighter burn injury');}
  if(a.condition<=0){s.status='fatal';feedback(s,'Fatal simulated heat exposure. Review the decision to withdraw.');return;}
 }
 if(a.ems&&!a.ems.arrived&&s.t>=a.ems.at){
  a.ems.arrived=true;a.condition=Math.min(62,a.condition+10);
  s.status='evacuated';
  feedback(s,'Rescue and EMS reached the firefighter. The injured firefighter is out of the incident, not back on duty.');
 }
 if(atEngine&&!a.injury&&!a.fall&&a.exposure<.3&&!a.rehabDone&&a.condition<92){
  a.condition=Math.min(90,a.condition+dt*4);
  if(a.condition>=90){a.rehabDone=true;feedback(s,'Heat strain reduced in staging. Serious injuries still end the assignment.');}
 }
}
