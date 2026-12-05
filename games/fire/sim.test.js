import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CALLS,G,STEP,create,step,nozzle,solve,toggleMount,hose} from './sim.js';
const r=secs=>Math.ceil(60*secs);
test('the guide uses the same arc as a spray in wind, and both modes have honest different reach',()=>{
 const s=create(2),t={x:320,y:300},jet=solve(s,t);
 assert.ok(Math.abs(jet.p.x+jet.vx*jet.t+.5*s.c.wind*.39*jet.t**2-jet.x)<1e-8);
 assert.ok(Math.abs(jet.p.y+jet.vy*jet.t+.5*G*jet.t**2-jet.y)<1e-8);
 s.mode='fan';const fan=solve(s,t);
 assert.ok(Math.hypot(fan.x-fan.p.x,fan.y-fan.p.y)<Math.hypot(jet.x-jet.p.x,jet.y-jet.p.y));
});
test('walking, remounting and the hose use the same nozzle endpoints',()=>{
 const s=create();assert.equal(toggleMount(s),true);
 for(let i=0;i<600;i++)step(s,{move:-1});
 assert.equal(s.truck-s.person,654);assert.equal(toggleMount(s),false);
 assert.deepEqual(hose(s).at(-1),nozzle(s));
 for(let i=0;i<179;i++)step(s,{move:1});
 assert.equal(toggleMount(s),true);assert.deepEqual(hose(s).at(-1),nozzle(s));
});
test('cold, wet nearby surfaces can avoid ignition and sustained spray consumes water',()=>{
 const s=create(),target={x:559,y:387};
 for(let i=0;i<r(3);i++)step(s,{aim:target,spray:true});
 assert.ok(s.water<90);
 assert.ok(s.zones.at(-1).wet>.25);
});
test('refill is timed and happens only when the engine is in position',()=>{
 const s=create();s.water=6;s.truck=820;
 for(let i=0;i<r(s.c.tanker+4);i++)step(s);
 assert.equal(s.tanker,'on scene');assert.equal(s.water,6);
 s.truck=937;
 for(let i=0;i<r(2);i++)step(s);
 assert.ok(s.water>30&&s.water<s.c.capacity);
});
for(const [index,call] of CALLS.entries())test(call.name+' can be cleared with coarse aim, escort and finite water',()=>{
 const s=create(index);toggleMount(s);
 let next=0,aim=null,prev='',refill=false;
 for(let k=0;k<60*148&&s.status==='active';k++){
  let move=0,spray=false;
  if(s.water<15||(refill&&s.water<s.c.capacity-3)){refill=true;if(s.person<861)move=1;}
  else if(s.resident?.status==='waiting'&&s.person>s.resident.x+17)move=-1;
  else if(s.resident?.status==='following'&&s.person<s.truck-56)move=1;
  else {
   const a=s.zones.filter(z=>!z.pending&&z.heat>10&&z.lit).at(-1);
   if(a){
    if(s.person>a.x+350)move=-1;
    if(a.name!==prev||s.t>next){prev=a.name;next=s.t+.53;aim={x:a.x+Math.sin(k*.25)*12,y:a.y+Math.cos(k*.2)*9};}
    spray=move===0;
   }
  }
  step(s,{move,aim,spray},STEP);
 }
 assert.equal(s.status,'clear');assert.ok(s.water>=0);assert.ok(s.score>100);
 if(s.resident)assert.equal(s.resident.status,'safe');
});
