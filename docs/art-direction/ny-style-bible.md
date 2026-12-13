# New York: style bible for the painted pass

The homepage fall passes down Fifth Avenue at dusk, looking uptown at the Empire State Building, with Goliath (a cel-shaded giant with ink outlines) dropping toward the street. The geometry is real (NYC's 3D building model); our job is to paint it so it reads like a frame from *Into the Spider-Verse*, not a 3D render. Everything is drawn in code: GLSL, procedural or hand-authored canvas/SVG textures, Blender-baked textures. No AI-generated images, no downloaded textures.

## The look
- **Hand-painted facades.** Flat, designed value shapes over modelling: big light planes and big shadow planes, a few deliberate accents. Brush texture comes from low-frequency, directional strokes (vertical on piers, horizontal on spandrels and cornices), never TV-static noise. Detail is concentrated where the eye goes (the ESB, the near corners at 31st) and simplified with distance.
- **Offset printing.** Colour plates slightly out of register on silhouettes only (cyan/magenta edge split of 1–2 px at screen edges and on far masses), never across faces of near walls. Use it as depth-of-field: more misregistration with distance.
- **Halftone and hatching in shadows, not everywhere.** Ben-Day dots fill shadow planes and the dusk side of buildings; dot size grows with shadow depth. Hatching (diagonal, ~30°) in the deepest masonry shadows. Lit planes stay clean and flat.
- **Kirby-ish ink.** Heavy, confident contour on building silhouettes and major setbacks, thinner interior lines on cornices and window heads, lines that taper and break rather than uniform pixel outlines. Ink weight falls off with distance.
- **Chromatic aberration at frame edges** only, subtle, strongest in the far skyline (the page's post pass already offsets colour; don't fight it).
- **Limited palette per shot.** Dusk: plum/indigo shadows (#1c1d2b, #2f3446, #3b3348), warm sunset key from screen left (#ffc58c, #f2a46e, #e1b13d), magenta-coral sky glow (#ee866d, #8c5363), cool cyan rim (#8bcdda) as the accent. Lit windows warm amber, ~2–3%, clustered. No pure white except the ESB crown's hottest light and specular glints.
- **Painted sky.** A sunset painted in banded gradients with brush-edged clouds, a disc of sun low at screen left, the ESB crown silhouetted against the brightest band. Atmosphere: warm haze in the canyon of Fifth, cool violet haze on the distance.

## References to keep in mind
Spider-Verse's Brooklyn and Midtown at dusk (painted skies, halftone shadows, misregistered silhouettes), Kirby/Ditko inking of skylines, mid-century NYC poster art (flat colour planes), Arcane's painted facades for brushwork scale.

## Rules for every painter
- Own only your files. Don't touch Goliath, the camera, captions or other painters' files.
- Keep the page light on phones: no new draw calls without a reason, textures ≤ 512² (or procedural), shader cost close to the current one.
- No browser, no dev server: the lead reviews in the page. Verify with `npx tsc --noEmit -p .` (slow), the node tests in scripts/tests/, and offline renders from the real camera rail with the tools in /tmp/d9c2-import/tools/ (render3.mjs) and /tmp/d9c2-uptown/ (render.mjs). The software renderer approximates the shader; say what it can't show.
- Deliver a still at the frames you're asked for, before/after, and a short note of what you did and what you'd do next. Leave changes uncommitted.
