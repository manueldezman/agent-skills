#!/usr/bin/env python3
"""Encodes fitted preview frames into an opaque animated WebP.

Every frame is written as a full keyframe on a white background. The libwebp
animation encoder normally stores transparent pixels for the parts of a frame
that did not change. Browsers composite those frames on the stored background,
so the loop looks white, but the file still carries an alpha channel and other
viewers can show a transparent background. A keyframe distance of one removes
that alpha entirely.

usage:
  encode.py --frames <fitted dir> --out <file.webp> [--fps 15] [--quality 75]
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageChops


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--fps", type=float, default=15)
    ap.add_argument("--quality", type=int, default=75)
    ap.add_argument("--method", type=int, default=6)
    a = ap.parse_args()

    files = sorted(Path(a.frames).glob("f_*.png"))
    if not files:
        raise SystemExit(f"no frames in {a.frames}")

    step = round(1000 / a.fps)
    frames, durations = [], []
    for f in files:
        im = Image.open(f).convert("RGB")
        if frames and ImageChops.difference(im, frames[-1]).getbbox() is None:
            durations[-1] += step
            continue
        frames.append(im)
        durations.append(step)

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        out,
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=0,
        quality=a.quality,
        method=a.method,
        kmin=1,
        kmax=1,
        background=(255, 255, 255, 255),
    )

    data = out.read_bytes()
    if b"ALPH" in data:
        # A stray alpha chunk means a frame could show through. Refuse to ship it.
        raise SystemExit(f"{out} still carries an alpha chunk")
    print(f"{out}: {len(frames)} frames, {len(data)} bytes, no alpha")


if __name__ == "__main__":
    sys.exit(main())
