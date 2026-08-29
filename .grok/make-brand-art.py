#!/usr/bin/env python3
"""Procedural TeraFaza share-card art (gen tools quota-blocked)."""
from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

VOID = (11, 16, 24)
SLATE = (20, 28, 40)
CREAM = (232, 228, 216)
STEEL = (139, 147, 160)
MOSS = (109, 154, 106)
MOSS_DEEP = (72, 110, 74)
SLATE_LIT = (32, 44, 62)
CREAM_DIM = (196, 190, 176)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_NARROW = "/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

OUT_OG = Path("/workspace/.grok/og-raw.png")
OUT_BANNER = Path("/workspace/.grok/x-banner-raw.png")


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sky(w, h, moon_xy, moon_r):
    arr = np.zeros((h, w, 3), dtype=np.float32)
    yy, xx = np.mgrid[0:h, 0:w]
    # vertical night gradient
    t = yy / max(h - 1, 1)
    for i in range(3):
        arr[:, :, i] = VOID[i] * (1 - t) + SLATE[i] * t * 0.55
    # moon glow
    mx, my = moon_xy
    dist = np.sqrt((xx - mx) ** 2 + (yy - my) ** 2)
    glow = np.clip(1.0 - dist / (moon_r * 6.5), 0, 1) ** 2
    glow_col = np.array([210, 214, 200], dtype=np.float32)
    arr += glow[:, :, None] * glow_col * 0.22
    # horizon moss haze
    haze = np.clip((yy - h * 0.55) / (h * 0.45), 0, 1) ** 1.4
    moss = np.array(MOSS, dtype=np.float32)
    arr += haze[:, :, None] * moss * 0.07
    return np.clip(arr, 0, 255).astype(np.uint8)


def add_stars(arr, n, seed):
    rng = np.random.default_rng(seed)
    h, w = arr.shape[:2]
    xs = rng.integers(0, w, n)
    ys = rng.integers(0, int(h * 0.62), n)
    br = rng.integers(90, 230, n)
    sz = rng.choice([1, 1, 1, 2], n)
    out = arr.copy()
    for x, y, b, s in zip(xs, ys, br, sz):
        out[y : y + s, x : x + s] = (
            np.clip(out[y : y + s, x : x + s].astype(np.int16) + b // 3, 0, 255)
        ).astype(np.uint8)
        out[y, x] = (min(255, b), min(255, b), min(255, int(b * 0.92)))
    return out


def add_grain(im: Image.Image, amount=12, seed=7):
    rng = np.random.default_rng(seed)
    a = np.array(im, dtype=np.int16)
    noise = rng.integers(-amount, amount + 1, a.shape[:2], dtype=np.int16)
    a[:, :, :3] = np.clip(a[:, :, :3] + noise[:, :, None], 0, 255)
    return Image.fromarray(a.astype(np.uint8))


def vignette(im: Image.Image, strength=0.42):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx / (w - 1) - 0.5) * 2
    ny = (yy / (h - 1) - 0.5) * 2
    r = np.sqrt(nx**2 + ny**2 * 1.15)
    v = 1.0 - np.clip((r - 0.55) / 0.9, 0, 1) * strength
    a = np.array(im, dtype=np.float32)
    a[:, :, :3] *= v[:, :, None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def draw_moon(draw: ImageDraw.ImageDraw, cx, cy, r):
    # glow discs
    for i, alpha in ((int(r * 2.2), 18), (int(r * 1.5), 28), (int(r * 1.15), 40)):
        bbox = [cx - i, cy - i, cx + i, cy + i]
        draw.ellipse(bbox, fill=(*CREAM, alpha))
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*CREAM, 235))
    # quiet craters
    draw.ellipse([cx - r * 0.35, cy - r * 0.15, cx - r * 0.05, cy + r * 0.12], fill=(*CREAM_DIM, 70))
    draw.ellipse([cx + r * 0.15, cy + r * 0.2, cx + r * 0.42, cy + r * 0.42], fill=(*CREAM_DIM, 50))


def iso_quad(cx, cy, hw, hh, lift):
    """Isometric top face: diamond centered at (cx, cy-lift)."""
    return [
        (cx, cy - hh - lift),
        (cx + hw, cy - lift),
        (cx, cy + hh - lift),
        (cx - hw, cy - lift),
    ]


