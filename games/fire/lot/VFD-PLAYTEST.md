# Fire: first VFD review

December 11, 2026. GitHub Stage development only. The eventual release target is jasongroce.com/games/fire/. Keep the original VFD Defender and the published private playtest separate. This build is a simulator prototype, not department training material or a certification tool.

## First playable scope

Finish a single furnished-house call end to end before expanding the campaign. Use the same layout and starting conditions so a VFD reviewer can repeat a run. Prioritize stable desktop controls, a clear point of aim, readable scene and water feedback, then touch. Use the ladder call to check camera transitions and visible hand contact separately.

The visual direction is a grounded small-town exterior and believable materials, not photorealism at the expense of visibility. Keep close-up grips, surfaces, and tool contact legible. Next visual comparison: a single room with coherent lighting, contact shadows, and localized wet or burned surfaces, before adding particles or larger environments.

## Before calling it training

Have the VFD training lead review the objectives, cues, assumptions, local procedures and debrief. Separate feedback on interface use from feedback on firefighter decisions. Start with a repeatable action log and an instructor discussion, not a score that implies proficiency. Do not treat modeled timing, fire development, visibility or crew outcomes as real-world predictions.

## First Stage changes

Room HUD distinguishes low, empty and refilling water without altering the simulation. The first-person ladder sleeve now follows a compact elbow-driven rig instead of a line stretched from the bottom of the view. Tests cover sustained spray, depletion, refill and resumed spray; sleeve geometry and planted rung contact. Chrome reproduced a separate Stage spray lockup: the third-person water renderer omitted a direction vector used by spray droplets. Both camera views now provide that direction. This does not establish the cause of every earlier private-playtest freeze. The later private version contains additional control and recovery changes not present in this Stage baseline; compare and port them selectively before considering GitHub production.

## Level 2 ladder follow-up

After scripted Command assignment, walking toward the center of the ladder from the approach side grabs it automatically; crossing sideways or passing outside the rails does not. Enter the ladder opening on the roof to descend; continuing the same approach input continues downward rather than stepping back onto the roof. Release the approach input to return to normal W/up and S/down control. E and the on-screen ladder controls still work. First-person glove contact stays on the rung as the other hand moves, with a shorter wrist-to-shoulder shape.

## Ladder no-hold and fire effects

Level 2 now handles its scripted check-in at the ladder. A single walk into the approach starts the complete climb; walking back into the roof approach handles descent without held keys. Releasing movement or leaving the exit area re-arms grab so the firefighter cannot repeatedly bounce between floors. The wider shop practice call keeps manual movement. Level 1 flames are masked to visible fuel/wall strips so flame bases do not paint over an intervening doorway. Porch ignition moved from the front door to the wood planter beside it. The couch and exterior surfaces retain scorch after cooling. Fuller water core and spray impact change presentation only; aim and suppression are unchanged.

## Uncaptured first-person look

The room call supports two-axis right-drag when the mouse is not captured. Desktop Drag look also makes ordinary touchpad drags turn the camera until Return to tools is selected. This does not fire tools or change the center aim while dragging. A denied capture switches to drag controls instead of retrying on every use. Start the room with `?look=drag` to skip the capture attempt.

Pike selection in the room call: either the Pike button or key 2 exits Drag look and equips the pike without moving the camera. Then aim at a reachable wall and click or tap to swing. The roof call retains its existing Pike button and shortcut.

## Hold-Q radial tools restored

Hold Q in the room calls or on the structure/roof lot, move toward a wedge, and release Q to equip. With pointer capture active, mouse deltas move a virtual selector rather than the camera. The center is a cancel zone; Escape cancels. A toolbar Tool wheel button gives an uncaptured or touch fallback with click/tap selection. The menu does not spray or swing merely by selecting a tool. Roof restrictions remain in place.

The pike wheel now commits and closes as soon as a valid wedge is clicked, even with Q still held. Key 2 is also an immediate selection while the wheel is visible. The next scene click goes to the equipped pike instead of requiring recapture; Space swings without reverting to the hose. On the roof, a reachable miss animates and reports that no pocket opened rather than appearing unresponsive.

## House framing after ladder travel

When the firefighter steps onto the roof or back onto the ground, the third-person camera turns toward the nearby house surface and widens the view. It does not reveal concealed hot spots or steer the firefighter. Movement, manual camera input, tool use and the tool wheel interrupt the turn. Look toward → House (or F while House is the last focus) reframes in place. Level 2 keeps its separate ground-crew suppression step.

## Desktop controls and gear wheel

Fire follows the GTA V on-foot pattern of movement separate from camera look and a hold-to-select radial menu. WASD moves relative to the camera; Shift increases pace. The mouse looks while captured, and right mouse gives finer aim without snapping the view. Hold Tab while playing, move toward a wedge, and release to select without turning or using the current tool. Q and the on-screen button still work. Shift+Tab and Tab outside gameplay retain ordinary focus navigation. Both the house and ladder use 1 Thermal, 2 Pike, 3 Nozzle where permitted; left mouse uses the selected tool. The same wheel offers first-aid and extinguisher gear: pack at engine staging and check packed status from the field. No self-treatment or new medical simulation is implied. Touch controls and the game’s automatic camera/ladder rules remain.

## Ground nozzle and roof hits

The third-person nozzle camera can now tilt above the eaves even if the boots move out of frame. A jet aimed at roof geometry arcs over the near edge from the normal ladder landing, with per-drop collisions still able to block water. The hose remains ground-only on the ladder call. Water can cool an opened pocket but does not cool concealed material behind sealed shingles. The Level 2 HUD exposes the ground nozzle and explains the sealed-roof hit; the Command handoff is still available.

## Trainee playthrough and field notebook

Chrome playthroughs exercised the easy cottage and the ladder call with the Command route and the ground-nozzle route. The cottage now starts on the centerline of the open front door. Holding the approach input through an automatic ladder trip no longer walks the firefighter off the landing; release and press again for normal movement. On Level 2 only, after all pockets are open, a healthy firefighter who returns to the ground with an active fire gets the ground nozzle and the camera faces the visible opening. No water is fired automatically and hidden pockets are not exposed by the camera.

Open Field notes or press N to pause and read the weathered paper briefing. Checklists are based on the scenario and difficulty, and completion reflects game events, including an actual thermal reading (opening a pocket alone is not counted as a scan). This is guidance for the simulator only, subject to instructor review before any department use.

## Pike click acknowledgement

Selecting Pike exits the lot's ordinary drag-look mode. Left mouse begins a swing immediately in both the house and ladder calls, including a visible miss. A miss has no cut queued; valid damage still requires range, a valid surface, and a clear impact. A touch swipe still looks around rather than swinging.
