import {worldLegs} from './legs.js';
import {linePose,visualDrop} from './handline.js';
import {point as P,LOWER,UPPER,FRONT,BACK,EAVE,RIDGE_Y,RIDGE,FACES,TARGETS,EN,RES,clamp,add,sub,mul,dot,cross,normal,trace,dist,coupling,hoseRoute,launch} from './world.js';
import {WIDTH as W,HEIGHT as H,CY,project,clip,worldCam} from './view.js';
const atlas={oak:[682,49,560,615],shrub:[691,880,544,218]};
const PALETTE=['#738b46','#8ba452','#aab35e','#607c43','#b6af65'];
const hash=n=>{const d=Math.sin(47.7111*n+19.55)*39578.134;return d-Math.floor(d);};
const ground=Array.from({length:840},(_,i)=>[hash(i*3)*69-34,hash(i*3+1)*49-13,hash(i*3+2)]);
const mod=(a,b)=>((a%b)+b)%b;
const outward={
 front:P(0,0,-1), back:P(0,0,1), left:P(-1,0,0), right:P(1,0,0),
 'front-gable':P(0,0,-1), 'back-gable':P(0,0,1),
 'roof-east':normal(P(.48,1,0)), 'roof-west':normal(P(-.48,1,0))
};
const tint={front:['#dcd0b8','#a9997c'],back:['#b7bda6','#8d927f'],left:['#bdbfa4','#92957e'],right:['#b2b2a1','#828d78'],
 'front-gable':['#e3d3ad','#b9aa8a'],'back-gable':['#b9c0a2','#84927a'],'roof-east':['#65717a','#414c4c'],'roof-west':['#798186','#4a5556']};

