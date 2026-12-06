import {drawTurnoutSleeve,gripAnatomy,drawGripPalm,drawGripFingers} from './arm-sprite.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const xy=(x,y)=>({x,y});
const mix=(a,b,t)=>xy(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
const add=(a,b,k=1)=>xy(a.x+b.x*k,a.y+b.y*k);
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return xy(x/d,y/d);};
const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};

export function pikeMotion(value){
 // Legacy renderers may still pass a swing amplitude. The newer timeline
 // allows a distinct draw-back and recovery rather than one sine sweep.
 if(typeof value==='number')return {extension:clamp(value,0,1),drawback:0};
 const p=value?.progress;
 if(p==null||!Number.isFinite(p))return {extension:0,drawback:0};
 // First contact mirrors the room simulation's (.42-.19)/.42.
 const hit=.55;
 const drawback=value.reduced?0:p<.25?ease(p/.25):1-ease((p-.25)/.24);
 const extension=p<.24?0:p<hit?ease((p-.24)/(hit-.24)):
  1-ease((p-hit)/(1-hit));
 return {extension,drawback};
}

export function handPose(tool,aim,W,H,swing=0){
 // The forearms originate below the viewer; neither a backward hand nor
 // a floating instrument can enter the upper half of the sight picture.
 const nx=clamp((aim.x/W-.5)*.24,-.102,.102),ny=clamp((aim.y/H-.5)*.13,-.06,.06);
 if(tool==='thermal'){
  const center=xy(W*(.558+nx*.83),H*(.748+ny)),tilt=nx*.82;
  const anchor=(x,y)=>xy(center.x+x*Math.cos(tilt)-y*Math.sin(tilt),center.y+x*Math.sin(tilt)+y*Math.cos(tilt));
  return {center,tilt,hands:[anchor(-62,62),anchor(82,39)],
   cuffs:[anchor(-85,92),anchor(106,72)],starts:[xy(W*.382,H*1.096),xy(W*.81,H*1.095)]};
 }
 const {extension,drawback}=pikeMotion(swing),scale=Math.min(W/1120,H/600);
 const target=xy(clamp(aim.x,6*scale,W-6*scale),clamp(aim.y,6*scale,H-6*scale));
 const rest=xy(W*(.542+nx*.49),H*(.686+ny*.31)),carry=xy(W*(.748+nx*.55),H*.986);
 const tip=add(mix(rest,target,extension),xy(W*.054,H*.079),drawback);
 // Keep perspective on the shaft: the stock retreats below the frame as
 // the business end moves forward. Low strikes must not reverse the arm.
 const base=add(carry,xy(W*.0,H*.061),extension*.73+drawback*.49);
 const axis=unit(tip.x-base.x,tip.y-base.y),cross=xy(-axis.y,axis.x);
 const starts=[xy(W*(.417+nx*.42),H*1.073),xy(W*(.799+nx*.49),H*1.096)];
 const hands=[mix(base,tip,.645-extension*.115),mix(base,tip,.292-extension*.062)];
 const cuffs=hands.map((p,i)=>{
  // Turn the wrist slightly toward the far edge of the shaft; the off
  // hand braces sideways rather than approaching in the centre of the rod.
  const bias=i===0?-.14:.23,len=Math.hypot(starts[i].x-p.x,starts[i].y-p.y);
  const dir=unit(starts[i].x-p.x+cross.x*len*bias,starts[i].y-p.y+cross.y*len*bias);
  return add(p,dir,(i===0?26:30)*scale);
 });
 return {tip,base,axis,cross,hands,cuffs,starts,extension,scale};
}
export function drawThermalHands(g,_im,pose,W,H,reading){
 const {center,hands,cuffs,starts,tilt}=pose,c=xy(0,0);
 const axes=[xy(Math.cos(tilt),Math.sin(tilt)),xy(-Math.sin(tilt),Math.cos(tilt))];
 const grips=hands.map((h,i)=>gripAnatomy(cuffs[i],h,axes[i],i===0?35:39,i,'thermal'));
 g.save();
 for(const i of [1,0])drawTurnoutSleeve(g,starts[i],cuffs[i],i===0?73:79,i);
 for(const grip of grips)drawGripPalm(g,grip);
 // Support cradle and actual right-hand handle; hands do not attach to
 // the screen bezel or float against either edge of the picture.
 g.translate(center.x,center.y);g.rotate(tilt);
 g.fillStyle='#141d1c';g.beginPath();g.roundRect(54,22,37,76,12);g.fill();
 const handle=g.createLinearGradient(54,20,91,20);handle.addColorStop(0,'#1b2725');handle.addColorStop(.51,'#565f50');handle.addColorStop(1,'#26322a');
 g.fillStyle=handle;g.beginPath();g.roundRect(61,24,25,61,9);g.fill();
 const hull=g.createLinearGradient(c.x,c.y-51,c.x,c.y+66);
 hull.addColorStop(0,'#656b61');hull.addColorStop(.33,'#343d39');hull.addColorStop(1,'#151e1f');
 g.fillStyle=hull;g.beginPath();g.roundRect(c.x-84,c.y-52,168,122,18);g.fill();
 g.strokeStyle='#141d1c';g.lineWidth=4;g.stroke();
 g.fillStyle='#798278';g.beginPath();g.roundRect(-79,-48,158,13,6);g.fill();
 g.fillStyle='#a8b195';g.fillRect(-70,-49,137,2);
 g.strokeStyle='#353f39';g.lineWidth=2;
 g.beginPath();g.moveTo(-75,-35);g.lineTo(-75,41);g.lineTo(-64,58);g.stroke();
 for(const offset of [-.5,.2,.9]){
  g.fillStyle='#252d2a';g.fillRect(65,-21+offset*18,9,3);
 }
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
 for(const off of [-23,0,23]){g.fillStyle=off?'#656e60':'#a6ad81';g.beginPath();g.roundRect(off-7,48,14,10,3);g.fill();}
 g.restore();
 for(const grip of grips)drawGripFingers(g,grip);
}
function plate(g,points,fill,edge='#252a2a',width=1.3){
 g.beginPath();g.moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))g.lineTo(p.x,p.y);
 g.closePath();g.fillStyle=fill;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
}
function line(g,a,b,stroke,width){
 g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
}
export function drawPikeHands(g,_im,pose,_W,_H){
 const {base,tip,axis,cross,hands,cuffs,starts,scale,extension}=pose;
 const shaft=(t,y=0)=>add(mix(base,tip,t),cross,y*scale);
 const nose=(x,y)=>add(add(tip,axis,x*scale),cross,y*scale);
 const grips=hands.map((h,i)=>gripAnatomy(cuffs[i],h,axis,(i===0?32-extension*2:37)*scale,i,'shaft',i===0?1:-1));
 g.save();
 for(const i of [1,0])drawTurnoutSleeve(g,starts[i],cuffs[i],(i===0?71:82)*scale,i);
 for(const grip of grips)drawGripPalm(g,grip);
 const shade=g.createLinearGradient(shaft(.52,-7).x,shaft(.52,-7).y,shaft(.52,7).x,shaft(.52,7).y);
 for(const [t,c] of [[0,'#4d3228'],[.2,'#76513b'],[.44,'#c28a57'],[.62,'#a56f43'],[1,'#6b4630']])shade.addColorStop(t,c);
 plate(g,[shaft(0,-7.7),nose(-22,-4.7),nose(-22,4.7),shaft(0,7.7)],shade,'#3b3028',1.4*scale);
 // A light grain line, then the two textured bands where hands rest.
 line(g,shaft(.01,-2.0),nose(-28,-1.9),'#f0b5778c',1.0*scale);
 line(g,shaft(.18,1.5),shaft(.82,1.4),'#5a37224d',.87*scale);
 for(const [a,b] of [[.11,.32],[.48,.70]]){
  plate(g,[shaft(a,-7.1),shaft(b,-6.1),shaft(b,6.1),shaft(a,7.1)],'#353932','#242923',1.15*scale);
  for(let j=1;j<7;j++){
   const t=a+(b-a)*j/7;
   line(g,shaft(t,-5.4),shaft(t+.007,5.2),j%2?'#878e777a':'#1f2521',1.25*scale);
  }
 }
 const steel=g.createLinearGradient(nose(-18,-8).x,nose(-18,-8).y,nose(-10,12).x,nose(-10,12).y);
 for(const [t,c] of [[0,'#d0d6c7'],[.22,'#a1ada7'],[.55,'#768788'],[.82,'#526263'],[1,'#3c4849']])steel.addColorStop(t,c);
 plate(g,[nose(-32,-6),nose(-14,-8),nose(-6,-5),nose(-8,6),nose(-31,6.7)],steel,'#303c3b',1.3*scale);
 // The pike's pointed nose meets the reticle; the curved pull hook is
 // offset to one side and does not masquerade as the impact point.
 plate(g,[nose(-18,-7),nose(-8,-9),nose(0,0),nose(-10,8),nose(-22,6),
  nose(-26,13),nose(-22,22),nose(-30,23),nose(-34,13),nose(-30,1)],steel,'#253635',1.45*scale);
 plate(g,[nose(-8,-9),nose(0,0),nose(-11,-2),nose(-20,-6)],'#d9ddd0a8',null);
 line(g,nose(-28,5.5),nose(-14,4.8),'#d6ddd084',.95*scale);
 for(const x of [-16,-26]){
  const r=nose(x,.6);g.fillStyle='#465750';g.beginPath();g.arc(r.x,r.y,1.85*scale,0,Math.PI*2);g.fill();
  line(g,add(r,cross,-.66*scale),add(r,cross,.66*scale),'#b8c4b7',.75*scale);
 }
 for(const grip of grips)drawGripFingers(g,grip);
 g.restore();
}

