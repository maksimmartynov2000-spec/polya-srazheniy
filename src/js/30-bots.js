// ===================== БОТЫ =====================
// Три уровня: 1 — лёгкий (покупает почти наугад, поздно улучшает таверну, не расставляет стол),
// 2 — средний (оценивает существ, улучшает таверну по графику, собирает тройки),
// 3 — сильный (считает без случайных ошибок, предпочитает главную фракцию стола, раньше улучшает таверну, чаще обновляет
// и замораживает витрину, расставляет стол).
// Все умеют новые механики (14.12.2026): заклинания таверны, Слияние, жертвы (кого и когда), Раскопки,
// экономику (скидки, золото на следующий ход), призыв; средние и сильные считают их точнее.
// Боты ходят через ту же act(), что и люди, — сжульничать не могут.
// С 15.12.2026 у бота два параметра (botProf): умение sk от 0 до 1 и стиль. Уровни 1–3 — это умение 0,12 / 0,45 / 0,75,
// у рейтинговых ботов умение задано пулом (66-rating.js). Умение плавно меняет число ошибок, график улучшения таверны,
// сколько раз обновлять витрину, слежение за силой стола соперников; от 0,55 стол расставляется пробными боями
// против следующего соперника (чем умнее, тем больше вариантов). Стиль — характер: напористый, экономист,
// верный одной фракции, охотник за тройками, уравновешенный.

const BOT_STYLES = { bal: 'Уравновешенный', tempo: 'Напористый', eco: 'Экономист', tribe: 'Верный фракции', triple: 'Охотник за тройками' };
const LVL_SK = { 1: 0.12, 2: 0.45, 3: 0.75 };
function botProf(P) { return { sk: P.botSk != null ? P.botSk : (LVL_SK[P.bot] || 0.45), st: P.botStyle || 'bal' }; }
// сила стола «на глаз»: атака и здоровье с поправкой на свойства
function boardPow(board) {
  let v = 0;
  for (const m of board) v += m.atk + m.hp + (m.kw.shield ? m.atk : 0) + (m.kw.poison ? 6 : 0) + (m.kw.reborn ? 3 : 0) + (m.kw.wind ? m.atk * 0.7 : 0) + (hasDr(m) ? 3 : 0) + (m.g ? 3 : 0)
    + (m.kw.thorns ? 4 : 0) + (m.kw.split ? (m.atk + m.hp) * 0.4 : 0) + (m.kw.stealth ? m.atk * 0.4 : 0) + (m.kw.regen ? 4 : 0);
  return v;
}

const BOT_LEVELS = { 1: 'Лёгкий', 2: 'Средний', 3: 'Сильный' };
const BOT_NAMES = ['Ариадна', 'Сигурд', 'Матильда', 'Добрыня', 'Ипполита', 'Гудрун', 'Бертольд', 'Василиса', 'Готфрид', 'Хельга', 'Клотильда', 'Святослав', 'Кассандра', 'Бьорн', 'Освальд', 'Забава',
  'Тибальт', 'Розалинда', 'Эгберт', 'Мелисента'];

const tribeOf = (m) => CARD[m.id].tribe;
const fxOf = (m) => CARD[m.id].fx;
// кто призывает существ и кто растёт от призыва (Нежить и другие)
const SUMMONERS = ['jp_kodama', 'jp_kappa', 'jp_komainu', 'jp_kitsune', 'jp_zashiki', 'jp_nekomata', 'jp_tsukumo', 'jp_nue', 'jp_ryujin', 'jp_orochi',
  'no_draugr', 'no_troll', 'no_geri', 'no_jormungand', 'no_einherjar', 'gr_hydra'];
const isSummoner = (m) => SUMMONERS.includes(m.id) || (m.dr || []).length > 0;
const isSumPayoff = (m) => !!(fxOf(m).sum || fxOf(m).sumR);
// кто выигрывает от жертв: «После вашей жертвы», герой Тлалок
const isSacPayoff = (m) => !!fxOf(m).sacr;
// «уничтожает существо слева» в начале боя
const KILL_LEFT = ['az_xolotl', 'az_tezcat'];
// Клич «приносит в жертву существо слева»
const SAC_LEFT = ['az_novice', 'az_priest', 'az_tzitzimitl'];
const DISCOVER = ['ne_carto', 'ne_djinn', 'gr_oracle', 'no_mimir', 'eg_thoth', 'sl_skazitel'];

// главная фракция стола и руки (без нейтральных и призванных)
function botFocus(P) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { const t = tribeOf(m); if (m.sp || t === 'ne' || CARD[m.id].token) continue; cnt[t] = (cnt[t] || 0) + (m.g ? 2 : 1); }
  let best = null, n = 1;
  for (const t of TRIBE_IDS) if ((cnt[t] || 0) > n) { best = t; n = cnt[t]; }
  return best;
}

// сколько дают жертвы: «После вашей жертвы» на столе и Тлалок
function sacPayoff(P, skip) {
  let v = pkey(P) === 'tlaloc' ? 2 : 0;
  const az = P.board.filter((x) => tribeOf(x) === 'az').length;
  for (const x of P.board) {
    if (x === skip) continue;
    const n = x.g ? 2 : 1;
    if (x.id === 'az_eagle') v += 2 * n;
    else if (x.id === 'az_highpriest') v += 2 * n * Math.max(0, az - 1);
    else if (x.id === 'az_quetzal') v += 4 * n;
    else if (x.id === 'az_huitzil') v += 2 * n * az;
  }
  return v;
}
// сколько даст «Жертва» самого существа m (если его продать или принести в жертву)
function goneValue(P, m) {
  const f = fxOf(m);
  if (!f.gone) return 0;
  const n = m.g ? 2 : 1;
  let k = 1;
  for (const x of P.board) if (x.id === 'az_mictlan') k = Math.max(k, x.g ? 3 : 2);
  const others = P.board.filter((x) => x !== m);
  let v = 0;
  if (m.id === 'az_ahuizotl') v = others.length ? 4 * n : 0;
  else if (m.id === 'az_jaguar') v = 2 * n * others.filter((x) => tribeOf(x) === 'az').length;
  else if (m.id === 'az_pochteca') v = 3 * n;
  else if (m.id === 'az_obsidian') v = others.some((x) => !x.kw.poison) ? 7 * n : 0;
  else if (m.id === 'az_coatlicue') v = 4 * n * others.length;
  return v * k;
}

