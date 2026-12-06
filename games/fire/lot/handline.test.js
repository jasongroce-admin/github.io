import {test} from 'node:test';
import assert from 'node:assert/strict';
import {linePose,visualDrop} from './handline.js';
test('the nozzle axis points toward the early stream on either side of the screen',()=>{
 for(const p of [{x:240,y:180},{x:643,y:223},{x:1110,y:282},{x:1268,y:390}]){
  const v=linePose(p,1280,680,.617);
  const mx=v.muzzle.x-v.x,my=v.muzzle.y-v.y,direction=v.direction;
  assert.ok(Math.abs(mx*direction.y-my*direction.x)<1e-8);
  assert.ok(mx*direction.x+my*direction.y>0);
  assert.ok(Math.hypot(mx,my)<Math.hypot(p.x-v.x,p.y-v.y));
  assert.ok(Math.abs((p.x-v.x)*direction.y-(p.y-v.y)*direction.x)<1e-8);
 }
});
test('first-person particles begin exactly at the muzzle and join their real trajectory without a gap',()=>{
 const v=linePose({x:326,y:275},1280,680,.617),join={x:326,y:275},t=.16;
 assert.deepEqual(visualDrop(v,join,null,0,t),v.muzzle);
 const first=visualDrop(v,join,null,.00001,t),m=v.muzzle;
 assert.ok(Math.abs((first.x-m.x)*v.direction.y-(first.y-m.y)*v.direction.x)<.0002);
 const near=visualDrop(v,join,null,t-1e-8,t);
 assert.ok(Math.hypot(near.x-join.x,near.y-join.y)<.001);
 assert.deepEqual(visualDrop(v,join,join,t,t),join);
 assert.equal(visualDrop(v,null,null,0,t),null);
});
