import {point as P,add,sub,mul,dot,cross,clamp,normal,coupling,launch} from './world.js';
import {worldCam} from './view.js';
import {activeThermal} from './thermal-view.js';

const U=P(0,1,0), zero=P(0,0,0);
const length=p=>Math.hypot(p.x,p.y,p.z);
const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const mean=vs=>mul(vs.reduce((a,b)=>add(a,b),zero),1/vs.length);
const sign=[-1,1];
const LIGHT=normal(P(-.65,.86,-.47));
const COLORS={
 tan:[177,148,107],pant:[173,144,103],sleeve:[179,150,111],seam:[108,88,66],panel:[146,122,91],
 shine:[200,177,115],stripe:[217,220,122],reflect:[239,234,187],black:[44,52,48],rubber:[51,59,53],
 alloy:[150,163,152],dark:[30,43,38],iron:[77,94,86],helmet:[178,62,43],helmetDark:[134,45,32],
 mask:[47,66,62],glass:[87,119,114],skin:[184,129,98],wood:[141,100,61],brass:[187,153,99],red:[176,74,51]
};
const rgba=(c,k)=>`rgb(${c.map(v=>clamp(Math.round(v*k),0,255)).join(',')})`;
function direction(yaw){return P(Math.sin(yaw),0,Math.cos(yaw));}
function symmetricBasis(axis,side){
 let a=sub(side,mul(axis,dot(side,axis)));
 if(length(a)<.02)a=cross(axis,Math.abs(axis.y)>.9?P(1,0,0):U);
 a=normal(a);return [a,normal(cross(axis,a))];
}
function armJoint(shoulder,wrist,side,forward){
 const mid=mix(shoulder,wrist,.51),delta=sub(wrist,shoulder),span=length(delta),d=normal(delta);
 const pole=add(mul(side,.67),add(mul(U,-.82),mul(forward,-.12)));
 const perpendicular=normal(sub(pole,mul(d,dot(pole,d))));
 const bend=Math.sqrt(Math.max(.026,.298**2-Math.min(.553,span)**2*.25));
 return add(mid,mul(perpendicular,bend));
}
export function responderPose(s,c,bodyPr,selection,viewPr,limbs,reduced=false,sweep=null){
 const root=s.p,d=direction(s.bodyYaw),r=P(d.z,0,-d.x),tool=s.structure.tool;
 const motion=!reduced&&s.motion?s.motion:{lean:0,roll:0,step:0,jog:0,drop:0,twist:0};
 const local=(x,y,z)=>add(root,add(mul(r,x),add(P(0,y,0),mul(d,z))));
 const baseHip=limbs[0]&&limbs[1]?mix(limbs[0].hip,limbs[1].hip,.5):local(0,.98,0);
 const chest=local(motion.roll*.56,1.41-motion.drop,motion.lean*.67);
 const neck=local(motion.roll*.32,1.52-motion.drop*.58,motion.lean*.57);
 const shoulders=sign.map(n=>add(chest,add(mul(r,n*.205),add(mul(d,-n*motion.twist*.40),mul(U,n*motion.step*.013)))));
 let inlet,tip,neckJoin,hands,item,toolDirection=d;
 const nozzle=tool==='nozzle',pike=tool==='pike',thermal=!nozzle&&!pike?(sweep||activeThermal(s)):null;
 if(nozzle){
  // The visible tip is the same launch point that emits water. Render
  // both gloves around this axis, not on separate screen-side offsets.
  tip=s.spraying?coupling(s):local(.075,1.16-motion.jog*.075-motion.drop*.49,.475);
  if(s.spraying&&selection){
   const b=launch(s,selection),v=normal(add(b.v,mul(U,b.lift)));
   const forward=Math.max(.45,dot(v,d)),side=clamp(dot(v,r),-.48,.48);
   toolDirection=normal(add(mul(d,forward),add(mul(r,side),mul(U,clamp(v.y,-.7,.67)))));
  }else toolDirection=normal(add(d,mul(U,-.16-motion.jog*.10)));
  function along(t,y=0,x=0){return add(tip,add(mul(toolDirection,t),add(mul(U,y),mul(r,x))));}
  inlet=along(-.333);neckJoin=along(-.225);
  hands=[along(-.118,-.044,-.016),along(-.254,.048,.012)];
  item={axis:toolDirection,trigger:along(-.242,.074,.006),ring:along(-.204)};
 }else if(pike){
  const pivot=local(.18,1.12-motion.jog*.08,.26);
  const natural=normal(add(mul(d,.64),add(mul(U,.54),mul(r,.055))));
  const action=s.structure;
  const progress=action.swing>0?Math.sin(Math.PI*(1-action.swing/.55))**1.4:0;
  const engaged=action.tip&&progress>0?normal(sub(action.tip,pivot)):natural;
  const rod=normal(mix(natural,engaged,progress*.83));
  item={start:add(pivot,mul(rod,-.52)),end:add(pivot,mul(rod,.63)),axis:rod};
  hands=[add(pivot,mul(rod,.177)),add(pivot,mul(rod,-.139))];
 }else{
  const origin=local(.034,thermal?1.34-motion.drop:1.135-motion.jog*.084-motion.drop*.52,thermal?.34:.294);
  const aim=sweep?normal(sub(sweep.hit,origin)):d;
  const side=clamp(dot(aim,r),-.64,.64),rise=clamp(aim.y,-.5,.5);
  const axis=normal(add(d,add(mul(r,side),mul(U,rise))));
  const right=normal(P(axis.z,0,-axis.x)),up=normal(P(-axis.x*axis.y,axis.x**2+axis.z**2,-axis.z*axis.y));
  const center=add(origin,add(mul(r,side*.15),mul(U,rise*.13)));
  item={center,axis,right,up,thermal:Boolean(thermal)};
  hands=[add(center,add(mul(right,-.112),mul(up,-.053))),add(center,add(mul(right,.101),mul(up,-.04)))];
 }
 const elbows=hands.map((h,i)=>armJoint(shoulders[i],h,mul(r,sign[i]),d));
 const tip2=tip&&bodyPr(tip),inlet2=inlet&&bodyPr(inlet),neck2=neckJoin&&bodyPr(neckJoin);
 return {
  s,c,world:{root,d,r,local,baseHip,chest,neck,shoulders,hands,elbows,inlet,tip,neckJoin,item,toolDirection},bodyPr,
  nozzle,pike,tip:tip2,inlet:inlet2,neck:neck2,hands:hands.map(bodyPr),
  dx:tip2&&inlet2?(tip2.x-inlet2.x)/(Math.hypot(tip2.x-inlet2.x,tip2.y-inlet2.y)||1):0,
  dy:tip2&&inlet2?(tip2.y-inlet2.y)/(Math.hypot(tip2.x-inlet2.x,tip2.y-inlet2.y)||1):0,
  limbs, motion
 };
}
export function drawResponder(g,s,o){
 if(!o)return;
 const {c,bodyPr,world,limbs,motion}=o;
 const {root,d,r,local,baseHip,chest,neck,shoulders,elbows,hands,item}=world;
 const jobs=[];
 // Each face shares one view space and depth queue, including the
 // fingertips, badge, rear cylinder and both sides of the helmet.
 function shade(n,color){
  const raw=dot(n,LIGHT);
  const gloss=(color===COLORS.helmet||color===COLORS.alloy)?Math.max(0,raw)**3*.13:0;
  return clamp(.79+Math.max(-.32,raw)*.34+gloss,.62,1.16);
 }
 function face(v,n,color,light=1,edges=null){
  const ctr=mean(v),orient=dot(n,sub(c.eye,ctr));
  if(orient<-.006)return;
  const points=v.map(bodyPr);if(points.some(x=>!x))return;
  const beam=shade(n,color);
  const primary=color===COLORS.tan||color===COLORS.pant||color===COLORS.sleeve||color===COLORS.helmet||color===COLORS.alloy;
  const ends=primary&&edges?edges.map(v=>shade(v,color)*light):null;
  jobs.push({points,depth:worldCam(c,ctr).z,color:rgba(color,beam*light),ends:ends&&Math.abs(ends[0]-ends[1])>.017?ends.map(k=>rgba(color,k)):null});
 }
 function ring(center,a,b,rx,rz,n=10){
  return Array.from({length:n},(_,i)=>{
   const t=Math.PI*2*i/n;return add(center,add(mul(a,Math.cos(t)*rx),mul(b,Math.sin(t)*rz)));
  });
 }
 function smoothTube(centerline,side,rx,rz,palette,n=10,caps=true){
  const axis=normal(sub(centerline.at(-1),centerline[0]));
  if(length(axis)<.90)return;
  const [a,b]=symmetricBasis(axis,side);
  const rings=centerline.map((p,i)=>ring(p,a,b,rx[i],rz[i],n));
  for(let j=1;j<rings.length;j++){
   const p=rings[j-1],q=rings[j],col=Array.isArray(palette[0])?palette[j-1]||palette.at(-1):palette;
   for(let i=0;i<n;i++){const k=(i+1)%n;
    const normal0=normal(add(mul(a,Math.cos((i+.5)*Math.PI*2/n)),mul(b,Math.sin((i+.5)*Math.PI*2/n))));
    const turn=t=>add(mul(a,Math.cos(t)),mul(b,Math.sin(t)));
    face([p[i],p[k],q[k],q[i]],normal0,col,1,[turn(i*Math.PI*2/n),turn((i+1)*Math.PI*2/n)]);
   }
  }
  const cap=Array.isArray(palette[0])?palette.at(-1):palette;
  if(caps){face(rings[0],mul(axis,-1),cap,.92);face(rings.at(-1),axis,cap,1.03);}
 }
 function tube(a,b,w1,w2,col,n=9,wide=1){
  smoothTube([a,b],r,[w1,w2],[w1*wide,w2*wide],col,n);
 }
 function band(a,b,t0,t1,w,col,wide=1){
  tube(mix(a,b,t0),mix(a,b,t1),w,w,col,9,wide);
 }
 function block(center,a,b,v,wx,hy,dz,col){
  const pos=(x,y,z)=>add(center,add(mul(a,x*wx),add(mul(b,y*hy),mul(v,z*dz))));
  for(const n of sign){
   face([pos(n,-1,-1),pos(n,-1,1),pos(n,1,1),pos(n,1,-1)],mul(a,n),col);
   face([pos(-1,n,-1),pos(-1,n,1),pos(1,n,1),pos(1,n,-1)],mul(b,n),col);
   face([pos(-1,-1,n),pos(-1,1,n),pos(1,1,n),pos(1,-1,n)],mul(v,n),col);
  }
 }
 function ball(center,radius,rowX,rowZ,color,n=10){
  const levels=[-.94,-.66,-.22,.39,.77,.96],round=[.25,.74,.97,.92,.65,.24];
  smoothTube(levels.map(y=>add(center,mul(U,y*radius))),r,round.map(k=>k*radius*rowX),round.map(k=>k*radius*rowZ),color,n);
 }
 // Boots and turnout pants: same cloth palette as sleeves and jacket.
 for(const leg of limbs){
  const boot=leg.foot,heel=leg.heel,toe=leg.toe,ankle=leg.ankle,knee=leg.knee,hip=leg.hip;
  const f=normal(P(toe.x-heel.x,0,toe.z-heel.z)),rr=P(f.z,0,-f.x);
  const sole=(v)=>add(v,mul(U,.017));
  const fore=add(mix(boot,toe,.56),mul(U,.07)),back=add(mix(boot,heel,.34),mul(U,.086));
  block(mix(sole(toe),sole(heel),.50),rr,U,f,.077,.025,.130,COLORS.dark);
  smoothTube([add(back,mul(f,-.045)),back,mix(back,fore,.52),fore,add(fore,mul(f,.046))],rr,[.067,.084,.086,.083,.057],[.044,.064,.077,.059,.046],COLORS.rubber,9);
  tube(add(boot,mul(U,.048)),add(ankle,mul(U,.029)),.075,.078,COLORS.black,9);
  for(let i=0;i<3;i++)band(back,fore,.16+i*.145,.20+i*.145,.085,i===0?COLORS.iron:COLORS.black,.80);
  const join=add(knee,mul(U,.014)),pad=add(join,mul(d,.074));
  smoothTube([add(hip,mul(U,.043)),mix(hip,knee,.35),mix(hip,knee,.75),join],r,[.111,.103,.092,.085],[.109,.100,.085,.082],COLORS.pant,10);
  smoothTube([join,mix(knee,ankle,.35),mix(knee,ankle,.74),ankle],r,[.083,.087,.082,.078],[.077,.083,.074,.068],COLORS.pant,10);
  band(knee,ankle,.68,.79,.092,COLORS.stripe,.92);
  band(knee,ankle,.724,.761,.093,COLORS.reflect,.93);
  block(pad,r,U,d,.065,.089,.018,COLORS.panel);
  block(add(pad,mul(d,.021)),r,U,d,.061,.070,.009,COLORS.iron);
  for(const n of sign){
   const offset=mul(r,n*.072);
   tube(add(mix(hip,knee,.27),offset),add(mix(hip,knee,.73),offset),.004,.004,COLORS.seam,5);
  }
 }
 // Articulated, rounded jacket with a clear hem and shoulder line.
 const hem=add(baseHip,add(P(0,-.108,0),mul(d,motion.lean*.20)));
 const waist=mix(hem,chest,.41),shoulder=mix(chest,neck,.12);
 smoothTube([hem,mix(hem,waist,.43),waist,mix(waist,shoulder,.54),shoulder,neck],r,
  [.224,.233,.219,.247,.251,.122],[.134,.140,.134,.145,.143,.096],COLORS.tan,12);
 for(const [t0,t1,w,col] of [[.23,.335,.240,COLORS.stripe],[.272,.306,.242,COLORS.reflect]]){
  band(hem,waist,t0,t1,w,col,.617);
 }
 band(neck,add(neck,mul(U,.094)),.03,.56,.111,COLORS.seam,.91);
 for(const n of sign){
  const side=mul(r,n);
  const strap0=add(shoulder,add(mul(side,.137),mul(d,.111)));
  const strap1=add(waist,add(mul(side,.153),mul(d,.132)));
  tube(strap0,strap1,.028,.031,COLORS.black,6,.41);
  const patch=add(waist,add(mul(side,.138),add(mul(d,.139),mul(U,-.071))));
  block(patch,r,U,d,.049,.073,.016,COLORS.panel);
  block(add(patch,mul(U,.064)),r,U,d,.055,.019,.019,COLORS.seam);
 }
 // Rear harness and jacket construction carry the eye from helmet to
 // cylinder to belt, instead of painting a second face on the back.
 for(const n of sign){
  const side=mul(r,n);
  const r0=add(shoulder,add(mul(side,.152),mul(d,-.131)));
  const r1=add(waist,add(mul(side,.160),mul(d,-.138)));
  tube(r0,r1,.023,.032,COLORS.black,6,.68);
  const lug=add(mix(r0,r1,.22),mul(d,-.018));
  block(lug,r,U,d,.026,.032,.011,COLORS.iron);
 }
 const strap=add(waist,mul(U,-.028));
 smoothTube([add(strap,mul(U,-.018)),add(strap,mul(U,.015))],r,[.229,.227],[.147,.149],COLORS.seam,12,false);
 block(add(strap,mul(d,.150)),r,U,d,.029,.023,.012,COLORS.iron);
 const zipper0=add(waist,mul(d,.143)),zipper1=add(shoulder,mul(d,.140));
 tube(zipper0,zipper1,.008,.006,COLORS.seam,5,.68);
 const bottle=add(mix(waist,shoulder,.40),mul(d,-.197)),bottleLo=add(bottle,mul(U,-.205)),bottleHi=add(bottle,mul(U,.229));
 smoothTube([bottleLo,add(bottleLo,mul(U,.060)),add(bottleHi,mul(U,-.064)),bottleHi],r,[.071,.102,.102,.073],[.070,.099,.101,.063],COLORS.alloy,12);
 band(bottleLo,bottleHi,.30,.39,.113,COLORS.black,.98);
 band(bottleLo,bottleHi,.52,.59,.111,COLORS.dark,.98);
 const wheel=add(bottleLo,add(mul(U,-.014),mul(r,.048)));
 tube(add(wheel,mul(r,-.04)),add(wheel,mul(r,.048)),.030,.035,COLORS.brass,7,.92);
 // Continuously attached elbows and face-oriented tool grips.
 for(const i of [0,1]){
  const a=shoulders[i],e=elbows[i],h=hands[i],cuff=mix(e,h,.84);
  ball(a,.073,1.00,1.00,COLORS.sleeve,8);
  smoothTube([a,mix(a,e,.40),e],r,[.082,.083,.069],[.079,.073,.064],COLORS.sleeve,10);
  smoothTube([e,mix(e,cuff,.52),cuff],r,[.066,.068,.056],[.062,.061,.053],COLORS.sleeve,10);
  band(e,cuff,.60,.83,.069,COLORS.stripe,.93);
  band(e,cuff,.675,.748,.070,COLORS.reflect,.94);
  tube(cuff,h,.056,.048,COLORS.black,9);
  ball(h,.055,1.02,1.00,COLORS.rubber,10);
  const hx=sign[i];
  for(let j=0;j<3;j++){
   const finger=add(h,add(mul(r,hx*.020),add(mul(d,(j-1)*.022),mul(U,.034))));
   tube(finger,add(finger,mul(d,.011)),.013,.013,COLORS.iron,6);
  }
 }
 if(o.nozzle){
  const {inlet,tip,neckJoin,toolDirection}=world;
  tube(inlet,neckJoin,.061,.049,COLORS.iron,10);
  band(inlet,neckJoin,.12,.44,.065,COLORS.brass,.96);
  tube(neckJoin,tip,.047,.065,COLORS.black,11);
  band(neckJoin,tip,.72,.94,.070,COLORS.iron,.99);
  const lip=add(tip,mul(toolDirection,.003));
  tube(add(lip,mul(toolDirection,-.009)),lip,.045,.045,COLORS.dark,10);
  tube(add(item.trigger,mul(r,-.065)),add(item.trigger,mul(r,.063)),.017,.018,COLORS.red,7);
  for(const n of sign)tube(add(item.trigger,mul(r,n*.063)),add(item.ring,mul(r,n*.047)),.017,.014,COLORS.red,7);
 }else if(o.pike){
  tube(item.start,item.end,.024,.020,COLORS.wood,8);
  const tooth=add(item.end,add(mul(r,.088),mul(item.axis,-.038)));
  tube(add(item.end,mul(item.axis,-.085)),item.end,.028,.032,COLORS.alloy,8);
  tube(item.end,tooth,.027,.015,COLORS.iron,7);
 }else{
  const {axis,right,up}=item;
  block(item.center,right,up,axis,.114,.085,.046,COLORS.dark);
  const viewface=add(item.center,mul(axis,-.048));
  block(viewface,right,up,axis,.091,.064,.005,item.thermal?COLORS.glass:COLORS.mask);
  if(item.thermal)block(add(viewface,mul(axis,-.006)),right,up,axis,.031,.025,.003,COLORS.brass);
  const optic=add(item.center,mul(axis,.049));
  tube(optic,add(optic,mul(axis,.012)),.035,.034,COLORS.iron,10);
 }
 // One actual head mesh faces the same direction as the uniform.
 // The front visor and contrasting helmet shield are never drawn on the rear.
 const head=add(neck,add(mul(U,.152),mul(d,.016)));
 ball(head,.117,.87,.916,COLORS.skin,12);
 const hood=add(head,mul(d,-.040));
 ball(hood,.110,.94,1.03,COLORS.dark,12);
 const visor=add(head,add(mul(d,.089),mul(U,-.033)));
 block(visor,r,U,d,.083,.046,.021,COLORS.mask);
 block(add(visor,add(mul(U,.017),mul(d,.022))),r,U,d,.071,.024,.008,COLORS.glass);
 const reflected=add(visor,add(mul(U,.028),mul(d,.031)));
 block(add(reflected,mul(r,-.033)),r,U,d,.029,.008,.005,COLORS.alloy);
 const helmet=add(head,mul(U,.055));
 smoothTube([helmet,add(helmet,mul(U,.035)),add(helmet,mul(U,.087)),add(helmet,mul(U,.124))],r,
  [.136,.128,.099,.049],[.151,.141,.108,.053],COLORS.helmet,14);
 tube(add(helmet,mul(U,-.032)),add(helmet,mul(U,-.009)),.157,.153,COLORS.helmetDark,14,1.31);
 band(helmet,add(helmet,mul(U,.124)),.12,.28,.130,COLORS.red,1.06);
 const shield=add(helmet,add(mul(d,.143),mul(U,.037)));
 block(shield,r,U,d,.044,.046,.009,COLORS.helmetDark);
 block(add(shield,mul(d,.011)),r,U,d,.026,.027,.004,COLORS.brass);
 const rear=add(helmet,add(mul(d,-.138),mul(U,.032)));
 block(rear,r,U,d,.044,.011,.010,COLORS.stripe);

 jobs.sort((a,b)=>b.depth-a.depth);
 g.lineJoin='round';
 for(const {points,color,ends} of jobs){
  g.beginPath();g.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);
  g.closePath();
  if(ends){
   const a=mix(points[0],points[3],.5),b=mix(points[1],points[2],.5);
   const fade=g.createLinearGradient(a.x,a.y,b.x,b.y);fade.addColorStop(0,ends[0]);fade.addColorStop(1,ends[1]);g.fillStyle=fade;
  }else g.fillStyle=color;
  g.fill();
  g.lineWidth=.40;g.strokeStyle=color;g.stroke();
 }
}
