# Fire: the complete building model

## Playable now
- L-shaped home, long garage and single-wide trailer footprints, interior
  partitions and doors, and distinct exterior roof profiles. The current
  room renderer's roof is visual; the playable ladder/roof work is still
  in the separate Wall & Roof call.
- The shared north wall already supports two facing materials, heat and
  ignition, independent holes at the pike impact, and permanent char.
- Furniture Fire adds a shelf, sofa, bags, and optional stacked boxes and
  a second shelf. Contents have physical footprints, ignition, nearby
  heat transfer, cooling, and retained damage. Shelves cross a doorway's
  approach when they fall. The route indicator and actual collision change
  together, and the two routes can fail independently.
- First-person Thermal and pike use forward-facing gloved grips. The
  scanner lifts toward mouse aim and its own display reflects warmth.

## Build sequence
1. One building description should own coordinates and stable IDs for wall
   spans, framing, doors/windows, room volumes, floor, ceiling and individual
   roof planes. Interior and exterior cameras should query the same model
   instead of duplicating cutout state between the two scenes.
2. Extend the north-wall cavity to all compatible wall panels. Use the same
   cavity state for a ceiling/attic bay, with separate interior drywall and
   roof-deck access. Keep roof hazards and depictions separate from real
   tactics; don't infer structural safety from the game meters.
3. Expand contents as placement presets, not copies of the house. A normal
   living room should teach the basic route; the clutter preset introduces
   less turning space, multiple accumulations of fuel and realistic-looking
   obstructions without caricaturing residents. Keep the trailer shorter in
   cross-section, and give its front/rear routes different failure profiles.
4. Add a reusable route check, smoke/visibility milestones, and distinct
   warnings before exit loss. Record whether fire was cooled, whether the
   player escaped, and whether either path was lost without freezing the
   inspectable post-fire scene after success.
5. Finish one house scenario before scaling level count. Acceptance:
   preview from both cameras; open the wrong and correct wall bays; find
   residual heat after knockdown; watch a fuel item ignite; cool one shelf
   to preserve a route; see the same burned shell after returning outside.
   Verify desktop and touch controls, and seek instructor review before
   presenting any exercise as professional training.
