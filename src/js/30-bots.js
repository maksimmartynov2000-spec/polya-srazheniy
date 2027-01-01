// ===================== БОТЫ =====================
// Три уровня: 1 — лёгкий (покупает почти наугад, поздно улучшает таверну, не расставляет стол),
// 2 — средний (оценивает существ, улучшает таверну по графику, собирает тройки),
// 3 — сильный (считает без случайных ошибок, предпочитает главную фракцию стола, раньше улучшает таверну, чаще обновляет
// и замораживает витрину, расставляет стол).
// Все умеют новые механики (14.12.2026): заклинания таверны, Слияние, жертвы (кого и когда), Раскопки,
// экономику (скидки, золото на следующий ход), призыв; средние и сильные считают их точнее.
// Боты ходят через ту же act(), что и люди, — сжульничать не могут.
// С 15.12.2026 у бота два параметра (botProf): умение sk от 0 до 1 и стиль. Уровни 1–3 — это умение 0,12 / 0,64 / 0,95 (средние с 23.12.2026 — умнее),
// у рейтинговых ботов умение задано пулом (66-rating.js). Умение плавно меняет число ошибок, график улучшения таверны,
// сколько раз обновлять витрину, слежение за силой стола соперников; от 0,55 стол расставляется пробными боями
// против следующего соперника (чем умнее, тем больше вариантов). Стиль — характер: напористый, экономист,
// верный одной фракции, охотник за тройками, уравновешенный.

const BOT_STYLES = { bal: 'Уравновешенный', tempo: 'Напористый', eco: 'Экономист', tribe: 'Верный фракции', triple: 'Охотник за тройками' };
const LVL_SK = { 1: 0.12, 2: 0.64, 3: 0.95 };
function botProf(P) { return { sk: P.botSk != null ? P.botSk : (LVL_SK[P.bot] || 0.45), st: P.botStyle || 'bal' }; }
// сила стола «на глаз»: атака и здоровье с поправкой на свойства
function boardPow(board) {
  let v = 0;
  for (const m of board) v += m.atk + m.hp + (m.kw.shield ? m.atk : 0) + (m.kw.poison ? 6 : 0) + (m.kw.reborn ? 3 : 0) + (m.kw.wind ? m.atk * 0.7 : 0) + (hasDr(m) ? 3 : 0) + (m.g ? 3 : 0)
    + (m.kw.thorns ? 4 : 0) + (m.kw.split ? (m.atk + m.hp) * 0.4 : 0) + (m.kw.stealth ? m.atk * 0.4 : 0) + (m.kw.regen ? 4 : 0)
    + (m.kw.stone ? m.hp * 0.5 : 0) + (m.kw.last ? m.atk * 0.5 : 0) + (m.kw.were ? (m.atk + m.hp) * 0.4 : 0) + (m.kw.leech ? m.atk * 0.6 : 0) + (m.sc ? 3 * m.sc.length : 0);
  return v;
}

const BOT_LEVELS = { 1: 'Лёгкий', 2: 'Средний', 3: 'Сильный' };
const BOT_NAMES = ['Ариадна', 'Сигурд', 'Матильда', 'Добрыня', 'Ипполита', 'Гудрун', 'Бертольд', 'Василиса', 'Готфрид', 'Хельга', 'Клотильда', 'Святослав', 'Кассандра', 'Бьорн', 'Освальд', 'Забава',
  'Тибальт', 'Розалинда', 'Эгберт', 'Мелисента'];

// есть ли у двух существ общая фракция (Наёмники не в счёт)
const kin = (a, b) => tribesOf(CARD[a.id]).some((t) => t !== 'ne' && isTribe(b, t));
const fxOf = (m) => CARD[m.id].fx;
// сколько существ призывает карта (вместе с теми, кто поднимает с Кладбища, — RAISERS в 06b): от этого растут упыри, банши, личи
const SUMS = { jp_kappa: 2, jp_kitsune: 2, nv_ship: 2, rp_shewolf: 2, va_coffin: 1, rb_brothers: 1 };
const isSummoner = (m) => !!(SUMS[m.id] || RAISERS[m.id]) || (m.dr || []).length > 0;
// «уничтожает существо слева» в начале боя
const KILL_LEFT = ['az_xolotl', 'az_tezcat'];
// Клич «приносит в жертву существо слева»
const SAC_LEFT = ['az_novice', 'az_priest', 'dd_hex'];

// главная фракция стола и руки (без нейтральных и призванных)
function botFocus(P) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { if (m.sp || CARD[m.id].token) continue; for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') cnt[t] = (cnt[t] || 0) + (m.g ? 2 : 1); }
  let best = null, n = 1;
  for (const t of TRIBE_IDS) if ((cnt[t] || 0) > n) { best = t; n = cnt[t]; }
  return best;
}

// что идёт в Котёл с этим существом: столько стоит его место в зелье (половина чисел и свойства — тому, кто выпьет)
function potWorth(P, m) {
  if (!potOn(P) && !isTribe(m, 'az')) return 0;
  const c = CARD[m.id], g = m.g ? 2 : 1, need = potNeed(P), last = (P.pot || []).length + potSlots(m) >= need;
  const gifts = tribesOf(c).filter((f) => BREW[f]).length * 1.6 + 5 * potKws(m).length;
  if (!P.board.some((x) => x !== m && isTribe(x, 'az'))) return 0; // пьёт только Ковен
  return ((c.atk + c.hp) * g * 0.45 + gifts + 0.7 * moreFrom(null, P.board, 'rp_soulmaw') * (P.brews || 0)) * potSlots(m) * (1 + 0.7 * moreFrom(null, P.board, 'az_mictlan') + 0.8 * perkN(P, 'f_az2')) * (last ? 1 : 0.75)
    + 2 * potSlots(m) / need * P.board.reduce((a, x) => a + (fxOf(x).brew || fxOf(x).drink ? 2.5 : 0), 0);
}
// сколько дают жертвы: «После вашей жертвы» на столе и Тлалок
function sacPayoff(P, skip) {
  let v = 2 * pwN(P, 'tlaloc');
  const az = P.board.filter((x) => isTribe(x, 'az')).length;
  for (const x of P.board) {
    if (x === skip || !fxOf(x).sacr) continue;
    const n = x.g ? 2 : 1;
    v += n * (x.id === 'az_highpriest' ? Math.max(0, az - 1) : x.id === 'az_xipe' ? 3 : x.id === 'dd_bloodwitch' ? 0.8 : 2);
  }
  return v;
}
// сколько даст гибель самого существа m (если его продать или принести в жертву): его «Жертва» и место в Котле
function goneValue(P, m) {
  const others = P.board.filter((x) => x !== m), n = m.g ? 2 : 1;
  let v = potWorth(P, m);
  if (m.id === 'az_jaguar') v += 2 * n * others.filter((x) => isTribe(x, 'az')).length;
  else if (m.id === 'az_ocelot') v += others.some((x) => !x.kw.stealth) ? 8 * n : 0;
  else if (m.id === 'dd_minewitch') v += 3 * n * others.filter((x) => isTribe(x, 'cn')).length;
  return v;
}
// Маги: сколько даёт одно заклинание тем, кто растёт «после заклинания»
const CAST_PAY = { ce_sprite: 2, ce_selkie: 4, ce_kelpie: 2, ce_sidhe: 2, dd_moonmage: 2, dd_spelldrake: 7 };
function castPay(P) {
  let v = 2 * pwN(P, 'dagda');
  for (const x of P.board) v += (x.g ? 2 : 1) * (x.id === 'ce_horned' ? 1.1 * P.board.filter((y) => isTribe(y, 'ce')).length : CAST_PAY[x.id] || 0);
  return v;
}
// сколько заклинаний бот применяет за ход (примерно)
const castRate = (G, P) => Math.min(3, 0.6 + (P.casts || 0) / Math.max(2, G.round) + 0.5 * P.board.filter((x) => SPELL_MAKERS[x.id]).length);
const SPELL_MAKERS = { ce_cauldron: 1, ce_scrollkeeper: 0.5, ce_runes: 0.3, dd_scarlet: 0.5 };