// новые фракции (15.12.2026): сколько даёт одно заклинание существам «после заклинания»
function castPay(P) {
  let v = pkey(P) === 'dagda' ? 2 : 0;
  const ce = P.board.filter((x) => tribeOf(x) === 'ce').length;
  for (const x of P.board) {
    const n = x.g ? 2 : 1;
    if (x.id === 'ce_sprite' || x.id === 'ce_selkie') v += 2 * n;
    else if (x.id === 'ce_hound') v += 2 * n;
    else if (x.id === 'ce_kelpie') v += 3 * n;
    else if (x.id === 'ce_hero') v += 4 * n;
    else if (x.id === 'ce_crow') v += 2 * n * ce;
    else if (x.id === 'ce_horned') v += 2 * n * P.board.length;
  }
  return v;
}
const CAST_FANS = ['ce_sprite', 'ce_hound', 'ce_selkie', 'ce_kelpie', 'ce_crow', 'ce_hero', 'ce_horned', 'ce_hillgiant', 'ce_archdruid', 'ce_bard', 'ce_bramble', 'ce_sidhe'];
const SPELL_MAKERS = ['ce_novice', 'ce_shoemaker', 'ce_runes', 'ce_cauldron'];
const JADE_UP = { cn_carver: 1, cn_scholar: 2, cn_king: 3 };
const SHOP_PERM = { me_master: 2, me_priest: 3, me_lion: 4, me_gate: 3, me_tiamat: 6, me_lamassu: 2 };
const BUY_FANS = ['me_bull', 'me_wild', 'me_wind', 'me_cedar', 'me_builder', 'me_victor', 'me_scorpman'];
const EATERS = { pe_imp: 1, pe_glutton: 1.4, pe_knight: 1.4, pe_mountain: 3, pe_ghoul: 2, pe_serpent: 2, pe_simurgh: 2, pe_manydiv: 1 };
const EAT_FANS = ['pe_light', 'pe_chick', 'pe_keeper', 'pe_whitediv', 'pe_peri'];
// версия 7: кто растёт от перевоплощений (вес) и кто их вызывает
const MORPH_FANS = { in_vanara: 1, in_yaksha: 1.2, in_rakshasa: 1, in_airavata: 2, in_garuda: 2.5, in_shesha: 3, in_vamana: 1 };
const MORPH_MAKERS = ['in_yogi', 'in_rama', 'in_kalki', 'in_apsara'];
// правила версии 10, Прилив у каждого свой: кто сильнее от высокого Прилива (вес за ступень), кто его поднимает, кто тратит (Отлив),
// кто растёт, когда он меняется. Капитан и Адмирал — по числу существ (ниже)
const TIDE_PAY = { po_crab: 1.4, po_taniwha: 1.2, po_mano: 1.8, po_whale: 1.2, po_leviathan: 3, po_volcano: 0.8 };
const TIDE_UP = { po_menehune: 1, po_hee: 1.2, po_waka: 2.5, po_ghostship: 4 };
const TIDE_EBB = { po_moo: 1, po_hina: 2.5 };
const TIDE_FAN = { po_mako: 1.2, po_honu: 1.2, po_iwa: 1.4 };
const TIDE_FALL = { po_honu: 1, po_iwa: 1 }; // им нужен Отлив, Акулёнку — подъём
const tideLike = (x) => TIDE_PAY[x.id] || TIDE_EBB[x.id] || TIDE_FAN[x.id] || x.id === 'po_tiki' || x.id === 'po_kanaloa';
// какой Прилив будет у бота в бою (примерно): сейчас + кто поднимает в конце хода, не выше TIDE_MAX
function tideExp(G, P) {
  let t = P.tide || 0;
  for (const x of P.board) {
    if (x.id === 'po_waka') t += x.g ? 4 : 2;
    if (x.id === 'po_ghostship') t = TIDE_MAX;
    t = Math.min(TIDE_MAX, t);
    if (x.id === 'po_hina') for (let i = x.g ? 2 : 1; i > 0 && t >= 2; i--) t -= 2;
  }
  return t;
}

