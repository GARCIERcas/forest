# Autumn sky light probe

`autumn-hill-radiance.jpg` is a compact derivative of [Autumn Hill View](https://polyhaven.com/a/autumn_hill_view) by **Grzegorz Wronkowski**, [CC0](https://polyhaven.com/license). Source: `autumn_hill_view_1k.hdr` (1024 × 512; SHA-256 `5d78000be481a5f4840972b90b60f59ae952908e934a5f5a57be83872708c1cb`).

The equirectangular panorama was rotated to the scene sun azimuth; its measured sun elevation is about 14.4°. We preserved linear radiance below one and softly compressed brighter values, divided the result by four and encoded it as an sRGB JPEG. The renderer restores the working range using the background and light-probe intensity. A directional light supplies the direct sun rather than relying on a clipped sun texel. The visible sky and specular lighting share the same offline photograph. The photo is distant scenery, not traversable terrain or a real-time capture of nearby trees.

Optional asset rebuild (Python with NumPy and Pillow; neither is needed for the game or normal build): `python tools/prepare-sky.py autumn_hill_view_1k.hdr assets/autumn-hill-radiance.jpg`. The script checks the exact source SHA-256 before decoding it. The game samples the 1024 × 512 photograph for the sky and prefilters a 512 × 256 copy for reflective materials on devices supporting half-float render targets. It does not update the light probe per frame.
