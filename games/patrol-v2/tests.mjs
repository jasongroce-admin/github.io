import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Network,Shift,MARKERS} from './sim.mjs';
const net=new Network(JSON.parse(readFileSync(new URL('./map.json',import.meta.url),'utf8')));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('Kennard has one connected network with GIS-supported street order',()=>{
  assert.equal(net.roads.length,46);assert.equal(new Set(net.roads.map(r=>r.name)).size,23);
  const west=net.point('W State Road 234'),broad=net.point('W Broad St'),plum=net.point('W Plum St'),madison=net.point('E Madison St'),wash=net.point('Washington St');
  assert.ok(plum.y<broad.y&&broad.y<madison.y&&madison.y<wash.y);
  assert.ok(net.route(west.node,wash.node).length>5);
  for(const target of MARKERS)assert.ok(net.route(west.node,net.point(target.road).node).length);
  for(let i=0;i<net.nodes.length;i++)assert.ok(net.route(0,i).length,'single connected road graph');
});
test('controls accelerate, brake, steer and reverse',()=>{
  const s=new Shift(net,{count:0}),p=s.car;
  const init={...p};for(let i=0;i<90;i++)s.update({go:true});assert.ok(dist(init,p)>5);assert.ok(p.v>3);
  const direction=p.a;for(let i=0;i<15;i++)s.update({go:true,steer:1});assert.ok(p.a>direction);
  for(let i=0;i<50;i++)s.update({brake:true});assert.ok(Math.abs(p.v)<.1);
  for(let i=0;i<30;i++)s.update({back:true});assert.ok(p.v<0);
});
test('traffic stays near roads and clears its own route endpoints',()=>{
  const s=new Shift(net);const before=s.traffic[0].path.join(',');
  for(let i=0;i<9000;i++){s.update();if(i%90===0)for(const c of s.traffic){assert.ok(Number.isFinite(c.x));assert.ok(net.nearby(c.x,c.y).distance<3.1);}}
  assert.notEqual(s.traffic[0].path.join(','),before);
});
test('four calls require arrival, stopping, and the correct warning-light state',()=>{
  const s=new Shift(net,{count:0});
  for(let i=0;i<MARKERS.length;i++){
    s.accept();const c=s.call;assert.ok(c);assert.equal(s.respond(c.best),false);
    s.car.x=c.x;s.car.y=c.y;s.car.v=7;s.interact();assert.equal(c.ready,false);
    s.car.v=0;
    if(c.lights){s.car.lights=false;s.interact();assert.equal(c.ready,false);s.toggleLights();}
    if(c.unlit){s.car.lights=true;s.interact();assert.equal(c.ready,false);s.toggleLights();}
    s.interact();assert.equal(c.ready,true);assert.equal(s.respond(c.best),true);
  }
  assert.equal(s.complete,true);assert.equal(s.score,520);
});

test('the close camera is larger on desktop and phone and looks ahead at speed',async()=>{
  const {driveScale,focusPoint}=await import('./camera.mjs');
  assert.equal(driveScale(0,false),4.1);assert.ok(driveScale(0,true)>3);
  assert.ok(driveScale(1,false)>driveScale(0,false));
  const p={x:400,y:300,a:0,v:18};const f=focusPoint(p,false,[900,1000]);
  assert.equal(f[0],p.x);assert.ok(f[1]<p.y-15);
  assert.deepEqual(focusPoint(p,true,[900,1000]),[450,500]);
});
