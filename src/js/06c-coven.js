// ===================== КОВЕН: жертвы и Котёл (P.pot) =====================
// Жертва — проданное или принесённое в жертву существо. Пока на столе есть Ковен (или сам он — жертва), она идёт в Котёл:
// P.pot = [{ id, a, h }]. Три жертвы (POT_NEED) — зелье в руку: { id: 'sp_potion', sp: 1, a, h, br: [фракции], kx: [свойства] }.
// Зелье даёт половину (POT_PART) суммарных атаки и здоровья жертв — чисел их карт, без усилений (potAdd) — и подарок от каждой их фракции:
// BREW[фракция] — это и есть связь Ковена со всеми. Чужих механик в зелье нет, пьёт его только Ковен (решение владельца от 31.12.2026).
// brew(R, m, n, z) — Котёл сварил зелье z; drink(R, m, n, t) — вы дали зелье существу t. Признаки: potX — сколько мест в Котле займёт,
// potKw — свойство в зелье от самой карты, potTwice — зелий больше, potNear — пьют и соседи, potNeed2 — хватает двух жертв.
BREW.az = { s: 'Ковен +1/+1', run(R) { for (const x of R.P.board) if (isTribe(x, 'az')) R.buff(x, 1, 1); } };
const POT_NEED = 3;
const POT_PART = 2; // зелье — половина суммы чисел жертв
const potNeed = (P) => P.board.reduce((n, m) => (CARD[m.id].potNeed2 ? Math.min(n, m.g ? 1 : 2) : n), P.pot2 ? 2 : POT_NEED); // pot2 — знамение «Ведьмин час»
// сколько мест в Котле займёт жертва (золотой Чёрный кот — весь Котёл) и какие свойства даст зелью сама карта
const potSlots = (m) => { const k = CARD[m.id].potX; return k ? k + (m.g ? 1 : 0) : 1; };
const potKws = (x) => [CARD[x.id].potKw, x.g && CARD[x.id].potKwG].filter(Boolean);
const potOn = (P) => P.board.some((m) => isTribe(m, 'az')); // кипит ли Котёл
// что в зелье: «Щит, Яд…» и текст его карточки
const potGifts = (z) => (z.kx || []).map((k) => KW[k].name).concat((z.br || []).map((t) => BREW[t].s)).filter((s, i, l) => l.indexOf(s) === i);
const potText = (z) => `Выбранное существо Ковена получает +${z.a}/+${z.h}. <b>Ещё:</b> ${potGifts(z).join(', ')}.`;

