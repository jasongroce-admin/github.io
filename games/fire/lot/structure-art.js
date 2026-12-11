import {gripAnatomy} from './rooms/arm-sprite.js';
import {drawToolForearm,drawToolPalm,drawToolGrip,drawToolReach} from './rooms/tool-hands.js';
import {LADDER,ladderPoint,roofY} from './structure.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const noise=i=>{const x=Math.sin(i*731.93+1.2)*14037.72;return x-Math.floor(x);};
const ring=[[-1,-.81],[-.73,-.98],[-.24,-.85],[.15,-1],[.42,-.80],[.92,-.97],[1,-.44],[.85,-.08],[1,.55],[.76,.90],[.26,.83],[-.19,1],[-.52,.90],[-.96,.94],[-.80,.46],[-1,.06]];
export function drawStructureFace(g,s,z,{pr,poly,line,circle,glow}){
 const wall=!z.surface.startsWith('roof'), {p,halfA:w,halfB:h}=z;
 const at=(a,b,d=.014)=>z.surface==='left'?{x:p.x-d,y:p.y+h*b,z:p.z+w*a}:
  {x:p.x+w*a+(wall?0:d*.42),y:wall?p.y+h*b:roofY(p.x+w*a)+d,z:wall?p.z-d:p.z+h*b};
 const q=pr(at(0,0));if(!q)return;
 const patch=(a,b,c,d,ink,depth=.025)=>poly([at(a,b,depth),at(c,b,depth),at(c,d,depth),at(a,d,depth)],ink);
 const cut=z.opened;
 if(z.scorch>.02){
  const r=clamp(q.k*(wall?.54:.64),13,135);
  circle(q.x,q.y,r,r*(wall?.86:.53),glow(q.x,q.y,r,`rgba(57,43,33,${z.scorch*.59})`,'#352d2500'));
 }
 if(cut>.02){
  const side=cut**.67, shape=(d)=>ring.map(([a,b])=>at(a*side,b*side,d));
  poly(shape(.023),wall?'#9c8165':'#655345');
  const center=ring.map(([a,b])=>at(a*side*.93,b*side*.87,.029));
  const lift=Math.max(14,q.k*.55);
  const shade=g.createLinearGradient(q.x-lift*.33,q.y-lift*.56,q.x+lift*.21,q.y+lift*.59);
  for(const [a,c] of [[0,'#49372d'],[.41,'#291f1c'],[.74,'#302622'],[1,'#462f24']])shade.addColorStop(a,c);
  poly(center,shade);
  const beam=wall?'#71513b':'#876b50';
  for(const a of [-.53,.27]){
   if(side<Math.abs(a)+.12)continue;
   patch(a-.055,-.75*side,a+.072,.75*side,beam,.036);
   line(at(a-.048,-.72*side,.04),at(a-.048,.72*side,.04),'#af8a61',1.05);
   for(let i=0;i<6;i++){
    const x=a-.036+i*.016,j=noise(i+2),lo=-.68*side+j*.48,hi=Math.min(.72*side,lo+.19+j*.60);
    line(at(x,lo,.042),at(x+(j-.5)*.022,hi,.042),i%3?'#523e316a':'#c19a695e',.85);
   }
  }
  for(let j=0;j<ring.length;j++){
   const a=ring[j],b=ring[(j+1)%ring.length];
   if(j%3!==0)line(at(a[0]*side,a[1]*side,.029),at(b[0]*side,b[1]*side,.029),j%2?'#ab9477':'#47372b',1.10);
   const f=.22+noise(j+58)*.63, ax=(a[0]+(b[0]-a[0])*f)*side,by=(a[1]+(b[1]-a[1])*f)*side;
   for(let i=1;i<4;i++){
    const u=.017*i,spread=(noise(i+j*9)-.5)*.13;
    const l=(a[0]-b[0])*u,m=(a[1]-b[1])*u;
    line(at(ax+l,by+m,.042),at(ax*(.87+u)+spread,by*(.94+u)-spread,.042),wall?'#ccb38d99':'#a49074a9',.55+i*.17);
   }
  }
  if(cut<.92)for(let j=0;j<10;j++){
   const u=cut+(j%3)*.035, f=noise(j+3), d=noise(j+12),k=q.k*.08;
   const x=q.x+(f-.5)*(u+.2)*k*11,y=q.y+(u*u*.8+d*.33)*k*7;
   g.save();g.translate(x,y);g.rotate(u*3.8+f*7);
   g.fillStyle=wall?(j%2?'#d5c5a8':'#a99471'):(j%2?'#636e70':'#494746');
   g.fillRect(-k*.16,-k*.07,k*(.22+d*.40),k*.105);g.restore();
  }
 }
 if(z.heat>=z.ignite-13&&!z.lit&&!z.exposed){
 for(let i=0;i<6;i++){
   const a=(s.t*.39+i*.17)%1,r=6+a*14, x=q.x+(noise(i+22)-.45)*13+a*a*15,y=q.y-a*53;
   circle(x,y,r,r*.71,glow(x,y,r,`rgba(75,67,59,${(1-a)*.25})`,'#493d3500'));
  }
 }
}
export function drawLadder(s,{P,pr,line,poly}){
 const top=ladderPoint(LADDER.topY),bottom=ladderPoint(.02);
 const edge=(p,d)=>P(p.x,p.y,p.z+d);
 for(const side of [-1,1]){
  const d=side*(LADDER.width*.50);
  const a=edge(bottom,d),b=edge(top,d);
  const rail=(lo,hi,col)=>poly([edge(a,lo),edge(b,lo),edge(b,hi),edge(a,hi)],col);
  rail(-.041,.041,'#343d39');rail(-.029,.037,'#a3b0a7');rail(.013,.030,'#e2e2cd');
  poly([P(a.x-.047,a.y,a.z-.035),P(b.x-.047,b.y,b.z-.035),P(b.x,b.y,b.z-.035),P(a.x,a.y,a.z-.035)],'#697870');
  poly([P(a.x-.15,.02,a.z-.07),P(a.x+.22,.02,a.z-.07),P(a.x+.22,.02,a.z+.085),P(a.x-.15,.02,a.z+.085)],'#404842');
 }
 for(let h=.18;h<LADDER.topY+.01;h+=LADDER.rung){
  const p=ladderPoint(h),a=edge(p,-LADDER.width*.51),b=edge(p,LADDER.width*.51),q=pr(p);
  if(!q)continue;
  const w=clamp(q.k*.032,2,9);
  line(a,b,'#303d3a',w+1.6);
  line(edge(P(p.x+.009,p.y+.013,p.z),-LADDER.width*.50),edge(P(p.x+.009,p.y+.013,p.z),LADDER.width*.50),'#c5cbb8',w);
 }
 const foot=ladderPoint(.02);
 if(s.structure.level===2&&s.structure.access==='roof'){
  for(const side of [-1,1]){
   const z=LADDER.z+side*.38;
   line(P(1.89,roofY(1.89)+.024,z),P(2.57,roofY(2.57)+.024,z),'#ffe099ac',2.1);
  }
 }
 if(s.structure.access==='ground' && Math.hypot(s.p.x-foot.x,s.p.z-foot.z)<1.4)
  for(const side of [-1,1])line(P(foot.x+.12,.025,foot.z+side*.47),P(foot.x+.54,.025,foot.z+side*.47),'#c6ce93ba',2);
}
export function elevatedFeet(s,climb){
 const feet=s.feet,d=s.structure;
 if(!climb)return {...feet,boots:feet.boots.map(p=>({...p,y:p.y+roofY(p.x)}))};
 const boots=[0,1].map(i=>{
  const n=(d.climb-LADDER.rung*.38)/LADDER.rung;
  const low=Math.floor((n-i)*.5)*2+i, u=(n-low)*.5;
  const slide=clamp((u-.48)/.52,0,1),step=slide*slide*(3-2*slide);
  const y=clamp(.18+(low+2*step)*LADDER.rung,.02,LADDER.topY);
  const p=ladderPoint(y);
  return {x:p.x+.12+Math.sin(step*Math.PI)*.13,y,z:LADDER.z+(i===0?-.13:.13)};
 });
 return {...feet,boots,dirs:[{x:-1,y:0,z:0},{x:-1,y:0,z:0}],roll:[0,0],hips:{x:.09,y:0,z:0}};
}
export function ladderHandFrame(climb,side){
 const phase=(climb-.18)/LADDER.rung+(side>0?.50:0),whole=Math.floor(phase);
 const u=clamp((phase-whole-.65)/.35,0,1),step=u*u*(3-2*u),low=.18;
 const highest=low+Math.floor((LADDER.topY-low)/LADDER.rung)*LADDER.rung;
 const a=clamp(low+(whole+5)*LADDER.rung,low,highest);
 const b=clamp(low+(whole+6)*LADDER.rung,low,highest);
 return {h:a+(b-a)*step,ready:a===b||u===0||u===1,reach:a===b?0:Math.sin(Math.PI*step)};
}
export function ladderArmRig(hand,side,reach,w){
 // Fit the visible sleeve to projected glove size. The off-screen shoulder
 // no longer pulls a long straight sleeve behind the hand on small displays.
 const elbow={x:hand.x+side*w*(.91+reach*.16),y:hand.y+w*(1.47-reach*.23)};
 const dx=hand.x-elbow.x,dy=hand.y-elbow.y,n=Math.hypot(dx,dy)||1;
 const cuff={x:hand.x-dx/n*w*.78,y:hand.y-dy/n*w*.78};
 const base={x:elbow.x+side*w*.84,y:elbow.y+w*1.17};
 return {elbow,cuff,base};
}
function firstLadderArms(g,s,{P,pr}){
 // Paint fixed support first, moving arm second, using the same fabric
 // and glove finish as the scanner, pike and nozzle.
 const frames=[-1,1].map(side=>({side,...ladderHandFrame(s.structure.climb,side)})).sort((a,b)=>a.reach-b.reach);
 for(const {side,h,reach} of frames){
  const rung=ladderPoint(h),wz=rung.z+side*.194;
  const hand=pr(P(rung.x+.022+reach*.09,h+.008+reach*.027,wz));
  const l=pr(P(rung.x,h,rung.z-.20)),r=pr(P(rung.x,h,rung.z+.20));
  if(!hand)continue;
  const w=clamp(hand.k*.114,10,55);
  const {elbow,cuff,base}=ladderArmRig(hand,side,reach,w);
  const rx=l&&r?r.x-l.x:1,ry=l&&r?r.y-l.y:0,d=Math.hypot(rx,ry)||1;
  const grip=gripAnatomy(cuff,hand,{x:rx/d,y:ry/d},w*.90,side>0?1:0,'shaft');
  // The upper sleeve leads off the edge of the view, not into a visible
  // cut end. The actual wrist-to-elbow distance stays short.
  const bottom=g.canvas.height+w*.54;
  const drop=Math.max(0,bottom-base.y);
  const shoulder={x:base.x+side*drop*.48,y:base.y+drop};
  drawToolForearm(g,grip,shoulder,w*1.25,reach*.95,elbow);
  drawToolPalm(g,grip);
  if(reach>.06)drawToolReach(g,grip,reach);
  else drawToolGrip(g,grip);
 }
}
export function drawClimbArms(g,s,{P,pr,stroke2,circle},first,_nozzle){
 if(first){firstLadderArms(g,s,{P,pr});return;}
 const d=s.structure;
 for(const side of [-1,1]){
  const phase=(d.climb-.18)/LADDER.rung+(side>0?.50:0);
  const v=clamp(((phase-Math.floor(phase))-.48)/.52,0,1),step=v*v*(3-2*v);
  const highest=.18+Math.floor((LADDER.topY-.18)/LADDER.rung)*LADDER.rung;
  const h=clamp(.18+(Math.floor(phase)+step+3)*LADDER.rung,.18,highest);
  const rung=ladderPoint(h),hand=pr(P(rung.x+.08+Math.sin(step*Math.PI)*.12,h+.012,rung.z+side*.193));
  const shoulder=pr(P(s.p.x+.12,s.p.y+1.47,s.p.z+side*.245));
  const elbow=pr(P(s.p.x+.30,s.p.y+.98+step*.21,s.p.z+side*.32));
  if(!hand||!elbow)continue;
  const base=shoulder;
  if(!base)continue;
  const w=clamp(hand.k*.10,7,53);
  const sleeve=(a,b,width)=>{
   const vx=b.x-a.x,vy=b.y-a.y,n=Math.hypot(vx,vy)||1,px=-vy/n,py=vx/n;
   const fabric=g.createLinearGradient(a.x+px*width*.5,a.y+py*width*.5,a.x-px*width*.5,a.y-py*width*.5);
   for(const [stop,ink] of [[0,'#494538'],[.25,'#7d7059'],[.54,'#b6a180'],[.79,'#8c795f'],[1,'#4d493c']])fabric.addColorStop(stop,ink);
   stroke2(a,b,'#372f29',width+2.3);stroke2(a,b,fabric,width);
   const shift=off=>({x:px*width*off,y:py*width*off});
   for(const [off,ink] of [[.28,'#d5bd945d'],[-.23,'#4d40396b']]){
    const t=shift(off);
    stroke2({x:a.x+t.x,y:a.y+t.y},{x:b.x+t.x,y:b.y+t.y},ink,1.2);
   }
   for(let j=0;j<Math.ceil(n/14);j++){
    const u=(j+.6)/(Math.ceil(n/14)+1),salt=noise(j*13+side*8),o=(salt-.50)*width*.62;
    const x=a.x+vx*u+px*o,y=a.y+vy*u+py*o;
    stroke2({x,y},{x:x+vx/n*(2+salt*7),y:y+vy/n*(2+salt*7)},j%3?'#e2c8a12f':'#392f2860',.70);
   }
  };
  const x=hand.x-elbow.x,y=hand.y-elbow.y,n=Math.hypot(x,y)||1,ux=x/n,uy=y/n;
  const cuff={x:hand.x-ux*w*.77,y:hand.y-uy*w*.77};
  sleeve(base,elbow,w*1.16);sleeve(elbow,cuff,w);
  const tape=(r1,r2,color,width)=>stroke2({x:hand.x-ux*w*r1,y:hand.y-uy*w*r1},{x:hand.x-ux*w*r2,y:hand.y-uy*w*r2},color,w*width);
  g.lineCap='butt';
  tape(1.48,.79,'#858e54',.97);tape(1.36,.83,'#bdc38b',.89);tape(1.20,1.03,'#dedcbb',.84);
  g.save();g.translate(hand.x,hand.y);g.rotate(Math.atan2(uy,ux)+Math.PI/2);
  const glove=g.createLinearGradient(-w*.40,-w*.3,w*.54,w*.38);
  for(const [p,c] of [[0,'#767b75'],[.28,'#515751'],[.72,'#344039'],[1,'#28332e']])glove.addColorStop(p,c);
  g.beginPath();g.moveTo(-w*.33,w*.50);g.bezierCurveTo(-w*.63,w*.14,-w*.59,-w*.24,-w*.38,-w*.44);
  g.quadraticCurveTo(-w*.07,-w*.69,w*.28,-w*.38);
  g.bezierCurveTo(w*.58,-w*.28,w*.58,w*.13,w*.32,w*.56);g.closePath();g.fillStyle=glove;g.fill();
  const pack=g.createLinearGradient(0,-w*.36,0,w*.17);pack.addColorStop(0,'#777a72');pack.addColorStop(1,'#404843');
  for(let j=0;j<4;j++){
   const cx=(j-1.5)*w*.184, y0=-w*(.24+Math.sin((j+.55)*.73)*.10);
   circle(cx,y0,w*.102,w*.147,pack);
   stroke2({x:cx-w*.064,y:y0+w*.104},{x:cx+w*.066,y:y0+w*.119},'#303630',Math.max(.7,w*.022));
  }
  circle(side*w*.35,w*.09,w*.16,w*.235,'#4b5149');
  stroke2({x:-w*.23,y:w*.35},{x:w*.29,y:w*.29},'#85867a',Math.max(.58,w*.020));
  g.restore();
 }
}