export function nozzleGripPose(p,W,H){
 const along=(t,r=0)=>xy(p.base.x+p.axis.x*p.length*t+p.cross.x*r,p.base.y+p.axis.y*p.length*t+p.cross.y*r);
 const shut=42-(p.flow||0)*19;
 const rail=[along(.13,24),along(.26,shut+17),along(.45,shut+10),along(.55,23)];
 const left=along(.66,-12),t=.44;
 const right=mix(mix(mix(rail[0],rail[1],t),mix(rail[1],rail[2],t),t),mix(mix(rail[1],rail[2],t),mix(rail[2],rail[3],t),t),t);
 const bailAxis=unit(rail[2].x-rail[1].x,rail[2].y-rail[1].y);
 const cuff=(h,dir,toolAxis,side)=>{
  const n=xy(-toolAxis.y*side,toolAxis.x*side);
  const gain=Math.max(0,.30+dir.x*n.x+dir.y*n.y);
  const away=unit(dir.x-gain*n.x,dir.y-gain*n.y);
  return add(h,away,35);
 };
 const cuffs=[cuff(left,unit(-24,31),p.axis,1),cuff(right,unit(27,32),bailAxis,-1)];
 return {along,rail,bailAxis,hands:[left,right],cuffs,starts:[xy(W*.41,H*1.12),xy(W*.86,H*1.11)]};
}

