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
 const movingSide=dot(s.heading,c.right),displayBack=Math.abs(movingSide)<=.74,side=displayBack?1:(movingSide<0?-1:1);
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
 for(const d of s.drops){
  if(blocked(d.p))continue;
  if(c.mode==='first'&&dist(d.p,s.p)<1.7)continue;
  const a=pr(d.previous),b=pr(d.p);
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
 function paintCrew(img,back,face){
  const foot=pr(s.p),head=pr(add(s.p,P(0,1.85,0)));if(!img?.naturalWidth||!foot||!head)return;
  const hi=foot.y-head.y,wi=(back?.86:.96)*foot.k;
  if(!s.feet.moving||reduced||hi<36){tile(img,s.p,1.85,back?.86:.96,null,face);return;}
  const iw=img.naturalWidth,ih=img.naturalHeight,cut=back?.584:.605;
  const legs=back?[[[.27,.555,.195],[.20,.748,.17],[.13,.914,.123],[.137,1,.135]],[[.63,.555,.195],[.66,.748,.185],[.69,.916,.14],[.733,1,.185]]]:
   [[[.32,.56,.174],[.21,.75,.14],[.09,.91,.101],[.114,1,.127]],[[.63,.56,.15],[.78,.75,.158],[.84,.915,.11],[.87,1,.138]]];
  function tri(src,dst){
   const [a,b,d]=src,[i,j,k]=dst,ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y,T=ux*vy-uy*vx;
   if(!T)return;
   const A=((j.x-i.x)*vy-(k.x-i.x)*uy)/T,B=((k.x-i.x)*ux-(j.x-i.x)*vx)/T;
   const C=((j.y-i.y)*vy-(k.y-i.y)*uy)/T,D=((k.y-i.y)*ux-(j.y-i.y)*vx)/T;
   g.save();g.beginPath();g.moveTo(i.x,i.y);g.lineTo(j.x,j.y);g.lineTo(k.x,k.y);g.closePath();g.clip();
   g.transform(A,C,B,D,i.x-A*a.x-B*a.y,i.y-C*a.x-D*a.y);g.drawImage(img,0,0);g.restore();
  }
  const pairs=s.feet.feet.map((q,i)=>({i,q:pr(P(q.x/29,q.y/29,q.z/29)),lift:q.y})).filter(x=>x.q).sort((a,b)=>b.q.z-a.q.z);
  for(const {i,q:boot,lift} of pairs){
   // Foot locks are world-space. Keep the projected drawing within the
   // rig's usable stride envelope when the camera looks along that stride.
   const q={x:clamp(boot.x,foot.x-wi*.53,foot.x+wi*.53),y:clamp(boot.y,foot.y-hi*.18,foot.y+hi*.095)};
   const m=legs[i], hip={x:foot.x+(m[0][0]-.5)*wi*face,y:head.y+hi*m[0][1]};
   const ankle={x:q.x-(back?0:.05*wi*face),y:q.y-hi*.081},knee={x:(hip.x+ankle.x)*.5+face*lift*.29,y:(hip.y+ankle.y)*.5-hi*.022};
   const centers=[hip,knee,ankle,q],src=m.map(([x,y,w])=>[{x:(x-w)*iw,y:y*ih},{x:(x+w)*iw,y:y*ih}]);
   const dest=m.map(([, ,w],n)=>[{x:centers[n].x-w*wi*face,y:centers[n].y},{x:centers[n].x+w*wi*face,y:centers[n].y}]);
   for(let n=0;n<3;n++){
    tri([src[n][0],src[n][1],src[n+1][1]],[dest[n][0],dest[n][1],dest[n+1][1]]);
    tri([src[n][0],src[n+1][1],src[n+1][0]],[dest[n][0],dest[n+1][1],dest[n+1][0]]);
   }
  }
  g.save();g.translate(foot.x,head.y-Math.sin(s.feet.phase*Math.PI)*hi*.01);g.scale(face,1);
  g.drawImage(img,0,0,iw,ih*cut,-wi*.5,0,wi,hi*cut+.6);g.restore();
 }
 if(c.mode==='third'){
  const feet=pr(s.p),hat=pr(add(s.p,P(0,1.86,0)));
  if(feet&&hat){
   boxShadow(s.p.x,s.p.z,.39,.28,.36);
   const dir=dot(s.heading,c.right);
   const body=dir<-.74||dir>.74?art.crew:art.backCrew;
   paintCrew(body,body===art.backCrew,body===art.crew&&dir<0?-1:1);
   if(glove)circle(glove.x,glove.y,5,3.3,'#bab99e');
  }
 }else if(art.nozzle?.naturalWidth){
  const target=selection&&pr(selection.p),qx=target?.x??W*.50,qy=target?.y??H*.43,sway=reduced?0:Math.sin(s.gait)*Math.min(7,Math.hypot(s.v.x,s.v.z)*1.2);
  const x=W*.565+(qx-W*.51)*.18+sway,y=H*.72+(qy-H*.53)*.25+Math.abs(sway)*.27;
  const im=art.nozzle,w=W*.49,h=w*im.naturalHeight/im.naturalWidth;
  if(s.spraying&&selection){
   const b=launch(s,selection),t=Math.min(.13,b.t*.43);
   const meet=pr(add(b.start,add(mul(b.v,t),P(0,b.lift*t-4.9*t*t,0))))||target;
   if(meet)for(let i=-1;i<=1;i++){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(meet.x-x)*.47,y+(meet.y-y)*.5+i*6,meet.x,meet.y+i*7);
    g.strokeStyle=i===0?'#e0fbffd5':'#a1dff2a0';g.lineWidth=i===0?3.4:2.1;g.lineCap='round';g.stroke();
   }
  }
  g.save();g.translate(x,y);g.rotate(clamp((qy-H*.5)/H*.25,-.145,.14));g.drawImage(im,-w*.066,-h*.204,w,h);g.restore();
 }
 if(selection&&!look){
  const p=pr(selection.p);if(p&&p.x>=14&&p.y>=16&&p.x<W-14&&p.y<H-14){
   g.beginPath();g.arc(p.x,p.y,s.mode==='fan'?13:8,0,Math.PI*2);g.strokeStyle='#254038';g.lineWidth=3.2;g.stroke();
   g.strokeStyle=launch(s,selection).reachable?'#e6fafa':'#ffca84';g.lineWidth=1.15;g.stroke();
  }
 }
}
