# Fire: Porch Fire 3D lot

December 6, 2026 UTC. A standalone Stage experiment at **games/fire/lot/**.
It does not replace the three-call sprite preview at **games/fire/**. Use
**Sprite comparison** in the header to return to the previous build. Neither
VFD Defender deployment nor production Main was changed.

## What this tests
- A walkable parcel with a real building footprint, sloped roof geometry,
  siding that blocks both movement and water, and a hose that routes around
  the outside corners. Art uses a Canvas renderer with projected geometry and
  sprite people/vehicles. There are no enterable interiors yet.
- Three independent surfaces: the front porch, east roof slope and rear wall.
  The same faces are used for drawing and water hit tests. Move to another
  side of the house if the water hits siding first. The lot map shows remaining
  fires, your heading, and the engine.
- Third person and first person use one shared incident. Move with WASD or
  arrows, right-drag to look, hold to spray, E to invite the resident to
  follow, and V to switch view. F turns toward the house. Tap Look and drag
  on touch, then turn Look off to spray. The resident follows your real path.
- Heat, wetness, finite water, the different jet and fan patterns, and supply
  refill are modeled at a fixed time step. Refill at the parked engine after
  supply is ready. The resident and all three surfaces must be safe before
  the call clears. The engine is parked for this scenario.
- Side view is deliberately left in the separate comparison build. There is
  no alternate proximity rule that lets the player bypass depth in this lot.

## Run and check
From a copy of the repository, run `python -m http.server 8000` at the
repository root and open `http://localhost:8000/games/fire/lot/`.
Run `node --test games/fire/lot/lot.test.js` for the lot checks.
Five tests cover front/right wall occlusion, walk and hose corners, actual
porch/roof ray selection, depth-aware escort, and one complete call with
finite water across both camera modes. The old builds retain their tests.

## Remaining work
Test on physical touch hardware, replace the parked truck billboard with a
proper vehicle mesh and articulated doors, and give the house detailed
materials. Before porting other calls, test free-roam movement, aiming around
tight corners and recovery after running out of water with several players.
Keep a separate no-release Stage branch review.

## Rollback
Revert the introducing commit on Stage, or remove **games/fire/lot/** only.
No existing game files were altered by this pass.

Browser playtest: cleared all three fires and escorted the resident across
both camera views using ordinary game controls. The roof was blocked from a
near angle; moving farther out produced a roof hit. Rounding the structure
made the rear wall accessible.

## Movement and first-person follow-up
- Camera-relative walking now eases into motion, brakes on release and takes
  the short turn. Shift jogs. Firing braces the firefighter and slows forward
  and sideways movement while keeping both controllable. Round the house
  and oak trunk without walking through the house or snagging its corners.
- Crew B now has different front, side and rear artwork, with weight blends
  and planted world-space steps. The sprite still is not a full 3D skeleton.
- Camera switching retains the active direction and incident state. In
  first person the barrel aligns with the beginning of the actual water
  trajectory and turns as aim changes. The only rendered spray is the
  simulation's particles, which are projected continuously from the visible
  muzzle; the old separately drawn stream is removed.
- Run all lot tests with `node --test games/fire/lot/*.test.js`. The current thirteen tests include movement/clearance, braking, camera switching while
  spraying, multi-angle nozzle alignment and the muzzle-to-stream join.

Third-person leg follow-up: the torso artwork blends through front, side and
rear views, but the legs are drawn once. Separate projected hip, knee,
ankle, sole and toe positions let the knee bend without stretching the body
image. World-space boot contacts stay planted through each supporting step.

## Textured leg follow-up
Crew B now uses purpose-made turnout pieces for thigh, shin and black
rubber boots. The thigh and shin rotate at the actual knee; garment
overlaps cover the joints. Side and end-view boot art follows the foot
rather than the upper body. At a stop or tight pivot the feet find a
comfortable stance one at a time. The full-body, skinned 3D rig remains
future work.

Turn check: shorter steps reduce the split stance, reversal plants the
closer foot, and one opaque pose is selected at a time to avoid double images.

## Grip and hose attachment
Jason's cropped screenshot showed the tan line ending below open gloves.
The whole carry pose has been redrawn from the front, back and side: the
firefighter holds the nozzle in both hands. The hose is attached to the
visible coupling in the exact pose transform, and the last bend follows the
barrel's connection angle. The third-person spray also starts at the tip.
At a standstill use the illustrated full-body stance, rather than an
animation step held at rest. Keep the articulated legs for walking.

## Grounded stance and truck collision
The visual hip spacing is narrower, and both knees bend toward the foot
rather than outward. The parked engine now has a solid rectangular body
including both ends. Its visual sides are projected on that volume instead
of a translucent screen-facing billboard. Walking and camera movement
respect the apparatus, while the resident handoff and water refill still
work on the ground beside it. No climbing or standing on the engine is
enabled in this test.

In tight spots the third-person camera checks the full engine, keeps its
distance by orbiting rather than snapping to the player, and reframes the
firefighter's boots. Camera placement is separate from movement collision.
