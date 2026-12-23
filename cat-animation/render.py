"""Animate the little cat-at-laptop illustration.

The source is a single 180x150 illustration.  The animation is built from
layers that already exist in the picture (plant, sparkles, star, laptop sheen)
plus a very small local warp of the cat's head/ears/eyes.  Everything is
rendered at 4x and encoded to GIF / WebP / MP4.

Usage:
    python render.py --still        # key-frame contact sheet
    python render.py --frames       # all PNG frames
    python render.py --encode       # encode GIF/WebP/MP4 from frames
    python render.py --all
"""
from __future__ import annotations

import argparse
import math
import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "source.png"
FRAMES = ROOT / "frames"
OUT = ROOT

S = 4                       # render scale
W, H = 180 * S, 150 * S
FPS = 25
DURATION = 6.0
NFRAMES = int(round(FPS * DURATION))
BG = np.array([243, 245, 237], dtype=np.float32) / 255.0

# source-space landmarks
HEAD_PIVOT = (95.0, 100.0)
EAR_L = dict(cx=62.0, cy=30.0, sx=11.5, sy=22.0, bx=67.0, by=56.0, clip=(40, 92))
EAR_R = dict(cx=108.0, cy=28.0, sx=11.0, sy=21.0, bx=117.0, by=50.0, clip=(92, 142))
EYE_L = (80.0, 60.0)
EYE_R = (106.5, 58.0)
PLANT_BASE = (40.0, 128.0)


# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------
def smoothstep(e0: float, e1: float, x: np.ndarray | float):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def gauss(t: float, center: float, sigma: float) -> float:
    return math.exp(-0.5 * ((t - center) / sigma) ** 2)


def to_u8(a: np.ndarray) -> np.ndarray:
    return (np.clip(a, 0.0, 1.0) * 255.0 + 0.5).astype(np.uint8)


def blur_mask(mask: np.ndarray, radius_px: float) -> np.ndarray:
    im = Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8), "L")
    im = im.filter(ImageFilter.GaussianBlur(radius_px))
    return np.asarray(im, dtype=np.float32) / 255.0


def bilinear(img: np.ndarray, mx: np.ndarray, my: np.ndarray) -> np.ndarray:
    """Bilinear sample img (H,W,3 float) at float coords."""
    h, w = img.shape[:2]
    x0 = np.floor(mx).astype(np.int32)
    y0 = np.floor(my).astype(np.int32)
    x1 = x0 + 1
    y1 = y0 + 1
    wx = (mx - x0)[..., None].astype(np.float32)
    wy = (my - y0)[..., None].astype(np.float32)
    x0c = np.clip(x0, 0, w - 1)
    x1c = np.clip(x1, 0, w - 1)
    y0c = np.clip(y0, 0, h - 1)
    y1c = np.clip(y1, 0, h - 1)
    a = img[y0c, x0c]
    b = img[y0c, x1c]
    c = img[y1c, x0c]
    d = img[y1c, x1c]
    return (a * (1 - wx) + b * wx) * (1 - wy) + (c * (1 - wx) + d * wx) * wy


def unpremultiply(rgb: np.ndarray, alpha: np.ndarray, bg=BG) -> np.ndarray:
    a = np.maximum(alpha[..., None], 1e-4)
    return np.clip(bg + (rgb - bg) / a, 0.0, 1.0)


def rotate_rgba(sprite: Image.Image, angle: float, scale: float = 1.0,
                alpha: float = 1.0) -> Image.Image:
    if abs(angle) > 1e-4:
        sprite = sprite.rotate(angle, resample=Image.Resampling.BICUBIC,
                               expand=True)
    if abs(scale - 1.0) > 1e-4:
        nw = max(1, int(round(sprite.width * scale)))
        nh = max(1, int(round(sprite.height * scale)))
        sprite = sprite.resize((nw, nh), Image.Resampling.LANCZOS)
    if alpha < 0.999:
        arr = np.asarray(sprite, dtype=np.float32) / 255.0
        arr[..., :3] *= alpha
        arr[..., 3] *= alpha
        sprite = Image.fromarray(to_u8(arr), "RGBA")
    # bicubic/Lanczos overshoot can push premultiplied RGB above alpha,
    # which would clip to white when composited.  Clamp it back.
    arr = np.asarray(sprite, dtype=np.float32) / 255.0
    arr[..., :3] = np.minimum(arr[..., :3], arr[..., 3:4])
    return Image.fromarray(to_u8(arr), "RGBA")


