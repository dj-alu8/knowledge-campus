"""Natural Earth SR_50M 地形陰影（公有領域）→ 地圖投影（Miller）的灰階 WebP。需要 Pillow。
用法：python scripts/history/relief.py"""
import math
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
W, LAT_TOP, LAT_BOTTOM = 3000, 84.0, -58.0
miller = lambda lat: 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))
inverse = lambda y: math.degrees(2.5 * (math.atan(math.exp(0.8 * y)) - math.pi / 4))

src = Image.open('.geo-cache/SR_50M.tif').convert('L').resize((W, W // 2), Image.LANCZOS)
top, bottom = miller(LAT_TOP), miller(LAT_BOTTOM)
H = round(W * (top - bottom) / (2 * math.pi))
out = Image.new('L', (W, H))
for row in range(H):
    lat = inverse(top - (top - bottom) * (row + 0.5) / H)
    y = min(W // 2 - 1, int((90 - lat) / 180 * (W // 2)))
    out.paste(src.crop((0, y, W, y + 1)), (0, row))
out.save('public/history/relief.webp', quality=52, method=6)
print(W, H)
