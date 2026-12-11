import {houseBlocks,sweepHouse,grassTread} from './ground-contact.mjs';
import {MARKERS,guidance} from './calls.mjs';
export {MARKERS,guidance};
export const MPH=2.236936;
export const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
// Art and handling share the same playable road profile. Road centerlines
// remain based on the source map; lane widths are tuned for the game.
export const roadHalfWidth=road=>road.alley?2.75:road.major?7.7:6.4;
export const SHOULDER=2.15;
export const shoulder=road=>road.alley?.95:SHOULDER;
export const CRUISER_TOP_SPEED=23;
export function forwardAcceleration(speed,corner,grass){
  return (11.15-5.55*clamp(speed/CRUISER_TOP_SPEED,0,1)-1.15*corner)*(1-.20*grass);
}
export function grassBlend(distance,road){
  const t=clamp((distance-roadHalfWidth(road)-shoulder(road))/5,0,1);
  return t*t*(3-2*t);
}
const TAU=2*Math.PI;
const angle=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);
const turn=(a,b)=>((b-a+3*Math.PI)%TAU)-Math.PI;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export class Network{
  constructor(data){
    Object.assign(this,data);
    this.edges=this.links.map(([a,b,id],i)=>({i,a,b,road:this.roads[id],length:dist(this.nodes[a],this.nodes[b])}));
    this.adj=this.nodes.map(()=>[]);
    for(const e of this.edges){this.adj[e.a].push([e.b,e.length,e]);this.adj[e.b].push([e.a,e.length,e]);}
  }
  nearby(x,y){
    let best=null,d=Infinity;
    for(const e of this.edges){const a=this.nodes[e.a],b=this.nodes[e.b],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(e.length**2),0,1);
      const px=a[0]+t*dx,py=a[1]+t*dy,z=(x-px)**2+(y-py)**2;
      if(z<d){d=z;best={e,x:px,y:py,t};}}
    return {...best,distance:Math.sqrt(d)};
  }
  isPavement(x,y){
    for(const e of this.edges){
      const a=this.nodes[e.a],b=this.nodes[e.b],w=roadHalfWidth(e.road)+.22;
      if(x<Math.min(a[0],b[0])-w||x>Math.max(a[0],b[0])+w||y<Math.min(a[1],b[1])-w||y>Math.max(a[1],b[1])+w)continue;
      const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/e.length**2,0,1);
      if((x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2<=w*w)return true;
    }
    return false;
  }
  route(a,b,{alleys=true}={}){
    const open=new Set([a]),closed=new Set(),cost=new Map([[a,0]]),prev=new Map();
    while(open.size){let u=null,low=Infinity;for(const z of open)if(cost.get(z)<low){u=z;low=cost.get(z);}
      if(u===b)break;
      open.delete(u);closed.add(u);
      for(const [v,len,e] of this.adj[u]){if(closed.has(v)||!alleys&&e.road.alley)continue;const value=low+len*(e.road.alley?1.85:e.road.major?.85:1);if(value<(cost.get(v)??Infinity)){cost.set(v,value);prev.set(v,u);open.add(v);}}
    }
    if(!cost.has(b))return [];
    const out=[b];while(out[0]!==a)out.unshift(prev.get(out[0]));return out;
  }
  projectToRoad(road,x,y){
    let closest=null,min=Infinity;
    for(const e of this.edges)if(e.road.name===road){
      const a=this.nodes[e.a],b=this.nodes[e.b],dx=b[0]-a[0],dy=b[1]-a[1];
      const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/e.length**2,0,1),px=a[0]+dx*t,py=a[1]+dy*t;
      const d=Math.hypot(x-px,y-py);if(d>=min)continue;
      min=d;closest={x:px,y:py,node:t<.5?e.a:e.b,a:angle(a,b)};
    }
    return closest;
  }
  point(road){
    const path=this.roads.filter(r=>r.name===road).flatMap(r=>r.paths);
    const spans=path.map(ids=>ids.slice(1).reduce((sum,b,i)=>sum+dist(this.nodes[ids[i]],this.nodes[b]),0));
    const p=path[spans.indexOf(Math.max(...spans))];if(!p)return null;
    let len=Math.max(...spans)*.53;
    for(let i=1;i<p.length;i++){const a=this.nodes[p[i-1]],b=this.nodes[p[i]],span=dist(a,b);
      if(span>=len){const t=len/span;return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,node:t<.5?p[i-1]:p[i],a:angle(a,b)};}len-=span;}
    return null;
  }
}
export class Shift{
  constructor(net,{seed=23816,count=15,houses=[],driveways=[]}={}){
    this.net=net;this.seed=seed;this.count=count;this.houses=houses;this.driveways=driveways;this.start();
  }
  random(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296;}
  start(){
    const p=this.net.point('S Main St');
    this.car={x:p.x+Math.cos(p.a)*3,y:p.y+Math.sin(p.a)*3,a:p.a,v:0,steer:0,lights:false,condition:100};
    this.treads=[];this.trackAnchor=null;this.wallCooldown=0;this.car.bump=0;
    this.time=0;this.score=0;this.penalties=0;this.cooldown=0;this.warning='';this.warningTime=0;
    this.callIndex=-1;this.call=null;this.mode='progressive';this.lastResult='';this.complete=false;this.traffic=[];this.routePath=[];this.routeStamp=-1;this.distance=0;
    for(let i=0;i<this.count;i++)this.traffic.push(this.newTraffic(i));
  }
  newTraffic(i){
    const net=this.net;
    let path=[];
    for(let k=0;k<40;k++){const a=Math.floor(this.random()*net.nodes.length),b=Math.floor(this.random()*net.nodes.length);
      if(dist(net.nodes[a],net.nodes[b])<230)continue;
      path=net.route(a,b,{alleys:false});if(path.length>4)break;}
    if(path.length<2)path=[net.edges[0].a,net.edges[0].b];
    const c={id:i,path,part:0,offset:0,v:5+this.random()*4,cruise:8+this.random()*6,palette:i%6,sprite:i%4,x:0,y:0,a:0};
    this.advanceTraffic(c,8+this.random()*38);return c;
  }
  advanceTraffic(c,meters){
    const {nodes}=this.net; c.offset+=meters;
    for(let n=c.part;n<c.path.length-1;n++){
      const a=nodes[c.path[n]],b=nodes[c.path[n+1]],len=dist(a,b);
      if(c.offset>=len){c.offset-=len;c.part++;continue;}
      const dir=angle(a,b), dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len;
      // Blend the lane offset and heading through turns without moving the road.
      const turnSpan=Math.min(9,len*.53);
      let heading=dir;
      if(c.part>0&&c.offset<turnSpan){const p=angle(nodes[c.path[n-1]],a);heading=p+turn(p,dir)*(.5+.5*c.offset/turnSpan);}
      if(c.part<c.path.length-2&&len-c.offset<turnSpan){const q=angle(b,nodes[c.path[n+2]]);heading=dir+turn(dir,q)*(.5-.5*(len-c.offset)/turnSpan);}
      c.x=a[0]+dx*c.offset+Math.cos(heading)*2.25;c.y=a[1]+dy*c.offset+Math.sin(heading)*2.25;c.a=heading;
      return true;
    }return false;
  }
  accept(){
    if(this.call||this.complete)return;
    if(++this.callIndex>=MARKERS.length){this.complete=true;return;}
    const task=MARKERS[this.callIndex],at=task.park?this.net.projectToRoad(task.road,...task.park.scene):this.net.point(task.road);
    const rotate=(this.callIndex+1)%task.answers.length;
    const answers=task.answers.slice(rotate).concat(task.answers.slice(0,rotate));
    const results=task.results.slice(rotate).concat(task.results.slice(0,rotate));
    this.call={...task,...at,answers,results,limit:25,best:(task.best-rotate+answers.length)%answers.length,ready:false,safe:true};this.routeStamp=-1;
  }
  respond(i){
    if(!this.call?.ready||!Number.isInteger(i)||i<0||i>=this.call.answers.length)return false;
    const correct=i===this.call.best;
    this.score+=(correct?100:40)+(this.call.safe?30:0);this.lastResult=correct?'Call cleared.':'Call logged. Review the safer option.';
    this.lastOutcome={text:this.call.results[i],review:correct?'':'Better fit: '+this.call.answers[this.call.best],points:(correct?100:40)+(this.call.safe?30:0)};
    this.call=null;this.routePath=[];
    if(this.callIndex===MARKERS.length-1)this.complete=true;
    return true;
  }
  warn(text){this.warning=text;this.warningTime=2.4;}
  toggleLights(){this.car.lights=!this.car.lights;}
  recordTreads(p){
    const from=this.trackAnchor??p,dx=p.x-from.x,dy=p.y-from.y;
    if(Math.hypot(dx,dy)>.64){
      if(Math.hypot(dx,dy)<2.4)this.treads.push(...grassTread(this.net,from,p,this.time,(x,y)=>{
        if(this.net.isPavement(x,y))return false;
        return !this.driveways.some(({a,b})=>{
          if(x<Math.min(a[0],b[0])-1.35||x>Math.max(a[0],b[0])+1.35||y<Math.min(a[1],b[1])-1.35||y>Math.max(a[1],b[1])+1.35)return false;
          const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
          return (x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2<1.35**2;
        });
      }));
      this.trackAnchor={x:p.x,y:p.y,a:p.a};
    }else if(!this.trackAnchor)this.trackAnchor={x:p.x,y:p.y,a:p.a};
    while(this.treads.length&&this.treads[0].time<this.time-45)this.treads.shift();
    if(this.treads.length>1800)this.treads.splice(0,this.treads.length-1800);
  }
  update(input={},dt=1/60){
    dt=clamp(dt,0,.05);const p=this.car;
    this.time+=dt;this.wallCooldown=Math.max(0,this.wallCooldown-dt);p.bump=Math.max(0,p.bump-dt);this.cooldown=Math.max(0,this.cooldown-dt);this.warningTime=Math.max(0,this.warningTime-dt);
    if(!this.call?.ready&&!this.complete){
      const prev=this.net.nearby(p.x,p.y),grass=grassBlend(prev.distance,prev.e.road);
      const go=Number(!!input.go)-Number(!!input.back),steer=clamp(input.steer||0,-1,1);
      p.steer+=(steer-p.steer)*(-Math.expm1(-dt*(steer?20:34)));
      const corner=Math.abs(p.steer)*clamp((Math.abs(p.v)-8)/11,0,1);
      if(input.brake)p.v*=Math.exp(-8.7*dt);
      else if(go>0)p.v=p.v<0?Math.min(0,p.v+dt*12):p.v+dt*forwardAcceleration(p.v,corner,grass);
      else if(go<0)p.v=p.v>0?Math.max(0,p.v-dt*12):p.v-dt*4.4;
      else p.v*=Math.exp(-dt*(.48+.45*grass));
      // Blend rolling resistance across the verge rather than snapping speed.
      if(grass&&Math.abs(p.v)>4)p.v*=Math.exp(-grass*1.0*dt);
      p.v=clamp(p.v,-5,CRUISER_TOP_SPEED);
      if((!go||input.brake)&&Math.abs(p.v)<.09)p.v=0;
      const steeringRate=1.86-1.24*clamp((Math.abs(p.v)-6)/13,0,1);
      const a=p.a+p.steer*clamp(Math.abs(p.v)/2.05,0,1)*steeringRate*(p.v<0?-1:1)*dt;
      if(a===p.a||!houseBlocks(this.houses,p.x,p.y,a))p.a=a;
      const vdt=p.v*dt;
      const x=clamp(p.x+Math.sin(p.a)*vdt,2,this.net.extent[0]-2),y=clamp(p.y-Math.cos(p.a)*vdt,2,this.net.extent[1]-2);
      const next=sweepHouse(this.houses,p.x,p.y,x,y,p.a);
      this.distance+=Math.hypot(next.x-p.x,next.y-p.y);p.x=next.x;p.y=next.y;
      if(next.hit){
        const impact=Math.abs(p.v);p.v=0;
        if(!this.wallCooldown){
          this.wallCooldown=1.3;p.bump=.33;this.warn('BUILDING · Back up and steer around');
          if(impact>2.2){p.condition=Math.max(0,p.condition-Math.min(14,Math.round(impact*.75)));this.penalties++;}
        }
      }
      this.recordTreads(p);
    }
    const cars=this.traffic;
    for(let i=0;i<cars.length;i++){
      const c=cars[i];let target=c.cruise;
      for(const other of [...cars,p]){
        if(other===c)continue;
        const x=other.x-c.x,y=other.y-c.y,forward=x*Math.sin(c.a)-y*Math.cos(c.a),side=x*Math.cos(c.a)+y*Math.sin(c.a);
        if(forward>0&&forward<14&&(Math.abs(side)<2.9||other===p&&p.lights&&Math.abs(side)<3.5))target=Math.min(target,Math.max(0,(forward-5)*1.15));
      }
      const next=c.path[c.part+1],start=c.path[c.part];
      if(next!=null&&this.net.adj[next].length>2){
        const remain=dist(this.net.nodes[start],this.net.nodes[next])-c.offset;
        if(remain<12&&remain>3&&cars.some(o=>o!==c&&o.path[o.part+1]===next&&o.id<i&&dist([o.x,o.y],this.net.nodes[next])<10))
          target=Math.min(target,Math.max(0,(remain-3)*.9));
      }
      c.v+=clamp(target-c.v,-7*dt,3*dt);
      if(!this.advanceTraffic(c,c.v*dt))cars[i]=this.newTraffic(c.id);
      if(!this.cooldown&&!this.call?.ready&&Math.abs(p.v)>1.5&&dist([p.x,p.y],[c.x,c.y])<2.8){
        p.v*=.30;p.condition=Math.max(0,p.condition-7);this.penalties++;this.score=Math.max(0,this.score-12);this.cooldown=1.7;this.warn('CONTACT · ease off and leave room');
      }
    }
    if(this.call&&!this.call.ready){
      const target=this.call,range=dist([p.x,p.y],[target.x,target.y]);
      if(range<45&&Math.abs(p.v)*MPH>target.limit+1)target.safe=false;
      if(range<=18&&Math.abs(p.v)<.65&&this.net.nearby(p.x,p.y).e.road.name===target.road)this.interact();
      if(guidance(this.mode,this.callIndex)!=='none'&&this.time-this.routeStamp>.62){const q=this.net.nearby(p.x,p.y);this.routePath=this.net.route(q.t<.5?q.e.a:q.e.b,target.node);this.routeStamp=this.time;}
    }
  }
  interact(){
    if(!this.call){this.accept();return;}
    if(this.call.ready||this.complete)return;
    const {x,y,v}=this.car,t=this.call;
    if(dist([x,y],[t.x,t.y])>21||this.net.nearby(x,y).e.road.name!==t.road)return this.warn('Find the scene on '+t.road+' and pull to a stop');
    if(Math.abs(v)>.85)return this.warn('Come to a stop to respond');
    t.ready=true;this.car.v=0;
  }
}
