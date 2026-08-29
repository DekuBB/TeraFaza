#!/usr/bin/env python3
"""Slice tileset, chroma mountains/tree, derive jump/zombie/boss sheets."""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path("/workspace")
SPR = ROOT / "assets/sprites"
PUB = ROOT / "public/game"
PUB.mkdir(parents=True, exist_ok=True)


def chroma_magenta(img: Image.Image, g_max: int = 90, rb_min: int = 160) -> Image.Image:
    rgba = img.convert("RGBA")
    arr = np.array(rgba)
    r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]
    mag = (r.astype(np.int16) > rb_min) & (b.astype(np.int16) > rb_min) & (g.astype(np.int16) < g_max)
    # despill near-magenta fringes
    near = (r.astype(np.int16) > 120) & (b.astype(np.int16) > 120) & (g.astype(np.int16) < 140)
    arr[:, :, 3] = np.where(mag, 0, np.where(near, np.minimum(a, 90), a))
    return Image.fromarray(arr, "RGBA")


def slice_tileset() -> None:
    raw = Image.open(SPR / "tileset-raw.jpg").convert("RGB")
    w, h = raw.size
    cols, rows = 4, 4
    cw, ch = w // cols, h // rows
    inset = 6
    tile = 32
    atlas = Image.new("RGBA", (cols * tile, rows * tile), (0, 0, 0, 0))
    for ty in range(rows):
        for tx in range(cols):
            box = (tx * cw + inset, ty * ch + inset, (tx + 1) * cw - inset, (ty + 1) * ch - inset)
            cell = raw.crop(box).resize((tile, tile), Image.Resampling.LANCZOS)
            atlas.paste(cell, (tx * tile, ty * tile))
    # Platform: wood-colored thin slab with transparency below
    wood = atlas.crop((0, 32, 32, 64))
    plat = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    slab = wood.crop((0, 0, 32, 10)).resize((32, 8), Image.Resampling.LANCZOS)
    plat.paste(slab, (0, 4))
    atlas.paste(plat, (32, 96))  # row 3, col 1 — platform slot
    atlas.save(PUB / "tiles.png")
    print("tiles", atlas.size)


def copy_sheets() -> None:
    mapping = {
        SPR / "player-idle/sheet-transparent.png": PUB / "player-idle.png",
        SPR / "player-walk/sheet-transparent.png": PUB / "player-walk.png",
        SPR / "slime/sheet-transparent.png": PUB / "slime.png",
        SPR / "items/sheet-transparent.png": PUB / "items.png",
    }
    for src, dst in mapping.items():
        Image.open(src).convert("RGBA").save(dst)
        print("copied", dst.name, Image.open(dst).size)


