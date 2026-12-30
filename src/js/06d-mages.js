// ===================== МАГИ: заклинания таверны и боевые свитки =====================
// cast — после вашего заклинания; Архимаг — заклинания ещё раз (castSpell).
// Боевой свиток — заклинание, которое дают существу (m.sc — не больше SCROLL_MAX): в начале боя оно его читает (read в SCROLL),
// и свиток сгорает (у Хранителя свитков — keepScroll — остаётся). В витрине свитков нет: их кладут в руку маги (R.giveScroll).
// read(C, s, m, n, t) — ваше существо t прочло свиток; read2 — свитки читаются ещё раз.
BREW.ce = { s: 'боевой свиток', run(R, t) { R.scroll(t); } };
const SCROLL_MAX = 2;
const SCROLL_LIST = [
  { id: 'sc_fire', name: 'Свиток огня', tier: 1, text: 'наносит случайному врагу 3 урона за каждый уровень вашей таверны', read(C, s, m) { C.dmg(m, C.rand(C.alive(1 - s)), 3 * C.tier(s)); } },
  { id: 'sc_ward', name: 'Свиток щита', tier: 1, text: 'получает Щит и +2/+2 до конца боя', read(C, s, m) { C.give(m, 'shield'); C.buff(m, 2, 2); } },
  { id: 'sc_ice', name: 'Свиток стужи', tier: 2, text: 'замораживает врага с наибольшей атакой: тот пропускает свою первую атаку', read(C, s, m) { C.freeze(m, C.top(1 - s, (x) => (x.stun ? -1 : x.atk))); } },
  { id: 'sc_void', name: 'Свиток забвения', tier: 3, text: 'снимает все свойства с врага, у которого их больше всего', read(C, s, m) { const t = C.top(1 - s, (x) => kwList(x).length); C.point(m, t); C.strip(t); } },
  { id: 'sc_flip', name: 'Свиток перевёртыша', tier: 4, text: 'меняет местами атаку и здоровье врага, у которого здоровья больше всего', read(C, s, m) { const t = C.top(1 - s, (x) => x.hp), a = t.atk, h = t.hp; if (a < 1) return; C.point(m, t); t.mhp = a; t.hp = a; C.setAtk(t, h); } },
  { id: 'sc_frog', name: 'Свиток жабы', tier: 5, text: 'превращает самого сильного врага в Жабу 1/1 до конца боя', read(C, s, m) { C.turnInto(m, C.top(1 - s, (x) => x.atk + x.hp), 'tk_frog'); } },
];
const SCROLL = {};
for (const x of SCROLL_LIST) {
  SCROLL[x.id] = x;
  SPELL_LIST.push({ id: x.id, name: x.name, tier: x.tier, cost: 0, hid: true, scroll: true, text: `<b>Боевой свиток:</b> в начале боя тот, кому вы его дали, ${x.text}.`,
    tg: (P, m) => (m.sc || []).length < SCROLL_MAX, tgWhy: 'Нужно существо, у которого меньше двух свитков', cast(R, t) { if (t) (t.sc || (t.sc = [])).push(x.id); } });
}

