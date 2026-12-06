import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tearProfile} from './north-art.js';
import {makeRoomGame,viewedFacing,pikeWall,roomsStep} from './model.js';
test('wall tears taper at the edges and vary deterministically by impact point',()=>{
 const a=tearProfile(.2,1,7),b=tearProfile(.2,1,12),edge=tearProfile(.996,1,7);
 assert.notDeepEqual(a,b);
 assert.deepEqual(a,tearProfile(.2,1,7));
 assert.ok(edge.top<a.top*.1&&edge.bot<a.bot*.1);
 assert.equal(tearProfile(1,1,5),null);
});
test('an accepted hit retains its world impact if the aim moves mid-swing',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.48,z:12.29,yaw:0});
 const hit=viewedFacing(s,0,.08);
 assert.ok(pikeWall(s,hit));
 const newAim=viewedFacing(s,-.50,-.24);
 assert.notEqual(newAim.hit.x,hit.hit.x);
 for(let n=0;n<60;n++)roomsStep(s,{lateral:-.50,vertical:-.24});
 const [cut]=s.model.cutFaces.get(hit.plane.key);
 assert.equal(cut.x,hit.hit.x);
 assert.equal(cut.y,hit.y);
});
