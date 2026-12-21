// HASARC — light studies: one view of a building in several lights (day, golden hour, dusk, night, rain).
// Rosa Motallebi's improved images come in these lights (scripts/finish.py aligns them). A study is a stack
// of images; its position p ∈ [0, n-1] shows light ⌊p⌋ with light ⌈p⌉ wiping in over it behind a soft
// edge and a thin line of light, so scrubbing reads as time passing. Rain gets a drawn shower on top.
// Used by: the home section A-05 (scroll-driven), project pages (chips on the plates), the works catalogue.

export const LIGHTS = {
  day: { en: 'Day', fa: 'روز', clock: 11 * 60 + 20 },
  golden: { en: 'Golden hour', fa: 'ساعت طلایی', clock: 17 * 60 + 50 },
  dusk: { en: 'Dusk', fa: 'غروب', clock: 19 * 60 + 40 },
  night: { en: 'Night', fa: 'شب', clock: 23 * 60 + 10 },
  rain: { en: 'Rain', fa: 'باران', clock: null },
};
const P = 'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';
export const ICON = {
  day: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>`,
  golden: `<svg viewBox="0 0 24 24" ${P}><path d="M6.5 16a5.5 5.5 0 0 1 11 0"/><path d="M2.5 16h19M12 6.5v2M5.6 9.6l1.4 1.4M18.4 9.6 17 11M4 19.5h16"/></svg>`,
  dusk: `<svg viewBox="0 0 24 24" ${P}><path d="M7.5 15a4.5 4.5 0 0 1 9 0"/><path d="M2.5 15h19M5 18.5h14M8 22h8M12 5v4M9.5 7.5 12 5l2.5 2.5"/></svg>`,
  night: `<svg viewBox="0 0 24 24" ${P}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>`,
  rain: `<svg viewBox="0 0 24 24" ${P}><path d="M7 15.5a4.5 4.5 0 1 1 1.2-8.8A5.5 5.5 0 0 1 18.6 9a3.3 3.3 0 0 1-.6 6.5z"/><path d="M8.5 18.5l-1 2.5M12.5 18.5l-1 2.5M16.5 18.5l-1 2.5"/></svg>`,
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const FA_DIG = (x) => String(x).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

export const lightName = (m, lang) => (LIGHTS[m] ? LIGHTS[m][lang] || LIGHTS[m].en : m);
export const mainIndex = (img) => Math.max(0, (img.moods || []).findIndex((x) => x.m === img.mood));

// clock between two lights (minutes → "HH:MM"); rain keeps the time of the light it follows
export function clockAt(moods, p) {
  const a = Math.floor(clamp(p, 0, moods.length - 1)), b = Math.min(a + 1, moods.length - 1), w = p - a;
  const back = (k) => { for (let i = k; i >= 0; i--) if (LIGHTS[moods[i].m]?.clock != null) return LIGHTS[moods[i].m].clock; return 12 * 60; };
  const ca = back(a), cb = LIGHTS[moods[b].m]?.clock ?? ca;
  const min = Math.round(ca + (cb - ca) * w);
  return `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- markup
// study: the stacked images (fills its positioned parent); chips: the light switch for it
// hold: only the tiny stand-ins (the home section: it brings the real pictures itself, near the light on screen)
export function studyHTML(img, { eager = false, hold = false, sizes = '' } = {}) {
  const ms = img.moods, k0 = mainIndex(img);
  const rain = ms.some((x) => x.m === 'rain');
  return `<div class="ls" data-ls data-p="${k0}">${ms.map((x, k) => {
    if (hold) return `<img class="ls-i${k === k0 ? ' base' : ''}" data-i="${k}" draggable="false" loading="lazy" src="${x.mini || x.thumb}" alt="">`;
    const set = sizes ? `srcset="${x.thumb} 900w, ${x.src} ${img.w}w" sizes="${sizes}"` : '';
    return `<img class="ls-i${k === k0 ? ' base' : ''}" data-i="${k}" draggable="false" ${eager || k === k0 ? '' : 'loading="lazy"'} src="${sizes ? x.thumb : x.src}" ${set} alt="">`;
  }).join('')}<i class="ls-line" aria-hidden="true"></i>${rain ? '<canvas class="ls-rain" aria-hidden="true"></canvas>' : ''}</div>`;
}
export function chipsHTML(img, lang, cls = '') {
  const k0 = mainIndex(img);
  return `<div class="ls-chips mono${cls}" role="group">${img.moods.map((x, k) => `<button type="button" data-li="${k}" class="${k === k0 ? 'on' : ''}" aria-pressed="${k === k0}" title="${lightName(x.m, lang)}">${ICON[x.m] || ''}<span>${lightName(x.m, lang)}</span></button>`).join('')}</div>`;
}

// ---------------------------------------------------------------- behaviour
// p: continuous position; the element keeps it in dataset.p
export function setPos(el, p) {
  const imgs = el.__imgs || (el.__imgs = [...el.querySelectorAll('.ls-i')]);
  const n = imgs.length; p = clamp(p, 0, n - 1);
  if (el.__lp === p) return;                                   // already there: no style writes
  el.__lp = p;
  const a = Math.floor(p + 1e-6), b = Math.min(a + 1, n - 1), w = b === a ? 0 : p - a;
  imgs.forEach((im, k) => {
    im.classList.toggle('base', k === a);
    im.classList.toggle('top', k === b && w > 0);
  });
  el.style.setProperty('--w', w.toFixed(4));
  el.style.setProperty('--lo', (Math.sin(Math.PI * w)).toFixed(3));
  el.dataset.p = p;
  const rc = el.querySelector('.ls-rain');
  if (rc) {
    const r = el.__rainI ?? -1;
    const o = r < 0 ? 0 : r === a ? 1 - w : r === b ? w : 0;
    rc.style.opacity = o.toFixed(3);
    rc.style.visibility = o > 0.01 ? 'visible' : 'hidden';      // (dry: no full-screen blended layer)
    RAIN.set(rc, o);
  }
}
export function bind(el, moods) {
  el.__moods = moods.map((x) => x.m);
  el.__rainI = el.__moods.indexOf('rain');
  setPos(el, +el.dataset.p || 0);
}
// animate to light k (passing through the lights between: time goes by)
export function go(el, k, onStep) {
  const from = +el.dataset.p || 0, d = Math.abs(k - from);
  if (d < 1e-3) return;
  cancelAnimationFrame(el.__raf);
  const dur = Math.min(2200, 520 + 620 * d), t0 = performance.now();
  const step = (now) => {
    const q = ease(clamp((now - t0) / dur));
    const p = from + (k - from) * q;
    setPos(el, p); onStep?.(p);
    if (q < 1) el.__raf = requestAnimationFrame(step);
  };
  el.__raf = requestAnimationFrame(step);
}

// ---------------------------------------------------------------- rain: a light shower drawn on a canvas
// Size and visibility come from observers (no layout read per frame); the drops are drawn as a few paths, one
// per brightness band, instead of one stroke each (≈ 230 draw calls a frame before).
const RAIN = (() => {
  const live = new Map();          // canvas → { o, drops, vis, cw, ch }
  const BANDS = 5, A0 = 0.08, A1 = 0.30;
  let raf = 0, last = 0;
  const wake = (s) => { if (s.vis && s.cw && s.o > 0.01 && !raf) raf = requestAnimationFrame(frame); };   // (it was hidden when it began to rain)
  const io = new IntersectionObserver((es) => es.forEach((e) => { const s = live.get(e.target); if (s) { s.vis = e.isIntersecting; wake(s); } }));
  const ro = new ResizeObserver((es) => es.forEach((e) => { const s = live.get(e.target); if (s) { s.cw = e.contentRect.width; s.ch = e.contentRect.height; wake(s); } }));
  const mk = (W, H) => Array.from({ length: Math.round(W * H / 9000) + 40 }, () => ({
    x: Math.random() * W * 1.2, y: Math.random() * H, l: 10 + Math.random() * 26, v: 0.9 + Math.random() * 0.8, b: Math.floor(Math.random() * BANDS) }));
  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    let any = false;
    live.forEach((s, c) => {
      if (!c.isConnected) { io.unobserve(c); ro.unobserve(c); live.delete(c); return; }
      if (s.o <= 0.01 || !s.vis || !s.cw) return;
      any = true;
      const dpr = Math.min(1.5, devicePixelRatio || 1), W = Math.round(s.cw * dpr), H = Math.round(s.ch * dpr);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; s.drops = mk(W, H); }
      const g = c.__g || (c.__g = c.getContext('2d'));
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round'; g.lineWidth = Math.max(1, dpr * 0.9);
      for (const d of s.drops) {
        d.y += d.v * H * dt * 1.25; d.x -= d.v * H * dt * 0.2;
        if (d.y - d.l * dpr > H) { d.y = -Math.random() * 40; d.x = Math.random() * W * 1.2; }
      }
      for (let b = 0; b < BANDS; b++) {
        g.strokeStyle = `rgba(226,232,240,${(A0 + (b + 0.5) / BANDS * (A1 - A0)).toFixed(3)})`;
        g.beginPath();
        for (const d of s.drops) if (d.b === b) { g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * dpr * 0.16, d.y - d.l * dpr); }
        g.stroke();
      }
    });
    raf = any ? requestAnimationFrame(frame) : 0;
    if (!any) last = 0;
  }
  return {
    set(c, o) {
      let s = live.get(c);
      if (!s) { s = { o: 0, drops: [], vis: false, cw: 0, ch: 0 }; live.set(c, s); io.observe(c); ro.observe(c); }
      s.o = o;
      if (o > 0.01 && !raf) raf = requestAnimationFrame(frame);
    },
    kick() { if (!raf) raf = requestAnimationFrame(frame); },
    // ahead of time (idle): the canvas at its size with its 2-D context — creating one costs ~30 ms on the GPU
    warm(c, cw = c.clientWidth, ch = c.clientHeight) {
      let s = live.get(c);
      if (!s) { s = { o: 0, drops: [], vis: false, cw: 0, ch: 0 }; live.set(c, s); io.observe(c); ro.observe(c); }
      const dpr = Math.min(1.5, devicePixelRatio || 1), W = Math.round(cw * dpr), H = Math.round(ch * dpr);
      if (W && H && (c.width !== W || c.height !== H)) { c.width = W; c.height = H; s.drops = mk(W, H); }
      (c.__g || (c.__g = c.getContext('2d'))).clearRect(0, 0, 1, 1);
    },
  };
})();
export const rainKick = () => RAIN.kick();

