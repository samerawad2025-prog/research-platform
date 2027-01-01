#!/usr/bin/env python3
"""Web copies of the subject photographs for the top of an article.

From each assets/share-photos/NAME.jpg (1200x345) it writes
public/article-art/NAME-wide.webp (the whole picture, for wide screens) and
public/article-art/NAME.webp (its middle at 12:5, for phones). The crop is the
only change. Needs Pillow. Run after scripts/share-art/photos.py.

    python3 scripts/share-art/article_photos.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "article-art"

OUT.mkdir(parents=True, exist_ok=True)
for source in sorted((ROOT / "assets" / "share-photos").glob("*.jpg")):
    image = Image.open(source).convert("RGB")
    width = round(image.height * 12 / 5)
    left = (image.width - width) // 2
    image.save(OUT / f"{source.stem}-wide.webp", quality=76, method=6)
    image.crop((left, 0, left + width, image.height)).save(OUT / f"{source.stem}.webp", quality=76, method=6)
    print(source.stem)
