const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
const mul=(a,k)=>({x:a.x*k,y:a.y*k});
const mix=(a,b,t)=>a+(b-a)*t;
const hash=n=>{const x=Math.sin(n*917.17+.81)*16691.51;return x-Math.floor(x);};

// Barrel, collars, hands, and water share a foreshortened sight axis.
// This shows the back/side of the nozzle, not a front-on muzzle photo.
export function nozzlePose(aim,w,h,{sway=0,flow=0}={}){
 const target={x:clamp(aim.x,5,w-5),y:clamp(aim.y,5,h-5)};
 const anchor={x:w*.69+(target.x-w*.5)*.29+sway,
  y:Math.max(h*.945+(target.y-h*.5)*.16,target.y+h*.235)};
 const dx=target.x-anchor.x,dy=target.y-anchor.y,range=Math.hypot(dx,dy);
 const axis={x:dx/range,y:dy/range},cross={x:-axis.y,y:axis.x};
 const length=Math.min(range*.66,w*(.123+.013*Math.abs(axis.x)));
 const base=add(anchor,mul(axis,-flow*6));
 const muzzle=add(base,mul(axis,length));
 return {base,muzzle,axis,cross,target,length,flow};
}
export function exteriorJetPose(muzzle,target){
 const dx=target.x-muzzle.x,dy=target.y-muzzle.y,length=Math.hypot(dx,dy);
 if(!(length>6))return null;
 const axis={x:dx/length,y:dy/length};
 return {muzzle,target,axis,cross:{x:-axis.y,y:axis.x}};
}
export function jetSamples(pose,{fill=1,pressure=1,time=0}={}){
 const power=clamp(pressure,.15,1.17),front=clamp(fill,0,1),from=pose.muzzle,to=pose.target;
 if(front<=0)return [];
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy),sag=clamp(d*.051,3,27);
 return Array.from({length:22},(_,i)=>{
  const t=front*i/21, ripple=t*t*(1-t)*Math.sin(time*31-t*11)*.82;
  // Sag has zero derivative at the lip so the bore and jet start aligned.
  return {x:from.x+dx*t+pose.cross.x*ripple,y:from.y+dy*t+sag*t*t*(1-t)+pose.cross.y*ripple,u:t,
   spread:power*(11+t*12+t*t*10)*(1+.09*Math.sin(time*46-t*28))};
 });
}
export function drawRoomJet(g,pose,options){
 const points=jetSamples(pose,options);if(points.length<2)return;
 const time=options.time||0,power=options.pressure??1,alpha=options.alpha??1;
 const edges=(i,factor)=>{
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,r=p.spread*factor;
  return {left:{x:p.x-dy*r/d,y:p.y+dx*r/d},right:{x:p.x+dy*r/d,y:p.y-dx*r/d}};
 };
 g.save();
 for(const [width,opacity] of [[2.15,.19],[1.22,.69],[.77,.96]]){
  for(let i=0;i<points.length-1;i++){
   const a=edges(i,width),b=edges(i+1,width);
   const lx=(a.left.x+b.left.x)/2,ly=(a.left.y+b.left.y)/2;
   const rx=(a.right.x+b.right.x)/2,ry=(a.right.y+b.right.y)/2;
   const fade=g.createLinearGradient(lx,ly,rx,ry);
   fade.addColorStop(0,'#b6dfed00');fade.addColorStop(.29,'#c6e9ee9f');fade.addColorStop(.48,'#f6fff7f6');
   fade.addColorStop(.71,'#e1f8faaf');fade.addColorStop(1,'#a6d5eb00');
   g.globalAlpha=alpha*opacity*(.91+.09*Math.sin(time*48-i*.88));
   g.fillStyle=fade;g.beginPath();g.moveTo(a.left.x,a.left.y);g.lineTo(b.left.x,b.left.y);g.lineTo(b.right.x,b.right.y);g.lineTo(a.right.x,a.right.y);g.fill();
  }
 }
 const end=points.at(-1);
 if(options.impact&&end.u>.96){
  for(let i=0;i<34;i++){
   const t=(time*(1.6+hash(i)*1.4)+i*.079)%1,spin=hash(i+19)*Math.PI*2;
   const distance=(11+t*t*82)*power,rx=Math.cos(spin)*distance,ry=Math.sin(spin)*distance*.67+t*t*15;
   g.globalAlpha=alpha*(1-t)*(.28+hash(i+3)*.46);
   g.fillStyle=i%3===0?'#c5e6f0':'#edf9f7';
   g.beginPath();g.ellipse(end.x+rx,end.y+ry,1.3+(1-t)*3.4,.8+(1-t)*1.7,spin,0,Math.PI*2);g.fill();
  }
 }
 for(let i=0;i<28;i++){
  const t=(time*3.7+i*.157)%1;
  if(t>end.u||t<.14)continue;
  const p=points[Math.min(points.length-1,Math.floor(t/end.u*(points.length-1)))];
  const offset=(hash(i+8)-.5)*p.spread*2.3;
  g.globalAlpha=alpha*(.30+hash(i+5)*.39);
  g.fillStyle='#f1fcff';g.beginPath();g.ellipse(p.x+pose.cross.x*offset,p.y+pose.cross.y*offset,3.3+hash(i)*5,1.15,Math.atan2(pose.axis.y,pose.axis.x),0,Math.PI*2);g.fill();
 }
 g.restore();
}
export function nozzleBarrelPoint(pose,t,r=0){
 return add(add(pose.base,mul(pose.axis,pose.length*t)),mul(pose.cross,r));
}