// Оценка карт, у которых в данных нет своей (bv): x — то, что собирает cardCtx. Единица — примерно +1 к атаке или здоровью
const noKw = (x, k) => sum(x.mates, (m) => (m.kw[k] || !kwOk(m, k) ? 0 : 1)); // кому из своих эту механику ещё можно дать
const SHOP = (f) => (x) => (x.shop ? f(x) : 0); // польза только от самой покупки: Клич
const last7 = (x) => Math.min(7, x.left);
const summons = (x) => sum(x.mates, (m) => (SUMS[m.id] || 0) * (m.g ? 2 : 1)) + RAISER(x);
const eatAvg = (x) => { const l = x.P.shop.filter((m) => !m.sp && m !== x.m); return Math.min(5 + 2 * x.P.tier, l.length ? sum(l, (m) => m.atk + m.hp) / l.length : 0) * (perkN(x.P, 'f_pe2') ? 1 : 0.5); };
const fansOf = (x, key) => sum(x.mates, (m) => (fxOf(m)[key] ? (m.g ? 2 : 1) : 0));
const breathV = (x) => (isTribe(x.m, 'pe') ? BREATH_N * breathOf(x.P.tier) * 0.5 : 0); // сытый дракон дышит каждый бой
const BV = {
  // Северяне
  nv_raven: SHOP((x) => (noKw(x, 'last') > 0 ? 2 + 0.25 * x.P.tier : x.tr('no') ? 2 : 0)),
  nv_dog: (x) => 0.8 * x.k * Math.min(4, x.kw('last') + 0.3) * Math.min(1, x.left / 5),
  nv_archer: (x) => 0.9 * x.k * Math.min(5, x.kw('last') + 0.3),
  nv_mourner: (x) => 1.3 * x.k * Math.min(5, x.kw('last') + 0.3),
  nv_jarl: SHOP((x) => 2.5 * Math.min(2, noKw(x, 'last'))),
  nv_smith: (x) => 1.1 * x.k * Math.min(5, x.kw('last') + 0.4) * Math.min(1.4, x.left / 5),
  nv_bear: (x) => 0.7 * x.m.atk,
  nv_oath: (x) => 2.8 * x.k * Math.min(5, x.kw('last') + 0.4),
  nv_giant: (x) => 1.3 * x.m.atk,
  nv_queen: (x) => 1.8 * x.k * x.tr('no'),
  no_fallenchief: () => 4, no_last: () => 3,
  // Нежить
  jp_tanuki: (x) => 0.7 * x.k * Math.min(6, summons(x)), jp_kamaitachi: (x) => 0.7 * x.k * Math.min(6, summons(x)),
  jp_raiju: (x) => 1.8 * x.k * Math.min(5, summons(x)),
  jp_kirin: (x) => 1.1 * x.k * Math.min(4, summons(x)) * (1 + x.mates.length) * 0.6,
  jp_cryptlord: (x) => 2 * Math.min(4, summons(x)),
  // Ковен
  az_eagle: (x) => 0.7 * x.k * last7(x), az_highpriest: (x) => 0.25 * x.k * last7(x) * Math.min(4, x.tr('az')), az_xipe: (x) => 0.9 * x.k * last7(x),
  dd_wolfwitch: (x) => 0.7 * x.k * last7(x) * (x.tr('az') ? 1 : 0.4), dd_bloodwitch: (x) => (x.miss > 2 ? 0.4 * last7(x) : 0.5),
  az_novice: SHOP((x) => 1 + 0.4 * sacPayoff(x.P)), az_priest: SHOP((x) => 2 + 0.4 * sacPayoff(x.P)), dd_hex: SHOP((x) => 4 + castPay(x.P) + 0.4 * sacPayoff(x.P)),
  az_jaguar: (x) => x.tr('az') * 0.8, az_ocelot: () => 2, dd_minewitch: (x) => 0.8 * x.tr('cn'),
  az_quetzal: () => 1.5, az_obsidian: () => 2.5,
  az_xolotl: () => 1, az_tezcat: (x) => 3 * x.k * x.mates.length - 6, rp_soulmaw: (x) => (x.tr('az') ? 0.5 * x.k * last7(x) * (1.5 + 0.7 * (x.P.brews || 0)) : 0),
  // Маги
  ce_sprite: (x) => 0.7 * x.k * last7(x) * x.casts, ce_selkie: (x) => (x.tr('ce') ? 1.2 : 0.1) * x.k * last7(x) * x.casts, ce_kelpie: (x) => 0.7 * x.k * last7(x) * x.casts,
  ce_sidhe: (x) => 0.8 * x.k * last7(x) * x.casts, dd_moonmage: (x) => 0.8 * x.k * last7(x) * x.casts, ce_horned: (x) => 0.45 * x.k * last7(x) * x.casts * (1 + x.tr('ce')),
  dd_spelldrake: (x) => 0.35 * x.k * last7(x) * x.casts * eatAvg(x) * 0.6 + breathV(x),
  ce_bard: (x) => 0.7 * last7(x), ce_archdruid: (x) => (0.5 * last7(x)) * (2 + castPay(x.P) * 0.3) * x.k, rp_mirror: (x) => 1.3 * last7(x) * x.casts,
  rp_wizcat: () => 2.5, ce_shoemaker: (x) => 1 + 0.3 * castPay(x.P), rp_book: SHOP((x) => 3 + 0.5 * castPay(x.P)),
  ce_hillgiant: SHOP((x) => x.k * (x.P.casts || 0)), ce_cauldron: (x) => (1.6 + 0.6 * castPay(x.P)) * Math.min(5, x.left) * x.k * 0.7,
  ce_firemage: (x) => 0.7 * x.k * Math.min(30, x.P.casts || 0),
  // Гномы
  dw_carver: SHOP((x) => (noKw(x, 'stone') ? 3 : x.tr('cn') ? 2 : 0)), rp_mason: SHOP((x) => (noKw(x, 'stone') ? 2 : x.tr('cn') ? 1.5 : 0)), dw_runemaster: SHOP((x) => 3.5 * Math.min(2, x.tr('cn'))),
  dw_runeguard: (x) => 1.8 * x.k * x.kw('stone'), dw_engraver: SHOP((x) => (x.tr('cn') ? 7 * x.k + (noKw(x, 'stone') ? 3 : 0) : 0)),
  dw_brewer: (x) => (x.kw('stone') ? 1.3 * x.k * last7(x) * 0.8 : 0), dw_forge: (x) => 4 * x.k * Math.min(2, x.kw('stone')) * Math.min(5, x.left) * 0.45,
  dw_hardened: (x) => 1.6 * x.k * last7(x) * 0.5, dw_deep: (x) => 3.4 * x.k * last7(x) * 0.5, dw_ancestor: (x) => 2.2 * x.k * x.tr('cn'),
  dw_warden: (x) => (x.P.hp <= 15 ? 6 : 3),
  // Гильдия
  mg_helper: SHOP(() => 3.5), mg_armorer: SHOP(() => 3.5), mg_bladesmith: SHOP((x) => 8 * x.k), dd_dwarfsmith: SHOP(() => 4), dd_fence: SHOP(() => 3.5), rp_tinker: () => 2.5,
  mg_smith: (x) => 2 * x.k * last7(x) * 0.7, mg_client: (x) => 3.6 * x.k * last7(x) * 0.5, mg_hall: (x) => 3.5 * x.k * last7(x) * 0.4,
  mg_tailor: (x) => 2.5 * x.k * last7(x) * 0.4 * x.forge, mg_fighter: (x) => 3 * x.k * last7(x) * 0.3 * x.forge, mg_dealer: (x) => 1.6 * last7(x) * 0.6 * x.forge,
  mg_great: (x) => 8 * x.k * Math.min(5, x.left) * 0.4 * x.forge,
  mg_appraiser: (x) => 1.5 * Math.max(1, x.P.board.filter(eqN).length) * x.k * last7(x) * 0.6, mg_quarter: (x) => 1.7 * x.k * x.items, mg_champion: (x) => 1.1 * x.k * (x.items + 1),
  rp_polish: (x) => (x.items ? 4 : 0.5), rp_copyist: SHOP((x) => 4 * Math.min(3, x.topEq)), mg_treasurer: (x) => (x.left > 3 ? 4 : 1),
  // Драконы: сытость — это и дыхание в бою
  pe_light: (x) => 1.2 * x.k * Math.min(3, x.eat) * last7(x) * 0.4, pe_peri: (x) => 1.8 * x.k * Math.min(3, x.eat) * last7(x) * 0.4,
  pe_chick: (x) => 4.5 * x.k * Math.min(3, x.eat) * last7(x) * 0.4, rp_hoard: (x) => 1.6 * Math.min(2, x.eat) * last7(x) * 0.5, pe_whitediv: (x) => 2.4 * Math.min(4, x.eat + 0.3) * Math.min(4, x.left) * 0.5,
  rp_spark: (x) => (x.tr('pe') ? 0.8 * eatAvg(x) : 0), pe_glutton: SHOP((x) => 1.5 * eatAvg(x) + breathV(x)), pe_knight: SHOP((x) => 1.5 * eatAvg(x) + breathV(x)), pe_mountain: SHOP((x) => 3 * eatAvg(x) + breathV(x)),
  dd_bonewyrm: SHOP((x) => eatAvg(x) + breathV(x)), pe_cupbearer: SHOP((x) => Math.min(2, x.tr('pe')) * (eatAvg(x) + 2)),
  pe_ghoul: (x) => (0.35 * last7(x) * eatAvg(x) + 1.3 * breathV(x)) * x.k, pe_serpent: (x) => (0.35 * last7(x) * eatAvg(x) + 1.3 * breathV(x)) * x.k, dd_stonedrake: (x) => (0.35 * last7(x) * eatAvg(x) + 1.3 * breathV(x)) * x.k,
  pe_simurgh: (x) => Math.min(2, x.tr('pe')) * (0.35 * last7(x) * eatAvg(x) + 4) * x.k,
  pe_carpet: SHOP(() => 1.6), rp_picky: (x) => 0.8 * x.k * last7(x), pe_hoarder: (x) => (x.left > 3 ? 3.5 : 1),
  // Оборотни
  rp_shewolf: (x) => 8 * x.k, iw_nightmare: () => 5, iw_eternal: () => 9,
  // Разбойники
  rb_purse: (x) => 1.6 * x.k, rb_robber: (x) => 1.6 * x.k, rb_dog: (x) => 2.4 * x.k * x.amb, rb_archer: (x) => 3 * x.k, rb_singer: (x) => 1.5 * x.k * last7(x) * x.amb * 0.5,
  rb_brothers: (x) => 4 * x.k, rb_avenger: (x) => 2 + x.P.tier, rb_trapper: SHOP((x) => (x.P.hand.some((m) => !m.sp && isTribe(m, 'rb')) ? 7 : 1)), rb_chiefess: (x) => 2.6 * x.k * last7(x) * 0.5 + 1,
  rb_ataman: (x) => (x.amb >= 1.5 ? 6 : 2) * x.k, rb_cutthroat: () => 5, rb_king: (x) => 4 * x.k * x.amb * Math.min(1.4, x.left / 4), rb_keeper: (x) => 6 * x.k * x.amb * Math.min(5, x.left) * 0.35,
  rb_storm: (x) => 5 * x.amb, rb_shadow: (x) => 4 * x.amb,
  // Вампиры
  va_coffin: (x) => 10 * x.k, dd_wraith: () => 2, va_ancient: () => 5,
  // Наёмники
  ne_merchant: SHOP((x) => 1.6 * x.k), rp_builder: (x) => 1.5 * x.k * Math.max(0, 6 - x.P.tier), ne_seeker: (x) => 0.7 * last7(x),
  rp_envoy: SHOP((x) => 2 * x.k * Object.keys(tribeCount(x.P)).length), ne_carto: SHOP((x) => 4.5 + x.P.tier), ne_djinn: SHOP((x) => 5 + x.P.tier), ne_alch: SHOP((x) => (x.mates.length > 1 ? 5 : 1)),
  ne_trumpet: (x) => 3.2 * x.k * fansOf(x, 'soc'), ne_veteran: (x) => 1.1 * x.k * last7(x), ne_chron: (x) => 0.55 * x.k * last7(x) * Math.min(5, 1 + sum(x.mates, (m) => (['afterAtt', 'soc', 'friendDie', 'hurt', 'kill', 'fkill', 'sum'].some((k) => fxOf(m)[k]) ? 1 : 0.2))),
  ne_dawn: (x) => 3 * x.k * fansOf(x, 'sot'), ne_dusk: (x) => 3.4 * x.k * fansOf(x, 'eot'), gr_bard: (x) => 1.3 * x.k * Math.min(6, 1 + 0.4 * x.left), no_norns: (x) => 3.4 * x.k * x.mates.filter(hasDr).length,
  rp_arena: (x) => { const seen = {}; for (const m of x.mates) for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') { if (seen[t]) return 0; seen[t] = 1; } return 5 * x.mates.length; },
  ne_manticore: (x) => 6 * Math.min(2, x.mates.length + 1), ne_dragon: (x) => 7 * x.k, ne_briar: (x) => 3 + 2 * x.kw('taunt'), ne_kraken: (x) => 6 * x.k,
  rp_mimic: SHOP((x) => (x.mates.length ? 4 + Math.max(...x.mates.map((m) => (CARD[m.id].token ? 0 : 2 * CARD[m.id].tier))) : 0)), ne_jack: (x) => (x.left > 1 ? 6 : 2), ne_double: (x) => 8 + x.P.tier,
};
// вещь куют почти каждый ход? 0,5 — вещи случайны, 1 и больше — есть, кому ковать
const FORGERS = { mg_smith: 0.7, mg_client: 0.7, mg_hall: 0.7, mg_helper: 0.3, mg_armorer: 0.3, mg_bladesmith: 0.5, dd_forgedrake: 0.6 };
const EATERS = { pe_ghoul: 1, pe_serpent: 1, pe_simurgh: 2, dd_stonedrake: 1, dd_spelldrake: 1.5, pe_glutton: 0.3, pe_knight: 0.4, pe_mountain: 0.8, pe_cupbearer: 0.5, dd_bonewyrm: 0.3, rp_spark: 0.3 };
// чего ждать от карты m игроку P: x для bv и BV
function cardCtx(G, P, m, inShop) {
  const mates = P.board.filter((x) => x !== m);
  let cs, it, te, ea, fo, am;
  return {
    G, P, m, mates, k: m.g ? 2 : 1, shop: !!inShop, left: Math.max(1, 15 - G.round), miss: RULES.hp - P.hp,
    tr: (t) => { let n = 0; for (const x of mates) if (isTribe(x, t)) n++; return n; },
    kw: (k) => { let n = 0; for (const x of mates) if (x.kw[k]) n++; return n; },
    get casts() { return cs === undefined ? (cs = castRate(G, P)) : cs; },
    get items() { return it === undefined ? (it = sum(mates, eqN)) : it; },
    get topEq() { return te === undefined ? (te = Math.max(0, ...mates.map(eqN))) : te; },
    get forge() { return fo === undefined ? (fo = Math.min(2, 0.25 + sum(mates, (x) => (FORGERS[x.id] || 0) * (x.g ? 2 : 1)))) : fo; },
    get eat() { return ea === undefined ? (ea = sum(mates, (x) => (EATERS[x.id] || 0) * (x.g ? 2 : 1)) + 0.5 * pwN(P, 'rostam')) : ea; },
    get amb() { return am === undefined ? (am = Math.min(ambCap(P), P.hand.filter((x) => x !== m && isAmb(x)).length + 0.7)) : am; },
  };
}

// Засада: сколько существ выйдет за бой; кто на столе от этого выигрывает
const ambCap = (P) => Math.min(6, AMB_MAX + pwN(P, 'reynar2') + perkN(P, 'f4_rb1') + P.board.reduce((a, x) => a + (CARD[x.id].ambX || 0) * (x.g ? 2 : 1), 0));
const AMB_FANS = { rb_dog: 2, rb_singer: 1.6, rb_king: 4.5, rb_keeper: 5, rb_fence: 0.8, rb_ataman: 1.5, rb_storm: 3, rb_shadow: 2.5 };
const ambFan = (P) => P.board.reduce((a, x) => a + (AMB_FANS[x.id] || 0) * (x.g ? 2 : 1), 0) + 2.5 * perkN(P, 'f4_rb2');
// кого бот оставляет в засаде: стол почти полон — лучших по силе; золотых выставляет ради Раскопок
function ambHold(P) {
  if (P.board.length < (ambFan(P) ? 4 : 5)) return [];
  return P.hand.filter((m) => isAmb(m) && !m.g).sort((a, b) => b.atk + b.hp - a.atk - a.hp || b.u - a.u).slice(0, ambCap(P));
}
// Кровь: по карману ли боту цена здоровьем и сколько она «стоит» в единицах оценки
const bloodOk = (P, n) => P.hp - n >= 8 && P.hp + (P.armor || 0) - n >= 13;
function bloodPrice(P, n) {
  const pay = P.board.reduce((a, x) => a + (fxOf(x).bled ? 3 * (x.g ? 2 : 1) : 0), 0);
  return n * (P.hp >= 24 ? 1.2 : P.hp >= 17 ? 1.8 : 2.8) - pay;
}

// сколько стоит существо для этого игрока (чем больше, тем лучше)
function botValue(G, P, m, inShop) {
  const c = CARD[m.id];
  const kw = m.kw || {};
  let v = m.atk + m.hp;
  if (kw.taunt) v += 1;
  if (kw.shield) v += m.atk * 0.8 + 1;
  if (kw.poison) v += 3 + c.tier * 0.7;
  if (kw.reborn) v += c.atk * 0.6 + 1;
  if (kw.wind) v += m.atk * 0.8;
  if (kw.thorns) v += 1 + P.tier * 0.8;
  if (kw.split) v += (m.atk + m.hp) * 0.35;
  if (kw.stealth) v += m.atk * 0.4 + 1;
  if (kw.regen) v += 1 + P.tier * 0.9;
  if (kw.stone) v += 1.5 + m.hp * 0.55;
  if (kw.last) v += 1 + m.atk * 0.6;
  if (kw.were) v += 1 + (m.atk + m.hp) * 0.45;
  if (kw.leech) v += 1 + m.atk * 0.7 + (kw.wind ? m.atk * 0.4 : 0);
  if (kw.amb && inShop) v += 1.5 + 0.8 * Math.min(6, ambFan(P));
  if (m.sc && !inShop) v += 2.5 * m.sc.length;
  if (m.eq && !inShop) v += 1.5 * m.eq.length; // продадим — вещи пропадут
  if (m.rel && m.rel.length && !inShop) v += 4 * m.rel.length;
  if (c.text) v += c.tier * 1.5;
  if (m.g) v += 4;
  v += (m.dr || []).length * 2;
  if (c.token) v -= 1;
  // своя фракция на столе — плюс; сильный ещё и предпочитает главную фракцию стола
  // (без штрафа за чужие: жёсткая «верность одной фракции» проигрывала среднему боту — 14.12.2026)
  const pf = botProf(P);
  const friends = P.board.filter((x) => x !== m && kin(m, x)).length;
  const focus = botFocus(P), mine = !!focus && cardIs(c, focus);
  v += friends * (pf.st === 'tribe' ? 1.5 : pf.sk >= 0.6 ? 1.0 : 0.8);
  if (pf.sk >= 0.6 && G.round >= 4 && mine) v += 2;
  if (pf.st === 'tribe' && G.round >= 3 && mine) v += 2.5;
  // любимая фракция (рейтинговые боты): берёт её с первого хода, если она есть в партии
  if (pf.st === 'tribe' && P.botFav && cardIs(c, P.botFav) && G.round < 3) v += 2.5;
  if (pf.st === 'tempo') v += (m.atk + m.hp) * 0.12;
  // к середине партии мелкие существа без роста — на замену
  if (G.round >= 7 && c.tier <= P.tier - 3 && m.atk + m.hp < 4 * P.tier) v -= 2;
  // что даёт сама карта на этом столе: своя оценка в данных (bv) или таблица BV
  const f = c.bv || BV[m.id];
  if (f) v += f(cardCtx(G, P, m, inShop));
  if (isSummoner(m)) v += 0.7 * Math.min(3, P.board.filter((x) => x !== m && (fxOf(x).sum || fxOf(x).sumR || fxOf(x).raised)).length);
  if (inShop && c.blood) v += 6 - bloodPrice(P, c.blood);
  // Слияние: не занимает места на столе
  if (c.merge && P.board.length >= 5) v += 2;
  if (inShop && !m.g) {
    const own = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length;
    v += own >= 2 ? (pf.st === 'triple' ? 13 : 10) : own === 1 ? (pf.st === 'triple' ? 3.5 : 2) : 0;
  }
  return v;
}

// вещь — на кого надеть: свойство — тому, у кого его нет и кому оно больше даст; Бойцу и любителям вещей — в первую очередь
function itemScore(P, id, x) {
  const it = ITEM[id], great = moreFrom(null, P.board, 'mg_great');
  let s = x.atk + x.hp;
  if (it.kw && x.kw[it.kw]) s -= 12;
  if (!eqN(x) && P.board.some((y) => y.id === 'mg_appraiser')) s += 10; // Оценщик: пусть вещи будут у всех
  // пара к обычной такой же — отличная вещь; недостающая часть комплекта
  if ((x.eq || []).some((e) => e.id === id && !e.lv)) s += 14;
  else if (isTribe(x, 'me') && SETS.some((S) => S.items.includes(id) && !(x.eq || []).some((e) => e.id === id) && S.items.every((q) => q === id || (x.eq || []).some((e) => e.id === q)))) s += 16;
  if (x.id === 'mg_fighter') s += 8;
  if (isTribe(x, 'va') && P.board.some((y) => y.id === 'dd_silver')) s += 8;
  // Перстень — тому, на ком больше вещей и кто погибнет раньше; Молот — тому, кто сильнее бьёт; Кошель — тому, кого не продадут
  if (id === 'it_ring') s = 8 * eqN(x) + (x.kw.taunt ? 6 : 0) + x.atk * 0.2 - ((x.eq || []).some((e) => e.id === id) ? 20 : 0);
  if (id === 'it_hammer') s += x.atk * 0.8 + (x.kw.wind ? 4 : 0);
  if (CARD[x.id].token) s -= 4;
  if (great) { const j = P.board.indexOf(x); s += 8 * great * ((j > 0 ? 1 : 0) + (j < P.board.length - 1 ? 1 : 0)); } // Великий мастер: копии — обоим соседям
  if (it.kw === 'taunt' || id === 'it_mail' || it.kw === 'thorns') s += x.hp * 0.6 + (x.kw.taunt ? 3 : 0);
  if (it.kw === 'wind' || it.kw === 'shield' || it.kw === 'stealth' || id === 'it_sword') s += x.atk * 0.8 + (x.kw.wind ? 3 : 0) + (x.kw.last || x.kw.were || x.kw.leech ? 3 : 0);
  if (it.kw === 'poison') s += x.hp * 0.5 - x.atk * 0.3 + (x.kw.wind ? 4 : 0);
  if (x.kw.stone && (id === 'it_mail' || it.kw === 'taunt')) s += 3;
  return s;
}
function itemTarget(G, P, id) {
  if (!ITEM[id] || !P.board.length) return null;
  return P.board.reduce((b, x) => (itemScore(P, id, x) > itemScore(P, id, b) ? x : b));
}

// модуль: ценность Дара для бота (в тех же единицах, что существа) и выбор Подвига или Дара
function perkValue(G, P, id) {
  const left = Math.max(1, 16 - G.round); // сколько ходов ещё впереди (примерно)
  const n = P.board.length;
  switch (id) {
    case 'p_gold': return 0.9 * left;
    case 'g_gold': return 1.8 * left;
    case 'p_roll': return 0.5 * left;
    case 'g_roll': return 1.4 * left;
    case 'p_shield': return 4 + P.tier;
    case 'g_shield': return 8 + 2 * P.tier;
    case 'p_bless': return 0.85 * left * (P.tier + 1);
    case 'p_sell': return 0.3 * left;
    case 'p_up': return P.tier >= maxTier(G, P) ? 0 : 2.4 * (maxTier(G, P) - P.tier);
    case 'p_armor': return 3;
    case 'g_armor': return 5;
    case 'p_find': return 4 + P.tier * 1.5;
    case 'p_tribe': return 4 + P.tier * 1.5;
    case 'g_golden': return 10 + P.tier * 3;
    case 'g_tier': return P.tier >= 6 ? 6 : 9;
    case 'g_t7': return 9;
    case 'p_war': return 1.3 * left;
    case 'g_war': return 1.1 * Math.max(4, n) * Math.min(left, 6);
    case 'p_twin': return P.board.length ? 3 + 1.2 * CARD[P.board[0].id].tier : 6;
    case 'p_spfree': return 0.8 * left;
    case 'p_first': return 3 + 0.7 * P.tier;
    case 'p_res': return 1.5 + 0.2 * left;
    case 'p_wall': return P.hp > 24 ? 3 : 5;
    case 'p_save': return 0.35 * left;
    case 'p_mix': return 1.5 * left * Math.min(3, Object.keys(tribeCount(P)).length || 1);
    case 'g_board': return 6 + 1.1 * left;
    case 'g_two': return 1.9 * left;
    case 'g_copy': { const m = strongest(P.board); return 8 + (m ? 0.4 * (m.atk + m.hp) : 6); }
    case 'g_touch': { const m = strongest(P.board.filter((x) => !x.g)); return 6 + (m ? 0.9 * (CARD[m.id].atk + CARD[m.id].hp) : 6); }
    case 'g_relic': return 13;
    case 'g_disc': return 1.8 * left;
    case 'g_door': return 1.2 * left;
    case 'g_will': return 0.9 * left;
    case 'g_trip': return 1.4 * left;
    case 'g_soc': return 2 + 3 * P.board.filter((x) => fxOf(x).soc).length + 0.2 * left;
    case 'g_mem': return 3 + 0.9 * left;
    case 'g_eot': return 1.4 * Math.max(4, n) * Math.min(left, 6);
    case 'g_cry': return 2 + 1.5 * P.board.concat(P.hand).filter((x) => CARD[x.id].fx.play).length + 0.4 * left;
    case 'g_dr': return 2 + 2 * P.board.filter(hasDr).length;
  }
  // Дары фракций: чем больше существ фракции, тем дороже
  const pk = PERK[id];
  if (pk && pk.tr) {
    const mine = P.board.concat(P.hand).filter((x) => !x.sp && isTribe(x, pk.tr));
    const k = mine.length, w = 0.4 + 0.15 * k;
    const cnt = (f) => mine.filter(f).length;
    switch (id) {
      case 'f_no1': return 3 + 1.0 * P.tier * Math.min(5, P.board.filter((x) => x.kw.last).length);
      case 'f_no2': return 4 + 3 * P.board.filter((x) => x.kw.last).length;
      case 'f_jp1': return 1.5 * left * w;
      case 'f_jp2': return 4 + 1.4 * left * w;
      case 'f_az1': return 1.0 * left * w;
      case 'f_az2': return 3 + 1.6 * left * w;
      case 'f_ce1': return 1.5 * left;
      case 'f_ce2': return 9 + 1.8 * left * w;
      case 'f_pe1': return 1.2 * left * w;
      case 'f_pe2': return 3 + 2 * k;
      case 'f2_in1': return 1.3 * left * w;
      case 'f2_in2': return 3 + 2.4 * P.board.filter((x) => x.kw.were).length;
      case 'f2_me1': return 1.1 * left;
      case 'f2_me2': return 2 + 1.6 * left * w;
      case 'f2_cn1': return 1.6 * left * w;
      case 'f2_cn2': return 3 + 2.5 * P.board.filter((x) => x.kw.stone).length;
      case 'f4_rb1': return 3 + 2 * Math.max(0, P.hand.filter(isAmb).length - 1) + 0.25 * left;
      case 'f4_rb2': return 3 + 4 * Math.min(ambCap(P), P.hand.filter(isAmb).length) + 0.3 * left;
      case 'f4_va1': return P.hp < 27 ? 0.9 * left : 2;
      case 'f4_va2': return 3 + 3 * P.board.filter((x) => x.kw.leech).length;
    }
  }
  return 2;
}
// как легко боту выполнить задачу (0 — никак, 1 — легко)
function questEase(G, P, q) {
  switch (q.id) {
    case 'q_buy': case 'q_play': return 0.9;
    case 'q_roll': return botProf(P).sk >= 0.6 ? 0.7 : 0.5;
    case 'q_sell': return 0.5;
    case 'q_win': return 0.6;
    case 'q_up': return P.tier <= 3 ? 0.8 : 0.4;
    case 'q_gold': return 0.4;
    case 'q_tribe': return botFocus(P) ? 0.8 : 0.5;
    case 'q_spell': return 0.9;
    case 'q_full': return 0.8;
    case 'q_lose': return botProf(P).sk >= 0.6 ? 0.35 : 0.5;
    case 'q_kill': return 0.7;
    case 'q_t5': return P.tier >= 3 ? 0.75 : 0.6;
    case 'q_big': return 0.6;
    case 'q_flaw': return 0.5;
    case 'q_gold3': return 0.25;
    case 'q_streak': return botProf(P).sk >= 0.6 ? 0.4 : 0.25;
    case 'q_tribe7': return botFocus(P) ? 0.35 : 0.15;
    case 'q_t6': return 0.45;
    case 'q_power': return 0.4;
    case 'q_zero': return 0.75;
    case 'q_sell4': return 0.6;
    case 'q_mix': return botFocus(P) ? 0.4 : 0.7;
    case 'q_hold': return 0.4;
    case 'q_cryT': return 0.5;
    case 'q_kws': return 0.6;
    case 'q_dmg': return 0.6;
    case 'q_proud': return 0.6;
    case 'q_titan': return 0.4;
    case 'q_foes': return 0.45;
    case 'q_amb': return P.hand.concat(P.board).some(isAmb) ? 0.7 : 0.3;
  }
  if (q.tr) return botFocus(P) === q.tr ? 0.8 : 0.55;
  return 0.5;
}
// реликвии: сколько даёт реликвия x этому существу m
function relicValue(G, P, id, lv, m) {
  if (!m) return 0;
  const left = Math.max(1, 16 - G.round), k = RELIC[id].kw;
  if (!relicFits(id, m) || (k && m.kw[k] && id !== 'r_tower' && !RELIC[id].own)) return 0;
  return relicValue0(G, P, id, lv, m, left) + relicBonus(id, lv) * 1.2;
}
function relicValue0(G, P, id, lv, m, left) {
  switch (id) {
    case 'r_sword': return 4 * lv * (m.kw.wind ? 1.6 : 1) * (m.kw.poison ? 0.3 : 1) + 1.2 * lv;
    case 'r_shield': return 5 * lv * 0.6;
    case 'r_cloak': return m.atk * 0.5 + 2;
    case 'r_crown': return 2 + 1.6 * P.tier + (m.kw.taunt ? 3 : 0);
    case 'r_dagger': return 7 + P.tier + (m.kw.wind ? 4 : 0) + (m.kw.shield ? 3 : 0);
    case 'r_wings': return m.atk * 0.9 + (m.kw.poison ? 6 : 0);
    case 'r_aegis': return m.atk * 0.8 + 3;
    case 'r_water': return 2 + 1.8 * P.tier + (m.kw.taunt ? 2 : 0);
    case 'r_feather': return (CARD[m.id].atk + CARD[m.id].hp) * 0.5 + 3 + (hasDr(m) ? 3 : 0);
    case 'r_mirror': return (m.atk + m.hp) * 0.25;
    case 'r_bones': return 6;
    case 'r_horn': return 0.9 * lv * left;
    case 'r_banner': return 0.8 * lv * left * (m.atk > 1.2 * P.tier ? 1.2 : 0.8);
    case 'r_ring': return 1.8 * lv * left;
    case 'r_book': return 2 + 0.5 * lv * left * (['afterAtt', 'soc', 'friendDie', 'hurt', 'kill', 'fkill'].some((k) => fxOf(m)[k]) || relLv(m, 'r_fang') ? 2 : 0.6);
    case 'r_boots': return 2 + 0.6 * m.atk;
    case 'r_shoe': return 0.5 * lv * left * (m.hp > 3 * P.tier ? 1.3 : 0.8);
    case 'r_quill': return 1.1 * lv * left;
    case 'r_chain': return 1.5 + 2.4 * kwList(m).filter((k) => !KW_BODY.includes(k)).length;
    case 'r_fang': return 2.5 * lv * (m.kw.wind ? 1.6 : 1);
    case 'r_thief': return 3.5 + 1.6 * lv;
    case 'r_loot': return 0.9 * lv * left;
    case 'r_totem': return 0.5 * lv * left * Math.min(4, 1 + P.board.filter((x) => x !== m && kin(m, x)).length);
    case 'r_axe': return 2 + m.atk * (m.kw.last ? 0.3 : 0.9);
    case 'r_skull': return 1.6 * lv * left;
    case 'r_lantern': return 0.5 * lv * left;
    case 'r_tower': return 1.8 * lv + (m.kw.taunt ? 0 : 2 + (m.hp > m.atk ? 1 : 0));
    case 'r_crownw': return 1.7 * lv * Math.max(3, P.board.length - 1);
    case 'r_bell': return 3 + P.tier + 1.5 * lv;
    case 'r_ladle': return potOn(P) ? 2.4 * lv * left : 0;
    case 'r_mark': return 1 + 0.45 * left;
    case 'r_heart': return 3 + (m.kw.stone ? 0.35 : 0.9) * m.hp + (m.kw.taunt ? 3 : 0);
    case 'r_anvil': return isTribe(m, 'me') || P.board.some((x) => isTribe(x, 'me')) ? 1.2 * lv * left : lv;
    case 'r_scale': return (0.35 * P.tier + 0.8) * left + (isTribe(m, 'pe') ? 4 : 0);
    case 'r_fur': return 3 + (m.kw.were ? 0.5 : 1.2) * m.atk;
    case 'r_hook': return 3.5 * lv;
    case 'r_chalice': return 3 + (m.kw.leech ? 0.6 : 1.1) * m.atk;
  }
  return 2;
}
function relicBest(G, P, x) {
  let best = null, bv = -1;
  for (const m of P.board) { if (!relicFits(x.id, m)) continue; const v = relicValue(G, P, x.id, x.lv, m) + (CARD[m.id].token ? -3 : 0) + (m.g ? 1 : 0) + (m.atk + m.hp) * 0.02; if (v > bv) { bv = v; best = m; } }
  return { m: best, v: bv };
}
// рост героя: примерная ценность улучшения
function growValue(G, P, id) {
  const pw = powerOf(P.hero, P.pw);
  return id === 'gift' ? 9 : id === 'twice' ? (pw.cost === 0 ? 9 : pw.cost === 1 ? 7 : 5) : id === 'cheap' ? 6 : id === 'up' ? 8 : 8;
}
function botChoose(G, P) {
  const c = P.choice, lvl = botProf(P).sk < 0.3 ? 1 : 2, r = gameRng(G);
  // инструмент баланса (tools/balance.js --rand): случайный выбор — чтобы мерить сами Дары, Подвиги и Реликвии, а не выбор бота
  if (typeof __bal !== 'undefined' && __bal.rnd) {
    const ok = c.opts.map((o, i) => i).filter((i) => (c.k === 'guest' ? !dealWhy(G, P, c.id, i) : c.k !== 'boon' || c.opts[i].cost <= P.gold));
    act(G, P.pid, { t: 'choose', i: ok.length ? r.pick(ok) : -1 });
    return;
  }
  // рост героя: слабый — наугад; гость: предложение, которое стоит больше своей цены
  if (c.k === 'grow') {
    let best = 0, bv = -1;
    c.opts.forEach((o, i) => { const v = growValue(G, P, o.id) + r.next() * (lvl === 1 ? 20 : 2); if (v > bv) { bv = v; best = i; } });
    act(G, P.pid, { t: 'choose', i: best });
    return;
  }
  if (c.k === 'guest') {
    let best = -1, bv = 0.2;
    c.opts.forEach((o, i) => { if (dealWhy(G, P, c.id, i)) return; const v = GUEST[c.id].deals[i].bot(G, P) - o.cost + (lvl === 1 ? r.next() * 4 - 2 : 0); if (v > bv) { bv = v; best = i; } });
    act(G, P.pid, { t: 'choose', i: best });
    return;
  }
  if (c.k === 'relic') {
    let best = 0, bv = -1;
    c.opts.forEach((id, i) => { const v = relicBest(G, P, { id, lv: c.lv }).v + (lvl === 1 ? r.next() * 8 : 0); if (v > bv) { bv = v; best = i; } });
    act(G, P.pid, { t: 'choose', i: best });
    return;
  }
  if (c.k === 'quest') {
    let best = 0, bv = -1;
    c.opts.forEach((o, i) => { const v = questEase(G, P, QUEST[o.id]) * (perkValue(G, P, o.r) + (o.g || 0) * 2.6) + (lvl === 1 ? r.next() * 10 : 0); if (v > bv) { bv = v; best = i; } });
    act(G, P.pid, { t: 'choose', i: best });
    return;
  }
  let best = -1, bv = 0;
  c.opts.forEach((o, i) => {
    if (o.cost > P.gold) return;
    const v = perkValue(G, P, o.id) - o.cost * 2.6 + (lvl === 1 ? r.next() * 6 - 3 : 0);
    if (v > bv) { bv = v; best = i; }
  });
  act(G, P.pid, { t: 'choose', i: best });
}

// сколько стоит заклинание таверны сейчас (в тех же единицах)
function spellValue(G, P, sp) {
  const k = P.board.some((x) => x.id === 'ce_archdruid') ? 2 : 1;
  return k * spellValue0(G, P, sp) + castPay(P);
}
// заклинания фракций: в тех же единицах (+1/+1 одному существу ≈ 2)
const cntB = (P, f) => P.board.filter(f).length;
function spellValue0(G, P, sp) {
  const n = P.board.length, t = spellTarget(G, P, sp);
  const shopAvg = () => { const l = P.shop.filter((x) => !x.sp); return l.length ? sum(l, (x) => x.atk + x.hp) / l.length : 0; };
  const fans = (k) => sum(P.board, (x) => (fxOf(x)[k] ? (x.g ? 2 : 1) : 0));
  if (sp.item) return n ? 2 + (sp.id === 'it_purse' ? Math.min(10, 0.6 * Math.max(0, 14 - G.round)) : sp.id === 'it_ring' ? 3 : sp.id === 'it_hammer' ? 2 : 0) + itemAH(sp.id, P.tier)[0] + itemAH(sp.id, P.tier)[1] * 0.6 + Math.max(...P.board.map((x) => itemScore(P, sp.id, x) - x.atk - x.hp)) * 0.6 : 3;
  if (sp.scroll) return t ? 3 + P.tier * 0.5 + sp.tier * 0.8 + 1.5 * fans('read') : 0;
  switch (sp.id) {
    case 'sp_coin': return G.round <= 12 ? 5 : 2;
    case 'sp_wind': return 4;
    case 'sp_plan': return P.tier < (P.tmax || 6) && G.round >= 2 ? 6 : 0;
    case 'sp_bless': return n ? 5 : 0;
    case 'sp_omen': return 8 + P.tier * 1.5;
    case 'sp_amulet': return n ? 4 + Math.max(...P.board.map((m) => m.atk)) * 0.6 : 0;
    case 'sp_feast': return n * 2;
    case 'sp_relic': return 16 + P.tier * 3;
    case 'sp_venom': return n ? 8 + P.tier : 0;
    case 'sp_horn': return n * 4;
    case 'sp_rune': return t ? 2 + (t.kw.last ? 0 : 1 + 0.5 * t.atk) : 0;
    case 'sp_valhalla': return 4 * cntB(P, (x) => x.kw.last);
    case 'sp_cranes': return t && (P.grave || []).length ? 4 + P.tier + 2 * fans('sum') : 0;
    case 'sp_parade': return 2 * Math.floor((P.grave || []).length / 3) * cntB(P, (x) => isTribe(x, 'jp'));
    case 'sp_knife': return t ? potWorth(P, t) * 1.1 : 0;
    case 'sp_wake': return 0.5 * sum(P.board, (x) => (x.kw.last ? x.atk : 0));
    case 'sp_exhume': return (P.grave || []).length ? 8 + 1.6 * Math.max(...P.grave.map((id) => CARD[id].tier)) + (P.board.concat(P.hand).some((x) => !x.sp && !x.g && P.grave.includes(x.id)) ? 3 : 0) : 0;
    case 'sp_double': return (P.pot || []).length + 1 >= potNeed(P) ? 5 + 2 * P.tier : 2 + P.tier;
    case 'sp_library': return (3 + P.tier * 0.8 + 1.5 * fans('read')) * cntB(P, (x) => isTribe(x, 'ce') && !(x.sc || []).length);
    case 'sp_collapse': return 0.45 * sum(P.board, (x) => (x.kw.stone && isTribe(x, 'cn') ? x.hp * 0.5 : 0));
    case 'sp_melt': return t ? meltGain(P, t) : 0;
    case 'sp_stoke': return 1.5 * breathOf(P.tier) * cntB(P, (x) => isTribe(x, 'pe') && !x.fed) + 2 * fans('breathed');
    case 'sp_scent': return P.moon ? 0 : 0.5 * sum(P.board, (x) => (x.kw.were && isTribe(x, 'in') ? x.atk : 0));
    case 'sp_retreat': return t ? retreatGain(G, P, t) : 0;
    case 'sp_thirst': return Math.min(RULES.hp - P.hp, 2.5 * cntB(P, (x) => x.kw.leech && isTribe(x, 'va'))) * (P.hp < 12 ? 1.2 : 0.6);
    case 'sp_altar': return t ? P.board.filter((x) => x !== t).reduce((a, x) => a + (isTribe(x, 'az') ? 4 : 2), 0) + goneValue(P, t) + sacPayoff(P, t) - botValue(G, P, t) * 0.8 : 0;
    case 'sp_mistletoe': return 6 + 2 * fans('read');
    case 'sp_beltane': return 6 + 2 * P.tier;
    case 'sp_lamp': return t ? shopAvg() * 0.5 + 2 * fans('ate') + (isTribe(t, 'pe') ? 2 * breathOf(P.tier) : 0) : 0;
    case 'sp_jamshid': return Math.min(P.shop.filter((x) => !x.sp).length, cntB(P, (x) => isTribe(x, 'pe'))) * (shopAvg() * 0.5 + 2 * fans('ate') + 1.5 * breathOf(P.tier));
    case 'sp_highway': return P.hand.length <= 6 ? 5 + 1.5 * Math.min(6, ambFan(P)) : 0;
    case 'sp_hideout': return P.hand.some((x) => !x.sp && isTribe(x, 'rb')) ? 6 : 0;
    case 'sp_stonerune': return t ? 4 + 0.4 * t.hp : 0;
    case 'sp_rank': return 7 * cntB(P, (x) => x.kw.stone);
    case 'sp_order': return n ? 8 + 2 * fans('equip') : 0;
    case 'sp_temper': return 2 * sum(P.board, (m) => (eqN(m) ? 1 + Math.floor(eqN(m) / 2) : 0));
    case 'sp_bloodmoon': return P.moon ? 0 : sum(P.board, (x) => (x.kw.were ? 2 + x.atk * 0.8 : 0)) + 3 * fans('turned');
    case 'sp_battue': return t ? 4 + 0.6 * t.atk : 0;
    case 'sp_cup': return t && bloodOk(P, 2) ? 5 - bloodPrice(P, 2) * 0.6 : 0;
    case 'sp_ball': return 3 * cntB(P, (x) => isTribe(x, 'va')) + (P.board.some((x) => kwOk(x, 'leech') && !x.kw.leech) ? 4 : 0);
  }
  return n ? 2 + 2 * sp.tier : 0;
}
// Переоснащение: вещи, надетые на низкой таверне, наденут снова — уже по нынешнему уровню; и с ненужного — на нужное
function meltGain(P, t) {
  const l = (t.eq || []).filter((e) => !e.c), room = RULES.maxHand - P.hand.length;
  if (!l.length || l.length + 1 > room) return 0;
  const weak = P.board.length > 4 && t === P.board.reduce((b, x) => (x.atk + x.hp < b.atk + b.hp ? x : b));
  return sum(l, (x) => { const e = eqOwn(Object.assign({}, x), P.tier), [a, h] = itemAH(e.id, P.tier); return Math.max(0, a - e.a / eqParts(e)) + Math.max(0, h - e.h / eqParts(e)); }) + (weak ? 2 * l.length : 0);
}
// Отход в тень: стол полон, а в руке мало тех, кто выйдет из Засады
function retreatGain(G, P, t) {
  return P.hand.length < RULES.maxHand - 1 && P.board.length >= boardMax(P) && P.hand.filter(isAmb).length < AMB_MAX ? 3 + 0.25 * (t.atk + t.hp) : 0;
}
// цель заклинания на существо: усиления — на самое крупное жертва — на самое ненужное
function spellTarget(G, P, sp) {
  if (sp.potion) return potionTarget(G, P);
  if (sp.item) return itemTarget(G, P, sp.id);
  if (!sp.tg) return null;
  const ok = P.board.filter((m) => sp.tg(P, m));
  if (!ok.length) return null;
  const big = (b) => b.atk + b.hp + (b.kw.wind ? b.atk : 0) + (b.kw.taunt ? 0 : 1);
  const top = (f) => ok.reduce((b, x) => (f(x) > f(b) ? x : b));
  const right = (x) => P.board[P.board.indexOf(x) + 1];
  switch (sp.id) {
    case 'sc_ward': return top((x) => (x.kw.shield ? 0 : big(x)) + (right(x) && !right(x).kw.shield ? big(right(x)) : 0));
    case 'sc_mirror': return top((x) => x.hp + x.atk * 0.3 + (x.kw.taunt ? 20 : 0));
    case 'sc_dash': case 'sc_rage': return top((x) => x.atk + (x.kw.poison && sp.id === 'sc_dash' ? 30 : 0) + (x.kw.were ? x.atk : 0));
    case 'sc_life': return top((x) => big(x) - (x.kw.reborn ? 20 : 0));
    case 'sp_rune': return top((x) => (x.kw.last ? -20 : 0) + x.atk + (x.kw.taunt ? 2 : 0));
    case 'sp_knife': return top((x) => potWorth(P, x));
    case 'sp_melt': return top((x) => meltGain(P, x));
    case 'sp_retreat': return top((x) => retreatGain(G, P, x));
    case 'sp_lamp': return top((x) => (isTribe(x, 'pe') && !x.fed ? 30 : 0) + big(x));
    case 'sp_altar': return top((x) => -(botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0)));
  }
  return top(big);
}

