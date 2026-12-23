from PIL import Image

im = Image.open(r"c:\personal_zz\code_ai\高效能认识\docs\figma-export\figma-week.png").convert("RGB")
w, h = im.size
print("size", w, h)

# print a coarse map of top-right
print("top-right samples")
for y in range(70, 240, 10):
    row = []
    for x in range(560, 770, 10):
        r, g, b = im.getpixel((x, y))
        row.append(f"{r:02X}{g:02X}{b:02X}")
    print(y, " ".join(row))

print("--- check region ---")
for y in range(1120, 1320, 8):
    row = []
    for x in range(600, 750, 8):
        r, g, b = im.getpixel((x, y))
        row.append(f"{r:02X}{g:02X}{b:02X}")
    print(y, " ".join(row[:12]))
