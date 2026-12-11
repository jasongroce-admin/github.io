import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeRoomGame,viewedFacing,pikeWall,roomsStep,pikeHint,blocked} from './model.js';
const run=(s,n,input={})=>{for(let i=0;i<n*60;i++)roomsStep(s,input);};
test('the front-walk scenario can cut siding without being on the north wall',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.53,z:12.33,yaw:0});
 const hit=viewedFacing(s,0,.03);
 assert.equal(hit.plane.key,'z:11:1');assert.equal(hit.north,false);
 assert.ok(pikeWall(s,hit));run(s,.94);
 const [c]=s.model.cutFaces.get(hit.plane.key);
 assert.equal(c.x,hit.hit.x);assert.equal(c.y,hit.y);assert.ok(c.opening>.96);
 assert.match(s.feedback,/No fire/);
 assert.ok(blocked(s.model,6.5,10.5));
 s.tool='nozzle';run(s,.2,{spray:true,lateral:0,vertical:.03});assert.match(s.feedback,/empty pocket/);
});
test('interior partitions keep their two faces independent',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.45,z:8.15,yaw:0});
 const p=viewedFacing(s);
 assert.equal(p.face,'inside');assert.ok(pikeWall(s,p));run(s,.95);
 assert.equal(s.model.cutFaces.get(p.plane.key).length,1);
 Object.assign(s,{x:6.45,z:4.85,yaw:Math.PI});
 const other=viewedFacing(s);
 assert.equal(other.face,'inside');assert.notEqual(other.plane.key,p.plane.key);
 assert.equal(s.model.cutFaces.has(other.plane.key),false);
});
test('starting out of reach is explained, and moving away cancels a pending cut',()=>{
 const s=makeRoomGame('cottage','furniture','approach');
 Object.assign(s,{x:6.53,z:14.37,yaw:0});
 assert.equal(pikeHint(s),'Move closer');assert.equal(pikeWall(s),false);
 s.z=12.3;
 assert.ok(pikeWall(s));s.z=13.8;run(s,.8);
 assert.match(s.feedback,/missed/);assert.equal(s.model.cutFaces.size,0);
});

test('a pike click can animate a miss without cutting or queuing a second swing',async()=>{
 const {swingRoomPike}=await import('./model.js');
 const s=makeRoomGame('cottage','house');s.tool='pike';
 assert.deepEqual(swingRoomPike(s,null),{contact:false});
 assert.ok(s.swing>0);assert.equal(s.cut,null);
 assert.equal(swingRoomPike(s,null),null);
 run(s,.55);assert.equal(s.swing,0);assert.equal(s.model.cutFaces.size,0);
});
