import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nozzlePose,jetSamples,nozzleBarrelPoint,exteriorJetPose,drawRoomJet} from './room-water.js';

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

test('outside spray renders droplets without throwing and stopping the room loop',()=>{
 const pose=exteriorJetPose({x:70,y:140},{x:220,y:70});
 assert.equal(exteriorJetPose(pose.muzzle,pose.muzzle),null);
 assert.ok(Math.abs(Math.hypot(pose.axis.x,pose.axis.y)-1)<1e-10);
 const ellipses=[];
 const g=new Proxy({ellipse:(...a)=>ellipses.push(a),createLinearGradient:()=>({addColorStop(){}})},
  {get:(ctx,key)=>ctx[key]??(()=>{})});
 drawRoomJet(g,pose,{time:.5,fill:1,pressure:.7});
 assert.ok(ellipses.length>0&&ellipses.every(e=>e.every(Number.isFinite)));
});
