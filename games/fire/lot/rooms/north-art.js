import {wallFireShows} from '../wall-cavity.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=n=>{const r=Math.sin(n*113.33+8.7)*18471.17;return r-Math.floor(r);};
const shade=(r,g,b,a)=>`rgba(${r},${g},${b},${a})`;
// Shape changes with impact location but not with camera angle or time.
export function tearProfile(a,width,seed){
 const u=a/width,t=Math.abs(u);if(t>=1||width<=0)return null;
 const rim=Math.max(0,1-t**2.23)**.57;
 const sway=Math.sin(u*8.7+seed)*.079+Math.sin(u*21.5+seed*2.4)*.04;
 const chip=Math.sin(u*57.6+seed*.54)*.016;
 return {top:rim*(.98+sway+chip),bot:rim*(.81-sway*.85-chip*.52)};
}
// Draw on the actual visible wall strips. The cavity never bleeds through
// a blocking wall, and camera motion changes shape exactly like the siding.
export function cavityStrip(g,c,side,wx,x,w,mid,k,fromPike=false){
 const a=(wx-c.x)/c.halfW;if(Math.abs(a)>1.56)return;
 const m=c.skin[side],sill=mid+(1.56-c.y)*k,h=c.halfH*k;
 const n=hash(Math.floor(wx*89)),l=hash(Math.floor(wx*32)+31);
 if(m.scorch>.01){
  const edge=Math.sqrt(Math.max(0,1-(a/1.56)**2));
  const hh=h*(.72+1.05*m.scorch)*edge*(.8+n*.33),tip=hh*(1.23+.34*l);
  const soot=g.createLinearGradient(0,sill-tip,0,sill+hh);
  for(const [t,opacity] of [[0,0],[.25,.38],[.47,.72],[.68,.83],[.90,.26],[1,0]])soot.addColorStop(t,shade(24,20,17,opacity*m.scorch));
  g.fillStyle=soot;g.fillRect(x,sill-tip,w,hh+tip);
  if(n>.82){g.fillStyle=shade(27,22,17,m.scorch*.25);g.fillRect(x,sill-hh*(1.1+l*.61),w*.55,hh*.48);}
 }
 if(m.opening>.015&&(fromPike||!m.manual||m.burnThrough)){
  const width=m.opening**.64;
  const profile=tearProfile(a,width,c.x*1.61+c.y*2.23);
  if(profile){
   const lo=sill-h*width*profile.top,hi=sill+h*width*profile.bot;
   if(hi-lo>1){
    const scale=Math.max(1,h),char=Math.max(m.scorch,1-c.health),warm=side==='inside';
    const band=(start,end,color)=>{g.fillStyle=color;g.fillRect(x,start,w,Math.max(.6,end-start));};
    const pit=g.createLinearGradient(0,lo,0,hi);
    pit.addColorStop(0,'#625448');pit.addColorStop(.17,'#3e3830');pit.addColorStop(.64,'#222425');pit.addColorStop(1,'#594b3b');
    band(lo-scale*.041,hi+scale*.035,'#3f3d3245');
    band(lo,hi,pit);
    const frame=Math.min(Math.abs(a+.42),Math.abs(a-.34));
    if(frame<.119){
     const light=1-frame*.68/.119;
     band(lo,hi,shade(133+51*light,105+40*light,77+31*light,.96));
     if(n>.51)band(lo,hi,shade(93,71,48,.19+n*.28));
     if(char>.16)band(lo,hi,shade(46,37,32,char*.79));
     for(const t of [.29,.73]){
      const at=lo+(hi-lo)*t+Math.sin(a*93)*.68;
      if(l>.56)band(at,at+Math.max(.8,scale*.017),'#35342a91');
     }
    }else if(n>.69){
     const at=lo+(hi-lo)*(.45+l*.46);band(at,at+Math.max(.8,scale*.015),'#b29d762d');
    }
    const rim=(.068+n*.023)*scale;
    band(lo,lo+rim,shade(64,51,38,.80));
    band(lo-rim*.63,lo+rim*.20,char>.57?'#5f4838':warm?'#dfcfb0':'#a59970');
    band(hi-rim*.40,hi+rim*.22,char>.57?'#534136':warm?'#d9cfb0':'#918664');
    band(hi+rim*.22,hi+rim*.56,'#47312468');
    if(n>.87){band(lo-rim*1.32,lo-rim*.60,shade(249,230,192,.45));band(hi+rim*.57,hi+rim*.84,'#bdad865d');}
    if(m.opening<.88&&n>.71){
     const t=m.opening;g.fillStyle=warm?'#c8bba0':'#a19072';
     g.fillRect(x+w*(l-.5)*9,hi+t*t*k*1.1,w*(1.2+l*1.9),Math.max(1,scale*.077));
    }
   }
  }
 }
}

