import { createHero, TL, STAGES, MODELS } from './hero.js?v=7b1bcb9d';
import { buildPlan } from './plan.js?v=f62d565a';
import { createBook } from './book.js?v=32915d56';
import { createLightSection, studyHTML, chipsHTML, bindAll, pick as pickLight } from './light.js?v=b90485c6';

const D = window.HAS;
const Q = new URLSearchParams(location.search);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ------------------------------------------------------------------ i18n
const FA = {
  loading: 'در حال بارگذاری مدل', world: 'جهان', sheet: 'شیت', nav_work: 'آثار', nav_index: 'فهرست', nav_team: 'تیم',
  nav_studio: 'استودیو', nav_contact: 'شروع پروژه', slogan1: 'طراحی در ایران،', slogan2: 'برای جهان.', scroll: 'برای ساختن اسکرول کنید',
  level: 'تراز', floor: 'طبقه', st1: 'پلان', st1d: 'هر ساختمان با یک خط روی کاغذ شروع می‌شود.', st2: 'حجم', st2d: 'نقشه از روی کاغذ بلند می‌شود.',
  st3: 'طبقات', st3d: 'طبقه به طبقه بالا می‌رود.', st4: 'متریال', st4d: 'سنگ، فلز و شیشه — برای ماندن.', st5: 'صبح', st5d: 'اولین نور صبح روی نما.',
  st6: 'شب', st6d: 'و بعد چراغ‌ها روشن می‌شوند.', st7: 'باران', st7d: 'ساخته‌شده برای همه‌ی فصل‌ها.',
  view_project: '← دیدن پروژه', build_another: 'یکی دیگر بساز ↺', pick_label: 'یک ساختمان انتخاب کنید', pick_hint: 'بعد اسکرول کنید تا ساخته شود',
  manifesto_label: 'بیانیه',
  manifesto: 'ما معمارانی از ایرانیم. بیش از پنجاه سال است که برای شهرهایمان خانه، برج و خیابان طراحی می‌کنیم. HASARC همین مهارت را — هر خط، هر جزئیات — به کارفرمایانی در سراسر جهان می‌رساند.',
  s_years: 'سال تجربه', s_gen: 'نسل معمار', s_built: 'پروژه‌ی تیم', s_proj: 'اثر در کاتالوگ', s_countries: 'کشور',
  work_label: 'آثار منتخب', work_title: 'از خط', work_title2: 'تا نشانه.', dwg_label: 'نقشه‌ها', dwg_title: 'هر خط،', dwg_title2: 'از خودمان.',
  dwg_lead: 'پلان، مقطع و اکسونومتریک‌هایی که تیم کشیده — بخشی از معماری که رندرها هیچ‌وقت نشان نمی‌دهند.',
  index_label: 'فهرست آثار', index_title: 'فهرست', index_title2: 'آثار.', f_all: 'همه', f_built: 'ساخته‌شده', f_prof: 'حرفه‌ای', f_acad: 'آکادمیک',
  c_proj: 'پروژه', c_loc: 'مکان', c_year: 'سال', c_type: 'کاربری', c_status: 'وضعیت',
  team_label: 'تیم', team_title: 'یک استودیو.', team_title2: 'پنجاه سال نقشه.',
  proc_label: 'روند کار', proc_title: 'چطور کار می‌کنیم', proc_title2: 'با شما، از هر جای دنیا.',
  p1: 'شرح نیاز', p1d: 'یک تماس، سایت و نیاز شما. ضوابط، اقلیم و بستر را مطالعه می‌کنیم.', p2: 'ایده', p2d: 'اسکیس، حجم و گزینه‌ها — ایده، سریع.',
  p3: 'طراحی', p3d: 'مدل سه‌بعدی، متریال و رندرهایی که می‌شود در آن قدم زد.', p4: 'مدارک فنی', p4d: 'نقشه‌های اجرایی و جزئیات، آماده برای تیم‌های محلی.',
  p5: 'همراهی اجرا', p5d: 'تا ساخته شدن بنا کنار پروژه می‌مانیم.', studio_label: 'استودیو',
  studio_big: 'HASARC استودیوی معماری HAS است — پلی میان معماران ایرانی و کارفرمایان در هر جای دنیا.',
  studio_p1: 'معمارانی با کارهای ساخته‌شده‌ی واقعی، یک دفتر خانوادگی با سه نسل تجربه، و کل زنجیره از اولین اسکیس تا نقشه‌های اجرایی.',
  sv1: 'معماری و طراحی مجموعه', sv2: 'مسکونی و هتل', sv3: 'تجاری و مختلط', sv4: 'طراحی نما', sv5: 'طراحی داخلی', sv6: 'نقشه‌های اجرایی',
  contact_label: 'تماس', c1: 'زمینی دارید؟', c2: 'بیایید طراحی‌اش کنیم.', fm_name: 'نام', fm_email: 'ایمیل', fm_type: 'نوع پروژه', fm_loc: 'محل سایت',
  fm_msg: 'از پروژه بگویید', ca_reply: 'پاسخ', ca_reply_v: 'ظرف ۴۸ ساعت', ca_lang: 'زبان‌های کاری', ca_tz: 'منطقه‌ی زمانی', ca_tz_v: 'تهران · GMT+3:30', ca_mail: 'ایمیل', ca_mail_v: 'به‌زودی', ca_note: 'نقشه‌ی زمین و چند عکس بفرستید — با اولین ایده‌ها برمی‌گردیم.', fm_send: 'ارسال', o1: 'مسکونی', o2: 'هتل و اقامتی', o3: 'تجاری / مختلط', o4: 'داخلی', o5: 'سایر',
  nav_cat: 'کاتالوگ', work_all: 'همه‌ی آثار در کاتالوگ', more_k: 'کاتالوگ آثار', more_t: 'همه‌ی آثار، با نقشه‌ها، رندرها و مشخصات',
  lt_label: 'مطالعه‌ی نور — رزا مطلبی', lt_title: 'یک خانه.', lt_title2: 'همه‌ی نورها.',
  lt_lead: 'رزا مطلبی بیست سال است کنار دریای خزر خانه می‌سازد. اسکرول کنید و خانه‌هایش را در گذر یک روز، یک شب و یک باران ببینید.',
  menu: 'منو', menu_k: 'فهرست برگ‌ها', nav_cat_full: 'کاتالوگ آثار', slogan_short: 'طراحی در ایران، برای جهان.',
  tb_project: 'پروژه', tb_drawn: 'ترسیم', tb_offices: 'دفاتر', tb_off: 'تهران · ساری', tb_scale: 'مقیاس', tb_date: 'تاریخ', tb_sheet: 'شیت', close: 'بستن',
};
const UI = {
  en: { built: 'Built', academic: 'Academic', design: 'In design', by: { 'misaghi-office': 'Misaghi office', 'rosa-motallebi': 'Rosa Motallebi' },
        facts: ['Location', 'Year', 'Type', 'Area', 'Designer', 'Status'], gallery: 'Gallery', drawings: 'Drawings', model: '3D model — drag to orbit', next: 'Next project', sent: 'Prototype — the form is not connected yet.', none: '—',
        touch: 'Touch to turn the model', done: 'Done', model_load: 'Model',
        sent_mail: 'Your email app opens with the brief — send it from there.' },
  fa: { built: 'ساخته‌شده', academic: 'آکادمیک', design: 'در حال طراحی', by: { 'misaghi-office': 'دفتر میثاقی', 'rosa-motallebi': 'رزا مطلبی' },
        facts: ['مکان', 'سال', 'کاربری', 'مساحت', 'طراح', 'وضعیت'], gallery: 'گالری', drawings: 'نقشه‌ها', model: 'مدل سه‌بعدی — بکشید تا بچرخد', next: 'پروژه‌ی بعد', sent: 'نسخه‌ی آزمایشی — فرم هنوز وصل نیست.', none: '—',
        touch: 'برای چرخاندن مدل لمس کنید', done: 'تمام', model_load: 'مدل',
        sent_mail: 'برنامه‌ی ایمیل شما با متن آماده باز می‌شود؛ از همان‌جا بفرستید.' },
};
const SHEETS_FA = { BUILD: 'ساخت', MANIFESTO: 'بیانیه', 'SELECTED WORK': 'آثار منتخب', DRAWINGS: 'نقشه‌ها', 'LIGHT STUDY': 'مطالعه‌ی نور', 'INDEX OF WORKS': 'فهرست آثار', TEAM: 'تیم', PROCESS: 'روند', STUDIO: 'استودیو', CONTACT: 'تماس' };
const EN = {};
$$('[data-i18n]').forEach((el) => { EN[el.dataset.i18n] = el.textContent; });
let lang = Q.get('lang') || localStorage.getItem('has-lang') || 'en';
const known = (v) => typeof v === 'number' || (typeof v === 'string' && v !== 'TBD' && v.trim() !== '');
const UNK = /\bTBD\b|[؟?]\s*$/i;                                                  // "city TBD", "شهر؟"
const noTBD = (v) => !v.split(/\s+[—–-]\s+|،\s*|,\s*/).some((x) => UNK.test(x)) ? v : v.split(/\s+[—–-]\s+|،\s*|,\s*/).filter((x) => !UNK.test(x)).join(v.includes(' — ') ? ' — ' : v.includes('،') ? '، ' : ', ');
const t = (o) => { const v = (o && typeof o === 'object') ? (known(o[lang]) ? o[lang] : known(o.en) ? o.en : null) : (known(o) ? o : null);
  return v == null ? UI[lang].none : noTBD(String(v)) || UI[lang].none; };
