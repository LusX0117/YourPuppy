"""把原始插画切成 Android 需要的各尺寸启动图标。

- mipmap-*/ic_launcher.png     传统方形图标（带暖橙圆角底）
- mipmap-*/ic_launcher_round.png 圆形图标
- mipmap-*/ic_launcher_foreground.png 自适应图标前景（透明底、留安全边距）
"""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "icon-source.png"
RES = ROOT.parent / "android" / "app" / "src" / "main" / "res"

TOP = (246, 156, 78)
BOTTOM = (235, 118, 52)

DENSITIES = {
    "mdpi": 1.0,
    "hdpi": 1.5,
    "xhdpi": 2.0,
    "xxhdpi": 3.0,
    "xxxhdpi": 4.0,
}


def load_puppy(size: int) -> Image.Image:
    img = Image.open(SRC).convert("RGBA")
    box = img.getbbox()
    if box:
        img = img.crop(box)
    scale = size / max(img.size)
    img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS)
    return img


def gradient(size: int) -> Image.Image:
    base = Image.new("RGB", (1, size))
    for y in range(size):
        t = y / max(1, size - 1)
        base.putpixel(
            (0, y),
            (
                round(TOP[0] + (BOTTOM[0] - TOP[0]) * t),
                round(TOP[1] + (BOTTOM[1] - TOP[1]) * t),
                round(TOP[2] + (BOTTOM[2] - TOP[2]) * t),
            ),
        )
    return base.resize((size, size))


def legacy(size: int, rounded: bool = True) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    radius = round(size * 0.22) if rounded else 0
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    canvas.paste(gradient(size), (0, 0), mask)

    puppy = load_puppy(round(size * 0.88))
    # 稍微上移，给下巴留一点呼吸空间，同时保证耳朵不被切掉
    x = (size - puppy.width) // 2
    y = round((size - puppy.height) / 2 - size * 0.005)
    canvas.alpha_composite(puppy, (max(0, x), max(0, y)))
    return canvas


def round_icon(size: int) -> Image.Image:
    square = legacy(size, rounded=False)
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(square, (0, 0), mask)
    return out


def foreground(size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    # 自适应图标安全区约为中心 66/108，这里留得更保守一点
    puppy = load_puppy(round(size * 0.60))
    x = (size - puppy.width) // 2
    y = round((size - puppy.height) / 2)
    canvas.alpha_composite(puppy, (x, y))
    return canvas


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG", optimize=True)


def main() -> None:
    # 统一按 4x 渲染再缩小，边缘更干净
    master_legacy = legacy(1024)
    master_round = round_icon(1024)
    master_fg = foreground(1024)

    for name, scale in DENSITIES.items():
        folder = RES / f"mipmap-{name}"
        save(master_legacy.resize((round(48 * scale),) * 2, Image.LANCZOS), folder / "ic_launcher.png")
        save(master_round.resize((round(48 * scale),) * 2, Image.LANCZOS), folder / "ic_launcher_round.png")
        save(master_fg.resize((round(108 * scale),) * 2, Image.LANCZOS), folder / "ic_launcher_foreground.png")

    save(master_legacy, ROOT / "preview-icon.png")
    print("icons written")


if __name__ == "__main__":
    main()

