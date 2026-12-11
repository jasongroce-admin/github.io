import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ladderCamera} from './fire-view.js';
test('ladder locks first person and restores the previous view at both ends',()=>{
 for(const v of ['first','third']){
  let c=ladderCamera(v,null,'ground','transfer');assert.deepEqual(c,{view:'first',saved:v});
  c=ladderCamera(c.view,c.saved,'transfer','ladder');assert.deepEqual(c,{view:'first',saved:v});
  c=ladderCamera(c.view,c.saved,'ladder','transfer');assert.deepEqual(c,{view:'first',saved:v});
  assert.deepEqual(ladderCamera(c.view,c.saved,'transfer','roof'),{view:v,saved:null});
  assert.deepEqual(ladderCamera(c.view,c.saved,'ladder','ground'),{view:v,saved:null});
 }
});

import {createLadderLevel,stepLot,point as P} from './world.js';
import {LADDER} from './structure.js';
import {ladderExitFocus,frameTarget,camera,pick,MID,CY} from './view.js';

test('both ladder landings return third-person aim to the house, not the ladder or hidden heat',()=>{
 const s=createLadderLevel('hard','sage');
 const start={...s.p};
 const step=(move=P(0,0,0))=>stepLot(s,{move,forwardInput:move.x?1:0},1/60);
 function settle(access){
  for(let i=0;i<410&&s.structure.access!==access;i++)step();
  assert.equal(s.structure.access,access);
  const actor={...s.p},focus=ladderExitFocus(s);
  const {yaw,pitch}=frameTarget(actor,focus.p,'third',1);
  assert.equal(pick(camera(actor,yaw,pitch,'third',0,actor,1,1),MID,CY).surface,access==='roof'?'roof-east':'right');
  assert.ok(!s.zones.some(z=>z.p===focus.p));
  assert.deepEqual(s.p,actor);
 }
 s.p=P(LADDER.x+.64,0,LADDER.z);step(P(-1,0,0));
 settle('roof');
 step();step(P(1,0,0));settle('ground');
 assert.notDeepEqual(s.p,start);
});
