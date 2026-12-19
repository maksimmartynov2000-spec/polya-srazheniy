// ===================== ДАННЫЕ (18.12.2026, правила версии 9): существа 7-го уровня таверны =====================
// По два у каждой фракции и два у наёмников. 7-й уровень открыт не всегда: его открывает знамение (для всех),
// Подвиг, Дар или сила героя (только для себя) — см. tier7Open в 20-game. Пул — POOL7_IDS (07-index).

CARD_LIST.push(
  // Рыцари
  { id: 'gr_emperor', name: 'Император', tribe: 'gr', tier: 7, atk: 9, hp: 9, text: '<b>Клич:</b> другие ваши существа получают +{3}/+{3}, а существа Рыцарей — ещё +{2}/+{2}.',
    fx: { play(R, m, n) { for (const t of R.others(m)) R.buff(t, (CARD[t.id].tribe === 'gr' ? 5 : 3) * n, (CARD[t.id].tribe === 'gr' ? 5 : 3) * n); } } },
  { id: 'gr_slayer', name: 'Победитель драконов', tribe: 'gr', tier: 7, atk: 10, hp: 8, kw: ['wind'], text: '<b>В начале боя:</b> наносит {8} урона существу противника с наибольшей атакой.',
    fx: { soc(C, s, m, n) { const a = C.alive(1 - s); if (!a.length) return; C.trig(m); const t = a.reduce((x, y) => (y.atk > x.atk ? y : x)); C.dmg(m, t, 8 * n); } } },
  // Северяне
  { id: 'no_winterking', name: 'Зимний король', tribe: 'no', tier: 7, atk: 8, hp: 10, text: '<b>Посмертие:</b> призывает трёх Призрачных воинов {2}/{2}, затем ваши существа получают +{2}/+{2}.',
    fx: { dr(C, s, m, n) { C.summonFor(s, m, 'tk_skel', 0, 3); for (const t of C.alive(s)) C.buff(t, 2 * n, 2 * n); } } },
  { id: 'no_jotun', name: 'Король великанов', tribe: 'no', tier: 7, atk: 10, hp: 12, kw: ['taunt'], text: 'Когда погибает другое ваше существо, ваши существа получают +{1}/+{1}.',
    fx: { friendDie(C, s, m, n) { for (const t of C.alive(s)) C.buff(t, n, n); } } },
  // Орден
  { id: 'eg_seraph', name: 'Серафим', tribe: 'eg', tier: 7, atk: 8, hp: 8, kw: ['shield', 'reborn'], text: '<b>В начале боя:</b> другие ваши существа без Щита получают Щит.',
    fx: { soc(C, s, m, n) { C.trig(m); for (const t of C.alive(s)) if (t !== m && !t.kw.shield) C.give(t, 'shield'); } } },
  { id: 'eg_grandmaster', name: 'Великий магистр', tribe: 'eg', tier: 7, atk: 9, hp: 12, kw: ['taunt', 'shield'], text: 'Когда ваше существо теряет Щит, ваши существа получают +{1}/+{1}.',
    fx: { shieldLost(C, s, m, n) { for (const t of C.alive(s)) C.buff(t, n, n); } } },
  // Эльфы
  { id: 'sl_mothertree', name: 'Древо-матерь', tribe: 'sl', tier: 7, atk: 6, hp: 14, kw: ['taunt'], text: '<b>В конце хода:</b> ваши существа получают +{1}/+{1}, а существа Эльфов — ещё +{1}/+{1}.',
    fx: { eot(R, m, n) { for (const t of R.P.board) { const k = CARD[t.id].tribe === 'sl' ? 2 : 1; R.buff(t, k * n, k * n); } } } },
  { id: 'sl_queen', name: 'Королева эльфов', tribe: 'sl', tier: 7, atk: 9, hp: 9, text: '<b>В начале хода:</b> вы получаете {2} золотых, а первое обновление витрины бесплатно.',
    fx: { sot(R, m, n) { R.gold(2 * n); R.freeRoll(n); } } },
  // Нежить
  { id: 'jp_deathrider', name: 'Всадник смерти', tribe: 'jp', tier: 7, atk: 9, hp: 9, kw: ['wind'], text: '<b>В начале боя:</b> призывает трёх Скелетов {2}/{2}.',
    fx: { soc(C, s, m, n) { C.trig(m); C.summonFor(s, m, 'tk_hito', 0, 3 * n, false, (t) => { t.atk = 2; t.hp = 2; t.mhp = 2; }); } } },
  { id: 'jp_plague', name: 'Владыка чумы', tribe: 'jp', tier: 7, atk: 8, hp: 10, text: 'Когда в бою вы призываете другое существо, наносит {1} урона всем существам противника.',
    fx: { sum(C, s, m, n) { C.zapAll(m, 1 - s, n); } } },
  // Ковен
  { id: 'az_witchqueen', name: 'Королева ведьм', tribe: 'az', tier: 7, atk: 8, hp: 8, text: 'После вашей жертвы ваши существа получают +{1}/+{1}, а существа Ковена — ещё +{1}/+{1}.',
    fx: { sacr(R, m, n) { for (const t of R.P.board) { const k = CARD[t.id].tribe === 'az' ? 2 : 1; R.buff(t, k * n, k * n); } } } },
  { id: 'az_demon', name: 'Великий демон', tribe: 'az', tier: 7, atk: 10, hp: 10, text: '<b>Клич:</b> приносит в жертву ваше существо слева от себя — другие ваши существа получают половину его атаки и здоровья.',
    fx: { play(R, m, n) { const l = R.left(m); if (!l) return; const a = Math.ceil(l.atk / 2), h = Math.ceil(l.hp / 2); if (R.sacrifice(l)) for (const t of R.others(m)) R.buff(t, a * n, h * n); } } },
  // Маги
  { id: 'ce_elements', name: 'Повелитель стихий', tribe: 'ce', tier: 7, atk: 8, hp: 10, text: 'После того как вы применили заклинание, ваши существа получают +{2}/+{2}.',
    fx: { cast(R, m, n) { for (const t of R.P.board) R.buff(t, 2 * n, 2 * n); } } },
  { id: 'ce_tower', name: 'Башня чародея', tribe: 'ce', tier: 7, atk: 4, hp: 16, kw: ['taunt'], text: '<b>В конце хода:</b> применяет два случайных заклинания не выше уровня вашей таверны (бесплатно).',
    fx: { eot(R, m, n) { for (let i = 0; i < 2 * n; i++) R.castRandom(); } } },
  // Гномы
  { id: 'cn_diamond', name: 'Алмазный голем', tribe: 'cn', tier: 7, atk: 10, hp: 10, kw: ['taunt'], text: '<b>Клич:</b> ваш Самоцвет навсегда даёт на +{2}/+{2} больше, затем даёт Самоцвет вашим существам.',
    fx: { play(R, m, n) { R.jadeUp(2 * n, 2 * n); for (const t of R.P.board) R.jade(t); } } },
  { id: 'cn_patriarch', name: 'Гном-патриарх', tribe: 'cn', tier: 7, atk: 9, hp: 11, text: '<b>В конце хода:</b> даёт два Самоцвета вашим существам Гномов и один — остальным.',
    fx: { eot(R, m, n) { for (const t of R.P.board) for (let i = 0; i < (CARD[t.id].tribe === 'cn' ? 2 : 1) * n; i++) R.jade(t); } } },
  // Гильдия
  { id: 'me_treasury', name: 'Королевская казна', tribe: 'me', tier: 7, atk: 6, hp: 14, text: '<b>В начале хода:</b> вы получаете 1 золотой, а существа в витрине навсегда получают +{3}/+{3}.',
    fx: { sot(R, m, n) { R.gold(n); R.shopBuff(3 * n, 3 * n); } } },
  { id: 'me_merchantking', name: 'Великий купец', tribe: 'me', tier: 7, atk: 10, hp: 10, text: 'После того как вы купили существо, оно получает +{3}/+{3}, а ваши существа на столе — +{1}/+{1}.',
    fx: { bought(R, m, n, b) { R.buff(b, 3 * n, 3 * n); for (const t of R.P.board) R.buff(t, n, n); } } },
  // Драконы
  { id: 'pe_eldest', name: 'Праотец драконов', tribe: 'pe', tier: 7, atk: 10, hp: 12, text: '<b>Клич:</b> поглощает три самых сильных существа витрины.',
    fx: { play(R, m, n) { for (let i = 0; i < 3 * n; i++) R.consume(m, 'best'); } } },
  { id: 'pe_golden', name: 'Золотой дракон', tribe: 'pe', tier: 7, atk: 9, hp: 10, text: 'После того как ваше существо что-то поглотило, ваши существа Драконов получают +{2}/+{2}.',
    fx: { ate(R, m, n) { for (const t of R.P.board) if (CARD[t.id].tribe === 'pe') R.buff(t, 2 * n, 2 * n); } } },
  // Оборотни
  { id: 'in_moongiant', name: 'Лунный исполин', tribe: 'in', tier: 7, atk: 10, hp: 10, text: 'После того как ваше существо перевоплотилось, ваши существа получают +{1}/+{1}.',
    fx: { morph(R, m, n) { for (const t of R.P.board) R.buff(t, n, n); } } },
  { id: 'in_alpha', name: 'Вожак-альфа', tribe: 'in', tier: 7, atk: 9, hp: 9, kw: ['wind'], text: '<b>В начале боя:</b> другие ваши существа Оборотней получают +{3}/+{3}.',
    fx: { soc(C, s, m, n) { C.trig(m); for (const t of C.alive(s)) if (t !== m && CARD[t.id].tribe === 'in') C.buff(t, 3 * n, 3 * n); } } },
  // Пираты
  { id: 'po_ghostship', name: 'Корабль-призрак', tribe: 'po', tier: 7, atk: 8, hp: 12, kw: ['taunt'], text: '<b>В конце хода:</b> ваш Прилив поднимается до 5. <b>Посмертие:</b> призывает трёх Волн {3}/{3}.',
    fx: { eot(R) { R.tideUp(TIDE_MAX); }, dr(C, s, m, n) { C.summonFor(s, m, 'tk_wave', n > 1, 3); } } },
  { id: 'po_leviathan', name: 'Левиафан', tribe: 'po', tier: 7, atk: 12, hp: 12, text: '<b>В начале боя:</b> наносит двум случайным существам противника по {3} урона за каждый уровень вашего Прилива.',
    fx: { soc(C, s, m, n) { if (!C.alive(1 - s).length || !C.tide(s)) return; C.trig(m); const x = 3 * C.tide(s) * n; for (let i = 0; i < 2; i++) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, x); } } } },
  // Наёмники
  { id: 'ne_titan', name: 'Каменный титан', tribe: 'ne', tier: 7, atk: 12, hp: 16, kw: ['taunt', 'thorns'], text: '' },
  { id: 'ne_hydra', name: 'Гидра', tribe: 'ne', tier: 7, atk: 8, hp: 8, kw: ['split'], text: 'Получив урон и выжив, получает +{3} к атаке.',
    fx: { hurt(C, s, m, n) { C.buff(m, 3 * n, 0); } } },
);
