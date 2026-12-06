# Fire training lane: hidden heat and wall failure
December 6, 2026 UTC. Optional prototype, separate from the playable Porch Fire call.
Open `games/fire/lot/tools/` with the same web server as Level 1.

## Playable now
- The thermal camera compares simulated **surface** contrast across a warm,
  cool and concealed-pocket bay. It does not see through a wall. The game
  logs a survey of the practice panel before enabling the next action.
- The pike pole opens only the designated practice panel. The nozzle cools
  the revealed pocket over time; spraying a closed panel does not cool it.
- A separate damaged bay visibly fails into debris only after the player
  moves to the observation marker and starts the controlled demonstration.
  The debris area stays marked out of bounds.

These are game abstractions: the scripted demonstration is not a structural
model, the detector does not produce real temperatures, and the pike
interaction is not field guidance. No claims of instructional validation.

## Before expanding to an interior call
1. Make heat persistent on clearly defined surfaces and in rooms. Keep heat,
   smoke visibility, and player danger separate rather than one fire meter.
2. Give thermal views limits: surface readings only, line of sight, visual
   false positives, and a readable normal-view comparison.
3. Add clearly identified simulated panels with intact, damaged, exposed,
   failed and blocked conditions. Distinguish opening a practice panel from
   structural collapse. Debris should affect route availability, not merely
   disappear. Record what a player saw and which simulated decisions they made.
4. Have a qualified fire-training instructor review the objectives and
   feedback before using it as training. Keep the game reference values and
   fictional actions distinct from operational thresholds or procedures.

Run `node --test games/fire/lot/tools/drill.test.js`. To roll back the drill,
revert the drill commit and its header link only. Prior playable Level 1
checkpoint: `d5484c10e45177ea9e686b2261985a4c1c033405`.
