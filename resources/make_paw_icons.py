"""生成应用图标：暖橙渐变圆角底 + 白色描边爪印（与首页左上角标志一致，略微倾斜）。"""
from PIL import Image, ImageDraw
import math
import os

RES = os.path.join(os.path.dirname(__file__), "..", "android", "app", "src", "main", "res")
DENSITIES = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
TOP = (255, 168, 96)
BOTTOM = (229, 104, 42)
STROKE = 0.047  # 相对画布宽度的描边


def gradient(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(int(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
    return img


def bezier(p0, p1, p2, p3, steps=40):
    points = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1 - t
        x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0]
        y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1]
        points.append((x, y))
    return points


def pad_outline():
    """肉垫轮廓：左下鼓、右上收，像真实爪垫的豆形。"""
    start = (0.300, 0.470)
    curve1 = bezier(start, (0.230, 0.550), (0.240, 0.700), (0.360, 0.752))
    curve2 = bezier((0.360, 0.752), (0.480, 0.800), (0.568, 0.722), (0.566, 0.628))
    curve3 = bezier((0.566, 0.628), (0.558, 0.598), (0.534, 0.590), (0.514, 0.605))
    curve4 = bezier((0.514, 0.605), (0.536, 0.582), (0.541, 0.548), (0.520, 0.520))
    curve5 = bezier((0.520, 0.520), (0.494, 0.492), (0.415, 0.452), (0.315, 0.470))
    points = curve1 + curve2[1:] + curve3[1:] + curve4[1:] + curve5[1:]
    # 掌垫整体略收，比例更接近参考图
    cx, cy = 0.40, 0.62
    return [(cx + (x - cx) * 0.9, cy + (y - cy) * 0.9) for x, y in points]


def draw_paw(layer_size):
    layer = Image.new("RGBA", (layer_size, layer_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    stroke = max(3, int(layer_size * STROKE))

    pad = [(x * layer_size, y * layer_size) for x, y in pad_outline()]
    draw.line(pad + [pad[0], pad[1], pad[2]], fill=(255, 255, 255, 255), width=stroke, joint="curve")
    # 闭合处补一个圆点，避免平头端点留下缺口
    join = stroke * 0.62
    draw.ellipse([pad[0][0] - join, pad[0][1] - join, pad[0][0] + join, pad[0][1] + join],
                 fill=(255, 255, 255, 255))

    for cx, cy, r in [(0.505, 0.300, 0.058), (0.650, 0.390, 0.056), (0.678, 0.552, 0.056)]:
        box = [
            (cx - r) * layer_size, (cy - r) * layer_size,
            (cx + r) * layer_size, (cy + r) * layer_size,
        ]
        draw.ellipse(box, outline=(255, 255, 255, 255), width=stroke)

    return layer.rotate(14, resample=Image.BICUBIC, center=(layer_size / 2, layer_size / 2))


def rounded_mask(size, radius_ratio):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=255
    )
    return mask


def circle_mask(size):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    return mask


def render(size, mask, paw_ratio=0.86):
    scale = 6
    big = size * scale
    composed = gradient(big).convert("RGBA")
    paw = draw_paw(int(big * paw_ratio))
    offset = (big - paw.width) // 2
    composed.alpha_composite(paw, (offset, offset))
    composed.putalpha(mask.resize((big, big), Image.LANCZOS))
    return composed.resize((size, size), Image.LANCZOS)


def render_foreground(size, paw_ratio=0.80):
    scale = 6
    big = size * scale
    paw = draw_paw(int(big * paw_ratio))
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    offset = (big - paw.width) // 2
    canvas.alpha_composite(paw, (offset, offset))
    return canvas.resize((size, size), Image.LANCZOS)


def save(img, *parts):
    path = os.path.join(RES, *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


for name, size in DENSITIES.items():
    save(render(size, rounded_mask(size, 0.225)), f"mipmap-{name}", "ic_launcher.png")
    save(render(size, circle_mask(size)), f"mipmap-{name}", "ic_launcher_round.png")
    save(render_foreground(size), f"mipmap-{name}", "ic_launcher_foreground.png")

preview = Image.new("RGBA", (400, 200), (253, 243, 231, 255))
preview.alpha_composite(render(192, rounded_mask(192, 0.225)), (4, 4))
preview.alpha_composite(render(192, circle_mask(192)), (204, 4))
preview.save(os.path.join(os.path.dirname(__file__), "icon-preview.png"))
print("OK")



