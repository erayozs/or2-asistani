// Çıkmış sorular kontrolü: yapı, KaTeX derlenmesi, şekil dosyaları, kesir kuralı.
// Usage: node tests/exams.test.js            -> tüm batch'ler, 1..120 eksiksiz olmalı
//        node tests/exams.test.js b03 b07    -> sadece bu dosyalar (eksiklik kontrolü yok)
const fs = require('fs'), path = require('path');
const load = require('./load');
const katex = require('../assets/vendor/katex/katex.min.js');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const all = fs.readdirSync(path.join(ROOT, 'js/exams')).filter((f) => /^b\d+\.js$/.test(f)).map((f) => f.replace('.js', ''));
const pick = args.length ? args : all;
const OR = load(['js/core/ns.js', 'js/exams/registry.js'].concat(pick.map((b) => `js/exams/${b}.js`)));
const TOTAL = 120;
let bad = 0, warn = 0;
const err = (m) => { bad++; console.log('✗', m); };
const wrn = (m) => { warn++; console.log('⚠', m); };
const strip = (h) => String(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const topicIds = new Set(OR.exams.topics.map((t) => t.id));
const seen = new Map();
function checkMath(html, tag) {
  const re = /\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g;
  let m, n = 0;
  while ((m = re.exec(html))) {
    n++;
    const tex = m[1] !== undefined ? m[1] : m[2];
    try { katex.renderToString(tex, { displayMode: m[1] !== undefined, throwOnError: true }); }
    catch (e) { err(`${tag}: KaTeX hatası: ${e.message.split('\n')[0]}  ⟶  ${tex.slice(0, 80)}`); }
    if (/\\frac\s*\{\s*-?\d+(\.\d+)?\s*\}\s*\{\s*\d+(\.\d+)?\s*\}/.test(tex)) wrn(`${tag}: sayısal kesir (ondalık göster): ${tex.match(/\\frac\s*\{[^}]*\}\s*\{[^}]*\}/)[0]}`);
  }
  // açık kalmış delimiter
  const opens = (html.match(/\\\(/g) || []).length, closes = (html.match(/\\\)/g) || []).length;
  if (opens !== closes) err(`${tag}: \\( ve \\) sayısı eşit değil (${opens}/${closes})`);
  const o2 = (html.match(/\\\[/g) || []).length, c2 = (html.match(/\\\]/g) || []).length;
  if (o2 !== c2) err(`${tag}: \\[ ve \\] sayısı eşit değil (${o2}/${c2})`);
  if (/\$\$/.test(html)) err(`${tag}: $$ kullanılmış — blok matematik için \\[ … \\] kullan`);
  return n;
}
for (const q of OR.exams.list) {
  const tag = `Soru ${q.n}`;
  if (!Number.isInteger(q.n) || q.n < 1 || q.n > TOTAL) { err(`${tag}: geçersiz n`); continue; }
  if (seen.has(q.n)) err(`${tag}: iki kez tanımlı`);
  seen.set(q.n, q);
  if (!topicIds.has(q.topic)) err(`${tag}: geçersiz topic '${q.topic}'`);
  if (!q.title || strip(q.title).length < 3) err(`${tag}: title eksik`);
  if (!q.q || strip(q.q).length < 15) err(`${tag}: soru metni eksik`);
  if (!q.sol || strip(q.sol).length < 60) err(`${tag}: çözüm eksik/kısa`);
  (q.ref || []).forEach((r) => { if (!OR.topicById(r)) err(`${tag}: ref '${r}' bilinmeyen konu`); });
  if (q.fig && !fs.existsSync(path.join(ROOT, q.fig))) err(`${tag}: şekil yok: ${q.fig}`);
  ['q', 'sol', 'ans', 'title'].forEach((k) => { if (q[k]) checkMath(q[k], `${tag}.${k}`); });
  ['q', 'sol', 'ans'].forEach((k) => {
    if (!q[k]) return;
    const t = q[k].replace(/<(\/?)(p|b|i|u|em|strong|br|ul|ol|li|table|thead|tbody|tr|td|th|div|span|h3|h4|small|sub|sup|pre|code|hr|figure|img|caption|svg|path|line|circle|rect|text|g|polyline|polygon|marker|defs)\b[^>]*>/gi, '');
    const left = t.match(/<\/?[a-z][^>]*>/gi);
    if (left) wrn(`${tag}.${k}: beklenmeyen etiket ${left.slice(0, 3).join(' ')}`);
  });
}
if (!args.length) {
  const miss = [];
  for (let i = 1; i <= TOTAL; i++) if (!seen.has(i)) miss.push(i);
  if (miss.length) err(`eksik sorular (${miss.length}): ${miss.join(', ')}`);
}
const by = {};
OR.exams.list.forEach((q) => { by[q.topic] = (by[q.topic] || 0) + 1; });
console.log(`${OR.exams.list.length} soru · ${Object.entries(by).map(([k, v]) => `${k}:${v}`).join(' ')}`);
console.log(bad ? `✗ ${bad} hata, ${warn} uyarı` : `✓ tamam (${warn} uyarı)`);
process.exit(bad ? 1 : 0);
