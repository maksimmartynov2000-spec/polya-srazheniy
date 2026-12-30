// ===================== ОБЛИК ЗВЕРЯ ДЛЯ ЛЮБОГО СУЩЕСТВА (версия 47) =====================
// Обратиться может кто угодно (Полнолуние, свиток, Дар), поэтому звериный облик есть у каждого. Свой, нарисованный отдельно, —
// строка FIGS[id + '_b']; у остальных он собирается из собственного рисунка: люди остаются в своей одежде, шляпе и с оружием, но
// становятся волками на двух ногах, звери — волками тех же цветов, драконы и птицы сохраняют крылья.
const BEAST_FUR = ['gry', 'dgy', 'brn', 'dbr', 'ash', 'lea', 'stl', 'blk'];
const BEAST_FIG = {};
function beastFig(id) {
  if (BEAST_FIG[id]) return BEAST_FIG[id];
  const s = FIGS[id];
  if (!s) return '';
  let h = 7;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const parts = s.split('|').map((x) => x.trim()), kind = (x) => x.replace(/^@\S+\s+/, '').split(/\s+/)[0];
  // главная часть рисунка — первая фигура (не фон и не вещь); фон за спиной и мелочи вокруг остаются
  const BG = /^(rays|stars|moonr|moonb|fstars|scr|broom)$/, main = parts.findIndex((x) => !BG.test(kind(x)));
  const o = figParse(parts[Math.max(0, main)].replace(/^@\S+\s+/, '')), c = o.c || [];
  const has = (k) => (o[k] ? ` ${k}=${o[k].join(':')}` : ''), eye = ['yel', 'red', 'orn', 'lim', 'ice'][h % 5];
  let f;
  if (FIG_DOLL[o.t]) {
    // мех — не цвета одежды, иначе зверь сливается
    const fur = BEAST_FUR.filter((x) => !c.includes(x))[h % (BEAST_FUR.length - 2)];
    f = `w fur=${fur}${has('c')}${has('hat')}${has('cape')}${has('furc')}${has('back')}${has('r')}${has('l')} eye=${eye} m=ang`;
    if (!o.r) f += ' r=claw';
    if (!o.c) f += ' c=wolf:dbr';
  } else if (o.t === 'drag' || o.t === 'bird' || o.t === 'snake' || o.t === 'ghost') {
    const wing = o.t === 'bird' ? 'angel:' + (c[1] || c[0] || 'wht') : 'bat:' + ((o.w && o.w[0]) || (o.wings && o.wings[0]) || c[1] || 'vio');
    f = `w fur=${c[0] || 'gry'} c=wolf:${c[1] || 'dbr'} back=${wing}${has('hat')} eye=${eye} m=ang r=claw l=claw`;
  } else if (o.t === 'quad' && /^(wolf|dog)$/.test((o.h || ['dog'])[0])) f = `w fur=${c[0] || 'gry'} c=wolf:${c[1] && c[1] !== c[0] ? c[1] : 'dbr'}${has('hat')}${has('cape')} eye=red m=ang r=claw l=claw aura=ice`; // собака и волк встают на две ноги
  else if (o.t === 'quad' || o.t === 'sit' || o.t === 'frog') f = `quad c=${c.slice(0, 2).join(':') || 'gry:wht'} h=wolf eye=${eye} ang hs=1.18${has('hat')}${has('cape')} aura=${o.aura ? o.aura[0] : 'ice'}`;
  else f = `w fur=${c[0] && FIG_COL[c[0]] ? c[0] : 'dgy'} c=wolf:${c[1] || 'lea'}${has('hat')}${has('r')} eye=${eye} m=ang l=claw${o.r ? '' : ' r=claw'} aura=${c[1] && FIG_COL[c[1]] ? c[1] : 'ice'}`;
  return (BEAST_FIG[id] = f);
}
// строка рисунка по ключу: своя или собранный зверь
const figOf = (id) => FIGS[id] || (id.endsWith('_b') ? beastFig(id.slice(0, -2)) : '');
