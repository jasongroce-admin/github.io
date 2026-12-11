import {PARKS} from './landmarks.mjs';
const call=(road,title,directions,scene,choices,best,results)=>({road,title,directions,scene,answers:choices,best,results});
export const MARKERS=[
  call('N East St','Traffic stop · equipment concern','North East Street, north of East Plum Street.',
    'A driver has pulled over in this fictional stop. Dispatch noted an intermittent rear light. The driver says it started flickering on the way home. No crash or injury is reported.',
    ['Close the call without recording the concern','Log the equipment concern and note that no further help was requested','Request a crash report'],1,
    ['The equipment concern was lost from the call record.','Dispatch records the equipment concern and clears the call.','A crash report doesn’t match what was reported.']),
  call('Railroad St','Disabled vehicle','Railroad Street, just east of where it meets South Rosewood and Dewey.',
    'A vehicle has stalled. The driver says it won’t restart and asks for help getting it moved. No one is injured.',
    ['Log it as a vehicle that drove away','Describe it as a collision','Record the stalled vehicle and relay the driver’s tow request'],2,
    ['The vehicle is still at the scene.','There’s no reported collision.','Dispatch gets the location and the tow request.']),
  call('W Broad St','Minor crash report','West Broad Street, between Main Street and North Vine Street.',
    'Two vehicles have stopped after a low-speed parking scrape. Both drivers are present. They report no injuries and ask how to document what happened.',
    ['Log the reported crash, its location, and what the drivers said','Clear it as a broken-down vehicle','Record an injury that neither driver reported'],0,
    ['Dispatch has an accurate summary of the reported crash and the drivers’ accounts.','This is a reported crash, not a breakdown.','The report should not invent an injury.']),
  call('E Martindale St','Debris in the road','East Martindale Street, between South Main Street and South Hinshaw Street.',
    'A branch has fallen into part of the roadway. There are no visible wires and no crash is reported. The caller is waiting for a cleanup update.',
    ['Clear it as already removed','Report where the branch is and request road cleanup','Call it an abandoned vehicle'],1,
    ['The branch is still there.','The road crew gets the location and a clear description.','That sends the wrong description to dispatch.']),
  call('Lake Dr','Motorist needs directions','Take Brandon Drive off State Road 234 to Lake Drive. The marker is before Lake Court.',
    'A visitor on Lake Drive is trying to find the state road. They’re safely stopped and only need directions.',
    ['Direct them north into Lake Court','Ask for a tow they didn’t request','Point them back toward Brandon Drive and State Road 234'],2,
    ['Lake Court does not connect through to State Road 234.','There’s no reported vehicle problem.','The visitor now knows the way back to the state road.']),
  call('W Plum St','Recheck a road concern','West Plum Street, between North Main Street and North Vine Street.',
    'An earlier caller reported a loose bin in the road. On arrival the roadway is clear and the bin is off the street. There is no damage reported.',
    ['Log that you checked and the roadway was clear','Mark the bin as still blocking the road','Record a crash'],0,
    ['Dispatch has a clear record of what you actually found.','The bin is no longer obstructing the road.','No crash was reported or observed.']),
  call('S Vine St','Park check · fallen branch','South Vine Street, on the stretch south of West Madison toward West Martindale. Stop at the street marker beside the park.',
    'During a fictional park check, a visitor points out a fallen branch inside the park. They report no injuries, and the road is clear.',
    ['Record the branch as blocking South Vine Street','Log the park location and refer the branch for park cleanup','Close the call as already cleaned up'],1,
    ['The branch is inside the park, not in the road.','The park crew gets a clear location and description.','The branch has not been removed.']),
  call('W State Road 234','Park check · damaged sign','On State Road 234, look south of the highway across from Brandon Drive. Stop at the street marker.',
    'A visitor reports a damaged park sign. The sign is inside the park and is not blocking the highway. No injury or crash is reported.',
    ['Log the damaged park sign for maintenance','Report a highway obstruction','Clear it as a vehicle stop'],0,
    ['Maintenance gets the name of the landmark and what needs attention.','The sign is not in the highway.','No vehicle stop was reported.']),

];
for(let i=0;i<PARKS.length;i++)MARKERS[MARKERS.length-PARKS.length+i].park=PARKS[i];
export function guidance(mode,index){
  return mode==='solo'?'none':index<2?'full':index<4?'short':'none';
}
