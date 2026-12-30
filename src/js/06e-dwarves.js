// ===================== ГНОМЫ: Каменная кожа (kw.stone) и Отдача =====================
// Каменная кожа пропускает половину урона, а задержанное копит (m.rec) и прибавляет к следующему удару — в атаке или в ответ (10-combat).
// Признаки: recX — копит в несколько раз больше, recShare — столько же копят и соседи, recCleave — удар с Отдачей достаётся соседям цели,
// recKeep — Отдача ваших существ не тратится, halfHero — вдвое меньше урона герою.
BREW.cn = { s: 'Каменная кожа', kw: 'stone' };
const noStone = (x) => !x.kw.stone;

CARD_LIST.push(
  { id: 'dw_carver', name: 'Рунный резчик', tribe: 'cn', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> высекает руну — другое случайное ваше существо без Каменной кожи получает её.',
    fx: { play(R, m) { R.give(R.rand(R.others(m, noStone)), 'stone'); } } },
  { id: 'dw_miner', name: 'Гном-забойщик', tribe: 'cn', tier: 1, atk: 2, hp: 4, kw: ['stone'], gkw: ['regen'], text: '' },
  { id: 'rp_mason', name: 'Гном-каменотёс', tribe: 'cn', tier: 1, atk: 1, hp: 4, kw: ['stone'], text: 'Когда вы продаёте это существо, случайное ваше существо без Каменной кожи получает её.',
    fx: { sell(R) { R.give(R.rand(R.P.board.filter(noStone)), 'stone'); } } },
  { id: 'dw_brewer', name: 'Гном-пивовар', tribe: 'cn', tier: 2, atk: 3, hp: 4, text: '<b>В конце хода:</b> другое случайное ваше существо с Каменной кожей получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(R.rand(R.others(m, (x) => x.kw.stone)), n, n); } } },
  { id: 'dw_hammer', name: 'Гном-молотобоец', tribe: 'cn', tier: 2, atk: 2, hp: 6, kw: ['stone'], recX: 1, text: 'Копит вдвое больше Отдачи.', gtext: 'Копит втрое больше Отдачи.', bv: (x) => 1.5 + 0.5 * x.P.tier },
  { id: 'rp_wallgnome', name: 'Гном-щитоносец', tribe: 'cn', tier: 2, atk: 2, hp: 5, kw: ['stone', 'taunt'], text: '<b>В начале боя:</b> получает +{1}/+{1} за каждое другое ваше существо с Каменной кожей.',
    fx: { soc(C, s, m, n) { const k = C.alive(s).filter((x) => x !== m && x.kw.stone).length; if (k) C.buff(m, k * n, k * n); } }, bv: (x) => 1.5 * x.kw('stone') },
  { id: 'dw_runemaster', name: 'Мастер рун', tribe: 'cn', tier: 3, atk: 4, hp: 6, text: '<b>Клич:</b> два других случайных ваших существа без Каменной кожи получают её.',
    fx: { play(R, m) { for (const t of someOf(R, R.others(m, noStone), 2)) R.give(t, 'stone'); } } },
  { id: 'dw_wall', name: 'Живая стена', tribe: 'cn', tier: 3, atk: 2, hp: 8, kw: ['stone', 'taunt'], recShare: 1, text: 'Сколько Отдачи копит, столько же копят и соседние существа.', gtext: 'Сколько Отдачи копит, столько же копят и все ваши существа.', bv: (x) => 1.2 * Math.min(2, x.mates.length) + 0.4 * x.P.tier },
  { id: 'dw_hardened', name: 'Бывалый гном', tribe: 'cn', tier: 3, atk: 4, hp: 5, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{1}/+{1} (до 2 раз за бой).',
    fx: { hurt(C, s, m, n) { if (m.cnt < (m.g ? 4 : 2)) { m.cnt++; C.perm(m, n, n); } } } },
  { id: 'dw_forge', name: 'Хранитель горна', tribe: 'cn', tier: 4, atk: 5, hp: 8, text: '<b>В конце хода:</b> два случайных ваших существа с Каменной кожей получают +{2}/+{2}.',
    fx: { eot(R, m, n) { for (const t of someOf(R, R.P.board.filter((x) => x.kw.stone), 2)) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'dw_brawler', name: 'Гном-рубака', tribe: 'cn', tier: 4, atk: 5, hp: 8, kw: ['stone'], recCleave: 1, text: 'Атака с накопленной Отдачей достаётся и обоим соседям цели.', gtext: 'Атака с накопленной Отдачей достаётся всем врагам.', bv: (x) => 0.6 * x.m.atk },
  { id: 'dw_engraver', name: 'Гном-гравёр', tribe: 'cn', tier: 4, atk: 5, hp: 7, text: '<b>Клич:</b> другое случайное ваше существо получает Каменную кожу и +{3}/+{3}.',
    fx: { play(R, m, n) { const l = R.others(m); const t = R.rand(l.filter(noStone)) || R.rand(l); if (!t) return; R.give(t, 'stone'); R.buff(t, 3 * n, 3 * n); } } },
  { id: 'dw_mountain', name: 'Король под горой', tribe: 'cn', tier: 5, atk: 6, hp: 8, kw: ['stone'], text: '<b>В начале боя:</b> у ваших существ с Каменной кожей уже накоплено по {6} Отдачи.',
    fx: { soc(C, s, m, n) { C.trig(m); for (const t of C.alive(s)) if (t.kw.stone) C.recoil(t, 6 * n); } }, bv: (x) => 3.4 * x.k * (1 + x.kw('stone')) },
  { id: 'dw_runeguard', name: 'Хранитель рун', tribe: 'cn', tier: 5, atk: 5, hp: 7, kw: ['stone', 'taunt'], text: '<b>Клич:</b> три других случайных ваших существа без Каменной кожи получают её.',
    fx: { play(R, m) { for (const t of someOf(R, R.others(m, noStone), 3)) R.give(t, 'stone'); } } },
  { id: 'dw_deep', name: 'Великан глубин', tribe: 'cn', tier: 6, atk: 6, hp: 10, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{2}/+{2} (до 2 раз за бой).',
    fx: { hurt(C, s, m, n) { if (m.cnt < (m.g ? 4 : 2)) { m.cnt++; C.perm(m, 2 * n, 2 * n); } } } },
  { id: 'dw_ancestor', name: 'Каменный пращур', tribe: 'cn', tier: 6, atk: 5, hp: 9, kw: ['stone', 'taunt'], text: '<b>Посмертие:</b> ваши существа с Каменной кожей получают +{2}/+{2}, а остальные — Каменную кожу.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s)) { if (t.kw.stone) C.buff(t, 2 * n, 2 * n); else C.give(t, 'stone'); } } } },
  { id: 'dw_lord', name: 'Хозяин горы', tribe: 'cn', tier: 7, atk: 8, hp: 12, kw: ['stone'], recKeep: 1, text: 'Отдача ваших существ не тратится: накопленное остаётся до конца боя.', gtext: 'Отдача ваших существ не тратится: накопленное остаётся до конца боя — и копится вдвое быстрее.', bv: (x) => 5 * (1 + x.kw('stone')) },
  { id: 'dw_warden', name: 'Страж Подгорья', tribe: 'cn', tier: 7, atk: 6, hp: 14, kw: ['taunt'], text: 'Пока он у вас на столе, ваш герой получает вдвое меньше урона после проигранного боя (с округлением вверх).', gtext: 'Пока он у вас на столе, ваш герой получает вчетверо меньше урона после проигранного боя (с округлением вверх).', halfHero: 1 },
);

SPELL_LIST.push(
  { id: 'sp_stonerune', name: 'Рунный камень', tr: 'cn', tier: 2, cost: 1, text: 'Выбранное существо без Каменной кожи получает её и +0/+1.',
    tg: (P, m) => !m.kw.stone, tgWhy: 'Нужно существо без Каменной кожи', cast(R, t) { if (!t) return; R.give(t, 'stone'); R.buff(t, 0, 1); } },
  { id: 'sp_rank', name: 'Каменный строй', tr: 'cn', tier: 5, cost: 2, text: 'Ваши существа с Каменной кожей получают +2/+3.',
    can: (P) => (P.board.some((m) => m.kw.stone) ? '' : 'Нет существ с Каменной кожей'), cast(R) { for (const t of R.P.board) if (t.kw.stone) R.buff(t, 2, 3); } },
);
