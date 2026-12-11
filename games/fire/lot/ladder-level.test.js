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
  assert.match(ladderObjective(s),/Walk to the ladder/);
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
 assert.equal(ladderShortObjective(s),'Walk to ladder');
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

test('one approach starts command and climbs all the way with no held input',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 s.p={x:LADDER.x+.92,y:0,z:LADDER.z+.86};
 const toward={move:P(-1,0,0),forwardInput:1};
 step(s,1,toward);assert.equal(s.safety.command,'unassigned');
 s.p={x:LADDER.x+.92,y:0,z:LADDER.z+.26};
 step(s,1,toward);assert.equal(s.safety.command,'waiting');
 step(s,400);
 assert.equal(d.access,'roof');assert.equal(d.autoTravel,0);assert.equal(d.ladderExitLock,false);
 step(s,100);assert.equal(d.access,'roof');
});

test('automatically descends after reapproach with no input and does not remount',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 d.access='roof';s.safety.command='assigned';d.climb=LADDER.topY;d.ladderExitLock=true;
 s.p={...LANDING,z:LANDING.z+.70};
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.access,'roof');assert.equal(d.ladderExitLock,false);
 s.p={...LANDING,z:LANDING.z+.17};
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.transfer.kind,'leave-roof');
 step(s,300);
 assert.equal(d.access,'ground');assert.equal(d.autoTravel,0);assert.equal(d.ladderExitLock,false);
 step(s,70);assert.equal(d.access,'ground');
});

test('a new approach after releasing movement at the top needs no walk away',()=>{
 const s=createLadderLevel('easy'),d=s.structure;
 d.access='roof';s.safety.command='assigned';d.climb=LADDER.topY;d.ladderExitLock=true;
 s.p={...LANDING};
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.access,'roof');
 step(s,1);assert.equal(d.ladderExitLock,false);
 step(s,1,{move:P(1,0,0),forwardInput:1});assert.equal(d.transfer.kind,'leave-roof');
});

test('pike visibly swings on reachable ordinary shingles without opening a hidden pocket',async()=>{
 const {operateStructure}=await import('./structure.js');
 const s=createLadderLevel('easy');s.structure.access='roof';s.structure.tool='pike';
 s.p={x:1.85,y:roofY(1.85),z:2.80};
 const off={surface:'roof-east',p:P(1.85,roofY(1.85),2.95)};
 assert.equal(operateStructure(s,off),true);
 assert.ok(s.structure.swing>0);
 assert.equal(s.structure.queued,null);
 assert.match(s.structure.feedback,/No pocket opened/);
 step(s,35);
 assert.ok(s.zones.every(z=>!z.exposed));
 assert.equal(operateStructure(s,{surface:'roof-east',p:P(1.85,roofY(1.85),5.55)}),false);
 assert.match(s.structure.feedback,/Move closer/);
 assert.ok(s.structure.swing>0);assert.equal(s.structure.queued,null);
});
