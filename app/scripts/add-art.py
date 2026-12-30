"""Turns one generated picture into an app picture: optionally repairs human-pink hands, clears the flat background,
crops to the drawing, makes it square and saves it in assets/art. Needs Pillow and numpy.
python3 scripts/add-art.py picture.jpg walk [--hands blue|lilac|teal]
Also saves a small paper-colored print of it in assets/art/off, for the weeks that are not won yet. With --off only that is made."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

SKIN = {'blue': (44, 98, 201), 'lilac': (166, 139, 224), 'teal': (18, 103, 94)}
INK, PEACH = np.array([31, 28, 26.]), np.array([250, 193, 170.])

def hands(im, skin):
    """Peach skin, with its soft edges into the ink lines, becomes the character's own skin color."""
    a = np.asarray(im, float)
    line = PEACH - INK
    t = ((a - INK) * line).sum(axis=2) / (line * line).sum()
    off = np.linalg.norm(a - INK - t[..., None] * line, axis=2)
    solid = (t > .85) & (t < 1.1) & (off < 24) & (a[..., 0] - a[..., 2] > 45)
    seed = Image.fromarray(solid.astype('uint8') * 255).filter(ImageFilter.MedianFilter(7))
    near = np.asarray(seed.filter(ImageFilter.MaxFilter(9))) > 0
    fix = near & (off < 34) & (t > .08)
    a[fix] = (INK + np.clip(t, 0, 1)[..., None] * (np.array(SKIN[skin]) - INK))[fix]
    return Image.fromarray(a.clip(0, 255).astype('uint8')), int(solid.sum())

ART = Path(__file__).resolve().parent.parent / 'assets' / 'art'

def off(name):
    a = np.asarray(Image.open(ART / f'{name}.png').convert('RGBA').resize((280, 280), Image.LANCZOS), float)
    light = (a[..., :3] * [.3, .59, .11]).sum(axis=2, keepdims=True) / 255
    dark, pale = np.array([176, 166, 150.]), np.array([252, 250, 245.])
    out = np.concatenate([dark + (pale - dark) * light, a[..., 3:]], axis=2).astype('uint8')
    (ART / 'off').mkdir(exist_ok=True)
    Image.fromarray(out).quantize(48, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(ART / 'off' / f'{name}.png', optimize=True)

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('src'); p.add_argument('name'); p.add_argument('--hands', choices=SKIN)
    p.add_argument('--off', action='store_true')
    o = p.parse_args()
    if o.off:
        off(o.name)
        raise SystemExit
    im = Image.open(o.src).convert('RGB')
    if o.hands:
        im, n = hands(im, o.hands)
        print(f'  hands: {n} pixels recolored')
    a = np.asarray(im, float)
    edge = np.concatenate([a[4:24].reshape(-1, 3), a[:, 4:24].reshape(-1, 3), a[:, -24:-4].reshape(-1, 3)])
    bg = np.median(edge, axis=0)
    keep = np.linalg.norm(a - bg, axis=2) > 34
    mask = Image.fromarray(keep.astype('uint8') * 255).filter(ImageFilter.MedianFilter(3))
    im.putalpha(mask)
    l, t, r, b = mask.filter(ImageFilter.MinFilter(5)).getbbox()
    bleeds = b > im.height - 12
    side = int(max(r - l, b - t) * 1.03)
    sq = Image.new('RGBA', (side, side), (*bg.astype(int), 0))
    b = im.height if bleeds else min(im.height, b + 3)
    l, t = max(0, l - 3), max(0, t - 3)
    part = im.crop((l, t, min(im.width, r + 3), b))
    sq.paste(part, ((side - part.width) // 2, side - part.height if bleeds else (side - part.height) // 2))
    out = ART / f'{o.name}.png'
    small = sq.resize((720, 720), Image.LANCZOS).quantize(200, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    small.save(out, optimize=True)
    off(o.name)
    print(f'{out.name}: background {bg.astype(int)}, picture fills {keep.mean():.0%}, {out.stat().st_size // 1024} KB')
    if not .05 < keep.mean() < .9:
        print('Look at this one: the background was probably not one flat color.')
