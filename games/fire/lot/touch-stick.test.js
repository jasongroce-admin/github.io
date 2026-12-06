import assert from 'node:assert/strict';
import {test} from 'node:test';
import {attachTouchStick,isTouchSwipe,stickVector} from './touch-stick.js';

test('touch joystick goes neutral near the center and has predictable bounded axes',()=>{
 const at=(x,y)=>stickVector(x,y,50,50,35);
 assert.ok(at(53,52).x===0&&at(53,52).z===0);
 assert.deepEqual(at(50,15),{x:0,z:1,dx:0,dy:-35});
 assert.equal(at(50,150).z,-1);
 const q=at(600,-500);assert.ok(Math.abs(Math.hypot(q.x,q.z)-1)<1e-9);
 assert.equal(isTouchSwipe({x:40,y:30},42,31),false);
 assert.equal(isTouchSwipe({x:40,y:30},50,34),true);
});
test('move pointer capture stays independent of the tool finger and releases safely',()=>{
 class Pad extends EventTarget{
  captured=null;thumb={style:{}};classList=new Set();
  querySelector(){return this.thumb;}
  getBoundingClientRect(){return {left:0,top:0,width:100,height:100};}
  setPointerCapture(id){this.captured=id;}
  hasPointerCapture(id){return this.captured===id;}
  releasePointerCapture(){this.captured=null;}
 }
 const g=globalThis,priorW=g.window,priorD=g.document;
 g.window=new EventTarget();g.document=new EventTarget();
 const el=new Pad();el.classList.remove=el.classList.delete.bind(el.classList);
 const send=(type,id,x=50,y=10)=>el.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{button:0,pointerId:id,clientX:x,clientY:y}));
 try{
  const pad=attachTouchStick(el);
  send('pointerdown',21);assert.equal(pad.z,1);
  send('pointermove',22,90,50);send('pointerup',22);assert.equal(pad.z,1);
  send('pointermove',21,50,96);assert.equal(pad.z,-1);
  send('pointercancel',21);assert.equal(pad.z,0);assert.equal(el.captured,null);
  send('pointerdown',33,92,50);assert.equal(pad.x,1);
  g.window.dispatchEvent(new Event('blur'));assert.equal(pad.x,0);assert.equal(el.captured,null);
 }finally{g.window=priorW;g.document=priorD;}
});

test('phone gameplay buffer follows real display ratio, without stretching the image',async()=>{
 const {roomFrameWidth}=await import('./touch-stick.js');
 assert.equal(roomFrameWidth(714,262),1635);
 assert.equal(roomFrameWidth(390,780),300);
 assert.equal(roomFrameWidth(0,0),1120);
});
