// ===================== ИНТЕРФЕЙС: общее =====================
// Хранилище (ключи pan:…), тема, настройки, окна, подсказки, переходы между экранами.

const store = {
  get(k, def) { try { const v = localStorage.getItem('pan:' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('pan:' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('pan:' + k); } catch (e) { /* нет хранилища */ } },
};

const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

const SET = Object.assign({ theme: 'auto', bots: 2, speed: 1, name: '', sound: true }, store.get('settings', {}));
function saveSettings() { store.set('settings', SET); store.set('theme', SET.theme); }
function applyTheme() {
  const t = SET.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

let toastTm = 0;
function toast(text, ms) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTm);
  toastTm = setTimeout(() => { el.hidden = true; }, ms || 2200);
}

// ---------- окно (sheet) ----------
let sheetClose = null;
function openSheet(html, opts) {
  opts = opts || {};
  const sh = $('#sheet'), veil = $('#veil');
  sh.innerHTML = html;
  sh.hidden = false; veil.hidden = false;
  sh.scrollTop = 0;
  const close = () => {
    if (sheetClose !== close) return;
    sheetClose = null;
    sh.hidden = true; veil.hidden = true; sh.innerHTML = '';
    if (opts.onClose) opts.onClose();
  };
  sheetClose = close;
  veil.onclick = opts.modal ? null : close;
  $$('[data-close]', sh).forEach((b) => b.addEventListener('click', close));
  return { el: sh, close };
}
function closeSheet() { if (sheetClose) sheetClose(); }
const sheetOpen = () => !!sheetClose;

function confirmSheet(title, text, yes, onYes, danger) {
  const s = openSheet(`<h2>${esc(title)}</h2><p>${text}</p><div class="acts"><button class="btn sec" data-close>Отмена</button><button class="btn ${danger ? 'danger' : ''}" id="cfYes">${esc(yes)}</button></div>`);
  $('#cfYes').addEventListener('click', () => { s.close(); onYes(); });
}

const BACK = '<button type="button" class="back" data-back aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>';

// ---------- экраны ----------
const App = { screen: '', ctrl: null, view: null };
function show(screen, html) {
  const same = App.screen === screen; // тот же экран обновился (например, комната) — прокрутку не сбрасываем
  App.screen = screen;
  document.body.classList.toggle('ingame', screen === 'game' || screen === 'fight');
  const app = $('#app');
  const y = window.scrollY;
  app.innerHTML = html;
  window.scrollTo(0, same ? y : 0);
  return app;
}
function onBack(el, fn) { $$('[data-back]', el).forEach((b) => b.addEventListener('click', fn)); }

function tribeName(t) { return TRIBES[t] ? TRIBES[t].name : ''; }
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

// подробности о существе (окно)
function infoHTML(m) {
  const c = CARD[m.id];
  const kws = KW_IDS.filter((k) => m.kw && m.kw[k]);
  const txt = cardText(m.id, m.g);
  let terms = '';
  const low = txt.toLowerCase();
  for (const [t, d, stem] of TERMS) {
    if (low.includes((stem || t).toLowerCase()) || (t === 'Посмертие' && (m.dr || []).length) || (t === 'Слияние' && c.merge)) terms += `<p class="kwx"><b>${t}</b> — ${d}</p>`;
  }
  if (c.item) {
    const X = ITEM[c.id];
    return `<div class="info">${cardHTML(m)}<div>`
      + `<h3>${esc(c.name)}</h3><div class="sub">Вещь Гильдии · надевается на существо</div>`
      + `<p class="txt">${esc(X.text)}</p>`
      + (X.kw ? `<p class="kwx"><b>${KW[X.kw].name}</b> — ${KW[X.kw].text}</p>` : '')
      + '<p class="kwx"><b>Вещь</b> — перетащите её на своё существо на столе или нажмите «Надеть». Вещь остаётся с существом навсегда: и в тройке, и в Слиянии. Продали существо — вещь пропала (если на столе нет Старьёвщика). Вещи куют мастера Гильдии, в витрине их не бывает.</p>'
      + '</div></div>';
  }
  if (c.spell) {
    return `<div class="info">${cardHTML(m)}<div>`
      + `<h3>${esc(c.name)}</h3><div class="sub">Заклинание${c.tr ? ' ' + esc(TRIBES[c.tr].of) : ''} · уровень ${c.tier} · ${c.cost} ${plural(c.cost, 'золотой', 'золотых', 'золотых')}</div>`
      + `<p class="txt">${txt}</p>` + terms
      + (c.tg ? '<p class="kwx"><b>На существо</b> — перетащите заклинание на нужное существо на столе или нажмите «Применить» и выберите.</p>' : '')
      + (c.tr ? `<p class="kwx"><b>Заклинание фракции</b> — бывает в витрине, только если ${esc(TRIBES[c.tr].name)} есть в партии.</p>` : '')
      + (App.view && (App.view.v || 0) >= 5 ? ((App.view.v || 0) >= 8 ? '<p class="kwx"><b>Заклинание</b> — покупается в руку; примените его, когда нужно. В витрине всегда есть одно заклинание — новое каждый ход (обновление меняет только существ).</p>' : '<p class="kwx"><b>Заклинание</b> — покупается в руку; примените его, когда нужно. Бывает в витрине не всегда.</p>') : '<p class="kwx"><b>Заклинание</b> — действует сразу при покупке и в руку не попадает. Бывает в витрине не всегда.</p>')
      + '</div></div>';
  }
  return `<div class="info">${cardHTML(m)}<div>`
    + `<h3>${esc(c.name)}${m.g ? ' · золотое' : ''}</h3>`
    + `<div class="sub">${tribeName(c.tribe)}${c.token ? ' · призванное' : ' · уровень ' + c.tier}</div>`
    + (cardFullText(m) ? `<p class="txt">${cardFullText(m)}</p>` : '<p class="txt muted">Без особых свойств.</p>')
    + kws.map((k) => `<p class="kwx"><b>${KW[k].name}</b> — ${KW[k].text}</p>`).join('')
    + terms
    + (m.g ? '<p class="kwx"><b>Золотое</b> — вдвое сильнее; когда выставляете его на стол, выбираете существо уровнем выше.</p>' : '')
    + '</div></div>';
}
