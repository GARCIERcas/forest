# Herbstfahrt / Botanical review
Open index.html in a WebGL 2 browser. Standalone and offline. Rebuild with npm ci && npm run build.

Six tree species: maple, beech, birch, Norway spruce, silver fir and larch. Each species uses two deterministic shapes, three geometry detail levels, bark and foliage as separate instanced meshes. The cut shapes of the maple leaves, tapered exposed branching, serrated spruce boughs and fractured rocks are modeled geometry, not photos. There are nine understory variants (hazel, bramble, young rowan, fern, sedge, heather, fungi, juniper, stump) and four boulder meshes; evergreen saplings, moss and fallen branches round out the existing landscape. Playable route and F40 geometry are unchanged.

Parallax: world-space perspective separates the roadside, forest and mountain layers. The asphalt uses a small view-dependent height-field march for surface detail. Reflections: screen-space reflected rays are marched against the scene depth with binary refinement; off-screen or occluded detail falls back to the sky tint. In the pause menu, “Отражения” toggles SSR. This is not hardware RTX or full-scene path tracing.

Studio sheets render the actual asset geometry offline in Blender Cycles. To rebuild them after npm ci, run node tools/studio.mjs then blender -b -P tools/studio.py. Those are distinct from the in-game captures.
