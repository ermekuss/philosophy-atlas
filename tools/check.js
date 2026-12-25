#!/usr/bin/env node
const fs = require('fs'), path = require('path');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f), 'utf8'));
const D = read('atlas.json'), R = read('regions.json'), L = ['kk', 'ru', 'en'], bad = [], ids = new Set(), regions = new Set([...R.map((r) => r.id), 'ca']);
const say = (id, m) => bad.push(`${id}: ${m}`), day = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (d) => day.test(d || '') && !isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const text = (x, k, both) => {
  const v = x[k];
  if (typeof v === 'string' && both) return v ? 0 : say(x.id, `пусто ${k}`);
  for (const l of L) {
    if (!v || !v[l]) { say(x.id, `нет ${k}.${l}`); continue; }
    if (/[ёЁ]/.test(v[l])) say(x.id, `буква «ё» в ${k}.${l}`);
    if (/—/.test(v[l])) say(x.id, `длинное тире в ${k}.${l}`);
    if (/["“”]/.test(v[l]) && l !== 'en') say(x.id, `кавычки в ${k}.${l}`);
    if (l === 'en' && /[а-яәіңғүұқөһ]/i.test(v[l])) say(x.id, `кириллица в ${k}.en`);
  }
};
const base = (x) => { if (!/^[a-z0-9-]+$/.test(x.id || '')) say(x.id, 'плохой id'); if (ids.has(x.id)) say(x.id, 'повтор id'); ids.add(x.id); if (!/^https?:\/\/[^\s]+$/.test(x.url || '')) say(x.id, 'плохая ссылка'); };
const spot = (x) => {
  if (!regions.has(x.region)) say(x.id, `нет региона ${x.region}`);
  if (!Array.isArray(x.ll) || Math.abs(x.ll[0]) > 180 || Math.abs(x.ll[1]) > 90) say(x.id, 'координаты: [долгота, широта]');
  try { new Intl.DateTimeFormat('ru', { timeZone: x.tz }); if (!x.tz) throw 0; } catch (e) { say(x.id, `часовой пояс ${x.tz}`); }
  text(x, 'place'); text(x, 'title'); text(x, 'src', true);
  if (x.country) text(x, 'country');
  else if (!x.place || !/Гонконг|Тайвань|Тайбэй|Косово|Приштина|Сингапур/.test(x.place.ru)) say(x.id, 'нет country {kk, ru, en} – страна после города');
  if (x.place && /,/.test(x.place.ru)) say(x.id, 'в place только город, страна – в country');
};
const now = new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
if (!isDay(D.updated) || D.updated > now) say('updated', D.updated);
D.news.forEach((x) => { base(x); spot(x); if (!isDay(x.date) || x.date > now) say(x.id, `дата ${x.date}`); });
D.events.forEach((x) => { base(x); spot(x); if (!isDay(x.start) || !isDay(x.end) || x.end < x.start) say(x.id, 'даты мероприятия'); });
D.papers.forEach((x) => { base(x); ['title', 'authors'].forEach((k) => text(x, k)); text(x, 'journal', true); if (!['KZ', 'UZ', 'KG', 'TJ', 'TM'].includes(x.country)) say(x.id, 'страна'); if (!isDay(x.added)) say(x.id, 'added'); if (!isDay(x.date) && !(x.issue && x.issue.year && x.issue.no)) say(x.id, 'дата или номер'); });
D.deadlines.forEach((x) => { base(x); text(x, 'place'); text(x, 'text'); if (!isDay(x.until)) say(x.id, 'until'); });
D.podcasts.forEach((x) => { base(x); text(x, 'title'); if (!isDay(x.date) || !x.no || !x.show) say(x.id, 'дата, номер или название'); });
for (const [k, a] of Object.entries({ news: D.news, events: D.events, papers: D.papers })) { const u = {}; a.forEach((x) => { if (u[x.url]) say(x.id, `та же ссылка, что у ${u[x.url]} (${k})`); u[x.url] = x.id; }); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`ok: новостей ${D.news.length}, мероприятий ${D.events.length}, статей ${D.papers.length}, сроков ${D.deadlines.length}, подкастов ${D.podcasts.length}`);
