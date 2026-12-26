#!/usr/bin/env node
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), SITE = 'https://ermekuss.github.io/philosophy-atlas/';
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const D = read('atlas.json'), UI = read('ui.json'), REG = read('regions.json');
const LANGS = ['kk', 'ru', 'en'], NEWS_GLOBE = 14, NEWS_REGION = 60, EVENT_AHEAD = 60, PAPER_DAYS = 60;
const TONE = { pink: ['#f7bcc8', '#8e1f40'], yellow: ['#f9da7c', '#6f4700'], green: ['#b4dba0', '#1e5a2d'], lilac: ['#d2c2f1', '#48308d'], orange: ['#fbc190', '#7f3405'], teal: ['#8ed6ca', '#084a42'], blue: ['#a8ccf0', '#163f7d'] };
const KZ = { KZ: [49, 38], UZ: [37, 70], KG: [69, 69.4], TJ: [57.4, 84.5], TM: [27, 84] };
const today = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const glue = (s) => s.replace(/(\d)-(?=\d)/g, '$1-\u2060').replace(/(\d{4}) (ж\.|г\.)/g, '$1\u00a0$2').replace(/(№|no\.) (?=\d)/g, '$1\u00a0').replace(/(\d) (?=(қаң|ақп|нау|сәу|мам|мау|шіл|там|қыр|қаз|қар|жел|янв|фев|мар|апр|мая|июн|июл|авг|сен|окт|ноя|дек))/g, '$1\u00a0');
const esc = (s) => glue(String(s)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
const ver = (f) => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);

const M = {
  kk: ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};
const KK_TO = ['қаңтарға', 'ақпанға', 'наурызға', 'сәуірге', 'мамырға', 'маусымға', 'шілдеге', 'тамызға', 'қыркүйекке', 'қазанға', 'қарашаға', 'желтоқсанға'];
const ymd = (d) => d.split('-').map(Number);
const withYear = (l, y, s) => (l === 'kk' ? `${y} ж. ${s}` : l === 'ru' ? `${s} ${y} г.` : `${s} ${y}`);
const short = (l, d) => { const [, m, a] = ymd(d); return `${a} ${M[l][m - 1]}`; };
const full = (l, d) => withYear(l, ymd(d)[0], short(l, d));
const range = (l, a, b) => {
  if (!b || a === b) return full(l, a);
  const [ya, ma, da] = ymd(a), [yb, mb, db] = ymd(b);
  if (ya !== yb) return `${full(l, a)} – ${full(l, b)}`;
  return withYear(l, ya, ma === mb ? `${da}-${db} ${M[l][ma - 1]}` : `${short(l, a)} – ${short(l, b)}`);
};
const until = (l, d) => { const [y, m, a] = ymd(d); return l === 'kk' ? `${y} ж. ${a} ${KK_TO[m - 1]} дейін` : l === 'ru' ? `До ${full(l, d)}` : `By ${full(l, d)}`; };

const live = {
  news: D.news.filter((n) => add(n.date, NEWS_REGION) >= today).sort((a, b) => b.date.localeCompare(a.date)),
  events: D.events.filter((e) => e.end >= today).sort((a, b) => a.start.localeCompare(b.start))
};
const globe = [
  ...live.news.filter((n) => add(n.date, NEWS_GLOBE) >= today).map((n) => ({ ...n, until: add(n.date, NEWS_GLOBE) })),
  ...live.events.map((e) => ({ ...e, ev: 1, from: e.pin ? '' : add(e.start, -EVENT_AHEAD), until: e.end })).filter((e) => e.from <= add(today, 7))
];
const papers = D.papers.filter((p) => add(p.added, PAPER_DAYS) >= today);

