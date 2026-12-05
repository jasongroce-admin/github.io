# Skyward Vector: Verdant (Stage flight test)

One complete playable sector, Verdant Approach. The original six-sector Arcade
edition remains at /games/skyward-vector/ with its original saves. Verdant uses
a separate browser save. The core sector timing, inputs, combat and scoring
match Arcade; the test flight ends when its fortress falls instead of loading
the next sector.

The new original renderer uses a painted scrolling terrain reach with feathered joins, layered pines,
blue-green water, original illustrated painted-metal sprites, and long directional
shadows. A procedural fallback keeps the game playable if local artwork fails.
The assets are local and require no network. Scroll and banking are fractional;
weapon aiming and hitboxes are unchanged. Supports desktop keyboard and
mouse, plus a mobile thumbstick with separate Fire/Bomb controls. Change the
stick side in the start or pause menu; the choice saves on that device. Use an HTTP(S) server to preview. Run tests from the
games directory: node --test skyward-vector/tests/*.test.mjs skyward-vector-verdant/tests/*.test.mjs
