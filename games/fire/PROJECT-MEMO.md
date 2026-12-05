# Fire

**Development kickoff: December 5, 2026.** Standalone browser game, generic
title and setting, with no municipal affiliation, names, donation screens,
links, or shared saves. Project code lives in [personal GitHub Stage](https://github.com/jasongroce-admin/github.io/tree/stage/games/fire).
The future release target is the personal site's `/games/fire/` path,
not either existing VFD Defender release. Do not deploy production until approved.
Open `games/fire/index.html` through a static server, for example run
`python -m http.server 8000` in the repository root, then browse to
`http://localhost:8000/games/fire/`. No server code, secrets, or account keys.

## Current playable slice

Three calls: Porch Fire, Fire at the Workshop, and Wind Through the Orchard.
Select any call from the menu. A skippable first-person cab arrival experiments
with perspective; firefighting remains side-on in this build. Follow-up
decision: test whether a brief cab view improves play before attempting
first-person gameplay.

Keep the original idea: a flexible hose with visible anchors, truck and
on-foot movement, targeted spray, contact rescue, and support water. The new
simulation is independent: arcing water travels to a visible landing reticle,
jet goes farther, fan covers a broader area and soaks it faster, and wind
carries the spray. Water cools and wets surfaces, nearby heat can relight
uncooled surfaces, and wet exposure may stop spreading before ignition.
A timed supply truck refills the engine when it is on the right side.
The on-foot hose is visibly slack with a finite tether. Crew and civilians
share the same rendered height; the cottage is larger than the trucks.
New UI and unbranded, original graphic assets derived from the previous art
study. No Classic VFD code or town-facing game files were changed.

## Twenty-call campaign

| # | Call | New decision |
|---|---|---|
| 01 | Porch Fire | Learn reach, rescue and durable cooling. Playable prototype. |
| 02 | Fire at the Workshop | Stop a second exposure before it lights. Playable prototype. |
| 03 | Wind Through the Orchard | Adjust for wind, spray coverage and an escort. Playable prototype. |
| 04 | A Dry Tank | Decide when to retreat and refill. |
| 05 | Two Houses | Shield the downwind house before suppressing the original fire. |
| 06 | Roadside Rescue | Protect an accessible route before an escort. |
| 07 | Row of Garages | Choose a safe position as heat passes from bay to bay. |
| 08 | Rain and Smoke | Identify the remaining hotspots in low visibility. |
| 09 | Night at the Market | Use lights to read the terrain without obscuring the water. |
| 10 | The Community Hall | Pick an exterior route for multiple rescues. |
| 11 | Ridge Road | Account for grade and reduced pump reach. |
| 12 | Broken Supply | Reposition before the extended water supply window. |
| 13 | Water Relay | Coordinate two support arrivals and stagger their fills. |
| 14 | Warehouse Roof | Read smoke and prioritize a large, uneven heat front. |
| 15 | Shifting Wind | Reassess downwind exposure when the wind turns. |
| 16 | Split Crew | Choose whether to maintain the nozzle or escort a resident. |
| 17 | Embers Across the Road | Spot small new ignitions and protect critical exposures. |
| 18 | Cut-Off Route | Reposition the engine while preserving a viable hose path. |
| 19 | Three Calls at Once | Triage simultaneous risks under constrained water. |
| 20 | The Long Night | Combine rescue, changing wind and support logistics in a final call. |

Levels 4–20 are design targets, not implemented. Develop 4–6 next once the
hose and tank tradeoff works for a human on mouse and touch. Before a release:
side-by-side feel test with the original, play each route on desktop and a
physical phone, test ordinary rather than exact aim, ensure no unwinnable supply
states, and verify quality of the transition from cab to scene. This is a
fictional game, not firefighting instruction.

## Checks and rollback

Run `npm test` from this directory. Tests cover trajectory, reach, tether,
mounting, wetting, refill and a whole coarse-aim clear of each prototype call.
There is no persistent state or use of the production game files.
Roll back only this project directory or revert the scoped introducing commit.
Do not merge unrelated Stage work or alter either VFD Defender copy.

## Camera lab
See [CAMERA-PLAN.md](CAMERA-PLAN.md) for the third-person-first direction,
first-person precision spray, and the retained side view. Switch in the
same mission with the view buttons or V. The original three-call approach
and all 20 campaign targets remain. Keep the NAS optional for private
asset storage and backups, not as a dependency of the browser game.
