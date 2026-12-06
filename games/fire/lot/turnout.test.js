import {test} from 'node:test';
import assert from 'node:assert/strict';
import {turnoutPanels} from './turnout.js';
import {worldLegs,legState,THIGH,SHIN} from './legs.js';
import {createLot,stepLot,point as P,dot,dist} from './world.js';
const pad=(leg,yaw,eye)=>turnoutPanels(leg,yaw,eye,true).filter(x=>x.kind==='pad');
test('knee pad is visible from the front, foreshortened at the side, and absent from the rear',()=>{
 const p=P(0,0,0), s=legState(p), leg=worldLegs(p,0,s,0)[0];
 const face=pad(leg,0,P(0,1,4)),side=pad(leg,0,P(4,1,0)),rear=pad(leg,0,P(0,1,-4));
 assert.ok(face.length>=10);
 assert.ok(side.length<face.length);
 assert.equal(rear.length,0);
 assert.ok(face.every(f=>f.normal.z>.63));
 const turned=pad(worldLegs(p,Math.PI/2,s,0)[0],Math.PI/2,P(4,1,0));
 assert.ok(turned.every(f=>f.normal.x>.63)&&turned.length>=10);
});
test('left and right controls keep both knees forward while the boots step sideways',()=>{
 for(const direction of [-1,1]){
  const s=createLot();s.bodyYaw=0;s.p=P(-9,0,-8);s.feet=legState(s.p);
  let up=0;
  for(let i=0;i<100;i++){
   stepLot(s,{view:'third',move:P(direction,0,0),sideInput:1,cameraYaw:0,forwardInput:0},1/60);
   assert.ok(Math.abs(s.bodyYaw)<.01);
   const limbs=worldLegs(s.p,s.bodyYaw,s.feet,s.pace);
   if(i>20){
    const [l,r]=limbs;
    assert.ok(l.foot.x<r.foot.x);
    for(const b of limbs){
     assert.ok(Math.abs(dist(b.hip,b.knee)-THIGH)<1e-8);
     assert.ok(Math.abs(dist(b.knee,b.ankle)-SHIN)<1e-8);
     if(b.foot.y>.025)up++;
     assert.ok(pad(b,s.bodyYaw,P(b.knee.x,1,b.knee.z+3)).every(f=>dot(f.normal,P(0,0,1))>.58));
    }
   }
  }
  assert.ok(up>15);
  assert.ok(Math.abs(s.p.x+9)>1.5);
 }
});
test('a side step after backing up does not flip the torso or expose the rear of a pad',()=>{
 const s=createLot();s.bodyYaw=Math.PI;s.p=P(-9,0,-8);s.feet=legState(s.p);
 for(let i=0;i<42;i++){
  stepLot(s,{view:'third',move:P(1,0,0),sideInput:1,cameraYaw:0,forwardInput:0});
  assert.ok(Math.cos(s.bodyYaw)<-.99);
  for(const leg of worldLegs(s.p,s.bodyYaw,s.feet,s.pace)){
   assert.equal(pad(leg,s.bodyYaw,P(leg.knee.x,1,leg.knee.z+3)).length,0);
  }
 }
});