// сколько стоит существо для этого игрока (чем больше, тем лучше)
function botValue(G, P, m, inShop) {
  const c = CARD[m.id];
  const kw = m.kw || {};
  let v = m.atk + m.hp;
  if (kw.taunt) v += 1;
  if (kw.shield) v += m.atk * 0.8 + 1;
  if (kw.poison) v += v10(G) ? 3 + c.tier * 0.7 : 4 + c.tier;
  if (kw.reborn) v += c.atk * 0.6 + 1;
  if (kw.wind) v += m.atk * 0.8;
  // свойства версии 7
  if (kw.thorns) v += 1 + P.tier * 0.8;
  if (kw.split) v += (m.atk + m.hp) * 0.35;
  if (kw.stealth) v += m.atk * 0.4 + 1;
  if (kw.regen) v += 1 + P.tier * 0.9;
  if (m.rel && m.rel.length && !inShop) v += 4 * m.rel.length;
  if (c.text) v += c.tier * 1.5;
  if (m.g) v += 4;
  v += (m.dr || []).length * 2;
  if (c.token) v -= 1;
  // своя фракция на столе — плюс; сильный ещё и предпочитает главную фракцию стола
  // (без штрафа за чужие: жёсткая «верность одной фракции» проигрывала среднему боту — 14.12.2026)
  const pf = botProf(P);
  const friends = P.board.filter((x) => x !== m && tribeOf(x) === c.tribe && c.tribe !== 'ne').length;
  v += friends * (pf.st === 'tribe' ? 1.5 : pf.sk >= 0.6 ? 1.0 : 0.8);
  if (pf.sk >= 0.6 && G.round >= 4 && c.tribe !== 'ne' && c.tribe === botFocus(P)) v += 2;
  if (pf.st === 'tribe' && G.round >= 3 && c.tribe !== 'ne' && c.tribe === botFocus(P)) v += 2.5;
  // любимая фракция (рейтинговые боты): берёт её с первого хода, если она есть в партии
  if (pf.st === 'tribe' && P.botFav && c.tribe === P.botFav && G.round < 3) v += 2.5;
  if (pf.st === 'tempo') v += (m.atk + m.hp) * 0.12;
  // карты «ещё раз» складываются (правила версии 4): вторая такая же ценна не меньше первой
  if (['gr_bard', 'no_norns', 'ne_dusk', 'ne_dawn', 'az_mictlan', 'ce_archdruid'].includes(m.id) && stackRep(G) && P.board.some((x) => x !== m && x.id === m.id)) v += 2;
  if (c.fx.eot && G.round <= 9) v += 1.5;
  if (m.id === 'no_norns') v += 2 * P.board.filter(hasDr).length;
  if (m.id === 'gr_bard') v += P.board.filter((x) => CARD[x.id].fx.play).length;
  if (m.id === 'ne_dusk') v += 1.5 * P.board.filter((x) => CARD[x.id].fx.eot).length;
  if (m.id === 'ne_dawn') v += P.board.filter((x) => CARD[x.id].fx.sot).length;
  if (m.id === 'gr_coach') v += 0.5 * P.board.filter((x) => CARD[x.id].tribe === 'gr').length;
  if (m.id === 'no_herald') v += P.board.filter(hasDr).length;
  if (m.id === 'sl_firebird' || m.id === 'sl_vodyanoy' || m.id === 'sl_svyatogor') v += P.board.filter((x) => tribeOf(x) === 'sl').length;
  if (m.id === 'no_jarl') v += P.board.filter(hasDr).length;
  if (m.id === 'gr_pegasus' || m.id === 'gr_athlete') v += P.board.filter((x) => tribeOf(x) === 'gr').length;
  if (m.id === 'sl_domovoy' && G.round <= 6) v += 4;
  // экономика
  if ((m.id === 'gr_midas' || m.id === 'sl_emelya' || m.id === 'ne_seeker') && G.round <= 9) v += 3 + (pf.st === 'eco' ? 2 : 0);
  if (m.id === 'sl_emelya' && P.board.filter((x) => tribeOf(x) === 'sl').length >= 3) v += 2;
  // Аббат: от каждого существа с Возрождением; Торговец ядами — Яд следующей покупке
  if (m.id === 'eg_khepri') v += 1.6 * P.board.filter((x) => x !== m && x.kw.reborn).length;
  if (m.id === 'me_scorpion' && G.round <= 12) v += 2;
  if (m.id === 'gr_spartan') v += 1.2 * Math.min(2, P.board.filter((x) => x.kw.taunt && !x.kw.thorns).length);
  if (m.id === 'no_eir') v += 0.8 * P.board.filter(hasDr).length;
  if (m.id === 'ne_merchant' && G.round <= 5) v += 1;
  // Раскопки — лишняя карта
  if (DISCOVER.includes(m.id)) v += 3 + P.tier * 0.5;
  // Пока в руке: растёт
  if (m.id === 'ne_egg' && G.round <= 8) v += 3;
  // призыв: призывающие и те, кто от них растёт, ценят друг друга
  if (isSumPayoff(m)) v += 0.8 * Math.min(3, P.board.filter((x) => x !== m && isSummoner(x)).length);
  if (isSummoner(m)) v += 0.6 * Math.min(3, P.board.filter((x) => x !== m && isSumPayoff(x)).length);
  // к середине партии мелкие существа без роста — на замену
  if (G.round >= 7 && c.tier <= P.tier - 3 && m.atk + m.hp < 4 * P.tier) v -= 2;
  // жертвы
  if (isSacPayoff(m)) v += 1.5 * P.board.concat(P.hand).filter((x) => x !== m && (fxOf(x).gone || SAC_LEFT.includes(x.id) || CARD[x.id].token)).length;
  if (fxOf(m).gone) v += 0.5 * goneValue(P, m) + 0.4 * sacPayoff(P);
  if (SAC_LEFT.includes(m.id)) v += 0.3 * sacPayoff(P) + (P.board.some((x) => CARD[x.id].token || fxOf(x).gone) ? 2 : 0);
  if (m.id === 'az_mictlan') v += 3 * P.board.filter((x) => fxOf(x).gone).length;
  // Маги: заклинания; Гномы: Самоцвет; Гильдия: витрина и покупки; Драконы: поглощение
  if (CAST_FANS.includes(m.id)) v += 1 + 0.8 * P.board.filter((x) => SPELL_MAKERS.includes(x.id)).length + (pkey(P) === 'morrigan' ? 1.5 : 0);
  if (SPELL_MAKERS.includes(m.id)) v += 1 + 0.5 * castPay(P);
  if (m.id === 'ce_hillgiant' && !inShop) v += 0; else if (m.id === 'ce_hillgiant') v += 2 * (P.casts || 0);
  if (tribeOf(m) === 'cn') { const j = jadeOf(P); v += 0.3 * (j.a + j.h - 2) * (P.board.filter((x) => tribeOf(x) === 'cn').length + 1); }
  if (JADE_UP[m.id]) v += JADE_UP[m.id] * (0.5 + 0.6 * P.board.filter((x) => tribeOf(x) === 'cn').length);
  if (SHOP_PERM[m.id] && G.round <= 12) v += SHOP_PERM[m.id];
  if (BUY_FANS.includes(m.id) && G.round <= 12) v += 2;
  if (EATERS[m.id]) { const sh = P.shop.filter((x) => !x.sp && x !== m); const avg = sh.length ? sh.reduce((a, x) => a + x.atk + x.hp, 0) / sh.length : 0; v += EATERS[m.id] * Math.min(avg, 4 + 2 * P.tier) * 0.3; }
  if (EAT_FANS.includes(m.id)) v += 1.2 * P.board.filter((x) => EATERS[x.id]).length;
  // Оборотни: перевоплощения и те, кто от них растёт; Пираты — по Приливу
  if (c.morph && G.round <= 12) v += 2 + (6 - c.tier) * 0.5;
  if (MORPH_FANS[m.id]) v += MORPH_FANS[m.id] * (1 + P.board.filter((x) => CARD[x.id].morph).length);
  if (MORPH_MAKERS.includes(m.id)) v += 1.5 * P.board.filter((x) => x !== m && CARD[x.id].morph).length;
  if (c.tribe === 'po' && c.fx.eot && G.round <= 11) v += 1.5;
  if (c.tribe === 'po' && v10(G)) {
    const te = tideExp(G, P), mates = P.board.filter((x) => x !== m);
    if (TIDE_PAY[m.id]) v += TIDE_PAY[m.id] * (te + 1) - 2;
    if (m.id === 'po_tiki') v += 0.7 * te * (1 + mates.filter((x) => tribeOf(x) === 'po').length) - 2;
    if (m.id === 'po_kanaloa') v += (te >= 4 ? 3 : te >= 3 ? 1.5 : 0) * (1 + mates.length) - 2;
    // путь «большой воды» (бой от высокого Прилива) и путь Отлива мешают друг другу
    const high = mates.filter((x) => TIDE_PAY[x.id] || x.id === 'po_tiki' || x.id === 'po_kanaloa').length;
    if (TIDE_EBB[m.id] && high >= 2 && !mates.some((x) => TIDE_FALL[x.id])) v -= 1.5 * high;
    if (TIDE_UP[m.id]) v += (P.tide || 0) >= TIDE_MAX && !mates.some((x) => TIDE_EBB[x.id]) ? -1 : TIDE_UP[m.id] * (0.5 + 0.7 * Math.min(4, mates.filter(tideLike).length));
    if (TIDE_EBB[m.id]) v += TIDE_EBB[m.id] * (mates.filter((x) => TIDE_UP[x.id]).length + 0.6 * mates.filter((x) => TIDE_FAN[x.id]).length + ((P.tide || 0) >= 2 ? 1 : -1));
    if (TIDE_FAN[m.id]) v += TIDE_FAN[m.id] * (TIDE_FALL[m.id] ? 1.5 * mates.filter((x) => TIDE_EBB[x.id]).length : mates.filter((x) => TIDE_UP[x.id]).length + 0.5 * mates.filter((x) => TIDE_EBB[x.id]).length);
  }
  if (c.v >= 12 || kw.hunt || kw.stone || (m.eq && m.eq.length)) v += botValue12(G, P, m, inShop);
  // Слияние: не занимает места на столе
  if (c.merge && P.board.length >= 5) v += 2;
  if (inShop && !m.g) {
    const own = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length;
    v += own >= 2 ? (pf.st === 'triple' ? 13 : 10) : own === 1 ? (pf.st === 'triple' ? 3.5 : 2) : 0;
  }
  return v;
}