def draw_block(draw, cx, cy, hw, hh, thick, top, left, right):
    top_pts = iso_quad(cx, cy, hw, hh, thick)
    left_pts = [
        top_pts[3],
        top_pts[2],
        (top_pts[2][0], top_pts[2][1] + thick),
        (top_pts[3][0], top_pts[3][1] + thick),
    ]
    right_pts = [
        top_pts[1],
        top_pts[2],
        (top_pts[2][0], top_pts[2][1] + thick),
        (top_pts[1][0], top_pts[1][1] + thick),
    ]
    draw.polygon(left_pts, fill=left)
    draw.polygon(right_pts, fill=right)
    draw.polygon(top_pts, fill=top)
    # thin lit edge along the right ridge
    draw.line([top_pts[0], top_pts[1]], fill=lerp(top, CREAM, 0.35), width=max(2, int(hw * 0.02)))


def terrace_stack(draw, origin, scale=1.0):
    ox, oy = origin
    # concentric ziggurat — each phase sits on the one below
    levels = [
        (230, 82, 36, 0, 0),
        (176, 62, 32, 0, 26),
        (124, 44, 28, 0, 48),
        (78, 28, 24, 0, 66),
        (40, 15, 20, 0, 80),
    ]
    tops = [
        lerp(SLATE, MOSS, 0.55),
        lerp(MOSS, SLATE_LIT, 0.25),
        MOSS,
        lerp(MOSS, CREAM, 0.12),
        lerp(MOSS, CREAM, 0.22),
    ]
    lefts = [VOID, lerp(VOID, SLATE, 0.55), SLATE, lerp(SLATE, MOSS_DEEP, 0.5), MOSS_DEEP]
    rights = [
        lerp(VOID, STEEL, 0.3),
        lerp(SLATE, STEEL, 0.5),
        STEEL,
        lerp(STEEL, MOSS, 0.4),
        lerp(MOSS, CREAM, 0.2),
    ]
    for (hw, hh, thick, dx, dy), top, left, right in zip(levels, tops, lefts, rights):
        draw_block(
            draw,
            ox + dx * scale,
            oy + dy * scale,
            hw * scale,
            hh * scale,
            thick * scale,
            top,
            left,
            right,
        )


def spaced_text(draw, text, font, fill, cx, cy, tracking=0.08):
    """Draw centered text with extra letter-spacing. Returns bbox."""
    widths = [draw.textlength(ch, font=font) for ch in text]
    space = font.size * tracking
    total = sum(widths) + space * (len(text) - 1)
    x = cx - total / 2
    y = cy - font.size * 0.72
    for ch, w in zip(text, widths):
        draw.text((x, y), ch, font=font, fill=fill)
        x += w + space
    return (cx - total / 2, y, cx + total / 2, y + font.size * 1.15)


def draw_mark(draw, cx, cy, s):
    """Favicon-matching nested chevron + cream bar."""
    draw.polygon(
        [(cx, cy - s * 0.9), (cx + s, cy + s * 0.55), (cx - s, cy + s * 0.55)],
        fill=MOSS,
    )
    draw.polygon(
        [(cx, cy - s * 0.28), (cx + s * 0.58, cy + s * 0.55), (cx - s * 0.58, cy + s * 0.55)],
        fill=SLATE,
    )
    bar_y = cy + s * 0.68
    draw.rounded_rectangle(
        [cx - s * 0.95, bar_y, cx + s * 0.95, bar_y + s * 0.18],
        radius=s * 0.06,
        fill=CREAM,
    )


