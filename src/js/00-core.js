// ===================== ЯДРО: случайные числа и мелочи =====================
// Генератор случайных чисел с состоянием в обычном числе: состояние партии целиком лежит в JSON
// (сохранение, передача по сети), и та же партия с тем же зерном идёт так же — это нужно тестам.

function rngFrom(holder, key) {
  // holder[key] — 32-битное состояние (mulberry32)
  const next = () => {
    let t = (holder[key] = (holder[key] + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    pick: (arr) => (arr.length ? arr[Math.floor(next() * arr.length)] : null),
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); const x = arr[i]; arr[i] = arr[j]; arr[j] = x; }
      return arr;
    },
    chance: (p) => next() < p,
  };
}

function newSeed() {
  try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { return (Math.random() * 4294967296) >>> 0; }
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
