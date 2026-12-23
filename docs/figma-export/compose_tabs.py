from io import BytesIO
from pathlib import Path

import cairosvg
from PIL import Image, ImageDraw

src = Path(r"c:\personal_zz\code_ai\高效能认识\docs\figma-export")
dst = Path(r"c:\personal_zz\code_ai\高效能认识\app\src\static\tab")
static_svg = Path(r"c:\personal_zz\code_ai\高效能认识\app\src\static\illustrations\figma")

ICONS = {
    "week": src / "tab-week.svg",
    "today": src / "tab-today.svg",
    "roles": src / "tab-roles.svg",
}

# Figma unselected stroke colors (do not use #888888 for icon glyphs).
IDLE_COLORS = {
    "week": "#5F5A52",
    "today": "#5F5A52",
    "roles": "#5F5A52",
}
ACTIVE_COLOR = "#7E9A6A"
# Native tabBar scales 81px PNG to 24px. Selected state is line icon + tiny dot.
DOT_R = 3
DOT_FILL = (126, 154, 106, 255)  # #7E9A6A


def recolor(svg_text: str, color: str) -> str:
    for old in ("#5E5B52", "#5F5A52", "#48563D", "#888888", "#506747", "#7E9A6A"):
        svg_text = svg_text.replace(old, color)
    return svg_text


def raster(svg_path: Path, color: str, size: int = 96) -> Image.Image:
    svg = recolor(svg_path.read_text(encoding="utf-8"), color)
    png = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=size, output_height=size)
    return Image.open(BytesIO(png)).convert("RGBA")


def fit_icon(im: Image.Image, size: int = 81, pad: int = 16) -> Image.Image:
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    im.thumbnail((size - pad * 2, size - pad * 2), Image.Resampling.LANCZOS)
    x = (size - im.width) // 2
    y = (size - im.height) // 2
    canvas.paste(im, (x, y), im)
    return canvas


def with_dot(icon: Image.Image, size: int = 81) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(icon)
    draw = ImageDraw.Draw(canvas)
    cx = size // 2
    cy = size - DOT_R - 2
    draw.ellipse([cx - DOT_R, cy - DOT_R, cx + DOT_R, cy + DOT_R], fill=DOT_FILL)
    return canvas


dst.mkdir(parents=True, exist_ok=True)
static_svg.mkdir(parents=True, exist_ok=True)

for name, svg_path in ICONS.items():
    (static_svg / f"tab-{name}.svg").write_text(svg_path.read_text(encoding="utf-8"), encoding="utf-8")
    idle = fit_icon(raster(svg_path, IDLE_COLORS[name]))
    active = with_dot(fit_icon(raster(svg_path, ACTIVE_COLOR), pad=14))
    idle.save(dst / f"{name}.png")
    active.save(dst / f"{name}-active.png")
    idle.save(dst / f"{name}-dark.png")
    active.save(dst / f"{name}-active-dark.png")
    print(name, (dst / f"{name}.png").stat().st_size, (dst / f"{name}-active.png").stat().st_size)
