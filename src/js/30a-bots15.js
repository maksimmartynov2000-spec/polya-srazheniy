// ===================== БОТЫ: ВЕРСИЯ ПРАВИЛ 15 =====================
// Постройки (Зодчие), всадники верхом (Наездники), туча (Повелители бури), огонь (Огнепоклонники): сколько что стоит
// в единицах оценки botValue, на кого сажать всадника, куда ставить Постройку.

// кому из карт нужны соседи — такие Постройки ставят рядом с сильными
const BLD_NEAR = { zo_watch: 1, zo_kitchen: 1, zo_bell: 1, zo_bridge: 1, zo_bastion: 1, zo_chapel: 1, zo_ballista: 1, zo_cathedral: 1, dd_castle: 1, dd_beacon: 1, dd_stable: 1 };
// Постройки: вес за каждый этаж, которого можно дождаться, и что даёт сама
const BLD_VAL = { zo_watch: 1.6, zo_kitchen: 1.5, zo_bell: 1.7, zo_bridge: 2.6, zo_bastion: 2.6, zo_chapel: 2.6, zo_dungeon: 4, zo_ballista: 6.5, zo_citadel: 3, zo_cathedral: 6, dd_castle: 2, dd_market: 2.2, dd_crypt: 2, dd_beacon: 1.6, dd_stable: 1.8, zo_fence: 0.4, dd_gatehouse: 1 };
const BLD_FANS = { zo_surveyor: 1.6, zo_master: 2.6, zo_engineer: 1.8, zo_architect: 4 };
// Наездники: кому нужны пары (вес за пару)
const PAIR_FANS = { na_groom: 1.6, na_saddler: 1.4, na_warhorse: 1, na_banner: 2.2, na_chief: 2, na_trainer: 4.5, dd_stable: 1.6 };
const RIDER_VAL = { na_scout: 1.5, na_lancer: 1.5, na_archer: 4.5, na_guard: 6, na_lord: 6, na_first: 9, dd_elkrider: 1.5, dd_jouster: 2.5, dd_drakerider: 4, na_shield: 1.5 };
// Гроза: кто заряжает тучу (зарядов за бой, примерно), кому нужна молния, кто её усиливает (за ход)
const CHARGERS = { bu_spark: 1, bu_pupil: 1, bu_rod: 2.2, bu_wolf: 2, bu_caller: 2, dd_stormcap: 2, dd_thunderjarl: 2, bu_petrel: 3, dd_goblinrod: 2, bu_lord: 2, bu_eternal: 8 };
const BOLT_FANS = { bu_drummer: 2.2, bu_herder: 1.6, bu_rain: 1.4, bu_knight: 1.6, bu_caller: 1.5, bu_queen: 4.5, dd_stormgiant: 3 };
const VOLTERS = { bu_weather: 1, bu_keeper: 2, dd_stormmage: 1.4 };
// Огонь: кто поджигает (сколько врагов, примерно), кому выгоден чужой огонь
const FIRERS = { og_novice: 1.2, og_torch: 1, og_lizard: 1, og_oil: 1.6, og_dancer: 3, og_salam: 1.2, og_bomb: 4, og_bird: 4, og_volcano: 5, og_flame: 3, og_sun: 6, dd_beacon: 1.6, dd_firewyrm: 1.2, dd_pyrewitch: 1.2, dd_arsonist: 4, dd_magmasmith: 1.2 };
const BURN_FANS = { og_candle: 0.9, og_salam: 1, og_ash: 1.4, og_coal: 1, og_alarm: 1.2, og_pyre: 1.6 };

// сколько здоровья и атаки «спрятано» в паре: всадник выходит, когда скакун погиб
const riderRest = (m) => (m.rd ? m.rd.hp * 0.7 + m.rd.atk * 0.4 : 0);
// есть ли у стороны туча: Повелители бури на столе или герой с тучей
const hasStorm = (P, plus) => pkey(P) === 'velimira' || P.board.some((x) => isTribe(x, 'bu')) || !!plus;
// сколько молний за бой ждать
function boltsExp(P, m) {
  let c = 6 + 2 * perkN(P, 'f5_bu1');
  for (const x of m && !P.board.includes(m) ? P.board.concat(m) : P.board) c += (CHARGERS[x.id] || 0) * (x.g ? 2 : 1);
  return Math.min(4, c / (STORM_NEED - (pkey(P) === 'velimira' ? 1 : 0)));
}
const boltPow = (P) => voltOf(P.tier, P.volt) + 2 * perkN(P, 'f5_bu2');
// сколько врагов поджигает стол и с какой силой
const firersOn = (l) => l.reduce((a, x) => a + (FIRERS[x.id] || (x.kw.fire ? 1.2 : 0)) * (x.g ? 1.4 : 1), 0);

