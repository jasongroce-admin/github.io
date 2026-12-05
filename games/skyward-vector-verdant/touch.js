// Gesture state is independent of the rendering loop and shared by mouse-like
// touch previews and true multi-touch. Each control owns one pointer.
const ACTION_WINDOW={fire:190,bomb:560};
export class FlightTouch {
  constructor(){this.clear();}
  clear(){
    this.steer=null;this.x=0;this.y=0;
    this.weapon={fire:{id:null,until:-Infinity},bomb:{id:null,until:-Infinity}};
  }
  beginStick(id){if(this.steer!==null)return false;this.steer=id;return true;}
  moveStick(id,x,y){
    if(id!==this.steer)return false;
    const d=Math.hypot(x,y);
    const m=d>0.13?Math.min(1,(d-.13)/.87):0;
    this.x=d?(x/d)*m:0;this.y=d?(y/d)*m:0;
    return true;
  }
  endStick(id){if(id!==this.steer)return false;this.steer=null;this.x=0;this.y=0;return true;}
  press(kind,id,now){
    const w=this.weapon[kind];
    if(w.id!==null)return false;
    w.id=id;this.tap(kind,now);return true;
  }
  tap(kind,now){this.weapon[kind].until=now+ACTION_WINDOW[kind];}
  release(kind,id,cancel=false){
    const w=this.weapon[kind];
    if(w.id!==id)return false;
    w.id=null;
    if(cancel)w.until=-Infinity;
    return true;
  }
  active(kind,now){const w=this.weapon[kind];return w.id!==null||now<=w.until;}
  consume(kind){this.weapon[kind].until=-Infinity;}
}
