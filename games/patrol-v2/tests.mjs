import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Network,Shift,MARKERS} from './sim.mjs';
const net=new Network(JSON.parse(readFileSync(new URL('./map.json',import.meta.url),'utf8')));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
test('Kennard has one connected network with GIS-supported street order',()=>{
  assert.equal(net.roads.length,51);assert.equal(new Set(net.roads.map(r=>r.name)).size,27);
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
test('all calls require stopping on the correct street and log an outcome',()=>{
  const s=new Shift(net,{count:0});
  for(let i=0;i<MARKERS.length;i++){
    s.accept();const c=s.call;assert.ok(c);assert.equal(s.respond(c.best),false);
    s.car.x=c.x;s.car.y=c.y;s.car.v=7;s.interact();assert.equal(c.ready,false);
    s.car.v=0;
    s.update();assert.equal(c.ready,true);assert.equal(s.respond(c.best),true);
    assert.ok(s.lastOutcome.text);assert.equal(s.lastOutcome.review,'');
  }
  assert.equal(s.complete,true);assert.equal(s.score,130*MARKERS.length);
});

test('the close camera is larger on desktop and phone and looks ahead at speed',async()=>{
  const {driveScale,focusPoint}=await import('./camera.mjs');
  assert.equal(driveScale(0,false),4.1);assert.ok(driveScale(0,true)>3);
  assert.ok(driveScale(1,false)>driveScale(0,false));
  const p={x:400,y:300,a:0,v:18};const f=focusPoint(p,false,[900,1000]);
  assert.equal(f[0],p.x);assert.ok(f[1]<p.y-15);
  assert.deepEqual(focusPoint(p,true,[900,1000]),[450,500]);
});

test('wider shoulders are playable and entering grass never snaps speed',async()=>{
  const {roadHalfWidth,grassBlend}=await import('./sim.mjs');
  for(const road of [{major:false},{major:true}]){
    const edge=roadHalfWidth(road);
    assert.equal(grassBlend(edge+2,road),0);
    assert.ok(grassBlend(edge+3.5,road)>0&&grassBlend(edge+3.5,road)<1);
    assert.equal(grassBlend(edge+8,road),1);
  }
  const s=new Shift(net,{count:0}),p=s.car;
  p.x=210;p.y=91;p.v=15;s.update({go:true});
  assert.ok(p.v>14&&p.v<15,'grass should pull smoothly, not drop straight to 8');
  for(let i=0;i<50;i++)s.update({go:true});
  assert.ok(p.v<15&&p.v>5,'grass is navigable at a lower speed');
});
test('keyboard taps make small corrections on the move and firm low-speed turns',()=>{
  const s=new Shift(net,{count:0}),p=s.car;
  p.v=15;const a=p.a;
  for(let i=0;i<6;i++)s.update({go:true,steer:1});
  for(let i=0;i<10;i++)s.update({go:true});
  assert.ok(p.a-a<.15&&p.a>a);
  p.v=6;p.steer=0;const b=p.a;
  for(let i=0;i<58;i++)s.update({steer:-1,go:i%4===0});
  assert.ok(b-p.a>1.1,'a sustained slow turn can approach a right angle');
});

test('opposite pedal deliberately stops at zero before changing direction',()=>{
  const s=new Shift(net,{count:0}),p=s.car;
  p.v=.1;s.update({back:true});assert.equal(p.v,0);
  s.update({back:true});assert.ok(p.v<0);
  p.v=-.1;s.update({go:true});assert.equal(p.v,0);
  s.update({go:true});assert.ok(p.v>0);
});

test('expanded map preserves the connections to previously clipped roads',()=>{
  const connected=(a,b)=>net.nodes.some((_,i)=>{
    const touches=new Set(net.adj[i].map(([, ,e])=>e.road.name));
    return touches.has(a)&&touches.has(b);
  });
  for(const [a,b] of [['W State Road 234','Brandon Dr'],['Brandon Dr','Lake Dr'],['Lake Dr','Lake Ct'],['N Main St','S State Road 234'],['E Madison St','W County Road 200 S']])
    assert.ok(connected(a,b),a+' connects to '+b);
});

test('cruiser pulls away faster but progressively tapers acceleration',async()=>{
  const {forwardAcceleration,CRUISER_TOP_SPEED,MPH}=await import('./sim.mjs');
  const s=new Shift(net,{count:0});
  for(let i=0;i<60;i++)s.update({go:true});
  assert.ok(s.car.v*MPH>18,'at least 18 mph after one second on pavement');
  assert.ok(forwardAcceleration(0,0,0)>1.4*5.75);
  assert.ok(forwardAcceleration(CRUISER_TOP_SPEED,0,0)<forwardAcceleration(0,0,0)*.70);
});

test('map help fades and solo never calculates a suggested route',async()=>{
  const {guidance}=await import('./sim.mjs');
  assert.deepEqual([0,1,2,3,4,5].map(i=>guidance('progressive',i)),['full','full','short','short','none','none']);
  const s=new Shift(net,{count:0});s.mode='solo';s.accept();s.update();
  assert.deepEqual(s.routePath,[]);
  assert.equal(s.call.road,'N East St');
  const c=s.call;s.car.x=c.x;s.car.y=c.y;s.car.v=0;s.update();
  const bad=(c.best+1)%c.answers.length;
  assert.ok(s.respond(bad));assert.equal(s.lastOutcome.text,c.results[bad]);assert.match(s.lastOutcome.review,/Better fit/);
  s.accept();assert.equal(s.call.road,'Railroad St');
});

test('park landmarks sit on the specified sides of the roads and get drive-up calls',async()=>{
  const {PARKS}=await import('./landmarks.mjs');
  const [vine,highway]=PARKS;
  assert.ok(vine.x>net.projectToRoad(vine.road,...vine.scene).x,'Vine park is east of South Vine');
  assert.ok(highway.y>net.projectToRoad(highway.road,...highway.scene).y,'Highway park is south of SR 234');
  assert.ok(net.nodes.some(([x,y],i)=>Math.hypot(x-highway.scene[0],y-highway.scene[1])<35&&net.adj[i].some(([, ,e])=>e.road.name==='Brandon Dr')));
  assert.deepEqual(MARKERS.slice(-2).map(c=>c.park),PARKS);
});

test('South Vine crosses SR 234 and continues straight through West Madison',()=>{
  const pick=(x,y)=>net.nodes.findIndex(([a,b])=>Math.hypot(a-x,b-y)<1);
  const north=pick(801.46,886.59),south=pick(802.49,904.87),rail=pick(801.16,920.67);
  assert.deepEqual(net.route(north,south),[north,south]);
  for(const [node,cross] of [[north,'W State Road 234'],[south,'W Madison St'],[rail,'Railroad St']]){
    const streets=net.adj[node].map(([, ,e])=>e.road.name);
    assert.ok(streets.includes(cross)&&streets.filter(n=>n==='S Vine St').length===2);
  }
  const s=new Shift(net,{count:0});
  Object.assign(s.car,{x:801.46,y:875,a:Math.PI,v:7});
  for(let i=0;i<210;i++)s.update({go:true});
  assert.ok(s.car.y>922);assert.ok(net.nearby(s.car.x,s.car.y).distance<2);
});

test('locally confirmed one-lane overlay connects only A1–A9 with shared junctions',async()=>{
  const {withAlleys}=await import('./alley-network.mjs');
  const {roadHalfWidth}=await import('./sim.mjs');
  const base=JSON.parse(readFileSync(new URL('./map.json',import.meta.url),'utf8'));
  const source=JSON.parse(readFileSync(new URL('./alleys.json',import.meta.url),'utf8'));
  const overlay=new Network(withAlleys(base,source));
  const alleys=overlay.roads.filter(r=>r.alley);
  assert.deepEqual(alleys.map(r=>r.name),Array.from({length:9},(_,i)=>'Alley A'+(i+1)));
  assert.equal(base.roads.length,51,'The county base stays intact');
  const adjacency=(n)=>new Set(overlay.adj[n].map(([, ,e])=>e.road.name));
  for(const [index,roads] of [[1,['N Vine St','N Main St','N East St','Alley A3']],[3,['E Broad St','Alley A5']],[8,['S Vine St','S Main St','S Hinshaw St']]]){
    const found=new Set(alleys[index].paths[0].flatMap(i=>[...adjacency(i)]));
    for(const name of roads)assert.ok(found.has(name),name);
  }
  for(const r of alleys){
    assert.ok(2*roadHalfWidth(r)<2*roadHalfWidth({major:false})*.5);
    const path=r.paths[0];
    assert.ok(overlay.route(path[0],path.at(-1)).length);
    assert.ok(overlay.route(path.at(-1),path[0]).length);
  }
  assert.ok(overlay.nodes.every((_,i)=>overlay.route(0,i).length));
  const testShift=new Shift(overlay);
  for(let f=0;f<800;f++){
    testShift.update();
    for(const car of testShift.traffic){
      const [a,b]=[car.path[car.part],car.path[car.part+1]];
      assert.ok(overlay.adj[a].some(([n,,e])=>n===b&&!e.road.alley),'NPCs stick to the regular streets');
    }
  }
});

test('a rotated house blocks the whole cruiser and lets it back away',async()=>{
  const {houseBlocks,sweepHouse}=await import('./ground-contact.mjs');
  const box={x:175,y:175,a:.47,w:11,h:13};
  const s=new Shift(net,{count:0,houses:[box]});const car=s.car;
  Object.assign(car,{x:148,y:175,a:Math.PI/2,v:16}); 
  const rush=sweepHouse([box],148,175,210,175,car.a);
  assert.ok(rush.hit&&rush.x<169&&rush.x>151,'No tunneling even under a larger step');
  for(let i=0;i<210;i++)s.update({go:true});
  assert.equal(car.v,0);assert.ok(car.x<169);assert.ok(!houseBlocks([box],car.x,car.y,car.a));assert.ok(car.condition<100);assert.equal(s.penalties,1);
  const hitX=car.x;for(let i=0;i<75;i++)s.update({back:true});
  assert.ok(car.x<hitX-2);assert.ok(car.v<0);
});
test('grass keeps two tire marks and pavement, gravel alleys and new shifts stay clean',async()=>{
  const {grassTread}=await import('./ground-contact.mjs');
  const a={x:30,y:35,a:0},b={x:30,y:34,a:0};
  const marks=grassTread(net,a,b,1);assert.equal(marks.length,2);
  assert.ok(Math.abs(marks[0].a[0]-marks[1].a[0])>3);
  const road=net.point('S Main St'), w={...road,a:0},v={...w,y:w.y-.7};
  assert.deepEqual(grassTread(net,w,v,1),[]);
  const {withAlleys}=await import('./alley-network.mjs'), alley=JSON.parse(readFileSync(new URL('./alleys.json',import.meta.url),'utf8'));
  const decorated=new Network(withAlleys(JSON.parse(readFileSync(new URL('./map.json',import.meta.url),'utf8')),alley)),r=decorated.point('Alley A9');
  assert.deepEqual(grassTread(decorated,r,{...r,x:r.x-.7},1),[],'gravel surface is not grass');
  const s=new Shift(net,{count:0});Object.assign(s.car,{x:30,y:35,a:0,v:5});
  for(let i=0;i<90;i++)s.update({go:true});
  assert.ok(s.treads.length>10);s.start();assert.equal(s.treads.length,0);
});
