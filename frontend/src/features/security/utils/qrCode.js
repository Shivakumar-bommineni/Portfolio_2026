// Makes the QR code for the two-step setup inside the browser: the secret must not go to an online QR service.
// Byte mode, error correction M, sizes 1-10 (up to 213 characters). Checked against a real QR reader.

// Per size: all codewords, error correction codewords per block, blocks, middle positions of the small squares
const SIZES = [
  [26, 10, 1, []], [44, 16, 1, [6, 18]], [70, 26, 1, [6, 22]], [100, 18, 2, [6, 26]], [134, 24, 2, [6, 30]],
  [172, 16, 4, [6, 34]], [196, 18, 4, [6, 22, 38]], [242, 22, 4, [6, 24, 42]], [292, 22, 5, [6, 26, 46]], [346, 26, 5, [6, 28, 50]],
];

/* ---------- error correction (Reed-Solomon over GF(256)) ---------- */
const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

const errorCodewords = (data, count) => {
  let gen = [1];
  for (let i = 0; i < count; i++) {
    const next = [...gen, 0];
    gen.forEach((g, k) => { next[k + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rest = [...data, ...Array(count).fill(0)];
  data.forEach((_, i) => {
    const lead = rest[i];
    gen.forEach((g, k) => { rest[i + k] ^= mul(g, lead); });
  });
  return rest.slice(data.length);
};

/* ---------- text → codewords ---------- */
const codewordsOf = (bytes, version) => {
  const [total, ecc, blocks] = SIZES[version - 1];
  const room = total - ecc * blocks;
  const bits = [];
  const add = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push(value >> i & 1); };
  add(4, 4);
  add(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => add(b, 8));
  add(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0; data.length < room; pad++) data.push(pad % 2 ? 0x11 : 0xec);

  // Split into blocks (the last ones may be one longer) and mix them
  const short = Math.floor(room / blocks);
  const longer = room % blocks;
  let at = 0;
  const parts = Array.from({ length: blocks }, (_, i) => data.slice(at, at += short + (i >= blocks - longer ? 1 : 0)));
  const errors = parts.map((p) => errorCodewords(p, ecc));
  const out = [];
  for (let i = 0; i <= short; i++) parts.forEach((p) => { if (i < p.length) out.push(p[i]); });
  for (let i = 0; i < ecc; i++) errors.forEach((e) => out.push(e[i]));
  return out;
};

/* ---------- drawing ---------- */
const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
  (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0,
];

const withCheck = (value, length, poly) => {
  let rest = value << length;
  const top = (n) => 31 - Math.clz32(n);
  while (rest && top(rest) >= length) rest ^= poly << (top(rest) - length);
  return value << length | rest;
};

/** The squares every code of this size has; undefined = free for data. */
const frame = (version) => {
  const n = version * 4 + 17;
  const grid = Array.from({ length: n }, () => Array(n).fill(undefined));
  const square = (row, col, reach) => {
    for (let r = -reach; r <= reach; r++) for (let c = -reach; c <= reach; c++) {
      const ring = Math.max(Math.abs(r), Math.abs(c));
      if (grid[row + r]?.[col + c] === undefined && row + r >= 0 && row + r < n && col + c >= 0 && col + c < n) grid[row + r][col + c] = reach === 2 ? ring !== 1 : ring !== 2 && ring !== 4;
    }
  };
  [[3, 3], [3, n - 4], [n - 4, 3]].forEach(([r, c]) => square(r, c, 4));
  const middles = SIZES[version - 1][3];
  middles.forEach((r, i) => middles.forEach((c, k) => {
    const last = middles.length - 1;
    if (!((i === 0 && k === 0) || (i === 0 && k === last) || (i === last && k === 0))) square(r, c, 2);
  }));
  for (let i = 8; i < n - 8; i++) { grid[6][i] ??= i % 2 === 0; grid[i][6] ??= i % 2 === 0; }
  return grid;
};

const drawFormat = (grid, mask) => {
  const n = grid.length;
  const bits = withCheck(mask, 10, 0x537) ^ 0x5412; // 00 = level M
  for (let i = 0; i < 15; i++) {
    const on = Boolean(bits >> i & 1);
    const [r, c] = i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i];
    grid[r][c] = on;
    if (i < 8) grid[8][n - 1 - i] = on; else grid[n - 15 + i][8] = on;
  }
  grid[n - 8][8] = true;
};

const drawVersion = (grid, version) => {
  if (version < 7) return;
  const bits = withCheck(version, 12, 0x1f25);
  for (let i = 0; i < 18; i++) {
    const a = Math.floor(i / 3);
    const b = grid.length - 11 + i % 3;
    grid[a][b] = grid[b][a] = Boolean(bits >> i & 1);
  }
};

/** How hard a pattern is to read; the mask with the lowest number is used. */
const penalty = (grid) => {
  const n = grid.length;
  let score = 0;
  const lines = [...grid, ...grid.map((_, c) => grid.map((row) => row[c]))].map((l) => l.map(Number).join(''));
  lines.forEach((l) => {
    (l.match(/0{5,}|1{5,}/g) || []).forEach((run) => { score += run.length - 2; });
    score += 40 * (l.match(/(?=10111010000|00001011101)/g) || []).length;
  });
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) if (grid[r][c] === grid[r - 1][c] && grid[r][c] === grid[r][c - 1] && grid[r][c] === grid[r - 1][c - 1]) score += 3;
  const dark = grid.flat().filter(Boolean).length / (n * n);
  return score + 10 * Math.floor(Math.abs(dark * 20 - 10));
};

/** The QR code of a text as rows of true (dark) and false. */
export default function qrCode(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const version = SIZES.findIndex(([total, ecc, blocks], i) => bytes.length + (i < 9 ? 2 : 3) <= total - ecc * blocks) + 1;
  if (!version) throw new Error('Text is too long for a QR code');

  const base = frame(version);
  drawFormat(base, 0); // keeps these places free of data
  drawVersion(base, version);
  const bits = codewordsOf(bytes, version).flatMap((b) => [7, 6, 5, 4, 3, 2, 1, 0].map((i) => b >> i & 1));

  // Data runs in columns of two, from the bottom right, up and down
  const places = [];
  const n = base.length;
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++) for (const c of [right, right - 1]) {
      const r = up ? n - 1 - i : i;
      if (base[r][c] === undefined) places.push([r, c]);
    }
  }
  const options = MASKS.map((mask, m) => {
    const grid = base.map((row) => [...row]);
    places.forEach(([r, c], i) => { grid[r][c] = Boolean(bits[i]) !== mask(r, c); });
    drawFormat(grid, m);
    return { grid, score: penalty(grid) };
  });
  return options.reduce((best, o) => (o.score < best.score ? o : best)).grid;
}