// зелье — самому крупному: лучше тем, у кого есть Ярость, Вампиризм, Каменная кожа
function potionTarget(G, P) {
  const f = (b) => b.atk + b.hp + (b.kw.wind || b.kw.leech ? b.atk : 0) + (b.kw.stone ? b.hp * 0.5 : 0) + (b.g ? 6 : 0) - (CARD[b.id].token ? 8 : 0) - (b.kw.poison ? 6 : 0);
  const l = P.board.filter((x) => isTribe(x, 'az')); // пьёт только Ковен
  return l.length ? l.reduce((b, x) => (f(x) > f(b) ? x : b)) : null;
}
// с кем слиться: только со своей фракцией — и с самым крупным
function mergeHost(P, m) {
  const f = (x) => x.atk + x.hp + (x.kw.wind ? x.atk : 0), l = P.board.filter((x) => mergeFits(m, x));
  return l.length ? l.reduce((b, x) => (f(x) > f(b) ? x : b)) : null;
}

// куда поставить существо с Кличем «жертва слева»: правее самого слабого, если его не жалко
function sacSpot(G, P, m) {
  if (!P.board.length) return 0;
  const val = (x) => botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0);
  const w = P.board.slice().sort((a, b) => val(a) - val(b))[0];
  const cheap = CARD[w.id].token || fxOf(w).gone || P.board.length >= 5 || sacPayoff(P) >= 4 || (m.id === 'az_priest' && val(w) < 7);
  return cheap ? P.board.indexOf(w) + 1 : 0;
}

