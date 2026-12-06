import {twill} from './fabric.js';
import {point as P,add,sub,mul,dot,clamp,normal} from './world.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});
const offset=(p,x,y)=>({x:p.x+x,y:p.y+y});
const coat=['#584b3a','#8d7554','#b2986f','#806c4f'];
function fill(g,pts,color){
 if(pts.some(p=>!p))return;
 g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(const p of pts.slice(1))g.lineTo(p.x,p.y);g.closePath();g.fillStyle=color;g.fill();
}
function ellipse(g,p,x,y,c){
 if(!p)return;g.beginPath();g.ellipse(p.x,p.y,Math.max(.35,x),Math.max(.35,y),0,0,Math.PI*2);g.fillStyle=c;g.fill();
}
function stroke(g,a,b,col,w,cap='round'){
 if(!a||!b)return;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineWidth=Math.max(.6,w);g.lineCap=cap;g.strokeStyle=col;g.stroke();
}
function paint(g,a,b,r,left=coat){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,x=dy/len*r,y=-dx/len*r;
 const grad=g.createLinearGradient(a.x-x,a.y-y,a.x+x,a.y+y);
 if(typeof left[0]!=='string')return left[0];
 left.forEach((c,i)=>grad.addColorStop([0,.28,.63,1][i],c));return grad;
}
function tube(g,a,b,upper,lower,palette=coat){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,x=dy/d,y=-dx/d,lit=paint(g,a,b,Math.max(upper,lower),palette);
 fill(g,[offset(a,x*upper,y*upper),offset(b,x*lower,y*lower),offset(b,-x*lower,-y*lower),offset(a,-x*upper,-y*upper)],lit);
 stroke(g,offset(a,-x*upper*.85,-y*upper*.85),offset(b,-x*lower*.85,-y*lower*.85),'#4d44386e',Math.max(.7,upper*.12));
 return lit;
}
function band(g,a,b,t,wide,weight,ink){
 const p=mix(a,b,t),len=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.y-a.y)/len,uy=(a.x-b.x)/len;
 stroke(g,offset(p,ux*wide,uy*wide),offset(p,-ux*wide,-uy*wide),ink,weight,'butt');
}
export function responderPose(s,c,bodyPr,selection,viewPr,limbs,reduced=false){
 const root=s.p,d=P(Math.sin(s.bodyYaw),0,Math.cos(s.bodyYaw)),r=P(d.z,0,-d.x);
 const m=!reduced&&s.motion?s.motion:{lean:0,roll:0,twist:0,drop:0,jog:0,load:0,step:0};
 const q=bodyPr(root),head=bodyPr(add(root,add(P(0,1.79-m.drop*.39,0),mul(d,m.lean*.49))));
 if(!q||!head)return null;
 const k=clamp((q.y-head.y)/1.79,27,176),tool=s.structure.tool;
 const front=-dot(d,P(-c.right.z,0,c.right.x)),side=dot(d,c.right);
 const body=(x,y,z=0)=>bodyPr(add(root,add(add(mul(r,x),P(0,y,0)),mul(d,z))));
 const h0=limbs[0]?.hip&&bodyPr(limbs[0].hip),h1=limbs[1]?.hip&&bodyPr(limbs[1].hip);
 const pelvis=h0&&h1?mix(h0,h1,.5):body(0,1);
 const chest=body(m.roll*.62,1.44-m.drop,m.lean);if(!pelvis||!chest)return null;
 const shoulders=[body(-.194+m.roll,1.43-m.drop+m.step*.020,m.lean-m.twist),body(.194+m.roll,1.43-m.drop-m.step*.020,m.lean+m.twist)];
 const xSign=Math.abs(side)>.20?Math.sign(side):(front>.15?-.62:.62);
 const origin=body(.087+m.roll*.40,1.15-m.jog*.123-m.drop*.5,.38+m.lean*.53),hold=origin&&offset(origin,xSign*k*(front<-.58?.17:.067),0);
 if(!hold||shoulders.some(p=>!p))return null;
 const aimed=selection?.p&&viewPr(selection.p),face=front>.30?-1:1;
 let x=xSign,y=-.14;
 if(s.spraying&&aimed){
  const a=aimed.x-hold.x,b=aimed.y-hold.y,t=Math.hypot(a,b)||1;
  x=clamp(a/t,-1,1);y=clamp(b/t,-.80,.48);
 }
 const denom=Math.hypot(x,y)||1,dx=x/denom,dy=y/denom;
 const at=(f,w=0)=>offset(hold,k*(dx*f-dy*w),k*(dy*f+dx*w));
 const nozzle=tool==='nozzle',pike=tool==='pike';
 const inlet=at(-.23,.065),neck=at(.077),tip=at(.34),hands=[at(.160,.063),at(-.068,-.062)];
 let item=null;
 if(pike){
  const t=s.structure.swing>0?Math.sin(Math.PI*(1-s.structure.swing/.55)):0;
  const p=s.structure.tip&&bodyPr(s.structure.tip);
  const n=p?mix(hold,p,clamp(t,0,1)*.72):hold;
  item={base:offset(hold,-xSign*k*.23,k*.39),end:offset(n,xSign*k*.20,-k*.53)};
  hands[0]=mix(item.base,item.end,.64);hands[1]=mix(item.base,item.end,.31);
 }else if(!nozzle){
  item={base:at(.0),end:at(.11,-.17)};
  hands[0]=offset(item.end,xSign*k*.08,k*.054);hands[1]=offset(item.end,-xSign*k*.095,k*.092);
 }
 return {root,q,k,chest,pelvis,head,hold,side,front,face,shoulders,hands,nozzle,pike,item,inlet,neck,tip,dx,dy,body,limbs,bodyPr,m};
}
export function drawResponder(g,s,o,art){
 if(!o)return;
 const {k,q,pelvis,chest,head,front,side,shoulders,hands,limbs,bodyPr}=o,w=k*.145;
 const material=twill(.96);
 const grain=material&&g.createPattern(material,'repeat');
 // One palette and joint hierarchy for the trousers, coat and sleeves.
 // The coat is layered on top of the upper leg seam, even on a compressed camera.
 for(const leg of [...limbs].sort((a,b)=>bodyPr(a.foot).z-bodyPr(b.foot).z).reverse()){
  const a=bodyPr(leg.hip),b=bodyPr(leg.knee),c=bodyPr(leg.ankle),f=bodyPr(leg.foot),toe=bodyPr(leg.toe),heel=bodyPr(leg.heel);
  if([a,b,c,f,toe,heel].some(p=>!p))continue;
  const a0=offset(a,0,-k*.045);
  tube(g,a0,b,w*.83,w*.72);ellipse(g,b,w*.70,w*.55,'#a08a63');tube(g,b,c,w*.69,w*.65);
  if(grain){
   g.save();g.globalAlpha=.19;tube(g,a0,b,w*.77,w*.68,[grain,grain,grain,grain]);tube(g,b,c,w*.66,w*.62,[grain,grain,grain,grain]);g.restore();
  }
  stroke(g,offset(a0,w*.33,3),offset(b,w*.31,-k*.031),'#c9ad78a1',k*.011);
  stroke(g,offset(b,-w*.30,k*.04),offset(c,-w*.29,-2),'#574b3f94',k*.010);
  const pad=offset(b,side*k*.023,0);
  if(front>-.40)ellipse(g,pad,w*.51,w*.70,paint(g,pad,c,w*.75,['#383c35','#514e40','#666150','#3b3d34']));
  band(g,b,c,.74,w*.62,k*.044,'#9a9f62');band(g,b,c,.74,w*.59,k*.020,'#d6ce93');
  const boot=art?.legKit;
  if(boot?.naturalWidth){
   const sideBoot=Math.abs(toe.x-heel.x)>k*.119;
   const [sx,sy,sw,sh]=sideBoot?[492,6,216,248]:[549,266,102,248],crop=sideBoot?.43:.48;
   const span=sideBoot?clamp(Math.hypot(toe.x-heel.x,toe.y-heel.y)+k*.044,k*.18,k*.32):k*.174;
   const dx=toe.x-heel.x;
   g.save();g.translate((toe.x+heel.x)*.5,f.y+k*.017);g.rotate(clamp(Math.atan2(toe.y-heel.y,Math.abs(dx)||1),-.18,.18));
   g.scale(dx<0?-1:1,1);
   g.drawImage(boot,sx,sy+sh*crop,sw,sh*(1-crop),-span*.5,-k*.162,span,k*.162);g.restore();
  }else{
   const b0=mix(f,heel,.6),b1=mix(f,toe,.78);
   stroke(g,b0,b1,'#252a27',k*.085);
  }
 }
 const sLeft=offset(chest,-k*.19,-k*(.045-o.m.step*.030)),sRight=offset(chest,k*.19,-k*(.045+o.m.step*.030));
 const hemL=offset(pelvis,-k*.205,k*.107),hemR=offset(pelvis,k*.205,k*.107);
 const center=offset(pelvis,0,k*.133);
 const far=side>.17?1:0;
 const arm=i=>{
  const a=shoulders[i],hand=hands[i],elbow=offset(mix(a,hand,.47),(i===0?-1:1)*k*.078,k*.119);
  ellipse(g,a,k*.092,k*.096,'#907657');
  tube(g,a,elbow,k*.088,k*.069);ellipse(g,elbow,k*.074,k*.067,'#a58a65');
  const cuff=mix(elbow,hand,.88);tube(g,elbow,cuff,k*.069,k*.063);
  band(g,elbow,cuff,.64,k*.064,k*.048,'#a1a86b');band(g,elbow,cuff,.66,k*.063,k*.017,'#e0d5a5');
 };
 arm(far);
 if(front>.45)ellipse(g,offset(chest,side*k*.046,k*.10),k*.229,k*.320,'#514d40');
 const shell=paint(g,sLeft,hemL,k*.20,coat);
 const coatShape=[sLeft,offset(chest,0,-k*.16),sRight,offset(sRight,k*.019,k*.21),hemR,center,hemL,offset(sLeft,-k*.019,k*.20)];
 fill(g,coatShape,shell);
 const profile=Math.abs(side)>.76,crop=front>.26?[.14,.18,.47,.23]:[.03,.17,.57,.35];
 const jacket=front>.26?art?.carryFront:art?.carryBack;
 if(jacket?.naturalWidth){
  const [sx,sy,sw,sh]=crop;
  g.save();fill(g,coatShape,'#897251');g.clip();g.globalAlpha=.86;
  g.drawImage(jacket,jacket.naturalWidth*sx,jacket.naturalHeight*sy,jacket.naturalWidth*sw,jacket.naturalHeight*sh,
   chest.x-k*.235,chest.y-k*.117,k*.47,Math.max(k*.24,center.y-chest.y+k*.12));g.restore();
 }
 stroke(g,mix(sLeft,hemL,.81),mix(sRight,hemR,.81),'#9b9f61',k*.068);
 stroke(g,mix(sLeft,hemL,.82),mix(sRight,hemR,.82),'#ded39c',k*.020);
 if(!jacket?.naturalWidth&&front>-.28){
  stroke(g,offset(chest,side*k*.039,-k*.10),offset(center,side*k*.047,-k*.033),'#584b3d',k*.012);
  stroke(g,offset(chest,-k*.14,-k*.04),offset(pelvis,-k*.13,-k*.023),'#3b3e33',k*.039);
  stroke(g,offset(chest,k*.124,-k*.066),offset(pelvis,k*.12,-k*.020),'#3b3e33',k*.038);
 }else if(!jacket?.naturalWidth){
  const tank=offset(mix(chest,pelvis,.46),-side*k*.065,-k*.008);
  const casing=paint(g,offset(tank,0,-k*.20),offset(tank,0,k*.20),k*.089,['#4a5048','#7b7f72','#a7a892','#525b51']);
  stroke(g,offset(tank,0,-k*.175),offset(tank,0,k*.147),casing,k*.16);
  band(g,offset(tank,0,-k*.20),offset(tank,0,k*.22),.58,k*.070,k*.064,'#444d42');
  ellipse(g,offset(tank,0,k*.184),k*.043,k*.037,'#303934');
 }
 arm(1-far);
 if(o.nozzle){
  stroke(g,o.inlet,o.neck,'#313736',k*.107);stroke(g,o.neck,o.tip,'#343b3a',k*.092);
  stroke(g,mix(o.inlet,o.neck,.14),mix(o.inlet,o.neck,.43),'#b39b6f',k*.105,'butt');
  stroke(g,mix(o.tip,o.neck,.18),o.tip,'#596460',k*.109,'butt');
  const lever=offset(hands[1],-o.dy*k*.016,-k*.027);
  stroke(g,mix(o.inlet,o.neck,.42),lever,'#9e5143',k*.044);
  stroke(g,lever,mix(o.neck,o.tip,.04),'#a75947',k*.039);
 }else if(o.item&&o.pike){
  stroke(g,o.item.base,o.item.end,'#563d2f',k*.062);
  stroke(g,o.item.base,o.item.end,'#ad815a',k*.035);
  const tip=offset(o.item.end,k*.11,-k*.05);
  stroke(g,o.item.end,tip,'#a8b2a6',k*.062);
 }else if(o.item){
  const p=o.item.end;
  g.fillStyle='#3b4944';g.beginPath();g.roundRect(p.x-k*.121,p.y-k*.081,k*.242,k*.154,k*.025);g.fill();
  g.fillStyle='#36434d';g.fillRect(p.x-k*.081,p.y-k*.048,k*.154,k*.081);
 }
 for(const [i,h] of hands.entries()){
  ellipse(g,h,k*.058,k*.054,'#2c332e');ellipse(g,offset(h,-k*.010,-k*.014),k*.049,k*.037,'#485147');
  for(let j=-1;j<=1;j++)stroke(g,offset(h,k*.022*j,-k*.033),offset(h,k*.022*j,k*.003),'#687265',k*.010);
 }
 const portrait=profile?art?.carrySide:front>.26?art?.carryFront:art?.carryBack;
 if(portrait?.naturalWidth){
  const sx=profile?.115:front>.26?.135:.10,sw=profile?.48:front>.26?.46:.45;
  const width=k*.387,height=k*.363;
  g.save();g.translate(head.x+side*k*.042,head.y-k*.062);if(profile&&side<0)g.scale(-1,1);
  g.drawImage(portrait,sx*portrait.naturalWidth,0,sw*portrait.naturalWidth,portrait.naturalHeight*.19,-width*.5,0,width,height);g.restore();
 }else{
  const faceCenter=offset(head,side*k*.036,k*.088);
  ellipse(g,faceCenter,k*.108,k*.132,front<-.37?'#493f32':'#a9765d');
  ellipse(g,offset(head,-k*.024,-k*.025),k*.109,k*.062,'#a85644');
  ellipse(g,offset(head,side*k*.035,k*.032),k*.166,k*.034,'#663e33');
 }
}