export function renderLot(g,c,s,art,{selection=null,reduced=false,look=false}={}){
 g.clearRect(0,0,W,H);
 const pr=p=>project(c,p),clip0=ps=>clip(c,ps);
 function grad(x,y,a,b,st){const z=g.createLinearGradient(x,y,a,b);for(const [p,c0] of st)z.addColorStop(p,c0);return z;}
 function circle(x,y,rx,ry,col){
  g.beginPath();g.ellipse(x,y,Math.max(.25,rx),Math.max(.25,ry),0,0,Math.PI*2);g.fillStyle=col;g.fill();
 }
 function glow(x,y,r,a,b){const z=g.createRadialGradient(x,y,0,x,y,Math.max(1,r));z.addColorStop(0,a);z.addColorStop(1,b);return z;}
 function poly(ps,color){
  const a=clip0(ps);if(a.length<3)return;
  g.beginPath();g.moveTo(a[0].x,a[0].y);for(const p of a.slice(1))g.lineTo(p.x,p.y);g.closePath();g.fillStyle=color;g.fill();
 }
 function stroke2(a,b,col,w){
  if(!a||!b)return;
  g.lineCap='round';g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
 }
 const line=(a,b,col,w=1)=>stroke2(pr(a),pr(b),col,w);
 function label(text,at,color='#ffebbd'){
  if(!at||at.x<-8||at.x>W+8||at.y<-8||at.y>H+8)return;
  g.font='900 13px system-ui';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#19241e';g.strokeText(text,at.x,at.y);
  g.fillStyle=color;g.fillText(text,at.x,at.y);
 }
 function tile(img,p,h,w,crop,face=1,bob=0){
  if(!img?.naturalWidth)return;
  const floor=pr(p),top=pr(add(p,P(0,h,0)));
  if(!floor||!top)return;
  const hh=clamp(floor.y-top.y,2,735),ww=clamp(floor.k*w,1,1110);
  const x=floor.x-ww/2,y=floor.y-hh+bob;
  if(x+ww<0||x>W||y>H||y+hh<0)return;
  g.save();g.translate(face<0?x+ww:x,y);g.scale(face,1);
  if(crop)g.drawImage(img,...crop,0,0,ww,hh);else g.drawImage(img,0,0,ww,hh);
  g.restore();
 }
 function blocked(a){
  const b=trace(c.eye,a,false);
  return b&&dist(c.eye,b.p)<dist(c.eye,a)-.11;
 }
 const hor=pr(add(c.eye,P(c.face.x*400,0,c.face.z*400)))?.y??H*.48;
 g.fillStyle=grad(0,0,0,H,[[0,'#83b2e0'],[.46,'#c7daf1'],[1,'#a7ab72']]);g.fillRect(0,0,W,H);
 if(art.yard?.naturalWidth){
  const im=art.yard, n=Math.round(im.naturalHeight*.74);
  g.drawImage(im,0,0,im.naturalWidth,n,0,0,W,clamp(hor+45,170,H*.91));
 }
 const plane=(x,z,xx,zz,col,y=0)=>poly([P(x,y,z),P(xx,y,z),P(xx,y,zz),P(x,y,zz)],col);
 plane(-160,-160,160,160,grad(0,hor,0,H,[[0,'#9da96a'],[.55,'#78974c'],[1,'#5c7c39']]));
 plane(-160,-9.1,160,-4.5,grad(0,hor+25,0,H,[[0,'#838782'],[1,'#515c58']]),.012);
 plane(-160,-4.5,160,-4.25,'#aaa280',.015);
 plane(-160,-9.35,160,-9.1,'#aaa280',.015);
 for(let x=-70;x<70;x+=2.9)plane(x,-6.856,x+1.35,-6.79,'#d4bd799c',.021);
 plane(-3.43,-4.40,-1.45,FRONT,'#b1a786',.028);
 plane(-3.72,-1.12,-1.12,FRONT,'#816243',.10);
 for(let i=0;i<8;i++)plane(-3.68+.31*i,-1.09,-3.39+.31*i,FRONT,'#ab8761',.116);
 plane(-3.53,-1.37,-1.32,-1.12,'#9c7b56',.061);
 for(let i=1;i<7;i++)plane(-3.53+i*.28,-1.37,-3.50+i*.28,-1.12,'#c4a37c',.066);
 for(const [i,[x,z,n]] of ground.entries()){
  if(z> -9.4&&z< -4.34)continue;
  if(x>-3.6&&x< -1.4&&z>-4.5&&z<FRONT)continue;
  const p=pr(P(x,.012,z));if(!p||p.x<0||p.x>W||p.y<hor-18||p.y>H+4)continue;
  const k=clamp(p.k*.025,.8,7);
  stroke2(p,{x:p.x+(n-.5)*k*1.7,y:p.y-k*(.61+n)},PALETTE[i%5],Math.max(.8,k*.31));
 }
 const boxShadow=(x,z,sx,sz,alpha=.27)=>{
  const pts=Array.from({length:24},(_,i)=>P(x+Math.cos(i/24*6.283)*sx,.038,z+Math.sin(i/24*6.283)*sz));
  poly(pts,'rgba(29,51,23,'+alpha+')');
 };
 boxShadow(-.6,3.8,7.1,4.8,.22);
 const UV=(face,x,y)=>{
  const [a,b,,d]=face.v;
  return add(a,add(mul(sub(b,a),x),mul(sub(d,a),y)));
 };
 const localQuad=(face,x,y,w,h,color)=>poly([UV(face,x,y),UV(face,x+w,y),UV(face,x+w,y+h),UV(face,x,y+h)],color);
 function paintGlass(face,u,v,w,h){
  localQuad(face,u-.018,v-.018,w+.036,h+.052,'#827d63');
  localQuad(face,u-.009,v-.006,w+.018,h+.015,'#f0e3c3');
  localQuad(face,u,v,w,h,'#3d5252');
  localQuad(face,u+.013,v+.015,w*.86,h*.84,'#627b7d');
  localQuad(face,u+.014,v+h*.59,w*.84,h*.21,'#a4b8af');
  localQuad(face,u+w*.48,v+.008,.012,h-.016,'#e9dfbf');
  localQuad(face,u+.009,v+h*.46,w-.016,.015,'#e4d9bc');
  localQuad(face,u-.015,v-.025,w+.029,.024,'#a19c7d');
 }
 function drawFace(f){
  const mid=f.v.reduce((a,b)=>add(a,b),P(0,0,0)),m=pr(mul(mid,1/f.v.length));
  const shades=tint[f.id], high=shades[0],low=shades[1],roof=f.id.startsWith('roof');
  poly(f.v,m?grad(m.x,m.y-135,m.x+21,m.y+105,[[0,high],[1,low]]):low);
  if(f.v.length===3){
   for(let i=1;i<=10;i++){
    const s=i/13;
    const a=add(f.v[0],mul(sub(f.v[2],f.v[0]),s)),b=add(f.v[1],mul(sub(f.v[2],f.v[1]),s));
    line(a,b,'#8b907a75',1.2);
   }
   return;
  }
  if(roof){
   for(let z=1;z<13;z++){
    const k=z/13;line(UV(f,0,k),UV(f,1,k),'#303b3d9f',1.45);
    for(let a=0;a<11;a++){
     const x=(a+((z%2)?.57:0))/11;if(x>=.99)continue;
     line(UV(f,x,k),UV(f,x,k+.077),'#3946499e',.92);
    }
   }
   line(UV(f,0,0),UV(f,1,0),'#e4d7b5c0',2.3);return;
  }
  for(let i=1;i<20;i++){
   const y=i/21;
   const c=i%4===1?'#686f5730':i%4===2?'#f1dcaa38':'#8d907a15';
   localQuad(f,0,y-.032,1,.032,c);
   line(UV(f,0,y),UV(f,1,y),'#5f655a69',1.23);
   line(UV(f,0,y-.007),UV(f,1,y-.007),'#f6e6c070',.72);
   const x=hash(i*91+f.id.length)*.77, len=.035+hash(i*7)*.14;
   line(UV(f,x,y+.025),UV(f,x+len,y+.021),'#6a6a5632',.8);
  }
  if(f.id==='front'){
   paintGlass(f,.13,.36,.18,.42);paintGlass(f,.61,.34,.21,.44);
   for(const [x,w] of [[.122,.193],[.600,.230]]){
    localQuad(f,x,.266,w,.060,'#786c55');localQuad(f,x+.006,.308,w-.012,.024,'#adb377');
    for(let i=0;i<8;i++)localQuad(f,x+.009+i*w/8,.318,w*.037,.011+hash(i*3)*.016,i%3?'#658052':'#dc7650');
   }
   localQuad(f,.015,0,.022,1,'#f0e3c5');localQuad(f,.963,0,.022,1,'#e9debe');
   localQuad(f,.372,0,.205,.743,'#ebdcc0');localQuad(f,.393,.013,.162,.711,'#87352c');
   localQuad(f,.410,.435,.114,.225,'#5b7b83');localQuad(f,.405,.095,.130,.210,'#9b4837');
   const knob=pr(UV(f,.525,.355));if(knob)circle(knob.x,knob.y,2.5,2.4,'#edc076');
  }else if(f.id==='back'){paintGlass(f,.22,.39,.22,.38);paintGlass(f,.59,.38,.21,.39);}
  else {paintGlass(f,.29,.34,.19,.42);paintGlass(f,.66,.33,.17,.42);}
  line(UV(f,0,0),UV(f,1,0),'#4f5848',3);
  line(UV(f,0,1),UV(f,1,1),'#e5dbbb',2);
 }
 const queue=[];
 const enqueue=(p,paint)=>queue.push({z:worldCam(c,p).z,paint});
 for(const f of FACES){
  if(dot(sub(c.eye,f.v[0]),outward[f.id])<=0.002)continue;
  enqueue(mul(f.v.reduce((a,b)=>add(a,b),P(0,0,0)),1/f.v.length),()=>drawFace(f));
 }
 const tree=P(5.70,0,6.45),shrubA=P(-5.35,0,-.48),shrubB=P(.85,0,-.52);
 for(const [p,kind,h,w] of [[tree,'oak',6.0,5.15],[shrubA,'shrub',.84,2.35],[shrubB,'shrub',.80,1.99]]){
  if(blocked(add(p,P(0,h*.45,0))))continue;
  enqueue(p,()=>{boxShadow(p.x+.25,p.z+.32,w*.46,w*.24);tile(art.atlas,p,h,w,atlas[kind]);});
 }
 if(!blocked(add(EN,P(0,1.5,0))))enqueue(EN,()=>{
  boxShadow(EN.x,EN.z,3.35,1.32,.29);
  const distance=dist(c.eye,add(EN,P(0,1.2,0)));
  g.save();g.globalAlpha=clamp((distance-2.75)*.28,.29,1);tile(art.engine,EN,2.65,6.44,null,-1);g.restore();
  label(s.t>=32?'REFILL':'ENGINE',pr(add(EN,P(0,3.02,0))),s.t>=32?'#acdbc3':'#ffe7af');
 });
 if(s.resident.state!=='safe'&&!blocked(add(s.resident.p,P(0,.85,0))))enqueue(s.resident.p,()=>{
  const r=s.resident,bob=!reduced&&r.moving?-Math.abs(Math.sin(r.gait))*.8:0;
  boxShadow(r.p.x,r.p.z,.31,.24,.30);tile(art.resident,r.p,1.76,.61,null,1,bob);
  label(r.state==='waiting'?'RESIDENT':'FOLLOWING',pr(add(r.p,P(0,2.03,0))));
 });
 queue.sort((a,b)=>b.z-a.z).forEach(x=>x.paint());

 const outlet=coupling(s),pump=add(EN,P(-.5,.61,1.48));
 const route=hoseRoute(pump,outlet);
 const fix=(p,i)=>P(p.x,i===0?pump.y:i===route.length-1?outlet.y:.045,p.z);
 const hose=[];
 const viewFoot=c.mode==='third'?pr(s.p):null,viewHead=c.mode==='third'?pr(add(s.p,P(0,1.85,0))):null;
 const bodyDirection=P(Math.sin(s.bodyYaw),0,Math.cos(s.bodyYaw));
 const bodySide=dot(bodyDirection,c.right),bodyForward=dot(bodyDirection,c.face);
 const cut=clamp((Math.abs(bodySide)-.58)/.29,0,1),sideMix=cut*cut*(3-2*cut);
 const facing=bodySide>=0?1:-1, displayBack=sideMix<.55;
 const side=displayBack?1:facing;
 const glove=viewFoot&&viewHead?{x:viewFoot.x+side*viewFoot.k*(displayBack?.41:.45),y:viewHead.y+(viewFoot.y-viewHead.y)*(displayBack?.403:.342)}:null;
 const actual=pr(outlet),dx=glove&&actual?glove.x-actual.x:0,dy=glove&&actual?glove.y-actual.y:0;
 for(let i=0;i<route.length-1;i++){
  const a0=fix(route[i],i),a1=fix(route[i+1],i+1);
  for(let j=0;j<=14;j++){
   const f=j/14,p=P(a0.x+(a1.x-a0.x)*f, .035+(a0.y-.035)*(1-f)**4+(a1.y-.035)*f**4,a0.z+(a1.z-a0.z)*f);
   const q=blocked(p)?null:pr(p);
   if(q&&i===route.length-2&&glove){const k=clamp((f-.54)/.46,0,1)**2;q.x+=dx*k;q.y+=dy*k;}
   hose.push(q);
  }
 }
 for(const [color,mult,dy0] of [['#3a4535',1.28,0],['#b89462',1,0],['#f1ca88',.19,-.20]]){
  for(let i=1;i<hose.length;i++){
   const a=hose[i-1],b=hose[i];if(!a||!b)continue;
   const w=clamp(b.k*.057,1.1,9);
   stroke2({x:a.x,y:a.y+w*dy0},{x:b.x,y:b.y+w*dy0},color,Math.max(.6,w*mult));
  }
 }
 for(const [i,z] of s.zones.entries()){
  if(z.heat<=4)continue;
  const direction=outward[z.surface], base=add(z.p,mul(direction,.055)),q=pr(base);
  if(!q||blocked(base))continue;
  const k=clamp(q.k*.019,.32,3.7),h=32+z.heat*.76;
  for(let j=0;j<(z.lit?8:3);j++){
   const u=mod(s.t*.50+j*.137,1),x=q.x-(u*25+Math.sin(j+u*3)*27)*k,y=q.y-(20+u*(h+62))*k,r=(10+u*39)*k;
   circle(x,y,r,r*.86,glow(x,y,r,'rgba(57,57,51,'+((1-u)*z.heat/100*.53)+')','#45474100'));
  }
  if(!z.lit)continue;
  circle(q.x,q.y,43*k,33*k,glow(q.x,q.y,46*k,'#f59a546e','#f5702600'));
  for(let j=0;j<6;j++){
   const phase=i*7+j*2.53, a=(j-2.45)*11*k,x=q.x+a,y=q.y+(4+3*Math.sin(phase))*k;
   const len=h*(.53+hash(j+i*11)*.47)*(1+(reduced?0:.17*Math.sin(s.t*8+phase)))*k, w=(11+hash(j*17+i)*7)*k;
   g.beginPath();g.moveTo(x-w,y);
   g.bezierCurveTo(x-w*1.2,y-len*.28,x-w*.77,y-len*.51,x+w*.29,y-len);
   g.bezierCurveTo(x+w*.42,y-len*.69,x+w*1.4,y-len*.36,x+w*.73,y+1);
   g.quadraticCurveTo(x,y+7*k,x-w,y);g.fillStyle=grad(x,y-len,x,y,[[0,'#f77b2500'],[.19,'#fa632599'],[.6,'#ff941d'],[1,'#ffe269']]);g.fill();
   if(j%2===0)circle(x,y-6*k,w*.47,6*k,'#ffedab');
  }
 }
 const im=art.nozzle, arm=c.mode==='first'&&im?.naturalWidth?im:null;
 function ballistic(origin,velocity,t){return add(origin,add(mul(velocity,t),P(0,-4.9*t*t,0)));}
 let handline=null;
 if(arm){
  const aim0=selection?pr(selection.p):null,flight=selection?launch(s,selection):null;
  const t=flight?Math.min(flight.t*.47,.24):0;
  const early=flight?pr(ballistic(flight.start,add(flight.v,P(0,flight.lift,0)),t)):null;
  // Aim the illustrated barrel at the early trajectory, not at an
  // independently drawn beam or a static diagonal.
  const aim=early&&early.y>-100&&early.x>-100&&early.x<W+100?early:aim0||{x:W*.50,y:H*.44};
  const sway=reduced?0:Math.sin(s.gait)*Math.min(6.8,Math.hypot(s.v.x,s.v.z)*1.3);
  const pressure=s.spraying&&!reduced?Math.sin(s.t*37)*.68:0;
  handline=linePose(aim,W,H,arm.naturalHeight/arm.naturalWidth,sway+pressure);
 }
 for(const d of s.drops){
  if(blocked(d.p))continue;
  let a=pr(d.previous),b=pr(d.p);
  if(handline){
   let t=Math.min(.23,Math.max(.043,d.duration*.43)),join=pr(ballistic(d.origin,d.startVelocity,t));
   if(!join){t=Math.min(.31,d.duration*.71);join=pr(ballistic(d.origin,d.startVelocity,t));}
   if(!join)continue;
   a=visualDrop(handline,join,a,d.previousAge,t);b=visualDrop(handline,join,b,d.age,t);
  }
  stroke2(a,b,d.fan?'#a3e6eeb0':'#7ed6ecc9',d.fan?2.4:3.8);
  if(!d.fan)stroke2(a,b,'#eaffffe0',1.05);
 }
 for(const d of s.splashes){
  if(blocked(d.p))continue;
  const q=pr(d.p);if(q){
   const r=8+(1-d.life/.27)*13;
   circle(q.x,q.y,r,r*.67,glow(q.x,q.y,r,'rgba(202,239,242,'+(d.life/.27*.67)+')','#c0f7f700'));
  }
 }
 function strokeLeg(pose){
  const hip=pr(pose.hip),knee=pr(pose.knee),ankle=pr(pose.ankle),heel=pr(pose.heel),toe=pr(pose.toe),floor=pr(pose.foot);
  if(!hip||!knee||!ankle||!heel||!toe||!floor)return;
  function seam(a,b,wa,wb,material,decorate){
   const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l<1)return;
   g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(dy,dx)-Math.PI/2);
   const b0=l*.20,b1=l*.66;
   const color=g.createLinearGradient(-wa,0,wa,0);
   for(const [at,c0] of material)color.addColorStop(at,c0);
   g.beginPath();g.moveTo(-wa,0);
   g.bezierCurveTo(-wa*.92,b0,-wb*1.02,b1,-wb,l);
   g.quadraticCurveTo(0,l+wb*.44,wb,l);
   g.bezierCurveTo(wb*1.04,b1,wa*.91,b0,wa,0);
   g.quadraticCurveTo(0,-wa*.22,-wa,0);g.fillStyle=color;g.fill();
   // Reuse the gear's cloth grain inside the articulated shape. This is
   // texture only; no old leg silhouette is stretched over the joints.
   const cloth=art.frontCrew;
   if(cloth?.naturalWidth){
    const sx=.17*cloth.naturalWidth,sy=.60*cloth.naturalHeight;
    g.save();g.clip();g.globalAlpha*=.33;
    g.drawImage(cloth,sx,sy,cloth.naturalWidth*.19,cloth.naturalHeight*.066,-wa,-1,wa*2,l+wb*.45+1);
    g.restore();
   }
   g.strokeStyle='#4e382c52';g.lineWidth=1.15;g.stroke();
   decorate?.(l,wa,wb);
   g.restore();
  }
  const tan=[[0,'#68543b'],[.24,'#93734b'],[.53,'#b39264'],[.68,'#bb9c72'],[1,'#806745']];
  const darkTan=[[0,'#645039'],[.35,'#937247'],[.66,'#ba9968'],[1,'#795f3c']];
  if(pose.foot.y<.035)circle(floor.x,floor.y+1,floor.k*.13,floor.k*.053,'#21301f52');
  const hW=hip.k*.126,kW=knee.k*.107,aW=ankle.k*.071;
  seam(hip,knee,hW,kW,tan,(l,w,k)=>{
   const fold=g.createLinearGradient(0,l*.38,0,l*.59);
   fold.addColorStop(0,'#d5bc8c2c');fold.addColorStop(.65,'#775a3f66');fold.addColorStop(1,'#be9d6821');
   g.fillStyle=fold;g.beginPath();g.moveTo(-w*.90,l*.42);g.quadraticCurveTo(0,l*.56,k*.91,l*.43);
   g.lineTo(k*.87,l*.55);g.quadraticCurveTo(0,l*.72,-w*.88,l*.53);g.closePath();g.fill();
   g.strokeStyle='#e9c79345';g.lineWidth=1.1;g.beginPath();g.moveTo(w*.72,l*.09);g.lineTo(k*.67,l*.79);g.stroke();
  });
  seam(knee,ankle,kW*1.02,aW*1.14,darkTan,(l,w,a)=>{
   const t=l*.56,b=l*.10,left=-w*.82,right=w*.82;
   g.fillStyle='#525047';g.beginPath();g.roundRect(-w*.69,0,w*1.38,l*.30,Math.min(5,w*.42));g.fill();
   g.beginPath();g.moveTo(left,t);g.quadraticCurveTo(0,t+b*.37,right,t);g.lineTo(right*.94,t+b*1.65);
   g.quadraticCurveTo(0,t+b*2.06,left*.94,t+b*1.65);g.closePath();g.fillStyle='#dfce56';g.fill();
   g.beginPath();g.moveTo(left*.98,t+b*.63);g.quadraticCurveTo(0,t+b*1.00,right*.98,t+b*.63);
   g.strokeStyle='#e9e8d0';g.lineWidth=Math.max(1.1,b*.42);g.stroke();
   g.strokeStyle='#4c403159';g.lineWidth=1.1;g.beginPath();g.moveTo(-a*.77,l*.85);g.quadraticCurveTo(0,l*.92,a*.77,l*.85);g.stroke();
  });
  // The ankle cuff and tread remain connected to the same foot, even
  // as view direction changes. The toe actually points along the stride.
  const r=clamp(floor.k*.101,2.0,21), hh=clamp(floor.k*.093,2.7,19);
  const bx=toe.x-heel.x,by=toe.y-heel.y,ell=Math.max(r*1.15,Math.hypot(bx,by)*.5+r*.41);
  const cx=(toe.x+heel.x)*.5,cy=(toe.y+heel.y)*.5-hh*.20;
  g.save();g.translate(cx,cy);
  const angle=clamp(Math.atan2(by,Math.abs(bx)||1),-.38,.38);g.rotate(bx<0?-angle:angle);
  const rubber=g.createLinearGradient(0,-hh,0,hh*.46);
  rubber.addColorStop(0,'#595751');rubber.addColorStop(.59,'#333733');rubber.addColorStop(1,'#1f2925');
  if(bx<0)g.scale(-1,1);
  g.beginPath();g.moveTo(-ell*.94,hh*.50);
  g.quadraticCurveTo(-ell*1.12,hh*.12,-ell*.73,-hh*.40);
  g.lineTo(-ell*.13,-hh*.52);g.quadraticCurveTo(ell*.14,-hh*.44,ell*.35,-hh*.16);
  g.bezierCurveTo(ell*.55,-hh*.13,ell*.91,-hh*.13,ell,hh*.22);
  g.quadraticCurveTo(ell*1.03,hh*.56,ell*.74,hh*.62);
  g.closePath();g.fillStyle=rubber;g.fill();
  g.strokeStyle='#191f1c';g.lineWidth=Math.max(1,hh*.14);g.beginPath();g.moveTo(-ell*.92,hh*.53);g.lineTo(ell*.72,hh*.60);g.stroke();
  g.strokeStyle='#a69e7a44';g.lineWidth=.85;g.beginPath();g.moveTo(-ell*.70,hh*.17);g.quadraticCurveTo(.30*ell,hh*.06,.77*ell,hh*.19);g.stroke();
  g.restore();
  stroke2(ankle,{x:floor.x,y:floor.y-hh*.27},'#3a3b35',aW*1.12);
 }
 function crewTorso(img,back,face,weight,base,head){
  if(!img?.naturalWidth||weight<.014)return;
  const height=base.y-head.y,width=(back?.86:.96)*base.k;
  if(height<12)return;
  const cut=back?.581:.608,lean=reduced?0:s.pace*bodySide*.044;
  g.save();g.globalAlpha*=weight;
  g.translate(base.x,head.y-Math.sin(s.feet.phase*Math.PI)*height*.012*s.pace);g.scale(face,1);
  g.translate(0,height*.54);g.rotate(lean);
  g.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*cut,-width*.50,-height*.54,width,height*cut+.75);
  g.restore();
 }
 if(c.mode==='third'){
  const feet=pr(s.p),hat=pr(add(s.p,P(0,1.86,0)));
  if(feet&&hat){
   boxShadow(s.p.x,s.p.z,.39,.28,.36);
   const rear=clamp((bodyForward+.26)/.52,0,1);
   const front=art.frontCrew?.naturalWidth?art.frontCrew:art.backCrew;
   const limbs=worldLegs(s.p,s.bodyYaw,s.feet,reduced?0:s.pace);
   limbs.sort((a,b)=>worldCam(c,b.foot).z-worldCam(c,a.foot).z).forEach(strokeLeg);
   crewTorso(art.backCrew,true,1,(1-sideMix)*rear,feet,hat);
   crewTorso(front,true,1,(1-sideMix)*(1-rear),feet,hat);
   crewTorso(art.crew,false,facing,sideMix,feet,hat);
   if(glove)circle(glove.x,glove.y,5,3.3,'#bab99e');
  }
 }else if(handline){
  const v=handline;
  g.save();g.translate(v.x,v.y);g.rotate(v.angle);g.scale(v.mirror,1);
  g.drawImage(arm,-v.w*v.cx,-v.h*v.cy,v.w,v.h);g.restore();
 }
 if(selection&&!look){
  const p=pr(selection.p);if(p&&p.x>=14&&p.y>=16&&p.x<W-14&&p.y<H-14){
   g.beginPath();g.arc(p.x,p.y,s.mode==='fan'?13:8,0,Math.PI*2);g.strokeStyle='#254038';g.lineWidth=3.2;g.stroke();
   g.strokeStyle=launch(s,selection).reachable?'#e6fafa':'#ffca84';g.lineWidth=1.15;g.stroke();
  }
 }
}