const rad = Math.PI / 180;
const project = (r, v, ll) => {
  const [k, tx, ty] = r.proj[v], p0 = r.center[1] * rad, p = ll[1] * rad;
  const dl = (((ll[0] - r.center[0] + 540) % 360) - 180) * rad;
  const q = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(dl)));
  return [tx + k * q * Math.cos(p) * Math.sin(dl), ty - k * q * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(dl))];
};
const placeLabels = (r, v, W, H, pts, l) => {
  const busy = pts.map((p) => [p.x - 7, p.y - 7, p.x + 7, p.y + 7]), out = [];
  for (const p of pts) {
    const w = p.place[l].length * 8.2 + 12, h = 23;
    const opts = [[p.x + 11, p.y - h / 2, 'r'], [p.x - 11 - w, p.y - h / 2, 'l'], [p.x - w / 2, p.y - 12 - h, 't'], [p.x - w / 2, p.y + 12, 'b'], [p.x + 9, p.y + 6, 'r2'], [p.x - 9 - w, p.y + 6, 'l2'], [p.x + 9, p.y - 6 - h, 'r3'], [p.x - 9 - w, p.y - 6 - h, 'l3']];
    const free = (o) => o[0] > 2 && o[0] + w < W - 2 && o[1] > 2 && o[1] + h < H - 2 && !busy.some((b) => o[0] < b[2] && o[0] + w > b[0] && o[1] < b[3] && o[1] + h > b[1]);
    const o = opts.find(free) || opts[0];
    busy.push([o[0], o[1], o[0] + w, o[1] + h]);
    out.push({ ...p, lx: (o[0] + w / 2) / W * 100, ly: (o[1] + h / 2) / H * 100 });
  }
  return out;
};

const rows = (n) => ({ 0: [], 1: [2], 2: [2], 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [2, 2, 3], 8: [2, 3, 3], 9: [3, 3, 3], 10: [2, 2, 3, 3] }[n] || [...rows(n - 3), 3]);

