// ===================== МАГИ: заклинания таверны и боевые свитки =====================
// cast — после вашего заклинания; Архимаг — заклинания ещё раз (castSpell).
// Боевой свиток — заклинание, которое дают существу (m.sc — не больше SCROLL_MAX): в начале боя оно его читает (read в SCROLL),
// и свиток сгорает (у Хранителя свитков — keepScroll — остаётся). В витрине свитков нет: их кладут в руку маги (R.giveScroll).
// read(C, s, m, n, t) — ваше существо t прочло свиток; read2 — свитки читаются ещё раз.
// readNear — читает и то, что прочёл соседний Маг. Свитки читают только Маги (решение владельца от 31.12.2026).
BREW.ce = { s: 'Щит', kw: 'shield' };
const SCROLL_MAX = 2;
// Свиток читает тот, кому его дали, поэтому важно, кому дать: соседям, самому сильному, тому, кто ударит первым (решение от 30.12.2026)
const SCROLL_LIST = [
  { id: 'sc_fire', name: 'Свиток огня', tier: 1, text: 'наносит случайному врагу 3 урона за каждый уровень вашей таверны; лишний урон достаётся следующему врагу',
    read(C, s, m) { for (let n = 3 * C.tier(s), i = 0; n > 0 && i < 8; i++) { const t = C.rand(C.alive(1 - s)); if (!t) return; const was = t.hp, sh = t.kw.shield; C.dmg(m, t, n); if (sh || t.hp > 0) return; n -= was; } } },
  { id: 'sc_ward', name: 'Свиток щита', tier: 1, text: 'даёт Щит себе и своему соседу справа', read(C, s, m) { const a = C.alive(s), t = a[a.indexOf(m) + 1]; C.give(m, 'shield'); if (t) { C.point(m, t); C.give(t, 'shield'); } } },
  { id: 'sc_ice', name: 'Свиток стужи', tier: 2, text: 'замораживает двух врагов с наибольшей атакой: они пропускают свою первую атаку', read(C, s, m) { for (const t of C.alive(1 - s).filter((x) => !x.stun).sort((x, y) => y.atk - x.atk).slice(0, 2)) C.freeze(m, t); } },
  { id: 'sc_storm', name: 'Свиток бури', tier: 2, text: 'наносит каждому врагу урон, равный уровню вашей таверны', read(C, s, m) { C.zapAll(m, 1 - s, C.tier(s)); } },
  { id: 'sc_void', name: 'Свиток похищения', tier: 3, text: 'забирает себе все свойства врага, у которого их больше всего (механики чужих фракций не в счёт; забрать нечего — получает Щит)',
    read(C, s, m) { const own = (x) => kwList(x).filter((k) => !KW_BODY.includes(k) && kwOk(m, k)), t = C.top(1 - s, (x) => own(x).length), l = own(t); if (!l.length) { C.give(m, 'shield'); return; } C.point(m, t); for (const k of l) { C.take(t, k); C.give(m, k); } } },
  { id: 'sc_life', name: 'Свиток второй жизни', tier: 3, text: 'получает Возрождение, а если оно уже есть — Щит', read(C, s, m) { C.give(m, m.kw.reborn ? 'shield' : 'reborn'); } },
  { id: 'sc_flip', name: 'Свиток иссушения', tier: 4, text: 'забирает себе половину здоровья врага, у которого его больше всего (только на этот бой)', read(C, s, m) { const t = C.top(1 - s, (x) => x.hp), n = Math.floor(t.hp / 2); if (!n) return; C.point(m, t); C.buff(t, 0, -n, 1); t.mhp = Math.max(1, t.mhp - n); C.buff(m, 0, n, 1); } },
  { id: 'sc_dash', name: 'Свиток натиска', tier: 4, text: 'сразу атакует, не дожидаясь своей очереди, и в этой атаке не получает урона в ответ', read(C, s, m) { C.dash(m); } },
  { id: 'sc_mirror', name: 'Свиток отражения', tier: 5, text: 'получает зеркальный щит: первый урон, который нанесёт ему враг, получит сам этот враг (не больше двух раз за бой)', read(C, s, m) { if (m.refN < 2) { m.refN++; m.refl++; C.trig(m); } } },
  { id: 'sc_rage', name: 'Свиток гнева', tier: 5, text: 'прибавляет себе ещё столько же атаки, сколько имел до боя (только на этот бой)', read(C, s, m) { C.buff(m, m.a0, 0, 1); } },
  { id: 'sc_star', name: 'Свиток звёздных щитов', tier: 6, text: 'даёт Щит всем вашим существам', read(C, s, m) { for (const t of C.alive(s)) { if (t !== m && !t.kw.shield) C.point(m, t); C.give(t, 'shield'); } } },
];
const SCROLL = {};
for (const x of SCROLL_LIST) {
  SCROLL[x.id] = x;
  SPELL_LIST.push({ id: x.id, name: x.name, tier: x.tier, cost: 0, hid: true, scroll: true, text: `<b>Боевой свиток:</b> в начале боя Маг, которому вы его дали, ${x.text}.`,
    tg: (P, m) => isTribe(m, 'ce') && (m.sc || []).length < SCROLL_MAX, tgWhy: 'Нужен Маг, у которого меньше двух свитков', cast(R, t) { if (t) (t.sc || (t.sc = [])).push(x.id); } });
}

