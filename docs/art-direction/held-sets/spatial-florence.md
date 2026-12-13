# Spatial Florence: the built city (src/components/fall/spatial/florence3D.ts)

Florence at dawn, seen from the Oltrarno looking north across the Arno. The near lungarno's parapet and lamps run along the bottom of the frame. The river is the open middle, kept for Goliath. The Ponte Vecchio crosses lower right, and the far lungarno is where the little David walks. Behind it is a sea of low terracotta hips, with Santa Maria del Fiore rising mid-left. Everything is built geometry: the dome is a real ribbed octagonal vault and the bridge a real extrusion with three segmental arch barrels, so roofs, returns, arch soffits and shop sides all turn as the camera drops from 95 to 14. Nothing is painted on cards.

Landmarks are about 0.72 of their real size and the distances between them are pulled in, so one lens can hold the river, the bridge and the cathedral. The real relationships are kept: nave west to the facade, campanile by the facade on the south side, tribunes on the north, south and east, corridor on the bridge's upstream side, and the Uffizi leading to Piazza della Signoria and Palazzo Vecchio.

## Layout (world metres, Y = 0 street, +X east / downstream is −X, −Z north, away from the camera)

| Element | Where |
| --- | --- |
| Arno | water y = −9, embankment faces at z = +3 (south) and z = −40 (north), walls 9 m with a wet line and drains |
| Near (south) lungarno | sidewalk z 3…6.2, road to z 13; parapet at z 3.3 with lamps every 16 m (≤ 5.8 m tall) |
| Far (north) lungarno | promenade z −40…−47.8, top **y = 0.4** (the walk), road z −47.8…−52; parapet at z −40.3, lamps every 16 m |
| Hero row (lod 0) | palazzi fronts at z = −52 facing +Z, x −124…24, 4–5 floors (17–21 m); calm creams for x −22…20, directly behind the actor |
| Ponte Vecchio | centre x = 30; stone structure x 23…37, roadway x 26.5…33.5, shops out to x 20.8 / 39.2; spans z 3…−8.8, −12…−25, −28.2…−40 (rise 3.8, springing y −8); central terrace z −14.4…−22.6 |
| Vasari corridor | x 32.6…38.8, y 6.6…10.4 along the bridge's east side; turns east along the north lungarno on an arcade (z −41…−48) into the Uffizi |
| Duomo | dome centre (−22, −108), drum corner radius 20; base octagon to 29, drum 29…40, dome to 64.8, lantern and cone to 78, gilt ball and cross to ~81.5 |
| Tribunes | south (toward camera) centre z −88, east centre x −2.2, north centre z −128; chapel skirt r 13 (h 13), upper polygon r 8.6 (to 21.5), ribbed half-domes to ~28 |
| Nave + facade | nave x −75.8…−41.8 (ridge 30.4), aisles to z ±14 off the axis; facade slab at x ≈ −77 with pinnacles to 47 |
| Campanile | centre (−69.4, −82.6), 10.8 m square, 58 m + cornice and parapet (~61) |
| Palazzo Vecchio | block x 70…92, z −124…−102, 30 m with gallery and merlons; Arnolfo's tower at (84, −104.6) to 68 m + flag |
| Uffizi | river wing x 45…75, z −54…−46 (serliana arches toward the Arno); two long wings z −54…−98 at x 44…53 and 67…76 |
| Bargello / Badia | (37, −133) tower to 41 m; (46, −142) needle to 49.5 m |
| San Lorenzo | dome (−60, −168) to ~39 m, brick front and slim campanile |
| Fabric | 8 block rows from z −70 to −178 plus Oltrarno rows at z 16, 36, 66 (only for \|x\| ≥ 24), keeping clear of the landmarks; 6 tower houses |
| Hills | Fiesole ridges at z −200…−260 with cypresses and villas; a hazy ground plane runs to z −330 (x ±260). Safe to delete if it fights the painted sky |

**Corridor:** x −18…18, z −30…35 has nothing solid above 6 m. Checked by script over every instance and bespoke mesh: 0 violations. What stands inside it is the river, the south lungarno's paving, the parapet, lamps (≤ 5.8 m), a moored skiff and a four-man scull on the water.

City buildings span x ±126, z −192…+71. Only the hills and the ground plane go wider.

## Return value

