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

// Camera-space cross-sections of the turnout coat. The outer shell has a
// loose sleeve and a rolled hem. A separate knit wristlet fits the wrist
// (not the diameter of the bulky coat) and sits under the glove gauntlet.
export function turnoutFabricPose(start,wrist,hand,width,side,tension=0,hinge=null){
 const ft=clamp(tension,0,1),forward=norm(start,wrist),glove=norm(wrist,hand);
 const n=pt(-forward.y,forward.x),sideSign=side===0?-1:1;
 const reach=armLine(start,wrist).length;
 const elbow=add(mix(start,wrist,.375),n,sideSign*Math.min(width*.45,reach*.23)*(1-ft*.35));
 const elbow2=add(mix(start,wrist,.641),n,sideSign*Math.min(width*.19,reach*.10));
 const center=t=>{
  if(hinge){
   // A compact rounded elbow joins the upper sleeve to the actual forearm.
   // The wrist-side segment points exactly back at the rung contact.
   const a=mix(start,hinge,.83),b=mix(hinge,wrist,.23);
   if(t<.48)return mix(start,a,t/.48);
   if(t>.68)return mix(b,wrist,(t-.68)/.32);
   const u=(t-.48)/.20;
   return mix(mix(a,hinge,u),mix(hinge,b,u),u);
  }
  const a=mix(start,elbow,t),b=mix(elbow,elbow2,t),c=mix(elbow2,wrist,t);
  return mix(mix(a,b,t),mix(b,c,t),t);
 };
 const bias=(t,f)=>{
  const roll=Math.sin(Math.PI*t),buckle=Math.sin(t*9.9+.38)*.016+Math.sin(t*17-.82)*.013;
  const fullness=.55-.18*t+roll*.024+buckle*(1-ft*.46);
  // Give the underside slack. The two outlines aren't mirror polylines.
  return width*(fullness+sideSign*f*Math.sin(t*Math.PI)*(.042-ft*.015));
 };
 const tangent=t=>norm(center(clamp(t-.023,0,1)),center(clamp(t+.023,0,1)));
 const at=(t,f)=>{
  const u=clamp(t,0,1),d=tangent(u);
  return add(center(u),pt(-d.y,d.x),f*bias(u,Math.sign(f)));
 };
 const end=clamp(.968-width/Math.max(1,reach)*.025,.925,.954);
 const cross=pt(-glove.y,glove.x);
 const wristlet=(u,k)=>add(add(wrist,glove,width*u),cross,k*width*.247);
 const bent=clamp((1-dot(tangent(.93),glove))*.73+.19*(1-ft),.08,.80);
 return {center,at,tangent,end,wristlet,wrist,hand,start,width,side,ft,bent};
}

const loomCache=new WeakMap();
function twillFor(g){
 if(!g.createPattern||typeof document==='undefined')return null;
 if(loomCache.has(g))return loomCache.get(g);
 const cv=document.createElement('canvas');cv.width=cv.height=32;
 const ctx=cv.getContext('2d');
 if(!ctx)return null;
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const p=(x+y*3)%8,odd=(x-y+64)%4;
  if(p!==1&&p!==2&&p!==5)continue;
  ctx.fillStyle=p===5?(odd===0?'#fff0c71e':'#edddae12'):(odd===0?'#30251423':'#4a301b14');
  ctx.fillRect(x,y,1,1);
 }
 const p=g.createPattern(cv,'repeat');
 loomCache.set(g,p);return p;
}
function softOutline(points){
 return soften(soften(points));
}
function layer(g,points,fill,edge=null,width=1){
 path(g,softOutline(points),true);g.fillStyle=fill;g.fill();
 if(edge){g.lineJoin='round';g.strokeStyle=edge;g.lineWidth=width;g.stroke();}
}
function topStitch(g,at,a,b,k,scale,thread){
 const count=Math.round(11+(b-a)*8);
 g.beginPath();
 for(let i=0;i<count;i++){
  const t=a+(b-a)*i/count,a0=at(t,k),b0=at(t+(b-a)*.39/count,k+.011);
  g.moveTo(a0.x,a0.y);g.lineTo(b0.x,b0.y);
 }
 g.strokeStyle=thread;g.lineWidth=scale*.009;g.lineCap='round';g.stroke();
}

