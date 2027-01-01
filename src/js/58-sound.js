// ===================== ЗВУК =====================
// Все звуки синтезируются в самой игре (Web Audio): файлов нет, сайт не тяжелеет.
// Включаются первым касанием (так требуют браузеры). На iPhone звук подчиняется переключателю «Без звука»
// (тип сессии «ambient»: не прерывает музыку и подкасты). Выключить — «Настройки → Звук».

const SND = { at: 0, tm: 0, ctx: null, out: null, noise: null, last: {}, ks: {} };

function sndCtx() {
  if (SND.ctx) return SND.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  } catch (e) { /* старый Safari */ }
  try {
    const ctx = new AC();
    const out = ctx.createGain();
    out.gain.value = 0.55;
    // мягкий ограничитель: много звуков сразу не хрипят
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 6;
    out.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    SND.ctx = ctx; SND.out = out; SND.noise = buf;
  } catch (e) { return null; }
  return SND.ctx;
}
function sndUnlock() {
  if (SET.sound === false) return;
  const ctx = sndCtx();
  if (ctx && (ctx.state !== 'running' || SND.nap)) { SND.nap = false; ctx.resume().catch(() => {}); }
  sndNap();
}
// Тишина дольше SND_IDLE — звуковой движок засыпает: иначе он работает всё время и греет телефон.
// Разбудит следующий звук или касание; звуки самой длинной мелодии короче этого времени.
const SND_IDLE = 8000;
function sndNap(ms) {
  clearTimeout(SND.tm);
  SND.tm = setTimeout(() => { if (SND.ctx && SND.ctx.state === 'running') { SND.nap = true; SND.ctx.suspend().catch(() => {}); } }, ms == null ? SND_IDLE : ms);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sndNap(0); });
document.addEventListener('pointerdown', sndUnlock, true);
document.addEventListener('keydown', sndUnlock, true);

// тон: частота (можно со скольжением к f2), длительность, форма волны, громкость, задержка
function tone(f, dur, o) {
  o = o || {};
  const ctx = SND.ctx, t0 = ctx.currentTime + (o.at || 0);
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(f, t0);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
  if (o.det) osc.detune.value = o.det;
  const v = o.vol == null ? 0.3 : o.vol, a = o.att || 0.005;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(SND.out);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
// шум через фильтр: шорох, удар, свист, треск
function hiss(dur, o) {
  o = o || {};
  const ctx = SND.ctx, t0 = ctx.currentTime + (o.at || 0);
  const src = ctx.createBufferSource();
  src.buffer = SND.noise;
  src.playbackRate.value = o.rate || 1;
  const flt = ctx.createBiquadFilter();
  flt.type = o.ft || 'bandpass';
  flt.frequency.setValueAtTime(o.f || 1200, t0);
  if (o.f2) flt.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
  flt.Q.value = o.q || 1;
  const g = ctx.createGain();
  const v = o.vol == null ? 0.3 : o.vol, a = o.att || 0.004;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt); flt.connect(g); g.connect(SND.out);
  src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.02);
}
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // номер ноты MIDI → частота

// рог: пила через фильтр, который «раскрывается» в начале ноты, и лёгкое вибрато
function brass(f, dur, o) {
  o = o || {};
  const ctx = SND.ctx, t0 = ctx.currentTime + (o.at || 0);
  const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(f * 0.97, t0);
  osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.06);
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 5.2; lg.gain.value = f * 0.006;
  lfo.connect(lg); lg.connect(osc.frequency);
  flt.type = 'lowpass'; flt.Q.value = 1.2;
  flt.frequency.setValueAtTime(f * 1.2, t0);
  flt.frequency.exponentialRampToValueAtTime(f * (o.open || 4), t0 + 0.08);
  flt.frequency.exponentialRampToValueAtTime(f * 2, t0 + dur);
  const v = o.vol == null ? 0.12 : o.vol;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.05);
  g.gain.setValueAtTime(v * 0.85, t0 + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(flt); flt.connect(g); g.connect(SND.out);
  osc.start(t0); lfo.start(t0); osc.stop(t0 + dur + 0.02); lfo.stop(t0 + dur + 0.02);
}
// лютня: щипок струны (алгоритм Карплуса — Стронга), буфер считается один раз на ноту
function lute(n, o) {
  o = o || {};
  const ctx = SND.ctx, t0 = ctx.currentTime + (o.at || 0);
  let buf = SND.ks[n];
  if (!buf) {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.4), p = Math.max(2, Math.round(sr / NOTE(n)));
    buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
    for (let i = p; i < len; i++) d[i] = 0.497 * (d[i - p] + d[i - p + 1]);
    SND.ks[n] = buf;
  }
  const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf;
  flt.type = 'lowpass'; flt.frequency.value = 3200;
  g.gain.value = o.vol == null ? 0.32 : o.vol;
  src.connect(flt); flt.connect(g); g.connect(SND.out);
  src.start(t0);
}
// звон металла: несколько негармоничных обертонов с быстрым спадом
function clang(f, dur, o) {
  o = o || {};
  [1, 2.76, 5.4, 8.9].forEach((k, i) => tone(f * k, dur / (1 + i * 0.5), { vol: (o.vol || 0.1) / (1 + i * 0.6), at: o.at }));
  hiss(0.05, { ft: 'highpass', f: 4000, vol: (o.vol || 0.1) * 1.2, at: o.at });
}

