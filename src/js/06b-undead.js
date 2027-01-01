// ===================== НЕЖИТЬ: Кладбище (P.grave) =====================
// Ваши павшие в бою (кроме призванных) попадают на Кладбище: P.grave — id карт, самые сильные первыми, не больше GRAVE_MAX.
// Поднять (C.raise в 10-combat) — призвать самого сильного из них с числами карты; он ещё и Нежить (und), погибнув, на Кладбище
// не возвращается; пусто — Скелет. raised(C, s, m, n, t) — вы подняли t. R.bury(id) — положить на Кладбище из таверны.
BREW.jp = { s: 'Возрождение', kw: 'reborn' };
const GRAVE_MAX = 10;
const cardPow = (id) => CARD[id].atk + CARD[id].hp;
// положить на Кладбище: список остаётся по силе, лишние слабые пропадают
const buryIn = (l, id) => { let i = 0; while (i < l.length && cardPow(l[i]) >= cardPow(id)) i++; l.splice(i, 0, id); if (l.length > GRAVE_MAX) l.length = GRAVE_MAX; return l; };

CARD_LIST.push(
  { id: 'jp_kodama', name: 'Могильщик', tribe: 'jp', tier: 1, atk: 3, hp: 3, text: '<b>Клич:</b> кладёт на ваше Кладбище копию самого сильного существа витрины.', gtext: '<b>Клич:</b> кладёт на ваше Кладбище копии двух самых сильных существ витрины.',
    fx: { play(R, m) { const l = R.P.shop.filter((x) => !x.sp); for (let j = m.g ? 2 : 1; j > 0; j--) { const t = pickMax(l, (x) => cardPow(x.id)); if (!t) break; R.bury(t.id); for (let i = l.length - 1; i >= 0; i--) if (l[i].id === t.id) l.splice(i, 1); } } }, bv: (x) => (x.shop ? 1.2 * Math.min(3, RAISER(x)) : 0) },
  { id: 'jp_tanuki', name: 'Голодный упырь', tribe: 'jp', tier: 1, atk: 3, hp: 4, text: 'Когда вы призываете другое существо, получает +{1}/+{1}.',
    fx: { sumR(R, m, n) { R.buff(m, n, n); }, sum(C, s, m, n) { C.buff(m, n, n); } } },
  { id: 'jp_kappa', name: 'Костяной барабанщик', tribe: 'jp', tier: 1, atk: 3, hp: 3, text: '<b>Посмертие:</b> призывает двух Скелетов {1}/{1}.',
    fx: { dr(C, s, m) { C.summonFor(s, m, 'tk_hito', 0, 2); } } },
  { id: 'jp_kitsune', name: 'Старый склеп', tribe: 'jp', tier: 2, atk: 3, hp: 7, text: 'Получив урон и выжив, призывает Скелета {1}/{1}.',
    fx: { hurt(C, s, m) { C.summonFor(s, m, 'tk_hito', 0); } } },
  { id: 'jp_zashiki', name: 'Свежая могила', tribe: 'jp', tier: 2, atk: 3, hp: 5, text: '<b>Посмертие:</b> поднимает существо с Кладбища.',
    fx: { dr(C, s, m) { C.raise(s, m); } }, bv: (x) => 1 + 0.8 * x.P.tier },
  { id: 'jp_kamaitachi', name: 'Блуждающий призрак', tribe: 'jp', tier: 2, atk: 4, hp: 4, kw: ['stealth'], text: 'Когда вы призываете другое существо, получает +{1}/+{1}.',
    fx: { sumR(R, m, n, t) { if (t !== m) R.buff(m, n, n); }, sum(C, s, m, n, t) { if (t !== m && live(m)) C.buff(m, n, n); } } },
  { id: 'rp_ferry', name: 'Гробовщик', tribe: 'jp', tier: 2, atk: 3, hp: 5, text: 'Когда вы поднимаете существо с Кладбища, навсегда получает +{3}/+{3}.', gtext: 'Когда вы поднимаете существо с Кладбища, навсегда получает +6/+6.',
    fx: { raised(C, s, m, n) { C.perm(m, 3 * n, 3 * n); } }, bv: (x) => 0.4 * x.left * Math.min(5, RAISER(x)) },
  { id: 'jp_tengu', name: 'Некромант', tribe: 'jp', tier: 3, atk: 5, hp: 6, text: 'Когда в бою погибает первое другое ваше существо, поднимает на его место существо с Кладбища.', gtext: 'Когда в бою погибают первое и второе другие ваши существа, поднимает на их место существ с Кладбища.',
    fx: { friendDie(C, s, m, n, d) { if (m.cnt < (m.g ? 2 : 1) && C.raise(s, d).length) m.cnt++; } }, bv: (x) => 1.5 + 0.9 * x.P.tier },
  { id: 'jp_nekomata', name: 'Раздутый мертвец', tribe: 'jp', tier: 3, atk: 5, hp: 5, text: '<b>Посмертие:</b> поднимает существо с Кладбища, оно получает +{4}/+{4} и Провокацию.',
    fx: { dr(C, s, m, n) { for (const t of C.raise(s, m)) { C.buff(t, 4 * n, 4 * n); C.give(t, 'taunt'); } } }, bv: (x) => 2 + 0.8 * x.P.tier },
  { id: 'jp_reaper', name: 'Жнец душ', tribe: 'jp', tier: 3, atk: 5, hp: 6, text: 'Враги, которых он убил, попадают на ваше Кладбище.', gtext: 'Враги, которых убили любые ваши существа, попадают на ваше Кладбище.',
    fx: { foeDie(C, s, m, n, d) { const k = d.killer; if (k && k.s === s && (m.g || k === m)) C.bury(s, d.id); } }, bv: (x) => 1 + 0.9 * Math.min(4, RAISER(x)) },
  { id: 'jp_tsukumo', name: 'Груда костей', tribe: 'jp', tier: 3, atk: 2, hp: 2, merge: true, mdr: 'raise', text: '<b>Слияние</b> с Нежитью. <b>Посмертие:</b> поднимает существо с Кладбища.',
    fx: { dr(C, s, m) { C.raise(s, m); } }, bv: (x) => 3 + x.P.tier },
  { id: 'jp_raiju', name: 'Банши', tribe: 'jp', tier: 4, atk: 5, hp: 7, text: 'Когда в бою вы призываете другое существо, наносит {8} урона случайному существу противника.',
    fx: { sum(C, s, m, n) { const t = C.rand(C.alive(1 - s)); if (t) C.dmg(m, t, 8 * n); } } },
  { id: 'jp_nue', name: 'Костяной колосс', tribe: 'jp', tier: 4, atk: 4, hp: 6, text: '<b>В начале боя:</b> получает +{1}/+{1} за каждое существо на вашем Кладбище.',
    fx: { soc(C, s, m, n) { const k = C.grave(s).length; if (k) C.buff(m, k * n, k * n); } }, bv: (x) => 1.7 * x.k * Math.min(GRAVE_MAX, (x.P.grave || []).length) },
  { id: 'jp_tsuchigumo', name: 'Могильный паук', tribe: 'jp', tier: 4, atk: 6, hp: 8, kw: ['split'], gkw: ['poison'], text: '' },
  { id: 'jp_ryujin', name: 'Лич', tribe: 'jp', tier: 5, atk: 6, hp: 9, text: 'Существа, которых вы поднимаете с Кладбища, получают +{5}/+{5}.',
    fx: { raised(C, s, m, n, t) { if (live(t)) C.buff(t, 5 * n, 5 * n); } }, bv: (x) => 5 * x.k * Math.min(4, RAISER(x)) },
  { id: 'jp_umibozu', name: 'Повелитель нежити', tribe: 'jp', tier: 5, atk: 8, hp: 8, text: '<b>Посмертие:</b> поднимает двух существ с Кладбища.',
    fx: { dr(C, s, m) { C.raise(s, m, 2); } }, bv: () => 11 },
  { id: 'jp_orochi', name: 'Костяной дракон', tribe: 'jp', tier: 6, atk: 9, hp: 10, text: '<b>В начале боя:</b> получает атаку и здоровье трёх самых сильных существ на вашем Кладбище (они остаются там).',
    fx: { soc(C, s, m, n) { const l = C.grave(s).slice(0, 3); if (l.length) C.buff(m, sum(l, (id) => CARD[id].atk) * n, sum(l, (id) => CARD[id].hp) * n); } }, bv: (x) => 0.9 * x.k * sum((x.P.grave || []).slice(0, 3), cardPow) },
  { id: 'jp_kirin', name: 'Верховный лич', tribe: 'jp', tier: 6, atk: 10, hp: 12, text: 'Когда вы призываете другое существо, все ваши существа навсегда получают +{4}/+{4}.',
    fx: { sumR(R, m, n) { for (const x of R.P.board) R.buff(x, 4 * n, 4 * n); }, sum(C, s, m, n) { for (const x of C.alive(s)) C.perm(x, 4 * n, 4 * n); } } },
  { id: 'jp_boneking', name: 'Костяной царь', tribe: 'jp', tier: 7, atk: 11, hp: 14, text: 'Первых двух погибших врагов поднимает на вашей стороне.',
    fx: { foeDie(C, s, m, n, d) { if (m.cnt < 2 * (m.g ? 2 : 1) && C.raise(s, m, 1, null, d.id).length) m.cnt++; } }, bv: () => 14 },
  { id: 'jp_cryptlord', name: 'Хозяин склепа', tribe: 'jp', tier: 7, atk: 11, hp: 13, rush: 1, text: 'Ваши существа, призванные в бою, сразу атакуют.', gtext: 'Ваши существа, призванные в бою, получают Щит и сразу атакуют.' },
  { id: 'tk_hito', name: 'Скелет', tribe: 'jp', tier: 1, atk: 1, hp: 1, token: true, text: '' },
  { id: 'tk_skel', name: 'Призрачный воин', tribe: 'jp', tier: 1, atk: 2, hp: 2, token: true, text: '' },
);
EXTRA_DR.skel = { text: 'призывает Призрачного воина 2/2', run: (C, s, m) => C.summonFor(s, m, 'tk_skel', 0) };
EXTRA_DR.hito = { text: 'призывает Скелета 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_hito', 0) };
EXTRA_DR.hito2 = { text: 'призывает двух Скелетов 1/1', run: (C, s, m) => C.summonFor(s, m, 'tk_hito', 0, 2) };
// для ботов: сколько на столе тех, кто поднимает с Кладбища
const RAISERS = { jp_zashiki: 1, jp_tengu: 1, jp_nekomata: 1, jp_tsukumo: 1, jp_umibozu: 2, jp_boneking: 2, dd_graverob: 1, dd_draugr: 1 };
const RAISER = (x) => sum(x.mates, (m) => (RAISERS[m.id] || 0) * (m.g ? 2 : 1) + (m.dr || []).filter((d) => d === 'raise').length);

