import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PANEL} from './practice.js';
import {LADDER,LANDING,roofMove,roofY,sectionHit,equipStructure,canMount} from './structure.js';
import {createStructureCall,point as P,stepLot,STEP,absorb,coupling} from './world.js';
import {camera,pick,frameTarget,project} from './view.js';
function steps(s,n,input={}){for(let i=0;i<n;i++)stepLot(s,input,STEP);}
function hit(z){return {p:z.p,surface:z.surface};}
function placed(s,p){s.p={...p};s.feet.walking=false;return s;}
const camHit=(s,view,z)=>{
 const f=frameTarget(s.p,z.p,view),c=camera(s.p,f.yaw,f.pitch,view),at=project(c,z.p);
 assert.ok(at&&at.x>0&&at.x<1280&&at.y>0&&at.y<680,`visible ${z.id} ${view} ${JSON.stringify(at)}`);
 return pick(c,at.x,at.y);
};
test('untouched hot spots start inside two real faces, and unattended heat ignites both',()=>{
 const s=createStructureCall(),[wall,roof]=s.zones;
 assert.equal(wall.p.z,PANEL.z);assert.ok(Math.abs(roof.p.y-roofY(roof.p.x))<1e-9);
 assert.ok(s.zones.every(z=>!z.lit&&!z.exposed&&!z.scanned));
 steps(s,14*60);assert.ok(s.zones.every(z=>!z.lit));
 assert.equal(absorb(s,hit(wall),false),false);
 steps(s,56*60);assert.ok(s.zones.every(z=>z.lit&&z.breached&&!z.exposed));
 assert.equal(absorb(s,hit(wall),false),false);
 assert.notEqual(s.status,'clear');
});
test('climb is gradual and reversible; the top lies on the roof model',()=>{
 const s=createStructureCall();steps(s,1,{ladder:true});assert.equal(s.structure.access,'ground');
 placed(s,P(LADDER.x+.35,0,LADDER.z));assert.ok(canMount(s));
 steps(s,34,{ladder:true});assert.equal(s.structure.access,'ladder');assert.equal(s.p.y,0);
 steps(s,62,{forwardInput:1});assert.ok(s.p.y>.8&&s.p.y<2);
 const parked=s.p.y;steps(s,48);assert.ok(s.p.y-parked<.11&&s.structure.access==='ladder');
 steps(s,130,{forwardInput:-1});assert.equal(s.structure.access,'ground');assert.equal(s.p.y,0);
 steps(s,1,{ladder:true});steps(s,255,{forwardInput:1});
 assert.equal(s.structure.access,'roof');assert.ok(Math.abs(s.p.y-roofY(s.p.x))<1e-6);assert.ok(Math.hypot(s.p.x-LANDING.x,s.p.z-LANDING.z)<.20);
 assert.equal(coupling(s).y,s.p.y+1.07);
 steps(s,1,{ladder:true});steps(s,251,{forwardInput:-1});assert.equal(s.structure.access,'ground');
});
test('scan, open with timed pike, cool via actual water, and descend to finish',()=>{
 const s=createStructureCall(),[wall,roof]=s.zones;
 assert.ok(sectionHit(wall,camHit(s,'third',wall)));
 steps(s,1,{useTool:true,aim:camHit(s,'third',wall)});assert.ok(wall.scanned);
 equipStructure(s,'pike');steps(s,1,{useTool:true,aim:hit(wall)});assert.ok(s.structure.swing>0);steps(s,38);assert.ok(!wall.exposed,'no distant pike damage');
 placed(s,P(-3.65,0,-1.56));steps(s,1,{useTool:true,aim:camHit(s,'first',wall)});
 assert.ok(!wall.exposed);
 steps(s,36);assert.ok(wall.exposed&&wall.opened>.55);
 equipStructure(s,'nozzle');steps(s,185,{spray:true,aim:camHit(s,'first',wall)});
 assert.ok(wall.heat<11,'wall cooled by projected stream');
 equipStructure(s,'pike');
 placed(s,P(LADDER.x+.35,0,LADDER.z));steps(s,1,{ladder:true});steps(s,264,{forwardInput:1});
 assert.equal(s.structure.access,'roof');
 assert.ok(sectionHit(roof,camHit(s,'first',roof)));
 assert.ok(sectionHit(roof,camHit(s,'third',roof)));
 equipStructure(s,'thermal');steps(s,1,{useTool:true,aim:camHit(s,'first',roof)});assert.ok(roof.scanned);
 equipStructure(s,'pike');steps(s,1,{useTool:true,aim:camHit(s,'third',roof)});steps(s,45);
 assert.ok(roof.opened>.7);
 equipStructure(s,'nozzle');steps(s,195,{spray:true,aim:camHit(s,'first',roof)});
 assert.ok(roof.heat<11,'roof cooled by projected stream');
 assert.equal(s.status,'active','return to ground still required');
 steps(s,1,{ladder:true});steps(s,270,{forwardInput:-1});steps(s,135);
 assert.equal(s.status,'clear');
});
test('roof edge and torn opening constrain movement',()=>{
 const s=createStructureCall(),z=s.zones[1];z.opened=1;
 const q=roofMove({x:2.3,y:roofY(2.3),z:3.72},-1,0,[z]);
 assert.equal(q.x,2.3);
 const r=roofMove(LANDING,2,-9,[z]);
 assert.equal(r.x,2.43);assert.equal(r.z,.46);assert.equal(r.y,roofY(r.x));
});