const SFX = {
  coin() { clang(1900, 0.22, { vol: 0.07 }); clang(2350, 0.3, { vol: 0.055, at: 0.07 }); },
  // вещь надета: два удара молота по наковальне
  forge() { clang(760, 0.32, { vol: 0.1 }); clang(1140, 0.28, { vol: 0.08, at: 0.11 }); },
  spend() { tone(1175, 0.08, { type: 'triangle', vol: 0.18 }); tone(880, 0.16, { type: 'triangle', vol: 0.16, at: 0.05 }); },
  sell() { [1319, 1568, 2093].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.18, at: i * 0.05 })); hiss(0.25, { f: 5000, q: 2, vol: 0.05, at: 0.05 }); },
  roll() { for (let i = 0; i < 4; i++) hiss(0.07, { f: 1800 + i * 500, q: 3, vol: 0.2, at: i * 0.05 }); tone(660, 0.12, { type: 'triangle', vol: 0.08, at: 0.2, f2: 990 }); },
  deal() { hiss(0.06, { f: 2600, q: 2.5, vol: 0.12 }); },
  freeze() { hiss(0.5, { f: 6000, f2: 2500, q: 4, vol: 0.12 }); [2637, 3136, 3520].forEach((f, i) => tone(f, 0.35, { vol: 0.07, at: i * 0.06 })); },
  up() { [60, 64, 67, 72].forEach((n, i) => tone(NOTE(n + 12), i === 3 ? 0.55 : 0.16, { type: 'square', vol: 0.07, at: i * 0.09 })); [72, 76, 79].forEach((n) => tone(NOTE(n), 0.6, { type: 'triangle', vol: 0.08, at: 0.27 })); },
  play() { tone(180, 0.16, { f2: 70, vol: 0.4 }); hiss(0.08, { f: 900, q: 1, vol: 0.18 }); },
  pick() { tone(520, 0.08, { type: 'triangle', vol: 0.12 }); },
  buff() { tone(523, 0.22, { type: 'triangle', f2: 1047, vol: 0.14 }); tone(1568, 0.18, { vol: 0.06, at: 0.08 }); },
  kw() { tone(1319, 0.3, { vol: 0.12 }); tone(1976, 0.35, { vol: 0.08, at: 0.05 }); },
  eot() { tone(NOTE(84), 0.5, { vol: 0.1 }); tone(NOTE(91), 0.6, { vol: 0.06, at: 0.04 }); },
  golden() { [76, 79, 84, 88, 91, 96].forEach((n, i) => tone(NOTE(n), 0.4, { type: 'triangle', vol: 0.1, at: i * 0.06 })); hiss(0.8, { f: 7000, q: 3, vol: 0.05, at: 0.1 }); },
  discover() { hiss(0.35, { f: 800, f2: 4000, q: 1.5, vol: 0.12 }); [79, 83, 86].forEach((n, i) => tone(NOTE(n), 0.3, { vol: 0.08, at: 0.12 + i * 0.07 })); },
  power() { hiss(0.45, { f: 500, f2: 3500, q: 2, vol: 0.12 }); tone(392, 0.5, { type: 'triangle', f2: 784, vol: 0.12 }); },
  raven() { for (let i = 0; i < 2; i++) { tone(700, 0.12, { type: 'sawtooth', f2: 380, vol: 0.05, at: i * 0.16 }); hiss(0.1, { f: 1400, q: 4, vol: 0.06, at: i * 0.16 }); } },
  sun() { [67, 71, 74, 79].forEach((n) => tone(NOTE(n), 0.8, { vol: 0.05, att: 0.08 })); },
  dark() { tone(110, 0.6, { type: 'sawtooth', f2: 55, vol: 0.06 }); hiss(0.6, { f: 300, q: 1, vol: 0.12 }); },
  whoosh() { hiss(0.22, { f: 600, f2: 3000, q: 1.2, vol: 0.22 }); },
  // рог в начале боя
  horn() { brass(NOTE(55), 0.32, { vol: 0.15 }); brass(NOTE(62), 0.28, { vol: 0.15, at: 0.3 }); brass(NOTE(67), 0.9, { vol: 0.18, at: 0.56, open: 5 }); },
  wind() { hiss(0.4, { f: 300, f2: 3000, q: 0.8, vol: 0.22 }); hiss(0.3, { f: 600, f2: 4000, q: 1, vol: 0.12, at: 0.12 }); },
  hit() { tone(140, 0.14, { f2: 55, vol: 0.4 }); hiss(0.07, { f: 1500, q: 0.8, vol: 0.2 }); clang(620 + Math.random() * 180, 0.32, { vol: 0.09 }); },
  shield() { hiss(0.4, { ft: 'highpass', f: 3000, vol: 0.18 }); [2349, 2793, 3520].forEach((f, i) => tone(f, 0.25, { vol: 0.07, at: i * 0.03 })); },
  poison() { for (let i = 0; i < 3; i++) tone(500 - i * 60, 0.1, { f2: 900, vol: 0.09, at: i * 0.07 }); },
  die() { hiss(0.45, { ft: 'lowpass', f: 1800, f2: 200, vol: 0.3 }); tone(220, 0.3, { type: 'triangle', f2: 70, vol: 0.12 }); },
  summon() { tone(330, 0.25, { type: 'triangle', f2: 660, vol: 0.12 }); hiss(0.2, { f: 2500, q: 2, vol: 0.05 }); },
  reborn() { [NOTE(76), NOTE(83), NOTE(88)].forEach((f, i) => tone(f, 0.9, { vol: 0.1, at: i * 0.05, att: 0.01 })); },
  zap() { tone(880, 0.18, { type: 'triangle', f2: 220, vol: 0.12 }); },
  arrow() { hiss(0.18, { f: 3000, f2: 1200, q: 6, vol: 0.16 }); tone(1800, 0.05, { vol: 0.05 }); },
  rock() { hiss(0.3, { ft: 'lowpass', f: 600, vol: 0.3 }); tone(90, 0.3, { f2: 40, vol: 0.35, at: 0.02 }); },
  fire() { hiss(0.4, { ft: 'lowpass', f: 2200, f2: 400, vol: 0.3 }); hiss(0.25, { f: 900, q: 0.7, vol: 0.12, at: 0.05 }); },
  venom() { hiss(0.15, { f: 4000, q: 3, vol: 0.12 }); tone(600, 0.15, { f2: 300, vol: 0.08 }); },
  sleep() { tone(NOTE(79), 0.35, { vol: 0.08, att: 0.05 }); tone(NOTE(74), 0.5, { vol: 0.08, at: 0.2, att: 0.05 }); },
  thunder() { hiss(0.08, { ft: 'highpass', f: 2500, vol: 0.35 }); hiss(0.9, { ft: 'lowpass', f: 900, f2: 120, vol: 0.4, at: 0.05 }); tone(60, 0.7, { f2: 35, vol: 0.3, at: 0.04 }); },
  boom() { tone(95, 0.55, { f2: 38, vol: 0.55 }); hiss(0.4, { ft: 'lowpass', f: 1200, f2: 150, vol: 0.35 }); },
  win() { [62, 66, 69, 74, 69, 74, 78].forEach((n, i) => lute(n, { at: i * 0.11, vol: i === 6 ? 0.4 : 0.3 })); lute(50, { at: 0.66, vol: 0.28 }); },
  lose() { [69, 65, 64, 62].forEach((n, i) => lute(n, { at: i * 0.2, vol: 0.3 })); lute(50, { at: 0.6, vol: 0.26 }); },
  // лютня на итогах партии: мажор — первые четыре места, минор — остальные
  feast() { [62, 66, 69, 74, 73, 71, 69, 66, 67, 69, 74].forEach((n, i) => lute(n, { at: i * 0.15 + (i > 7 ? 0.1 : 0), vol: 0.3 })); [50, 55, 57, 50].forEach((n, i) => lute(n, { at: i * 0.45, vol: 0.24 })); },
  dirge() { [69, 67, 65, 64, 62, 64, 65, 62].forEach((n, i) => lute(n, { at: i * 0.2, vol: 0.28 })); [50, 46, 45, 50].forEach((n, i) => lute(n, { at: i * 0.4, vol: 0.22 })); },
  out() { [55, 51, 48, 43].forEach((n, i) => tone(NOTE(n), 0.4, { type: 'sawtooth', vol: 0.04, at: i * 0.12 })); },
  tick() { tone(1200, 0.03, { type: 'square', vol: 0.03 }); },
  // стройка: два удара молотка и глухой камень
  build() { clang(520, 0.16, { vol: 0.09 }); clang(560, 0.16, { vol: 0.08, at: 0.12 }); tone(95, 0.24, { f2: 50, vol: 0.34, at: 0.22 }); hiss(0.16, { ft: 'lowpass', f: 700, vol: 0.2, at: 0.22 }); },
  // вой и рык оборотней, зов с Кладбища, бульканье Котла, глоток крови, ловкая рука вора
  howl() { tone(NOTE(57), 1.15, { type: 'triangle', f2: NOTE(66), vol: 0.13, att: 0.12 }); tone(NOTE(64), 1.0, { f2: NOTE(69), vol: 0.07, at: 0.16, att: 0.14 }); hiss(0.9, { f: 900, f2: 1500, q: 3, vol: 0.03, at: 0.1 }); },
  growl() { tone(95, 0.42, { type: 'sawtooth', f2: 62, vol: 0.13 }); tone(142, 0.34, { type: 'sawtooth', f2: 88, vol: 0.07, at: 0.04 }); hiss(0.36, { ft: 'lowpass', f: 700, f2: 250, vol: 0.2 }); },
  dirge1() { [NOTE(50), NOTE(57), NOTE(58)].forEach((f, i) => tone(f, 0.9 - i * 0.15, { vol: 0.1 / (i + 1) + 0.03, at: i * 0.06, att: 0.03 })); hiss(0.4, { ft: 'lowpass', f: 420, vol: 0.18 }); },
  brew() { for (let i = 0; i < 6; i++) tone(260 + ((i * 137) % 220), 0.09, { f2: 520 + ((i * 91) % 260), vol: 0.1, at: i * 0.065 }); hiss(0.45, { ft: 'lowpass', f: 900, vol: 0.1 }); },
  leech() { tone(210, 0.2, { f2: 420, vol: 0.13 }); hiss(0.16, { f: 700, f2: 1600, q: 3, vol: 0.12 }); tone(660, 0.18, { type: 'triangle', vol: 0.06, at: 0.1 }); },
  steal() { hiss(0.12, { f: 2400, f2: 900, q: 2, vol: 0.18 }); [1568, 2093].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.09, at: 0.08 + i * 0.05 })); },
  // новые фракции и механики
  sac() { tone(110, 0.28, { f2: 55, vol: 0.4 }); hiss(0.18, { ft: 'lowpass', f: 600, vol: 0.25 }); tone(NOTE(45), 0.6, { type: 'sawtooth', vol: 0.04, at: 0.12 }); },
  spell() { [79, 86, 91, 98].forEach((n, i) => tone(NOTE(n), 0.45, { vol: 0.07, at: i * 0.05 })); hiss(0.5, { ft: 'highpass', f: 5000, vol: 0.06 }); },
  merge() { tone(300, 0.16, { f2: 140, vol: 0.32 }); tone(NOTE(84), 0.45, { type: 'triangle', vol: 0.1, at: 0.1 }); tone(NOTE(91), 0.45, { vol: 0.06, at: 0.15 }); },
  bank() { hiss(0.12, { ft: 'lowpass', f: 900, vol: 0.2 }); [1568, 1760, 2093].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.12, at: 0.06 + i * 0.05 })); },
  rain() { hiss(0.9, { f: 4200, q: 0.6, vol: 0.1 }); for (let i = 0; i < 5; i++) tone(1800 + (i % 3) * 400, 0.05, { vol: 0.05, at: 0.08 + i * 0.12 }); },
  flower() { [72, 76, 79, 83].forEach((n, i) => tone(NOTE(n), 0.5, { vol: 0.07, at: i * 0.08, att: 0.03 })); },
};

// sfx('coin') — сыграть звук (не чаще раза в 45 мс одного и того же)
function sfx(name) {
  if (SET.sound === false) return;
  const ctx = SND.ctx;
  if (!ctx || (ctx.state !== 'running' && !SND.nap) || !SFX[name]) return;
  const now = performance.now();
  if (now - (SND.last[name] || 0) < 45) return;
  SND.last[name] = now;
  if (SND.nap) sndUnlock();
  sndNap();
  try { SFX[name](); } catch (e) { /* звук не главное */ }
}
