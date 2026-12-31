// ===================== РЕЙТИНГ (партии с ботами) =====================
// Внутренний рейтинг игрока на этом устройстве и постоянный пул из ста ботов со своими рейтингами (их выставил турнир — tools/ladder.js).
// Здесь только расчёты (их проверяет tests/engine.js); хранение и экраны — в 66-rating.js.
//   Лиги: Бронза < 900 ≤ Серебро < 1100 ≤ Золото < 1300 ≤ Платина < 1500 ≤ Алмаз < 1700 ≤ Корона.
//   Подбор: 5 соперников в пределах ±150 от цели, 1 заметно сильнее, 1 заметно слабее. Цель — ваш рейтинг и сдвиг
//   (matchShift): начинаем с +70, каждые 10 партий: среднее место лучше 3,5 — ещё +40, хуже 5 — −40, в пределах 0…+200.
//   Пересчёт — Эло для восьми игроков: каждый сравнивается с каждым (выше место — победа);
//   места 1–4 всегда дают плюс, 5–8 — минус, размер зависит от рейтингов соперников.

const RATING_START = 1000;
const RATING_CALIB = 5;      // первые 5 партий — калибровка: изменения вдвое больше
const RATING_K = 80;         // игрок: самое большее ±80 за партию (±160 в калибровке)
const RATING_K_BOT = 40;     // боты пула меняются медленнее
const RATING_NEAR = 150;
const SHIFT = { from: 70, step: 40, min: 0, max: 200, block: 10, good: 3.5, bad: 5 };
const POOL_N = 100;
const POOL_V = 2;            // версия пула: другие боты или их рейтинги — поднять, старые рейтинги пула (и в облаке) заменятся
const LEAGUES = [
  { id: 'bronze', name: 'Бронза', from: 0 },
  { id: 'silver', name: 'Серебро', from: 900 },
  { id: 'gold', name: 'Золото', from: 1100 },
  { id: 'plat', name: 'Платина', from: 1300 },
  { id: 'diamond', name: 'Алмаз', from: 1500 },
  { id: 'olymp', name: 'Корона', from: 1700 },
];
function leagueOf(r) { let L = LEAGUES[0]; for (const x of LEAGUES) if (r >= x.from) L = x; return L; }

// вымышленные имена ботов пула (имя + прозвище)
const RB_FIRST = ['Бертольд', 'Матильда', 'Годрик', 'Эльза', 'Тибальд', 'Агнесса', 'Ульрих', 'Ида', 'Гуго', 'Берта', 'Освальд', 'Клотильда',
  'Лотар', 'Аделаида', 'Бодуэн', 'Сибилла', 'Ролан', 'Эрмина', 'Вильгельм', 'Гизела', 'Рено', 'Бланка', 'Эдмунд', 'Розалинда'];
const RB_EPI = ['Зоркая', 'Седой', 'Тихая', 'Быстрый', 'Мудрая', 'Упрямый', 'Ясная', 'Хитрый', 'Смелая', 'Северный', 'Весёлая', 'Строгий'];
// рейтинги пула: места в турнире ботов между собой (tools/ladder.js), руками не менять
const POOL_R = [
  594, 592, 519, 500, 524, 538, 664, 602, 702, 764, 804, 821, 710, 837, 786, 767, 875, 842, 872, 767,
  904, 1125, 923, 999, 1149, 1101, 1214, 1114, 1279, 1120, 1217, 1263, 1368, 1176, 1333, 1346, 1365, 1246, 1306, 1368,
  1298, 1325, 1298, 1575, 1459, 1486, 1473, 1413, 1435, 1516, 1408, 1613, 1570, 1564, 1640, 1702, 1570, 1801, 1820, 1780,
  1820, 1818, 1815, 1858, 1834, 1880, 1974, 1990, 1960, 2044, 1942, 2109, 2082, 2004, 2014, 2154, 2101, 1998, 2052, 2146,
  2128, 2208, 2128, 1974, 2149, 2114, 2300, 2254, 2176, 2057, 2106, 2243, 2233, 2179, 2087, 2181, 2125, 2141, 2254, 2211,
];
const RB_STYLES = ['bal', 'tempo', 'eco', 'tribe', 'triple'];

