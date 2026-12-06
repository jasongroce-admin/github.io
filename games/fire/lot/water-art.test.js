import assert from 'node:assert/strict';
import {test} from 'node:test';
import {streamPath} from './water-art.js';
import {point as P, FRONT} from './world.js';
const pr=p=>({x:600+p.x*10,y:240+p.z*20,k:100});
const flight={start:P(0,1,-3),v:P(0,0,20),lift:1.96,t:.40};
test('no visual stream without emitted water and no instant full-range beam',()=>{
 assert.deepEqual(streamPath(flight,0,{pr}),[]);
 const points=streamPath(flight,.025,{pr});
 assert.ok(points.length>1);
 assert.ok(points.at(-1).y<210);
});
test('visual stream starts on the illustrated muzzle and stops at solid siding',()=>{
 const device={muzzle:{x:910,y:500},direction:{x:-.75,y:-.66}};
 const points=streamPath(flight,1,{pr,device,join:pr(P(0,1,-1)),joinTime:.1});
 assert.equal(points[0].x,device.muzzle.x);
 assert.equal(points[0].y,device.muzzle.y);
 assert.ok(Math.abs(points.at(-1).y-(240+FRONT*20))<1e-6);
 assert.ok(points.at(-1).u<.5);
});
