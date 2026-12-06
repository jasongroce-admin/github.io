import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStructureCall,stepLot,point as P} from './world.js';
import {legState} from './legs.js';

test('outdoor responder leans into a jog and settles back to a planted stop',()=>{
 const s=createStructureCall();s.p=P(-10,0,-5);s.feet=legState(s.p,0);
 const input={view:'third',cameraYaw:0,forwardInput:1,move:P(0,0,1),jog:true};
 let planted=0;
 for(let i=0;i<120;i++){
  const boot=s.feet.boots[1-s.feet.swing],swing=s.feet.swing,walking=s.feet.walking;
  stepLot(s,input);
  if(i>20&&walking&&s.feet.swing===swing){assert.deepEqual(s.feet.boots[1-swing],boot);planted++;}
 }
 assert.ok(s.jogging&&s.motion.lean>.075&&s.motion.jog>.65);
 assert.ok(planted>65);
 for(let i=0;i<75;i++)stepLot(s);
 assert.equal(s.walkingSpeed,0);
 assert.ok(!s.feet.walking&&s.feet.boots.every(b=>b.y<.001));
 assert.ok(Math.abs(s.motion.lean)<.002&&s.motion.jog<.002&&Math.abs(s.motion.roll)<.002);
});
test('backpedal does not build a jogging pose or flip the shoulders',()=>{
 const s=createStructureCall();s.p=P(-10,0,-6);s.feet=legState(s.p,0);
 for(let i=0;i<74;i++)stepLot(s,{view:'third',cameraYaw:0,forwardInput:-1,move:P(0,0,-1),jog:true});
 assert.ok(s.p.z<-7&&Math.abs(s.bodyYaw)<.05);
 assert.equal(s.motion.jog,0);assert.ok(s.motion.lean<0);
});
