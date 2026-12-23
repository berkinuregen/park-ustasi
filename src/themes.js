// Bölgeler: her 10 bölümde bir yeni ortam. Tema hem görüntüyü (zemin, çevre, ağaç, hava) hem de çıkabilecek mekân türlerini belirler.
// sides: yol kenarını dolduran parçalar. 'b:<stil>' bina, diğerleri arazi malzemesi (src/terrain.js boyar).
export const THEMES = {
  city: { name: 'Şehir', color: '#4da3ff', ground: 'asphalt', sides: null, tree: null, weather: ['', '', '', 'night', 'rain'],
    arch: ['column', 'row', 'angled', 'parallel', 'station', 'crossroads', 'courtyard', 'roundabout', 'alley', 'garage', 'mixed'], area: ['Merkez', 'Yeni Mahalle', 'Çarşı', 'Kavaklı', 'Moda'] },
  beach: { name: 'Sahil', color: '#ffd34d', ground: 'promenade', sides: ['sand', 'sand', 'water', 'b:shop'], tree: 'palm', weather: ['', '', '', '', 'night'],
    arch: ['angled', 'zigzag', 'ferry', 'circle', 'row', 'campsite', 'parallel', 'roundabout'], area: ['Plaj', 'Kumsal', 'Koy', 'Yalı', 'Burun'] },
  farm: { name: 'Köy', color: '#8bcf5d', ground: 'dirt', sides: ['field', 'crop', 'field', 'b:barn'], tree: null, weather: ['', '', '', 'rain', 'night'],
    arch: ['farmyard', 'driveway', 'zigzag', 'campsite', 'circle', 'deadend', 'courtyard'], area: ['Bağlar', 'Değirmen', 'Çayır', 'Pınar', 'Harman'] },
  harbor: { name: 'Liman', color: '#33c3d6', ground: 'concrete', sides: ['water', 'cont', 'water', 'b:flat'], tree: null, weather: ['', '', 'rain', 'night'],
    arch: ['containers', 'ferry', 'loading', 'zigzag', 'maze', 'alley', 'spiral'], area: ['İskele', 'Rıhtım', 'Tersane', 'Mendirek', 'Gümrük'] },
  autumn: { name: 'Sonbahar', color: '#ff8a3d', ground: 'leaves', sides: ['b:house', 'leafy', 'b:house2', 'leafy'], tree: 'tree_autumn', weather: ['', '', '', 'rain', 'rain'],
    arch: ['driveway', 'roundabout', 'circle', 'deadend', 'crossroads', 'campsite', 'courtyard', 'angled'], area: ['Çınar', 'Kestane', 'Park', 'Koru', 'Göl Kenarı'] },
  site: { name: 'Şantiye', color: '#f0be28', ground: 'gravel', sides: ['mud', 'b:flat', 'mud', 'cont'], tree: null, weather: ['', '', '', 'rain', 'night'],
    arch: ['barrels', 'containers', 'loading', 'courtyard', 'spiral', 'farmyard', 'maze'], area: ['Temel', 'Kuzey', 'Vinç', 'Blok A', 'Blok B'] },
  snow: { name: 'Dağ', color: '#cfe3ff', ground: 'ice', sides: ['snowy', 'snowy', 'b:house', 'snowy'], tree: 'pine', weather: ['snow', '', 'snow', 'night'],
    arch: ['campsite', 'zigzag', 'driveway', 'circle', 'deadend', 'courtyard', 'column', 'roundabout'], area: ['Zirve', 'Yayla', 'Kayak', 'Çamlık', 'Yokuş'] },
  desert: { name: 'Çöl', color: '#e8a530', ground: 'desert', sides: ['dune', 'dune', 'b:adobe', 'dune'], tree: 'cactus', weather: ['', '', '', 'night'],
    arch: ['station', 'zigzag', 'barrels', 'row', 'farmyard', 'circle', 'campsite', 'mixed'], area: ['Vaha', 'Kanyon', 'Kervan', 'Kum', 'Güneş'] },
  airport: { name: 'Havaalanı', color: '#b9c2cc', ground: 'tarmac', sides: ['turf', 'b:office', 'turf', 'b:flat'], tree: null, weather: ['', '', '', 'rain', 'night'],
    arch: ['apron', 'row', 'garage', 'maze', 'loading', 'roundabout', 'spiral'], area: ['Terminal', 'Hangar', 'Kargo', 'Pist', 'VIP'] },
  neon: { name: 'Neon Şehir', color: '#ff4fa3', ground: 'neon', sides: ['b:neon', 'b:neon2', 'b:neon3', 'b:neon'], tree: null, weather: ['night'],
    arch: ['spiral', 'crossroads', 'garage', 'parallel', 'station', 'roundabout', 'column', 'maze', 'courtyard'], area: ['Gece', 'Kule', 'Arcade', 'Lazer', 'Piksel'] },
};
// Bölge sırası (10'ar bölüm). Aynı bölge ikinci kez geldiğinde mekân dizisi ve haritalar farklıdır.
export const DISTRICTS = ['city', 'beach', 'farm', 'autumn', 'harbor', 'snow', 'site', 'desert', 'airport', 'neon',
  'beach', 'city', 'snow', 'farm', 'neon', 'harbor', 'desert', 'autumn', 'site', 'airport',
  'neon', 'beach', 'site', 'snow', 'harbor', 'city', 'desert', 'airport', 'autumn', 'neon'];
export const themeOf = n => DISTRICTS[Math.floor((n - 1) / 10) % DISTRICTS.length];
export const MODES = {
  park: { name: 'Park', icon: null },
  exit: { name: 'Çıkış', icon: 'exit', tip: 'Sıkışık yerden çık ve ÇIKIŞ alanına ulaş.' },
  delivery: { name: 'Teslimat', icon: 'box', tip: 'Önce paket noktalarında dur, sonra park et.' },
  valet: { name: 'Vale', icon: 'key', tip: 'Birden fazla araba var: sırayla hepsini park et.' },
  rush: { name: 'Zamana Karşı', icon: 'clock', tip: 'Süre bitmeden park et. Her coin +2 sn!' },
};
// Oyun türü sırası: ilk görünüşler 13-19 arasında tek tek gelir; her onlukta yaklaşık yarısı düz park
const CYCLE = ['exit', 'park', 'delivery', 'park', 'valet', 'rush', 'park', 'delivery', 'park', 'valet'];
export function modeOf(n) { if (n < 13) return 'park'; const k = n - 13; return CYCLE[(k + 3 * Math.floor(k / 10)) % 10]; }
