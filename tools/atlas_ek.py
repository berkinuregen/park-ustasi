# Oyuncu için seçilebilir arabaları (MinZinn Pixel Vehicles, CC BY 4.0) kuzey kare 000'dan kırpıp
# public/sprites/cars.png'nin altına yeni bir sıra olarak ekler, src/sprites.json'a "p_<ad>" anahtarlarıyla yazar.
# Kullanım: python tools/atlas_ek.py <MinZinn klasörü (açılmış zip)>
import sys, glob, json, cv2, numpy as np
src = sys.argv[1]
CARS = {  # anahtar: (klasör, renk alt klasörü ya da None)
  'p_sedan': ('SEDAN TOPDOWN', 'Red'), 'p_hatchback': ('HATCHBACK TOPDOWN', 'Red'), 'p_coupe': ('COUPE TOPDOWN', 'Red'),
  'p_wagon': ('WAGON TOPDOWN', 'Red'), 'p_van': ('VAN TOP DOWN', 'Red'), 'p_suv': ('SUV TOPDOWN', 'Red'),
  'p_pickup': ('PICKUP TOPDOWN', 'Red'), 'p_minivan': ('MINIVAN TOPDOWN', 'Red'), 'p_luxury': ('LUXURY TOPDOWN', 'Red'),
  'p_muscle': ('MUSCLECAR TOPDOWN', 'Red'), 'p_supercar': ('SUPERCAR TOPDOWN', 'Red'),
  'p_taxi': ('TAXI TOPDOWN', None), 'p_police': ('POLICE TOPDOWN', None),
}
atlas = cv2.imread('public/sprites/cars.png', cv2.IMREAD_UNCHANGED)
spr = json.load(open('src/sprites.json'))
spr = {k: v for k, v in spr.items() if not k.startswith('p_')}
H0 = max(v[1] + v[3] for v in spr.values()) + 1
crops = {}
for k, (d, col) in CARS.items():
    pat = f'{src}/{d}/{col}/**/*NORTH_000.png' if col else f'{src}/{d}/**/*NORTH_000.png'
    f = sorted(glob.glob(pat, recursive=True))[0]
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED); ys, xs = (im[:, :, 3] > 0).nonzero()
    crops[k] = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
rowh = max(c.shape[0] for c in crops.values())
W = max(atlas.shape[1], sum(c.shape[1] + 2 for c in crops.values()) + 1)
out = np.zeros((H0 + rowh + 2, W, 4), np.uint8); out[:atlas.shape[0], :atlas.shape[1]] = atlas[:H0 + rowh + 2] if atlas.shape[0] > H0 else atlas
out[H0:] = 0
x = 1
for k, c in crops.items():
    h, w = c.shape[:2]; out[H0 + 1:H0 + 1 + h, x:x + w] = c; spr[k] = [x, H0 + 1, w, h]; x += w + 2
cv2.imwrite('public/sprites/cars.png', out)
json.dump(spr, open('src/sprites.json', 'w'), separators=(',', ':'))
print('eklendi', {k: spr[k][2:] for k in crops}, out.shape)