CARD_LIST.push(
  { id: 'ce_sprite', name: 'Волшебная искорка', tribe: 'ce', tier: 1, atk: 2, hp: 3, text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_hound', name: 'Гончая мага', tribe: 'ce', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: боевой свиток.',
    fx: { play(R) { R.discover({ sp: 'scroll' }); } }, bv: (x) => (x.shop ? 1.9 : 0) },
  { id: 'rp_wizcat', name: 'Кот чародея', tribe: 'ce', tier: 1, atk: 2, hp: 3, text: 'Когда вы продаёте это существо, применяет случайное заклинание.',
    fx: { sell(R) { R.castRandom(); } } },
  { id: 'ce_bard', name: 'Странствующий бард', tribe: 'ce', tier: 2, atk: 3, hp: 4, text: 'Заклинания в витрине стоят на 1 золотой меньше (не дешевле 1).', gtext: 'Заклинания в витрине стоят на 2 золотых меньше (не дешевле 1).' },
  { id: 'ce_selkie', name: 'Совёнок мага', tribe: 'ce', tier: 2, atk: 3, hp: 3, text: 'После того как вы применили заклинание, другое случайное ваше существо Магов получает +{2}/+{2}.',
    fx: { cast(R, m, n) { R.buff(R.rand(R.others(m, (x) => isTribe(x, 'ce'))), 2 * n, 2 * n); } } },
  { id: 'ce_shoemaker', name: 'Торговец свитками', tribe: 'ce', tier: 2, atk: 3, hp: 4, text: 'Когда вы продаёте это существо, добавляет в витрину два заклинания (если есть место).',
    fx: { sell(R, m, n) { for (let j = 0; j < 2 * n; j++) R.addSpell(); } } },
  { id: 'ce_bramble', name: 'Терновый дух', tribe: 'ce', tier: 2, atk: 3, hp: 5, kw: ['thorns'], text: 'Когда ваше существо читает боевой свиток, навсегда получает +{1}/+{1}.', gtext: 'Когда ваше существо читает боевой свиток, навсегда получает +2/+2.',
    fx: { read(C, s, m, n) { C.perm(m, n, n); } }, bv: (x) => 0.35 * x.left * Math.min(4, SCROLLER(x)) },
  { id: 'ce_kelpie', name: 'Огненный элементаль', tribe: 'ce', tier: 3, atk: 5, hp: 5, text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'ce_runes', name: 'Маг-книжник', tribe: 'ce', tier: 3, atk: 4, hp: 7, text: '<b>В начале хода:</b> кладёт в вашу руку случайный боевой свиток.',
    fx: { sot(R) { R.giveScroll(); } }, bv: (x) => 0.8 * x.left },
  { id: 'ce_sidhe', name: 'Маг-иллюзионист', tribe: 'ce', tier: 3, atk: 4, hp: 5, kw: ['stealth'], text: 'После того как вы применили заклинание, получает +{2} к атаке.',
    fx: { cast(R, m, n) { R.buff(m, 2 * n, 0); } } },
  { id: 'rp_book', name: 'Живая книга', tribe: 'ce', tier: 3, atk: 3, hp: 3, text: '<b>Клич:</b> Раскопки: заклинание.',
    fx: { play(R) { R.discover({ sp: 'spell' }); } } },
  { id: 'ce_hillgiant', name: 'Голем чародея', tribe: 'ce', tier: 4, atk: 3, hp: 4, text: '<b>Клич:</b> получает +{1}/+{1} за каждые два заклинания, которые вы применили за эту партию.',
    fx: { play(R, m, n) { const k = Math.floor((R.P.casts || 0) / 2); if (k) R.buff(m, n * k, n * k); } } },
  { id: 'ce_crow', name: 'Боевой маг', tribe: 'ce', tier: 4, atk: 5, hp: 7, read2: 1, text: 'Каждый боевой свиток ваши существа читают ещё раз. <b>Клич:</b> кладёт в вашу руку случайный боевой свиток.', gtext: 'Каждый боевой свиток ваши существа читают ещё два раза. <b>Клич:</b> кладёт в вашу руку два случайных боевых свитка.',
    fx: { play(R) { R.giveScroll(); } }, bv: (x) => 2 + 2.2 * x.k * Math.min(2, SCROLLER(x)) },
  { id: 'ce_archdruid', name: 'Архимаг', tribe: 'ce', tier: 5, atk: 6, hp: 8, text: 'Ваши заклинания срабатывают ещё раз.', gtext: 'Ваши заклинания срабатывают ещё 2 раза.' },
  { id: 'ce_echo', name: 'Чтица-эхо', tribe: 'ce', tier: 5, atk: 5, hp: 8, readNear: 1, text: 'Боевые свитки, которые читают соседние Маги, читает и она.', gtext: 'Боевые свитки, которые читают любые ваши Маги, читает и она.', bv: (x) => 1.5 + 2.4 * Math.min(3, SCROLLER(x)) },
  { id: 'rp_mirror', name: 'Зеркальный маг', tribe: 'ce', tier: 5, atk: 6, hp: 7, text: 'Заклинание, которое вы применили на другое своё существо, действует и на него (кроме «Чёрного алтаря»; чужая механика не передаётся).', gtext: 'Заклинание, которое вы применили на другое своё существо, действует и на него, и на его соседей (кроме «Чёрного алтаря»).' },
  { id: 'ce_cauldron', name: 'Гримуар', tribe: 'ce', tier: 6, atk: 4, hp: 7, text: '<b>В конце хода:</b> применяет случайное заклинание не выше уровня вашей таверны (бесплатно).',
    fx: { eot(R, m, n) { for (let j = 0; j < n; j++) R.castRandom(); } } },
  { id: 'ce_horned', name: 'Великий волшебник', tribe: 'ce', tier: 6, atk: 7, hp: 7, text: 'После того как вы применили заклинание, ваши Маги получают +{1} к здоровью.',
    fx: { cast(R, m, n) { for (const t of R.P.board) if (isTribe(t, 'ce')) R.buff(t, 0, n); } } },
  { id: 'ce_scrollkeeper', name: 'Хранитель свитков', tribe: 'ce', tier: 7, atk: 6, hp: 12, keepScroll: 1, text: 'Боевые свитки ваших существ не сгорают. <b>В начале хода:</b> кладёт в вашу руку случайный боевой свиток.', gtext: 'Боевые свитки ваших существ не сгорают. <b>В начале хода:</b> кладёт в вашу руку два случайных боевых свитка.',
    fx: { sot(R) { R.giveScroll(); } }, bv: (x) => 5 + 2 * sum(x.mates, (m) => (m.sc || []).length) },
  { id: 'ce_firemage', name: 'Огненный маг', tribe: 'ce', tier: 7, atk: 8, hp: 8, text: '<b>В начале боя:</b> наносит существу противника с наибольшим здоровьем урон, равный числу ваших заклинаний за партию.',
    fx: { soc(C, s, m) { const a = C.alive(1 - s), k = C.casts(s); if (!a.length || !k) return; C.trig(m); C.dmg(m, a.reduce((x, y) => (y.hp > x.hp ? y : x)), k); } } },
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
  { id: 'sp_library', name: 'Раздача свитков', tr: 'ce', tier: 4, cost: 3, text: 'Каждый ваш Маг без <b>боевого свитка</b> получает случайный.',
    can: (P) => (P.board.some((m) => isTribe(m, 'ce') && !(m.sc || []).length) ? '' : 'Нет Мага без свитка'), cast(R) { for (const t of R.P.board) if (isTribe(t, 'ce') && !(t.sc || []).length) R.scroll(t); } },
);
