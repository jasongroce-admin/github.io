import {test} from 'node:test';
import assert from 'node:assert/strict';
import {armLine,glovedContact} from './arm-sprite.js';
import {handPose,nozzleGripPose} from './tool-hands.js';
import {nozzlePose} from './room-water.js';
test('rig rotates the forearm onto the wrist without detaching the grip',()=>{
 const p=armLine({x:80,y:30},{x:80,y:10});
 assert.equal(p.angle,-Math.PI/2);assert.equal(p.length,20);
 const a=glovedContact({x:20,y:30},{x:40,y:30},48,true);
 assert.equal(a.angle,0);assert.equal(a.mirror,true);assert.ok(a.anchorX>.75&&a.anchorX<.90);
});
test('the nozzle valve hand follows the moving bail while the support hand stays on the barrel',()=>{
 const a=nozzlePose({x:420,y:280},1120,600);
 const shut=nozzleGripPose({...a,flow:0},1120,600),open=nozzleGripPose({...a,flow:1},1120,600);
 assert.deepEqual(shut.hands[0],open.hands[0]);
 const d=Math.hypot(shut.hands[1].x-open.hands[1].x,shut.hands[1].y-open.hands[1].y);
 assert.ok(d>10&&d<20);
});
test('Thermal uses a lower support grip and a separate handle grip without touching its screen',()=>{
 const a=handPose('thermal',{x:560,y:290},1120,600);
 assert.ok(a.hands[0].x<a.center.x&&a.hands[0].y-a.center.y>56);
 assert.ok(a.hands[1].x-a.center.x>68&&a.cuffs[1].x>a.hands[1].x);
});