// ---------------------------------------------------------------- the home section (A-05): scroll through houses and lights
// houses: [[slug, image stem], …] — every one a view with several lights
export function createLightSection({ D, $, $$, t, UI, lang, statusOf, yearOf, locYear }) {
  const sec = $('#light'); if (!sec) return { update() {}, relang() {}, measure() {} };
  const HOUSES = D.light                                                   // (build_site.py LIGHT_VIEWS)
    .map(([s, stem]) => {
      const p = D.projects.find((x) => x.slug === s);
      const img = p?.images.find((m) => m.src.split('?')[0].endsWith(`/${stem}.webp`));
      return p && img?.moods?.length > 1 ? { p, img } : null;
    }).filter(Boolean);
  if (!HOUSES.length) { sec.remove(); return { update() {}, relang() {}, measure() {} }; }
  // frames: every light of every house, in order; a step = one transition (between lights or houses)
  const steps = HOUSES.reduce((n, h) => n + h.img.moods.length, 0) - 1;
  sec.style.setProperty('--steps', steps);
  const stage = $('#ltStage'), bar = $('#ltBar');
  stage.innerHTML = HOUSES.map((h, i) => `<div class="lt-h" data-h="${i}" style="z-index:${i + 1}">${studyHTML(h.img, { hold: true })}</div>`).join('');
  const hs = $$('.lt-h', stage), lss = hs.map((el) => $('.ls', el));
  lss.forEach((el, i) => { bind(el, HOUSES[i].img.moods); setPos(el, 0); });
  hs.forEach((el, i) => { if (i) el.style.display = 'none'; });
  let curH = -1, curKey = '', mark = null, secTop = 0, secH = 1, pinH = 0, lastP = -1, lastOn = null, lastHead = '';
  const clockEl = $('#ltClock');
  const put = (el, k, v) => { const c = el.__s || (el.__s = {}); if (c[k] !== v) { c[k] = v; if (k[0] === '-') el.style.setProperty(k, v); else el.style[k] = v; } };
  // the section's place on the page, measured by the page (on resize etc.), never per frame
  // (the pin is 100vh: on a phone the large viewport, taller than innerHeight while the toolbars show)
  function measure(y) {
    const r = sec.getBoundingClientRect(); secTop = r.top + y; secH = r.height; pinH = $('.lt-pin', sec).clientHeight;
    stW = stage.clientWidth; stH = stage.clientHeight;
    const up = stW / stH < 0.62;                                           // upright: the cut made for it (0.64 wide) is enough
    if (up !== upright) { upright = up; fedAt = -1; }
  }
  function relang() {
    const L = lang();
    bar.innerHTML = HOUSES.map((h, i) => `<div class="lt-seg" style="flex:${h.img.moods.length}"><span class="lt-seg-n">${L === 'fa' ? FA_DIG(String(i + 1).padStart(2, '0')) : String(i + 1).padStart(2, '0')}</span>
      ${h.img.moods.map((m) => `<i title="${lightName(m.m, L)}">${ICON[m.m] || ''}</i>`).join('')}</div>`).join('') + '<b class="lt-mark"></b>';
    mark = $('.lt-mark', bar);
    curH = -1; curKey = ''; lastP = -1;
  }
  // the position of every frame on the bar (fraction of the full width)
  const frameX = []; { let k = 0; const N = steps + 1; HOUSES.forEach((h) => h.img.moods.forEach(() => { frameX.push((k + 0.5) / N); k++; })); }
  // The pictures. Every frame starts as a tiny stand-in (320 px, a few kB: a fast finger meets a soft picture, never a
  // black one) and gets the real one, decoded off the main thread, before it is on screen (else ~66 ms at that moment).
  // A desk holds them all. A phone or tablet holds only the lights around the current one: all twelve at 2200 px were
  // 153 MB, and Safari closed the page here (the user's iPhone, 2026-12-22); now at most seven upright cuts, ~40 MB.
  const LEAN = !matchMedia('(hover:hover) and (pointer:fine)').matches;
  const frames = HOUSES.flatMap((h, i) => $$('.ls-i', lss[i]).map((im, j) => ({ im, m: h.img.moods[j], h: i, url: null, full: null })));
  const idle = (f) => (window.requestIdleCallback || setTimeout)(f, { timeout: 400 });
  let upright = false, stW = 0, stH = 0, fedAt = -1, warmed = new Set();
  function bring(f, now) {
    const u = (upright && f.m.port) || f.m.src; if (f.url === u) return;
    f.url = u;
    const full = f.full = new Image(); full.decoding = 'async'; full.fetchPriority = now ? 'high' : 'low'; full.src = u;
    const done = () => { if (f.full !== full) return; f.full = null; if (full.naturalWidth) f.im.src = u; };
    full.decode().then(done, done);
  }
  function release(f) {
    if (!f.url) return;
    if (f.full) { const x = f.full; f.full = null; x.src = ''; }           // (still on its way: stop it)
    f.url = null; f.im.src = f.m.mini || f.m.thumb;
  }
  function feed(k) {                                                       // k: the frame on screen (or the first to come)
    if (k === fedAt) return;
    if (fedAt < 0) frames.forEach((f) => { f.im.loading = 'eager'; });     // the stand-ins, also of houses not shown yet
    fedAt = k;
    const near = frames.map((f, i) => [Math.abs(i - k), f]).sort((p, q) => p[0] - q[0]);
    near.forEach(([d, f]) => { if (!LEAN || d <= 2) bring(f, d === 0); else if (d > 3) release(f); });
    // the rain canvas of this house and the next, ready before it rains
    near.forEach(([d, f]) => { if ((!LEAN || d <= 2) && !warmed.has(f.h)) { warmed.add(f.h); const c = $('.ls-rain', lss[f.h]); if (c) idle(() => RAIN.warm(c, stW, stH)); } });
  }
  function update(y, vh, force) {
    const top = secTop - y, bottom = top + secH;
    const close = top < vh * 3 && bottom > -vh * 2, prog = clamp(-top / Math.max(1, secH - (pinH || vh)));
    if (close) feed(Math.floor(prog * steps + 0.5));
    else if (LEAN && fedAt >= 0 && (top > vh * 4 || bottom < -vh * 3)) { fedAt = -1; frames.forEach(release); }
    if (bottom < -vh * 0.2 || top > vh * 1.2) return;
    const L = lang();
    const on = top < vh * 0.5 && bottom > vh * 0.5;
    if (on !== lastOn) { lastOn = on; sec.classList.toggle('lt-on', on); }
    // hold on every frame, move between them
    const raw = prog * steps, f = Math.floor(raw), q = raw - f;
    const P = Math.min(steps, f + ss(0.28, 0.82, q));
    const head = (1 - ss(0.55, 1.5, raw)).toFixed(3);                     // the title gives the picture away after the first light
    if (head !== lastHead) { lastHead = head; sec.style.setProperty('--head', head); }
    if (P === lastP && !force) return;                                     // holding on a light: nothing to write
    lastP = P;
    // which house / light
    let k = Math.floor(P + 1e-6), w = P - k, h = 0, base = 0;
    while (h < HOUSES.length - 1 && k >= base + HOUSES[h].img.moods.length) { base += HOUSES[h].img.moods.length; h++; }
    const li = k - base, n = HOUSES[h].img.moods.length;
    hs.forEach((el, i) => {
      // the next house rises over this one during the last transition of a house
      const vis = i < h ? 1 : i === h ? 1 : (i === h + 1 && li === n - 1 ? w : 0);
      put(el, 'clipPath', `inset(${((1 - vis) * 100).toFixed(2)}% 0 0 0 round var(--r-l))`);
      // only the house on screen, and the next one from the last light on (the covered ones cost a full-screen layer each)
      put(el, 'display', i === h || (i === h + 1 && li === n - 1) ? 'block' : 'none');
      put(el, '--rise', (i === h + 1 && li === n - 1 ? 1 - w : 0).toFixed(3));
    });
    if (li < n - 1) setPos(lss[h], li + w); else setPos(lss[h], n - 1);
    if (h + 1 < HOUSES.length) setPos(lss[h + 1], 0);
    // read-outs
    const hh = HOUSES[h], showH = li === n - 1 && w > 0.5 && h + 1 < HOUSES.length ? h + 1 : h;
    const lp = showH === h ? Math.min(n - 1, li + (li < n - 1 ? w : 0)) : 0;
    const ms = HOUSES[showH].img.moods, near = ms[Math.round(lp)];
    const key = `${showH}|${near.m}|${L}`;
    const clk = L === 'fa' ? FA_DIG(clockAt(ms, lp)) : clockAt(ms, lp);
    if (clockEl.__t !== clk) { clockEl.__t = clk; clockEl.textContent = clk; }
    if (key !== curKey) {
      curKey = key;
      $('#ltMood').innerHTML = `${ICON[near.m] || ''}<span>${lightName(near.m, L)}</span>`;
    }
    if (showH !== curH) {
      curH = showH;
      const p = HOUSES[showH].p, st = statusOf(p);
      const a = $('#ltHouse');
      a.href = `#/work/${p.slug}`;
      $('#ltNo').textContent = `${L === 'fa' ? FA_DIG(String(showH + 1).padStart(2, '0')) : String(showH + 1).padStart(2, '0')} / ${L === 'fa' ? FA_DIG(String(HOUSES.length).padStart(2, '0')) : String(HOUSES.length).padStart(2, '0')}`;
      $('#ltName').textContent = t(p.title);
      $('#ltMeta').innerHTML = `${st ? `<span class="tag ${st} mono">${UI[L][st]}</span>` : ''}<span>${locYear(p)}</span>`;
      a.classList.remove('in'); void a.offsetWidth; a.classList.add('in');
    }
    // marker on the bar
    const fx = frameX[Math.min(frameX.length - 1, k)], fx2 = frameX[Math.min(frameX.length - 1, k + 1)];
    if (mark) put(mark, 'left', `${((fx + (fx2 - fx) * w) * 100).toFixed(2)}%`);
  }
  relang();
  return { update, relang, measure, houses: HOUSES };
}

// ---------------------------------------------------------------- chips anywhere (project pages, catalogue)
// host: an element that contains one .ls and one .ls-chips
export function pick(btn, onPick) {
  const host = btn.closest('[data-ls-host]'); if (!host) return;
  const el = host.querySelector('.ls'), k = +btn.dataset.li;
  host.querySelectorAll('[data-li]').forEach((b) => { const on = b === btn; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  go(el, k);
  onPick?.(host, k);
}
export function bindAll(root, findImg) {
  root.querySelectorAll('[data-ls-host]').forEach((host) => {
    const el = host.querySelector('.ls'); const img = findImg(host);
    if (el && img) bind(el, img.moods);
  });
}
