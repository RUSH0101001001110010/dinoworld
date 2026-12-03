"""
Makes the worried Mama Dino used on the "Meet Mama" screen (her eggs are missing!).
Takes public/assets/characters/mama/mama.png (cut from the lineup), paints out the
happy eyes and smile, and draws worried eyes, raised brows, a small frown and a tear.

    python tools/mama_worried.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public/assets/characters/mama/mama.png'
OUT = ROOT / 'public/assets/characters/mama/mama-worried.png'

im = Image.open(SRC).convert('RGBA')
a = np.array(im).astype(float)
h, w = a.shape[:2]

# 1) mask the dark facial lines in the head area (eyes + smile)
x0, y0, x1, y1 = 300, 25, 432, 95
rgb = a[..., :3]
dark = (a[..., 3] > 150) & (rgb.sum(-1) < 330)
mask = np.zeros((h, w), bool)
mask[y0:y1, x0:x1] = dark[y0:y1, x0:x1]
mask[42:58, 382:398] = False  # keep the nostril
for _ in range(5):  # dilate to cover the soft halo around the line art
    m = mask.copy()
    m[1:] |= mask[:-1]; m[:-1] |= mask[1:]; m[:, 1:] |= mask[:, :-1]; m[:, :-1] |= mask[:, 1:]
    mask = m & (a[..., 3] > 150)

# 2) repaint the masked pixels with a smooth quadratic fit of the surrounding skin
yy, xx = np.mgrid[0:h, 0:w]
r_, g_, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]
region = np.zeros((h, w), bool); region[y0 - 6:y1 + 6, x0 - 6:x1 + 6] = True
skin = region & ~mask & (a[..., 3] > 250) & (r_ < b_ + 10) & (rgb.sum(-1) > 380)
def feats(x, y):
    x = (x - 360) / 60.0; y = (y - 60) / 40.0
    return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, y ** 3], -1)
A = feats(xx[skin], yy[skin])
img = rgb.copy()
fitmask = region & (a[..., 3] > 250)
for c in range(3):
    coef, *_ = np.linalg.lstsq(A, rgb[..., c][skin], rcond=None)
    img[..., c][fitmask] = feats(xx[fitmask], yy[fitmask]) @ coef
from PIL import ImageFilter
soft = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))) / 255.0
wm = np.clip(soft * 1.5, 0, 1)[..., None]
img[~mask] = rgb[~mask]
a[..., :3] = img * wm + rgb * (1 - wm)
base = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')

# 3) draw the worried face at 4x and downsample for smooth edges
S = 4
layer = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
d = ImageDraw.Draw(layer)
P = lambda x, y: (x * S, y * S)
INK = (43, 27, 46, 255)

def ell(cx, cy, rx, ry, fill):
    d.ellipse([P(cx - rx, cy - ry), P(cx + rx, cy + ry)], fill=fill)

# near eye: big, glossy, looking up
ell(336, 55, 9.5, 11.5, INK)
ell(333, 50, 3.6, 4.2, (255, 255, 255, 255))
ell(339.5, 59.5, 1.8, 2.0, (255, 255, 255, 255))
# far eye (small, on the other side of the snout)
ell(417, 46, 3.8, 5.4, INK)
ell(416, 44, 1.3, 1.5, (255, 255, 255, 255))
# worried brows: inner ends (towards the snout) raised
d.line([P(322, 43), P(335, 36), P(348, 29)], fill=INK, width=4 * S, joint='curve')
ell(322, 43, 2, 2, INK); ell(348, 29, 2, 2, INK)
d.line([P(411, 35), P(421, 38)], fill=INK, width=3 * S)
# small wobbly frown
d.arc([P(380, 72), P(404, 88)], start=200, end=340, fill=INK, width=int(3.4 * S))
# tear
d.polygon([P(347, 63), P(343.5, 70), P(350.5, 70)], fill=(150, 210, 245, 255))
ell(347, 71, 3.6, 3.6, (150, 210, 245, 255))
ell(346, 70, 1.1, 1.3, (255, 255, 255, 230))

layer = layer.resize((w, h), Image.LANCZOS)
base.alpha_composite(layer)
base.save(OUT, optimize=True)
print('saved', OUT)
