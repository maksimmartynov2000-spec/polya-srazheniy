// ===================== СИЛЬНЫЕ БОТЫ =====================
// Умение от 0,6 (уровень «Сильный» и верхняя половина рейтингового пула) играет по-своему — smartTurn.
// Чем отличается от обычного хода (botTurn в 30-bots):
//  • решает по выигрышу: что даст покупка против самого слабого на столе, и сравнивает с обновлением витрины;
//  • меняет слабого на сильного одним решением — продал, купил, выставил — и не ждёт полных трёх золотых;
//  • в Раскопках видит пары и тройки; последнее золото тратит на обновление и замораживает находку;
//  • улучшает таверну не по расписанию, а по ходу, золоту, силе стола соперников и здоровью;
//  • ищет расстановку пробными боями против стола следующего соперника (стол человека — с прошлого боя: боты ходят раньше него).
// Числа (SMART, SMART_BIAS в 30c-smart-nums) подобраны партиями ботов: tools/tune.js, проверка — tools/arena.js.
// Боты ходят через act(), как люди; чужих витрин, рук и будущих случайностей не видят.

const SMART_SK = 0.6;
// число из таблицы; P.eps — случайные отклонения, их ставит только подбор (tools/tune.js), в игре их нет
const sw = (P, k) => (P.eps && P.eps[k] !== undefined ? SMART[k] + P.eps[k] : SMART[k]);
const sbias = (P, k) => (SMART_BIAS[k] || 0) + (P.eps && P.eps[k] !== undefined ? P.eps[k] : 0);

// поправки к обычной оценке существа (botValue)
function smartValue(G, P, m, inShop) {
  const c = CARD[m.id], kw = m.kw || {};
  const late = Math.max(0, Math.min(1, (G.round - 4) / 8));
  const st = m.atk + m.hp;
  let v = botValue(G, P, m, inShop) + sbias(P, m.id);
  v += st * (sw(P, 'stat') + sw(P, 'statL') * late) + m.atk * sw(P, 'atk');
  if (kw.taunt) v += sw(P, 'taunt');
  if (kw.shield) v += sw(P, 'shield') * (1 + m.atk * 0.2);
  if (kw.poison) v += sw(P, 'poison') + sw(P, 'poisonL') * late;
  if (kw.reborn) v += sw(P, 'reborn');
  if (kw.wind) v += sw(P, 'wind') * (1 + m.atk * 0.2);
  if (m.g) v += sw(P, 'gold');
  v += c.tier * (sw(P, 'tier') + sw(P, 'tierL') * late);
  if (c.fx.eot || c.fx.sot) v += sw(P, 'grow') * (1 - late) + sw(P, 'growL') * late;
  // двойное существо — как лучшая из двух своих фракций
  if (c.tribe !== 'ne' && !c.token) {
    let bv = -Infinity;
    for (const t of tribesOf(c)) {
      let n = 0;
      for (const x of P.board) if (x !== m && isTribe(x, t)) n++;
      bv = Math.max(bv, sbias(P, 't:' + t) + n * sbias(P, 'f:' + t) + (n >= 3 ? sw(P, 'core') : 0));
    }
    v += bv;
  }
  if (inShop && !m.g) {
    let own = 0;
    for (const x of P.board) if (x.id === m.id && !x.g) own++;
    for (const x of P.hand) if (x.id === m.id && !x.g) own++;
    if (own >= 2) v += sw(P, 'three') + P.tier * sw(P, 'threeT'); else if (own === 1) v += sw(P, 'pair') + sw(P, 'pairL') * late;
  }
  return v;
}

