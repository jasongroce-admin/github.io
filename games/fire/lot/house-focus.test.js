import {test} from 'node:test';
import assert from 'node:assert/strict';
import {houseFocus,frameTarget,camera,project,MID,CY} from './view.js';
import {createStructureCall,point as P,trace} from './world.js';

test('left-side framing fits the firefighter and wall after rounding the corner',()=>{
 const s=createStructureCall('hard','cottage',true);s.p=P(-9.35,0,1.90);
 const work=houseFocus(s);
 assert.equal(work.face,'left');
 const angles=frameTarget(s.p,work.p,'third',1);
 const c=camera(s.p,angles.yaw,angles.pitch,'third',0,s.p,1,1);
 const wall=project(c,work.p),boots=project(c,s.p),head=project(c,P(s.p.x,1.85,s.p.z));
 assert.ok(Math.abs(wall.x-MID)<15&&Math.abs(wall.y-CY)<15);
 assert.ok(boots.x<wall.x-95&&boots.y<680&&head.y>0);
 assert.equal(trace(P(s.p.x,.075,s.p.z),c.eye,false),null);
 const siding=[P(-6.5,1.5,-.10),P(-6.5,1.5,6.2)].map(q=>project(c,q));
 assert.ok(siding.every(q=>q.x>0&&q.x<1280));
});
test('autofocus targets local visible flames and does not track concealed or far-side heat',()=>{
 const s=createStructureCall('hard','cottage',true);s.p=P(-8.1,0,1.25);
 const [front]=s.zones,left=s.zones.find(z=>z.surface==='left');
 front.lit=true;front.exposed=true;left.heat=93;
 assert.equal(houseFocus(s).key,'left:wall');
 left.lit=true;
 assert.equal(houseFocus(s).key,'left:left-wall');
 assert.deepEqual(houseFocus(s).p,left.p);
 s.structure.guide=P(4,0,3);assert.equal(houseFocus(s),null);
 s.structure.guide=null;s.structure.access='ladder';assert.equal(houseFocus(s),null);
});