// куда ставить существо из руки: «жертва слева» — правее ненужного, «сосед слева» (Мимик, Храмовник), соседи (Ярл, Трубач) — к лучшему
function playSpot(G, P, m) {
  if (SAC_LEFT.includes(m.id)) return sacSpot(G, P, m);
  if (!P.board.length) return 0;
  const at = (f) => P.board.indexOf(P.board.reduce((b, x) => (f(x) > f(b) ? x : b))) + 1;
  if (m.id === 'rp_mimic') return at((x) => (CARD[x.id].token ? -9 : 0) + CARD[x.id].tier + 3 * P.board.filter((y) => y.id === x.id && !y.g).length);
  if (m.id === 'nv_jarl') return at((x) => (x.kw.last ? -50 : 0) + x.atk);
  return P.board.length;
}

function botTurn(G, P) {
  const { sk, st } = botProf(P);
  if (sk >= SMART_SK) { smartTurn(G, P); return; } // сильные играют по-своему — 30b-smart
  const r = gameRng(G);
  const amp = 9 * (1 - sk) * (1 - sk); // ошибки в оценке: у слабых большие, у самых сильных нет
  const noise = () => (amp ? (r.next() * 2 - 1) * amp : 0);
  const val = (m, shop) => botValue(G, P, m, shop) + noise();
  const go = (a) => act(G, P.pid, a).ok;
  // график улучшения таверны: у сильных раньше; напористый тянет, экономист спешит
  const lag = (P.botLag != null ? P.botLag : Math.round((1 - sk) * 3)) + (st === 'tempo' ? 1 : 0) - (st === 'eco' ? 1 : 0);
  const curve = [0, 2, 5, 7, 9, 11, 11].map((x, i) => (i ? Math.max(1, x + lag) : 0));
  const mins = () => P.shop.filter((m) => !m.sp);
  const spells = () => P.shop.filter((m) => m.sp);
  const pickDisc = () => { const l = P.disc.map((m) => [m, m.sp ? spellValue(G, P, SPELL[m.id]) + noise() : val(m)]); go({ t: 'pick', u: l.reduce((b, x) => (x[1] > b[1] ? x : b))[0].u }); };
  // насколько мой стол слабее столов соперников (смотрят только умные)
  const others = aliveP(G).filter((q) => q.pid !== P.pid);
  const avgPow = others.length ? others.reduce((t, q) => t + boardPow(q.board), 0) / others.length : 0;
  const behind = () => sk >= 0.5 && G.round >= 5 && boardPow(P.board) < 0.8 * avgPow;
  const low = () => P.hp + (P.armor || 0) <= 12;

  const wantUp = (late) => {
    if (upLock(G, P)) return false;
    const c = upCost(P, G);
    if (c > P.gold) return false;
    if (c === 0) return true;
    if (sk < 0.3 && r.chance(0.5 * (0.3 - sk) / 0.3 + 0.2)) return false;
    // отстаю по столу и мало здоровья — сначала стол (до конца хода)
    if (behind() && low() && !late) return false;
    if (G.round >= curve[P.tier]) return P.hp > 12 || P.board.length >= 5 || sk >= 0.7;
    return sk >= 0.35 && P.gold - c >= 6;
  };

  if (P.disc) pickDisc();
  for (let j = 0; j < 4 && (P.choice || P.disc); j++) { if (P.disc) pickDisc(); if (P.choice) botChoose(G, P); }
  if (P.disc) pickDisc();
  if (wantUp()) go({ t: 'up' });
  // реликвию — на лучшее для неё существо (если стол пуст — после покупок)
  const wearRelics = () => { while (P.relq && P.relq.length && P.board.length) { const b = relicBest(G, P, P.relq[0]); if (!b.m || !go({ t: 'relic', u: b.m.u })) break; } };
  wearRelics();

  let rolls = 0;
  const maxRolls = Math.round(1 + sk * 4) + (st === 'tempo' || st === 'triple' ? 1 : 0) + (behind() ? 2 : 0);
  for (let guard = 0; guard < 90; guard++) {
    if (P.disc) { pickDisc(); continue; }
    if (P.choice) { botChoose(G, P); continue; }
    if (P.relq && P.relq.length && P.board.length) wearRelics();
    // заклинание в руке — применить, если можно
    const hs = P.hand.find((m) => m.sp && !(SPELL[m.id].can && SPELL[m.id].can(P.hand.length >= RULES.maxHand ? Object.assign({}, P, { hand: P.hand.filter((x) => x !== m) }) : P)));
    if (hs && go({ t: 'play', u: hs.u, tg: (spellTarget(G, P, SPELL[hs.id]) || {}).u })) continue;
    // выставить руку (Слияние — на лучшее существо, жертва — правее слабого)
    const keep = sk >= 0.3 ? ambHold(P) : []; // эти сидят в Засаде
    const playable = P.hand.filter((m) => !m.sp && !keep.includes(m));
    if (playable.length) {
      const m = playable.slice().sort((a, b) => (b.g - a.g) || (val(b) - val(a)))[0];
      const c = CARD[m.id];
      if (c.merge && P.board.length && (P.board.length >= 4 || sk < 0.3)) {
        const host = mergeHost(P, m);
        if (host && go({ t: 'play', u: m.u, onto: host.u })) continue;
      }
      if (hasRoom(P.board, boardMax(P))) {
        const at = sk >= 0.3 ? playSpot(G, P, m) : P.board.length;
        if (go({ t: 'play', u: m.u, at })) continue;
      }
    }
    // стол полон: заменить слабое существо, если в руке есть лучше
    if (playable.length && P.board.length && !hasRoom(P.board, boardMax(P))) {
      const best = playable.slice().sort((a, b) => val(b) - val(a))[0];
      const worst = P.board.slice().sort((a, b) => val(a) - val(b))[0];
      if (!CARD[best.id].merge && val(best) > val(worst) + 2) { go({ t: 'sell', u: worst.u }); continue; }
    }
    // заклинание или существо — что выгоднее на золотой
    const sp = spells()[0];
    const canBuy = buysLeft(G, P) > 0; // лимит покупок за ход
    const spv = sp && canBuy && P.gold >= buyCost(P, sp, G) && !(SPELL[sp.id].can && SPELL[sp.id].can(P)) ? spellValue(G, P, SPELL[sp.id]) + noise() : -1;
    const mm = mins();
    let bestM = null, bv = -1;
    const cand = mm.filter((m) => P.gold >= buyCost(P, m, G) && (!bloodOf(m, P) || bloodOk(P, bloodOf(m, P)))); // по карману, а Кровь — по здоровью
    if (canBuy && P.hand.length < RULES.maxHand && cand.length) {
      bestM = cand.slice().sort((a, b) => val(b, true) - val(a, true))[0];
      const worst = P.board.length ? P.board.slice().sort((a, b) => val(a) - val(b))[0] : null;
      const room = P.board.length + playable.length < boardMax(P) || CARD[bestM.id].merge || (keep.length && isAmb(bestM) && keep.length < ambCap(P));
      // умный не берёт «на замену» почти то же самое: оставляет золото на улучшение или обновление
      const need = sk >= 0.6 ? 3 + 2 * sk : 3;
      if (room || !worst || val(bestM, true) > val(worst) + need) bv = val(bestM, true);
      else bestM = null;
    }
    if (sp && spv > 0 && (spv / Math.max(1, SPELL[sp.id].cost) >= (bestM ? bv / Math.max(1, buyCost(P)) : 0) || (!bestM && spv >= 3))) {
      if (r.chance(0.35 * (1 - sk) * (1 - sk))) { /* слабый бот заклинания часто не замечает */ } else if (go({ t: 'buy', u: sp.u, cast: true, tg: (spellTarget(G, P, SPELL[sp.id]) || {}).u })) continue;
    }
    if (bestM) {
      if (r.chance(0.14 * (1 - sk) * (1 - sk))) break;
      if (go({ t: 'buy', u: bestM.u })) continue;
    }
    // продать существо, чья «Жертва» или жертвы на столе дают больше, чем оно само
    if (sk >= 0.3 && P.board.length >= 2) {
      const pay = sacPayoff(P);
      const cand = P.board.map((m) => ({ m, gain: goneValue(P, m) + sacPayoff(P, m) + 1.5 - (botValue(G, P, m) - (fxOf(m).gone ? 0.5 * goneValue(P, m) : 0)) * (P.board.length >= 6 ? 0.6 : 1) }))
        .filter((x) => (fxOf(x.m).gone || pay >= 4 || (CARD[x.m.id].token && (pay >= 2 || P.board.length >= 6))) && x.gain > 0).sort((a, b) => b.gain - a.gain)[0];
      if (cand) { go({ t: 'sell', u: cand.m.u }); continue; }
    }
    // сила героя
    const ps = powerState(G, P);
    if (ps.active && ps.can && (P.gold - ps.cost < buyCost(P) || sk >= 0.7 || ps.cost === 0) && (sk >= 0.3 || r.chance(0.5))) {
      if (botPowerOk(G, P) && go({ t: 'power' })) continue;
    }
    // улучшить таверну на остаток
    if (sk >= 0.3 && wantUp(true)) { go({ t: 'up' }); continue; }
    // обновить витрину: охотник за тройками и отстающий — охотнее
    const rc = rollCost(P);
    if (rolls < maxRolls && P.gold >= rc && (P.gold - rc >= buyCost(P) || rc === 0) && (buysLeft(G, P) > 0 || rc === 0)) { go({ t: 'roll' }); rolls++; continue; }
    break;
  }
  // заморозить хорошую витрину (или пару к тройке), которую не на что купить
  if (sk >= 0.5 && mins().length) {
    const top = Math.max(...mins().map((m) => botValue(G, P, m, true)));
    const own = P.board.length ? Math.min(...P.board.map((m) => botValue(G, P, m))) : 0;
    const pair = st === 'triple' && mins().some((m) => P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length >= 1);
    if ((top > own + 6 || pair) && !P.frozen) go({ t: 'freeze' });
  }
  wearRelics();
  if (sk >= 0.3) botArrange(G, P);
  if (sk >= 0.55 && P.board.length >= 2) botArrangeSim(G, P, sk);
}

