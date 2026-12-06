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

## 2026-12-06 UTC: Third-person stride and weight transfer
Reference: [Rockstar's GTA VI Trailer 2, 0:10](https://www.youtube.com/watch?v=VQRLujxTm3c&t=10s).
Reviewed the sequence of the character walking alongside and past the
pickup in 0.2-second steps. Visual takeaways: the feet travel in a narrow
track, the supporting leg spends much of the step nearer extension, the
swing stays low, and the torso travels smoothly over the planted boot. This
is a visual reference, not a claim about Rockstar's underlying implementation.
No Rockstar code, assets, animation data or video are included in Fire.

- The old normal gait covered roughly 3.6 m/s in 0.55 m steps. The new normal
  walk is 1.86 m/s in third person and about three footfalls/second at full
  keyboard input; Shift still jogs. Aiming costs movement speed.
- Narrow the anatomical hip centers to 16.6 cm and reduce visual thigh and
  shin width. Maintain one planted boot, lift the swing boot on a low eased
  arc, turn it independently, and transfer the pelvis over the support foot.
  Braking finishes with a separate settling step rather than switching to an
  unrelated idle image. The coat and hose follow the pelvis transform.
- Validate with `node --test games/fire/lot/*.test.js` (24 passed).
  Browser: walk, change direction, reverse and stop; inspect the front and
  side stance and switch first/third person. No Fire-lot console warnings or
  errors seen. Original fire, hose and rescue tests still pass.
- Still a layered prototype: the coat uses discrete viewing angles rather
  than a continuously turning skinned mesh. No claim of GTA-quality animation.
- Rollback baseline: Stage `141525cf2cf41957ed5b0244a0ac72cb5e3217bc`.
  Revert only this change or restore the eight files in this patch from the
  baseline. No changes to Main or the original VFD Defender.

## 2026-12-06 UTC: Compact side and diagonal steps
- Left/right and diagonal inputs now select shorter foot placements and a
  narrower foot track. Straight movement does not inherit the side-input
  speed reduction. The combined keyboard/touch input is still normalized.
- A planted boot limits how far the body can pull away in a hard turn. The
  two ankles set a shared reachable pelvis height; both legs and the coat
  use it. The hip and knee no longer become disconnected from the boot, or
  require either segment to lengthen, in the direction-change test.
- 26 automated tests pass, including both directions and diagonals while
  walking, jogging, and spraying. Browser review covers the actual keyboard
  side/diagonal bindings and direction reversal.
- Rollback baseline: Stage `b84cf5380d60949414fe28d26aa3436a052b263b`.
  Restore only this patch's seven lot files. Main and VFD Defender unchanged.

## 2026-12-06 UTC: Forward knee pads and quieter fabric
- A/D side steps keep the current forward or backward body orientation
  instead of turning the chest to the direction of travel. Diagonals can
  lead slightly. A lateral step leads with the outside boot and brings
  the other boot along without crossing the stance.
- Pants now have a continuous shaded surface, subdued seams, a cargo
  pocket and reflective cuffs. The separate knee pads curve around the
  fronts of the knees, foreshorten from the side and are hidden from behind.
  The original boots and coat/nozzle art remain in use.
- 29 automated tests passed, including forward pads during both side steps,
  front/side/rear panel visibility, and preserving orientation after a
  backstep. Reviewed actual keyboard strafing in Chrome. This revision
  does not address overall walk cadence or replace the upper-body art.
- Stage rollback baseline: `4d541d3a5dd80c30e031c62468cd94169184a48a`.
  Revert only this lot patch. Main and VFD Defender were not changed.

## 2026-12-06 UTC: Level 1 playable checkpoint
- Porch Fire now has a full dispatch, an objective card for each burning
  area, shot feedback from actual water contact, an escort marker, and a
  completed-call report. The objective cards turn the camera, not the
  player, and never let the stream through walls. First and third person
  share the same simulation and controls.
- Turnout pants have original woven fabric, subtle folds and seams,
  layered front-facing knee pads and reflective cuffs. Holding forward
  builds from about 1.4 m/s to 2.6 m/s; sharp turns reset momentum, Shift
  jogs, and nozzle work stays braced. No input is automatically sped up
  while spraying.
- Flame, smoke, and steam give clearer stage cues. The hose routes on the
  ground around the house, engine, and tree, then rises into the nozzle.
  The chase camera checks the feet as well as the torso for occlusion.
- Verified the entire call in Chrome: cooled the roof in first person,
  the rear and porch in third person, and finished the marked handoff.
  Final clear was 71 seconds. 35 automated tests passed. No physical
  phone playtest; the separate sprite comparison was not changed.
- Rollback baseline: Stage `312cf989efd164bc6f470d07882ae747c826708a`.
  Keep Main and the separate VFD Defender unchanged.

## 2026-12-06 UTC: Walkable tools drill
- Open **Walkable tools drill** from the Level 1 header. It uses the same
  walkable yard and cameras but a separate practice state. On touch,
  hold the movement arrows, select a tool, and tap Aim at panel.
- Scan the marked panel, walk to the green line, then aim and swing the
  pike. A missed or distant swing does not open it. The panel opens on
  animated impact, exposing a pocket that can then be cooled with the
  existing nozzle simulation. The wall itself remains a solid boundary.
- Browser verified survey, out-of-range response, held forward control,
  pike impact, held spray, and the practice completion screen. 39 tests
  passed. No physical iPhone test. The drill is a fictional prototype,
  not field training; structural wall failure is still in the bench demo.
- Rollback baseline: `75d62a20cbae6db7a1c36bf1f8ec0b72f6ec7666`.
  Revert only the walkable drill patch; Porch Fire and Main are separate.

## 2026-12-06 UTC: Siding panel and water polish
- The closed panel now uses the same paint and clapboard courses as the
  house. The sash beside it was moved slightly in the drill only. There
  is a faint seam but no striped frame or persistent floating name. The
  thermal tool still reveals the warm patch, and the swing exposes studs.
- Added a soft, pressure-textured jet and wider fan envelope tied to the
  rendered nozzle, with collision-limited reach and impact mist and
  droplets. No changes to water use, heat damage, or hit rules.
- F now points to the panel in the walkable drill. Porch Fire's Face
  house and F are unchanged. The duplicate button is hidden in the drill.
- Verified the finished drill in desktop Chrome using both views, the F
  shortcut, the pike, and the nozzle. 41 automated checks passed. A
  physical phone and instructor review remain pending.
- Rollback baseline: `9e9be490aa146c45ddd3d6f07a5a1c1b6826b2e7`.
  Revert this change alone. Production Main was not changed.

## 2026-12-06 UTC: Behind the Wall (separate Stage call)
- Open **Wall & roof call** from the Porch Fire header or use
  `games/fire/lot/?call=structure`. Easy activates two spots, Medium
  three, and Hard five. The preset also changes how fast heat builds.
  Sand and Sage change the materials, not the model, aim, or damage.
- One house defines the wall/roof geometry; each concealed cavity is
  attached to a location on a named surface. A sealed spot starts
  hidden in intact siding or shingles, can heat nearby cavities, and
  can catch visibly if missed. Surface spray alone cannot clear it.
  The pike animates a local opening with debris; the water must reach
  the exposed location. A roof opening blocks walking through it.
- New compact Thermal/Pike/Nozzle tray. The side ladder climbs in
  either view using held input, with a separate landing transition,
  rung poses, roof footing and a return to ground to clear the call.
  Look toward → Ladder gives the route around the front-right corner;
  use it again after rounding the corner. Porch Fire retains its
  original incident and has a compact portrait objective picker.
- Verified browser play through both active spots and back to ground
  on Easy using Sage, including first person on the ladder and third
  person on the roof. Hard populated five targets. Automated checks
  exercise all five Hard locations after ignition along with clearance,
  heat transfer, and skin parity. No physical phone or instructor review.
- This is stylized game damage, not a structural engineering or entry
  simulation; the dark opening is in the visible surface with a
  gameplay collision boundary. No enterable interiors, arbitrary cuts,
  or whole-wall or roof collapse in this call. See STRUCTURE-DESIGN.md
  for the reusable model plan and rollout of deeper destruction.
- Rollback baseline: `927bf8cda78adad16f18990db265ec96af08be32`.
  Revert this call patch only. The classic games and Main are unchanged.

## 2026-12-06 UTC: Ladder viewpoint, engine staging and room calls
- Behind the Wall saves the chosen camera on mounting, forces first
  person while climbing or stepping between the ladder and landing,
  and restores the choice on roof or ground. Alternating gloves,
  sleeves and wrist tape follow the rungs. The handline uses its
  two-hand artwork and the visible spray starts at the muzzle.
- The engine is parked and never drives. It is the water hookup and
  equipment staging point. Gear allows packing a first-aid kit and
  extinguisher and shows where the staged ladder is. This pass does
  not simulate first-aid treatment or extinguisher discharge.
- **Inside the Call**, linked from the lot header, is a separate
  first-person playable exercise with an L-shaped home and a longer
  garage/shop. Shared outlines, partitions, and doors define movement,
  line of sight, and water. The scripted hot-door branch has a
  simulated backdraft stop as well as a report-and-continue path.
  This is a fictional exercise, not advice for a real incident.
- Browser: passed third-to-first-to-third on both ladder ends and
  packed both pieces of gear at the parked engine. Verified the
  stopped home exercise, completed the garage exercise, and checked
  the two-handed nozzle against actual spray. 53 automated checks.
  The room prototype does not connect to the roof scene yet; both
  physical-phone testing and qualified instructor review remain open.
- Rollback baseline: `3fc37ac7b8d0d2fbd38a68af7fb999e429fda689`.
  Do not change Main or the classic games.

## 2026-12-06 UTC: Coordinated roof assignment and firefighter emergency
- The ladder cutouts now use the actual leather gloves, cuffs, and
  turnout sleeves from the handline artwork. Removed handle-color traces
  from the grip mask, matched the two hands, and checked a climb in
  first person. The parked engine now has connected cab, windshield,
  hood, grille, bumper, rear compartment, and stepped roof instead of
  the old full-height flat front. Collision and staging stay fixed.
- In this scenario Command assigns or withholds roof access. The player
  nozzle stays on the ground; after the roof assignment is over and the
  player has descended, the player reports clear and the assigned
  suppression crew resolves the roof. A denied roof assignment has an
  alternate crew path, not a requirement to climb a worsening roof.
  This is the scenario design, not a universal hose or roof tactic.
- Edge warning, fall animation, suspected fracture, automatic Mayday,
  and rescue/EMS arrival are game events. EMS stabilization can add a
  little condition but ends that firefighter's assignment; no instant
  fracture cure, burn cure, or return to duty. Heat strain can ease at
  staging; a serious burn triggers EMS and continued severe exposure
  can end the simulation. No real safe heat, fall, or response
  thresholds are implied.
- Browser: completed a wall-to-roof handoff with the roof nozzle
  disabled, verified the fall through EMS debrief, and repeated after
  adjusting ladder approach, gloves and engine art. Automated: 57
  passes, including denied roof access, queued EMS, and an exposure loss.
- Sources driving the design: [FSRI coordinated suppression and
  ventilation](https://fsri.org/research-update/technical-report-released-single-family-homes-experiments),
  [NIOSH roof-operations and incident command report](https://stacks.cdc.gov/view/cdc/228498),
  and [Red Cross fracture care](https://www.redcross.org/take-a-class/resources/learn-first-aid/fractures).
  These are references, not an instructor endorsement. Keep the build
  labeled as a fictional prototype until it is reviewed against local
  procedures by a qualified fire instructor.
- Rollback baseline: `c09a55504370be8aa3c32980e6ccd2f31280a965`.
  Revert just this iteration. Main remains unchanged.

## 2026-12-06 UTC: Mouse look, tool readout, and attached character rig
- Desktop **Mouse look** turns with movement and Escape exits. Right
  drag remains available. Tight spaces shorten the chase boom without
  overriding the requested yaw; the camera eases back out afterwards.
- A thermal scan now needs a tool action. Left-click the target while
  Thermal is selected, or use Scan. A short surface readout shows the
  result; intact siding and shingles do not glow before the scan. The
  hidden heat meter also waits for a reading or visible fire.
- The leg solver no longer walks against a ground-height reference
  during a climb. Both feet plant under the hips after dismount, and
  character rendering uses a shared close-up projection. The revised
  third-person illustration layers coat over pants, uses the same gear
  colors, and uses more restrained heel roll and lateral placement.
  The player steps clear of the ladder before the third-person view
  returns. Ladder gloves keep their shape instead of lengthening with
  the sleeves.
- Tools no longer share a baked-in carry drawing in this call:
  nozzle grip and forward support are positioned around the same
  handline geometry that supplies the muzzle, hose and distinct visible
  controls. Switching to Thermal or Pike leaves the deployed line and
  nozzle on the ground where they were parked.
- Reproduced the screenshots' lower-body gap beside the ladder, then
  replayed and checked the restored landing, hose connection, parked
  nozzle, free-look/Escape, left-click scan and walk/jog in desktop
  Chrome. 65 automated checks. Remaining art direction, not a
  Groundwork-style overhaul; physical-phone and training review remain.
- Rollback baseline: `e01b98c70dbb904a5b1230b8ac2bf7dee5b2f4a8`.
  Revert only this patch. Main remains unchanged.

## 2026-12-06 UTC: Forward and reverse walking correction
- Behind the Wall treats W/Up as camera-relative forward and turns the
  firefighter toward the step before accelerating. S/Down uses a
  shorter, slower backpedal without turning the firefighter around.
- Movement held for the climb or descent must return to neutral on
  either landing. Holding Down cannot carry the player into an
  accidental backward walk. On the ground the body and camera agree
  on facing before the next step.
- Verified forward, reverse and a held descent in desktop Chrome, then
  walked forward away from the ladder. 68 tests passed. Thermal, hose,
  incident rules, and Main were unchanged.
- Rollback baseline: `ac21170d7f8dfdaf3827f8afba9d43baa35b60c8`.

## 2026-12-06 UTC: Left and right walking turns
- In Behind the Wall, A/D and Left/Right turn the body and feet toward
  travel instead of sidestepping. The camera does not turn with the
  character. Backpedal and braced nozzle aim are unchanged.
- Verified both directions in desktop Chrome; 69 tests passed.
  Stage only. Rollback baseline: `feb363303927865d48d02dbdc260c8aac8449cc2`.

## 2026-12-06 UTC: Third-person outdoor footwork
- Behind the Wall uses third person on the ground and roof. The ladder
  still goes to first person automatically and returns to third when
  the player steps off. The separate Inside the Call exercise stays
  first person. Porch Fire and the tools drill keep their own controls.
- Added measured shoulder and hip counter-motion, a visible forward
  lean while jogging, a slower backpedal, and a planted stop. Shorter
  step predictions and support-aware cadence keep the feet from
  reaching too far and reduce the speed dip between footfalls.
- Verified outdoor jogging, turning and returning from the ladder,
  then confirmed first person in the interior preview. 71 automated
  checks pass. Stage only; rollback baseline:
  `b6d35b54694a8bbc9b7dafb8437e7be99de20fed`.

## 2026-12-06 UTC: One firefighter model and unambiguous facing
- The third-person outdoor firefighter is now a single articulated 3D
  model instead of a directional head crop, detached sleeve artwork,
  and independent screen-facing tool. Helmet shield and mask are on
  the front, air cylinder and harness on the back, and matching turnout
  fabric spans the whole body. Smooth facet shading and reflective
  bands keep the stylized form readable.
- Thermal sits close to the torso and raises for a scan. Both hose
  gloves and the handline are positioned in world space, and the
  rendered nozzle tip is the simulation's water source. Tools and head
  turn with the body rather than flipping as the camera angle changes.
- Checked rear, left, right and front in the desktop browser, including
  walking/reversing, orbiting the camera without changing the stance,
  then opening and cooling the front wall with the connected nozzle.
  73 automated checks passed. This pass does not replace the
  first-person ladder or interior renderers.
- Stage-only rollback baseline: `73ec9f1e97d9d34e20ac7176e3be203fe1733ce1`.

## 2026-12-06 UTC: Face a wall without walking
- Behind the Wall has **Face wall** beside Scan. It turns the firefighter
  and camera to the wall under the pointer, falling back to the wall
  nearest that exterior side when aimed at open ground. **Look toward →
  Front wall** and **F** for the selected wall turn the character too.
- Verified both paths and a follow-up Thermal scan in desktop Chrome.
  75 checks passed. Stage only; rollback `6a5ded21c629c92cbcdbd3085a71f8b6b2155b9a`.

## 2026-12-06 UTC: Turn naturally at the side wall
- Walk around a corner and release movement within a few steps of the
  siding. The firefighter plants their feet and turns toward the wall;
  the shoulder camera eases around. Movement and manual look take over
  immediately. This does not aim at or reveal concealed heat.
- An aimed Thermal scan or pike swing faces the wall being worked on.
  Hard still has five pockets; its extra wall pocket moved to the actual
  left siding between the windows. This uses a side-facing hit region
  and opening, not a patch on the front wall.
- Chrome: walked around the left corner, released movement, then scanned,
  opened and cooled the side cavity. All 78 automated checks passed.
- Stage only; rollback baseline `24f86cb2a9d812f7e267683d777037e8d2bde2e4`.

## 2026-12-06 UTC: Live Thermal sweep
- In Behind the Wall, aim Thermal along the visible siding or roof to
  raise and steer the tool. The reticle changes from cool blue to a warm
  highlight over a simulated hot patch. It clears as you sweep away.
- Hover does not record a scan. Click or use Scan to record it; touch and
  keyboard scans still work. Pike, nozzle and ladder travel do not sweep.
- Desktop Chrome verified warm, cool, click to record, and switching tools.
  All 80 automated checks passed. Stage only; rollback `add628ef9ede4b4d9c5483e520eb8f7c0c4ef877`.

## 2026-12-06 UTC: Keep the work wall in view
- In the outdoor call, stopping beside a wall eases the camera into a wider
  shoulder view. It favors visible flames on that wall, otherwise framing
  the siding without revealing concealed heat. Walking, active tool use,
  and manual look interrupt the move; ladder and interior cameras are unchanged.
- Chrome: rounded the left corner on Hard, swept the siding with Thermal,
  and opened the left pocket with the firefighter and flames both in view.
  All 82 automated checks passed. Stage only; rollback `c0433f9ec5fd9a7bd09da38adb59d6cbdc36bca6`.

## 2026-12-06 UTC: Shared north wall cavities
- **Inside the Call** now has Smell of smoke, Fire showing, and Recheck
  after knockdown, each with an inside/outside start in the same walkable
  building. The previous interior door scenario remains in Dispatch.
- Shared heat, moisture, charring and condition drive two independent faces.
  Open either facing with the pike; only water that reaches an opening
  cools the cavity. Unresolved active heat ignites. Knockdown alone does
  not clear another sealed pocket.
- Interior drywall, paneling and exterior siding have separate damage
  finishes. Char, torn edges and exposed studs remain after suppression,
  and you can walk around after clearing the call. Studs still block
  movement. This is game logic, not an operational or structural model.
- Desktop Chrome checked the inside scan, pike and cooldown, outside
  fire knockdown with residual char, and the overhaul Thermal reading.
  All 88 tests passed, including walking around the building in one call.
- Stage only; rollback baseline `b485981c99e606ff9814e1c93f1cf517eead93c5`.

## 2026-12-06 UTC: Pike holes at the point of impact
- Cut the north wall facing anywhere within reach in Inside the Call.
  The opening stays exactly where the pike hit, even on cold drywall or
  siding. Windows and fixed trim are not cuttable.
- Cuts are separate per face. An empty pocket does not create fire or cool
  an adjacent cavity. Real heat pockets still progress independently.
  Water must reach the actual opening, not just aim near a heat pocket.
- Chrome: cut an empty opening, cut another over the hot cavity, then
  cooled it with both holes still visible. All 90 automated checks passed.
- Stage only; rollback baseline `0fff7aafd5115b9ee0b4826d1c96af37ce26af3d`.

## 2026-12-06 UTC: Furnished layouts and first-person grips
- Thermal and pike now show forward-facing arms and two gloved grips.
  The handheld Thermal display follows aim as well as the wall reticle.
- Inside the Call adds Furniture Fire, a single-wide trailer, and a Heavy
  Clutter preset. Bookshelves, furniture and refuse have heat and lasting
  damage. Falling shelves physically change exit access, with a distinct
  blocked-routes outcome if the player is still in the rear room.
- House, garage and trailer have distinct exterior roof profiles. This
  pass does not yet join the playable attic/roof to the first-person floor
  plan; see HOME-MODEL-PLAN.md for implementation and acceptance checks.
- Chrome: verified Thermal, pike, furniture suppression, and a trailer
  run with both routes blocked. All 97 automated checks passed.
- Stage only; rollback `61886d33bf3719bc9acdd498e7000dacef4318b5`.

## 2026-12-06 UTC: Aim-aligned interior handline
- First-person room nozzle is drawn along its aim axis, with both gloves,
  the rear coupling and a forward-facing lip. It replaces the sideways
  illustration and stays attached to the stream when aiming or recoiling.
- The stream now has a wider aerated core, droplets, and impact spray.
  The same aim determines wetting; this does not change water damage.
- Desktop Chrome checked a live jet from the nozzle to the burning
  bookshelf, then cooled it by aiming lower. All 99 checks passed.
- Stage only; rollback `c3d9cb26a9b8ef73428ed07e3d9cce00398e5135`.

## 2026-12-06 UTC: House visual polish
- First-person room calls now render projected roof planes and eaves,
  siding, exterior glazing, foundation, front walk, shrubs and distant
  trees. The room side has staggered wood floors, ceiling trim and
  beams, wall paneling, artwork, and door casings.
- The front-walk start uses the same room, furniture, tools and fire
  state after you cross the doorway. Materials are chosen per visible
  face, so wood flooring remains visible from the yard.
- Setup and HUD restyled, and small-screen CSS no longer crops the aiming
  canvas. Verified the inside/outside transition in desktop Chrome.
  All 102 automated checks passed. Touch-device play, full roof gameplay
  in the same scene, and release sign-off are still outstanding.
- Stage only; rollback `44af463166054af523363a43586ba6634898f50a`.

## 2026-12-06 UTC: Pike works beyond the north wall
- The furnished front-walk approach previously showed a pike that only
  recognized the north wall. It now cuts ordinary siding and drywall
  at the aimed point, including interior partitions. Cuts persist on
  the correct face; fixture trim, exterior windows and doors are excluded.
- The HUD says when to move closer or when to click. North-wall cavity
  heat and water access still work as before; cold cuts stay empty.
- Chrome verified a front-siding cut, a walk indoors, and a second cut
  through the partition. All 105 automated checks passed.
- Stage only; rollback `98ce0ff3f0f54fec4572744955ca8765a984fa99`.

## 2026-12-06 UTC: House, pike and hands review pass
- Added world-anchored material grain, windows and shade details, roof
  edging, chimney, interior lamps and a runner. Retuned siding and roof
  layering after the first browser pass. Wall cuts now use a tapered,
  angled tear profile with distinct paint edges, studs, and cavity depth.
- Rebuilt the pike and both grips and synchronized the swing to the actual
  wall impact. The room cue no longer calls the front door blocked when
  the player is already on the front side of the fallen shelf.
- Chrome: exterior approach, exterior and interior pike cuts, Thermal,
  and cooling a hot cavity. All 112 checks passed. See
  HOUSE-REVIEW-CHECKLIST.md for the reviewed scope and remaining gates.
- Stage only; rollback `669edffa63a4707aa1193e3d2c05e4288a4e2c4b`.

## 2026-12-06 UTC: Camera continuity and finished turnout grips
- Outside the house, follow an articulated firefighter in third person;
  the house framing assists while walking and eases off for manual look.
  On crossing the inner door threshold the camera follows the player's
  first-person heading. Leaving restores third person without restarting
  the call. The parked engine stays off the front approach and appears
  only near the side staging area.
- The outdoor lot remains third person except for mounting and climbing
  the ladder; the practiced ground views no longer expose a first-person
  toggle. The roof restores third person.
- Added a shared textured turnout sleeve/glove, authored for the tool
  overlay, with separate Thermal support/handle contacts, pike bindings,
  and a nozzle hand on the moving bail. Ladder climbing can reuse the
  turnout finish by anchoring the gloves to the rung positions.
- Chrome: walk in and back out (third/first/third), check house framing,
  verify first person on the ladder and third on the roof, and use Thermal,
  pike and a stream on the north cavity. All 120 tests passed.
- Stage only; rollback `a38d704b0b346653c00b97aeb5c49db193dd2f43`.

## 2026-12-06 UTC: Yard, furnishings and planted movement
- Added a layered sky and tree line, trees with trunk and canopy shading,
  a curb and driveway, richer lawn and landscaping, and grounded shadows.
  The furnishings now have separate side/front finishes, book spines,
  cushioned seams, debris tones and persistent char.
- Movement has world-space acceleration and braking, planted boot
  support, weight transfer on turns, and slower backpedaling. Exterior
  spray braces the tool and keeps the hose on the nozzle. First-person
  tool sway is separate from the actual aim point.
- Chrome: started and stopped, stepped sideways, entered the home without
  changing the incident, scanned and sprayed the burning shelf. Verified
  the shelf stayed damaged and the tools remained aimed while firing.
  All 125 automated checks passed.
- Stage only; rollback `3804f68006f580d54b39dd33fe6288e4b53de5b0`.

## 2026-12-06 UTC: Direct mouse aim for hose, Thermal and pike
- Mouse position now drives a single reticle and tool ray in room calls.
  Left click scans or swings the selected tool; hold and move to sweep
  water, release to stop. Right-drag and arrows still turn the view.
  Keyboard alternatives remain; 1 equips the hose, T selects/scans with
  Thermal, and 2 equips the pike where available.
- Kept the same on-screen aim through the first/third-person threshold.
  The original door/room-fire call no longer ignores off-center aim.
- Chrome first-person playtest: clicked cold and hot wall spots, opened
  the hot cavity, missed on solid facing, then cooled through the opening.
  Swept a held spray from beside the burning bookshelf onto it and cooled it.
- Stage only; rollback `7812eb4f7fe9959f9f613b7d71fe3569d3ef30ec`.

## 2026-12-06 UTC: Solid house shell, shoulder movement, and fitted gloves
- Rebuilt the roof as continuous surfaces over the L-shaped footprint,
  with closed end walls, fascia and underside. The masonry has sloped
  flashing at the roof contact, and nearer roof faces now mask the
  farther chimney correctly. The higher outdoor camera shows the actual
  roof instead of just the front roofline.
- Movement no longer turns the firefighter back toward the camera when
  a side step ends. Forward/sprint ramp and braking are distinct, wall
  slides no longer always favor the same axis, and the shoulder view
  eases out after clearing a wall without moving through it.
- Replaced first-person tool holds with new illustrated turnout sleeves
  and separate palm/finger layers that wrap the nozzle, pike and thermal
  imager at their own contact points. Aim, pike impact and spray are
  independent of arm animation.
- Stage only; rollback `980cfd3b0df48d402722c227e87e6bbbcedadeaa`.
- Browser review caught a gable that still let the chimney print in
  front of it, and an elevated shot which could show rear wall art over
  the front roof. Corrected both, then rechecked the front and side.
  Also verified third → first → third across the door and completed a
  scan, pike and hose cycle in first person. All 134 checks passed.

## 2026-12-06 UTC: Indoor cursor turning and clean exterior handoff
- Move the mouse toward either side of the indoor view to turn. The
  center stays steady for aiming, and edge turning pauses while using
  the nozzle, Thermal, or pike. Right-drag and arrow turns remain.
- Stay in first person through the outer jamb at the front or rear.
  The shoulder camera pulls out beside the wall if needed, treats open
  exterior doors as solid for camera collision only, and keeps the boots
  in view without moving the player. The outdoor sky and grass seen
  through the door now match the yard.
- Chrome: walked in, turned with the mouse alone, walked forward
  out of the front door, verified full-body third person, and checked
  click-to-scan again. Front/rear doorway checks run across all three
  buildings. All 136 automated checks passed.
- Stage only; rollback `17280809d712dc7a594979f8aa657d9a6f940c17`.

## 2026-12-06 UTC: Level 1 · Whole cottage
- One consistent L-shaped house with a furnished front living area,
  back room, separate utility room, and open front and rear exits.
  Added colored plaster, wainscot and layered trim, fixtures and wall
  art, plus distinguishable table, bed and utility cabinet silhouettes.
- Easy: one visible upholstery fire. Medium: adds hidden partition
  heat. Hard: two furnishing fires and three pockets across the
  front wall, partition and rear wall. Cooling a visible fire alone
  cannot clear a multi-source call. Unsuppressed pockets can ignite;
  walls retain localized char and pike damage on the worked face.
- Browser: fully cleared Easy and Medium. On Hard, checked the stable
  five-objective start, extinguished the rear bookshelf, and used the
  side utility passage. Fixed premature Hard collapse and the brief
  false count from cold furniture. All 144 automated checks passed,
  including Hard clearance, the warning before a collapse, and an
  uninterrupted movement route from front to rear yard.
- This is a playable ground-floor mission. Ladder and roof operations
  remain in the separate Wall & Roof Call, not in this mission.
- Stage only; rollback `30d50c89a38522aa6ecd31324462569ce8ffa896`.

## 2026-12-06 UTC: Level 2 · Up the Ladder
- A standalone roof assignment starts at the ladder with one, two or
  three pockets. First person locks to the climb; third person resumes
  on the roof and on the ground. Scan, pike, descend, and report to
  Command. The suppression crew completes the fictional call. A
  withdrawn assignment is reported as an alternate ground outcome.
- Level 1 stays ground-floor only. Its clear state adds a Continue
  link carrying the selected difficulty. Level 2 also has a direct
  entry, and the old Wall & Roof practice remains distinct.
- Browser playtest caught a stale import left over from the glove
  redesign. Updated the ladder hands to use the same turnout glove
  and sleeve as the room tools and added a full-renderer import test.
- Completed the Level 1 to Level 2 handoff and the Easy ladder route
  in Chrome. Automated full clears passed for all three difficulties,
  along with alternate assignment and camera checks. 149 tests passed.
- Stage only; rollback `99abbf12116c0e75571add62642893b63c22b561`.

## 2026-12-06 UTC: Phone joystick and touch tools
- Both levels have a proportional thumbstick with a dead zone, held
  movement, and independent capture from the aim/tool finger. Up/down
  drives the climb and descent. Releasing or losing contact stops it.
- Room calls: swipe to turn with any tool equipped, tap the spot to aim
  the hose or use Thermal/Pike, and hold the dedicated Spray button for
  water. On Level 2, swipes look and taps work the selected tool; Command
  and ladder actions remain accessible beside the stick. The Level 2 roof
  assignment deliberately has no player hose.
- Portrait keeps aiming clear of the message area; short landscape uses
  a left stick and a right tool dock alongside the camera. Room Start
  waits for the input module, so an early tap doesn't silently do nothing.
  Desktop keyboard and mouse remain available.
- Stage only; rollback `9556cc60eaa1ec7785d9fae6489b0b953afd6a08`.

## 2026-12-06 UTC: Full-screen mobile play
- The live game uses the whole phone browser viewport, not a small
  canvas between side panels. Each canvas sizes its buffer to the
  actual display proportions. The title, navigation, instructions,
  and setup controls leave the screen when play starts.
- Only the compact status strip, joystick, and relevant actions stay
  visible. A Tools button opens the palette and it closes on selection
  or a tap back in the scene. Feedback is a brief single-line notice.
  Fire still accepts aim and tool gestures over the unobstructed scene.
- Near-wall shoulder height now uses actual boom length, reducing the
  view over the roof when the rig tucks in around corners or an exit.
- Both levels cleared in a 774 × 292 browser viewport with touch-style
  controls; cottage portrait was checked at 390 × 750. 153 automated
  checks passed. Physical iPhone retest is still pending.
- Stage only; rollback `16ce91f429891e52f3ea45851827d1384b2d2458`.

## 2026-12-06 UTC: Continuous desktop mouse look
- Desktop Start locks the mouse to the scene. Relative motion turns and
  aims continuously, with the tools aligned to the center reticle.
  Escape releases the mouse for menus; Capture mouse returns to play.
  Held inputs clear on focus loss or release. Touch still uses its
  joystick, swipe, and tap controls without requesting mouse capture.
- Level 2 keeps capture when the ladder changes camera. C checks in
  with Command so it is available with the mouse captured.
- Desktop Chrome verified Start, Escape, recapture, and first-person
  ladder transfer. Stage only; rollback `065dedb5ca1420f8a21b4ba838c0e64475c650e5`.

## 2026-12-06 UTC: First-person turnout gear and grip pass
- Redrew padded gloves and cuffs with curved sleeves, connected wrists,
  and distinct grips for the hose nozzle, thermal camera, and pike.
  Scanner support sits beneath its ledge. The pike's hands stay on the
  shaft from draw-back through contact and recovery. Thumbs now sit
  above and inside each grip, instead of reading as a lower, upside-down bump.
- Ladder art now shares the room tool turnout gear. A supporting hand
  stays on a fixed rung while the free hand reaches to the next rung.
- Browser playtest: scanned a concealed wall pocket, opened it with
  the pike, sprayed through the opening, and cooled it. Visually
  inspected the first-person ladder grip after climbing.
- Stage only; rollback art to `a2baedd275a92d1b597c4a6f0eb9c29672c23a74`
  while retaining the desktop mouse fix.

## 2026-12-06 UTC: Fit the desktop viewport
- Reproduced clipped controls in the 1,220 × 570 desktop browser
  viewport. The start screen now stays within the available height.
  During play, both levels reserve their toolbar first and resize the
  scene to the remaining space without stretching the camera view.
- The mobile playfield and input controls are unchanged. No production
  changes; Stage rollback `db666284fe0f68bc903caba09d1762834fa14183`.

## 2026-12-06 UTC: Recapture from a direct scene click
- A primary mouse click on the scene now retakes pointer lock after
  Escape or loss of focus. That press only resumes aiming; the next
  press operates the equipped tool. Touch gestures are unchanged.
- Removed unlocked edge-driven turning. In a browser frame that refuses
  capture, a notice points to a standalone tab and existing right-drag
  look and tool clicks remain usable.
- Verified desktop Chrome held capture at the canvas edge and that the
  same locked cursor could scan, pike, and spray a cavity. Also checked
  the notice for a browser frame that denies capture. 162 tests passed.
- Stage only; rollback `f425cabe4574076d65424604b9257649c724a046`.

## 2026-12-06 UTC: Two-level presentation and movement pass
- First and third person now share a constructed turnout kit: sculpted
  jacket and trousers, sewn storm flap and cuff, wraparound reflective
  bands, separate breathing harness, and articulated glove contact.
- Rooms use independent rounded upholstery, wood cabinet, bookcase,
  bedding, and table components instead of flat furniture faces.
  Floor finishes meet at the room threshold. Exterior siding, windows,
  gables, roof courses, trim and site landscaping were developed on both
  houses. Existing wall/roof collision and thermal target coordinates
  do not move under these finishes.
- Replaced near-uniform flame tips with layered animated curls, soft
  illumination, convection and small embers, without changing heat.
  Smoothed room strips with integer two-pixel sampling at normal scale.
- Level 2 keeps the next action visible after the cue fades without
  adding another panel. The Level 1 Thermal choice equips the scanner;
  an aim-and-click/tap performs the scan. Desktop action text fades too.
- See [developer review notes](./PLAYTEST-REVIEW.md) for reference art,
  controls, test paths and known device limits. Stage rollback
  `7e51a3e686e89928cad0c0f091e8b2349f841e12`; production stays unchanged.
- Movement pass: weight transfers onto a planted foot, stops brake before
  turning, pivot steps do not drag both boots, and heel/toe roll doesn't
  move the planted contact. Fixed a startup race that could drop the
  first movement key when pointer capture arrived after the keypress.
- Replayed both Easy calls all the way to clear in browser Chrome on the
  final build. Phone-size browser check: 390 × 750 scene fit, joystick
  through the front door, and working tool drawer. All 179 automated
  checks passed, including both levels' Easy/Medium/Hard scenarios and
  the foot-lock/turn tests. Physical-device signoff is not claimed.
