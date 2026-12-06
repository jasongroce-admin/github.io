import {drawClimbGlove} from '../glove-art.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const xy=(x,y)=>({x,y});
function sleeve(g,a,b,n){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,px=dy/d,py=-dx/d;
 const c=g.createLinearGradient(b.x-px*n/2,b.y-py*n/2,b.x+px*n/2,b.y+py*n/2);
 for(const [s,v] of [[0,'#484038'],[.25,'#776650'],[.57,'#b49f7f'],[.84,'#8c785b'],[1,'#4c4136']])c.addColorStop(s,v);
 g.lineCap='round';
 g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle='#352d29';g.lineWidth=n+4;g.stroke();
 g.strokeStyle=c;g.lineWidth=n;g.stroke();
 for(const [t,width,color] of [[.87,11,'#778052'],[.89,6,'#dcdfaa'],[.93,4,'#bbbca4']]){
  const x=a.x+t*dx,y=a.y+t*dy;
  g.lineCap='butt';g.beginPath();g.moveTo(x-px*n*.47,y-py*n*.47);g.lineTo(x+px*n*.47,y+py*n*.47);
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
}
function glove(g,im,side,hand,wrist){
 if(drawClimbGlove(g,im,side,hand,wrist,.25))return;
 g.fillStyle='#37403c';g.beginPath();g.ellipse(hand.x,hand.y,24,29,side===0?.25:-.25,0,Math.PI*2);g.fill();
}
export function handPose(tool,aim,W,H,swing=0){
 // The forearms originate below the viewer; neither a backward hand nor
 // a floating instrument can enter the upper half of the sight picture.
 const nx=clamp((aim.x/W-.5)*.24,-.102,.102),ny=clamp((aim.y/H-.5)*.13,-.06,.06);
 if(tool==='thermal'){
  const center=xy(W*(.574+nx),H*(.769+ny));
  return {center,hands:[xy(center.x-84,center.y+32),xy(center.x+73,center.y+43)],
   cuffs:[xy(center.x-115,center.y+79),xy(center.x+110,center.y+83)]};
 }
 const up=clamp(swing,0,1),base=xy(W*.77,H*.99),tip=xy(base.x+(aim.x-base.x)*(.37+.60*up),H*.52+(aim.y-H*.52)*up);
 return {tip,base,hands:[xy(base.x*.42+tip.x*.58,base.y*.42+tip.y*.58),xy(base.x*.79+tip.x*.21,base.y*.79+tip.y*.21)]};
}
export function drawThermalHands(g,im,pose,W,H,reading){
 const {center:c,hands, cuffs}=pose;
 g.save();
 for(const i of [0,1])sleeve(g,xy(W*(i?.78:.39),H*1.05),cuffs[i],57);
 const hull=g.createLinearGradient(c.x,c.y-51,c.x,c.y+66);
 hull.addColorStop(0,'#656b61');hull.addColorStop(.33,'#343d39');hull.addColorStop(1,'#151e1f');
 g.fillStyle=hull;g.beginPath();g.roundRect(c.x-84,c.y-52,168,122,18);g.fill();
 g.strokeStyle='#141d1c';g.lineWidth=4;g.stroke();
 g.fillStyle='#a59d55';g.fillRect(c.x-78,c.y-24,9,60);g.fillRect(c.x+69,c.y-24,9,60);
 const screen=g.createLinearGradient(c.x,c.y-40,c.x,c.y+36);
 screen.addColorStop(0,'#4b435d');screen.addColorStop(1,'#201f32');
 g.fillStyle=screen;g.beginPath();g.roundRect(c.x-65,c.y-40,130,79,6);g.fill();
 g.strokeStyle='#aba894';g.lineWidth=2;g.stroke();
 g.fillStyle=reading?.strength>0?'#f9ae5f':'#a9ccdc';
 g.font='bold 10px system-ui';g.textAlign='left';g.fillText('THERMAL',c.x-54,c.y-24);
 if(reading?.strength>0){
  const a=g.createRadialGradient(c.x,c.y+4,0,c.x,c.y+4,30);
  a.addColorStop(0,'#fff1aa');a.addColorStop(.43,'#e9854acc');a.addColorStop(1,'#7e3d7800');
  g.fillStyle=a;g.fillRect(c.x-34,c.y-20,68,58);
 }
 g.strokeStyle='#e7ebc781';g.beginPath();g.moveTo(c.x-5,c.y+5);g.lineTo(c.x+5,c.y+5);g.moveTo(c.x,c.y);g.lineTo(c.x,c.y+10);g.stroke();
 g.fillStyle='#939a75';g.beginPath();g.roundRect(c.x-8,c.y+48,16,11,4);g.fill();
 for(const i of [0,1])glove(g,im,i,hands[i],cuffs[i]);
 g.restore();
}
export function drawPikeHands(g,im,pose,W,H){
 const {base,tip,hands}=pose,starts=[xy(W*.48,H*1.06),xy(W*.84,H*1.07)];
 g.save();
 for(const i of [0,1])sleeve(g,starts[i],xy(hands[i].x+(i?23:-26),hands[i].y+41),47);
 g.lineCap='round';g.beginPath();g.moveTo(base.x,base.y);g.lineTo(tip.x,tip.y);
 g.strokeStyle='#4a3528';g.lineWidth=12;g.stroke();g.strokeStyle='#9c754b';g.lineWidth=7;g.stroke();
 g.lineWidth=10;g.strokeStyle='#747d78';g.beginPath();g.moveTo(tip.x+12,tip.y-6);
 g.quadraticCurveTo(tip.x-1,tip.y-9,tip.x-6,tip.y+10);g.stroke();
 for(const i of [0,1])glove(g,im,i,hands[i],starts[i]);
 g.restore();
}

// Model the held nozzle with a real profile along its aim axis, so the
// camera sees the near body, while the forward lip feeds the stream.
export function drawNozzleHands(g,im,p,W,H){
 const along=(t,r=0)=>xy(p.base.x+p.axis.x*p.length*t+p.cross.x*r,p.base.y+p.axis.y*p.length*t+p.cross.y*r);
 const near=along(-.07),left=along(.59,-19),right=along(.16,19);
 const cuffs=[xy(left.x-19,left.y+49),xy(right.x+38,right.y+45)],starts=[xy(W*.42,H*1.07),xy(W*.83,H*1.08)];
 function panel(a,b,r0,r1,material){
  const q=[along(a,-r0),along(b,-r1),along(b,r1),along(a,r0)],u=along((a+b)/2,-Math.max(r0,r1)),v=along((a+b)/2,Math.max(r0,r1));
  const z=g.createLinearGradient(u.x,u.y,v.x,v.y);
  material.forEach(([k,ink])=>z.addColorStop(k,ink));
  g.beginPath();g.moveTo(q[0].x,q[0].y);for(const n of q.slice(1))g.lineTo(n.x,n.y);
  g.closePath();g.fillStyle=z;g.fill();g.strokeStyle='#171d1c';g.lineWidth=1.5;g.stroke();
 }
 const black=[[0,'#181e20'],[.20,'#505958'],[.37,'#626968'],[.66,'#343a3c'],[1,'#151719']];
 const metal=[[0,'#30352f'],[.27,'#858983'],[.40,'#c1beb0'],[.68,'#777b72'],[1,'#2f3430']];
 const tan=[[0,'#4c3b20'],[.29,'#92764d'],[.48,'#b99a66'],[.70,'#6e522b'],[1,'#3d301f']];
 g.save();
 for(const i of [0,1])sleeve(g,starts[i],cuffs[i],58);
 g.lineCap='round';g.beginPath();g.moveTo(near.x,near.y);
 g.quadraticCurveTo(near.x+p.cross.x*22,near.y+60,W*.78,H+20);
 g.lineWidth=35;g.strokeStyle='#3a362b';g.stroke();g.lineWidth=24;g.strokeStyle='#897456';g.stroke();
 panel(-.16,.08,25,24,tan);
 panel(.04,.29,29,27,black);
 panel(.28,.46,22,22,metal);
 for(const t of [.31,.36,.41])panel(t,t+.014,22.4,22.4,black);
 panel(.445,.83,22,15,black);
 for(const t of [.57,.70,.78])panel(t,t+.026,20-(t-.6)*17,20-(t-.6)*17,black);
 panel(.822,.961,15.5,13.3,metal);
 panel(.946,1,14.3,14.3,black);
 // The forward lip is an edge, not a circle looking back at the camera.
 const a=along(.994,-12),b=along(.994,12);
 g.strokeStyle='#85928c';g.lineWidth=2.3;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
 const rail=[along(.13,24),along(.30,48),along(.49,40),along(.53,23)];
 g.beginPath();g.moveTo(rail[0].x,rail[0].y);
 g.bezierCurveTo(rail[1].x,rail[1].y,rail[2].x,rail[2].y,rail[3].x,rail[3].y);
 g.lineWidth=12;g.strokeStyle='#5a2a21';g.stroke();g.lineWidth=7;g.strokeStyle='#bd5a3e';g.stroke();
 glove(g,im,0,left,cuffs[0]);glove(g,im,1,right,cuffs[1]);
 g.restore();
}
