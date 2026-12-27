/* Adım adım interaktif anlatım — 4.5 Golden Section Search (ders notu s. 69–71, Winston 11.5).
   OR.registerWalk({ topic: '4.5', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 4.17: max −x² − 1, −1 ≤ x ≤ 0.75, ε = 0.25) ve adım 8 için min x² − 3x + 4;
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   GSS çözücüsü yeniden yazılmaz: OR.drills['golden-section'].gss çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-golden-section.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;

  // ------------------------------------------------------------------ sabitler & sayı biçimlendirme
  const R = 0.618;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const mi = (s) => String(s).replace(/-/g, '−');
  const dec = (x, p = 4) => mi(Number((Number(x) + 0).toFixed(p)).toString());
  const f4 = (x) => mi((Number(x) + 0).toFixed(4));
  const f2 = (x) => mi((Number(x) + 0).toFixed(2));
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

  const runGss = (f, a, b, sense, k, mode) => OR.drills['golden-section'].gss(f, a, b, sense, k, mode || 'notes');

  // yalnız yeni uç açık; eşitlikte (Case 2) notlardaki gibi [a, x2]
  const ivTxt = (it) => (it.goRight ? `(${dec(it.na)}, ${dec(it.nb)}]` : `[${dec(it.na)}, ${dec(it.nb)}${it.fL === it.fR ? ']' : ')'}`);

  function itersNeeded(L0, eps) {
    const kr = Math.log(eps / L0) / Math.log(R);
    return { kr, k: Math.ceil(kr) };
  }

  // ------------------------------------------------------------------ adım 1, 2, 4 saf yardımcıları
  /* Ölçülmüş (x, y) noktalarından unimodal belirsizlik aralığını bulur:
     en iyi noktanın sol ve sağ komşuları arası (komşu yoksa aralık ucu).
     Eşit en iyi değer varsa (unimodal için) aralık o iki nokta arasındadır. */
  function uncertaintyInterval(pts, a, b, sense) {
    sense = sense || 'max';
    if (!pts || !pts.length) return { lo: r4(a), hi: r4(b), L: r4(b - a), best: null };
    const sorted = pts.slice().sort((p, q) => p.x - q.x);
    let bestY = sorted[0].y;
    for (let i = 1; i < sorted.length; i++) {
      if (sense === 'max' ? sorted[i].y > bestY : sorted[i].y < bestY) bestY = sorted[i].y;
    }
    const ties = [];
    for (let i = 0; i < sorted.length; i++) {
      if (Math.abs(sorted[i].y - bestY) <= 1e-12) ties.push(i);
    }
    let lo, hi;
    if (ties.length === 1) {
      const bi = ties[0];
      lo = bi > 0 ? sorted[bi - 1].x : a;
      hi = bi < sorted.length - 1 ? sorted[bi + 1].x : b;
    } else {
      lo = sorted[ties[0]].x;
      hi = sorted[ties[ties.length - 1]].x;
    }
    return { lo: r4(lo), hi: r4(hi), L: r4(hi - lo), best: sorted[ties[0]] };
  }

  /* Adım 4: [0, 1] aralığında x1 = 1 − r, x2 = r. Sol atılınca yeni aralık [1 − r, 1],
     yeni LH noktası 1 − r² olmalı; eski x2 = r. İkisi arasındaki boşluk yalnız r² + r = 1 iken kapanır. */
  function goldenGap(r) {
    const x1 = 1 - r;
    const x2 = r;
    const newLH = 1 - r * r;
    const gap = Math.abs(newLH - x2);
    const r2PlusR = r * r + r;
    return { r, x1, x2, newLH, gap, r2PlusR };
  }

  /* Adım 2: İki tepeli fonksiyonda GSS'nin yanlış tepeye yakınsaması (çözücüyle gerçekten üretilir). */
  function bimodalDemo() {
    const f = (x) => 2.6 * Math.exp(-1.8 * (x - 1.5) * (x - 1.5)) + 4.2 * Math.exp(-3.5 * (x - 4.3) * (x - 4.3));
    const its = runGss(f, 0, 5, 'max', 5, 'notes');
    return { f, a: 0, b: 5, globalPeak: 4.3, localPeak: 1.5, its };
  }

  /* Adım 1 gizli fonksiyonları: [0, 10]'da pozitif, tepeye kadar kesin artan, sonra kesin azalan.
     Düz bölge olmamalı: eşit iki ölçümün arası ancak kesin unimodal f'de tepeyi içerir. */
  const HIDDEN = [
    { c: 6.7, f: (x) => 8.2 / (1 + 0.28 * (x - 6.7) * (x - 6.7)), desc: 'çan biçimli tepe' },
    { c: 2.8, f: (x) => 8.4 - 1.1 * Math.abs(x - 2.8), desc: 'sivri tepe' },
    { c: 7.9, f: (x) => 8.0 - 0.12 * (x - 7.9) * (x - 7.9), desc: 'parabolik tepe' },
    { c: 3.6, f: (x) => 8.5 * Math.exp(-0.12 * (x - 3.6) * (x - 3.6)), desc: 'sola yakın çan' },
    { c: 8.4, f: (x) => 7.8 / (1 + 0.35 * (x - 8.4) * (x - 8.4)), desc: 'sağa yaslı tepe' },
    { c: 1.9, f: (x) => 8.1 - 0.95 * Math.abs(x - 1.9), desc: 'sola yaslı sivri tepe' },
  ];

  // Örnekleyerek unimodallık kontrolü (laboratuvarda kullanıcı aralığı değiştirebilir)
  function looksUnimodal(f, a, b, sense) {
    const s = sense === 'max' ? 1 : -1;
    let prev = s * f(a), falling = false;
    for (let i = 1; i <= 400; i++) {
      const y = s * f(a + ((b - a) * i) / 400);
      if (y < prev - 1e-9) falling = true;
      else if (y > prev + 1e-9 && falling) return false;
      prev = y;
    }
    return true;
  }

  // Adım 8 serbest laboratuvar hazır fonksiyonları
  const LAB_FUNCS = [
    { id: 'ex417', label: 'max  −x² − 1  (Örnek 4.17)', txt: '−x<sup>2</sup> − 1', sense: 'max', f: (x) => -x * x - 1, a: -1, b: 0.75, eps: 0.25 },
    { id: 's8min', label: 'min  x² − 3x + 4  (Adım 8)', txt: 'x<sup>2</sup> − 3x + 4', sense: 'min', f: (x) => x * x - 3 * x + 4, a: 0, b: 4, eps: 1.6 },
    { id: 'absmax', label: 'max  5 − |x − 2|  (türevlenemez)', txt: '5 − |x − 2|', sense: 'max', f: (x) => 5 - Math.abs(x - 2), a: -1, b: 6, eps: 0.5 },
    { id: 'qmin', label: 'min  (x − 1.5)² + 2', txt: '(x − 1.5)<sup>2</sup> + 2', sense: 'min', f: (x) => (x - 1.5) * (x - 1.5) + 2, a: -2, b: 5, eps: 0.5 },
    { id: 'poly4', label: 'max  −x⁴ + 4x', txt: '−x<sup>4</sup> + 4x', sense: 'max', f: (x) => -Math.pow(x, 4) + 4 * x, a: 0, b: 2, eps: 0.2 },
    { id: 'expmin', label: 'min  eˣ − 3x', txt: 'e<sup>x</sup> − 3x', sense: 'min', f: (x) => Math.exp(x) - 3 * x, a: 0, b: 3, eps: 0.3 },
    { id: 'sinmax', label: 'max  4·sin(x)  ([0, 3.14] unimodal)', txt: '4·sin(x)', sense: 'max', f: (x) => 4 * Math.sin(x), a: 0, b: 3.14, eps: 0.3 },
  ];

  function labRun(fnIdx, a, b, eps) {
    const fn = LAB_FUNCS[fnIdx] || LAB_FUNCS[0];
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(eps)) {
      return { err: 'a, b ve ε için geçerli ondalık sayılar gir.' };
    }
    if (!(a < b)) return { err: 'Sol uç a, sağ uç b\'den küçük olmalı (a < b).' };
    if (!(eps > 0)) return { err: 'Hedef uzunluk ε sıfırdan büyük olmalı (ε > 0).' };
    if (eps < 0.01) return { err: 'ε en az 0.01 olsun: noktalar 4 ondalığa yuvarlandığı için daha küçük bir hedef anlamlı sonuç vermez.' };
    if (eps >= b - a) return { err: `b − a zaten ε = ${dec(eps)} değerini aşmıyor; iterasyon gerekmiyor.` };
    for (let i = 0; i <= 100; i++) {
      const y = fn.f(a + ((b - a) * i) / 100);
      if (!Number.isFinite(y) || Math.abs(y) > 1e6) return { err: 'f(x) bu aralıkta çok büyüyor; daha dar bir [a, b] seç.' };
    }
    const L0 = r4(b - a);
    const { kr, k } = itersNeeded(L0, eps);
    const kMax = 20;
    const capped = k > kMax;
    const kShown = Math.min(k, kMax);
    const its = runGss(fn.f, a, b, fn.sense, kShown, 'notes');
    return { fn, a, b, eps, L0, kr, k, kShown, capped, its, unimodal: looksUnimodal(fn.f, a, b, fn.sense) };
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function fmtQuad(a2, b1, c0) {
    const parts = [];
    if (a2 !== 0) {
      const s = a2 < 0 ? '−' : '';
      const mag = Math.abs(a2) === 1 ? '' : dec(Math.abs(a2), 2);
      parts.push(`${s}${mag}x<sup>2</sup>`);
    }
    if (b1 !== 0) {
      const mag = Math.abs(b1) === 1 ? '' : dec(Math.abs(b1), 2);
      if (!parts.length) parts.push(`${b1 < 0 ? '−' : ''}${mag}x`);
      else parts.push(`${b1 < 0 ? ' − ' : ' + '}${mag}x`);
    }
    if (c0 !== 0 || !parts.length) {
      const mag = dec(Math.abs(c0), 2);
      if (!parts.length) parts.push(`${c0 < 0 ? '−' : ''}${mag}`);
      else parts.push(`${c0 < 0 ? ' − ' : ' + '}${mag}`);
    }
    return parts.join('');
  }

  function makeFn(rng, sensePref) {
    const kinds = sensePref === 'max' ? ['qmax', 'qmax', 'amax']
      : sensePref === 'min' ? ['qmin', 'qmin', 'amin']
        : ['qmax', 'qmin', 'amax', 'amin'];
    const kind = rng.pick(kinds);
    if (kind === 'qmax' || kind === 'qmin') {
      const s = kind === 'qmax' ? -1 : 1;
      const al = rng.pick([1, 1, 2]);
      const beta = rng.int(-6, 6);
      const gam = rng.int(-5, 5);
      const opt = -beta / (2 * s * al);
      return {
        kind,
        sense: s < 0 ? 'max' : 'min',
        f: (x) => s * al * x * x + beta * x + gam,
        df: (x) => 2 * s * al * x + beta,
        txt: fmtQuad(s * al, beta, gam),
        opt,
        nondiff: false,
      };
    }
    const s = kind === 'amax' ? -1 : 1;
    const c = rng.int(-15, 25) / 10;
    const d = kind === 'amax' ? rng.int(1, 5) : rng.int(0, 4);
    const absT = c === 0 ? '|x|' : `|x ${c < 0 ? '+' : '−'} ${dec(Math.abs(c), 2)}|`;
    const txt = s < 0 ? (d ? `${d} − ${absT}` : `−${absT}`) : (d ? `${d} + ${absT}` : absT);
    return {
      kind,
      sense: s < 0 ? 'max' : 'min',
      f: (x) => d + s * Math.abs(x - c),
      df: () => 1,
      txt,
      opt: c,
      nondiff: true,
    };
  }

  function genProblem(rng, k, sensePref) {
    const EPS = [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.8, 1, 1.2, 1.5, 1.6, 1.8, 2];
    const LENS = [1.5, 2, 2.5, 3, 3.5, 4, 5];
    for (let t = 0; t < 4000; t++) {
      const fn = makeFn(rng, sensePref);
      const a = rng.int(-6, 2) / (rng.chance(0.3) ? 2 : 1);
      const b = r4(a + rng.pick(LENS));
      if (!(fn.opt > a + 0.1 && fn.opt < b - 0.1)) continue;
      const L0 = r4(b - a);
      const okE = EPS.filter((e) => {
        if (e >= L0) return false;
        const kr = Math.log(e / L0) / Math.log(R);
        return Math.ceil(kr) === k && kr - Math.floor(kr) > 0.12 && kr - Math.floor(kr) < 0.88;
      });
      if (!okE.length) continue;
      const eps = rng.pick(okE);
      const its = runGss(fn.f, a, b, fn.sense, k, 'notes');
      const ex = runGss(fn.f, a, b, fn.sense, k, 'exact');
      const fr = runGss(fn.f, a, b, fn.sense, k, 'fresh');
      let good = true;
      for (let i = 0; i < k; i++) {
        if (its[i].goRight !== ex[i].goRight || its[i].goRight !== fr[i].goRight) good = false;
        if (Math.abs(its[i].fL - its[i].fR) < 0.004) good = false;
        if (Math.abs(its[i].xL - fr[i].xL) > 0.0012 || Math.abs(its[i].xR - fr[i].xR) > 0.0012) good = false;
        if (Math.abs(its[i].fL) > 60 || Math.abs(its[i].fR) > 60) good = false;
      }
      if (!good) continue;
      const last = its[k - 1];
      if (!(fn.opt >= last.na - 1e-9 && fn.opt <= last.nb + 1e-9)) continue;
      if (!(last.nL < eps)) continue;
      const { kr } = itersNeeded(L0, eps);
      return { fn, a, b, L0, eps, k, kr, its, notes: false };
    }
    throw new Error('GSS scenario generation failed');
  }

  function notesExample() {
    const fn = { kind: 'qmax', sense: 'max', f: (x) => -x * x - 1, df: (x) => -2 * x, txt: '−x<sup>2</sup> − 1', opt: 0, nondiff: false };
    const a = -1, b = 0.75, L0 = 1.75, eps = 0.25, k = 5;
    const its = runGss(fn.f, a, b, 'max', k, 'notes');
    const { kr } = itersNeeded(L0, eps);
    return { fn, a, b, L0, eps, k, kr, its, notes: true };
  }

  function turnSeed0() {
    const fn = { kind: 'qmin', sense: 'min', f: (x) => x * x - 3 * x + 4, df: (x) => 2 * x - 3, txt: 'x<sup>2</sup> − 3x + 4', opt: 1.5, nondiff: false };
    const a = 0, b = 4, L0 = 4, eps = 1.6, k = 2;
    const its = runGss(fn.f, a, b, 'min', k, 'notes');
    const { kr } = itersNeeded(L0, eps);
    return { fn, a, b, L0, eps, k, kr, its, notes: false, notInNotes: true };
  }

  function mcq(r, q, opts, ans, ex, why, extra) {
    const idx = r ? r.shuffle(opts.map((_, i) => i)) : opts.map((_, i) => i);
    const w = {};
    idx.forEach((o, i) => { if (why && why[o]) w[i] = why[o]; });
    return Object.assign({ q, opts: idx.map((i) => opts[i]), ans: idx.indexOf(ans), ex, why: w }, extra || {});
  }

  function genCaseMcqs(r, rs, def) {
    // Soru 1 (max)
    const a1 = def ? 0 : r.pick([-2, -1, 0, 1, 2]);
    const L1 = def ? 10 : r.pick([4, 5, 8, 10]);
    const b1 = a1 + L1;
    const x1L = r4(b1 - R * L1), x1R = r4(a1 + R * L1);
    const rightWins1 = def ? true : r.chance(0.5);
    const v1Lo = def ? 4.2 : r2(r.int(10, 40) / 10);
    const v1Hi = def ? 7.8 : r2(v1Lo + r.int(12, 35) / 10);
    const f1L = rightWins1 ? v1Lo : v1Hi;
    const f1R = rightWins1 ? v1Hi : v1Lo;
    const q1 = rightWins1
      ? mcq(rs,
        `Unimodal <b>max f(x)</b>, [${dec(a1)}, ${dec(b1)}] üzerinde x<sub>1</sub> = ${dec(x1L)}, x<sub>2</sub> = ${dec(x1R)} için f(x<sub>1</sub>) = ${f2(f1L)} &lt; f(x<sub>2</sub>) = ${f2(f1R)}. Yeni <i>interval of uncertainty</i> hangisidir?`,
        [`(${dec(x1L)}, ${dec(b1)}]`, `[${dec(x1L)}, ${dec(x1R)}]`, `(${dec(x1R)}, ${dec(b1)}]`, `[${dec(a1)}, ${dec(x1R)})`],
        0,
        `Case 1 (max): f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) ⇒ tepe x<sub>1</sub>'in solunda olamaz. Sol parça atılır, yeni aralık (${dec(x1L)}, ${dec(b1)}].`,
        {
          1: `Sadece x<sub>1</sub> ile x<sub>2</sub> arasını tuttun; tepe x<sub>2</sub>'nin sağında da olabilir.`,
          2: `Fazla kırptın! Tepe x<sub>1</sub> ile x<sub>2</sub> arasında da olabilir; yalnızca x<sub>1</sub>'in solu atılır.`,
          3: `Bu Case 3'tür (f(x<sub>1</sub>) &gt; f(x<sub>2</sub>)). Burada f(x<sub>2</sub>) daha büyük olduğu için sol taraf atılır.`,
        }, { optw: 150 })
      : mcq(rs,
        `Unimodal <b>max f(x)</b>, [${dec(a1)}, ${dec(b1)}] üzerinde x<sub>1</sub> = ${dec(x1L)}, x<sub>2</sub> = ${dec(x1R)} için f(x<sub>1</sub>) = ${f2(f1L)} &gt; f(x<sub>2</sub>) = ${f2(f1R)}. Yeni <i>interval of uncertainty</i> hangisidir?`,
        [`[${dec(a1)}, ${dec(x1R)})`, `[${dec(x1L)}, ${dec(x1R)}]`, `[${dec(a1)}, ${dec(x1L)})`, `(${dec(x1L)}, ${dec(b1)}]`],
        0,
        `Case 3 (max): f(x<sub>1</sub>) &gt; f(x<sub>2</sub>) ⇒ tepe x<sub>2</sub>'nin sağında olamaz. Sağ parça atılır, yeni aralık [${dec(a1)}, ${dec(x1R)}).`,
        {
          1: `Sadece iki noktanın arasını tuttun; tepe x<sub>1</sub>'in solunda da olabilir.`,
          2: `Fazla kırptın! Tepe x<sub>1</sub> ile x<sub>2</sub> arasında da olabilir; yalnızca x<sub>2</sub>'nin sağı atılır.`,
          3: `Bu Case 1'dir (f(x<sub>1</sub>) &lt; f(x<sub>2</sub>)). Burada f(x<sub>1</sub>) daha büyük olduğu için sağ taraf atılır.`,
        }, { optw: 150 });

    // Soru 2 (min — notlarda yok, ayna)
    const a2 = def ? 0 : r.pick([-2, 0, 1, 2]);
    const L2 = def ? 5 : r.pick([4, 5, 6, 8]);
    const b2 = a2 + L2;
    const x2L = r4(b2 - R * L2), x2R = r4(a2 + R * L2);
    const leftWins2 = def ? true : r.chance(0.5);
    const v2Lo = def ? 2.1 : r2(r.int(10, 35) / 10);
    const v2Hi = def ? 4.6 : r2(v2Lo + r.int(15, 35) / 10);
    const f2L = leftWins2 ? v2Lo : v2Hi;
    const f2R = leftWins2 ? v2Hi : v2Lo;
    const q2 = leftWins2
      ? mcq(rs,
        `(Notlarda yok, ayna) Unimodal <b>min f(x)</b>, [${dec(a2)}, ${dec(b2)}] üzerinde x<sub>1</sub> = ${dec(x2L)}, x<sub>2</sub> = ${dec(x2R)} için f(x<sub>1</sub>) = ${f2(f2L)} &lt; f(x<sub>2</sub>) = ${f2(f2R)}. Yeni aralık hangisidir?`,
        [`[${dec(a2)}, ${dec(x2R)})`, `(${dec(x2L)}, ${dec(b2)}]`, `[${dec(x2L)}, ${dec(x2R)}]`, `[${dec(a2)}, ${dec(x2L)})`],
        0,
        `Min probleminde küçük değerli taraf korunur: f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) ⇒ minimum x<sub>2</sub>'nin sağında olamaz ⇒ [${dec(a2)}, ${dec(x2R)}).`,
        {
          1: `Max kuralını uyguladın! Min probleminde yön tersine döner: küçük olan x<sub>1</sub> tarafı korunur, sağ atılır.`,
          2: `Minimum a ile x<sub>1</sub> arasında da olabilir; yalnızca x<sub>2</sub>'nin sağı elenir.`,
          3: `Fazla kırptın: minimum x<sub>1</sub> ile x<sub>2</sub> arasında olabilir.`,
        }, { optw: 150 })
      : mcq(rs,
        `(Notlarda yok, ayna) Unimodal <b>min f(x)</b>, [${dec(a2)}, ${dec(b2)}] üzerinde x<sub>1</sub> = ${dec(x2L)}, x<sub>2</sub> = ${dec(x2R)} için f(x<sub>1</sub>) = ${f2(f2L)} &gt; f(x<sub>2</sub>) = ${f2(f2R)}. Yeni aralık hangisidir?`,
        [`(${dec(x2L)}, ${dec(b2)}]`, `[${dec(a2)}, ${dec(x2R)})`, `[${dec(x2L)}, ${dec(x2R)}]`, `(${dec(x2R)}, ${dec(b2)}]`],
        0,
        `Min probleminde küçük değerli taraf korunur: f(x<sub>1</sub>) &gt; f(x<sub>2</sub>) ⇒ minimum x<sub>1</sub>'in solunda olamaz ⇒ (${dec(x2L)}, ${dec(b2)}].`,
        {
          1: `Max kuralını uyguladın! Min probleminde daha küçük değer x<sub>2</sub>'dedir; sol parça atılır.`,
          2: `Minimum x<sub>2</sub> ile b arasında da olabilir; yalnızca x<sub>1</sub>'in solu elenir.`,
          3: `Fazla kırptın: minimum x<sub>1</sub> ile x<sub>2</sub> arasında olabilir.`,
        }, { optw: 150 });

    return [q1, q2];
  }

  function genQuiz(r, rs, def) {
    // 1) Hangi parça atılır? (max)
    const a1 = def ? -1 : r.pick([-2, -1, 0, 1]);
    const L1 = def ? 4 : r.pick([3, 4, 5, 6]);
    const b1 = a1 + L1;
    const x1 = r4(b1 - R * L1), x2 = r4(a1 + R * L1);
    const goR1 = def ? false : r.chance(0.5);
    const q1 = goR1
      ? mcq(rs,
        `Max probleminde [${dec(a1)}, ${dec(b1)}] üzerinde x<sub>1</sub> = ${dec(x1)}, x<sub>2</sub> = ${dec(x2)} ve <b>f(x<sub>1</sub>) &lt; f(x<sub>2</sub>)</b> bulundu. Hangi parça atılır?`,
        [
          `Sol parça [${dec(a1)}, ${dec(x1)}] atılır ⇒ yeni aralık (${dec(x1)}, ${dec(b1)}]`,
          `Sağ parça [${dec(x2)}, ${dec(b1)}] atılır ⇒ yeni aralık [${dec(a1)}, ${dec(x2)})`,
          `İki uç da atılır ⇒ yeni aralık [${dec(x1)}, ${dec(x2)}]`,
          `Sol parça [${dec(a1)}, ${dec(x2)}] atılır ⇒ yeni aralık (${dec(x2)}, ${dec(b1)}]`,
        ],
        0,
        `Case 1 (max): f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) ⇒ maksimum x<sub>1</sub>'in solunda olamaz; sol parça atılır, yeni aralık (${dec(x1)}, ${dec(b1)}].`,
        {
          1: `Bu Case 3 (f(x<sub>1</sub>) &gt; f(x<sub>2</sub>)) için geçerlidir.`,
          2: `GSS her adımda yalnızca tek bir ucu atar; tepe (x<sub>2</sub>, b] içinde olabilir.`,
          3: `x<sub>1</sub> ile x<sub>2</sub> arasını atamazsın; tepe orada olabilir.`,
        })
      : mcq(rs,
        `Max probleminde [${dec(a1)}, ${dec(b1)}] üzerinde x<sub>1</sub> = ${dec(x1)}, x<sub>2</sub> = ${dec(x2)} ve <b>f(x<sub>1</sub>) &gt; f(x<sub>2</sub>)</b> bulundu. Hangi parça atılır?`,
        [
          `Sağ parça [${dec(x2)}, ${dec(b1)}] atılır ⇒ yeni aralık [${dec(a1)}, ${dec(x2)})`,
          `Sol parça [${dec(a1)}, ${dec(x1)}] atılır ⇒ yeni aralık (${dec(x1)}, ${dec(b1)}]`,
          `İki uç da atılır ⇒ yeni aralık [${dec(x1)}, ${dec(x2)}]`,
          `Sağ parça [${dec(x1)}, ${dec(b1)}] atılır ⇒ yeni aralık [${dec(a1)}, ${dec(x1)})`,
        ],
        0,
        `Case 3 (max): f(x<sub>1</sub>) &gt; f(x<sub>2</sub>) ⇒ maksimum x<sub>2</sub>'nin sağında olamaz; sağ parça atılır, yeni aralık [${dec(a1)}, ${dec(x2)}).`,
        {
          1: `Bu Case 1 (f(x<sub>1</sub>) &lt; f(x<sub>2</sub>)) için geçerlidir.`,
          2: `GSS her adımda yalnızca tek bir ucu atar; tepe [a, x<sub>1</sub>) içinde olabilir.`,
          3: `x<sub>1</sub> ile x<sub>2</sub> arasını atamazsın; tepe orada olabilir.`,
        });

    // 2) Hangi nokta yeniden kullanılır?
    const leftCut = def ? true : r.chance(0.5);
    const q2 = leftCut
      ? mcq(rs,
        `Bir GSS iterasyonunda <b>sol parça atıldı</b> (yeni aralık (x<sub>LH</sub>, b]). Sonraki iterasyonda hangi nokta yeniden kullanılır?`,
        [
          `Eski x<sub>RH</sub> yeni LH noktası olur; yalnız 1 yeni nokta (yeni x<sub>RH</sub>) hesaplanır`,
          `Eski x<sub>LH</sub> yeni RH noktası olur; yalnız 1 yeni nokta hesaplanır`,
          `Eski x<sub>RH</sub> yine RH noktası olarak kalır`,
          `Hiçbiri; her iki nokta da baştan hesaplanır`,
        ],
        0,
        `r² + r = 1 özdeşliği sayesinde sol atılınca eski x<sub>RH</sub> yeni aralığın tam LH konumuna oturur (Örnek 4.17: x<sub>3</sub> = x<sub>2</sub>).`,
        {
          1: `Eski x<sub>LH</sub> artık yeni aralığın sol ucu oldu, iç nokta değil! Bu kural sağ parça atılınca geçerlidir.`,
          2: `Yeni aralık sağa kaydığı için eski x<sub>RH</sub> artık yeni aralığın sol tarafında (LH) kalır.`,
          3: `r = 0.618 özellikle eski noktalardan birini yeniden kullanıp iterasyon başına 1 yeni f hesabı yapmak için seçilir.`,
        })
      : mcq(rs,
        `Bir GSS iterasyonunda <b>sağ parça atıldı</b> (yeni aralık [a, x<sub>RH</sub>)). Sonraki iterasyonda hangi nokta yeniden kullanılır?`,
        [
          `Eski x<sub>LH</sub> yeni RH noktası olur; yalnız 1 yeni nokta (yeni x<sub>LH</sub>) hesaplanır`,
          `Eski x<sub>RH</sub> yeni LH noktası olur; yalnız 1 yeni nokta hesaplanır`,
          `Eski x<sub>LH</sub> yine LH noktası olarak kalır`,
          `Hiçbiri; her iki nokta da baştan hesaplanır`,
        ],
        0,
        `Sağ parça atılınca eski x<sub>LH</sub> yeni aralığın tam RH konumuna oturur (Örnek 4.17: x<sub>6</sub> = x<sub>3</sub>, x<sub>8</sub> = x<sub>5</sub>).`,
        {
          1: `Eski x<sub>RH</sub> artık yeni aralığın sağ ucu oldu, iç nokta değil! Bu kural sol parça atılınca geçerlidir.`,
          2: `Yeni aralık sola daraldığı için eski x<sub>LH</sub> artık yeni aralığın sağ tarafında (RH) kalır.`,
          3: `r = 0.618 özellikle iterasyon başına 1 yeni f hesabı yapmak için seçilir.`,
        });

    // 3) k yuvarlama
    const kCases = [
      { L0: 1.75, eps: 0.25 }, // kr = 4.04 -> 5 (Ex 4.17)
      { L0: 10, eps: 1.4 },    // kr = 4.08 -> 5
      { L0: 5, eps: 1.1 },     // kr = 3.15 -> 4
      { L0: 8, eps: 1.8 },     // kr = 3.10 -> 4
      { L0: 6, eps: 0.5 },     // kr = 5.16 -> 6
      { L0: 4, eps: 1.4 },     // kr = 2.18 -> 3
    ];
    const kc = def ? kCases[0] : r.pick(kCases);
    const { kr: kr3, k: k3 } = itersNeeded(kc.L0, kc.eps);
    const lenDown = r4(kc.L0 * Math.pow(R, k3 - 1));
    const lenOk = r4(kc.L0 * Math.pow(R, k3));
    const q3 = mcq(rs,
      `Başlangıç uzunluğu L<sub>0</sub> = ${dec(kc.L0)}, hedef ε = ${dec(kc.eps)} için L<sub>0</sub>·(0.618)<sup>k</sup> &lt; ε koşulunu sağlayan en küçük iterasyon sayısı k kaçtır? (ln(${dec(kc.eps / kc.L0, 4)}) / ln(0.618) ≈ ${dec(kr3, 2)})`,
      [String(k3), String(k3 - 1), String(k3 + 1), dec(kr3, 2)],
      0,
      `k &gt; ${dec(kr3, 2)} olduğundan k tam sayıya <b>yukarı yuvarlanır</b>: k = ${k3}. Kontrol: k = ${k3 - 1} ⇒ L = ${dec(lenDown)} ≥ ${dec(kc.eps)}; k = ${k3} ⇒ L = ${dec(lenOk)} &lt; ${dec(kc.eps)} ✓.`,
      {
        1: `Aşağı yuvarlama tuzağı! k = ${k3 - 1} ile uzunluk ${dec(lenDown)} kalır; ε = ${dec(kc.eps)} hedefinin altına inmez.`,
        2: `${k3 + 1} koşulu sağlar ama en küçük sayı değildir; k = ${k3} zaten ${dec(lenOk)} &lt; ${dec(kc.eps)} verir.`,
        3: `İterasyon sayısı kesirli olamaz; üstteki ilk tam sayıya yuvarla: k = ${k3}.`,
      }, { optw: 120 });

    // 4) min'de yön (notlarda yok, ayna)
    const minLeft = def ? true : r.chance(0.5);
    const q4 = minLeft
      ? mcq(rs,
        `(Notlarda yok, ayna) Unimodal <b>min f(x)</b> probleminde x<sub>1</sub> &lt; x<sub>2</sub> ve <b>f(x<sub>1</sub>) &lt; f(x<sub>2</sub>)</b> çıkarsa yeni aralık hangisidir?`,
        [`[a, x<sub>2</sub>) — sağ parça atılır`, `(x<sub>1</sub>, b] — sol parça atılır`, `[x<sub>1</sub>, x<sub>2</sub>] — iki uç da atılır`, `[a, x<sub>1</sub>) — x<sub>1</sub>'in sağı atılır`],
        0,
        `Min probleminde daha küçük değerli noktanın tarafı korunur. f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) ⇒ minimum x<sub>2</sub>'nin sağında olamaz ⇒ [a, x<sub>2</sub>).`,
        {
          1: `Max kuralını tersine çevirmeyi unuttun! Min'de f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) olunca sağ taraf atılır.`,
          2: `Minimum a ile x<sub>1</sub> arasında da olabilir.`,
          3: `Minimum x<sub>1</sub> ile x<sub>2</sub> arasında olabilir; atılan parça x<sub>2</sub>'den başlar.`,
        })
      : mcq(rs,
        `(Notlarda yok, ayna) Unimodal <b>min f(x)</b> probleminde x<sub>1</sub> &lt; x<sub>2</sub> ve <b>f(x<sub>1</sub>) &gt; f(x<sub>2</sub>)</b> çıkarsa yeni aralık hangisidir?`,
        [`(x<sub>1</sub>, b] — sol parça atılır`, `[a, x<sub>2</sub>) — sağ parça atılır`, `[x<sub>1</sub>, x<sub>2</sub>] — iki uç da atılır`, `(x<sub>2</sub>, b] — x<sub>2</sub>'nin solu atılır`],
        0,
        `Min probleminde daha küçük değerli noktanın tarafı korunur. f(x<sub>1</sub>) &gt; f(x<sub>2</sub>) ⇒ minimum x<sub>1</sub>'in solunda olamaz ⇒ (x<sub>1</sub>, b].`,
        {
          1: `Max kuralını tersine çevirmeyi unuttun! Min'de f(x<sub>2</sub>) daha küçükse sol parça atılır.`,
          2: `Minimum x<sub>2</sub> ile b arasında da olabilir.`,
          3: `Minimum x<sub>1</sub> ile x<sub>2</sub> arasında olabilir; atılan parça x<sub>1</sub>'in soludur.`,
        });

    // 5) GSS neyi verir?
    const q5 = mcq(rs,
      `Golden Section Search sonunda ne elde ederiz ve hangi varsayım gerekir?`,
      [
        `Optimumu içeren, uzunluğu ε'dan küçük bir aralık (interval of uncertainty); f unimodal olmalı`,
        `Optimumun kesin tek noktasını x*; f mutlaka türevlenebilir olmalı`,
        `Tüm yerel maksimumların listesini; f birden fazla tepeli olabilir`,
        `f'(x) = 0 denkleminin analitik kökünü; f kesin concave olmalı`,
      ],
      0,
      `GSS bir nokta değil, uzunluğu ε'dan küçük bir belirsizlik aralığı verir. Türev gerektirmez; f'nin [a, b]'de unimodal olması yeterlidir (concavity'den daha zayıf koşul).`,
      {
        1: `GSS tek bir kesin nokta değil, dar bir aralık verir; ayrıca türev kullanmaz.`,
        2: `Birden fazla tepeli (unimodal olmayan) fonksiyonda GSS yanlış yerel tepeye takılabilir.`,
        3: `GSS f'(x) = 0 çözmez; unimodality concavity'den daha zayıf bir koşuldur.`,
      });

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? notesExample() : genProblem(r, r.pick([4, 5]));
    const turn = def ? turnSeed0() : genProblem(r, 2);
    return {
      seed,
      def,
      main,
      turn,
      caseQ: genCaseMcqs(r, rs, def),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ------------------------------------------------------------------ sayı soruları (saf; adım 5, 6, 8)
  const near = (x, a, tol) => Math.abs(x - a) <= tol;
  /* Tuzak: x, v değerine yakınsa msg. v doğru cevaba 0.01'den yakınsa tuzak kurulmaz (yuvarlama hatasına
     yanlış teşhis koymasın). Mesajlar hatanın nedenini söyler, doğru cevabı söylemez. */
  const trap = (ans, v, tol, msg) => (Math.abs(v - ans) > 0.01 ? [(x) => near(x, v, tol), msg] : null);

  function pointSpecs(M) {
    const { a, b, L0 } = M;
    const { xL, xR } = M.its[0];
    const neg = `Negatif a işaretine dikkat: b − a = ${dec(b)} − (${dec(a)}) = ${dec(L0)}.`;
    const noL = `0.618 oranını aralık uzunluğu L₀ = ${dec(L0)} ile çarpmayı unuttun.`;
    return [
      {
        label: `① x<sub>1</sub> = b − 0.618(b − a) = ${dec(b)} − 0.618(${dec(L0)}) =`,
        aria: 'ilk sol nokta x1',
        ans: xL, tol: 0.0015, show: dec(xL),
        sol: `${dec(b)} − 0.618(${dec(L0)}) = ${dec(xL)}`,
        ok: `x₁ = ${dec(xL)}`,
        traps: [
          trap(xL, xR, 0.002, 'Bu x₂, yani sağdaki nokta. x₁ için sağ uç b noktasından 0.618·L₀ kadar <b>sola</b> git.'),
          a < 0 ? trap(xL, b - R * Math.abs(b + a), 0.005, neg) : null,
          a < 0 ? trap(xL, b - R * (b + a), 0.005, neg) : null,
          trap(xL, b - R, 0.003, noL),
          trap(xL, 0.382 * L0, 0.003, `Bu yalnızca sol uçtan uzaklık (0.382·L₀); a = ${dec(a)} değerini de eklemelisin.`),
        ].filter(Boolean),
      },
      {
        label: `② x<sub>2</sub> = a + 0.618(b − a) = ${dec(a)} + 0.618(${dec(L0)}) =`,
        aria: 'ilk sağ nokta x2',
        ans: xR, tol: 0.0015, show: dec(xR),
        sol: `${dec(a)} + 0.618(${dec(L0)}) = ${dec(xR)}`,
        ok: `x₂ = ${dec(xR)}`,
        traps: [
          trap(xR, xL, 0.002, 'Bu x₁, yani soldaki nokta. x₂ için sol uç a noktasından 0.618·L₀ kadar <b>sağa</b> git.'),
          a < 0 ? trap(xR, a + R * Math.abs(b + a), 0.005, neg) : null,
          a < 0 ? trap(xR, a + R * (b + a), 0.005, neg) : null,
          trap(xR, a + R, 0.003, noL),
          trap(xR, R * L0, 0.003, `Bu yalnızca sol uçtan uzaklık (0.618·L₀); a = ${dec(a)} değerini de eklemelisin.`),
        ].filter(Boolean),
      },
    ];
  }

  function kSpec(P, label, extra) {
    const { L0, eps, k, kr } = P;
    return {
      label,
      aria: 'gereken iterasyon sayısı k',
      ans: k, tol: 1e-6, show: String(k),
      sol: `ln(${dec(eps / L0, 4)}) / ln(0.618) = ${dec(kr, 2)} ⇒ k = ${k}.${extra || ''}`,
      ok: `k = ${k}.${extra || ''}`,
      hint: 'Henüz değil. L₀·0.618<sup>k</sup> &lt; ε koşulunu sağlayan ilk tam sayıyı ara.',
      traps: [
        [(x) => x < 0, 'ln(0.618) negatif olduğu için bölünce eşitsizlik yön değiştirir; k pozitif bir tam sayıdır.'],
        [(x) => !Number.isInteger(x), 'İterasyon sayısı tam sayı olmalı: bulduğun oranı yukarı yuvarla.'],
        [(x) => x === k - 1, `Aşağı yuvarladın. Bu kadar iterasyondan sonra uzunluk ${dec(L0 * Math.pow(R, k - 1), 4)} olur ve ε = ${dec(eps)} hedefinin altına inmez.`],
        [(x) => x > k, 'Bu koşulu sağlar ama en küçüğü değil; daha az iterasyon da yetiyor.'],
      ],
    };
  }

  function turnSpecs(T) {
    const it1 = T.its[0], it2 = T.its[1];
    const tolX = 0.0015;
    const tolF = (x) => 0.0015 + 0.0008 * Math.abs(T.fn.df(x));
    const keepL = it2.reuse === 'L';
    const nv = keepL ? it2.xR : it2.xL, nf = keepL ? it2.fR : it2.fL, old = keepL ? it2.xL : it2.xR;
    const nm = keepL ? 'x<sub>4</sub>' : 'x<sub>3</sub>';
    const fSpec = (label, aria, x, y, name) => ({
      label, aria, ans: y, tol: tolF(x), show: dec(y),
      sol: `f(${dec(x)}) = ${dec(y)}`, ok: `f(${name}) = ${dec(y)}`, traps: [],
      hint: 'Henüz değil. x değerini f(x) içine koy, sonucu 4 ondalığa yuvarla.',
    });
    return [
      kSpec(T, `① Gereken iterasyon sayısı k (${dec(T.L0)} · 0.618<sup>k</sup> &lt; ${dec(T.eps)}) =`),
      {
        label: `② İterasyon I · x<sub>1</sub> = ${dec(T.b)} − 0.618(${dec(T.L0)}) =`,
        aria: 'iterasyon 1 sol nokta x1',
        ans: it1.xL, tol: tolX, show: dec(it1.xL), sol: `x₁ = ${dec(it1.xL)}`, ok: `x₁ = ${dec(it1.xL)}`,
        traps: [trap(it1.xL, it1.xR, 0.002, 'Bu x₂, yani sağdaki nokta. x₁ sağ uçtan sola gidilerek bulunur.')].filter(Boolean),
      },
      {
        label: `③ İterasyon I · x<sub>2</sub> = ${dec(T.a)} + 0.618(${dec(T.L0)}) =`,
        aria: 'iterasyon 1 sağ nokta x2',
        ans: it1.xR, tol: tolX, show: dec(it1.xR), sol: `x₂ = ${dec(it1.xR)}`, ok: `x₂ = ${dec(it1.xR)}`,
        traps: [trap(it1.xR, it1.xL, 0.002, 'Bu x₁, yani soldaki nokta. x₂ sol uçtan sağa gidilerek bulunur.')].filter(Boolean),
      },
      fSpec('④ İterasyon I · f(x<sub>1</sub>) =', 'f x1 değeri', it1.xL, it1.fL, 'x₁'),
      fSpec('⑤ İterasyon I · f(x<sub>2</sub>) =', 'f x2 değeri', it1.xR, it1.fR, 'x₂'),
      {
        label: `⑥ İterasyon II · ${keepL ? 'x<sub>3</sub> = x<sub>2</sub>' : 'x<sub>4</sub> = x<sub>1</sub>'} yeniden kullanılır. Yeni hesaplanan ${nm} (${keepL ? 'yeni sağ nokta' : 'yeni sol nokta'}) =`,
        aria: 'iterasyon 2 yeni nokta',
        ans: nv, tol: tolX, show: dec(nv),
        sol: keepL
          ? `x₄ = a + 0.618·L = ${dec(it2.a)} + 0.618(${dec(it2.L)}) = ${dec(nv)}`
          : `x₃ = b − 0.618·L = ${dec(it2.b)} − 0.618(${dec(it2.L)}) = ${dec(nv)}`,
        ok: `${nm} = ${dec(nv)}`,
        hint: `Henüz değil. Yeni aralığın uçlarını ve uzunluğunu (${dec(it2.L)}) kullan.`,
        traps: [trap(nv, old, 0.002, `Bu yeniden kullanılan nokta. Yeni nokta için ${keepL ? 'yeni sol uçtan sağa' : 'yeni sağ uçtan sola'} 0.618·L kadar git.`)].filter(Boolean),
      },
      fSpec(`⑦ İterasyon II · f(${nm}) =`, 'iterasyon 2 yeni noktanın f değeri', nv, nf, nm),
    ];
  }

  // ================================================================== DOM
  // sc: senaryo sayıları kullanır; nt: varsayılan sayıları ders notundaki örnek
  const STEPS = [
    { t: 'Gizli tepe' },
    { t: 'Unimodal' },
    { t: 'Üç durum', sc: true },
    { t: 'Neden 0.618?' },
    { t: 'İlk iki nokta', sc: true, nt: true },
    { t: 'Kaç iterasyon?', sc: true, nt: true },
    { t: 'Not örneği', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  function injectStyle() {
    if (typeof document === 'undefined' || document.getElementById('gs-walk-style')) return;
    const st = document.createElement('style');
    st.id = 'gs-walk-style';
    st.textContent = `
      .gs-svgwrap { position: relative; touch-action: pan-y; user-select: none; }
      .gs-svgclick { cursor: crosshair; }
      .gs-handle { cursor: ew-resize; touch-action: none; }
      .gs-handle circle.gs-vis { fill: var(--card); stroke: var(--c-conf); stroke-width: 2.5; }
      .gs-handle.gs-r circle.gs-vis { stroke: var(--c-var); }
      .gs-handle:hover circle.gs-vis { stroke-width: 3.5; }
      .gs-kpi { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 8px; margin: 10px 0; }
      .gs-kpi > div { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; }
      .gs-kpi .k { font-size: 12px; color: var(--muted); }
      .gs-kpi .v { font: 700 17px var(--mono); color: var(--ink); margin-top: 2px; word-break: break-word; }
      .gs-kpi .v.hi { color: var(--good); }
      .gs-kpi .v.ac { color: var(--acc); }
      .gs-kpi .v.bad { color: var(--bad); }
      .gs-kpi .v.warn { color: var(--warn); }
      .gs-ugrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin: 10px 0; }
      .gs-ucard { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
      .gs-ucard.ok { border-color: var(--good); }
      .gs-ucard.bad { border-color: var(--bad); }
      .gs-ucard .gs-utitle { font-weight: 650; font-size: 13.5px; }
      .gs-ucard svg { width: 100%; height: auto; display: block; }
      .gs-ubtns { display: flex; gap: 6px; }
      .gs-ubtns button { flex: 1; padding: 5px 8px; font: 600 12.5px var(--font); border: 1px solid var(--line); border-radius: 7px; background: var(--bg); color: var(--ink); cursor: pointer; }
      .gs-ubtns button:hover { border-color: var(--acc); }
      .gs-ubtns button.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
      .gs-ubtns button.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
      .gs-ufb { font-size: 12.5px; color: var(--muted); min-height: 18px; }
      .gs-ufb.ok { color: var(--good); }
      .gs-ufb.bad { color: var(--bad); }
      .gs-lab { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 8px 0; }
      .gs-lab label { display: flex; flex-direction: column; gap: 3px; font-size: 12.5px; font-weight: 600; }
      .gs-lab input, .gs-lab select { font: 14px var(--mono); padding: 6px 8px; border-radius: 7px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); width: 100%; }
      .gs-lab .gs-lab-fn { grid-column: 1 / -1; }
      @media (max-width: 760px) { .gs-lab input, .gs-lab select { font-size: 16px; } }
      .gs-playbox { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0; }
      .gs-badge { display: inline-block; padding: 1px 7px; border-radius: 999px; font: 600 11.5px var(--mono); background: var(--good-soft); color: var(--good); }
      .gs-badge.warn { background: var(--warn-soft); color: var(--warn); }
      .gs-tbl-cur { background: var(--acc-soft); }
      .gs-tbl-dim { color: var(--muted); opacity: 0.55; }
      .gs-formula-wrap { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 18px; white-space: normal; font-size: 20px; }
      .gs-lbl-halo { paint-order: stroke; stroke: var(--card); stroke-width: 4.5px; stroke-linejoin: round; }
    `;
    document.head.appendChild(st);
  }

  const $ = (el, s) => el.querySelector(s);
  const kick = (s) => `<div class="w-kicker">${s}</div>`;
  const frac = (a, b) => `<span class="w-frac"><span>${a}</span><span>${b}</span></span>`;
  const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const num = (v) => {
    const s = String(v).trim().replace(',', '.').replace(/−/g, '-');
    if (s === '') return NaN;
    const x = Number(s);
    return Number.isFinite(x) ? x : NaN;
  };

  function mountQ(slot, sp, onOk) {
    slot.className = 'w-q';
    slot.innerHTML = `<label>${sp.label}</label><div class="w-row"><input class="w-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="?" aria-label="${sp.aria || 'sayı cevabı'}">${sp.unit ? `<span class="w-note">${sp.unit}</span>` : ''}<button class="btn primary sm" type="button">Kontrol</button><button class="btn ghost sm" type="button">Göster</button></div><div class="w-fb"></div>`;
    const inp = slot.querySelector('input'), bs = slot.querySelectorAll('button'), fb = slot.querySelector('.w-fb');
    let done = false;
    const ok = (html) => { fb.className = 'w-fb ok'; fb.innerHTML = html; slot.classList.add('solved'); if (!done) { done = true; if (onOk) onOk(); } };
    const check = () => {
      const x = num(inp.value);
      if (Number.isNaN(x)) { fb.className = 'w-fb bad'; fb.innerHTML = 'Bir sayı yaz (ondalık için nokta da virgül de olur).'; return; }
      if (near(x, sp.ans, sp.tol || 1e-6)) { ok('✓ ' + (sp.ok || 'Doğru!')); return; }
      const tr = (sp.traps || []).find((t) => t[0](x));
      fb.className = 'w-fb bad';
      fb.innerHTML = '✗ ' + (tr ? tr[1] : sp.hint || 'Henüz değil, tekrar dene.');
    };
    bs[0].onclick = check;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    bs[1].onclick = () => { inp.value = sp.show; ok('→ ' + sp.sol); };
  }

  function mountMcq(slot, sp, onFirst, onRight) {
    slot.className = 'w-mcq';
    slot.innerHTML = `<div class="w-mq">${sp.q}</div><div class="w-opts"${sp.optw ? ` style="--optw:${sp.optw}px"` : ''}>${sp.opts.map((o, i) => `<button class="w-opt" type="button" data-i="${i}">${o}</button>`).join('')}</div><div class="w-fb"></div>`;
    const fb = slot.querySelector('.w-fb');
    let first = true;
    slot.querySelectorAll('.w-opt').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.i, right = i === sp.ans;
      slot.querySelectorAll('.w-opt').forEach((x) => x.classList.remove('right', 'wrong'));
      b.classList.add(right ? 'right' : 'wrong');
      fb.className = 'w-fb ' + (right ? 'ok' : 'bad');
      fb.innerHTML = right ? '✓ ' + sp.ex : '✗ ' + ((sp.why && sp.why[i]) || 'Bu değil, tekrar dene.');
      if (first) { first = false; if (onFirst) onFirst(right); }
      if (right && onRight) onRight();
    }));
  }

  function chain(el, specs, done) {
    let solved = 0;
    specs.forEach((sp, i) => mountQ($(el, '#wq' + (i + 1)), sp, () => { if (sp.after) sp.after(); if (++solved === specs.length && done) done(); }));
  }
  const qslots = (n) => Array.from({ length: n }, (_, i) => `<div id="wq${i + 1}"></div>`).join('');

  // SVG tarama deseni (atılan bölgeler — renge ek olarak desen)
  function hatchDef(id) {
    return `<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--bad)" stroke-width="1.6" stroke-opacity="0.32"/></pattern></defs>`;
  }

  // Eğri y aralığını örnekle
  function sampleRange(f, x0, x1, n) {
    let ymin = Infinity, ymax = -Infinity;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = f(x);
      if (y < ymin) ymin = y;
      if (y > ymax) ymax = y;
    }
    const pad = Math.max(0.25, (ymax - ymin) * 0.16);
    return { ymin: ymin - pad, ymax: ymax + pad };
  }

  function curvePts(f, x0, x1, X, Y, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      pts.push(`${X(x).toFixed(1)},${Y(f(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  // Dar kapsayıcıda (telefon) grafiği dar viewBox ile çiz: ölçek ~1 kalır, yazılar küçülmez
  function fitW(svg, H) {
    const box = svg.parentElement;
    const w = (box && box.clientWidth) || window.innerWidth - 64;
    const W = w < 560 ? 340 : 680;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    return W;
  }
  function onResize(el, draw) {
    const h = () => { if (el.isConnected) draw(); else window.removeEventListener('resize', h); };
    window.addEventListener('resize', h);
  }

  // Yan yana iki etiketin merkezlerini çakışmayacak ve [lo, hi] dışına taşmayacak şekilde ayarlar (w: genişlik)
  function placePair(c1, w1, c2, w2, lo, hi) {
    const need = (w1 + w2) / 2 + 6;
    if (c2 - c1 < need) {
      const mid = (c1 + c2) / 2;
      c1 = mid - need / 2;
      c2 = mid + need / 2;
    }
    if (c2 + w2 / 2 > hi) { c2 = hi - w2 / 2; c1 = Math.min(c1, c2 - need); }
    if (c1 - w1 / 2 < lo) { c1 = lo + w1 / 2; c2 = Math.max(c2, c1 + need); }
    return [c1, c2];
  }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const subs = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);

  /* ---------------- 1 · Gizli tepe (sezgi, oyun) */
  function s1(el) {
    let hi = 0;
    let pts = [];
    let probeX = 5.0;
    const BUDGET = 6;

    el.innerHTML = `${kick('Sezgi · Tek değişkenli arama')}<h2>Gizli tepeyi 6 ölçümle sıkıştır</h2>
    <p>[0, 10] aralığında gizli bir tek tepeli (<b>unimodal</b>) fonksiyon var. Grafiğe tıklayarak veya alttaki kaydırıcı + <b>Ölç</b> düğmesiyle <b>6 ölçüm</b> yap. Her ölçümden sonra tepenin olamayacağı parçalar elenir.</p>
    <div class="w-box">
      <div class="gs-svgwrap"><svg class="w-chart gs-svgclick" id="c1" viewBox="0 0 680 268" role="img" aria-label="Gizli unimodal fonksiyon üzerinde 6 ölçüm oyunu"></svg></div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:180px;font-size:13.5px">Ölçüm noktası <b>x = <span id="vx1">5.0</span></b>
          <input type="range" id="rx1" min="0" max="10" step="0.1" value="5" aria-label="ölçüm yapılacak x noktası">
        </label>
        <button class="btn primary sm" id="b1meas" type="button">Ölç</button>
        <button class="btn ghost sm" id="b1reset" type="button">↻ Yeniden dene</button>
      </div>
      <div class="w-fb" id="fb1"></div>
      <div class="gs-kpi" id="k1"></div>
    </div>
    <div id="res1"></div>`;

    const svgEl = $(el, '#c1');
    const H = 268, L = 30, Rt = 16, T = 26, B = 54;
    let W = 680;
    const X = (v) => L + (v / 10) * (W - L - Rt);
    const Y = (v) => H - B - (v / 9.2) * (H - T - B);

    function draw() {
      W = fitW(svgEl, H);
      const cur = HIDDEN[hi];
      const iv = uncertaintyInterval(pts, 0, 10, 'max');
      const finished = pts.length >= BUDGET;
      $(el, '#vx1').textContent = dec(probeX, 1);
      $(el, '#rx1').value = probeX;
      $(el, '#b1meas').disabled = finished;

      let g = hatchDef('gs-hatch-1');
      // Atılan bölgeler (taralı + soluk + metin)
      if (iv.lo > 0.001) {
        const wL = X(iv.lo) - X(0);
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-1)"/>`;
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.07"/>`;
        if (wL > 52) g += `<text x="${(X(0) + wL / 2).toFixed(1)}" y="${T + 18}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:12px">atıldı</text>`;
      }
      if (iv.hi < 9.999) {
        const wR = X(10) - X(iv.hi);
        g += `<rect x="${X(iv.hi).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-1)"/>`;
        g += `<rect x="${X(iv.hi).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.07"/>`;
        if (wR > 52) g += `<text x="${(X(iv.hi) + wR / 2).toFixed(1)}" y="${T + 18}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:12px">atıldı</text>`;
      }

      // Aktif belirsizlik aralığı alt şeridi
      g += `<rect x="${X(iv.lo).toFixed(1)}" y="${H - B - 6}" width="${Math.max(2, X(iv.hi) - X(iv.lo)).toFixed(1)}" height="6" fill="var(--good)" opacity="0.75" rx="2"/>`;

      // Yatay ızgara & eksenler
      [0, 2, 4, 6, 8].forEach((yv) => {
        g += `<line x1="${L}" y1="${Y(yv).toFixed(1)}" x2="${W - Rt}" y2="${Y(yv).toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 8}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${yv}</text>`;
      });
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
      [0, 2, 4, 6, 8, 10].forEach((xv) => {
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 20}" text-anchor="middle" style="font-family:var(--mono);font-size:12px">${xv}</text>`;
      });

      // 6 ölçüm bitince eğriyi ve GSS sonucunu aç
      let gssIts = null;
      if (finished) {
        g += `<polyline points="${curvePts(cur.f, 0, 10, X, Y, 160)}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
        const pxStar = X(cur.c), pyStar = Y(cur.f(cur.c));
        g += `<line x1="${pxStar.toFixed(1)}" y1="${pyStar.toFixed(1)}" x2="${pxStar.toFixed(1)}" y2="${H - B}" stroke="var(--good)" stroke-dasharray="4 3" stroke-width="1.6"/>`;
        g += `<circle cx="${pxStar.toFixed(1)}" cy="${pyStar.toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;
        g += `<text x="${Math.min(W - 60, Math.max(L + 50, pxStar)).toFixed(1)}" y="${T - 8}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--good);font-weight:700;font-size:12px">tepe x* = ${dec(cur.c, 1)}</text>`;
        gssIts = runGss(cur.f, 0, 10, 'max', 5, 'notes');
        const gLast = gssIts[gssIts.length - 1];
        g += `<rect x="${X(gLast.na).toFixed(1)}" y="${H - B + 28}" width="${Math.max(3, X(gLast.nb) - X(gLast.na)).toFixed(1)}" height="5" fill="var(--acc)" rx="2"/>`;
        g += `<text x="${Math.min(W - 70, Math.max(L + 70, (X(gLast.na) + X(gLast.nb)) / 2)).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="fill:var(--acc);font-weight:700;font-size:11.5px">GSS aralığı (${dec(gLast.nL, 2)})</text>`;
      } else {
        // Önizleme çizgisi
        g += `<line x1="${X(probeX).toFixed(1)}" y1="${T}" x2="${X(probeX).toFixed(1)}" y2="${H - B}" stroke="var(--acc)" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.6"/>`;
      }

      // Ölçülen noktalar
      pts.forEach((p, idx) => {
        const isBest = iv.best && p.x === iv.best.x;
        const px = X(p.x), py = Y(p.y);
        g += `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${H - B}" stroke="${isBest ? 'var(--good)' : 'var(--c-conf)'}" stroke-width="1.3" opacity="0.6"/>`;
        g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isBest ? 6 : 4.8}" fill="${isBest ? 'var(--good)' : 'var(--c-conf)'}" stroke="var(--card)" stroke-width="1.5"/>`;
        g += `<text x="${px.toFixed(1)}" y="${Math.max(T + 12, py - 9).toFixed(1)}" text-anchor="middle" style="fill:${isBest ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-size:11px;font-weight:700">${idx + 1}</text>`;
      });

      if (!pts.length) {
        g += `<text x="${W / 2}" y="${H / 2 - 6}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--muted);font-size:13px">Grafiğe dokun ya da "Ölç" düğmesine bas</text>`;
      }

      svgEl.innerHTML = g;
      $(el, '#k1').innerHTML = `
        <div><div class="k">Ölçüm</div><div class="v ac">${pts.length} / ${BUDGET}</div></div>
        <div><div class="k">Belirsizlik aralığı</div><div class="v">[${dec(iv.lo, 2)}, ${dec(iv.hi, 2)}]</div></div>
        <div><div class="k">Kalan uzunluk L</div><div class="v hi">${dec(iv.L, 2)}</div></div>
        <div><div class="k">En iyi değer</div><div class="v">${iv.best ? `f(${dec(iv.best.x, 1)}) = ${dec(iv.best.y, 2)}` : '—'}</div></div>`;

      if (finished && gssIts) {
        const gLast = gssIts[gssIts.length - 1];
        const beat = iv.L < gLast.nL;
        $(el, '#res1').innerHTML = `<div class="w-callout">
          <b>Eğri açıldı (${cur.desc}, gerçek tepe x* = ${dec(cur.c, 1)}):</b><br>
          Senin 6 ölçümle kalan aralığın: <b>[${dec(iv.lo, 2)}, ${dec(iv.hi, 2)}]</b> (uzunluk <b>${dec(iv.L, 2)}</b>).<br>
          <b>Golden Section Search</b> aynı 6 ölçümle (= 5 iterasyon: ilk adımda 2, sonraki 4 adımda 1'er yeni ölçüm) <b>${ivTxt(gLast)}</b> aralığını bulur, uzunluk <b>${dec(gLast.nL, 2)}</b> (10 · 0.618<sup>5</sup> ≈ 0.90).<br>
          ${beat ? 'Bu turda GSS\'den daha dar bir aralık buldun; bunda şansın da payı var. ' : ''}GSS'nin farkı: tepe nerede olursa olsun, <i>her</i> unimodal fonksiyonda 6 ölçüm uzunluğu yaklaşık <b>0.90</b> değerine indirir.
        </div>`;
      } else {
        $(el, '#res1').innerHTML = '';
      }
    }

    function measure(xVal) {
      if (pts.length >= BUDGET) return;
      const x = Math.max(0, Math.min(10, Math.round(xVal * 10) / 10));
      const fb = $(el, '#fb1');
      if (pts.some((p) => Math.abs(p.x - x) < 0.05)) {
        fb.className = 'w-fb bad';
        fb.textContent = `x = ${dec(x, 1)} noktasını zaten ölçtün; farklı bir yer seç.`;
        return;
      }
      fb.className = 'w-fb';
      fb.textContent = '';
      probeX = x;
      const y = HIDDEN[hi].f(x);
      pts.push({ x, y });
      draw();
    }

    svgEl.addEventListener('click', (ev) => {
      if (pts.length >= BUDGET) return;
      const rc = svgEl.getBoundingClientRect();
      const px = ((ev.clientX - rc.left) / rc.width) * W;
      const v = ((px - L) / (W - L - Rt)) * 10;
      measure(v);
    });
    $(el, '#rx1').oninput = (e) => { probeX = +e.target.value; draw(); };
    $(el, '#b1meas').onclick = () => measure(probeX);
    $(el, '#b1reset').onclick = () => { hi = (hi + 1) % HIDDEN.length; pts = []; probeX = 5.0; $(el, '#fb1').textContent = ''; draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Unimodal */
  function s2(el) {
    const CASES = [
      {
        title: '1 · Strict concave',
        f: (x) => 7 - 0.9 * (x - 2.5) * (x - 2.5),
        uni: true,
        why: 'Tek bir local maximum var (x\' = 2.5). Strict concave her fonksiyon max için unimodaldır.',
      },
      {
        title: '2 · Sivri tepe (−|x − c|)',
        f: (x) => 5.5 - 1.5 * Math.abs(x - 3.0),
        uni: true,
        why: 'x\' = 3\'te türev yok ama en çok bir local maximum var. GSS türev kullanmadığı için burada da çalışır.',
      },
      {
        title: '3 · Çan biçimli',
        f: (x) => 6 / (1 + 2.2 * (x - 2.5) * (x - 2.5)),
        uni: true,
        why: 'Uçlara doğru bükülme yönü değiştiği için concave değildir, ama tek tepelidir. Unimodality, concavity\'den daha zayıf koşuldur.',
      },
      {
        title: '4 · İki tepeli',
        f: (x) => 2.6 * Math.exp(-1.8 * (x - 1.5) * (x - 1.5)) + 4.2 * Math.exp(-3.5 * (x - 4.3) * (x - 4.3)),
        uni: false,
        why: 'İki ayrı local maximum var (x ≈ 1.5 ve x ≈ 4.3). GSS yerel tepelerden birine takılabilir.',
      },
      {
        title: '5 · Monoton artan',
        f: (x) => 1 + 0.9 * x + 0.08 * x * x,
        uni: true,
        why: 'Aralık boyunca kesin artan; tek maksimum sağ uçtadır (x\' = b). Notlardaki tanıma göre unimodaldır.',
      },
    ];

    function miniSvg(fn) {
      const W = 220, H = 110, L = 14, Rt = 12, T = 12, B = 18;
      const { ymin, ymax } = sampleRange(fn, 0, 5, 60);
      const X = (v) => L + (v / 5) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - T - B);
      return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--line)" stroke-width="1.2"/>
        <polyline points="${curvePts(fn, 0, 5, X, Y, 80)}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>
        <text x="${L}" y="${H - 4}" style="font-size:10px;font-family:var(--mono)">a</text>
        <text x="${W - Rt}" y="${H - 4}" text-anchor="end" style="font-size:10px;font-family:var(--mono)">b</text>
      </svg>`;
    }

    const demo = bimodalDemo();
    const first = demo.its[0], last = demo.its[demo.its.length - 1];

    el.innerHTML = `${kick('Ön koşul (s. 69)')}<h2>GSS ne zaman garantilidir? Unimodal fonksiyonlar</h2>
    <p>Notlardaki tanım: bir fonksiyonun [a, b] üzerinde <b>en çok bir local maximum</b>'u (veya min için en çok bir local minimum'u) varsa <b>unimodal</b>dır. Bu, convexity/concavity'den <b>daha zayıf</b> bir koşuldur: unimodal bir fonksiyon concave ya da türevlenebilir olmak zorunda değildir.</p>
    <div class="w-row" style="justify-content:space-between"><b>Beş grafiği sınıflandır (max problemi):</b><span class="w-note" id="u2cnt">0 / 5 doğru sınıflandırıldı</span></div>
    <div class="gs-ugrid">${CASES.map((c, i) => `
      <div class="gs-ucard" data-i="${i}">
        <div class="gs-utitle">${c.title}</div>
        ${miniSvg(c.f)}
        <div class="gs-ubtns">
          <button type="button" data-a="1">Unimodal</button>
          <button type="button" data-a="0">Değil</button>
        </div>
        <div class="gs-ufb"></div>
      </div>`).join('')}
    </div>
    <div class="w-box">
      <div class="w-kicker">Koşul sağlanmazsa ne olur?</div>
      <p style="margin-top:4px">4. grafikteki iki tepeli fonksiyonda gerçek maksimum <b>x* = ${dec(demo.globalPeak, 1)}</b> (f = ${dec(demo.f(demo.globalPeak), 2)}). Buna rağmen GSS 1. iterasyonda <b>x<sub>1</sub> = ${dec(first.xL)}</b> ve <b>x<sub>2</sub> = ${dec(first.xR)}</b> noktalarına bakar: <b>f(x<sub>1</sub>) = ${dec(first.fL)} &gt; f(x<sub>2</sub>) = ${dec(first.fR)}</b> olduğu için sağdaki <b>[${dec(first.xR)}, 5]</b> parçasını atar ve gerçek tepe ilk adımda elenir.</p>
      <svg class="w-chart" id="c2bi" viewBox="0 0 680 225" role="img" aria-label="İki tepeli fonksiyonda GSS'nin yanlış tepeye yakınsaması"></svg>
      <p class="w-note" style="margin-bottom:0">5 iterasyon sonunda GSS <b>${ivTxt(last)}</b> aralığına (sol tepe x ≈ ${dec(demo.localPeak, 1)} çevresine) kapanır ve x* = ${dec(demo.globalPeak, 1)} tepesini kaçırır.</p>
    </div>`;

    // Bimodal görseli çiz (çözücünün gerçek çıktısıyla)
    const drawBi = () => {
    const H = 225, L = 20, Rt = 20, T = 26, B = 40, W = fitW($(el, '#c2bi'), H);
    const X = (v) => L + (v / 5) * (W - L - Rt);
    const Y = (v) => H - B - (v / 5.3) * (H - T - B);
    let g = hatchDef('gs-hatch-2');
    const wDisc = X(5) - X(first.xR);
    g += `<rect x="${X(first.xR).toFixed(1)}" y="${T}" width="${wDisc.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-2)"/>`;
    g += `<rect x="${X(first.xR).toFixed(1)}" y="${T}" width="${wDisc.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.08"/>`;
    g += `<text x="${X(3.52).toFixed(1)}" y="${T + 56}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--bad);font-weight:700;font-size:12px">1. adımda atıldı</text>`;
    // Final GSS aralığı
    g += `<rect x="${X(last.na).toFixed(1)}" y="${T}" width="${Math.max(4, X(last.nb) - X(last.na)).toFixed(1)}" height="${H - T - B}" fill="var(--warn)" opacity="0.22"/>`;
    g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
    [0, 1, 2, 3, 4, 5].forEach((xv) => {
      g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
      g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:12px">${xv}</text>`;
    });
    g += `<polyline points="${curvePts(demo.f, 0, 5, X, Y, 150)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
    // x1, x2 noktaları
    [
      { x: first.xL, y: first.fL, lbl: `x₁=${dec(first.xL, 2)}`, col: 'var(--c-conf)' },
      { x: first.xR, y: first.fR, lbl: `x₂=${dec(first.xR, 2)}`, col: 'var(--c-var)' },
    ].forEach((p) => {
      g += `<line x1="${X(p.x).toFixed(1)}" y1="${Y(p.y).toFixed(1)}" x2="${X(p.x).toFixed(1)}" y2="${H - B}" stroke="${p.col}" stroke-dasharray="3 3"/>`;
      g += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4.8" fill="${p.col}"/>`;
      g += `<text x="${X(p.x).toFixed(1)}" y="${(Y(p.y) - 9).toFixed(1)}" text-anchor="middle" style="fill:${p.col};font-family:var(--mono);font-weight:700;font-size:11.5px">${p.lbl}</text>`;
    });
    // Gerçek tepe ve GSS son aralığı etiketi
    g += `<circle cx="${X(demo.globalPeak).toFixed(1)}" cy="${Y(demo.f(demo.globalPeak)).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;
    g += `<text x="${X(demo.globalPeak).toFixed(1)}" y="${(Y(demo.f(demo.globalPeak)) - 9).toFixed(1)}" text-anchor="middle" style="fill:var(--good);font-weight:700;font-size:11.5px">gerçek x*=${dec(demo.globalPeak, 1)}</text>`;
    g += `<text x="${((X(last.na) + X(last.nb)) / 2).toFixed(1)}" y="${H - 3}" text-anchor="middle" style="fill:var(--warn);font-weight:700;font-size:11.5px">GSS → ${ivTxt(last)}</text>`;
    $(el, '#c2bi').innerHTML = g;
    };
    onResize(el, drawBi);
    drawBi();

    const doneSet = new Set();
    el.querySelectorAll('.gs-ucard').forEach((card) => {
      const idx = +card.dataset.i;
      const sp = CASES[idx];
      const fb = card.querySelector('.gs-ufb');
      card.querySelectorAll('button').forEach((btn) => (btn.onclick = () => {
        const picked = btn.dataset.a === '1';
        const right = picked === sp.uni;
        card.querySelectorAll('button').forEach((b) => b.classList.remove('right', 'wrong'));
        btn.classList.add(right ? 'right' : 'wrong');
        card.classList.toggle('ok', right);
        card.classList.toggle('bad', !right);
        fb.className = 'gs-ufb ' + (right ? 'ok' : 'bad');
        fb.textContent = (right ? '✓ ' : '✗ ') + sp.why;
        if (right) doneSet.add(idx); else doneSet.delete(idx);
        $(el, '#u2cnt').textContent = `${doneSet.size} / ${CASES.length} doğru sınıflandırıldı`;
      }));
    });
  }

  /* ---------------- 3 · Üç durum (sürüklenebilir x1 < x2, max/min, 2 MCQ) */
  function s3(el, sc) {
    el.innerHTML = `${kick('Eleme kuralı · Case 1–3 (s. 69)')}<h2>İki noktayı karşılaştır, tek bir parçayı at</h2>
    <p>Unimodal bir fonksiyonda <b>x<sub>1</sub> &lt; x<sub>2</sub></b> iki noktasını grafikte sürükle (veya alttaki kaydırıcıları kullan). Hangi tarafın elendiğini ve nedenini canlı gör.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <span class="w-seg" id="seg3">
          <button type="button" data-s="max" class="on">max (notlar)</button>
          <button type="button" data-s="min">min (notlarda yok, ayna)</button>
        </span>
        <button class="btn ghost sm" type="button" id="eq3">Eşit yap (Case 2)</button>
      </div>
      <div class="gs-svgwrap"><svg class="w-chart" id="c3" viewBox="0 0 680 245" role="img" aria-label="Sürüklenebilir x1 ve x2 ile üç durum kuralı"></svg></div>
      <div class="w-grid2" style="margin-top:6px">
        <div>Sol nokta <span class="w-conf">x<sub>1</sub></span> = <b id="vx31">2.40</b>
          <input type="range" id="rx31" min="0.5" max="8.5" step="0.1" value="2.4" aria-label="sol nokta x1"></div>
        <div>Sağ nokta <span class="w-var">x<sub>2</sub></span> = <b id="vx32">6.40</b>
          <input type="range" id="rx32" min="1.5" max="9.5" step="0.1" value="6.4" aria-label="sağ nokta x2"></div>
      </div>
      <div class="gs-kpi" id="k3"></div>
      <div class="w-callout" id="why3" style="margin-bottom:0"></div>
    </div>
    <div id="m3a"></div>
    <div id="m3b"></div>`;

    const svgEl = $(el, '#c3');
    const H = 245, L = 20, Rt = 20, T = 24, B = 42;
    let W = 680;
    const X = (v) => L + (v / 10) * (W - L - Rt);
    const Y = (v) => H - B - ((v - 0.3) / 9.5) * (H - T - B);
    let sense = 'max', x1 = 2.4, x2 = 6.4, drag = null;
    const fn = (x) => (sense === 'max' ? 8 - 0.25 * (x - 5.5) * (x - 5.5) : 1.8 + 0.25 * (x - 5.5) * (x - 5.5));

    function draw() {
      W = fitW(svgEl, H);
      // x1 < x2 garantisi
      if (x1 > x2 - 0.4) {
        if (drag === 'x1') x1 = r2(x2 - 0.4);
        else x2 = r2(x1 + 0.4);
      }
      $(el, '#vx31').textContent = f2(x1);
      $(el, '#vx32').textContent = f2(x2);
      $(el, '#rx31').value = x1;
      $(el, '#rx32').value = x2;

      const f1 = r4(fn(x1)), f2v = r4(fn(x2));
      const eq = Math.abs(f1 - f2v) < 1e-3;
      let caseTitle, discardSide, newIv, reason;
      if (eq) {
        caseTitle = 'Case 2: f(x₁) = f(x₂)';
        discardSide = 'right';
        newIv = `[0, ${f2(x2)}]`;
        reason = sense === 'max'
          ? `Eşit değerde (notlar Case 2) [a, x<sub>2</sub>] alınır: unimodal eğride iki eşit noktanın sağında daha yüksek bir tepe olamaz.`
          : `(Notlarda yok, ayna) Eşit değerde [a, x<sub>2</sub>] alınır: unimodal eğride iki eşit noktanın sağında daha derin bir dip olamaz.`;
      } else if (sense === 'max') {
        if (f1 < f2v) {
          caseTitle = 'Case 1: f(x₁) < f(x₂)';
          discardSide = 'left';
          newIv = `(${f2(x1)}, 10]`;
          reason = `Tepe x<sub>1</sub>'in solunda olsaydı, f unimodal olduğu için x<sub>1</sub>'den x<sub>2</sub>'ye azalırdı; oysa f(x<sub>1</sub>) &lt; f(x<sub>2</sub>). Demek ki tepe <b>(${f2(x1)}, 10]</b> içindedir.`;
        } else {
          caseTitle = 'Case 3: f(x₁) > f(x₂)';
          discardSide = 'right';
          newIv = `[0, ${f2(x2)})`;
          reason = `Tepe x<sub>2</sub>'nin sağında olsaydı, f unimodal olduğu için x<sub>1</sub>'den x<sub>2</sub>'ye artardı; oysa f(x<sub>1</sub>) &gt; f(x<sub>2</sub>). Demek ki tepe <b>[0, ${f2(x2)})</b> içindedir.`;
        }
      } else {
        if (f1 > f2v) {
          caseTitle = 'Min ayna: f(x₁) > f(x₂)';
          discardSide = 'left';
          newIv = `(${f2(x1)}, 10]`;
          reason = `(Notlarda yok, ayna) Minimum x<sub>1</sub>'in solunda olsaydı f, x<sub>1</sub>'den x<sub>2</sub>'ye artardı; oysa f(x<sub>1</sub>) &gt; f(x<sub>2</sub>). Demek ki minimum <b>(${f2(x1)}, 10]</b> içindedir.`;
        } else {
          caseTitle = 'Min ayna: f(x₁) < f(x₂)';
          discardSide = 'right';
          newIv = `[0, ${f2(x2)})`;
          reason = `(Notlarda yok, ayna) Minimum x<sub>2</sub>'nin sağında olsaydı f, x<sub>1</sub>'den x<sub>2</sub>'ye azalırdı; oysa f(x<sub>1</sub>) &lt; f(x<sub>2</sub>). Demek ki minimum <b>[0, ${f2(x2)})</b> içindedir.`;
        }
      }

      let g = hatchDef('gs-hatch-3');
      if (discardSide === 'left') {
        const wD = X(x1) - X(0);
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wD.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-3)"/>`;
        g += `<rect x="${X(0).toFixed(1)}" y="${T}" width="${wD.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.08"/>`;
        if (wD > 46) g += `<text x="${(X(0) + wD / 2).toFixed(1)}" y="${T + 18}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:12px">atıldı</text>`;
        g += `<rect x="${X(x1).toFixed(1)}" y="${H - B - 6}" width="${(X(10) - X(x1)).toFixed(1)}" height="6" fill="var(--good)" opacity="0.75" rx="2"/>`;
      } else {
        const wD = X(10) - X(x2);
        g += `<rect x="${X(x2).toFixed(1)}" y="${T}" width="${wD.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-3)"/>`;
        g += `<rect x="${X(x2).toFixed(1)}" y="${T}" width="${wD.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.08"/>`;
        if (wD > 46) g += `<text x="${(X(x2) + wD / 2).toFixed(1)}" y="${T + 18}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:12px">atıldı</text>`;
        g += `<rect x="${X(0).toFixed(1)}" y="${H - B - 6}" width="${(X(x2) - X(0)).toFixed(1)}" height="6" fill="var(--good)" opacity="0.75" rx="2"/>`;
      }

      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
      [0, 2, 4, 6, 8, 10].forEach((xv) => {
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 20}" text-anchor="middle" style="font-family:var(--mono);font-size:12px">${xv}</text>`;
      });

      g += `<polyline points="${curvePts(fn, 0, 10, X, Y, 150)}" fill="none" stroke="var(--acc)" stroke-width="2.6"/>`;

      const px1 = X(x1), py1 = Y(f1), px2 = X(x2), py2 = Y(f2v), y0 = H - B;
      const [lf1, lf2] = placePair(px1, 46, px2, 46, 2, W - 2);
      const [lx1, lx2] = placePair(px1, 18, px2, 18, 2, W - 2);
      g += `<line x1="${px1.toFixed(1)}" y1="${py1.toFixed(1)}" x2="${px1.toFixed(1)}" y2="${y0}" stroke="var(--c-conf)" stroke-width="2" stroke-dasharray="4 3"/>`;
      g += `<line x1="${px2.toFixed(1)}" y1="${py2.toFixed(1)}" x2="${px2.toFixed(1)}" y2="${y0}" stroke="var(--c-var)" stroke-width="2" stroke-dasharray="4 3"/>`;
      g += `<circle cx="${px1.toFixed(1)}" cy="${py1.toFixed(1)}" r="5" fill="var(--c-conf)"/>`;
      g += `<circle cx="${px2.toFixed(1)}" cy="${py2.toFixed(1)}" r="5" fill="var(--c-var)"/>`;
      g += `<text x="${lf1.toFixed(1)}" y="${Math.max(T + 12, py1 - 10).toFixed(1)}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:12px">f=${f2(f1)}</text>`;
      g += `<text x="${lf2.toFixed(1)}" y="${Math.max(T + 12, py2 - 10).toFixed(1)}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:12px">f=${f2(f2v)}</text>`;
      // Sürüklenebilir tutamaçlar (geniş dokunma hedefi)
      g += `<g class="gs-handle" data-h="x1"><circle cx="${px1.toFixed(1)}" cy="${y0}" r="16" fill="transparent"/><circle class="gs-vis" cx="${px1.toFixed(1)}" cy="${y0}" r="8"/><text x="${lx1.toFixed(1)}" y="${y0 - 13}" text-anchor="middle" style="fill:var(--c-conf);font-weight:700;font-size:12px">x₁</text></g>`;
      g += `<g class="gs-handle gs-r" data-h="x2"><circle cx="${px2.toFixed(1)}" cy="${y0}" r="16" fill="transparent"/><circle class="gs-vis" cx="${px2.toFixed(1)}" cy="${y0}" r="8"/><text x="${lx2.toFixed(1)}" y="${y0 - 13}" text-anchor="middle" style="fill:var(--c-var);font-weight:700;font-size:12px">x₂</text></g>`;

      svgEl.innerHTML = g;
      $(el, '#k3').innerHTML = `
        <div><div class="k">f(x₁)</div><div class="v">${f2(f1)}</div></div>
        <div><div class="k">f(x₂)</div><div class="v">${f2(f2v)}</div></div>
        <div><div class="k">Durum</div><div class="v ac" style="font-size:14.5px">${caseTitle}</div></div>
        <div><div class="k">Yeni aralık</div><div class="v hi">${newIv}</div></div>`;
      $(el, '#why3').innerHTML = `<b>Neden doğru?</b> ${reason}`;
    }

    const toX = (ev) => {
      const rc = svgEl.getBoundingClientRect();
      const px = ((ev.clientX - rc.left) / rc.width) * W;
      const v = ((px - L) / (W - L - Rt)) * 10;
      return Math.max(0.5, Math.min(9.5, Math.round(v * 10) / 10));
    };
    svgEl.addEventListener('pointerdown', (ev) => {
      const h = ev.target.closest && ev.target.closest('.gs-handle');
      if (!h) return;
      drag = h.dataset.h;
      if (svgEl.setPointerCapture) svgEl.setPointerCapture(ev.pointerId);
    });
    svgEl.addEventListener('pointermove', (ev) => {
      if (!drag) return;
      const v = toX(ev);
      if (drag === 'x1') x1 = Math.min(v, r2(x2 - 0.4));
      else x2 = Math.max(v, r2(x1 + 0.4));
      draw();
    });
    const endDrag = () => { drag = null; };
    svgEl.addEventListener('pointerup', endDrag);
    svgEl.addEventListener('pointercancel', endDrag);

    $(el, '#rx31').oninput = (e) => { x1 = Math.min(+e.target.value, r2(x2 - 0.4)); draw(); };
    $(el, '#rx32').oninput = (e) => { x2 = Math.max(+e.target.value, r2(x1 + 0.4)); draw(); };
    $(el, '#eq3').onclick = () => { x1 = 3.5; x2 = 7.5; draw(); }; // 5.5 etrafında tam simetrik!
    el.querySelectorAll('#seg3 button').forEach((b) => (b.onclick = () => {
      sense = b.dataset.s;
      el.querySelectorAll('#seg3 button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));

    onResize(el, draw);
    draw();
    mountMcq($(el, '#m3a'), sc.caseQ[0]);
    mountMcq($(el, '#m3b'), sc.caseQ[1]);
  }

  /* ---------------- 4 · Neden 0.618? */
  function s4(el) {
    el.innerHTML = `${kick('Altın oran (s. 69)')}<h2>Neden tam 0.618? Nokta yeniden kullanımı</h2>
    <p>Uzunluğu 1 olan <b>[0, 1]</b> aralığında iç noktaları <b>x<sub>1</sub> = 1 − r</b> ve <b>x<sub>2</sub> = r</b> seçelim. Sol parça atılınca yeni aralık <b>[1 − r, 1]</b> olur (uzunluk r). Yeni aralığın sol iç noktası <b>1 − r<sup>2</sup></b> konumunda olmalıdır. Eski <b>x<sub>2</sub> = r</b> tam bu konuma düşerse yeniden kullanılır — yoksa her adımda iki yeni f hesabı gerekir.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <span>Oran <b>r = <span id="vr4">0.720</span></b></span>
        <button class="btn primary sm" type="button" id="snap4">r = 0.618'e atla</button>
      </div>
      <input type="range" id="rr4" min="0.52" max="0.80" step="0.001" value="0.72" aria-label="oran r">
      <svg class="w-chart" id="c4" viewBox="0 0 680 220" role="img" aria-label="r değerine göre eski x2 ile yeni sol nokta arasındaki boşluk"></svg>
      <div class="gs-kpi" id="k4"></div>
    </div>
    <div class="w-callout"><b>Sonuç:</b> Boşluk yalnız <b>1 − r<sup>2</sup> = r ⟺ r<sup>2</sup> + r = 1</b> iken kapanır; bunun tek pozitif kökü <b>r = (−1 + √5) / 2 ≈ 0.618</b>'dir. Bu sayede iterasyon başına yalnız <b>1 yeni f hesabı</b> yapılır: k iterasyon için toplam <b>k + 1</b> değerlendirme (yeniden kullanım olmasa <b>2k</b> gerekirdi).</div>`;

    let rVal = 0.72;
    const H = 220;
    let W = 680, L = 76, Rt = 28;
    const X = (v) => L + v * (W - L - Rt);

    function draw() {
      W = fitW($(el, '#c4'), H);
      L = W < 680 ? 50 : 76;
      Rt = W < 680 ? 12 : 28;
      const st = goldenGap(rVal);
      const match = st.gap < 0.002;
      $(el, '#vr4').textContent = rVal.toFixed(3);
      $(el, '#rr4').value = rVal.toFixed(3);

      const y1 = 58, y2 = 148;
      let g = hatchDef('gs-hatch-4');
      // 1. çubuk: [0, 1]
      g += `<text x="${L - 10}" y="${y1 + 4}" text-anchor="end" style="fill:var(--ink);font-weight:700;font-size:12px">İter I</text>`;
      g += `<rect x="${X(0).toFixed(1)}" y="${y1 - 12}" width="${(X(st.x1) - X(0)).toFixed(1)}" height="24" fill="url(#gs-hatch-4)" stroke="var(--bad)" stroke-width="1"/>`;
      g += `<rect x="${X(st.x1).toFixed(1)}" y="${y1 - 12}" width="${(X(1) - X(st.x1)).toFixed(1)}" height="24" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.4"/>`;
      g += `<text x="${X(0).toFixed(1)}" y="${y1 + 26}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">0</text>`;
      g += `<text x="${X(1).toFixed(1)}" y="${y1 + 26}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">1</text>`;
      // x1 ve x2 işaretleri
      const [l1, l2] = placePair(X(st.x1), 60, X(st.x2), 96, 2, W - 2);
      g += `<circle cx="${X(st.x1).toFixed(1)}" cy="${y1}" r="5.5" fill="var(--c-conf)"/>`;
      g += `<text x="${l1.toFixed(1)}" y="${y1 - 19}" text-anchor="middle" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:12px">x₁=${st.x1.toFixed(3)}</text>`;
      g += `<circle cx="${X(st.x2).toFixed(1)}" cy="${y1}" r="6" fill="var(--c-var)"/>`;
      g += `<text x="${l2.toFixed(1)}" y="${y1 - 19}" text-anchor="middle" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:12px">eski x₂=${st.x2.toFixed(3)}</text>`;

      // Dikey hizalama çizgisi (eski x2'den aşağı)
      g += `<line x1="${X(st.x2).toFixed(1)}" y1="${y1 + 12}" x2="${X(st.x2).toFixed(1)}" y2="${y2 - 12}" stroke="${match ? 'var(--good)' : 'var(--c-var)'}" stroke-width="${match ? 2.5 : 1.6}" stroke-dasharray="${match ? '' : '4 3'}"/>`;

      // 2. çubuk: [1 - r, 1]
      g += `<text x="${L - 10}" y="${y2 + 4}" text-anchor="end" style="fill:var(--ink);font-weight:700;font-size:12px">İter II</text>`;
      g += `<rect x="${X(st.x1).toFixed(1)}" y="${y2 - 12}" width="${(X(1) - X(st.x1)).toFixed(1)}" height="24" fill="var(--good-soft)" stroke="var(--good)" stroke-width="1.5"/>`;
      g += `<text x="${X(st.x1).toFixed(1)}" y="${y2 + 28}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${st.x1.toFixed(3)}</text>`;
      g += `<text x="${X(1).toFixed(1)}" y="${y2 + 28}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">1</text>`;
      // Yeni LH = 1 - r^2
      g += `<circle cx="${X(st.newLH).toFixed(1)}" cy="${y2}" r="6" fill="${match ? 'var(--good)' : 'var(--bad)'}"/>`;
      g += `<text x="${clamp(X(st.newLH), 92, W - 92).toFixed(1)}" y="${y2 + 44}" text-anchor="middle" style="fill:${match ? 'var(--good)' : 'var(--bad)'};font-family:var(--mono);font-weight:700;font-size:12px">yeni LH = 1 − r² = ${st.newLH.toFixed(3)}</text>`;

      // Boşluk göstergesi
      const yMid = (y1 + y2) / 2;
      if (match) {
        g += `<text x="${clamp(X(st.x2), 125, W - 125).toFixed(1)}" y="${yMid + 4}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--good);font-weight:700;font-size:13px">✓ Çakıştı: eski x₂ yeniden kullanılır</text>`;
      } else {
        const xa = Math.min(X(st.x2), X(st.newLH)), xb = Math.max(X(st.x2), X(st.newLH));
        g += `<line x1="${X(st.newLH).toFixed(1)}" y1="${yMid}" x2="${X(st.newLH).toFixed(1)}" y2="${y2 - 12}" stroke="var(--bad)" stroke-width="1.6" stroke-dasharray="3 3"/>`;
        g += `<rect x="${xa.toFixed(1)}" y="${yMid - 4}" width="${Math.max(2, xb - xa).toFixed(1)}" height="8" fill="var(--bad)" opacity="0.65" rx="2"/>`;
        g += `<text x="${((xa + xb) / 2).toFixed(1)}" y="${yMid - 10}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--bad);font-weight:700;font-size:12px">boşluk = ${st.gap.toFixed(4)}</text>`;
      }

      $(el, '#c4').innerHTML = g;
      $(el, '#k4').innerHTML = `
        <div><div class="k">Eski x₂ = r</div><div class="v">${st.x2.toFixed(4)}</div></div>
        <div><div class="k">Yeni LH = 1 − r²</div><div class="v">${st.newLH.toFixed(4)}</div></div>
        <div><div class="k">Boşluk |1 − r² − r|</div><div class="v ${match ? 'hi' : 'bad'}">${st.gap.toFixed(4)}</div></div>
        <div><div class="k">r² + r (hedef = 1)</div><div class="v ${match ? 'hi' : 'warn'}">${st.r2PlusR.toFixed(4)}</div></div>`;
    }

    $(el, '#rr4').oninput = (e) => { rVal = +e.target.value; draw(); };
    $(el, '#snap4').onclick = () => { rVal = 0.618; draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · İlk iki nokta */
  function s5(el, sc) {
    const M = sc.main;
    const it0 = M.its[0];
    const L0 = M.L0;
    const xL = it0.xL, xR = it0.xR;

    el.innerHTML = `${kick(sc.def ? 'Formül · Örnek 4.17 sayıları (s. 70)' : 'Formül · Yeni sayılar')}<h2>İlk iki nokta: sağ uçtan sola, sol uçtan sağa</h2>
    <p>Her iterasyonda iki iç nokta aralığın iki ucundan <b>r = 0.618</b> katı kadar içeri alınır. Parçalara tıklayarak formülün grafikteki hareketini gör:</p>
    <div class="w-box">
      <div class="w-formula gs-formula-wrap">
        <span class="w-part w-conf" data-p="lh">x<sub>1</sub> = b − r(b − a)</span>
        <span class="w-part w-var" data-p="rh">x<sub>2</sub> = a + r(b − a)</span>
      </div>
      <svg class="w-chart" id="c5" viewBox="0 0 680 172" role="img" aria-label="x1 ve x2 noktalarının b'den sola ve a'dan sağa konumu"></svg>
      <div class="w-cards" style="margin-top:8px">
        <div class="w-card" data-p="lh" style="--c:var(--c-conf)"><div class="w-conf">x<sub>1</sub> (LH point) · Sağ uçtan sola</div><p class="w-note">Sağ uç <b>b</b>'den başla, uzunluğun 0.618 katı kadar <b>sola</b> git. Daima soldaki iç noktadır (x<sub>1</sub> &lt; x<sub>2</sub>).</p></div>
        <div class="w-card" data-p="rh" style="--c:var(--c-var)"><div class="w-var">x<sub>2</sub> (RH point) · Sol uçtan sağa</div><p class="w-note">Sol uç <b>a</b>'dan başla, uzunluğun 0.618 katı kadar <b>sağa</b> git. Daima sağdaki iç noktadır.</p></div>
      </div>
    </div>
    <div class="w-quote"><b>Senaryo:</b> aralık <b>[${dec(M.a)}, ${dec(M.b)}]</b>, uzunluk L<sub>0</sub> = b − a = ${dec(M.b)} − (${dec(M.a)}) = <b>${dec(L0)}</b>, r = <b>0.618</b>. İlk iki noktayı 4 ondalığa yuvarlayarak hesapla.</div>
    ${qslots(2)}
    <div id="done5"></div>`;

    let active = null;
    function draw() {
      const H = 172, L = 44, Rt = 44, yBar = 74, W = fitW($(el, '#c5'), H);
      const X = (v) => L + ((v - M.a) / L0) * (W - L - Rt);
      const hiL = !active || active === 'lh';
      const hiR = !active || active === 'rh';
      let g = '';
      // Sayı doğrusu
      g += `<line x1="${X(M.a)}" y1="${yBar}" x2="${X(M.b)}" y2="${yBar}" stroke="var(--ink)" stroke-width="2.4"/>`;
      [
        { v: M.a, lbl: `a = ${dec(M.a)}` },
        { v: M.b, lbl: `b = ${dec(M.b)}` },
      ].forEach((ep) => {
        g += `<line x1="${X(ep.v)}" y1="${yBar - 8}" x2="${X(ep.v)}" y2="${yBar + 8}" stroke="var(--ink)" stroke-width="2"/>`;
        g += `<text x="${X(ep.v)}" y="${yBar + 26}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:12px">${ep.lbl}</text>`;
      });
      // LH oku (b'den sola) — açık sol ok ucu
      const pL = X(xL), pR = X(xR);
      g += `<g opacity="${hiL ? 1 : 0.22}">
        <line x1="${X(M.b).toFixed(1)}" y1="${yBar - 30}" x2="${(pL + 9).toFixed(1)}" y2="${yBar - 30}" stroke="var(--c-conf)" stroke-width="2.5"/>
        <polygon points="${pL.toFixed(1)},${yBar - 30} ${(pL + 10).toFixed(1)},${yBar - 35} ${(pL + 10).toFixed(1)},${yBar - 25}" fill="var(--c-conf)"/>
        <text x="${((X(M.b) + pL) / 2).toFixed(1)}" y="${yBar - 40}" text-anchor="middle" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:12px">− 0.618·L</text>
        <line x1="${pL.toFixed(1)}" y1="${yBar - 25}" x2="${pL.toFixed(1)}" y2="${yBar}" stroke="var(--c-conf)" stroke-dasharray="3 3"/>
        <circle cx="${pL.toFixed(1)}" cy="${yBar}" r="6" fill="var(--c-conf)"/>
        <text x="${pL.toFixed(1)}" y="${yBar + 22}" text-anchor="middle" style="fill:var(--c-conf);font-weight:700;font-size:12px">x₁ (LH)</text>
      </g>`;
      // RH oku (a'dan sağa) — açık sağ ok ucu
      g += `<g opacity="${hiR ? 1 : 0.22}">
        <line x1="${X(M.a).toFixed(1)}" y1="${yBar + 56}" x2="${(pR - 9).toFixed(1)}" y2="${yBar + 56}" stroke="var(--c-var)" stroke-width="2.5"/>
        <polygon points="${pR.toFixed(1)},${yBar + 56} ${(pR - 10).toFixed(1)},${yBar + 51} ${(pR - 10).toFixed(1)},${yBar + 61}" fill="var(--c-var)"/>
        <text x="${((X(M.a) + pR) / 2).toFixed(1)}" y="${yBar + 76}" text-anchor="middle" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:12px">+ 0.618·L</text>
        <line x1="${pR.toFixed(1)}" y1="${yBar}" x2="${pR.toFixed(1)}" y2="${yBar + 52}" stroke="var(--c-var)" stroke-dasharray="3 3"/>
        <circle cx="${pR.toFixed(1)}" cy="${yBar}" r="6" fill="var(--c-var)"/>
        <text x="${pR.toFixed(1)}" y="${yBar - 12}" text-anchor="middle" style="fill:var(--c-var);font-weight:700;font-size:12px">x₂ (RH)</text>
      </g>`;
      $(el, '#c5').innerHTML = g;
    }

    const toggle = (p) => {
      active = active === p ? null : p;
      el.querySelectorAll('.w-card,.w-part').forEach((x) => x.classList.toggle('on', x.dataset.p === active));
      draw();
    };
    el.querySelectorAll('.w-part,.w-card').forEach((x) => (x.onclick = () => toggle(x.dataset.p)));
    onResize(el, draw);
    draw();

    chain(el, pointSpecs(M), () => {
      $(el, '#done5').innerHTML = `<div class="w-callout"><b>Kontrol:</b> x<sub>1</sub> = ${dec(xL)} &lt; x<sub>2</sub> = ${dec(xR)} ve her ikisi de [${dec(M.a)}, ${dec(M.b)}] içinde. Artık f değerlerini karşılaştırabiliriz.</div>`;
    });
  }

  /* ---------------- 6 · Kaç iterasyon? */
  function s6(el, sc) {
    const M = sc.main;
    const L0 = M.L0, eps = M.eps, kAns = M.k, kr = M.kr;
    const ratio = eps / L0;

    el.innerHTML = `${kick(sc.def ? 'İterasyon sayısı · Örnek 4.17 (s. 70)' : 'İterasyon sayısı · Yeni sayılar')}<h2>Kaç iterasyon gerekir? L<sub>0</sub> · 0.618<sup>k</sup> &lt; ε</h2>
    <p>Her iterasyonda belirsizlik aralığı <b>0.618</b> katına iner. k iterasyon sonunda uzunluk <b>L<sub>k</sub> = L<sub>0</sub> · 0.618<sup>k</sup></b> olur. Hedef uzunluk <b>ε</b>'dan küçük olana kadar iterasyon yapılır:</p>
    <div class="w-box">
      <div class="w-formula" style="font-size:19px">
        L<sub>0</sub> · 0.618<sup>k</sup> &lt; ε
        &nbsp;⇒&nbsp;
        k &gt; ${frac('ln(ε / L<sub>0</sub>)', 'ln(0.618)')}
      </div>
      <p class="w-note" style="text-align:center;margin-top:0"><b>Dikkat:</b> 0.618 &lt; 1 olduğundan ln(0.618) = −0.4813 &lt; 0. Negatif sayıya bölünce eşitsizlik yön değiştirir (&lt; → &gt;).</p>
      <div class="w-row" style="justify-content:space-between;margin-top:8px">
        <span>Deneme: <b>k = <span id="vk6">3</span></b></span>
        <span class="w-note">L<sub>0</sub> = ${dec(L0)}, hedef ε = ${dec(eps)}</span>
      </div>
      <input type="range" id="rk6" min="0" max="8" step="1" value="3" aria-label="iterasyon sayısı k">
      <svg class="w-chart" id="c6" viewBox="0 0 680 220" role="img" aria-label="İterasyon sayısına göre kısalan aralık çubukları ve hedef çizgisi"></svg>
      <div class="gs-kpi" id="k6"></div>
    </div>
    <div class="w-quote"><b>Soru:</b> L<sub>0</sub> = <b>${dec(L0)}</b> ve hedef <b>ε = ${dec(eps)}</b>. ${dec(L0)} · 0.618<sup>k</sup> &lt; ${dec(eps)} koşulunu sağlayan en küçük tam sayı k kaçtır? <span class="w-note">(ln(${dec(ratio, 4)}) = ${dec(Math.log(ratio), 4)}, ln(0.618) = ${dec(Math.log(R), 4)})</span></div>
    ${qslots(1)}
    <div id="done6"></div>`;

    let kTry = 3;
    function draw() {
      $(el, '#vk6').textContent = kTry;
      const H = 220, L = 12, Rt = 12, T = 18, B = 36, W = fitW($(el, '#c6'), H);
      const N = 8;
      const barW = (W - L - Rt) / (N + 1);
      const Y = (v) => H - B - (v / (L0 * 1.12)) * (H - T - B);
      let g = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
      // ε hedef çizgisi
      const yEps = Y(eps);
      g += `<line x1="${L}" y1="${yEps.toFixed(1)}" x2="${W - Rt}" y2="${yEps.toFixed(1)}" stroke="var(--bad)" stroke-width="1.8" stroke-dasharray="6 4"/>`;
      g += `<text x="${W - Rt}" y="${(yEps - 6).toFixed(1)}" text-anchor="end" style="fill:var(--bad);font-family:var(--mono);font-weight:700;font-size:12px">ε = ${dec(eps)}</text>`;

      for (let j = 0; j <= N; j++) {
        const len = L0 * Math.pow(R, j);
        const bx = L + j * barW + barW * 0.16;
        const bw = barW * 0.68;
        const by = Y(len);
        const bh = H - B - by;
        const under = len < eps;
        const sel = j === kTry;
        const fill = under ? 'var(--good)' : 'var(--acc)';
        g += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1, bh).toFixed(1)}" fill="${fill}" opacity="${sel ? 0.92 : 0.35}" stroke="${sel ? 'var(--ink)' : 'none'}" stroke-width="2" rx="3"/>`;
        g += `<text x="${(bx + bw / 2).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:12px;${sel ? 'fill:var(--ink);font-weight:700' : ''}">k=${j}</text>`;
        if (sel || j === 0 || j === kAns) {
          g += `<text x="${(bx + bw / 2).toFixed(1)}" y="${Math.max(T + 10, by - 6).toFixed(1)}" text-anchor="middle" class="gs-lbl-halo" style="font-family:var(--mono);font-size:11px;fill:${under ? 'var(--good)' : 'var(--ink)'};font-weight:700">${dec(len, 3)}</text>`;
        }
      }
      $(el, '#c6').innerHTML = g;
      const curL = r4(L0 * Math.pow(R, kTry));
      const pass = curL < eps;
      $(el, '#k6').innerHTML = `
        <div><div class="k">k = ${kTry} sonrası uzunluk</div><div class="v ${pass ? 'hi' : 'bad'}">${dec(curL, 4)}</div></div>
        <div><div class="k">Hedef ε</div><div class="v">${dec(eps)}</div></div>
        <div><div class="k">Durum</div><div class="v ${pass ? 'hi' : 'bad'}" style="font-size:15px">${pass ? 'L < ε ✓ yeter' : 'L ≥ ε ✗ yetmez'}</div></div>`;
    }
    $(el, '#rk6').oninput = (e) => { kTry = +e.target.value; draw(); };
    onResize(el, draw);
    draw();

    const notesExtra = M.notes ? ' (Tam değer 4.04; ders notlarında 4.06 yazar, sonuç aynı: <b>5</b>.)' : '';
    chain(el, [kSpec(M, 'k (en küçük tam sayı) =', notesExtra)], () => {
      $(el, '#done6').innerHTML = `<div class="w-callout"><b>Tamam:</b> ${kAns} iterasyon sonunda uzunluk ${dec(L0 * Math.pow(R, kAns), 4)} &lt; ${dec(eps)}. Toplam <b>${kAns + 1}</b> farklı f hesabı yapılacak.</div>`;
    });
  }

  /* ---------------- 7 · Not örneği (Example 4.17 iterasyon oynatıcısı) */
  function s7(el, sc) {
    const M = sc.main;
    const its = M.its;
    const k = M.k;
    const sense = M.fn.sense;

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Example 4.17 (s. 70)' : 'Tam çözüm · Yeni sayılar')}<h2>İterasyon iterasyon: at, yeniden kullan, tabloyu doldur</h2>
    <div class="w-quote"><b>${sense}</b> f(x) = ${M.fn.txt}, &nbsp; ${dec(M.a)} ≤ x ≤ ${dec(M.b)}, &nbsp; ε = ${dec(M.eps)} &nbsp; (k = ${k} iterasyon).</div>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-row">
          <button class="btn primary sm" type="button" id="play7">▶ Otomatik oynat</button>
          <button class="btn ghost sm" type="button" id="rst7">↺ Baştan</button>
        </div>
        <button class="btn ghost sm" type="button" id="zoom7">🔍 Aralığa yakınlaştır</button>
      </div>
      <svg class="w-chart" id="c7" viewBox="0 0 680 245" role="img" aria-label="GSS iterasyon grafiği ve atılan bölgeler"></svg>
      <div class="gs-playbox" id="p7"></div>
    </div>
    <div class="w-tblwrap">
      <table class="w-tbl" id="t7">
        <thead><tr><th>İt</th><th>x<sub>LH</sub></th><th>x<sub>RH</sub></th><th>f(x<sub>LH</sub>)</th><th>f(x<sub>RH</sub>)</th><th>Yeni aralık</th><th>L</th></tr></thead>
        <tbody id="tb7"></tbody>
      </table>
    </div>
    <div id="done7"></div>`;

    let done = 0; // tamamlanan iterasyon sayısı (0..k)
    let zoomed = false;
    let timer = null;
    let lastMsg = '';
    let lastOk = true;

    function stopPlay() {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#play7');
      if (b) b.textContent = '▶ Otomatik oynat';
    }

    function ptLabel(it, side) {
      const i = it.i;
      const nL = 2 * i - 1, nR = 2 * i;
      if (side === 'L') {
        const ref = it.reuse === 'L' ? ` = x<sub>${2 * i - 2}</sub>` : '';
        return `x<sub>${nL}</sub>${ref} = ${dec(it.xL)}`;
      }
      const ref = it.reuse === 'R' ? ` = x<sub>${2 * i - 3}</sub>` : '';
      return `x<sub>${nR}</sub>${ref} = ${dec(it.xR)}`;
    }

    function drawChart() {
      const H = 245, L = 46, Rt = 20, T = 24, B = 42, W = fitW($(el, '#c7'), H);
      const activeIt = done < k ? its[done] : its[k - 1];
      const curA = done < k ? activeIt.a : activeIt.na;
      const curB = done < k ? activeIt.b : activeIt.nb;
      let vx0 = M.a, vx1 = M.b;
      if (zoomed && (curB - curA) < M.L0 * 0.99) {
        const pad = Math.max(0.04, (curB - curA) * 0.25);
        vx0 = Math.max(M.a, curA - pad);
        vx1 = Math.min(M.b, curB + pad);
      }
      const { ymin, ymax } = sampleRange(M.fn.f, vx0, vx1, 100);
      const X = (v) => L + ((v - vx0) / (vx1 - vx0)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - T - B);

      let g = hatchDef('gs-hatch-7');
      // Atılan sol & sağ bölgeler
      if (curA > vx0 + 1e-6) {
        const wL = X(curA) - X(vx0);
        g += `<rect x="${X(vx0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-7)"/>`;
        g += `<rect x="${X(vx0).toFixed(1)}" y="${T}" width="${wL.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.08"/>`;
        if (wL > 44) g += `<text x="${(X(vx0) + wL / 2).toFixed(1)}" y="${T + 16}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:11.5px">atıldı</text>`;
      }
      if (curB < vx1 - 1e-6) {
        const wR = X(vx1) - X(curB);
        g += `<rect x="${X(curB).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="url(#gs-hatch-7)"/>`;
        g += `<rect x="${X(curB).toFixed(1)}" y="${T}" width="${wR.toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.08"/>`;
        if (wR > 44) g += `<text x="${(X(curB) + wR / 2).toFixed(1)}" y="${T + 16}" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:11.5px">atıldı</text>`;
      }

      // Aktif aralık vurgusu
      g += `<rect x="${X(curA).toFixed(1)}" y="${H - B - 6}" width="${Math.max(3, X(curB) - X(curA)).toFixed(1)}" height="6" fill="var(--good)" opacity="0.75" rx="2"/>`;

      // Eksenler
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--line)" stroke-width="1"/>`;
      for (let t = 0; t <= 4; t++) {
        const xv = vx0 + ((vx1 - vx0) * t) / 4;
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 5}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 19}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${dec(xv, 2)}</text>`;
      }
      [ymin + (ymax - ymin) * 0.15, (ymin + ymax) / 2, ymax - (ymax - ymin) * 0.15].forEach((yv) => {
        g += `<text x="${L - 6}" y="${(Y(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 2)}</text>`;
      });

      // Eğri
      g += `<polyline points="${curvePts(M.fn.f, vx0, vx1, X, Y, 150)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;

      if (done < k) {
        const it = its[done];
        const pxL = X(it.xL), pyL = Y(it.fL), pxR = X(it.xR), pyR = Y(it.fR);
        const [lL, lR] = placePair(pxL, 26, pxR, 26, 2, W - 2);
        const nL = 2 * it.i - 1, nR = 2 * it.i;
        g += `<line x1="${pxL.toFixed(1)}" y1="${pyL.toFixed(1)}" x2="${pxL.toFixed(1)}" y2="${H - B}" stroke="var(--c-conf)" stroke-width="1.8" stroke-dasharray="4 3"/>`;
        g += `<line x1="${pxR.toFixed(1)}" y1="${pyR.toFixed(1)}" x2="${pxR.toFixed(1)}" y2="${H - B}" stroke="var(--c-var)" stroke-width="1.8" stroke-dasharray="4 3"/>`;
        if (it.reuse === 'L') g += `<circle cx="${pxL.toFixed(1)}" cy="${pyL.toFixed(1)}" r="10" fill="none" stroke="var(--good)" stroke-width="2.2"/>`;
        if (it.reuse === 'R') g += `<circle cx="${pxR.toFixed(1)}" cy="${pyR.toFixed(1)}" r="10" fill="none" stroke="var(--good)" stroke-width="2.2"/>`;
        g += `<circle cx="${pxL.toFixed(1)}" cy="${pyL.toFixed(1)}" r="5" fill="var(--c-conf)"/>`;
        g += `<circle cx="${pxR.toFixed(1)}" cy="${pyR.toFixed(1)}" r="5" fill="var(--c-var)"/>`;
        g += `<text x="${lL.toFixed(1)}" y="${Math.max(T + 12, pyL - 13).toFixed(1)}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:11.5px">x${subs(nL)}${it.reuse === 'L' ? '↺' : ''}</text>`;
        g += `<text x="${lR.toFixed(1)}" y="${Math.max(T + 12, pyR - 13).toFixed(1)}" text-anchor="middle" class="gs-lbl-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:11.5px">x${subs(nR)}${it.reuse === 'R' ? '↺' : ''}</text>`;
      } else {
        const pxStar = X(M.fn.opt), pyStar = Y(M.fn.f(M.fn.opt));
        g += `<line x1="${pxStar.toFixed(1)}" y1="${pyStar.toFixed(1)}" x2="${pxStar.toFixed(1)}" y2="${H - B}" stroke="var(--good)" stroke-dasharray="4 3" stroke-width="1.8"/>`;
        g += `<circle cx="${pxStar.toFixed(1)}" cy="${pyStar.toFixed(1)}" r="6" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;
        g += `<text x="${Math.min(W - 60, Math.max(L + 55, pxStar)).toFixed(1)}" y="${Math.max(T + 12, pyStar - 10).toFixed(1)}" text-anchor="middle" style="fill:var(--good);font-weight:700;font-size:12px">gerçek x* = ${dec(M.fn.opt, 3)}</text>`;
      }
      g += `<text x="${W - Rt}" y="${T - 7}" text-anchor="end" style="fill:var(--muted);font-family:var(--mono);font-size:11px">${zoomed ? 'Yakın görünüm' : 'Tam aralık'} · L = ${dec(curB - curA, 4)}</text>`;
      $(el, '#c7').innerHTML = g;
    }

    function drawTable() {
      $(el, '#tb7').innerHTML = its.map((it, idx) => {
        const cls = idx === done ? 'gs-tbl-cur' : idx > done ? 'gs-tbl-dim' : '';
        if (idx > done) {
          return `<tr class="${cls}"><td>${ROMAN[idx]}</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`;
        }
        const doneRow = idx < done;
        const cL = it.reuse === 'L' ? 'num hl' : 'num';
        const cR = it.reuse === 'R' ? 'num hl' : 'num';
        return `<tr class="${cls}">
          <td><b>${ROMAN[idx]}</b></td>
          <td class="${cL}">${ptLabel(it, 'L')}</td>
          <td class="${cR}">${ptLabel(it, 'R')}</td>
          <td class="num">${dec(it.fL)}</td>
          <td class="num">${dec(it.fR)}</td>
          <td class="num">${doneRow ? `<b>${ivTxt(it)}</b>` : '?'}</td>
          <td class="num">${doneRow ? dec(it.nL) : '?'}</td>
        </tr>`;
      }).join('');
    }

    function drawPrompt() {
      const box = $(el, '#p7');
      if (done >= k) {
        const last = its[k - 1];
        box.innerHTML = `<div class="w-fb ok" style="margin-top:0">✓ <b>${k} iterasyon tamamlandı.</b> Son belirsizlik aralığı: <b>${ivTxt(last)}</b>, uzunluk <b>${dec(last.nL)} &lt; ${dec(M.eps)}</b>. Gerçek optimum <b>x* = ${dec(M.fn.opt, 3)}</b> bu aralığın içindedir.</div>`;
        $(el, '#done7').innerHTML = `<div class="w-callout"><b>Özet:</b> ${k} iterasyonda yalnızca <b>${k + 1}</b> farklı f(x) hesabı yapıldı (yeşil hücreler önceki iterasyondan aynen alındı).</div>`;
        return;
      }
      $(el, '#done7').innerHTML = '';
      const it = its[done];
      const reuseNote = it.reuse === 'L'
        ? `<span class="gs-badge">↺ Yeniden kullanıldı: x<sub>${2 * it.i - 1}</sub> = x<sub>${2 * it.i - 2}</sub> = ${dec(it.xL)}</span>`
        : it.reuse === 'R'
          ? `<span class="gs-badge">↺ Yeniden kullanıldı: x<sub>${2 * it.i}</sub> = x<sub>${2 * it.i - 3}</sub> = ${dec(it.xR)}</span>`
          : `<span class="w-note">İlk iterasyon: iki nokta da yeni hesaplandı.</span>`;

      box.innerHTML = `
        <div class="w-row" style="justify-content:space-between;margin-bottom:4px">
          <b>İterasyon ${ROMAN[done]} (${done + 1} / ${k}) · Aralık ${done ? ivTxt(its[done - 1]) : `[${dec(it.a)}, ${dec(it.b)}]`}, L = ${dec(it.L)}</b>
          ${reuseNote}
        </div>
        <div style="font-size:14px;margin:4px 0 8px">
          ${ptLabel(it, 'L')} ⇒ <b>f = ${dec(it.fL)}</b> &nbsp;|&nbsp;
          ${ptLabel(it, 'R')} ⇒ <b>f = ${dec(it.fR)}</b>. &nbsp;
          <b>${sense === 'max' ? 'Maksimizasyon' : 'Minimizasyon'}</b> için hangi parça atılır?
        </div>
        <div class="w-row">
          <button class="btn ghost sm" type="button" data-c="left">Sol parçayı at ⇒ (${dec(it.xL)}, ${dec(it.b)}]</button>
          <button class="btn ghost sm" type="button" data-c="right">Sağ parçayı at ⇒ [${dec(it.a)}, ${dec(it.xR)})</button>
        </div>
        <div class="w-fb ${lastOk ? 'ok' : 'bad'}" id="fb7">${lastMsg}</div>`;

      box.querySelectorAll('[data-c]').forEach((btn) => (btn.onclick = () => {
        stopPlay();
        choose(btn.dataset.c === 'left');
      }));
    }

    function choose(pickLeft) {
      if (done >= k) return;
      const it = its[done];
      const cmp = it.fL < it.fR ? '&lt;' : '&gt;';
      if (pickLeft === it.goRight) {
        const nextReuse = done + 1 < k
          ? (its[done + 1].reuse === 'L'
            ? ` Sıradaki iterasyonda <b>x<sub>${2 * (done + 2) - 1}</sub> = x<sub>${2 * (done + 2) - 2}</sub> = ${dec(its[done + 1].xL)}</b> yeniden kullanılır.`
            : ` Sıradaki iterasyonda <b>x<sub>${2 * (done + 2)}</sub> = x<sub>${2 * (done + 2) - 3}</sub> = ${dec(its[done + 1].xR)}</b> yeniden kullanılır.`)
          : '';
        lastOk = true;
        lastMsg = `✓ İterasyon ${ROMAN[done]}: ${it.goRight ? 'sol' : 'sağ'} parça atıldı ⇒ <b>${ivTxt(it)}</b> (L = ${dec(it.nL)}).${nextReuse}`;
        done++;
      } else {
        lastOk = false;
        lastMsg = `✗ ${sense === 'max' ? 'Max' : 'Min'} probleminde f(x<sub>LH</sub>) = ${dec(it.fL)} ${cmp} f(x<sub>RH</sub>) = ${dec(it.fR)}. Daha ${sense === 'max' ? 'büyük' : 'küçük'} değer ${it.goRight ? 'sağda' : 'solda'} olduğu için ${it.goRight ? 'sol parça atılır (x<sub>LH</sub>\'nin solu)' : 'sağ parça atılır (x<sub>RH</sub>\'nin sağı)'}.`;
      }
      renderAll();
    }

    function renderAll() {
      $(el, '#zoom7').textContent = zoomed ? '↔ Tam aralık' : '🔍 Aralığa yakınlaştır';
      drawChart();
      drawTable();
      drawPrompt();
    }

    $(el, '#zoom7').onclick = () => { zoomed = !zoomed; renderAll(); };
    $(el, '#rst7').onclick = () => { stopPlay(); done = 0; lastMsg = ''; lastOk = true; renderAll(); };
    $(el, '#play7').onclick = () => {
      if (timer) { stopPlay(); return; }
      if (done >= k) { done = 0; lastMsg = ''; renderAll(); }
      $(el, '#play7').textContent = '⏸ Duraklat';
      const stepDelay = reducedMotion() ? 650 : 1250;
      const tick = () => {
        if (!el.isConnected || done >= k) { stopPlay(); return; }
        choose(its[done].goRight);
        if (done < k && el.isConnected) timer = setTimeout(tick, stepDelay);
        else stopPlay();
      };
      timer = setTimeout(tick, 350);
    };

    onResize(el, drawChart);
    renderAll();
  }

  /* ---------------- 8 · Sıra sende (2 iterasyon) + Serbest laboratuvar */
  function s8(el, sc) {
    const T = sc.turn;
    const it1 = T.its[0], it2 = T.its[1];
    const sense = T.fn.sense;

    const dec1Mcq = {
      q: `<b>Karar I:</b> Bulduğun f(x<sub>1</sub>) ve f(x<sub>2</sub>) değerlerini karşılaştır (<b>${sense}</b>). İterasyon I sonunda yeni aralık hangisidir?`,
      opts: [`[a, x<sub>2</sub>) — sağ parça atılır`, `(x<sub>1</sub>, b] — sol parça atılır`, `[x<sub>1</sub>, x<sub>2</sub>] — iki uç atılır`],
      ans: it1.goRight ? 1 : 0,
      ex: `f(x<sub>1</sub>) = ${dec(it1.fL)} ${it1.fL < it1.fR ? '&lt;' : '&gt;'} f(x<sub>2</sub>) = ${dec(it1.fR)} (${sense}) ⇒ ${it1.goRight ? 'sol parça atılır' : 'sağ parça atılır'} ⇒ <b>${ivTxt(it1)}</b>, L<sub>1</sub> = ${dec(it1.nL)}.`,
      why: {
        [it1.goRight ? 0 : 1]: `${sense === 'max' ? 'Max' : 'Min'} yönüne dikkat: f değeri daha ${sense === 'max' ? 'büyük' : 'küçük'} olan noktanın tarafı korunur.`,
        2: `İki ucun birden atıldığı [x<sub>1</sub>, x<sub>2</sub>] aralığı GSS kuralı değildir.`,
      },
      optw: 185,
    };

    const dec2Mcq = {
      q: `<b>Karar II:</b> İterasyon II'deki f(x<sub>3</sub>) ve f(x<sub>4</sub>) değerlerini karşılaştır (<b>${sense}</b>). Son belirsizlik aralığı hangisidir?`,
      opts: [`[a<sub>1</sub>, x<sub>4</sub>) — sağ parça atılır`, `(x<sub>3</sub>, b<sub>1</sub>] — sol parça atılır`, `[x<sub>3</sub>, x<sub>4</sub>] — iki uç atılır`],
      ans: it2.goRight ? 1 : 0,
      ex: `f(x<sub>3</sub>) = ${dec(it2.fL)} ${it2.fL < it2.fR ? '&lt;' : '&gt;'} f(x<sub>4</sub>) = ${dec(it2.fR)} (${sense}) ⇒ son aralık <b>${ivTxt(it2)}</b>, uzunluk L<sub>2</sub> = <b>${dec(it2.nL)} &lt; ${dec(T.eps)} ✓</b> (gerçek optimum x* = ${dec(T.fn.opt, 3)}).`,
      why: {
        [it2.goRight ? 0 : 1]: `${sense === 'max' ? 'Max' : 'Min'} yönüne dikkat: f değeri daha ${sense === 'max' ? 'büyük' : 'küçük'} olan noktanın tarafı korunur.`,
        2: `Yalnızca tek bir parça atılır.`,
      },
      optw: 185,
    };

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · 2 iterasyon (notlarda yok)' : 'Sıra sende · 2 iterasyon, yeni sayılar')}<h2>Baştan sona kendin çöz</h2>
    <div class="w-quote"><b>${sense}</b> f(x) = ${T.fn.txt}, &nbsp; ${dec(T.a)} ≤ x ≤ ${dec(T.b)}, &nbsp; hedef <b>ε = ${dec(T.eps)}</b>. <span class="w-note">(r = 0.618, 4 ondalık${T.notInNotes ? ', notlarda yok' : ''})</span></div>
    ${qslots(5)}
    <div id="m8a"></div>
    <p class="w-note" id="w8b">İterasyon II, Karar I doğru cevaplanınca açılır.</p>
    <div id="p8b" hidden>
      <div id="wq6"></div>
      <div id="wq7"></div>
      <div id="m8b" hidden></div>
    </div>
    <div id="done8"></div>

    <details style="margin-top:18px">
      <summary>🧪 Serbest laboratuvar: kendi sayılarınla GSS tablosu üret</summary>
      <div class="w-box" style="margin-top:8px">
        <p class="w-note" style="margin-top:0">Hazır fonksiyonlardan birini seç; a, b ve ε değerlerini değiştirip GSS tablosunu canlı gör (en çok 20 iterasyon).</p>
        <div class="gs-lab">
          <label class="gs-lab-fn">Fonksiyon
            <select id="lfn" aria-label="laboratuvar fonksiyonu">${LAB_FUNCS.map((fn, i) => `<option value="${i}">${fn.label}</option>`).join('')}</select>
          </label>
          <label>Sol uç a<input type="text" inputmode="decimal" id="la" value="-1" aria-label="sol uç a"></label>
          <label>Sağ uç b<input type="text" inputmode="decimal" id="lb" value="0.75" aria-label="sağ uç b"></label>
          <label>Hedef ε<input type="text" inputmode="decimal" id="leps" value="0.25" aria-label="hedef uzunluk epsilon"></label>
        </div>
        <div id="lfb" class="w-fb"></div>
        <svg class="w-chart" id="lc8" viewBox="0 0 680 185" role="img" aria-label="Serbest laboratuvar GSS grafiği"></svg>
        <div id="lout"></div>
      </div>
    </details>`;

    // Sıra: ①–⑤ + Karar I → ⑥⑦ → Karar II (sonraki sorular önceki kararın cevabını göstermesin)
    const specs = turnSpecs(T);
    const st = { q1: 0, q2: 0, m1: false, m2: false };
    const upd = () => {
      $(el, '#p8b').hidden = !st.m1;
      $(el, '#w8b').hidden = st.m1;
      $(el, '#m8b').hidden = st.q2 < 2;
      if (st.q1 === 5 && st.q2 === 2 && st.m1 && st.m2) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> 2 iterasyon sonunda optimum <b>${ivTxt(it2)}</b> aralığında (L = ${dec(it2.nL)} &lt; ${dec(T.eps)}). Gerçek optimum: <b>x* = ${dec(T.fn.opt, 3)}</b>.</div>`;
      }
    };
    specs.forEach((sp, i) => mountQ($(el, '#wq' + (i + 1)), sp, () => { if (i < 5) st.q1++; else st.q2++; upd(); }));
    mountMcq($(el, '#m8a'), dec1Mcq, null, () => { st.m1 = true; upd(); });
    mountMcq($(el, '#m8b'), dec2Mcq, null, () => { st.m2 = true; upd(); });
    upd();

    // Serbest laboratuvar
    function updLab() {
      const idx = +$(el, '#lfn').value;
      const a = num($(el, '#la').value);
      const b = num($(el, '#lb').value);
      const eps = num($(el, '#leps').value);
      const res = labRun(idx, a, b, eps);
      const fb = $(el, '#lfb'), svg = $(el, '#lc8'), out = $(el, '#lout');
      if (res.err) {
        fb.className = 'w-fb bad';
        fb.textContent = res.err;
        svg.innerHTML = '';
        out.innerHTML = '';
        return;
      }
      const lastL = res.its[res.its.length - 1].nL;
      fb.className = res.capped || !res.unimodal ? 'w-fb bad' : 'w-fb ok';
      fb.textContent = (res.capped
        ? `Gereken k = ${res.k} > 20; tablo ilk 20 iterasyonu gösterir.`
        : `k = ${res.k} iterasyon (${res.k + 1} farklı f hesabı) · Son uzunluk L = ${dec(lastL)}${lastL < res.eps ? ` < ${dec(res.eps)} ✓` : ' (4 ondalık yuvarlama yüzünden hedefin tam sınırında)'}`)
        + (res.unimodal ? '' : ' Dikkat: f bu aralıkta unimodal değil, GSS sonucu garantili olmaz.');

      const last = res.its[res.its.length - 1];
      const H = 185, L = 20, Rt = 20, Tp = 18, B = 32, W = fitW(svg, H);
      const { ymin, ymax } = sampleRange(res.fn.f, res.a, res.b, 100);
      const X = (v) => L + ((v - res.a) / (res.b - res.a)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - Tp - B);
      let g = hatchDef('gs-hatch-8');
      if (last.na > res.a) g += `<rect x="${X(res.a).toFixed(1)}" y="${Tp}" width="${(X(last.na) - X(res.a)).toFixed(1)}" height="${H - Tp - B}" fill="url(#gs-hatch-8)"/>`;
      if (last.nb < res.b) g += `<rect x="${X(last.nb).toFixed(1)}" y="${Tp}" width="${(X(res.b) - X(last.nb)).toFixed(1)}" height="${H - Tp - B}" fill="url(#gs-hatch-8)"/>`;
      g += `<rect x="${X(last.na).toFixed(1)}" y="${Tp}" width="${Math.max(3, X(last.nb) - X(last.na)).toFixed(1)}" height="${H - Tp - B}" fill="var(--good)" opacity="0.2"/>`;
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      for (let t = 0; t <= 4; t++) {
        const xv = res.a + ((res.b - res.a) * t) / 4;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(xv, 2)}</text>`;
      }
      g += `<polyline points="${curvePts(res.fn.f, res.a, res.b, X, Y, 140)}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
      g += `<text x="${W - Rt}" y="${Tp - 4}" text-anchor="end" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">Son aralık: ${ivTxt(last)}</text>`;
      svg.innerHTML = g;

      out.innerHTML = `<div class="w-tblwrap" style="margin-top:8px"><table class="w-tbl">
        <thead><tr><th>İt</th><th>x<sub>LH</sub></th><th>x<sub>RH</sub></th><th>f(x<sub>LH</sub>)</th><th>f(x<sub>RH</sub>)</th><th>Yeni aralık</th><th>L</th></tr></thead>
        <tbody>${res.its.map((it, i) => `<tr>
          <td>${ROMAN[i] || (i + 1)}</td>
          <td class="${it.reuse === 'L' ? 'num hl' : 'num'}">${dec(it.xL)}</td>
          <td class="${it.reuse === 'R' ? 'num hl' : 'num'}">${dec(it.xR)}</td>
          <td class="num">${dec(it.fL)}</td>
          <td class="num">${dec(it.fR)}</td>
          <td class="num">${ivTxt(it)}</td>
          <td class="num">${dec(it.nL)}</td>
        </tr>`).join('')}</tbody>
      </table></div>`;
    }

    $(el, '#lfn').addEventListener('change', () => {
      const fn = LAB_FUNCS[+$(el, '#lfn').value] || LAB_FUNCS[0];
      $(el, '#la').value = String(fn.a);
      $(el, '#lb').value = String(fn.b);
      $(el, '#leps').value = String(fn.eps);
      updLab();
    });
    ['#la', '#lb', '#leps'].forEach((id) => $(el, id).addEventListener('input', updLab));
    $(el, 'details').addEventListener('toggle', updLab);
    onResize(el, updLab);
    updLab();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Yönü ve aralığı yaz:</b> Problem <b>max</b> mı <b>min</b> mi? L<sub>0</sub> = b − a hesabında negatif a işaretine dikkat et.</li>
      <li><b>İterasyon sayısını bul:</b> L<sub>0</sub> · 0.618<sup>k</sup> &lt; ε ⇒ k &gt; ln(ε / L<sub>0</sub>) / ln(0.618) (k'yı daima <b>yukarı yuvarla</b>).</li>
      <li><b>İlk iki noktayı hesapla:</b> x<sub>1</sub> = b − 0.618(b − a) (sağdan sola), x<sub>2</sub> = a + 0.618(b − a) (soldan sağa); daima x<sub>1</sub> &lt; x<sub>2</sub>.</li>
      <li><b>Karşılaştır ve tek ucu at:</b> Max'ta f(x<sub>1</sub>) &lt; f(x<sub>2</sub>) ⇒ (x<sub>1</sub>, b], f(x<sub>1</sub>) &gt; f(x<sub>2</sub>) ⇒ [a, x<sub>2</sub>), eşitse [a, x<sub>2</sub>]. Min'de yön tersine döner (notlarda yok, ayna).</li>
      <li><b>Bir noktayı yeniden kullan:</b> Sol atıldı ⇒ eski x<sub>RH</sub> yeni LH olur; sağ atıldı ⇒ eski x<sub>LH</sub> yeni RH olur. Sonuç tek bir nokta değil, bir <b>aralıktır</b>.</li>
    </ol></div>
    <div class="w-row" style="justify-content:space-between"><b>Tuzak testi</b><span id="score9" class="w-note">0 / ${sc.quiz.length} cevaplandı</span></div>
    ${sc.quiz.map((_, i) => `<div id="zq${i + 1}"></div>`).join('')}
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/golden-section">🧮 GSS alıştırması</a>
      <a class="btn ghost" href="#/t/4.5/kavram">✅ 4.5 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 69–71 (Winston 11.5).</p>`;

    const N = sc.quiz.length;
    let ans = 0, right = 0;
    const scr = (ok) => {
      ans++; if (ok) right++;
      $(el, '#score9').innerHTML = ans < N
        ? `${ans} / ${N} cevaplandı · ilk denemede doğru: ${right}`
        : `<b style="color:var(--ink)">İlk denemede ${right} / ${N} doğru</b>${right === N ? ' · hazırsın' : ' · kırmızı olanlara tekrar bak'}`;
    };
    sc.quiz.forEach((z, i) => mountMcq($(el, '#zq' + (i + 1)), z, scr));
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    o = o || {};
    injectStyle();
    let sc = scenario(o.seed || 0);
    let cur = Math.max(0, Math.min(STEPS.length - 1, o.step || 0));
    const seen = new Set();
    host.classList.add('walk');

    function go(i, scroll) {
      cur = Math.max(0, Math.min(STEPS.length - 1, i));
      seen.add(cur);
      const st = STEPS[cur];
      host.innerHTML = `
        <div class="w-bar">
          <div class="w-dots">${STEPS.map((s, j) => `<button class="w-dot ${j === cur ? 'cur' : seen.has(j) ? 'seen' : ''}" type="button" data-j="${j}" title="${j + 1}. ${s.t}" aria-label="Adım ${j + 1}: ${s.t}"></button>`).join('')}</div>
          <span class="w-cnt">${cur + 1} / ${STEPS.length}</span>
        </div>
        ${st.sc ? `<div class="w-scn">${sc.def ? `📘 Sayılar: ${st.nt ? 'ders notu örneği' : 'varsayılan örnek'}` : `🎲 Sayılar: yeni üretildi <span class="seed" title="Bu bağlantı aynı sayıları tekrar açar">#${sc.seed}</span>`}<button class="btn ghost sm" type="button" data-w="renew">🎲 Yeni sayılar</button>${sc.def ? '' : `<button class="btn ghost sm" type="button" data-w="def">📘 ${st.nt ? 'Ders notu örneğine' : 'Varsayılan örneğe'} dön</button>`}</div>` : ''}
        <div class="w-stage"></div>
        <div class="w-nav">
          <button class="btn ghost" type="button" data-w="prev" ${cur === 0 ? 'disabled' : ''}>← Geri</button>
          ${st.sc ? '<button class="btn ghost sm" type="button" data-w="renew">🎲 Bu adım, yeni sayılarla</button>' : ''}
          <button class="btn primary" type="button" data-w="next">${cur === STEPS.length - 1 ? 'Yeni sayılarla baştan ↺' : 'İleri: ' + STEPS[cur + 1].t + ' →'}</button>
        </div>`;
      host.querySelectorAll('.w-dot').forEach((d) => (d.onclick = () => go(+d.dataset.j, true)));
      host.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
        const w = b.dataset.w;
        if (w === 'prev') go(cur - 1, true);
        else if (w === 'next') { if (cur === STEPS.length - 1) { sc = scenario(OR.newSeed()); go(0, true); } else go(cur + 1, true); }
        else if (w === 'renew') { sc = scenario(OR.newSeed()); go(cur, false); }
        else if (w === 'def') { sc = scenario(0); go(cur, false); }
      }));
      RENDER[cur](host.querySelector('.w-stage'), sc);
      if (o.onState) o.onState(cur, sc.seed);
      if (scroll && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        const y = host.getBoundingClientRect().top + window.scrollY - 70;
        if (window.scrollY > y) window.scrollTo(0, Math.max(0, y));
      }
    }
    go(cur, false);
  }

  OR.registerWalk({
    topic: '4.5',
    title: 'Adım adım: Golden Section Search',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: { R, r4, dec, ivTxt, itersNeeded, uncertaintyInterval, goldenGap, bimodalDemo, labRun, LAB_FUNCS, HIDDEN, looksUnimodal, placePair, pointSpecs, kSpec, turnSpecs, notesExample, turnSeed0, genProblem },
  });
})();
