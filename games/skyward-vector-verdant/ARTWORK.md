# Verdant artwork and reference

XYZ STUDIO's public [Groundwork Simulator screenshots](https://groundworksimulator.com/#screenshots)
informed the visual direction only: layered conifer boughs, grass shifting into
exposed soil and rock, matte paint on rounded beveled machinery, and a shared
upper-left light source. XYZ describes shadow optimization in
[update 0.1.3.3](https://store.steampowered.com/news/app/5306540/view/710039868320776393)
and FSR upscaling in
[update 0.1.3.5](https://store.steampowered.com/news/app/5306540/view/669507836901851958).
The development pipeline and engine are not assumed. No Groundwork art,
models, code, gameplay mechanics or branded assets ship with this game.

The new local assets are original generated illustrations, packaged as WebP:
a terrain painting (1024 × 1536) and a transparent flight atlas (1254 × 1254).
The game physically scrolls the terrain; the end of one painted river reach
aligns and feathers into the next. The aircraft, defenses, fortress, cast
shadows, aim marker and VFX are composited separately in the browser.

## Wide valley, 2026-12-11

`assets/river-valley-wide.webp` is an original 1536 × 1024 terrain illustration
generated with OpenAI ImageGen using the previous Verdant painting as a style
reference. The brief was one continuous asymmetric overhead landscape: trail
and pine groves left, open meadow and stone bluffs right, a single river,
living green grass and long afternoon shadows. No repeated side strips,
mirroring, UI, aircraft or characters. At runtime the rendered world preserves
the source aspect ratio and blends only the scrolling join and outer boundary.

## Copper Canyon and Frostline Pass, 2026-12-11

Original ImageGen panoramas: `assets/copper-canyon.webp` (copper sandstone
with afternoon shadows and narrow water) and `assets/frostline-pass.webp`
(snowy alpine terrain with a blue stream, spruce and exposed rock). Both
were generated as one wide top-down landscape from a Verdant style reference,
with no aircraft, weapons, characters, text or overlays. New enemy silhouettes,
convoy armor and boss panels are original Canvas-rendered sprites.
