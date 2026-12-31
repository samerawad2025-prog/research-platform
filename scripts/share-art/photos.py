#!/usr/bin/env python3
"""Cuts the photographs used on link previews from their originals.

The originals are on Wikimedia Commons and images.nasa.gov. Each is downloaded,
cropped to 1200x345 and written to assets/share-photos/NAME.jpg. The captions
drawn on them (with the author and licence) are in lib/public/sharePhotos.js;
the source pages are in docs/card-art.md.

    python3 scripts/share-art/photos.py                # all
    python3 scripts/share-art/photos.py books lab      # some
    python3 scripts/share-art/photos.py --from DIR     # use DIR/NAME.jpg when present

Needs Pillow. The only changes to a picture are the crop and, on the hazy
ones, a little contrast.

Wikimedia refuses automated downloads that give no contact address
(https://w.wiki/4wJS): set SHARE_PHOTOS_CONTACT to your email address or site.
"""
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps

Image.MAX_IMAGE_PIXELS = None
OUT = Path(__file__).resolve().parents[2] / "assets" / "share-photos"
SIZE = (1200, 345)

# name: (source, centre x, centre y, width as a share of the original, contrast, brightness)
# A source is a file name on Wikimedia Commons, or "nasa:ID".
PICKS = {
    "books": ("Buchregal 18 jh italien.jpg", 0.50, 0.45, 0.98, None, None),
    "office": ("Wellcome Tropical Research Laboratories, Khartoum; office us Wellcome V0029339.jpg", 0.54, 0.60, 0.92, None, None),
    "catalog": ("2011 Library of Congress USA 5466194725 card catalog.jpg", 0.50, 0.47, 1.00, None, None),
    "finance": ("Sudan 1 pound 1987 reverse.jpg", 0.52, 0.52, 0.97, None, None),
    "port": ("PortSudan center harbour.jpg", 0.50, 0.33, 1.00, 1.15, None),
    "lab": ("Wellcome Tropical Research Laboratories, Khartoum; main labo Wellcome V0029341.jpg", 0.53, 0.58, 0.92, None, None),
    "fields": ("Organized green crop basins under sunlight Sudan.jpg", 0.50, 0.57, 1.00, None, None),
    "nile": ("nasa:iss010e23451", 0.55, 0.66, 0.82, 1.25, 0.95),
    "dam": ("Merowedam.jpg", 0.50, 0.55, 1.00, None, None),
    "night": ("nasa:iss064e004061", 0.50, 0.48, 1.00, None, None),
    "classroom": ("Classroom, before and after, in Sudan.jpg", 0.50, 0.785, 1.00, None, None),
    "palace": ("Sudan Khartoum Palace from across Blue Nile 1936.jpg", 0.69, 0.47, 0.62, 1.15, None),
    "brickyard": ("BrickMaking-TutiIslandKhartoumSudan RomanDeckert07022016-02.jpg", 0.50, 0.60, 1.00, 1.08, None),
}
CONTACT = os.environ.get("SHARE_PHOTOS_CONTACT", "")
AGENT = "share-picture-builder/1.0" + (f" ({CONTACT})" if CONTACT else "")


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return response.read()
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 2:
                raise
            time.sleep(int(error.headers.get("Retry-After") or 60))


def address(source):
    if source.startswith("nasa:"):
        items = json.loads(get(f"https://images-api.nasa.gov/asset/{source[5:]}"))["collection"]["items"]
        return next(i["href"] for i in items if i["href"].endswith("~orig.jpg")).replace("http://", "https://")
    # A 1920 px copy is plenty for a 1200 px band and far lighter on Wikimedia than the original.
    return "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(source.replace(" ", "_")) + "?width=1920"


def original(name, source, folder):
    local = folder and folder / f"{name}.jpg"
    image = Image.open(local if local and local.exists() else io.BytesIO(get(address(source))))
    return ImageOps.exif_transpose(image).convert("RGB")


def build(name, folder=None):
    source, cx, cy, width, contrast, brightness = PICKS[name]
    image = original(name, source, folder)
    w, h = image.size
    crop_w = w * width
    crop_h = crop_w * SIZE[1] / SIZE[0]
    x = min(max(cx * w - crop_w / 2, 0), w - crop_w)
    y = min(max(cy * h - crop_h / 2, 0), h - crop_h)
    image = image.crop((round(x), round(y), round(x + crop_w), round(y + crop_h))).resize(SIZE, Image.LANCZOS)
    if contrast:
        image = ImageEnhance.Contrast(image).enhance(contrast)
    if brightness:
        image = ImageEnhance.Brightness(image).enhance(brightness)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.jpg"
    image.save(path, quality=84, optimize=True, progressive=True)
    print(f"{path.name} {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    args = sys.argv[1:]
    folder = None
    if "--from" in args:
        at = args.index("--from")
        folder = Path(args[at + 1])
        del args[at:at + 2]
    for wanted in args or PICKS:
        build(wanted, folder)
