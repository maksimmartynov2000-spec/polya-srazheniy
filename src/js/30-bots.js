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
    + (m.kw.thorns ? 4 : 0) + (m.kw.split ? (m.atk + m.hp) * 0.4 : 0) + (m.kw.stealth ? m.atk * 0.4 : 0) + (m.kw.regen ? 4 : 0) + (m.kw.big ? m.atk * 0.5 : 0)
    + riderRest(m) + (m.kw.build ? 2 * CARD[m.id].tier * floorsOf(m) : 0) + (m.kw.fire ? 4 : 0);
  return v;
}

const BOT_LEVELS = { 1: 'Лёгкий', 2: 'Средний', 3: 'Сильный' };
const BOT_NAMES = ['Ариадна', 'Сигурд', 'Матильда', 'Добрыня', 'Ипполита', 'Гудрун', 'Бертольд', 'Василиса', 'Готфрид', 'Хельга', 'Клотильда', 'Святослав', 'Кассандра', 'Бьорн', 'Освальд', 'Забава',
  'Тибальт', 'Розалинда', 'Эгберт', 'Мелисента'];

// есть ли у двух существ общая фракция (Наёмники не в счёт)
const kin = (a, b) => tribesOf(CARD[a.id]).some((t) => t !== 'ne' && isTribe(b, t));
const fxOf = (m) => CARD[m.id].fx;
// кто призывает существ и кто растёт от призыва (Нежить и другие)
const SUMMONERS = ['jp_kodama', 'jp_kappa', 'jp_kitsune', 'jp_zashiki', 'jp_nekomata', 'jp_tsukumo', 'jp_nue', 'jp_ryujin', 'jp_orochi',
  'nv_ship', 'gb_cart', 'rp_shewolf', 'dd_drowned', 'dd_bonewyrm', 'gr_hydra', 'va_coffin', 'gi_eater'];
const isSummoner = (m) => SUMMONERS.includes(m.id) || (m.dr || []).length > 0;
const isSumPayoff = (m) => !!(fxOf(m).sum || fxOf(m).sumR);
// кто выигрывает от жертв: «После вашей жертвы», герой Тлалок
const isSacPayoff = (m) => !!fxOf(m).sacr;
// «уничтожает существо слева» в начале боя
const KILL_LEFT = ['az_xolotl', 'az_tezcat'];
// Клич «приносит в жертву существо слева»
const SAC_LEFT = ['az_novice', 'az_priest', 'az_tzitzimitl', 'dd_hex', 'dd_woodwitch'];
const DISCOVER = ['ne_carto', 'ne_djinn', 'gr_oracle', 'eg_thoth', 'el_teller'];

// главная фракция стола и руки (без нейтральных и призванных)
function botFocus(P) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { if (m.sp || CARD[m.id].token) continue; for (const t of tribesOf(CARD[m.id])) if (t !== 'ne') cnt[t] = (cnt[t] || 0) + (m.g ? 2 : 1); }
  let best = null, n = 1;
  for (const t of TRIBE_IDS) if ((cnt[t] || 0) > n) { best = t; n = cnt[t]; }
  return best;
}

// сколько дают жертвы: «После вашей жертвы» на столе и Тлалок
function sacPayoff(P, skip) {
  let v = 2 * pwN(P, 'tlaloc');
  const az = P.board.filter((x) => isTribe(x, 'az')).length;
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
  else if (m.id === 'az_jaguar') v = 2 * n * others.filter((x) => isTribe(x, 'az')).length;
  else if (m.id === 'az_pochteca') v = 3 * n;
  else if (m.id === 'az_obsidian') v = others.some((x) => !x.kw.poison) ? 7 * n : 0;
  else if (m.id === 'az_coatlicue') v = 4 * n * others.length;
  return v * k;
}