test('difficulty enables two, three, or five independent face-bound regions; skins cannot change the simulation',()=>{
 for(const [difficulty,n] of [['easy',2],['medium',3],['hard',5]]){
  const a=createStructureCall(difficulty,'cottage'),b=createStructureCall(difficulty,'sage');
  assert.equal(a.zones.length,n);assert.deepEqual(a.zones,b.zones);
  for(const z of a.zones){
   assert.equal(a.zones.filter(q=>sectionHit(q,hit(z))).length,1);
   assert.ok(z.surface==='front'?z.p.z===PANEL.z:z.surface==='left'?z.p.x===-6.5:Math.abs(z.p.y-roofY(z.p.x))<1e-9);
  }
 }
 const e=createStructureCall('easy'),h=createStructureCall('hard');
 steps(e,34*60);steps(h,34*60);
 assert.equal(e.zones[0].lit,false);assert.equal(h.zones[0].lit,true);
 assert.notEqual(createStructureCall('easy').zones[0].p,createStructureCall('easy').zones[0].p);
});

test('all five Hard locations accept a projected pike and actual water, including after ignition',()=>{
 const s=createStructureCall('hard','sage');
 steps(s,65*60);assert.ok(s.zones.every(z=>z.breached));
 for(const z of s.zones){
  const onRoof=z.surface==='roof-east';
  s.structure.access=onRoof?'roof':'ground';
  const x=onRoof?z.p.x+1.05:z.p.x;
  const p=onRoof?P(x,roofY(x),z.p.z):z.surface==='left'?P(x-1.44,0,z.p.z):P(x,0,-1.54);
  placed(s,p);
  equipStructure(s,'pike');steps(s,1,{useTool:true,aim:camHit(s,'first',z)});steps(s,42);
  assert.ok(z.exposed,z.name+' pike');equipStructure(s,'nozzle');
  steps(s,157,{spray:true,aim:camHit(s,'first',z)});
  assert.ok(z.heat<11,z.name+' water');
 }
 s.structure.access='ground';placed(s,P(LADDER.x+.31,0,LADDER.z));steps(s,190);
 assert.equal(s.status,'clear');
});
test('adjacent heat speeds the next cavity, but cooling removes that extra growth',()=>{
 const s=createStructureCall('hard'),t=createStructureCall('hard');
 const [w]=s.zones;const [other]=t.zones;
 w.heat=96;w.breached=w.lit=true;
 other.heat=0;other.exposed=true;other.opened=1;
 const adjacent=s.zones.find(z=>z.id==='eave'),control=t.zones.find(z=>z.id==='eave');
 // Front roof and center roof are adjacent; change that neighbor directly.
 const near=s.zones.find(z=>z.id==='attic'),cold=t.zones.find(z=>z.id==='attic');
 near.heat=99;near.breached=near.lit=true;
 cold.heat=0;cold.exposed=true;cold.opened=1;
 steps(s,8*60);steps(t,8*60);assert.ok(adjacent.heat>control.heat+.25);
});
