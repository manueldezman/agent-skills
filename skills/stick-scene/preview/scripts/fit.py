#!/usr/bin/env python3
"""Crops recorded scene frames to their content, centers them, and keeps one crop for the still.

The preview frame is content-tight. There is no ground strip and no floor band. The
content union over the whole loop decides what stays, so a figure that walks to the
bottom edge keeps its space and an empty stage keeps none.

usage:
  fit.py --frames <raw dir> --out <dir> [--w 380] [--h 230] [--margin 6] \
         [--still-raw <2x png>] [--still-out <png>] [--still-scale 2]
"""
import argparse
from pathlib import Path

from PIL import Image, ImageChops

THRESHOLD = 8
WHITE = (255, 255, 255)


def flatten(im):
    """Put a canvas frame on white. A raw canvas frame carries alpha, and dropping
    the alpha channel would turn every transparent pixel black."""
    rgba = im.convert("RGBA")
    bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
    bg.alpha_composite(rgba)
    return bg.convert("RGB")


def content_box(im):
    rgb = flatten(im)
    diff = ImageChops.difference(rgb, Image.new("RGB", im.size, WHITE))
    mask = diff.convert("L").point(lambda v: 255 if v > THRESHOLD else 0)
    return mask.getbbox()


def fit(img, box, size):
    """Crop to box, scale to fit inside size without stretching, center on white."""
    crop = img.crop(box)
    scale = min(size[0] / crop.width, size[1] / crop.height)
    new = (max(1, round(crop.width * scale)), max(1, round(crop.height * scale)))
    resized = crop.resize(new, Image.LANCZOS)
    canvas = Image.new("RGB", size, WHITE)
    canvas.paste(resized, ((size[0] - new[0]) // 2, (size[1] - new[1]) // 2))
    return canvas, new


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--w", type=int, default=380)
    ap.add_argument("--h", type=int, default=230)
    ap.add_argument("--margin", type=int, default=6)
    ap.add_argument("--still-raw")
    ap.add_argument("--still-out")
    ap.add_argument("--still-scale", type=int, default=2)
    a = ap.parse_args()

    frames = sorted(Path(a.frames).glob("f_*.png"))
    if not frames:
        raise SystemExit(f"no frames in {a.frames}")
    size = (a.w, a.h)

    union = None
    for f in frames:
        bb = content_box(Image.open(f))
        if bb:
            union = bb if union is None else (
                min(union[0], bb[0]), min(union[1], bb[1]),
                max(union[2], bb[2]), max(union[3], bb[3]),
            )
    if union is None:
        union = (0, 0, a.w, a.h)

    # pad a little, but never outside the canvas
    x0 = max(0, union[0] - a.margin)
    y0 = max(0, union[1] - a.margin)
    x1 = min(a.w, union[2] + a.margin)
    y1 = min(a.h, union[3] + a.margin)

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    pad = None
    for f in frames:
        fitted, new = fit(flatten(Image.open(f)), (x0, y0, x1, y1), size)
        fitted.save(out / f.name)
        pad = (((a.h - new[1]) // 2), a.h - new[1] - (a.h - new[1]) // 2,
               ((a.w - new[0]) // 2), a.w - new[0] - (a.w - new[0]) // 2)

    if a.still_raw and a.still_out:
        s = a.still_scale
        raw = flatten(Image.open(a.still_raw))
        box = (x0 * s, y0 * s, x1 * s, y1 * s)
        fitted, _ = fit(raw, box, (a.w * s, a.h * s))
        Path(a.still_out).parent.mkdir(parents=True, exist_ok=True)
        fitted.save(a.still_out)

    top, bottom, left, right = pad
    print(f"{Path(a.frames).name}: content {union} crop {(x0, y0, x1, y1)} pad top {top} bottom {bottom} left {left} right {right}")


if __name__ == "__main__":
    main()
