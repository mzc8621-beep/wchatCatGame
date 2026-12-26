from pathlib import Path
import shutil

from PIL import Image

SRC = Path('uiimages/cataction/cat-motion/frames')
DST = Path('assets/cats')


def save_png(im: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.convert('RGBA').save(path, format='PNG', optimize=True, compress_level=9)


def main():
    if DST.exists():
        shutil.rmtree(DST)
    total = 0
    count = 0
    print('prepared:')
    for src in sorted(SRC.rglob('*.png')):
        rel = src.relative_to(SRC)
        dst = DST / rel
        im = Image.open(src)
        save_png(im, dst)
        size = dst.stat().st_size
        total += size
        count += 1
        print(f'  {rel.as_posix():28s} {im.size[0]}x{im.size[1]}  {size/1024:7.1f} KB')
    print(f'{count} files, {total/1024:.1f} KB')


if __name__ == '__main__':
    main()