CARD_LIST.push(
  { id: 'ce_sprite', name: 'Волшебная искорка', tribe: 'ce', tier: 1, atk: 1, hp: 2, text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_hound', name: 'Гончая мага', tribe: 'ce', tier: 1, atk: 2, hp: 2, text: '<b>Клич:</b> Раскопки: боевой свиток.',
    fx: { play(R) { R.discover({ sp: 'scroll' }); } }, bv: (x) => (x.shop ? 1.9 : 0) },
  { id: 'rp_wizcat', name: 'Кот чародея', tribe: 'ce', tier: 1, atk: 2, hp: 2, text: 'Когда вы продаёте это существо, применяет случайное заклинание.',
    fx: { sell(R) { R.castRandom(); } } },
  { id: 'ce_bard', name: 'Странствующий бард', tribe: 'ce', tier: 2, atk: 2, hp: 4, text: 'Заклинания в витрине стоят на 1 золотой меньше (не дешевле 1).', gtext: 'Заклинания в витрине стоят на 2 золотых меньше (не дешевле 1).' },
  { id: 'ce_selkie', name: 'Совёнок мага', tribe: 'ce', tier: 2, atk: 3, hp: 3, text: 'После того как вы применили заклинание, другое случайное ваше существо Магов получает +{2}/+{2}.',
    fx: { cast(R, m, n) { R.buff(R.rand(R.others(m, (x) => isTribe(x, 'ce'))), 2 * n, 2 * n); } } },
  { id: 'ce_shoemaker', name: 'Торговец свитками', tribe: 'ce', tier: 2, atk: 3, hp: 2, text: 'Когда вы продаёте это существо, добавляет в витрину два заклинания (если есть место).',
    fx: { sell(R, m, n) { for (let j = 0; j < 2 * n; j++) R.addSpell(); } } },
  { id: 'ce_bramble', name: 'Терновый дух', tribe: 'ce', tier: 2, atk: 2, hp: 5, kw: ['thorns'], text: 'Когда ваше существо читает боевой свиток, навсегда получает +{1}/+{1} (до 3 раз за бой).', gtext: 'Когда ваше существо читает боевой свиток, навсегда получает +2/+2 (до 3 раз за бой).',
    fx: { read(C, s, m, n) { if (m.cnt < (m.g ? 6 : 3)) { m.cnt++; C.perm(m, n, n); } } }, bv: (x) => 0.35 * x.left * Math.min(2, SCROLLER(x)) },
  { id: 'ce_kelpie', name: 'Огненный элементаль', tribe: 'ce', tier: 3, atk: 4, hp: 4, text: 'После того как вы применили заклинание, получает +{2}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, n); } } },
  { id: 'ce_runes', name: 'Маг-книжник', tribe: 'ce', tier: 3, atk: 3, hp: 6, text: '<b>В начале хода:</b> кладёт в вашу руку случайный боевой свиток.',
    fx: { sot(R) { R.giveScroll(); } }, bv: (x) => 0.8 * x.left },
  { id: 'ce_sidhe', name: 'Маг-иллюзионист', tribe: 'ce', tier: 3, atk: 3, hp: 4, kw: ['stealth'], text: 'После того как вы применили заклинание, получает +{2} к атаке.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, 0); } } },
  { id: 'rp_book', name: 'Живая книга', tribe: 'ce', tier: 3, atk: 3, hp: 3, text: '<b>Клич:</b> Раскопки: заклинание.',
    fx: { play(R) { R.discover({ sp: 'spell' }); } } },
  { id: 'ce_hillgiant', name: 'Голем чародея', tribe: 'ce', tier: 4, atk: 3, hp: 5, text: '<b>Клич:</b> получает +{1}/+{1} за каждые два заклинания, которые вы применили за эту партию.',
    fx: { play(R, m, n) { const k = Math.floor((R.P.casts || 0) / 2); if (k) R.buff(m, n * k, n * k); } } },
  { id: 'ce_crow', name: 'Боевой маг', tribe: 'ce', tier: 4, atk: 5, hp: 7, read2: 1, text: 'Каждый боевой свиток ваши существа читают ещё раз. <b>Клич:</b> кладёт в вашу руку случайный боевой свиток.', gtext: 'Каждый боевой свиток ваши существа читают ещё два раза. <b>Клич:</b> кладёт в вашу руку два случайных боевых свитка.',
    fx: { play(R) { R.giveScroll(); } }, bv: (x) => 2 + 2.2 * x.k * Math.min(2, SCROLLER(x)) },
  { id: 'ce_archdruid', name: 'Архимаг', tribe: 'ce', tier: 5, atk: 6, hp: 8, text: 'Ваши заклинания срабатывают ещё раз.', gtext: 'Ваши заклинания срабатывают ещё 2 раза.' },
  { id: 'rp_mirror', name: 'Зеркальный маг', tribe: 'ce', tier: 5, atk: 6, hp: 7, text: 'Заклинание, которое вы применили на другое своё существо, действует и на него (кроме «Чёрного алтаря»).', gtext: 'Заклинание, которое вы применили на другое своё существо, действует и на него, и на его соседей (кроме «Чёрного алтаря»).' },
  { id: 'ce_cauldron', name: 'Гримуар', tribe: 'ce', tier: 6, atk: 5, hp: 9, text: '<b>В конце хода:</b> применяет случайное заклинание не выше уровня вашей таверны (бесплатно).',
    fx: { eot(R, m, n) { for (let j = 0; j < n; j++) R.castRandom(); } } },
  { id: 'ce_horned', name: 'Великий волшебник', tribe: 'ce', tier: 6, atk: 8, hp: 8, text: 'После того как вы применили заклинание, ваши существа получают +{1}/+{1}.',
    fx: { cast(R, m, n) { for (const t of R.P.board) R.buff(t, n, n); } } },
  { id: 'ce_scrollkeeper', name: 'Хранитель свитков', tribe: 'ce', tier: 7, atk: 6, hp: 12, keepScroll: 1, text: 'Боевые свитки ваших существ не сгорают. <b>В начале хода:</b> кладёт в вашу руку случайный боевой свиток.', gtext: 'Боевые свитки ваших существ не сгорают. <b>В начале хода:</b> кладёт в вашу руку два случайных боевых свитка.',
    fx: { sot(R) { R.giveScroll(); } }, bv: (x) => 5 + 2 * sum(x.mates, (m) => (m.sc || []).length) },
  { id: 'ce_firemage', name: 'Огненный маг', tribe: 'ce', tier: 7, atk: 8, hp: 8, text: '<b>В начале боя:</b> наносит существу противника с наибольшим здоровьем урон, равный числу ваших заклинаний за партию (не больше 20).',
    fx: { soc(C, s, m) { const a = C.alive(1 - s), k = Math.min(20, C.casts(s)); if (!a.length || !k) return; C.trig(m); C.dmg(m, a.reduce((x, y) => (y.hp > x.hp ? y : x)), k); } } },
  { id: 'tk_frog', name: 'Жаба', tribe: 'ne', tier: 1, atk: 1, hp: 1, token: true, text: '' },
);
// для ботов: сколько на столе тех, кто даёт свитки
const SCROLLERS = { ce_runes: 1, ce_scrollkeeper: 2, ce_crow: 0.5 };
const SCROLLER = (x) => sum(x.mates, (m) => (SCROLLERS[m.id] || 0) * (m.g ? 2 : 1) + (m.sc || []).length * 0.6);

SPELL_LIST.push(
  { id: 'sp_mistletoe', name: 'Связка свитков', tr: 'ce', tier: 2, cost: 2, text: 'Кладёт в вашу руку два случайных <b>боевых свитка.</b>',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.giveScroll(); R.giveScroll(); } },
  { id: 'sp_beltane', name: 'Звездопад', tr: 'ce', tier: 5, cost: 4, noRand: 1, text: 'Применяет два случайных заклинания таверны (уровня вашей таверны и ниже).',
    cast(R) { R.castRandom(); R.castRandom(); } },
);