const FINE = matchMedia('(hover:hover) and (pointer:fine)');                // a mouse (desk), not a finger
const FA_DIG = (x) => String(x).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const SEASON_FA = { Spring: 'بهار', Summer: 'تابستان', Autumn: 'پاییز', Winter: 'زمستان' };
const yearOf = (p) => {
  const y = p.year == null ? '' : String(p.year); if (!y || y === 'TBD') return UI[lang].none;
  if (lang !== 'fa') return y.replace(/\s*\(.*\)/, '');
  const m = y.match(/\((\w+) (\d{4})\)/);
  return m ? `${SEASON_FA[m[1]] || ''} ${FA_DIG(m[2])}` : FA_DIG(y);
};
const locYear = (p) => [t(p.location), yearOf(p)].filter((x) => x !== UI[lang].none).join(' · ');
const statusOf = (p) => p.status === 'built' ? 'built' : p.category === 'academic' ? 'academic' : p.status === 'design' ? 'design' : null;
const tagHTML = (p) => { const s = statusOf(p); return s ? `<span class="tag ${s} mono">${UI[lang][s]}</span>` : ''; };

function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  $$('[data-i18n]').forEach((el) => { const k = el.dataset.i18n; el.textContent = lang === 'fa' ? (FA[k] ?? EN[k]) : EN[k]; });
  localStorage.setItem('has-lang', lang);
  buildManifesto(); buildWork(); buildSchedule(); buildTeam(); buildMenu(); updateSheet(true); book.relang(); lightSec?.relang();
  if (typeof drawPlan === 'function') { buildPicker(); updateHeroMeta(); drawPlan(); }
  if ($('#proj').classList.contains('open')) { const y = $('#projScroll').scrollTop; route(); $('#projScroll').scrollTop = y; }
}
const toggleLang = () => { lang = lang === 'en' ? 'fa' : 'en'; applyLang(); };
$('#langBtn').addEventListener('click', toggleLang);
$('#menuLang').addEventListener('click', toggleLang);

// ------------------------------------------------------------------ smooth scroll
// Lenis is a separate script (site/vendor); if it did not load, the same calls on the native scroll,
// so the site still works instead of stopping here.
// Only with a mouse. On a touch screen it has nothing to do (no syncTouch: the finger scrolls natively), but it
// still listens to every touchstart / touchmove of the page with passive:false — and Safari on an iPhone then lets
// the busy main thread (the 3-D hero) answer each move of the finger before the page may follow it: the page shook
// under the finger (2026-12-21, the user's iPhone), smooth again once let go. There: the native calls below.
const lockMove = (e) => { if (e.cancelable && !e.composedPath().some((n) => n.hasAttribute && n.hasAttribute('data-lenis-prevent'))) e.preventDefault(); };
const lenis = window.Lenis && FINE.matches ? new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 }) : {
  get scroll() { return scrollY; },
  raf() {},
  // an overlay is open: the page under it stays put (as Lenis did: a finger moves only a data-lenis-prevent scroller)
  stop() { document.documentElement.style.overflow = 'hidden'; addEventListener('touchmove', lockMove, { passive: false }); },
  start() { document.documentElement.style.overflow = ''; removeEventListener('touchmove', lockMove); },
  scrollTo(t, o = {}) {
    const el = typeof t === 'string' ? document.querySelector(t) : null;
    const y = (typeof t === 'number' ? t : el ? el.getBoundingClientRect().top + scrollY : 0) + (o.offset || 0);
    scrollTo({ top: y, behavior: o.immediate ? 'instant' : 'smooth' });
  },
};
$$('a[href^="#"]:not([href^="#/"])').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href'); if (id.length < 2) return;
  e.preventDefault(); if (a.closest('#menu')) return;               // (the menu closes first, then goes there)
  goToAnchor(id);
}));
// A jump that would run through the 3-D hero (a second of its heaviest frames: every stage, the city, the night)
// turns the sheet instead: an ink wipe covers the page, the page jumps under it, the wipe uncovers the new place.
// Shorter ones glide.
const wipe = document.createElement('div');
wipe.className = 'wipe'; wipe.setAttribute('aria-hidden', 'true'); document.body.appendChild(wipe);
wipe.addEventListener('transitionend', () => { if (wipe.classList.contains('out')) wipe.classList.toggle('out', false); });
function goToAnchor(id) {
  const el = id === '#top' ? null : $(id); if (id !== '#top' && !el) return;
  const from = lenis.scroll, to = el ? el.getBoundingClientRect().top + from : 0, vh = innerHeight;
  const h0 = heroSec.offsetTop + vh * 0.5, h1 = heroSec.offsetTop + heroSec.offsetHeight - vh * 1.5;   // the pinned, rendered stretch
  if (Math.min(from, to) > h1 || Math.max(from, to) < h0) { lenis.scrollTo(to, { duration: 1.6 }); return; }
  wipe.classList.toggle('out', false); wipe.classList.add('in');
  setTimeout(() => {
    lenis.scrollTo(to, { immediate: true, force: true });
    requestAnimationFrame(() => requestAnimationFrame(() => { wipe.classList.toggle('in', false); wipe.classList.add('out'); }));
  }, 320);
}

// ------------------------------------------------------------------ layout cache
// Section positions are measured once (and again on resize / when something changes size), never per frame.
const G = { ok: false };
let layoutDirty = true, booted = false;
const setText = (el, v) => { if (el.__t !== v) { el.__t = v; el.textContent = v; } };
const setVar = (el, k, v) => { const c = el.__v || (el.__v = {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } };
function measure() {
  if (!booted) return;                                             // the page is not built yet
  const y = scrollY;
  const abs = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + y, h: r.height }; };
  G.hero = abs(heroSec); G.man = abs(manSec); G.work = abs(workSec); G.dwg = abs(dwgSec);
  G.pinH = heroEl.pin.clientHeight || innerHeight; G.narrow = innerWidth <= 800;
  const tr = track.getBoundingClientRect();
  G.trackX = tr.left - workTx; G.extra = track.scrollWidth - innerWidth;
  G.cards = $$('.card', track).map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left - tr.left, w: r.width, top: r.top + y, h: r.height }; });
  const boxH = dwgBox.clientHeight;
  G.overs = cols.map((c) => Math.max(0, c.scrollHeight - boxH));
  dwgDrift();
  G.sheets = sheets.map((el) => ({ el, ...abs(el) }));
  lightSec.measure(y);
  G.ok = true; layoutDirty = true;
}