// новые фракции (15.12.2026): сколько даёт одно заклинание существам «после заклинания»
function castPay(P) {
  let v = 2 * pwN(P, 'dagda');
  const ce = P.board.filter((x) => isTribe(x, 'ce')).length;
  for (const x of P.board) {
    const n = x.g ? 2 : 1;
    if (x.id === 'ce_sprite' || x.id === 'ce_selkie') v += 2 * n;
    else if (x.id === 'ce_hound') v += 2 * n;
    else if (x.id === 'ce_kelpie') v += 3 * n;
    else if (x.id === 'dd_mermaid') v += 5 * n;
    else if (x.id === 'dd_spelldrake') v += (3 + P.tier) * n;
    else if (x.id === 'ce_crow') v += 2 * n * ce;
    else if (x.id === 'ce_horned') v += 2 * n * P.board.length;
  }
  return v;
}
const CAST_FANS = ['ce_sprite', 'ce_hound', 'ce_selkie', 'ce_kelpie', 'ce_crow', 'dd_mermaid', 'dd_spelldrake', 'ce_horned', 'ce_hillgiant', 'ce_archdruid', 'ce_bard', 'ce_bramble', 'ce_sidhe'];
const SPELL_MAKERS = ['rp_wizcat', 'rp_book', 'dd_hex', 'ce_shoemaker', 'ce_runes', 'ce_cauldron'];
const EATERS = { rp_spark: 1, dd_bonewyrm: 1, dd_spelldrake: 1.5, pe_glutton: 1.4, pe_knight: 1.4, pe_mountain: 3, pe_ghoul: 2, pe_serpent: 2, pe_simurgh: 2, pe_manydiv: 1 };
const EAT_FANS = ['pe_light', 'pe_chick', 'rp_hoard', 'pe_whitediv', 'pe_peri'];
// Прилив: кто сильнее от высокого Прилива (вес за ступень), кто его поднимает, кто тратит (Отлив),
// кто растёт, когда он меняется. Капитан и Адмирал — по числу существ (ниже)
const TIDE_PAY = { rp_siren: 1.6, po_crab: 1.4, po_taniwha: 1.2, po_mano: 1.8, po_whale: 1.2, po_volcano: 0.8 };
const TIDE_UP = { po_menehune: 1, po_hee: 1.2, po_waka: 2.5 };
const TIDE_EBB = { po_moo: 1, rp_pearl: 1 };
const TIDE_FAN = { po_mako: 1.2, po_honu: 1.6 };
const TIDE_FALL = { po_honu: 1 }; // Черепаха растёт и от Отлива, Акулёнок — только от подъёма
const tideLike = (x) => TIDE_PAY[x.id] || TIDE_EBB[x.id] || TIDE_FAN[x.id] || x.id === 'po_tiki' || x.id === 'po_kanaloa';
// какой Прилив будет у бота в бою (примерно): сейчас + кто поднимает в конце хода, не выше TIDE_MAX
function tideExp(G, P) {
  let t = P.tide || 0;
  for (const x of P.board) {
    if (x.id === 'po_waka') t += x.g ? 4 : 2;
    t = Math.min(TIDE_MAX, t);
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
  if (kw.poison) v += 3 + c.tier * 0.7;
  if (kw.reborn) v += c.atk * 0.6 + 1;
  if (kw.wind) v += m.atk * 0.8;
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
  const friends = P.board.filter((x) => x !== m && kin(m, x)).length;
  const focus = botFocus(P), mine = !!focus && cardIs(c, focus);
  v += friends * (pf.st === 'tribe' ? 1.5 : pf.sk >= 0.6 ? 1.0 : 0.8);
  if (pf.sk >= 0.6 && G.round >= 4 && mine) v += 2;
  if (pf.st === 'tribe' && G.round >= 3 && mine) v += 2.5;
  // любимая фракция (рейтинговые боты): берёт её с первого хода, если она есть в партии
  if (pf.st === 'tribe' && P.botFav && cardIs(c, P.botFav) && G.round < 3) v += 2.5;
  if (pf.st === 'tempo') v += (m.atk + m.hp) * 0.12;
  // карты «ещё раз» складываются: вторая такая же ценна не меньше первой
  if (['gr_bard', 'no_norns', 'ne_dusk', 'ne_dawn', 'az_mictlan', 'ce_archdruid'].includes(m.id) && P.board.some((x) => x !== m && x.id === m.id)) v += 2;
  if (c.fx.eot && G.round <= 9) v += 1.5;
  if (m.id === 'no_norns') v += 2 * P.board.filter(hasDr).length;
  if (m.id === 'gr_bard') v += P.board.filter((x) => CARD[x.id].fx.play).length;
  if (m.id === 'ne_dusk') v += 1.5 * P.board.filter((x) => CARD[x.id].fx.eot).length;
  if (m.id === 'ne_dawn') v += P.board.filter((x) => CARD[x.id].fx.sot).length;
  if (m.id === 'gr_coach') v += 0.5 * P.board.filter((x) => isTribe(x, 'gr')).length;
  if (m.id === 'gr_pegasus' || m.id === 'gr_athlete') v += P.board.filter((x) => isTribe(x, 'gr')).length;
  // экономика
  if ((m.id === 'gr_midas' || m.id === 'ne_seeker') && G.round <= 9) v += 3 + (pf.st === 'eco' ? 2 : 0);
  // Аббат: от каждого существа с Возрождением
  if (m.id === 'eg_khepri') v += 1.6 * P.board.filter((x) => x !== m && x.kw.reborn).length;
  if (m.id === 'gr_spartan') v += 1.2 * Math.min(2, P.board.filter((x) => x.kw.taunt && !x.kw.thorns).length);
  if (m.id === 'ne_merchant' && G.round <= 5) v += 1;
  // Раскопки — лишняя карта
  if (DISCOVER.includes(m.id)) v += 3 + P.tier * 0.5;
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
  // Маги: заклинания; Драконы: поглощение
  if (CAST_FANS.includes(m.id)) v += 1 + 0.8 * P.board.filter((x) => SPELL_MAKERS.includes(x.id)).length + (pkey(P) === 'morrigan' ? 1.5 : 0);
  if (SPELL_MAKERS.includes(m.id)) v += 1 + 0.5 * castPay(P);
  if (m.id === 'ce_hillgiant' && !inShop) v += 0; else if (m.id === 'ce_hillgiant') v += 2 * (P.casts || 0);
  if (EATERS[m.id]) { const sh = P.shop.filter((x) => !x.sp && x !== m); const avg = sh.length ? sh.reduce((a, x) => a + x.atk + x.hp, 0) / sh.length : 0; v += EATERS[m.id] * Math.min(avg, 4 + 2 * P.tier) * 0.3; }
  if (EAT_FANS.includes(m.id)) v += 1.2 * P.board.filter((x) => EATERS[x.id]).length;
  // Пираты — по Приливу
  if (c.tribe === 'po' && c.fx.eot && G.round <= 11) v += 1.5;
  if (c.tribe === 'po') {
    const te = tideExp(G, P), mates = P.board.filter((x) => x !== m);
    if (TIDE_PAY[m.id]) v += TIDE_PAY[m.id] * (te + 1) - 2;
    if (m.id === 'po_tiki') v += 0.7 * te * (1 + mates.filter((x) => isTribe(x, 'po')).length) - 2;
    if (m.id === 'po_kanaloa') v += (te >= 4 ? 3 : te >= 3 ? 1.5 : 0) * (1 + mates.length) - 2;
    // путь «большой воды» (бой от высокого Прилива) и путь Отлива мешают друг другу
    const high = mates.filter((x) => TIDE_PAY[x.id] || x.id === 'po_tiki' || x.id === 'po_kanaloa').length;
    if (TIDE_EBB[m.id] && high >= 2 && !mates.some((x) => TIDE_FALL[x.id])) v -= 1.5 * high;
    if (TIDE_UP[m.id]) v += (P.tide || 0) >= TIDE_MAX && !mates.some((x) => TIDE_EBB[x.id]) ? -1 : TIDE_UP[m.id] * (0.5 + 0.7 * Math.min(4, mates.filter(tideLike).length));
    if (TIDE_EBB[m.id]) v += TIDE_EBB[m.id] * (mates.filter((x) => TIDE_UP[x.id]).length + 0.6 * mates.filter((x) => TIDE_FAN[x.id]).length + ((P.tide || 0) >= 2 ? 1 : -1));
    if (TIDE_FAN[m.id]) v += TIDE_FAN[m.id] * (TIDE_FALL[m.id] ? 1.5 * mates.filter((x) => TIDE_EBB[x.id]).length : mates.filter((x) => TIDE_UP[x.id]).length + 0.5 * mates.filter((x) => TIDE_EBB[x.id]).length);
  }
  v += botValueNew(G, P, m, inShop) + botValue14(G, P, m, inShop) + botValue15(G, P, m, inShop);
  // Слияние: не занимает места на столе
  if (c.merge && slotsOf(P.board) >= 5) v += 2;
  if (inShop && !m.g) {
    const own = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length;
    v += own >= 2 ? (pf.st === 'triple' ? 13 : 10) : own === 1 ? (pf.st === 'triple' ? 3.5 : 2) : 0;
  }
  return v;
}

// Охота (Оборотни), вещи (Гильдия), Каменная кожа (Гномы), новые существа 7-го уровня
const HUNT_FANS = { iw_hound: 0.8, iw_howler: 0.5, iw_herbal: 1.5, iw_bloodpriest: 1.5, iw_grey: 1.0, iw_wolfking: 1.5 };
const FORGE = { mg_helper: 3, mg_armorer: 3, mg_bladesmith: 6, dd_dwarfsmith: 3, dd_tinker: 5, rp_tinker: 2, mg_client: 4, mg_hall: 6 };
const EQ_FANS = { mg_tailor: 1.6, mg_fighter: 1.5, mg_dealer: 1.5, mg_great: 2.5, mg_appraiser: 1.0 };
const STONE_FANS = { dw_brewer: 1.2, dw_wall: 0.8, dw_forge: 2, dw_mountain: 2, dw_lord: 1.5 };
const RUNES = { rp_mason: 0.6, dw_carver: 1, dw_runemaster: 2, dw_engraver: 1 };
function botValueNew(G, P, m, inShop) {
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
  if (m.id === 'rp_scout' && inShop) v += 1 + (mates.some((x) => ['iw_skinner', 'iw_prince', 'iw_trophy'].includes(x.id)) ? 2 : 0);
  if (m.id === 'iw_skinner' && inShop) v += 2 * Math.min(5, Math.floor(prey / 3));
  if (m.id === 'iw_packlead') v += 1.5 + 0.4 * mates.filter((x) => isTribe(x, 'in')).length;
  if (m.id === 'iw_trophy') v += 1 + 1.6 * Math.min(2, Math.floor(prey / 6)) * Math.min(left, 6) / 3;
  if (m.id === 'iw_prince' && inShop) v += 2 * Math.floor(prey / 5) * (1 + mates.filter((x) => isTribe(x, 'in')).length) * 0.8;
  if (m.id === 'iw_eternal' || m.id === 'iw_bloodbeast') v += 3;
  if (FORGE[m.id]) v += FORGE[m.id] + (mates.some((x) => EQ_FANS[x.id]) ? 1.5 : 0);
  if (m.id === 'mg_smith') v += 1.5 * Math.min(left, 6) * 0.6;
  if (EQ_FANS[m.id]) v += EQ_FANS[m.id] * (1 + Math.min(4, items + mates.filter((x) => FORGE[x.id] || x.id === 'mg_smith').length)) * 0.8;
  if (m.id === 'mg_quarter') v += 1.4 * items;
  if (m.id === 'mg_elder' && inShop) v += 2 * items;
  if (m.id === 'mg_champion') v += 2.5 * items;
  if (m.id === 'mg_treasurer') v += G.round <= 12 ? 4 : 1;
  if (m.id === 'rp_copyist' && inShop) v += 3 * Math.max(0, ...mates.map(eqN));
  if (m.id === 'rp_polish') v += items ? 3 : 0;
  if (RUNES[m.id] && inShop) v += 2.5 * Math.min(RUNES[m.id], mates.filter((x) => !x.kw.stone).length) + (m.id === 'dw_engraver' ? 4 : 0);
  if (m.id === 'dw_runeguard' && inShop) v += 1.5 * mates.filter((x) => !x.kw.stone).length;
  if (STONE_FANS[m.id]) v += STONE_FANS[m.id] * Math.min(5, stones + 0.5);
  if (m.id === 'dw_ancestor') v += 1.2 * mates.length;
  if (m.id === 'dw_warden') v += P.hp <= 15 ? 6 : 3;
  // 7-й уровень: особые правила
  if (m.id === 'jp_boneking' || m.id === 'jp_cryptlord') v += 1.2 * mates.filter((x) => isSumPayoff(x) || isSummoner(x)).length;
  if (m.id === 'eg_paladin') v += 1.5 * mates.filter((x) => x.kw.shield).length;
  v += botValue13(G, P, m, inShop, mates, left);
  if (m.id === 'ce_scrollkeeper' || m.id === 'ce_firemage') v += 1 + 0.15 * Math.min(20, P.casts || 0);
  if (m.id === 'pe_hoarder') v += G.round <= 13 ? 3 : 1;
  if (m.id === 'po_abyss') v += 1.2 * mates.filter((x) => isTribe(x, 'po')).length;
  return v;
}
// версия 13: Последний удар (Северяне), Всходы (Эльфы), кубик (Гоблины), двойные и новые карты
const LAST_FANS = { nv_dog: 1.6, nv_archer: 0.9, nv_mourner: 1.2, nv_smith: 1.8, nv_skald: 2, nv_oath: 2.6 };
const PLANTERS = { el_gardener: 1, el_squirrel: 0.7, el_druid: 2, dd_woodwitch: 1.5 };
const SPROUT_FANS = { el_bee: 1.6, el_water: 1.4, el_spring: 2.4, el_reaper: 2.2, el_prince: 2.6, el_queen: 3, el_lady: 3.5 };
// сколько кубиков за ход или бой бросает карта; кому нужна удача
const DICERS = { gb_brat: 0.3, gb_thief: 0.4, gb_cracker: 0.6, gb_sling: 1, gb_shroom: 1, gb_cart: 0.8, gb_cook: 0.4, gb_rocket: 1.4, gb_banker: 1, gb_catapult: 1, gb_machine: 3, gb_king: 4, dd_tinker: 1, dd_smuggler: 0.4, dd_rider: 1, gb_trick: 1.5 };
const LUCK_FANS = { gb_gambler: 1.6, gb_drum: 2, gb_cheat: 2.4 };
// сколько ещё добавит Всход, когда вырастет (с поправкой на ожидание и на то, что партия может кончиться)
function sproutValue(G, P, m, left) {
  const c = CARD[m.id];
  if (!c.grow) return 0;
  const a = CARD[c.grow.to], n = m.gr || c.grow.n, k = m.g ? 2 : 1;
  if (left < n) return 0;
  const add = (a.atk + a.hp - c.atk - c.hp) * k + (a.kw.includes('wind') ? a.atk * 0.8 * k : 0) + (a.kw.includes('shield') ? a.atk * 0.8 * k : 0) + (a.kw.includes('thorns') ? 3 : 0) + (a.kw.includes('regen') ? 3 : 0) + (Object.keys(a.fx).length ? 10 * k : 0);
  const w = P.hp + (P.armor || 0) <= 12 ? 0.55 : 0.78;
  return add * Math.pow(w, n);
}
function botValue13(G, P, m, inShop, mates, left) {
  const c = CARD[m.id], kw = m.kw || {}, k = m.g ? 2 : 1;
  let v = 0;
  if (kw.last) v += 1 + m.atk * 0.6 + 0.8 * mates.filter((x) => LAST_FANS[x.id]).length;
  const lasts = mates.filter((x) => x.kw.last).length;
  if (LAST_FANS[m.id]) v += LAST_FANS[m.id] * Math.min(5, lasts + 0.5) * k;
  if (m.id === 'nv_queen') v += 1.5 * mates.length * k;
  if (m.id === 'nv_chief') v += m.atk * 1.2 * k;
  if (m.id === 'nv_giant') v += m.atk * 1.2;
  if (c.grow) v += sproutValue(G, P, m, left) + 0.8 * mates.filter((x) => SPROUT_FANS[x.id]).length;
  if (PLANTERS[m.id]) v += PLANTERS[m.id] * (left > 3 ? 3 : 0.5) + 0.8 * mates.filter((x) => SPROUT_FANS[x.id]).length;
  if (SPROUT_FANS[m.id]) v += SPROUT_FANS[m.id] * Math.min(4, mates.filter((x) => x.gr || PLANTERS[x.id]).length);
  const dicers = mates.reduce((a, x) => a + (DICERS[x.id] || 0), 0);
  if (DICERS[m.id]) v += 1 + 0.8 * mates.filter((x) => LUCK_FANS[x.id]).length + 0.7 * DICERS[m.id] * luckSum(mates);
  if (LUCK_FANS[m.id]) v += LUCK_FANS[m.id] * Math.min(4, dicers) * k;
  if (c.luck || m.id === 'gb_fate') v += 1.4 * Math.min(6, dicers);
  if (m.id === 'gb_machine' || m.id === 'gb_king') v += 1.6 * mates.filter((x) => isTribe(x, 'gb')).length * k;
  if (inShop) {
    if (m.id === 'gb_brat') v += 3.5 * k;
    if (m.id === 'gb_cook' && mates.length) v += 7 * k;
    if (m.id === 'rp_joust') v += 4 * (P.cries || 0);
    if (m.id === 'rp_envoy') v += 2 * Object.keys(tribeCount(P)).length;
    if (m.id === 'rp_taxman') v += 2;
    if (m.id === 'rp_book') v += 3 + castPay(P) * 0.5;
    if (m.id === 'rp_mimic') v += 6;
    if (m.id === 'dd_hex') v += 4 + castPay(P);
  }
  if (m.id === 'rp_builder') v += 1.5 * Math.max(0, 6 - P.tier);
  if (m.id === 'rp_squire') v += Math.min(left, 6) * 0.6;
  if (m.id === 'rp_novice' || m.id === 'dd_templar') v += 2.5;
  if (m.id === 'rp_gonf') v += 1.2 * mates.filter((x) => x.kw.shield).length;
  if (m.id === 'rp_inquis') v += 4;
  if (m.id === 'rp_wallgnome') v += 1.6 * mates.filter((x) => x.kw.stone).length;
  if (m.id === 'rp_ferry') v += 1.2 * Math.min(2, mates.filter(isSummoner).length);
  if (m.id === 'rp_picky') v += 2;
  if (m.id === 'rp_soulmaw') v += 5;
  if (m.id === 'rp_mirror') v += 2 + Math.min(4, (P.casts || 0) * 0.3);
  if (m.id === 'rp_arena') { const seen = {}; let ok = 1; for (const x of mates) for (const t of tribesOf(CARD[x.id])) if (t !== 'ne') { if (seen[t]) ok = 0; seen[t] = 1; } v += ok ? 4 * mates.length : 0; }
  return v;
}
// версия 14: Засада (Разбойники), Громадины (Великаны), Кровь и Жажда (Вампиры)
const AMB_FANS = { rb_dog: 2, rb_singer: 1.6, rb_king: 4.5, rb_keeper: 5, rb_fence: 0.8, rb_ataman: 1.5, rb_storm: 3, rb_shadow: 2.5 };
const BIG_FANS = { gi_herder: 1, gi_shepherd: 1.2, gi_cook: 2.4, gi_tailor: 1.6, gi_cloud: 3, gi_king: 5, gi_sky: 3 };
const HEAL_FANS = { va_countess: 1.4, va_singer: 1.5, va_count: 2.6 };
// сколько существ выйдет из Засады за бой и сколько бот держит для этого в руке
const ambCap = (P) => Math.min(6, AMB_MAX + pwN(P, 'reynar2') + perkN(P, 'f4_rb1') + P.board.reduce((a, x) => a + (CARD[x.id].ambX || 0) * (x.g ? 2 : 1), 0));
const ambFan = (P) => P.board.reduce((a, x) => a + (AMB_FANS[x.id] || 0) * (x.g ? 2 : 1), 0) + 2.5 * perkN(P, 'f4_rb2');
// кого бот оставляет в засаде: стол почти полон — лучших по силе; золотых выставляет ради Раскопок
function ambHold(P) {
  if (slotsOf(P.board) < (ambFan(P) ? 4 : 5)) return [];
  return P.hand.filter((m) => isAmb(m) && !m.g).sort((a, b) => b.atk + b.hp - a.atk - a.hp || b.u - a.u).slice(0, ambCap(P));
}
// Кровь: по карману ли боту цена здоровьем и сколько она «стоит» в единицах оценки
const bloodOk = (P, n) => P.hp - n >= 8 && P.hp + (P.armor || 0) - n >= 13;
function bloodPrice(P, n) {
  const pay = P.board.reduce((a, x) => a + (x.id === 'va_servant' ? 2 : x.id === 'va_lady' ? 2 * P.board.filter((y) => isTribe(y, 'va')).length : 0) * (x.g ? 2 : 1), 0) + 8 * perkN(P, 'f4_va2');
  return n * (P.hp >= 24 ? 1.2 : P.hp >= 17 ? 1.8 : 2.8) - pay;
}
function botValue14(G, P, m, inShop) {
  const c = CARD[m.id], kw = m.kw || {}, k = m.g ? 2 : 1;
  const mates = P.board.filter((x) => x !== m), left = Math.max(1, 15 - G.round);
  let v = 0;
  if (kw.big) v += m.atk * 0.55 + 0.7 * mates.reduce((a, x) => a + (BIG_FANS[x.id] || 0), 0) - (slotsOf(P.board) >= 5 ? 1 + 1.6 * P.tier : 1);
  if (kw.amb && inShop) v += 1.5 + 0.8 * Math.min(6, ambFan(P));
  if (AMB_FANS[m.id]) v += AMB_FANS[m.id] * Math.min(ambCap(P) + 1, P.hand.filter(isAmb).length + 0.7) * k * (c.fx.eot ? Math.min(1, left / 5) : 1);
  if (m.id === 'rb_chiefess') v += 4 + 0.5 * ambFan(P);
  if (m.id === 'rb_purse' || m.id === 'rb_robber') v += 2;
  if (m.id === 'rb_brothers') v += 3;
  const bigs = mates.filter(isBig).length;
  if (BIG_FANS[m.id]) v += BIG_FANS[m.id] * Math.min(3, bigs + 0.4) * k * (c.fx.eot ? Math.min(1.2, left / 5) : 1);
  if (m.id === 'gi_goat' && inShop && bigs) v += 3;
  if (m.id === 'gi_slinger') v += 2.5;
  if (m.id === 'gi_stomper') v += 5 * k;
  if (m.id === 'gi_ogre') v += 3;
  const miss = RULES.hp - P.hp, thirst = mates.filter((x) => x.kw.thirst).length;
  if (kw.thirst) v += (miss > 0 ? 1 + Math.min(3, miss * 0.2) : 0.3) + mates.reduce((a, x) => a + (HEAL_FANS[x.id] || 0), 0) * (miss > 0 ? 0.6 : 0.2);
  if (HEAL_FANS[m.id]) v += HEAL_FANS[m.id] * Math.min(3, thirst + (kw.thirst ? 0.8 : 0)) * (miss > 1 ? 1 : 0.3) * k;
  if (m.id === 'va_servant') v += 1.5 + mates.filter((x) => x.id === 'va_queen').length * 2;
  if (m.id === 'va_lady') v += 1.6 * mates.filter((x) => isTribe(x, 'va')).length;
  if (m.id === 'va_nurse' && miss > 0) v += Math.min(4, miss * 0.5);
  if (m.id === 'va_queen') v += P.hp > 10 ? 7 * (1 + mates.filter((x) => isTribe(x, 'va')).length) * Math.min(1, left / 4) * 0.6 : -4;
  if (m.id === 'va_ball') v += 2 * Math.floor(Math.max(0, miss) / 3) * (mates.length + 1) * 0.8;
  if (m.id === 'va_cup' && inShop) v += mates.length ? 5 : 0;
  if (m.id === 'va_first') v += 0.5 * miss;
  if (inShop && c.blood) v += 6 - bloodPrice(P, c.blood);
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
  // Дары фракций: чем больше существ фракции, тем дороже
  const pk = PERK[id];
  if (pk && pk.tr) {
    const mine = P.board.concat(P.hand).filter((x) => !x.sp && isTribe(x, pk.tr));
    const k = mine.length, w = 0.4 + 0.15 * k;
    const cnt = (f) => mine.filter(f).length;
    switch (id) {
      case 'f_gr1': return 0.7 * left * w;
      case 'f_gr2': return 2 + 1.5 * cnt((x) => CARD[x.id].fx.play) + 0.3 * left;
      case 'f_no1': return 4 + 0.35 * left;
      case 'f_no2': return 2 + 2 * P.board.filter((x) => x.kw.last).length;
      case 'f3_gb1': return 1.3 * left;
      case 'f3_gb2': return 3 + 1.6 * cnt((x) => DICERS[x.id] || LUCK_FANS[x.id]);
      case 'f_eg1': return 4 + P.tier;
      case 'f_eg2': return 3 + 2 * P.board.filter((x) => x.kw.reborn).length;
      case 'f_sl1': return 1.0 * left;
      case 'f_sl2': return 2 + 1.8 * left * w;
      case 'f_jp1': return 0.8 * left;
      case 'f_jp2': return 2 + 0.8 * left * w;
      case 'f_az1': return 0.5 * left * w;
      case 'f_az2': return 2 + 2 * cnt((x) => CARD[x.id].fx.gone);
      case 'f_ce1': return 0.6 * left;
      case 'f_ce2': return 1.2 * left * w;
      case 'f_pe1': return 1.0 * left * w;
      case 'f_pe2': return 3 + 2 * k;
      case 'f_po1': return 0.8 * left;
      case 'f_po2': return 2 + left * w;
      case 'f2_in1': return 1.3 * left * w;
      case 'f2_in2': return 2 + 1.2 * left * (0.3 + 0.2 * P.board.filter((x) => x.kw.hunt).length);
      case 'f2_me1': return 0.9 * left;
      case 'f2_me2': return 2 + 1.6 * left * w;
      case 'f2_cn1': return 0.9 * left * w;
      case 'f4_rb1': return 2 + 2 * Math.max(0, P.hand.filter(isAmb).length - 1) + 0.25 * left;
      case 'f4_rb2': return 3 + 4 * Math.min(ambCap(P), P.hand.filter(isAmb).length) + 0.3 * left;
      case 'f4_gi1': return 1.1 * left * (0.4 + 0.5 * P.board.filter(isBig).length);
      case 'f4_gi2': return 4 + 6 * P.board.filter(isBig).length;
      case 'f4_va1': return P.hp < 27 ? 0.6 * left : 1;
      case 'f4_va2': return 2 + 1.2 * left * w + 3 * cnt((x) => CARD[x.id].blood);
      case 'f2_cn2': return 3 + 2.5 * P.board.filter((x) => x.kw.stone).length;
    }
    if (id.startsWith('f5_')) return perkValue15(G, P, id, left, k);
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
    case 'q_amb': return P.hand.concat(P.board).some(isAmb) ? 0.7 : 0.3;
    case 'q_floor': return P.board.filter(isBuild).length >= 2 ? 0.8 : 0.35;
    case 'q_mount': return pairsOn(P.board).length || P.hand.concat(P.board).some(isRider) ? 0.8 : 0.4;
    case 'q_bolt': return hasStorm(P) ? 0.75 : 0.2;
    case 'q_burnt': return firersOn(P.board) > 2 ? 0.75 : 0.3;
    case 'q_bled': return P.hp >= 22 && botFocus(P) === 'va' ? 0.6 : 0.2;
  }
  if (q.tr) return botFocus(P) === q.tr ? 0.7 : 0.4;
  return 0.5;
}
// реликвии: сколько даёт реликвия x этому существу m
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
    case 'r_fang': return 2.5 * lv * (m.kw.wind ? 1.6 : 1);
    case 'r_thief': return 2.4 * lv;
    case 'r_loot': return 0.6 * lv * left;
    case 'r_totem': return 1.6 * lv * P.board.filter((x) => x !== m && kin(m, x)).length;
    case 'r_axe': return 2 + m.atk * 0.6;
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
  return spellValueTr(G, P, sp);
}
// заклинания фракций: оценка — в тех же единицах (+1/+1 одному существу ≈ 2)
const cntB = (P, f) => P.board.filter(f).length;
function spellValueTr(G, P, sp) {
  const n = P.board.length, room = RULES.maxBoard - slotsOf(P.board), t = spellTarget(G, P, sp), tide = Math.min(TIDE_MAX, (P.tide || 0) + (sp.id === 'sp_wave' ? 2 : 1));
  const shopAvg = () => { const l = P.shop.filter((x) => !x.sp); return l.length ? l.reduce((a, x) => a + x.atk + x.hp, 0) / l.length : 0; };
  const fans = (k) => P.board.filter((x) => fxOf(x)[k]).reduce((a, x) => a + (x.g ? 2 : 1), 0);
  switch (sp.id) {
    case 'sp_hymn': return t ? 3 + CARD[t.id].tier * 1.6 * (t.g ? 2 : 1) : 0;
    case 'sp_olympia': return 4 * cntB(P, (x) => isTribe(x, 'gr'));
    case 'sp_rune': return t ? 2 + (t.kw.last ? 0 : 1 + 0.5 * t.atk) : 0;
    case 'sp_valhalla': return 4 * cntB(P, (x) => x.kw.last);
    case 'sp_ankh': return t ? 3 + (CARD[t.id].atk + CARD[t.id].hp) * (t.g ? 2 : 1) * 0.35 + (hasDr(t) ? 3 : 0) : 0;
    case 'sp_barque': return P.board.filter((x) => isTribe(x, 'eg')).reduce((a, x) => a + 2 + (x.kw.shield ? 0 : 3 + 0.3 * x.atk), 0);
    case 'sp_apple': return room > 1 && G.round <= 13 ? 4 + 2 * fans('grown') : 0;
    case 'sp_dusk': return P.board.reduce((a, x) => a + (x.gr ? 5 : 0), 0);
    case 'sp_dice': return n ? 6 + 2 * fans('lucky') : 0;
    case 'sp_jackpot': return 9.5 + luckSum(P.board) * 2 + 2 * fans('lucky');
    case 'sp_cranes': return room ? Math.min(2, room) * 1.5 + 2 * fans('sumR') : 0;
    case 'sp_parade': return Math.min(3, room) * (1.5 + 2 * fans('sumR')) + 2 * (cntB(P, (x) => isTribe(x, 'jp')) + Math.min(3, room));
    case 'sp_knife': return t ? 2 + goneValue(P, t) : 0;
    case 'sp_altar': return t ? P.board.filter((x) => x !== t).reduce((a, x) => a + (isTribe(x, 'az') ? 4 : 2), 0) + goneValue(P, t) + 2 * fans('sacr') - botValue(G, P, t) * 0.5 : 0;
    case 'sp_mistletoe': return (n ? 2 : 0) + 1.5;
    case 'sp_beltane': return 6 + 2 * P.tier;
    case 'sp_lamp': return t ? shopAvg() * 0.5 + 2 * fans('ate') : 0;
    case 'sp_jamshid': return Math.min(P.shop.filter((x) => !x.sp).length, cntB(P, (x) => isTribe(x, 'pe'))) * (shopAvg() * 0.5 + 2 * fans('ate'));
    case 'sp_conch': return t ? 2 * tide : 0;
    case 'sp_hideout': return 2;
    case 'sp_highway': return P.hand.length <= 6 ? 5 + 1.5 * Math.min(6, ambFan(P)) : 0;
    case 'sp_porridge': return t ? 5 : 0;
    case 'sp_growth': return t && room ? 13 + t.atk * 0.5 - (room > 1 ? 0 : 1.5 * P.tier) : 0;
    case 'sp_cup': return t && bloodOk(P, 2) ? 4 - bloodPrice(P, 2) * 0.6 : 0;
    case 'sp_ball': return 4 * cntB(P, (x) => isTribe(x, 'va')) + Math.min(3, RULES.hp - P.hp) * 1.2;
    case 'sp_wave': return 2 * tide * cntB(P, (x) => isTribe(x, 'po'));
  }
  return spellValue15(G, P, sp, t);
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
    case 'sp_rune': return top((x) => (x.kw.last ? -20 : 0) + x.atk + (x.kw.taunt ? 2 : 0));
    case 'sp_ankh': return top((x) => (CARD[x.id].atk + CARD[x.id].hp) * (x.g ? 2 : 1) + (hasDr(x) ? 8 : 0) + (x.kw.taunt ? 3 : 0));
    case 'sp_knife': return top((x) => goneValue(P, x));
    case 'sp_scaffold': return top((x) => (floorsOf(x) < FL_MAX ? 10 + (BLD_VAL[x.id] || 1) * 2 : 0) + CARD[x.id].tier * (x.g ? 2 : 1));
    case 'sp_altar': return top((x) => -(botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0)));
  }
  return top(big);
}

