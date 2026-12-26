// ===================== ИСПЫТАНИЕ ДНЯ: расчёты (версия 38) =====================
// Раз в день — одна партия, одинаковая у всех: по дате выбираются фракции, герои на выбор, соперники, дополнительные
// правила и зерно случайностей. Попытка одна, рейтинг не меняет. Здесь — без экрана и сети (проверяет tests/engine.js);
// экран — 67-daily.js. Итоги — pan:daily: [{ d: 'ГГГГ-ММ-ДД', p: место, h: герой, n: ходов, t: время, o: место второго игрока }].

const DAILY_MAX = 60; // столько последних дней хранится
const DAILY_MODS = 3; // столько дополнительных правил из шести включено
// сила соперников: одна и та же каждый день, порядок и имена — разные
const DAILY_SK = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.25];
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// зерно дня — из даты
function dailySeed(day) {
  let h = 2166136261;
  for (const c of 'prestol:' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}
// настройки партии этого дня (для newGame); name — имя игрока на этом устройстве
function dailySetup(day, name) {
  const seed = dailySeed(day), r = rngFrom({ s: seed ^ 0x5bd1e995 }, 's');
  const mods = {};
  for (const k of r.shuffle(MOD_KEYS.slice()).slice(0, DAILY_MODS)) mods[k] = true;
  const names = r.shuffle(BOT_NAMES.slice()), styles = Object.keys(BOT_STYLES);
  const players = [{ name: name || 'Вы', bot: 0 }];
  for (const sk of r.shuffle(DAILY_SK.slice())) players.push({ name: names[players.length], bot: skLevel(sk), botSk: sk, botStyle: r.pick(styles), botFav: r.pick(TRIBE_IDS) });
  return { seed, mods, players, daily: day };
}
// испытание открыли, но героя ещё не выбрали: попытка не потрачена — бросить можно без следа, а начатое на другом устройстве важнее
const dailyFresh = (G) => !!G && !!G.daily && G.phase === 'heroes';
const dailyGame = (day, name) => newGame(dailySetup(day, name));
// итоги двух устройств: по одному на день; доиграли на обоих — раньше законченный, место второго игрока — где отмечено
function mergeDaily(a, b) {
  const m = new Map();
  for (const x of (a || []).concat(b || [])) {
    const y = m.get(x.d);
    if (!y) { m.set(x.d, x); continue; }
    const [e, l] = y.t < x.t || (y.t === x.t && y.p <= x.p) ? [y, x] : [x, y];
    const s = (x.ot || 0) > (y.ot || 0) ? x : y; // место второго игрока — отмеченное последним
    m.set(x.d, s.ot ? Object.assign({}, e, { o: s.o, ot: s.ot }) : e.o || !l.o ? e : Object.assign({}, e, { o: l.o }));
  }
  return [...m.values()].sort((x, y) => (x.d < y.d ? -1 : 1)).slice(-DAILY_MAX);
}
// счёт дней, где известны оба места: [мои, ничьи, второго игрока]
function dailyScore(l) { const s = [0, 0, 0]; for (const x of l) if (x.o) s[x.p < x.o ? 0 : x.p > x.o ? 2 : 1]++; return s; }
const dailyOk = (x) => !!x && typeof x === 'object' && /^\d{4}-\d\d-\d\d$/.test(x.d) && x.p >= 1 && x.p <= 8 && Number.isFinite(x.t);
