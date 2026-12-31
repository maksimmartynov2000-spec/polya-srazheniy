// ===================== НАЁМНИКИ: есть в каждой партии =====================
BREW.ne = { s: '+2/+2', run(R, t) { R.buff(t, 2, 2); } };

CARD_LIST.push(
  { id: 'ne_merchant', name: 'Торговец', tribe: 'ne', tier: 1, atk: 2, hp: 3, text: '<b>Клич:</b> следующее существо, которое вы купите в этом ходу, стоит на {1} золотой меньше.',
    fx: { play(R, m, n) { R.cheap(n); } } },
  { id: 'rp_builder', name: 'Ученик строителя', tribe: 'ne', tier: 1, atk: 2, hp: 2, text: 'После того как вы улучшили таверну, получает +{2}/+{2}.',
    fx: { up(R, m, n) { R.buff(m, 2 * n, 2 * n); } } },
  { id: 'ne_seeker', name: 'Кладоискатель', tribe: 'ne', tier: 2, atk: 3, hp: 3, text: '<b>В начале хода:</b> первое обновление витрины бесплатно.',
    fx: { sot(R, m, n) { R.freeRoll(n); } } },
  { id: 'ne_bog', name: 'Болотный слизень', tribe: 'ne', tier: 2, atk: 3, hp: 2, kw: ['split'], gkw: ['shield'], text: '' },
  { id: 'rp_envoy', name: 'Посол', tribe: 'ne', tier: 2, atk: 3, hp: 3, text: '<b>Клич:</b> получает +{1}/+{1} за каждую фракцию на вашем столе.',
    fx: { play(R, m, n) { const k = Object.keys(tribeCount(R.P)).length; if (k) R.buff(m, k * n, k * n); } } },
  { id: 'ne_carto', name: 'Картограф', tribe: 'ne', tier: 3, atk: 2, hp: 3, text: '<b>Клич:</b> Раскопки: существо уровня вашей таверны.',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tier: R.P.tier }); } } },
  { id: 'ne_alch', name: 'Алхимик', tribe: 'ne', tier: 3, atk: 3, hp: 3, text: '<b>Клич:</b> соседние существа получают свойства друг друга (кроме чужих механик) и +{1}/+{1}.',
    fx: { play(R, m, n) {
      const nb = R.neighbors(m);
      const all = {};
      for (const t of nb) for (const k of KW_IDS) if (t.kw[k] && !KW_BODY.includes(k)) all[k] = 1;
      for (const t of nb) { for (const k of Object.keys(all)) if (!t.kw[k]) R.give(t, k); R.buff(t, n, n); }
    } } },
  { id: 'ne_dawn', name: 'Утренний звонарь', tribe: 'ne', tier: 3, atk: 4, hp: 5, text: 'Эффекты «<b>В начале хода</b>» ваших существ срабатывают ещё раз.', gtext: 'Эффекты «<b>В начале хода</b>» ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_dusk', name: 'Вечерний фонарщик', tribe: 'ne', tier: 4, atk: 4, hp: 7, text: 'Эффекты «<b>В конце хода</b>» ваших существ срабатывают ещё раз.', gtext: 'Эффекты «<b>В конце хода</b>» ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_djinn', name: 'Звездочёт', tribe: 'ne', tier: 4, atk: 4, hp: 4, text: '<b>Клич:</b> Раскопки: существо уровнем выше вашей таверны (на высшем — того же).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.discover({ tier: nextTier(R.G, R.P) }); } } },
  // боевые усиления, которые остаются навсегда (keepOwn, keepAll — какая их доля), и «В начале боя» ещё раз (socX)
  { id: 'ne_veteran', name: 'Закалённый ветеран', tribe: 'ne', tier: 3, atk: 3, hp: 5, keepOwn: 1, text: 'В бою после своей атаки получает +{1}/+{1}. Все усиления, которые он получил в бою, остаются навсегда (кроме тех, что только на этот бой).',
    fx: { afterAtt(C, s, m, n) { C.buff(m, n, n); } } },
  { id: 'ne_trumpet', name: 'Полковой трубач', tribe: 'ne', tier: 4, atk: 4, hp: 6, socX: 1, text: 'Эффекты «<b>В начале боя</b>» ваших существ срабатывают ещё раз.', gtext: 'Эффекты «<b>В начале боя</b>» ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_chron', name: 'Придворный летописец', tribe: 'ne', tier: 5, atk: 4, hp: 8, keepAll: 0.5, text: 'Половина усилений, которые ваши существа получили в бою, остаётся навсегда (кроме тех, что только на этот бой).', gtext: 'Все усиления, которые ваши существа получили в бою, остаются навсегда (кроме тех, что только на этот бой).' },
  { id: 'rp_arena', name: 'Распорядитель арены', tribe: 'ne', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> если на вашем столе нет двух существ одной фракции, ваши существа получают +{3}/+{3} (Наёмники не в счёт).',
    fx: { soc(C, s, m, n) { const seen = {}; let ok = true; for (const x of C.alive(s)) for (const t of tribesOf(CARD[x.id])) if (t !== 'ne') { if (seen[t]) ok = false; seen[t] = 1; } if (ok) for (const x of C.alive(s)) C.buff(x, 3 * n, 3 * n); } } },
  { id: 'gr_bard', name: 'Глашатай', tribe: 'ne', tier: 5, atk: 4, hp: 7, text: '<b>Кличи</b> ваших существ срабатывают ещё раз.', gtext: '<b>Кличи</b> ваших существ срабатывают ещё 2 раза.' },
  { id: 'no_norns', name: 'Пряхи судьбы', tribe: 'ne', tier: 5, atk: 5, hp: 7, text: '<b>Посмертия</b> ваших существ срабатывают ещё раз.', gtext: '<b>Посмертия</b> ваших существ срабатывают ещё 2 раза.' },
  { id: 'ne_manticore', name: 'Мантикора', tribe: 'ne', tier: 5, atk: 4, hp: 6, text: '<b>В начале боя:</b> два случайных ваших существа без Яда получают Яд.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2 * n; i++) { const t = C.rand(C.alive(s).filter((x) => !x.kw.poison)); if (t) { if (!i) C.trig(m); C.give(t, 'poison'); } } } } },
  { id: 'ne_dragon', name: 'Подрывник', tribe: 'ne', tier: 5, atk: 5, hp: 6, text: '<b>Посмертие:</b> наносит {2} урона всем существам противника.',
    fx: { dr(C, s, m, n) { C.zapAll(m, 1 - s, 2 * n); } } },
  { id: 'ne_briar', name: 'Терновый исполин', tribe: 'ne', tier: 5, atk: 4, hp: 8, kw: ['taunt', 'thorns'], text: '<b>В начале боя:</b> ваши существа с Провокацией получают Шипы.', gtext: '<b>В начале боя:</b> все ваши существа получают Шипы.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => (m.g || x.kw.taunt) && !x.kw.thorns); if (l.length) { C.trig(m); for (const t of l) C.give(t, 'thorns'); } } } },
  { id: 'ne_kraken', name: 'Кракен', tribe: 'ne', tier: 6, atk: 7, hp: 9, text: '<b>В начале боя:</b> два раза наносит {4} урона случайному существу противника.',
    fx: { soc(C, s, m, n) { for (let i = 0; i < 2; i++) { const t = C.rand(C.alive(1 - s)); if (t) { if (!i) C.trig(m); C.dmg(m, t, 4 * n); } } } } },
  { id: 'rp_mimic', name: 'Сундук-мимик', tribe: 'ne', tier: 6, atk: 5, hp: 5, text: '<b>Клич:</b> становится обычной копией существа слева от себя.', gtext: '<b>Клич:</b> становится золотой копией существа слева от себя.',
    fx: { play(R, m) { const t = R.left(m); if (t && t.id !== 'rp_mimic') R.become(m, t.id, m.g); } } },
  { id: 'ne_jack', name: 'Мастер на все руки', tribe: 'ne', tier: 7, atk: 8, hp: 8, text: '<b>В конце хода:</b> повторяет от своего имени последний Клич, который сработал у вас в этом ходу (в Раскопках берёт первое существо).',
    fx: { eot(R, m, n) { const id = R.P.lastCry; const f = id && CARD[id] && CARD[id].fx.play; if (f && id !== m.id) f(R, m, n); } } },
  { id: 'ne_double', name: 'Двойник', tribe: 'ne', tier: 7, atk: 7, hp: 7, text: '<b>В начале боя:</b> становится копией самого сильного врага (но не босса): атака, здоровье, свойства и эффекты (его «В начале боя» не срабатывает).',
    gtext: '<b>В начале боя:</b> становится копией самого сильного врага, но не босса (его «В начале боя» не срабатывает) и получает ещё +7/+7.',
    fx: { soc(C, s, m) { if (m.id !== 'ne_double') return; const a = C.alive(1 - s).filter((x) => !CARD[x.id].boss), g = m.g; if (!a.length) return; C.trig(m); C.copyOf(m, a.reduce((x, y) => (y.atk + y.hp > x.atk + x.hp ? y : x))); if (g) C.buff(m, 7, 7); } } },
);
