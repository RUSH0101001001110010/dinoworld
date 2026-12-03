"""
Cuts each character out of reference/character-lineup.jpg into its own
transparent PNG (full illustration + collection thumbnail).

    python tools/extract_characters.py

Background (cream paper, soft clouds, ground shadows) is removed with a
flood fill from the crop border; `erase` polygons remove decorative bushes
that touch a character; `keep` boxes protect character pixels from the fill.
"""
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'reference' / 'character-lineup.jpg'
OUT = ROOT / 'public' / 'assets' / 'characters'

# id: (crop box x0, y0, x1, y1), erase polygons in crop coords
CHARS = {
    'mama':    dict(box=(40, 28, 482, 448)),
    'chompy':  dict(box=(452, 92, 802, 446)),
    'tricky':  dict(box=(800, 150, 1098, 446)),
    'floppy':  dict(box=(1092, 112, 1512, 350)),
    'spike':   dict(box=(36, 576, 440, 856)),
    # Noodles: crop starts higher (head), stricter background test keeps his cream neck
    'noodles': dict(box=(448, 552, 742, 852), sat=40, loose_below=262),
    'pebble':  dict(box=(740, 596, 1082, 852)),
    'bubbles': dict(box=(1132, 572, 1472, 852)),
}


def is_bg(px, sat=62):
    r, g, b = int(px[0]), int(px[1]), int(px[2])
    mx, mn = max(r, g, b), min(r, g, b)
    # cream paper, pinkish clouds, light beige ground shadow
    # warm only: lavender / pink character areas have blue above green and are kept
    return mn > 178 and (mx - mn) < sat and r >= g - 4 and b <= g + 4 and b <= r


def is_bush(px):
    r, g, b = int(px[0]), int(px[1]), int(px[2])
    # muted sage-green decorative bushes (characters are more saturated/brighter)
    return g > r + 8 and g > b + 25 and r > 95 and b > 60


def largest_component(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    sizes = [0]
    cur = 0
    for sy in range(h):
        for sx in range(w):
            if not mask[sy, sx] or lab[sy, sx]:
                continue
            cur += 1; n = 0
            st = [(sy, sx)]; lab[sy, sx] = cur
            while st:
                y, x = st.pop(); n += 1
                for ny, nx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = cur; st.append((ny, nx))
            sizes.append(n)
    best = int(np.argmax(sizes))
    return lab == best


def cut(name, cfg):
    im = Image.open(SRC).convert('RGB').crop(cfg['box'])
    a = np.array(im)
    h, w, _ = a.shape
    removed = np.zeros((h, w), bool)
    allow_bush = cfg.get('bush', False)
    q = deque()
    for x in range(w):
        q.append((0, x)); q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0)); q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or removed[y, x]:
            continue
        px = a[y, x]
        sat = 62 if y >= cfg.get('loose_below', 0) else cfg.get('sat', 62)
        if not (is_bg(px, sat) or (allow_bush and is_bush(px))):
            continue
        removed[y, x] = True
        q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))

    keep = largest_component(~removed)
    alpha = Image.fromarray(np.where(keep, 255, 0).astype('uint8'))
    if cfg.get('erase'):
        d = ImageDraw.Draw(alpha)
        for poly in cfg['erase']:
            d.polygon(poly, fill=0)
    # soften the edge a touch and drop isolated specks
    alpha = alpha.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    rgba = im.copy(); rgba.putalpha(alpha)
    bbox = alpha.point(lambda v: 255 if v > 20 else 0).getbbox()
    rgba = rgba.crop(bbox)
    d = OUT / name
    d.mkdir(parents=True, exist_ok=True)
    rgba.save(d / f'{name}.png', optimize=True)
    t = rgba.copy(); t.thumbnail((256, 256), Image.LANCZOS)
    sq = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    sq.paste(t, ((256 - t.width) // 2, (256 - t.height) // 2 + (256 - t.height) // 4 if t.height < 256 else 0), t)
    sq.save(d / f'{name}-thumb.png', optimize=True)
    return rgba


if __name__ == '__main__':
    import sys
    sheet = Image.new('RGBA', (8 * 260, 300), (40, 40, 60, 255))
    for i, (n, c) in enumerate(CHARS.items()):
        r = cut(n, c)
        r.thumbnail((250, 290))
        sheet.paste(r, (i * 260 + 5, 5), r)
        print(n, r.size)
    if len(sys.argv) > 1:
        sheet.save(sys.argv[1])
