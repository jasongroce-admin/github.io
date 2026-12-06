import {point as P,add,sub,mul,dot,cross,clamp,normal,coupling,launch} from './world.js';
import {worldCam} from './view.js';
import {activeThermal} from './thermal-view.js';
import {turnoutCoat,turnoutSleeve,turnoutTrousers,turnoutInk} from './turnout-coat.js';

const U=P(0,1,0), zero=P(0,0,0);
const length=p=>Math.hypot(p.x,p.y,p.z);
const mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const mean=vs=>mul(vs.reduce((a,b)=>add(a,b),zero),1/vs.length);
const sign=[-1,1];
const LIGHT=normal(P(-.65,.86,-.47));
const garments=new Set(Object.values(turnoutInk));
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
  return garments.has(color)
   ?clamp(.85+raw*.24+Math.max(0,n.y)*.055,.63,1.15)
   :clamp(.79+Math.max(-.32,raw)*.34+gloss,.62,1.16);
 }
 function face(v,n,color,light=1,edges=null,detail=false){
  const ctr=mean(v),orient=dot(n,sub(c.eye,ctr));
  if(orient<-.006)return;
  const points=v.map(bodyPr);if(points.some(x=>!x))return;
  const beam=shade(n,color);
  const primary=color===COLORS.tan||color===COLORS.pant||color===COLORS.sleeve||color===COLORS.helmet||color===COLORS.alloy||garments.has(color);
  const ends=primary&&edges?edges.map(v=>shade(v,color)*light):null;
  jobs.push({points,garment:garments.has(color)&&!detail,depth:worldCam(c,ctr).z-(detail?.012:0),color:rgba(color,beam*light),ends:ends&&Math.abs(ends[0]-ends[1])>.017?ends.map(k=>rgba(color,k)):null});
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
 // Coat, pants and sleeves are continuous, tailored cloth shells.
 function garment(part){
  for(const {v,n,color,tone,edges,detail} of part.faces)face(v,n,color,tone,edges,detail);
 }
 const I=turnoutInk;
 for(const [i,leg] of limbs.entries()){
  garment(turnoutTrousers(leg,d,r,i));
  const heel=leg.heel,toe=leg.toe,ankle=leg.ankle,tread=sub(toe,heel);
  const f=normal(tread),rr=normal(P(f.z,0,-f.x)),soleUp=normal(cross(f,rr));
  const base=mix(heel,toe,.143/.303),soleLength=length(tread)/.303,treadCenter=mix(heel,toe,.104/.278);
  // Tilt the entire molded sole about the rig's locked heel/toe contact.
  // The toe and heel ends cannot sink through the planted contact plane.
  const footOutline=[[-.058,-.134],[-.075,-.098],[-.080,.035],[-.081,.102],[-.066,.145],
   [-.037,.160],[.037,.160],[.069,.146],[.082,.101],[.078,-.076],[.065,-.131],[.034,-.143],[-.033,-.143]];
  const sole=(level,width,span)=>footOutline.map(([x,z])=>add(base,add(mul(rr,x*width),add(mul(f,z*span*soleLength),mul(soleUp,level)))));
  const bottom=sole(0,.93,1),edge=sole(.015,1,1),top=sole(.038,.94,.95);
  for(let j=0;j<edge.length;j++){
   const k=(j+1)%edge.length,n=normal(sub(mix(edge[j],edge[k],.5),add(base,mul(soleUp,.015))));
   face([bottom[j],bottom[k],edge[k],edge[j]],n,COLORS.dark,.95);
   face([edge[j],edge[k],top[k],top[j]],n,COLORS.iron,.73);
  }
  face(top,soleUp,COLORS.black);
  const fore=add(mix(treadCenter,toe,.67),mul(soleUp,.064)),back=add(mix(treadCenter,heel,.46),mul(soleUp,.084));
  smoothTube([add(back,mul(f,-.036)),back,mix(back,fore,.57),fore,add(fore,mul(f,.032))],rr,
   [.060,.070,.077,.073,.050],[.032,.058,.058,.045,.039],COLORS.rubber,10);
  tube(add(treadCenter,mul(soleUp,.059)),add(ankle,mul(U,.033)),.067,.075,COLORS.black,10,.91);
  for(const j of [0,1,2])band(back,fore,.32+j*.139,.351+j*.139,.078,j===0?COLORS.iron:COLORS.black,.68);
  const pull=add(back,add(mul(f,-.047),mul(soleUp,.044)));
  tube(pull,add(pull,mul(soleUp,.063)),.014,.015,COLORS.iron,6,.60);
 }
 const coat=turnoutCoat(world,motion);
 coat.patch(.447,.495,-3.14,3.14,I.harness,.021,20);
 garment(coat);
 const shoulder=mix(chest,neck,.12),waist=mix(baseHip,chest,.35);
 const collarBase=add(neck,mul(U,-.016));
 smoothTube([collarBase,add(neck,mul(U,.023)),add(neck,mul(U,.046))],r,
  [.111,.118,.106],[.095,.099,.087],[I.collar,I.hem],12,false);
 // The webbing is strapped to the outside of the coat front and travels
 // across the shoulder and back to a distinct SCBA backplate.
 for(const n of sign){
  const strap0=coat.pos(.843,n*.639,.018),strap1=coat.pos(.665,n*.756,.017),strap2=coat.pos(.478,n*.856,.018);
  const shoulderWeb=add(strap0,add(mul(U,.049),mul(d,-.064)));
  const backWeb=coat.pos(.817,n*2.365,.025),backBottom=coat.pos(.48,n*2.46,.065);
  const web=[strap2,strap1,strap0,shoulderWeb,backWeb,backBottom];
  for(let j=1;j<web.length;j++)tube(web[j-1],web[j],.026,.028,COLORS.black,7,.60);
  const clip=add(mix(strap1,strap2,.45),mul(d,.009));
  block(clip,r,U,d,.029,.023,.012,COLORS.iron);
  block(add(clip,mul(U,.018)),r,U,d,.023,.007,.013,COLORS.alloy);
  const end=add(backBottom,mul(d,-.024));
  block(end,r,U,d,.038,.024,.018,COLORS.iron);
 }
 const buckle=coat.pos(.472,.017,.026);
 block(buckle,r,U,d,.037,.026,.014,COLORS.iron);
 block(add(buckle,mul(d,.014)),r,U,d,.020,.011,.004,COLORS.black);
 const bottle=add(mix(waist,shoulder,.43),mul(d,-.239)),bottleLo=add(bottle,mul(U,-.204)),bottleHi=add(bottle,mul(U,.224));
 const plate=add(bottle,mul(d,.077));
 smoothTube([add(plate,mul(U,-.173)),add(plate,mul(U,-.12)),add(plate,mul(U,.123)),add(plate,mul(U,.180))],
  r,[.105,.144,.148,.103],[.026,.041,.041,.025],COLORS.black,12);
 smoothTube([bottleLo,add(bottleLo,mul(U,.047)),add(bottleHi,mul(U,-.061)),bottleHi],r,
  [.066,.095,.097,.067],[.059,.090,.092,.063],COLORS.alloy,14);
 band(bottleLo,bottleHi,.082,.159,.089,COLORS.iron,.98);
 band(bottleLo,bottleHi,.284,.421,.102,COLORS.black,.98);
 band(bottleLo,bottleHi,.321,.382,.104,COLORS.iron,.993);
 band(bottleLo,bottleHi,.75,.78,.099,COLORS.iron,.97);
 const packLabel=add(bottle,add(mul(d,-.096),mul(U,.079)));
 block(packLabel,r,U,d,.043,.041,.006,COLORS.dark);
 block(add(packLabel,add(mul(U,.02),mul(d,-.006))),r,U,d,.034,.009,.004,COLORS.stripe);
 block(add(packLabel,add(mul(U,-.006),mul(d,-.007))),r,U,d,.021,.008,.004,COLORS.alloy);
 const wheel=add(bottleLo,add(mul(U,-.014),mul(r,.048)));
 tube(add(wheel,mul(r,-.04)),add(wheel,mul(r,.048)),.030,.035,COLORS.brass,7,.92);
 const hoseA=add(bottleLo,add(mul(r,.107),mul(d,.027))),hoseB=add(waist,add(mul(r,.198),mul(d,-.063))),
  hoseC=add(chest,add(mul(r,.158),mul(d,-.161)));
 tube(hoseA,hoseB,.017,.015,COLORS.dark,7);
 tube(hoseB,hoseC,.015,.014,COLORS.dark,7);
 // Continuously bent sleeves with matched rain cuffs and articulated
 // leather glove thumb/knuckles resting on the two actual tool grips.
 for(const i of [0,1]){
  const a=shoulders[i],e=elbows[i],h=hands[i],cuff=mix(e,h,.85),hx=sign[i];
  garment(turnoutSleeve(a,e,cuff,r,d,i));
  tube(cuff,h,.049,.038,COLORS.black,10,.95);
  ball(h,.050,1.07,.94,COLORS.rubber,10);
  const thumb=add(h,add(mul(r,-hx*.036),mul(U,.025)));
  tube(thumb,add(thumb,mul(d,.023)),.021,.016,COLORS.rubber,7);
  for(let j=0;j<3;j++){
   const finger=add(h,add(mul(r,hx*.015),add(mul(d,(j-1)*.021),mul(U,.038))));
   tube(finger,add(finger,mul(d,.011)),.012,.010,COLORS.iron,6);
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
 for(const {points,color,ends,garment} of jobs){
  g.beginPath();g.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)g.lineTo(points[i].x,points[i].y);
  g.closePath();
  if(ends){
   const a=mix(points[0],points[3],.5),b=mix(points[1],points[2],.5);
   const fade=g.createLinearGradient(a.x,a.y,b.x,b.y);fade.addColorStop(0,ends[0]);fade.addColorStop(1,ends[1]);g.fillStyle=fade;
  }else g.fillStyle=color;
  g.fill();
  g.lineWidth=garment?.55:.40;g.strokeStyle=color;g.stroke();
 }
}