SPELL_LIST.push(
  { id: 'sp_cranes', name: 'Подъём мертвецов', tr: 'jp', tier: 2, cost: 2, text: 'Выбранная Нежить получает «<b>Посмертие:</b> поднимает существо с Кладбища».',
    tg: (P, m) => isTribe(m, 'jp'), tgWhy: 'Нужна Нежить на столе', cast(R, t) { R.addDr(t, 'raise'); } },
  { id: 'sp_parade', name: 'Пляска смерти', tr: 'jp', tier: 5, cost: 3, text: 'Ваша Нежить получает +1/+1 за каждые три существа на вашем Кладбище.',
    can: (P) => (!P.board.some(isTr('jp')) ? 'Нет существ Нежити' : (P.grave || []).length >= 3 ? '' : 'На Кладбище меньше трёх существ'),
    cast(R) { const k = Math.floor((R.P.grave || []).length / 3); for (const t of R.P.board.filter(isTr('jp'))) R.buff(t, k, k); } },
  { id: 'sp_exhume', name: 'Раскопанная могила', tr: 'jp', tier: 3, cost: 2, text: 'Раскопки: существо с вашего <b>Кладбища.</b> Выбранное уходит оттуда в вашу руку.',
    can: (P) => (P.hand.length >= RULES.maxHand ? 'Рука полна' : (P.grave || []).length ? '' : 'Кладбище пусто'), cast(R) { R.discover({ grave: 1 }); } },
);
