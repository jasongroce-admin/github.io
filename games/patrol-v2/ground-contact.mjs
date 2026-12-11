const HULL_WIDTH=2.23,HULL_LENGTH=5.08;
const axes=a=>[[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]];
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
export function houseBlocks(houses,x,y,a){
  const [right,along]=axes(a);
  return houses.some(b=>{
    const d=[b.x-x,b.y-y],hw=b.w/2,hl=b.h/2;
    if(Math.abs(d[0])>hl+hw+7||Math.abs(d[1])>hl+hw+7)return false;
    const [bx,by]=b.axes??axes(b.a);
    return [right,along,bx,by].every(u=>Math.abs(dot(d,u))<
      HULL_WIDTH*Math.abs(dot(right,u))+HULL_LENGTH*Math.abs(dot(along,u))
      +hw*Math.abs(dot(bx,u))+hl*Math.abs(dot(by,u)));
  });
}
export function sweepHouse(houses,x,y,nextX,nextY,a){
  const dx=nextX-x,dy=nextY-y;
  if(!dx&&!dy||!houses.length)return {x:nextX,y:nextY,hit:false};
  const steps=Math.ceil(Math.hypot(dx,dy)/.40);
  let safe=0;
  for(let i=1;i<=steps;i++){
    const t=i/steps;
    if(houseBlocks(houses,x+dx*t,y+dy*t,a)){
      let low=safe,high=t;
      for(let j=0;j<7;j++){
        const m=(low+high)/2;
        if(houseBlocks(houses,x+dx*m,y+dy*m,a))high=m;else low=m;
      }
      return {x:x+dx*low,y:y+dy*low,hit:true};
    }
    safe=t;
  }
  return {x:nextX,y:nextY,hit:false};
}
export function grassTread(net,from,to,time,grassAt=(x,y)=>!net.isPavement(x,y)){
  const [u,v]=axes(to.a);
  const [beforeU,beforeV]=axes(from.a);
  const tracks=[];
  for(const side of [-1,1]){
    const track=(p,x,y)=>[p.x+x[0]*side*1.96+y[0]*2.55,p.y+x[1]*side*1.96+y[1]*2.55];
    const a=track(from,beforeU,beforeV),b=track(to,u,v);
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<.15||!grassAt(...a)||!grassAt(...b)||!grassAt((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
    tracks.push({a,b,time});
  }
  return tracks;
}
