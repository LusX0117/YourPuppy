"""从用户确认的爪印原图生成全套 Android 图标资源。

原图 384x384，左上角带 “AI生成” 水印，外圈为白色背景。
处理思路：
1. 用二次多项式拟合橙色渐变背景（排除爪印与水印区域），重建完整方形渐变；
2. 从原图提取白色爪印的 alpha 通道；
3. 合成全出血方形图标、圆形图标、自适应图标前景/背景。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RES = Path(__file__).parent
SRC = RES / "icon-source-raw.png"
OUT = Path(__file__).parent.parent / "android" / "app" / "src" / "main" / "res"

WATERMARK = (0, 0, 62, 32)  # x0, y0, x1, y1（384 坐标系）


def load_src() -> np.ndarray:
    return np.asarray(Image.open(SRC).convert("RGB"), dtype=np.float64)


def outside_mask(rgb: np.ndarray) -> np.ndarray:
    """从四角泛洪，找出图标圆角外的纯白背景。"""
    h, w, _ = rgb.shape
    light = rgb.min(axis=2) > 232
    seen = np.zeros((h, w), dtype=bool)
    stack = [(0, 0), (0, w - 1), (h - 1, 0), (h - 1, w - 1)]
    while stack:
        y, x = stack.pop()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not light[y, x]:
            continue
        seen[y, x] = True
        stack.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    return seen


def paw_alpha(rgb: np.ndarray) -> np.ndarray:
    """白色描边 -> alpha，橙色背景与圆角外白底 -> 0。"""
    m = rgb.min(axis=2)
    a = np.clip((m - 170.0) / 55.0, 0.0, 1.0)
    out = outside_mask(rgb)
    # 圆角边缘的抗锯齿像素会残留白点，向外扩两像素一并清掉
    grown = out.copy()
    for _ in range(2):
        shifted = grown.copy()
        shifted[1:, :] |= grown[:-1, :]
        shifted[:-1, :] |= grown[1:, :]
        shifted[:, 1:] |= grown[:, :-1]
        shifted[:, :-1] |= grown[:, 1:]
        grown = shifted
    a[grown] = 0.0
    x0, y0, x1, y1 = WATERMARK
    a[y0:y1, x0:x1] = 0.0
    return a


def fit_background(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    h, w, _ = rgb.shape
    yy, xx = np.mgrid[0:h, 0:w]
    x = xx / (w - 1) * 2 - 1
    y = yy / (h - 1) * 2 - 1
    terms = np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], axis=-1)

    valid = alpha < 0.05
    x0, y0, x1, y1 = WATERMARK
    valid[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2] = False
    # 外圈白底不参与拟合
    valid &= rgb.min(axis=2) < 160

    A = terms[valid]
    out = np.zeros_like(rgb)
    residual = []
    for c in range(3):
        b = rgb[..., c][valid]
        coef, *_ = np.linalg.lstsq(A, b, rcond=None)
        pred = terms @ coef
        out[..., c] = pred
        residual.append(float(np.sqrt(np.mean((A @ coef - b) ** 2))))
    print("background fit residual RGB:", [round(r, 2) for r in residual])
    return np.clip(out, 0, 255)


def upscale(arr: np.ndarray, size: int, mode: str) -> np.ndarray:
    if arr.ndim == 2:
        img = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), "L")
        img = img.resize((size, size), Image.LANCZOS)
        return np.asarray(img, dtype=np.float64) / 255.0
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    img = img.resize((size, size), Image.LANCZOS)
    return np.asarray(img, dtype=np.float64)


def compose(bg: np.ndarray, alpha: np.ndarray) -> Image.Image:
    a = alpha[..., None]
    rgb = bg * (1 - a) + 255.0 * a
    return Image.fromarray(np.clip(rgb + 0.5, 0, 255).astype(np.uint8), "RGB")


def circle_mask(size: int) -> np.ndarray:
    ss = 4
    img = Image.new("L", (size * ss, size * ss), 0)
    ImageDraw.Draw(img).ellipse((0, 0, size * ss - 1, size * ss - 1), fill=255)
    img = img.resize((size, size), Image.LANCZOS)
    return np.asarray(img, dtype=np.float64) / 255.0


def place_paw(alpha: np.ndarray, canvas: int, scale: float) -> np.ndarray:
    """把爪印按 bbox 缩放并居中到 canvas 的透明画布。"""
    ys, xs = np.nonzero(alpha > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    crop = alpha[y0:y1, x0:x1]
    h, w = crop.shape
    target_w = canvas * scale
    target_h = target_w * h / w
    img = Image.fromarray((crop * 255).astype(np.uint8), "L").resize(
        (int(round(target_w)), int(round(target_h))), Image.LANCZOS
    )
    out = np.zeros((canvas, canvas), dtype=np.float64)
    ox = (canvas - img.width) // 2
    oy = (canvas - img.height) // 2
    out[oy:oy + img.height, ox:ox + img.width] = np.asarray(img, dtype=np.float64) / 255.0
    return out


def main():
    rgb = load_src()
    alpha = paw_alpha(rgb)
    bg = fit_background(rgb, alpha)

    size = 1024
    bg_big = upscale(bg, size, "RGB")
    a_big = upscale(alpha, size, "L")

    icon = compose(bg_big, a_big)
    RES.mkdir(exist_ok=True)
    icon.save(RES / "icon-1024.png")

    # 预览：左上角水印区域放大，确认已彻底清除
    icon.crop((0, 0, 200, 110)).resize((800, 440), Image.NEAREST).save(RES / "_wm_check.png")

    # 圆形版本
    round_img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    round_img.paste(icon, (0, 0), Image.fromarray((circle_mask(size) * 255).astype(np.uint8), "L"))
    round_img.save(RES / "icon-round-1024.png")

    # 自适应图标前景（白色爪印，透明底，占 60% 安全区）
    fg_alpha = place_paw(a_big, size, 0.46)
    fg = np.zeros((size, size, 4), dtype=np.uint8)
    fg[..., :3] = 255
    fg[..., 3] = (fg_alpha * 255).astype(np.uint8)
    Image.fromarray(fg, "RGBA").save(RES / "icon-foreground-1024.png")

    bg_only = Image.fromarray(np.clip(bg_big + 0.5, 0, 255).astype(np.uint8), "RGB")
    bg_only.save(RES / "icon-background-1024.png")

    densities = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for name, scale in densities.items():
        folder = OUT / f"mipmap-{name}"
        folder.mkdir(parents=True, exist_ok=True)
        s = int(48 * scale)
        icon.resize((s, s), Image.LANCZOS).save(folder / "ic_launcher.png", optimize=True)
        round_img.resize((s, s), Image.LANCZOS).save(folder / "ic_launcher_round.png", optimize=True)

        fs = int(108 * scale)
        Image.fromarray(fg, "RGBA").resize((fs, fs), Image.LANCZOS).save(
            folder / "ic_launcher_foreground.png", optimize=True
        )
        bg_only.resize((fs, fs), Image.LANCZOS).save(
            folder / "ic_launcher_background.png", optimize=True
        )

    # 512 商店图
    icon.resize((512, 512), Image.LANCZOS).save(RES / "icon-512.png", optimize=True)

    # 预览拼图：圆形 / 方形 / 自适应（圆遮罩）
    preview = Image.new("RGB", (size + 40 + 512 + 40 + 512, 640), (245, 240, 235))
    preview.paste(icon.resize((512, 512), Image.LANCZOS), (40, 64))
    m = Image.fromarray((circle_mask(512) * 255).astype(np.uint8), "L")
    preview.paste(round_img.resize((512, 512), Image.LANCZOS), (592, 64), m)
    preview.save(RES / "icon-final-preview.png")
    print("done")


if __name__ == "__main__":
    main()

