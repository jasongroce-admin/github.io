# Fire: reusable house and damage design

December 6, 2026 UTC. This is a fictional game design, not a substitute
for qualified firefighter instruction or a model of building failure.

| Layer | Owns | Does not own |
| --- | --- | --- |
| House geometry | Named faces, collision, climb anchors, dimensions, walkable roof | Which spots are active |
| Hot-spot sockets | Face identifier, local coordinates, footprint, concealment, neighboring heat | Paint and difficulty |
| Incident profile | Active socket IDs, baseline heat and rate, objective list | House proportions or ladder location |
| Skin | Palette, siding/shingles, trim, decals, cosmetic props | Hit tests, heat, and timing |
| Surface state | Sealed, warmed, burning, opening, exposed, cooling, resolved | Recolored asset copies |
| Feedback | Smoke or flame breakout, local debris, thermal reading, sound, tool and movement cues | Hidden gameplay damage |

The current shared model supplies five sockets: two in the front wall and
three on the east roof. Easy uses two, Medium uses three and Hard uses
all five. A skin variant uses the same geometry and sockets. UV-like face
coordinates allow a socket to regenerate at a matching position if a
future house changes width, pitch, or length. Changing geometry still
requires checking reach, collision, ladder access and alternate routes.

## Next model passes

1. Add a two-room variant composed of the same wall and roof surfaces.
   Author matching interior faces and one or more safe game navigation
   routes that don't depend on a particular paint/material skin. Add
   two extra sockets, one in an interior partition and one in a ceiling.
2. Separate cosmetic siding/shingles from supporting pieces. Add
   explicit damage states for separable sections, then one capped
   authored debris event that changes an actual route. Keep collision
   changes synchronized with geometry; avoid a random collapse that
   can make a generated call impossible to complete.
3. Keep each scenario deterministic for QA. For each variant, verify
   no tools can cool a sealed socket, blocked shots don't pass through
   other faces, interrupted pike swings don't apply from out of reach,
   every enabled socket remains reachable after openings, and a skin
   swap preserves all outcomes. Then test ladder and camera transitions
   on a physical phone and get qualified instructor review before
   considering training use.