// Draw a displaced opening at the actual contact point, whether or not it
// leads to any hot section. Keep cold framing clean and ashy cuts dark.
export function pikeCutStrip(g,cut,side,wx,x,w,mid,k){
 const source=cut.section?.skin[side];
 const cutSkin={opening:cut.opening,scorch:0};
 const shade=cut.section?1-Math.max(source.scorch,1-cut.section.health)*.88:1;
 cavityStrip(g,{...cut,health:shade,skin:{[side]:cutSkin}},side,wx,x,w,mid,k,true);
}

// Convected, softly lit tongues and smoke are drawn once per visible
// cavity, not as hard-edged vertical raycaster columns.
export function cavityFire(g,c,side,q,mid,k,time){
 if(!c.lit)return;
 const x=q.x,hot=wallFireShows(c,side),y=mid+(1.56-c.y+.23)*k;
 const scale=clamp(k*.46,12,240),power=.55+c.heat/120;
 const ellipse=(x,y,rx,ry,fill)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();};
 const soft=(x,y,rad,center)=>{const a=g.createRadialGradient(x,y,0,x,y,rad);a.addColorStop(0,center);a.addColorStop(1,'#352a2500');return a;};
 if(hot)ellipse(x,y-scale*.32,scale*1.34,scale*.92,soft(x,y-scale*.32,scale*1.34,'#ff9b3d70'));
 for(let i=0;i<(hot?10:5);i++){
  const t=(time*.48+i*.107)%1,n=hash(i*3.82),r=scale*(.21+t*.62),dx=scale*((n-.5)*.63+t*t*.63);
  const cy=y-scale*(.31+t*(hot?2.65:1.37)),cx=x+dx;
  ellipse(cx,cy,r,r*.78,soft(cx,cy,r,shade(44,39,32,(1-t)*(hot?.46:.25))));
 }
 if(!hot)return;
 for(let i=0;i<12;i++){
  const n=hash(i*37),v=time*(6.5+n*3)+i*1.19,cx=x+scale*(i-5.5)*.125;
  const floor=y+scale*(n-.5)*.23;
  const h=scale*(.64+n*.73+.31*Math.sin(v))*power*(1-Math.abs(i-5.5)*.058);
  const w=scale*(.11+n*.13),bend=scale*(.15+.19*Math.sin(v*.67+n));
  const fire=g.createLinearGradient(0,floor-h,0,floor+w*.29);
  fire.addColorStop(0,'#ef672724');fire.addColorStop(.25,'#fa792eab');fire.addColorStop(.58,'#ff9e44df');
  fire.addColorStop(.84,'#ffd879f4');fire.addColorStop(1,'#fff4b7c6');
  g.beginPath();g.moveTo(cx-w*.74,floor);
  g.bezierCurveTo(cx-w*1.22,floor-h*.44,cx+bend+w*.24,floor-h*.66,cx+bend,floor-h);
  g.bezierCurveTo(cx+bend+w*.71,floor-h*.56,cx+w*1.19,floor-h*.43,cx+w*.68,floor);
  g.quadraticCurveTo(cx,floor+w*.38,cx-w*.74,floor);g.fillStyle=fire;g.fill();
 }
}