// пул: сто ботов, сила от 0.05 до 1 ровно по шкале, рейтинг — из турнира (POOL_R), стиль и любимая фракция — по зерну (у всех одинаковые)
function makeBotPool() {
  const r = rngFrom({ s: 20261216 }, 's');
  const N = POOL_N, out = [];
  const firsts = r.shuffle(RB_FIRST.slice());
  for (let i = 0; i < N; i++) {
    const sk = Math.round((0.05 + (0.95 * i) / (N - 1)) * 100) / 100;
    const first = firsts[i % firsts.length];
    const fem = /[ая]$/.test(first);
    let epi = r.pick(RB_EPI);
    // прозвище в роде имени
    if (fem && /ый$|ой$|ий$/.test(epi)) epi = epi.replace(/ый$|ой$/, 'ая').replace(/ий$/, 'ая');
    if (!fem && /ая$/.test(epi)) epi = epi.replace(/ая$/, /[жшчщкгх]ая$/.test(epi) ? 'ий' : 'ый');
    const st = RB_STYLES[r.int(RB_STYLES.length)];
    out.push({
      id: i, name: first + ' ' + epi, st, sk, fav: st === 'tribe' ? TRIBE_IDS[r.int(TRIBE_IDS.length)] : null,
      r: POOL_R[i] || Math.round(500 + sk * 1400), n: 0,
    });
  }
  out[0].v = POOL_V;
  // одинаковых имён в пуле нет: повторившееся прозвище меняем на следующее по списку
  const seen = {};
  for (const b of out) {
    const [first, epi0] = [b.name.slice(0, b.name.lastIndexOf(' ')), b.name.slice(b.name.lastIndexOf(' ') + 1)];
    const fem = !/[ыи]й$|ой$/.test(epi0);
    let k = RB_EPI.findIndex((e) => e.slice(0, 3) === epi0.slice(0, 3));
    for (let t = 0; seen[b.name] && t < RB_EPI.length; t++) {
      k = (k + 1) % RB_EPI.length;
      let e = RB_EPI[k];
      if (fem && /ый$|ой$/.test(e)) e = e.replace(/ый$|ой$/, 'ая'); else if (fem && /ий$/.test(e)) e = e.replace(/ий$/, 'ая');
      if (!fem && /ая$/.test(e)) e = e.replace(/ая$/, /[жшчщкгх]ая$/.test(e) ? 'ий' : 'ый');
      b.name = first + ' ' + e;
    }
    seen[b.name] = 1;
  }
  return out;
}

// уровень бота для старых мест интерфейса (1–3) по его силе
const skLevel = (sk) => (sk < 0.3 ? 1 : sk < 0.65 ? 2 : 3);

// сдвиг подбора: насколько выше вашего рейтинга искать соперников. В записи партии sh — сдвиг, с которым её играли,
// sb — какая она по счёту в своём десятке; считается по истории, поэтому на двух устройствах одинаково
function matchShift(st) {
  const h = (st && st.hist) || [], last = h[h.length - 1];
  if (!last || last.sh === undefined) return { sh: SHIFT.from, sb: 1 };
  if (last.sb < SHIFT.block) return { sh: last.sh, sb: last.sb + 1 };
  const l = h.slice(-SHIFT.block), avg = l.reduce((a, x) => a + x.place, 0) / l.length;
  const d = avg < SHIFT.good ? SHIFT.step : avg > SHIFT.bad ? -SHIFT.step : 0;
  return { sh: Math.max(SHIFT.min, Math.min(SHIFT.max, last.sh + d)), sb: 1 };
}

