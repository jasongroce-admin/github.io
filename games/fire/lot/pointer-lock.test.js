import test from 'node:test';
import assert from 'node:assert/strict';
import {attachMouseLock,wantsMouseLock} from './pointer-lock.js';

function harness(){
 const doc=new EventTarget(),button={},canvas={ownerDocument:doc};
 const changes=[];
 let active=true,requests=0,errors=0,forceFailure=false;
 canvas.requestPointerLock=()=>{requests++;if(forceFailure)return Promise.reject(new Error('blocked'));};
 doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.dispatchEvent(new Event('pointerlockchange'));};
 const mouse=attachMouseLock(canvas,button,{active:()=>active,change:yes=>changes.push(yes),fail:()=>errors++});
 const grant=()=>{doc.pointerLockElement=canvas;doc.dispatchEvent(new Event('pointerlockchange'));};
 const escape=()=>{const event=new Event('keydown');Object.defineProperty(event,'key',{value:'Escape'});doc.dispatchEvent(event);};
 return {doc,mouse,button,changes,grant,escape,disable:()=>active=false,deny:()=>forceFailure=true,
  get requests(){return requests;},get errors(){return errors;}};
}
test('desktop starts request capture but touchscreen and touch preview do not',()=>{
 assert.equal(wantsMouseLock({pointerType:'mouse'},false),true);
 assert.equal(wantsMouseLock({pointerType:''},true),true);
 assert.equal(wantsMouseLock({pointerType:'touch'},true),false);
 assert.equal(wantsMouseLock({pointerType:'pen'},true),false);
 assert.equal(wantsMouseLock({pointerType:'mouse'},true,true),false);
});
test('capture, Escape release, and explicit recapture follow browser lock state',()=>{
 const h=harness();
 h.mouse.capture();h.mouse.capture();
 assert.equal(h.requests,1);
 assert.equal(h.mouse.locked(),false);
 h.grant();assert.equal(h.mouse.locked(),true);
 h.escape();assert.equal(h.mouse.locked(),false);
 h.button.onclick();assert.equal(h.requests,2);
 h.grant();assert.deepEqual(h.changes,[true,false,true]);
});
test('denial leaves clicks available and a late grant cannot lock a closed game',async()=>{
 const h=harness();h.deny();h.mouse.capture();await Promise.resolve();
 h.doc.dispatchEvent(new Event('pointerlockerror'));
 assert.equal(h.errors,1);assert.equal(h.mouse.locked(),false);
 h.disable();h.grant();
 assert.equal(h.mouse.locked(),false);assert.deepEqual(h.changes,[]);
});

const mousePress={button:0,pointerType:'mouse'};

test('a primary scene press restores lost capture and is not a tool press',()=>{
 const h=harness();h.mouse.capture();h.grant();h.escape();
 assert.equal(h.mouse.captureOnPress({...mousePress,button:2}),false);
 assert.equal(h.mouse.captureOnPress({...mousePress,pointerType:'touch'}),false);
 assert.equal(h.mouse.captureOnPress(mousePress,true),false);
 assert.equal(h.mouse.captureOnPress(mousePress),true);
 assert.equal(h.mouse.captureOnPress(mousePress),true);
 assert.equal(h.requests,2);
 h.grant();assert.equal(h.mouse.captureOnPress(mousePress),false);
});

test('a blocked preview does not turn each tool click into a failed retry',()=>{
 const h=harness();h.mouse.capture();h.doc.dispatchEvent(new Event('pointerlockerror'));
 assert.equal(h.errors,1);
 assert.equal(h.mouse.captureOnPress(mousePress),false);
 assert.equal(h.requests,1);
 h.button.onclick();h.grant();
 assert.equal(h.mouse.locked(),true);
 h.escape();
 assert.equal(h.mouse.captureOnPress(mousePress),true);
 assert.equal(h.requests,3);
});
