// ===================== ДАННЫЕ (19.12.2026, правила версии 12): новые Оборотни, Гильдия, Гномы и 7-й уровень =====================
// Решение владельца от 19.12.2026: три фракции переделаны полностью, у каждой своя понятная механика.
//   Оборотни — Охота (убив существо в бою, навсегда растёт) и Добыча (сколько убили ваши охотники за партию);
//   Гильдия — Снаряжение (мастера куют вещи: вещь ложится в руку, её надевают на любое ваше существо, и она остаётся с ним);
//   Гномы — Каменная кожа (получает вдвое меньше урона), руны (так Гномы дают Каменную кожу другим) и закалка в бою.
// Все существа 7-го уровня — новые: каждое меняет какое-то правило боя или таверны, а не «то же, но сильнее».
// Прежние карты этих фракций и прежние существа 7-го уровня остаются для партий версии 11 и раньше (gone: 12),
// новые бывают только в новых партиях (v: 12) — см. inV в 20-game.

Object.assign(KW, {
  hunt: { name: 'Охота', text: 'Убив существо в бою, навсегда получает +1/+1 (золотое — +2/+2). Каждое такое убийство — +1 к вашей Добыче.' },
  stone: { name: 'Каменная кожа', text: 'Получает вдвое меньше урона (с округлением вверх): 5 урона → 3, 1 → 1. Щит и Яд действуют как обычно.' },
});
KW_IDS.push('hunt', 'stone');
TERMS.push(
  ['Добыча', 'Сколько существ противника убили ваши существа с Охотой за всю партию. Видна в таверне рядом с надписью «Таверна».', 'добыч'],
  ['Вещь', 'Её куют мастера Гильдии: вещь ложится в руку, перетащите её на любое ваше существо (или «Надеть»). Вещь остаётся с существом навсегда — и в тройке, и в Слиянии; продали существо — вещь пропала. Рука полна — новая вещь тоже пропадает.', 'вещ'],
  ['Руна', 'Так Гномы дают Каменную кожу другим существам.', 'рун'],
);

// ---------- вещи Гильдии (правила версии 12): лежат в руке, как заклинания, но заклинаниями не считаются ----------
// a, h — прибавка существу; kw — свойство. В витрине их не бывает — только у мастеров Гильдии.
const ITEM_LIST = [
  { id: 'it_sword', name: 'Меч', a: 3, h: 0, text: '+3 к атаке.' },
  { id: 'it_mail', name: 'Кольчуга', a: 0, h: 4, text: '+4 к здоровью.' },
  { id: 'it_banner', name: 'Знамя', a: 1, h: 2, kw: 'taunt', text: 'Провокация и +1/+2.' },
  { id: 'it_amulet', name: 'Талисман', a: 0, h: 1, kw: 'shield', text: 'Щит и +0/+1.' },
  { id: 'it_dagger', name: 'Отравленный кинжал', a: 1, h: 0, kw: 'poison', text: 'Яд и +1/+0.' },
  { id: 'it_cloak', name: 'Плащ', a: 1, h: 1, kw: 'stealth', text: 'Скрытность и +1/+1.' },
  { id: 'it_spiked', name: 'Шипастые латы', a: 0, h: 2, kw: 'thorns', text: 'Шипы и +0/+2.' },
  { id: 'it_lance', name: 'Копьё', a: 1, h: 0, kw: 'wind', text: 'Ярость и +1/+0.' },
];
const ITEM = {};
for (const x of ITEM_LIST) ITEM[x.id] = x;
// «случайная вещь» — любая, кроме Копья (его куёт только Мастер турнира)
const ITEM_RAND = ITEM_LIST.filter((x) => x.id !== 'it_lance').map((x) => x.id);
for (const x of ITEM_LIST) {
  SPELL_LIST.push({ id: x.id, name: x.name, tier: 1, cost: 0, item: true, v: 12, text: '<b>Вещь:</b> ' + x.text,
    tg: () => true, cast() {} });
}

// число вещей на существе / на всех ваших существах
const eqN = (m) => (m && m.eq ? m.eq.length : 0);

