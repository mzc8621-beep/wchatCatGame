from collections import deque
from pathlib import Path

from PIL import Image

SRC = Path('uiimages/cat-home')
DST = Path('assets/home')
DST.mkdir(parents=True, exist_ok=True)

DISPLAY_WIDTH = {
    'milk': 265,
    'rice': 228,
    'orange': 776,
    'logo': 720,
    'coins': 255,
    'settings': 80,
    'signin': 155,
    'rank': 155,
    'start': 765,
    'daily': 361,
    'book': 200,
    'decor': 225,
    'shop': 211,
}

CATS = {'milk', 'rice', 'orange'}


def is_bg_pixel(r, g, b, a, cat=False):
    if a < 18:
        return True
    if cat and r < 22 and g < 22 and b < 22:
        return True
    if a < 110 and (r > 200 or g > 200 or (r > 170 and g < 70 and b < 70) or (r > 170 and g > 170 and b < 90)):
        return True
    return False


def flood_clean(im, cat=False):
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    seen = [[False] * w for _ in range(h)]
    q = deque()

    def try_push(x, y):
        if x < 0 or y < 0 or x >= w or y >= h or seen[y][x]:
            return
        r, g, b, a = px[x, y]
        if is_bg_pixel(r, g, b, a, cat=cat):
            seen[y][x] = True
            q.append((x, y))

    for x in range(w):
        try_push(x, 0)
        try_push(x, h - 1)
    for y in range(h):
        try_push(0, y)
        try_push(w - 1, y)

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            try_push(nx, ny)

    # drop tiny leftover speckles
    visited = [[False] * w for _ in range(h)]
    components = []
    for y in range(h):
        for x in range(w):
            if visited[y][x] or px[x, y][3] < 18:
                visited[y][x] = True
                continue
            stack = [(x, y)]
            visited[y][x] = True
            cells = []
            while stack:
                cx, cy = stack.pop()
                cells.append((cx, cy))
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                        visited[ny][nx] = True
                        if px[nx, ny][3] >= 18:
                            stack.append((nx, ny))
            components.append(cells)

    if components:
        components.sort(key=len, reverse=True)
        keep = set(components[0])
        min_keep = max(40, int(len(components[0]) * 0.002))
        for comp in components[1:]:
            if len(comp) >= min_keep:
                keep.update(comp)
        for y in range(h):
            for x in range(w):
                if px[x, y][3] >= 18 and (x, y) not in keep:
                    px[x, y] = (0, 0, 0, 0)
    return im


def maybe_resize(im, name):
    target = DISPLAY_WIDTH.get(name)
    if not target:
        return im
    max_w = int(target * 2)
    if im.size[0] <= max_w:
        return im
    ratio = max_w / im.size[0]
    new_size = (max_w, max(1, int(round(im.size[1] * ratio))))
    return im.resize(new_size, Image.Resampling.LANCZOS)


def save_png(im, path):
    im.save(path, format='PNG', optimize=True, compress_level=9)


def main():
    office = Image.open(SRC / 'office.png').convert('RGB')
    office.save(DST / 'office.jpg', format='JPEG', quality=84, optimize=True, progressive=True)

    for src in sorted((SRC / 'sprites').glob('*.png')):
        name = src.stem
        im = Image.open(src)
        if name in CATS:
            im = flood_clean(im, cat=True)
        else:
            im = im.convert('RGBA')
        im = maybe_resize(im, name)
        save_png(im, DST / f'{name}.png')

    print('prepared:')
    total = 0
    for p in sorted(DST.glob('*')):
        total += p.stat().st_size
        print(f'  {p.name:16s} {p.stat().st_size/1024:7.1f} KB')
    print(f'total {total/1024:.1f} KB')


if __name__ == '__main__':
    main()
