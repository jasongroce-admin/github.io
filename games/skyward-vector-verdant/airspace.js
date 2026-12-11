// World x=0..480 remains the mission corridor. Wide screens reveal bounded
// extra flying room; rotating back never changes enemies, timers or saves.
export const FLIGHT_WIDTH = 480;
export const FLIGHT_MARGIN = 22;
export const MAX_WING_ROOM = 82;
export function flightBounds(view) {
  const left = Number.isFinite(view?.left) ? -view.left : 0;
  const right = Number.isFinite(view?.right) ? view.right - FLIGHT_WIDTH : 0;
  const wing = Math.min(MAX_WING_ROOM, Math.max(0, Math.min(left, right)));
  return {left: FLIGHT_MARGIN - wing, right: FLIGHT_WIDTH - FLIGHT_MARGIN + wing};
}