CARD_LIST.push(
  // ======================= Оборотни: Охота и Добыча =======================
  { id: 'iw_pup', v: 12, name: 'Молодой волк', tribe: 'in', tier: 1, atk: 2, hp: 1, kw: ['hunt'], text: '' },
  { id: 'iw_tracker', v: 12, name: 'Ловчий', tribe: 'in', tier: 1, atk: 1, hp: 2, text: '<b>Клич:</b> другой случайный ваш Оборотень без Охоты получает Охоту.',
    fx: { play(R, m) { R.give(R.rand(R.others(m, (x) => !x.kw.hunt && CARD[x.id].tribe === 'in')), 'hunt'); } } },
  { id: 'iw_hound', v: 12, name: 'Лунная борзая', tribe: 'in', tier: 1, atk: 1, hp: 2, text: 'Когда другой ваш Оборотень убивает существо в бою, эта борзая навсегда получает +{1}/+{1}.',
    fx: { fkill(C, s, m, n, k) { if (k !== m && CARD[k.id].tribe === 'in') C.perm(m, n, n); } } },
  { id: 'iw_stalker', v: 12, name: 'Загонщик', tribe: 'in', tier: 2, atk: 3, hp: 2, kw: ['hunt', 'stealth'], text: '' },
  { id: 'iw_skinner', v: 12, name: 'Охотник за шкурами', tribe: 'in', tier: 2, atk: 2, hp: 3, text: '<b>Клич:</b> получает +{1}/+{1} за каждые 3 единицы Добычи (не больше +{5}/+{5}).',
    fx: { play(R, m, n) { const k = Math.min(5, Math.floor((R.P.prey || 0) / 3)); if (k) R.buff(m, k * n, k * n); } } },
  { id: 'iw_howler', v: 12, name: 'Волк-ревун', tribe: 'in', tier: 2, atk: 3, hp: 3, text: 'Когда ваше существо убивает существо в бою, ваши Оборотни получают +{1}/+0 до конца боя.',
    fx: { fkill(C, s, m, n) { for (const t of C.alive(s)) if (CARD[t.id].tribe === 'in') C.buff(t, n, 0); } } },
  { id: 'iw_packlead', v: 12, name: 'Вожак своры', tribe: 'in', tier: 3, atk: 3, hp: 4, text: '<b>В начале боя:</b> ваш Оборотень без Ярости с наибольшей атакой получает Ярость.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => CARD[x.id].tribe === 'in' && !x.kw.wind); if (!l.length) return; C.trig(m); C.give(l.reduce((b, x) => (x.atk > b.atk ? x : b)), 'wind'); } } },
  { id: 'iw_dire', v: 12, name: 'Лютый волк', tribe: 'in', tier: 3, atk: 4, hp: 4, kw: ['hunt', 'taunt'], text: '' },
  { id: 'iw_herbal', v: 12, name: 'Лесная ведунья', tribe: 'in', tier: 3, atk: 2, hp: 5, text: '<b>В конце хода:</b> ваши существа с Охотой получают +{1}/+{1}.',
    fx: { eot(R, m, n) { for (const t of R.P.board) if (t.kw.hunt) R.buff(t, n, n); } } },
  { id: 'iw_bloodpriest', v: 12, name: 'Жрец кровавой луны', tribe: 'in', tier: 4, atk: 3, hp: 6, text: 'Охота других ваших существ даёт ещё +{1}/+{1}.', huntX: 1 },
  { id: 'iw_frenzy', v: 12, name: 'Бешеный волк', tribe: 'in', tier: 4, atk: 5, hp: 3, kw: ['hunt', 'wind'], text: '' },
  { id: 'iw_trophy', v: 12, name: 'Хранитель трофеев', tribe: 'in', tier: 4, atk: 3, hp: 4, text: '<b>В начале хода:</b> вы получаете 1 золотой за каждые 6 единиц Добычи (не больше 2).',
    fx: { sot(R) { const k = Math.min(2, Math.floor((R.P.prey || 0) / 6)); if (k) R.gold(k); } } },
  { id: 'iw_grey', v: 12, name: 'Седой вожак', tribe: 'in', tier: 5, atk: 6, hp: 6, text: 'Когда ваше существо с Охотой убивает существо в бою, другой случайный ваш Оборотень навсегда получает +{1}/+{1}.',
    fx: { fkill(C, s, m, n, k) { if (!k.kw.hunt) return; const t = C.rand(C.alive(s).filter((x) => x !== k && CARD[x.id].tribe === 'in')); if (t) C.perm(t, n, n); } } },
  { id: 'iw_nightmare', v: 12, name: 'Ночной ужас', tribe: 'in', tier: 5, atk: 5, hp: 6, kw: ['hunt'], weakest: 1, text: 'Атакует существо противника с наименьшим здоровьем (Провокация всё равно в первую очередь).' },
  { id: 'iw_prince', v: 12, name: 'Волчий князь', tribe: 'in', tier: 6, atk: 7, hp: 8, text: '<b>Клич:</b> ваши Оборотни получают +{1}/+{1} за каждые 5 единиц Добычи.',
    fx: { play(R, m, n) { const k = Math.floor((R.P.prey || 0) / 5); if (k) for (const t of R.P.board) if (CARD[t.id].tribe === 'in') R.buff(t, k * n, k * n); } } },
  { id: 'iw_bloodbeast', v: 12, name: 'Кровожадный зверь', tribe: 'in', tier: 6, atk: 7, hp: 7, kw: ['hunt'], text: 'Убив существо, восстанавливает всё здоровье.',
    fx: { kill(C, s, m) { C.heal(m, 999); } } },
  { id: 'iw_wolfking', v: 12, name: 'Король волков', tribe: 'in', tier: 7, atk: 10, hp: 10, text: 'У существ противника, убитых вашими существами с Охотой, не срабатывают ни Посмертия, ни Возрождение, ни Расщепление.', silenceHunt: 1 },
  { id: 'iw_eternal', v: 12, name: 'Неутомимый охотник', tribe: 'in', tier: 7, atk: 9, hp: 9, kw: ['hunt'], chain: 1, text: 'Убив существо, сразу атакует снова.' },

  // ======================= Гильдия: Снаряжение =======================
  { id: 'mg_helper', v: 12, name: 'Подручный кузнеца', tribe: 'me', tier: 1, atk: 1, hp: 2, text: '<b>Клич:</b> куёт Меч (+3 к атаке).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_sword'); } } },
  { id: 'mg_armorer', v: 12, name: 'Бронник', tribe: 'me', tier: 1, atk: 1, hp: 3, text: '<b>Клич:</b> куёт Кольчугу (+4 к здоровью).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_mail'); } } },
  { id: 'mg_porter', v: 12, name: 'Носильщик', tribe: 'me', tier: 1, atk: 2, hp: 2, text: 'Когда вы надеваете вещь на другое существо, Носильщик получает +{1}/+{1}.',
    fx: { equip(R, m, n, t) { if (t !== m) R.buff(m, n, n); } } },
  { id: 'mg_smith', v: 12, name: 'Мастеровой', tribe: 'me', tier: 2, atk: 2, hp: 2, text: '<b>В конце хода:</b> куёт случайную вещь.',
    fx: { eot(R, m, n) { for (let i = 0; i < n; i++) R.forgeRand(); } } },
  { id: 'mg_tailor', v: 12, name: 'Портной', tribe: 'me', tier: 2, atk: 3, hp: 3, text: 'Когда вы надеваете вещь, существо получает ещё +{1}/+{1}.',
    fx: { equip(R, m, n, t) { R.buff(t, n, n); } } },
  { id: 'mg_junk', v: 12, name: 'Старьёвщик', tribe: 'me', tier: 2, atk: 3, hp: 2, flat: 1, text: 'Когда вы продаёте другое существо (или приносите в жертву), его вещи возвращаются в руку (копии Великого мастера — нет).',
    fx: { sacr(R, m, n, x) { if (x === m || !x.eq || x.jk) return; x.jk = 1; for (const e of x.eq) if (!e.c) R.forge(e.id); } } },
  { id: 'mg_bladesmith', v: 12, name: 'Оружейница', tribe: 'me', tier: 3, atk: 3, hp: 4, text: '<b>Клич:</b> куёт две случайные вещи.',
    fx: { play(R, m, n) { for (let i = 0; i < 2 * n; i++) R.forgeRand(); } } },
  { id: 'mg_fighter', v: 12, name: 'Гильдейский боец', tribe: 'me', tier: 3, atk: 4, hp: 4, text: 'Когда на него надевают вещь, получает ещё +{2}/+{2}.',
    fx: { equip(R, m, n, t) { if (t === m) R.buff(m, 2 * n, 2 * n); } } },
  { id: 'mg_appraiser', v: 12, name: 'Оценщик', tribe: 'me', tier: 3, atk: 3, hp: 3, text: '<b>В конце хода:</b> ваше существо с наибольшим числом вещей получает +{1}/+{1} за каждую вещь на нём.',
    fx: { eot(R, m, n) { const t = R.P.board.reduce((b, x) => (eqN(x) > eqN(b) ? x : b), R.P.board[0]); if (t && eqN(t)) R.buff(t, eqN(t) * n, eqN(t) * n); } } },
  { id: 'mg_quarter', v: 12, name: 'Интендант', tribe: 'me', tier: 4, atk: 4, hp: 5, text: '<b>В начале боя:</b> ваши существа с вещами получают +{1}/+{1} за каждую вещь на них.',
    fx: { soc(C, s, m, n) { const l = C.alive(s).filter((x) => eqN(x)); if (!l.length) return; C.trig(m); for (const t of l) C.buff(t, eqN(t) * n, eqN(t) * n); } } },
  { id: 'mg_lancer', v: 12, name: 'Мастер турнира', tribe: 'me', tier: 4, atk: 4, hp: 4, text: '<b>Клич:</b> куёт Копьё (Ярость и +1/+0).',
    fx: { play(R, m, n) { for (let i = 0; i < n; i++) R.forge('it_lance'); } } },
  { id: 'mg_dealer', v: 12, name: 'Продавец доспехов', tribe: 'me', tier: 4, atk: 3, hp: 6, text: 'Когда вы надеваете вещь, вы получаете 1 золотой (не больше 2 за ход).',
    gtext3: 'Когда вы надеваете вещь, вы получаете 1 золотой. <i>Золотое: срабатывает ещё раз — до 4 золотых за ход.</i>',
    fx: { equip(R, m) { const r0 = R.G.round; if (m.egr !== r0) { m.egr = r0; m.egn = 0; } if (m.egn < (m.g ? 4 : 2)) { m.egn++; R.gold(1); } } } },
  { id: 'mg_elder', v: 12, name: 'Старшина гильдии', tribe: 'me', tier: 5, atk: 5, hp: 6, text: '<b>Клич:</b> каждая вещь на ваших существах даёт ещё +{1}/+{1}.',
    fx: { play(R, m, n) { for (const t of R.P.board) if (eqN(t)) { for (const e of t.eq) { e.a += n; e.h += n; } R.buff(t, eqN(t) * n, eqN(t) * n); } } } },
  { id: 'mg_client', v: 12, name: 'Рыцарь-заказчик', tribe: 'me', tier: 5, atk: 6, hp: 6, text: '<b>В начале хода:</b> куёт случайную вещь и надевает её на себя.',
    fx: { sot(R, m, n) { for (let i = 0; i < n; i++) R.equip(m, R.rand(ITEM_RAND)); } } },
  { id: 'mg_hall', v: 12, name: 'Глава цеха', tribe: 'me', tier: 6, atk: 7, hp: 8, text: '<b>В конце хода:</b> куёт две случайные вещи и надевает их на случайных ваших существ.',
    fx: { eot(R, m, n) { for (let i = 0; i < 2 * n; i++) R.equip(R.rand(R.P.board), R.rand(ITEM_RAND)); } } },
  { id: 'mg_champion', v: 12, name: 'Чемпион гильдии', tribe: 'me', tier: 6, atk: 6, hp: 8, text: '<b>В начале боя:</b> получает +{2}/+{2} за каждую вещь на ваших существах.',
    fx: { soc(C, s, m, n) { const k = sum(C.alive(s), eqN); if (!k) return; C.trig(m); C.buff(m, 2 * k * n, 2 * k * n); } } },
  { id: 'mg_great', v: 12, name: 'Великий мастер', tribe: 'me', tier: 7, atk: 8, hp: 10, text: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (копией).', gtext: 'Вещь, которую вы надеваете, надевается ещё и на соседей этого существа (по две копии).', eqCopy: 1 },
  { id: 'mg_treasurer', v: 12, name: 'Хранитель казны', tribe: 'me', tier: 7, atk: 7, hp: 12, text: 'Неистраченное золото (до {5}) переходит на следующий ход.', keepGold: 5 },

  // ======================= Гномы: Каменная кожа, руны, закалка =======================
  { id: 'dw_guard', v: 12, name: 'Гном-дозорный', tribe: 'cn', tier: 1, atk: 1, hp: 2, kw: ['stone', 'taunt'], text: '' },
  { id: 'dw_carver', v: 12, name: 'Рунный резчик', tribe: 'cn', tier: 1, atk: 1, hp: 2, text: '<b>Клич:</b> высекает руну — другое случайное ваше существо без Каменной кожи получает её.',
    fx: { play(R, m) { R.give(R.rand(R.others(m, (x) => !x.kw.stone)), 'stone'); } } },
  { id: 'dw_miner', v: 12, name: 'Гном-забойщик', tribe: 'cn', tier: 1, atk: 2, hp: 2, kw: ['stone'], text: 'Получив урон и выжив, получает +{1} к атаке до конца боя.',
    fx: { hurt(C, s, m, n) { C.buff(m, n, 0); } } },
  { id: 'dw_brewer', v: 12, name: 'Гном-пивовар', tribe: 'cn', tier: 2, atk: 2, hp: 3, text: '<b>В конце хода:</b> другое случайное ваше существо с Каменной кожей получает +{1}/+{1}.',
    fx: { eot(R, m, n) { R.buff(R.rand(R.others(m, (x) => x.kw.stone)), n, n); } } },
  { id: 'dw_heavy', v: 12, name: 'Гном-тяжеловес', tribe: 'cn', tier: 2, atk: 2, hp: 4, kw: ['stone', 'taunt'], text: '' },
  { id: 'dw_hammer', v: 12, name: 'Гном-молотобоец', tribe: 'cn', tier: 2, atk: 3, hp: 2, kw: ['stone'], text: 'Получив урон и выжив, получает +{2} к атаке до конца боя.',
    fx: { hurt(C, s, m, n) { C.buff(m, 2 * n, 0); } } },
  { id: 'dw_runemaster', v: 12, name: 'Мастер рун', tribe: 'cn', tier: 3, atk: 3, hp: 3, text: '<b>Клич:</b> два других случайных ваших существа без Каменной кожи получают её.',
    fx: { play(R, m) { const l = R.others(m, (x) => !x.kw.stone); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.give(t, 'stone'); } } } },
  { id: 'dw_wall', v: 12, name: 'Живая стена', tribe: 'cn', tier: 3, atk: 2, hp: 4, kw: ['stone', 'taunt'], text: '<b>В конце хода:</b> получает +{1}/+{1} за каждые два других ваших существа с Каменной кожей.',
    fx: { eot(R, m, n) { const k = Math.floor(R.others(m, (x) => x.kw.stone).length / 2); if (k) R.buff(m, k * n, k * n); } } },
  { id: 'dw_hardened', v: 12, name: 'Бывалый гном', tribe: 'cn', tier: 3, atk: 4, hp: 3, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{1}/+{1} (до 2 раз за бой).',
    fx: { hurt(C, s, m, n) { m.hk = (m.hk || 0) + 1; if (m.hk <= (m.g ? 4 : 2)) C.perm(m, n, n); } } },
  { id: 'dw_forge', v: 12, name: 'Хранитель горна', tribe: 'cn', tier: 4, atk: 3, hp: 5, text: '<b>В конце хода:</b> два случайных ваших существа с Каменной кожей получают +{1}/+{1}.',
    fx: { eot(R, m, n) { const l = R.P.board.filter((t) => t.kw.stone); for (let i = 0; i < 2 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.buff(t, n, n); } } } },
  { id: 'dw_brawler', v: 12, name: 'Гном-рубака', tribe: 'cn', tier: 4, atk: 5, hp: 4, kw: ['stone'], text: 'Получив урон и выжив, получает +{3} к атаке до конца боя.',
    fx: { hurt(C, s, m, n) { C.buff(m, 3 * n, 0); } } },
  { id: 'dw_engraver', v: 12, name: 'Гном-гравёр', tribe: 'cn', tier: 4, atk: 4, hp: 4, text: '<b>Клич:</b> другое случайное ваше существо получает Каменную кожу и +{2}/+{2}.',
    fx: { play(R, m, n) { const l = R.others(m); const t = R.rand(l.filter((x) => !x.kw.stone)) || R.rand(l); if (!t) return; R.give(t, 'stone'); R.buff(t, 2 * n, 2 * n); } } },
  { id: 'dw_mountain', v: 12, name: 'Король под горой', tribe: 'cn', tier: 5, atk: 5, hp: 5, kw: ['stone'], text: '<b>В начале боя:</b> другие ваши существа с Каменной кожей получают +{1}/+{1}.',
    fx: { soc(C, s, m, n) { const l = C.alive(s).filter((x) => x !== m && x.kw.stone); if (!l.length) return; C.trig(m); for (const t of l) C.buff(t, n, n); } } },
  { id: 'dw_runeguard', v: 12, name: 'Хранитель рун', tribe: 'cn', tier: 5, atk: 3, hp: 5, kw: ['stone', 'taunt'], text: '<b>Клич:</b> три других случайных ваших существа без Каменной кожи получают её.',
    fx: { play(R, m) { const l = R.others(m, (t) => !t.kw.stone); for (let i = 0; i < 3 && l.length; i++) { const t = R.rand(l); l.splice(l.indexOf(t), 1); R.give(t, 'stone'); } } } },
  { id: 'dw_deep', v: 12, name: 'Великан глубин', tribe: 'cn', tier: 6, atk: 6, hp: 8, kw: ['stone'], text: 'Получив урон и выжив, навсегда получает +{2}/+{2} (до 2 раз за бой).',
    fx: { hurt(C, s, m, n) { m.hk = (m.hk || 0) + 1; if (m.hk <= (m.g ? 4 : 2)) C.perm(m, 2 * n, 2 * n); } } },
  { id: 'dw_ancestor', v: 12, name: 'Каменный пращур', tribe: 'cn', tier: 6, atk: 5, hp: 9, kw: ['stone', 'taunt'], text: '<b>Посмертие:</b> ваши существа с Каменной кожей получают +{1}/+{1}, а остальные — Каменную кожу.',
    fx: { dr(C, s, m, n) { for (const t of C.alive(s)) { if (t.kw.stone) C.buff(t, n, n); else C.give(t, 'stone'); } } } },
  { id: 'dw_lord', v: 12, name: 'Хозяин горы', tribe: 'cn', tier: 7, atk: 9, hp: 12, kw: ['stone'], text: 'Урон, который Каменная кожа ваших существ не пропустила, получает атаковавший их.', reflect: 1 },
  { id: 'dw_warden', v: 12, name: 'Страж Подгорья', tribe: 'cn', tier: 7, atk: 6, hp: 14, kw: ['taunt'], text: 'Пока он у вас на столе, ваш герой получает вдвое меньше урона после проигранного боя (с округлением вверх).', halfHero: 1 },

  // ======================= 7-й уровень остальных фракций: новое правило у каждого =======================
  // Рыцари
  { id: 'gr_cleaver', v: 12, name: 'Великий мечник', tribe: 'gr', tier: 7, atk: 9, hp: 9, cleave: 1, text: 'Атакуя, наносит урон ещё и обоим соседям цели.' },
  { id: 'gr_duelist', v: 12, name: 'Рыцарь-поединщик', tribe: 'gr', tier: 7, atk: 8, hp: 10, text: '<b>В начале боя:</b> вызывает на поединок существо противника с наибольшей атакой — они бьются, пока одно не погибнет.',
    fx: { soc(C, s, m) { const a = C.alive(1 - s); if (!a.length) return; C.trig(m); C.duel(m, a.reduce((x, y) => (y.atk > x.atk ? y : x))); } } },
  // Северяне
  { id: 'no_fallenchief', v: 12, name: 'Вождь павших', tribe: 'no', tier: 7, atk: 8, hp: 10, text: 'Каждый раз, когда ваше существо погибает в бою, оно навсегда получает +{2}/+{2} (прибавка — после боя).', fallen: 2 },
  { id: 'no_last', v: 12, name: 'Последний берсерк', tribe: 'no', tier: 7, atk: 8, hp: 8, text: 'Когда он остаётся у вас один на столе, получает +{8}/+{8} и Ярость (раз за бой).', lastStand: 8 },
  // Орден
  { id: 'eg_warden', v: 12, name: 'Небесный заступник', tribe: 'eg', tier: 7, atk: 6, hp: 16, text: 'Первые 3 атаки противника по другим вашим существам принимает на себя.', gtext: 'Первые 6 атак противника по другим вашим существам принимает на себя.', guard: 3 },
  { id: 'eg_paladin', v: 12, name: 'Небесный паладин', tribe: 'eg', tier: 7, atk: 8, hp: 8, kw: ['shield'], flat: 1, text: '<b>В начале боя:</b> Щиты ваших существ выдерживают по два удара.',
    fx: { soc(C, s, m) { const l = C.alive(s).filter((x) => x.kw.shield === 1); if (!l.length) return; C.trig(m); for (const t of l) C.shield2(t); } } },
  // Эльфы
  { id: 'sl_grovelady', v: 12, name: 'Владычица рощи', tribe: 'sl', tier: 7, atk: 7, hp: 9, text: 'Когда ваше существо в таверне получает усиление, его соседи получают +{1}/+{1}.', spread: 1 },
  { id: 'sl_starbow', v: 12, name: 'Звёздный лучник', tribe: 'sl', tier: 7, atk: 9, hp: 7, ranged: 1, text: 'Атакуя, не получает ответного урона.' },
  // Нежить
  { id: 'jp_boneking', v: 12, name: 'Костяной царь', tribe: 'jp', tier: 7, atk: 8, hp: 10, text: 'Когда погибает существо противника, вы призываете Скелета {2}/{2} (не больше {4} за бой).',
    gtext3: 'Когда погибает существо противника, вы призываете Скелета 2/2 (не больше 8 за бой). <i>Золотое: срабатывает ещё раз.</i>',
    fx: { foeDie(C, s, m, n, d) { if ((m.bk || 0) >= (m.g ? 8 : 4)) return; if (C.summonFor(s, m, 'tk_hito', 0, 1, false, (t) => { t.atk = 2; t.hp = 2; t.mhp = 2; }).length) m.bk = (m.bk || 0) + 1; } } },
  { id: 'jp_cryptlord', v: 12, name: 'Хозяин склепа', tribe: 'jp', tier: 7, atk: 8, hp: 9, rush: 1, text: 'Ваши существа, призванные в бою, сразу атакуют.' },
  // Ковен
  { id: 'az_mistress', v: 12, name: 'Хозяйка шабаша', tribe: 'az', tier: 7, atk: 8, hp: 8, text: 'Другие ваши существа продаются на 1 золотой дороже.', gtext: 'Другие ваши существа продаются на 2 золотых дороже.', sellUp: 1 },
  { id: 'az_vengeance', v: 12, name: 'Ведьма возмездия', tribe: 'az', tier: 7, atk: 8, hp: 8, avenge: 1, text: 'Когда ваше другое существо гибнет от урона существа противника, оно наносит убийце урон, равный своей атаке.' },
  // Маги
  { id: 'ce_scrollkeeper', v: 12, name: 'Хранитель свитков', tribe: 'ce', tier: 7, atk: 6, hp: 12, text: 'Обновление витрины меняет и заклинания. Заклинания стоят на 1 золотой меньше (не дешевле 1).', scrolls: 1 },
  { id: 'ce_firemage', v: 12, name: 'Огненный маг', tribe: 'ce', tier: 7, atk: 8, hp: 8, text: '<b>В начале боя:</b> наносит существу противника с наибольшим здоровьем урон, равный числу ваших заклинаний за партию (не больше 20).',
    fx: { soc(C, s, m) { const a = C.alive(1 - s), k = Math.min(20, C.casts(s)); if (!a.length || !k) return; C.trig(m); C.dmg(m, a.reduce((x, y) => (y.hp > x.hp ? y : x)), k); } } },
  // Драконы
  { id: 'pe_hoarder', v: 12, name: 'Дракон-скопидом', tribe: 'pe', tier: 7, atk: 9, hp: 10, text: 'Если вы выиграли бой, в начале следующего хода получаете {3} золотых.', hoard: 3 },
  { id: 'pe_black', v: 12, name: 'Чёрный дракон', tribe: 'pe', tier: 7, atk: 10, hp: 10, text: '<b>В начале боя:</b> пожирает самое слабое существо противника: оно погибает, а дракон получает его атаку и здоровье.',
    fx: { soc(C, s, m) { const a = C.alive(1 - s); if (!a.length) return; C.trig(m); const t = a.reduce((x, y) => (y.atk + y.hp < x.atk + x.hp ? y : x)); const ea = t.atk, eh = t.hp; C.kill(m, t); C.buff(m, ea, eh); } } },
  // Пираты
  { id: 'po_boarder', v: 12, name: 'Капитан абордажа', tribe: 'po', tier: 7, atk: 9, hp: 9, text: '<b>В начале боя:</b> переманивает самое слабое существо противника на вашу сторону на этот бой (нужно свободное место на столе).',
    fx: { soc(C, s, m) { const a = C.alive(1 - s); if (!a.length) return; C.trig(m); C.steal(m, a.reduce((x, y) => (y.atk + y.hp < x.atk + x.hp ? y : x))); } } },
  { id: 'po_abyss', v: 12, name: 'Владыка пучины', tribe: 'po', tier: 7, atk: 9, hp: 12, text: 'Ваш Прилив может подниматься до 8. <b>В конце хода:</b> ваш Прилив +1.', tideTo: 8,
    fx: { eot(R) { R.tideUp(1); } } },
  // Наёмники
  { id: 'ne_jack', v: 12, name: 'Мастер на все руки', tribe: 'ne', tier: 7, atk: 8, hp: 8, text: '<b>В конце хода:</b> повторяет от своего имени последний Клич, который сработал у вас в этом ходу (в Раскопках берёт первое существо).',
    fx: { eot(R, m, n) { const id = R.P.lastCry; const f = id && CARD[id] && CARD[id].fx.play; if (f && id !== m.id) f(R, m, n); } } },
  { id: 'ne_double', v: 12, name: 'Двойник', tribe: 'ne', tier: 7, atk: 7, hp: 7, text: '<b>В начале боя:</b> становится копией самого сильного существа противника: атака, здоровье, свойства и эффекты (его «В начале боя» не срабатывает).',
    gtext3: '<b>В начале боя:</b> становится копией самого сильного существа противника (его «В начале боя» не срабатывает) и получает ещё +7/+7.',
    fx: { soc(C, s, m) { if (m.id !== 'ne_double') return; const a = C.alive(1 - s), g = m.g; if (!a.length) return; C.trig(m); C.copyOf(m, a.reduce((x, y) => (y.atk + y.hp > x.atk + x.hp ? y : x))); if (g) C.buff(m, 7, 7); } } },

  // ---------- призванные ----------
  { id: 'tk_wolfpet', v: 12, name: 'Волк-спутник', tribe: 'in', tier: 1, atk: 1, hp: 1, kw: ['hunt'], token: true, text: '' },
);

