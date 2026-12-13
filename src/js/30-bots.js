// ===================== БОТЫ =====================
// Три уровня: 1 — лёгкий (покупает почти наугад, поздно улучшает таверну, не расставляет стол),
// 2 — средний (оценивает существ, улучшает таверну по графику, собирает тройки),
// 3 — сильный (держится одной мифологии, вовремя улучшает таверну, замораживает витрину, расставляет стол).
// Боты ходят через ту же act(), что и люди, — сжульничать не могут.

const BOT_LEVELS = { 1: 'Лёгкий', 2: 'Средний', 3: 'Сильный' };
const BOT_NAMES = ['Ариадна', 'Сигурд', 'Нефертари', 'Добрыня', 'Ипполита', 'Гудрун', 'Имхотеп', 'Василиса', 'Ясон', 'Хельга', 'Хатшепсут', 'Святослав', 'Кассандра', 'Бьорн', 'Сенеб', 'Забава'];

function botFocus(P) {
  const cnt = {};
  for (const m of P.board.concat(P.hand)) { const t = CARD[m.id].tribe; cnt[t] = (cnt[t] || 0) + (m.g ? 2 : 1); }
  let best = null, n = 1;
  for (const t of TRIBE_IDS) if ((cnt[t] || 0) > n) { best = t; n = cnt[t]; }
  return best;
}

// сколько стоит существо для этого игрока (чем больше, тем лучше)
function botValue(G, P, m, inShop) {
  const c = CARD[m.id];
  let v = m.atk + m.hp;
  if (m.kw.taunt) v += 1;
  if (m.kw.shield) v += m.atk * 0.8 + 1;
  if (m.kw.poison) v += 4 + c.tier;
  if (m.kw.reborn) v += c.atk * 0.6 + 1;
  if (m.kw.wind) v += m.atk * 0.8;
  if (c.text) v += c.tier * 1.5;
  if (m.g) v += 4;
  v += (m.dr || []).length * 2;
  const friends = P.board.filter((x) => x !== m && CARD[x.id].tribe === c.tribe).length;
  v += friends * (P.bot >= 3 ? 1.5 : 0.8);
  if (P.bot >= 3 && G.round >= 4) {
    const f = botFocus(P);
    if (f && c.tribe === f) v += 4; else if (f && G.round >= 8) v -= 2;
  }
  if (c.fx.eot && G.round <= 9) v += 1.5;
  if (m.id === 'no_norns') v += 2 * P.board.filter(hasDr).length;
  if (m.id === 'gr_bard') v += P.board.filter((x) => CARD[x.id].fx.play).length;
  if (m.id === 'sl_firebird' || m.id === 'sl_vodyanoy' || m.id === 'sl_svyatogor') v += P.board.filter((x) => CARD[x.id].tribe === 'sl').length;
  if (m.id === 'no_jarl') v += P.board.filter(hasDr).length;
  if (m.id === 'gr_pegasus' || m.id === 'gr_athlete') v += P.board.filter((x) => CARD[x.id].tribe === 'gr').length;
  if (m.id === 'sl_domovoy' && G.round <= 6) v += 4;
  if (inShop && !m.g) {
    const own = P.board.concat(P.hand).filter((x) => x.id === m.id && !x.g).length;
    v += own >= 2 ? 10 : own === 1 ? 2 : 0;
  }
  return v;
}

