"""Authoring only (NumPy/Pillow). Read the CC0 source in assets/sky-source.md.

Usage: python tools/prepare-sky.py autumn_hill_view_1k.hdr assets/autumn-hill-radiance.jpg
"""
import argparse
import hashlib
import io
from pathlib import Path

import numpy as np
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
source = args.source.read_bytes()
if hashlib.sha256(source).hexdigest() != '5d78000be481a5f4840972b90b60f59ae952908e934a5f5a57be83872708c1cb':
    parser.error('expected the exact 1K Radiance .hdr identified in assets/sky-source.md')

# This particular Radiance file is RLE RGBE, with rows north to south.
stream = io.BytesIO(source)
for line in stream:
    if line.startswith(b'-Y '):
        _, height, _, width = line.split()
        break
h, w = int(height), int(width)
rgbe = np.zeros((h, w, 4), dtype=np.uint8)
for y in range(h):
    assert stream.read(4) == bytes([2, 2, w >> 8, w & 255])
    for c in range(4):
        x = 0
        while x < w:
            count = stream.read(1)[0]
            repeat = count > 128
            count -= 128 if repeat else 0
            rgbe[y, x:x + count, c] = np.frombuffer(stream.read(1 if repeat else count), np.uint8)
            x += count

linear = rgbe[:, :, :3].astype(float) * np.exp2(rgbe[:, :, 3:].astype(float) - 136)
weights = np.array([.2126, .7152, .0722])
_, col = np.unravel_index((linear @ weights).argmax(), (h, w))
# three.js equirectUv = atan2(z,x)/(2pi) + 1/2
sun_col = (np.arctan2(-.65, -.69) / (2 * np.pi) + .5) * w
linear = np.roll(linear, round(sun_col - col), axis=1)
y = linear @ weights
shoulder = np.where(y < 1, y, 1 + 3 * (1 - np.exp(-(y - 1) / 3)))
scaled = np.clip(linear * (shoulder / np.maximum(y, 1e-8))[:, :, None] / 4, 0, 1)
srgb = np.where(scaled <= .0031308, 12.92 * scaled, 1.055 * scaled ** (1 / 2.4) - .055)
Image.fromarray(np.uint8(np.round(srgb * 255))).save(args.output, quality=90, subsampling=0, optimize=True)
