# London at night, the spatial set (`src/components/fall/spatial/london.ts`)

`buildLondon(kit: CityKit): CitySpec` builds London as a real, code-authored 3D night set. The Thames is world geometry: a water surface 4.8 m below the street, inside granite river walls. The composition is a production designer's, not a map's:

- **Left:** the Palace of Westminster's river front, with the Elizabeth Tower at the foot of Westminster Bridge.
- **Centre:** the river turning away downriver, ending on St Paul's dome.
- **Right:** County Hall and the South Bank, kept low for Goliath.
- **Foreground:** the camera's own embankment, with an iron parapet, dolphin lamps and benches. The little David walks it.

It replaces the London plate for this chapter. `oldworld.ts`, `city.ts` and `atlas.ts` were read for semantics only and not edited.

```ts
{ name: 'London', fall: [105, 16],
  walk: { y: .3, z: -55, left: -50, right: 36, stops: [{ x: -10, half: 1 }, { x: 24, half: 1 }] },
  focus: [-44, 57.8, -111.3] }   // the Elizabeth Tower's south dial
```

`london.ts` exports `buildLondon`, `londonStats` (counts filled per build), and `NEAR_BANK` / `FAR_BANK` (the bank polylines, for tests).

## The plan (world metres, Y = 0 the street and embankment, the lens behind at +Z looking toward −Z)