# ---------------------------------------------------------------------------
# scene decomposition
# ---------------------------------------------------------------------------
class Scene:
    def __init__(self) -> None:
        src = Image.open(SRC).convert("RGB")
        big = src.resize((W, H), Image.Resampling.LANCZOS)
        self.base0 = np.asarray(big, dtype=np.float32) / 255.0

        self.X, self.Y = np.meshgrid(
            np.arange(W, dtype=np.float32) / S,
            np.arange(H, dtype=np.float32) / S,
        )
        r, g, b = (self.base0[..., i] for i in range(3))
        self.r, self.g, self.b = r, g, b

        # --- plant foliage -------------------------------------------------
        leaf_score = (g - np.maximum(r, b)) / 0.14  # ~1 on pure green
        foliage_a = smoothstep(0.10, 0.62, leaf_score)
        foliage_a *= ((self.X < 76) & (self.Y > 72) & (self.Y < 131)).astype(np.float32)
        foliage_a = blur_mask(foliage_a, 1.6)
        self.foliage_a = foliage_a

        # the plant sway weight is deliberately dilated past the leaf edges:
        # a half-weighted outline would leave a ghost of the unrotated edge
        green_bin = ((leaf_score > 0.06) & (self.X < 60) &
                     (self.Y > 72) & (self.Y < 132)).astype(np.uint8) * 255
        fw = Image.fromarray(green_bin, "L").filter(ImageFilter.MaxFilter(7))
        fw = fw.filter(ImageFilter.GaussianBlur(2.0))
        foliage_w = np.asarray(fw, dtype=np.float32) / 255.0
        foliage_w *= 1.0 - smoothstep(124.0, 130.0, self.Y)
        foliage_w *= 1.0 - smoothstep(52.0, 58.0, self.X)
        self.foliage_w = foliage_w

        # --- sparkles ------------------------------------------------------
        yellow_score = np.minimum((r - b) / 0.78, (g - b) / 0.62)
        spark_a = smoothstep(0.06, 0.72, yellow_score)
        spark_a *= ((self.X > 122) & (self.X < 170) &
                    (self.Y > 8) & (self.Y < 65)).astype(np.float32)
        spark_a = blur_mask(spark_a, 1.2)
        self.spark_a = spark_a
        self.spark_rgb = unpremultiply(self.base0, spark_a)

        # erase a generous cream patch behind the sparkles.  Filling only the
        # anti-aliased stroke leaves a faint yellow ring when the stroke moves.
        # The patch stays right of the ear and above the whiskers.
        sp_bin = (((r - b) > 0.12) & (b < 0.72) &
                  (self.X > 134.2) & (self.X < 160) &
                  (self.Y > 10) & (self.Y < 48)).astype(np.uint8) * 255
        sp_im = Image.fromarray(sp_bin, "L")
        sp_im = sp_im.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(2.0))
        self.spark_cut = np.asarray(sp_im, dtype=np.float32) / 255.0
        self.sparkles = self._split_sparkles(spark_a)

        # --- star on the laptop lid ---------------------------------------
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        star_a = smoothstep(0.72, 0.93, lum)
        star_a *= ((self.X > 126) & (self.X < 150) &
                   (self.Y > 104) & (self.Y < 130)).astype(np.float32)
        star_a = blur_mask(star_a, 1.0)
        self.star_a = star_a
        yy, xx = np.nonzero(star_a > 0.3)
        self.star_c = (float(xx.mean()) / S, float(yy.mean()) / S) if len(xx) else (136.0, 116.0)

        # --- laptop lid mask (for the moving sheen) -----------------------
        gray = (np.abs(r - 172 / 255) + np.abs(g - 172 / 255) + np.abs(b - 171 / 255))
        lid = smoothstep(0.20, 0.07, gray)
        lid *= ((self.X > 96) & (self.Y > 82) & (self.Y < 150) &
                (self.X < 179)).astype(np.float32)
        lid_im = Image.fromarray((lid * 255).astype(np.uint8), "L")
        lid_im = lid_im.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(2))
        self.lid = np.asarray(lid_im, dtype=np.float32) / 255.0

        # --- remove animated sprites from the base ------------------------
        # (the plant is animated as a local warp, so it stays in the base)
        cut = self.spark_cut
        self.base = self.base0 * (1 - cut[..., None]) + BG * cut[..., None]

        # --- weights -------------------------------------------------------
        X, Y = self.X, self.Y
        head = (1.0 - smoothstep(87.0, 102.0, Y))
        head *= smoothstep(39.0, 48.0, X) * (1.0 - smoothstep(134.0, 143.0, X))
        # never let the card's top border move with the head
        head *= smoothstep(4.0, 9.0, Y)
        laptop_guard = 1.0 - smoothstep(82.0, 94.0, Y) * smoothstep(92.0, 104.0, X)
        head *= laptop_guard
        self.head_w = blur_mask(np.clip(head, 0, 1), 1.8)

        self.ear_l_w = self._ear_weight(EAR_L)
        self.ear_r_w = self._ear_weight(EAR_R)

        self.eye_l_w = blur_mask(np.exp(-(((X - EYE_L[0]) / 10.5) ** 2 +
                                          ((Y - EYE_L[1]) / 6.2) ** 2)), 1.2)
        self.eye_r_w = blur_mask(np.exp(-(((X - EYE_R[0]) / 10.5) ** 2 +
                                          ((Y - EYE_R[1]) / 6.2) ** 2)), 1.2)

        # a little breathing in the visible chest/shoulder, left of the laptop
        body = np.exp(-0.5 * (((X - 83.0) / 17.0) ** 2 + ((Y - 118.0) / 17.0) ** 2))
        body *= smoothstep(100.0, 108.0, Y)
        body *= (1.0 - smoothstep(98.0, 107.0, X))
        self.body_w = blur_mask(np.clip(body, 0, 1), 2.0)

    def _ear_weight(self, e: dict) -> np.ndarray:
        X, Y = self.X, self.Y
        w = np.exp(-(((X - e["cx"]) / e["sx"]) ** 2 +
                     ((Y - e["cy"]) / e["sy"]) ** 2) / 2.0)
        w *= ((X > e["clip"][0]) & (X < e["clip"][1])).astype(np.float32)
        return blur_mask(w, 1.5)

    def _split_sparkles(self, alpha: np.ndarray):
        """Connected components of the yellow strokes -> RGBA sprites."""
        mask = alpha > 0.22
        h, w = mask.shape
        seen = np.zeros_like(mask, dtype=bool)
        comps = []
        for y in range(h):
            for x in range(w):
                if not mask[y, x] or seen[y, x]:
                    continue
                # flood fill (4-neighbour), mask is small
                stack = [(y, x)]
                seen[y, x] = True
                pts = []
                while stack:
                    yy, xx = stack.pop()
                    pts.append((yy, xx))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = yy + dy, xx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            stack.append((ny, nx))
                ys = [p[0] for p in pts]
                xs = [p[1] for p in pts]
                if len(pts) < 25:
                    continue
                # isolate this stroke: otherwise the padded crop catches a
                # corner of the neighbouring dash and shows a straight cut
                comp = np.zeros_like(mask, dtype=np.uint8)
                comp[np.array(ys), np.array(xs)] = 255
                comp = Image.fromarray(comp, "L")
                comp = comp.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
                comp = np.asarray(comp, dtype=np.float32) / 255.0
                pad = int(5 * S)
                y0, y1 = max(0, min(ys) - pad), min(h, max(ys) + pad + 1)
                x0, x1 = max(0, min(xs) - pad), min(w, max(xs) + pad + 1)
                a = alpha[y0:y1, x0:x1] * comp[y0:y1, x0:x1]
                # use the flat sparkle yellow for the whole sprite; the
                # extracted/anti-aliased edge colour would clip to white
                yellow = np.array([253, 206, 30], dtype=np.float32) / 255.0
                rgb = np.broadcast_to(yellow, a.shape + (3,))
                # keep the sprite premultiplied: avoids dark fringes when
                # PIL rotates/scales RGBA with transparent pixels
                rgba = np.dstack([rgb * a[..., None], a])
                sprite = Image.fromarray(to_u8(rgba), "RGBA")
                comps.append(dict(
                    sprite=sprite,
                    center=((x0 + x1) / 2.0 / S, (y0 + y1) / 2.0 / S),
                    bbox=(x0, y0, x1, y1),
                    n=len(pts),
                ))
        comps.sort(key=lambda c: (c["center"][1], c["center"][0]))
        return comps

    def sparkle_sprite(self, i: int) -> Image.Image:
        return self.sparkles[i]["sprite"]


