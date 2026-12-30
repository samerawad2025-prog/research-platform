#!/usr/bin/env python3
"""The shared look for research-card photographs: the "two Niles" grade.

Crops to 12:5, maps light and shade onto the platform's own inks (navy, river
teal, sand gold, paper) while keeping a little of the true colour, and writes
<out>-1200.webp, <out>-720.webp and <out>-share.jpg. Needs Pillow and numpy.

  python3 scripts/card-art/grade.py SOURCE public/research-art/NAME \
      [--x 0.5] [--y 0.5] [--zoom 1.0] [--keep 0.18]
"""
import argparse

import numpy as np
from PIL import Image, ImageFilter, ImageOps

INKS = [
    (0.00, (9, 24, 38)),
    (0.22, (18, 50, 72)),
    (0.45, (31, 96, 106)),
    (0.66, (104, 148, 136)),
    (0.80, (206, 180, 128)),
    (0.91, (238, 215, 166)),
    (1.00, (251, 243, 224)),
]
W, H = 1200, 500


def crop(im, fx, fy, zoom):
    iw, ih = im.size
    cw = min(iw, ih * W / H) / zoom
    ch = cw * H / W
    x = min(max(fx * iw - cw / 2, 0), iw - cw)
    y = min(max(fy * ih - ch / 2, 0), ih - ch)
    return im.resize((W, H), Image.LANCZOS, box=(x, y, x + cw, y + ch))


def grade(im, keep):
    rgb = np.asarray(im, dtype=np.float32) / 255
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    low, high = np.percentile(lum, [0.5, 99.5])
    lum = np.clip((lum - low) / max(high - low, 1e-4), 0, 1)
    steps = np.linspace(0, 1, 256)
    table = np.stack([np.interp(steps, [p for p, _ in INKS], [c[i] for _, c in INKS]) for i in range(3)], 1)
    out = table[(lum * 255).astype(np.uint8)] * (1 - keep) + rgb * 255 * keep
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def save(im, out):
    im.save(f'{out}-1200.webp', quality=78, method=6)
    im.resize((720, 300), Image.LANCZOS).save(f'{out}-720.webp', quality=76, method=6)
    # The link preview of the study is drawn by a library that cannot read WebP.
    im.save(f'{out}-share.jpg', quality=82, optimize=True)


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('source')
    a.add_argument('out')
    a.add_argument('--x', type=float, default=0.5, help='where to centre the crop, 0 to 1')
    a.add_argument('--y', type=float, default=0.5)
    a.add_argument('--zoom', type=float, default=1.0)
    a.add_argument('--keep', type=float, default=0.18, help='share of the true colour to keep')
    n = a.parse_args()
    im = ImageOps.exif_transpose(Image.open(n.source)).convert('RGB')
    out = grade(crop(im, n.x, n.y, n.zoom), n.keep)
    save(out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=40, threshold=2)), n.out)


if __name__ == '__main__':
    main()
