import {PARKS} from './landmarks.mjs';
import {roadHalfWidth,shoulder,guidance} from './sim.mjs?v=terrain10';
import {driveScale,focusPoint} from './camera.mjs?v=terrain10';
const TAU=Math.PI*2;
const rnd=(i,j=0)=>{const a=Math.sin(i*643.29+j*71.13)*43758.5453;return a-Math.floor(a);};
const fol=['#375342','#415c43','#506644','#4e654e','#546748','#5f6b46','#6f704a'];
const field=['#4e5d3c','#586145','#676745','#566346','#5b6648','#696248','#4d5b44'];
const roofs=['#61787d','#765c55','#86917f','#685e57','#52666e','#bd9774','#58665f'];
const autos=['#dcc5a9','#a47360','#839da8','#a6ab98','#263e4b','#a0a1a7'];
const fill=(c,color)=>c.fillStyle=color;
function poly(c,pts,color){
  c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);c.closePath();c.fillStyle=color;c.fill();
}
function path(c,pts,color,width,dash=[]){
  if(pts.length<2)return;
  c.beginPath();for(let i=0;i<pts.length;i++)i?c.lineTo(...pts[i]):c.moveTo(...pts[i]);
  c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([]);
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
function rect(c,x,y,w,h,r,col){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();}
function lamp(c,x,y,s=1){
  const g=c.createRadialGradient(x,y,1,x,y,s*15);
  g.addColorStop(0,'#ffd78f87');g.addColorStop(.33,'#ffc66a2d');g.addColorStop(1,'#ffc66a00');
  dot(c,x,y,s*15,g);dot(c,x,y,.7,'#f9d5a9');
}
function tree(c,x,y,r,i){
  c.save();c.translate(x,y);
  c.beginPath();c.ellipse(r*.72,r*.73,r*1.35,r*.55,.67,0,TAU);fill(c,'#192b2a62');c.fill();
  dot(c,0,0,r,'#294534');dot(c,-r*.19,-r*.13,r*.89,fol[i%fol.length]);
  for(let t=0;t<6;t++){
    const a=t*TAU/6+rnd(i,38)*3,m=r*(.22+rnd(i,t+17)*.4);
    dot(c,Math.cos(a)*m-r*.1,Math.sin(a)*m-r*.1,r*(.28+rnd(i,t+68)*.19),fol[(i+t+2)%fol.length]);
  }
  c.restore();
}
function cottage(c,x,y,a,w,h,i){
  c.save();c.translate(x,y);c.rotate(a);
  rect(c,-w/2-3,-h/2-3,w+6,h+6,1,'#b7b19163');
  rect(c,-w/2+5,-h/2+6,w,h,1,'#25332c56');
  rect(c,-w/2,-h/2,w,h,1,'#283d39');
  const col=roofs[i%roofs.length];
  poly(c,[[-w/2-.6,-h/2-1],[w/2+.6,-h/2-1],[w/2+.6,h/2-1],[-w/2-.6,h/2-1]],col);
  poly(c,[[0,-h/2-1],[w/2+.6,-h/2-1],[w/2+.6,h/2-1],[0,h/2-1]],'#1c2c323d');
  path(c,[[0,-h/2],[0,h/2-1]],'#ebdfc775',.7);
  for(let p=0;p<h-2;p+=2.2)path(c,[[-w/2+1,p-h/2],[w/2-1,p-h/2]],'#f4dfb522',.34);
  if(i%3===0){rect(c,w*.13,-h*.21,2,2,.3,'#d5c7a5');rect(c,-w*.31,h*.22,3,2,.4,'#50676b');}
  if(i%5===0){for(const a of [-1,1])rect(c,a*w*.29-.55,-h*.37,1.1,1.65,.23,'#e2bea581');}
  if(i%9===0){poly(c,[[w*.12,h*.04],[w*.52,0],[w*.60,h*.25],[w*.21,h*.29]],'#584e42');path(c,[[w*.14,h*.11],[w*.56,h*.08]],'#c7b59163',.47);}
  if(i%4===0){rect(c,-w*.34,h/2-.7,4,4,.6,'#9e8871');path(c,[[-w*.34,h/2+3.1],[-w*.34+4,h/2+3.1]],'#e8d5b3',.65);}
  c.restore();
}
export class TownArt{
  constructor(canvas,net){
    this.houses=[];this.driveways=[];
    this.canvas=canvas;this.net=net;this.ctx=canvas.getContext('2d',{alpha:false});this.zoom=0;this.overview=false;this.camera=null;
    this.alleys=net.roads.filter(r=>r.alley).flatMap(r=>r.paths.map(ids=>({r,pts:ids.map(i=>net.nodes[i])})));
    const [ww,hh]=net.extent,scale=Math.min(matchMedia('(pointer: coarse)').matches?2.7:3.35,4090/Math.max(ww,hh));this.ground=Object.assign(document.createElement('canvas'),{width:Math.ceil(ww*scale),height:Math.ceil(hh*scale)});
    const c=this.ground.getContext('2d');c.scale(scale,scale);this.paint(c,ww,hh);
  }
  paint(c,w,h){
    c.fillStyle='#5b654b';c.fillRect(0,0,w,h);
    // Parceled fields with fine crop rows and independent hedgerows.
    for(let j=0;j<7;j++)for(let i=0;i<7;i++){
      const t=j*8+i, x=i*w/6-50+(rnd(t,3)-.5)*35,y=j*h/6-70+(rnd(t,6)-.5)*44,fw=w/6+70,fh=h/6+62;
      c.save();c.translate(x+fw/2,y+fh/2);c.rotate((rnd(t,11)-.5)*.18);
      rect(c,-fw/2,-fh/2,fw,fh,3,field[t%field.length]);
      c.beginPath();c.roundRect(-fw/2+1,-fh/2+1,fw-2,fh-2,3);c.clip();
      for(let k=-50;k<fw+45;k+=2.6+rnd(t,10)*2.2){
        path(c,[[k-fw/2,-fh/2],[k-fw/2+fh*.18,fh/2]],k%3?'#202e2628':'#e0cb8b32',.66);
      }
      c.restore();
    }
    // Blend the village green into the surrounding agricultural fields.
    const hood=c.createRadialGradient(w*.60,h*.58,66,w*.60,h*.58,300);
    hood.addColorStop(0,'#72815ae9');hood.addColorStop(.45,'#6b7c55d5');hood.addColorStop(1,'#68775200');
    dot(c,w*.60,h*.58,300,hood);
    for(let i=0;i<44;i++){
      const x=w*.62+(rnd(i,300)-.5)*335,y=h*.56+(rnd(i,321)-.5)*500,r=10+rnd(i,338)*45;
      const grass=c.createRadialGradient(x,y,0,x,y,r);
      grass.addColorStop(0,i%2?'#9c9a6440':'#31473054');grass.addColorStop(1,'#8e986100');dot(c,x,y,r,grass);
    }
    for(let i=0;i<19000;i++){
      const x=rnd(i,5)*w,y=rnd(i,7)*h;
      const s=.18+rnd(i,4)*.76;c.fillStyle=i%3===0?'#b5b48346':i%3===1?'#2a3b292e':'#d6ce8d40';c.fillRect(x,y,s*2.3,s*.64);
    }
    for(const p of PARKS){
      poly(c,p.outline,'#668b54');
      path(c,[...p.outline,p.outline[0]],'#98ac73',.9);
      for(let i=0;i<7;i++){
        const a=p.outline[0],b=p.outline[1],t=(i+.7)/8;
        tree(c,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+(p.name.startsWith('South')?5:-5),1.8,i+167);
      }
    }
    const inPark=(x,y)=>PARKS.some(p=>{
      const xs=p.outline.map(v=>v[0]),ys=p.outline.map(v=>v[1]);
      return x>Math.min(...xs)-4&&x<Math.max(...xs)+4&&y>Math.min(...ys)-4&&y<Math.max(...ys)+4;
    });
    const geom=this.net.roads.flatMap(r=>r.paths.map(ids=>({r,pts:ids.map(i=>this.net.nodes[i])})));
    c.lineCap='round';c.lineJoin='round';
    for(const {r,pts} of geom)path(c,pts,'#778166',2*(roadHalfWidth(r)+shoulder(r)));
    // Lots, driveway cuts and yards are illustrative, never individual parcels.
    const homes=[];
    for(const {r,pts} of geom){
      if(r.alley||r.name==='W State Road 234'||r.name==='S Kennard Rd'||r.name==='Brandon Dr')continue;
      if(Math.max(...pts.map(p=>p[1]))<290)continue;
      let d=11;
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(len<.1)continue;
        for(;d<len;d+=24+rnd(homes.length,6)*11){
          const dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len,x=a[0]+dx*d,y=a[1]+dy*d;
          for(const s of [-1,1]){
            const i=homes.length,n=14+rnd(i+j,20)*6,hx=x-dy*n*s,hy=y+dx*n*s;
            if(hx<20||hx>w-20||hy<20||hy>h-20||inPark(hx,hy)||this.net.nearby(hx,hy).distance<13||homes.some(z=>Math.hypot(z.x-hx,z.y-hy)<15))continue;
            if(rnd(i+j,66)<.10)continue;
            c.save();c.translate(hx,hy);c.rotate(Math.atan2(dy,dx));
            const lot=rnd(i,44);rect(c,-10,-12,20,24,3,lot>.50?'#7b845780':'#8c8f6280');
            if(i%7===0){
              path(c,[[-9,-10],[9,-10],[9,9]],'#b1ad8a99',.42);
              rect(c,3,6,4,4,.65,'#8a8170');
            }
            c.restore();
            const driveway={a:[x-dy*4*s,y+dx*4*s],b:[hx,hy]};this.driveways.push(driveway);
            path(c,[driveway.a,driveway.b],'#b9aa8b9c',2.7);
            homes.push({x:hx,y:hy,a:Math.atan2(dy,dx)+(i%5===0?Math.PI/2:0),w:7+rnd(i,1)*7,h:8+rnd(i,2)*9});
          }
        }
        d-=len;
      }
    }
    for(const v of geom)path(c,v.pts,'#384842',2*roadHalfWidth(v.r)+1.3);
    for(const v of [...geom.filter(v=>v.r.alley),...geom.filter(v=>!v.r.alley)])
      path(c,v.pts,v.r.alley?(v.r.surface==='Gravel'?'#8d8065':'#606b61'):v.r.major?'#4e5651':'#535b52',2*roadHalfWidth(v.r));
    for(const {r,pts} of geom){
      if(r.major)path(c,pts,'#c8a867ba',.48,[3.0,2.3]);
    }
    for(let i=0;i<homes.length;i++){
      const z=homes[i];this.drawBuilding(c,z,i);
      if(i%4===0)tree(c,z.x+7*Math.cos(z.a)-6*Math.sin(z.a),z.y+7*Math.sin(z.a)+6*Math.cos(z.a),1.3+rnd(i,13)*1.6,i+2);
      if(i%11===0)this.drawBuilding(c,{x:z.x-8*Math.cos(z.a)+6*Math.sin(z.a),y:z.y-8*Math.sin(z.a)-6*Math.cos(z.a),a:z.a,w:4.3,h:4.9},i+19);
    }
    for(let i=0;i<1100;i++){
      const x=rnd(i,22)*w,y=rnd(i,39)*h;
      if(inPark(x,y)||this.net.nearby(x,y).distance<9.2||homes.some(z=>Math.hypot(z.x-x,z.y-y)<9.8))continue;
      const grove=Math.sin(x*.039+y*.01)*Math.cos(y*.024-x*.008);
      if(grove<.05&&i%4!==0)continue;tree(c,x,y,1.6+rnd(i,18)*3.4,i);
    }
    for(let i=0;i<geom.length;i++){
      const {r,pts}=geom[i];
      if(r.name==='W State Road 234')continue;
      const a=pts[Math.floor(pts.length*.5)];
      if(a[1]<410||a[1]>h-24)continue;lamp(c,a[0]+4,a[1]+4,1.08);
    }
  }
  drawBuilding(c,b,i){
    const {x,y,a,w,h}=b;
    cottage(c,x,y,a,w,h,i);
    const axes=[[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]];
    this.houses.push({...b,axes});
    if(i%4===0)this.houses.push({x:x-w*.34*axes[0][0]+(h/2+.95)*axes[1][0]+2*axes[0][0],y:y-w*.34*axes[0][1]+(h/2+.95)*axes[1][1]+2*axes[0][1],a,w:4,h:3.3,axes});
  }
  drawTreads(c,shift,ww,hh){
    const mx=this.camera[0],my=this.camera[1];
    c.save();c.lineCap='round';
    for(const {a,b,time} of shift.treads){
      if(Math.abs(a[0]-mx)>ww||Math.abs(a[1]-my)>hh)continue;
      const opacity=.82*Math.min(1,(45-(shift.time-time))/27);
      if(opacity<=0)continue;
      c.globalAlpha=opacity;
      path(c,[a,b],'#523b25',.67);
      c.globalAlpha=opacity*.48;
      path(c,[[a[0]+.14,a[1]-.09],[b[0]+.14,b[1]-.09]],'#a18a62',.22);
    }
    c.restore();
  }
  resize(){
    const dpr=Math.min(2,devicePixelRatio||1);this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr);this.dpr=dpr;this.camera=null;
  }
  draw(shift){
    const c=this.ctx,w=this.w,h=this.h,[ww,hh]=this.net.extent,p=shift.car,t=shift.time;
    if(!w||!h)return;
    const d=this.dpr,compact=w<700,overview=this.overview;
    const z=overview?Math.min((w-(compact?35:330))/ww,(h-(compact?150:40))/hh):driveScale(this.zoom,compact);
    const [ax,ay]=focusPoint(p,overview,[ww,hh]);
    const now=performance.now(),dt=Math.min(.05,(now-(this.cameraTime??now))/1000);
    this.cameraTime=now;
    if(!this.camera||this.lastOverview!==overview)this.camera=[ax,ay];
    else for(let i=0;i<2;i++)this.camera[i]+=([ax,ay][i]-this.camera[i])*(-Math.expm1(-dt*16));
    this.lastOverview=overview;
    const ox=(overview&&!compact?w*.42:w*.5)-this.camera[0]*z,oy=h*(compact?.42:.48)-this.camera[1]*z;
    c.setTransform(d,0,0,d,0,0);c.fillStyle='#233329';c.fillRect(0,0,w,h);
    c.save();c.translate(ox,oy);c.scale(z,z);
    c.imageSmoothingQuality='high';c.drawImage(this.ground,0,0,ww,hh);
    if(!overview)this.drawTreads(c,shift,w/z,h/z);
    const help=guidance(shift.mode,shift.callIndex),near=shift.call&&Math.hypot(p.x-shift.call.x,p.y-shift.call.y)<62;
    const pin=shift.call&&(help==='full'||near&&!overview);
    if(help!=='none'&&shift.routePath.length>1&&(help==='full'||!overview)){
      let pts=shift.routePath.map(i=>this.net.nodes[i]);
      if(help==='short'){
        const hint=[pts[0]];let remaining=64;
        for(let j=1;j<pts.length&&remaining>0;j++){
          const a=pts[j-1],b=pts[j],len=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.min(1,remaining/len);
          hint.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]);remaining-=len;
        }pts=hint;
      }
      path(c,pts,'#1a312bc0',2.1,[4.5,3]);path(c,pts,help==='full'?'#ffd18bdc':'#ffd18ba5',1.25,[4.5,3]);
    }
    if(pin){
      const {x,y}=shift.call,pulse=(Math.sin(t*3)+1)*.5;
      c.beginPath();c.arc(x,y,11+pulse*8,0,TAU);c.lineWidth=.8;c.strokeStyle='#ffd280cd';c.stroke();
      dot(c,x,y,3.3,'#ffcf80');
      this.tag(c,x,y-11,shift.call.title.toUpperCase(),z,'#ffd291');
    }
    if(overview){
      for(const {r,pts} of this.alleys)path(c,pts,'#dbc389c2',2.5/z,[4/z,3/z]);
      const priority=['N East St','Railroad St','W State Road 234','S State Road 234','N Main St','S Main St','E Madison St','W County Road 200 S','Lake Ct','Lake Dr','Brandon Dr','W Plum St','W Broad St','W Martindale St','S Hinshaw St'];
      const used=pin?[{x:shift.call.x*z,y:shift.call.y*z-11*z,r:68}]:[];
      for(const p of PARKS){this.tag(c,p.x,p.y,p.short,z,'#c9eca5');used.push({x:p.x*z,y:p.y*z,r:50});}
      c.font='600 '+(11/z)+'px system-ui';
      for(const name of new Set([...priority,...this.net.roads.filter(r=>!r.alley).map(r=>r.name)])){
        const v=this.net.point(name);if(!v)continue;
        const dx=name==='N East St'?48:0,dy=name==='Railroad St'?-18:10;
        const x=(v.x+dx)*z,y=(v.y+dy)*z,r=c.measureText(name).width*z/2+6;
        if(used.some(b=>Math.abs(b.y-y)<19&&Math.abs(b.x-x)<b.r+r))continue;
        used.push({x,y,r});if(dx||dy<0)path(c,[[v.x,v.y],[v.x+dx,v.y+dy]],'#efe5b28f',.7/z);
        this.tag(c,v.x+dx,v.y+dy,name,z,'#f1e8cd');
      }
    }
    if(!overview){
      for(const q of PARKS)if(Math.hypot(p.x-q.x,p.y-q.y)<120)this.tag(c,q.x,q.y,q.name,z,'#c9eca5');
      for(const v of shift.traffic){
        if(Math.abs(v.x-this.camera[0])>w/z||Math.abs(v.y-this.camera[1])>h/z)continue;
        this.car(c,v,autos[v.palette],false,t);
      }
      this.car(c,p,'#b7d5d5',true,t);
    }else{
      for(const v of shift.traffic)dot(c,v.x,v.y,2.1/Math.max(z,.45),'#d1b787');
      dot(c,p.x,p.y,6/z,'#172d32');dot(c,p.x,p.y,4/z,'#c2f2fa');
    }
    c.restore();
    const g=c.createRadialGradient(w*.51,h*.42,h*.18,w*.51,h*.5,Math.max(w,h)*.69);
    g.addColorStop(0,'#172b2b00');g.addColorStop(1,'#14272458');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.save();c.translate(w-34,Math.max(79,h*.12));poly(c,[[0,-8],[-4,4],[0,2],[4,4]],'#e2dfc2');c.fillStyle='#e2dfc2';c.font='9px system-ui';c.textAlign='center';c.fillText('N',0,15);c.restore();
  }
  tag(c,x,y,text,z,col){
    c.save();c.translate(x,y);c.scale(1/z,1/z);c.font='600 11px system-ui';const w=c.measureText(text).width+10;
    rect(c,-w/2,-9,w,17,4,'#1d302ce8');c.fillStyle=col;c.textAlign='center';c.fillText(text,0,3);c.restore();
  }
  car(c,v,color,police,t){
    const tall=police?10.5:v.sprite===2?10:v.sprite===1?9.2:8.7;
    const s=police?1.0:.89;c.save();c.translate(v.x,v.y);c.rotate(v.a);c.scale(s,s);
    for(const a of [-1,1]){
      const g=c.createLinearGradient(0,-tall*.40,0,-tall*.40-22);g.addColorStop(0,'#fff0b04d');g.addColorStop(1,'#ffda8700');
      poly(c,[[a*1.4,-tall*.43],[a*1.9,-tall*.43],[a*5.3,-tall*.43-22],[0,-tall*.43-19]],g);
    }
    rect(c,-2.5+1.1,-tall/2+1.3,5.2,tall+.5,1.0,'#152a2ab5');
    for(const x of [-2.45,1.73])for(const b of [-3.05,2.2])rect(c,x,b,.8,1.75,.18,'#071618');
    rect(c,-2.3,-tall/2,4.6,tall,.86,'#20363b');rect(c,-2.0,-tall/2+.25,4.0,tall-.6,.68,color);
    rect(c,-1.55,-2.6,3.1,1.2,.24,'#294957');rect(c,-1.63,-1.1,3.25,2.6,.31,police?'#8eb2b6':color);
    rect(c,-1.6,1.7,3.2,1.03,.23,'#36525d');
    path(c,[[-1.76,-3.7],[-1.76,2.6]],'#fff8d69c',.19);path(c,[[1.71,-3.7],[1.71,2.5]],'#213e4599',.2);
    for(const a of [-1,1]){dot(c,a*1.32,-tall*.43,.4,'#fff0c8');dot(c,a*1.43,tall*.42,.34,'#d97568');}
    if(police){
      if(v.bump>0){c.globalAlpha=Math.min(.85,v.bump*3);path(c,[[-2.1,-tall/2],[2.1,-tall/2]],'#ffd18c',.44);c.globalAlpha=1;}
      rect(c,-2.03,-.7,4.06,1.15,.25,'#16353e');
      path(c,[[-1.85,-.93],[-1.85,.82],[1.85,.82],[1.85,-.93]],'#e9faf5b3',.28);
      rect(c,-1.81,-.55,1.43,.82,.1,v.lights?'#75d5ff':'#588cac');rect(c,.38,-.55,1.43,.82,.1,v.lights?'#efae9f':'#9e7064');
      if(v.lights){const alt=Math.sin(t*9)>0,col=alt?'#65c9ff':'#f1887e';c.shadowColor=col;c.shadowBlur=11;dot(c,alt?-1.1:1.1,0,.72,col);c.shadowBlur=0;
        const glow=c.createRadialGradient(0,0,1,0,0,10);glow.addColorStop(0,alt?'#5cbcff47':'#ef887647');glow.addColorStop(1,'#fff0');dot(c,0,0,10,glow);}
    }
    c.restore();
  }
}