// расстановка пробными боями: варианты (эвристика и её перестановки) против стола следующего соперника
function oppSideFor(G, P) {
  const o = nextOpp(G, P.pid);
  if (o == null) return null;
  // чужая рука не видна: кто сидит в Засаде, бот не знает
  if (o === -1) return G.ghost ? Object.assign({}, G.ghost, { hand: [], round: G.round }) : null;
  const Q = playerOf(G, o);
  return Q && Q.board.length ? Object.assign(fightSide(G, Q), { hand: [], round: G.round }) : null;
}
function botArrangeSim(G, P, sk) {
  const opp = oppSideFor(G, P);
  if (!opp) return;
  const full = sk >= SMART_SK ? { om: omenFight(G), casts: P.casts || 0 } : null; // сильные учитывают и знамения боя
  if (full) opp.om = full.om;
  const r = gameRng(G);
  const mine = Object.assign(fightSide(G, P), { round: G.round }, full);
  const mk = (board) => Object.assign({}, mine, { board });
  const seeds = [];
  for (let i = 0; i < (sk >= 0.85 ? 4 : 3); i++) seeds.push(r.int(1e9));
  const score = (board) => {
    let t = 0;
    for (const sd of seeds) {
      const res = runCombat(mk(board), opp, sd, true);
      t += res.w === 0 ? 10 + res.dmg : res.w === 1 ? -10 - res.dmg : 0;
    }
    return t;
  };
  const base = P.board.slice();
  let best = base, bs = score(base);
  const tries = Math.round((4 + 12 * sk) * (sk >= SMART_SK ? SMART.sim : 1));
  for (let k = 0; k < tries; k++) {
    const b = best.slice();
    const i = r.int(b.length), j = r.int(b.length);
    if (i === j) continue;
    if (r.chance(0.5)) { const t = b[i]; b[i] = b[j]; b[j] = t; } else b.splice(j, 0, b.splice(i, 1)[0]);
    const sc = score(b);
    if (sc > bs) { best = b; bs = sc; }
  }
  if (best !== base) best.forEach((m, i) => { if (P.board[i] !== m) act(G, P.pid, { t: 'move', u: m.u, at: i }); });
}

