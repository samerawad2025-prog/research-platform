#!/usr/bin/env python3
"""Africa at night, drawn as a globe in the platform's inks.

Source: NASA Earth Observatory, "Black Marble 2016" 3 km colour map
(BlackMarble_2016_3km.jpg, 13500 x 6750). Writes <out>-1200.webp and
<out>-720.webp. Needs Pillow and numpy.

  python3 scripts/card-art/globe.py BlackMarble_2016_3km.jpg public/research-art/africa-night
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grade import save  # noqa: E402  (the sibling script, also under python -I)

Image.MAX_IMAGE_PIXELS = None
S = 2  # supersampling
W, H = 1200 * S, 500 * S
CX, CY, R = 0.60 * W, 0.465 * H, 0.70 * H  # all of Africa above the card's streams
LAT0, LON0 = np.radians(1.0), np.radians(17.0)
INKS = [(0.00, (10, 25, 40)), (0.030, (12, 31, 48)), (0.11, (46, 98, 120)),
        (0.22, (58, 112, 118)), (0.40, (150, 130, 86)), (0.60, (214, 170, 94)),
        (0.82, (243, 217, 152)), (1.00, (255, 245, 216))]


def render(tex):
    th, tw = tex.shape[:2]
    dx, dy = np.meshgrid((np.arange(W, dtype=np.float32) - CX) / R, (CY - np.arange(H, dtype=np.float32)) / R)
    r2 = dx * dx + dy * dy
    inside = r2 <= 1
    z = np.sqrt(np.clip(1 - r2, 0, 1))
    # Inverse orthographic projection, then a bilinear sample of the flat map.
    lat = np.arcsin(np.clip(z * np.sin(LAT0) + dy * np.cos(LAT0), -1, 1))
    lon = LON0 + np.arctan2(dx, z * np.cos(LAT0) - dy * np.sin(LAT0))
    u = ((np.degrees(lon) + 180) % 360) / 360 * (tw - 1)
    v = (90 - np.degrees(lat)) / 180 * (th - 1)
    u0, v0 = np.floor(u).astype(np.int32), np.floor(v).astype(np.int32)
    u1, v1 = (u0 + 1) % tw, np.minimum(v0 + 1, th - 1)
    fu, fv = (u - u0)[..., None], (v - v0)[..., None]
    sample = ((tex[v0, u0] * (1 - fu) + tex[v0, u1] * fu) * (1 - fv)
              + (tex[v1, u0] * (1 - fu) + tex[v1, u1] * fu) * fv).astype(np.float32) / 255
    lum = sample @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

    steps = np.linspace(0, 1, 1024)
    table = np.stack([np.interp(steps, [p for p, _ in INKS], [c[i] for _, c in INKS]) for i in range(3)], 1).astype(np.float32)
    globe = table[(np.clip(lum, 0, 1) * 1023).astype(np.int32)] * (0.72 + 0.28 * np.sqrt(z))[..., None]

    # Navy space with a soft ring of air outside the edge of the globe.
    r = np.sqrt(r2)
    sky = np.empty((H, W, 3), dtype=np.float32)
    sky[:] = (11, 29, 45)
    halo = np.exp(-np.clip(r - 1, 0, None) / 0.045)[..., None] * 0.75
    sky = sky * (1 - halo) + np.array((74, 140, 150), dtype=np.float32) * halo
    edge = np.clip((1 - r) * R, 0, 1)[..., None]
    out = np.where(inside[..., None], globe * edge + sky * (1 - edge), sky)

    # A gold glow around the brightest city lights.
    light = np.where(inside, np.clip((lum - 0.18) / 0.35, 0, 1), 0)
    bright = Image.fromarray((light * 255).astype(np.uint8))
    # A tight halo so single towns still show at card size, then a soft one.
    for factor, radius, strength in ((2, 1.2, 1.5), (4, 3.0, 0.9)):
        small = bright.resize((W // factor, H // factor), Image.BOX).filter(ImageFilter.GaussianBlur(radius))
        glow = np.asarray(small.resize((W, H), Image.BICUBIC), dtype=np.float32)[..., None] / 255
        out = out + glow * np.array((240, 196, 112), dtype=np.float32) * strength
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def main():
    source, out = sys.argv[1], sys.argv[2]
    tex = np.asarray(Image.open(source).convert('RGB').resize((8100, 4050), Image.LANCZOS), dtype=np.uint8)
    img = render(tex).resize((W // S, H // S), Image.LANCZOS)
    save(img.filter(ImageFilter.UnsharpMask(radius=1.0, percent=60, threshold=2)), out)


if __name__ == '__main__':
    main()
