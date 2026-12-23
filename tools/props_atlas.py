#!/usr/bin/env python3
"""Tema dekorları atlası: src/assets/props.png + src/props.json üretir.

Kullanım: python3 tools/props_atlas.py [önizleme.png]
Gereken: Pillow, numpy. Çıktı deterministiktir.

tools/props/minzinn_*.png -> MinZinn "Pixel Vehicles" (CC BY 4.0), bkz. CREDITS.md.
Geri kalan her şey bu dosyada pixel pixel çiziliyor (ışık sol üstten).
"""
import json, math, random, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

KOK = Path(__file__).resolve().parent.parent
KAYNAK = KOK / "tools" / "props"
DIS = (24, 20, 37)  # kontur


def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def ramp(*c):
    return [hx(x) for x in c]


# koyudan açığa paletler
KIRMIZI = ramp("5e1224", "96182c", "cc2936", "ee5548", "ff8d72")
YESIL = ramp("12392f", "1d5a38", "2f8040", "57a94a", "93d15c")
CAM_YESIL = ramp("0f2f33", "17483f", "21654a", "358654", "62ab62")
SARI = ramp("7a3f16", "b86a1a", "eaa221", "ffcc3b", "ffe98a")
MAVI = ramp("16264f", "20458a", "2f72c4", "4fa4ea", "9ad6ff")
BEYAZ = ramp("6f7896", "a3adc4", "d3daea", "eef2fa", "ffffff")
GRI = ramp("2b2d3d", "454a5e", "686f85", "949cb0", "c3cad8")
KOYU = ramp("14141f", "1f2030", "2f3145", "474b61", "6a7088")
AHSAP = ramp("4a2618", "70401f", "9c6230", "c68a48", "e6b674")
SAMAN = ramp("7a5218", "a87a22", "d3a634", "eec854", "fde88c")
TAS = ramp("3c3f50", "5a5f73", "7f8598", "a5abb9", "cdd1d9")
TURUNCU = ramp("6a2314", "a13c18", "d9641f", "f4902f", "ffc25c")
CAM = ramp("142338", "223c58", "38607e", "6197b0", "b4e2ec")
KAR = ramp("6d86b4", "9db6d8", "cfe0f2", "eef6ff", "ffffff")


class T:
    """Küçük tuval: maske üret, boya, gölgele, kontur çek."""

    def __init__(s, w, h):
        s.w, s.h = w, h
        s.a = np.zeros((h, w, 4), np.uint8)
        s.yy, s.xx = np.mgrid[0:h, 0:w]

    # --- maskeler
    def _m(s, f):
        im = Image.new("1", (s.w, s.h)); f(ImageDraw.Draw(im)); return np.array(im)

    def rect(s, x0, y0, x1, y1, r=0):
        return s._m(lambda d: d.rounded_rectangle((x0, y0, x1, y1), r, fill=1))

    def poly(s, *p):
        return s._m(lambda d: d.polygon(p, fill=1))

    def line(s, x0, y0, x1, y1, w=1):
        return s._m(lambda d: d.line((x0, y0, x1, y1), fill=1, width=w))

    def disk(s, cx, cy, rx, ry=None):
        ry = ry or rx
        return ((s.xx - cx) / rx) ** 2 + ((s.yy - cy) / ry) ** 2 <= 1.0

    # --- boyama
    def put(s, m, c):
        s.a[m] = (*c, 255)

    def bev(s, m, r, k=2, i=2, w=1):
        """Düz yüzey; w px sol-üst ışık, sağ-alt gölge."""
        s.put(m, r[k])
        s.put(m & ~kay(m, w, w), r[min(k + i, 4)] if i > 1 else r[min(k + 1, 4)])
        s.put(m & ~kay(m, -w, -w), r[max(k - 1, 0)])

    def silo(s, m, r, ax="x"):
        """Yatay/dikey silindir gölgesi (maskenin kutusuna göre)."""
        ys, xs = np.where(m)
        g, lo, hi = (s.xx, xs.min(), xs.max()) if ax == "x" else (s.yy, ys.min(), ys.max())
        t = (g - lo) / max(1, hi - lo)
        lv = np.select([t < .12, t < .38, t < .62, t < .84], [3, 4, 3, 2], 1)
        for k in range(5):
            s.put(m & (lv == k), r[k])

    def kure(s, m, cx, cy, rad, r, sert=1.0):
        nx, ny = (s.xx - cx) / rad, (s.yy - cy) / rad
        nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, 0, 1))
        l = np.clip((-nx * .5 - ny * .6) * sert + nz * .62, 0, .999)
        lv = (l * 5).astype(int)
        for k in range(5):
            s.put(m & (lv == k), r[k])

    def kontur(s, c=DIS):
        o = s.a[..., 3] > 0
        d = o | kay(o, 1, 0) | kay(o, -1, 0) | kay(o, 0, 1) | kay(o, 0, -1)
        s.put(d & ~o, c)
        return s

    def ic(s, m, c=DIS):
        """Parçanın etrafına, altındaki parçaların üstüne kontur."""
        d = kay(m, 1, 0) | kay(m, -1, 0) | kay(m, 0, 1) | kay(m, 0, -1)
        s.put(d & ~m, c)

    def par(s, m, r, k=2, i=2, w=1, c=DIS):
        s.ic(m, c); s.bev(m, r, k, i, w)

    def im(s):
        return Image.fromarray(s.a, "RGBA")