function page(l) {
  const t = UI[l], up = l === 'kk' ? '' : '../', T = (x) => (typeof x === 'string' ? x : x[l]);
  const url = SITE + (l === 'kk' ? '' : l + '/');
  const ext = (href, title) => `<a href="${String(href).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" target="_blank" rel="noopener">${esc(title)}</a>`;
  const when = (x) => (x.start ? range(l, x.start, x.end) : short(l, x.date));

  const where = (x) => T(x.place) + (x.country ? `, ${T(x.country)}` : '');
  const leaf = (x) => { const [y, m, a] = ymd(x.start || x.date), [y2, m2, b] = ymd(x.end || x.start || x.date); return [y === y2 && m === m2 && a !== b ? `${a}-${b}` : a, M[l][m - 1]]; };

  const item = (x) => `<article class="item${x.ev ? ' ev' : ''}" data-id="${x.id}" data-ll="${x.ll.join(',')}" data-until="${x.until}"${x.pin ? ' data-pin' : ''}${x.from ? ` data-from="${x.from}"` : ''}>
<p class="cal"${x.ev ? ' aria-hidden="true"' : ''}><b>${esc(leaf(x)[0])}</b> <span>${esc(leaf(x)[1])}</span></p>
<div><button type="button" class="where" aria-label="${esc(T(x.place))}: ${esc(t.show)}"><i class="mark"></i><span><span class="pl">${esc(T(x.place))}</span>${x.country ? `, ${esc(T(x.country))}` : ''}</span></button>
<h3>${ext(x.url, T(x.title))}</h3>
<p>${x.ev ? `${esc(when(x))}, ` : ''}${esc(T(x.src))}</p></div>
</article>`;

  const states = (n) => { const s = t.states, i = l === 'ru' ? (n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2) : l === 'en' ? (n === 1 ? 0 : 1) : 0; return fill(s[i], { n }); };
  const byRegion = REG.map((r) => ({ r, items: [...live.news.filter((x) => x.region === r.id), ...live.events.filter((x) => x.region === r.id)] }));
  const top = byRegion.filter((x) => x.items.length).sort((a, b) => Math.min(b.items.length, 2) - Math.min(a.items.length, 2));
  const rest = byRegion.filter((x) => !x.items.length);
  let i = 0;
  const big = rows(top.length).map((n) => `<div class="row r${n}">\n${top.slice(i, (i += n)).map(({ r, items }) => {
    const v = n === 2 ? 'b' : 'm', [W, H] = v === 'b' ? [680, 340] : [440, 270], [bg, ink] = TONE[r.tone];
    const max = v === 'b' ? 4 : 3, mix = [...items.filter((x) => x.date).slice(0, items.some((x) => x.start) ? max - 1 : max), ...items.filter((x) => x.start)].slice(0, max), seen = {};
    const pts = mix.filter((x) => !(T(x.place) in seen) && (seen[T(x.place)] = 1)).map((x) => { const [x0, y0] = project(r, v, x.ll); return { x: x0, y: y0, place: x.place, id: x.id, u: x.start ? x.end : add(x.date, NEWS_REGION) }; }).filter((p) => p.x > 0 && p.x < W && p.y > 0 && p.y < H);
    return `<section class="card" style="--bg:${bg};--ink:${ink}">
<div class="head"><div><h3>${esc(r.name[l])}</h3><span>${states(r.countries.length)}</span></div><p>${esc(r.countries.map((c) => c[l]).join(', '))}</p></div>
<div class="map"><img src="${up}assets/maps/${r.id}-${v}.svg" width="${W}" height="${H}" loading="lazy" alt="${esc(fill(t.map, { r: r.name[l] }))}">
${placeLabels(r, v, W, H, pts, l).map((p) => `<i style="left:${(p.x / W * 100).toFixed(1)}%;top:${(p.y / H * 100).toFixed(1)}%" data-until="${p.u}"></i><b style="left:${p.lx.toFixed(1)}%;top:${p.ly.toFixed(1)}%" data-until="${p.u}">${esc(p.place[l])}</b>`).join('\n')}</div>
<div class="arts">
${mix.map((x) => `<article data-until="${x.start ? x.end : add(x.date, NEWS_REGION)}"><h4>${ext(x.url, T(x.title))}</h4><p>${esc(where(x))}, ${esc(when(x))}, ${esc(T(x.src))}</p></article>`).join('\n')}
</div>
</section>`; }).join('\n')}\n</div>`).join('\n');
  const small = rest.map(({ r }) => {
    const [bg, ink] = TONE[r.tone], c = r.countries.map((x) => x[l]);
    const list = c.length > 5 ? fill(t.more, { l: c.slice(0, 4).join(', '), n: c.length - 4 }) : c.join(', ');
    return `<div class="tile" style="--bg:${bg};--ink:${ink}"><img src="${up}assets/maps/${r.id}-s.svg" width="340" height="210" loading="lazy" alt="${esc(fill(t.map, { r: r.name[l] }))}"><h3>${esc(r.name[l])}</h3><p>${states(c.length)}. ${esc(list)}</p></div>`;
  }).join('\n');

  const cols = [5, 6, 4, 3].find((c) => rest.length % c === 0 || rest.length % c > c / 2) || 5;

  const lands = [...new Set(papers.map((p) => p.country))];
  const kz = `<div class="kzmap"><img src="${up}assets/maps/kz.svg" width="1120" height="740" alt="${esc(t.kzMap)}">
${lands.map((c, n) => `<button type="button" data-c="${c}" aria-pressed="${n === 0}" style="left:${KZ[c][0]}%;top:${KZ[c][1]}%">${esc(t.countries[c])}</button>`).join('\n')}</div>
<div class="papers">
${papers.map((p) => `<article data-c="${p.country}"${p.country === lands[0] ? ' class="on"' : ''} data-until="${add(p.added, PAPER_DAYS)}"><p>${esc(t.countries[p.country])}</p><h3>${ext(p.url, T(p.title))}</h3><p>${esc(T(p.authors))}</p><p>${esc(T(p.journal))}, ${esc(p.date ? full(l, p.date) : fill(t.issue, { y: p.issue.year, n: p.issue.no }))}</p></article>`).join('\n')}
</div>`;

  const g = D.registry, blog = 'https://ermekuss.github.io/blog/kerek/', one = g.countries % 10 === 1 && g.countries % 100 !== 11;
  const dl = D.deadlines.filter((d) => d.until >= today).sort((a, b) => !!b.pin - !!a.pin || a.until.localeCompare(b.until)).slice(0, 4).sort((a, b) => a.until.localeCompare(b.until));
  const pc = D.podcasts.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const box = (id, tone, h, arts) => `<section id="${id}" class="box" style="--bg:${TONE[tone][0]};--ink:${TONE[tone][1]}"><h2>${esc(h)}</h2>\n${arts.join('\n')}\n</section>`;
  const more = [
    dl.length ? box('deadlines', 'lilac', t.deadlines, dl.map((d) => `<article data-until="${d.until}"><h3>${ext(d.url, `${until(l, d.until)}, ${T(d.place)}`)}</h3><p>${esc(T(d.text))}</p></article>`)) : '',
    pc.length ? box('listen', 'yellow', t.listen, pc.map((p) => `<article><h3>${ext(p.url, T(p.title))}</h3><p>${esc(fill(t.episode, { n: p.no, d: short(l, p.date), s: p.show }))}</p></article>`)) : '',
    box('journals', 'pink', t.publish, [
      `<article><h3>${ext(blog + 'philosophy-open-access-journals/', fill(t.journals, { n: g.journals }))}</h3><p>${esc(cap(fill(t.journalsText, { n: g.free })))}</p></article>`,
      `<article><h3>${ext(blog + 'national-philosophical-societies/', fill(t.societies, { n: g.societies }))}</h3><p>${esc(fill(t.societiesText, { n: g.countries, g: one ? 'страны' : 'стран' }))}</p></article>`])
  ].filter(Boolean);
  const nav = [['#news', 0], ['#kz', 1], ['#regions', 2], ...(dl.length ? [['#deadlines', 3]] : []), ['#journals', 4]];
  const names = { kk: 'Қаз', ru: 'Рус', en: 'Eng' }, fullNames = { kk: 'Қазақша', ru: 'Русский', en: 'English' };
  const href = (x) => (x === l ? './' : up + (x === 'kk' ? '' : x + '/')) || './';

  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.tagline)}">