def compose_og():
    W, H = 2400, 1260
    moon = (1680, 280)
    moon_r = 118
    base = sky(W, H, moon, moon_r)
    base = add_stars(base, 220, seed=11)
    im = Image.fromarray(base).convert("RGBA")
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay, "RGBA")
    draw_moon(d, *moon, moon_r)
    # distant smaller mesas
    terrace_stack(d, (620, 860), scale=0.42)
    terrace_stack(d, (1960, 900), scale=0.5)
    terrace_stack(d, (1180, 780), scale=1.0)
    im = Image.alpha_composite(im, overlay)

    # soft fog over the lower terraces
    fog = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog, "RGBA")
    for i, a in enumerate((18, 28, 36)):
        y0 = 820 + i * 70
        fd.rectangle([0, y0, W, H], fill=(*VOID, a))
    fog = fog.filter(ImageFilter.GaussianBlur(24))
    im = Image.alpha_composite(im, fog)

    # title glow plate
    title_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(title_layer, "RGBA")
    font = ImageFont.truetype(FONT_BOLD, 168)
    tag_font = ImageFont.truetype(FONT_NARROW, 36)
    cx, cy = W / 2, H * 0.42
    # glow
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow, "RGBA")
    spaced_text(gd, "TeraFaza", font, (*CREAM, 90), cx, cy, tracking=0.06)
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    im = Image.alpha_composite(im, glow)
    bbox = spaced_text(td, "TeraFaza", font, (*CREAM, 255), cx, cy, tracking=0.06)
    # moss rule under title
    rule_y = bbox[3] + 10
    td.rectangle([cx - 220, rule_y, cx + 220, rule_y + 6], fill=(*MOSS, 255))
    # tagline
    tag = "PHASE THE EARTH"
    tw = td.textlength(tag, font=tag_font)
    td.text((cx - tw / 2, rule_y + 22), tag, font=tag_font, fill=(*STEEL, 230))
    # small mark above title
    draw_mark(td, cx, cy - 150, 34)
    im = Image.alpha_composite(im, title_layer)

    rgb = im.convert("RGB")
    rgb = vignette(rgb, 0.38)
    rgb = add_grain(rgb, 10, seed=3)
    rgb.save(OUT_OG, "PNG")
    print("og raw", rgb.size, OUT_OG)


def compose_banner():
    W, H = 2400, 528
    moon = (1980, 150)
    moon_r = 78
    base = sky(W, H, moon, moon_r)
    base = add_stars(base, 140, seed=19)
    im = Image.fromarray(base).convert("RGBA")
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay, "RGBA")
    draw_moon(d, *moon, moon_r)
    # terraces sit to the right so the left lockup stays clear
    terrace_stack(d, (1680, 250), scale=0.72)
    terrace_stack(d, (2140, 310), scale=0.38)
    im = Image.alpha_composite(im, overlay)

    fog = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog, "RGBA")
    fd.rectangle([0, int(H * 0.72), W, H], fill=(*VOID, 40))
    fog = fog.filter(ImageFilter.GaussianBlur(16))
    im = Image.alpha_composite(im, fog)

    title_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(title_layer, "RGBA")
    font = ImageFont.truetype(FONT_BOLD, 92)
    tag_font = ImageFont.truetype(FONT_NARROW, 26)
    # left-half lockup, above midline, comfortable left/top margins
    lock_left = 96
    lock_cy = H * 0.38
    # measure then left-align
    tmp = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    widths = [tmp.textlength(ch, font=font) for ch in "TeraFaza"]
    space = font.size * 0.05
    total = sum(widths) + space * 7
    # glow
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow, "RGBA")
    x = lock_left
    y = lock_cy - font.size * 0.72
    for ch, w in zip("TeraFaza", widths):
        gd.text((x, y), ch, font=font, fill=(*CREAM, 80))
        x += w + space
    glow = glow.filter(ImageFilter.GaussianBlur(12))
    im = Image.alpha_composite(im, glow)
    x = lock_left
    for ch, w in zip("TeraFaza", widths):
        td.text((x, y), ch, font=font, fill=(*CREAM, 255))
        x += w + space
    rule_y = y + font.size * 1.05
    td.rectangle([lock_left, rule_y, lock_left + 180, rule_y + 5], fill=(*MOSS, 255))
    td.text((lock_left, rule_y + 14), "PHASE THE EARTH", font=tag_font, fill=(*STEEL, 230))
    draw_mark(td, lock_left + 28, 70, 22)
    im = Image.alpha_composite(im, title_layer)

    rgb = im.convert("RGB")
    rgb = vignette(rgb, 0.28)
    rgb = add_grain(rgb, 10, seed=5)
    rgb.save(OUT_BANNER, "PNG")
    print("banner raw", rgb.size, OUT_BANNER)
    print("lockup right edge", lock_left + total, "midline", H / 2, "title bottom", rule_y)


if __name__ == "__main__":
    compose_og()
    compose_banner()