// Finish panels, trim and a framed light source are modeled in wall units,
// so moves, finish change and alternate spans do not slide the artwork.
export function wallFinishStrip(g,wall,side,wx,x,w,mid,k,lighting){
 const u=(wx-wall.start)/(wall.end-wall.start),inside=side==='inside';
 const sy=y=>mid+(1.56-y)*k;
 const h=(col,a,b)=>{g.fillStyle=col;g.fillRect(x,sy(b),w,Math.max(1,k*(b-a)));};
 const grain=hash(Math.floor(wx*113)),coarse=hash(Math.floor(wx*23)),light=clamp(lighting*1.21,.51,1);
 const tin=(r,b,c)=>`rgb(${Math.round(r*light)},${Math.round(b*light)},${Math.round(c*light)})`;
 if(inside){
  const plaster=g.createLinearGradient(0,sy(2.62),0,sy(.72));
  plaster.addColorStop(0,tin(212,206,182));plaster.addColorStop(.43,tin(194,188,166));plaster.addColorStop(1,tin(170,164,146));
  h(plaster,.71,2.62);
  for(let i=0;i<22;i++){
   const n=hash(i+Math.floor(wx*121)*17),yy=.75+(i+n)*.084;
   if(n>.42)h(shade(n>.73?231:104,n>.73?224:97,n>.73?194:80,.055+n*.065),yy,yy+.004+n*.007);
  }
  const lane=(wx*2.65)%1;
  h(tin(104+grain*9,123+grain*9,106+grain*9),0,.77);
  if(lane<.07)h(tin(69,88,74),.12,.74);
  if(lane>.91)h(tin(128,147,126),.12,.74);
  h(tin(64,76,62),.03,.095);h(tin(168,170,142),.095,.139);
  h(tin(88,106,89),.155,.187);h(tin(174,177,148),.732,.799);h(tin(104,112,89),.718,.742);
  h(tin(147,141,113),2.49,2.57);h(tin(220,215,186),2.55,2.62);
  const outlet=Math.abs(u-.535)*(wall.end-wall.start);
  if(outlet<.082){
   h(tin(53,58,47),.37,.54);h(tin(191,185,157),.382,.552);
   if(outlet<.032){h(tin(72,68,57),.420,.438);h(tin(72,68,57),.496,.514);}
  }
 }else{
  for(let row=0;row<17;row++){
   const a=row*.154,b=a+.154,grain2=hash(row+Math.floor(wx*16)*37);
   const base=[190,185,156],light2=(coarse-.5)*10+(grain2-.5)*9;
   h(tin(...base.map(n=>n+light2)),a,b);
   if(b<2.62){h(tin(134,128,102),b-.008,b+.004);h(tin(207,201,170),b-.022,b-.013);}
   if(grain>.56)h(shade(96,88,68,.13),a+.065+grain2*.036,a+.069+grain2*.037);
  }
  h(tin(95,101,86),0,.15);h(tin(151,155,127),.14,.172);h(tin(223,213,176),2.55,2.62);
 }
 // Keep the sight/movement model solid here; panes indicate daylight,
 // away from configurable active slots, without a false shoot-through path.
 const lightWell=Math.abs(u-.19)*(wall.end-wall.start);
 if(lightWell<.55){
  h(tin(89,80,60),.83,2.23);
  h(tin(214,205,174),.86,2.21);
  if(lightWell<.461){
   const glass=g.createLinearGradient(0,sy(2.13),0,sy(.97));
   glass.addColorStop(0,'#4c6979');glass.addColorStop(.69,'#9eb9bf');glass.addColorStop(1,'#e2ddbc');
   h(glass,.98,2.11);
   h(tin(218,207,179),1.51,1.565);
   if(lightWell<.028)h(tin(212,202,179),.98,2.11);
   if(lightWell>.34&&lightWell<.369)h('#e1e8db50',1.17,2.03);
  }
  h(tin(129,115,92),.83,.875);h(tin(231,218,189),.889,.945);
 }
}