# ---------------------------------------------------------------------------
# per-frame animation
# ---------------------------------------------------------------------------
def frame(scene: Scene, t: float) -> np.ndarray:
    base = scene.base
    X, Y = scene.X, scene.Y
    w = 2.0 * math.pi / DURATION
    bob_w = 2.0 * math.pi / 3.0

    # ---- head: slow breathing bob + tiny nod -----------------------------
    bob = -1.20 * (0.5 - 0.5 * math.cos(bob_w * t))
    tilt = math.radians(1.3) * math.sin(bob_w * t)
    sway = 0.38 * math.sin(bob_w * t + 1.05)

    cos_t, sin_t = math.cos(tilt), math.sin(tilt)
    px, py = HEAD_PIVOT
    vx = X - sway - px
    vy = Y - bob - py
    qx = px + cos_t * vx + sin_t * vy
    qy = py - sin_t * vx + cos_t * vy

    # ---- ears: quick, independent flicks ---------------------------------
    flick_l = (gauss(t, 1.28, 0.115) + 0.55 * gauss(t, 1.48, 0.105))
    flick_r = (gauss(t, 3.95, 0.115) + 0.55 * gauss(t, 4.15, 0.105))
    for weight, ear, ang_deg in (
        (scene.ear_l_w, EAR_L, -4.2 * flick_l),
        (scene.ear_r_w, EAR_R, 4.2 * flick_r),
    ):
        if abs(ang_deg) > 1e-5:
            a = math.radians(ang_deg)
            ca, sa = math.cos(a), math.sin(a)
            bx, by = ear["bx"], ear["by"]
            ex = bx + ca * (qx - bx) + sa * (qy - by)
            ey = by - sa * (qx - bx) + ca * (qy - by)
            qx = qx + weight * (ex - qx)
            qy = qy + weight * (ey - qy)

    # ---- happy-eye squint (two tiny blinks) -------------------------------
    blink = min(1.0, gauss(t, 2.52, 0.105) + 0.80 * gauss(t, 2.73, 0.100))
    if blink > 0.02:
        sc = 1.0 - 0.38 * blink
        for weight, (ex, ey) in ((scene.eye_l_w, EYE_L), (scene.eye_r_w, EYE_R)):
            ny = ey + (qy - ey) / sc
            qy = qy + weight * (ny - qy)
            nx = ex + (qx - ex) * (1.0 + 0.04 * blink)
            qx = qx + weight * (nx - qx)

    mix = scene.head_w
    mx = X + mix * (qx - X)
    my = Y + mix * (qy - Y)
    # chest follows a fraction of the head's bob; keeps the neck from stretching
    mx = mx - scene.body_w * sway * 0.35
    my = my - scene.body_w * bob * 0.35

    # ---- plant sway: a local rotation around the stem base ---------------
    angle = 2.0 * math.sin(w * t + 0.55) + 0.45 * math.sin(2 * math.pi * t / 2.0 + 1.05)
    ca, sa = math.cos(math.radians(-angle)), math.sin(math.radians(-angle))
    bx, by = PLANT_BASE
    pvx, pvy = mx - bx, my - by
    ppx = bx + ca * pvx + sa * pvy
    ppy = by - sa * pvx + ca * pvy
    pw = scene.foliage_w
    mx = mx + pw * (ppx - mx)
    my = my + pw * (ppy - my)

    out = bilinear(base, mx * S, my * S)

    # ---- sparkles: drift, rotate, twinkle --------------------------------
    for i, sp in enumerate(scene.sparkles):
        phase = i * 2.1
        dy = -2.2 * math.sin(2 * math.pi * t / 2.0 + phase) - 0.15 * math.sin(w * t + phase)
        dx = 0.8 * math.sin(2 * math.pi * t / 3.0 + phase * 1.6)
        ang = 8.0 * math.sin(2 * math.pi * t / 2.0 + phase + 0.8)
        scale = 1.0 + 0.12 * math.sin(2 * math.pi * t / 1.5 + phase)
        alpha = 0.86 + 0.14 * math.sin(2 * math.pi * t / 2.0 + phase + 1.7)
        spr = rotate_rgba(sp["sprite"], ang, scale, alpha)
        cx = (sp["center"][0] + dx) * S
        cy = (sp["center"][1] + dy) * S
        pos = (int(round(cx - spr.width / 2)), int(round(cy - spr.height / 2)))
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        layer.paste(spr, pos)
        p = np.asarray(layer, dtype=np.float32) / 255.0
        a = p[..., 3:4]
        out = out * (1 - a) + p[..., :3]

    # ---- star twinkle + soft glow ----------------------------------------
    pulse = 0.5 - 0.5 * math.cos(2 * math.pi * t / 2.0)
    cx, cy = scene.star_c
    d2 = (X - cx) ** 2 + (Y - cy) ** 2
    glow = np.exp(-d2 / (2 * 5.5 ** 2)) * (0.020 + 0.035 * pulse)
    out = out + glow[..., None] * scene.lid[..., None] * 0.8
    bright = scene.star_a[..., None] * (0.015 + 0.10 * pulse)
    out = out + bright

    # ---- sheen crossing the laptop lid -----------------------------------
    u = 0.78 * X + 0.63 * Y
    pos = ((t / 3.0) % 1.0) * 330.0 - 40.0
    band = np.exp(-((u - pos) / 20.0) ** 2) * 0.060
    out = out + band[..., None] * scene.lid[..., None]

    # ---- a warm, almost invisible breathing light ------------------------
    amb = 0.006 * (0.5 + 0.5 * math.sin(w * t - 0.7))
    out = out + amb * scene.lid[..., None] * 0.3

    return np.clip(out, 0.0, 1.0)


