export function waterNotice(water,atEngine){
 if(atEngine&&water<99.5)return 'Refilling at the engine';
 if(water<=.08)return 'Out of water. Return to the engine to refill.';
 if(water<=20)return 'Water low';
 return '';
}
