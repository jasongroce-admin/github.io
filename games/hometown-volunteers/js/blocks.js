// What homes are like block by block in Kennard, from public sale listings read in December 2026: when they were built, how
// many levels, what covers the walls, whether there is a front porch, and what the rooms are finished in. Outlines and roofs
// still come from the laser scan. Rooms in the game are made up in the style of the block, never a copy of one home.
const ERA = {
  // 1900 to 1923, a level and a half, vinyl over the old wood, deep covered front porch, original woodwork, gas log fireplace
  craft: { porch: .94, wide: .85, base: .55, brick: 0, half: 1, chimney: 1, shut: .15, colors: [0xf3f1ea, 0xe9e2cf, 0xe8dcae, 0xcfd4d3, 0xb9c4b4, 0xaebdca, 0xd7c6a8], walls: ['#d8cdb2', '#cdbf9e', '#c3c6b0', '#d9cfc0'], wood: '#7c4f2c', trim: 'oak', floor: ['#9a6636', '#4a2c14'], cabinets: ['oak'], hearth: 'fireplace' },
  // 1930s to 1950s cottage: one level, front porch, pellet stove or baseboard heat
  cottage: { porch: .85, wide: .5, base: .45, brick: .04, chimney: .5, shut: .4, colors: [0xf5f3ee, 0xe9e2cf, 0xcfd4d3, 0xc9b79c, 0xb9c4b4, 0xa9b0b3], walls: ['#cfc4a8', '#b9c4bb', '#d3c9b8', '#c9d0cf'], wood: '#a87a48', trim: 'white', cabinets: ['white', 'oak'], hearth: 'pellet' },
  // 1970s ranch: one long level, vinyl with stone or brick, small stoop, paneling and a galley kitchen
  ranch: { porch: .35, wide: 0, base: .32, brick: .3, chimney: .1, shut: .7, colors: [0xe9e2cf, 0xd7c6a8, 0xcfd4d3, 0xf5f3ee, 0xc9b79c], walls: ['#d6cbb0', '#cfc8b4'], wood: '#8b5d35', trim: 'oak', floor: ['#a87442', '#573517'], cabinets: ['oak'], panel: ['#8a5c34', '#3f2511'] },
  // 2009 and later: vinyl, open rooms, gray plank floors, white cabinets and granite
  modern: { porch: .5, wide: 0, base: .2, brick: 0, chimney: 0, shut: .45, colors: [0xe6e7e6, 0xa9b0b3, 0x8b98a3, 0xd9d3c6, 0xf5f3ee], walls: ['#d5d6d4', '#c9cccd', '#dcd8d0'], wood: '#6b5a4a', trim: 'white', floor: ['#a59a8c', '#5d554b'], cabinets: ['white'], granite: 1 }
};
// Blocks with a listing to go by. Streets with none get the cottage, the plainest of the four.
const RULES = [[/Lake|Brandon/, () => 'modern'], [/^S Main/, z => z < 420 ? 'craft' : 'cottage'], [/^N Main/, z => z > -170 ? 'craft' : z > -420 ? 'cottage' : 'ranch'], [/^N Vine/, z => z < -120 ? 'ranch' : 'craft'], [/^S Vine/, z => z < 200 ? 'craft' : 'cottage'], [/Broad|Plum|Martindale/, () => 'craft'], [/County|State Road|Dewey|Rosewood|Sampson/, () => 'ranch']];
export const eraAt = (name = '', z = 0) => RULES.find(([k]) => k.test(name))?.[1](z) || 'cottage';
export const blockStyle = (name, z) => ERA[eraAt(name, z)];
export const styleOf = B => blockStyle(B?.road?.r?.name, B?.c?.[1]);
