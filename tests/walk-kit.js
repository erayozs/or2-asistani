// Adım adım anlatım testlerinin (tests/walk-*.test.js) ortak kontrolleri. Test değildir, require edilir.
//   const T = require('./walk-kit')('3.2.1', ['js/drills/goal-prog.js', 'js/walks/gp-graphical.js']);
//   T.ok(koşul, mesaj); T.near(değer, beklenen, tol, mesaj); T.mcq(soru, etiket); T.specs(sayıSoruları, etiket);
//   T.table(tablo, etiket); T.text(html, etiket); T.deterministic(seed); T.done();
const load = require('./load');
const FRAC_RE = /(?<![\w./])[-−]?\d+\/\d+(?![\w./])/;
const strip = (h) => String(h === undefined || h === null ? '' : h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');

module.exports = function (topic, files) {
  const base = ['js/core/ns.js', 'js/core/rng.js', 'js/core/frac.js', 'js/core/lp.js', 'js/core/bnb.js', 'js/core/bnbsteps.js', 'js/core/viz.js', 'js/core/walkkit.js'];
  const OR = load(base.concat(files));
  const W = OR.walks[topic];
  let fails = 0, passes = 0;
  const ok = (c, m) => { if (c) passes++; else { fails++; if (fails < 40) console.log('✗', m); } };
  const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: ${a}, beklenen ${b} (±${tol})`);
  const text = (h, tag) => {
    const t = strip(h);
    ok(!/NaN|undefined|Infinity|\[object/.test(t), `${tag}: bozuk metin: ${t.slice(0, 140)}`);
    ok(!FRAC_RE.test(t), `${tag}: sayı/sayı kesri: ${(t.match(FRAC_RE) || [''])[0]}`);
    // değişken sayıdan sonra ek (0.25'den, −1'yı) neredeyse her zaman yanlış uyum üretir
    return t;
  };
  // mesaj doğru cevabı tek başına bir sayı olarak içeriyor mu? (kısa tam sayılarda anlamsız, atlanır)
  const leaks = (msg, show) => {
    const s = String(show).trim();
    if (s.length < 3) return false;
    const esc = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\d.−-])${esc}(?![\\d]|\\.\\d)`).test(strip(msg));
  };
  function mcq(q, tag) {
    ok(q && Array.isArray(q.opts) && q.opts.length >= 2, `${tag}: şıklar`);
    ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, `${tag}: doğru şık aralıkta`);
    ok(new Set(q.opts.map((o) => strip(o).trim())).size === q.opts.length, `${tag}: şıklar farklı: ${q.opts.map(strip).join(' | ')}`);
    text([q.q, q.ex].concat(q.opts, Object.values(q.why || {})).join(' '), tag);
    ok(strip(q.ex).length > 10, `${tag}: açıklama var`);
    q.opts.forEach((_, i) => ok(i === q.ans ? !(q.why && q.why[i]) : !!(q.why && q.why[i]), `${tag}: şık ${i} için 'why' ${i === q.ans ? 'olmamalı' : 'eksik'}`));
  }
  function cell(c, tag) {
    ok(Number.isFinite(c.ans), `${tag}: cevap sayı`);
    const tol = c.tol || 1e-6;
    const traps = (c.traps || []).filter(Boolean);
    ok(!traps.some((t) => t[0](c.ans)), `${tag}: tuzak doğru cevapta tetikleniyor`);
    if (tol >= 1e-4) [1.05, 2, 3].forEach((k) => [-1, 1].forEach((s) => ok(!traps.some((t) => t[0](c.ans + s * k * tol)), `${tag}: tuzak yuvarlama hatasında tetikleniyor (${c.ans + s * k * tol})`)));
    if (c.show !== undefined) near(Number(String(c.show).replace(/−/g, '-').replace(',', '.')), c.ans, tol, `${tag}: "Göster" kendi toleransında`);
    traps.map((t) => t[1]).concat(c.hint || []).forEach((m) => {
      text(m, tag);
      ok(!leaks(m, c.show !== undefined ? c.show : OR.walkKit.dec(c.ans)), `${tag}: yanlış cevap mesajı doğru cevabı söylüyor: ${strip(m)}`);
    });
  }
  const specs = (list, tag) => list.forEach((sp, i) => {
    const t = `${tag} soru ${i + 1}`;
    text([sp.label, sp.sol, sp.ok || ''].join(' '), t);
    ok(sp.show !== undefined && !!sp.sol, `${t}: show ve sol var`);
    cell(sp, t);
  });
  const table = (tb, tag) => tb.rows.forEach((r, i) => {
    ok(r.length === tb.head.length, `${tag} satır ${i + 1}: sütun sayısı`);
    r.forEach((c, j) => (c !== null && typeof c === 'object' ? cell(c, `${tag} (${i + 1}, ${j + 1})`) : text(c, `${tag} (${i + 1}, ${j + 1})`)));
  });
  const deterministic = (seed) => ok(JSON.stringify(W.scenario(seed)) === JSON.stringify(W.scenario(seed)), `seed ${seed}: deterministik`);
  function done(note) {
    console.log(fails ? `${topic}: ${fails} FAILURES (${passes} ok)` : `${topic}: ALL OK (${passes} checks)${note ? ' · ' + note : ''}`);
    process.exit(fails ? 1 : 0);
  }
  ok(W && typeof W.mount === 'function' && typeof W.scenario === 'function' && W.steps.length >= 5, `walk ${topic} kayıtlı`);
  ok(W && W.scenario(0).seed === 0 && W.scenario(0).def === true && W.scenario(7).seed === 7 && !W.scenario(7).def, 'scenario seed/def alanları');
  return { OR, W, X: (W && W._) || {}, ok, near, text, strip, mcq, specs, table, deterministic, done };
};
