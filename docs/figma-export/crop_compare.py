from PIL import Image
from pathlib import Path

fig = Image.open(r"c:\personal_zz\code_ai\高效能认识\docs\figma-export\figma-week.png").convert("RGBA")
live = Image.open(r"C:\Users\17988\AppData\Local\Temp\cursor\screenshots\cmp-week.png").convert("RGBA")
out = Path(r"c:\personal_zz\code_ai\高效能认识\docs\figma-export\crops")
out.mkdir(parents=True, exist_ok=True)

print("fig", fig.size, "live", live.size)

# Figma 780x1688 crops (approx from visual)
fig_crops = {
    "fig-weather": (600, 90, 760, 230),
    "fig-chevrons": (40, 230, 200, 310),
    "fig-copy": (560, 230, 750, 310),
    "fig-dates": (40, 330, 740, 500),
    "fig-hero-cat": (470, 680, 750, 980),
    "fig-role-avatar": (70, 1080, 150, 1160),
    "fig-check": (640, 1180, 740, 1280),
    "fig-plus": (640, 1360, 740, 1460),
    "fig-tabs": (40, 1520, 740, 1660),
}
for name, box in fig_crops.items():
    fig.crop(box).save(out / f"{name}.png")

# Live screenshot is smaller; crop proportional
lw, lh = live.size
sx, sy = lw / 780, lh / 1688
# live screenshot includes browser chrome? cmp-week was 536x1190 last time; check
print("live scale vs 780", lw / 780)

live_crops = {
    "live-weather": (int(400 * lw / 536), int(70 * lh / 1190), int(530 * lw / 536), int(180 * lh / 1190)),
    "live-chevrons": (int(10 * lw / 536), int(160 * lh / 1190), int(160 * lw / 536), int(230 * lh / 1190)),
    "live-copy": (int(370 * lw / 536), int(160 * lh / 1190), int(530 * lw / 536), int(230 * lh / 1190)),
    "live-dates": (int(10 * lw / 536), int(250 * lh / 1190), int(526 * lw / 536), int(380 * lh / 1190)),
    "live-hero-cat": (int(300 * lw / 536), int(430 * lh / 1190), int(526 * lw / 536), int(680 * lh / 1190)),
    "live-role-avatar": (int(30 * lw / 536), int(740 * lh / 1190), int(100 * lw / 536), int(810 * lh / 1190)),
    "live-check": (int(440 * lw / 536), int(830 * lh / 1190), int(520 * lw / 536), int(910 * lh / 1190)),
    "live-plus": (int(440 * lw / 536), int(960 * lh / 1190), int(520 * lw / 536), int(1040 * lh / 1190)),
    "live-tabs": (int(10 * lw / 536), int(1080 * lh / 1190), int(526 * lw / 536), int(1185 * lh / 1190)),
}
for name, box in live_crops.items():
    live.crop(box).save(out / f"{name}.png")
print("wrote", out)
