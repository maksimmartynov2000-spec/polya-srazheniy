// ===================== УКАЗАТЕЛИ ПО ДАННЫМ =====================
// CARD — существа, призванные и заклинания по id; POOL_IDS — кто входит в общий пул (без призванных и заклинаний).

const CARD = {};
// у всех карт — один и тот же набор полей (чего нет — undefined): бой спрашивает о признаках тысячи раз, и так он быстрее
const CARD_KEYS = {};
for (const c of CARD_LIST) for (const k in c) CARD_KEYS[k] = undefined;
CARD_LIST.forEach((c, i) => { c = CARD_LIST[i] = Object.assign({}, CARD_KEYS, c); c.kw = c.kw || []; c.fx = c.fx || {}; CARD[c.id] = c; });
// заклинания — тоже в CARD (их показывают те же витрина и окна), но с пометкой spell
// заклинанию на существо нужна подходящая цель на столе: проверка — в can, как у остальных условий
for (const sp of SPELL_LIST) if (sp.tg) {
  const c0 = sp.can;
  sp.can = (P) => (c0 && c0(P)) || (P.board.some((m) => sp.tg(P, m)) ? '' : sp.tgWhy || (P.board.length ? 'Нет подходящего существа' : 'Нужно существо на столе'));
}
for (const sp of SPELL_LIST) { Object.assign(sp, { spell: true, tribe: 'sp', atk: 0, hp: 0, kw: [], fx: {} }); CARD[sp.id] = sp; }
const SPELL = {};
for (const sp of SPELL_LIST) SPELL[sp.id] = sp;
// в пуле и существа 7-го уровня: этот уровень открыт не всем (maxTier в 20-game)
const POOL_IDS = CARD_LIST.filter((c) => !c.token).map((c) => c.id);

// есть ли у существа Посмертие (своё или полученное)
function hasDr(m) { return !!(CARD[m.id].fx.dr || (m.dr && m.dr.length)); }

// Золотое существо: его срабатывающие эффекты срабатывают ещё раз с теми же числами; остальные числа {k} — вдвое
// свойства карты; у золотой — ещё и её золотые (gkw)
const cardKw = (id, g) => { const c = CARD[id]; return g && c.gkw ? c.kw.concat(c.gkw) : c.kw; };
const fxCard = (c) => Object.keys(c.fx).length > 0;

// текст карты с учётом золота
function cardText(id, golden) {
  const c = CARD[id];
  if (golden && c.gtext) return c.gtext;
  if (golden && c.gkw) return (c.text || '') + `<i>Золотое: ещё и ${c.gkw.map((k) => KW[k].name).join(', ')}.</i>`;
  if (golden && fxCard(c)) return (c.text || '').replace(/\{(\d+)\}/g, (_, k) => k) + ' <i>Золотое: срабатывает ещё раз.</i>';
  return (c.text || '').replace(/\{(\d+)\}/g, (_, k) => String(golden ? 2 * k : +k));
}

const HERO = {};
for (const h of HERO_LIST) HERO[h.id] = h;