def make_jump() -> None:
    idle = Image.open(SPR / "player-idle/sheet-transparent.png").convert("RGBA")
    cell = 128
    frames = []
    for i, (sx, sy) in enumerate([(0, 0), (128, 0), (0, 128), (128, 128)]):
        frames.append(idle.crop((sx, sy, sx + cell, sy + cell)))

    def fit(img: Image.Image, sx: float, sy: float) -> Image.Image:
        out = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
        nw, nh = max(8, int(cell * sx)), max(8, int(cell * sy))
        scaled = img.resize((nw, nh), Image.Resampling.NEAREST)
        out.paste(scaled, ((cell - nw) // 2, cell - nh - 4), scaled)
        return out

    sheet = Image.new("RGBA", (cell * 2, cell * 2), (0, 0, 0, 0))
    sheet.paste(fit(frames[0], 1.12, 0.82), (0, 0))  # crouch
    sheet.paste(fit(frames[1], 0.88, 1.16), (cell, 0))  # rise
    sheet.paste(fit(frames[2], 0.96, 1.08), (0, cell))  # apex
    sheet.paste(fit(frames[3], 1.04, 0.96), (cell, cell))  # fall
    sheet.save(PUB / "player-jump.png")
    print("jump", sheet.size)


def make_zombie() -> None:
    walk = Image.open(SPR / "player-walk/sheet-transparent.png").convert("RGBA")
    arr = np.array(walk).astype(np.float32)
    a = arr[:, :, 3]
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    # gray-green undead: crush reds, lift sickly green, darken
    nr = r * 0.45 + g * 0.15
    ng = r * 0.25 + g * 0.55 + 18
    nb = r * 0.20 + b * 0.35 + 12
    out = np.stack([np.clip(nr, 0, 255), np.clip(ng, 0, 255), np.clip(nb, 0, 255), a], axis=-1)
    img = Image.fromarray(out.astype(np.uint8), "RGBA")
    img = ImageEnhance.Contrast(img).enhance(1.15)
    img.save(PUB / "zombie.png")
    print("zombie", img.size)


def make_boss() -> None:
    title = Image.open(PUB / "title.jpg").convert("RGBA")
    w, h = title.size
    # Eye sits in the upper-right of the key art
    crop = title.crop((int(w * 0.62), int(h * 0.02), int(w * 0.96), int(h * 0.52)))
    crop = crop.resize((256, 256), Image.Resampling.LANCZOS)
    # Circular mask so it reads as a floating eyeball
    mask = Image.new("L", (256, 256), 0)
    ImageDraw.Draw(mask).ellipse((12, 12, 244, 244), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2))
    crop.putalpha(mask)
    # 2x2 hover sheet: slight scale/offset
    sheet = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    for i, (s, dx, dy) in enumerate([(1.0, 0, 0), (1.04, 2, -4), (0.98, -2, 4), (1.02, 0, -2)]):
        sz = int(256 * s)
        fr = crop.resize((sz, sz), Image.Resampling.LANCZOS)
        x = (i % 2) * 256 + (256 - sz) // 2 + dx
        y = (i // 2) * 256 + (256 - sz) // 2 + dy
        sheet.paste(fr, (x, y), fr)
    sheet.save(PUB / "boss.png")
    print("boss", sheet.size)


def make_mountains() -> None:
    raw = Image.open(SPR / "mountains-raw.jpg")
    keyed = chroma_magenta(raw, g_max=110, rb_min=140)
    keyed.save(PUB / "mountains.png")
    print("mountains", keyed.size)


def make_tree() -> None:
    src = SPR / "tree/clean.png"
    if not src.exists():
        src = SPR / "tree-raw.jpg"
    keyed = chroma_magenta(Image.open(src), g_max=100, rb_min=150)
    keyed.save(PUB / "tree.png")
    print("tree", keyed.size)


def make_impact() -> None:
    """Compact 2x2 hit spark derived from item gold/potion colors — geometric, not a character."""
    cell = 64
    sheet = Image.new("RGBA", (cell * 2, cell * 2), (0, 0, 0, 0))
    colors = [(244, 228, 180, 220), (232, 196, 90, 240), (255, 255, 255, 200), (109, 154, 106, 180)]
    for i, col in enumerate(colors):
        fr = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
        d = ImageDraw.Draw(fr)
        cx, cy = cell // 2, cell // 2
        rad = 6 + i * 5
        d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), fill=col)
        for a in range(0, 360, 45):
            import math

            x2 = cx + int(math.cos(math.radians(a)) * (rad + 8))
            y2 = cy + int(math.sin(math.radians(a)) * (rad + 8))
            d.line((cx, cy, x2, y2), fill=col, width=2)
        sheet.paste(fr, ((i % 2) * cell, (i // 2) * cell), fr)
    sheet.save(PUB / "impact.png")
    print("impact", sheet.size)


if __name__ == "__main__":
    slice_tileset()
    copy_sheets()
    make_jump()
    make_zombie()
    make_boss()
    make_mountains()
    make_tree()
    make_impact()
    print("ok")