function botTurn(G, P) {
  const lvl = P.bot || 2;
  const r = gameRng(G);
  const noise = () => (lvl === 1 ? r.next() * 8 - 4 : lvl === 2 ? r.next() * 2 - 1 : 0);
  const val = (m, shop) => botValue(G, P, m, shop) + noise();
  const go = (a) => act(G, P.pid, a).ok;
  const curve = lvl === 3 ? [0, 2, 5, 7, 9, 11] : lvl === 2 ? [0, 3, 6, 8, 10, 12] : [0, 4, 8, 11, 13, 15];

  const wantUp = () => {
    if (P.tier >= 6) return false;
    const c = upCost(P);
    if (c > P.gold) return false;
    if (c === 0) return true;
    if (lvl === 1 && r.chance(0.5)) return false;
    if (G.round >= curve[P.tier]) return P.hp > 12 || P.board.length >= 5 || lvl === 3;
    return lvl >= 2 && P.gold - c >= 6;
  };

  if (P.disc) go({ t: 'pick', u: P.disc.slice().sort((a, b) => val(b) - val(a))[0].u });
  if (wantUp()) go({ t: 'up' });

  let rolls = 0;
  const maxRolls = lvl === 3 ? 4 : lvl === 2 ? 2 : 1;
  for (let guard = 0; guard < 60; guard++) {
    if (P.disc) { go({ t: 'pick', u: P.disc.slice().sort((a, b) => val(b) - val(a))[0].u }); continue; }
    // выставить руку
    if (P.hand.length && P.board.length < RULES.maxBoard) {
      const m = P.hand.slice().sort((a, b) => (b.g - a.g) || (val(b) - val(a)))[0];
      go({ t: 'play', u: m.u, at: P.board.length });
      continue;
    }
    // стол полон: заменить слабое существо, если в руке есть лучше
    if (P.hand.length && P.board.length >= RULES.maxBoard) {
      const best = P.hand.slice().sort((a, b) => val(b) - val(a))[0];
      const worst = P.board.slice().sort((a, b) => val(a) - val(b))[0];
      if (val(best) > val(worst) + 2) { go({ t: 'sell', u: worst.u }); continue; }
    }
    // купить
    if (P.gold >= RULES.buy && P.hand.length < RULES.maxHand && P.shop.length) {
      const best = P.shop.slice().sort((a, b) => val(b, true) - val(a, true))[0];
      const worst = P.board.length ? P.board.slice().sort((a, b) => val(a) - val(b))[0] : null;
      const room = P.board.length + P.hand.length < RULES.maxBoard;
      if (room || !worst || val(best, true) > val(worst) + 3) {
        if (lvl === 1 && r.chance(0.12)) break;
        go({ t: 'buy', u: best.u });
        continue;
      }
    }
    // сила героя
    const ps = powerState(G, P);
    if (ps.active && ps.can && (P.gold - ps.cost < RULES.buy || lvl === 3) && (lvl > 1 || r.chance(0.5))) { if (go({ t: 'power' })) continue; }
    // улучшить таверну на остаток
    if (lvl >= 2 && wantUp()) { go({ t: 'up' }); continue; }
    // обновить витрину
    const rc = rollCost(P);
    if (rolls < maxRolls && P.gold >= rc && (P.gold - rc >= RULES.buy || rc === 0)) { go({ t: 'roll' }); rolls++; continue; }
    break;
  }
  // заморозить хорошую витрину, которую не на что купить
  if (lvl === 3 && P.shop.length) {
    const top = Math.max(...P.shop.map((m) => botValue(G, P, m, true)));
    const own = P.board.length ? Math.min(...P.board.map((m) => botValue(G, P, m))) : 0;
    if (top > own + 6 && !P.frozen) go({ t: 'freeze' });
  }
  if (lvl >= 2) botArrange(G, P);
}

// расстановка: сначала те, кто хорошо размениваются (Эгида, Возрождение, Посмертие, Ярость), в конце — кто растёт в бою
function botArrange(G, P) {
  const key = (m) => {
    const fx = CARD[m.id].fx;
    if (fx.friendDie || fx.shieldLost || m.id === 'no_norns') return 3;
    if (m.kw.shield || m.kw.reborn || hasDr(m) || m.kw.wind) return 0;
    if (m.kw.taunt) return 2;
    return 1;
  };
  const want = P.board.slice().sort((a, b) => key(a) - key(b) || b.atk - a.atk);
  want.forEach((m, i) => { if (P.board[i] !== m) act(G, P.pid, { t: 'move', u: m.u, at: i }); });
}