// силы героев — когда пользоваться (для жертвы ставим слабейшего крайним левым)
function botPowerOk(G, P) {
  const k = activePower(P).k;
  if (k === 'kazimir') return P.hp > 10;
  if (k === 'marika') return P.hand.length <= RULES.maxHand - 3;
  // Мауи: брать из витрины стоит, только если там есть что-то ценное
  if (k === 'maui') { const t = P.shop.filter((x) => !x.sp).sort((a, b) => b.atk - a.atk)[0]; return !!t && botValue(G, P, t, true) >= 4 + P.tier; }
  if (k === 'tonatiuh2') return P.hp > 8;
  if (k === 'gretta2') return CARD[P.lastSold].tier >= P.tier - 1 || !!fxOf({ id: P.lastSold }).sell || !!fxOf({ id: P.lastSold }).play;
  if (k === 'amaterasu') { const id = (P.grave || [])[0]; return !!id && CARD[id].tier >= Math.min(P.tier, 5) - 1 && P.hand.length <= RULES.maxHand - 2; }
  if (k === 'jadwiga') {
    const v2 = (x) => botValue(G, P, x) - goneValue(P, x) - sacPayoff(P), t = P.board.reduce((b, x) => (v2(x) < v2(b) ? x : b));
    if (P.board.length < 3 || v2(t) > 6 + 4.5 * CARD[t.id].tier) return false;
    if (P.board[0] !== t) act(G, P.pid, { t: 'move', u: t.u, at: 0 });
    return true;
  }
  if (k !== 'xochiquetzal') return true;
  const v = (x) => botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0);
  const w = P.board.slice().sort((a, b) => v(a) - v(b))[0];
  if (!w) return false;
  const ok = CARD[w.id].token || fxOf(w).gone || sacPayoff(P) >= 3 || (P.board.length >= 4 && v(w) <= 7);
  if (!ok) return false;
  if (P.board[0] !== w) act(G, P.pid, { t: 'move', u: w.u, at: 0 });
  return true;
}