function smartTurn(G, P) {
  const { sk, st } = botProf(P);
  const r = gameRng(G);
  // ошибается в оценке тем больше, чем меньше умение: у 0,6 — почти как обычный бот, у 1 — без ошибок
  const amp = SMART.err * Math.pow((1 - sk) / (1 - SMART_SK), 1.5);
  const err = new Map();    // ошибка в оценке существа — одна на весь ход
  const val = (m, shop) => {
    let e = 0;
    if (amp) { e = err.get(m.u); if (e === undefined) { e = (r.next() * 2 - 1) * amp; err.set(m.u, e); } }
    return smartValue(G, P, m, shop) + e;
  };
  const go = (a) => act(G, P.pid, a).ok;
  const best = (l, f) => { let b = null, bv = -Infinity; for (const x of l) { const v = f(x); if (v > bv) { bv = v; b = x; } } return b ? { m: b, v: bv } : null; };
  const mins = () => P.shop.filter((m) => !m.sp);
  const worst = () => { const w = best(P.board, (m) => -val(m)); return w ? { m: w.m, v: -w.v } : null; };
  const pickDisc = () => go({ t: 'pick', u: best(P.disc, (m) => val(m, true)).m.u });
  const phase = Math.max(0, Math.min(1, (G.round - 4) / 8));

  // насколько мой стол силён рядом с соперниками: 1 — как у всех
  let others = 0, on = 0;
  for (const q of G.players) if (q.alive && q !== P) { others += boardPow(q.board); on++; }
  const ratio = () => (on && others > 0 ? Math.min(2, boardPow(P.board) / (others / on)) : 1);
  const hp = () => P.hp + (P.armor || 0);

  // улучшать ли таверну: ход против обычного для этого уровня, сколько золота останется, сила стола, здоровье
  const upScore = () => {
    if (upLock(G, P)) return -99;
    const c = upCost(P, G);
    if (c > P.gold) return -99;
    if (c === 0) return 99;
    return G.round - sw(P, 'up' + P.tier) + 0.5 + sw(P, 'upGold') * (P.gold - c - 2) + sw(P, 'upPow') * (ratio() - 1) - (hp() <= 12 ? sw(P, 'upLow') : 0)
      + (st === 'eco' ? 0.8 : st === 'tempo' ? -0.8 : 0);
  };
  const usable = (sp, inHand) => { // можно ли применить заклинание сейчас
    const s = SPELL[sp.id];
    if (!s.can) return true;
    const P1 = inHand && P.hand.length >= RULES.maxHand ? Object.assign({}, P, { hand: P.hand.filter((x) => x !== sp) }) : P;
    return !s.can(P1);
  };
  const aim = (sp) => (spellTarget(G, P, SPELL[sp.id]) || {}).u;
  const wearRelics = () => { while (P.relq && P.relq.length && P.board.length) { const b = relicBest(G, P, P.relq[0]); if (!b.m || !go({ t: 'relic', u: b.m.u })) break; } };

  for (let j = 0; j < 4 && (P.choice || P.disc); j++) { if (P.disc) pickDisc(); if (P.choice) botChoose(G, P); }
  if (P.disc) pickDisc();
  if (upScore() > 0) go({ t: 'up' });
  wearRelics();

  // выставить существо из руки: Слияние — на крупное, «жертва слева» — правее ненужного
  const playMinion = (m) => {
    const c = CARD[m.id];
    if (c.merge && P.board.length && slotsOf(P.board) >= 4) {
      const host = best(P.board, (x) => x.atk + x.hp + (x.kw.wind ? x.atk : 0)).m;
      if (go({ t: 'play', u: m.u, onto: host.u })) return true;
    }
    if (isRider(m)) { const b = wantMount(G, P, m); if (b && go({ t: 'play', u: m.u, onto: b.m.u })) return true; }
    if (!hasRoom(P.board, m)) return false;
    return go({ t: 'play', u: m.u, at: playSpot(G, P, m) });
  };

  // ради кого-то на k мест: самые слабые на столе, чьих мест хватит ({ list, v } или null)
  let ranked = null; // оценки стола, пока на нём ничего не изменилось
  const outFor = (k) => {
    if (k <= 0) return { list: [], v: 0 };
    const l = ranked || (ranked = P.board.map((m) => ({ m, v: val(m) })).sort((a, b) => a.v - b.v));
    if (k === 1) return l.length ? { list: [l[0].m], v: l[0].v } : null;
    const big = l.find((x) => isBig(x.m)), two = l.slice(0, 2);
    if (two.length === 2 && (!big || two[0].v + two[1].v < big.v)) return { list: two.map((x) => x.m), v: two[0].v + two[1].v };
    return big ? { list: [big.m], v: big.v } : null;
  };
  let rolls = 0;
  const maxRolls = Math.round(sw(P, 'rolls') + sw(P, 'rollsL') * phase) + (st === 'tempo' || st === 'triple' ? 1 : 0);
  for (let guard = 0; guard < 120; guard++) {
    ranked = null;
    if (P.disc) { pickDisc(); continue; }
    if (P.choice) { botChoose(G, P); continue; }
    const hs = P.hand.find((m) => m.sp && usable(m, true));
    if (hs && go({ t: 'play', u: hs.u, tg: aim(hs) })) continue;
    // рука — на стол: золотые первыми (Раскопки), дальше по ценности
    const keep = ambHold(P); // эти сидят в Засаде
    const inHand = P.hand.filter((m) => !m.sp && !keep.includes(m));
    if (inHand.length) {
      const h = best(inHand, (m) => val(m) + (m.g ? 100 : 0));
      if (playMinion(h.m)) continue;
      const w = outFor(slotsOf(P.board) + slotsN(h.m) - RULES.maxBoard), hv = val(h.m);
      if (w && w.list.length && !CARD[h.m.id].merge && hv > w.v + 1) { ranked = null; if (!w.list.some((m) => !go({ t: 'sell', u: m.u }))) continue; }
    }
    // что купить: выигрыш существа — против пустого места или против самых слабых на столе
    const canBuy = buysLeft(G, P) > 0;
    const cost = buyCost(P);
    const taken = slotsOf(P.board) + slotsOf(inHand), room = taken < RULES.maxBoard;
    const need = sw(P, 'need') + sw(P, 'needL') * phase;
    let pick = null, gain = -1, pc = cost; // pick: кого берём (m) и кого ради него продаём (out)
    if (canBuy && P.hand.length < RULES.maxHand) for (const m of mins()) {
      const c = buyCost(P, m, G), bl = bloodOf(m, P);
      if (bl && !bloodOk(P, bl)) continue;
      const v = val(m, true), over = taken + slotsN(m) - RULES.maxBoard;
      const three = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length >= 2;
      // место не нужно: есть свободное, Слияние, тройка или Засада, где ещё есть куда спрятать
      if (over <= 0 || CARD[m.id].merge || three || (isRider(m) && P.board.some(canCarry)) || (isAmb(m) && keep.length < ambCap(P))) {
        const g = v - sw(P, 'slot') * P.board.length - sw(P, 'fill') * P.tier;
        if (P.gold >= c && g > gain && g > 0) { pick = { m, out: [] }; gain = g; pc = c; }
        continue;
      }
      const w = outFor(over), g = w ? v - w.v - need : -1;
      if (g > 0 && g + need * 0.5 > gain && P.gold + sum(w.list, (x) => sellGold(G, P, x)) >= c) { pick = { m, out: w.list }; gain = g + need * 0.5; pc = c; }
    }
    const sp = canBuy ? P.shop.find((m) => m.sp && P.gold >= buyCost(P, m, G) && usable(m)) : null;
    if (sp) {
      const sv = spellValue(G, P, SPELL[sp.id]) + sbias(P, sp.id), sc = Math.max(1, buyCost(P, sp, G));
      if (sv > sw(P, 'spell') * sc && sv / sc >= (pick ? gain / Math.max(1, pc) : 0) && go({ t: 'buy', u: sp.u, cast: true, tg: aim(sp) })) continue;
    }
    if (pick) {
      if (pick.out.some((m) => !go({ t: 'sell', u: m.u }))) break;
      if (go({ t: 'buy', u: pick.m.u })) continue;
      if (pick.out.length) continue;
    }
    // жертвы: продать того, чья «Жертва» (или жертвы на столе) дают больше, чем он сам
    if (P.board.length >= 2) {
      const pay = sacPayoff(P);
      const cand = P.board.map((m) => ({ m, gain: goneValue(P, m) + sacPayoff(P, m) + 1.5 - (botValue(G, P, m) - (fxOf(m).gone ? 0.5 * goneValue(P, m) : 0)) * (slotsOf(P.board) >= 6 ? 0.6 : 1) }))
        .filter((x) => (fxOf(x.m).gone || pay >= 4 || (CARD[x.m.id].token && (pay >= 2 || slotsOf(P.board) >= 6))) && x.gain > 0).sort((a, b) => b.gain - a.gain)[0];
      if (cand) { go({ t: 'sell', u: cand.m.u }); continue; }
    }
    botPrepPower(G, P);
    const ps = powerState(G, P);
    if (ps.active && ps.can && botPowerOk(G, P) && go({ t: 'power' })) continue;
    if (upScore() + sw(P, 'upRest') > 0 && go({ t: 'up' })) continue;
    // обновить витрину: пока хватает на покупку после обновления; последнее золото — тоже, если замораживать нечего
    const rc = rollCost(P), can = P.gold >= rc && buysLeft(G, P) > 0;
    if (can && rolls < maxRolls && (rc === 0 || P.gold - rc >= cost - (room ? 0 : 1))) { go({ t: 'roll' }); rolls++; continue; }
    if (rc === 0 && rolls < maxRolls + 6 && go({ t: 'roll' })) { rolls++; continue; }
    if (P.gold >= rc && rolls < maxRolls + 4 && freezeGain() < 0) { go({ t: 'roll' }); rolls++; continue; }
    break;
  }
  // стоит ли заморозить витрину: есть ли в ней то, что на следующем ходу захочется купить
  function freezeGain() {
    const b = best(mins(), (m) => val(m, true));
    if (!b) return -1;
    const full = slotsOf(P.board) + slotsOf(P.hand.filter((m) => !m.sp && !isAmb(m))) >= RULES.maxBoard, w = P.board.length ? worst().v : 0;
    return full ? b.v - w - sw(P, 'need') - sw(P, 'needL') * phase - sw(P, 'freeze') : b.v - w - sw(P, 'freezeR');
  }
  if (!P.frozen && freezeGain() > 0) go({ t: 'freeze' });
  wearRelics();
  mountAll(G, P, go);
  botArrange(G, P);
  if (P.board.length >= 2) botArrangeSim(G, P, sk);
}
