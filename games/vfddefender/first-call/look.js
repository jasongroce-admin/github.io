/* First Call is a presentation-only adapter. The game remains the sole owner
   of clocks, randomness, actor/vehicle bounds, controls, particles and saves. */
(() => {
  'use strict';
  if(typeof drawSprite!=='function'||typeof ctx==='undefined')return;
  const url=document.currentScript.src;
  const load=name=>{const img=new Image();img.src=new URL(name,url).href;return img;};
  const art={yard:load('kennard-yard.webp'),props:load('cottage-set.webp'),
    engine:load('engine.webp'),tanker:load('tanker.webp'),crew:load('crew.webp'),crewWoman:load('crew-woman.webp'),civilian:load('civilian.webp'),guideCottage:load('guide-cottage.webp')};
  const images=Object.values(art);
  const loaded=img=>img.complete&&img.naturalWidth>0;
  let enabled=true, assetsReady=false, frameActive=false, drawnFlame=false, onCrewLayer=false, crewPaint=null, crewStyle="man";
  function active(){
    return enabled&&assetsReady&&gameState==='playing'&&currentLevel===1
      &&baseLevels[0]?.name==='Cottage Front Fire 1';
  }
  const original={background:drawBackground,sprite:drawSprite,actor:drawFacingActorSprite,
    silhouette:drawSilhouetteSpriteFitted,rescue:drawCivilianRescue,truck:drawSideFireTruck,
    tanker:drawTankerConnection,particle:Particle.prototype.draw,popups:updateAndDrawPointPopups,guide:renderLevel1GuideStep};
  const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
  const tau=2*Math.PI;
  const clock=()=>levelElapsedMs/1000;
  const unit=(n)=>{const z=Math.sin(n*91.773+17.15)*5627.831;return z-Math.floor(z);};
  const shade=(stops,x,y,endX,endY)=>{
    const grad=ctx.createLinearGradient(x,y,endX,endY);
    stops.forEach(([at,color])=>grad.addColorStop(at,color));return grad;
  };
  const round=(x,y,w,h,r,paint)=>{
    ctx.fillStyle=paint;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  };
  function oval(x,y,rx,ry,fill,angle=0){
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);ctx.fill();
  }
  function style(){
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const mode=Number(timeOfDay||0);
    const base=ctx.filter;
    if(mode)ctx.filter=(base&&base!=='none'?base+' ':'')+
      (mode===1?'brightness(.84) saturate(.94) sepia(.16)':'brightness(.58) saturate(.77) hue-rotate(12deg)');
  }
  function contact(x,y,w,h=.035){
    oval(x+w*.54,y,w*.51,Math.max(2,w*h),'rgba(24,30,19,.33)',.018);
    oval(x+w*.49,y,w*.39,Math.max(1,w*h*.48),'rgba(17,25,16,.29)');
  }
  const grass=Array.from({length:330},(_,i)=>[unit(4*i)*1200,431+unit(4*i+1)*168,2+unit(4*i+2)*7,unit(4*i+3)]);
  const roadPatches=Array.from({length:440},(_,i)=>[unit(1200+4*i),unit(1201+4*i),unit(1202+4*i),unit(1203+4*i)]);
  const grassInk=['#668b39','#7d9a41','#507a36','#b1a955','#497435','#9fa95f'];
  const yardCache=new Map();
  function paintYard(){
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const seam=Math.round(art.yard.naturalHeight*.754);
    ctx.drawImage(art.yard,0,0,art.yard.naturalWidth,seam,0,0,1200,430);
    ctx.drawImage(art.yard,0,seam,art.yard.naturalWidth,art.yard.naturalHeight-seam,0,430,1200,170);
    for(const [x,y,h,r] of grass){
      ctx.globalAlpha=.27+r*.24;
      const c=grassInk[Math.floor(r*grassInk.length)];
      ctx.lineWidth=.8;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+1,y-h*.7,x-2-r*2,y-h);
      ctx.moveTo(x+1,y);ctx.quadraticCurveTo(x+2,y-h*.68,x+3+r*3,y-h*.83);
      ctx.stroke();
      if(r>.96)oval(x+4,y-h*.89,1.3,1.1,'#ffc881');
    }
    ctx.globalAlpha=1;
    const mode=Number(timeOfDay||0);
    if(mode){
      ctx.fillStyle=mode===1?'rgba(154,72,38,.27)':'rgba(11,25,64,.59)';
      ctx.fillRect(0,0,1200,600);
    }
    ctx.restore();
  }
  drawBackground=function(){
    frameActive=active();drawnFlame=false;crewPaint=null;
    if(!frameActive)return original.background.apply(this,arguments);
    const key=Number(timeOfDay||0);
    if(!yardCache.has(key)){
      const cache=document.createElement('canvas');cache.width=1200;cache.height=600;
      // Copy the painted backdrop before any scene, HUD or actor is drawn.
      paintYard();
      cache.getContext('2d').drawImage(canvas,0,0);
      yardCache.set(key,cache);
    } else ctx.drawImage(yardCache.get(key),0,0);
  };
  const props={normalHouseWhiteCottage:[15,159,663,477],treeOakRealistic:[682,49,560,615],shrubCluster:[691,880,544,218]};
  function fence(x,y,w,h){
    ctx.translate(x,y);ctx.scale(w/240,h/56);
    const wood=shade([[0,'#fff7de'],[.44,'#eadfc5'],[1,'#9b9b7d']],0,3,0,55);
    for (const yy of [16,35])round(0,yy,240,7,1.5,'#a8a888');
    for(let i=0;i<17;i++){
      const xx=2+i*14, t=i%4===0?0:4;
      ctx.fillStyle=wood;ctx.beginPath();ctx.moveTo(xx,55);ctx.lineTo(xx,8+t);
      ctx.quadraticCurveTo(xx+3,3+t,xx+5,1+t);
      ctx.quadraticCurveTo(xx+8,3+t,xx+10,8+t);ctx.lineTo(xx+10,55);ctx.closePath();ctx.fill();
      round(xx+1,10+t,1.25,42-t,.55,'rgba(255,254,227,.48)');
      oval(xx+6,19,1,1,'#7e816f');oval(xx+6,38,1,1,'#7e816f');
    }
  }
  function bench(x,y,w,h){
    ctx.translate(x,y);ctx.scale(w/100,h/52);
    for(const xx of [13,76]){
      round(xx,20,7,31,2.7,'#344139');round(xx+4,31,16,5,2,'#455045');
    }
    const varnish=shade([[0,'#d7a169'],[.4,'#aa7246'],[1,'#764726']],0,6,0,28);
    for(let i=0;i<3;i++)round(5,4+i*8,90,6,2,varnish);
    round(2,29,96,8,3,'#a7774c');round(4,36,93,3,1,'#6e482f');
    for (const xx of [14,82])for(const yy of [7,15,23,32])oval(xx,yy,1,1.25,'#564c3c');
  }
  function prop(key,x,y,w,h){
    const r=props[key];if(!r&&key!=='fenceWhiteRow'&&key!=='benchWood')return false;
    // Leave the burning façade centered on its original anchors. Only the
    // foreground cottage gets a small art overscan, not the background copy.
    if(key==='normalHouseWhiteCottage'&&w>240){x-=w*.022;y-=h*.036;w*=1.044;h*=1.036;}
    ctx.save();style();if(w>65)contact(x,y+h-2,w,.022);
    if(r)ctx.drawImage(art.props,...r,x,y,w,h);
    else (key==='benchWood'?bench:fence)(x,y,w,h);
    ctx.restore();return true;
  }
  drawSilhouetteSpriteFitted=function(key,x,y,w,h,bottom,alpha){
    if(!frameActive||!props[key])return original.silhouette.apply(this,arguments);
    const box=getSpriteFitRect(key,x,y,w,h,bottom);
    ctx.save();ctx.globalAlpha*=clip((alpha||.18)*2.2,.22,.48);
    prop(key,box.x,box.y,box.w,box.h);ctx.restore();return true;
  };
  function lamps(x,y,w,h,tank,face){
    if(w<75)return;
    ctx.save();
    const side=face<0?-1:1;
    const front=x+w*(side>0?.94:.06);
    const rear=x+w*(side>0?.04:.96);
    if(Number(timeOfDay||0)===2){
      const ray=shade([[0,'rgba(252,229,156,.29)'],[1,'rgba(252,229,156,0)']],front,y,front+side*150,y);
      ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(front,y+h*.58);ctx.lineTo(front+side*150,y+h*.45);
      ctx.lineTo(front+side*150,y+h+8);ctx.closePath();ctx.fill();
    }
    if(Math.sin(clock()*11+(tank?1:0))>.13){
      for(const [lx,ly,c] of [[front-side*w*.08,y+h*.09,'#ff5a3f'],[rear+side*w*.12,y+h*.37,'#ffb567']]){
        ctx.globalCompositeOperation='screen';ctx.shadowBlur=7;ctx.shadowColor=c;
        oval(lx,ly,Math.max(2,w*.015),2.1,c);
      }
    }
    ctx.restore();
  }
  function rig(img,x,y,w,h,face,tank){
    // Put the larger background cottage in charge of the silhouette. Scale
    // toward the working end of the chassis and keep the tires on their lane.
    const scale=tank?.82:.84, pivot=face<0?.30:.74;
    x+=w*pivot*(1-scale);y+=h*(1-scale);w*=scale;h*=scale;
    ctx.save();contact(x,y+h-2,w,.024);style();
    if(face<0){ctx.translate(x+w,y);ctx.scale(-1,1);ctx.drawImage(img,0,0,w,h);}
    else ctx.drawImage(img,x,y,w,h);
    ctx.restore();
    if(w>110){
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='900 '+Math.max(8,Math.min(13,h*.11))+'px system-ui';
      const tx=x+w*(tank?(face<0?.64:.37):face<0?.22:.78);
      ctx.lineWidth=2.8;ctx.strokeStyle=tank?'rgba(72,85,86,.78)':'rgba(82,26,26,.84)';
      ctx.strokeText(tank?'TANKER':'KENNARD',tx,y+h*(tank?.44:.51));
      ctx.fillStyle='#fff1d2';ctx.fillText(tank?'TANKER':'KENNARD',tx,y+h*(tank?.44:.51));ctx.restore();
    }
    lamps(x,y,w,h,tank,face);
  }
  drawSideFireTruck=function(level){
    if(!frameActive||!truckVisible)return original.truck.apply(this,arguments);
    const spec=getTruckSpriteRenderSpec(level||baseLevels[0],truckFacing,getTruckRenderScale(),truck.x,getTruckY());
    if(!spec)return original.truck.apply(this,arguments);
    if(spec.key&&!SPRITE_READY[spec.key])ensureSpritesLoaded([spec.key]);
    rig(art.engine,spec.x,spec.y,spec.w,spec.h,truckFacing,false);return true;
  };
  drawSprite=function(key,x,y,w,h){
    if(!frameActive)return original.sprite.apply(this,arguments);
    if(prop(key,x,y,w,h))return true;
    if(/^(semiTank|boroTanker)(Left|Right)$/.test(key)){
      rig(art.tanker,x,y,w,h,key.endsWith('Left')?-1:1,true);return true;
    }
    return original.sprite.apply(this,arguments);
  };
  drawFacingActorSprite=function(model,rect,facing){
    if(!frameActive||!rect)return original.actor.apply(this,arguments);
    const crew=/firefighter/i.test(model||'');
    if(crew&&onCrewLayer){crewPaint=[model,rect,facing];return;}
    const img=crew?((crewStyle==='woman'||/female|woman/i.test(model||''))?art.crewWoman:art.crew):art.civilian;
    const {x,y,w,h}=rect;
    const moving=/running/i.test(model||'')||(crew&&Math.abs(rescueState?.firefighter?.vx||0)>.16);
    const step=moving?Math.sin(clock()*(crew?17:21)+x*.14):0;
    ctx.save();contact(x+w*.17,y+h-1,w*.66,.082);style();
    ctx.translate(x+w*.5,y+h-1);ctx.scale(facing<0?-1:1,1);
    // Split the image at the knees so the boots visibly stride without changing
    // either the original actor's bounds or the firefighter's hose joint.
    const ratio=Math.min(w*.98/img.naturalWidth,76/img.naturalHeight);
    const aw=img.naturalWidth*ratio, ah=img.naturalHeight*ratio;
    const lower=Math.round(img.naturalHeight*.29), top=img.naturalHeight-lower;
    const topH=ah*top/img.naturalHeight, footH=ah-topH;
    const cx=crew?w*.06:0;
    for(const side of [-1,1]){
      ctx.save();const half=Math.floor(img.naturalWidth*.5);
      const offset=side<0?0:half, sourceW=side<0?half:img.naturalWidth-half;
      const delta=side*step*aw*.13;
      ctx.drawImage(img,offset,top,sourceW,lower,cx-aw*.5+offset*ratio+delta,-footH-1-Math.max(0,side*step)*ah*.046,sourceW*ratio,footH+1);
      ctx.restore();
    }
    ctx.drawImage(img,0,0,img.naturalWidth,top,cx-aw*.5,-ah-Math.abs(step)*ah*.015,aw,topH+1);
    ctx.restore();
  };
  function road(){
    const l=ENTITY_LAYOUT.engine, scale=getTruckRenderScale();
    const start=Math.max(0,truck.minX+l.x*scale-34), end=Math.min(1200,truck.maxX+(l.x+l.w)*scale+34);
    const w=Math.max(80,end-start), y=ROAD_LANE_Y;
    ctx.save();style();
    const shoulder=shade([[0,'rgba(72,70,43,0)'],[.26,'#79745c'],[.63,'#aaa288'],[1,'rgba(84,77,54,0)']],0,y-10,0,y+14);
    ctx.fillStyle=shoulder;ctx.fillRect(start,y-10,w,24);
    const asphalt=shade([[0,'#717974'],[.35,'#4b5756'],[1,'#626857']],0,y-7,0,y+12);
    round(start,y-6,w,17,7,asphalt);
    for(const [ax,ay,r,c] of roadPatches){
      ctx.fillStyle=c>.5?'rgba(224,216,173,.22)':'rgba(32,47,44,.22)';
      ctx.fillRect(start+ax*w,y-5+ay*13,1+2*r,.8);
    }
    ctx.restore();
  }
  drawCivilianRescue=function(){
    if(!frameActive)return original.rescue.apply(this,arguments);
    road();onCrewLayer=true;
    try{return original.rescue.apply(this,arguments);}
    finally{onCrewLayer=false;}

  };
  function radial(x,y,s,...colors){
    const g=ctx.createRadialGradient(x,y,0,x,y,s);colors.forEach(([at,c])=>g.addColorStop(at,c));return g;
  }
  function flamePath(x,y,w,h,bend,t){
    const tip=x+bend, curl=Math.sin(t)*w*.27;
    ctx.beginPath();ctx.moveTo(x-w*.55,y);
    ctx.bezierCurveTo(x-w*.78,y-h*.20,x-w*.44+curl,y-h*.51,tip-w*.12,y-h*.79);
    ctx.quadraticCurveTo(tip+w*.1,y-h*.92,tip,y-h);
    ctx.bezierCurveTo(tip+w*.43,y-h*.79,x+w*.66+curl,y-h*.69,x+w*.34,y-h*.42);
    ctx.quadraticCurveTo(x+w*.60,y-h*.53,x+w*.64,y-h*.30);
    ctx.bezierCurveTo(x+w*.69,y-h*.13,x+w*.50,y+h*.045,x+w*.10,y+h*.025);
    ctx.quadraticCurveTo(x-w*.28,y+h*.065,x-w*.55,y);ctx.closePath();
  }
  // The original loop still computes its path, clamps the tip, and sprays
  // normally. Skip only its two legacy hose strokes in New graphics mode.
  // This is scoped to this canvas and exact stroke styles; all HUD and
  // guide strokes (and every Classic frame) pass through untouched.
  const stockStroke=ctx.stroke;
  ctx.stroke=function(...args){
    if(frameActive&&args.length===0&&(
      (ctx.strokeStyle==='#333333'&&ctx.lineWidth===13&&ctx.shadowBlur===12)||
      (ctx.strokeStyle==='#3a3a3a'&&ctx.lineWidth===9&&ctx.shadowBlur===3)
    ))return;
    return stockStroke.apply(this,args);
  };
  function hose(){
    if(!truckVisible||pendingDispatchLevel!==null||truckEntryState?.active)return;
    const root=getTruckNozzlePoint(), hand=getFirefighterHoseHandPoint();
    const tip=getHoseSprayOriginPoint();
    const dir=(hand?(rescueState?.firefighter?.facing||truckFacing):truckFacing)>=0?1:-1;
    const span=tip.x-root.x, distance=Math.hypot(span,tip.y-root.y);
    const sign=Math.sign(span)||dir, sag=clip(distance*.22,18,69);
    const slack=Math.sin(clock()*2.2)*Math.min(3,distance*.014);
    const ground=FIRETRUCK_LANE_Y+3;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(const [w,c,dy] of [[hand?9:11,'#2d3d3a',0],[hand?6:8,'#94815c',0],[hand?1.7:2.1,'#dfc28b',-1.65]]){
      ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(root.x,root.y+dy);
      if(hand){
        // A rounded descending leg, a loose run along the street, then
        // a gentle lift toward the nozzle instead of three sharp corners.
        const mid=root.x+span*.57, drape=ground+Math.min(4,sag*.08)+slack;
        ctx.bezierCurveTo(root.x+sign*17,root.y+24+dy,root.x+span*.16,drape+dy,root.x+span*.35,drape+dy);
        ctx.bezierCurveTo(root.x+span*.43,drape+dy,mid,drape-6+dy,root.x+span*.66,drape-3+dy);
        ctx.bezierCurveTo(root.x+span*.91,drape+5+dy,hand.x-dir*4,hand.y+21+dy,hand.x,hand.y+dy);
      }else{
        const bend=Math.max(root.y,tip.y)+sag, x=root.x+span*.48;
        ctx.bezierCurveTo(root.x+dir*Math.min(25,Math.abs(span)*.18+6),root.y+sag*.71+dy,
          root.x+span*.24,bend+slack+dy,x,bend-sag*.25+dy);
        ctx.bezierCurveTo(root.x+span*.73,bend-sag*.25+dy,
          tip.x-span*.16,tip.y+sag*.61+dy,tip.x,tip.y+dy);
      }
      ctx.stroke();
    }
    if(!hand){
      round(tip.x-11,tip.y-15,22,26,6,'#233538');
      round(tip.x-8,tip.y-12,16,18,5,'#6e8a8d');
      round(tip.x-6,tip.y-11,12,5,2,'#c8e3de');
    }
    oval(root.x,root.y,5.6,4.4,'#354747');
    oval(root.x,root.y,3.8,2.9,'#c2baa2');
    oval(tip.x,tip.y,hand?3.8:3.1,hand?3.3:3.2,'#f7dfac');
    ctx.restore();
  }
  function flames(){
    if(drawnFlame||!frameActive)return;
    drawnFlame=true;
    if(crewPaint)drawFacingActorSprite(...crewPaint);
    hose();
    ctx.save();const t=clock();
    for(const [i,s] of fireSpots.entries()){
      if(!s.active||!(s.health>0)||!(s.maxHealth>0))continue;
      const f=clip(s.health/s.maxHealth,0,1), strength=Math.pow(f,.60);
      const sx=s.x+s.w*.5, sy=s.y+s.h*.5;
      const height=(18+clip(Math.sqrt(s.w*s.h)*.7,8,63))*(.25+.75*strength);
      const spread=clip(s.w*.72,12,116), width=clip(spread*.31,7,32);
      ctx.globalCompositeOperation='screen';ctx.globalAlpha=.58+f*.36;
      const gr=radial(sx,sy-12,height*1.23,[0,'rgba(255,168,57,.57)'],[.28,'rgba(253,113,30,.39)'],[.62,'rgba(233,69,27,.16)'],[1,'rgba(223,46,22,0)']);
      oval(sx,sy-12,height*1.10,height*1.04,gr);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.88;
      const base=shade([[0,'rgba(246,117,25,0)'],[.5,'#df6128'],[.76,'#ffad3d'],[1,'rgba(222,78,20,0)']],sx,sy-height*.18,sx,sy+height*.33);
      oval(sx,sy+height*.11,spread*.59,height*.19,base);
      for(let j=0;j<5;j++){
        const u=unit(i*31+j*13), tick=t*(8+u*4)+u*38;
        const xx=sx+(j/4-.5)*spread*.86+Math.sin(tick*.71)*width*.14;
        const yy=sy+Math.sin(u*6.3)*Math.min(s.h*.27,13)+height*.16;
        const hh=height*(.44+u*.92)*(1+.24*Math.sin(tick));
        const ww=width*(.74+u*.56), bend=Math.sin(tick*.72)*ww*.83+ww*.40;
        const paint=shade([[0,'rgba(255,79,17,0)'],[.19,'rgba(255,101,22,.82)'],[.49,'#ff7a19'],[.79,'#ffba35'],[1,'#e0611c']],xx,yy-hh,xx,yy+4);
        ctx.fillStyle=paint;flamePath(xx,yy,ww,hh,bend,tick);ctx.fill();
        if(j%2===0){
          const core=shade([[0,'rgba(255,150,27,0)'],[.29,'#ffbd35'],[.77,'#fff68a'],[1,'#fff4b5']],xx,yy-hh*.7,xx,yy+2);
          ctx.fillStyle=core;flamePath(xx+ww*.06,yy,ww*.51,hh*.72,bend*.72,tick+.8);ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  const puff=document.createElement('canvas');
  puff.width=puff.height=80;
  {
    const c=puff.getContext('2d');const grad=c.createRadialGradient(36,31,1,40,40,39);
    [[0,'rgba(160,153,141,.81)'],[.35,'rgba(96,91,88,.54)'],[.66,'rgba(54,50,48,.37)'],[1,'rgba(61,58,55,0)']].forEach(([p,col])=>grad.addColorStop(p,col));
    c.fillStyle=grad;c.fillRect(0,0,80,80);
  }
  Particle.prototype.draw=function(){
    if(!frameActive)return original.particle.apply(this,arguments);
    flames();
    const {x,y,vx,vy,type,life,size}=this;
    if(!['fire','smoke','spark','water'].includes(type))return original.particle.apply(this,arguments);
    ctx.save();
    if(type==='smoke'){
      const d=size*(3.6+Math.max(0,180-life)*.018);
      ctx.globalAlpha=clip(life/180,.05,.76)*.85;
      ctx.drawImage(puff,x-d*.57,y-d*.50,d*1.21,d);
      ctx.globalAlpha*=.56;
      ctx.drawImage(puff,x-d*.83+vx*4,y-d*.72,d*1.19,d*.93);
    } else if(type==='water'){
      const speed=Math.hypot(vx,vy)||1, w=clip(size*.52,1.4,4.4), len=clip(speed*.58+size*.62,4,22);
      ctx.translate(x,y);ctx.rotate(Math.atan2(vy,vx));ctx.lineCap='round';
      ctx.globalAlpha=clip(life/45,.26,.72);
      ctx.strokeStyle='#2e87ac';ctx.lineWidth=w+2.1;ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(2,0);ctx.stroke();
      ctx.strokeStyle='#b9f3ff';ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(-len*.72,0);ctx.lineTo(1,0);ctx.stroke();
      oval(2,0,w*.49,w*.42,'#f5ffff');
    } else {
      const ember=type==='fire';
      ctx.globalAlpha=ember?clip(life/45,.04,.45):clip(life/34,.12,1);
      const s=ember?clip(size*.30,.8,3):clip(size*.48,1,4);
      if(!ember){ctx.shadowBlur=5;ctx.shadowColor='#ffc465';}
      oval(x,y,s,s*(ember?.61:.86),ember?'#ffab39':'#fff4b6',Math.atan2(vy,vx));
    }
    ctx.restore();
  };
  updateAndDrawPointPopups=function(){
    if(frameActive)flames();
    return original.popups.apply(this,arguments);
  };
  drawTankerConnection=function(){
    if(!frameActive)return original.tanker.apply(this,arguments);
    for(const [support,state] of [[tankerSupport,'refill'],[boroTankerSupport,'hold']]){
      if(!support||support.state!==state||!isSupportTruckConnected(support,state))continue;
      const p=getTruckNozzlePoint(), a=getSupportTruckConnectionPoint(support,p);
      ctx.save();ctx.lineCap='round';
      for(const [w,color,offset] of [[12,'#233137',0],[8,'#4d6c76',0],[2,'#96b8bc',-2]]){
        ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a.x,a.y+offset);
        const curl=Math.sin(clock()*1.7)*2;
        ctx.bezierCurveTo(a.x+(p.x-a.x)*.18,a.y+23+offset+curl,p.x+(a.x-p.x)*.28,p.y+42+offset,p.x,p.y+8+offset);ctx.stroke();
      }
      for(const [x,y] of [[a.x,a.y],[p.x,p.y+8]]){
        oval(x,y,7,6,'#313e42');oval(x,y-1,5,3.8,'#d6c3a0');
      }
      ctx.restore();
    }
  };
  function restyleGuide(){
    const visual=document.getElementById('level1GuideVisual');
    if(!visual)return;
    const map={truck:art.engine,firefighter:crewStyle==='woman'?art.crewWoman:art.crew,civilian:art.civilian,house:art.guideCottage};
    const use=active();
    for(const [kind,img] of Object.entries(map)){
      for(const el of visual.querySelectorAll('.guide-'+kind)){
        if(!el.dataset.classicSrc)el.dataset.classicSrc=el.getAttribute('src');
        const next=use?img.src:el.dataset.classicSrc;
        if(el.getAttribute('src')!==next)el.setAttribute('src',next);
      }
    }
  }
  renderLevel1GuideStep=function(){
    const result=original.guide.apply(this,arguments);restyleGuide();return result;
  };
  const ready=Promise.all(images.map(img=>img.decode())).then(()=>{
    assetsReady=images.every(loaded);restyleGuide();return assetsReady;
  },()=>false);
  window.firstCallLook=Object.freeze({ready,setEnabled(v){enabled=Boolean(v);restyleGuide();},setCrew(v){crewStyle=v==='woman'?'woman':'man';restyleGuide();},isActive:active});
})();
