// ===================== МОДУЛЬ НА ЭКРАНЕ: Подвиги, Дары, Знамения =====================
// Кнопка «Подвиг и Дары» в верхней строке (только когда модуль включён): прогресс Подвига; нажатие — сводка.
// Окно выбора (Подвиг на 3-м ходу, Дары на 6-м и 9-м) — как Раскопки: можно свернуть, вернуться — «К выбору».
// Знамение партии показывается окном в начале партии (один раз) и есть в сводке и в меню.

Object.assign(GLYPH, {
  i_quest: '<path d="M12 6h22a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H14" class="fo"/><path d="M12 6a4 4 0 0 0-4 4v4h8v-4a4 4 0 0 0-4-4zM16 14v28a4 4 0 0 1-8 0M20 16h12M20 22h12M20 28h8"/>',
  i_boon: '<path d="M14 8h20l8 10-18 24L6 18z" class="fo"/><path d="M6 18h36M18 8l-4 10 10 24 10-24-4-10M24 18v24"/>',
  i_omen: '<path d="M4 24c6-10 13-14 20-14s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z" class="fo"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="3" class="f"/><path d="M24 2v5M10 6l3 4M38 6l-3 4"/>',
});
// значок Дара — из уже нарисованных
const PERK_GLYPH = {
  p_gold: 'i_gold', g_gold: 'i_gold', p_sell: 'i_gold', p_roll: 'i_roll', g_roll: 'i_roll', p_shield: 'k_shield', g_shield: 'k_shield',
  p_bless: 'i_heart', g_eot: 'i_heart', p_up: 'i_up', g_tier: 'i_up', p_armor: 'i_armor', g_armor: 'i_armor',
  p_find: 'i_boon', p_tribe: 'i_boon', g_golden: 'i_boon', p_war: 'k_wind', g_war: 'k_wind', g_cry: 'k_fx', g_dr: 'k_dr',
};
const perkGlyph = (id) => glyph(PERK_GLYPH[id] || 'i_boon');
const choiceKey = (v) => (v.me.choice ? v.me.choice.k + ':' + v.round : '');
const BOON_LV = { 1: 'Малые Дары', 2: 'Великие Дары' };

// кнопка в верхней строке
function modsBtnHTML(v) {
  const q = v.me.quest;
  const txt = q ? (q.done ? '✓' : `${q.n}/${q.need}`) : (v.me.perks || []).length ? String(v.me.perks.length) : '';
  return `<button type="button" class="tb mods${v.me.choice ? ' due' : ''}${q && q.done ? ' done' : ''}" id="bMods" title="Подвиг и Дары" aria-label="Подвиг и Дары">${glyph(q ? 'i_quest' : v.omen && !(v.me.perks || []).length ? 'i_omen' : 'i_boon')}${txt ? `<small>${txt}</small>` : ''}</button>`;
}

// сводка: знамение, подвиг, дары
function modsSheet(v) {
  const me = v.me, q = me.quest;
  const own = (me.perks || []).filter((id, i) => !(v.omen && OMEN[v.omen].perk === id && me.perks.indexOf(id) === i)); // Дар знамения — не ваш личный
  const cnt = {};
  for (const id of own) cnt[id] = (cnt[id] || 0) + 1;
  let h = '<h2>Подвиг и Дары</h2>';
  if (v.omen) h += `<div class="modrow omen">${glyph('i_omen')}<div><b>Знамение: ${esc(OMEN[v.omen].name)}</b><span>${esc(OMEN[v.omen].text)}</span></div></div>`;
  if (v.mods && v.mods.q) {
    if (q) {
      const Q = QUEST[q.id], R = PERK[q.r];
      h += `<div class="modrow${q.done ? ' done' : ''}">${glyph('i_quest')}<div><b>Подвиг «${esc(Q.name)}»${q.done ? ' — выполнен' : ''}</b><span>${esc(questText(Q, q.need))}</span>`
        + `<div class="qbar"><i style="width:${Math.round(100 * q.n / q.need)}%"></i><em>${q.n} из ${q.need}</em></div>`
        + `<span class="rw">Награда: <b>${esc(R.name)}</b> — ${esc(R.text)}</span></div></div>`;
    } else h += `<div class="modrow muted">${glyph('i_quest')}<div><b>Подвиг</b><span>${v.round < 3 ? 'В начале 3-го хода — выбор одной из трёх задач с наградой.' : 'Не выбран.'}</span></div></div>`;
  }
  if (v.mods && v.mods.b) {
    const next = v.round < 6 ? 'Малые Дары — в начале 6-го хода, великие — 9-го.' : v.round < 9 ? 'Великие Дары — в начале 9-го хода.' : '';
    if (next) h += `<p class="muted">${next}</p>`;
  }
  if (Object.keys(cnt).length) h += '<h3 class="modh">Ваши Дары</h3>' + Object.keys(cnt).map((id) => `<div class="modrow">${perkGlyph(id)}<div><b>${esc(PERK[id].name)}${cnt[id] > 1 ? ' ×' + cnt[id] : ''}</b><span>${esc(PERK[id].text)}</span></div></div>`).join('');
  else if (v.mods && (v.mods.b || v.mods.q)) h += '<p class="muted">Даров пока нет.</p>';
  h += `<div class="acts">${me.choice ? '<button class="btn" id="mdPick">К выбору</button>' : ''}<button class="btn sec" data-close>Закрыть</button></div>`;
  const s = openSheet(h);
  if ($('#mdPick')) $('#mdPick').onclick = () => { s.close(); App.choiceMin = null; App.update(); };
}

