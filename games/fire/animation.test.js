import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newFootRig,updateFootRig,wheelAngle} from './animation.js';
import {create,step} from './sim.js';
test('the standing boot stays planted as the hips move, and the other boot lifts',()=>{
 const r=newFootRig(800,-60),planted={...r.feet[0]};
 for(let i=1;i<=8;i++)updateFootRig(r,800-i*2,-60,-2,0,1/60);
 assert.deepEqual(r.feet[0],planted);
 assert.ok(r.feet[1].y>2&&r.feet[1].x<800);
 for(let i=9;i<=20;i++)updateFootRig(r,800-i*2,-60,-2,0,1/60);
 assert.equal(r.swing,0);assert.equal(r.feet[1].y,0);
 const support={...r.feet[1]};
 for(let i=21;i<=25;i++)updateFootRig(r,800-i*2,-60,-2,0,1/60);
 assert.deepEqual(r.feet[1],support);
});
test('stopping settles lifted boots without advancing the next step',()=>{
 const r=newFootRig(800,-60);
 for(let i=1;i<=8;i++)updateFootRig(r,800-i*2,-60,-2,0,1/60);
 for(let i=0;i<45;i++)updateFootRig(r,784,-60,0,0,1/60);
 assert.equal(r.moving,false);assert.ok(r.feet.every(f=>f.y===0));
});
test('wheels stop with the engine and reverse with the same per-distance rate',()=>{
 const s=create();
 for(let i=0;i<12;i++)step(s,{move:1});const along=s.truckOdo;assert.ok(along>30);
 for(let i=0;i<30;i++)step(s,{move:0});assert.equal(s.truckOdo,along);
 for(let i=0;i<12;i++)step(s,{move:-1});assert.ok(Math.abs(s.truckOdo)<1e-7);
 assert.equal(wheelAngle(24,12,1),2);assert.equal(wheelAngle(24,12,-1),-2);
});
