const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function stickVector(x,y,cx,cy,radius){
 const dx=x-cx,dy=y-cy,dist=Math.hypot(dx,dy);
 if(!Number.isFinite(dist)||!Number.isFinite(radius)||dist===0||radius<=0)return {x:0,z:0,dx:0,dy:0};
 const raw=clamp(dist/radius,0,1),power=clamp((raw-.14)/.86,0,1),travel=radius*raw/dist;
 return {x:dx/dist*power,z:-dy/dist*power,dx:dx*travel,dy:dy*travel};
}
// Pointer capture makes thumb drift beyond the pad safe; only the
// originating contact can move or release it. A second finger is free.
export function attachTouchStick(el){
 const thumb=el.querySelector('.stick-thumb');
 let active=null,x=0,z=0,origin=null;
 function reset(){
  const old=active;active=null;x=z=0;origin=null;
  if(old!==null&&el.hasPointerCapture?.(old))el.releasePointerCapture(old);
  thumb.style.transform='translate(-50%,-50%)';
  el.classList.remove('moving');
 }
 function move(e){
  if(e.pointerId!==active)return;
  const v=stickVector(e.clientX,e.clientY,origin.x,origin.y,origin.r);
  x=v.x;z=v.z;
  thumb.style.transform=`translate(calc(-50% + ${v.dx}px),calc(-50% + ${v.dy}px))`;
 }
 el.addEventListener('pointerdown',e=>{
  if(active!==null||e.button!==0)return;
  e.preventDefault();
  const r=el.getBoundingClientRect();
  active=e.pointerId;origin={x:r.left+r.width/2,y:r.top+r.height/2,r:Math.min(r.width,r.height)*.35};
  el.setPointerCapture(e.pointerId);el.classList.add('moving');move(e);
 });
 el.addEventListener('pointermove',move);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  el.addEventListener(event,e=>{if(e.pointerId===active)reset();});
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 return {get x(){return x},get z(){return z},reset};
}
export function isTouchSwipe(start,x,y,threshold=9){
 return Math.hypot(x-start.x,y-start.y)>threshold;
}

export function attachToolDrawer(button,root=document.querySelector('main')){
 const set=open=>{root.classList.toggle('tools-open',open);button.setAttribute('aria-expanded',String(open));};
 button.addEventListener('click',()=>set(!root.classList.contains('tools-open')));
 root.addEventListener('click',e=>{if(e.target.closest('[data-drawer-pick]'))set(false);});
 root.addEventListener('pointerdown',e=>{if(e.target.closest('canvas'))set(false);});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('tools-open')){set(false);button.focus();}});
 return ()=>set(false);
}
export function roomFrameWidth(width,height,basis=600){
 const ratio=width/height;
 return Number.isFinite(ratio)&&ratio>0?Math.round(clamp(ratio*basis,232,2400)):1120;
}