// бонус скакуна host для всадника r — в единицах оценки
function mountVal(G, P, host, r) {
  const c = CARD[r.id], left = Math.max(1, 15 - G.round), T = P.tier;
  let v = 0;
  const l = c.allBon ? bonTribes(Object.assign({}, host, { rd: { id: r.id } }), P.board) : tribesOf(CARD[host.id]);
  for (const t of l) {
    if (t === 'gr') v += host.kw.shield || (r.kw && r.kw.shield) ? 0.5 : 1 + 0.8 * host.atk;
    else if (t === 'no') v += host.kw.last ? 0.3 : 1 + 0.6 * host.atk;
    else if (t === 'eg') v += host.kw.regen ? 0.3 : 1 + 0.9 * T;
    else if (t === 'sl') v += Math.min(left, 8) * 1.2;
    else if (t === 'jp') v += 1.6 * T;
    else if (t === 'az') v += 1.8 * T;
    else if (t === 'ne' || t === 'og') v += 1.6 * T;
    else if (t === 'ce') v += Math.min(left, 8) * (0.6 + 0.4 * castPay(P));
    else if (t === 'cn') v += host.kw.stone ? 0.3 : 1 + 0.5 * host.hp;
    else if (t === 'me') v += left > 2 ? 3 : 0.5;
    else if (t === 'pe') v += 1.8 * T;
    else if (t === 'in') v += host.kw.hunt ? 0.3 : 2 + Math.min(left, 8) * 0.4;
    else if (t === 'po') v += 1.6 * tideExp(G, P);
    else if (t === 'gb') v += 6;
    else if (t === 'rb') v += host.kw.stealth ? 0.3 : 1 + 0.4 * host.atk;
    else if (t === 'gi') v += host.kw.big ? 1 + 0.3 * host.atk : 1 + 0.7 * host.atk;
    else if (t === 'va') v += host.kw.thirst ? 0.3 : 2;
    else if (t === 'zo') v += 2.4 * T;
    else if (t === 'na') v += 1 + 0.6 * host.atk;
    else if (t === 'bu') v += 2;
  }
  return v * (c.bonX ? 2 : 1);
}
// на кого посадить всадника: { m, v } — v — сколько это даст сверх пешего (или null)
function bestMount(G, P, r) {
  let b = null;
  const own = (x) => (RIDER_VAL[x.id] || 0) * (x.g ? 2 : 1) + x.atk + x.hp * 0.7; // чего стоит сам всадник
  for (const h of P.board) {
    if (h === r || !canSeat(P.board, h)) continue;
    // сменить всадника на паре — только если новый заметно лучше
    if (h.rd) { const v = own(r) + mountVal(G, P, h, r) - own(h.rd) - mountVal(G, P, h, h.rd); if (v >= 3 && (!b || v > b.v)) b = { m: h, v }; continue; }
    const keep = CARD[h.id].token ? -4 : 0; // жетон скоро уйдёт со стола
    const v = mountVal(G, P, h, r) + keep + (h.atk + h.hp) * 0.08 + (h.id === 'na_warhorse' ? 6 * (h.g ? 2 : 1) : 0) + (h.kw.taunt ? -1 : 0)
      + (h.kw.wind ? r.atk * 0.6 : 0) + (h.kw.big ? r.atk * 0.4 : 0) + (h.kw.last ? r.atk * 0.4 : 0) - (h.kw.poison ? 3 : 0);
    if (!b || v > b.v) b = { m: h, v };
  }
  return b;
}
const pairFan = (P) => P.board.reduce((a, x) => a + (PAIR_FANS[x.id] || 0) * (x.g ? 2 : 1), 0) + 3 * perkN(P, 'f5_na1') + 4 * perkN(P, 'f5_na2');
// садиться ли сейчас: место на столе дорого, пары кому-то нужны или бонус хорош
function wantMount(G, P, r) {
  const b = bestMount(G, P, r);
  if (!b) return null;
  const free = RULES.maxBoard - slotsOf(P.board) + (P.board.includes(r) ? 1 : 0);
  const body = (r.atk + r.hp) * 0.5; // пеший всадник — это ещё одна атака и ещё одна цель
  return b.v + pairFan(P) + (free <= 1 ? 100 : free === 2 ? 4 : 0) > body + 1 ? b : null;
}
// пешие всадники на столе: посадить, если выгодно. go — действие бота
function mountAll(G, P, go) {
  for (let k = 0; k < 7; k++) {
    let done = false;
    for (const r of P.board.filter(isRider)) {
      const b = wantMount(G, P, r);
      if (b && go({ t: 'mount', u: r.u, onto: b.m.u })) { done = true; break; }
    }
    if (!done) return;
  }
}

