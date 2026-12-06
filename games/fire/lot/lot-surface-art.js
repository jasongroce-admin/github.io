// World-space illustration for the walkable roof cottage. Decorative relief
// stays on the model planes, so it cannot get in the way of a tool ray.
const hash=i=>{const v=Math.sin((i+17)*41.372)*9138.393;return v-Math.floor(v);};
const within=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const color=(h,k)=>{const n=parseInt(h.replace('#','').slice(0,6),16);return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.round(within(v+k,0,255)).toString(16).padStart(2,'0')).join('');};

export function paintCottageMaterials(f,{skin,high,low,m,grad,poly,uv,line,circle,pr,wideWindow=false}){
 const roof=f.id.startsWith('roof'),gable=f.v.length===3,salt=f.id.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
 const A=(u,v)=>uv(f,f.id==='roof-east'?1-u:u,v);
 const shape=(xy,c)=>poly(xy.map(([u,v])=>A(u,v)),c);
 const q=(u,v,w,h,c)=>shape([[u,v],[u+w,v],[u+w,v+h],[u,v+h]],c);
 const l=(u,v,x,y,c,w)=>line(A(u,v),A(x,y),c,w);
 const band=(u,v,w,h,hi,lo)=>{
  const a=pr(A(u,v+h)),b=pr(A(u,v));
  q(u,v,w,h,a&&b?grad(a.x,a.y,b.x,b.y,[[0,hi],[1,lo]]):lo);
 };
 const dist=m?.k??38;
 const trim=skin?.trim||'#eee2c6';
 const base=roof?[[0,color(high,7)],[.57,high],[1,low]]:[[0,color(high,-12)],[.21,high],[.64,color(high,-3)],[1,low]];
 const fill=m?grad(m.x-75,m.y-155,m.x+42,m.y+117,base):low;
 poly(f.v,fill);
 if(gable){
  const [a,b,c]=f.v;
  for(let n=1;n<16;n++){
   const y=n/17,p=A(0,y),q=A(1-y,y);
   if(n%3===1)poly([p,q,A(1-y+.017,y-.017),A(0,y-.017)],'#27292312');
   line(p,q,'#3c473631',1.0);
   line(A(0,y+.009),A(1-y-.009,y+.009),'#f5e5b83e',.65);
  }
  line(a,c,'#55544a',4.3);line(b,c,'#55544a',4.3);
  line(a,c,trim,2.2);line(b,c,trim,2.2);
  const v=pr(A(.34,.32)),u=pr(A(.22,.32));
  if(v&&u){
   const dx=v.x-u.x,dy=v.y-u.y,n=Math.hypot(dx,dy),rx=within(n*.43,2,24);
   circle(v.x,v.y,rx,rx*.78,'#505445');
   circle(v.x,v.y-1,rx*.81,rx*.62,'#b5b09a');
   circle(v.x,v.y,rx*.66,rx*.51,'#666b60');
   for(let i=-1;i<=1;i++)line(A(.305,.32+i*.022),A(.373,.32+i*.022),'#3d4945',1.05);
  }
  return fill;
 }
 if(roof){
  // U is the slope, so tile courses run along the ridge (V), not uphill.
  const rows=15,across=10,tiles=['#775d4731','#c5b79a38','#3a473f38','#3035372b','#aaa18932','#a6a99d36'];
  for(let i=0;i<rows;i++){
   const u=i/rows,w=1/rows;
   if(dist>22){
    for(let j=-1;j<across;j++){
     const v=within((j+(i%2)*.51)/across),end=within((j+1+(i%2)*.51)/across);
     if(end-v<.008)continue;
     const k=i*971+j*29+salt;
     q(u+.002,v+.001,w*.91,end-v-.003,tiles[Math.floor(hash(k)*tiles.length)]);
     l(u+.011,end,u+w*.83,end,'#20262269',dist>65?1.15:.75);
     if(dist>73){
      const a=v+(end-v)*.22,b=v+(end-v)*.79;
      l(u+.015,a,u+.015,b,'#ede0b84f',.66);
      if(hash(k+5)>.57)l(u+.041,a,u+.053,b-.012,'#ded6b645',.46);
     }
    }
   }
   q(u,0,.009,1,'#26292269');
   l(u+.012,0,u+.012,1,'#f5e9c238',.7);
  }
  // Raised-looking ridge cap and drip edge described on the surface, with
  // staggered overlaps, so the breakable shingles remain the collision.
  band(.963,0,.036,1,color(high,18),color(low,-13));
  for(let j=1;j<14;j++){
   const v=j/14;l(.965,v,1,v+.005,'#2d302cb3',1.25);
   l(.964,v+.003,.996,v+.010,'#e4d5b659',.75);
  }
  l(.974,0,.974,1,'#fff0c657',1);
  l(0,0,0,1,'#2d332d',4.4);l(.003,0,.003,1,'#cbc2aa',2.2);
  l(0,0,1,0,'#bbb395',1.2);l(0,1,1,1,'#504d43',2.2);
  return fill;
 }
 // Foundation plinth, staggered mortar and the transition under the siding.
 band(0,0,1,.114,'#9a9885','#646b60');
 for(let row=0;row<3;row++){
  const v=row*.032;
  l(0,v+.027,1,v+.027,'#444e4265',.85);
  for(let i=0;i<14;i++){
   const u=(i+(row%2)*.47)/14;
   l(u,v,u,v+.027,'#47504463',.7);
   if(i%3===1)q(u+.005,v+.003,.041,.015,i%2?'#ead6ac14':'#ded9ad28');
  }
 }
 q(0,.095,1,.028,'#8d8e76');q(0,.116,1,.013,'#d0c6a4');
 const rows=20;
 for(let i=0;i<rows;i++){
  const y=.135+i*.86/rows,h=.86/rows,j=salt+i*67;
  const sel=['#5769552b','#fff0c422','#263e471b','#d4c9a126'];
  q(0,y,1,h*.91,sel[(i+salt)%4]);
  l(0,y,1,y,skin?.lap||'#535e4c77',1.2);
  l(0,y+.010,1,y+.010,'#f3e4be51',.74);
  if(dist>34)for(let k=0;k<4;k++){
   const x=.025+hash(j+k)*.81,wide=.034+hash(j+k*6+80)*.116,dy=hash(j+k*9+7)*h*.58;
   l(x,y+.012+dy,within(x+wide),y+.013+dy,k%2?'#efe2ba50':'#56644b46',k===0?1.1:.60);
  }
  if(i%3===1){
   const x=.25+hash(j*7)*.54;l(x,y+.008,x,y+h*.91,'#4c60484a',.73);
  }
 }
 q(0,.944,1,.056,'#414d3f7d');
 q(0,.954,1,.025,color(trim,-21));l(0,.974,1,.974,color(trim,5),1.5);
 for(const x of [.015,.965]){
  q(x-.008,.104,.036,.854,'#4851486f');
  q(x,.11,.027,.851,trim);q(x+.020,.11,.006,.850,color(trim,-26));
  l(x+.003,.12,x+.003,.948,'#fff3d265',1.02);
 }
 function window(u,v,w,h){
  // Heavy exterior casing, caulk reveal, wall shadow, angled glass and
  // two layers of muntins compose clear depth before the room is entered.
  q(u-.013,v-.032,w+.038,h+.052,'#293b3953');
  q(u-.015,v-.014,w+.03,h+.034,color(trim,-28));q(u-.012,v-.003,w+.024,h+.021,trim);
  q(u,v,w,h,'#364640');q(u+.008,v+.018,w-.016,h-.041,'#242f31');
  band(u+.013,v+.025,w-.026,h-.055,'#75999b','#344d56');
  shape([[u+.018,v+h*.23],[u+w*.62,v+h*.91],[u+w*.88,v+h*.91],[u+w*.20,v+h*.23]],'#d7e9df3c');
  shape([[u+w*.49,v+h*.13],[u+w*.90,v+h*.67],[u+w*.90,v+h*.45],[u+w*.68,v+h*.13]],'#d6efed23');
  q(u+w*.47,v+.014,w*.075,h-.030,'#b0a992');q(u+w*.475,v+.023,w*.051,h-.048,trim);
  q(u+.012,v+h*.46,w-.024,h*.092,'#9e9f8a');q(u+.016,v+h*.500,w-.032,h*.054,trim);
  q(u-.021,v-.027,w+.043,.035,'#736f5a');q(u-.022,v-.019,w+.043,.033,trim);
  l(u-.021,v-.017,u+w+.02,v-.017,'#f7edcd',1.3);
 }
 if(f.id==='front'){
  const wx=wideWindow?.13:.051,ww=wideWindow?.18:.155;
  window(wx,.366,ww,.412);window(.61,.353,.218,.431);
  for(const [x,w] of [[wx-.008,ww+.017],[.600,.242]]){
   band(x,.257,w,.071,'#aa916b','#66553d');q(x-.004,.324,w+.008,.017,'#b8a07a');
   for(let i=0;i<9;i++)q(x+.009+i*w/9,.340,w*.035,.009+hash(i*3)*.017,i%4?'#658052':'#cf7f52');
  }
  q(.365,0,.23,.753,'#3b473e85');q(.371,0,.215,.747,trim);
  band(.392,.022,.173,.705,skin?.door||'#9a4839',color(skin?.door||'#9a4839',-28));
  q(.414,.443,.124,.237,'#273e43');band(.419,.450,.114,.227,'#617f88','#344a52');
  q(.473,.450,.011,.226,trim);q(.421,.555,.111,.012,trim);
  const inset=skin?.doorInset||'#ac5e48';
  band(.413,.093,.127,.216,color(inset,-25),color(inset,14));q(.421,.110,.110,.178,inset);
  l(.394,.054,.395,.705,'#f5c8a252',1.34);
  const knob=pr(A(.539,.362));if(knob){circle(knob.x,knob.y,2.9,2.5,'#494037');circle(knob.x-.7,knob.y-.6,2,1.7,'#e4bf79');}
  q(.366,.737,.223,.022,color(trim,-32));l(.365,.761,.589,.761,trim,2.0);
 }else if(f.id==='back'){window(.21,.38,.22,.40);window(.60,.37,.21,.41);}
 else {
  window(.19,.348,.188,.43);window(.655,.34,.201,.44);
  q(.909,.116,.016,.82,'#3949388f');q(.915,.124,.011,.822,color(trim,-21));
  q(.910,.19,.021,.025,'#686f5d');q(.910,.61,.021,.024,'#686f5d');
 }
 return fill;
}