// ------------------------------------------------------------------ hero
const heroSec = $('#hero');
const planSvg = $('#plan'), glCanvas = $('#gl');
// the buildings a visitor can build (each has the full sequence; data from scripts/hero_prep.py)
const PICKS = [
  { slug: 'parastar-tower', scale: 200, kind: { en: 'Residential tower', fa: 'برج مسکونی' } },
  { slug: 'golestan-office', scale: 100, kind: { en: 'Office building', fa: 'ساختمان اداری' } },
  { slug: 'daryakenar-hotel', scale: 500, kind: { en: 'Seaside hotel', fa: 'هتل ساحلی' } },
].filter((m) => MODELS[m.slug]).map((m) => ({ ...m, p: D.projects.find((x) => x.slug === m.slug) }));
let pick = PICKS.find((m) => m.slug === Q.get('m')) || PICKS[0];
let firstReady = false, autoBuild = false;
const heroSwap = $('#heroSwap');
const hero = createHero(glCanvas, {
  onProgress: (slug, f) => {
    if (!firstReady) $('#loaderPct').textContent = String(Math.round(f * 100)).padStart(3, '0');
    const c = $(`.pick[data-slug="${slug}"]`); if (c) c.style.setProperty('--load', f.toFixed(3));
    if (firstReady && slug === pick.slug) { heroSwap.style.setProperty('--load', f.toFixed(3)); setText($('b', heroSwap), pct(f)); }
  },
  onReady: (slug) => {
    swapping(false);
    drawPlan(); updateHeroMeta();
    document.body.dataset.hero = slug;                         // (tools wait for this: the model is in and warm)
    (window.requestIdleCallback || setTimeout)(loadWorkImgs, { timeout: 1500 });
    if (!firstReady) { firstReady = true; finishLoading(); }
    if (autoBuild) {                                           // (not when the visitor has scrolled on meanwhile)
      autoBuild = false; const top = heroSec.offsetTop, len = heroSec.offsetHeight - innerHeight;
      if (scrollY < top + len * 0.08) lenis.scrollTo(top + len * 0.085, { duration: 2.4 });
    }
    // the other buildings' files come into the browser's cache while the page rests: a change of building took ~10 s on a phone
    if (!navigator.connection?.saveData) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => hero.prefetch(PICKS.map((m) => m.slug)), { timeout: 4000 }), 3000);
  },
});
hero.load(pick.slug);
// while another building loads: the old one leaves the sheet at once and the new one's name and progress stand under
// the title (before, a visitor who scrolled on meanwhile was shown the building he had just left)
function pct(f) { const n = Math.round(f * 100); return lang === 'fa' ? FA_DIG(n) + '٪' : n + '%'; }
function swapping(on) {
  heroSec.classList.toggle('swap', on);
  if (!on) { $$('.pick').forEach((c) => c.classList.toggle('loading', false)); return; }
  $('span', heroSwap).textContent = pick.p ? t(pick.p.title) : pick.slug;
  heroSwap.style.setProperty('--load', 0); setText($('b', heroSwap), pct(0));
}
const planTitle = (m) => {
  const n = m.p ? m.p.title : { en: m.slug, fa: m.slug };
  return { en: ['TYPICAL FLOOR PLAN', `${n.en.toUpperCase()} — SCALE 1:${m.scale}`], fa: ['پلان طبقه‌ی تیپ', `${n.fa} — مقیاس ۱:${FA_DIG(m.scale)}`] };
};
function drawPlan() {
  if (!hero.plan) return;
  const m = PICKS.find((x) => x.slug === hero.slug) || pick;
  buildPlan(planSvg, hero.plan, hero.projector(), { lang, title: planTitle(m) });
}
function updateHeroMeta() {
  const m = (!heroSec.classList.contains('swap') && PICKS.find((x) => x.slug === hero.slug)) || pick, i = PICKS.indexOf(m);
  const by = m.p ? UI[lang].by[m.p.designer] : '';
  $('#heroFig').textContent = `FIG. ${String(i + 1).padStart(2, '0')} — ${m.p ? t(m.p.title) : m.slug}${by ? ' · ' + by : ''}`;
  $('#heroOpen').setAttribute('href', `#/work/${m.slug}`);
  $$('.pick').forEach((c) => c.classList.toggle('on', c.dataset.slug === m.slug));
}
// picker cards: a tiny plan of each building, drawn from its plan.json
function buildPicker() {
  $('#pickRow').innerHTML = PICKS.map((m, i) => {
    const pr = m.p, st = statusOf(pr || {});
    return `<button class="pick${m.slug === pick.slug ? ' on' : ''}" data-slug="${m.slug}" type="button">
      <svg class="thumb" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid meet"></svg>
      <span class="n mono">${String(i + 1).padStart(2, '0')}</span>
      <b>${pr ? t(pr.title) : m.slug}</b>
      <small class="mono">${t(m.kind)}${st ? ' · ' + UI[lang][st] : ''}</small>
      <i class="bar"></i></button>`;
  }).join('');
  PICKS.forEach((m) => {
    const draw = (pl) => {
      const svg = $(`.pick[data-slug="${m.slug}"] .thumb`); if (!svg) return;
      const [x0, z0, x1, z1] = pl.bbox, k = Math.min(104 / (x1 - x0), 64 / (z1 - z0)), ox = 60 - (x0 + x1) / 2 * k, oz = 40 - (z0 + z1) / 2 * k;
      const d = pl.walls.filter((w) => w.length > 1).map((w) => 'M' + w.map(([x, z]) => `${(ox + x * k).toFixed(1)} ${(oz + z * k).toFixed(1)}`).join('L')).join('');
      svg.innerHTML = `<path pathLength="1" d="${d}"/>`;
    };
    if (m.plan) draw(m.plan); else fetch(D.hero?.[m.slug]?.plan || `media/hero/${m.slug}/plan.json`).then((r) => r.json()).then((pl) => { m.plan = pl; draw(pl); }).catch(() => {});
  });
}
$('#pickRow').addEventListener('click', (e) => {
  const c = e.target.closest('.pick'); if (!c) return;
  const m = PICKS.find((x) => x.slug === c.dataset.slug); if (!m) return;
  pick = m;
  const q = new URLSearchParams(location.search); q.set('m', m.slug); history.replaceState(null, '', '?' + q + location.hash);
  $$('.pick').forEach((x) => x.classList.toggle('on', x === c));
  const row = $('#pickRow'), d = c.getBoundingClientRect(), r = row.getBoundingClientRect();   // phones: the picked card whole on the screen
  if (row.scrollWidth > row.clientWidth + 4) row.scrollBy({ left: d.left + d.width / 2 - r.left - r.width / 2, behavior: 'smooth' });
  autoBuild = true;
  if (hero.slug === m.slug && !hero.loading) { hero.load(m.slug); return; }
  c.classList.add('loading'); c.style.setProperty('--load', 0);
  swapping(true); updateHeroMeta();
  hero.load(m.slug).catch(() => {                              // no connection: back to the building that is there
    if (pick !== m) return;
    pick = PICKS.find((x) => x.slug === hero.slug) || pick; autoBuild = false; swapping(false); updateHeroMeta();
  });
});
$('#heroAgain').addEventListener('click', (e) => { e.preventDefault(); lenis.scrollTo(0, { duration: 2.2 }); });
let introDone = false;
function finishLoading() {
  $('#loaderPct').textContent = '100';
  if (Q.has('noload')) $('#loader').style.display = 'none';
  setTimeout(() => { $('#loader').classList.add('done'); document.body.classList.remove('is-loading'); document.body.classList.add('ready'); }, Q.has('noload') ? 0 : 700);
  setTimeout(() => { introDone = true; $('.hero-title').classList.add('live'); }, Q.has('noload') ? 0 : 2400);
}
const stagesEl = $$('.hero-stages li');
const seg = (p, r) => clamp((p - r[0]) / (r[1] - r[0]));
const heroEl = { level: $('.hero-level'), stages: $('.hero-stages'), lvl: $('#lvl'), flr: $('#flr'), pin: $('.hero-pin'),
  ruler: $('#rulerFill'), scale: $('#scale'), end: $('.hero-end') };
let heroKey = '';
function heroUpdate(y, vh) {
  const top = G.hero.top, len = G.hero.h - G.pinH;
  const p = Q.has('p') ? parseFloat(Q.get('p')) : clamp((y - top) / len);
  hero.progress = p;
  hero.active = y < top + G.hero.h;
  // well past it on a phone: the hero hands back its GPU memory (~130 MB), and has it again a screen before it shows
  if (!FINE.matches) { const past = y - top - G.hero.h; if (past > 1.6 * vh) hero.park(true); else if (past < 1.1 * vh && hero.park(false)) drawPlan(); }
  const inf = hero.info;
  const key = `${p.toFixed(5)}|${introDone}|${inf.level.toFixed(2)}|${inf.floor}|${inf.floors}|${(inf.day || 0).toFixed(3)}`;
  if (key === heroKey && !layoutDirty) return;               // nothing moved: no style writes at all
  heroKey = key;
  const show = (a, b, c, d) => clamp((p - a) / (b - a)) * (1 - clamp((p - c) / (d - c)));
  // 1 — the slogan and the picker, alone; past a small scroll they leave, on their own clock (main.css .built): tied to the
  // scroll, a finger that stopped there left half a headline standing
  heroEl.pin.classList.toggle('built', p > TL.title[0]);
  // 2 — the plan draws itself (SVG); 3 — the 3-D scene takes over
  planSvg.style.setProperty('--p', p.toFixed(4));
  planSvg.style.opacity = 1 - seg(p, TL.svgOut);
  planSvg.style.visibility = p > TL.svgOut[1] ? 'hidden' : 'visible';
  glCanvas.style.opacity = seg(p, TL.poche);
  heroEl.level.style.opacity = show(0.27, 0.29, 0.555, 0.59);
  heroEl.stages.style.opacity = clamp((p - 0.045) / 0.03);
  let st = 0; STAGES.forEach((s, i) => { if (p >= s) st = i; });
  stagesEl.forEach((li, i) => li.classList.toggle('on', i === st));
  setText(heroEl.lvl, '+' + inf.level.toFixed(2));
  setText(heroEl.flr, `${String(inf.floor).padStart(2, '0')} / ${inf.floors}`);
  setVar(heroEl.pin, '--day', (inf.day || 0).toFixed(3));
  setVar(heroEl.ruler, '--hp', p.toFixed(4));
  setText(heroEl.scale, String(Math.round(200 - 150 * clamp((p - 0.66) / 0.3))));
  heroEl.end.classList.toggle('show', p > 0.93); heroEl.pin.classList.toggle('end', p > 0.93);
}