// расстановка: сначала те, кто хорошо размениваются (Щит, Возрождение, Посмертие, Ярость), в конце — кто растёт в бою;
// «уничтожает существо слева» — правее самого слабого
function botArrange(G, P) {
  const key = (m) => {
    const fx = CARD[m.id].fx;
    if (fx.friendDie || fx.struck || fx.raised || fx.turned || fx.healed || fx.ambF || m.id === 'no_norns' || fx.sum || CARD[m.id].lastX) return 3;
    if (m.kw.shield || m.kw.reborn || m.kw.last || hasDr(m) || m.kw.wind || m.kw.split) return 0;
    if (m.kw.taunt) return 2;
    return 1;
  };
  let want = P.board.slice().sort((a, b) => key(a) - key(b) || b.atk - a.atk);
  for (const id of KILL_LEFT) {
    const k = want.find((x) => x.id === id);
    if (!k) continue;
    const rest = want.filter((x) => x !== k && !KILL_LEFT.includes(x.id));
    const v = (x) => (CARD[x.id].token ? 0 : 10) + (hasDr(x) ? -5 : 0) + x.atk + x.hp;
    const w = rest.slice().sort((a, b) => v(a) - v(b))[0];
    want.splice(want.indexOf(k), 1);
    if (w && v(w) < 18) want.splice(want.indexOf(w) + 1, 0, k); else want.unshift(k);
  }
  want.forEach((m, i) => { if (P.board[i] !== m) act(G, P.pid, { t: 'move', u: m.u, at: i }); });
}