// куда поставить существо с Кличем «жертва слева»: правее самого слабого, если его не жалко
function sacSpot(G, P, m) {
  if (!P.board.length) return 0;
  const val = (x) => botValue(G, P, x) - goneValue(P, x) - (CARD[x.id].token ? 4 : 0);
  const w = P.board.slice().sort((a, b) => val(a) - val(b))[0];
  const cheap = CARD[w.id].token || fxOf(w).gone || slotsOf(P.board) >= 5 || sacPayoff(P) >= 4 || (m.id === 'az_priest' && val(w) < 7);
  return cheap ? P.board.indexOf(w) + 1 : 0;
}

// куда ставить существо из руки: «жертва слева» — правее ненужного, «сосед слева» (Мимик, Храмовник), соседи (Ярл, Трубач) — к лучшему
function playSpot(G, P, m) {
  if (SAC_LEFT.includes(m.id)) return sacSpot(G, P, m);
  if (!P.board.length) return 0;
  const at = (f) => P.board.indexOf(P.board.reduce((b, x) => (f(x) > f(b) ? x : b))) + 1;
  if (m.id === 'rp_mimic') return at((x) => (CARD[x.id].token || CARD[x.id].grown ? -9 : 0) + CARD[x.id].tier + 3 * P.board.filter((y) => y.id === x.id && !y.g).length);
  if (m.id === 'dd_templar') return at((x) => (x.kw.shield ? -50 : 0) + x.atk);
  if (BLD_NEAR[m.id] && P.board.length > 1) { let bi = 1, bs = -1; for (let i = 0; i <= P.board.length; i++) { const l = P.board[i - 1], r = P.board[i], s = (l && !isBuild(l) ? l.atk + l.hp * 0.3 : 0) + (r && !isBuild(r) ? r.atk + r.hp * 0.3 : 0); if (s > bs) { bs = s; bi = i; } } return bi; }
  if (m.id === 'nv_jarl') return at((x) => (x.kw.last ? -50 : 0) + x.atk);
  // Виночерпий — между двумя сильнейшими соседями
  if (m.id === 'va_cup' && P.board.length > 1) { let bi = 1, bs = -1; for (let i = 1; i < P.board.length; i++) { const s = P.board[i - 1].atk + P.board[i].atk; if (s > bs) { bs = s; bi = i; } } return bi; }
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
    // заклинание в руке — применить, если можно
    const hs = P.hand.find((m) => m.sp && !(SPELL[m.id].can && SPELL[m.id].can(P.hand.length >= RULES.maxHand ? Object.assign({}, P, { hand: P.hand.filter((x) => x !== m) }) : P)));
    if (hs && go({ t: 'play', u: hs.u, tg: (spellTarget(G, P, SPELL[hs.id]) || {}).u })) continue;
    // выставить руку (Слияние — на лучшее существо, жертва — правее слабого)
    const keep = sk >= 0.3 ? ambHold(P) : []; // эти сидят в Засаде
    const playable = P.hand.filter((m) => !m.sp && !keep.includes(m));
    if (playable.length) {
      const m = playable.slice().sort((a, b) => (b.g - a.g) || (val(b) - val(a)))[0];
      const c = CARD[m.id];
      if (c.merge && P.board.length && (slotsOf(P.board) >= 4 || sk < 0.3)) {
        const host = P.board.slice().sort((a, b) => (b.atk + b.hp + (b.kw.wind ? b.atk : 0)) - (a.atk + a.hp + (a.kw.wind ? a.atk : 0)))[0];
        if (go({ t: 'play', u: m.u, onto: host.u })) continue;
      }
      if (isRider(m) && sk >= 0.3) { const b = wantMount(G, P, m); if (b && go({ t: 'play', u: m.u, onto: b.m.u })) continue; }
      if (hasRoom(P.board, m)) {
        const at = sk >= 0.3 ? playSpot(G, P, m) : P.board.length;
        if (go({ t: 'play', u: m.u, at })) continue;
      }
    }
    // стол полон: заменить слабое существо, если в руке есть лучше
    if (playable.length && P.board.length && !hasRoom(P.board, playable.slice().sort((a, b) => val(b) - val(a))[0])) {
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
      const room = slotsOf(P.board) + slotsOf(playable) + slotsN(bestM) <= RULES.maxBoard || CARD[bestM.id].merge || (isRider(bestM) && !!bestMount(G, P, bestM)) || (keep.length && isAmb(bestM) && keep.length < ambCap(P));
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
    botPrepPower(G, P);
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
  if (sk >= 0.3) mountAll(G, P, go);
  if (sk >= 0.3) botArrange(G, P);
  if (sk >= 0.55 && P.board.length >= 2) botArrangeSim(G, P, sk);
}

// расстановка пробными боями: варианты (эвристика и её перестановки) против стола следующего соперника
function oppSideFor(G, P) {
  const o = nextOpp(G, P.pid);
  if (o == null) return null;
  // чужая рука не видна: кто сидит в Засаде, бот не знает
  if (o === -1) return G.ghost ? Object.assign({}, G.ghost, { hand: [], place: placeOf(G), round: G.round }) : null;
  const Q = playerOf(G, o);
  return Q && Q.board.length ? Object.assign(fightSide(G, Q), { hand: [], place: placeOf(G), round: G.round }) : null;
}
function botArrangeSim(G, P, sk) {
  const opp = oppSideFor(G, P);
  if (!opp) return;
  const full = sk >= SMART_SK ? { om: omenFight(G), casts: P.casts || 0 } : null; // сильные учитывают и знамения боя
  if (full) opp.om = full.om;
  const r = gameRng(G);
  const mine = Object.assign(fightSide(G, P), { tide: tideExp(G, P), place: placeOf(G), round: G.round }, full);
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

// Лиор: «Припев» повторяет Клич крайнего левого — ставим туда самый дорогой Клич
function botPrepPower(G, P) {
  if (P.used || !activePower(P) || activePower(P).k !== 'sadko2') return;
  const l = P.board.filter((x) => fxOf(x).play && !SAC_LEFT.includes(x.id) && x.id !== 'rp_mimic' && !EATERS[x.id]);
  if (!l.length) return;
  const t = l.reduce((b, x) => (CARD[x.id].tier * (x.g ? 2 : 1) > CARD[b.id].tier * (b.g ? 2 : 1) ? x : b));
  if (P.board[0] !== t) act(G, P.pid, { t: 'move', u: t.u, at: 0 });
}
// силы героев — когда пользоваться (для жертвы ставим слабейшего крайним левым)
function botPowerOk(G, P) {
  const k = activePower(P).k;
  if (k === 'kazimir') return P.hp > 10;
  if (k === 'marika') return P.hand.length <= RULES.maxHand - 3;
  // Мауи: брать из витрины стоит, только если там есть что-то ценное; Один и Садко — Раскопки, место в руке
  if (k === 'maui') { const t = P.shop.filter((x) => !x.sp).sort((a, b) => b.atk - a.atk)[0]; return !!t && botValue(G, P, t, true) >= 4 + P.tier; }
  if (k === 'tonatiuh2') return P.hp > 8;
  if (k === 'eldar') return P.hand.length < RULES.maxHand && ((P.board.some(canCarry) && !pairsFull(P.board)) || slotsOf(P.board) < RULES.maxBoard);
  if (k === 'sadko2') return !SAC_LEFT.includes(P.board[0].id) && P.board[0].id !== 'rp_mimic';
  if (k === 'gretta2') return CARD[P.lastSold].tier >= P.tier - 1 || !!fxOf({ id: P.lastSold }).sell || !!fxOf({ id: P.lastSold }).play;
  if (k === 'kornelia') return P.tier >= 2 && P.gold >= 5;
  // сон: сильнейший из ещё не спавших, если без него стол устоит; двоих сразу не усыпляют
  if (k === 'ivain2') {
    const l = P.board.filter((x) => !x.slept && !isBuild(x) && !CARD[x.id].token), t = l.reduce((a, x) => (a && a.atk + a.hp >= x.atk + x.hp ? a : x), null);
    if (!t || (P.sleep && P.sleep.length) || slotsOf(P.board) < 6 || P.hp + P.armor < 14 || t.atk + t.hp < 7 * P.tier) return false;
    if (P.board[P.board.length - 1] !== t) act(G, P.pid, { t: 'move', u: t.u, at: P.board.length - 1 });
    return true;
  }
  if (k === 'jadwiga') {
    const v2 = (x) => botValue(G, P, x), t = P.board.reduce((b, x) => (v2(x) < v2(b) ? x : b));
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
    if (fx.friendDie || fx.struck || fx.shieldLost || m.id === 'no_norns' || fx.sum || CARD[m.id].lastX || CARD[m.id].luck) return 3;
    if (m.kw.shield || m.kw.reborn || m.kw.last || hasDr(m) || m.kw.wind || m.kw.split) return 0;
    if (m.kw.taunt) return 2;
    if (m.kw.big) return 0.5; // Громадина бьёт двоих — пусть бьёт раньше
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
  want = placeBuilds(want);
  want.forEach((m, i) => { if (P.board[i] !== m) act(G, P.pid, { t: 'move', u: m.u, at: i }); });
}