function botValue15(G, P, m, inShop) {
  const c = CARD[m.id], kw = m.kw || {}, k = m.g ? 2 : 1;
  const mates = P.board.filter((x) => x !== m), left = Math.max(1, 15 - G.round);
  let v = 0;
  // Постройки: не атакуют, зато растут; нужны сильные соседи
  if (kw.build) {
    const f = floorsOf(m), top = Math.min(FL_MAX, f + Math.min(left, 2));
    const near = Math.min(2, mates.filter((x) => !isBuild(x)).length), power = mates.length ? Math.min(3, mates.reduce((a, x) => a + x.atk, 0) / mates.length / Math.max(3, 2 * P.tier)) : 0;
    v += (top - f) * floorHp(m) * 0.6 - (1 + 0.8 * P.tier) - 0.8 * mates.filter(isBuild).length * (mates.filter(isBuild).length >= 3 ? 2 : 1);
    v += (BLD_VAL[m.id] || 1) * k * top * (BLD_NEAR[m.id] ? 0.35 + 0.3 * near + 0.1 * power * near : 0.9) * (c.fx.eot ? Math.min(1.5, left / 5) : 1);
    if (mates.some((x) => BLD_FANS[x.id])) v += 1.5;
    if (slotsOf(mates) && !near) v -= 4;
  }
  const blds = mates.filter(isBuild).length;
  if (BLD_FANS[m.id]) v += BLD_FANS[m.id] * Math.min(3, blds + 0.3) * k * (c.fx.sot ? Math.min(1, left / 5) : 1);
  if (m.id === 'zo_apprentice') v += 2.5 * k * Math.min(1, left / 5);
  if (m.id === 'zo_mason' && inShop) v += blds ? 3.5 : 2;
  if (m.id === 'zo_carter') v += 1.5 * k;
  // всадники: места на столе не занимают, а бонус и атаку дают
  if (kw.ride) {
    const b = bestMount(G, P, m);
    v += (RIDER_VAL[m.id] || 0) * k + (b ? Math.min(6 + P.tier * 1.5, b.v * 0.7) : 0) + 0.8 * pairFan(P) + (slotsOf(mates) >= 5 && b ? 2 + P.tier : 0);
  }
  if (m.rd) v += riderRest(m) + mountVal(G, P, m, m.rd) * 0.8 + (RIDER_VAL[m.rd.id] || 0) + 0.6 * pairFan(P);
  if (PAIR_FANS[m.id]) v += PAIR_FANS[m.id] * Math.min(4, 0.3 + pairsOn(mates).length + 0.5 * mates.concat(P.hand).filter((x) => x !== m && isRider(x)).length) * k * (c.fx.eot ? Math.min(1.3, left / 5) : 1);
  if (m.id === 'na_tamer' && inShop) v += 3 + P.tier * 0.5;
  if (m.id === 'na_herd') v += 3 * k;
  if (m.id === 'na_herdqueen') v += 5 * k * mates.filter(canCarry).length;
  // Гроза
  if (isTribe(m, 'bu') || BOLT_FANS[m.id]) {
    const n = boltsExp(P, m), pow = boltPow(P), old = hasStorm({ board: mates, hero: P.hero, pw: P.pw });
    if (!old) v += Math.min(10, n * pow * 0.25); // первая карта Бури открывает тучу
    v += (CHARGERS[m.id] || 0) * k * (0.5 + pow * 0.06 * (1 + mates.reduce((a, x) => a + (BOLT_FANS[x.id] || 0), 0) * 0.12));
    if (BOLT_FANS[m.id]) v += BOLT_FANS[m.id] * k * Math.min(3, n) * (m.id === 'bu_queen' ? 0.35 * (1 + mates.length) : m.id === 'bu_herder' ? Math.min(1, left / 5) : 1);
    if (VOLTERS[m.id]) v += VOLTERS[m.id] * k * Math.min(left, 6) * 0.55 * Math.min(3, n);
    if (m.id === 'bu_kite' && inShop) v += 1.2 * k * Math.min(2, n);
    if (m.id === 'bu_twin') v += pow * 0.3 * k * Math.min(3, n);
    if (m.id === 'bu_heart') v += pow * 0.6 * Math.min(3, n);
  }
  // Огонь
  const fires = firersOn(mates), fp = 2 + P.tier + 2 * perkN(P, 'f5_og1');
  if (FIRERS[m.id] || kw.fire) v += (FIRERS[m.id] || 1.2) * fp * 0.33 + 0.35 * mates.reduce((a, x) => a + (BURN_FANS[x.id] || 0), 0);
  if (BURN_FANS[m.id]) v += BURN_FANS[m.id] * k * Math.min(6, fires + 0.4) * (['og_candle', 'og_ash'].includes(m.id) ? Math.min(1.2, left / 5) : 1);
  if (m.id === 'og_priest' || m.id === 'og_high') v += (m.id === 'og_high' ? 3.2 : 1.4) * k * Math.min(5, mates.filter((x) => isTribe(x, 'og')).length + (m.id === 'og_high' ? 1 : 0)) * Math.min(1, left / 5);
  if (m.id === 'dd_pyrewitch') v += 0.8 * k * Math.min(left, 6) * 0.5;
  return v;
}

