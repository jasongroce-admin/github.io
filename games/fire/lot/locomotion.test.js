import {test} from 'node:test';
import assert from 'node:assert/strict';
import {velocityStep,faceToward,chasePose,pitchForView} from './locomotion.js';
import {createLot,stepLot,point as P,TREE,moveBody,groundDist,TARGETS,inside,UPPER,FRONT} from './world.js';
const step=1/60;
test('walk accelerates and brakes, and moving with the nozzle active is slower than walking or jogging',()=>{
 const simulate=(v,move,view,spray=false,jog=false,n=60)=>{
  for(let i=0;i<n;i++)v=velocityStep(v,move,view,spray,jog,step,0,1);
  return v;
 };
 const r=P(1,0,0),idle=P(0,0,0);
 const initial=simulate(idle,r,'third',false,false,1),walk=simulate(idle,r,'third');
 const jog=simulate(idle,r,'third',false,true),brace=simulate(idle,r,'third',true,true);
 assert.ok(initial.x>0&&initial.x<1);
 assert.ok(brace.x+.35<walk.x&&walk.x+1<jog.x);
 assert.equal(simulate(walk,idle,'third',false,false,28).x,0);
 assert.ok(simulate(walk,P(-1,0,0),'third',false,false,2).x<walk.x*.50);
});
test('corner slides do not penetrate the footprint or the new tree-trunk collision',()=>{
 let p=P(UPPER.x+.61,0,FRONT-.56);
 for(let i=0;i<30;i++){p=moveBody(p,-.039,.08);assert.ok(!inside(p));}
 assert.ok(p.z>FRONT+1.3);
 p=P(TREE.x+1.6,0,TREE.z);
 for(let i=0;i<60;i++)p=moveBody(p,-.06,0);
 assert.ok(groundDist(p,TREE)>=.875);
});
test('body takes the short rotation across the seam and the chase camera eases independently',()=>{
 const a=faceToward(Math.PI-.08,-Math.PI+.08,.05);
 assert.ok(a>Math.PI-.08);
 const from=P(5,0,1),to=P(8,0,5);
 const next=chasePose(from,to,step,'third',false);
 assert.ok(next.x>from.x&&next.x<to.x&&next.z>from.z&&next.z<to.z);
 assert.deepEqual(chasePose(from,to,step,'first',true),to);
 assert.ok(Math.abs(pitchForView(pitchForView(-.12,'first'),'third')+.12)<1e-9);
});
test('movement and a view switch while spraying preserve fire and water',()=>{
 const s=createLot();s.p=P(-.2,0,-4.4);const p=TARGETS[0].p;
 for(let i=0;i<42;i++)stepLot(s,{view:'third',move:P(-.4,0,0),aim:{p},spray:true});
 const beforeSwitch=s.water;
 for(let i=0;i<72;i++)stepLot(s,{view:'first',move:P(-.32,0,0),aim:{p},spray:true});
 assert.ok(s.water<beforeSwitch);assert.ok(s.p.x<-.7);
 assert.ok(s.zones[0].heat<TARGETS[0].heat-35);
});
test('steady movement starts measured, builds to an emergency walk and slows to brace',()=>{
 const s=createLot();s.p=P(-8,0,-8);s.feet.boots.forEach((b,i)=>{b.x=-8+(i===0?-.08:.08);b.z=-8;});
 const advance=(n,input)=>{for(let i=0;i<n;i++)stepLot(s,{view:'third',...input},step);};
 const move=P(0,0,1);
 advance(11,{move});const first=s.walkingSpeed;
 advance(50,{move});const haste=s.walkingSpeed;
 assert.ok(first>.75&&first<1.6);
 assert.ok(haste>2.4&&haste<2.8);
 advance(36,{move,aim:{p:P(-8,1,6)},spray:true});
 assert.ok(s.walkingSpeed<1.50&&s.momentum<.04);
 advance(15,{move:P(0,0,0)});
 assert.equal(s.walkingSpeed,0);
});

test('a right-angle command sheds old lateral momentum without delaying the new step',()=>{
 const now=P(0,0,2.3),input=P(1,0,0);
 const next=velocityStep(now,input,'third',false,false,step,0,1);
 const expectedDrag=Math.exp(-11.5*step);
 assert.ok(next.x>.44&&next.x<.48);
 assert.ok(next.z<now.z*expectedDrag*.94,'cross-axis braking acts independently of new acceleration');
});
