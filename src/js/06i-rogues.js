// ===================== РАЗБОЙНИКИ: Засада (kw.amb) =====================
// Существо сидит в руке и в бою само выходит на место погибшего: за бой не больше AMB_MAX, по порядку в руке. Выйдя, крадёт (C.rob).
// stole(C, s, m, n, t) — ваше существо t что-то украло.
// robX — крадут ещё раз; amb — вышло само, ambF — вышло другое ваше; признаки: ambX — выходит больше, ambRush / ambRushAll — сразу атакует.
BREW.rb = { s: 'Скрытность', kw: 'stealth' };
const AMB_MAX = 2;
const isAmb = (m) => !m.sp && !!(m.kw && m.kw.amb);
const handRb = (P) => P.hand.filter((x) => !x.sp && isTribe(x, 'rb'));

CARD_LIST.push(
  { id: 'rb_lookout', name: 'Лесной дозорный', tribe: 'rb', tier: 1, atk: 4, hp: 5, kw: ['amb'], gkw: ['shield'], text: '' },
  { id: 'rb_purse', name: 'Срезатель кошельков', tribe: 'rb', tier: 1, atk: 3, hp: 4, text: '<b>Посмертие:</b> в следующем ходу вы получаете ещё {1} золотой.',
    fx: { dr(C, s, m, n) { C.loot(s, n, m); } } },
  { id: 'rb_dog', name: 'Пёс шайки', tribe: 'rb', tier: 1, atk: 4, hp: 4, text: 'Когда ваше существо выходит из Засады, получает +{3}/+{3} до конца боя.',
    fx: { ambF(C, s, m, n) { C.buff(m, 3 * n, 3 * n); } } },
  { id: 'rb_archer', name: 'Лучник из чащи', tribe: 'rb', tier: 2, atk: 5, hp: 6, kw: ['amb'], text: 'Выходя из Засады, наносит {6} урона случайному существу противника.',
    fx: { amb(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 6 * n); } } },
  { id: 'rb_singer', name: 'Лесной запевала', tribe: 'rb', tier: 2, atk: 5, hp: 7, text: '<b>В конце хода:</b> существа с Засадой в вашей руке получают +{1}/+{2}.',
    fx: { eot(R, m, n) { for (const x of R.P.hand) if (isAmb(x)) R.buff(x, n, 2 * n); } } },
  { id: 'rb_robber', name: 'Дорожный грабитель', tribe: 'rb', tier: 2, atk: 6, hp: 7, text: 'Первое существо, которое он убивает за бой, приносит вам {1} золотой в следующем ходу.',
    fx: { kill(C, s, m, n) { if ((m.cnt || 0) < (m.g ? 2 : 1)) { m.cnt = (m.cnt || 0) + 1; C.loot(s, n, m); } } } },
  { id: 'rb_brothers', name: 'Братья с большой дороги', tribe: 'rb', tier: 3, atk: 7, hp: 8, kw: ['amb'], text: 'Выходя из Засады, призывает рядом Головореза {5}/{4}.',
    fx: { amb(C, s, m) { C.summonFor(s, m, 'tk_thug', 0); } } },
  { id: 'rb_trapper', name: 'Мастер ловушек', tribe: 'rb', tier: 3, atk: 7, hp: 8, text: '<b>Клич:</b> случайный Разбойник в вашей руке получает Засаду и +{5}/+{5}.',
    fx: { play(R, m, n) { const l = R.P.hand.filter((x) => !x.sp && isTribe(x, 'rb')), t = R.rand(l.filter((x) => !isAmb(x))) || R.rand(l); if (t) { R.give(t, 'amb'); R.buff(t, 5 * n, 5 * n); } } } },
  { id: 'rb_avenger', name: 'Лесной мститель', tribe: 'rb', tier: 3, atk: 7, hp: 8, kw: ['amb'], text: 'Выходя из Засады, прибавляет себе атаку погибшего, на место которого вышел (только на этот бой).', gtext: 'Выходя из Засады, прибавляет себе атаку и здоровье погибшего, на место которого вышел (только на этот бой).',
    fx: { amb(C, s, m, n, d) { if (d && !m.cnt) { m.cnt = 1; C.buff(m, d.atk, m.g ? Math.max(0, d.mhp || 0) : 0, 1); } } } },
  { id: 'rb_poison', name: 'Отравитель', tribe: 'rb', tier: 4, atk: 6, hp: 6, kw: ['amb', 'poison'], gkw: ['wind'], text: '' },
  { id: 'rb_chiefess', name: 'Атаманша', tribe: 'rb', tier: 4, atk: 8, hp: 9, text: '<b>В начале хода:</b> кладёт в вашу руку Головореза 5/4 с Засадой и ещё +2/+2 за каждый уровень таверны.',
    fx: { sot(R) { const t = R.toHand('tk_thug'); if (t) R.buff(t, 2 * R.P.tier, 2 * R.P.tier); } } },
  { id: 'rb_fence', name: 'Скупщик краденого', tribe: 'rb', tier: 4, atk: 8, hp: 9, text: 'Когда ваше существо что-то крадёт, оба навсегда получают +{4}/+{4}.', gtext: 'Когда ваше существо что-то крадёт, оба навсегда получают +8/+8.',
    fx: { stole(C, s, m, n, t) { C.perm(m, 4 * n, 4 * n); if (t !== m) C.perm(t, 4 * n, 4 * n); } }, bv: (x) => 0.8 * x.k * Math.min(5, x.left) * Math.min(2, x.P.hand.filter((y) => isAmb(y)).length) },
  { id: 'rb_ataman', name: 'Атаман', tribe: 'rb', tier: 5, atk: 10, hp: 13, ambX: 1, text: 'За бой из Засады выходит на одно ваше существо больше.', gtext: 'За бой из Засады выходит на два ваших существа больше.' },
  { id: 'rb_cutthroat', name: 'Душегуб', tribe: 'rb', tier: 5, atk: 11, hp: 12, kw: ['amb'], ambRush: 1, text: 'Выйдя из Засады, сразу атакует.', gtext: 'Выйдя из Засады, сразу атакует дважды.' },
  { id: 'rb_nimble', name: 'Ловкач', tribe: 'rb', tier: 5, atk: 9, hp: 10, robX: 1, text: 'Выйдя из Засады, ваши существа крадут ещё раз.', gtext: 'Выйдя из Засады, ваши существа крадут ещё два раза.', bv: (x) => 2.2 * x.k * Math.min(2, x.P.hand.filter((y) => isAmb(y)).length + 0.5) },
  { id: 'rb_king', name: 'Король разбойников', tribe: 'rb', tier: 6, atk: 11, hp: 13, text: 'Когда ваше существо выходит из Засады, оно навсегда получает +{7}/+{7}.',
    fx: { ambF(C, s, m, n, t) { C.perm(t, 7 * n, 7 * n); } } },
  { id: 'rb_keeper', name: 'Хранитель общака', tribe: 'rb', tier: 6, atk: 10, hp: 12, text: '<b>В конце хода:</b> существа с Засадой в вашей руке получают +{8}/+{8}.',
    fx: { eot(R, m, n) { for (const x of R.P.hand) if (isAmb(x)) R.buff(x, 8 * n, 8 * n); } } },
  { id: 'rb_storm', name: 'Гроза дорог', tribe: 'rb', tier: 7, atk: 13, hp: 14, ambRushAll: 1, text: 'Ваши существа, выйдя из Засады, сразу атакуют.', gtext: 'Ваши существа, выйдя из Засады, получают Щит и сразу атакуют.' },
  { id: 'rb_shadow', name: 'Тень леса', tribe: 'rb', tier: 7, atk: 12, hp: 13, kw: ['stealth'], ambX: 9, text: 'За бой из Засады выходят все ваши существа с ней — лишь бы хватило мест.', gtext: 'За бой из Засады выходят все ваши существа с ней — лишь бы хватило мест — и получают +5/+5 до конца боя.' },
  { id: 'tk_thug', name: 'Головорез', tribe: 'rb', tier: 1, atk: 5, hp: 4, kw: ['amb'], token: true, text: '' },
);

SPELL_LIST.push(
  { id: 'sp_hideout', name: 'Лесное укрытие', tr: 'rb', tier: 2, cost: 1, text: 'Случайный Разбойник в вашей руке получает <b>Засаду</b> и +3/+3.',
    can: (P) => (handRb(P).length ? '' : 'В руке нет Разбойника'), cast(R) { const l = handRb(R.P), t = R.rand(l.filter((x) => !isAmb(x))) || R.rand(l); if (t) { R.give(t, 'amb'); R.buff(t, 3, 3); } } },
  { id: 'sp_highway', name: 'Лихие люди', tr: 'rb', tier: 3, cost: 3, text: 'Кладёт в вашу руку двух Головорезов 5/4 с <b>Засадой.</b>',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.toHand('tk_thug'); R.toHand('tk_thug'); } },
  { id: 'sp_retreat', name: 'Отход в тень', tr: 'rb', tier: 3, cost: 1, noMirror: true, text: 'Выбранный Разбойник возвращается со стола в вашу руку со всем накопленным и получает <b>Засаду.</b>',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), tg: (P, m) => isTribe(m, 'rb'), tgWhy: 'Нужен Разбойник на столе', cast(R, t) { R.recall(t); R.give(t, 'amb'); } },
);
