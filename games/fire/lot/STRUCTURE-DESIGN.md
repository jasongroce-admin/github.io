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

## First room layouts now playable on Stage

**Inside the Call** uses editable outline segments and divider lengths,
plus door and fire anchors. The first two layouts are an L-shaped home
and a long garage/shop. The same state machine handles closed doors,
game-only thermal tags, a scripted backdraft-stop branch and NPC
acknowledgment. A single geometry query gates movement and visibility
so a prop's paint is not its collision mask. The engine never drives;
pickup and hose supply are separate from building geometry.

The room preview and roof preview are separate entry points today.
The next integration step is a single building specification with
exterior face/ladder anchors and interior polygon/door anchors. Register
walls by segment and room ID so room size and wall length can vary
without copying behavior. Start by matching one home across both
views; then author a garage with its own roof and ladder positions.
Use an instructor to vet the learning goals before presenting a
simulated hazard or tool sequence as training.

### Two-faced north wall prototype (Inside the Call)

A host wall supplies a span and row; reusable slots are expressed as fractions
of its length. The L-shaped home and long garage instantiate the same two
slots at different spans. Keep future slot locations clear of trim, windows
and doors. The dispatcher selects active slots and starting conditions without
changing geometry. One cavity owns heat, ignition, absorbed water and stud
condition. Interior and exterior facing own independent opening, charring
and finish condition. Both sides share heat; a hole on one face does not
create a hole on the other. Water must hit an open face. Structural framing
remains a blocking wall in this prototype, even when facing burns through.
Cooled damage remains inspectable in the running call. Future models can
reuse the cavity state on other faces and meshes; the existing Wall & Roof
scene still uses its original art, collision and incident implementation.

Facing cuts are local openings at the pike's contact coordinates. A cut
can be independent of an incident slot (empty) or linked to the cavity
struck there. Finished wall faces retain their own cutout list; pike
openings neither recenter on an objective nor duplicate on the far side.