// окно выбора Подвига или Дара
function showChoice(v) {
  const me = v.me, c = me.choice, quest = c.k === 'quest';
  const key = choiceKey(v);
  const title = quest ? 'Подвиг: выберите задачу' : BOON_LV[c.lv] + ': выберите один';
  const sub = quest ? 'Выполните задачу до конца партии — получите награду навсегда. Считается всё, что вы сделаете с этого момента.'
    : `Дар действует до конца партии. Можно пропустить. У вас ${me.gold} золотых.`;
  const opts = c.opts.map((o, i) => {
    if (quest) {
      const Q = QUEST[o.id], R = PERK[o.r];
      return `<button type="button" class="chopt" data-i="${i}">${glyph('i_quest')}<div><b>${esc(Q.name)}</b><span>${esc(questText(Q, o.n))}</span><span class="rw">${perkGlyph(o.r)}<b>${esc(R.name)}</b> — ${esc(R.text)}</span></div></button>`;
    }
    const P0 = PERK[o.id];
    return `<button type="button" class="chopt" data-i="${i}"${o.cost > me.gold ? ' data-poor="1"' : ''}>${perkGlyph(o.id)}<div><b>${esc(P0.name)}</b><span>${esc(P0.text)}</span></div><span class="ccost">${goldCost(o.cost)}</span></button>`;
  }).join('');
  const s = openSheet(`<h2>${title}</h2><p class="muted">${sub}</p><div class="chlist">${opts}</div>`
    + `<div class="acts"><button class="btn sec" id="chMin">Свернуть</button>${quest ? '' : '<button class="btn sec" id="chSkip">Пропустить</button>'}<button class="btn" id="chTake" disabled>${quest ? 'Взять' : 'Купить'}</button></div>`, { modal: true });
  if (App.choiceShown !== key) {
    App.choiceShown = key;
    sfx('discover');
    if (!RM()) $$('.chopt', s.el).forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 80 + i * 90, easing: 'ease-out', fill: 'backwards' }));
  }
  let pick = -1, done = false;
  $$('.chopt', s.el).forEach((el) => el.addEventListener('click', () => {
    if (done) return;
    pick = +el.dataset.i;
    $$('.chopt', s.el).forEach((x) => x.classList.toggle('sel', x === el));
    const poor = !quest && c.opts[pick].cost > me.gold;
    $('#chTake').disabled = poor;
    $('#chTake').textContent = quest ? 'Взять' : poor ? 'Не хватает золота' : c.opts[pick].cost ? `Купить за ${c.opts[pick].cost}` : 'Взять бесплатно';
    sfx('tick');
  }));
  const send = (i) => {
    if (done) return;
    done = true;
    s.close();
    App.choiceMin = null;
    const r = App.ctrl.act({ t: 'choose', i });
    if (r && r.ok === false) done = false;
    else if (i >= 0) sfx(quest ? 'discover' : 'coin');
  };
  $('#chTake').onclick = () => { if (pick >= 0) send(pick); };
  if ($('#chSkip')) $('#chSkip').onclick = () => send(-1);
  $('#chMin').onclick = () => {
    App.choiceMin = key;
    s.close();
    App.update();
    if (!store.get('hintMin', false)) { store.set('hintMin', true); toast('Окно свёрнуто. Вернуться — кнопка «К выбору» справа вверху', 3800); }
  };
}

// знамение партии — один раз в начале
function omenIntro(v, gid) {
  if (!v.omen || v.round > 2) return false;
  const seen = store.get('omenSeen', {});
  if (seen[gid]) return false;
  seen[gid] = 1;
  const ks = Object.keys(seen);
  if (ks.length > 20) delete seen[ks[0]];
  store.set('omenSeen', seen);
  const o = OMEN[v.omen];
  const s = openSheet(`<div class="omenbig">${glyph('i_omen')}</div><h2 style="text-align:center">Знамение партии: ${esc(o.name)}</h2><p style="text-align:center">${esc(o.text)}</p><p class="muted" style="text-align:center">Действует на всех до конца партии. Посмотреть ещё раз — в «Меню».</p><div class="acts"><button class="btn" data-close>Понятно</button></div>`);
  sfx('discover');
  if (!RM()) { const g = $('.omenbig', s.el); if (g) g.animate([{ transform: 'scale(.3) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'ease-out' }); }
  return true;
}