export function drawWovenTurnout(g,r,start,width,tension=0,hinge=null){
 const {at,tangent,end,wristlet,bent,ft}=turnoutFabricPose(start,r.wrist,r.hand,width,r.side,tension,hinge);
 const p=[0,.08,.17,.29,.42,.56,.66,.75,.83,.89,end];
 const silhouette=[...p.map(u=>at(u,-1)),...p.slice().reverse().map(u=>at(u,1))];
 // Broad fabric lighting first; laminated fold edging never becomes a
 // black contour around each wrinkle. Matte tannin moves by light angle.
 layer(g,silhouette,material(g,at(.60,-1),at(.60,1),[
  [0,'#4e4032'],[.17,'#806446'],[.40,'#aa875d'],[.54,'#c4a478'],[.72,'#b2956e'],[.88,'#8e7457'],[1,'#5f5141']
 ]),'#46382e',width*.028);
 layer(g,[at(.016,-.985),at(.22,-.995),at(.46,-.965),at(.67,-.97),at(.81,-.89),at(.77,-.69),at(.60,-.51),at(.33,-.56),at(.07,-.69)],'#4f36274c');
 layer(g,[at(.07,.36),at(.24,.58),at(.46,.58),at(.65,.52),at(.74,.41),at(.67,.28),at(.48,.19),at(.28,.21)],'#ffe1b333');
 const pattern=width>36&&g.clip&&twillFor(g);
 if(pattern){
  const d=tangent(.63),a=at(.63,0),l=armLine(start,r.wrist).length+width;
  g.save();path(g,softOutline(silhouette),true);g.clip();
  g.translate(a.x,a.y);g.rotate(Math.atan2(d.y,d.x));
  g.fillStyle=pattern;g.fillRect(-l,-width,2*l,2*width);g.restore();
 }

 // Elbow reinforcement is another piece of cloth, not an armor plate.
 // Its lower curve stretches with the forearm and the seams narrow to the
 // end of the sleeve. Stitches follow the swerving panel entry.
 const lower=ft*.055,lip=.625+bent*.035;
 const panel=[at(.025,-.87),at(.22,-.92),at(.37,-.82),at(.49+lower,-.66),at(.54+lower,-.45),at(.51+lower,-.25),
  at(.37,-.06),at(.18,-.16),at(.055,-.23)];
 layer(g,panel,material(g,at(.38,-.87),at(.32,-.17),[[0,'#644b387d'],[.49,'#7a593c7d'],[1,'#ccb08057']]));
 const inseam=[at(.045,-.23),at(.18,-.182),at(.36,-.077),at(.48+lower,-.245),at(.52+lower,-.44)];
 ink(g,inseam,'#634935a8',width*.018);
 ink(g,[at(.050,-.18),at(.18,-.144),at(.36,-.041),at(.474+lower,-.19),at(.52+lower,-.39)],'#e6c29291',width*.010);
 const topSeam=[at(.024,.76),at(.25,.80),at(.48,.805),at(.68,.78),at(lip+.085,.68)];
 ink(g,topSeam,'#684e3b99',width*.022);
 ink(g,[at(.027,.70),at(.25,.74),at(.48,.745),at(.68,.72)],'#d1ad8186',width*.009);
 topStitch(g,at,.095,.723,.735,width,'#f0cc946c');

 // Three unequal long folds flow from the loaded elbow toward the wrist.
 // The farther/inner corner has deeper compression and shorter wrinkles.
 const folds=[
  [.295+bent*.035,-.76,-.30,.134,.069],
  [.432+bent*.027,.85,.36,.126,.083],
  [.574+bent*.037,-.90,-.42,.141,.075],
  [.689+bent*.014,.90,.56,.071,.052]
 ];
 for(const [u,edge,cross,length,depth] of folds){
  const f=depth*(.77+bent*.41);
  layer(g,[at(u,edge),at(u+length*.62,(edge+cross)*.50),at(u+length,cross),
   at(u+length*.64,cross*.72),at(u+length*.12,(edge+cross)*.56),at(u-f*.37,edge*.95)],'#4d362447');
  ink(g,[at(u+f*.20,edge*.95),at(u+length*.48,(edge+cross)*.52),at(u+length*.86,cross)],'#f1cd9694',width*.012);
 }

 // Laminated trim follows the curved cross-section; nested bands use
 // separate lip, silver center, and stitches. Not an emissive flat stripe.
 const tape=(t,k)=>at(t+(.048+bent*.019)*(1-k*k)+k*.012*(r.side===0?-1:1),k);
 const strip=(a,b,w)=>[-w,-w*.57,0,w*.57,w].map(k=>tape(a,k))
  .concat([w,w*.57,0,-w*.57,-w].map(k=>tape(b,k)));
 layer(g,strip(.722,.881,.99),'#534838',width*.008);
 layer(g,strip(.727,.869,.968),material(g,at(.80,-.96),at(.80,.96),[
  [0,'#747442'],[.26,'#a6a063'],[.49,'#c5bc68'],[.60,'#d5c771'],[.77,'#b2a66a'],[1,'#827e55']
 ]));
 layer(g,strip(.766,.823,.963),material(g,at(.811,-.97),at(.811,.97),[
  [0,'#787c71'],[.31,'#a3aaa1'],[.53,'#d3dbd2'],[.63,'#e3e8d9'],[.8,'#b2b8a6'],[1,'#898d7b']
 ]));
 ink(g,[-.82,-.47,0,.47,.82].map(k=>tape(.771,k)),'#eaf0df91',width*.011);
 ink(g,[-.83,-.41,0,.42,.86].map(k=>tape(.857,k)),'#d1bd7499',width*.009);
 for(let j=0;j<15;j++){
  const k=-.86+j*.121;
  ink(g,[tape(.739,k),tape(.745,k+.027)],'#ded4a6b0',width*.007);
 }
 // Tan outer hem folds back, reveals black knit and then tucks beneath
 // the palm. The palm is painted in a later pass using the same wrist.
 const hem=(u,k)=>at(clamp(u-.027*(1-k*k),0,1),k);
 const hemRows=(a,b)=>[-.99,-.61,0,.61,.99].map(k=>hem(a,k)).concat([.99,.61,0,-.61,-.99].map(k=>hem(b,k)));
 layer(g,hemRows(.901,1),material(g,at(.94,-1),at(.94,1),[
  [0,'#705840'],[.29,'#94744e'],[.54,'#b69a6b'],[.74,'#a58462'],[1,'#644f3d']
 ]),'#544435',width*.016);
 ink(g,[-.90,-.47,0,.45,.88].map(k=>hem(.923,k)),'#e2c193a1',width*.012);
 // Low-profile elastic cuff keeper placed on the outer edge. Separate
 // binding and tacking make it read sewn, not a plate floating on the coat.
 const flank=r.side===0?.70:-.70,tabPoint=(u,k)=>hem(u,k*(flank>0?1:-1));
 layer(g,[tabPoint(.904,.25),tabPoint(.906,.78),tabPoint(.929,.89),tabPoint(.975,.80),tabPoint(.979,.25),tabPoint(.964,.22)],
  material(g,tabPoint(.934,.22),tabPoint(.958,.85),[[0,'#a28562'],[.50,'#947552'],[1,'#6c5842']]),'#60503e',width*.012);
 ink(g,[tabPoint(.921,.31),tabPoint(.953,.30),tabPoint(.968,.50)],'#d9bb94a4',width*.010);

 layer(g,[wristlet(-.081,-1.24),wristlet(-.065,1.22),wristlet(.068,1),wristlet(.178,.94),wristlet(.185,-.91),wristlet(.078,-1.08)],
  material(g,wristlet(.06,-1),wristlet(.06,1),[[0,'#302d25'],[.31,'#46463a'],[.54,'#676657'],[.78,'#45483c'],[1,'#282e27']]),'#2a2b23',width*.021);
 for(let i=0;i<8;i++){
  const k=-.78+i*.219;
  ink(g,[wristlet(-.045,k),wristlet(.061,k*.987),wristlet(.123,k*.948)],i%3?'#302f27a6':'#817e695c',width*.011);
 }
}
