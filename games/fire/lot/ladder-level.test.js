import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLadderLevel,createStructureCall,stepLot,point as P} from './world.js';
import {LADDER,LANDING,roofY,canMount,equipStructure} from './structure.js';
import {renderLot} from './render.js';
import {ladderCamera} from './fire-view.js';
import {LADDER_RUNS,ladderObjective,ladderDifficulty,ladderShortObjective} from './ladder-level.js';

const step=(s,n,input={})=>{for(let i=0;i<n;i++)stepLot(s,input);};
const hit=z=>({p:z.p,surface:z.surface});
for(const [level,preset] of Object.entries(LADDER_RUNS)){
 test('Level 2 '+level+': check in, climb, open every roof target, descend, and report',()=>{
  const s=createLadderLevel(level),d=s.structure,a=s.safety;
  assert.equal(d.level,2);assert.ok(canMount(s));assert.equal(s.zones.length,preset.count);
  assert.ok(s.zones.every(z=>z.surface==='roof-east'));
  assert.match(ladderObjective(s),/Check in/);
  step(s,1,{ladder:true});assert.equal(d.access,'ground');
  step(s,1,{command:true});step(s,84);assert.equal(a.command,'assigned');
  step(s,1,{ladder:true});step(s,50,{forwardInput:1});
  assert.equal(d.access,'ladder');assert.equal(ladderCamera('third',null,'ground',d.access).view,'first');
  assert.ok(s.p.y>.25&&s.p.y<LADDER.topY);
  step(s,222,{forwardInput:1});
  assert.equal(d.access,'roof');assert.equal(ladderCamera('first','third','ladder',d.access).view,'third');
  for(const z of s.zones){
   const x=z.p.x+.96;
   s.p=P(x,roofY(x),z.p.z);
   equipStructure(s,'thermal');step(s,1,{useTool:true,aim:hit(z)});assert.ok(z.scanned);
   equipStructure(s,'pike');step(s,1,{useTool:true,aim:hit(z)});step(s,61);
   assert.ok(z.opened>.70);
  }
  assert.match(ladderObjective(s),/descend/);
  step(s,1,{command:true});assert.equal(a.command,'assigned');
  s.p={...LANDING};step(s,1,{ladder:true});step(s,275,{forwardInput:-1});
  assert.equal(d.access,'ground');assert.equal(s.status,'active');
  assert.match(ladderObjective(s),/Report/);
  step(s,1,{command:true});step(s,390);
  assert.equal(a.command,'complete');assert.equal(s.status,'clear');
 });
}
test('the wider practice drill retains wall objectives and late ladder assignment has a distinct alternate route',()=>{
 assert.ok(createStructureCall('easy','sage',true).zones.some(z=>z.surface==='front'));
 const s=createLadderLevel('easy');s.zones[0].heat=104;s.zones[0].lit=s.zones[0].breached=true;
 step(s,1,{command:true});step(s,110);assert.equal(s.safety.command,'fallback');
 assert.match(ladderObjective(s),/alternate/);
 step(s,1,{ladder:true});assert.equal(s.structure.access,'ground');
 step(s,1,{command:true});step(s,390);
 assert.equal(s.status,'clear');assert.equal(s.zones[0].exposed,false);
 assert.equal(ladderDifficulty('unknown'),'easy');
});

test('the full lot renderer loads alongside the new first-person grip module',()=>{
 assert.equal(typeof renderLot,'function');
});

test('the phone HUD keeps the next roof action visible after cues fade',()=>{
 const s=createLadderLevel('easy'),d=s.structure,a=s.safety;
 assert.equal(ladderShortObjective(s),'Check in');
 step(s,1,{command:true});assert.equal(ladderShortObjective(s),'Await assignment');
 step(s,84);assert.equal(ladderShortObjective(s),'Mount ladder');
 step(s,1,{ladder:true});step(s,80,{forwardInput:1});assert.equal(ladderShortObjective(s),'Climb ladder');
 step(s,200,{forwardInput:1});assert.equal(ladderShortObjective(s),'1 pocket left');
 const z=s.zones[0],x=z.p.x+.96;s.p=P(x,roofY(x),z.p.z);
 equipStructure(s,'pike');step(s,1,{useTool:true,aim:hit(z)});step(s,61);
 assert.equal(ladderShortObjective(s),'Return to ladder');
 s.p={...LANDING};step(s,1,{ladder:true});step(s,275,{forwardInput:-1});
 assert.equal(ladderShortObjective(s),'Report to Command');
 assert.equal(a.command,'assigned');
});

test('assigned firefighter grabs only on a deliberate walk toward the ladder',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 s.p={x:LADDER.x+.92,y:0,z:LADDER.z+.2};
 const toward={move:P(-1,0,0),forwardInput:1};
 step(s,1,toward);assert.equal(d.access,'ground');
 step(s,1,{command:true});step(s,84);assert.equal(s.safety.command,'assigned');
 for(const z of [.56,-.56]){
  s.p={x:LADDER.x+.92,y:0,z:LADDER.z+z};
  step(s,1,toward);assert.equal(d.access,'ground');
 }
 s.p={x:LADDER.x+.93,y:0,z:LADDER.z+.2};
 step(s,1,{move:P(0,0,-1),forwardInput:1});assert.equal(d.access,'ground');
 step(s,1,toward);assert.equal(d.transfer.kind,'mount');
 step(s,70,toward);assert.equal(d.access,'ladder');assert.ok(d.climb>.4);
 const half=d.climb;step(s,18,{forwardInput:-1});assert.ok(d.climb<half);
});

test('walking toward the aligned roof entrance descends without bouncing upward',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 d.access='roof';s.safety.command='assigned';d.climb=LADDER.topY;
 s.p={...LANDING,z:LANDING.z+.40};
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.access,'roof');
 s.p={...LANDING,z:LANDING.z+.17};
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.transfer.kind,'leave-roof');
 step(s,70,{forwardInput:1});assert.equal(d.access,'ladder');
 assert.ok(d.climb<LADDER.topY-.30);
 step(s,1);const lower=d.climb;step(s,25,{forwardInput:1});assert.ok(d.climb>lower);
});