// Model the held nozzle with a real profile along its aim axis, so the
// camera sees the near body, while the forward lip feeds the stream.
export function drawNozzleHands(g,_im,p,W,H){
 const {along,rail,bailAxis,hands:[left,right],cuffs,starts}=nozzleGripPose(p,W,H);
 const near=along(-.07);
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
 const grips=[gripAnatomy(cuffs[0],left,p.axis,38,0,'barrel',1),gripAnatomy(cuffs[1],right,bailAxis,39,1,'shaft',-1)];
 g.save();
 for(const i of [1,0])drawTurnoutSleeve(g,starts[i],cuffs[i],i===0?79:82,i);
 g.lineCap='round';g.beginPath();g.moveTo(near.x,near.y);
 g.quadraticCurveTo(near.x+p.cross.x*22,near.y+60,W*.78,H+20);
 g.lineWidth=35;g.strokeStyle='#3a362b';g.stroke();g.lineWidth=24;g.strokeStyle='#897456';g.stroke();
 for(const grip of grips)drawGripPalm(g,grip);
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
 g.beginPath();g.moveTo(rail[0].x,rail[0].y);
 g.bezierCurveTo(rail[1].x,rail[1].y,rail[2].x,rail[2].y,rail[3].x,rail[3].y);
 g.lineWidth=12;g.strokeStyle='#5a2a21';g.stroke();g.lineWidth=7;g.strokeStyle='#bd5a3e';g.stroke();
 for(const grip of grips)drawGripFingers(g,grip);
 g.restore();
}
