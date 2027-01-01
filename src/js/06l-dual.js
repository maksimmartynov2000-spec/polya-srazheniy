// ===================== ДВОЙНЫЕ СУЩЕСТВА: сразу двух фракций =====================
// Бывают в таверне, если в партии есть хотя бы одна из их фракций. Для правил — isTribe, cardIs, tribesOf, а не c.tribe === t.
CARD_LIST.push(
  // Северяне
  { id: 'dd_ulf', name: 'Воин в волчьей шкуре', tribe: 'in', tribe2: 'no', tier: 4, atk: 5, hp: 5, kw: ['were', 'last'], gkw: ['wind'], text: '' },
  { id: 'dd_icegolem', name: 'Ледяной голем', tribe: 'cn', tribe2: 'no', tier: 4, atk: 4, hp: 7, kw: ['stone', 'taunt', 'last'], gkw: ['thorns'], text: '' },
  { id: 'dd_draugr', name: 'Драугр', tribe: 'no', tribe2: 'jp', tier: 4, atk: 5, hp: 5, kw: ['last'], text: '<b>Посмертие:</b> поднимает существо с Кладбища.',
    fx: { dr(C, s, m) { C.raise(s, m); } }, bv: (x) => 1 + 0.9 * x.P.tier },
  { id: 'dd_raider', name: 'Береговой налётчик', tribe: 'rb', tribe2: 'no', tier: 3, atk: 5, hp: 4, kw: ['amb', 'last'], gkw: ['wind'], text: '' },
  // Нежить
  { id: 'dd_bonewyrm', name: 'Костяной змей', tribe: 'pe', tribe2: 'jp', tier: 3, atk: 4, hp: 5, text: '<b>Клич:</b> поглощает случайное существо из витрины, а его копия попадает на ваше Кладбище.',
    fx: { play(R, m) { const t = R.consume(m); if (t) R.bury(t.id); } }, bv: (x) => (x.shop ? 3 : 0) },
  { id: 'dd_wraith', name: 'Вампир-мертвец', tribe: 'va', tribe2: 'jp', tier: 3, atk: 5, hp: 5, kw: ['leech', 'reborn'], gkw: ['wind'], text: '' },
  { id: 'dd_graverob', name: 'Расхититель могил', tribe: 'rb', tribe2: 'jp', tier: 3, atk: 4, hp: 4, kw: ['amb'], text: 'Выходя из Засады, поднимает рядом существо с Кладбища.',
    fx: { amb(C, s, m) { C.raise(s, m); } }, bv: (x) => 0.8 * x.P.tier },
  // Ковен
  { id: 'dd_hex', name: 'Колдунья на метле', tribe: 'az', tribe2: 'ce', tier: 4, atk: 3, hp: 4, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя — применяет два случайных заклинания.',
    fx: { play(R, m) { const t = R.left(m); if (t && R.sacrifice(t)) { R.castRandom(); R.castRandom(); } } } },
  { id: 'dd_bloodwitch', name: 'Кровавая ведьма', tribe: 'va', tribe2: 'az', tier: 3, atk: 3, hp: 6, text: 'После вашей жертвы ваш герой восстанавливает {1} здоровье.', gtext: 'После вашей жертвы ваш герой восстанавливает 2 здоровья.',
    fx: { sacr(R, m, n) { R.heal(n); } } },
  { id: 'dd_minewitch', name: 'Рудничная ведьма', tribe: 'cn', tribe2: 'az', tier: 3, atk: 3, hp: 5, kw: ['stone'], text: '<b>Жертва:</b> ваши Гномы получают +{1}/+{2}.',
    fx: { gone(R, m, n) { for (const t of R.others(m, isTr('cn'))) R.buff(t, n, 2 * n); } } },
  { id: 'dd_wolfwitch', name: 'Ведьма-волчица', tribe: 'in', tribe2: 'az', tier: 3, atk: 3, hp: 4, kw: ['were'], text: 'После вашей жертвы получает +{1}/+{1}.',
    fx: { sacr(R, m, n) { R.buff(m, n, n); } } },
  // Маги
  { id: 'dd_spelldrake', name: 'Чародейский дракон', tribe: 'pe', tribe2: 'ce', tier: 5, atk: 4, hp: 6, text: 'После того как вы применили заклинание, поглощает самое слабое существо витрины.',
    fx: { cast(R, m) { R.consume(m, 'weak'); } } },
  { id: 'dd_moonmage', name: 'Лунный маг', tribe: 'in', tribe2: 'ce', tier: 3, atk: 3, hp: 4, kw: ['were'], text: 'После того как вы применили заклинание, получает +{1}/+{1}.',
    fx: { cast(R, m, n) { R.buff(m, n, n); } } },
  { id: 'dd_scarlet', name: 'Алый чародей', tribe: 'ce', tribe2: 'va', tier: 4, atk: 4, hp: 6, text: 'Когда ваш герой теряет здоровье от вашей карты или силы, кладёт в вашу руку случайное заклинание. <b>Клич:</b> вы теряете 2 здоровья.',
    fx: { play(R) { R.bleed(2); }, bled(R) { R.giveSpell(); } }, bv: (x) => 2 + (x.shop ? 2 : 0) },
  // Гномы
  { id: 'dd_dwarfsmith', name: 'Гном-бронник', tribe: 'cn', tribe2: 'me', tier: 3, atk: 4, hp: 4, kw: ['stone'], text: '<b>Клич:</b> куёт Талисман (Щит и +0/+1).',
    fx: { play(R) { R.forge('it_amulet'); } } },
  { id: 'dd_stonedrake', name: 'Каменный дракон', tribe: 'pe', tribe2: 'cn', tier: 5, atk: 4, hp: 7, kw: ['stone'], text: '<b>В конце хода:</b> поглощает случайное существо из витрины.',
    fx: { eot(R, m) { R.consume(m); } } },
  // Гильдия
  { id: 'dd_silver', name: 'Кровавый ювелир', tribe: 'me', tribe2: 'va', tier: 5, atk: 6, hp: 7, text: 'Когда вы надеваете вещь на Вампира, он получает Вампиризм и ещё +{3}/+{3}.',
    fx: { equip(R, m, n, t) { if (!isTribe(t, 'va')) return; R.give(t, 'leech'); R.buff(t, 3 * n, 3 * n); } }, bv: (x) => 0.7 * x.k * Math.min(5, x.left) * Math.min(3, 1 + x.tr('va')) * 0.6 },
  { id: 'dd_forgedrake', name: 'Дракон-кузнец', tribe: 'me', tribe2: 'pe', tier: 4, atk: 5, hp: 6, text: 'Когда ваше существо что-то поглотило, куёт случайную вещь.', gtext: 'Когда ваше существо что-то поглотило, куёт две случайные вещи.',
    fx: { ate(R, m, n) { for (let i = 0; i < n; i++) R.forgeRand(); } }, bv: (x) => Math.min(6, x.left) * (x.tr('pe') ? 1 : 0.2) },
  { id: 'dd_fence', name: 'Беглый подмастерье', tribe: 'me', tribe2: 'rb', tier: 2, atk: 3, hp: 4, text: '<b>Клич:</b> куёт Плащ (Скрытность, +1/+1, удар из Скрытности — в полтора раза сильнее).',
    fx: { play(R) { R.forge('it_cloak'); } } },
  // Оборотни, Разбойники, Вампиры
  { id: 'dd_bloodwolf', name: 'Кровавый волк', tribe: 'va', tribe2: 'in', tier: 4, atk: 4, hp: 6, kw: ['were', 'leech'], gkw: ['wind'], text: '' },
  { id: 'dd_ambwolf', name: 'Волк из чащи', tribe: 'rb', tribe2: 'in', tier: 4, atk: 5, hp: 5, kw: ['amb', 'were'], text: 'Выходя из Засады, сразу обращается.', gtext: 'Выходя из Засады, сразу обращается и получает Щит.',
    fx: { amb(C, s, m) { C.turn(m); if (m.g && !m.kw.shield) C.give(m, 'shield'); } }, bv: (x) => x.m.atk },
);
