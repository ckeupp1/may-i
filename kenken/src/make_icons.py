"""Draw the app icons (kenken/icon-*.png): a 3×3 puzzle board with cage outlines.

Run: python3 kenken/src/make_icons.py
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path(__file__).resolve().parent.parent
BG, PAPER, INK, THIN, ENTRY = '#b9472a', '#fffdf8', '#1d2333', '#d6cfc1', '#2452a3'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def draw(size):
    S = 1024  # draw large, then downsample for smooth edges
    im = Image.new('RGB', (S, S), BG)
    d = ImageDraw.Draw(im)
    b0, b1 = 180, 844          # board inside the maskable safe zone
    cell = (b1 - b0) / 3
    d.rounded_rectangle([b0, b0, b1, b1], radius=36, fill=PAPER)
    for k in (1, 2):           # thin grid lines
        p = b0 + k * cell
        d.line([p, b0, p, b1], fill=THIN, width=8)
        d.line([b0, p, b1, p], fill=THIN, width=8)
    T = 26                     # cage walls: a pair, a pair, an L of three, a pair
    walls = [
        ((1, 0), (1, 2)),      # vertical wall x=1 from y=0..2
        ((1, 1), (3, 1)),      # horizontal wall y=1 from x=1..3
        ((0, 2), (1, 2)),      # horizontal wall y=2 from x=0..1
        ((2, 1), (2, 3)),      # vertical wall x=2 from y=1..3
    ]
    for (x0, y0), (x1, y1) in walls:
        d.line([b0 + x0 * cell, b0 + y0 * cell, b0 + x1 * cell, b0 + y1 * cell], fill=INK, width=T)
    d.rounded_rectangle([b0, b0, b1, b1], radius=36, outline=INK, width=T + 4)
    lbl = ImageFont.truetype(FONT, 54)
    big = ImageFont.truetype(FONT, 128)
    for (cx, cy), text in [((0, 0), '6×'), ((1, 0), '3+'), ((1, 1), '5+'), ((2, 1), '1−')]:
        d.text((b0 + cx * cell + 30, b0 + cy * cell + 22), text, font=lbl, fill=INK)
    for (cx, cy), v in [((0, 0), '3'), ((0, 1), '2'), ((1, 0), '2'), ((2, 0), '1'), ((1, 1), '1')]:
        d.text((b0 + (cx + .5) * cell, b0 + (cy + .62) * cell), v, font=big, fill=ENTRY, anchor='mm')
    return im.resize((size, size), Image.LANCZOS)

for s in (180, 192, 512):
    draw(s).save(OUT / f'icon-{s}.png', optimize=True)
print('icons written to', OUT)
