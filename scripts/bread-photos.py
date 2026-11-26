"""Turn two bread cut-outs (transparent PNG) into a card image and gallery photos 2 and 3.

usage: python3 scripts/bread-photos.py <slug> <cutout-for-card-and-photo-2.png> <cutout-for-photo-3.png>
"""
import sys
import numpy as np
from PIL import Image

CREAM = (0xF9, 0xF0, 0xE1)


def load(path, drop_floor):
    im = np.array(Image.open(path).convert("RGBA")).astype(float)
    if drop_floor:
        r, g, b, a = (im[..., i] for i in range(4))
        # remove the pale cream "floor" shadow left by the cut-out tool
        floor = (r > 225) & (g > 205) & (b > 180) & (a < 255)
        im[..., 3] = np.where(floor, 0, a)
    out = Image.fromarray(im.astype(np.uint8))
    al = np.array(out)[..., 3]
    ys, xs = np.where(al > 0)
    return out.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def card(img, path):
    w = 740
    h = round(img.height * w / img.width)
    r = img.resize((w, h), Image.LANCZOS)
    py = round(h * 0.175)
    c = Image.new("RGBA", (1000, h + 2 * py), (0, 0, 0, 0))
    c.paste(r, (130, py), r)
    c.save(path, "WEBP", quality=90)


def gallery(img, path):
    W, H = 1536, 1152
    bw = round(W * 0.8)
    bh = round(img.height * bw / img.width)
    if bh > H * 0.78:
        bh = round(H * 0.78)
        bw = round(img.width * bh / img.height)
    r = img.resize((bw, bh), Image.LANCZOS)
    bg = Image.new("RGBA", (W, H), CREAM + (255,))
    bg.paste(r, ((W - bw) // 2, (H - bh) // 2 + 40), r)
    bg.convert("RGB").save(path, "WEBP", quality=88)


if __name__ == "__main__":
    slug, a, b = sys.argv[1:4]
    # Images are used as supplied (no retouching); only trimmed, resized and placed.
    card(load(a, False), f"public/images/{slug}-card.webp")
    gallery(load(a, False), f"public/images/{slug}-2.webp")
    gallery(load(b, False), f"public/images/{slug}-3.webp")
    print("ok", slug)
