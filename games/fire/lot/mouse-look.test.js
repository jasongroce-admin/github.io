import assert from 'node:assert/strict';
import {test} from 'node:test';
import {lookAngles,recoverBoom} from './mouse-look.js';
import {camera,project} from './view.js';
import {TRUCK,EN,point as P,trace} from './world.js';
test('drag and direct mouse move the camera in the same directions',()=>{
 for(const kind of ['mouse','drag']){
  const start={yaw:0,pitch:0},r=lookAngles(start,80,-40,1280,680,kind),l=lookAngles(start,-80,40,1280,680,kind);
  assert.ok(r.yaw>0&&r.pitch>0);assert.ok(l.yaw<0&&l.pitch<0);
  assert.deepEqual(lookAngles(start,0,0,1280,680,kind),start);
  const stop=lookAngles({yaw:3.13,pitch:.72},200,-175,1280,680,kind);
  assert.equal(stop.pitch,.73);assert.ok(stop.yaw>=-Math.PI&&stop.yaw<=Math.PI);
 }
});
test('blocked camera keeps the requested bearing, avoids the engine, and catches up without a snap',()=>{
 const p=P(EN.x,0,TRUCK.max.z+.38);let blocked=0;
 for(let ang=-1.8;ang<1.81;ang+=.04){
  const c=camera(p,ang,-.17,'third');
  if(c.adjusted)blocked++;
  assert.ok(Math.abs(Math.atan2(-c.right.z,c.right.x)-ang)<1e-8);
  assert.equal(trace(P(p.x,.075,p.z),c.eye,false),null);
  assert.ok(project(c,p)?.y<670);
 }
 assert.ok(blocked>10);
 assert.equal(recoverBoom(1,.27,.016),.27);
 assert.ok(recoverBoom(.27,1,.016)>.27&&recoverBoom(.27,1,.016)<.43);
});
test('the close actor uses one scale across boots, hips, and helmet',async()=>{
 const {figureProject}=await import('./view.js'),p=P(EN.x,0,TRUCK.max.z+.38);
 const c=camera(p,0,-.17,'third'),a=figureProject(c,p);
 const b=a(p),hips=a(P(p.x,1,p.z)),head=a(P(p.x,1.85,p.z));
 assert.equal(b.x,hips.x);assert.equal(hips.x,head.x);
 assert.ok(Math.abs((b.y-hips.y)*1.85-(b.y-head.y))<1e-5);
 assert.ok(b.y-head.y<325);
});

test('right-button precision reduces both axes without changing heading or direction on entry',()=>{
 const start={yaw:.82,pitch:.17};
 const usual=lookAngles(start,70,-55,1280,680,'mouse'),fine=lookAngles(start,70,-55,1280,680,'precision');
 assert.ok(start.yaw<fine.yaw&&fine.yaw<usual.yaw);
 assert.ok(start.pitch<fine.pitch&&fine.pitch<usual.pitch);
 const still=lookAngles(start,0,0,1280,680,'precision');
 assert.ok(Math.abs(still.yaw-start.yaw)<1e-10&&still.pitch===start.pitch);
});
