from pathlib import Path

from PIL import Image

SRC = Path('uiimages/match')
DST = Path('assets/match')


def ensure_dir(path: Path):
    path.mkdir(parents=True, exist_ok=True)


def save_png(im: Image.Image, path: Path, quantize=False):
    rgba = im.convert('RGBA')
    if quantize:
        rgba = rgba.quantize(colors=192, method=Image.Quantize.FASTOCTREE)
    rgba.save(path, format='PNG', optimize=True, compress_level=9)


def resize_max(im: Image.Image, max_side: int) -> Image.Image:
    w, h = im.size
    scale = min(1.0, max_side / max(w, h))
    if scale >= 0.999:
        return im
    size = (max(1, int(round(w * scale))), max(1, int(round(h * scale))))
    return im.resize(size, Image.Resampling.LANCZOS)


def process_png(src: Path, dst: Path, max_side: int):
    im = Image.open(src)
    if im.mode != 'RGBA' and src.name != 'board7.png':
        im = im.convert('RGBA')
    im = resize_max(im, max_side)
    if src.name == 'board7.png':
        im = im.convert('RGB')
        dst = dst.with_suffix('.jpg')
        im.save(dst, format='JPEG', quality=82, optimize=True, progressive=True)
        return dst
    save_png(im.convert('RGBA'), dst, quantize=('result' in str(dst)))
    return dst


def main():
    ensure_dir(DST / 'cats')
    ensure_dir(DST / 'hud')
    ensure_dir(DST / 'scene')
    ensure_dir(DST / 'result')

    jobs = []
    for src in sorted((SRC / 'cats').glob('*.png')):
        jobs.append((src, DST / 'cats' / src.name, 160))
    for src in sorted((SRC / 'scene').glob('*.png')):
        max_side = 672 if src.name == 'board7.png' else (96 if src.name == 'tile.png' else 160)
        jobs.append((src, DST / 'scene' / src.name, max_side))
    hud_limits = {
        'pause.png': 128,
        'restart.png': 128,
        'clock.png': 180,
        'level.png': 240,
        'remaining.png': 240,
        'tool.png': 160,
    }
    for src in sorted((SRC / 'hud').glob('*.png')):
        jobs.append((src, DST / 'hud' / src.name, hud_limits.get(src.name, 180)))
    for src in sorted((SRC / 'result').glob('*.png')):
        jobs.append((src, DST / 'result' / src.name, 480))

    total = 0
    print('prepared:')
    for src, dst, max_side in jobs:
        out = process_png(src, dst, max_side)
        size = out.stat().st_size
        total += size
        print(f'  {out.relative_to(DST)}  {size/1024:.1f} KB')
    print(f'total {total/1024:.1f} KB')


if __name__ == '__main__':
    main()