// ---------- прежние карты: остаются только для партий версии 11 и раньше ----------
for (const c of CARD_LIST) {
  if (c.v === 12 || c.token) continue;
  if (['in', 'me', 'cn'].includes(c.tribe) || c.tier === 7) c.gone = 12;
}
for (const sp of SPELL_LIST) if (['in', 'me', 'cn'].includes(sp.tr)) sp.gone = 12;

// ---------- заклинания фракций (правила версии 12) ----------
SPELL_LIST.push(
  { id: 'sp_bloodmoon', v: 12, name: 'Кровавая луна', tr: 'in', tier: 2, cost: 1, text: 'Выбранное существо получает Охоту и +1/+1.',
    tg: () => true, cast(R, t) { if (!t) return; R.give(t, 'hunt'); R.buff(t, 1, 1); } },
  { id: 'sp_battue', v: 12, name: 'Облава', tr: 'in', tier: 4, cost: 2, text: 'Ваши существа с Охотой получают +2/+2.',
    can: (P) => (P.board.some((m) => m.kw.hunt) ? '' : 'Нет существ с Охотой'), cast(R) { for (const t of R.P.board) if (t.kw.hunt) R.buff(t, 2, 2); } },
  { id: 'sp_order', v: 12, name: 'Заказ гильдии', tr: 'me', tier: 2, cost: 1, text: 'Куёт две случайные вещи.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : ''), cast(R) { R.forgeRand(); R.forgeRand(); } },
  { id: 'sp_temper', v: 12, name: 'Закалка клинков', tr: 'me', tier: 4, cost: 2, text: 'Каждое ваше существо с вещами получает +1/+1 за каждую вещь на нём.',
    can: (P) => (P.board.some((m) => eqN(m)) ? '' : 'Нет существ с вещами'), cast(R) { for (const t of R.P.board) if (eqN(t)) R.buff(t, eqN(t), eqN(t)); } },
  { id: 'sp_stonerune', v: 12, name: 'Рунный камень', tr: 'cn', tier: 2, cost: 1, text: 'Выбранное существо без Каменной кожи получает её и +0/+1.',
    tg: (P, m) => !m.kw.stone, tgWhy: 'Нужно существо без Каменной кожи', can: (P) => (P.board.some((m) => !m.kw.stone) ? '' : 'Нет существа без Каменной кожи'),
    cast(R, t) { if (!t) return; R.give(t, 'stone'); R.buff(t, 0, 1); } },
  { id: 'sp_rank', v: 12, name: 'Каменный строй', tr: 'cn', tier: 5, cost: 2, text: 'Ваши существа с Каменной кожей получают +2/+3.',
    can: (P) => (P.board.some((m) => m.kw.stone) ? '' : 'Нет существ с Каменной кожей'), cast(R) { for (const t of R.P.board) if (t.kw.stone) R.buff(t, 2, 3); } },
);

// ---------- герои трёх фракций (правила версии 12): прежние имена и портреты, новые силы ----------
for (const h of HERO_LIST) if (['nuwa', 'jadeemperor', 'vishnu', 'durga', 'gilgamesh', 'enki'].includes(h.id)) h.gone = 12;
HERO_LIST.push(
  { id: 'hilda', v: 12, needs: 'cn', look: 'nuwa', name: 'Хильда', title: 'мастерица рун', tribe: 'cn', armor: 7,
    power: { name: 'Руна камня', cost: 2, text: 'Случайное ваше существо без Каменной кожи получает её.' },
    power2: { name: 'Горн', cost: null, text: 'В конце хода ваше существо с Каменной кожей и наименьшей атакой получает +1/+1.' } },
  { id: 'grimbold', v: 12, needs: 'cn', look: 'jadeemperor', name: 'Гримбольд', title: 'подгорный король', tribe: 'cn', armor: 8,
    power: { name: 'Первая линия', cost: null, text: 'В начале боя ваше крайнее левое существо получает Каменную кожу.' },
    power2: { name: 'Королевская кладка', cost: 1, text: 'Ваши существа с Каменной кожей получают +1/+1.' } },
  { id: 'ranulf', v: 12, look: 'vishnu', name: 'Ранульф', title: 'вожак стаи', tribe: 'in', armor: 7,
    power: { name: 'Метка вожака', cost: 2, text: 'Ваше существо с наибольшей атакой получает Охоту, а если она уже есть — +1/+1.' },
    power2: { name: 'Кровь стаи', cost: null, text: 'Первые три раза за бой, когда ваше существо убивает существо, оно навсегда получает +1/+0.' } },
  { id: 'rowena', v: 12, look: 'durga', name: 'Ровена', title: 'укротительница зверей', tribe: 'in', armor: 8,
    power: { name: 'Зверь-спутник', cost: 2, text: 'Призывает Волка-спутника с Охотой: 1/1 и ещё +1/+1 за каждый уровень таверны выше 1-го.' },
    power2: { name: 'Скрытая тропа', cost: null, text: 'В начале боя ваше существо с наименьшим здоровьем получает +2/+2 и Скрытность.' } },
  { id: 'konrad', v: 12, look: 'gilgamesh', name: 'Конрад', title: 'глава гильдии', tribe: 'me', armor: 6,
    power: { name: 'Заказ', cost: 2, text: 'Куёт случайную вещь.' },
    power2: { name: 'Большой заказ', cost: null, text: 'Каждый четвёртый ход (4-й, 8-й, 12-й…) куёт две случайные вещи.' } },
  { id: 'matias', v: 12, look: 'enki', name: 'Матиас', title: 'мастер весов', tribe: 'me', armor: 5,
    power: { name: 'Перековка', cost: 1, text: 'Ваше существо с наибольшим числом вещей получает +1/+1 за каждую вещь на нём, но не меньше +1/+1.' },
    power2: { name: 'Первый заказ', cost: null, text: 'Каждый третий ход (3-й, 6-й, 9-й…) куёт случайную вещь.' } },
);
