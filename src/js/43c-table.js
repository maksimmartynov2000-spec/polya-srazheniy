// ===================== СТОЛ (22.12.2026) =====================
// Под таверной и боем — деревянный стол при свете лампы: доски рисуются один раз кодом (canvas → картинка) и лежат
// на отдельном слое #table под экраном. Экран таверны перерисовывается после каждого действия, стол — никогда.

const TABLE_PX = 768;
// шум с повтором по краям плитки: решётка nx × ny случайных чисел, между ними — плавный переход
function woodNoise(rnd, nx, ny) {
  const g = Float32Array.from({ length: nx * ny }, () => rnd());
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => { // x, y — доли плитки 0…1
    const fx = x * nx, fy = y * ny, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    const a = g[(y0 % ny) * nx + (x0 % nx)], b = g[(y0 % ny) * nx + ((x0 + 1) % nx)];
    const c = g[((y0 + 1) % ny) * nx + (x0 % nx)], d = g[((y0 + 1) % ny) * nx + ((x0 + 1) % nx)];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}
function woodPixels(px) {
  let s = 20261222; // свой генератор: стол всегда один и тот же
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const warp = woodNoise(rnd, 3, 14), fine = woodNoise(rnd, 7, 256), mid = woodNoise(rnd, 4, 70), big = woodNoise(rnd, 3, 9);
  const N = 6, h = px / N; // шесть досок
  const tone = Array.from({ length: N }, () => 0.84 + rnd() * 0.24), joint = Array.from({ length: N }, () => 0.1 + rnd() * 0.8);
  const out = new Uint8ClampedArray(px * px * 4);
  for (let y = 0; y < px; y++) {
    const k = Math.floor(y / h), yy = y - k * h;
    for (let x = 0; x < px; x++) {
      const u = x / px, v = y / px;
      const w = v + (warp(u, v) - 0.5) * 0.05;
      const wv = ((w % 1) + 1) % 1;
      const ring = 0.5 + 0.5 * Math.sin((wv * 58 + big(u, v) * 7) * 6.283);
      let l = 0.52 + ring * 0.13 + (mid(u, wv) - 0.5) * 0.34 + (fine(u, v) - 0.5) * 0.26;
      l *= tone[k];
      // швы между досками и торцы: тёмная щель, рядом — светлая фаска
      const e = Math.min(yy, h - yy), j = Math.abs(u - joint[k]) * px;
      if (e < 1.6 || j < 1.2) l *= 0.36; else if (yy < 3.4) l *= 1.22; else if (e < 5) l *= 0.86; else if (j < 3) l *= 0.9;
      const i = (y * px + x) * 4;
      out[i] = 34 + l * 128; out[i + 1] = 18 + l * 82; out[i + 2] = 8 + l * 46; out[i + 3] = 255;
    }
  }
  return out;
}
// нарисовать доски и отдать их слою стола; второй раз ничего не делает
function bakeTable() {
  if (bakeTable.p) return bakeTable.p;
  return (bakeTable.p = new Promise((ok) => {
    const c = document.createElement('canvas'); c.width = c.height = TABLE_PX;
    const g = c.getContext('2d');
    g.putImageData(new ImageData(woodPixels(TABLE_PX), TABLE_PX, TABLE_PX), 0, 0);
    c.toBlob((b) => { freeCanvas(c); if (b) document.documentElement.style.setProperty('--wood', `url("${URL.createObjectURL(b)}")`); ok(); }, 'image/jpeg', 0.86);
  }).catch(() => {}));
}
