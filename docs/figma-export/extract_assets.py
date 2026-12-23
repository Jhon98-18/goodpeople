from PIL import Image
from pathlib import Path

root = Path(r"c:\personal_zz\code_ai\高效能认识")
week = Image.open(root / "docs/figma-export/figma-week.png").convert("RGBA")
dst = root / "app/src/static/illustrations/figma"
dst.mkdir(parents=True, exist_ok=True)


def knock_cream(im: Image.Image, tol: int = 18) -> Image.Image:
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if abs(r - 252) <= tol and abs(g - 249) <= tol and abs(b - 244) <= tol:
                px[x, y] = (r, g, b, 0)
            elif abs(r - 246) <= tol and abs(g - 244) <= tol and abs(b - 238) <= tol:
                px[x, y] = (r, g, b, 0)
    return im


def knock_black(im: Image.Image, thresh: int = 28) -> Image.Image:
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r <= thresh and g <= thresh and b <= thresh:
                px[x, y] = (r, g, b, 0)
    return im


# 带到下周 icon, tight crop from visual
copy = week.crop((612, 248, 652, 292))
copy = knock_cream(copy, 22)
bbox = copy.getbbox()
if bbox:
    copy = copy.crop(bbox)
copy = copy.resize((copy.width * 4, copy.height * 4), Image.Resampling.NEAREST)
copy.save(dst / "icon-copy-week.png")
copy.save(root / "docs/figma-export/crops/extract-copy.png")
print("copy", copy.size)

# circular check
check = week.crop((668, 1288, 724, 1344))
check.save(root / "docs/figma-export/crops/extract-check-raw.png")
print("check crop saved", check.size)

# sleeping cat from Figma raw asset
cat = Image.open(dst / "sleeping-cat.png").convert("RGBA")
cat = knock_black(cat, 32)
bbox = cat.getbbox()
if bbox:
    cat = cat.crop(bbox)
cat.save(dst / "sleeping-cat.png")
print("cat", cat.size, "bbox", bbox)
