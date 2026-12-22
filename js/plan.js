// The hero's 2-D plan, drawn in screen space over the WebGL canvas (aligned with the 3-D top view).
// Every element draws itself while the CSS variable --p (scroll progress, set on the <svg>) passes
// its own window [--t0, --t0 + --dt]: strokes via pathLength=1 dash offset, text/fills via opacity.
const NS = 'http://www.w3.org/2000/svg';
const f1 = (v) => v.toFixed(1);

export function buildPlan(svg, plan, P, { lang = 'en', title } = {}) {
  const W = svg.clientWidth, H = svg.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="7" stroke="#8a8780" stroke-width="0.7"/></pattern></defs>`;
  const Y = plan.plan_y;
  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e); return e;
  };
  const g = (cls) => el('g', { class: cls });
  const time = (e, cls, t0, dt) => { e.classList.add(cls); e.style.setProperty('--t0', t0.toFixed(4)); e.style.setProperty('--dt', Math.max(0.002, dt).toFixed(4)); return e; };
  const draw = (e, t0, dt) => { e.setAttribute('pathLength', '1'); return time(e, 'd', t0, dt); };
  const fade = (e, t0, dt) => time(e, 'f', t0, dt);
  const path = (pts, close) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + (close ? 'Z' : '');
  const scr = (pl, y) => pl.map(([x, z]) => P(x, y, z));
  const len = (pts) => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
  const [bx0, bz0, bx1, bz1] = plan.bbox;
  const ax = plan.axes.x, az = plan.axes.z;
  const zA = Math.min(bz0, ...az) - 4.8, xA = Math.min(bx0, ...ax) - 4.8;     // bubble lines (open sides)
  const zD = Math.min(bz0, ...az) - 2.3, xD = Math.min(bx0, ...ax) - 2.3;     // dimension lines

  // ---- site: street kerbs, plot, neighbours (hatched)
  const gSite = g('pl-site');
  plan.street.forEach((pl, i) => draw(el('path', { d: path(scr(pl, 0)) }, gSite), 0.058 + i * 0.006, 0.03));
  const gHood = g('pl-hood');
  plan.hood.forEach((pl, i) => {
    const d = path(scr(pl, 0), true);
    fade(el('path', { d, class: 'hatch' }, gHood), 0.15 + i * 0.01, 0.03);
    draw(el('path', { d }, gHood), 0.066 + i * 0.008, 0.03);
  });

  // ---- structural grid with bubbles
  const gAx = g('pl-axes');
  const bubble = (a, b, label, t0, r = 10) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const c = [a[0] - dx / L * r, a[1] - dy / L * r];
    draw(el('circle', { cx: f1(c[0]), cy: f1(c[1]), r }, gAx), t0, 0.012);
    fade(el('text', { x: f1(c[0]), y: f1(c[1] + 3.5), class: 'lbl' }, gAx), t0 + 0.006, 0.01).textContent = label;
  };
  ax.forEach((x, i) => {
    const a = P(x, Y, zA), b = P(x, Y, bz1 + 2.5);
    draw(el('path', { d: path([a, b]) }, gAx), 0.05 + i * 0.005, 0.022);
    bubble(a, b, String(i + 1), 0.06 + i * 0.005);
  });
  az.forEach((z, i) => {
    const a = P(xA, Y, z), b = P(bx1 + 2.5, Y, z);
    draw(el('path', { d: path([a, b]) }, gAx), 0.053 + i * 0.004, 0.022);
    bubble(a, b, String.fromCharCode(65 + i), 0.063 + i * 0.004);
  });

  // ---- walls: the long ones first, then a sweep across the screen
  const gW = g('pl-walls');
  const walls = plan.walls.map((pl) => { const s = scr(pl, Y); return { s, L: len(s), cx: s.reduce((a, p) => a + p[0], 0) / s.length }; });
  const first = [...walls].sort((a, b) => b.L - a.L).slice(0, 6);
  const rest = walls.filter((w) => !first.includes(w)).sort((a, b) => a.cx - b.cx);
  const order = [...first, ...rest], total = order.reduce((s, w) => s + w.L, 0) || 1;
  const T0 = 0.084, T1 = 0.188;
  let cum = 0;
  for (const w of order) {
    const t0 = T0 + cum / total * (T1 - T0) * 0.8, dt = Math.min(T1 - t0, Math.max(0.006, w.L / total * (T1 - T0) * 3));
    const closed = Math.hypot(w.s[0][0] - w.s.at(-1)[0], w.s[0][1] - w.s.at(-1)[1]) < 0.5;
    const e = draw(el('path', { d: path(w.s, closed) }, gW), t0, dt);
    if (closed && w.L < 60) { e.classList.add('col'); fade(el('path', { d: path(w.s, true), class: 'colfill' }, gW), 0.186, 0.012); }
    cum += w.L;
  }

  // ---- the slab above (balconies, overhangs): dashed "overhead" lines
  const gO = g('pl-over');
  (plan.over || []).forEach((pl, i) => fade(el('path', { d: path(scr(pl, Y)) }, gO), 0.165 + (i % 12) * 0.0012, 0.016));

  // ---- entourage
  const gE = g('pl-ent');
  plan.trees.forEach(([x, z, r], i) => {
    const c = P(x, 0, z), e = P(x + r, 0, z), rr = Math.hypot(e[0] - c[0], e[1] - c[1]);
    draw(el('circle', { cx: f1(c[0]), cy: f1(c[1]), r: f1(rr) }, gE), 0.13 + i * 0.01, 0.025);
    draw(el('circle', { cx: f1(c[0]), cy: f1(c[1]), r: f1(rr * 0.12) }, gE), 0.15 + i * 0.01, 0.01);
  });
  plan.cars.forEach(([x, z, L, Wd, a], i) => {
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => {
      const u = sx * L / 2, v = sz * Wd / 2; return P(x + u * Math.cos(a) - v * Math.sin(a), 0, z + u * Math.sin(a) + v * Math.cos(a));
    });
    draw(el('path', { d: path(pts, true) }, gE), 0.14 + i * 0.008, 0.02);
  });

  // ---- dimension strings on the open sides
  const gD = g('pl-dims');
  const dimString = (A, B, marks, t0) => {   // A,B: world end points [x,z]; marks: list of [x,z] on the line
    const a = P(A[0], Y, A[1]), b = P(B[0], Y, B[1]);
    draw(el('path', { d: path([a, b]) }, gD), t0, 0.016);
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    let ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang <= -90) ang += 180;
    const nx = -uy, ny = ux;   // label side: away from the building (screen-down / left)
    const s = marks.map(([x, z]) => P(x, Y, z));
    s.forEach((m, i) => {
      const t = 4.5;
      draw(el('path', { d: path([[m[0] - (ux + nx) * t, m[1] - (uy + ny) * t], [m[0] + (ux + nx) * t, m[1] + (uy + ny) * t]]), class: 'tick' }, gD), t0 + 0.004 + i * 0.002, 0.006);
      if (i) {
        const pm = s[i - 1], mx = (m[0] + pm[0]) / 2, my = (m[1] + pm[1]) / 2;
        const dist = Math.hypot(marks[i][0] - marks[i - 1][0], marks[i][1] - marks[i - 1][1]);
        const sign = ny > 0 || (ny === 0 && nx < 0) ? -1 : 1;
        const tx = mx + nx * 9 * sign, ty = my + ny * 9 * sign + 3;
        fade(el('text', { x: f1(tx), y: f1(ty), class: 'dim', transform: `rotate(${ang.toFixed(1)} ${f1(tx)} ${f1(ty - 3)})` }, gD), t0 + 0.012 + i * 0.002, 0.01).textContent = dist.toFixed(2);
      }
    });
  };
  if (az.length > 1) dimString([xD, az[0]], [xD, az.at(-1)], az.map((z) => [xD, z]), 0.168);
  if (ax.length > 1) dimString([ax[0], zD], [ax.at(-1), zD], ax.map((x) => [x, zD]), 0.174);

  // ---- section mark A–A (it is the section the tower is about to be cut along)
  const gS = g('pl-sec');
  const zs = az.length > 3 ? (az[2] + az[3]) / 2 : (bz0 + bz1) / 2;
  const sa = P(xA - 2.5, Y, zs), sb = P(bx1 + 4, Y, zs);
  draw(el('path', { d: path([sa, sb]) }, gS), 0.188, 0.012);
  [[sa, sb], [sb, sa]].forEach(([p0, p1]) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy) || 1;
    const c = [p0[0] - dx / L * 9, p0[1] - dy / L * 9];
    fade(el('circle', { cx: f1(c[0]), cy: f1(c[1]), r: 9, class: 'secb' }, gS), 0.196, 0.008);
    fade(el('text', { x: f1(c[0]), y: f1(c[1] + 3.5), class: 'lbl sec' }, gS), 0.198, 0.008).textContent = 'A';
  });

  // ---- title under the drawing (screen space, never rotated)
  // portrait (phones): the read-outs' bands at the top and bottom of the pin (--frame-t / -b) stay clear
  const cs = getComputedStyle(svg.parentElement), port = W < H;
  const fT = port ? parseFloat(cs.getPropertyValue('--frame-t')) || 0 : 0, fB = port ? parseFloat(cs.getPropertyValue('--frame-b')) || 0 : 0;
  const bb = svg.getBBox();
  const below = bb.y + bb.height + 34 < H - Math.max(96, fB + 40);
  const tx = Math.max(24, bb.x), ty = below ? bb.y + bb.height + 34 : Math.max(96, fT * 0.6, bb.y - 30);
  const gT = g('pl-title');
  const t1 = title?.[lang]?.[0] || (lang === 'fa' ? 'پلان طبقه‌ی تیپ' : 'TYPICAL FLOOR PLAN');
  const t2 = title?.[lang]?.[1] || (lang === 'fa' ? 'برج پرستار — مقیاس ۱:۲۰۰' : 'PARASTAR TOWER — SCALE 1:200');
  const rtl = lang === 'fa';
  // Persian: from the right edge — on a phone from the left one, the scale stands on the right there. (The page is
  // rtl, so "start" is the text's right end; with "end" on the right the line ran out of the sheet)
  const flip = rtl && W > 800, ax0 = flip ? Math.min(W - 24, bb.x + bb.width) : tx, anchor = rtl && !flip ? 'end' : 'start';
  fade(el('text', { x: f1(ax0), y: f1(ty), class: 'ttl', 'text-anchor': anchor }, gT), 0.196, 0.012).textContent = t1;
  draw(el('path', { d: path(flip ? [[ax0, ty + 9], [ax0 - 230, ty + 9]] : [[ax0, ty + 9], [ax0 + 230, ty + 9]]) }, gT), 0.198, 0.012);
  fade(el('text', { x: f1(ax0), y: f1(ty + 26), class: 'sub', 'text-anchor': anchor }, gT), 0.202, 0.012).textContent = t2;
}
