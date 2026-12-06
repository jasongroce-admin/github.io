import {test} from 'node:test';
import assert from 'node:assert/strict';
import {carryBounds,hoseCurve,curvePoint} from './carry.js';
const art={naturalWidth:200,naturalHeight:400};
const spec={feet:.43,tip:[.90,.35],inlet:[.67,.49],neck:[.83,.45]};
test('mirrored and upright poses put the hose inlet on the same pixels as the garment',()=>{
 const foot={x:500,y:430},top={x:500,y:230};
 const a=carryBounds(foot,top,art,spec,1),b=carryBounds(foot,top,art,spec,-1);
 assert.equal(a.x+a.w*spec.feet,foot.x);
 assert.equal(b.x+b.w*(1-spec.feet),foot.x);
 assert.ok(Math.abs(a.inlet.x+b.inlet.x-2*foot.x)<1e-9);
 assert.equal(a.inlet.y,b.inlet.y);
});
test('the last hose point is the actual coupling and follows its tangent',()=>{
 const from={x:70,y:106},inlet={x:120,y:65},neck={x:125,y:52};
 const c=hoseCurve(from,inlet,neck);
 assert.deepEqual(curvePoint(c,0),from);assert.deepEqual(curvePoint(c,1),inlet);
 const p=curvePoint(c,.999),a={x:inlet.x-p.x,y:inlet.y-p.y},b={x:neck.x-inlet.x,y:neck.y-inlet.y};
 assert.ok(a.x*b.x+a.y*b.y>0);
 assert.ok(Math.abs(a.x*b.y-a.y*b.x)<.004);
});