// ------------------------------------------------------------------ manifesto
let manWords = [], manN = -1;
function buildManifesto() {
  const el = $('#manifestoText');
  const hl = /^(Iran\.?|world\.?|ایرانیم\.?|جهان|HASARC)$/i;
  el.innerHTML = el.textContent.split(/\s+/).map((w) => `<span class="w${hl.test(w) ? ' hl' : ''}">${w}</span>`).join(' ');
  manWords = $$('.w', manSec); manN = -1;
}
const manSec = $('#manifesto');
let counted = false;
function manifestoUpdate(y, vh) {
  const top = G.man.top - y;
  const p = clamp((vh * 0.85 - top) / (G.man.h * 0.75));
  const n = Math.floor(p * manWords.length * 1.25);
  if (n !== manN) {                                          // only the words that changed side
    const a = manN < 0 ? 0 : Math.min(n, manN), b = manN < 0 ? manWords.length : Math.max(n, manN);
    for (let i = a; i < Math.min(b, manWords.length); i++) manWords[i].style.opacity = i < n ? 1 : 0.14;
    manN = n;
  }
  if (!counted && top < vh * 0.4) {
    counted = true;
    $$('[data-count]').forEach((b) => {
      const to = +b.dataset.count, t0 = performance.now();
      const tick = (now) => { const k = clamp((now - t0) / 1600); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
}

// ------------------------------------------------------------------ selected work (horizontal)
// the cards' pictures load after the hero model (they competed with it), while the browser is idle — long
// before the visitor scrolls to them, so they are decoded by then
let workImgs = false;
function loadWorkImgs() {
  if (workImgs) return; workImgs = true;
  $$('[data-bg]', track).forEach((el) => { el.style.backgroundImage = `url(${el.dataset.bg})`; });
}
const featured = D.projects.filter((p) => p.featured !== null && p.images.length).sort((a, b) => a.featured - b.featured);
const track = $('#workTrack'), workSec = $('#work');
function buildWork() {
  const slim = innerWidth <= 800, lite = slim && innerWidth * devicePixelRatio <= 900;   // a phone: the 1200 px picture (at 2×: 900) is enough
  track.innerHTML = featured.map((p, i) => {
    const im = p.images[0], col = lite ? im.thumb : (slim && im.mid) || im.src;
    const ar = clamp(im.w / im.h, 0.72, 1.75).toFixed(3);
    return `<a class="card" href="#/work/${p.slug}" style="--ar:${ar}">
      <div class="img bw" data-bg="${im.thumb}"${workImgs ? ` style="background-image:url(${im.thumb})"` : ''}></div>
      <div class="img col" data-bg="${col}"${workImgs ? ` style="background-image:url(${col})"` : ''}></div>
      <i class="scanline"></i>
      <span class="no mono">${String(i + 1).padStart(2, '0')}</span>${tagHTML(p)}
      <div class="meta"><div><h3>${t(p.title)}</h3><div class="sub mono">${locYear(p)}</div></div>
      <div class="mono" style="color:rgba(236,232,224,.6)">${UI[lang].by[p.designer]}</div></div></a>`;
  }).join('') + moreCard();
  $('#workTot').textContent = String(featured.length).padStart(2, '0');
  requestAnimationFrame(sizeWork);
}
// last card of the track: the rest of the work, in the catalogue
function moreCard() {
  const W = book.works, rest = W.length - featured.length;
  const pics = W.filter((w) => !featured.some((p) => p.slug === w.id) && w.renders.length).slice(0, 12);
  const L = lang === 'fa' ? { k: 'کاتالوگ آثار', t: 'اثر دیگر', c: 'دیدن همه' } : { k: 'Catalogue of works', t: 'more works', c: 'See them all' };
  return `<a class="card card-more" href="#/works"><div class="cm-grid">${pics.map((w) => `<img loading="lazy" src="${(innerWidth <= 800 && w.renders[0].mini) || w.renders[0].thumb}" alt="">`).join('')}</div>
    <div><div class="mono" style="color:var(--grey)">${L.k}</div><b>+${num(rest)}</b><span>${L.t}</span><div class="mono">${L.c} <span class="arr">→</span></div></div></a>`;
}
function sizeWork() {
  if (innerWidth <= 800) workSec.style.removeProperty('--work-h');
  else workSec.style.setProperty('--work-h', `${track.scrollWidth - innerWidth + innerHeight * 1.4}px`);
  measure();
}
const workBar = $('#workBar'), workIdx = $('#workIdx');
let workP = -1, workTx = 0;
function workUpdate(y, vh) {
  if (!workImgs && G.work.top - y < vh * 3) loadWorkImgs();    // (a deep link straight down the page)
  if (G.narrow) {
    if (y + vh < G.work.top - vh || y > G.work.top + G.work.h) return;
    G.cards.forEach((c) => {
      const s = clamp((vh * 0.9 - (c.top - y)) / (vh * 0.48));
      setVar(c.el, '--scan', (s * 100).toFixed(1) + '%');
      setVar(c.el, '--scan-o', s > 0.001 && s < 0.999 ? '1' : '0');
    });
    return;
  }
  const p = clamp((y - G.work.top) / (G.work.h - vh));
  if (p === workP && !layoutDirty) return;
  workP = p; workTx = -p * G.extra;
  track.style.transform = `translate3d(${workTx}px,0,0)`;
  workBar.style.width = (p * 100) + '%';
  let cur = 0;
  G.cards.forEach((c, i) => {
    const left = G.trackX + workTx + c.x;
    const s = clamp((innerWidth * 0.92 - left) / (c.w * 0.9));
    setVar(c.el, '--scan', (s * 100).toFixed(2) + '%');
    setVar(c.el, '--scan-o', s > 0.001 && s < 0.999 ? '1' : '0');
    if (left < innerWidth * 0.5) cur = i;
  });
  setText(workIdx, String(cur + 1).padStart(2, '0'));
}

// ------------------------------------------------------------------ drawings wall
const dwgPool = [];
['bozorgi-duplex', 'daryakenar-hotel', 'ghalat-hostel', 'wave-villa', 'north-tehran-villa', 'social-housing', '15-khordad', 'mohajer', 'sooleh-workshop', 'babolsar-villa', 'golestan-office', 'apartments']
  .map((s) => D.projects.find((x) => x.slug === s)).filter(Boolean)
  .reduce((acc, p) => { p.drawings.slice(0, 2).forEach((d, i) => (acc[i] ||= []).push({ d, p, i })); return acc; }, [])
  .forEach((round) => dwgPool.push(...round));
const cols = $$('.dwg-col');
// a sheet hangs 170 px wide on a phone, ~450 on a desk: the 900 px picture is enough for most (the 1800 px one is 9 MB in memory)
const dwgSet = (d) => `src="${d.thumb}" srcset="${d.thumb} ${Math.round(d.w * Math.min(1, 900 / Math.max(d.w, d.h)))}w, ${d.src} ${d.w}w" sizes="(max-width:800px) 45vw, 31vw"`;
for (let k = 0; k < Math.min(dwgPool.length, 24); k++) {
  const o = dwgPool[k];
  cols[k % 3].insertAdjacentHTML('beforeend', `<figure class="dwg"><img loading="lazy" ${dwgSet(o.d)} alt=""><figcaption class="mono">FIG. ${String(k + 1).padStart(2, '0')} — ${o.p.title.en}</figcaption></figure>`);
}
const dwgSec = $('#drawings'), dwgBox = $('.dwg-cols', dwgSec);
// On a touch screen the columns drift on their own clock — an animation the compositor runs — instead of following
// the scroll: a finger scrolls the page natively (an iPhone at 120 Hz while the page draws at 60), and anything the
// script moves *against* that scroll lags it by a frame, back and forth: the wall shook (2026-12-21).
const DRIFT = !FINE.matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
let dwgAnims = [], dwgLive = false, dwgKey = '';
function dwgDrift() {
  const key = G.overs.map((o) => Math.round(o / 4)).join();
  if (!DRIFT || key === dwgKey) return;
  dwgKey = key;
  const was = dwgAnims; dwgAnims = [];
  cols.forEach((c, i) => {
    const old = was[i], o = G.overs[i]; if (old) old.cancel();
    if (!o) { dwgAnims[i] = null; return; }
    const dur = clamp(o / 26, 12, 80) * [1, 1.3, 0.85][i] * 1000;
    const a = c.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,${-Math.round(o)}px,0)` }],
      { duration: dur, iterations: Infinity, direction: i === 1 ? 'alternate-reverse' : 'alternate', easing: 'ease-in-out' });
    if (old && old.currentTime != null) a.currentTime = old.currentTime * dur / old.effect.getTiming().duration;   // (no jump)
    if (!dwgLive) a.pause();
    dwgAnims[i] = a;
  });
}
if (DRIFT) new IntersectionObserver(([e]) => {
  dwgLive = e.isIntersecting; dwgAnims.forEach((a) => a && (dwgLive ? a.play() : a.pause()));
}, { rootMargin: '50% 0px' }).observe(dwgBox);
let dwgP = -1;
function drawingsUpdate(y, vh) {
  if (!FINE.matches) return;                                     // (touch: dwgDrift)
  const p = clamp((vh - (G.dwg.top - y)) / (G.dwg.h + vh));
  if (p === dwgP && !layoutDirty) return;
  dwgP = p;
  // each column travels through its own overflow at a different speed — never past its end
  cols.forEach((c, i) => {
    const over = G.overs[i], k = [0.7, 0.35, 1][i];
    const t = i === 1 ? 1 - clamp(p * k * 1.4) : clamp(p * k * 1.25);
    c.style.transform = `translate3d(0,${(-over * t).toFixed(1)}px,0)`;
  });
}

// ------------------------------------------------------------------ index schedule
const sched = $('#schedule'), prev = $('#indexPreview');
let filter = 'all';
function buildSchedule() {
  $$('.row:not(.head)', sched).forEach((r) => r.remove());
  book.works.forEach((w, i) => {
    const s = statusOf(w);
    sched.insertAdjacentHTML('beforeend', `<a class="row" href="${w.page ? '#/work/' + w.id : '#/works/' + w.id}" data-slug="${w.id}" data-cat="${w.category}" data-status="${w.status}">
      <span class="n mono">${String(i + 1).padStart(2, '0')}</span><span class="t">${t(w.title)}</span><span>${w.location ? t(w.location) : UI[lang].none}</span>
      <span class="mono">${yearOf(w)}</span><span>${t(w.type)}</span><span>${s ? `<span class="tag ${s} mono">${UI[lang][s]}</span>` : '<span class="mono">—</span>'}</span></a>`);
  });
  applyFilter();
}
function applyFilter() {
  $$('.row:not(.head)', sched).forEach((r) => {
    const ok = filter === 'all' || (filter === 'built' ? r.dataset.status === 'built' : r.dataset.cat === filter);
    r.classList.toggle('hide', !ok);
  });
}
$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  filter = b.dataset.f; $$('#filters button').forEach((x) => x.classList.toggle('on', x === b)); applyFilter();
});
sched.addEventListener('mouseover', (e) => {
  const r = e.target.closest('.row:not(.head)'); if (!r || !FINE.matches) return;
  const w = book.works.find((x) => x.id === r.dataset.slug);
  const src = w?.renders[0]?.thumb || w?.drawings[0]?.thumb;
  if (src) { $('img', prev).src = src; prev.classList.add('on'); }
});
sched.addEventListener('mouseleave', () => prev.classList.remove('on'));

// ------------------------------------------------------------------ team
function buildTeam() {
  const P = D.people;
  const cards = [
    { id: 'misaghi-office', ph: P['misaghi-office'].photo, role: { en: 'Three generations · Tehran & Sari', fa: 'سه نسل · تهران و ساری' },
      bio: { en: P['misaghi-office'].bio, fa: 'یک دفتر خانوادگی با بیش از نیم قرن تجربه‌ی معماری در ایران؛ سه نسل معمار — پدر، پسر و نوه — که هر پروژه را از ایده تا نقشه‌های اجرایی پیش می‌برند.' } },
    { id: 'rosa-motallebi', ph: P['rosa-motallebi'].photo, role: { en: 'Architect & painter · 20 years', fa: 'معمار و نقاش · ۲۰ سال' },
      bio: { en: P['rosa-motallebi'].bio, fa: 'بیست سال تجربه و بیش از سی پروژه‌ی داخلی و بیرونی — خصوصی و تجاری، از جمله بیمارستان — طراحی و اجرا شده با توجه به فرهنگ، اقلیم و معماری اطراف. نقاشی که آثارش در ایران و خارج به نمایش درآمده است.' },
      paintings: P['rosa-motallebi'].paintings },
  ];
  $('#teamGrid').innerHTML = cards.map((c) => `<article class="person">
    <div class="ph${c.dwg ? ' dwg-ph' : ''}">${c.ph ? `<img loading="lazy" src="${c.ph}" alt="">` : ''}</div>
    <h3>${t(D.people[c.id].name)}</h3><div class="role mono">${t(c.role)}</div><p>${t(c.bio)}</p>
    ${c.paintings ? `<div class="paintings">${c.paintings.slice(0, 7).map((s) => `<img loading="lazy" src="${s}" alt="">`).join('')}</div>` : ''}
  </article>`).join('');
  if (!FINE.matches) $$('.person').forEach((el) => litIO.observe(el));      // touch: the photo takes its colour in view
}
const litIO = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('lit', e.intersectionRatio > 0.55)), { threshold: [0, 0.55, 1] });

// ------------------------------------------------------------------ project overlay: the catalogue
// cover spread (render beside title, summary, title block, contents) → key points → chapters of
// captioned plates in justified rows with a sticky legend → drawings → 3D model → title block + next.
// Data: p.cat from content/catalogue.json (scripts/build_site.py).
const proj = $('#proj'), projScroll = $('#projScroll');
// = scripts/model_posters.py (the still of the plate is rendered from this very URL; zoom: build_site.py MODEL_ZOOM)
const modelView = (p) => `${D.viewer || 'dev/viewer.html?v=0'}&f=../${p.model}&mode=color&clean=1&view=three&zoom=${p.model_zoom || 1.2}&hide=${encodeURIComponent('ctx_*')}`;
const CU = {
  en: { cat: 'Project catalogue', sheet: 'Sheet', points: 'Key points', ch: 'Ch.', contents: 'Contents', plates: (n) => `${n} ${n === 1 ? 'plate' : 'plates'}`,
        sheets: (n) => `${n} ${n === 1 ? 'sheet' : 'sheets'}`, model_t: 'The model', model_d: 'Geometry from the office’s own Rhino model, prepared for the web. Drag to orbit, scroll to zoom.',
        watch: 'Watch it being built', dwg: 'Drawings', enlarge: 'View', project: 'Project', design: 'Design', status: 'Status', date: 'Date', slogan: 'Drawn in Iran. Built for the World.' },
  fa: { cat: 'کاتالوگ پروژه', sheet: 'برگ', points: 'نکته‌های کلیدی', ch: 'فصل', contents: 'فهرست', plates: (n) => `${FA_DIG(n)} تصویر`,
        sheets: (n) => `${FA_DIG(n)} برگ`, model_t: 'مدل', model_d: 'هندسه از مدل راینوی خود دفتر، آماده‌شده برای وب. بکشید تا بچرخد، اسکرول برای زوم.',
        watch: 'ساخته‌شدنش را ببینید', dwg: 'نقشه‌ها', enlarge: 'نمایش', project: 'پروژه', design: 'طراح', status: 'وضعیت', date: 'تاریخ', slogan: 'طراحی در ایران، برای جهان' },
};
const num = (x) => lang === 'fa' ? FA_DIG(x) : String(x);
const pad2 = (n) => String(n).padStart(2, '0');
const attr = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// split ordered items into rows whose aspect sums sit near `target` (DP, ≤ max per row)
function justify(ars, target, max = 4) {
  const n = ars.length, best = [0], cut = [0];
  for (let j = 1; j <= n; j++) {
    best[j] = Infinity;
    for (let i = Math.max(0, j - max); i < j; i++) {
      let s = 0; for (let k = i; k < j; k++) s += ars[k];
      const c = best[i] + (s - target) ** 2 + 0.15;
      if (c < best[j]) { best[j] = c; cut[j] = i; }
    }
  }
  const rows = []; for (let j = n; j > 0; j = cut[j]) rows.unshift([cut[j], j]);
  return rows;
}
let LB = [], lbI = 0;
function plateRows(list, cls = '') {
  const narrow = innerWidth < 900;
  const W = narrow ? innerWidth : innerWidth * 0.7, target = Math.min(3, Math.max(1.4, W / (innerHeight * 0.6)));
  const ars = list.map((m) => Math.min(3.2, Math.max(0.45, m.w / m.h)));
  return justify(ars, target).map(([a, b]) => {
    const S = ars.slice(a, b).reduce((x, y) => x + y, 0);
    return `<div class="c-row" style="max-width:calc(${S.toFixed(3)} * 80vh)">${list.slice(a, b).map((m, j) => {
      const ar = ars[a + j], vw = narrow ? 100 : Math.round(ar / S * 72);
      const set = m.thumb ? `srcset="${m.thumb} 900w, ${m.src} ${m.w}w" sizes="${vw}vw"` : '';
      if (m.moods?.length > 1) return `<figure class="c-pl${cls}" data-k="${m.k}" data-ls-host style="flex:${ar.toFixed(3)} 1 0;aspect-ratio:${ar.toFixed(3)}">
        ${studyHTML(m, { sizes: `${vw}vw` })}${chipsHTML(m, lang)}<span class="c-fig mono">${m.fig}</span></figure>`;
      return `<figure class="c-pl${cls}" data-k="${m.k}" style="flex:${ar.toFixed(3)} 1 0;aspect-ratio:${ar.toFixed(3)}">
        <img loading="lazy" src="${m.thumb || m.src}" ${set} alt="${attr(m.cap ? t(m.cap) : '')}"><span class="c-fig mono">${m.fig}</span></figure>`;
    }).join('')}</div>`;
  }).join('');
}
function openProject(slug) {
  const i = D.projects.findIndex((p) => p.slug === slug); if (i < 0) return;
  const p = D.projects[i], nx = D.projects[(i + 1) % D.projects.length], u = UI[lang], c = CU[lang];
  const cat = p.cat || { cover: p.images[0], chapters: [], points: [] };
  const P = num(pad2(i + 1)), st = statusOf(p);
  // one running figure list for the whole project (cover, plates, drawings) → lightbox order
  LB = []; const add = (m, cap, kind) => { const k = LB.length, fig = `${P}.${num(k + 1)}`; LB.push({ ...m, cap, fig, kind }); return { ...m, cap, fig, k }; };
  const cover = cat.cover ? add(cat.cover, cat.cover.cap, 'r') : (p.drawings[0] ? add(p.drawings[0], null, 'd') : null);
  const chapters = cat.chapters.map((ch) => ({ ...ch, plates: ch.plates.map((m) => add(m, m.cap, 'r')) }));
  const dwgs = p.drawings.slice(cat.cover ? 0 : 1).map((d, k) => add(d, { en: `Sheet ${k + 1}`, fa: `برگ ${FA_DIG(k + 1)}` }, 'd'));
  const area = p.area && p.area !== 'TBD' && p.area !== '-' ? p.area : u.none;
  const facts = [t(p.location), yearOf(p), t(p.type), area, u.by[p.designer], st ? u[st] : u.none];
  // contents (ToC with leaders)
  const toc = [];
  if (cat.points.length) toc.push([c.points, num(cat.points.length), 'pts']);
  chapters.forEach((ch, k) => toc.push([t(ch.t), num(ch.plates.length), 'ch' + k]));
  if (dwgs.length) toc.push([t(cat.dwg_t) !== u.none ? t(cat.dwg_t) : c.dwg, num(dwgs.length), 'dwg']);
  if (p.model) toc.push([c.model_t, '3D', 'mod']);
  let chN = cat.points.length ? 1 : 0;
  const side = (title, count, body = '', legend = []) => `<aside class="c-side"><div class="c-side-in">
      <div class="c-chno mono"><span>${c.ch} ${num(pad2(++chN))}</span><span>${count}</span></div>
      <h2>${title}</h2>${body}
      ${legend.length ? `<ol class="c-legend">${legend.map((m) => `<li data-k="${m.k}"><b class="mono">${m.fig}</b><span>${t(m.cap)}</span></li>`).join('')}</ol>` : ''}
    </div></aside>`;
  const words = t(p.title).split(/\s+/), sum = cat.summary?.[lang] || p.summary[lang] || cat.summary?.en || p.summary.en;
  projScroll.innerHTML = `<article class="cat">
    <header class="c-cover">
      <div class="c-info">
        <div class="c-sheet mono"><span>${c.sheet} <bdi dir="ltr">P-${P} / ${num(D.projects.length)}</bdi></span><span>HASARC — ${c.cat}</span></div>
        <h1 class="c-title">${words.map((w, k) => `<span style="--i:${k}">${w}</span>`).join(' ')}</h1>
        <div class="c-meta mono">${tagHTML(p)}<span>${[t(p.location), yearOf(p)].filter((x) => x !== u.none).join(' · ')}</span></div>
        ${sum ? `<p class="c-sum">${sum}</p>` : ''}
        <dl class="c-tb">${u.facts.map((f, k) => `<div><dt class="mono">${f}</dt><dd>${facts[k]}</dd></div>`).join('')}</dl>
        ${toc.length ? `<nav class="c-toc"><div class="mono">${c.contents}</div><ol>${toc.map(([a, n, go], k) => `<li><button type="button" data-go="${go}"><span class="mono">${num(pad2(k + 1))}</span><span class="tt">${a}</span><i></i><span class="mono">${n}</span></button></li>`).join('')}</ol></nav>` : ''}
      </div>
      ${cover ? `<figure class="c-hero${LB[0].kind === 'd' ? ' dw' : ''}" data-k="${cover.k}"${cover.moods?.length > 1 ? ' data-ls-host' : ''}>${cover.moods?.length > 1
          ? studyHTML(cover, { eager: true }) + chipsHTML(cover, lang) : `<img src="${cover.src}" alt="${attr(cover.cap ? t(cover.cap) : '')}">`}
        <figcaption class="mono"><span><bdi dir="ltr">FIG. ${cover.fig}</bdi>${cover.cap ? ' — ' + t(cover.cap) : ''}</span><span>${num(pad2(1))} / ${num(pad2(LB.length))} ⤢</span></figcaption></figure>` : '<div></div>'}
    </header>
    ${cat.points.length ? `<section class="c-points" data-sec="pts"><div class="c-lab mono"><span>${c.ch} ${num(pad2(1))} — ${c.points}</span><i></i><span>${t(p.title)}</span></div>
      <ol style="--n:${cat.points.length}">${cat.points.map((pt, k) => `<li><span class="c-pn">${num(pad2(k + 1))}</span><h3>${t(pt.t)}</h3><p>${t(pt.d)}</p></li>`).join('')}</ol></section>` : ''}
    ${chapters.map((ch, k) => `<section class="c-ch${k % 2 ? ' alt' : ''}" data-sec="ch${k}">
      ${side(t(ch.t), c.plates(ch.plates.length), ch.d ? `<p>${t(ch.d)}</p>` : '', ch.plates.filter((m) => m.cap))}
      <div class="c-plates">${plateRows(ch.plates)}</div></section>`).join('')}
    ${dwgs.length ? `<section class="c-ch c-dwg${chapters.length % 2 ? ' alt' : ''}" data-sec="dwg">
      ${side(t(cat.dwg_t) !== u.none ? t(cat.dwg_t) : c.dwg, c.sheets(dwgs.length))}
      <div class="c-plates">${plateRows(dwgs, ' dw')}</div></section>` : ''}
    ${p.model ? `<section class="c-ch c-mod${(chapters.length + (dwgs.length ? 1 : 0)) % 2 ? ' alt' : ''}" data-sec="mod">
      ${side(c.model_t, '3D', `<p>${c.model_d}</p>${MODELS[p.slug] ? `<button class="c-watch mono" type="button" data-watch="${p.slug}">▶ ${c.watch}</button>` : ''}`)}
      <div class="c-plates"><div class="p-model" data-view="${modelView(p)}">${p.poster ? `<img class="p-poster" src="${p.poster}" alt="" loading="lazy" decoding="async">` : ''}<span class="p-load mono"></span><button type="button" class="p-touch mono" data-touch><span>${u.touch}</span></button></div></div></section>` : ''}
    <footer class="c-end">
      <dl class="c-tb2 mono">
        <div class="brand"><dt>HASARC</dt><dd>${c.slogan}</dd></div>
        <div><dt>${c.project}</dt><dd>${t(p.title)}</dd></div>
        <div><dt>${c.design}</dt><dd>${u.by[p.designer]}</dd></div>
        <div><dt>${c.sheet}</dt><dd><bdi dir="ltr">P-${P} / ${num(D.projects.length)}</bdi></dd></div>
        <div><dt>${c.status}</dt><dd>${st ? u[st] : u.none}</dd></div>
        <div><dt>${c.date}</dt><dd>${yearOf(p)}</dd></div>
      </dl>
      <a class="c-next" href="#/work/${nx.slug}">
        <span><small class="mono">${u.next} — <bdi dir="ltr">P-${num(pad2((i + 1) % D.projects.length + 1))}</bdi></small><b>${t(nx.title)} <em>→</em></b></span>
        ${(nx.cat?.cover || nx.images[0] || nx.drawings[0]) ? `<img loading="lazy" src="${(nx.cat?.cover || nx.images[0] || nx.drawings[0]).thumb || (nx.cat?.cover || nx.images[0] || nx.drawings[0]).src}" alt="">` : ''}
      </a>
    </footer>
  </article><div class="c-prog"></div>`;
  bindAll(projScroll, (host) => LB[+host.dataset.k]);
  projScroll.scrollTop = 0;
  proj.classList.add('open'); proj.setAttribute('aria-hidden', 'false');
  lenis.stop(); hero.active = false;
  catReveal();
}
// reveal plates as they enter (root: the overlay's own scroller)
let catIO = null;
function catReveal() {
  catIO?.disconnect();
  catIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); catIO.unobserve(e.target); } }),
    { root: projScroll, rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  $$('.c-pl, .c-side-in, .c-points li, .c-tb2, .c-next, .p-model', projScroll).forEach((el) => catIO.observe(el));
  modelIO?.disconnect(); clearTimeout(modelT); modelNear = null;
  if (HOVER.matches) {
    modelIO = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting && !e.target.dataset.on) modelNear = e.target; else if (modelNear === e.target) modelNear = null; });
      modelRest();
    }, { root: projScroll, threshold: 0.4 });
    $$('.p-model', projScroll).forEach((b) => modelIO.observe(b));
  }
}
// the 3-D model: the plate shows a still of the very view the viewer opens in (scripts/model_posters.py); the
// live viewer (3–11 MB, and ~0.3–0.8 s of shader compiling on the main thread the page shares with it) is
// loaded only when it is wanted — on a desk when the plate is in view and the page has rested 0.4 s, or at a
// click; on a phone at the touch — then fades in over the still. Nothing is paid by a visitor scrolling past.
const HOVER = matchMedia('(hover:hover)');
let modelIO = null, modelT = 0, modelNear = null;
const modelRest = () => { clearTimeout(modelT); if (modelNear) modelT = setTimeout(() => modelStart(modelNear), 400); };
function modelStart(box) {
  if (!box || box.dataset.on) return;
  if (box === modelNear) modelNear = null;
  box.dataset.on = '1'; box.classList.add('loading');
  $('.p-load', box).textContent = UI[lang].model_load;
  const f = document.createElement('iframe');
  f.title = UI[lang].model; f.src = box.dataset.view;
  box.insertBefore(f, $('.p-touch', box));
}
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.data?.viewer == null) return;
  const f = $$('.p-model iframe', projScroll).find((x) => x.contentWindow === e.source); if (!f) return;
  const box = f.parentNode, m = e.data.viewer;
  if (m === 'ready') { box.classList.remove('loading'); box.classList.add('ready'); }
  else if (m === 'error') { box.classList.remove('loading'); box.removeChild(f); delete box.dataset.on; }   // the still stays
  else if (typeof m === 'number') $('.p-load', box).textContent = `${UI[lang].model_load} — ${num(Math.round(m * 100))}%`;
});
projScroll.addEventListener('scroll', () => {
  const bar = $('.c-prog', projScroll); if (!bar) return;
  bar.style.transform = `scaleX(${clamp(projScroll.scrollTop / (projScroll.scrollHeight - projScroll.clientHeight || 1))})`;
  if (modelNear) modelRest();
}, { passive: true });
projScroll.addEventListener('click', (e) => {
  const li = e.target.closest('[data-li]');
  if (li) {
    pickLight(li, (host, k) => {
      const i = +host.dataset.k, mo = LB[i]?.moods?.[k]; if (!mo) return;
      LB[i] = { ...LB[i], src: mo.src };                                      // the lightbox opens on the chosen light
    });
    return;
  }
  const tm = e.target.closest('[data-touch]');
  if (tm) { const box = tm.closest('.p-model'); modelStart(box); const live = box.classList.toggle('live'); $('span', tm).textContent = live ? `✕ ${UI[lang].done}` : UI[lang].touch; return; }
  const pm = e.target.closest('.p-model:not([data-on])');
  if (pm) { modelStart(pm); return; }
  const go = e.target.closest('[data-go]');
  if (go) { const s = $(`[data-sec="${go.dataset.go}"]`, projScroll); if (s) projScroll.scrollTo({ top: s.offsetTop - 10, behavior: 'smooth' }); return; }
  const w = e.target.closest('[data-watch]');
  if (w) { clearHash(); route(); lenis.scrollTo(0, { immediate: true }); $(`.pick[data-slug="${w.dataset.watch}"]`)?.click(); return; }
  const f = e.target.closest('[data-k]');
  if (f && !e.target.closest('a')) lbShow(+f.dataset.k);
});
// hover link between plates and legend lines
const hl = (k, on) => $$(`[data-k="${k}"]`, projScroll).forEach((el) => el.classList.toggle('hl', on));
projScroll.addEventListener('mouseover', (e) => { const f = e.target.closest('.c-pl, .c-legend li'); if (f) hl(f.dataset.k, true); });
projScroll.addEventListener('mouseout', (e) => { const f = e.target.closest('.c-pl, .c-legend li'); if (f) hl(f.dataset.k, false); });
// lightbox
const lb = document.createElement('div');
lb.className = 'lb'; lb.setAttribute('aria-hidden', 'true');
lb.innerHTML = `<button class="lb-x mono" type="button">✕</button><button class="lb-a lb-prev" type="button" aria-label="Previous">←</button>
  <figure><img alt=""><figcaption class="mono"><span class="lb-f"></span><span class="lb-c"></span><span class="lb-n"></span></figcaption></figure>
  <button class="lb-a lb-next" type="button" aria-label="Next">→</button>`;
document.body.appendChild(lb);
const lbImg = $('img', lb);
function lbShow(k) {
  if (!LB.length) return;
  lbI = (k + LB.length) % LB.length; const m = LB[lbI];
  lb.classList.toggle('dw', m.kind === 'd');
  // the box comes from the image's proportions, so the small version (already loaded with the plate) shows at once
  // at full size and the sharp one replaces it in place once decoded (on a phone on 4G: ~0.5 s sooner)
  lbImg.style.setProperty('--ar', m.w && m.h ? (m.w / m.h).toFixed(4) : 1.5);
  const full = new Image(); full.src = m.src;
  if (full.complete || !m.thumb) lbImg.src = m.src;
  else {
    lbImg.src = m.thumb;
    const swap = () => { if (LB[lbI] === m) lbImg.src = m.src; };
    full.decode().then(swap, swap);
  }
  lbImg.alt = m.cap ? t(m.cap) : '';
  $('.lb-f', lb).textContent = 'FIG. ' + m.fig; $('.lb-c', lb).textContent = m.cap ? t(m.cap) : '';
  $('.lb-n', lb).textContent = `${num(pad2(lbI + 1))} / ${num(pad2(LB.length))}`;
  const nx = LB[(lbI + 1) % LB.length]; if (nx) (new Image()).src = nx.src;
  lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false');
}
const lbClose = () => { lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); };
let lbSw = null, lbSwiped = false;
lb.addEventListener('pointerdown', (e) => { lbSwiped = false; if (e.pointerType !== 'mouse' && e.isPrimary) lbSw = { x: e.clientX, y: e.clientY, t: performance.now() }; });
lb.addEventListener('pointerup', (e) => {
  if (!lbSw) return;
  const dx = e.clientX - lbSw.x, dy = e.clientY - lbSw.y, fast = performance.now() - lbSw.t < 600; lbSw = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { const d = dx < 0 ? 1 : -1; lbShow(lbI + (lang === 'fa' ? -d : d)); lbSwiped = true; }
  else if (dy > 90 && dy > Math.abs(dx) * 1.3 && fast) { lbClose(); lbSwiped = true; }
});
lb.addEventListener('pointercancel', () => { lbSw = null; });
lb.addEventListener('click', (e) => {
  if (lbSwiped) { lbSwiped = false; return; }                         // (the click that ends a swipe)
  if (e.target.closest('.lb-x') || e.target === lb || e.target.tagName === 'FIGURE') lbClose();
  else if (e.target.closest('.lb-prev')) lbShow(lbI - 1);
  else if (e.target.closest('.lb-next')) lbShow(lbI + 1);
});
// ------------------------------------------------------------------ works catalogue (#/works)
const clearHash = () => history.pushState('', '', location.pathname + location.search);
const book = createBook({
  D, $, $$, t, yearOf, UI, attr, justify, models: MODELS, lang: () => lang,
  lightbox: (list, k) => { LB = list; lbShow(k); },
  onOpen: () => { lenis.stop(); hero.active = false; },
  onClose: () => { lbClose(); if (!proj.classList.contains('open')) lenis.start(); },
  close: () => { clearHash(); route(); },
  watch: (slug) => { clearHash(); route(); lenis.scrollTo(0, { immediate: true }); $(`.pick[data-slug="${slug}"]`)?.click(); },
  toContact: () => { clearHash(); route(); lenis.scrollTo('#contact', { immediate: true }); },
});
const lightSec = createLightSection({ D, $, $$, t, UI, lang: () => lang, statusOf, yearOf, locYear });
$('#statWorks').dataset.count = book.works.length;
$('#workAllN').textContent = book.works.length;
$('#idxMoreN').textContent = book.works.length;

let projSlug = null;
function closeProject() {
  if (!proj.classList.contains('open')) return;
  lbClose(); proj.classList.remove('open'); proj.setAttribute('aria-hidden', 'true');
  if (!book.isOpen()) lenis.start();
  // once the page has slid away its content goes: a live model viewer (a WebGL context and its model), the
  // plates, and their share of every later page layout (it is rebuilt on each open anyway)
  clearTimeout(modelT); modelNear = null;
  setTimeout(() => { if (!proj.classList.contains('open')) projScroll.textContent = ''; }, 1100);
}
// #/work/<slug> = project page (over the catalogue if it is open) · #/works[/<id>] = the catalogue
function route() {
  const h = location.hash, w = h.match(/^#\/work\/(.+)$/), b = h.match(/^#\/works(?:\/(.+))?$/);
  if (w) { projSlug = decodeURIComponent(w[1]); openProject(projSlug); } else closeProject();
  if (b) book.open(b[1] && decodeURIComponent(b[1])); else if (!w) book.close();
}
addEventListener('hashchange', route);
$('#projClose').addEventListener('click', () => {
  if (book.isOpen()) { history.pushState('', '', `${location.pathname}${location.search}#/works/${projSlug}`); route(); }
  else { clearHash(); closeProject(); }
});
addEventListener('keydown', (e) => {
  if (lb.classList.contains('on')) {
    const rtl = lang === 'fa';
    if (e.key === 'Escape') lbClose();
    else if (e.key === 'ArrowRight') lbShow(lbI + (rtl ? -1 : 1));
    else if (e.key === 'ArrowLeft') lbShow(lbI + (rtl ? 1 : -1));
    return;
  }
  if (menuOpen()) { if (e.key === 'Escape') setMenu(false); return; }
  if (proj.classList.contains('open')) { if (e.key === 'Escape') $('#projClose').click(); return; }
  if (book.isOpen()) book.key(e);
});

// ------------------------------------------------------------------ menu (phones, tablets)
const menu = $('#menu'), menuBtn = $('#menuBtn');
function buildMenu() {
  $('#menuList').innerHTML = sheets.map((s, i) => `<li style="--i:${i}"><a href="#${s.id === 'hero' ? 'top' : s.id}" data-menu-go data-sheet="${s.dataset.sheet}">
    <span class="mono">${s.dataset.sheet}</span><b>${lang === 'fa' ? SHEETS_FA[s.dataset.sheetName] || s.dataset.sheetName : cap(s.dataset.sheetName)}</b><i class="arr">→</i></a></li>`).join('');
  $('#menuCatN').textContent = num(book.works.length);
  markMenu();
}
const cap = (x) => x.charAt(0) + x.slice(1).toLowerCase();
const markMenu = () => $$('#menuList a').forEach((a) => a.classList.toggle('on', a.dataset.sheet === curSheet?.dataset.sheet));
const menuOpen = () => menu.classList.contains('open');
function setMenu(on) {
  if (on === menuOpen()) return;
  menu.classList.toggle('open', on); menu.setAttribute('aria-hidden', String(!on)); menuBtn.setAttribute('aria-expanded', String(on));
  if (on) { markMenu(); lenis.stop(); } else if (!proj.classList.contains('open') && !book.isOpen()) lenis.start();
}
menuBtn.addEventListener('click', () => setMenu(true));
$('#menuX').addEventListener('click', () => setMenu(false));
menu.addEventListener('click', (e) => {
  const a = e.target.closest('[data-menu-go]'); if (!a) return;
  const href = a.getAttribute('href'); e.preventDefault(); setMenu(false);
  if (href.startsWith('#/')) { location.hash = href; return; }
  lenis.scrollTo(href === '#top' ? 0 : href, { immediate: true });          // (under the closing curtain)
});

// ------------------------------------------------------------------ sheet indicator
const sheets = $$('section[data-sheet]');
let curSheet = null;
function updateSheet(force, y = lenis.scroll) {
  const mid = y + innerHeight * 0.5;
  const s = (G.ok ? G.sheets.find((o) => o.top <= mid && o.top + o.h > mid)?.el : null) || (G.ok ? sheets[0] : curSheet || sheets[0]);
  if (s === curSheet && !force) return;
  curSheet = s; markMenu();
  document.documentElement.classList.toggle('on-hero', s === sheets[0]);   // (no scrim over the hero's sky)
  $('#sheetNo').textContent = s.dataset.sheet;
  $('#sheetName').textContent = lang === 'fa' ? (SHEETS_FA[s.dataset.sheetName] || s.dataset.sheetName) : s.dataset.sheetName;
}

// ------------------------------------------------------------------ cursor
const cur = $('#cursor'), cx = $('.ch-x', cur), cy = $('.ch-y', cur), cr = $('#cursorRead');
let mx = innerWidth / 2, my = innerHeight / 2, ax = mx, ay = my;
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  mx = e.clientX; my = e.clientY;
  prev.style.translate = `${mx}px ${my}px`;
  cur.classList.toggle('hover', !!e.target.closest('a,button,.card,.row,input,select,textarea,.c-pl,.c-hero,.c-legend li,.cmp,.bk-pl'));
}, { passive: true });

// ------------------------------------------------------------------ contact
// a static site sends no mail itself: the brief opens in the visitor's mail app, addressed to HASARC
// (D.contact.email, set in build_site.py); the address is also shown as a link for webmail users
const MAIL = D.contact?.email || '';
if (MAIL) {
  const dd = $('[data-i18n="ca_mail_v"]');
  if (dd) { dd.removeAttribute('data-i18n'); dd.innerHTML = `<a dir="ltr" href="mailto:${MAIL}">${MAIL}</a>`; }
}
$('#contactForm').addEventListener('submit', (e) => {
  const f = e.currentTarget, v = (n) => (f.elements[n]?.value || '').trim();
  const lab = (k) => $(`#contactForm [data-i18n="${k}"]`)?.textContent || k;
  if (MAIL) {
    const subject = `HASARC — ${v('type')} — ${v('name')}`;
    const body = [[lab('fm_name'), v('name')], [lab('fm_email'), v('email')], [lab('fm_type'), v('type')], [lab('fm_loc'), v('location')]]
      .map(([k, x]) => `${k}: ${x}`).join('\n') + '\n\n' + v('message') + '\n';
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  const el = $('#toast'); el.textContent = MAIL ? UI[lang].sent_mail : UI[lang].sent; el.classList.add('on');
  setTimeout(() => el.classList.remove('on'), MAIL ? 5200 : 3200);
});

// ------------------------------------------------------------------ loop
// Every frame only computes from the scroll position and the cached layout (G) and writes what changed: no
// layout is read here, so the browser never has to lay the page out in the middle of a frame.
let curX = -1, curY = -1;
// the catalogue is built while it is closed, once the page has rested 1.8 s (in idle time): its first open then
// only slides it in instead of building ~35 works of DOM in the click's frame
let bookY = -1, bookAt = 0;
function bookIdle(time, y) {
  if (y !== bookY) { bookY = y; bookAt = time + 1800; return; }
  if (time < bookAt || !firstReady || !book.stale()) return;
  bookAt = Infinity;
  (window.requestIdleCallback || setTimeout)(() => { book.prerender(); bookAt = 0; });
}
// A finger scrolls the page natively and hands the pinned scenes (the 3-D hero, the light study) every tremor of
// the hand and every uneven step of a busy frame: the building, its dropping floors and the read-outs shook back
// and forth (on the emulator a drag with a 1.5 px tremor reversed the hero 80 times in 11 s, 130 px backwards in
// all). On a touch screen these scenes follow the scroll through a short critically damped easing (two in a row:
// with the lag of one 120 ms easing it lets through half as much of an 8–12 Hz tremor, and the speed changes
// without kinks), as Lenis already smooths a wheel on the desk: 6 reversals, 4 px. They are pinned, so the lag
// never shows against the page; what moves with the page (manifesto, work, drawings) keeps the real scroll.
// A jump (anchor, ink wipe, deep link: > 400 px in a frame) lands at once.
const PIN_TAU = 65;                                           // ms, each of the two
let pinA = -1, pinB = -1, pinT = 0, pinAt = 0;
function pinScroll(y, time) {
  const dt = Math.min(100, Math.max(0, time - pinAt)), jump = Math.abs(y - pinT) > 400;
  pinAt = time; pinT = y;
  if (FINE.matches || pinB < 0 || jump) return (pinA = pinB = y);
  const k = 1 - Math.exp(-dt / PIN_TAU);
  pinA += (y - pinA) * k; pinB += (pinA - pinB) * k;
  if (Math.abs(y - pinB) < 0.2 && Math.abs(y - pinA) < 0.2) pinA = pinB = y;
  return pinB;
}
function raf(time) {
  lenis.raf(time);
  const y = lenis.scroll, vh = innerHeight, ys = pinScroll(y, time);
  if (!G.ok) measure();
  // an overlay (project page / catalogue) covers the page: leave the page (and the 3-D hero) alone
  if (proj.classList.contains('open') || book.isOpen() || menuOpen()) hero.active = false;
  else { heroUpdate(ys, vh); manifestoUpdate(y, vh); workUpdate(y, vh); drawingsUpdate(y, vh); lightSec.update(ys, vh, layoutDirty); updateSheet(false, y); bookIdle(time, y); }
  layoutDirty = false;
  if (FINE.matches) {
    ax += (mx - ax) * 0.35; ay += (my - ay) * 0.35;
    const rx = Math.round(ax * 10) / 10, ry = Math.round(ay * 10) / 10;
    if (rx !== curX || ry !== curY) { curX = rx; curY = ry; cx.style.translate = cy.style.translate = cr.style.translate = `${rx}px ${ry}px`; }
    setText(cr, `X ${String(Math.round(ax)).padStart(4, '0')} · Y ${String(Math.round(ay + y)).padStart(5, '0')}`);
  }
  requestAnimationFrame(raf);
}
let lastVW = innerWidth, lastVH = innerHeight;
addEventListener('resize', () => {
  const onlyBars = innerWidth === lastVW && Math.abs(innerHeight - lastVH) < 160 && !FINE.matches;
  lastVW = innerWidth; lastVH = innerHeight;
  if (onlyBars) return;
  sizeWork(); if (hero.resize()) drawPlan();
});
// the layout changes without a resize too: fonts arrive, lazy images get their height, a language switch
const ro = new ResizeObserver(() => measure());
[document.body, track, ...cols, dwgBox].forEach((el) => ro.observe(el));
document.fonts?.ready.then(() => measure());

booted = true;
applyLang();
requestAnimationFrame(raf);
// screenshot / deep-link helpers: ?y=px  ?at=sectionId  ?open=slug  ?noload
const jump = () => {
  const go = () => {
    if (Q.has('at')) lenis.scrollTo('#' + Q.get('at'), { immediate: true, offset: +(Q.get('off') || 0) });
    else if (Q.has('y')) lenis.scrollTo(+Q.get('y'), { immediate: true });
  };
  // again while the layout settles (fonts swap in, a Persian page asks for its font late, lazy images get a height)
  const t0 = performance.now(), again = () => performance.now() - t0 < 2500 && requestAnimationFrame(go);
  go(); document.fonts?.ready.then(again); document.fonts?.addEventListener('loadingdone', again); setTimeout(again, 900);
  if (Q.has('open')) location.hash = '#/work/' + Q.get('open');
  route();
};
if (Q.has('noload')) { finishLoading(); setTimeout(jump, 300); } else setTimeout(jump, 300);
