# Herbstfahrt / Alpine photographic pass

Open `index.html` in a WebGL 2 browser. The game is a single offline file: it
does not fetch the car, sky, textures, or runtime libraries on launch.
Use WASD/arrow keys or the on-screen controls; Esc pauses on desktop.

## What's in this build

- Late-autumn photographed sky used both in the background and as a light probe for
  reflective surfaces. Terrain lighting, distance haze and sun shafts are rendered
  in real time. See [sky source and CC0 attribution](assets/sky-source.md).
- World-space materials for damp asphalt, chipped road paint, gravel, forest
  litter, bark and mossy rocks. Wetness influences both material roughness and road reflections.
- Six tree species with multiple variants and geometry detail levels, including
  open needle silhouettes for spruce, fir and larch. The F40 uses layered lacquer,
  with separate finishes for paint, opaque glass, lenses and metal.
- The play route, handling and F40 geometry are unchanged.

The pause menu’s “Отражения” switches screen-space road reflections on or off.
Off-screen detail can be missing from screen-space reflections. There is no
hardware ray tracing or full-scene path tracing.

## Rebuild and verify

```sh
npm ci
npm test
npm run build
```

With Python Playwright and its Chromium installed, run
`python tools/browser-smoke.py index.html` for the offline desktop and touch
smoke test. Set `FOREST_CHROME` to an existing Chromium-based browser to use it
instead of the Playwright download. The automated test uses software WebGL to
catch rendering errors; it does not measure FPS on a real GPU.

Studio sheets render the actual asset geometry offline in Blender Cycles. To rebuild
them after `npm ci`, run `node tools/studio.mjs` then
`blender -b -P tools/studio.py`. Those are distinct from in-game captures.
