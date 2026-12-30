// ===================== БОТ-ПУТЕШЕСТВЕННИК (версия 47) =====================
// Проходит Поход сам: ход таверны — как у сильных ботов, выбор на карте и награды — простыми оценками. В игре не участвует:
// им подбирают силу врагов (tools/trek.js) и проверяют, что поход всегда можно пройти до конца (tests/engine.js).
function giftValue(G, P, x) {
  const late = Math.max(1, 18 - G.round);
  switch (x.k) {
    case 'card': { const c = CARD[x.id]; return c.item ? 4 + 0.8 * P.tier : c.scroll ? 3 : c.spell ? 3.5 : (2.5 + 1.6 * c.tier) * (x.g ? 2.4 : 1) * (c.tier >= P.tier ? 1.15 : 0.7); }
    case 'gold': return 1.6 * x.n;
    case 'coins': return 1.1 * x.n;
    case 'hp': return x.n * (P.hp < 12 ? 2.4 : P.hp < 20 ? 1.4 : 0.6);
    case 'armor': return x.n * (P.hp < 14 ? 1.8 : 0.9);
    case 'all': return P.board.length * (x.a + x.h) * 0.7;
    case 'lead': return (x.a + x.h) * 0.6;
    case 'perk': { const p = PERK[x.id]; return p.bv || perkValue(G, P, x.id); }
    case 'relic': return 6 + 3 * x.lv;
    case 'gild': { const m = strongest(P.board.filter((y) => !y.g && inPool(y.id))); return m ? 5 + CARD[m.id].atk + CARD[m.id].hp : 4; }
    case 'copy': { const m = strongest(P.board); return m ? 5 + 0.35 * (m.atk + m.hp) : 4; }
    case 'kw': return 7 + 0.5 * P.tier;
    case 'tier': return P.tier < 6 ? 11 : 8;
    case 'disc': return P.tier < 6 ? 1.3 * x.n : 0;
    default: return late * 0;
  }
}
// один шаг: true — поход продолжается
function trekStep(G, rnd) {
  const T = G.trek, P = G.players[0], val = (l) => sum(l, (x) => giftValue(G, P, x)), go = (a, i) => act(G, 0, { t: 'trek', a, i });
  if (G.phase === 'over') return false;
  if (G.phase === 'heroes') { act(G, 0, { t: 'hero', id: P.heroOpts[Math.floor(rnd() * P.heroOpts.length)], pw: rnd() < 0.5 ? 1 : 0 }); return true; }
  if (G.phase === 'recruit') { botTurn(G, P); P.ready = true; resolveRound(G); return true; }
  if (T.st === 'land') go('land', Math.floor(rnd() * T.opts.length));
  else if (T.st === 'map') {
    const [row, cs] = trekNext(G), hurt = P.hp + (P.armor || 0) < 14;
    const v = (n) => rnd() * 3 + ({ fight: 2, elite: hurt ? -2 : 3, event: 2.2, shop: T.coins >= 7 ? 3.5 : 0, rest: hurt ? 7 : 2, chest: 5, boss: 0 })[n.k];
    let b = cs[0], bv = -99; for (const c of cs) { const x = v(T.map[row][c]); if (x > bv) { bv = x; b = c; } }
    go('go', b);
  } else if (T.st === 'gift') {
    let b = 0, bv = -99; T.gifts.forEach((x, i) => { const y = val(x.g) * (0.85 + 0.3 * rnd()); if (y > bv) { bv = y; b = i; } });
    go('take', b);
  } else if (T.st === 'shop') {
    for (let k = 0; k < 6; k++) { let b = -1, bv = 0; T.goods.forEach((x, i) => { if (!x.sold && x.cost <= T.coins) { const y = val(x.g) / x.cost; if (y > bv) { bv = y; b = i; } } }); if (b < 0) break; go('buy', b); }
    go('leave');
  }
  return true;
}
function trekBot(opts) {
  const G = trekNew(opts), rnd = rngFrom({ s: (opts.seed ^ 0xB07) >>> 0 }, 's').next;
  G.players[0].botSk = opts.sk || 0.95; G.players[0].botStyle = 'bal';
  for (let i = 0; i < 400 && trekStep(G, rnd); i++) if (opts.each) opts.each(G);
  return G;
}
