// Render-only view presets. Changing scale never touches the simulation.
export const VIEWS = Object.freeze([
  {name:'Close', scale:4.1},
  {name:'Closer', scale:5.1},
  {name:'Wide', scale:2.7},
]);
export function driveScale(index,compact){return VIEWS[index].scale*(compact?.78:1);}
export function focusPoint(car,overview,extent){
  if(overview)return extent.map(n=>n/2);
  const ahead=7+Math.min(17,Math.max(0,car.v)*.67);
  return [car.x+Math.sin(car.a)*ahead,car.y-Math.cos(car.a)*ahead];
}
