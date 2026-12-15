"""预览：幼儿简笔画风格的三趾狗爪图标（只出预览，确认后再替换应用图标）。"""
from PIL import Image, ImageDraw
import os

SIZE = 1024
TOP = (255, 170, 98)
BOTTOM = (230, 104, 42)
STROKE = 0.052
OUT = os.path.join(os.path.dirname(__file__), "paw-round-preview.png")


def gradient(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
    return img


def paw_layer(size):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w = int(size * STROKE)

    # 大圆肉垫
    cx, cy, rx, ry = 0.420 * size, 0.660 * size, 0.158 * size, 0.138 * size
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=(255, 255, 255, 255), width=w)

    # 三个圆脚趾：左、上、右
    for tx, ty, r in [(0.395, 0.365, 0.064), (0.545, 0.425, 0.065), (0.665, 0.545, 0.063)]:
        x, y, rr = tx * size, ty * size, r * size
        d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=(255, 255, 255, 255), width=w)

    return layer.rotate(10, resample=Image.BICUBIC, center=(size / 2, size / 2))


def rounded_mask(size, ratio):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * ratio), fill=255)
    return mask


def main():
    big = SIZE * 2
    base = gradient(big).convert("RGBA")
    paw = paw_layer(big)
    base.alpha_composite(paw)
    base.putalpha(rounded_mask(big, 0.225))
    icon = base.resize((SIZE, SIZE), Image.LANCZOS)

    canvas = Image.new("RGBA", (SIZE + 80, SIZE + 80), (253, 243, 231, 255))
    canvas.alpha_composite(icon, (40, 40))
    canvas.resize((640, 640), Image.LANCZOS).save(OUT)
    print("OK")


if __name__ == "__main__":
    main()





