# The spatial pass — a different approach, not another polish lap

David watched 7d6e69c and called it **“Mild progress but not step change.”** That revision is the fallback; nothing is live.

## Diagnosis

The camera has been photographing an isolated actor in front of city illustrations. Bigger hands, cleaner ink and additional poses cannot make that read as falling through a world. The ground remains a horizontal picture-strip regardless of the lens or viewpoint, and the foreground never shares the actor's depth buffer. This is a staging/space problem before it is a detail problem.

## Biggest lever first

Build real, authored 3D sets for the Copenhagen opening and New York descent, and put them in the same camera/depth buffer as Goliath. Roofs, facades, streets, returns, towers and rails must change in perspective as the camera travels; near architecture must pass the lens and genuinely occlude the actor. Do not apply another keystone or image warp.

Copenhagen is a designed canal town: gables, sloped roofs, chimneys, spires, boats and quays. NYC is a designed avenue: masonry, Art Deco setbacks, glass returns, cornices, water towers, fire escapes and the street below. Repeated geometry is instanced, not thousands of draw calls. All art is code-authored; no generated pictures or video.

## The sequence to prove

1. **Scale / inversion.** The camera is high above an actual city, pitched down, then rolled. Goliath is small against a deep, readable space. Roof planes—not a flipped postcard—establish where the ground is.
2. **The joke.** The existing punchline and authored take get a closer, nearly frontal camera. The world still changes behind him instead of zooming a flat plate.
3. **The canyon.** New York descends through multiple architectural depths. A near cornice passes, a building turns in perspective, the reach comes toward the lens and a street remains far below.
4. **Breath and contrast.** Night / aurora remain quieter, graphic passages. Preserve the existing story and acting until the new space is proven; don't simultaneously throw away everything.

## Runtime architecture

- One WebGL renderer, same scene and depth buffer as the character.
- City-local Y=0 is the ground; moving the world past a camera following the actor is equivalent to a physical descent. The camera also has authored elevation and a small azimuth, not only a screen offset.
- Batch repeated geometry by shape/material using `InstancedMesh`. A small set of toon/ink architectural materials shares shot lighting and depth haze.
- The painted canvas supplies sky and atmosphere only in the new spatial shots. It is not a second contradictory skyline behind the 3D city.
- The little David's eventual walk line is projected from world coordinates; when a chapter still uses the existing plate, its old ground data remains unchanged.
- Expose a comparison/inspection switch while developing. Keep 7d6e69c as the explicit pre-spatial reference.

## Acceptance before expansion

- The change must be unmistakable **in motion**, even with no halftone or colour offset.
- At three nearby scroll positions, roofs/returns show different surfaces and occlusion changes correctly—not just uniform vertical translation of a picture.
- Actor, captions and landmarks keep readable silhouettes at desktop and phone sizes.
- No camera goes through a solid wall; no reverse-scroll discontinuity, clipping or floating David.
- Actual renderer counts and payload sizes are recorded. The virtual-clock film demonstrates timing, not a claim about real-device frame rate.
- Once those two sequences are clearly stronger, refresh the existing before/after item with stills and a new scroll film, and state honestly which chapters still use plates.
