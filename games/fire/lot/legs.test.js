import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jointLeg,legState,walkFeet,worldLegs} from './legs.js';
const P=(x,y,z)=>({x,y,z});
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('the visible knee connects a fixed thigh and shin to the grounded ankle',()=>{
 const hip=P(0,.88,0),ankle=P(.18,.12,.33),knee=jointLeg(hip,ankle,P(0,0,1));
 assert.ok(Math.abs(d(hip,knee)-.485)<1e-9);
 assert.ok(Math.abs(d(knee,ankle)-.46)<1e-9);
 assert.ok(knee.z>0);
});
test('the supporting boot does not move while the other boot lifts and then plants',()=>{
 const start=P(0,0,0),rig=legState(start),stance={...rig.boots[0]};
 for(let i=1;i<=8;i++)walkFeet(rig,P(i*.04,0,0),.04,0,false,1/60);
 assert.deepEqual(rig.boots[0],stance);
 assert.ok(rig.boots[1].y>.08);
 for(let i=9;i<=20;i++)walkFeet(rig,P(i*.04,0,0),.04,0,false,1/60);
 assert.equal(rig.swing,0);assert.equal(rig.boots[1].y,0);
 const locked={...rig.boots[1]},out=worldLegs(P(.8,0,0),Math.PI/2,rig,.8);
 assert.deepEqual(out[1].foot,locked);assert.equal(out[1].heel.y,0);assert.equal(out[1].toe.y,0);
 assert.ok(out[1].ankle.y>0&&out[1].hip.y>out[1].ankle.y);
});