CARD_LIST.push(
  { id: 'az_eagle', name: 'Ведьмин ворон', tribe: 'az', tier: 1, atk: 3, hp: 5, text: 'После вашей жертвы получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  { id: 'az_ahuizotl', name: 'Чёрный кот', tribe: 'az', tier: 1, atk: 2, hp: 2, potX: 2, text: 'Как жертва идёт в Котёл за двоих.', gtext: 'Как жертва идёт в Котёл за троих — зелье готово сразу.', bv: (x) => 1.5 + (x.tr('az') ? 1.5 : 0) },
  { id: 'az_novice', name: 'Ученица ведьмы', tribe: 'az', tier: 1, atk: 3, hp: 4, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя и получает его атаку и здоровье (только на этот бой).',
    fx: { play(R, m, n) { const l = R.left(m); if (!l) return; const a = l.atk, h = l.hp; if (R.sacrifice(l)) R.buff(m, a * n, h * n); } } },
  { id: 'az_priest', name: 'Гадалка', tribe: 'az', tier: 2, atk: 3, hp: 5, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя — вы получаете {2} золотых.',
    fx: { play(R, m, n) { if (sacLeft(R, m)) R.gold(2 * n); } } },
  { id: 'az_jaguar', name: 'Жаба-фамильяр', tribe: 'az', tier: 2, atk: 3, hp: 4, text: '<b>Жертва:</b> ваши существа Ковена получают +{1}/+{1}.',
    fx: { gone(R, m, n) { for (const t of R.others(m, isTr('az'))) R.buff(t, n, n); } } },
  { id: 'az_pochteca', name: 'Торговка зельями', tribe: 'az', tier: 2, atk: 3, hp: 5, text: 'Когда ваш Котёл сварил зелье, вы получаете {2} золотых.',
    fx: { brew(R, m, n) { R.gold(2 * n); } }, bv: (x) => 0.55 * x.left },
  { id: 'az_ocelot', name: 'Сова-сипуха', tribe: 'az', tier: 2, atk: 4, hp: 3, kw: ['stealth'], text: '<b>Жертва:</b> случайное ваше существо без Скрытности получает +{3}/+{3} и Скрытность.',
    fx: { gone(R, m, n) { const t = R.rand(R.others(m, (x) => !x.kw.stealth)); if (t) { R.buff(t, 3 * n, 3 * n); R.give(t, 'stealth'); } } } },
  { id: 'az_highpriest', name: 'Старшая ведьма', tribe: 'az', tier: 3, atk: 4, hp: 7, text: 'После вашей жертвы другие ваши существа Ковена получают +{2} к здоровью.',
    fx: { sacr(R, m, n) { for (const t of R.others(m, isTr('az'))) R.buff(t, 0, 2 * n); } } },
  { id: 'az_herbs', name: 'Собирательница трав', tribe: 'az', tier: 3, atk: 3, hp: 5, text: '<b>В начале хода:</b> кладёт в ваш Котёл копию самого сильного существа витрины (само оно остаётся).',
    fx: { sot(R) { const t = pickMax(R.P.shop.filter((x) => !x.sp), (x) => cardPow(x.id)); if (t) R.pot({ id: t.id, u: t.u, g: 0 }); } }, bv: (x) => 0.75 * x.k * Math.min(7, x.left) },
  { id: 'az_xolotl', name: 'Демон-душеед', tribe: 'az', tier: 3, atk: 6, hp: 7, text: '<b>В начале боя:</b> уничтожает ваше существо слева от себя и получает его атаку и здоровье (только на этот бой).',
    fx: { soc(C, s, m, n) { const t = C.left(m); if (!t) return; C.trig(m); const a = t.atk, h = t.hp; C.kill(m, t); C.buff(m, a * n, h * n, 1); } } },
  { id: 'az_tzitzimitl', name: 'Бес-кочегар', tribe: 'az', tier: 3, atk: 4, hp: 6, text: 'Зелья из вашего Котла дают ещё +{4}/+{4}.',
    fx: { brew(R, m, n, z) { z.a += 4 * n; z.h += 4 * n; } }, bv: (x) => 1 * x.k * Math.min(7, x.left) },
  { id: 'az_quetzal', name: 'Горгулья', tribe: 'az', tier: 3, atk: 5, hp: 6, kw: ['shield'], potKw: 'shield', potKwG: 'reborn', text: 'Как жертва даёт зелью Щит.', gtext: 'Как жертва даёт зелью Щит и Возрождение.' },
  { id: 'az_obsidian', name: 'Гадюка', tribe: 'az', tier: 4, atk: 5, hp: 6, kw: ['poison'], potKw: 'poison', potKwG: 'shield', text: 'Как жертва даёт зелью Яд.', gtext: 'Как жертва даёт зелью Яд и Щит.' },
  { id: 'az_xipe', name: 'Болотная карга', tribe: 'az', tier: 4, atk: 6, hp: 8, kw: ['regen'], text: 'После вашей жертвы получает +{1}/+{2}.',
    fx: { sacr(R, m, n) { R.buff(m, n, 2 * n); } } },
  { id: 'az_huitzil', name: 'Ведьма шабаша', tribe: 'az', tier: 5, atk: 7, hp: 9, text: 'После того как вы дали зелье, ваши существа Ковена получают +{2}/+{3}.',
    fx: { drink(R, m, n) { for (const t of R.P.board) if (isTribe(t, 'az')) R.buff(t, 2 * n, 3 * n); } }, bv: (x) => 0.9 * x.k * (1 + x.tr('az')) * Math.min(4, x.left) * 0.6 },
  { id: 'az_mictlan', name: 'Чернокнижник', tribe: 'az', tier: 5, atk: 8, hp: 11, potTwice: 1, text: 'Ваш Котёл варит сразу два одинаковых зелья.', gtext: 'Ваш Котёл варит сразу три одинаковых зелья.', bv: (x) => 2.6 * x.k * Math.min(5, x.left) },
  { id: 'az_coatlicue', name: 'Праматерь ведьм', tribe: 'az', tier: 6, atk: 10, hp: 13, potNear: 1, text: 'Ваше зелье достаётся и соседям того, кто его выпил, — если они из Ковена.', gtext: 'Ваше зелье достаётся всем вашим существам Ковена.', bv: (x) => 2.2 * x.k * Math.min(5, x.left) * Math.min(1, x.tr('az') / 3) },
  { id: 'az_tezcat', name: 'Чёрное зеркало', tribe: 'az', tier: 6, atk: 9, hp: 11, text: '<b>В начале боя:</b> уничтожает ваше существо слева от себя — ваши существа получают +{4}/+{4}.',
    fx: { soc(C, s, m, n) { const t = C.left(m); if (!t) return; C.trig(m); C.kill(m, t); for (const x of C.alive(s)) if (x !== t) C.buff(x, 4 * n, 4 * n); } } },
  { id: 'az_mistress', name: 'Хозяйка шабаша', tribe: 'az', tier: 7, atk: 11, hp: 13, potNeed2: 1, text: 'Вашему Котлу хватает двух жертв.', gtext: 'Вашему Котлу хватает одной жертвы.', bv: (x) => 3 * Math.min(4, x.left) },
  { id: 'rp_soulmaw', name: 'Пожирательница душ', tribe: 'az', tier: 7, atk: 10, hp: 12, text: 'Каждое зелье из вашего Котла сильнее предыдущего: дают ещё +{1}/+{1} за каждое зелье, которое вы сварили за эту партию.',
    fx: { brew(R, m, n, z) { const k = n * (R.P.brews || 0); z.a += k; z.h += k; } }, bv: (x) => 5 + 0.5 * x.k * (x.P.brews || 0) },
);

SPELL_LIST.push(
  // само зелье: в витрине не бывает, что в нём — в самой карточке (potText)
  { id: 'sp_potion', name: 'Зелье', tier: 1, cost: 0, hid: true, potion: true, text: 'Половина атаки и здоровья трёх жертв и подарок от каждой их фракции. Пьёт только Ковен.', tg: (P, m) => isTribe(m, 'az'), tgWhy: 'Зелье пьёт только Ковен', cast() {} },
  { id: 'sp_knife', name: 'Ритуальный нож', tr: 'az', tier: 3, cost: 2, text: 'Выбранное существо идёт в <b>Котёл</b>, но остаётся на столе.',
    can: (P) => (potOn(P) ? '' : 'Котёл кипит, только пока на столе есть Ковен'), tg: () => true, cast(R, t) { R.pot(t); } },
  { id: 'sp_altar', noMirror: true, name: 'Чёрный алтарь', tr: 'az', tier: 5, cost: 2, text: 'Принесите выбранное существо в жертву. Остальные ваши существа получают +1/+1, а существа Ковена — +2/+2.',
    tg: () => true, cast(R, t) { if (!R.sacrifice(t)) return; for (const x of R.P.board.slice()) { const k = isTr('az')(x) ? 2 : 1; R.buff(x, k, k); } } },
  { id: 'sp_double', name: 'Двойная порция', tr: 'az', tier: 4, cost: 2, text: 'Когда ваш <b>Котёл</b> сварит следующее зелье, вы получите ещё одно такое же.',
    can: (P) => (potOn(P) ? '' : 'Котёл кипит, только пока на столе есть Ковен'), cast(R) { R.P.brewX = (R.P.brewX || 0) + 1; fxLog(R.P, { s: null, k: 'pot', n: (R.P.pot || []).length, need: potNeed(R.P), d: 0 }); } },
);
