import {test} from 'node:test';
import assert from 'node:assert/strict';
import {velocityStep,faceToward,chasePose,pitchForView} from './locomotion.js';
import {createLot,stepLot,point as P,TREE,moveBody,groundDist,TARGETS,inside,UPPER,FRONT} from './world.js';
const step=1/60;
test('walk accelerates and brakes, and moving with the nozzle active is slower than walking or jogging',()=>{
 const simulate=(v,move,view,spray=false,jog=false,n=60)=>{
  for(let i=0;i<n;i++)v=velocityStep(v,move,view,spray,jog,step);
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