# ---------------------------------------------------------------------------
# rendering / encoding
# ---------------------------------------------------------------------------
def render_stills(scene: Scene) -> None:
    times = [0.0, 0.75, 1.3, 1.55, 2.6, 3.95, 5.0]
    sheet = Image.new("RGB", (W * 2, H * 4), (250, 248, 240))
    for i, t in enumerate(times):
        im = Image.fromarray(to_u8(frame(scene, t)), "RGB")
        im.save(ROOT / f"still_{t:.2f}.png")
        if i < 8:
            sheet.paste(im, ((i % 2) * W, (i // 2) * H))
    sheet.save(ROOT / "contact_sheet.png")
    print("wrote stills + contact_sheet.png")


def render_frames(scene: Scene) -> None:
    FRAMES.mkdir(exist_ok=True)
    for i in range(NFRAMES):
        t = i / FPS
        im = Image.fromarray(to_u8(frame(scene, t)), "RGB")
        im.save(FRAMES / f"frame_{i:04d}.png")
        if i % 10 == 0:
            print(f"  frame {i + 1}/{NFRAMES}")
    print("frames done")


def encode() -> None:
    pattern = str(FRAMES / "frame_%04d.png")
    # MP4 (best quality, small)
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS),
        "-i", pattern, "-c:v", "libx264", "-preset", "slow", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(OUT / "cat-typing.mp4"),
    ], check=True)

    # WebP (crisp, transparent-friendly, small)
    frames = [Image.open(FRAMES / f"frame_{i:04d}.png").convert("RGB")
              for i in range(NFRAMES)]
    frames[0].save(
        OUT / "cat-typing.webp", save_all=True, append_images=frames[1:],
        duration=int(round(1000 / FPS)), loop=0, quality=90, method=6,
    )

    # GIF, full size: one global palette, no dithering (flat art stays clean)
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS),
        "-i", pattern, "-filter_complex",
        "fps=20,scale=540:450:flags=lanczos,split[s0][s1];"
        "[s0]palettegen=max_colors=160:stats_mode=full[p];"
        "[s1][p]paletteuse=dither=none",
        "-loop", "0", str(OUT / "cat-typing.gif"),
    ], check=True)

    # small inline preview
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS),
        "-i", pattern, "-filter_complex",
        "fps=20,scale=360:300:flags=lanczos,split[s0][s1];"
        "[s0]palettegen=max_colors=96:stats_mode=diff[p];"
        "[s1][p]paletteuse=dither=none",
        "-loop", "0", str(OUT / "cat-typing-preview.gif"),
    ], check=True)

    # a nice poster frame (head up, ears flicking)
    Image.open(FRAMES / "frame_0033.png").save(OUT / "poster.png")
    print("encoded cat-typing.mp4 / .webp / .gif / -preview.gif + poster.png")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--still", action="store_true")
    ap.add_argument("--frames", action="store_true")
    ap.add_argument("--encode", action="store_true")
    ap.add_argument("--all", action="store_true")
    args = ap.parse_args()

    scene = Scene()
    print("sprite bboxes:", [(round(s["center"][0], 1), round(s["center"][1], 1), s["n"])
                             for s in scene.sparkles])
    print("star center:", tuple(round(v, 1) for v in scene.star_c))
    if args.still or args.all:
        render_stills(scene)
    if args.frames or args.all:
        render_frames(scene)
    if args.encode or args.all:
        encode()


if __name__ == "__main__":
    main()
