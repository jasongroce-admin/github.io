import test from 'node:test';
import assert from 'node:assert/strict';
import {roomLook} from './room-look.js';

test('drag moves the room camera horizontally and vertically without lock',()=>{
 const down=roomLook(0,0,110,80,1100,660,600);
 const up=roomLook(0,0,-110,-80,1100,660,600);
 assert.ok(down.yaw>.2&&down.pitchOffset<0);
 assert.ok(up.yaw<-.2&&up.pitchOffset>0);
 assert.ok(Math.abs(down.pitchOffset+up.pitchOffset)<.001);
});
test('embedded and larger views track equivalent view-relative drags and pitch is bounded',()=>{
 const small=roomLook(0,0,55,40,550,330,600);
 const large=roomLook(0,0,110,80,1100,660,600);
 assert.ok(Math.abs(small.yaw-large.yaw)<.001);
 assert.ok(Math.abs(small.pitchOffset-large.pitchOffset)<.001);
 let pose={yaw:0,pitchOffset:0};
 for(let i=0;i<25;i++)pose=roomLook(pose.yaw,pose.pitchOffset,900,800,550,330,600);
 assert.equal(pose.pitchOffset,-306);
 assert.ok(pose.yaw>=-Math.PI&&pose.yaw<=Math.PI);
});
