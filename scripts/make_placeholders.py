"""Create elegant placeholder photos for the gallery.

Replace public/images/photo1.jpg ... photo6.jpg with real photographs later.
Run: python scripts/make_placeholders.py
"""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "public" / "fonts"
OUT = ROOT / "public" / "images"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 1500, 1000
PALETTES = [
    ((10, 6, 30), (58, 16, 62), (255, 111, 159)),
    ((5, 9, 28), (22, 22, 80), (243, 194, 122)),
    ((18, 6, 26), (82, 22, 54), (255, 170, 190)),
    ((5, 12, 30), (20, 40, 82), (150, 140, 255)),
    ((20, 8, 24), (92, 32, 48), (255, 200, 140)),
    ((7, 6, 34), (46, 20, 96), (255, 130, 170)),
]


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / name), size)


def spaced_text(draw: ImageDraw.ImageDraw, xy, text, fnt, fill, tracking=6):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill)
        x += draw.textlength(ch, font=fnt) + tracking
    return x


def heart_points(cx, cy, scale, n=180):
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * scale, cy - y * scale))
    return pts


def make(index: int, top, bottom, accent):
    random.seed(40 + index)
    img = Image.new("RGB", (W, H), top)
    px = img.load()
    for y in range(H):
        t = y / (H - 1)
        for x in range(W):
            u = x / (W - 1)
            wave = 0.5 + 0.5 * math.sin((u * 1.7 + t * 1.1) * math.pi * 1.2 + index)
            r = top[0] + (bottom[0] - top[0]) * (0.65 * t + 0.35 * wave)
            g = top[1] + (bottom[1] - top[1]) * (0.65 * t + 0.35 * wave)
            b = top[2] + (bottom[2] - top[2]) * (0.65 * t + 0.35 * wave)
            px[x, y] = (int(r), int(g), int(b))

    # Soft nebula glows.
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for _ in range(9):
        cx = random.randint(80, W - 80)
        cy = random.randint(80, H - 80)
        rad = random.randint(120, 380)
        a = random.randint(18, 48)
        col = accent if random.random() > 0.35 else (150, 110, 255)
        gd.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(*col, a))
    glow = glow.filter(ImageFilter.GaussianBlur(80))
    img = Image.alpha_composite(img.convert("RGBA"), glow)

    # Bokeh.
    bokeh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bokeh)
    for _ in range(34):
        cx = random.randint(0, W)
        cy = random.randint(0, H)
        rad = random.randint(4, 26)
        col = random.choice([accent, (255, 225, 200), (200, 170, 255)])
        bd.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=(*col, random.randint(14, 42)))
    bokeh = bokeh.filter(ImageFilter.GaussianBlur(5))
    img = Image.alpha_composite(img, bokeh)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    # Vignette frame.
    for i, inset in enumerate((54, 70, 92)):
        alpha = (120, 150, 40)[i]
        d.rectangle((inset, inset, W - inset, H - inset), outline=(243, 200, 150, alpha), width=2 if i == 0 else 1)

    # Heart ornament in a halo.
    cx, cy = W // 2, 395
    d.ellipse((cx - 150, cy - 150, cx + 150, cy + 150), fill=(10, 4, 22, 70), outline=(255, 214, 170, 90), width=2)
    d.ellipse((cx - 176, cy - 176, cx + 176, cy + 176), outline=(255, 214, 170, 45), width=1)
    hpts = heart_points(cx, cy + 6, 4.0)
    d.polygon(hpts, fill=(*accent, 235))
    hl = heart_points(cx - 26, cy - 24, 1.0)
    d.polygon(hl, fill=(255, 255, 255, 80))

    # Text.
    f_script = font("GreatVibes-Regular.ttf", 108)
    f_cinzel = font("Cinzel.ttf", 30)
    f_small = font("Manrope.ttf", 21)
    title = "a memory goes here"
    tw = d.textlength(title, font=f_script)
    d.text(((W - tw) / 2, 555), title, font=f_script, fill=(255, 240, 230, 242))

    label = f"PHOTO {index:02d}"
    lw = sum(d.textlength(c, font=f_cinzel) + 9 for c in label) - 9
    spaced_text(d, ((W - lw) / 2, 722), label, f_cinzel, (255, 214, 170, 230), tracking=9)

    sub = f"replace with  /images/photo{index}.jpg"
    sw = d.textlength(sub, font=f_small)
    d.text(((W - sw) / 2, 780), sub, font=f_small, fill=(240, 225, 240, 150))

    img = Image.alpha_composite(img, overlay).convert("RGB")
    out = OUT / f"photo{index}.jpg"
    img.save(out, "JPEG", quality=90, optimize=True, progressive=True)
    print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    for i, palette in enumerate(PALETTES, start=1):
        make(i, *palette)
