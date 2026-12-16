import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent
F = '/System/Library/Fonts/Supplemental/Times New Roman.ttf'
FB = '/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf'
W = 1800
INK, BLUE, GREEN, GREY, ORANGE = '#222222', '#dce8f5', '#e2f0d9', '#eeeeee', '#fce4d0'


def font(size, bold=False):
    return ImageFont.truetype(FB if bold else F, size)


def canvas(h):
    im = Image.new('RGB', (W, h), 'white')
    return im, ImageDraw.Draw(im)


def box(d, x, y, w, h, title, sub='', fill=BLUE):
    d.rounded_rectangle([x, y, x + w, y + h], 16, fill=fill, outline=INK, width=3)
    lines = [(t, font(42, True)) for t in title.split('\n')] + [(t, font(36)) for t in sub.split('\n') if t]
    top = y + (h - len(lines) * 50) / 2
    for i, (t, f) in enumerate(lines):
        assert d.textlength(t, font=f) < w - 16, t
        d.text((x + w / 2, top + i * 50 + 25), t, font=f, fill=INK, anchor='mm')


def label(d, x, y, text, size=36, bold=False, anchor='mm', align='center'):
    d.multiline_text((x, y), text, font=font(size, bold), fill=INK, anchor=anchor, align=align, spacing=6)


def head(d, a, b):
    q = math.atan2(b[1] - a[1], b[0] - a[0])
    p = [(b[0] - 24 * math.cos(q + s), b[1] - 24 * math.sin(q + s)) for s in (0.42, -0.42)]
    d.polygon([b, *p], fill=INK)


def arrow(d, a, b):
    d.line([a, b], fill=INK, width=4)
    head(d, a, b)


def dashed(d, a, b, dash=22, gap=14, width=3):
    length = math.dist(a, b)
    ux, uy = (b[0] - a[0]) / length, (b[1] - a[1]) / length
    s = 0
    while s < length:
        e = min(s + dash, length)
        d.line([(a[0] + ux * s, a[1] + uy * s), (a[0] + ux * e, a[1] + uy * e)], fill=INK, width=width)
        s += dash + gap


def dashed_arrow(d, a, b):
    dashed(d, a, b)
    head(d, a, b)


def save(im, name):
    im.save(OUT / f'{name}.png', dpi=(300, 300))


def konflikt_wersji():
    im, d = canvas(1300)
    xa, xdb, xb = 300, 900, 1500
    box(d, xa - 220, 30, 440, 140, 'Żądanie A', 'użytkownik A, transakcja A', GREY)
    box(d, xdb - 220, 30, 440, 140, 'Baza główna', 'wiersz stanu (Inventory)', GREEN)
    box(d, xb - 220, 30, 440, 140, 'Żądanie B', 'użytkownik B, transakcja B', GREY)
    for x in (xa, xdb, xb):
        dashed(d, (x, 170), (x, 1150), dash=14, gap=12, width=2)

    arrow(d, (xa, 250), (xdb, 250))
    label(d, (xa + xdb) / 2, 220, '1. odczyt wiersza')
    dashed_arrow(d, (xdb, 320), (xa, 320))
    label(d, (xa + xdb) / 2, 290, 'Ilość = 80, RowVersion = v1')

    arrow(d, (xb, 400), (xdb, 400))
    label(d, (xb + xdb) / 2, 370, '2. odczyt wiersza')
    dashed_arrow(d, (xdb, 470), (xb, 470))
    label(d, (xb + xdb) / 2, 440, 'Ilość = 80, RowVersion = v1')

    arrow(d, (xa, 590), (xdb, 590))
    label(d, (xa + xdb) / 2, 540, '3. UPDATE: Ilość = 70\nWHERE RowVersion = v1')
    box(d, xdb - 170, 620, 340, 110, 'RowVersion', 'v1 → v2', ORANGE)
    dashed_arrow(d, (xdb - 170, 700), (xa, 700))
    label(d, (xa + xdb - 170) / 2, 670, 'zmieniono 1 wiersz')
    box(d, xa - 220, 760, 440, 120, 'COMMIT', 'zmiana zapisana', GREEN)

    arrow(d, (xb, 870), (xdb, 870))
    label(d, (xb + xdb) / 2, 820, '4. UPDATE: Ilość = 75\nWHERE RowVersion = v1')
    dashed_arrow(d, (xdb, 950), (xb, 950))
    label(d, (xb + xdb) / 2, 920, 'zmieniono 0 wierszy')
    box(d, xb - 270, 1000, 540, 150, 'HTTP 409 Conflict', 'DbUpdateConcurrencyException\ni ROLLBACK transakcji B', ORANGE)

    d.line([(40, 1190), (1760, 1190)], fill=INK, width=2)
    label(d, 900, 1245, 'Żądanie B zapisuje z wersją v1, a w bazie jest już v2, więc jego zmiana nie zostaje zapisana.', 34)
    save(im, '3-5-konflikt-wersji')


def siec_hub():
    im, d = canvas(1820)

    label(d, 900, 40, 'Bez magazynu przeładunkowego', 40, True)
    box(d, 100, 90, 1600, 100, 'Dostawcy', fill=GREY)
    names = ['Gdańsk', 'Kraków', 'Warszawa', 'Poznań']
    xs = [40, 490, 940, 1390]
    cs = [x + 185 for x in xs]
    for x, c, name in zip(xs, cs, names):
        arrow(d, (c, 190), (c, 330))
        box(d, x, 330, 370, 120, name, 'oddział')
    label(d, 900, 260, 'zamówienia zewnętrzne\nkażdego magazynu', 34)
    offsets = {}
    for i in range(4):
        partners = [j for j in range(4) if j != i]
        for k, j in enumerate(partners):
            offsets[(i, j)] = (k - 1) * 70
    for i in range(4):
        for j in range(i + 1, 4):
            x1 = cs[i] + offsets[(i, j)]
            x2 = cs[j] + offsets[(j, i)]
            h = 50 + 55 * (j - i)
            d.arc([x1, 450 - h, x2, 450 + h], 0, 180, fill=INK, width=4)
    label(d, 900, 750, 'łuk: prośba o wysyłkę może trafić do każdego innego magazynu;\n'
                       'źródłem jest magazyn, który pokrywa całe zapotrzebowanie', 34)

    d.line([(40, 850), (1760, 850)], fill=INK, width=2)

    dy = 900
    label(d, 900, dy + 10, 'Z magazynem przeładunkowym (hub)', 40, True)
    box(d, 650, dy + 60, 500, 120, 'Dostawcy', fill=GREY)
    box(d, 600, dy + 340, 600, 160, 'Gdańsk', 'magazyn przeładunkowy (hub)', ORANGE)
    arrow(d, (900, dy + 180), (900, dy + 340))
    label(d, 1160, dy + 260, 'zamówienia zewnętrzne\ntylko w hubie', 34)
    for x, name, hx in [(60, 'Kraków', 700), (650, 'Warszawa', 900), (1240, 'Poznań', 1100)]:
        top = dy + 690
        box(d, x, top, 500, 130, name, 'oddział')
        cx = x + 250
        arrow(d, (hx - 25, dy + 500), (cx - 25, top))
        dashed_arrow(d, (cx + 45, top), (hx + 45, dy + 500))
    label(d, 270, dy + 430, 'ciągła linia: wysyłka z huba\nprzerywana: prośba o wysyłkę', 34)
    save(im, '1-5-siec-hub')


konflikt_wersji()
siec_hub()