def kay(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape
    o[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = \
        m[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return o


def kaynak(ad):
    return Image.open(KAYNAK / f"minzinn_{ad}.png").convert("RGBA")


def tuval(im):
    t = T(*im.size); t.a = np.array(im); return t


# ---------------------------------------------------------------- MinZinn
def bus():
    t = tuval(kaynak("bus_yellow"))
    a = t.a; rgb = a[..., :3].astype(int)
    acik = (rgb.min(-1) > 150) & (a[..., 3] > 0) & (rgb.max(-1) - rgb.min(-1) < 45)
    klima = t.rect(10, 45, 32, 73)
    plaka = t.rect(12, 108, 31, 115)
    m = acik & ~klima & ~plaka
    l = rgb.mean(-1)
    for lo, hi, c in ((150, 205, SARI[1]), (205, 228, SARI[2]), (228, 240, (250, 186, 44)), (240, 256, SARI[3])):
        t.put(m & (l >= lo) & (l < hi), c)
    # ön cam ve tavan kapağı
    t.put(t.rect(5, 3, 38, 6), CAM[1]); t.put(t.rect(5, 3, 38, 3), CAM[0]); t.put(t.line(8, 6, 11, 4), CAM[3])
    t.par(t.rect(15, 18, 28, 29, 1), BEYAZ, 2, 2, 1, SARI[1])
    t.par(t.rect(15, 82, 28, 89, 1), BEYAZ, 2, 2, 1, SARI[1])
    return t.im()


def ambulance():
    # kırmızı haç korunan bir amblem; mavi yapılıyor
    t = tuval(kaynak("ambulance")); a = t.a[..., :3].astype(int)
    m = t.rect(8, 20, 29, 38) & (a[..., 0] - a[..., 2] > 40); t.put(m, MAVI[2])
    return t.im()


def firetruck():
    k = np.array(kaynak("boxtruck_red"))
    k = np.concatenate([k[:36], np.repeat(k[36:37], 18, 0), k[36:]], 0)
    t = tuval(Image.fromarray(k, "RGBA"))
    # tepe lambası
    t.ic(t.rect(9, 10, 28, 13)); t.put(t.rect(9, 10, 17, 13), MAVI[3]); t.put(t.rect(20, 10, 28, 13), MAVI[3])
    t.put(t.rect(18, 10, 19, 13), BEYAZ[4]); t.put(t.rect(9, 10, 28, 10) & ~t.rect(18, 10, 19, 10), MAVI[4])
    # yan dolap kapakları
    for y in range(24, 68, 11):
        for x in (6, 28):
            t.par(t.rect(x, y, x + 3, y + 7), GRI, 3, 1, 1, KIRMIZI[0])
    # merdiven
    t.put(t.rect(12, 20, 25, 82), KIRMIZI[0])
    for y in range(22, 81, 4):
        t.put(t.rect(14, y, 23, y), BEYAZ[3]); t.put(t.rect(14, y + 1, 23, y + 1), BEYAZ[1])
    for x in (13, 23):
        t.put(t.rect(x, 20, x, 81), BEYAZ[4]); t.put(t.rect(x + 1, 20, x + 1, 81), BEYAZ[1])
    # reflektör şeridi
    for x in range(4, 34):
        t.a[88:91, x] = (*(SARI[3] if (x // 3) % 2 else KIRMIZI[2]), 255)
    return t.im()


def garbage():
    t = tuval(kaynak("boxtruck_green"))
    # nervürlü sıkıştırma kasası
    t.par(t.rect(6, 19, 31, 53), YESIL, 2, 1, 1, YESIL[0])
    for y in range(24, 52, 7):
        t.put(t.rect(6, y, 31, y), YESIL[0]); t.put(t.rect(6, y + 1, 31, y + 1), YESIL[4]); t.put(t.rect(6, y + 2, 31, y + 2), YESIL[3])
    # arka hazne ve torbalar
    t.par(t.rect(5, 55, 32, 74), GRI, 2, 2); t.put(t.rect(8, 58, 29, 71), KOYU[0])
    for x, y, r, p in ((12, 62, 4, KOYU), (19, 61, 4, GRI), (25, 63, 4, KOYU), (16, 67, 4, MAVI), (23, 68, 3, BEYAZ), (11, 68, 3, KOYU)):
        m = t.disk(x, y, r); t.ic(m & t.rect(8, 58, 29, 71)); t.kure(m, x, y, r + 1, p)
    for x in range(4, 34):
        t.a[75:78, x] = (*(SARI[3] if ((x) // 3) % 2 else KOYU[1]), 255)
    return t.im()


# ---------------------------------------------------------------- taşıtlar
def teker(t, x0, y0, x1, y1):
    m = t.rect(x0, y0, x1, y1, 2)
    t.ic(m); t.put(m, KOYU[1])
    for y in range(y0 + 1, y1, 3):
        t.put(t.rect(x0, y, x1, y) & m, KOYU[3])
    t.put(t.rect(x0, y0 + 2, x0, y1 - 2), KOYU[3])


def tractor():
    t = T(48, 72)
    t.par(t.rect(12, 18, 35, 20), GRI, 1, 1)            # ön aks
    teker(t, 7, 11, 13, 26); teker(t, 34, 11, 40, 26)
    t.par(t.rect(8, 50, 39, 54), GRI, 1, 1)
    teker(t, 2, 37, 12, 65); teker(t, 35, 37, 45, 65)
    m = t.rect(16, 4, 31, 38, 3); t.par(m, KIRMIZI, 2, 2)  # kaput
    t.put(t.rect(19, 7, 28, 35), KIRMIZI[3]); t.put(t.rect(19, 7, 20, 35), KIRMIZI[4]); t.put(t.rect(28, 7, 28, 35), KIRMIZI[2])
    for y in range(9, 16, 2): t.put(t.rect(20, y, 27, y), KIRMIZI[0])
    t.put(t.rect(17, 3, 19, 4), SARI[4]); t.put(t.rect(28, 3, 30, 4), SARI[4])
    m = t.disk(26, 24, 2.3); t.ic(m); t.put(m, KOYU[2]); t.put(t.disk(26, 24, 1), KOYU[0])  # egzoz
    t.par(t.rect(9, 40, 14, 62, 2), KIRMIZI, 2, 2); t.par(t.rect(33, 40, 38, 62, 2), KIRMIZI, 2, 2)  # çamurluk
    t.par(t.rect(20, 62, 27, 68), GRI, 1, 1)            # çeki
    t.par(t.rect(13, 34, 34, 62, 2), CAM, 1, 1)         # kabin camı
    t.put(t.line(16, 38, 20, 35), CAM[4])
    m = t.rect(14, 39, 33, 60, 2); t.par(m, BEYAZ, 3, 1); t.put(t.rect(18, 43, 29, 56, 1), BEYAZ[2]); t.put(t.rect(18, 43, 29, 43), BEYAZ[1]); t.put(t.rect(18, 43, 18, 56), BEYAZ[1])
    m = t.disk(24, 41, 1.6); t.ic(m, TURUNCU[0]); t.put(m, TURUNCU[3])
    return t.kontur().im()


def excavator():
    t = T(56, 116)
    for x in (4, 40):                                    # paletler
        m = t.rect(x, 50, x + 11, 109, 3); t.ic(m); t.put(m, KOYU[1])
        for y in range(52, 109, 4):
            t.put(t.rect(x, y, x + 11, y + 1) & m, KOYU[3])
        t.put(t.rect(x + 1, 52, x + 1, 107), KOYU[4])
    t.par(t.rect(16, 62, 39, 98), GRI, 1, 1)
    m = t.poly((10, 56), (45, 56), (47, 60), (47, 100), (42, 106), (13, 106), (8, 100), (8, 60)); t.par(m, SARI, 2, 2, 1)
    t.par(t.rect(11, 87, 44, 103, 2), SARI, 3, 1)       # karşı ağırlık/motor
    for y in range(90, 101, 3): t.put(t.rect(15, y, 29, y), SARI[0])
    for i in range(35, 43): t.a[90:100, i] = (*(KOYU[1] if (i // 2) % 2 else SARI[3]), 255)
    # bom
    t.par(t.rect(27, 24, 35, 84, 2), SARI, 2, 2, 2)
    t.par(t.rect(29, 46, 33, 70, 1), GRI, 3, 1); t.put(t.rect(30, 46, 32, 56), BEYAZ[4])
    t.par(t.rect(26, 40, 36, 44, 1), GRI, 2, 1)
    t.par(t.rect(28, 14, 34, 30, 1), SARI, 3, 1)
    # kepçe
    m = t.poly((19, 6), (43, 6), (43, 20), (40, 23), (22, 23), (19, 20)); t.par(m, GRI, 2, 2)
    t.put(t.rect(22, 9, 40, 18), KOYU[0]); t.put(t.rect(22, 15, 40, 18), AHSAP[1]); t.put(t.rect(25, 14, 36, 15), AHSAP[2])
    for x in range(19, 43, 5): t.par(t.rect(x, 2, x + 2, 6), GRI, 4, 0)
    # kabin
    t.par(t.rect(9, 58, 24, 83, 2), CAM, 1, 1); t.put(t.line(12, 63, 16, 59), CAM[4]); t.put(t.line(12, 65, 18, 59), CAM[3])
    t.par(t.rect(10, 67, 23, 82, 1), BEYAZ, 3, 1); t.put(t.rect(13, 70, 20, 78), BEYAZ[2])
    return t.kontur().im()


def govde(t, cx, y0, y1, hw, kic, sivri=1.6, bel=.42):
    """Tekne planı: önde sivri, geride kic*hw yarı genişlik."""
    m = np.zeros((t.h, t.w), bool)
    for y in range(y0, y1 + 1):
        v = (y - y0) / (y1 - y0)
        g = hw * (1 - (1 - v / bel) ** sivri * 1.0) if v < bel else hw * (1 - (1 - kic) * ((v - bel) / (1 - bel)) ** 2)
        g = max(g, .5)
        m[y] = abs(t.xx[y] - cx) <= g
    return m


def daral(m, n):
    for _ in range(n):
        m = m & kay(m, 1, 0) & kay(m, -1, 0) & kay(m, 0, 1) & kay(m, 0, -1)
    return m


def boat():
    t = T(48, 104)
    for x in (16, 28):                                   # dıştan takma motor
        t.par(t.rect(x, 91, x + 4, 100, 1), KOYU, 2, 2)
    g = govde(t, 24, 2, 93, 20, .86, 2.0, .5); t.ic(g); t.put(g, KIRMIZI[2])
    t.put(g & ~kay(g, 2, 1), KIRMIZI[3]); t.put(g & ~kay(g, -2, -1), KIRMIZI[1])
    b = daral(g, 3); t.bev(b, BEYAZ, 3, 1); t.put(b & ~kay(b, -1, -1), BEYAZ[1])
    d = daral(g, 7) & (t.yy > 44) & (t.yy < 89); t.ic(d, AHSAP[0]); t.put(d, AHSAP[3])
    for x in range(8, 42, 4): t.put(d & (t.xx == x), AHSAP[2])
    t.put(d & ~kay(d, 0, 2), AHSAP[1]); t.put(d & ~kay(d, 1, 0), AHSAP[1])
    # ön güverte kapağı
    h = daral(g, 9) & (t.yy > 14) & (t.yy < 34); t.ic(h, BEYAZ[0]); t.bev(h, BEYAZ, 2, 2)
    m = t.disk(24, 9, 1.6); t.ic(m, BEYAZ[0]); t.put(m, GRI[3])
    c = t.poly((10, 48), (13, 41), (35, 41), (38, 48), (34, 46), (14, 46)); t.ic(c); t.put(c, CAM[3]); t.put(c & (t.yy < 43), CAM[4])
    t.par(t.rect(26, 50, 34, 54), KOYU, 2, 1); m = t.disk(30, 54, 2.6); t.put(m, KOYU[0]); t.put(t.disk(30, 54, 1.3), GRI[4])
    for x in (12, 26):                                   # koltuklar
        t.par(t.rect(x, 59, x + 9, 68, 2), MAVI, 2, 2); t.put(t.rect(x + 1, 66, x + 8, 67), MAVI[0])
    t.par(t.rect(11, 78, 36, 86, 2), MAVI, 2, 2); t.put(t.rect(23, 79, 23, 85), MAVI[1])
    return t.kontur().im()


def sailboat():
    t = T(64, 112)
    cx = 26
    g = govde(t, cx, 2, 108, 18, .62, 1.8, .55); t.ic(g); t.put(g, MAVI[2])
    t.put(g & ~kay(g, 2, 1), MAVI[3]); t.put(g & ~kay(g, -2, -1), MAVI[1])
    d = daral(g, 3); t.put(d, AHSAP[3])
    for x in range(10, 44, 3): t.put(d & (t.xx == x), AHSAP[2])
    t.put(d & ~kay(d, 1, 1), AHSAP[4]); t.put(d & ~kay(d, -1, -1), AHSAP[1])
    k = t.poly((20, 34), (32, 34), (35, 42), (35, 66), (17, 66), (17, 42)); t.par(k, BEYAZ, 3, 1)
    for y in (46, 56):
        t.put(t.rect(18, y, 19, y + 6), CAM[1]); t.put(t.rect(33, y, 34, y + 6), CAM[1])
    q = t.rect(17, 74, 35, 96, 3); t.ic(q, AHSAP[0]); t.put(q, AHSAP[1]); t.put(t.rect(20, 77, 32, 95), AHSAP[2])
    t.put(t.disk(26, 88, 4) & ~t.disk(26, 88, 2.8), KOYU[1]); t.put(t.rect(25, 88, 26, 104), GRI[4])
    # yelkenler: rüzgârla sağa şişmiş, güverteye gölge
    def yelken(p0, p1, sis, r=BEYAZ, golge=True):
        def egri(s):
            pts = []
            for i in range(17):
                u = i / 16; x = p0[0] + (p1[0] - p0[0]) * u; y = p0[1] + (p1[1] - p0[1]) * u
                dx, dy = p1[1] - p0[1], -(p1[0] - p0[0]); L = math.hypot(dx, dy)
                b = s * math.sin(math.pi * u ** .8); pts.append((x + dx / L * b, y + dy / L * b))
            return pts
        a = egri(sis); m = t.poly(*(egri(-1) + a[::-1]))
        if golge:
            gm = kay(m, 3, 4) & (t.a[..., 3] > 0) & ~m
            t.a[gm, :3] = (t.a[gm, :3] * .62).astype(np.uint8)
        t.ic(m); t.put(m, r[3])
        for u, k in ((.72, 4), (.45, 3), (.2, 2)):
            t.put(t.poly(*(egri(-1) + egri(sis * u)[::-1])) & m, r[k])
        return m
    yelken((26, 5), (39, 37), 9)
    yelken((26, 41), (45, 92), 15)
    for u in (.3, .55, .8):
        x, y = 26 + 19 * u, 41 + 51 * u; t.put(t.line(x, y, x + 12 * math.sin(math.pi * u ** .8), y - 5 * math.sin(math.pi * u ** .8)), BEYAZ[1])
    t.put(t.line(26, 41, 45, 92, 2), AHSAP[1])
    m = t.disk(26, 40, 2.6); t.ic(m); t.put(m, GRI[4])
    return t.kontur().im()


def plane():
    W = 124; t = T(W, 100); c = 61.5
    def sim(f):
        a = f(1); return a | a[:, ::-1]
    # kuyruk ve kanat
    kuy = sim(lambda _: t.poly((62, 78), (80, 81), (82, 84), (81, 90), (62, 90))); t.par(kuy, BEYAZ, 3, 1)
    t.put(kuy & (t.yy >= 87), KIRMIZI[2])
    kan = sim(lambda _: t.poly((62, 31), (108, 34), (118, 37), (120, 41), (119, 46), (108, 49), (62, 52))); t.par(kan, BEYAZ, 3, 1, 1)
    t.put(kan & (t.yy < 35), BEYAZ[4])
    for x in (abs(t.xx - c) > 50, (abs(t.xx - c) > 42) & (abs(t.xx - c) < 46)): t.put(kan & daral(kan, 1) & x, KIRMIZI[2])
    t.put(kan & daral(kan, 1) & (abs(t.xx - c) > 50) & (t.yy < 39), KIRMIZI[3])
    f = kan & (t.yy == 45) & (abs(t.xx - c) > 12); t.put(f, BEYAZ[0])
    t.put(kan & (abs(abs(t.xx - c) - 31) < .6) & (t.yy > 45), BEYAZ[0])
    # gövde
    m = np.zeros((t.h, t.w), bool)
    for y in range(9, 95):
        g = 6 + 3.0 * min(1, (y - 9) / 9) if y < 50 else 9.0 - 6.6 * ((y - 50) / 45)
        m[y] = abs(t.xx[y] - c) <= g
    gol = kay(m, 3, 2) & (t.a[..., 3] > 0); t.a[gol, :3] = (t.a[gol, :3] * .7).astype(np.uint8)
    t.ic(m); t.put(m, BEYAZ[3])
    u = (t.xx - c); t.put(m & (u < -3), BEYAZ[4]); t.put(m & ~kay(m, -3, 0), BEYAZ[1]); t.put(m & ~kay(m, -1, 0), BEYAZ[0])
    st = m & (((abs(u) > 4.6) & (t.yy < 52)) | ((t.yy >= 52) & (abs(u) < 1.6))); t.put(st & (t.yy > 15) & (t.yy < 80), KIRMIZI[2])
    t.put(m & (t.yy < 16), KIRMIZI[2]); t.put(m & (t.yy < 16) & (u < -3), KIRMIZI[3]); t.put(m & (t.yy < 16) & (u > 4), KIRMIZI[1])
    for y in (18, 21): t.put(t.rect(58, y, 65, y), BEYAZ[0])
    # kabin
    k = t.poly((57, 27), (66, 27), (69, 33), (68, 50), (65, 55), (58, 55), (55, 50), (54, 33)); t.ic(k); t.put(k, CAM[1])
    t.put(k & (t.yy < 34), CAM[2]); t.put(t.line(57, 32, 60, 28), CAM[4]); t.put(t.line(59, 32, 62, 28), CAM[3])
    t.par(t.rect(56, 36, 67, 47, 1), BEYAZ, 3, 1)
    # dikey dümen + pervane
    t.par(t.rect(61, 76, 62, 95), KIRMIZI, 2, 1)
    p = t.rect(42, 6, 81, 8, 1); t.ic(p); t.put(p, KOYU[2]); t.put(p & (t.yy == 6), KOYU[4]); t.put(p & ((t.xx < 46) | (t.xx > 77)), SARI[3])
    m = t.disk(61.5, 7, 3.5, 5); t.ic(m); t.kure(m, 61.5, 7, 5, GRI)
    return t.kontur().im()


def helicopter():
    t = T(112, 120); c = 55.5; cy = 44
    u = t.xx - c
    for s in (-1, 1):                                    # kızaklar
        x = 55 + s * 17 + (1 if s > 0 else 0)
        t.par(t.rect(x - 1, 24, x + 1, 66, 1), GRI, 3, 1)
        for y in (32, 55): t.par(t.rect(min(x, 55 + s * 8), y, max(x, 55 + s * 8), y + 1), GRI, 2, 1)
    q = t.poly((52, 60), (59, 60), (57, 112), (54, 112)); t.par(q, TURUNCU, 2, 1); t.put(q & (u > 1), TURUNCU[1])
    t.put(q & (t.yy > 92) & (t.yy < 98), BEYAZ[3])
    t.par(t.rect(46, 98, 65, 102, 1), TURUNCU, 2, 2)     # yatay stabilize
    t.par(t.rect(58, 108, 60, 112), GRI, 2, 1); t.par(t.rect(61, 102, 62, 118, 1), KOYU, 3, 1)  # kuyruk pervanesi
    m = t.disk(c, 42, 13.4, 26); t.ic(m); t.put(m, TURUNCU[2])
    t.put(m & ~kay(m, 3, 2), TURUNCU[3]); t.put(m & ~kay(m, 1, 1), TURUNCU[4]); t.put(m & ~kay(m, -3, -2), TURUNCU[1])
    cam = m & daral(m, 2) & (t.yy < 35); t.ic(cam & m); t.put(cam, CAM[1]); t.put(cam & (t.yy < 26), CAM[2])
    t.put(cam & (abs(u) < .9), TURUNCU[1]); t.put(t.line(47, 30, 52, 20, 2) & cam, CAM[4])
    t.put(m & (t.yy > 55) & (t.yy < 59), BEYAZ[3])
    t.par(t.rect(49, 38, 62, 53, 2), TURUNCU, 3, 1); t.put(t.rect(51, 49, 60, 49), TURUNCU[0]); t.put(t.rect(51, 51, 60, 51), TURUNCU[0])
    # ana rotor (çapraz dört pala)
    for k in range(4):
        a = math.radians(38 + 90 * k) if k % 2 == 0 else math.radians(38 + 90 * k)
        dx, dy = math.cos(a), math.sin(a); nx, ny = -dy * 2, dx * 2
        p = t.poly((c + dx * 5 + nx * .6, cy + dy * 5 + ny * .6), (c + dx * 53 + nx, cy + dy * 53 + ny), (c + dx * 53 - nx, cy + dy * 53 - ny), (c + dx * 5 - nx * .6, cy + dy * 5 - ny * .6))
        gm = kay(p, 3, 4) & (t.a[..., 3] > 0); t.a[gm, :3] = (t.a[gm, :3] * .68).astype(np.uint8)
        t.ic(p); t.put(p, KOYU[3]); t.put(p & ~kay(p, 1, 1), GRI[3])
        r = np.hypot(t.xx - c, t.yy - cy); t.put(p & (r > 44) & (r < 49), SARI[3])
    m = t.disk(c, cy, 4.6); t.ic(m); t.kure(m, c, cy, 5, GRI)
    return t.kontur().im()


# ---------------------------------------------------------------- bitki örtüsü
def palm():
    t = T(92, 92); c = 45.5; rnd = random.Random(4)
    def dal(aci, L, r, kiv):
        n = 60; pts = []
        x, y, a = c, c, aci
        for i in range(n):
            x += math.cos(a) * L / n; y += math.sin(a) * L / n; a += kiv / n
            pts.append((x, y, a))
        im = Image.new("1", (t.w, t.h)); d = ImageDraw.Draw(im); us = Image.new("1", (t.w, t.h)); du = ImageDraw.Draw(us)
        for i in range(5, n, 4):
            x, y, a = pts[i]; v = i / n
            g = 7.6 * math.sin(math.pi * min(1, .14 + v * .82)) ** .6
            for s in (-1, 1):
                b = a + s * 1.02; ex, ey = x + math.cos(b) * g, y + math.sin(b) * g
                q = [(x - math.cos(a) * 1.8, y - math.sin(a) * 1.8), (ex, ey), (x + math.cos(a) * 1.8, y + math.sin(a) * 1.8)]
                d.polygon(q, fill=1)
                if math.cos(b) * -.6 + math.sin(b) * -.8 > -.1: du.polygon(q, fill=1)
        m, um = np.array(im), np.array(us)
        t.ic(m, r[0]); t.put(m, r[2]); t.put(um & m, r[3])
        for i in range(n - 1): 
            X, Y = int(pts[i][0]), int(pts[i][1])
            if 0 <= X < t.w and 0 <= Y < t.h: t.a[Y, X] = (*r[4], 255)
    alt = ramp("0f3330", "16473a", "1d5a3e", "2a7446", "3f8d4d")
    for i in range(4): dal(i * math.tau / 4 + .62, 34, alt, .5)
    for i in range(7): dal(i * math.tau / 7 + .05 + rnd.uniform(-.1, .1), 40 + rnd.randint(-2, 3), YESIL, .55)
    for x, y in ((41, 47), (49, 49), (46, 42)):
        m = t.disk(x, y, 3.4); t.ic(m, AHSAP[0]); t.kure(m, x, y, 4, AHSAP)
    return t.kontur().im()


def pine(kar=False):
    t = T(68, 68); c = 33.5; rnd = random.Random(7)
    kat = [(31, 0, 13), (25, 1, 12), (19, 2, 10), (12.5, 3, 8), (6.5, 4, 6)]
    for n, (R, k, uc) in enumerate(kat):
        p = []; of = n * .37
        for i in range(uc * 2):
            a = of + i * math.pi / uc; r = R * (rnd.uniform(.92, 1) if i % 2 == 0 else .70)
            p.append((c + math.cos(a) * r, c + math.sin(a) * r))
        m = t.poly(*p)
        gm = kay(m, 2, 3) & (t.a[..., 3] > 0) & ~m; t.put(gm, CAM_YESIL[0])
        k0 = min(3, k); t.ic(m, CAM_YESIL[0]); t.put(m, CAM_YESIL[max(1, k0)])
        ust = m & ((t.xx - c) * .6 + (t.yy - c) * .8 < -R * .12); t.put(ust, CAM_YESIL[min(4, max(1, k0) + 1)])
        for i in range(0, uc * 2, 2):                     # dal omurgaları
            a = of + i * math.pi / uc
            t.put(t.line(c + math.cos(a) * R * .45, c + math.sin(a) * R * .45, c + math.cos(a) * R * .82, c + math.sin(a) * R * .82) & m, CAM_YESIL[max(0, k0 - 1)])
        if kar:
            u = (t.xx - c) * .6 + (t.yy - c) * .8; rr = np.hypot(t.xx - c, t.yy - c)
            s = m & kay(m, -2, -2) & kay(m, -1, -2) & (rr < R * (.93 - .16 * (u > 0)))
            t.put(s, KAR[2]); t.put(s & (u < R * .1), KAR[3]); t.put(s & (u < -R * .3), KAR[4]); t.put(s & (u > R * .45), KAR[1])
    return t.kontur().im()


def yaprakli(pal, seed, w=76):
    t = T(w, w); c = (w - 1) / 2; rnd = random.Random(seed)
    top = []
    for R, n, r in ((w * .355, 13, 9), (w * .24, 9, 9.5), (w * .1, 5, 9)):
        f = rnd.random() * 6
        for i in range(n):
            a = f + i * math.tau / n; q = R * rnd.uniform(.92, 1.06)
            top.append((c + math.cos(a) * q, c + math.sin(a) * q, r * rnd.uniform(.85, 1.1)))
    for x, y, r in top:
        isik = -((x - c) * .6 + (y - c) * .8) / (w * .4)
        k = 2 if isik > -.25 else 1
        if math.hypot(x - c, y - c) < w * .3 and isik > -.1: k = 3 if isik > .2 else 2
        m = t.disk(x, y, r)
        m &= ~((np.hypot(t.xx - x, t.yy - y) > r - 1.2) & ((t.xx * 7 + t.yy * 5) % 4 == 0))
        t.put(kay(m, 1, 2) & (t.a[..., 3] > 0) & ~m, pal[0])
        t.put(m, pal[max(0, k - 1)]); t.put(t.disk(x - 1, y - 1.3, r - 1.6) & m, pal[k]); t.put(t.disk(x - 2.3, y - 2.8, r * .5) & m, pal[min(4, k + 1)])
        for _ in range(7):                                # yaprak lekeleri
            a, q = rnd.random() * math.tau, rnd.random() * r * .8
            X, Y = int(x + math.cos(a) * q), int(y + math.sin(a) * q)
            if 0 <= X < w - 1 and 0 <= Y < w: t.a[Y, X:X + 2] = (*pal[min(4, k + 1) if rnd.random() < .6 else max(0, k - 1)], 255)
    return t.kontur(tuple(int(v * .6) for v in pal[0])).im()


def cactus():
    t = T(60, 50); K = ramp("123a34", "1c5a44", "2c7f50", "4ba65c", "8fd070")
    def kol(x0, y0, x1, y1, r):
        m = t.line(x0, y0, x1, y1, int(r * 2)) | t.disk(x0, y0, r) | t.disk(x1, y1, r); t.ic(m, K[0]); t.put(m, K[2])
        t.put(m & ~kay(m, 0, 2), K[3]); t.put(m & ~kay(m, 0, -2), K[1])
        t.put(t.line(x0, y0, x1, y1), K[1])
    def bas(x, y, r, n):
        m = t.disk(x, y, r); t.ic(m, K[0]); t.kure(m, x, y, r + 1, K[:1] + K[1:4] + K[3:4])
        an = np.arctan2(t.yy - y, t.xx - x); rr = np.hypot(t.xx - x, t.yy - y)
        d = (an / math.tau * n) % 1
        t.put(m & (d < .28) & (rr > r * .28), K[1]); t.put(m & (d > .5) & (d < .72) & (rr > r * .3) & (t.xx + t.yy < x + y + r * .5), K[4])
        for i in range(n):                                # dikenler
            a = (i + .62) / n * math.tau
            for q in (.55, .92):
                X, Y = round(x + math.cos(a) * r * q), round(y + math.sin(a) * r * q); t.a[Y, X] = (255, 246, 214, 255)
        t.put(t.disk(x, y, max(1.2, r * .2)), K[4])
    kol(28, 26, 9, 18, 5); kol(28, 26, 50, 33, 5)
    bas(9, 17, 7, 8); bas(51, 33, 6.5, 8); bas(29, 25, 14, 12)
    for x, y in ((29, 24), (8, 16)):                      # çiçek
        for dx, dy in ((0, -2), (2, 0), (0, 2), (-2, 0)): t.put(t.disk(x + dx, y + dy, 1.5), hx("f0588f"))
        t.put(t.disk(x, y, 1), SARI[3])
    return t.kontur().im()


# ---------------------------------------------------------------- eşya
def rock():
    t = T(50, 44)
    dis = [(6, 25), (9, 12), (19, 4), (32, 3), (42, 10), (46, 23), (41, 35), (28, 41), (14, 38)]
    ust = [(13, 20), (20, 11), (31, 10), (36, 18), (31, 27), (19, 28)]
    es = [(0, 0), (1, 0), (2, 1), (3, 2), (4, 3), (5, 3), (6, 4), (7, 4), (8, 5)]
    t.put(t.poly(*dis), TAS[1])
    for i in range(9):
        a, b = dis[i], dis[(i + 1) % 9]; ua, ub = ust[es[i][1]], ust[es[(i + 1) % 9][1]]
        mx, my = (a[0] + b[0]) / 2 - 26, (a[1] + b[1]) / 2 - 22
        l = -(mx * .6 + my * .8) / 20; k = 3 if l > .5 else 2 if l > -.1 else 1 if l > -.75 else 0
        t.put(t.poly(a, b, ub, ua), TAS[k])
    m = t.poly(*ust); t.put(m, TAS[3]); t.put(m & ~kay(m, 2, 2), TAS[4])
    for a, b in (((20, 11), (24, 18)), ((24, 18), (22, 23)), ((24, 18), (29, 20)), ((36, 18), (41, 21)), ((31, 27), (33, 33))): t.put(t.line(*a, *b), TAS[1])
    for x, y in ((14, 33), (17, 34), (12, 30), (15, 31), (38, 13), (40, 15)): t.put(t.disk(x, y, 1.5), YESIL[3])
    return t.kontur().im()


def umbrella():
    t = T(58, 58); c = 28.5; n = 8; R = 27
    p = []
    for i in range(n):
        a = math.tau * (i + .5) / n; p.append((c + math.cos(a) * R, c + math.sin(a) * R))
        b = a + math.pi / n; p.append((c + math.cos(b) * R * .885, c + math.sin(b) * R * .885))
    m = t.poly(*p); an = (np.arctan2(t.yy - c, t.xx - c) / math.tau * n - .5) % n; d = an.astype(int); rr = np.hypot(t.xx - c, t.yy - c)
    for i in range(n):
        a = math.tau * (i + 1) / n; l = -(math.cos(a) * .6 + math.sin(a) * .8); r = KIRMIZI if i % 2 else BEYAZ
        k = (3 if l > .3 else 2 if l > -.5 else 1) if i % 2 else (4 if l > .3 else 3 if l > -.5 else 2)
        s = m & (d == i); t.put(s, r[k]); t.put(s & (rr < R * .5), r[min(4, k + 1)]); t.put(s & (rr > R * .84), r[max(0, k - 1)])
        t.put(s & ((an % 1) < .09) & (rr > 5), r[max(0, k - 2)])
    q = t.disk(c, c, 3); t.ic(q, KIRMIZI[0]); t.kure(q, c, c, 3.6, SARI)
    return t.kontur().im()


def tent():
    t = T(64, 74); L, O, Rr = 5, 31, 57
    sol = t.poly((L, 10), (O, 4), (O, 66), (L, 62)); sag = t.poly((O, 4), (Rr, 10), (Rr, 62), (O, 66))
    for x, y in ((1, 5), (61, 5), (1, 68), (61, 68)):     # gergi ipleri
        t.put(t.line(x, y, O + (L - O if x < 30 else Rr - O), 10 if y < 30 else 62), SAMAN[4]); t.put(t.disk(x, y, 1.5), GRI[2])
    t.ic(sol | sag); t.put(sol, TURUNCU[3]); t.put(sag, TURUNCU[1])
    for y in (22, 50):
        t.put(sol & (t.yy >= y) & (t.yy < y + 3), TURUNCU[4]); t.put(sag & (t.yy >= y) & (t.yy < y + 3), TURUNCU[2])
    t.put(sol & ~kay(sol, 2, 0), TURUNCU[2]); t.put(sag & ~kay(sag, -2, 0), TURUNCU[0]); t.put(sol & ~kay(sol, 0, 1), TURUNCU[4])
    g = t.poly((O, 40), (O + 14, 65), (O - 14, 65)) & (sol | sag); t.ic(g, TURUNCU[0]); t.put(g, KOYU[0])
    t.put(t.poly((O, 40), (O - 14, 65), (O - 7, 65)) & (sol | sag), TURUNCU[4]); t.put(t.poly((O, 40), (O + 14, 65), (O + 7, 65)) & (sol | sag), TURUNCU[2])
    t.put(t.rect(O - 1, 4, O, 40), SAMAN[4]); t.put(t.rect(O + 1, 5, O + 1, 40), TURUNCU[0])
    return t.kontur().im()


def haybale():
    t = T(54, 42); rnd = random.Random(3)
    m = t.rect(3, 3, 49, 37, 5); t.silo(m, SAMAN, "y")
    for _ in range(190):
        x, y = rnd.randint(5, 45), rnd.randint(4, 36); k = rnd.random(); L = rnd.randint(3, 6)
        q = t.rect(x, y, x + L, y) & m; v = (y - 3) / 34; b = 3 if v < .6 else 2
        t.put(q, SAMAN[min(4, b + 1) if k < .45 else b - 1 if k < .85 else max(0, b - 2)])
    for x in (15, 36):                                    # balya ipi
        t.put(m & (t.xx == x), KIRMIZI[2]); t.put(m & (t.xx == x + 1), SAMAN[0])
    for x in (3, 4): t.put(m & (t.xx == x), SAMAN[4 if x == 3 else 3])
    t.put(m & (t.xx > 47), SAMAN[1])
    for x, y in ((0, 14), (1, 27), (51, 9), (52, 30)): t.put(t.rect(x, y, x + 1, y), SAMAN[3])
    return t.kontur().im()


def crate():
    t = T(36, 36); t.put(t.rect(2, 2, 33, 33), AHSAP[2])
    for y in range(7, 29, 6):
        t.put(t.rect(7, y, 28, y), AHSAP[0]); t.put(t.rect(7, y + 1, 28, y + 1), AHSAP[3])
    d = t.line(8, 27, 27, 8, 5) & t.rect(7, 7, 28, 28); t.par(d, AHSAP, 3, 1, 1, AHSAP[0])
    for m in (t.rect(2, 2, 7, 33), t.rect(28, 2, 33, 33), t.rect(2, 2, 33, 7), t.rect(2, 28, 33, 33)): t.par(m, AHSAP, 3, 1, 1, AHSAP[0])
    for x in (4, 30):
        for y in (4, 30): t.put(t.rect(x, y, x + 1, y + 1), GRI[1]); t.a[y, x] = (*GRI[4], 255)
    return t.kontur().im()


def barrel():
    t = T(32, 32); c = 15.5
    m = t.disk(c, c, 13.4); t.put(m, MAVI[2]); u = (t.xx - c) * .6 + (t.yy - c) * .8; r = np.hypot(t.xx - c, t.yy - c)
    t.put(m & (r > 11) & (u < -3), MAVI[4]); t.put(m & (r > 11) & (u > 4), MAVI[1])
    t.put(m & (r <= 11) & (r > 9.8), MAVI[0]); t.put(m & (r <= 9.8) & (u > 4), MAVI[3]); t.put(m & (r <= 9.8) & (u < -6), MAVI[1])
    for x, y, q in ((11, 19, 2.6), (20, 11, 1.8)): k = t.disk(x, y, q); t.ic(k, MAVI[0]); t.kure(k, x, y, q + .8, GRI)
    return t.kontur().im()


def logs():
    t = T(74, 50); rnd = random.Random(11)
    for (x0, x1), y in (((6, 68), 5), ((3, 66), 16), ((8, 70), 27), ((4, 67), 38)):
        m = t.rect(x0, y - 2, x1, y + 8, 3); t.ic(m); t.silo(m, AHSAP[:4] + [hx("d69c58")], "y")
        for _ in range(13):
            x = rnd.randint(x0 + 6, x1 - 13); q = rnd.randint(y, y + 6); t.put(t.rect(x, q, x + rnd.randint(3, 8), q), AHSAP[1])
        e = t.disk(x0 + 2.5, y + 3, 3, 5.4); t.put(e, AHSAP[4]); t.put(t.disk(x0 + 2.5, y + 3, 1.8, 3.4), AHSAP[3]); t.put(t.disk(x0 + 2.5, y + 3, .9, 1.6), AHSAP[1])
        t.put(t.rect(x1 - 1, y, x1, y + 6), AHSAP[1])
    for x in (20, 52): t.put(t.rect(x, 3, x + 1, 46), GRI[3]); t.put(t.rect(x + 2, 3, x + 2, 46), AHSAP[0])
    return t.kontur().im()


GUZ = ramp("5c1f1a", "9a3518", "d05c1c", "ef8d2a", "ffc44d")
SPRITE = {
    "bus": bus, "ambulance": ambulance, "firetruck": firetruck, "garbage": garbage,
    "truck_small": lambda: kaynak("boxtruck_blue"), "dumptruck": lambda: kaynak("mediumtruck_yellow"),
    "camper": lambda: kaynak("camper_white"), "jeep": lambda: kaynak("jeep_green"),
    "tractor": tractor, "excavator": excavator, "boat": boat, "sailboat": sailboat, "plane": plane, "helicopter": helicopter,
    "palm": palm, "pine": pine, "pine_snow": lambda: pine(True), "cactus": cactus, "tree_autumn": lambda: yaprakli(GUZ, 5),
    "rock": rock, "umbrella": umbrella, "tent": tent, "haybale": haybale, "crate": crate, "barrel": barrel, "logs": logs,
}


def main():
    im = {}
    for ad, f in SPRITE.items():
        s = f().convert("RGBA"); s = s.crop(s.getbbox())
        a = np.array(s); assert set(np.unique(a[..., 3])) <= {0, 255}, ad
        a[a[..., 3] == 0] = 0; im[ad] = Image.fromarray(a, "RGBA")
    W, B, yer = 512, 2, {}
    x = y = B; h = 0
    for ad in sorted(im, key=lambda k: (-im[k].height, k)):
        s = im[ad]
        if x + s.width + B > W: x, y, h = B, y + h + B, 0
        yer[ad] = [x, y, *s.size]; x += s.width + B; h = max(h, s.height)
    at = Image.new("RGBA", (W, y + h + B))
    for ad, (x, y, w, h) in yer.items(): at.paste(im[ad], (x, y))
    at.save(KOK / "src/assets/props.png", optimize=True)
    (KOK / "src/props.json").write_text(json.dumps({k: yer[k] for k in SPRITE}, separators=(",", ":")) + "\n")
    print(at.size, {k: v[2:] for k, v in yer.items()})
    if len(sys.argv) > 1: onizle(im, sys.argv[1])


def onizle(im, yol, z=4, W=480):
    arac = json.loads((KOK / "src/sprites.json").read_text())["sedan_blue"]
    car = Image.open(KOK / "src/assets/cars.png").convert("RGBA").crop((arac[0], arac[1], arac[0] + arac[2], arac[1] + arac[3]))
    L = [("ARABA", car)] + list(im.items()); yer = []; x = y = 6; h = 0
    for ad, s in L:
        if x + s.width + 6 > W: x, y, h = 6, y + h + 12, 0
        yer.append((ad, s, x, y)); x += max(s.width, len(ad) * 2 + 4) + 8; h = max(h, s.height)
    o = Image.new("RGBA", (W, y + h + 12), hx("3a3f47"))
    for ad, s, x, y in yer: o.alpha_composite(s, (x, y))
    o = o.resize((o.width * z, o.height * z), 0); d = ImageDraw.Draw(o)
    for ad, s, x, y in yer: d.text((x * z, (y + s.height + 1) * z), ad, fill="white", font_size=22)
    o.save(yol)


if __name__ == "__main__":
    main()