// правила версии 12: Охота (Оборотни), вещи (Гильдия), Каменная кожа (Гномы), новые существа 7-го уровня
const HUNT_FANS = { iw_hound: 0.8, iw_howler: 0.5, iw_herbal: 1.5, iw_bloodpriest: 1.5, iw_grey: 1.0, iw_wolfking: 1.5 };
const FORGE = { mg_helper: 3, mg_armorer: 3, mg_bladesmith: 6, mg_lancer: 3, mg_client: 4, mg_hall: 6 };
const EQ_FANS = { mg_porter: 1.2, mg_tailor: 1.6, mg_fighter: 1.5, mg_dealer: 1.5, mg_great: 2.5, mg_appraiser: 1.0 };
const STONE_FANS = { dw_brewer: 1.2, dw_wall: 0.8, dw_forge: 2, dw_mountain: 2, dw_lord: 1.5 };
const RUNES = { dw_carver: 1, dw_runemaster: 2, dw_engraver: 1 };
function botValue12(G, P, m, inShop) {
  const kw = m.kw || {}, c = CARD[m.id];
  const mates = P.board.filter((x) => x !== m);
  const left = Math.max(1, 15 - G.round);
  const prey = P.prey || 0;
  const hunters = mates.filter((x) => x.kw.hunt).length;
  const stones = mates.filter((x) => x.kw.stone).length;
  const items = P.board.concat(P.hand).reduce((a, x) => a + (x.sp ? (SPELL[x.id] && SPELL[x.id].item ? 1 : 0) : eqN(x)), 0);
  let v = 0;
  if (kw.hunt) v += 1.5 + Math.min(left, 8) * 0.3 + (mates.some((x) => x.id === 'iw_bloodpriest') ? 1.5 : 0);
  if (kw.stone) v += 1 + m.hp * 0.5;
  if (!inShop && m.eq && m.eq.length) v += 1.5 * m.eq.length; // продадим — вещи пропадут
  if (HUNT_FANS[m.id]) v += HUNT_FANS[m.id] * Math.min(4, hunters + (m.id === 'iw_hound' ? 0 : 0.5));
  if (m.id === 'iw_tracker') v += mates.some((x) => !x.kw.hunt && tribeOf(x) === 'in') ? 2.5 : 0;
  if (m.id === 'iw_skinner' && inShop) v += 2 * Math.min(5, Math.floor(prey / 3));
  if (m.id === 'iw_packlead') v += 1.5 + 0.4 * mates.filter((x) => tribeOf(x) === 'in').length;
  if (m.id === 'iw_trophy') v += 1 + 1.6 * Math.min(2, Math.floor(prey / 6)) * Math.min(left, 6) / 3;
  if (m.id === 'iw_prince' && inShop) v += 2 * Math.floor(prey / 5) * (1 + mates.filter((x) => tribeOf(x) === 'in').length) * 0.8;
  if (m.id === 'iw_eternal' || m.id === 'iw_bloodbeast') v += 3;
  if (FORGE[m.id]) v += FORGE[m.id] + (mates.some((x) => EQ_FANS[x.id]) ? 1.5 : 0);
  if (m.id === 'mg_smith') v += 1.5 * Math.min(left, 6) * 0.6;
  if (EQ_FANS[m.id]) v += EQ_FANS[m.id] * (1 + Math.min(4, items + mates.filter((x) => FORGE[x.id] || x.id === 'mg_smith').length)) * 0.8;
  if (m.id === 'mg_quarter') v += 1.4 * items;
  if (m.id === 'mg_elder' && inShop) v += 2 * items;
  if (m.id === 'mg_champion') v += 2.5 * items;
  if (m.id === 'mg_treasurer') v += G.round <= 12 ? 4 : 1;
  if (m.id === 'mg_junk') v += 0.5;
  if (RUNES[m.id] && inShop) v += 2.5 * Math.min(RUNES[m.id], mates.filter((x) => !x.kw.stone).length) + (m.id === 'dw_engraver' ? 4 : 0);
  if (m.id === 'dw_runeguard' && inShop) v += 1.5 * mates.filter((x) => !x.kw.stone).length;
  if (STONE_FANS[m.id]) v += STONE_FANS[m.id] * Math.min(5, stones + 0.5);
  if (m.id === 'dw_ancestor') v += 1.2 * mates.length;
  if (m.id === 'dw_warden') v += P.hp <= 15 ? 6 : 3;
  // 7-й уровень: особые правила
  if (m.id === 'jp_boneking' || m.id === 'jp_cryptlord') v += 1.2 * mates.filter((x) => isSumPayoff(x) || isSummoner(x)).length;
  if (m.id === 'eg_paladin') v += 1.5 * mates.filter((x) => x.kw.shield).length;
  if (m.id === 'sl_grovelady') v += 0.8 * mates.filter((x) => tribeOf(x) === 'sl').length;
  if (m.id === 'ce_scrollkeeper' || m.id === 'ce_firemage') v += 1 + 0.15 * Math.min(20, P.casts || 0);
  if (m.id === 'pe_hoarder') v += G.round <= 13 ? 3 : 1;
  if (m.id === 'po_abyss') v += 1.2 * mates.filter((x) => tribeOf(x) === 'po').length;
  return v;
}
// вещь — на кого надеть: свойство — тому, у кого его нет и кому оно больше даст; Бойцу и любителям вещей — в первую очередь
function itemTarget(G, P, id) {
  const it = ITEM[id];
  if (!it || !P.board.length) return null;
  const great = P.board.find((x) => x.id === 'mg_great');
  const score = (x) => {
    let s = x.atk + x.hp;
    if (it.kw && x.kw[it.kw]) s -= 12;
    if (x.id === 'mg_fighter') s += 8;
    if (CARD[x.id].token) s -= 4;
    if (great) { const i = P.board.indexOf(great), j = P.board.indexOf(x); if (Math.abs(i - j) === 1) s += 4; }
    if (it.kw === 'taunt' || id === 'it_mail' || it.kw === 'thorns') s += x.hp * 0.6 + (x.kw.taunt ? 3 : 0);
    if (it.kw === 'wind' || it.kw === 'shield' || it.kw === 'stealth' || id === 'it_sword') s += x.atk * 0.8 + (x.kw.wind ? 3 : 0) + (x.kw.hunt ? 3 : 0);
    if (it.kw === 'poison') s += x.hp * 0.5 - x.atk * 0.3 + (x.kw.wind ? 4 : 0);
    if (x.kw.stone && (id === 'it_mail' || it.kw === 'taunt')) s += 3;
    return s;
  };
  return P.board.reduce((b, x) => (score(x) > score(b) ? x : b));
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
    case 'p_bless': return 1.6 * left;
    case 'p_sell': return 0.3 * left;
    case 'p_up': return P.tier >= maxTier(G, P) ? 0 : 2.4 * (maxTier(G, P) - P.tier);
    case 'p_armor': return 3;
    case 'g_armor': return 5;
    case 'p_find': return 4 + P.tier * 1.5;
    case 'p_tribe': return 4 + P.tier * 1.5;
    case 'g_golden': return 10 + P.tier * 3;
    case 'g_tier': return P.tier >= 6 ? 0 : 9;
    case 'g_t7': return P.tier >= 5 ? 10 : 6;
    case 'p_war': return 0.8 * Math.max(4, n) + 2;
    case 'g_war': return 2.2 * Math.max(4, n) + 4;
    case 'g_eot': return 1.4 * Math.max(4, n) * Math.min(left, 6);
    case 'g_cry': return 2 + 1.5 * P.board.concat(P.hand).filter((x) => CARD[x.id].fx.play).length + 0.4 * left;
    case 'g_dr': return 2 + 2 * P.board.filter(hasDr).length;
  }
  // Дары фракций (правила версии 11): чем больше существ фракции, тем дороже
  const pk = PERK[id];
  if (pk && pk.tr) {
    const mine = P.board.concat(P.hand).filter((x) => !x.sp && tribeOf(x) === pk.tr);
    const k = mine.length, w = 0.4 + 0.15 * k;
    const cnt = (f) => mine.filter(f).length;
    switch (id) {
      case 'f_gr1': return 0.7 * left * w;
      case 'f_gr2': return 2 + 1.5 * cnt((x) => CARD[x.id].fx.play) + 0.3 * left;
      case 'f_no1': return 4 + 0.3 * left;
      case 'f_no2': return 2 + 1.5 * P.board.filter(hasDr).length;
      case 'f_eg1': return 4 + P.tier;
      case 'f_eg2': return 3 + 2 * P.board.filter((x) => x.kw.reborn).length;
      case 'f_sl1': return 1.6 * left * w;
      case 'f_sl2': return 2 + 1.2 * cnt((x) => CARD[x.id].fx.eot) * Math.min(left, 6);
      case 'f_jp1': return 0.8 * left;
      case 'f_jp2': return 2 + 0.8 * left * w;
      case 'f_az1': return 0.5 * left * w;
      case 'f_az2': return 2 + 2 * cnt((x) => CARD[x.id].fx.gone);
      case 'f_ce1': return 0.6 * left;
      case 'f_ce2': return 1.2 * left * w;
      case 'f_cn1': { const j = jadeOf(P); return 0.4 * left * (j.a + j.h); }
      case 'f_cn2': return 6 + 2 * k;
      case 'f_me1': return 1.2 * left;
      case 'f_me2': return 1.4 * left;
      case 'f_pe1': return 1.0 * left * w;
      case 'f_pe2': return 3 + 2 * k;
      case 'f_in1': return 1.2 * left * w;
      case 'f_in2': return 2 + left * w;
      case 'f_po1': return 0.8 * left;
      case 'f_po2': return 2 + left * w;
      // правила версии 12
      case 'f2_in1': return 1.3 * left * w;
      case 'f2_in2': return 2 + 1.2 * left * (0.3 + 0.2 * P.board.filter((x) => x.kw.hunt).length);
      case 'f2_me1': return 0.9 * left;
      case 'f2_me2': return 2 + 1.6 * left * w;
      case 'f2_cn1': return 0.9 * left * w;
      case 'f2_cn2': return 3 + 2.5 * P.board.filter((x) => x.kw.stone).length;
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
    case 'q_spell': return v8(G) ? 0.9 : pkey(P) === 'hermes' || pkey(P) === 'morrigan' || pkey(P) === 'dagda2' || P.board.some((x) => tribeOf(x) === 'ce') ? 0.6 : 0.15;
    // правила версии 11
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
  }
  if (q.tr) return botFocus(P) === q.tr ? 0.7 : 0.4;
  return 0.5;
}
// реликвии (версия 7): сколько даёт реликвия x этому существу m
function relicValue(G, P, id, lv, m) {
  if (!m) return 0;
  const left = Math.max(1, 16 - G.round), k = RELIC[id].kw;
  if (k && m.kw[k] && id !== 'r_tower') return 0;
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
    case 'r_banner': return 3.5 * lv;
    case 'r_ring': return 1.2 * lv * left;
    // правила версии 11
    case 'r_fang': return 2.5 * lv * (m.kw.wind ? 1.6 : 1);
    case 'r_thief': return 2.4 * lv;
    case 'r_loot': return 0.6 * lv * left;
    case 'r_totem': { const t = tribeOf(m); return 1.6 * lv * P.board.filter((x) => x !== m && tribeOf(x) === t).length; }
    case 'r_skull': return 2 * lv;
    case 'r_lantern': return 0.5 * lv * left;
    case 'r_tower': return 1.8 * lv + (m.kw.taunt ? 0 : 2 + (m.hp > m.atk ? 1 : 0));
    case 'r_crownw': return lv * Math.max(3, P.board.length);
  }
  return 2;
}
function relicBest(G, P, x) {
  let best = null, bv = -1;
  for (const m of P.board) { const v = relicValue(G, P, x.id, x.lv, m) + (CARD[m.id].token ? -3 : 0) + (m.g ? 1 : 0) + (m.atk + m.hp) * 0.02; if (v > bv) { bv = v; best = m; } }
  return { m: best, v: bv };
}
function botChoose(G, P) {
  const c = P.choice, lvl = botProf(P).sk < 0.3 ? 1 : 2, r = gameRng(G);
  // инструмент баланса (tools/balance.js --rand): случайный выбор — чтобы мерить сами Дары, Подвиги и Реликвии, а не выбор бота
  if (typeof __bal !== 'undefined' && __bal.rnd) {
    const ok = c.opts.map((o, i) => i).filter((i) => c.k !== 'boon' || c.opts[i].cost <= P.gold);
    act(G, P.pid, { t: 'choose', i: ok.length ? r.pick(ok) : -1 });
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
function spellValue0(G, P, sp) {
  const n = P.board.length;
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
  }
  return spellValue8(G, P, sp);
}
// заклинания фракций (правила версии 8): оценка — в тех же единицах (+1/+1 одному существу ≈ 2)
const cntB = (P, f) => P.board.filter(f).length;
function spellValue8(G, P, sp) {
  const n = P.board.length, room = RULES.maxBoard - n, t = spellTarget(G, P, sp), tide = G && v10(G) ? Math.min(TIDE_MAX, (P.tide || 0) + (sp.id === 'sp_wave' ? 2 : 1)) : Math.max(1, (G && tideOf(G)) || 1);
  const shopAvg = () => { const l = P.shop.filter((x) => !x.sp); return l.length ? l.reduce((a, x) => a + x.atk + x.hp, 0) / l.length : 0; };
  const fans = (k) => P.board.filter((x) => fxOf(x)[k]).reduce((a, x) => a + (x.g ? 2 : 1), 0);
  switch (sp.id) {
    case 'sp_hymn': return t ? 3 + CARD[t.id].tier * 1.6 * (t.g ? 2 : 1) : 0;
    case 'sp_olympia': return 4 * cntB(P, (x) => tribeOf(x) === 'gr');
    case 'sp_rune': return n ? 4.5 : 0;
    case 'sp_valhalla': return 4 * cntB(P, hasDr);
    case 'sp_ankh': return t ? 3 + (CARD[t.id].atk + CARD[t.id].hp) * (t.g ? 2 : 1) * 0.35 + (hasDr(t) ? 3 : 0) : 0;
    case 'sp_barque': return P.board.filter((x) => tribeOf(x) === 'eg').reduce((a, x) => a + 2 + (x.kw.shield ? 0 : 3 + 0.3 * x.atk), 0);
    case 'sp_apple': return t ? (tribeOf(t) === 'sl' ? 5 : 3) : 0;
    case 'sp_dusk': return 4 * fans('eot') * (1 + moreFrom(G, P.board, 'ne_dusk'));
    case 'sp_cranes': return room ? Math.min(2, room) * 1.5 + 2 * fans('sumR') : 0;
    case 'sp_parade': return Math.min(3, room) * (1.5 + 2 * fans('sumR')) + 2 * (cntB(P, (x) => tribeOf(x) === 'jp') + Math.min(3, room));
    case 'sp_knife': return t ? 2 + goneValue(P, t) : 0;
    case 'sp_altar': return t ? P.board.filter((x) => x !== t).reduce((a, x) => a + (tribeOf(x) === 'az' ? 4 : 2), 0) + goneValue(P, t) + 2 * fans('sacr') - botValue(G, P, t) * 0.5 : 0;
    case 'sp_mistletoe': return (n ? 2 : 0) + 1.5;
    case 'sp_beltane': return 6 + 2 * P.tier;
    case 'sp_pendant': return t ? 2 * Math.max(1, (jadeOf(P).a + jadeOf(P).h) / 2) : 0;
    case 'sp_mandate': return 4 + 2 * cntB(P, (x) => tribeOf(x) === 'cn') + 2 * (jadeOf(P).a + jadeOf(P).h);
    case 'sp_tablet': return G.round <= 10 ? 7 : 4;
    case 'sp_ishtar': return buysLeft(G, P) > 1 && P.hand.length < RULES.maxHand - 1 && P.shop.some((x) => !x.sp) ? 10 : 0;
    case 'sp_lamp': return t ? shopAvg() * 0.5 + 2 * fans('ate') : 0;
    case 'sp_jamshid': return Math.min(P.shop.filter((x) => !x.sp).length, cntB(P, (x) => tribeOf(x) === 'pe')) * (shopAvg() * 0.5 + 2 * fans('ate'));
    case 'sp_samsara': return t ? 5 + CARD[t.id].tier * 1.5 + 2 * fans('morph') : 0;
    case 'sp_shiva': return P.board.filter((x) => tribeOf(x) === 'in').reduce((a, x) => a + (CARD[x.id].tier < 6 ? 5 + CARD[x.id].tier * 1.5 + 2 * fans('morph') : 6), 0);
    case 'sp_conch': return t ? 2 * tide : 0;
    case 'sp_wave': return 2 * tide * cntB(P, (x) => tribeOf(x) === 'po');
  }
  return 0;
}
// цель заклинания на существо: усиления — на самое крупное (Эльфов — яблоко), жертва — на самое ненужное
function spellTarget(G, P, sp) {
  if (sp.item) return itemTarget(G, P, sp.id);
  if (!sp.tg) return null;
  const ok = P.board.filter((m) => sp.tg(P, m));
  if (!ok.length) return null;
  const big = (b) => b.atk + b.hp + (b.kw.wind ? b.atk : 0) + (b.kw.taunt ? 0 : 1);
  const top = (f) => ok.reduce((b, x) => (f(x) > f(b) ? x : b));
  switch (sp.id) {
    case 'sp_hymn': return top((x) => CARD[x.id].tier * (x.g ? 2 : 1));
    case 'sp_rune': return top((x) => (x.kw.taunt ? 5 : 0) - P.board.indexOf(x));
    case 'sp_ankh': return top((x) => (CARD[x.id].atk + CARD[x.id].hp) * (x.g ? 2 : 1) + (hasDr(x) ? 8 : 0) + (x.kw.taunt ? 3 : 0));
    case 'sp_apple': return top((x) => big(x) + (tribeOf(x) === 'sl' ? 6 : 0));
    case 'sp_knife': return top((x) => goneValue(P, x));
    case 'sp_altar': return top((x) => -(botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0)));
    case 'sp_samsara': return top((x) => CARD[x.id].tier + (x.g ? 1 : 0));
  }
  return top(big);
}

