import {gripAnatomy} from './arm-sprite.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const xy=(x,y)=>({x,y});
const mix=(a,b,t)=>xy(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
const add=(a,b,k=1)=>xy(a.x+b.x*k,a.y+b.y*k);
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return xy(x/d,y/d);};
const ease=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};

const gearScale=(w,h)=>Math.min(w/575,h/600);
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
  const scale=gearScale(W,H),center=xy(W*(.543+nx*.77),H*(.747+ny)),tilt=nx*.92;
  const anchor=(x,y)=>xy(center.x+(x*Math.cos(tilt)-y*Math.sin(tilt))*scale,center.y+(x*Math.sin(tilt)+y*Math.cos(tilt))*scale);
  return {center,tilt,scale,hands:[anchor(-64,62),anchor(83,41)],
   cuffs:[anchor(-91,94),anchor(113,74)],starts:[xy(center.x-197*scale,H+43*scale),xy(center.x+232*scale,H+56*scale)]};
 }
 const {extension,drawback}=pikeMotion(swing),scale=gearScale(W,H);
 const target=xy(clamp(aim.x,6*scale,W-6*scale),clamp(aim.y,6*scale,H-6*scale));
 const rest=xy(W*(.542+nx*.49),H*(.686+ny*.31)),carry=xy(W*(.748+nx*.55),H*.986);
 const tip=add(mix(rest,target,extension),xy(W*.054,H*.079),drawback);
 // Keep perspective on the shaft: the stock retreats below the frame as
 // the business end moves forward. Low strikes must not reverse the arm.
 const base=add(carry,xy(W*.0,H*.061),extension*.73+drawback*.49);
 const axis=unit(tip.x-base.x,tip.y-base.y),cross=xy(-axis.y,axis.x);
 const starts=[xy(W*(.463+nx*.74),H+49*scale),xy(W*(.797+nx*.47),H+66*scale)];
 // The grip positions are fixed on the shaft through the full swing.
 const gripAt=[.599,.282],hands=gripAt.map(a=>mix(base,tip,a));
 const cuffs=hands.map((p,i)=>{
  // Turn the wrist slightly toward the far edge of the shaft; the off
  // hand braces sideways rather than approaching in the centre of the rod.
  const bias=i===0?-.14:.23,len=Math.hypot(starts[i].x-p.x,starts[i].y-p.y);
  const dir=unit(starts[i].x-p.x+cross.x*len*bias,starts[i].y-p.y+cross.y*len*bias);
  return add(p,dir,(i===0?26:30)*scale);
 });
 return {tip,base,axis,cross,hands,cuffs,starts,extension,scale,gripAt};
}
// Camera-space turnout gear. Broad shading and a shaped cuff carry volume;
// seams remain secondary. A separate foreground surface wraps the held tool.
const rounded=p=>p.flatMap((a,i)=>[mix(a,p[(i+1)%p.length],.20),mix(a,p[(i+1)%p.length],.80)]);
const shell=(g,points,fill,edge=null,width=1)=>plate(g,rounded(rounded(points)),fill,edge,width);
const gradient=(g,a,b,stops)=>{
 const p=g.createLinearGradient(a.x,a.y,b.x,b.y);
 for(const [t,c] of stops)p.addColorStop(t,c);
 return p;
};
function cable(g,points,weight,color){
 g.beginPath();g.moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))g.lineTo(p.x,p.y);
 g.lineCap='round';g.lineJoin='round';g.lineWidth=weight;g.strokeStyle=color;g.stroke();
}
export function drawToolForearm(g,r,start,width){
 const {wrist,hand,side}=r;
 const forward=unit(wrist.x-start.x,wrist.y-start.y),normal=xy(-forward.y,forward.x);
 const sign=side===0?-1:1,elbow=add(mix(start,wrist,.36),normal,Math.min(width*.30,Math.hypot(wrist.x-start.x,wrist.y-start.y)*.23)*sign);
 const center=u=>mix(mix(start,elbow,u),mix(elbow,wrist,u),u);
 const half=u=>width*(.518-.197*u+.047*Math.sin(u*Math.PI));
 const at=(u,f)=>{
  const a=center(clamp(u-.03,0,1)),b=center(clamp(u+.03,0,1)),d=unit(b.x-a.x,b.y-a.y);
  return add(center(u),xy(-d.y,d.x),half(u)*f);
 };
 const rows=[0,.16,.35,.59,.77,.90,1];
 const points=[...rows.map(t=>at(t,-1)),...rows.slice().reverse().map(t=>at(t,1))];
 shell(g,points,gradient(g,at(.62,-1),at(.62,1),[
  [0,'#51483e'],[.16,'#795f45'],[.39,'#b69568'],[.59,'#c2a67b'],[.81,'#917451'],[1,'#554c40']
 ]),'#3f362c',width*.028);
 shell(g,[at(.08,-.93),at(.29,-.99),at(.56,-.94),at(.76,-.78),at(.64,-.48),at(.42,-.37),at(.17,-.53)],'#573f2a50');
 shell(g,[at(.09,.39),at(.28,.64),at(.51,.73),at(.70,.58),at(.63,.33),at(.43,.29),at(.22,.19)],'#f1d1a147');
 shell(g,[at(.17,-.89),at(.31,-.86),at(.52,-.65),at(.56,-.32),at(.41,-.34),at(.26,-.57)],'#493d3040');
 cable(g,[at(.16,.79),at(.38,.81),at(.57,.77),at(.78,.76)],width*.019,'#614d39a6');
 cable(g,[at(.16,.72),at(.38,.74),at(.60,.71),at(.77,.70)],width*.010,'#e7caa075');
 for(const [u,a] of [[.24,-.69],[.43,-.73],[.61,-.69]]){
  cable(g,[at(u,-.87),at(u+.037,a),at(u+.055,a+.20)],width*.018,'#68533f82');
  cable(g,[at(u+.055,a),at(u+.067,a+.16)],width*.010,'#e6bd8faa');
 }
 const cuff=(u,k)=>at(u+.026*(1-k*k),k);
 const cuffRows=(a,b)=>[-.96,-.57,0,.57,.96].map(k=>cuff(a,k)).concat([.96,.57,0,-.57,-.96].map(k=>cuff(b,k)));
 shell(g,cuffRows(.75,.906),gradient(g,at(.83,-1),at(.83,1),[[0,'#77764b'],[.46,'#bfba75'],[.59,'#d5ca7b'],[1,'#8e8352']]),'#625a44',width*.011);
 shell(g,cuffRows(.788,.854),gradient(g,at(.81,-1),at(.81,1),[[0,'#818a79'],[.44,'#cbd1bb'],[.62,'#dee1ce'],[1,'#abab8f']]));
 cable(g,[cuff(.879,-.82),cuff(.887,0),cuff(.879,.82)],width*.010,'#f1dd9e9c');
 const d=unit(hand.x-wrist.x,hand.y-wrist.y),n=xy(-d.y,d.x);
 const l=(y,f)=>add(add(wrist,d,y*width),n,f*half(1));
 shell(g,[l(-.105,-.9),l(.10,-.89),l(.16,-.66),l(.15,.68),l(.045,.90),l(-.08,.93)],'#30332c','#252822',width*.018);
 cable(g,[l(.026,-.77),l(.046,-.10),l(.046,.54)],width*.013,'#767363');
}
export function drawToolPalm(g,r){
 const {at,size}=r;
 const edge=[at(-1.24,-.255),at(-1.21,.215),at(-.76,.309),at(-.48,.423),at(-.073,.376),
  at(.172,.23),at(.23,-.13),at(.083,-.414),at(-.49,-.452),at(-.81,-.32)];
 shell(g,edge,gradient(g,at(-.61,-.45),at(-.26,.40),[[0,'#756c5a'],[.26,'#595c50'],[.56,'#464a41'],[.84,'#343b33'],[1,'#282f29']]),'#282b24',size*.036);
 shell(g,[at(-.63,-.293),at(-.351,-.37),at(-.125,-.245),at(-.19,.14),at(-.46,.23),at(-.67,.096)],'#66675a','#393e36',size*.019);
 cable(g,[at(-.63,-.234),at(-.469,-.286),at(-.247,-.254)],size*.029,'#a79b7978');
 cable(g,[at(-1.014,-.233),at(-.934,-.088),at(-.94,.17)],size*.028,'#989179');
 for(const j of [-.16,0,.15])cable(g,[at(-.76,j),at(-.704,j+.052)],size*.013,'#a193738f');
}
// Thumbs belong on the upper/interior side in this camera-space grip.
// Mirroring a cuff's local normal when the wrist crosses horizontal puts
// the thumb underneath and makes the firefighter appear to hold it upside down.
export function visibleThumb(r,openness=0){
 const {at,hand,size}=r,inside=r.side===0?1:-1;
 const top=xy(inside*(.53+.12*openness),-.85),cross=xy(.85,inside*(.53+.12*openness));
 return [mix(at(-.55,inside*.07),add(hand,top,size*.095),.16),
  add(add(hand,top,size*(.21+.078*openness)),cross,-inside*size*.082),
  add(hand,top,size*(.442+.16*openness)),
  add(add(hand,top,size*(.485+.23*openness)),cross,inside*size*.085)];
}
export function drawToolGrip(g,r,partial=false){
 const {around,fingers,size}=r,thumb=visibleThumb(r);
 if(!partial){
  const edge=[around(-.53,-.43),around(-.43,-.55),around(.31,-.51),around(.55,-.32),
   around(.51,.09),around(.34,.269),around(-.29,.304),around(-.46,.189)];
  shell(g,edge,gradient(g,around(0,-.51),around(0,.30),[[0,'#343832'],[.28,'#474b42'],[.61,'#706d5e'],[.82,'#5b6053'],[1,'#3f463d']]),'#272b26',size*.036);
  for(const [i,p] of fingers.entries()){
   const w=size*[.147,.169,.174,.143][i];
   cable(g,[mix(p[0],p[1],.56),p[1],p[2],p[3]],w,'#55594d');
   cable(g,[mix(p[0],p[1],.90),p[1],mix(p[1],p[2],.58)],w*.57,i%2?'#817e6d':'#898471');
   cable(g,[mix(p[1],p[2],.85),p[2],mix(p[2],p[3],.52)],w*.54,'#41473e');
   if(i>0){
    const prior=fingers[i-1];
    cable(g,[mix(prior[1],p[1],.53),mix(prior[2],p[2],.50)],size*.021,'#373c33cb');
   }
  }
 }else{
  // The off hand cradles the scanner; only the rim of the curled fingers
  // is exposed along its underside, never over its face.
  for(const p of fingers.slice(1,3))cable(g,[mix(p[1],p[2],.50),p[2],p[3]],size*.122,'#625f51');
 }
 // Broad web at the base, rounded thumb pad over the near knuckles.
 cable(g,thumb,size*.229,'#30362d');cable(g,thumb,size*.168,'#777264');
 cable(g,[mix(thumb[0],thumb[1],.77),thumb[1],mix(thumb[1],thumb[2],.66)],size*.077,'#a29680');
}
// The moving ladder hand opens into the reach. No display-space ring is
// dragged upward through the rungs; fingers curl again at the next contact.
export function drawToolReach(g,r,reach){
 if(reach<.18){drawToolGrip(g,r);return;}
 const {at,size}=r,h=ease((reach-.14)/.73);
 const edge=[at(-.38,-.41),at(.17,-.45),at(.45,-.30),at(.53,.10),at(.22,.36),at(-.38,.37)];
 shell(g,edge,gradient(g,at(-.17,-.41),at(.13,.37),[[0,'#747061'],[.48,'#545a4f'],[1,'#333c34']]),'#282e27',size*.032);
 for(const [i,a] of [-.315,-.104,.114,.304].entries()){
  const x=([.44,.54,.49,.36][i]+.35*h),f=a*(1+.34*h),w=size*[.192,.204,.194,.164][i];
  const points=[at(.02,a),at(.36,a*1.06),at(x,f),at(x+.052*h,f*.97)];
  cable(g,points,w+size*.049,'#333930');cable(g,points,w,'#5e6155');
  cable(g,[at(.14,a),at(.31,a*1.06),at(x-.08,f)],w*.38,'#918a75');
 }
 const thumb=visibleThumb(r,h);
 cable(g,thumb,size*.232,'#333930');cable(g,thumb,size*.176,'#726f61');
}
export function drawThermalHands(g,_im,pose,W,H,reading){
 const {center,hands,cuffs,starts,tilt,scale}=pose,c=xy(0,0);
 const axes=[xy(Math.cos(tilt),Math.sin(tilt)),xy(-Math.sin(tilt),Math.cos(tilt))];
 const grips=hands.map((h,i)=>gripAnatomy(cuffs[i],h,axes[i],(i===0?40:43)*scale,i,'thermal',i===0?-1:1));
 g.save();
 for(const i of [1,0])drawToolForearm(g,grips[i],starts[i],(i===0?77:81)*scale);
 for(const grip of grips)drawToolPalm(g,grip);
 // Support cradle and actual right-hand handle; hands do not attach to
 // the screen bezel or float against either edge of the picture.
 g.translate(center.x,center.y);g.rotate(tilt);if(scale!==1)g.scale(scale,scale);
 g.fillStyle='#141d1c';g.beginPath();g.roundRect(54,22,37,76,12);g.fill();
 const handle=g.createLinearGradient(54,20,91,20);handle.addColorStop(0,'#1b2725');handle.addColorStop(.51,'#565f50');handle.addColorStop(1,'#26322a');
 g.fillStyle=handle;g.beginPath();g.roundRect(61,24,25,61,9);g.fill();
 // A real bottom support ledge for the off hand, plus the side trigger grip.
 g.fillStyle='#272d27';g.beginPath();g.roundRect(-81,53,45,21,8);g.fill();
 g.fillStyle='#727761';g.fillRect(-74,65,29,3);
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
 for(const [i,grip] of grips.entries())drawToolGrip(g,grip,i===0);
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
 const {base,tip,axis,cross,hands,cuffs,starts,scale,extension,gripAt}=pose;
 const shaft=(t,y=0)=>add(mix(base,tip,t),cross,y*scale);
 const nose=(x,y)=>add(add(tip,axis,x*scale),cross,y*scale);
 const grips=hands.map((h,i)=>gripAnatomy(cuffs[i],h,axis,(i===0?40-extension*2:43)*scale,i,'shaft',i===0?1:-1));
 g.save();
 for(const i of [1,0])drawToolForearm(g,grips[i],starts[i],(i===0?75:82)*scale);
 for(const grip of grips)drawToolPalm(g,grip);
 const shade=g.createLinearGradient(shaft(.52,-7).x,shaft(.52,-7).y,shaft(.52,7).x,shaft(.52,7).y);
 for(const [t,c] of [[0,'#4d3228'],[.2,'#76513b'],[.44,'#c28a57'],[.62,'#a56f43'],[1,'#6b4630']])shade.addColorStop(t,c);
 plate(g,[shaft(0,-7.7),nose(-22,-4.7),nose(-22,4.7),shaft(0,7.7)],shade,'#3b3028',1.4*scale);
 // A light grain line, then the two textured bands where hands rest.
 line(g,shaft(.01,-2.0),nose(-28,-1.9),'#f0b5778c',1.0*scale);
 line(g,shaft(.18,1.5),shaft(.82,1.4),'#5a37224d',.87*scale);
 for(const [a,b] of gripAt.map(t=>[t-.095,t+.095])){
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
 for(const grip of grips)drawToolGrip(g,grip);
 g.restore();
}

export function nozzleGripPose(p,W,H){
 const scale=gearScale(W,H);
 const along=(t,r=0)=>xy(p.base.x+p.axis.x*p.length*t+p.cross.x*r*scale,p.base.y+p.axis.y*p.length*t+p.cross.y*r*scale);
 const shut=42-(p.flow||0)*19;
 const rail=[along(.13,24),along(.26,shut+17),along(.45,shut+10),along(.55,23)];
 const left=along(.66,-12),t=.44;
 const right=mix(mix(mix(rail[0],rail[1],t),mix(rail[1],rail[2],t),t),mix(mix(rail[1],rail[2],t),mix(rail[2],rail[3],t),t),t);
 const bailAxis=unit(rail[2].x-rail[1].x,rail[2].y-rail[1].y);
 const cuff=(h,dir,toolAxis,side)=>{
  const n=xy(-toolAxis.y*side,toolAxis.x*side);
  const gain=Math.max(0,.30+dir.x*n.x+dir.y*n.y);
  const away=unit(dir.x-gain*n.x,dir.y-gain*n.y);
  return add(h,away,35*scale);
 };
 const cuffs=[cuff(left,unit(-24,31),p.axis,1),cuff(right,unit(27,32),bailAxis,-1)];
 return {along,rail,bailAxis,scale,hands:[left,right],cuffs,starts:[xy(W*.435,H+58*scale),xy(W*.858,H+60*scale)]};
}

// Model the held nozzle with a real profile along its aim axis, so the
// camera sees the near body, while the forward lip feeds the stream.
export function drawNozzleHands(g,_im,p,W,H){
 const {along,rail,bailAxis,scale,hands:[left,right],cuffs,starts}=nozzleGripPose(p,W,H);
 const near=along(-.07);
 function panel(a,b,r0,r1,material){
  const q=[along(a,-r0),along(b,-r1),along(b,r1),along(a,r0)],u=along((a+b)/2,-Math.max(r0,r1)),v=along((a+b)/2,Math.max(r0,r1));
  const z=g.createLinearGradient(u.x,u.y,v.x,v.y);
  material.forEach(([k,ink])=>z.addColorStop(k,ink));
  g.beginPath();g.moveTo(q[0].x,q[0].y);for(const n of q.slice(1))g.lineTo(n.x,n.y);
  g.closePath();g.fillStyle=z;g.fill();g.strokeStyle='#171d1c';g.lineWidth=1.5*scale;g.stroke();
 }
 const black=[[0,'#181e20'],[.20,'#505958'],[.37,'#626968'],[.66,'#343a3c'],[1,'#151719']];
 const metal=[[0,'#30352f'],[.27,'#858983'],[.40,'#c1beb0'],[.68,'#777b72'],[1,'#2f3430']];
 const tan=[[0,'#4c3b20'],[.29,'#92764d'],[.48,'#b99a66'],[.70,'#6e522b'],[1,'#3d301f']];
 const grips=[gripAnatomy(cuffs[0],left,p.axis,44*scale,0,'barrel',1),gripAnatomy(cuffs[1],right,bailAxis,43*scale,1,'shaft',-1)];
 g.save();
 for(const i of [1,0])drawToolForearm(g,grips[i],starts[i],(i===0?78:82)*scale);
 g.lineCap='round';g.beginPath();g.moveTo(near.x,near.y);
 g.quadraticCurveTo(near.x+p.cross.x*22,near.y+60,W*.78,H+20);
 g.lineWidth=35*scale;g.strokeStyle='#3a362b';g.stroke();g.lineWidth=24*scale;g.strokeStyle='#897456';g.stroke();
 for(const grip of grips)drawToolPalm(g,grip);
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
 g.strokeStyle='#85928c';g.lineWidth=2.3*scale;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
 g.beginPath();g.moveTo(rail[0].x,rail[0].y);
 g.bezierCurveTo(rail[1].x,rail[1].y,rail[2].x,rail[2].y,rail[3].x,rail[3].y);
 g.lineWidth=12*scale;g.strokeStyle='#5a2a21';g.stroke();g.lineWidth=7*scale;g.strokeStyle='#bd5a3e';g.stroke();
 for(const grip of grips)drawToolGrip(g,grip);
 g.restore();
}
