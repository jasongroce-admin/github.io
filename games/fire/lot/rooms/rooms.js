import {attachFieldNotes,cottageNotes} from '../field-notes.js';
import {createToolWheel} from '../tool-wheel.js';
import {bindHoldTools,fireToolShortcut} from '../hold-tools.js';
import {waterNotice} from './water-status.js';
import {roomLook} from './room-look.js';
import {attachMouseLock,attachMouseNotice,wantsMouseLock} from '../pointer-lock.js';
import {attachTouchStick,isTouchSwipe,attachToolDrawer,roomFrameWidth} from '../touch-stick.js';
import {roomContains,drawRoomGround,drawRoofPlanes,paintFaceStrip,openCasing,paintOpenCasing} from './house-art.js';
import {makeRoomGame,castRoom,forward,viewedDoor,nearEngine,scan,report,openDoor,roomsStep,clamp,viewedFacing,pikeHint,facingPlane,facingInside,ROOM_EYE,viewedFurniture,furnishedRoutes,cavityForHit,swingRoomPike} from './model.js';
import {nozzlePose,exteriorJetPose,drawRoomJet} from './room-water.js';
import {wallFace,WALL_DISPATCH} from '../wall-cavity.js';
import {HOUSE_LEVELS,houseRemaining} from './house-call.js';
import {cavityStrip,cavityFire,wallFinishStrip,pikeCutStrip} from './north-art.js';
import {furnitureHeight} from './contents.js';
import {drawFlameBank} from '../flame-art.js';
import {addVisibleFireStrip,clipFireToStrips} from './source-art.js';
import {furnitureStrip} from './furnished-art.js';
import {handPose,drawThermalHands,drawPikeHands,drawNozzleHands} from './tool-hands.js';
import {drawThermalSweep} from '../thermal-view.js';
import {roomView,projectRoomView,viewportAim,homeYawOffset,easeRoomBoom,firstPersonRoom} from './room-view.js';
import {roomResponderState,stepRoomResponder,drawRoomResponder,roomStrideSupport} from './room-responder.js';
const $=id=>document.getElementById(id),cv=$('room'),g=cv.getContext('2d'),H=600,cy=289;
let W=1120,noticeUntil=-Infinity;
const stick=attachTouchStick($('touch-stick')),closeTools=attachToolDrawer($('mobile-tools'));
function syncFrame(){
 const box=cv.getBoundingClientRect(),w=playing?roomFrameWidth(box.width,box.height):1120;
 if(w===W)return;
 if(pointer)pointer={x:pointer.x*w/W,y:pointer.y};
 W=w;cv.width=w;
}
if(typeof ResizeObserver==='function')new ResizeObserver(syncFrame).observe(cv);
window.addEventListener('resize',syncFrame);
const options=new URLSearchParams(location.search);
const touchPreview=options.get('input')==='touch';
let useDrag=options.get('look')==='drag',lookOnly=false,wheelOpen=false,wheelSource=null;
const finePointer=matchMedia('(any-pointer:fine)');
const touchInput=e=>e.pointerType==='touch'||touchPreview;
let focal=445;
const nozzle=new Image();nozzle.src='../../assets/handline-first-person.webp';
const engine=new Image();engine.src='../../assets/engine.webp';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let s=makeRoomGame('cottage','smoke'),playing=false,last=0,acc=0,drag=null,use=null,tapSpray=false,pointer=null,flow=0,waterLag=0,pikeContact=null,homeOffset=0,manualUntil=0,boomLimit=1,firstPerson=false,exitBlend=1,pitchOffset=0;
const mouseNotice=attachMouseNotice(cv.parentElement);
const mouse=attachMouseLock(cv,$('capture-mouse'),{
 active:()=>playing,
 change:yes=>{
  if(!yes&&wheelOpen)closeRoomWheel();
  if(yes){useDrag=false;lookOnly=false;}
  mouseNotice(!playing?'off':yes||useDrag?'locked':'released');
  $('capture-mouse').hidden=yes||!playing;
  if(yes)resetPointerInput();else resetInput();
  if(yes)manualUntil=s.t+1.25;
  if(playing&&document.hasFocus()&&(yes||!document.activeElement?.closest('#controls')))cv.focus({preventScroll:true});
  syncLookMode();
 },
 fail:()=>{
  useDrag=true;mouseNotice('blocked');syncLookMode();
 }
});
function syncLookMode(){
 const desktop=finePointer.matches&&!touchPreview;
 $('drag-look').hidden=!desktop||!playing;
 $('drag-look').setAttribute('aria-pressed',String(lookOnly));
 $('drag-look').textContent=lookOnly?'Return to tools':'Drag look';
 $('room-help').textContent=(lookOnly?'Drag in the scene to look · Return to tools to scan, pike, or spray':useDrag?'Right-drag to look left, right, up, and down · Left click uses the tool':
  'Mouse looks · Hold right mouse for fine aim · Esc releases mouse · Right-drag when uncaptured')+
  ' · WASD moves · Shift runs · Hold Tab for tools (Q also works) · 1 Thermal · 2 Pike · 3 Nozzle';
}
$('drag-look').onclick=()=>{
 useDrag=true;lookOnly=!lookOnly;resetInput();mouse.release();mouseNotice('off');syncLookMode();cv.focus({preventScroll:true});
};
const isSupply=id=>id==='kit'||id==='extinguisher';
function useRoomGear(id){
 if(id==='thermal'){equipThermal();return;}
 if(id==='pike'){equipPike();return;}
 if(id==='nozzle'){leaveDragLook();s.tool='nozzle';s.feedback='Nozzle equipped. Hold to spray.';return;}
 if(!isSupply(id))return;
 const key=id==='kit'?'aid':'ext',label=id==='kit'?'First-aid kit':'Extinguisher';
 if(nearEngine(s))s[key]=id==='kit'?true:1;
 s.feedback=s[key]?label+' packed.':label+' is at engine staging.';
}
let enteredHouse=false;
const notebook=attachFieldNotes($('field-launch'),{
 getNotes:()=>cottageNotes(s,enteredHouse),
 suspend:()=>{const locked=mouse.locked();closeRoomWheel();mouse.release();resetInput();acc=0;return locked;},
 resume:(locked,relock)=>{if(playing){cv.focus({preventScroll:true});if(locked&&relock)mouse.capture();}else $('field-launch').focus();}
});
const roomWheel=createToolWheel(cv.parentElement,{
 equipOnly:true,
 aim:bounds=>{const r=cv.getBoundingClientRect(),p=displayedAim();return {x:r.left-bounds.left+p.x/W*r.width,y:r.top-bounds.top+p.y/H*r.height};},
 available:id=>playing&&(isSupply(id)||id==='thermal'||id==='nozzle'||id==='pike'&&Boolean(s.model.north)),
 selected:()=>s.tool,
 equip:useRoomGear,
 onPick:()=>closeRoomWheel()
});
function openRoomWheel(source){
 if(!playing||wheelOpen)return;
 wheelOpen=true;wheelSource=source;drag=use=null;tapSpray=false;held.delete('spray');
 s.vx=s.vz=s.speed=s.strafe=0;manualUntil=s.t+1.25;
 mouseNotice('off');roomWheel.show({locked:mouse.locked(),trigger:source});
}
function closeRoomWheel(commit=false){
 if(!wheelOpen)return;
 wheelOpen=false;wheelSource=null;roomWheel.hide({commit});
 cv.focus({preventScroll:true});
}
bindHoldTools(window,{allowTab:()=>mouse.locked()||document.activeElement===cv,enabled:()=>playing&&!wheelOpen&&!touchPreview,open:openRoomWheel,close:()=>closeRoomWheel(true),cancel:()=>closeRoomWheel()});
$('room-tool-wheel').onclick=()=>wheelOpen?closeRoomWheel():openRoomWheel('Tools');
function turnRoomCamera(dx,dy,mode){
 const next=roomLook(s.yaw,pitchOffset,dx,dy,cv.clientWidth,cv.clientHeight,H,mode);
 s.yaw=next.yaw;pitchOffset=next.pitchOffset;manualUntil=s.t+1.25;
}
const displayedAim=()=>!mouse.locked()&&!drag&&pointer||{x:W*.5,y:cy};
const getView=()=>roomView(s,{W,H,mid:cy+pitchOffset,focal:focal*Math.min(1,W/850),homeOffset,boomLimit,firstPerson,exitEase:exitBlend*(2-exitBlend)},playing);
const sight=()=>viewportAim(s,getView(),displayedAim());
let responder=roomResponderState(s);
function rememberAim(event){
 const r=cv.getBoundingClientRect();
 pointer={x:clamp((event.clientX-r.left)*W/r.width,0,W),y:clamp((event.clientY-r.top)*H/r.height,0,H)};
}
const wallAim=()=>{const a=sight();return viewedFacing(s,a.lateral,a.vertical);};
const propAim=()=>{const a=sight();return viewedFurniture(s,a.lateral,a.vertical);};
const held=new Set(),keys=new Set();
const color=(r,g,b)=>`rgb(${r|0},${g|0},${b|0})`;
const hash=x=>{const n=Math.sin(x*472.26+3.16)*31981;return n-Math.floor(n);};
const rgba=(r,g,b,a)=>`rgba(${r},${g},${b},${a})`;
function radial(x,y,r,ink,end='#0000'){
 const a=g.createRadialGradient(x,y,0,x,y,Math.max(.3,r));a.addColorStop(0,ink);a.addColorStop(1,end);return a;
}
function ellipse(x,y,rx,ry,ink){g.beginPath();g.ellipse(x,y,Math.max(.3,rx),Math.max(.3,ry),0,0,Math.PI*2);g.fillStyle=ink;g.fill();}
function graphics(){
 const nearNorth=s.model.north;
 const view=getView();
 const {inside,mid,basis,focal}=view,[fx,fz]=basis;
 if(cv.dataset.camera!==view.mode)cv.dataset.camera=view.mode;
 const third=view.mode==='third',cam=third?{...s,x:view.x,z:view.z,yaw:view.yaw}:s;
 const point=(wx,wz)=>projectRoomView(view,wx,0,wz);
 const cast=(dx,dz,len,ignore=false)=>castRoom(s.model,view.x,view.z,dx,dz,len,ignore);
 const shiftedMid=k=>mid+(view.eye-ROOM_EYE)*k;
 const paintCasing=(c,x,w)=>paintOpenCasing(g,c,x,w,c?shiftedMid(focal/c.t):mid,focal,s.model.palette);
 drawRoomGround(g,cam,basis,view,inside);
 const increment=W>1440?3:2,depth=[],visibleContents=new Map(),visibleWalls=new Map();
 const hotContents=s.model.contents?.filter(o=>o.lit)||[];
 for(let x=0;x<W;x+=increment){
  const lateral=(x+.5-W*.5)/focal,rx=fx-fz*lateral,rz=fz+fx*lateral,mag=Math.hypot(rx,rz);
  const nearest=cast(rx,rz,24);
  const prop=nearest?.cell.kind==='furniture'?nearest:null;
  const hit=prop?cast(rx,rz,24,true):nearest;
  const casing=openCasing(s.model.doors,cam,rx,rz,nearest?nearest.t/mag:Infinity);
  const frontJamb=casing&&(casing.u<.105||casing.u>.895);
  depth.push(nearest?nearest.t/mag:Infinity);
  const paintProp=()=>{
   if(!prop)return;
   const c=(prop.side?prop.x:prop.z),u=c-Math.floor(c);
   const k=focal/Math.max(.18,prop.t/mag),o=prop.cell.item;
   furnitureStrip(g,prop,x,increment+.3,mid,k,u,view.eye,view,rx/mag,rz/mag);
   if(o.lit&&!frontJamb){
    const seen=visibleContents.get(o);
    const box=seen??{left:x,right:x,k:0,n:0,runs:[]};
    box.right=x+increment;box.k+=k;box.n++;
    addVisibleFireStrip(box.runs,x,increment);
    if(!seen)visibleContents.set(o,box);
   }
  };
  if(!hit){paintProp();paintCasing(casing,x,increment+.2);continue;}
  const d=Math.max(.18,hit.t/mag),k=focal/d,h=k*2.62,top=shiftedMid(k)-k*1.06;
  const coord=hit.side?hit.x:hit.z,u=coord-Math.floor(coord);
  // A door can expose the other finish before the player crosses it.
  const interiorSide=facingInside(s.model,hit,cam);
  const bounce=interiorSide?hotContents.reduce((n,o)=>n+Math.max(0,1-Math.hypot(hit.x-o.x-.5,hit.z-o.z-.5)/3.4)*o.heat*.0015,0):0;
  const shade=(hit.side?1:.83)*Math.max(.46,1-d*.026)*(interiorSide?.88:1)+Math.min(.21,bounce);
  if(hit.cell.kind==='door'){
   const hot=hit.cell.risk&&!hit.cell.cleared;
   const raw=hot?[130,86,60]:hit.cell.id==='entry'?s.model.palette.entry:[154,112,77];
   const base=raw.map(c=>c*shade);
   g.fillStyle=color(...base);g.fillRect(x,top,increment,h+.6);
   const panel=u>.13&&u<.87, margin=u<.07||u>.93;
   g.fillStyle=margin?color(196*shade,174*shade,137*shade):color(base[0]*.77,base[1]*.77,base[2]*.76);
   if(margin){
    g.fillRect(x,top,increment,h);
    g.fillStyle=u<.031||u>.968?'#443d2eb6':'#ede0b79b';g.fillRect(x,top,increment,h);
   }
   else if(panel){
    g.fillRect(x,top+h*.12,increment,h*.29);g.fillRect(x,top+h*.58,increment,h*.25);
    g.fillStyle='#dfbb8050';g.fillRect(x,top+h*.41,increment,Math.max(1,k*.024));g.fillRect(x,top+h*.82,increment,Math.max(1,k*.023));
    g.fillStyle='#2b201a66';g.fillRect(x,top+h*.12,increment,Math.max(1,k*.019));g.fillRect(x,top+h*.58,increment,Math.max(1,k*.019));
   }
   if(Math.abs(u-.77)<.032){g.fillStyle='#c7ad7d';g.fillRect(x,top+h*.56,increment,Math.max(2,k*.052));}
   if(s.tool==='thermal'&&s.thermal?.door===hit.cell.id&&s.thermal.until>s.t&&hot){
    const a=Math.sin(u*Math.PI)*.55;
    g.fillStyle=rgba(246,136,57,a*.56);g.fillRect(x,top+h*.16,increment,h*.64);
   }
  }else{
   const cavity=cavityForHit(s.model,hit);
   if(cavity?.id==='north'&&!s.model.wholeHouse)wallFinishStrip(g,cavity,wallFace(cavity,hit.z),hit.x,x,increment+.3,shiftedMid(k),k,shade);
   else paintFaceStrip(g,hit,x,increment+.21,top,k,shade,interiorSide,s.model.palette);
   if(cavity){
    if(!prop&&!frontJamb){
     let runs=visibleWalls.get(cavity);
     if(!runs)visibleWalls.set(cavity,runs=[]);
     addVisibleFireStrip(runs,x,increment);
    }
    const skin=wallFace(cavity,hit.z);
    const c=cavity.sections.find(c=>Math.abs(hit.x-c.x)<c.halfW*1.56);
    if(c)cavityStrip(g,c,skin,hit.x,x,increment+.3,shiftedMid(k),k);
    for(const cut of cavity.cuts[skin])if(Math.abs(hit.x-cut.x)<=cut.halfW)
     pikeCutStrip(g,cut,skin,hit.x,x,increment+.3,shiftedMid(k),k);
   }else if(nearNorth){
    const p=facingPlane(hit,cam),along=hit[p.along],face=interiorSide?'inside':'outside';
    for(const cut of s.model.cutFaces.get(p.key)||[])if(Math.abs(along-cut.x)<cut.halfW)
     pikeCutStrip(g,cut,face,along,x,increment+.3,shiftedMid(k),k);
   }
  }
  paintProp();paintCasing(casing,x,increment+.2);
 }
 for(const [o,box] of visibleContents){
  const width=box.right-box.left;
  if(width<10)continue;
  const k=box.k/box.n,source=projectRoomView(view,o.x+.5,0,o.z+.5);
  const x=clamp(source?.x??(box.left+box.right)*.5,box.left,box.right);
  const y=shiftedMid(k)+(ROOM_EYE-(o.kind==='sofa'?.49:furnitureHeight(o)*.76))*k;
  clipFireToStrips(g,box.runs,H,()=>drawFlameBank(g,{x,y,width:Math.min(width*.68,k*.74),height:k*.85,
   heat:clamp(o.heat/86,.28,1),seed:o.x*17+o.z,time:s.t,reduced:reduced.matches,wind:.08}));
 }
 function billboard(wx,wz,fn){
  const q=point(wx,wz);if(!q||q.x<-140||q.x>W+140||depth[clamp(Math.floor(q.x/increment),0,depth.length-1)]<q.d-.13)return;
  fn(q,q.y,focal/q.d);
 }
 for(const cavity of s.model.cavityWalls)for(const c of cavity.sections){
  if(!c.lit)continue;
  const skin=wallFace(cavity,cam.z);
  const port=c.skin[skin].manual&&!c.skin[skin].burnThrough?cavity.cuts[skin].find(cut=>cut.section===c&&cut.opening>.28):null;
  const origin=port?{...c,x:port.x,y:port.y}:c;
  const q=point(origin.x,cavity.row+(skin==='inside'?1.004:-.004));
  if(q&&q.x>=0&&q.x<W)clipFireToStrips(g,visibleWalls.get(cavity),H,()=>cavityFire(g,origin,skin,q,shiftedMid(focal/q.d),focal/q.d,reduced.matches?0:s.t));
 }
 if(s.model.furnished)for(const door of s.model.doors.filter(d=>d.id==='interior'||d.id==='rear-exit')){
  const blocked=s.model.contents.find(o=>o.id===(door.id==='rear-exit'?'rear-shelf':'shelf'))?.fallen;
  billboard(door.x+.5,door.z+(s.z<door.z?-.04:1.04),(q,f,k)=>{
   const tag=door.id==='rear-exit'?'REAR EXIT':s.z>door.z+.5?'REAR ROOMS':'FRONT EXIT';
   const width=clamp(k*.82,65,117),y=f-k*2.21;
   g.fillStyle=blocked?'#572d29ed':'#273b31ec';g.fillRect(q.x-width*.5,y-9,width,18);
   g.font='700 10px system-ui';g.textAlign='center';g.fillStyle=blocked?'#ffd0ad':'#e5ead4';
   g.fillText(blocked?'BLOCKED':tag,q.x,y+3);
  });
 }
 billboard(...s.model.engine,(q,f,k)=>{
  if(inside||!playing||Math.hypot(s.x-s.model.engine[0],s.z-s.model.engine[1])>4.2)return;
  if(engine.naturalWidth){
   const w=Math.min(212,k*2.35),h=w*1.45/2.35;
   g.drawImage(engine,q.x-w*.55,f-h,w,h);
   if(nearEngine(s)){g.textAlign='center';g.font='bold 11px system-ui';g.fillStyle='#f3e4b3';g.fillText('STAGING',q.x,f-h-7);}
  }
 });
 if(!inside){
  const [ex,ez]=s.model.entrance;
  for(const [sx,sz,size] of [[ex-1.24,ez+1.53,.73],[ex+2.34,ez+1.54,.82]]){
   billboard(sx,sz,(q,f,k)=>{
    const r=k*size;
    ellipse(q.x+r*.39,f-2,r*1.14,r*.26,'#263c2874');
    const stem=g.createLinearGradient(q.x-r*.30,f,q.x+r*.30,f-r*.47);
    stem.addColorStop(0,'#3d4a2e');stem.addColorStop(1,'#796946');
    g.fillStyle=stem;g.beginPath();g.moveTo(q.x-r*.275,f);g.lineTo(q.x-r*.12,f-r*.52);g.lineTo(q.x+r*.17,f-r*.52);g.lineTo(q.x+r*.28,f);g.closePath();g.fill();
    for(let j=0;j<31;j++){
     const n=hash(j*19+sx),y=hash(j*51.8+sz),left=hash(j*72+sx);
     const cx=q.x+r*(left-.5)*1.84,cy=f-r*(.28+Math.sqrt(Math.max(0,1-(left*2-1)**2))*.71*y),w=r*(.17+n*.18);
     const leaf=g.createLinearGradient(cx-w,cy-w,cx+w,cy+w);
     leaf.addColorStop(0,j%4?'#8e9f63':'#b2b779');leaf.addColorStop(.50,'#657b4b');leaf.addColorStop(1,'#435c3d');
     ellipse(cx,cy,w,w*.77,leaf);
    }
   });
  }
 }
 if(inside||s.model.doors[0].open){
  const ex=s.model.entrance[0],ez=s.model.entrance[1];
  for(const [wx,wz] of [[ex+.49,ez-1.7],[s.model.hot[0]+.49,s.model.hot[1]-1.21]]){
   billboard(wx,wz,(q,f,k)=>{
    const y=f-k*2.41,r=k*.20;
    if(r<2||r>54)return;
    ellipse(q.x,y,r*2.65,r*1.55,radial(q.x,y,r*2.65,'#f7c97b45'));
    g.fillStyle='#625340';g.fillRect(q.x-r*.14,y-r*.80,r*.28,r*.80);
    const shade=g.createLinearGradient(q.x-r,y-r*.12,q.x+r,y+r*.32);
    shade.addColorStop(0,'#866850');shade.addColorStop(.48,'#e2c198');shade.addColorStop(1,'#9d7f5c');
    ellipse(q.x,y+r*.15,r,r*.42,shade);
    ellipse(q.x,y+r*.34,r*.80,r*.18,'#f7d79d');
   });
  }
 }
 const hose=s.hose.map(([x,z])=>{
  const q=point(x,z);return q?.d>.27&&depth[clamp(Math.floor(q.x/increment),0,depth.length-1)]>=q.d-.19?
   {x:q.x,y:q.y-focal*.05/q.d,k:focal/q.d}:null;
 });
 g.lineCap='round';
 for(let i=1;i<hose.length;i++){
  const a=hose[i-1],b=hose[i];if(!a||!b)continue;
  const w=clamp(b.k*.031,1.2,12);
  for(const [gap,ink] of [[1.3,'#5b503e'],[1,'#b29a72'],[.36,'#e0bd82']]){
   g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.strokeStyle=ink;g.lineWidth=w*gap;g.stroke();
  }
 }
 if(!nearNorth)billboard(...s.model.fire,(q,f,k)=>{
  const cabinet=s.model.name.includes('garage');
  const ww=k*(cabinet?.66:.52),height=k*(cabinet?1.04:.82),tier=f-height;
  const top=g.createLinearGradient(q.x-ww,tier,q.x+ww,tier+height);
  top.addColorStop(0,cabinet?'#383d38':'#685143');top.addColorStop(1,cabinet?'#555b52':'#967663');
  ellipse(q.x,f,ww,Math.min(28,k*.10),'#221b1555');
  g.fillStyle=top;g.fillRect(q.x-ww,tier,ww*2,height*.61);
  g.fillStyle='#504039';g.fillRect(q.x-ww,tier-height*.055,ww*2,height*.09);
  g.fillRect(q.x-ww*.90,tier+height*.56,ww*.11,height*.44);
  g.fillRect(q.x+ww*.76,tier+height*.56,ww*.11,height*.44);
  for(let j=1;j<3;j++){g.fillStyle='#b0a18b54';g.fillRect(q.x-ww*.70,tier+height*j*.185,ww*1.4,Math.min(2,k*.016));}
  if(s.heat<=0)return;
  f=tier;
  const power=.46+s.heat/110,clock=reduced.matches?0:s.t;
  ellipse(q.x,f-k*.25,k*.59,k*.30,radial(q.x,f-k*.25,k*.64,'#ef7d386b'));
  for(let i=0;i<11;i++){
   const u=(clock*.52+i*.078)%1,n=hash(i*31),x=q.x+k*((n-.5)*.62+u*u*.23),y=f-k*(u*.89+.25);
   const r=k*(.15+.26*u)*power;
   ellipse(x,y,r,r*.73,radial(x,y,r,rgba(47,42,38,(1-u)*.42)));
  }
  for(let i=0;i<10;i++){
   const n=hash(i),u=.55+Math.sin(clock*(7+i*.21)+i)*.18+n*.45,x=q.x+k*(i-4.5)*.062,len=k*u*power, w=k*(.069+n*.057);
   g.beginPath();g.moveTo(x-w,f);g.bezierCurveTo(x-w*1.05,f-len*.47,x+w*.38,f-len*.72,x+w*.29,f-len);
   g.bezierCurveTo(x+w*.98,f-len*.48,x+w*1.03,f-len*.33,x+w,f);g.closePath();
   const z=g.createLinearGradient(x,f-len,x,f);z.addColorStop(0,'#ec491300');z.addColorStop(.43,'#ff7a23ad');z.addColorStop(.89,'#ffcc63e7');z.addColorStop(1,'#fff2a5');g.fillStyle=z;g.fill();
  }
 });
 // An elevated exterior eye can see the roof over distant room walls.
 if(!inside&&view.eye>2.63)drawRoofPlanes(g,cam,basis,view);
 // Local smoke silhouettes emphasize visible room fires, without giving
 // away an unlit hidden pocket or tinting the view outside the house.
 if(inside&&s.model.wholeHouse&&!reduced.matches){
  const front=s.z>s.model.doors[1].z+.5;
  const roomHeat=hotContents.filter(o=>(o.z>s.model.doors[1].z)===front).reduce((a,b)=>a+b.heat,0);
  if(roomHeat>0){
   const haze=g.createLinearGradient(0,0,0,H*.45);
   haze.addColorStop(0,rgba(55,49,42,Math.min(.16,roomHeat*.00165)));
   haze.addColorStop(.53,rgba(58,51,42,Math.min(.085,roomHeat*.0008)));
   haze.addColorStop(1,'#50483c00');
   g.fillStyle=haze;g.fillRect(0,0,W,H*.45);
  }
 }
 const aim=displayedAim();
 const actualAim=viewportAim(s,view,aim);
 const exterior=third?drawRoomResponder(g,s,responder,view,s.swing>0?pikeContact:null,reduced.matches,actualAim.world,hose.at(-1)):null;
 const exteriorMuzzle=exterior?.muzzle;
 if(third&&exteriorMuzzle&&s.tool==='nozzle'&&(s.waterOn||waterLag>0)){
  const gun=exteriorJetPose(exteriorMuzzle,aim);
  if(gun)drawRoomJet(g,gun,{time:reduced.matches?0:s.t,fill:Math.min(1,flow*1.35),
   pressure:s.waterOn?.70:.37,alpha:s.waterOn?1:waterLag*.40,impact:Boolean(actualAim.world)});
 }
 const carry=reduced.matches?{x:0,y:0}:responder.carry;
 const gun=!third&&s.tool==='nozzle'?nozzlePose(aim,W,H,{sway:carry.x,flow}):null;
 if(gun){
  const read=sight(),[fx,fz]=forward(s.yaw),rx=fx-fz*read.lateral,rz=fz+fx*read.lateral;
  const hit=nearNorth&&castRoom(s.model,s.x,s.z,rx,rz,12);
  const hitY=hit?ROOM_EYE+read.vertical*hit.t/Math.hypot(rx,rz):Infinity;
  const hitTop=hit?.cell.kind==='furniture'?furnitureHeight(hit.cell.item):2.62;
  const impact=!nearNorth||Boolean(hit&&hitY>=0&&hitY<=hitTop);
  if(s.waterOn||waterLag>0){
   drawRoomJet(g,gun,{time:reduced.matches?0:s.t,fill:Math.min(1,flow*1.35),
    pressure:s.waterOn?1:.52,alpha:s.waterOn?1:waterLag*.40,impact});
  }
  drawNozzleHands(g,nozzle,gun,W,H);
 }
 // The reticle, tool pose and simulation all use the same viewport point.
 g.lineWidth=1.6;g.strokeStyle=s.tool==='thermal'?'#ebbc77':'#eef6ea';
 const cursor=aim;
 const surface=nearNorth&&playing&&s.tool==='thermal'?(propAim()?.cell.item||wallAim()?.section):null;
 const wallReading=nearNorth&&playing&&s.tool==='thermal'&&Boolean(surface||wallAim());
 const reading=wallReading?{strength:surface?.heat>=11?Math.min(1,.33+surface.heat/125):0}:null;
 if(playing&&!third&&s.tool==='thermal'){
  const doorHot=!nearNorth&&s.thermal?.until>s.t&&s.thermal.door==='interior'&&!s.model.doors[1].cleared;
  g.save();g.translate(carry.x,carry.y);
  drawThermalHands(g,nozzle,handPose('thermal',cursor,W,H),W,H,reading||(doorHot?{strength:.8}:null));
  g.restore();
 }else if(playing&&!third&&nearNorth&&s.tool==='pike'){
  const active=s.swing>0;
  const contact=active&&pikeContact?point(pikeContact.hit.x,pikeContact.hit.z):null;
  const strike=contact?{x:contact.x,y:mid+(ROOM_EYE-pikeContact.y)*focal/contact.d}:cursor;
  const progress=active?1-s.swing/.42:null;
  g.save();if(!active)g.translate(carry.x,carry.y);
  drawPikeHands(g,nozzle,handPose('pike',strike,W,H,{progress,reduced:reduced.matches}),W,H);
  g.restore();
 }
 if(reading)drawThermalSweep(g,cursor,reading,W,H);
 else {g.beginPath();g.arc(cursor.x,cursor.y,5,0,Math.PI*2);g.stroke();}
 if(s.flash>0){
  g.fillStyle=rgba(236,123,45,reduced.matches?.29:s.flash*.83);g.fillRect(0,0,W,H);
 }
}
function ui(){
 if(!playing)return;
 $('scene-title').textContent=s.model.name;
 const door=viewedDoor(s);
 const wall=s.model.north,house=s.model.wholeHouse;
 const insideHouse=cv.dataset.camera==='first',area=insideHouse?(s.z>s.model.doors[1].z+.58?'Front living room':s.x>=10?'Utility room':'Rear room'):'Exterior';
 const remaining=house?houseRemaining(s.model).total:0;
 const next=$('next-level'),showNext=Boolean(house&&s.complete);
 if(showNext){next.hidden=false;}
 else if(!next.hidden){next.hidden=true;}
 $('current').textContent=house?(s.complete?'House clear · damage remains':house.name+' · '+area+' · '+remaining+' to cool'):s.model.furnished?(s.complete?'Contents cool · damage remains':furnishedRoutes(s).label):
  wall?(s.complete?'All cavities cool · damage remains':cv.dataset.camera==='first'?'North wall · inside':s.z<=wall.row?'North wall · outside':'Exterior · approach'):door?.cell.name??(s.z<5?'Room interior':'On scene');
 $('wall-pike').hidden=!wall;$('room-restart').hidden=!wall;$('open').hidden=Boolean(wall);$('report').hidden=Boolean(wall);
 $('wall-pike').setAttribute('aria-pressed',String(s.tool==='pike'));
 $('room-swing').hidden=s.tool!=='pike'||!wall;
 $('room-swing').disabled=s.swing>0||wheelOpen;
 $('tool-hint').hidden=s.tool!=='pike'||!wall;
 if(s.tool==='pike'&&wall){const hint=pikeHint(s,wallAim());if($('tool-hint').textContent!==hint)$('tool-hint').textContent=hint;}
 $('water').value=s.water;
 const supply=waterNotice(s.water,nearEngine(s));
 const waterStatus=$('water-status');
 if(waterStatus.textContent!==supply)waterStatus.textContent=supply;
 const cue=s.feedback;
 if($('cue').textContent!==cue){$('cue').textContent=cue;noticeUntil=s.t+2.15;}
 $('cue').classList.toggle('quiet',s.t>=noticeUntil);
 $('select-hose').setAttribute('aria-pressed',String(s.tool==='nozzle'));
 $('scan').setAttribute('aria-pressed',String(s.tool==='thermal'));$('spray').setAttribute('aria-pressed',String(s.tool==='nozzle'));
 $('equipment').hidden=!nearEngine(s);if(!nearEngine(s))$('gear').hidden=true;
 $('first-aid').disabled=s.aid;$('ext').disabled=s.ext>0;
 if(s.status!=='active'){
  closeRoomWheel();playing=false;mouse.release();mouseNotice('off');$('capture-mouse').hidden=true;delete cv.dataset.playing;document.body.classList.remove('fire-playing');closeTools();stick.reset();syncFrame();held.clear();keys.clear();$('controls').hidden=true;$('gear').hidden=true;
  $('out-title').textContent=s.status==='clear'?'Room clear.':s.status==='trapped'?(s.caught?'Caught by falling furniture.':'Exit routes blocked.'):'Scenario stopped.';
  $('out-text').textContent=s.feedback;$('outcome').hidden=false;$('outcome').focus();
 }
}
const moves={forward:'go',back:'back', 'turn-left':'left','turn-right':'right',spray:'spray'};
function leaveDragLook(){
 if(!lookOnly)return;
 lookOnly=false;resetPointerInput();syncLookMode();
}
function equipPike(){
 if(!s.model.north)return;
 leaveDragLook();
 s.tool='pike';s.feedback='Pike equipped. Aim at a nearby wall and click or tap to swing.';
 cv.focus({preventScroll:true});
}
function equipThermal(){leaveDragLook();s.tool='thermal';s.feedback='Thermal equipped. Aim at a surface, then scan with a click or tap.';}
function thermal(){s.tool='thermal';const prop=propAim()?.cell.item;if(prop){s.feedback=prop.heat>=11?'Thermal: '+prop.name.toLowerCase()+' is warm.':'Thermal: no heat detected on the '+prop.name.toLowerCase()+'.';return;}scan(s,s.model.north?wallAim():undefined,sight());}
function pike(){
 s.tool='pike';
 const hit=wallAim();
 const swing=swingRoomPike(s,hit??null);
 if(!swing)return;
 const aimed=sight().world;
 pikeContact=swing.contact?hit:aimed?{hit:{x:aimed.x,z:aimed.z},y:aimed.y}:null;
}
function resetPointerInput(){drag=use=null;tapSpray=false;pointer=null;}
function resetInput(){stick.reset();held.clear();keys.clear();resetPointerInput();}
function stop(){closeRoomWheel();lookOnly=false;resetInput();pikeContact=null;flow=waterLag=homeOffset=manualUntil=pitchOffset=0;boomLimit=exitBlend=1;}
function start(event){
 s=makeRoomGame($('building').value,$('dispatch').value,$('entry').value,$('layout').value,$('difficulty').value);focal=s.model.north?445:591;responder=roomResponderState(s);stop();closeTools();enteredHouse=false;noticeUntil=2.75;playing=true;firstPerson=firstPersonRoom(s);acc=0;
 $('next-level').hidden=true;$('next-level').href='../?level=2&difficulty='+encodeURIComponent(s.model.wholeHouse?.id??'easy');
 $('intro').hidden=true;$('outcome').hidden=true;$('controls').hidden=false;$('cue').hidden=false;$('readout').hidden=false;
 cv.dataset.playing='true';document.body.classList.add('fire-playing');syncFrame();cv.focus({preventScroll:true});
 $('capture-mouse').hidden=!finePointer.matches||touchPreview;
 syncLookMode();
 if(!useDrag&&wantsMouseLock(event,finePointer.matches,touchPreview))mouse.capture();
 ui();
}
$('enter').onclick=start;
$('again').onclick=()=>{$('next-level').hidden=true;$('intro').hidden=false;$('outcome').hidden=true;$('readout').hidden=true;$('cue').hidden=true;$('building').focus();};
function configure(){
 const mode=$('dispatch').value;
 const house=mode==='house';
 $('entry-label').hidden=mode==='room'||house;
 $('building-label').hidden=house;
 $('difficulty-label').hidden=!house;
 $('entry').querySelector('[value=outside]').disabled=mode==='furniture';
 if(mode==='furniture'&&$('entry').value==='outside')$('entry').value='inside';
 $('layout-label').hidden=mode!=='furniture';
 $('brief-text').textContent=house?HOUSE_LEVELS[$('difficulty').value].brief:mode==='room'?'Enter the front room, check the closed interior door, and put out the fire in the back room. The engine stays parked outside.':mode==='furniture'?'Furniture can catch fire and fall across an exit. Cool the contents or retreat through the other doorway before both routes are blocked.':WALL_DISPATCH[mode].brief+' You can work the same cavities from inside or outside.';
 syncLookMode();
 if(mode==='room')$('room-help').textContent+=' · E opens doors · R reports';
 if(!playing){s=makeRoomGame($('building').value,mode,'curb-preview',$('layout').value,$('difficulty').value);focal=s.model.north?445:591;}
}
for(const id of ['building','dispatch','entry','layout','difficulty'])$(id).onchange=configure;
$('room-restart').onclick=()=>{stop();playing=false;mouse.release();mouseNotice('off');$('capture-mouse').hidden=true;delete cv.dataset.playing;document.body.classList.remove('fire-playing');closeTools();syncFrame();$('controls').hidden=$('gear').hidden=true;$('again').click();configure();};
$('wall-pike').onclick=equipPike;
$('room-swing').onclick=()=>{leaveDragLook();pike();cv.focus({preventScroll:true});};
$('select-hose').onclick=()=>{leaveDragLook();s.tool='nozzle';s.feedback='Tap the target, then hold Spray.';};
$('scan').onclick=()=>{equipThermal();cv.focus({preventScroll:true});};
$('open').onclick=()=>{openDoor(s);cv.focus({preventScroll:true});};
$('report').onclick=()=>{report(s);cv.focus({preventScroll:true});};
$('equipment').onclick=()=>{$('gear').hidden=!$('gear').hidden;};
$('first-aid').onclick=()=>{if(nearEngine(s)){s.aid=true;s.feedback='First-aid kit packed.';}};
$('ext').onclick=()=>{if(nearEngine(s)){s.ext=1;s.feedback='Extinguisher packed for the next exercise.';}};
$('close-gear').onclick=()=>{$('gear').hidden=true;cv.focus({preventScroll:true});};
$('spray').oncontextmenu=e=>e.preventDefault();
for(const [id,action] of Object.entries(moves)){
 const b=$(id);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(action);if(action==='spray')s.tool='nozzle';};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>held.delete(action));
 if(id==='spray')b.onclick=e=>{if(e.detail!==0)return;s.tool='nozzle';held.add(action);setTimeout(()=>held.delete(action),450);};
}
cv.oncontextmenu=e=>{if(playing)e.preventDefault();};
cv.onpointerdown=e=>{
 if(wheelOpen){if(mouse.locked()&&e.button===0){e.preventDefault();roomWheel.pick();}return;}
 if(!playing||drag||use||e.button!==0&&e.button!==2)return;
 if(s.tool!=='pike'&&!useDrag&&mouse.captureOnPress(e,touchInput(e))){e.preventDefault();return;}
 if(mouse.locked()&&e.button!==0)return;
 e.preventDefault();cv.focus({preventScroll:true});
 if(!mouse.locked()){rememberAim(e);cv.setPointerCapture(e.pointerId);}
 if(e.button===2||lookOnly&&s.tool!=='pike'&&!touchInput(e)){drag={id:e.pointerId,x:e.clientX,y:e.clientY,button:e.button};pointer=null;mouseNotice('off');}
 else if(s.tool==='pike'&&!touchInput(e))pike();
 else use={id:e.pointerId,tool:s.tool,touch:touchInput(e),x:e.clientX,y:e.clientY,stepped:false};
};
cv.onpointermove=e=>{
 if(!playing||wheelOpen||mouse.locked()||drag&&drag.id!==e.pointerId||use&&use.id!==e.pointerId)return;
 // A swipe looks even with the hose equipped. A short tap aims or uses the selected tool.
 if(use?.touch&&isTouchSwipe(use,e.clientX,e.clientY)){
  drag={id:use.id,x:use.x,y:use.y,touch:true};use=null;
 }
 if(drag){
  turnRoomCamera(e.clientX-drag.x,e.clientY-drag.y,'drag');
  drag.x=e.clientX;drag.y=e.clientY;pointer=null;
 }else rememberAim(e);
};
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{
 if(drag?.id===e.pointerId){if(ev==='pointerup'&&e.button!==drag.button&&!drag.touch)return;pointer=null;drag=null;return;}
 if(use?.id!==e.pointerId)return;
 const action=use;use=null;
 if(!playing||ev!=='pointerup'||s.tool!==action.tool)return;
 if(!mouse.locked())rememberAim(e);
 if(action.tool==='nozzle'){if(action.touch)s.feedback='Aim set. Hold Spray.';else tapSpray=!action.stepped;}
 else if(action.tool==='thermal')thermal();
 else if(s.model.north&&action.tool==='pike')pike();
});
window.addEventListener('mousemove',e=>{
 if(wheelOpen){roomWheel.move(e.movementX,e.movementY);return;}
 if(!playing||!mouse.locked()||!e.movementX&&!e.movementY)return;
 turnRoomCamera(e.movementX,e.movementY,e.buttons&2?'precision':'mouse');
});
const codes=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyE','KeyR','KeyT','Digit1','Digit2','Digit3','Space','ShiftLeft','ShiftRight'];
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&wheelOpen){closeRoomWheel();return;}
 if(wheelOpen){
  const id=fireToolShortcut(e.code);if(id&&!e.repeat){e.preventDefault();roomWheel.pick(id);}
  return;
 }
 if(!playing||!codes.includes(e.code)||e.ctrlKey||e.altKey||e.metaKey||e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return;
 e.preventDefault();keys.add(e.code);if(e.repeat)return;
 if(e.code==='KeyT')equipThermal();
 if(fireToolShortcut(e.code))useRoomGear(fireToolShortcut(e.code));
 if(e.code==='KeyE'&&!s.model.north)openDoor(s);
 if(e.code==='KeyR'&&!s.model.north)report(s);
 if(e.code==='Space'&&!lookOnly&&s.tool!=='nozzle'){if(s.tool==='pike')pike();else thermal();keys.delete('Space');}
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{closeRoomWheel();resetInput();mouse.release();});
const on=(...k)=>k.some(x=>keys.has(x)||held.has(x));
function loop(now){
 const dt=Math.min(last?(now-last)/1000:0,.067);last=now;
 if(notebook.isOpen()){acc=0;requestAnimationFrame(loop);return;}
 acc+=dt;
 while(acc>=1/60){
  acc-=1/60;if(!playing&&s.flash<=0)continue;
  const before=getView(),read=sight();
  const go=wheelOpen?0:clamp(+on('go','KeyW','ArrowUp')-on('back','KeyS','ArrowDown')+stick.z,-1,1),side=wheelOpen?0:clamp(+on('KeyD')-on('KeyA')+stick.x,-1,1),
   turn=wheelOpen?0:+on('right','ArrowRight')-on('left','ArrowLeft'),mouseSpray=use?.tool==='nozzle'&&!use.touch&&s.tool==='nozzle',spray=!wheelOpen&&!lookOnly&&(on('spray')||s.tool==='nozzle'&&on('Space')||mouseSpray||tapSpray);
  if(wheelOpen)manualUntil=s.t+1.25;
  if(mouseSpray)use.stepped=true;
  tapSpray=false;
  const look=turn;
  if(look)manualUntil=s.t+1.25;
  roomsStep(s,{go,side,turn:look,sprint:on('ShiftLeft','ShiftRight'),spray,...read,
   support:before.mode==='third'?(x,z)=>roomStrideSupport(responder,x,z):null,aimFor:sight});
  const work=s.swing>0&&pikeContact?{x:pikeContact.hit.x,y:pikeContact.y,z:pikeContact.hit.z}:s.waterOn?sight().world:null;
  stepRoomResponder(responder,s,1/60,work);
  if(!spray&&s.swing<=0){
   const want=!mouse.locked()&&drag===null&&s.t>=manualUntil&&go>=0&&(go||side)?homeYawOffset(s):0;
   if(go||side||turn||drag!==null)homeOffset+=(want-homeOffset)*(reduced.matches?1:.07);
  }
  firstPerson=firstPersonRoom(s,firstPerson);enteredHouse||=firstPerson;
  const after=getView();
  if(before.mode!==after.mode){
   homeOffset=0;boomLimit=after.naturalClearance??1;
   exitBlend=reduced.matches||after.mode==='first'?1:0;
  }else if(after.mode==='third'){
   exitBlend=Math.min(1,exitBlend+(1/60)/.37);
   boomLimit=easeRoomBoom(boomLimit,after.naturalClearance,1/60,reduced.matches);
  }
 }

 flow=s.waterOn?Math.min(1,flow+dt*12):Math.max(0,flow-dt*4);
 waterLag=s.waterOn?1:Math.max(0,waterLag-dt*6);
 graphics();ui();requestAnimationFrame(loop);
}
configure();
 $('enter').disabled=false;$('enter').textContent='Start room call';
requestAnimationFrame(loop);