// куда поставить существо с Кличем «жертва слева»: правее самого слабого, если его не жалко
function sacSpot(G, P, m) {
  if (!P.board.length) return 0;
  const val = (x) => botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0);
  const w = P.board.slice().sort((a, b) => val(a) - val(b))[0];
  const cheap = CARD[w.id].token || fxOf(w).gone || P.board.length >= 5 || sacPayoff(P) >= 4 || (m.id === 'az_priest' && val(w) < 7);
  return cheap ? P.board.indexOf(w) + 1 : 0;
}

function botTurn(G, P) {
  const { sk, st } = botProf(P);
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
  const pickDisc = () => go({ t: 'pick', u: P.disc.slice().sort((a, b) => val(b) - val(a))[0].u });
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
  // Яйцо Рух держим в руке, пока не подрастёт
  const holdInHand = (m) => m.id === 'ne_egg' && m.atk < 4 * (m.g ? 2 : 1) && P.board.length >= 2 && P.hand.length < RULES.maxHand - 1;

  if (P.disc) pickDisc();
  if (P.choice) botChoose(G, P);
  if (P.disc) pickDisc();
  if (wantUp()) go({ t: 'up' });
  // реликвию — на лучшее для неё существо (если стол пуст — после покупок)
  const wearRelics = () => { while (P.relq && P.relq.length && P.board.length) { const b = relicBest(G, P, P.relq[0]); if (!b.m || !go({ t: 'relic', u: b.m.u })) break; } };
  wearRelics();

  let rolls = 0;
  const maxRolls = Math.round(1 + sk * 4) + (st === 'tempo' || st === 'triple' ? 1 : 0) + (behind() ? 2 : 0);
  for (let guard = 0; guard < 90; guard++) {
    if (P.disc) { pickDisc(); continue; }
    // заклинание в руке (правила версии 5) — применить, если можно
    const hs = P.hand.find((m) => m.sp && !(SPELL[m.id].can && SPELL[m.id].can(P.hand.length >= RULES.maxHand ? Object.assign({}, P, { hand: P.hand.filter((x) => x !== m) }) : P)));
    if (hs && go({ t: 'play', u: hs.u, tg: (spellTarget(G, P, SPELL[hs.id]) || {}).u })) continue;
    // выставить руку (Слияние — на лучшее существо, жертва — правее слабого)
    const playable = P.hand.filter((m) => !m.sp && !holdInHand(m));
    if (playable.length) {
      const m = playable.slice().sort((a, b) => (b.g - a.g) || (val(b) - val(a)))[0];
      const c = CARD[m.id];
      if (c.merge && P.board.length && (P.board.length >= 4 || sk < 0.3)) {
        const host = P.board.slice().sort((a, b) => (b.atk + b.hp + (b.kw.wind ? b.atk : 0)) - (a.atk + a.hp + (a.kw.wind ? a.atk : 0)))[0];
        if (go({ t: 'play', u: m.u, onto: host.u })) continue;
      }
      if (P.board.length < RULES.maxBoard) {
        const at = SAC_LEFT.includes(m.id) && sk >= 0.3 ? sacSpot(G, P, m) : P.board.length;
        if (go({ t: 'play', u: m.u, at })) continue;
      }
    }
    // стол полон: заменить слабое существо, если в руке есть лучше
    if (P.hand.some((m) => !m.sp) && P.board.length >= RULES.maxBoard) {
      const best = P.hand.filter((m) => !m.sp).sort((a, b) => val(b) - val(a))[0];
      const worst = P.board.slice().sort((a, b) => val(a) - val(b))[0];
      if (!CARD[best.id].merge && val(best) > val(worst) + 2) { go({ t: 'sell', u: worst.u }); continue; }
    }
    // заклинание или существо — что выгоднее на золотой
    const sp = spells()[0];
    const canBuy = buysLeft(G, P) > 0; // лимит покупок за ход (правила версии 6)
    const spv = sp && canBuy && P.gold >= buyCost(P, sp, G) && !(SPELL[sp.id].can && SPELL[sp.id].can(P)) ? spellValue(G, P, SPELL[sp.id]) + noise() : -1;
    const mm = mins();
    let bestM = null, bv = -1;
    if (canBuy && P.gold >= buyCost(P) && P.hand.length < RULES.maxHand && mm.length) {
      bestM = mm.slice().sort((a, b) => val(b, true) - val(a, true))[0];
      const worst = P.board.length ? P.board.slice().sort((a, b) => val(a) - val(b))[0] : null;
      const room = P.board.length + P.hand.length < RULES.maxBoard || CARD[bestM.id].merge;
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
  if (o === -1) return G.ghost ? { board: G.ghost.board, tier: G.ghost.tier, hero: G.ghost.hero, pw: G.ghost.pw, tide: v10(G) ? G.ghost.tide || 0 : tideOf(G), ven: v10(G) } : null;
  const Q = playerOf(G, o);
  return Q && Q.board.length ? { board: Q.board, tier: Q.tier, hero: Q.hero, pw: pkey(Q), tide: tideFor(G, Q), ven: v10(G), jade: jadeOf(Q), perk: perkSide(G, Q) } : null;
}
function botArrangeSim(G, P, sk) {
  const opp = oppSideFor(G, P);
  if (!opp) return;
  const r = gameRng(G);
  const mk = (board) => ({ board, tier: P.tier, hero: P.hero, pw: pkey(P), tide: v10(G) ? tideExp(G, P) : tideOf(G), ven: v10(G), rep: goldRep(G), stack: stackRep(G), jade: jadeOf(P), perk: perkSide(G, P) });
  const os = Object.assign({ rep: goldRep(G), stack: stackRep(G) }, opp);
  const seeds = [];
  for (let i = 0; i < (sk >= 0.85 ? 4 : 3); i++) seeds.push(r.int(1e9));
  const score = (board) => {
    let t = 0;
    for (const sd of seeds) {
      const res = runCombat(mk(board), os, sd);
      t += res.w === 0 ? 10 + res.dmg : res.w === 1 ? -10 - res.dmg : 0;
    }
    return t;
  };
  const base = P.board.slice();
  let best = base, bs = score(base);
  const tries = Math.round(4 + 12 * sk);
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

// новые силы героев — когда пользоваться (для жертвы ставим слабейшего крайним левым)
function botPowerOk(G, P) {
  const k = pkey(P);
  // Мауи: брать из витрины стоит, только если там есть что-то ценное; Один и Садко — Раскопки, место в руке
  if (k === 'maui') { const t = P.shop.filter((x) => !x.sp).sort((a, b) => b.atk - a.atk)[0]; return !!t && botValue(G, P, t, true) >= 4 + P.tier; }
  if (k === 'jadeemperor2') return P.board.filter((x) => CARD[x.id].tribe === 'cn').length >= 2;
  if (k !== 'tonatiuh' && k !== 'xochiquetzal') return true;
  const v = (x) => botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0);
  const w = P.board.slice().sort((a, b) => v(a) - v(b))[0];
  if (!w) return false;
  const ok = CARD[w.id].token || fxOf(w).gone || sacPayoff(P) >= 3 || (P.board.length >= 4 && (k === 'tonatiuh' || v(w) <= 7));
  if (!ok) return false;
  if (P.board[0] !== w) act(G, P.pid, { t: 'move', u: w.u, at: 0 });
  return true;
}

// расстановка: сначала те, кто хорошо размениваются (Щит, Возрождение, Посмертие, Ярость), в конце — кто растёт в бою;
// «уничтожает существо слева» — правее самого слабого
function botArrange(G, P) {
  const key = (m) => {
    const fx = CARD[m.id].fx;
    if (fx.friendDie || fx.shieldLost || m.id === 'no_norns' || fx.sum) return 3;
    if (m.kw.shield || m.kw.reborn || hasDr(m) || m.kw.wind || m.kw.split) return 0;
    if (m.kw.taunt) return 2;
    return 1;
  };
  const want = P.board.slice().sort((a, b) => key(a) - key(b) || b.atk - a.atk);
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