// подбор семи соперников под рейтинг R
function pickOpponents(pool, R, rng) {
  const by = (list) => list.slice().sort((a, b) => Math.abs(a.r - R) - Math.abs(b.r - R));
  const near = rng.shuffle(pool.filter((b) => Math.abs(b.r - R) <= RATING_NEAR));
  const up = pool.filter((b) => b.r > R + RATING_NEAR), down = pool.filter((b) => b.r < R - RATING_NEAR);
  const got = [];
  const take = (b) => { if (b && !got.includes(b)) got.push(b); };
  // сильнее и слабее: ближайшие за пределами ±150 (с небольшим разбросом)
  take(by(up).slice(0, 4)[rng.int(Math.min(4, up.length) || 1)]);
  take(by(down).slice(0, 4)[rng.int(Math.min(4, down.length) || 1)]);
  for (const b of near) if (got.length < 7) take(b);
  for (const b of by(pool)) if (got.length < 7) take(b);
  return rng.shuffle(got);
}

// форма дня: сила бота в этой партии чуть плавает (±0.06), чтобы один и тот же бот играл не одинаково
const formSk = (b, rng) => Math.max(0.02, Math.min(1, b.sk + (rng.int(13) - 6) / 100));

// ожидаемый результат A против B
// в турнире сильнейший и слабейший разошлись на 668 очков Эло; шкала игры длиннее (500…2300), поэтому и делитель больше обычных 400:
// иначе игра с соперниками «на сдвиг выше» сама накручивала бы рейтинг. Пишет tools/ladder.js вместе с POOL_R
const ELO_D = 1078;
const eloE = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / ELO_D));
// изменение рейтинга i-го участника: rs — рейтинги, places — места (1 — лучшее)
function eloDelta(rs, places, i, K) {
  let s = 0;
  for (let j = 0; j < rs.length; j++) if (j !== i) s += (places[i] < places[j] ? 1 : places[i] > places[j] ? 0 : 0.5) - eloE(rs[i], rs[j]);
  let d = Math.round((K / (rs.length - 1)) * s);
  if (places[i] <= rs.length / 2) d = Math.max(d, 1); else d = Math.min(d, -1);
  return d;
}

// итог рейтинговой партии: меняет st (игрок) и pool (боты), возвращает запись истории
function rateGame(G, st, pool, when) {
  const ps = G.players;
  const rs = ps.map((p) => (p.rating != null ? p.rating : st.r));
  const places = ps.map((p) => p.place || ps.length);
  const me = ps.findIndex((p) => p.rid == null); // вы — единственный без номера в пуле
  const calib = st.n < RATING_CALIB;
  const d = eloDelta(rs, places, me, RATING_K * (calib ? 2 : 1));
  const before = st.r;
  st.r = Math.max(0, st.r + d);
  st.n++;
  st.best = Math.max(st.best || 0, st.r);
  ps.forEach((p, i) => {
    if (i === me || p.rid == null) return;
    const b = pool.find((x) => x.id === p.rid);
    if (!b) return;
    b.r = Math.max(0, b.r + eloDelta(rs, places, i, RATING_K_BOT));
    b.n = (b.n || 0) + 1;
  });
  const opp = Math.round(rs.filter((_, i) => i !== me).reduce((a, x) => a + x, 0) / (ps.length - 1));
  const h = { t: when || 0, place: places[me], ...matchShift(st), d, r: st.r, before, opp, hero: ps[me].hero, calib, g: G.seed };
  st.hist = (st.hist || []).concat([h]).slice(-100);
  return h;
}

// бросить рейтинговую партию: засчитывается худшее из ещё возможных мест
function abandonPlace(G) {
  const me = G.players.find((p) => p.rid == null);
  if (!me || me.place) return;
  me.place = G.players.filter((p) => p.alive).length;
  // у остальных живых места не важны для подсчёта: считаем их выше вас
  let k = 1;
  for (const p of G.players) if (p !== me && p.alive) p.place = k++;
}
