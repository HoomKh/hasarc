// HASARC — the works catalogue (#/works, #/works/<id>): every building by the team in one book.
// Cover (stats, contact sheet of every work, contents) → chapters grouped by typology, designer or
// status → one spread per work: a drawing↔render slider (drag the red cut line), strips of every render
// and drawing, the data, key points and a register of what material we have. Works that are a single
// render and nothing else sit as captioned plates at the end of their chapter.
// Data: D.works + D.projects + D.kinds (scripts/build_site.py ← content/catalogue.json).

import { chipsHTML } from './light.js?v=b90485c6';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const DESIGNERS = ['misaghi-office', 'rosa-motallebi'];   // (academic studio work is credited to the office: user, 2026-12-20)
const STATUSES = ['built', 'academic', 'design', 'tbd'];

const BK = {
  en: {
    cat: 'Catalogue of works', ed: 'Edition 2026', t1: 'Catalogue', t2: 'of works.', close: 'Close',
    lead: 'Every work by the HASARC team in one book — built, academic and in design — sorted by typology, designer and status. Drag the red line to turn a drawing into a building.',
    group: 'Sort by', g: { kind: 'Typology', designer: 'Designer', status: 'Status' },
    show: 'Show', f: { all: 'All', pair: 'Drawing + render', dwg: 'Drawings', model: '3D model', text: 'Described' },
    s_works: 'Works in this book', s_kinds: 'Typologies', s_des: 'Designers', s_built: 'Built', s_team: 'Projects by the team',
    contents: 'Contents', ch: 'Chapter', works: (n) => `${n} ${n === 1 ? 'work' : 'works'}`, plates: (n) => `${n} more ${n === 1 ? 'work' : 'works'} — one render each`,
    typology: 'Typology', location: 'Location', year: 'Year', type: 'Type', area: 'Area', designer: 'Designer', status: 'Status',
    plan: 'Drawing', render: 'Render', light: 'Light', drag: 'Drag the line', enlarge: 'Enlarge', renders: 'Renders', drawings: 'Drawings', model: '3D model', text: 'Description',
    have: 'Material in this book', open: 'Open the project', watch: 'Watch it being built', sheet: 'Sheet',
    st: { built: 'Built', academic: 'Academic — university studio', design: 'In design', tbd: 'Status to be confirmed' },
    stl: { built: 'Real buildings, standing today.', academic: 'University design studios.', design: 'On the drawing board.', tbd: 'Being confirmed with the designer.' },
    des: { 'misaghi-office': 'A family practice of three generations: more than half a century of building in Iran.',
           'rosa-motallebi': 'Architect and painter: twenty years of villas, houses and interiors in the north of Iran.' },
    empty: 'No work matches this filter.', endk: 'End of catalogue', end1: 'Every line in this book was drawn by our team.',
    end2: 'Two hundred more projects are in the archive.', start: 'Start a project',
  },
  fa: {
    cat: 'کاتالوگ آثار', ed: 'ویرایش ۲۰۲۶', t1: 'کاتالوگ', t2: 'آثار.', close: 'بستن',
    lead: 'همه‌ی آثار تیم HASARC در یک کتاب — ساخته‌شده، دانشگاهی و در حال طراحی — دسته‌بندی‌شده بر اساس کاربری، طراح و وضعیت. خط قرمز را بکشید تا نقشه ساختمان شود.',
    group: 'دسته‌بندی', g: { kind: 'کاربری', designer: 'طراح', status: 'وضعیت' },
    show: 'نمایش', f: { all: 'همه', pair: 'نقشه + رندر', dwg: 'نقشه‌دار', model: 'مدل سه‌بعدی', text: 'با توضیح' },
    s_works: 'اثر در این کتاب', s_kinds: 'گونه‌ی کاربری', s_des: 'طراح', s_built: 'ساخته‌شده', s_team: 'پروژه‌ی تیم',
    contents: 'فهرست', ch: 'فصل', works: (n) => `${fa(n)} اثر`, plates: (n) => `${fa(n)} اثر دیگر — هر کدام یک رندر`,
    typology: 'کاربری', location: 'مکان', year: 'سال', type: 'نوع', area: 'مساحت', designer: 'طراح', status: 'وضعیت',
    plan: 'نقشه', render: 'رندر', light: 'نور', drag: 'خط را بکشید', enlarge: 'بزرگ‌نمایی', renders: 'رندر', drawings: 'نقشه', model: 'مدل سه‌بعدی', text: 'توضیح',
    have: 'مدارک موجود در این کتاب', open: 'دیدن پروژه', watch: 'ساخته‌شدنش را ببینید', sheet: 'برگ',
    st: { built: 'ساخته‌شده', academic: 'آکادمیک — استودیوی دانشگاه', design: 'در حال طراحی', tbd: 'وضعیت در حال بررسی' },
    stl: { built: 'ساختمان‌های واقعی که امروز سر پا هستند.', academic: 'پروژه‌های استودیوی طراحی دانشگاه.', design: 'روی میز طراحی.', tbd: 'در حال بررسی با طراح.' },
    des: { 'misaghi-office': 'دفتری خانوادگی با سه نسل معمار و بیش از نیم قرن ساختن در ایران.',
           'rosa-motallebi': 'معمار و نقاش؛ بیست سال طراحی و اجرای ویلا، خانه و فضای داخلی در شمال ایران.' },
    empty: 'اثری با این فیلتر نیست.', endk: 'پایان کاتالوگ', end1: 'هر خط این کتاب را تیم خودمان کشیده است.',
    end2: 'دویست پروژه‌ی دیگر در آرشیو است.', start: 'شروع یک پروژه',
  },
};
const fa = (x) => String(x).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export function createBook(api) {
  const { D, $, $$, t, yearOf, UI, attr, justify } = api;
  const L = () => api.lang();
  const B = () => BK[L()];
  const num = (x) => (L() === 'fa' ? fa(x) : String(x));
  const pad2 = (n) => String(n).padStart(2, '0');
  const known = (v) => v && v !== 'TBD' && v !== '-';
  const stKey = (w) => (w.status === 'built' ? 'built' : w.category === 'academic' ? 'academic' : w.status === 'design' ? 'design' : 'tbd');
  const hasText = (w) => !!(w.summary && (w.summary.en || w.summary.fa));

  // ---------------------------------------------------------------- the works, normalised
  const projOf = (s) => D.projects.find((p) => p.slug === s);
  const WORKS = D.works.map((w, i) => {
    if (w.parent) {
      const p = projOf(w.parent);
      return { id: w.id, ord: i, p, page: false, kind: w.kind, title: w.title, designer: p.designer, category: p.category, status: p.status,
        location: null, year: null, type: w.type, area: null, summary: null, points: [], model: null, featured: null, pair: null,
        renders: [{ ...w.img, cap: w.title }], drawings: [] };
    }
    const p = projOf(w.id), c = p.cat || { chapters: [], points: [] };
    const renders = [c.cover, ...c.chapters.flatMap((ch) => ch.plates)].filter(Boolean);
    return { id: p.slug, ord: i, p, page: true, kind: p.kind, title: p.title, designer: p.designer, category: p.category, status: p.status,
      location: p.location, year: p.year, type: p.type, area: p.area, summary: c.summary, points: c.points || [], model: p.model,
      featured: p.featured, pair: p.pair, renders,
      drawings: p.drawings.map((d, k) => ({ ...d, cap: { en: `Sheet ${k + 1}`, fa: `برگ ${fa(k + 1)}` } })) };
  });
  const byId = Object.fromEntries(WORKS.map((w) => [w.id, w]));
  const isPlate = (w) => w.renders.length <= 1 && !w.drawings.length && !hasText(w);
  const rich = (w) => w.renders.length + 2 * Math.min(w.drawings.length, 4) + (hasText(w) ? 4 : 0) + (w.model ? 4 : 0) + w.points.length;
  const order = (a, b) => (isPlate(a) - isPlate(b)) || ((a.featured ?? 99) - (b.featured ?? 99)) || (rich(b) - rich(a)) || (a.ord - b.ord);

  const GROUPS = {
    kind: { keys: D.kinds.map((k) => k.id), of: (w) => w.kind,
      name: (k) => t(D.kinds.find((x) => x.id === k).name), lead: (k) => t(D.kinds.find((x) => x.id === k).lead) },
    designer: { keys: DESIGNERS, of: (w) => w.designer, name: (k) => t(D.people[k].name), lead: (k) => B().des[k] },
    status: { keys: STATUSES, of: stKey, name: (k) => B().st[k], lead: (k) => B().stl[k] },
  };
  const FILTERS = {
    all: () => true, pair: (w) => w.renders.length > 0 && w.drawings.length > 0, dwg: (w) => w.drawings.length > 0,
    model: (w) => !!w.model, text: hasText,
  };

  // ---------------------------------------------------------------- DOM
  const root = document.createElement('div');
  root.id = 'book'; root.className = 'book cold'; root.setAttribute('aria-hidden', 'true');
  // cold = closed and slid away: left out of the page's layout (content-visibility), so a closed catalogue —
  // built ahead in idle time — costs nothing when the page lays out again (a language switch: ~40 ms)
  let coldT = 0;
  root.innerHTML = `<div class="bk-bar"></div><aside class="bk-rail" data-lenis-prevent></aside><div class="bk-scroll" data-lenis-prevent></div><div class="bk-prog"></div>`;
  document.body.appendChild(root);
  const bar = $('.bk-bar', root), rail = $('.bk-rail', root), scroller = $('.bk-scroll', root), prog = $('.bk-prog', root);
  let group = 'kind', filter = 'all', seq = [], built = null, cur = null, isOpen = false;
  const state = {};                   // per work: chosen render / drawing, slider position

  const tagOf = (w) => { const s = stKey(w); return s === 'tbd' ? '' : `<span class="tag ${s} mono">${UI[L()][s]}</span>`; };
  const cover = (w) => w.renders[0] || w.drawings[w.pair ?? 0] || null;
  const fit = (m, ar) => (m && Math.abs(Math.log((m.w / m.h) / ar)) > 0.22 ? ' contain' : '');
  const SIZES = '(max-width:1000px) 100vw, 60vw';
  const set = (m, w = m.w) => (m.thumb ? `srcset="${m.thumb} 900w, ${m.src} ${w}w" sizes="${SIZES}"` : '');
  const setImg = (img, src, thumb, w) => { if (thumb) { img.srcset = `${thumb} 900w, ${src} ${w}w`; img.sizes = SIZES; } else img.removeAttribute('srcset'); img.src = src; };

  function barHTML() {
    const b = B();
    return `<div class="bk-brand mono"><b>HASARC</b><span>${b.cat}</span></div>
      <div class="bk-ctls"><div class="bk-ctl mono"><span class="bk-ctl-l">${b.group}</span>${Object.keys(GROUPS).map((g) => `<button type="button" data-g="${g}" class="${g === group ? 'on' : ''}">${b.g[g]}</button>`).join('')}</div>
      <div class="bk-ctl mono bk-flt"><span class="bk-ctl-l">${b.show}</span>${Object.keys(FILTERS).map((f) => `<button type="button" data-f="${f}" class="${f === filter ? 'on' : ''}">${b.f[f]}<sup>${num(WORKS.filter(FILTERS[f]).length)}</sup></button>`).join('')}</div></div>
      <div class="bk-count mono"><bdi dir="ltr">W-<b class="bk-ci">··</b> / <span class="bk-ct">${num(pad2(seq.length))}</span></bdi></div>
      <button type="button" class="bk-x mono">✕ <span>${b.close}</span></button>`;
  }

  function coverHTML(chs) {
    const b = B(), all = WORKS.length;
    const stats = [[all, b.s_works], [D.kinds.length, b.s_kinds], [DESIGNERS.length, b.s_des], [WORKS.filter((w) => stKey(w) === 'built').length, b.s_built], ['200+', b.s_team]];
    return `<header class="bk-cover">
      <div class="bk-cv-top mono"><span>HASARC — ${b.cat}</span><span>${b.ed}</span><span><bdi dir="ltr">W-${num('01')} — W-${num(pad2(seq.length))}</bdi></span></div>
      <div class="bk-cv-main">
        <h1 class="bk-cv-t"><span>${b.t1}</span><em>${b.t2}</em></h1>
        <p class="bk-cv-lead">${b.lead}</p>
        <dl class="bk-cv-stats">${stats.map(([n, l]) => `<div><dt>${num(n)}</dt><dd class="mono">${l}</dd></div>`).join('')}</dl>
      </div>
      <div class="bk-sheet">${seq.map((w, k) => { const m = cover(w); return `<button type="button" class="bk-sh${m && !w.renders.length ? ' dw' : ''}" data-go="${w.id}" style="--i:${k}" title="${attr(t(w.title))}">
        ${m ? `<img loading="lazy" src="${(innerWidth <= 800 && m.mini) || m.thumb || m.src}" alt="">` : ''}<span class="mono">${num(pad2(w.no))}</span></button>`; }).join('')}</div>
      <nav class="bk-toc"><div class="mono bk-toc-h">${b.contents} — ${b.g[group]}</div><ol>${chs.map((c, k) => `<li><button type="button" data-go="ch-${c.k}">
        <span class="r">${ROMAN[k]}</span><span class="tt">${GROUPS[group].name(c.k)}</span><i></i>
        <span class="mono"><bdi dir="ltr">W-${num(pad2(c.works[0].no))}${c.works.length > 1 ? '–' + num(pad2(c.works[c.works.length - 1].no)) : ''}</bdi></span><span class="mono n">${num(c.works.length)}</span></button></li>`).join('')}</ol></nav>
    </header>`;
  }

  function stageHTML(w) {
    const b = B(), r = w.renders[0], d = w.drawings[w.pair ?? 0], main = r || d;
    if (!main) return '<div class="bk-stage"></div>';
    const ar = clamp(main.w / main.h, 0.62, 1.9);
    const zoom = `<button type="button" class="bk-zoom mono" data-zoom="${w.id}">⤢ ${b.enlarge}</button>`;
    if (r && d) {
      return `<div class="bk-stage" style="--ar:${ar.toFixed(3)}"><div class="cmp" dir="ltr" data-cmp="${w.id}" style="--x:100%">
        <figure class="cmp-a"><img loading="lazy" draggable="false" src="${d.src}" ${set(d)} alt="${attr(b.plan)}" data-slot="d"></figure>
        <figure class="cmp-b"><img loading="lazy" draggable="false" class="${fit(r, ar)}" src="${r.src}" ${set(r)} alt="${attr(t(r.cap) || b.render)}" data-slot="r"></figure>
        <span class="cmp-l a mono">${b.plan}</span><span class="cmp-l b mono">${b.render}</span>
        <div class="cmp-h" role="slider" tabindex="0" aria-label="${attr(b.drag)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100">
          <i></i><span class="cmp-m t mono">A</span><span class="cmp-m b mono">A</span><b><svg viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></b></div>
        <span class="cmp-hint mono">${b.drag}</span>
      </div>${zoom}</div>`;
    }
    return `<div class="bk-stage" style="--ar:${ar.toFixed(3)}"><figure class="bk-one${r ? '' : ' dw'}"><img loading="lazy" src="${main.src}" ${set(main)} alt="" data-slot="${r ? 'r' : 'd'}"></figure>${zoom}</div>`;
  }

  // a render that comes in several lights (Rosa's light studies) gets a light switch under the stage
  const lightsHTML = (m) => (m?.moods?.length > 1 ? `<div class="bk-ls"><span class="bk-ls-l mono">${B().light}</span>${chipsHTML(m, L())}</div>` : '');
  function stripHTML(w) {
    const b = B();
    const row = (slot, label, list, on) => `<div class="bk-sr"><span class="bk-sr-l mono">${label} <b>${num(list.length)}</b></span>
      <div class="bk-sr-t" data-lenis-prevent>${list.map((m, k) => `<button type="button" class="bk-th${slot === 'd' ? ' dw' : ''}${k === on ? ' on' : ''}" data-slot="${slot}" data-i="${k}" style="--a:${clamp(m.w / m.h, 0.6, 1.8).toFixed(2)}"><img loading="lazy" src="${m.thumb || m.src}" alt=""></button>`).join('')}</div></div>`;
    const rs = w.renders.length > 1 ? row('r', b.renders, w.renders, 0) : '';
    const ds = w.drawings.length > 1 ? row('d', b.drawings, w.drawings, w.pair ?? 0) : '';
    return rs || ds ? `<div class="bk-strip">${rs}${ds}</div>` : '';
  }

  function infoHTML(w) {
    const b = B(), u = UI[L()], none = u.none;
    const facts = [[b.typology, t(D.kinds.find((k) => k.id === w.kind).name)], [b.location, w.location ? t(w.location) : none],
      [b.year, yearOf(w)], [b.type, w.type ? t(w.type) : none]];
    if (known(w.area)) facts.push([b.area, w.area]);
    facts.push([b.status, b.st[stKey(w)]]);
    const sum = w.summary ? (w.summary[L()] || w.summary.en) : null;
    const docs = [[b.renders, w.renders.length], [b.drawings, w.drawings.length], [b.model, w.model ? '3D' : 0], [b.text, hasText(w) ? '✓' : 0]];
    const watch = api.models[w.id] ? `<button type="button" class="bk-watch mono" data-watch="${w.id}">▶ ${b.watch}</button>` : '';
    return `<div class="bk-info">
      <div class="bk-no mono"><bdi dir="ltr">W-${num(pad2(w.no))}</bdi><span>${u.by[w.designer]}</span></div>
      <h2 class="bk-t">${t(w.title)}</h2>
      <div class="bk-by mono">${tagOf(w)}<span>${w.location && known(w.location.en) ? t(w.location) : t(w.type)}</span></div>
      <dl class="bk-tb">${facts.map(([k, v]) => `<div><dt class="mono">${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${sum ? `<p class="bk-sum">${sum}</p>` : ''}
      ${w.points.length ? `<ol class="bk-pts">${w.points.map((pt, k) => `<li><b class="mono">${num(pad2(k + 1))}</b><span><i>${t(pt.t)}</i>${t(pt.d)}</span></li>`).join('')}</ol>` : ''}
      <div class="bk-docs"><div class="mono bk-docs-h">${b.have}</div><ul>${docs.map(([k, v]) => `<li class="${v ? 'y' : 'n'}"><b>${v ? (typeof v === 'number' ? num(v) : v) : '—'}</b><span class="mono">${k}</span></li>`).join('')}</ul></div>
      ${w.page || watch ? `<div class="bk-acts">${w.page ? `<a class="bk-open mono" href="#/work/${w.p.slug}">${b.open} <em>→</em></a>` : ''}${watch}</div>` : ''}
    </div>`;
  }

  const arOf = (w) => { const m = w.renders[0] || w.drawings[w.pair ?? 0]; return m ? clamp(m.w / m.h, 0.62, 1.9) : 1.4; };
  const spreadHTML = (w) => `<article class="bk-w" id="w-${w.id}" data-id="${w.id}" style="--ar:${arOf(w).toFixed(3)}">
      <div class="bk-sv">${stageHTML(w)}<div class="bk-lsw">${lightsHTML(w.renders[0])}</div>${stripHTML(w)}</div>${infoHTML(w)}</article>`;

  function platesHTML(list) {
    const b = B(), narrow = innerWidth < 900;
    const W = narrow ? innerWidth : scroller.clientWidth || innerWidth * 0.8, target = clamp(W / (innerHeight * 0.62), 1.2, 3.2);
    const ars = list.map((w) => clamp(w.renders[0].w / w.renders[0].h, 0.5, 2.2));
    const rows = narrow ? list.map((_, k) => [k, k + 1]) : justify(ars, target, 4);
    return `<div class="bk-plates"><div class="bk-plates-h mono"><span>${b.plates(list.length)}</span><i></i></div>${rows.map(([a, z]) => {
      const S = ars.slice(a, z).reduce((x, y) => x + y, 0);
      return `<div class="bk-prow" style="max-width:calc(${S.toFixed(3)} * 64vh)">${list.slice(a, z).map((w, j) => { const m = w.renders[0], ar = ars[a + j];
        return `<figure class="bk-pl" id="w-${w.id}" data-id="${w.id}" data-zoom="${w.id}" style="flex:${ar.toFixed(3)} 1 0">
          <div class="bk-pl-i" style="aspect-ratio:${ar.toFixed(3)}"><img loading="lazy" src="${m.thumb}" srcset="${m.thumb} 900w, ${m.src} ${m.w}w" sizes="${narrow ? 100 : Math.round(ar / S * 70)}vw" alt="${attr(t(w.title))}"></div>
          <figcaption><div class="mono"><bdi dir="ltr">W-${num(pad2(w.no))}</bdi><span>${t(w.type)} · ${UI[L()].by[w.designer]}</span></div>${tagOf(w)}<b>${t(w.title)}</b></figcaption></figure>`; }).join('')}</div>`;
    }).join('')}</div>`;
  }

  function chapterHTML(c, k) {
    const b = B(), g = GROUPS[group], full = c.works.filter((w) => !isPlate(w)), plates = c.works.filter(isPlate);
    return `<section class="bk-ch" id="ch-${c.k}" data-ch="${c.k}">
      <header class="bk-ch-h">
        <div class="bk-ch-no" aria-hidden="true">${ROMAN[k]}</div>
        <div class="bk-ch-tx"><div class="mono"><span>${b.ch} ${num(pad2(k + 1))}</span><span>${b.works(c.works.length)}</span></div>
          <h2>${g.name(c.k)}</h2><p>${g.lead(c.k)}</p></div>
        <ol class="bk-ch-ls">${c.works.map((w) => `<li><button type="button" data-go="${w.id}"><bdi dir="ltr" class="mono">${num(pad2(w.no))}</bdi><span>${t(w.title)}</span></button></li>`).join('')}</ol>
      </header>
      ${full.map(spreadHTML).join('')}
      ${plates.length ? platesHTML(plates) : ''}
    </section>`;
  }

  function railHTML(chs) {
    return chs.map((c, k) => `<div class="bk-rg"><button type="button" class="bk-rg-h mono" data-go="ch-${c.k}"><span>${ROMAN[k]}</span><span>${GROUPS[group].name(c.k)}</span><span>${num(c.works.length)}</span></button>
      <ol>${c.works.map((w) => `<li><button type="button" data-go="${w.id}" data-r="${w.id}"><bdi dir="ltr" class="mono">${num(pad2(w.no))}</bdi><span class="tt">${t(w.title)}</span><i class="dot ${stKey(w)}"></i></button></li>`).join('')}</ol></div>`).join('');
  }

  const endHTML = () => { const b = B(); return `<footer class="bk-end"><div class="mono bk-end-k"><span>${b.endk}</span><i></i><span>HASARC</span></div>
      <h2>${b.end1} <em>${b.end2}</em></h2><a class="bk-cta mono" href="#contact" data-contact>${b.start} <em>→</em></a></footer>`; };

  function render() {
    const g = GROUPS[group], list = WORKS.filter(FILTERS[filter]);
    const chs = g.keys.map((k) => ({ k, works: list.filter((w) => g.of(w) === k).sort(order) })).filter((c) => c.works.length);
    let n = 0; chs.forEach((c) => c.works.forEach((w) => { w.no = ++n; }));
    seq = chs.flatMap((c) => c.works);
    bar.innerHTML = barHTML();
    rail.innerHTML = railHTML(chs);
    scroller.innerHTML = coverHTML(chs) + (chs.length ? chs.map(chapterHTML).join('') : `<p class="bk-empty">${B().empty}</p>`) + endHTML();
    built = L() + group + filter; cur = null;
    observe();
  }

  // ---------------------------------------------------------------- behaviour
  let spy = null, rev = null, swp = null;
  function observe() {
    spy?.disconnect(); rev?.disconnect(); swp?.disconnect();
    spy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setCur(e.target.dataset.id); }),
      { root: scroller, rootMargin: '-42% 0px -56% 0px' });
    rev = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }),
      { root: scroller, rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    swp = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > 0.45) { sweep(e.target); swp.unobserve(e.target); } }),
      { root: scroller, threshold: [0.45] });
    $$('.bk-w, .bk-pl', scroller).forEach((el) => spy.observe(el));
    $$('.bk-cover, .bk-ch-h, .bk-w, .bk-pl, .bk-end', scroller).forEach((el) => rev.observe(el));
    $$('.cmp', scroller).forEach((el) => { const s = state[el.dataset.cmp]; if (s?.x != null) setX(el, s.x); else swp.observe(el); });
  }
  // a group / filter button: lit at once, the book dims, and is rebuilt after that frame is on screen (a full
  // rebuild is 60–250 ms: on a slow phone the press would otherwise answer only after it)
  function press(btn, sel, set) {
    $$(sel, root).forEach((b) => b.classList.toggle('on', b === btn));
    scroller.classList.add('busy');
    requestAnimationFrame(() => requestAnimationFrame(() => { set(); render(); goTo('top', false); scroller.classList.toggle('busy', false); }));
  }
  function setCur(id) {
    if (!id || id === cur) return;
    cur = id; const w = byId[id];
    const ci = $('.bk-ci', bar); if (ci && w) ci.textContent = num(pad2(w.no));
    $$('[data-r]', rail).forEach((b) => b.classList.toggle('on', b.dataset.r === id));
    const on = $(`[data-r="${CSS.escape(id)}"]`, rail);
    if (on) { const r = on.getBoundingClientRect(), rr = rail.getBoundingClientRect(); if (r.top < rr.top + 60 || r.bottom > rr.bottom - 60) rail.scrollTo({ top: rail.scrollTop + r.top - rr.top - rr.height * 0.4, behavior: 'smooth' }); }
    if (isOpen && location.hash.startsWith('#/works')) history.replaceState(null, '', `${location.pathname}${location.search}#/works/${id}`);
  }
  function goTo(id, smooth = true) {
    const el = id === 'top' ? null : document.getElementById(id.startsWith('ch-') ? id : 'w-' + id);
    const top = el ? el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop : 0;
    scroller.scrollTo({ top: Math.max(0, top - (el && !id.startsWith('ch-') ? 1 : 0)), behavior: smooth ? 'smooth' : 'instant' });
  }

  // drawing ↔ render slider
  function setX(el, x) {
    x = clamp(x, 0, 100);
    el.style.setProperty('--x', x.toFixed(2) + '%');
    el.classList.toggle('lo', x < 14); el.classList.toggle('hi', x > 86);
    $('.cmp-h', el)?.setAttribute('aria-valuenow', Math.round(x));
    (state[el.dataset.cmp] ||= {}).x = x;
  }
  function sweep(el) {
    const s = state[el.dataset.cmp] ||= {}; if (s.touched) return;
    const t0 = performance.now(), from = 100, to = 50, dur = 1900;
    el.classList.add('sweeping');
    const step = (now) => {
      if (s.touched) { el.classList.remove('sweeping'); return; }
      const k = clamp((now - t0) / dur, 0, 1); setX(el, from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step); else el.classList.remove('sweeping');
    };
    setTimeout(() => requestAnimationFrame(step), 250);
  }
  let drag = null;
  scroller.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.cmp'); if (!el || e.button !== 0) return;
    drag = { el, id: e.pointerId, x0: e.clientX, y0: e.clientY, live: e.pointerType === 'mouse' };
    (state[el.dataset.cmp] ||= {}).touched = true;
    if (drag.live) { try { el.setPointerCapture(e.pointerId); } catch {} move(e); e.preventDefault(); }
  });
  const move = (e) => { const r = drag.el.getBoundingClientRect(); setX(drag.el, (e.clientX - r.left) / r.width * 100); drag.el.classList.add('drag'); };
  scroller.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.live) {               // touch: only a mostly-horizontal gesture moves the line; vertical scroll stays native
      const dx = Math.abs(e.clientX - drag.x0), dy = Math.abs(e.clientY - drag.y0);
      if (dx < 8 && dy < 8) return;
      if (dy > dx) { drag = null; return; }
      drag.live = true; try { drag.el.setPointerCapture(e.pointerId); } catch {}
    }
    move(e);
  });
  const end = () => { if (drag) drag.el.classList.remove('drag'); drag = null; };
  scroller.addEventListener('pointerup', end); scroller.addEventListener('pointercancel', end);
  scroller.addEventListener('keydown', (e) => {
    const h = e.target.closest('.cmp-h'); if (!h) return;
    const el = h.closest('.cmp'), s = state[el.dataset.cmp] ||= {};
    const d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key]; if (d == null) return;
    s.touched = true; setX(el, (s.x ?? 50) + d); e.preventDefault(); e.stopPropagation();
  });

  // swap the image in a stage from the strips
  function swap(w, slot, i) {
    const art = document.getElementById('w-' + w.id); if (!art) return;
    const m = slot === 'r' ? w.renders[i] : w.drawings[i]; if (!m) return;
    (state[w.id] ||= {})[slot] = i;
    if (slot === 'r') { state[w.id].li = null; const box = $('.bk-lsw', art); if (box) box.innerHTML = lightsHTML(m); }
    const img = $(`.bk-stage img[data-slot="${slot}"]`, art);
    if (img) {
      const ar = parseFloat(getComputedStyle($('.bk-stage', art)).getPropertyValue('--ar')) || 1.4;
      img.classList.add('swap');
      const nx = new Image(); nx.onload = nx.onerror = () => { setImg(img, m.src, m.thumb, m.w); if (slot === 'r') img.className = fit(m, ar).trim(); img.alt = m.cap ? t(m.cap) : ''; requestAnimationFrame(() => img.classList.remove('swap')); };
      nx.src = innerWidth <= 1000 && m.thumb ? m.thumb : m.src;
    }
    $$(`.bk-th[data-slot="${slot}"]`, art).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
  }
  // the light switch: the stage's render fades to the chosen light
  function light(w, k) {
    const art = document.getElementById('w-' + w.id), s = state[w.id] ||= {};
    const m = w.renders[s.r || 0], mo = m?.moods?.[k]; if (!art || !mo) return;
    s.li = k;
    $$('.bk-ls [data-li]', art).forEach((b) => { const on = +b.dataset.li === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const img = $('.bk-stage img[data-slot="r"]', art); if (!img) return;
    img.classList.add('swap');
    const nx = new Image(); nx.onload = nx.onerror = () => { setImg(img, mo.src, mo.thumb, m.w); requestAnimationFrame(() => img.classList.remove('swap')); };
    nx.src = innerWidth <= 1000 && mo.thumb ? mo.thumb : mo.src;
  }
  function zoom(w) {
    const s = state[w.id] || {};
    const srcOf = (m, k) => (k === (s.r || 0) && s.li != null && m.moods?.[s.li] ? m.moods[s.li].src : m.src);
    const list = [...w.renders.map((m, k) => ({ ...m, src: srcOf(m, k), kind: 'r', fig: `W-${num(pad2(w.no))}.${num(k + 1)}`, cap: m.cap || w.title })),
      ...w.drawings.map((m, k) => ({ ...m, kind: 'd', fig: `W-${num(pad2(w.no))}.${num(w.renders.length + k + 1)}`, cap: m.cap }))];
    const plates = isPlate(w);
    if (plates) {                    // a plate: step through every plate of its chapter
      const sib = seq.filter((x) => isPlate(x) && GROUPS[group].of(x) === GROUPS[group].of(w));
      api.lightbox(sib.map((x) => ({ ...x.renders[0], kind: 'r', fig: `W-${num(pad2(x.no))}`, cap: x.title })), sib.indexOf(w));
      return;
    }
    // open on what the stage shows: the render, or the drawing when the line has been pulled mostly over it
    const di = w.renders.length + (s.d ?? w.pair ?? 0);
    const k = !w.renders.length ? di : (w.drawings.length && (s.x ?? 50) > 60 ? di : (s.r || 0));
    api.lightbox(list, k);
  }

  root.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]'); if (go) { goTo(go.dataset.go); return; }
    const g = e.target.closest('[data-g]'); if (g) { if (g.dataset.g !== group) press(g, '[data-g]', () => { group = g.dataset.g; }); return; }
    const f = e.target.closest('[data-f]'); if (f) { if (f.dataset.f !== filter) press(f, '[data-f]', () => { filter = f.dataset.f; }); return; }
    const li = e.target.closest('.bk-ls [data-li]'); if (li) { light(byId[li.closest('.bk-w').dataset.id], +li.dataset.li); return; }
    const th = e.target.closest('.bk-th'); if (th) { swap(byId[th.closest('.bk-w').dataset.id], th.dataset.slot, +th.dataset.i); return; }
    const z = e.target.closest('[data-zoom]'); if (z) { zoom(byId[z.dataset.zoom]); return; }
    const wt = e.target.closest('[data-watch]'); if (wt) { api.watch(wt.dataset.watch); return; }
    if (e.target.closest('[data-contact]')) { e.preventDefault(); api.toContact(); return; }
    if (e.target.closest('.bk-x')) api.close();
  });
  scroller.addEventListener('scroll', () => {
    prog.style.transform = `scaleX(${clamp(scroller.scrollTop / (scroller.scrollHeight - scroller.clientHeight || 1), 0, 1)})`;
  }, { passive: true });
  let rz = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;          // mobile address-bar show/hide changes only the height
    lastW = innerWidth;
    if (!isOpen) { built = null; return; }
    clearTimeout(rz); rz = setTimeout(() => { const id = cur; render(); if (id) goTo(id, false); }, 250);
  });

  return {
    works: WORKS,
    isOpen: () => isOpen,
    current: () => cur,
    // built while closed (main.js: when the page has rested), so the first open only slides it in (~130 ms less)
    stale: () => !isOpen && built !== L() + group + filter,
    prerender() { if (!isOpen && built !== L() + group + filter) render(); },
    open(id) {
      if (built !== L() + group + filter) render();
      if (!isOpen) { clearTimeout(coldT); root.classList.toggle('cold', false); isOpen = true; root.classList.add('open'); root.setAttribute('aria-hidden', 'false'); api.onOpen(); if (!id) goTo('top', false); }
      if (id && id !== cur && byId[id]) {
        if (!seq.includes(byId[id])) { filter = 'all'; render(); }
        requestAnimationFrame(() => goTo(id, false));
      }
    },
    close() {
      if (!isOpen) return;
      isOpen = false; root.classList.remove('open'); root.setAttribute('aria-hidden', 'true'); api.onClose();
      clearTimeout(coldT); coldT = setTimeout(() => { if (!isOpen) root.classList.add('cold'); }, 1200);   // (after the slide)
    },
    relang() { if (!isOpen) { built = null; return; } const id = cur, y = scroller.scrollTop; render(); if (id) goTo(id, false); else scroller.scrollTop = y; },
    key(e) {
      if (e.key === 'Escape') { api.close(); return; }
      if (e.target.closest?.('.cmp-h, input, textarea')) return;
      const rtl = L() === 'fa', d = { ArrowDown: 0, ArrowUp: 0, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, j: 1, k: -1 }[e.key];
      if (!d) return;
      const i = seq.findIndex((w) => w.id === cur), nx = seq[clamp(i + d, 0, seq.length - 1)];
      if (nx) { e.preventDefault(); goTo(nx.id); }
    },
  };
}
