from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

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

def label(d, x, y, text, size=36):
    d.multiline_text((x, y), text, font=font(size), fill=INK, anchor='mm', align='center', spacing=6)

def arrow(d, a, b):
    import math
    d.line([a, b], fill=INK, width=4)
    q = math.atan2(b[1] - a[1], b[0] - a[0])
    p = [(b[0] - 24 * math.cos(q + s), b[1] - 24 * math.sin(q + s)) for s in (0.42, -0.42)]
    d.polygon([b, *p], fill=INK)

def save(im, name):
    im.save(OUT / f'{name}.png', dpi=(300, 300))

im, d = canvas(520)
label(d, 900, 40, 'Stan produktu w magazynie (przykład)', 44)
d.rectangle([100, 190, 700, 320], fill=ORANGE, outline=INK, width=3)
d.rectangle([700, 190, 1700, 320], fill=GREEN, outline=INK, width=3)
label(d, 400, 255, 'zarezerwowana: 30')
label(d, 1200, 255, 'dostępna: 50')
d.line([(100, 150), (100, 120), (1700, 120), (1700, 150)], fill=INK, width=3)
d.rectangle([760, 95, 1040, 145], fill='white')
label(d, 900, 120, 'całkowita: 80')
for x, t in [(940, 'poziom minimum: 12\n(próg pilnego uzupełnienia)'), (1500, 'poziom optimum: 40\n(poziom docelowy)')]:
    d.line([(x, 320), (x, 400)], fill=INK, width=3)
    label(d, x, 450, t)
label(d, 330, 440, 'dostępna = całkowita − zarezerwowana')
save(im, '1-1-stan')

im, d = canvas(800)
box(d, 40, 100, 360, 160, 'Dostawca', fill=GREY)
box(d, 700, 100, 400, 160, 'Magazyn A', 'stany w lokalizacjach')
box(d, 1400, 100, 360, 160, 'Magazyn B')
arrow(d, (400, 180), (700, 180)); label(d, 550, 100, 'zamówienie\nzewnętrzne'); label(d, 550, 230, '(PZ)')
arrow(d, (1100, 180), (1400, 180)); label(d, 1250, 100, 'wysyłka\n„W drodze”'); label(d, 1250, 230, '(WZ)')
arrow(d, (900, 260), (900, 430)); label(d, 1100, 345, 'pakowanie (WZ)')
box(d, 700, 430, 400, 130, 'Klient sklepu', fill=GREY)
box(d, 100, 640, 1600, 130, 'Dokumenty wewnętrzne magazynu', 'PW (przyjęcie), RW (rozchód), MM (przesunięcie), KOR (korekta), INV (spis)', GREEN)
d.line([(750, 260), (500, 640)], fill=INK, width=3)
save(im, '1-2-obieg')

im, d = canvas(950)
box(d, 80, 40, 640, 150, 'Pracownicy', 'administrator, kierownik, pracownik', GREY)
box(d, 1080, 40, 640, 150, 'Klient', fill=GREY)
box(d, 80, 300, 640, 150, 'Panel pracowników', 'aplikacja Angular')
box(d, 1080, 300, 640, 150, 'Sklep demonstracyjny', 'HTML i JavaScript')
box(d, 450, 560, 900, 150, 'MagazineAPI', 'ASP.NET Core: reguły biznesowe', ORANGE)
box(d, 300, 820, 500, 110, 'Baza główna', 'SQL Server', GREEN)
box(d, 1000, 820, 500, 110, 'Baza historii', 'SQL Server', GREEN)
for a, b in [((400, 190), (400, 300)), ((1400, 190), (1400, 300)), ((400, 450), (700, 560)),
             ((1400, 450), (1100, 560)), ((650, 710), (550, 820)), ((1150, 710), (1250, 820))]:
    arrow(d, a, b)
label(d, 900, 480, 'HTTPS, JSON')
save(im, '1-5-kontekst')

im, d = canvas(850)
box(d, 650, 30, 500, 130, 'Dostawcy', fill=GREY)
box(d, 600, 330, 600, 160, 'Gdańsk', 'magazyn przeładunkowy (hub)', ORANGE)
arrow(d, (900, 160), (900, 330)); label(d, 1160, 245, 'dostawa na zamówienie\nzewnętrzne huba')
for x, name, hx in [(60, 'Kraków', 700), (650, 'Warszawa', 900), (1240, 'Poznań', 1100)]:
    box(d, x, 680, 500, 130, name, 'oddział')
    cx = x + 250
    arrow(d, (hx - 25, 490), (cx - 25, 680))
    for k in range(0, 10, 2):
        d.line([(cx + 45 + (hx - cx) * k / 10, 680 - 19 * k), (cx + 45 + (hx - cx) * (k + 1) / 10, 680 - 19 * (k + 1))], fill=INK, width=4)
    arrow(d, (cx + 45 + (hx - cx) * 0.9, 509), (hx + 45, 490))
label(d, 270, 420, 'ciągła linia: wysyłka z huba\nprzerywana: prośba o wysyłkę')
save(im, '1-5-hub')
