# Spatial Copenhagen — the built city (src/components/fall/spatial/copenhagen.ts)

A real place to fall into, not a postcard: Nyhavn's canal crosses the frame, the famous sunlit north row faces the camera across the water, and the little David lands on the south quay. Every house is built from instanced parts (walls, cornices, window surrounds standing proud of set-back glass, sills, doors with steps, tile roofs with real verges, dormers, chimneys), so roofs and returns change faces as the camera drops and rolls. Composed rather than mapped: both churches are brought into the camera's view.

## Layout (world metres, Y = 0 street, −Z away from the camera)

| Element | Where |
| --- | --- |
| Canal water | x −88…100, z −25…−7, surface y = −1.3; granite quay walls and copings on both edges |
| North row: 12 hero fronts | x −47.2…47.2, fronts at z ≈ −34 (±0.3 jitter), facing +Z; simpler fronts carry on to x = ±100 |
| North quay | z −34…−25: flagstones, bollards with chains, lamps every ~21 m, café parasols (only where \|x\| > 18) |
| South quay (landing / walk) | z −7…6: railings (open at x −5…5), landing steps into the water at x −3.5…3.5, lamps at x ±14, granite seams every 3.5 m |
| South row | fronts at z = 6 facing the canal, for \|x\| ≥ 20 only; corner houses have windows on their end walls facing the square |
| The square | x −20…20, z 6…40, open (a granite grid); closed by a block at z 40…55 |
| City blocks | perimeter blocks z −54…−82 and −88…−118; a last row at −122…−130; hazed with distance |
| Horizon (optional) | low hazy roofs z −140…−250 and a ground slab to z −330, so the first high frames aren't empty. One block of code, safe to delete |
| Footbridge | x = 56 across the canal |
| Memorial anchor | (−93, 0, −16), at the canal's head |

