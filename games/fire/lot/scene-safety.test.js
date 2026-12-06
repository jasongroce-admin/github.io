import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createStructureCall,stepLot,absorb,point as P} from './world.js';
import {LADDER,LANDING,roofY} from './structure.js';
import {mayday} from './scene-safety.js';
const step=(s,k,input={})=>{for(let i=0;i<k;i++)stepLot(s,input);};
const mk=()=>createStructureCall('easy','cottage',true);
const byLadder=s=>{s.p=P(LADDER.x+.3,0,LADDER.z);};
const roofHit=z=>({p:z.p,surface:z.surface});
test('assignment is required; reaching the roof stows nozzle and crew controls the fire after descent',()=>{
 const s=mk();byLadder(s);const r=s.zones[1];
 step(s,1,{ladder:true});assert.equal(s.structure.access,'ground');assert.equal(s.safety.command,'unassigned');
 step(s,1,{command:true});step(s,84);assert.equal(s.safety.command,'assigned');
 s.structure.tool='nozzle';step(s,1,{ladder:true});step(s,265,{forwardInput:1});
 assert.equal(s.structure.access,'roof');assert.equal(s.structure.tool,'thermal');
 s.structure.tool='nozzle';const water=s.water;
 step(s,110,{spray:true,aim:roofHit(r)});assert.equal(s.water,water);assert.equal(s.spraying,false);
 s.structure.tool='pike';step(s,1,{useTool:true,aim:roofHit(r)});step(s,64);
 assert.equal(r.exposed,true);assert.match(s.structure.feedback,/No roof hose/);
 step(s,1,{command:true});assert.equal(s.safety.command,'assigned');
 step(s,1,{ladder:true});step(s,279,{forwardInput:-1});assert.equal(s.structure.access,'ground');
 step(s,1,{command:true});step(s,250);assert.ok(r.resolvedByCrew&&r.heat===0&&!r.lit&&r.stable>.2);
});
test('a late roof is kept off limits; the alternate crew resolves it without an opening',()=>{
 const s=mk();byLadder(s);const r=s.zones[1];
 r.breached=r.lit=true;r.heat=99;
 step(s,1,{command:true});step(s,84);assert.equal(s.safety.command,'fallback');
 step(s,1,{ladder:true});assert.equal(s.structure.access,'ground');
 step(s,1,{command:true});step(s,240);
 assert.ok(r.resolvedByCrew&&!r.exposed);assert.equal(r.heat,0);
});
test('edge movement gives a warning; continued movement falls, calls EMS once, and ends the assignment',()=>{
 const s=mk();s.structure.access='roof';s.safety.command='assigned';s.p=P(2.42,roofY(2.42),LANDING.z);
 const movement={move:P(1,0,0),view:'third'};step(s,23,movement);
 assert.ok(s.safety.edge);assert.equal(s.safety.fall,null);
 step(s,30);assert.equal(s.safety.edge,null);
 step(s,121,movement);
 assert.equal(s.safety.injury,'fracture');assert.ok(s.safety.ems&&!s.safety.ems.arrived);
 const onFloor={...s.p};const startCondition=s.safety.condition;
 assert.equal(mayday(s),false);
 step(s,30,{move:P(1,0,0)});assert.deepEqual(s.p,onFloor);
 step(s,242);assert.equal(s.status,'evacuated');assert.ok(s.safety.ems.arrived);
 assert.ok(s.safety.condition>startCondition);assert.equal(s.safety.injury,'fracture');
});
test('a serious burn queues EMS and fatal sustained exposure never becomes a clear',()=>{
 const s=mk(),w=s.zones[0];
 s.p=P(w.p.x,0,w.p.z-.37);s.safety.exposure=4;s.safety.condition=45;
 w.heat=104;w.lit=w.breached=true;
 step(s,15);assert.equal(s.safety.injury,'burn');assert.ok(s.safety.ems);
 s.safety.condition=.25;step(s,20);assert.equal(s.status,'fatal');
});

test('ladder landings reset both boots under the hips at roof and ground height',()=>{
 const s=mk();byLadder(s);
 step(s,1,{command:true});step(s,84);step(s,1,{ladder:true});step(s,265,{forwardInput:1});
 const stance=()=>{
  const rx=Math.cos(s.bodyYaw),rz=-Math.sin(s.bodyYaw);
  return s.feet.boots.map((b,i)=>{
   assert.equal(b.y,0,'ground rig remains local to the standing surface');
   assert.ok(Math.hypot(b.x-s.p.x,b.z-s.p.z)<.18);
   const f=s.feet.dirs[i];assert.ok(f.x*Math.sin(s.bodyYaw)+f.z*Math.cos(s.bodyYaw)>.98);
   return (b.x-s.p.x)*rx+(b.z-s.p.z)*rz;
  });
 };
 assert.equal(s.structure.access,'roof');let [left,right]=stance();
 assert.ok(left<-.060&&right>.060);
 step(s,1,{ladder:true});step(s,249,{forwardInput:-1});
 assert.equal(s.structure.access,'ground');[left,right]=stance();
 assert.ok(left<-.060&&right>.060);
});
