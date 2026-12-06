export const ladderViewLocked=state=>state==='transfer'||state==='ladder';
export function ladderCamera(current,saved,from,to){
 const off=!ladderViewLocked(to);
 if(!off)return {view:'first',saved:ladderViewLocked(from)?saved:current};
 if(ladderViewLocked(from))return {view:saved||current,saved:null};
 return {view:current,saved};
}