| | where |
|---|---|
| River surface | y = −4.8. Walls from −7.2 to 0, with a coping, a granite course and a green tide band at the waterline |
| Near reach (runs along X under the lens) | near wall z = −57.5 for x −140…24. Far wall (the Palace terrace) z = −108.5 |
| The bend / middle reach (recedes down the centre) | right bank x ≈ 38…46 for z −64…−126; left bank x ≈ −20…−8 for z −111…−145 |
| Far reach (turns right, toward +X) | z ≈ −137…−163, mostly hidden behind County Hall; it's why the vista closes on land |
| **Walk** | z = −55 on the promenade, **2.5 m in from the wall at every x** (checked: 0 samples in water). It's paving from x −50 to 36 |
| Promenade · embankment road · forecourt | z −57.4…−44 · −44…−30 (kerbs, centre dashes, a zebra at x −48…−41) · the corridor, paving only |
| Westminster Bridge | x −36…−22, z −57.5…−108.5, deck at y 0. Its approach road runs toward the lens at x −36…−22 |
| Corridor x ±18, z −30…35 | **0 parts above 0.2 m** (checked against every part's rotated AABB) |
| Whole set | x −140…140, z −195…70 (the ground slab). Built parts lie within z −184…62, max y 91.8 (ET's cross) |

## Landmarks

- **Elizabeth Tower** at (−44, 0, −118), 12 m square, to ~92 m.
  - **Shaft:** corner buttresses, four panel fins and seven string courses per face over a dark field, with lancet slits.
  - **Clock stage (51.5–64 m):** on all four faces, a gilt square surround, a gilt band above and below, and a gablet over each dial.
  - **Dials (r 3.55 m, centre y 57.8):** opal glass, cast-iron tracery, Roman numerals and hands at 10:08. They're drawn once into a 256² CanvasTexture inside `buildLondon`, never at module load, and placed as one merged mesh of four circles. Its small ShaderMaterial shares the kit's live `uFog` / `uFogNear` / `uFogFar` uniform objects by reference, taken from `kit.material('light', …)` rather than cloned. It also applies the kit's air alpha and colour-space conversion. Its texture is disposed with the material.
  - **Fallback:** without `document` (node tests), the dials fall back to kit cylinders.
  - **Belfry and roof:** an open three-bay belfry arcade with corner pinnacles, then the cast-iron roof (a bespoke frustum) with four gilt-gabled lucarnes. Above that, the lit Ayrton light, the spire pyramid and a gilt finial and cross.
- **Palace of Westminster**
  - **River front:** x −126…−51.5 at z = −112, 19.5 m high. The bays are Perpendicular Gothic: buttresses that rise into pinnacles, mullions, transoms and a crenellated parapet, with about 6% of its windows lit. There are three projecting pavilions under steep lead pyramids, a long lead roof with iron cresting and chimneys, and the terrace with its low wall.
  - **Central Tower** (−86, −134): an octagonal lantern, then a spire to ~60 m.
  - **Victoria Tower** (−114, −134): 60 m, corner turrets, a flagpole. Deliberately heavier and shorter than the Elizabeth Tower, so the left landmark reads as one.
- **Westminster Bridge**
  - **Body:** one extrusion of its elevation with five real elliptical arch holes, so you see water through the arches, in muted bridge green.
  - **Arch ribs:** gilded-green ribs stand proud of both faces.
  - **Piers:** granite, with diamond cutwaters and caps.
  - **Parapet:** green fascia and a cast-iron parapet with balusters every 0.55 m.
  - **Lamps:** three-lantern standards over every pier.
  - **Traffic:** a red bus (lit decks, its back to the lens) and a black cab with its sign lit.
- **St Paul's** on a 4 m Ludgate Hill plinth, dome centred at (24, 4, −174.5), closing the view downriver. Its top is ~72 m, scaled ×1.15 in forced perspective.
  - **Drum and lantern:** the drum, stone gallery, attic and lantern are lathes. The drum is ringed by 28 peristyle columns.
  - **Dome:** the lead dome is a lathe too, with 16 ribs that follow its curve.
  - **Body:** pilastered screen walls and the south portico, with a pediment, facing the lens. Two west towers with colonnaded drums and gilt finials.
- **Supporting:**
  - **Norman Shaw building:** banded brick and stone, four turrets.
  - **Whitehall Court:** Portland stone, a mansard with dormers, four slate spirelets, kept below the clock.
  - **Somerset House:** low, with a small dome.
  - **Two Wren spires.**
  - **Far bridge:** a pale Waterloo-type bridge, with five arches as one extrusion, lamps and a bus, across the middle reach at z −131…−118. It layers the central vista.
- **South Bank (right)**
  - **County Hall:** x 50…100, z −127…−71, Portland stone with slate mansards and dormers. The recessed crescent is fronted by a nine-column colonnade, with a copper cupola. Detail is on its −X (river) and +Z faces.
  - **Jubilee Gardens:** lawn and two rows of trees.
  - **Near blocks:** stone, and brick with stone bands, either side of the lens street (x ≤ −40 and x ≥ 22). Their inner faces and mansard roofs (dormers, chimney pots) pass the lens late in the fall.
- **River life**
  - A lit cruiser at Westminster Pier, with its pontoon, gangway and lit kiosk.
  - A lit working boat heading upstream mid-reach at (2…16, −80).
  - A dark lighter under the near wall.
- **Reflections:** long warm streaks lie on the water, stretched toward the lens. They're under the far-bank lamps, the bridge lamps (lens side), the far bridge, the boats, and the Elizabeth Tower's gold. Near-bank lamps get none, since their reflections would sit behind the wall from the lens.

## Palette and light

Blue-grey Portland (`#8d909e`, `#a6a9b5`), slate and lead, oxidised copper, and Westminster's muted green iron (`#35594f`). The floodlit Palace and Elizabeth Tower are a restrained honey-grey (`#a29a89`). Warm light is only for:
- 52 lit windows across the whole set
- 69 lamps
- the dials, the gilt and the Ayrton light
- the bus, the boats and the kiosk

No neon, no RGB.

## Counts (mock kit, deterministic)

| | |
|---|---|
| Kit parts | **2,734**: box 1,506, cylinder 431, panel 545, cone 142, gable 110 |
| By surface | stone 1,005 · metal 695 · glass 305 · light 220 · roof 163 · flat 127 · brick 119 · plaster 100 |
| Bespoke meshes | **10**, 6,060 triangles |
| Real kit | 2,734 instances in **35 draws** (25 instanced batches + 10 bespoke) |

The 10 bespoke meshes are: water, ground, the two bridge bodies, the bridge ribs, the drum lathe, the dome lathe, the lantern lathe, the dark iron roofs and the lead spires. With a document present, the dial mesh makes 11.

## What was checked (offline: `node` + TypeScript transpile, no browser)

- `tsc --noEmit` is clean.
- No non-finite transforms.
- **Corridor:** clear above 0.2 m.
- **Walk line:**
  - all on land, with a minimum of 2.5 m to the river wall
  - no part above 0.5 m stands on the line itself
  - the benches sit behind it at z ≈ −56.3, facing the river
- **Ground panels:** none float over the water except the bridge deck's paving.
- **The river:** no solid stands in it except the bridges, the pier and the boats.
- **St Paul's dome:** the lathe faces point outward.

I made rough flat-shaded z-buffer renders (a scratch painter, **not** the real renderer) from roughly (−8, h, 26) toward −Z, pitched slightly down:
- At y 104 the bend reads like a map.
- At y 40–55 the Elizabeth Tower is full-height at left and the bridge runs from the lower left to its foot. Both bridges and the boats are on the water, St Paul's ends the vista, and County Hall is at the right.
- At y 16–18 it's a street-level embankment, with the clock above the frame's top third.
- A phone-portrait frame looking slightly left holds the tower, bridge and dome together.

## Notes for staging / integration

- `spatialLens` has no London branch yet, so London falls back to `{0, 0}`. The set reads best with a small downward pitch high in the fall (elevation ~0.2–0.3) and a near-frontal end.
- **Landmark bearings** from the lens at x ≈ −8…0, z ≈ 25:
  - The Elizabeth Tower bears ~16–19° left, so it's at the left third in 16:9.
  - St Paul's bears ~5–8° right of centre.
  - In phone portrait, the tower only fits if the lens yaws ~5° left or the framing shifts the actor right.
- The near blocks at x = 22 and x = −40 are the "near architecture passing the lens" in the last third. The right one sits behind Goliath in the wide.
- At street height the near reach shows as a strip beyond the parapet, which is physically right for an embankment. The river reads as water from about y ≥ 30.
- The forecourt in the corridor is deliberately empty paving: grid joints and the bridge-approach lane dashes, nothing standing.
- **Assumptions about the kit:** `rotate` is Euler XYZ applied after scale. Panels face +Z. `light` is emissive ink. Ground paint and streaks sit 15–70 mm above their surfaces. Window panels sit 20–50 mm proud of their walls.
