import {lookAngles} from '../mouse-look.js';

// Convert the room view's pixel-space horizon to a camera angle before
// applying the same bounded look controls in full and embedded views.
export function roomLook(yaw,pitchOffset,dx,dy,width,height,sceneHeight,mode='drag'){
 const frame=Math.max(1,sceneHeight);
 const angles=lookAngles({yaw,pitch:Math.atan(pitchOffset/frame)},dx,dy,width,height,mode);
 return {yaw:angles.yaw,pitchOffset:Math.max(-frame*.51,Math.min(frame*.48,Math.tan(angles.pitch)*frame))};
}
