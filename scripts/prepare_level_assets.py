from pathlib import Path

from PIL import Image

SRC = Path('uiimages/level-select/assets')
DST = Path('assets/level')


def save_png(im: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.convert('RGBA').save(path, format='PNG', optimize=True, compress_level=9)


def main():
    DST.mkdir(parents=True, exist_ok=True)
    total = 0
    print('prepared:')
    desk = Image.open(SRC / 'desk.png').convert('RGB')
    desk_path = DST / 'desk.jpg'
    desk.save(desk_path, format='JPEG', quality=86, optimize=True, progressive=True)
    print(f'  desk.jpg  {desk.size[0]}x{desk.size[1]}  {desk_path.stat().st_size/1024:.1f} KB')
    total += desk_path.stat().st_size

    for src in sorted(SRC.glob('*.png')):
        if src.name == 'desk.png':
            continue
        dst = DST / src.name
        im = Image.open(src)
        save_png(im, dst)
        size = dst.stat().st_size
        total += size
        print(f'  {src.name:16s} {im.size[0]}x{im.size[1]}  {size/1024:7.1f} KB')
    print(f'total {total/1024:.1f} KB')


if __name__ == '__main__':
    main()
