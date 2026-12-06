import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nozzlePose,jetSamples,nozzleBarrelPoint} from './room-water.js';

test('a first-person nozzle faces the actual aim anywhere on screen, even under recoil',()=>{
 for(const aim of [{x:44,y:111},{x:561,y:266},{x:1029,y:236},{x:1082,y:580}]){
  const p=nozzlePose(aim,1120,600,{sway:2,flow:1});
  assert.deepEqual(nozzleBarrelPoint(p,1),p.muzzle);
  const m={x:aim.x-p.muzzle.x,y:aim.y-p.muzzle.y};
  assert.ok(Math.abs(m.x*p.axis.y-m.y*p.axis.x)<1e-8);
  assert.ok(m.x*p.axis.x+m.y*p.axis.y>0);
 }
});
test('the stronger jet starts at the lip, grows in flight, and hits the same aim point',()=>{
 const p=nozzlePose({x:388,y:261},1120,600);
 assert.deepEqual(jetSamples(p,{fill:0}),[]);
 const short=jetSamples(p,{fill:.42,time:.9});
 const full=jetSamples(p,{fill:1,time:2.6});
 assert.ok(Math.abs(short.at(-1).u-.42)<1e-8);
 const first=full[0],last=full.at(-1);
 assert.equal(first.x,p.muzzle.x);assert.equal(first.y,p.muzzle.y);
 assert.ok(Math.hypot(last.x-p.target.x,last.y-p.target.y)<1e-8);
 assert.ok(last.spread>first.spread+12&&first.spread>7);
});
