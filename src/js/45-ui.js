// ===================== ИНТЕРФЕЙС: общее =====================
// Хранилище (ключи pan:…), тема, настройки, окна, подсказки, переходы между экранами.

let storeWatch = null; // облако следит, что поменялось (78-cloud-own)
const store = {
  get(k, def) { try { const v = localStorage.getItem('pan:' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('pan:' + k, JSON.stringify(v)); if (storeWatch) storeWatch(k); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('pan:' + k); if (storeWatch) storeWatch(k); } catch (e) { /* нет хранилища */ } },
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
  toastPlace(el);
  clearTimeout(toastTm);
  toastTm = setTimeout(hideToast, ms || 2200);
}
function hideToast() { clearTimeout(toastTm); $('#toast').hidden = true; }
// место подсказки: под верхней строкой экрана, а если там кнопки, поле ввода или золото — ниже, где свободно
function toastPlace(el) {
  el.style.top = el.style.left = el.style.maxWidth = '';
  const box = sheetOpen() ? $('#sheet') : $('#app');
  const tav = sheetOpen() ? null : $('.tav', box); // в таверне — над столом, а не над списком соперников слева
  const bar = sheetOpen() ? null : $('.game .bar, .topbar', box);
  if (tav) { const t = tav.getBoundingClientRect(); el.style.left = t.left + t.width / 2 + 'px'; el.style.maxWidth = Math.min(620, t.width - 20) + 'px'; }
  const base = Math.max(parseFloat(getComputedStyle(el).top) || 12, bar ? bar.getBoundingClientRect().bottom + 8 : 0);
  const w = el.offsetWidth, h = el.offsetHeight, x0 = el.offsetLeft - w / 2, x1 = x0 + w;
  const busy = $$('button, input, textarea, .goldb, .hpb', box).map((b) => b.getBoundingClientRect()).filter((r) => r.width && r.right > x0 && r.left < x1);
  let top = base;
  for (let y = base; y <= innerHeight - h - 12; y += 6) if (!busy.some((r) => r.bottom > y - 4 && r.top < y + h + 4)) { top = y; break; }
  el.style.top = Math.round(top) + 'px';
}

// ---------- окно (sheet) ----------
let sheetClose = null;
function openSheet(html, opts) {
  opts = opts || {};
  hideToast(); // подсказка относилась к тому, что теперь под окном
  const sh = $('#sheet'), veil = $('#veil');
  sh.innerHTML = html;
  sh.hidden = false; veil.hidden = false;
  sh.scrollTop = 0;
  const close = () => {
    if (sheetClose !== close) return;
    sheetClose = null;
    // само окно пропадает сразу, а уходит вниз его копия: следующее окно не ждёт
    sheetGhost(sh, 'sheet-out'); sheetGhost(veil, 'veil-out');
    sh.hidden = true; veil.hidden = true; sh.innerHTML = '';
    if (opts.onClose) opts.onClose();
  };
  sheetClose = close;
  veil.onclick = opts.modal ? null : close;
  $$('[data-close]', sh).forEach((b) => b.addEventListener('click', close));
  return { el: sh, close };
}
function sheetGhost(el, cls) {
  if (el.hidden || !el.isConnected) return;
  const g = el.cloneNode(true), y = el.scrollTop;
  g.removeAttribute('id'); g.removeAttribute('role'); g.setAttribute('aria-hidden', 'true');
  for (const x of g.querySelectorAll('[id]')) x.removeAttribute('id');
  g.classList.add(cls);
  document.body.appendChild(g);
  g.scrollTop = y;
  setTimeout(() => g.remove(), 230);
}
function closeSheet() { if (sheetClose) sheetClose(); }
const sheetOpen = () => !!sheetClose;

function confirmSheet(title, text, yes, onYes, danger) {
  const s = openSheet(`<h2>${esc(title)}</h2><p>${text}</p><div class="acts"><button class="btn sec" data-close>Отмена</button><button class="btn ${danger ? 'danger' : ''}" id="cfYes">${esc(yes)}</button></div>`);
  $('#cfYes').addEventListener('click', () => { s.close(); onYes(); });
}

// номер версии приложения: +1 с каждым обновлением (правила — отдельно, GAME_V)
const APP_VER = 51;

const BACK = '<button type="button" class="back" data-back aria-label="Назад"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>';

// ---------- экраны ----------
const App = { screen: '', ctrl: null, view: null };
function show(screen, html) {
  const same = App.screen === screen; // тот же экран обновился (например, комната) — прокрутку не сбрасываем
  App.screen = screen;
  if (screen !== 'game') for (const d of $$('.turnb')) d.remove(); // «Ход N» не остаётся поверх другого экрана
  const ing = screen === 'game' || screen === 'fight';
  document.body.classList.toggle('ingame', ing);
  bakeTable(); // под всеми экранами — один деревянный стол (43c-table), в бою — арена
  $('#table').className = screen === 'fight' ? 'arena' : '';
  // арена боя рисуется заранее, пока игрок в таверне, — к первому бою она уже готова
  if (screen === 'game' && !same) setTimeout(() => { if (App.screen === 'game' && App.view) bakeArena(arenaOf(App.view).id); }, 1500);
  const app = $('#app');
  const y = window.scrollY;
  app.innerHTML = html;
  if (!same && app.firstElementChild) app.firstElementChild.classList.add('enter');
  window.scrollTo(0, same ? y : 0);
  if (screen === 'menu' && !same && window.__upd) setTimeout(() => window.__upd.tick(), 600); // вышли в меню — можно включить скачанное обновление (95-boot)
  return app;
}
// iPhone с экрана «Домой»: Safari отдаёт странице высоту без строки состояния, а рисует её с самого верха —
// снизу остаётся полоска, которую страница занять не может (её цвет — фон html). Нижний безопасный отступ при этом лишний: убираем (.sgap).
function screenGap() {
  const h = screen.height, d = h - innerHeight;
  document.documentElement.classList.toggle('sgap', navigator.standalone === true && innerWidth === screen.width && d > 20 && d < 80);
}
screenGap();
window.addEventListener('resize', screenGap);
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
// свойства, о которых говорит текст карты: их тоже объясняем (у слов — все падежи)
const KW_STEM = { taunt: /провокаци/, shield: /(^|[^а-яё])щит(а|у|ом|е|ы|ов)?([^а-яё]|$)/, poison: /(^|[^а-яё])яд(а|у|ом)?([^а-яё]|$)/, reborn: /возрождени/, wind: /ярост/, thorns: /(^|[^а-яё])шип(ы|ов|ами|ам)([^а-яё]|$)/,
  split: /расщеплени/, stealth: /скрытност/, regen: /регенераци/, hunt: /(^|[^а-яё])охот(а|у|ой|ы|е)([^а-яё]|$)/, stone: /каменн(ая|ую|ой) кож/ };
const kwInText = (low) => KW_IDS.filter((k) => KW_STEM[k] && KW_STEM[k].test(low));
// чем золотое отличается, кроме чисел (видно и до того, как собрали три)
function goldNote(id) {
  const c = CARD[id];
  if (c.gkw) return `Ещё и ${c.gkw.map((k) => KW[k].name).join(', ')}.`;
  if (!c.gtext && fxCard(c)) return 'Срабатывает ещё раз.';
  const t = cardText(id, 1);
  return t === cardText(id, 0) ? '' : t;
}
function infoHTML(m) {
  const c = CARD[m.id];
  const kws = KW_IDS.filter((k) => m.kw && m.kw[k]);
  const txt = cardText(m.id, m.g);
  let terms = '';
  const low = txt.toLowerCase();
  // что уже объяснено как свойство — вторым разом как термин не повторяем
  const said = new Set(c.spell ? [] : KW_IDS.filter((k) => (m.kw && m.kw[k]) || kwInText(low).includes(k)).map((k) => KW[k].name));
  for (const [t, d, stem] of TERMS) {
    if (said.has(t)) continue;
    if ((stem || t).toLowerCase().split('|').some((x) => low.includes(x)) || (t === 'Посмертие' && (m.dr || []).length) || (t === 'Слияние' && c.merge)) terms += `<p class="kwx"><b>${t}</b> — ${d}</p>`;
  }
  if (c.item) {
    const X = ITEM[c.id];
    return `<div class="info">${cardHTML(m)}<div>`
      + `<h3>${esc(c.name)}</h3><div class="sub">Вещь Гильдии · надевается на существо</div>`
      + `<p class="txt">${esc(X.text)}${X.ta || X.th ? ` Сейчас: <b>+${itemAH(c.id, tierNow()).join('/+')}</b>.` : ''}</p>`
      + (X.kw ? `<p class="kwx"><b>${KW[X.kw].name}</b> — ${KW[X.kw].text}</p>` : '')
      + SETS.filter((x) => x.items.includes(c.id)).map((x) => `<p class="kwx"><b>${esc(x.name)}</b> (${x.items.map((i) => esc(ITEM[i].name)).join(', ')}) — ${esc(x.text)}.</p>`).join('')
      + `<p class="kwx"><b>Отличная вещь</b> — наденьте вторую такую же на то же существо: ещё +${FINE}/+${FINE}.</p>`
      + '<p class="kwx"><b>Вещь</b> — перетащите её на своё существо на столе или нажмите «Надеть». Вещь остаётся с существом навсегда: и в тройке, и в Слиянии. Продали существо — вещь пропала. Вещи куют мастера Гильдии, в витрине их не бывает.</p>'
      + '</div></div>';
  }
  if (c.potion || c.scroll) {
    return `<div class="info">${cardHTML(m)}<div>`
      + `<h3>${esc(c.name)}</h3><div class="sub">${c.potion ? 'Сварено в Котле' : 'Боевой свиток'} · даётся существу</div>`
      + `<p class="txt">${cardFullText(m) || txt}</p>` + kwInText(low).map((k) => `<p class="kwx"><b>${KW[k].name}</b> — ${KW[k].text}</p>`).join('')
      + TERMS.filter(([t]) => t === (c.potion ? 'Зелье' : 'Боевой свиток')).map(([t, d]) => `<p class="kwx"><b>${t}</b> — ${d}</p>`).join('')
      + '<p class="kwx"><b>На существо</b> — перетащите на нужное существо на столе или нажмите «Дать» и выберите.</p></div></div>';
  }
  if (c.spell) {
    return `<div class="info">${cardHTML(m)}<div>`
      + `<h3>${esc(c.name)}</h3><div class="sub">Заклинание${c.tr ? ' ' + esc(TRIBES[c.tr].of) : ''} · уровень ${c.tier} · ${c.cost} ${plural(c.cost, 'золотой', 'золотых', 'золотых')}</div>`
      + `<p class="txt">${txt}</p>` + kwInText(low).map((k) => `<p class="kwx"><b>${KW[k].name}</b> — ${KW[k].text}</p>`).join('') + terms
      + (c.tg ? '<p class="kwx"><b>На существо</b> — перетащите заклинание на нужное существо на столе или нажмите «Применить» и выберите.</p>' : '')
      + (c.tr ? `<p class="kwx"><b>Заклинание фракции</b> — бывает в витрине, только если ${esc(TRIBES[c.tr].name)} есть в партии.</p>` : '')
      + '<p class="kwx"><b>Заклинание</b> — покупается в руку; примените его, когда нужно. В витрине всегда есть заклинание — новое с каждым обновлением.</p>'
      + '</div></div>';
  }
  return `<div class="info">${cardHTML(m)}<div>`
    + `<h3>${esc(c.name)}${m.g ? ' · золотое' : ''}</h3>`
    + `<div class="sub">${esc(tribeTitle(c))}${c.boss ? ' · босс Похода' : c.token ? ' · призванное' : ' · уровень ' + c.tier}</div>`
    + (cardFullText(m) ? `<p class="txt">${cardFullText(m)}</p>` : '<p class="txt muted">Без особых свойств.</p>')
    + kws.concat(kwInText(low).filter((k) => !kws.includes(k))).map((k) => `<p class="kwx"><b>${KW[k].name}</b> — ${KW[k].text}</p>`).join('')
    + terms
    + (m.g || c.token ? '' : `<p class="kwx"><b>Золотое</b> (из трёх одинаковых) — числа вдвое больше. ${goldNote(m.id)}</p>`)
    + (m.g ? '<p class="kwx"><b>Золотое</b> — вдвое сильнее; когда выставляете его на стол, выбираете существо уровнем выше.</p>' : '')
    + '</div></div>';
}