// заклинания новых фракций
function spellValue15(G, P, sp, t) {
  const n = P.board.length, pairs = pairsOn(P.board).length;
  switch (sp.id) {
    case 'sp_scaffold': return t ? 2.5 + (floorsOf(t) < FL_MAX ? floorHp(t) * 0.6 + (BLD_VAL[t.id] || 1) * (t.g ? 2 : 1) : 1) : 0;
    case 'sp_masonry': return n > 1 ? 11 : n ? 6 : 0;
    case 'sp_saddle': return P.hand.length < RULES.maxHand && P.board.some(canCarry) && !pairsFull(P.board) ? 8 + 0.6 * pairFan(P) : 3;
    case 'sp_gallop': return 5.5 * pairs;
    case 'sp_jar': return hasStorm(P) ? 1.4 * 2 * Math.min(3, boltsExp(P)) : 0.5;
    case 'sp_tempest': return (hasStorm(P) ? 1.4 * 3 * Math.min(3, boltsExp(P)) : 0) + 4 * cntB(P, (x) => isTribe(x, 'bu'));
    case 'sp_torch': return t ? 3 + (3 + P.tier) * 0.6 + 0.4 * P.board.reduce((a, x) => a + (BURN_FANS[x.id] || 0), 0) : 0;
    case 'sp_bonfire': return 5.5 * cntB(P, (x) => x.kw.fire);
    case 'sp_bag': return P.hand.length < RULES.maxHand ? 4 + 2.4 * P.tier : 0;
  }
  return 0;
}
// Дары новых фракций (mine — сколько у бота существ этой фракции)
function perkValue15(G, P, id, left, w) {
  switch (id) {
    case 'f5_zo1': return 0.9 * left * (0.3 + 0.4 * P.board.filter(isBuild).length);
    case 'f5_zo2': return 3 + 6 * Math.min(3, P.board.filter(isBuild).length);
    case 'f5_na1': return 2 + 5 * Math.max(1, pairsOn(P.board).length);
    case 'f5_na2': return 3 + 6 * Math.max(1, pairsOn(P.board).length);
    case 'f5_bu1': return 3 + 0.3 * boltPow(P) + 0.2 * left;
    case 'f5_bu2': return 6 + 0.5 * boltPow(P);
    case 'f5_og1': return 2 + 1.1 * firersOn(P.board);
    case 'f5_og2': return 10 + 0.8 * P.board.reduce((a, x) => a + (BURN_FANS[x.id] || 0), 0) + w;
  }
  return 2;
}
// расстановка: Постройки, которым нужны соседи, — между сильнейшими; всадники и огонь — как все
function placeBuilds(want) {
  const near = want.filter((m) => BLD_NEAR[m.id]);
  if (!near.length) return want;
  const rest = want.filter((m) => !BLD_NEAR[m.id]);
  near.sort((a, b) => (BLD_VAL[b.id] || 0) - (BLD_VAL[a.id] || 0));
  const out = rest.slice();
  // первая — между первым и вторым, вторая — между третьим и четвёртым…
  near.forEach((m, i) => out.splice(Math.min(out.length, 1 + i * 3), 0, m));
  return out;
}
