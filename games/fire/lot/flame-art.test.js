import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flameTongue,drawFlameBank} from './flame-art.js';

test('fire uses distinct curls anchored in a shared footprint',()=>{
 const poses=Array.from({length:11},(_,i)=>flameTongue(i,11,4.3,2.2,.28));
 assert.equal(new Set(poses.map(p=>p.height.toFixed(3))).size,11);
 for(const {offset,height,width,bend} of poses){
  assert.ok(Math.abs(offset)<.5);
  assert.ok(height>.18&&height<1.22);
  assert.ok(width>.08&&width<.28);
  assert.ok(Math.abs(bend)<.4);
 }
 assert.notDeepEqual(poses,Array.from({length:11},(_,i)=>flameTongue(i,11,4.7,2.2,.28)));
});
test('a cooled or hidden effect does not draw flames and reduced motion remains fixed',()=>{
 let count=0;const track=[];
 const g=new Proxy({},{
  get(_t,k){return k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='beginPath'?()=>count++:k==='moveTo'?(...p)=>track.push(p):()=>{};},
  set(){return true;}
 });
 drawFlameBank(g,{x:40,y:70,width:16,height:32,heat:0});
 assert.equal(count,0);
 drawFlameBank(g,{x:40,y:70,width:16,height:32,heat:.67,time:12,reduced:true});
 const poses=[...track];track.length=0;
 drawFlameBank(g,{x:40,y:70,width:16,height:32,heat:.67,time:28,reduced:true});
 assert.equal(poses.length,15);assert.deepEqual(track,poses);
});