<meta name="author" content="${esc(t.name)}">
<link rel="canonical" href="${url}">
${LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${SITE}${x === 'kk' ? '' : x + '/'}">`).join('\n')}
<link rel="alternate" type="application/rss+xml" title="${esc(t.title)}" href="feed.xml">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.tagline)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}assets/og-${l}.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${up}assets/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}assets/icon-180.png">
<link rel="preload" href="${up}assets/fonts/literata-cyrillic-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}assets/style.css?${ver('assets/style.css')}">
<script>try{if(localStorage.getItem('atlas-a11y')==='1')document.documentElement.classList.add('a11y')}catch(e){}</script>
<script defer src="${up}assets/globe.js?${ver('assets/globe.js')}"></script>
<script defer src="${up}assets/app.js?${ver('assets/app.js')}"></script>
</head>
<body data-home="${esc({ kk: 'Алматы', ru: 'Алматы', en: 'Almaty' }[l])}">
<a class="skip" href="#news">${esc(t.skip)}</a>
<div class="wrap">
<header>
<p class="by"><span>${esc(t.author)} <a href="https://ermekuss.github.io/blog/">${esc(t.name)}</a>.</span> <span>${esc(t.made)}.</span></p>
<div class="langs" role="group" aria-label="${esc(t.lang)}">${LANGS.map((x) => `<a href="${href(x)}" lang="${x}" hreflang="${x}" title="${fullNames[x]}"${x === l ? ' aria-current="true"' : ''}>${names[x]}</a>`).join('')}</div>
<nav aria-label="${esc(t.menu)}">${nav.map(([h, n]) => `<a href="${h}">${esc(t.nav[n])}</a>`).join('')}</nav>
</header>
<h1>${esc(t.title)}</h1>
<p class="tag">${esc(t.tagline)}</p>
<div class="first">
<div class="gl">
<div id="globe"><svg viewBox="0 0 700 700" role="img" aria-label="${esc(t.globe)}"><circle cx="350" cy="350" r="349" fill="#cfe4f5"/></svg></div>
<div class="turn"><button type="button" id="left" aria-label="${esc(t.left)}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5 8 12l7 7"/></svg></button><p>${esc(t.legend)}</p><button type="button" id="right" aria-label="${esc(t.right)}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div>
</div>
<div id="news">
${[[t.past, globe.filter((x) => !x.ev)], [t.ahead, globe.filter((x) => x.ev)]].filter((g) => g[1].length).map(([h, a]) => `<section class="group">
<h2>${esc(h)}</h2>
${a.slice(0, 30).map(item).join('\n')}
</section>`).join('\n')}
<p class="none" hidden>${esc(t.none)}</p>
</div>
</div>
</div>
${papers.length ? `<section id="kz"><div class="wrap">
<div class="title"><h2>${esc(t.kz)}</h2><p>${esc(t.kzText)}</p></div>
<div class="kzgrid">
${kz}
</div>
</div></section>` : ''}
<div class="wrap">
<section id="regions">
<div class="title"><h2>${esc(t.regions)}</h2><p>${esc(fill(t.regionsText, { n: g.countries }))}</p></div>
${big}
<div class="tiles" style="--c:${cols}">
${small}
</div>
</section>
<div class="row r3 more">
${more.join('\n')}
</div>
<footer>
<p>${esc(t.author)} <a href="https://ermekuss.github.io/blog/">${esc(t.name)}</a>. ${esc(t.madeFoot)}. ${esc(fill(t.updated, { d: full(l, D.updated) }))}</p>
<a href="feed.xml">${esc(t.rss)}</a>
<button type="button" id="a11y" data-on="${esc(t.a11yOff)}" data-off="${esc(t.a11y)}">${esc(t.a11y)}</button>
</footer>
</div>
</body>
</html>
`;
}

function feed(l) {
  const t = UI[l], T = (x) => (typeof x === 'string' ? x : x[l]), url = SITE + (l === 'kk' ? '' : l + '/');
  const rows = [
    ...live.news.map((x) => ({ d: x.date, id: x.id, u: x.url, h: T(x.title), p: `${T(x.place)}, ${short(l, x.date)}, ${T(x.src)}` })),
    ...live.events.map((x) => ({ d: x.added || D.updated, id: x.id, u: x.url, h: T(x.title), p: `${T(x.place)}, ${range(l, x.start, x.end)}, ${T(x.src)}` })),
    ...papers.map((x) => ({ d: x.added, id: x.id, u: x.url, h: T(x.title), p: `${T(x.authors)}. ${T(x.journal)}` }))
  ].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 40);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(t.title)}</title><link>${url}</link><description>${esc(t.tagline)}</description><language>${l}</language>
<atom:link href="${url}feed.xml" rel="self" type="application/rss+xml"/>
${rows.map((r) => `<item><title>${esc(r.h)}</title><link>${r.u.replace(/&/g, '&amp;')}</link><guid isPermaLink="false">philosophy-atlas-${r.id}</guid><pubDate>${new Date(r.d + 'T01:40:00Z').toUTCString()}</pubDate><description>${esc(r.p)}</description></item>`).join('\n')}
</channel></rss>
`;
}

for (const l of LANGS) {
  const dir = path.join(ROOT, l === 'kk' ? '' : l);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), page(l));
  fs.writeFileSync(path.join(dir, 'feed.xml'), feed(l));
}
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${LANGS.map((l) => `<url><loc>${SITE}${l === 'kk' ? '' : l + '/'}</loc><lastmod>${D.updated}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log(`${today}: на глобусе ${globe.length}, новостей ${live.news.length}, мероприятий ${live.events.length}, статей ${papers.length}, сроков ${D.deadlines.filter((d) => d.until >= today).length}`);
