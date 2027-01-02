// Holds the mouse inside the game while you fly, so it can't wander onto another screen, and lets it go on every menu.
// The browser can refuse for a moment, for example just after Esc. Then the mouse works the old way, and the next click or a short wait asks again.
const lim=(v,a,b)=>v<a?a:v>b?b:v;
export class MouseHold{
  constructor(el,{flying,loading,lost}){this.el=el;this.flying=flying;this.loading=loading;this.on=false;this.tries=0;this.kind='mouse';this.lostAt=-1e9;this.can=!!el.requestPointerLock;
    document.addEventListener('pointerlockchange',()=>{const was=this.on;this.on=document.pointerLockElement===el;if(this.on){clearTimeout(this.again);this.tries=0;if(!flying()&&!loading())this.free();}else if(was&&flying()){this.lostAt=performance.now();lost();}});}
  // ask for the mouse; a finger or pen never does
  hold(){if(!this.can||this.on||this.kind!=='mouse')return;const no=()=>{if(this.on)return;clearTimeout(this.again);if(++this.tries<4)this.again=setTimeout(()=>{if(this.flying())this.hold();},1400);};try{const r=this.el.requestPointerLock();r?.catch?.(no);}catch{no();}}
  free(){clearTimeout(this.again);this.tries=0;if(document.pointerLockElement===this.el)document.exitPointerLock();}
  // Esc that let go of the mouse has already paused the game, so it must not also close the pause menu
  get justLost(){return performance.now()-this.lostAt<350;}
}
// Moves the gun sight by how far the mouse went, and stops it at the edge. A single wild jump, a known browser fault, is left out.
export function slide(p,dx,dy,w,h){if(!Number.isFinite(dx+dy)||Math.abs(dx)>w*.5||Math.abs(dy)>h*.5)return p;p.x=lim(p.x+dx/w*2,-.94,.94);p.y=lim(p.y-dy/h*2,-.90,.90);return p;}
