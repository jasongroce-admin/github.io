// Turnout kit shared across three first-person tools. Paint the palm behind
// the instrument, then paint just the fingers/thumb that overlap its surface.
const pt=(x,y)=>({x,y}),add=(a,b,f=1)=>pt(a.x+b.x*f,a.y+b.y*f);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,f)=>pt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
const dot=(a,b)=>a.x*b.x+a.y*b.y;
export function armLine(elbow,wrist){
 const dx=wrist.x-elbow.x,dy=wrist.y-elbow.y,len=Math.max(1,Math.hypot(dx,dy));
 return {angle:Math.atan2(dy,dx),length:len};
}
export function glovedContact(wrist,hand,size,mirror=false){
 const p=armLine(wrist,hand);
 return {angle:p.angle,length:clamp(p.length+size*.52,size*.86,size*1.75),height:size*1.02,mirror,anchorX:.79,anchorY:.61};
}
const norm=(a,b)=>{
 const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1;return pt(x/d,y/d);
};
const path=(g,points,close=false)=>{
 g.beginPath();g.moveTo(points[0].x,points[0].y);
 for(const p of points.slice(1))g.lineTo(p.x,p.y);
 if(close)g.closePath();
};
const ink=(g,points,color,width)=>{
 path(g,points);g.lineJoin='round';g.lineCap='round';g.strokeStyle=color;g.lineWidth=width;g.stroke();
};
const material=(g,a,b,stops)=>{
 const gr=g.createLinearGradient(a.x,a.y,b.x,b.y);
 for(const [t,color] of stops)gr.addColorStop(t,color);
 return gr;
};
// Small capsules are wrapped once for rounded, recognizable gloves,
// without a canned texture or the hole of a closed fist drawn in midair.
const soften=ps=>ps.flatMap((a,i)=>[mix(a,ps[(i+1)%ps.length],.22),mix(a,ps[(i+1)%ps.length],.78)]);
function cut(g,points,fill,outline=null,width=1){
 path(g,soften(points),true);g.fillStyle=fill;g.fill();
 if(outline){g.strokeStyle=outline;g.lineWidth=width;g.lineJoin='round';g.stroke();}
}
export function turnoutArmPose(start,wrist,size,side){
 const forward=norm(start,wrist),out=pt(-forward.y,forward.x);
 const bend=Math.min(30,size*.48,armLine(start,wrist).length*.26)*(side===0?-1:1);
 const elbow=add(mix(start,wrist,.44),out,bend);
 const center=t=>mix(mix(start,elbow,t),mix(elbow,wrist,t),t);
 const axis=norm(elbow,wrist),cross=pt(-axis.y,axis.x);
 const seam=t=>{
  const a=center(Math.max(0,t-.012)),b=center(Math.min(1,t+.012)),u=norm(a,b);
  return pt(-u.y,u.x);
 };
 const width=t=>size*(.531-.205*t+.048*Math.sin(t*Math.PI)+.017*Math.sin(t*3.8*Math.PI));
 const at=(t,k)=>add(center(t),seam(t),width(t)*k);
 return {elbow,axis,cross,center,at,width};
}
export function drawTurnoutSleeve(g,start,wrist,size,side){
 const arm=turnoutArmPose(start,wrist,size,side),{at,axis,cross,width}=arm,t=[0,.19,.38,.57,.76,.89,1];
 const bow=(t,k)=>at(t+.013*(1-k*k),k);
 const ends=(a,b,f=1)=>[-f,-f*.59,0,f*.59,f].map(x=>bow(a,x)).concat([f,f*.59,0,-f*.59,-f].map(x=>bow(b,x)));
 cut(g,[...t.map(p=>at(p,-1)),...t.slice().reverse().map(p=>at(p,1))],
  material(g,at(.60,-1),at(.60,1),[[0,'#514637'],[.19,'#7b674a'],[.47,'#aa8c60'],[.66,'#ac9066'],[1,'#6e5b45']]),'#332e24',1.9);
 cut(g,[at(.05,-.95),at(.32,-.91),at(.67,-.94),at(.81,-.72),at(.47,-.46),at(.23,-.47)],'#47372862');
 cut(g,[at(.10,.17),at(.35,.34),at(.69,.53),at(.75,.70),at(.43,.61),at(.19,.45)],'#ead1a43d');
 ink(g,t.slice(0,-1).map(x=>at(x,.76)),'#6a5742',1.5);
 ink(g,t.slice(0,-1).map(x=>at(x,.70)),'#d6b68459',.8);
 ink(g,[at(.32,-.92),at(.36,-.55),at(.41,-.28)],'#5144368c',1.6);
 ink(g,[at(.35,-.90),at(.40,-.55),at(.45,-.28)],'#e2c18a56',1);
 for(const u of [.19,.37,.55,.68]){
  ink(g,[at(u,-.63),at(u+.020,-.45),at(u+.030,-.29)],'#ddba8650',1.15);
  ink(g,[at(u+.030,-.47),at(u+.040,-.31),at(u+.045,-.22)],'#4a3d3148',.85);
 }
 for(let i=1;i<=9;i++)ink(g,[at(i*.072,.72),at(i*.072+.014,.729)],'#97826a',.65);
 // Reflective cuff, wrist gauntlet underneath, and soft padded fabric.
 cut(g,ends(.775,.925,1.0),material(g,at(.86,-1),at(.86,1),[[0,'#727646'],[.39,'#b7b86c'],[.61,'#d4d18c'],[1,'#78784c']]),'#5f5b41',1.1);
 cut(g,ends(.811,.87,.98),material(g,at(.85,-1),at(.85,1),[[0,'#707b71'],[.45,'#b6c0b5'],[.66,'#cbd0b7'],[1,'#949d83']]));
 ink(g,[at(.896,-.89),at(.896,.89)],'#f9e3b260',1);
 const collar=(f,k)=>add(add(wrist,axis,size*f),cross,width(1)*k);
 cut(g,[collar(-.077,-.94),collar(.098,-.87),collar(.105,.87),collar(-.077,.94)],'#292c27','#252722',1.25);
 ink(g,[collar(.016,-.71),collar(.016,.69)],'#828273',1);
}
export function gripAnatomy(wrist,hand,toolAxis,size,side,kind='shaft',contactSide=null){
 const arm=norm(wrist,hand),knuckleSide=pt(-arm.y,arm.x);
 const across=pt(-toolAxis.y,toolAxis.x);
 const wrapSign=contactSide??(dot(across,arm)>=0?1:-1),wrap=pt(across.x*wrapSign,across.y*wrapSign);
 const iron=kind==='barrel'?.28:kind==='thermal'?.22:.31;
 const at=(x,y)=>add(add(hand,arm,size*x),knuckleSide,size*y);
 const around=(along,across)=>add(add(hand,toolAxis,size*along),wrap,across*size);
 const fingers=[-.345,-.115,.111,.331].map((t,i)=>{
  const n=side===0?i:3-i,len=[.80,1,.95,.68][n],shape=kind==='thermal'?.88:1;
  return [around(t-.055,-.43),around(t,-.14),around(t+.045,iron*len*shape),around(t+.112,iron*len*shape-.04)];
 });
 // Opposite the four curled fingers, the thumb is a separate fleshy
 // branch with its base attached to the palm rather than to the tool.
 const tv=side===0?1:-1;
 const thumb=[at(-.61,tv*.21),at(-.36,tv*.45),at(-.13,tv*.46),at(.02,tv*.32)];
 return {at,around,arm,wrap,fingers,thumb,side,size,wrist,hand};
}
export function drawGripPalm(g,r){
 const {at,size}=r;
 const outline=[at(-1.12,-.27),at(-1.05,.25),at(-.71,.30),at(-.47,.43),at(-.12,.34),
  at(.24,.23),at(.30,-.23),at(.09,-.41),at(-.41,-.41),at(-.75,-.28)];
 cut(g,outline,material(g,at(-.39,-.41),at(-.13,.40),[[0,'#5c635a'],[.31,'#51594e'],[.61,'#3b433b'],[1,'#2b302c']]),'#212623',1.4);
 cut(g,[at(-.67,-.19),at(-.41,-.33),at(-.15,-.318),at(-.08,-.12),at(-.31,.12),at(-.55,.11)],
  '#757a6e','#323932',.95);
 ink(g,[at(-1.05,-.20),at(-.72,-.18),at(-.63,-.24)],'#777a6d',1.05);
 ink(g,[at(-.87,-.19),at(-.84,.15)],'#272c28',size*.058);
 ink(g,[at(-.68,-.11),at(-.58,-.16),at(-.57,.07)],'#9c8e69',1);
}
export function drawGripFingers(g,r){
 const {at,around,thumb,fingers,size}=r;
 // One continuous glove silhouette before individual fabric highlights.
 const shell=[around(-.52,-.47),around(-.36,-.52),around(.38,-.49),around(.52,-.26),
  around(.48,.21),around(.35,.30),around(-.25,.30),around(-.47,.13)];
 cut(g,shell,material(g,around(0,-.47),around(0,.27),[[0,'#3a3e37'],[.47,'#5d6053'],[.83,'#676b5e'],[1,'#474d43']]),'#262c27',1.45);
 for(const [i,f] of fingers.entries()){
  const w=size*[.159,.181,.182,.147][i];
  ink(g,[mix(f[0],f[1],.42),f[1],f[2],f[3]],i%2?'#575c50':'#636757',w+1);
  ink(g,[mix(f[0],f[1],.82),f[1],mix(f[1],f[2],.52)],'#818371',w*.50);
  ink(g,[mix(f[1],f[2],.82),f[2],mix(f[2],f[3],.70)],'#434a40',w*.62);
  if(i>0){
   const prior=fingers[i-1];
   ink(g,[mix(prior[1],f[1],.52),mix(prior[2],f[2],.54)],'#353a31',.95);
  }
 }
 cut(g,[at(-.67,-.15),at(-.53,-.28),at(-.38,-.24),at(-.35,.06),at(-.52,.20),at(-.64,.12)],'#4b5147','#333a30',.8);
 ink(g,thumb,'#2c3029',size*.245);
 ink(g,thumb,'#686958',size*.182);
 ink(g,[mix(thumb[0],thumb[1],.70),thumb[1],mix(thumb[1],thumb[2],.46)],'#858372',size*.077);
 ink(g,[at(-.61,-.13),at(-.54,-.22),at(-.44,-.19)],'#aaa182',.88);
}
