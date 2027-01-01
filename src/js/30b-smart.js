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

// Связки: насколько m усиливает тех, кто уже на столе. Их собственная оценка (bv, BV) считается с ним и без него —
// поэтому кузнец дороже, если на столе Портной, а Последний удар — если рядом Королева севера.
let comboBase = { k: null, v: null }; // оценки стола без m — одни на всех, кого примеряем к этому столу
function comboValue(G, P, m) {
  const mates = P.board.filter((x) => x !== m), fs = [];
  for (const x of mates) { const f = CARD[x.id].bv || BV[x.id]; if (f) fs.push([f, x]); }
  if (!fs.length) return 0;
  let key = G.seed + '.' + G.round + '.' + P.pid + '.' + P.hand.length;
  for (const x of mates) key += '.' + x.u + ',' + (x.atk + x.hp);
  const Q = Object.create(P, { board: { value: mates, writable: true } });
  if (comboBase.k !== key) comboBase = { k: key, v: fs.map(([f, x]) => f(cardCtx(G, Q, x))) };
  Q.board = mates.concat([m]);
  let v = 0;
  for (let i = 0; i < fs.length; i++) v += fs[i][0](cardCtx(G, Q, fs[i][1])) - comboBase.v[i];
  return Math.max(-20, v);
}

// поправки к обычной оценке существа (botValue)
function smartValue(G, P, m, inShop) {
  const c = CARD[m.id], kw = m.kw || {};
  const late = Math.max(0, Math.min(1, (G.round - 4) / 8));
  const st = m.atk + m.hp;
  let v = botValue(G, P, m, inShop) + sbias(P, m.id);
  if (sw(P, 'combo')) v += sw(P, 'combo') * comboValue(G, P, m);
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
  const pickDisc = () => { const b = best(P.disc, (m) => (m.sp ? spellValue(G, P, SPELL[m.id]) : val(m, true))); go({ t: 'pick', u: (b ? b.m : P.disc[0]).u }); };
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
      + (P.t7 ? 4 : 0) // с «Ключом от сокровищницы» улучшать дёшево, а цель близко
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
    if (c.merge && P.board.length >= 4) {
      const host = mergeHost(P, m);
      if (host && go({ t: 'play', u: m.u, onto: host.u })) return true;
    }
    if (!hasRoom(P.board, boardMax(P))) return false;
    return go({ t: 'play', u: m.u, at: playSpot(G, P, m) });
  };

  // ради кого-то — самое слабое на столе ({ m, v } или null)
  let weak = null; // оценка стола, пока на нём ничего не изменилось
  const outFor = () => weak || (weak = worst());
  let rolls = 0;
  const maxRolls = Math.round(sw(P, 'rolls') + sw(P, 'rollsL') * phase) + (st === 'tempo' || st === 'triple' ? 1 : 0);
  for (let guard = 0; guard < 120; guard++) {
    weak = null;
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
      const w = hasRoom(P.board, boardMax(P)) ? null : outFor();
      if (w && !CARD[h.m.id].merge && val(h.m) > w.v + 1) { weak = null; if (go({ t: 'sell', u: w.m.u })) continue; }
    }
    // что купить: выигрыш существа — против пустого места или против самых слабых на столе
    const canBuy = buysLeft(G, P) > 0;
    const cost = buyCost(P);
    const taken = P.board.length + inHand.length, room = taken < boardMax(P);
    const need = sw(P, 'need') + sw(P, 'needL') * phase;
    let pick = null, gain = -1, pc = cost; // pick: кого берём (m) и кого ради него продаём (out)
    if (canBuy && P.hand.length < RULES.maxHand) for (const m of mins()) {
      const c = buyCost(P, m, G), bl = bloodOf(m, P);
      if (bl && !bloodOk(P, bl)) continue;
      const v = val(m, true), over = !room;
      const three = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length >= 2;
      // место не нужно: есть свободное, Слияние, тройка или Засада, где ещё есть куда спрятать
      if (!over || CARD[m.id].merge || three || (isAmb(m) && keep.length < ambCap(P))) {
        const g = v - sw(P, 'slot') * P.board.length - sw(P, 'fill') * P.tier;
        if (P.gold >= c && g > gain && g > 0) { pick = { m, out: null }; gain = g; pc = c; }
        continue;
      }
      const w = outFor(), g = w ? v - w.v - need : -1;
      if (g > 0 && g + need * 0.5 > gain && P.gold + sellGold(G, P) >= c) { pick = { m, out: w.m }; gain = g + need * 0.5; pc = c; }
    }
    const sp = canBuy ? P.shop.find((m) => m.sp && P.gold >= buyCost(P, m, G) && usable(m)) : null;
    if (sp) {
      const sv = spellValue(G, P, SPELL[sp.id]) + sbias(P, sp.id), sc = Math.max(1, buyCost(P, sp, G));
      if (sv > sw(P, 'spell') * sc && sv / sc >= (pick ? gain / Math.max(1, pc) : 0) && go({ t: 'buy', u: sp.u, cast: true, tg: aim(sp) })) continue;
    }
    if (pick) {
      if (pick.out && !go({ t: 'sell', u: pick.out.u })) break;
      if (go({ t: 'buy', u: pick.m.u })) continue;
      if (pick.out) continue;
    }
    // жертвы: продать того, чья «Жертва» (или жертвы на столе) дают больше, чем он сам
    if (P.board.length >= 2) {
      const pay = sacPayoff(P);
      const cand = P.board.map((m) => ({ m, gain: goneValue(P, m) + sacPayoff(P, m) + 1.5 - (botValue(G, P, m) - (fxOf(m).gone ? 0.5 * goneValue(P, m) : 0)) * (P.board.length >= 6 ? 0.6 : 1) }))
        .filter((x) => (fxOf(x.m).gone || pay >= 4 || (CARD[x.m.id].token && (pay >= 2 || P.board.length >= 6))) && x.gain > 0).sort((a, b) => b.gain - a.gain)[0];
      if (cand) { go({ t: 'sell', u: cand.m.u }); continue; }
    }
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
    const full = P.board.length + P.hand.filter((m) => !m.sp && !isAmb(m)).length >= boardMax(P), w = P.board.length ? worst().v : 0;
    return full ? b.v - w - sw(P, 'need') - sw(P, 'needL') * phase - sw(P, 'freeze') : b.v - w - sw(P, 'freezeR');
  }
  if (!P.frozen && freezeGain() > 0) go({ t: 'freeze' });
  wearRelics();
  botArrange(G, P);
  if (P.board.length >= 2) botArrangeSim(G, P, sk);
}
