// Pixel ikonlar: küçük bitmap'lerden keskin kenarlı SVG (arayüzdeki tüm semboller)
const B = {
  star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '##...##'],
  heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
  lock: ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'],
  menu: ['#######', '.......', '#######', '.......', '#######'],
  restart: ['..####.#', '.#....##', '#....###', '#.......', '#......#', '#......#', '.#....#.', '..####..'],
  left: ['...#', '..##', '.###', '####', '.###', '..##', '...#'],
  right: ['#...', '##..', '###.', '####', '###.', '##..', '#...'],
  up: ['...#...', '..###..', '.#####.', '#######'],
  rev: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  next: ['#..#..', '##.##.', '######', '##.##.', '#..#..'],
};
export function ic(name, color = 'currentColor', px = 3, shadow = 'rgba(0,0,0,.45)') {
  const rows = B[name], h = rows.length, w = rows[0].length;
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
  const sh = shadow ? `<g fill="${shadow}" transform="translate(0 1)">${r}</g>` : '';
  return `<svg class="ic" width="${w * px}" height="${(h + (shadow ? 1 : 0)) * px}" viewBox="0 0 ${w} ${h + (shadow ? 1 : 0)}" shape-rendering="crispEdges" aria-hidden="true">${sh}<g fill="${color}">${r}</g></svg>`;
}