**Corridor** x −18…18, z −30…35: no buildings. What stands inside it is quay furniture only: bollards and chains, railing posts, the four lamps at x ±10/11 (north quay) and ±14 (south quay), ≤ 5.7 m tall; plus the sterns and one stay line each of the two boats nearest the middle (x ≈ ±16–18 at the corridor's edge, ≤ 16 m). No masts stand within \|x\| < 15.

## Return values

```ts
{ name: 'Copenhagen', fall: [100, 12],
  walk: { y: .3, z: -2.5, left: -17, right: 17, stops: [{ x: -14, half: 1.2 }, { x: 14, half: 1.2 }] },
  focus: [40, 66, -96] }
```

The walking line z = −2.5 is solid ground the whole way: the south quay's flagstone band, 4.5 m in from the water's edge, in front of the railing and the lamps. The stops are the two lamps (x = ±14) the walk passes. From the last frame's camera (5, 27, 28) it sits about 41° below the eye. You can push it to z = 0…2 if the actor's landing spot needs room; the quay runs to z = 6.

## Landmarks

- **Vor Frelsers Kirke**, the focus: tower at (40, 0, −96). Brick stages with sandstone quoins to 46.8 m, gold clock faces, belfry openings, corner finials. Then a dark drum and a gold gallery, and the black shaft (12-sided cone, r 3.9 → 0 over 49.4…87 m). Four anticlockwise turns of stair wind round it (y 50.2…83.2), a solid ribbon with a gilt outer fascia, a gilt tube handrail and 64 posts: that's the helix you can read from far off. Gilt globe at 88.2, Christ with banner to ~93 m. Greek-cross brick nave and transept east of it (x 46…86, z −112…−80), red tile roofs, with tall windows and a rose window toward the camera.
- **Frederik's (Marble) Church** at (−48, 0, −112), lower: pale rotunda r 18, a drum ringed by 12 pairs of columns, a copper hemisphere dome (r 15, raised ×1.12, top ~49.5 m) with 12 gilt tube ribs, a lantern with columns, a cupola and a gold spike to ~59 m, and a six-column portico facing the camera (front at z ≈ −87).
- **A copper needle** (Nikolaj) at (−84, 0, −124), ~62 m, hazed: a quieter second point on the skyline.

## The hero row, left to right (x from −47.2)

| # | Width | Floors | Colour | Roof / special |
| --- | --- | --- | --- | --- |
| 1 | 8.6 | 4 | ochre | eaves, 2 dormers + upper dormer, café (navy awning, parasols) |
| 2 | 6.4 | 3 low | oxblood | gable front, coping, loft windows, hoist beam |
| 3 | 9.4 | 4 | blue | copper roof, 3 dormers, café (red awning, parasols) |
| 4 | 7.2 | 5 | yellow | Baroque gable: two tiers, volutes, pediment, gilt finial |
| 5 | 8.2 | 4 | orange | wall dormer rising through the cornice with its own pediment |
| 6 | 6.2 | 3 low | old pink | gable front |
| 7 | 10.2 | 4 | cream | slate roof, café (no parasols: it's behind the actor) |
| 8 | 7.0 | 4 | green | eaves, dormer |
| 9 | 8.0 | 5 | exposed brick | stepped gable with sandstone caps |
| 10 | 6.8 | 3 low | sand | the old low house, tall roof, café |
| 11 | 9.0 | 4 | red | eaves, 2 dormers |
| 12 | 7.4 | 4 | grey-blue | gable front |

The calm cream/slate front (#7) sits directly behind where the actor ends up, which keeps his silhouette readable; the loud colours flank him.

## Palette and materials

Fronts in Nyhavn's ten colours from `../copenhagen.ts`. The south (shade) row is mixed 16 % toward the dusk lavender `#5d6092`, the city blocks 20–36 %, the horizon 60–85 %. Trim is warm paper `#efe6d6`. Tiles vary per house between `#b4493a` and `#7d3330`, with some black-glazed `#3a3040`; copper `#6fa898`, slate `#3a3d5c`. Glass is cool navy `#262a4c` / `#4a5284`. The few lights are warm paper tones: about 10 % of windows, the cafés, fanlights and 18 quay lamps, all `light` surface, no neon. Stone for quays and plinths; iron for lamps, rails, anchors and rigging; `flat` for wood, sails and flags; `water` for the canal and the painterly reflection strokes laid on it (3 per hero front).

## Counts (measured with a mock kit)

- Parts: **5,663** (box 3,063 · panel 1,285 · cylinder 829 · gable 434 · cone 52), about 84k triangles once instanced.
- Window panels: **966** of the ≤ 1,500 budget (plus 53 window-band strips on courtyard sides). Hero fronts get the full surround (lintel, reveals, sill, glazing bars); mid fronts get lintel and sill; far blocks get the glass only.
- Bespoke geometry: **5,964 triangles**, 18 meshes: stair top, underside and gilt fascia; handrail tube; globe; dome; 12 ribs. Built with `kit.material`, front-side winding checked.
- 43 townhouses, 16 boats (two-masters, sloops, two low tour boats), 25 bicycles.

`copenhagenStats` is exported and filled on every build, for the inspector.

## Verification and gaps

- `tsc --noEmit`: copenhagen.ts is clean. The only errors in the tree at the time were in kit.ts, which main is editing (ES5 target versus iterating a Map).
- Previews were software-rasterised from the mock kit (flat key light, fog 85–330 like kit.ts) at camera (5, h+15, 28) for h = 100, 50 and 12, plus the spire and the quay. That's a composition check, not the real shader.
- Not checked: the real renderer, the roll, phone framing, and how the actor sits against row #7 in motion.
- At h = 100 with a ~45° lens, the bottom of the frame only reaches z ≈ −68, so the first frames show the blocks, the churches and the horizon band, not Nyhavn. If the opening should show the canal, raise the camera's pitch or start lower.
- Far blocks are deliberately plain (body, roof, cornice, a chimney, glass on the camera-facing fronts). They're the place to add dormers if the high frames feel boxy.
