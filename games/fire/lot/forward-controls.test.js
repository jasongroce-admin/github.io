import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,stepLot,point as P} from './world.js';
import {legState} from './legs.js';
import {LADDER} from './structure.js';

function ticks(s,n,input={}){for(let i=0;i<n;i++)stepLot(s,input);}
const input=(yaw,axis,view='third')=>({view,cameraYaw:yaw,forwardInput:axis,move:P(Math.sin(yaw)*axis,0,Math.cos(yaw)*axis)});
for(const view of ['third','first'])test(view+': forward pivots before stepping; reverse backpedals without spinning',()=>{
 const s=createStructureCall('easy','cottage',true);
 const yaw=.71;
 s.p=P(-9,0,-8);s.bodyYaw=s.aimYaw=yaw+Math.PI;s.feet=legState(s.p,s.bodyYaw);
 let travelling=0;
 for(let i=0;i<80;i++){
  stepLot(s,input(yaw,1,view));
  if(s.walkingSpeed>.25){travelling++;assert.ok(Math.cos(s.bodyYaw-yaw)>.20);}
 }
 assert.ok(travelling>32);
 const forward=(s.p.x+9)*Math.sin(yaw)+(s.p.z+8)*Math.cos(yaw);
 assert.ok(forward>1.7);
 ticks(s,26);
 const p={...s.p};
 ticks(s,68,input(yaw,-1,view));
 const backward=(s.p.x-p.x)*Math.sin(yaw)+(s.p.z-p.z)*Math.cos(yaw);
 assert.ok(backward<-.8);assert.ok(Math.cos(s.bodyYaw-yaw)>.95);
 assert.ok(s.feet.dirs.every(d=>d.x*Math.sin(yaw)+d.z*Math.cos(yaw)>.88));
});
test('holding S after ladder descent cannot move the firefighter until released',()=>{
 const s=createStructureCall('easy','cottage',true);
 s.p=P(LADDER.x+.29,0,LADDER.z);
 ticks(s,1,{command:true});ticks(s,86);ticks(s,1,{ladder:true});ticks(s,270,input(.24,1));
 assert.equal(s.structure.access,'roof');
 ticks(s,1,{ladder:true});ticks(s,296,input(.24,-1));
 assert.equal(s.structure.access,'ground');assert.ok(s.structure.waitStep);
 const p={...s.p};
 ticks(s,60,input(.24,-1));assert.deepEqual(s.p,p);assert.equal(s.walkingSpeed,0);
 ticks(s,1);ticks(s,60,input(.24,-1));assert.ok(s.p.z<p.z-.7);
});

test('A and D face the actual direction of travel without changing the camera basis',()=>{
 for(const view of ['first','third']){
  const s=createStructureCall('easy','cottage',true),yaw=.24;
  s.p=P(-9,0,-8);s.bodyYaw=s.aimYaw=yaw;s.feet=legState(s.p,yaw);
  const right=P(Math.cos(yaw),0,-Math.sin(yaw));
  for(const side of [1,-1]){
   ticks(s,22);
   const start={...s.p};
   const key={view,cameraYaw:yaw,forwardInput:0,sideInput:1,move:P(right.x*side,0,right.z*side)};
   ticks(s,73,key);
   const travel=((s.p.x-start.x)*right.x+(s.p.z-start.z)*right.z)*side;
   assert.ok(travel>1.4);
   const body=side*(Math.sin(s.bodyYaw)*right.x+Math.cos(s.bodyYaw)*right.z);
   assert.ok(body>.97);
   assert.ok(s.feet.dirs.every(d=>side*(d.x*right.x+d.z*right.z)>.81));
  }
 }
});
