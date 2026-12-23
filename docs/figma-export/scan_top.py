from PIL import Image
from collections import Counter

im = Image.open(r"c:\personal_zz\code_ai\高效能认识\docs\figma-export\figma-week.png").convert("RGB")
print(im.size, im.getpixel((700, 140)), im.getpixel((100, 140)))
# find any non-cream in top 280
hits = []
for y in range(0, 280):
    for x in range(0, 780):
        r, g, b = im.getpixel((x, y))
        if abs(r - 252) > 8 or abs(g - 249) > 8 or abs(b - 244) > 8:
            hits.append((x, y, r, g, b))
print("noncream top280", len(hits))
if hits:
    xs = [h[0] for h in hits]; ys = [h[1] for h in hits]
    print("bbox", min(xs), min(ys), max(xs), max(ys))
    print("sample", hits[0], hits[len(hits)//2], hits[-1])

# unique-ish colors top right
c = Counter()
for y in range(80, 240):
    for x in range(560, 770):
        c[im.getpixel((x, y))] += 1
print("topright colors", c.most_common(8))
