// Usage: node tests/walk-golden-section.test.js [seedCount]
// js/walks/golden-section.js (4.5 adım adım anlatım) için:
//   1) seed 0: Example 4.17 tablosu birebir + adım 8 (min x² − 3x + 4) değerleri
//   2) adım 1 uncertaintyInterval, adım 2 bimodalDemo, adım 4 goldenGap özdeşliği, adım 8 labRun
//   3) rastgele seed'ler (varsayılan 400): bağımsız GSS doğrulama, üreteç güvenceleri, determinizm,
//      MCQ geçerliliği, NaN/undefined ve sayı/sayı kesri yok
const load = require('./load');
const OR = load([
  'js/core/ns.js',
  'js/core/rng.js',
  'js/core/frac.js',
  'js/core/walkkit.js',
  'js/drills/nlp-search.js',
  'js/walks/golden-section.js',
]);
const W = OR.walks['4.5'];
const X = W && W._;

let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; if (fails < 40) console.log('✗', m); } };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: got ${a}, want ${b} (±${tol})`);
const strip = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
const FRAC_RE = /(?<![\w./])-?\d+\/\d+(?![\w./])/;

ok(W && typeof W.mount === 'function' && typeof W.scenario === 'function' && W.steps.length === 9, 'walk 4.5 kayıtlı, 9 adım');

// Bağımsız 4-ondalık GSS hesaplayıcı (çözücünün çıktısını kendisiyle değil bağımsız hesapla doğrular)
function indepGss(f, a, b, sense, k, round) {
  const R = 0.618;
  const rd = round ? (v) => Math.round(v * 1e4) / 1e4 + 0 : (v) => v;
  const out = [];
  let L = rd(b - a);
  let xL = rd(b - R * L), xR = rd(a + R * L);
  let reuse = null;
  for (let i = 1; i <= k; i++) {
    const fL = rd(f(xL)), fR = rd(f(xR));
    const goRight = sense === 'max' ? fL < fR : fL > fR;
    const na = goRight ? xL : a;
    const nb = goRight ? b : xR;
    const nL = rd(nb - na);
    out.push({ i, a, b, L, xL, xR, fL, fR, reuse, goRight, na, nb, nL });
    const oL = xL, oR = xR;
    a = na; b = nb; L = nL;
    if (goRight) { xL = oR; xR = rd(a + R * L); reuse = 'L'; }
    else { xR = oL; xL = rd(b - R * L); reuse = 'R'; }
  }
  return out;
}

// ---------------------------------------------------------------- 1) seed 0: Example 4.17 tablosu birebir
{
  const sc = W.scenario(0);
  ok(sc.def && sc.seed === 0, 'seed 0 = ders notu');
  const M = sc.main;
  ok(M.fn.sense === 'max' && M.a === -1 && M.b === 0.75 && M.eps === 0.25 && M.k === 5, 'Ex 4.17 parametreleri');
  near(M.kr, Math.log(0.25 / 1.75) / Math.log(0.618), 1e-12, 'Ex 4.17 kr ≈ 4.04');
  ok(M.its.length === 5, 'Ex 4.17 5 iterasyon');

  const EXP_417 = [
    { i: 1, xL: -0.3315, xR: 0.0815, fL: -1.1099, fR: -1.0066, na: -0.3315, nb: 0.75, nL: 1.0815, reuse: null, goRight: true },
    { i: 2, xL: 0.0815, xR: 0.3369, fL: -1.0066, fR: -1.1135, na: -0.3315, nb: 0.3369, nL: 0.6684, reuse: 'L', goRight: false },
    { i: 3, xL: -0.0762, xR: 0.0815, fL: -1.0058, fR: -1.0066, na: -0.3315, nb: 0.0815, nL: 0.413, reuse: 'R', goRight: false },
    { i: 4, xL: -0.1737, xR: -0.0762, fL: -1.0302, fR: -1.0058, na: -0.1737, nb: 0.0815, nL: 0.2552, reuse: 'R', goRight: true },
    { i: 5, xL: -0.0762, xR: -0.016, fL: -1.0058, fR: -1.0003, na: -0.0762, nb: 0.0815, nL: 0.1577, reuse: 'L', goRight: true },
  ];
  EXP_417.forEach((e, idx) => {
    const it = M.its[idx];
    ok(it.i === e.i && it.reuse === e.reuse && it.goRight === e.goRight, `Ex 4.17 satır ${e.i} yön/reuse`);
    near(it.xL, e.xL, 1e-9, `Ex 4.17 satır ${e.i} xL`);
    near(it.xR, e.xR, 1e-9, `Ex 4.17 satır ${e.i} xR`);
    near(it.fL, e.fL, 1e-9, `Ex 4.17 satır ${e.i} fL`);
    near(it.fR, e.fR, 1e-9, `Ex 4.17 satır ${e.i} fR`);
    near(it.na, e.na, 1e-9, `Ex 4.17 satır ${e.i} na`);
    near(it.nb, e.nb, 1e-9, `Ex 4.17 satır ${e.i} nb`);
    near(it.nL, e.nL, 1e-9, `Ex 4.17 satır ${e.i} nL`);
  });

  // Seed 0 Adım 8: min x² − 3x + 4, 0 ≤ x ≤ 4, ε = 1.6
  const T = sc.turn;
  ok(T.fn.sense === 'min' && T.a === 0 && T.b === 4 && T.eps === 1.6 && T.k === 2 && T.notInNotes, 'Adım 8 seed 0 parametreleri');
  const EXP_S8 = [
    { i: 1, xL: 1.528, xR: 2.472, fL: 1.7508, fR: 2.6948, na: 0, nb: 2.472, nL: 2.472, reuse: null, goRight: false },
    { i: 2, xL: 0.9443, xR: 1.528, fL: 2.0588, fR: 1.7508, na: 0.9443, nb: 2.472, nL: 1.5277, reuse: 'R', goRight: true },
  ];
  EXP_S8.forEach((e, idx) => {
    const it = T.its[idx];
    ok(it.i === e.i && it.reuse === e.reuse && it.goRight === e.goRight, `Adım 8 satır ${e.i} yön/reuse`);
    near(it.xL, e.xL, 1e-9, `Adım 8 satır ${e.i} xL`);
    near(it.xR, e.xR, 1e-9, `Adım 8 satır ${e.i} xR`);
    near(it.fL, e.fL, 1e-9, `Adım 8 satır ${e.i} fL`);
    near(it.fR, e.fR, 1e-9, `Adım 8 satır ${e.i} fR`);
    near(it.na, e.na, 1e-9, `Adım 8 satır ${e.i} na`);
    near(it.nb, e.nb, 1e-9, `Adım 8 satır ${e.i} nb`);
    near(it.nL, e.nL, 1e-9, `Adım 8 satır ${e.i} nL`);
  });
  ok(T.its[1].nL < T.eps, 'Adım 8 son uzunluk < 1.6');
  ok(sc.caseQ.length === 2 && sc.quiz.length === 5, 'seed 0 MCQ sayıları (2 + 5)');
  const pos = sc.caseQ.concat(sc.quiz).map((q) => q.ans);
  ok(new Set(pos).size > 1, `seed 0 doğru şık konumları çeşitli (${pos.join(',')})`);
}

// ---------------------------------------------------------------- 2) Adım 1: uncertaintyInterval
{
  const u0 = X.uncertaintyInterval([], 0, 10, 'max');
  ok(u0.lo === 0 && u0.hi === 10 && u0.L === 10 && u0.best === null, 'adım 1: 0 ölçüm → [0, 10]');

  const u1 = X.uncertaintyInterval([{ x: 4, y: 5 }], 0, 10, 'max');
  ok(u1.lo === 0 && u1.hi === 10 && u1.L === 10, 'adım 1: 1 ölçüm aralığı daraltamaz');

  const u2R = X.uncertaintyInterval([{ x: 3, y: 4 }, { x: 7, y: 8 }], 0, 10, 'max');
  ok(u2R.lo === 3 && u2R.hi === 10 && u2R.L === 7, 'adım 1: f(3)<f(7) → [3, 10]');

  const u2L = X.uncertaintyInterval([{ x: 7, y: 4 }, { x: 3, y: 8 }], 0, 10, 'max');
  ok(u2L.lo === 0 && u2L.hi === 7 && u2L.L === 7, 'adım 1: sırasız giriş f(3)>f(7) → [0, 7]');

  const u3 = X.uncertaintyInterval([{ x: 2, y: 3 }, { x: 8, y: 4 }, { x: 5, y: 9 }], 0, 10, 'max');
  ok(u3.lo === 2 && u3.hi === 8 && u3.L === 6 && u3.best.x === 5, 'adım 1: iç tepe → [sol komşu, sağ komşu]');

  const uTie = X.uncertaintyInterval([{ x: 2, y: 3 }, { x: 4, y: 7 }, { x: 6, y: 7 }, { x: 9, y: 1 }], 0, 10, 'max');
  ok(uTie.lo === 4 && uTie.hi === 6 && uTie.L === 2, 'adım 1: eşit en iyi → [4, 6]');

  const uMin = X.uncertaintyInterval([{ x: 2, y: 9 }, { x: 5, y: 1 }, { x: 8, y: 6 }], 0, 10, 'min');
  ok(uMin.lo === 2 && uMin.hi === 8 && uMin.best.x === 5, 'adım 1: min desteği');
}

// ---------------------------------------------------------------- 3) Adım 2: bimodalDemo
{
  const bi = X.bimodalDemo();
  ok(bi.its.length === 5, 'bimodalDemo 5 iterasyon');
  ok(bi.f(bi.globalPeak) > bi.f(bi.localPeak), 'bimodalDemo gerçek tepe yerel tepeden yüksek');
  ok(bi.globalPeak > bi.its[0].nb, 'bimodalDemo 1. adımda gerçek tepeyi atar');
  const last = bi.its[bi.its.length - 1];
  ok(bi.localPeak >= last.na && bi.localPeak <= last.nb, 'bimodalDemo yanlış yerel tepeye yakınsar');
  ok(!(bi.globalPeak >= last.na && bi.globalPeak <= last.nb), 'bimodalDemo son aralık gerçek tepeyi içermez');
}

// ---------------------------------------------------------------- 4) Adım 4: 0.618 özdeşliği
{
  const phi = (Math.sqrt(5) - 1) / 2;
  const gExact = X.goldenGap(phi);
  near(gExact.gap, 0, 1e-12, 'goldenGap tam φ: boşluk = 0');
  near(gExact.r2PlusR, 1, 1e-12, 'goldenGap tam φ: r² + r = 1');

  const g618 = X.goldenGap(0.618);
  ok(g618.gap < 0.0002 && Math.abs(g618.r2PlusR - 1) < 0.0002, 'goldenGap r = 0.618: boşluk ≈ 0');

  const gBad1 = X.goldenGap(0.55);
  const gBad2 = X.goldenGap(0.75);
  ok(gBad1.gap > 0.1 && gBad2.gap > 0.3, 'goldenGap başka r değerlerinde belirgin boşluk');
}

// ---------------------------------------------------------------- 5) Adım 8: labRun
{
  ok(!!X.labRun(0, 2, 1, 0.2).err, 'labRun a >= b hatası');
  ok(!!X.labRun(0, 0, 2, 0).err, 'labRun eps <= 0 hatası');
  ok(!!X.labRun(0, 0, 2, 2.5).err, 'labRun eps >= L0 hatası');
  ok(!!X.labRun(0, NaN, 2, 0.2).err, 'labRun NaN hatası');
  const ex = X.labRun(0, -1, 0.75, 0.25);
  ok(!ex.err && ex.k === 5 && !ex.capped && Math.abs(ex.its[4].nL - 0.1577) < 1e-9, 'labRun Ex 4.17');
  const cap = X.labRun(0, -100, 100, 0.01);
  ok(!cap.err && cap.capped && cap.k > 20 && cap.its.length === 20, 'labRun k > 20 üst sınırı');
  ok(!!X.labRun(0, -1, 0.75, 0.002).err, 'labRun ε < 0.01: 4 ondalıkla anlamsız');
  ok(!!X.labRun(0, 0, 0.00001, 0.5).err, 'labRun çok kısa aralık hatası');
  const exp = X.LAB_FUNCS.findIndex((f) => f.id === 'expmin'), sin = X.LAB_FUNCS.findIndex((f) => f.id === 'sinmax');
  ok(!!X.labRun(exp, 0, 1000, 10).err && !!X.labRun(exp, 0, 20, 1).err, 'labRun taşan f değerleri hatası');
  ok(X.labRun(sin, 0, 3.14, 0.3).unimodal && !X.labRun(sin, 0, 12, 0.3).unimodal, 'labRun unimodal uyarısı');
  X.LAB_FUNCS.forEach((f, i) => [f.eps, 0.05, 0.01].forEach((e) => {
    const r = X.labRun(i, f.a, f.b, e);
    ok(!r.err && r.unimodal && r.its.every((t) => t.xL < t.xR), `labRun ${f.id} ε=${e}: noktalar sıralı`);
  }));

  // Eşitlik: notlardaki Case 2 → [a, x2] (kapalı)
  const tie = X.labRun(X.LAB_FUNCS.findIndex((f) => f.id === 'qmin'), -2, 5, 0.5).its[0];
  ok(tie.fL === tie.fR && X.ivTxt(tie) === '[−2, 2.326]', `eşitlikte kapalı parantez (${X.ivTxt(tie)})`);
}

// ---------------------------------------------------------------- 5b) Adım 1 gizli fonksiyonları: kesin unimodal
{
  const r = require('./load')(['js/core/ns.js', 'js/core/rng.js']).rng(20261227);
  X.HIDDEN.forEach((h, j) => {
    const y = Array.from({ length: 101 }, (_, i) => h.f(i / 10));
    ok(y.every((v) => v > 0 && v < 9.2), `gizli ${j}: grafik aralığında`);
    ok(y.every((v, i) => !i || (i / 10 <= h.c + 1e-9 ? v > y[i - 1] : v < y[i - 1])), `gizli ${j}: kesin artan / kesin azalan`);
    const bad = (xs) => {
      const u = X.uncertaintyInterval(xs.map((x) => ({ x, y: h.f(x) })), 0, 10, 'max');
      return h.c < u.lo - 1e-9 || h.c > u.hi + 1e-9;
    };
    let miss = 0;
    for (let a = 0; a <= 100; a++) for (let b = a + 1; b <= 100; b++) if (bad([a / 10, b / 10])) miss++;
    for (let t = 0; t < 2000; t++) {
      const xs = new Set();
      while (xs.size < 6) xs.add(r.int(0, 100) / 10);
      if (bad([...xs])) miss++;
    }
    ok(miss === 0, `gizli ${j}: aralık tepeyi hep içerir (${miss} kaçırma)`);
    const g = indepGss(h.f, 0, 10, 'max', 5, true);
    ok(h.c >= g[4].na && h.c <= g[4].nb && g[4].nL < 0.905, `gizli ${j}: GSS aralığı tepeyi içerir, ≈ 0.90`);
  });
}

// ---------------------------------------------------------------- 5c) Etiket yerleşimi
for (let a = 0; a <= 340; a += 4) for (let b = a; b <= 340; b += 4) {
  const [p, q] = X.placePair(a, 60, b, 96, 2, 338);
  if (!(q - p >= 78 && p - 30 >= 2 - 1e-9 && q + 48 <= 338 + 1e-9)) ok(false, `placePair(${a}, ${b}) → ${p}, ${q}`);
}

// Sayı soruları: tuzaklar yakın yuvarlama hatasında tetiklenmez, mesajlar cevabı söylemez
function checkSpecs(specs, tag) {
  specs.forEach((sp, i) => {
    const t = `${tag} soru ${i + 1}`;
    const all = [sp.label, sp.sol, sp.ok, sp.hint || ''].concat(sp.traps.map((x) => x[1])).map(strip).join(' ');
    ok(!/NaN|undefined|Infinity|null/.test(all), `${t}: metin temiz`);
    if (!Number.isInteger(sp.ans) || sp.tol > 1e-3) {
      [0.0016, 0.003, 0.0049].forEach((d) => [-d, d].forEach((e) =>
        ok(!sp.traps.some((x) => x[0](sp.ans + e)), `${t}: yuvarlama hatasında tuzak yok (${sp.ans + e})`)));
    }
    const show = sp.show.replace('.', '\\.');
    const leak = new RegExp(`(^|[^\\d.−])${show}(?![\\d]|\\.\\d)`);
    if (sp.show.length > 3) sp.traps.map((x) => x[1]).concat(sp.hint || '').forEach((m) => ok(!leak.test(strip(m)), `${t}: mesaj cevabı söylemiyor: ${strip(m)} [${sp.show}]`));
  });
}

// ---------------------------------------------------------------- 6) Rastgele seed'ler
function checkMcq(q, tag) {
  ok(q && Array.isArray(q.opts) && q.opts.length === 4, `${tag}: 4 şık`);
  ok(Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length, `${tag}: ans aralıkta`);
  ok(new Set(q.opts.map(strip)).size === q.opts.length, `${tag}: şıklar farklı`);
  const txt = [q.q, q.ex].concat(q.opts, Object.values(q.why || {})).map(strip).join(' ');
  ok(!/NaN|undefined|Infinity/.test(txt), `${tag}: NaN/undefined yok`);
  ok(!FRAC_RE.test(txt), `${tag}: sayı/sayı kesri yok (${(txt.match(FRAC_RE) || []).join(',')})`);
  Object.keys(q.why || {}).forEach((k) => ok(+k !== q.ans, `${tag}: doğru şıkka 'why' bağlanmamış`));
}

function checkProblem(P, tag) {
  const L0 = Math.round((P.b - P.a) * 1e4) / 1e4;
  const kr = Math.log(P.eps / L0) / Math.log(0.618);
  ok(Math.ceil(kr) === P.k, `${tag}: k = ceil(kr)`);
  ok(kr - Math.floor(kr) > 0.12 && kr - Math.floor(kr) < 0.88, `${tag}: k sınırda değil`);
  ok(P.fn.opt > P.a + 0.1 && P.fn.opt < P.b - 0.1, `${tag}: opt aralık içinde`);
  ok(!/NaN|undefined|Infinity/.test(P.fn.txt) && !FRAC_RE.test(strip(P.fn.txt)), `${tag}: fn.txt temiz`);

  // Bağımsız yeniden hesapla
  const indN = indepGss(P.fn.f, P.a, P.b, P.fn.sense, P.k, true);
  const indE = indepGss(P.fn.f, P.a, P.b, P.fn.sense, P.k, false);
  ok(P.its.length === P.k, `${tag}: iterasyon sayısı`);
  for (let i = 0; i < P.k; i++) {
    const it = P.its[i], g = indN[i];
    near(it.xL, g.xL, 1e-9, `${tag} it${i + 1} xL`);
    near(it.xR, g.xR, 1e-9, `${tag} it${i + 1} xR`);
    near(it.fL, g.fL, 1e-9, `${tag} it${i + 1} fL`);
    near(it.fR, g.fR, 1e-9, `${tag} it${i + 1} fR`);
    ok(it.goRight === g.goRight && it.goRight === indE[i].goRight, `${tag} it${i + 1} notes==exact yön`);
    ok(Math.abs(it.fL - it.fR) >= 0.004, `${tag} it${i + 1} |fL-fR| >= 0.004`);
  }
  const last = P.its[P.k - 1];
  ok(P.fn.opt >= last.na - 1e-9 && P.fn.opt <= last.nb + 1e-9, `${tag}: opt son aralıkta`);
  ok(last.nL < P.eps, `${tag}: son L < eps`);
}

// Seed 0 MCQ kontrolü
{
  const sc0 = W.scenario(0);
  sc0.caseQ.forEach((q, i) => checkMcq(q, `seed 0 caseQ${i}`));
  sc0.quiz.forEach((q, i) => checkMcq(q, `seed 0 quiz${i}`));
  checkSpecs(X.pointSpecs(sc0.main), 'seed 0 adım 5');
  checkSpecs(X.turnSpecs(sc0.turn), 'seed 0 adım 8');
}

const N = +(process.argv[2] || 400);
let turnMax = 0, turnMin = 0;
for (let seed = 1; seed <= N; seed++) {
  const s = seed * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  ok(!sc.def && sc.seed === s, `${tag}: rastgele`);
  checkProblem(sc.main, `${tag} main`);
  checkProblem(sc.turn, `${tag} turn`);
  ok(sc.turn.k === 2, `${tag}: turn k=2`);
  if (sc.turn.fn.sense === 'max') turnMax++; else turnMin++;

  sc.caseQ.forEach((q, i) => checkMcq(q, `${tag} caseQ${i}`));
  sc.quiz.forEach((q, i) => checkMcq(q, `${tag} quiz${i}`));

  checkSpecs(X.pointSpecs(sc.main), `${tag} adım 5`);
  checkSpecs([X.kSpec(sc.main, 'k =')], `${tag} adım 6`);
  checkSpecs(X.turnSpecs(sc.turn), `${tag} adım 8`);

  if (seed <= 25) {
    const sc2 = W.scenario(s);
    ok(JSON.stringify(sc) === JSON.stringify(sc2), `${tag}: deterministik`);
  }
}
ok(turnMax > 0 && turnMin > 0, `turn max/min karışık (max=${turnMax}, min=${turnMin})`);

console.log(`walk-golden-section: ${N} seed kontrol edildi (turn max=${turnMax}, min=${turnMin})`);
console.log(fails ? `${fails} FAILURES (${passes} ok)` : `ALL OK (${passes} checks)`);
process.exit(fails ? 1 : 0);
