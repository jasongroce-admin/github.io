// Fictional training-lane game rules. Values are game units and are not
// temperatures, structural ratings, tool instructions, or field thresholds.
export const targets=[
 {id:'warning',name:'Warning bay',x:337}, {id:'panel',name:'Practice panel',x:548},
 {id:'reference',name:'Reference bay',x:767}
];
export const createDrill=()=>({t:0,aim:'panel',tool:'thermal',scan:false,open:false,
 opening:0,heat:1,stream:0,atMarker:false,wall:'damaged',failure:0,clear:false,feedback:'Compare the three bays with the thermal camera.'});
export const reading=s=>s.aim==='warning'?'WARM SURFACE':s.aim==='panel'&&s.heat>.1?'WARMER PATCH':'COOLER SURFACE';
export function setTool(s,tool){
 if(!['thermal','pike','nozzle'].includes(tool))return;
 s.tool=tool;
 s.feedback=tool==='thermal'?'Survey the bays for a warmer patch.':tool==='pike'?'The pike is for the designated practice panel only.':'Use the nozzle on the exposed practice pocket.';
}
export function useTool(s){
 if(s.clear||s.wall==='falling')return false;
 if(s.tool==='thermal'){
  if(s.aim==='panel'&&s.heat>.1)s.scan=true;
  s.feedback=s.aim==='warning'?'Warm surface and visible damage. Do not approach the warning bay.':
   s.aim==='panel'&&s.heat>.1?'Warmer surface patch logged. The panel still blocks the pocket.':'Cooler comparison surface.';
  return true;
 }
 if(s.atMarker){s.feedback='You are at the observation marker. Return to the work position to use the tool.';return false;}
 if(s.aim!=='panel'){s.feedback='Only the practice panel can be worked in this drill.';return false;}
 if(s.tool==='pike'){
  if(!s.scan){s.feedback='Survey the practice panel with the thermal camera first.';return false;}
  if(s.open)return false;
  s.open=true;s.feedback='Panel exposed. Switch to the nozzle and cool the practice pocket.';return true;
 }
 if(!s.open||s.opening<.85){s.feedback='The panel is still shielding the pocket.';return false;}
 if(s.heat<=.06)return false;
 s.stream=1.3;s.feedback='Water on the exposed pocket.';return true;
}
export function stepBack(s){
 if(s.wall==='falling'||s.clear)return;
 s.atMarker=!s.atMarker;
 s.feedback=s.atMarker?'Observation marker reached. Examine the warning bay.':'Returned to the equipment station.';
}
export function observeFailure(s){
 if(s.wall!=='damaged')return false;
 if(s.heat>.06){s.feedback='Finish cooling the practice pocket before starting the wall demonstration.';return false;}
 if(!s.atMarker){s.feedback='Move to the observation marker first. The warning bay is off limits.';return false;}
 s.wall='falling';s.failure=0;s.feedback='Wall section is failing. Stay behind the observation marker.';return true;
}
export function stepDrill(s,dt){
 const d=Math.min(.07,Math.max(0,dt));
 s.t+=d;
 if(s.open)s.opening=Math.min(1,s.opening+d*2.0);
 if(s.stream>0){
  const wasHot=s.heat>.06;
  s.heat=Math.max(0,s.heat-Math.min(s.stream,d)*.455);
  s.stream=Math.max(0,s.stream-d);
  if(wasHot&&s.heat<=.06)s.feedback='Practice pocket cool. Step back and observe the wall failure.';
 }
 if(s.wall==='falling'){
  s.failure=Math.min(1,s.failure+d*.72);
  if(s.failure>=1){s.wall='down';s.feedback='Wall section down. The debris area remains off limits.';s.clear=true;}
 }
}