```ts
{ name: 'Florence', fall: [95, 14],
  walk: { y: .4, z: -45, left: -40, right: 19, stops: [{ x: -36, half: .6 }, { x: -20, half: .6 }, { x: 12, half: .6 }] },
  focus: [-22, 70, -108] }
```

The walk line is solid stone the whole way: the north promenade, 4.7 m behind the parapet, flat along world X. The right bound stops 2 m short of the bridge head, where the shops (x ≥ 20.8) and then the corridor arcade (x ≥ 32.6) stand. The stops are the parapet lamps at x −36, −20 and 12; the one at −4 is left out so the middle stays clear. From a camera at (5, 29, 28) the parapet top (y 1.3) sits below the sight line to David's feet, so he isn't cut off at the ankles.

## Composition (checked with a software raster at camera (5, h+15, 28), pitch −20°, 50° vertical FOV, 16:10)

- **h 95:** the dome straddles frame centre, about 12° left; the campanile is far left, Palazzo Vecchio's tower right, and the hills and horizon sit in the upper third. The river and bridge are still below the frame.
- **h 55:** the hero row and the walk line come in at the bottom. The dome and campanile are at upper left, the tribunes and nave flank read clearly, and the Uffizi and Palazzo Vecchio are at right.
- **h 14:** the river fills the lower middle (the negative space). The bridge comes up lower right with its corridor, terrace windows and shops; the hero row is a band across the middle with the dome above it; the near lamps are at the bottom edge.
- From the main camera the bridge's arches are seen steeply and partly behind the hung shops. They read fully from lower angles, and from any camera with a little azimuth toward +X. About 30% of the shops sit flush (no overhang) so the spandrel shows between them.

## Palette

Dawn from `colorScript('Florence')`: key `#ffe2b9`, plum shade `#846075`, haze `#c5a8a2`.

- **Stucco:** eight ochres and siennas from the plate (`#dba35c` … `#e3b98a`); calm creams behind the actor.
- **Coppi:** `#b5523a`, `#c2643f`, `#a64833`, `#b95c3e`, `#9e4634`; dome tile `#b9553b`.
- **Marble:** white `#efe6d8`, shade `#d9cdc2`, Prato green `#3f6a5a`, Maremma pink `#d99e94`.
- **Stone:** pietraforte `#a97e57`, pietra serena `#8f8e9c`.
- **Persiane:** green `#4f7458`; glass is a plum-dark `#3a3046`.
- **Light:** paper warm (`#ffd9a0`, `#ffe2b9`, `#f2b27a`) on about 6% of windows, the parapet lamps, a few shops and the corridor's terrace windows. No neon.
- **Haze:** fabric is mixed toward the haze beyond z −80, up to 50%.

## Counts (from a real `makeCityKit()` build in node)

- **Parts:** 4,356 authored (4,227 kit instances plus 129 hip-roof instances), **39 draws**, build ≈ 40 ms.
- **Window panels:** 1,544, including shop fronts and arched ground-floor openings.
- **Bespoke geometry:** 6,484 triangles in 13 meshes, under the 15,000 budget:
  - the dome's eight tile sails and eight raised ribs
  - three tribune half-domes and their ribs
  - San Lorenzo's dome and ribs
  - the Ponte Vecchio's spandrel extrusion
  - its voussoir rings
  - the gilt ball
- **Hip roofs:** three shared instanced unit hips (pyramid, short ridge, long ridge), one draw each, using `kit.material('roof')` with instance colour. That's 129 hips at 8 triangles each.
- **Buildings:** 115 palazzi and 6 tower houses.
- **Total once instanced:** about 48k triangles.

`florenceStats` is exported and filled on every build.

## Not done or not checked

- It isn't registered in `world.ts`'s factory map; that's main's to integrate.
- I haven't checked it in the real shader, lighting, roll, phone framing, or with the actor in the frame. The previews are a flat-lit software raster (in `/tmp/flo-0b41/`), not the kit shader.
- With the main camera's x ≈ 5, the campanile (x ≈ −69) sits near the left edge on 16:10 and is off-frame on phones. If that matters, shift the cathedral group +10 to +15 in x; the keep-out rectangle and piazza move with `DUOMO.x` only partly, so move `KEEP_OUT[0]` and the piazza slab too.
- The dome's tile sails are faceted, so the toon steps band across rows. If that reads as noise, raise `N` in `vault()` (each step costs about 64 triangles per dome).
