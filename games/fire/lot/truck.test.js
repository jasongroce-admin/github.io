import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TRUCK,EN,point as P,trace,moveBody,nearTruck,createLot,stepLot} from './world.js';
import {camera} from './view.js';
test('the entire engine footprint, including the far corners, is a solid obstacle',()=>{
 for(const x of [TRUCK.min.x+.13,EN.x,TRUCK.max.x-.12]){
  let p=P(x,0,TRUCK.max.z+1.4);
  for(let i=0;i<30;i++)p=moveBody(p,0,-.12);
  assert.ok(p.z>=TRUCK.max.z+.36);
  assert.equal(nearTruck(p),false);assert.equal(p.y,0);
 }
 let p=P(TRUCK.max.x+1.3,0,EN.z);
 for(let n=0;n<30;n++)p=moveBody(p,-.12,0);
 assert.ok(p.x>=TRUCK.max.x+.36);
 assert.equal(nearTruck(p),false);
});
test('the engine stops a ray and a chase camera does not sit inside it',()=>{
 assert.equal(trace(P(EN.x,1,TRUCK.max.z+2),P(EN.x,1,TRUCK.min.z-2)).surface,'engine');
 const c=camera(P(EN.x,0,TRUCK.max.z+.4),0,-.12,'third');
 assert.ok(!nearTruck(c.eye)||c.eye.y>TRUCK.max.y);
});
test('refill remains reachable from the ground next to the apparatus',()=>{
 const s=createLot();s.p=P(EN.x,0,TRUCK.max.z+.4);s.t=34;s.water=20;
 for(let k=0;k<60;k++)stepLot(s,{});
 assert.ok(s.water>36);
 assert.equal(s.p.y,0);assert.equal(nearTruck(s.p),false);
});
test('when the truck intercepts a normal chase camera, the rerouted camera still frames the feet',async()=>{
 const {project}=await import('./view.js');
 for(const x of [TRUCK.min.x+.25,EN.x,TRUCK.max.x-.3]){
  const p=P(x,0,TRUCK.max.z+.38), c=camera(p,0,-.17,'third'), foot=project(c,p),head=project(c,P(x,1.83,p.z));
  assert.equal(c.adjusted,true);
  assert.ok(foot&&head&&foot.y>505&&foot.y<671&&head.y>100&&head.y<foot.y);
  assert.equal(trace(P(x,1.55,p.z),c.eye,false),null);
 }
});
test('a visually foreground engine cannot hide just the boots and leave the chest visible',async()=>{
 const {project}=await import('./view.js');
 for(const offset of [.40,.8,1.65,2.2])for(const yaw of [-.72,0,.41,1.17]){
  const p=P(EN.x,0,TRUCK.max.z+offset),c=camera(p,yaw,.26,'third');
  assert.equal(trace(P(p.x,.075,p.z),c.eye,false),null);
  assert.ok(project(c,p).y<651);
 }
});
