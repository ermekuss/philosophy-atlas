(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var body = document.body, root = document.documentElement;
  var today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);

  $$('[data-until]').forEach(function (e) {
    if (e.dataset.until < today || (e.dataset.from && e.dataset.from > today)) e.remove();
  });
  $$('.box').forEach(function (b) { if (!$('article', b)) b.remove(); });

  var btn = $('#a11y');
  function a11y(on) { root.classList.toggle('a11y', on); btn.textContent = on ? btn.dataset.on : btn.dataset.off; }
  a11y(root.classList.contains('a11y'));
  btn.addEventListener('click', function () {
    var on = !root.classList.contains('a11y'); a11y(on);
    try { localStorage.setItem('atlas-a11y', on ? '1' : '0'); } catch (e) {}
    measure(); draw();
  });

  var lands = $$('.kzmap button'), cards = $$('.papers article');
  lands.forEach(function (b) {
    if (!cards.some(function (c) { return c.dataset.c === b.dataset.c; })) { b.remove(); return; }
    b.addEventListener('click', function () {
      lands.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      cards.forEach(function (c) { c.classList.toggle('on', c.dataset.c === b.dataset.c); });
      if (window.innerWidth <= 1020) { var c = $('.papers article.on'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    });
  });
  var kz = $('#kz'); if (kz && !$('.papers article')) kz.remove();

  var LIST = 8, list = $$('.item');
  list.slice(LIST).forEach(function (e) { e.remove(); });
  list = list.slice(0, LIST);
  if (!list.length) $('.none').hidden = false;

  var G = window.PhiloGlobe, box = $('#globe'), svg = $('svg', box), NS = 'http://www.w3.org/2000/svg';
  var items = list.map(function (e, i) {
    return { el: e, i: i, ll: e.dataset.ll.split(',').map(Number), tz: e.dataset.tz, ev: e.classList.contains('ev'), place: $('.pl', e).textContent };
  });
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var home = [76.93, 43.24], rot = [72, 34], sel = items.length ? 0 : -1, raf = 0, points = [], paths = {}, width = 0;
  var first = items.filter(function (x) { return x.place === body.dataset.home; })[0];
  if (first) sel = first.i; else if (items.length) sel = -1;

  function path(k, fill, op) { var p = document.createElementNS(NS, 'path'); p.setAttribute('fill', fill); if (op) p.setAttribute('fill-opacity', op); paths[k] = p; return p; }
  var KEY = { '#f3a9b8': 'p', '#f8d56b': 'y', '#a5d08c': 'g', '#c5b1e6': 'l', '#f7b173': 'o', '#6cc9bc': 't', '#0f7f73': 'k' };

  function setup() {
    var gr = path('grat', 'none'); gr.setAttribute('stroke', '#a9cbe6'); svg.appendChild(gr);
    var g = document.createElementNS(NS, 'g'); g.setAttribute('stroke', '#7f9db8'); g.setAttribute('stroke-width', '.8'); g.setAttribute('stroke-linejoin', 'round');
    [['none', '#ffffff'], ['p', '#f3a9b8'], ['y', '#f8d56b'], ['g', '#a5d08c'], ['l', '#c5b1e6'], ['o', '#f7b173'], ['t', '#6cc9bc'], ['k', '#0f7f73']].forEach(function (x) { g.appendChild(path(x[0], x[1])); });
    svg.appendChild(g);
    svg.appendChild(path('n1', '#1d2c55', '.13')); svg.appendChild(path('n2', '#1d2c55', '.13')); svg.appendChild(path('n3', '#1d2c55', '.15'));
    var ring = document.createElementNS(NS, 'circle'); [['cx', 350], ['cy', 350], ['r', 358], ['fill', 'none'], ['stroke', '#ffffff'], ['stroke-width', 18]].forEach(function (a) { ring.setAttribute(a[0], a[1]); }); svg.appendChild(ring);

    var seen = {};
    items.forEach(function (x) {
      var id = x.ll.join() + (x.ev ? 'e' : 'n');
      if (seen[id]) { seen[id].items.push(x.i); return; }
      points.push(seen[id] = { ll: x.ll, ev: x.ev, place: x.place, items: [x.i] });
    });
    if (!first) points.push({ ll: home, ev: false, place: body.dataset.home, items: [], home: true });
    points.forEach(function (p) {
      p.b = document.createElement('button'); p.b.type = 'button'; p.b.className = p.ev ? 'ev' : ''; p.b.setAttribute('aria-label', p.place);
      p.t = document.createElement('b'); p.t.textContent = p.place; p.t.setAttribute('aria-hidden', 'true');
      p.b.addEventListener('click', function () { if (p.items.length) pick(p.items[0]); else fly(p.ll); });
      box.appendChild(p.b); box.appendChild(p.t);
    });
    measure();
  }
  var maps = $$('.map').map(function (m) {
    var b = $$('b', m);
    return { el: m, pts: $$('i', m).map(function (d, n) { return { x: parseFloat(d.style.left) / 100, y: parseFloat(d.style.top) / 100, t: b[n] }; }) };
  });
  function names() {
    maps.forEach(function (m) {
      var W = m.el.clientWidth, H = m.el.clientHeight, busy = m.pts.map(function (p) { return [p.x * W - 8, p.y * H - 8, p.x * W + 8, p.y * H + 8]; });
      m.pts.forEach(function (p) {
        p.t.style.display = '';
        var w = p.t.offsetWidth, h = p.t.offsetHeight, x = p.x * W, y = p.y * H;
        var o = [[x + 11, y - h / 2], [x - 11 - w, y - h / 2], [x - w / 2, y - 11 - h], [x - w / 2, y + 11], [x + 10, y + 6], [x - 10 - w, y + 6], [x + 10, y - 6 - h], [x - 10 - w, y - 6 - h], [x + 14, y + h], [x - 14 - w, y - h * 1.9], [x + 14, y - h * 1.9], [x - 14 - w, y + h]];
        var c = o.filter(function (c) { return c[0] > 1 && c[0] + w < W - 1 && c[1] > 1 && c[1] + h < H - 1 && !busy.some(function (b) { return c[0] < b[2] && c[0] + w > b[0] && c[1] < b[3] && c[1] + h > b[1]; }); })[0];
        if (!c) { p.t.style.display = 'none'; return; }
        busy.push([c[0], c[1], c[0] + w, c[1] + h]);
        p.t.style.transform = 'none'; p.t.style.left = c[0].toFixed(1) + 'px'; p.t.style.top = c[1].toFixed(1) + 'px';
      });
    });
  }
  function measure() { names(); width = box.clientWidth; points.forEach(function (p) { p.t.style.display = ''; p.w = p.t.offsetWidth; p.h = p.t.offsetHeight; }); }

  function layout(d) {
    var k = width / 700, busy = [], on = points.filter(function (p) {
      var a = d.at(p.ll); p.on = a.on; p.x = (a.xy[0] + 1) * k; p.y = (a.xy[1] + 1) * k;
      p.b.style.display = p.t.style.display = a.on ? '' : 'none'; return a.on;
    });
    on.forEach(function (p, i) {
      for (var j = 0; j < i; j++) { var q = on[j], dx = p.x - q.x, dy = p.y - q.y; if (Math.abs(dx) < 17 && Math.abs(dy) < 17) { p.x = q.x + (dx < 0 && !p.ev ? -13 : 13); p.y = q.y + 14; } }
      busy.push([p.x - 11, p.y - 11, p.x + 11, p.y + 11]);
    });
    on.slice().sort(function (a, b) { return act(b) - act(a); }).forEach(function (p) {
      var w = p.w, h = p.h, o = [[p.x + 16, p.y - h / 2], [p.x - 16 - w, p.y - h / 2], [p.x - w / 2, p.y - 15 - h], [p.x - w / 2, p.y + 15], [p.x + 12, p.y + 9], [p.x - 12 - w, p.y + 9], [p.x + 12, p.y - 9 - h], [p.x - 12 - w, p.y - 9 - h]];
      var ok = function (c) { return c && c[0] > -8 && c[0] + w < width + 8 && !busy.some(function (b) { return c[0] < b[2] && c[0] + w > b[0] && c[1] < b[3] && c[1] + h > b[1]; }); };
      var n = p.last != null && ok(o[p.last]) ? p.last : o.findIndex(ok);
      if (n < 0) { p.t.style.display = 'none'; p.last = null; } else {
        p.last = n; busy.push([o[n][0], o[n][1], o[n][0] + w, o[n][1] + h]);
        p.t.style.left = o[n][0].toFixed(1) + 'px'; p.t.style.top = o[n][1].toFixed(1) + 'px';
      }
      p.b.style.left = p.x.toFixed(1) + 'px'; p.b.style.top = p.y.toFixed(1) + 'px';
      var a = act(p); p.b.classList.toggle('on', !!a); p.t.classList.toggle('on', !!a);
    });
  }
  function act(p) { return p.items.indexOf(sel) >= 0 || (p.home && sel < 0) ? 1 : 0; }

  function draw() {
    if (!G) return;
    var d = G.draw(rot, 349, new Date()), s = { none: '', p: '', y: '', g: '', l: '', o: '', t: '', k: '' };
    d.lands.forEach(function (l) { s[KEY[l.c] || 'none'] += l.d; });
    for (var k in s) paths[k].setAttribute('d', s[k]);
    paths.grat.setAttribute('d', d.grat); paths.n1.setAttribute('d', d.n1); paths.n2.setAttribute('d', d.n2); paths.n3.setAttribute('d', d.n3);
    layout(d);
  }
  function clock() {
    var now = new Date();
    items.forEach(function (x) {
      try { $('.time', x.el).textContent = new Intl.DateTimeFormat('ru-RU', { timeZone: x.tz, hour: '2-digit', minute: '2-digit' }).format(now); } catch (e) {}
      if (G) $('.day', x.el).textContent = ', ' + (G.dark(x.ll, now) ? body.dataset.dark : body.dataset.light);
      x.el.classList.toggle('on', x.i === sel); $('.where', x.el).setAttribute('aria-pressed', x.i === sel);
    });
  }
  function fly(ll) {
    cancelAnimationFrame(raf);
    var to = [ll[0], Math.max(-50, Math.min(50, ll[1] * .8))];
    if (still || !G) { rot = to; draw(); return; }
    var f = G.tween(rot, to), t0 = performance.now();
    (function step(t) { var k = Math.max(0, Math.min(1, (t - t0) / 900)); rot = f(1 - Math.pow(1 - k, 3)); draw(); if (k < 1) raf = requestAnimationFrame(step); })(t0);
  }
  function pick(i) { sel = i; clock(); fly(items[i].ll); }

  items.forEach(function (x) {
    $('.where', x.el).addEventListener('click', function () {
      pick(x.i);
      if (box.getBoundingClientRect().bottom < 60) box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    });
  });
  if (G) {
    setup(); draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); draw(); });
    var drag = null, busyDraw = false, moved = false;
    box.addEventListener('pointerdown', function (e) { moved = false; if (e.button) return; cancelAnimationFrame(raf); drag = { x: e.clientX, y: e.clientY, r: rot, k: 115 / width, id: e.pointerId }; });
    box.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved) { if (Math.abs(dx) + Math.abs(dy) < 6) return; moved = true; try { box.setPointerCapture(e.pointerId); } catch (x) {} }
      rot = [drag.r[0] - dx * drag.k, Math.max(-60, Math.min(60, drag.r[1] + dy * drag.k))];
      if (!busyDraw) { busyDraw = true; requestAnimationFrame(function () { busyDraw = false; draw(); }); }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { drag = null; }); });
    box.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    $('#left').addEventListener('click', function () { fly([rot[0] - 45, rot[1] / .8]); });
    $('#right').addEventListener('click', function () { fly([rot[0] + 45, rot[1] / .8]); });
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); draw(); }, 120); });
  }
  clock();
  setInterval(function () { clock(); draw(); }, 30000);
})();
