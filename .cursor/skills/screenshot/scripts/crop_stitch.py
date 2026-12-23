"""Crop H5 phone frames and stitch a complete uni-app page screenshot."""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image

PHONE_W = 780
PHONE_H = 1688
NAV_H = 88
TAB_TOP = 1588
TAB_H = 100
DPR = 2
CANVAS_BG = (252, 249, 244)


def crop_phone(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    if w == PHONE_W and h == PHONE_H:
        return im
    if w >= PHONE_W and h >= PHONE_H:
        return im.crop((0, 0, PHONE_W, PHONE_H))
    raise SystemExit(f"{path} is {w}x{h}; expected at least {PHONE_W}x{PHONE_H}")


def stitch(frame_paths: list[Path], scroll_tops: list[float], scroll_height: int) -> Image.Image:
    frames = [crop_phone(p) for p in frame_paths]
    if len(frames) == 1:
        return frames[0]

    content_h = int(scroll_height * DPR)
    canvas = Image.new("RGB", (PHONE_W, NAV_H + content_h + TAB_H), CANVAS_BG)
    canvas.paste(frames[0].crop((0, 0, PHONE_W, NAV_H)), (0, 0))

    tops = scroll_tops or [0] * len(frames)
    if len(tops) != len(frames):
        raise SystemExit("--tops count must match --frames")

    for im, st in zip(frames, tops):
        content = im.crop((0, NAV_H, PHONE_W, TAB_TOP))
        canvas.paste(content, (0, NAV_H + int(round(st * DPR))))

    canvas.paste(frames[-1].crop((0, TAB_TOP, PHONE_W, PHONE_H)), (0, NAV_H + content_h))
    return canvas


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--frames", nargs="+", required=True)
    ap.add_argument("--tops", nargs="*", type=float, default=[])
    ap.add_argument("--sh", type=int, default=750)
    args = ap.parse_args()

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    image = stitch([Path(p) for p in args.frames], args.tops, args.sh)
    image.save(out)
    print(f"wrote {out} {image.size[0]}x{image.size[1]}")


if __name__ == "__main__":
    main()
