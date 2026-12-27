/* Adım adım interaktif anlatım — 4.6 Kısıtsız NLP: Hessian, gradient search, Newton (ders notu s. 71–75).
   OR.registerWalk({ topic: '4.6', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örnekleri (Ex 4.19, Ex 4.21, Ex 4.22) + adım 8 için temiz min/Newton örnekleri (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücüler yeniden yazılmaz: OR.drills['hessian-classify'].genHess, OR.drills['gradient-search'].gradRun,
   OR.drills['newton-method'].newtonRun çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-unconstrained.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    mi, dec, f2, f4, num, near, clamp, subs, trap, mcq, contour,
    $, kick, frac, reducedMotion, injectStyle,
    mountQ, mountMcq, chain, qslots, mountQuiz, mountTable,
    fitW, onResize, plane, drag, mountWalk,
  } = K;

  const F = (x) => OR.F(x);
  const Z = () => F(0);
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const toN = (q) => (typeof q === 'number' ? q : q.toNumber());
  const isN2 = (q) => F(q).isNice(2);
  const decQ = (q, p = 4) => dec(toN(q), p);
  const par = (v, p = 2) => (v < 0 ? `(${dec(v, p)})` : dec(v, p));
  const vec2 = (v, p = 4) => `(${dec(toN(v[0]), p)}, ${dec(toN(v[1]), p)})`;

  // Güvenli tuzak: yuvarlama toleransına yakın yanlış değerlerde tetiklenmez
  function safeTrap(ans, spTol, v, trTol, msg) {
    if (!Number.isFinite(v)) return null;
    if (Math.abs(v - ans) <= Math.max(0.015, 3.2 * (spTol || 1e-6) + trTol)) return null;
    return trap(ans, v, trTol, msg);
  }

  // ------------------------------------------------------------------ polinom yardımcıları (saf)
  function poly(terms) {
    const m = new Map();
    for (const [c, e] of terms) {
      const k = e.join(',');
      const cur = m.get(k);
      m.set(k, { c: (cur ? cur.c : Z()).add(F(c)), e: e.slice() });
    }
    return [...m.values()].filter((t) => !t.c.isZero());
  }
  const padd = (...ps) => poly(ps.flat().map((t) => [t.c, t.e]));
  const pmul = (p, q) => poly(p.flatMap((a) => q.map((b) => [a.c.mul(b.c), a.e.map((x, j) => x + b.e[j])])));
  const pscale = (p, k) => poly(p.map((t) => [t.c.mul(F(k)), t.e]));
  const pconst = (n, c) => poly([[c, Array(n).fill(0)]]);
  const ppow = (p, k, n) => {
    let r = pconst(n, 1);
    for (let i = 0; i < k; i++) r = pmul(r, p);
    return r;
  };
  const plin = (n, coefs, c0 = 0) => poly(coefs.map((c, j) => [c, Array.from({ length: n }, (_, k) => (k === j ? 1 : 0))]).concat([[c0, Array(n).fill(0)]]));
  const pdiff = (p, i) => poly(p.filter((t) => t.e[i] > 0).map((t) => [t.c.mul(t.e[i]), t.e.map((x, j) => (j === i ? x - 1 : x))]));

  function evalPoly(p, x, y) {
    let s = 0;
    for (const t of p) {
      s += toN(t.c) * Math.pow(x, t.e[0] || 0) * Math.pow(y, t.e[1] || 0);
    }
    return s;
  }

  function plainify(v) {
    if (v === null || v === undefined) return v;
    if (v instanceof OR.Frac) return v.toNumber();
    if (Array.isArray(v)) return v.map(plainify);
    if (typeof v === 'object') {
      const out = {};
      for (const k of Object.keys(v)) out[k] = plainify(v[k]);
      return out;
    }
    return v;
  }

  function pevQ(p, pt) {
    let s = Z();
    for (const t of p) {
      let v = t.c;
      t.e.forEach((k, j) => { for (let q = 0; q < k; q++) v = v.mul(pt[j]); });
      s = s.add(v);
    }
    return s;
  }

  function fmtPoly(p, names) {
    const deg = (t) => t.e.reduce((a, b) => a + b, 0);
    const cmpE = (a, b) => {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    };
    const ts = p.slice().sort((a, b) => deg(b) - deg(a) || cmpE(b.e, a.e));
    if (!ts.length) return '0';
    let out = '';
    ts.forEach((t, idx) => {
      const v = toN(t.c);
      const neg = v < 0;
      const a = Math.abs(v);
      const mono = t.e.map((k, j) => (k === 0 ? '' : names[j] + (k > 1 ? `<sup>${k}</sup>` : ''))).join('');
      const cs = mono && Math.abs(a - 1) < 1e-12 ? '' : dec(a, 4);
      out += idx === 0 ? (neg ? '−' : '') + cs + mono : (neg ? ' − ' : ' + ') + cs + mono;
    });
    return out;
  }

  const quadPoly = (H, c, c0) => poly([
    [H[0][0].div(2), [2, 0]],
    [H[0][1], [1, 1]],
    [H[1][1].div(2), [0, 2]],
    [c[0], [1, 0]],
    [c[1], [0, 1]],
    [c0, [0, 0]],
  ]);

  const XY = ['x', 'y'];
  const X12 = ['x<sub>1</sub>', 'x<sub>2</sub>'];
  const mv = (M, v) => M.map((r) => r[0].mul(v[0]).add(r[1].mul(v[1])));
  const det2 = (M) => M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
  const norm2 = (v) => Math.hypot(toN(v[0]), toN(v[1]));

  // Drill çözücüleri (çağrı anında)
  const runGrad = (H, c, c0, v0, sense, k) => OR.drills['gradient-search'].gradRun(H, c, c0, v0, sense, k);
  const runNewton = (f, x0, k, round) => OR.drills['newton-method'].newtonRun(f, x0, k, !!round);

  // ------------------------------------------------------------------ Adım 2: Hessian / Ex 4.19 (saf)
  const KIND_TR = { min: 'Local minimum', max: 'Local maximum', saddle: 'Saddle point' };

  function hessNotes419() {
    const x = plin(2, [1, 0]), y = plin(2, [0, 1]);
    const f = padd(pmul(x, x), pscale(pmul(pmul(x, x), y), -1), ppow(padd(y, pconst(2, 1)), 2, 2));
    const fx = pdiff(f, 0), fy = pdiff(f, 1);
    const H = [[pdiff(fx, 0), pdiff(fx, 1)], [pdiff(fy, 0), pdiff(fy, 1)]];
    // Notlardaki sıra: (0, -1), (2, 1), (-2, 1)
    const rawPts = [[F(0), F(-1)], [F(2), F(1)], [F(-2), F(1)]];
    const pts = rawPts.map((p) => {
      const h = H.map((r) => r.map((q) => pevQ(q, p)));
      const d = det2(h);
      const kind = d.lt(0) ? 'saddle' : h[0][0].gt(0) ? 'min' : 'max';
      return { p, h, det: d, kind };
    });
    return {
      f, fx, fy, H, pts, fam: 'F1', notes: true,
      fTxt: 'x<sup>2</sup> − x<sup>2</sup>y + (y + 1)<sup>2</sup>',
      fxTxt: '2x − 2xy = 2x(1 − y)',
      fyTxt: '−x<sup>2</sup> + 2(y + 1)',
      solveNote: 'f<sub>x</sub> = 2x(1 − y) = 0 ⇒ <b>x = 0</b> veya <b>y = 1</b>. x = 0 için 2(y + 1) = 0 ⇒ y = −1. y = 1 için −x<sup>2</sup> + 4 = 0 ⇒ x = 2 veya x = −2.',
    };
  }

  function genHessWalk(r) {
    const gen = OR.drills['hessian-classify'].genHess;
    for (let t = 0; t < 200; t++) {
      const fam = r.pick(['F1', 'F1', 'F2', 'F3']);
      const inst = gen(r, fam);
      if (!inst || inst.pts.length < 2) continue;
      if (!inst.pts.every((q) => [...q.p, ...q.h.flat(), q.det].every(isN2))) continue;
      if (inst.pts.some((q) => Math.abs(toN(q.p[0])) > 4 || Math.abs(toN(q.p[1])) > 4)) continue;
      const kinds = new Set(inst.pts.map((q) => q.kind));
      if (kinds.size < 2) continue;
      const fTxt = fmtPoly(inst.f, XY);
      const fxTxt = fmtPoly(inst.fx, XY);
      const fyTxt = fmtPoly(inst.fy, XY);
      const solveNote = `f<sub>x</sub> = ${fxTxt} = 0 ve f<sub>y</sub> = ${fyTxt} = 0 sisteminin reel çözümleri: ${inst.pts.map((q) => `<b>${vec2(q.p, 2)}</b>`).join(', ')}.`;
      return Object.assign({}, inst, { notes: false, fTxt, fxTxt, fyTxt, solveNote });
    }
    return hessNotes419();
  }

  function hessStatMcq(rs, H) {
    const good = H.pts.map((q) => vec2(q.p, 2)).join(', ');
    const opts = [good];
    const why = {};
    // Distractor 1: tek nokta (diğerlerini kaçırma)
    const d1 = vec2(H.pts[0].p, 2);
    if (!opts.includes(d1)) {
      why[opts.length] = 'Çarpanlardan yalnızca birini aldın; f<sub>x</sub> = 0 ve f<sub>y</sub> = 0 sisteminin tüm reel köklerini yazmalısın.';
      opts.push(d1);
    }
    // Distractor 2: işaret hatası (y veya x ters)
    const d2 = H.pts.map((q) => `(${dec(-toN(q.p[0]), 2)}, ${dec(-toN(q.p[1]), 2)})`).join(', ');
    if (!opts.includes(d2)) {
      why[opts.length] = 'Koordinat işaretleri ters: bulduğun noktaları f<sub>x</sub> = 0 ve f<sub>y</sub> = 0 denklemlerinde yerine koyup sıfırladığını kontrol et.';
      opts.push(d2);
    }
    // Distractor 3: köklerden biri eksik veya eksenler yer değiştirmiş
    const d3 = H.pts.map((q) => `(${dec(toN(q.p[1]), 2)}, ${dec(toN(q.p[0]), 2)})`).join(', ');
    if (!opts.includes(d3)) {
      why[opts.length] = 'x ve y koordinatları yer değiştirmiş görünüyor; noktalar (x, y) sırasıyla yazılır.';
      opts.push(d3);
    }
    // Yedek distractor
    const fallbacks = [
      H.pts.slice(0, -1).map((q) => vec2(q.p, 2)).join(', '),
      '(0, 0), (1, 1)',
      '(0, 1), (1, −1)',
    ];
    for (const fb of fallbacks) {
      if (opts.length >= 4) break;
      if (fb && !opts.includes(fb)) {
        why[opts.length] = 'Bu noktalar ∇f(x, y) = (0, 0) koşulunu birlikte sağlamıyor.';
        opts.push(fb);
      }
    }
    return mcq(
      rs,
      `f<sub>x</sub> = ${H.fxTxt} = 0 ve f<sub>y</sub> = ${H.fyTxt} = 0 denklemlerini sağlayan tüm <b>stationary point</b>'ler hangileridir?`,
      opts,
      0,
      H.solveNote,
      why
    );
  }

  function hessTableSpec(H) {
    return {
      head: ['Nokta (x, y)', 'f<sub>xx</sub>', 'f<sub>xy</sub>', 'f<sub>yy</sub>', 'det H'],
      hint: 'H(x, y) içindeki ikinci kısmi türevleri noktada hesapla; det H = f<sub>xx</sub>·f<sub>yy</sub> − (f<sub>xy</sub>)<sup>2</sup>.',
      rows: H.pts.map((q, i) => {
        const pTxt = vec2(q.p, 2);
        const h11 = toN(q.h[0][0]), h12 = toN(q.h[0][1]), h22 = toN(q.h[1][1]), d = toN(q.det);
        const detPlus = h11 * h22 + h12 * h12;
        const detNoSq = h11 * h22 - h12;
        return [
          `<b>${pTxt}</b>`,
          {
            ans: h11, tol: 0.01, show: dec(h11, 2), aria: `nokta ${i + 1} fxx`,
            hint: `f<sub>xx</sub> = ${fmtPoly(H.H[0][0], XY)} ifadesinde noktayı yerine koy.`,
            traps: [safeTrap(h11, 0.01, -h11, 0.01, 'f<sub>xx</sub> işaretini kontrol et.')].filter(Boolean),
          },
          {
            ans: h12, tol: 0.01, show: dec(h12, 2), aria: `nokta ${i + 1} fxy`,
            hint: `f<sub>xy</sub> = ${fmtPoly(H.H[0][1], XY)} ifadesinde noktayı yerine koy.`,
            traps: [safeTrap(h12, 0.01, -h12, 0.01, 'f<sub>xy</sub> işaretini kontrol et.')].filter(Boolean),
          },
          {
            ans: h22, tol: 0.01, show: dec(h22, 2), aria: `nokta ${i + 1} fyy`,
            hint: `f<sub>yy</sub> = ${fmtPoly(H.H[1][1], XY)} ifadesinde noktayı yerine koy.`,
            traps: [safeTrap(h22, 0.01, -h22, 0.01, 'f<sub>yy</sub> işaretini kontrol et.')].filter(Boolean),
          },
          {
            ans: d, tol: 0.01, show: dec(d, 2), aria: `nokta ${i + 1} det H`,
            hint: 'det H = f<sub>xx</sub>·f<sub>yy</sub> − (f<sub>xy</sub>)<sup>2</sup> formülünü uygula.',
            traps: [
              safeTrap(d, 0.01, detPlus, 0.01, 'Determinantta f<sub>xy</sub><sup>2</sup> toplanmaz, çıkarılır: f<sub>xx</sub>·f<sub>yy</sub> − f<sub>xy</sub><sup>2</sup>.'),
              safeTrap(d, 0.01, -d, 0.01, 'det H işaretini ters aldın: önce köşegen çarpımı f<sub>xx</sub>·f<sub>yy</sub>, sonra − f<sub>xy</sub><sup>2</sup>.'),
              safeTrap(d, 0.01, detNoSq, 0.01, 'f<sub>xy</sub>·f<sub>yx</sub> = (f<sub>xy</sub>)<sup>2</sup> olmalı; kare almayı unuttun.'),
            ].filter(Boolean),
          },
        ];
      }),
    };
  }

  function hessClassMcqs(rs, H) {
    return H.pts.map((q) => {
      const pTxt = vec2(q.p, 2);
      const d = toN(q.det), fxx = toN(q.h[0][0]);
      const ans = q.kind === 'min' ? 0 : q.kind === 'max' ? 1 : 2;
      const ex = q.kind === 'saddle'
        ? `det H = ${dec(d, 2)} &lt; 0 ⇒ H indefinite ⇒ <b>${pTxt} bir saddle point</b> (local extremum değil).`
        : `det H = ${dec(d, 2)} &gt; 0 ve f<sub>xx</sub> = ${dec(fxx, 2)} ${q.kind === 'min' ? '&gt; 0 ⇒ H positive definite ⇒ <b>local minimum</b>' : '&lt; 0 ⇒ H negative definite ⇒ <b>local maximum</b>'}.`;
      const why = {};
      if (ans !== 0) {
        why[0] = q.kind === 'saddle'
          ? 'Local min için det H &gt; 0 ve f<sub>xx</sub> &gt; 0 gerekir; burada det H negatif.'
          : 'det H &gt; 0 ama f<sub>xx</sub> negatif; bu koşul local minimum değil, diğer ekstremum türünü verir.';
      }
      if (ans !== 1) {
        why[1] = q.kind === 'saddle'
          ? 'Local max için det H &gt; 0 ve f<sub>xx</sub> &lt; 0 gerekir; burada det H negatif.'
          : 'det H &gt; 0 ve f<sub>xx</sub> pozitif; negative definite değil, positive definite.';
      }
      if (ans !== 2) {
        why[2] = 'Saddle point için det H &lt; 0 gerekir; burada det H pozitif.';
      }
      return mcq(rs, `Hessian testine göre <b>${pTxt}</b> noktası nedir?`, ['Local minimum', 'Local maximum', 'Saddle point'], ans, ex, why, { optw: 160 });
    });
  }

  // ------------------------------------------------------------------ Adım 4 & 5: Gradient Search / Ex 4.21 (saf)
  function gradNotes421() {
    const H = [[F(-2), Z()], [Z(), F(-2)]];
    const c = [F(6), F(4)];
    const c0 = F(-13);
    const v0 = [F(1), F(1)];
    const run = runGrad(H, c, c0, v0, 'max', 1);
    const f = quadPoly(H, c, c0);
    return {
      H, c, c0, v0, sense: 'max', xs: [F(3), F(2)], run, f,
      fTxt: '−(x<sub>1</sub> − 3)<sup>2</sup> − (x<sub>2</sub> − 2)<sup>2</sup>',
      fx1Txt: '−2(x<sub>1</sub> − 3)',
      fx2Txt: '−2(x<sub>2</sub> − 2)',
      iso: true, notes: true,
    };
  }

  function genGradWalk(r, sensePref, preferNonIso) {
    for (let t = 0; t < 4000; t++) {
      const sense = sensePref || r.pick(['max', 'min']);
      const s = sense === 'max' ? -1 : 1;
      const iso = !preferNonIso && r.chance(0.45);
      let H;
      if (iso) {
        const a = 2 * r.int(1, 2);
        H = [[F(s * a), Z()], [Z(), F(s * a)]];
      } else {
        const a = 2 * r.int(1, 3), b = 2 * r.int(1, 3), off = r.pick([0, 0, -1, 1, -2, 2]);
        if (a * b - off * off <= 0) continue;
        if (a === b && off === 0) continue;
        H = [[F(s * a), F(s * off)], [F(s * off), F(s * b)]];
      }
      const xs = [F(r.int(-2, 3)), F(r.int(-2, 3))];
      const c = mv(H, xs).map((q) => q.neg());
      if (c.some((q) => !q.isInt())) continue;
      const v0 = [F(r.int(-2, 3)), F(r.int(-2, 3))];
      if (v0[0].eq(xs[0]) && v0[1].eq(xs[1])) continue;
      const c0 = F(r.int(-4, 8));
      const run = runGrad(H, c, c0, v0, sense, 1);
      if (!run.its.length) continue;
      const it = run.its[0];
      if (it.g[0].isZero() || it.g[1].isZero()) continue;
      if (it.g.some((q) => q.abs().gt(20)) || it.alpha.abs().gt(150)) continue;
      if (![...it.g, it.alpha, it.beta, it.gam, it.t, ...it.nv, it.fnv, ...run.gEnd].every(isN2)) continue;
      if (it.t.lt(F('0.1')) || it.t.gt(F('2'))) continue;
      if (Math.abs(toN(it.nv[0])) > 5 || Math.abs(toN(it.nv[1])) > 5) continue;
      if (preferNonIso && run.gEnd.every((q) => q.isZero())) continue;
      const f = quadPoly(H, c, c0);
      return {
        H, c, c0, v0, sense, xs, run, f,
        fTxt: fmtPoly(f, X12),
        fx1Txt: fmtPoly(pdiff(f, 0), X12),
        fx2Txt: fmtPoly(pdiff(f, 1), X12),
        iso, notes: false,
      };
    }
    return gradNotes421();
  }

  function gradStepSpecs(G, includeEndGrad) {
    const it = G.run.its[0];
    const g1 = toN(it.g[0]), g2 = toN(it.g[1]);
    const tStar = toN(it.t);
    const v0x = toN(it.v[0]), v0y = toN(it.v[1]);
    const v1x = toN(it.nv[0]), v1y = toN(it.nv[1]);
    const sgn = G.sense === 'max' ? '+' : '−';
    const mul = G.sense === 'max' ? 1 : -1;
    const al = toN(it.alpha), be = toN(it.beta), ga = toN(it.gam);
    const phiTxt = fmtPoly(poly([[al, [2]], [be, [1]], [ga, [0]]]), ['t']);
    const dphiTxt = fmtPoly(poly([[2 * al, [1]], [be, [0]]]), ['t']);

    const specs = [
      {
        label: `① ∂f/∂x<sub>1</sub>${vec2(it.v, 2)} =`,
        aria: 'başlangıç noktasında x1 kısmi türevi',
        ans: g1, tol: 0.01, show: dec(g1, 2),
        sol: `∂f/∂x₁ = ${G.fx1Txt} ⇒ ${dec(g1, 2)}`,
        ok: `∂f/∂x₁(v₀) = ${dec(g1, 2)}`,
        hint: `∂f/∂x₁ = ${G.fx1Txt} ifadesinde başlangıç noktasını yerine koy.`,
        traps: [safeTrap(g1, 0.01, -g1, 0.01, 'İşaret hatası: kısmi türevde eksi işaretini kontrol et.')].filter(Boolean),
      },
      {
        label: `② ∂f/∂x<sub>2</sub>${vec2(it.v, 2)} =`,
        aria: 'başlangıç noktasında x2 kısmi türevi',
        ans: g2, tol: 0.01, show: dec(g2, 2),
        sol: `∂f/∂x₂ = ${G.fx2Txt} ⇒ ${dec(g2, 2)}`,
        ok: `∂f/∂x₂(v₀) = ${dec(g2, 2)}`,
        hint: `∂f/∂x₂ = ${G.fx2Txt} ifadesinde başlangıç noktasını yerine koy.`,
        traps: [safeTrap(g2, 0.01, -g2, 0.01, 'İşaret hatası: kısmi türevde eksi işaretini kontrol et.')].filter(Boolean),
      },
      {
        label: `③ En iyi adım boyu t<sub>0</sub>* (φ(t) = ${phiTxt} için φ'(t) = 0, t ≥ 0) =`,
        aria: 'en iyi adım boyu t0',
        ans: tStar, tol: 0.006, show: dec(tStar, 2),
        sol: `φ'(t) = ${dphiTxt} = 0 ⇒ t₀* = ${dec(tStar, 2)} (> 0 ✓)`,
        ok: `t₀* = ${dec(tStar, 2)}`,
        hint: `φ'(t) = ${dphiTxt} = 0 denklemini çöz; t ≥ 0 çıkmalı.`,
        traps: [
          safeTrap(tStar, 0.006, -tStar, 0.01, 'Adım boyu negatif olamaz (t ≥ 0); işaretleri tekrar kontrol et.'),
          safeTrap(tStar, 0.006, 2 * tStar, 0.01, 't² teriminin türevinde 2 katsayısını unuttun: (αt²)\' = 2αt.'),
          safeTrap(tStar, 0.006, 1 / tStar, 0.01, 'Pay ile paydayı ters böldün: φ\'(t) = 2αt + β = 0 ⇒ t = −β / (2α).'),
        ].filter(Boolean),
      },
      {
        label: `④ Yeni nokta v<sub>1</sub> = v<sub>0</sub> ${sgn} t<sub>0</sub>*·∇f(v<sub>0</sub>) için x<sub>1</sub> =`,
        aria: 'yeni nokta v1 x1 koordinatı',
        ans: v1x, tol: 0.01, show: dec(v1x, 2),
        sol: `${dec(v0x, 2)} ${sgn} ${dec(tStar, 2)}·(${dec(g1, 2)}) = ${dec(v1x, 2)}`,
        ok: `v₁ için x₁ = ${dec(v1x, 2)}`,
        hint: `${G.sense === 'max' ? 'Max için +∇f' : 'Min için −∇f'} yönünde t₀* kadar ilerle: x₁ = v₀₁ ${sgn} t₀*·g₁.`,
        traps: [
          safeTrap(v1x, 0.01, v0x - mul * tStar * g1, 0.01, `${G.sense === 'max' ? 'Max probleminde +∇f' : 'Min probleminde −∇f'} kullanılır; yön işaretini ters aldın.`),
          safeTrap(v1x, 0.01, mul * tStar * g1, 0.01, 'Başlangıç koordinatını eklemeyi unuttun; yalnızca yer değiştirmeyi yazdın.'),
          safeTrap(v1x, 0.01, v0x + mul * g1, 0.01, 'Gradyanı adım boyu t₀* ile çarpmayı unuttun.'),
        ].filter(Boolean),
      },
      {
        label: `⑤ Yeni nokta v<sub>1</sub> için x<sub>2</sub> =`,
        aria: 'yeni nokta v1 x2 koordinatı',
        ans: v1y, tol: 0.01, show: dec(v1y, 2),
        sol: `${dec(v0y, 2)} ${sgn} ${dec(tStar, 2)}·(${dec(g2, 2)}) = ${dec(v1y, 2)}`,
        ok: `v₁ için x₂ = ${dec(v1y, 2)}`,
        hint: `${G.sense === 'max' ? 'Max için +∇f' : 'Min için −∇f'} yönünde t₀* kadar ilerle: x₂ = v₀₂ ${sgn} t₀*·g₂.`,
        traps: [
          safeTrap(v1y, 0.01, v0y - mul * tStar * g2, 0.01, `${G.sense === 'max' ? 'Max probleminde +∇f' : 'Min probleminde −∇f'} kullanılır; yön işaretini ters aldın.`),
          safeTrap(v1y, 0.01, mul * tStar * g2, 0.01, 'Başlangıç koordinatını eklemeyi unuttun; yalnızca yer değiştirmeyi yazdın.'),
          safeTrap(v1y, 0.01, v0y + mul * g2, 0.01, 'Gradyanı adım boyu t₀* ile çarpmayı unuttun.'),
        ].filter(Boolean),
      },
    ];

    if (includeEndGrad) {
      const e1 = toN(G.run.gEnd[0]), e2 = toN(G.run.gEnd[1]);
      specs.push(
        {
          label: `⑥ Durma kontrolü: ∂f/∂x<sub>1</sub>(v<sub>1</sub>) =`,
          aria: 'v1 noktasında x1 kısmi türevi',
          ans: e1, tol: 0.01, show: dec(e1, 2),
          sol: `∂f/∂x₁${vec2(it.nv, 2)} = ${dec(e1, 2)}`,
          ok: `∂f/∂x₁(v₁) = ${dec(e1, 2)}`,
          hint: `Yeni nokta v₁ koordinatlarını ∂f/∂x₁ = ${G.fx1Txt} içine koy.`,
          traps: [safeTrap(e1, 0.01, g1, 0.01, 'Bu v₀ noktasındaki türev; v₁ noktasında yeniden hesaplamalısın.')].filter(Boolean),
        },
        {
          label: `⑦ Durma kontrolü: ∂f/∂x<sub>2</sub>(v<sub>1</sub>) =`,
          aria: 'v1 noktasında x2 kısmi türevi',
          ans: e2, tol: 0.01, show: dec(e2, 2),
          sol: `∂f/∂x₂${vec2(it.nv, 2)} = ${dec(e2, 2)}`,
          ok: `∂f/∂x₂(v₁) = ${dec(e2, 2)}`,
          hint: `Yeni nokta v₁ koordinatlarını ∂f/∂x₂ = ${G.fx2Txt} içine koy.`,
          traps: [safeTrap(e2, 0.01, g2, 0.01, 'Bu v₀ noktasındaki türev; v₁ noktasında yeniden hesaplamalısın.')].filter(Boolean),
        }
      );
    }
    return specs;
  }

  function gradStopMcq(rs, G) {
    const gEnd = G.run.gEnd;
    const gn = norm2(gEnd);
    const stop = gn < 0.01;
    const v1Txt = vec2(G.run.vEnd, 2);
    const gTxt = vec2(gEnd, 2);
    const sgn = G.sense === 'max' ? '+∇f' : '−∇f';
    const ex = stop
      ? `∇f${v1Txt} = ${gTxt}, ‖∇f‖ = ${dec(gn, 2)} &lt; 0.01 ⇒ <b>algoritma durur</b>. f ${G.sense === 'max' ? 'concave' : 'convex'} olduğundan v* = ${v1Txt} global ${G.sense === 'max' ? 'maximum' : 'minimum'}, f(v*) = ${decQ(G.run.its[0].fnv, 2)}.`
      : `∇f${v1Txt} = ${gTxt}, ‖∇f‖ ≈ ${dec(gn, 2)} ≥ 0.01 ⇒ <b>devam edilir</b>. Yeni iterasyonda ${v1Txt} noktasından ${sgn} yönünde yeni bir line search yapılır (gerçek optimum x* = ${vec2(G.xs, 2)}).`;
    return mcq(
      rs,
      `Durma ölçütü ‖∇f(v<sub>1</sub>)‖ &lt; 0.01 için algoritma ne yapmalı? (∇f(v<sub>1</sub>) = ${gTxt})`,
      [
        'Dur: v₁ durağan noktaya yeterince yakın',
        `Devam et: v₁ noktasından ${sgn} yönünde yeni iterasyon yap`,
        `Yalnız f(v₁) = 0 çıkarsa dur, yoksa devam et`,
      ],
      stop ? 0 : 1,
      ex,
      {
        [stop ? 1 : 0]: stop
          ? '‖∇f(v₁)‖ eşik değerin (0.01) altında; artık hareket etmeye gerek yok.'
          : '‖∇f(v₁)‖ hâlâ 0.01 eşiğinden büyük; henüz durağan noktada değiliz.',
        2: 'Durma ölçütü fonksiyon değeri f(v) değil, gradyan normu ‖∇f(v)‖ değeridir.',
      },
      { optw: 220 }
    );
  }

  // ------------------------------------------------------------------ Adım 6: Zigzag (saf, notlarda yok)
  // min f(x1, x2) = x1² + a·x2², v0 = (3, 1)
  function zigzagRun(a, k) {
    const H = [[F(2), Z()], [Z(), F(2 * a)]];
    const c = [Z(), Z()];
    const v0 = [F(3), F(1)];
    const run = runGrad(H, c, Z(), v0, 'min', k);
    const pts = [[3, 1]].concat(run.its.map((it) => [toN(it.nv[0]), toN(it.nv[1])]));
    const fvals = [9 + a].concat(run.its.map((it) => toN(it.fnv)));
    const grads = [[6, 2 * a]].concat(run.its.map((it, idx) => {
      const p = pts[idx + 1];
      return [2 * p[0], 2 * a * p[1]];
    }));
    return { a, k, pts, fvals, grads, run };
  }

  // ------------------------------------------------------------------ Adım 7 & 8: Newton (saf)
  function newtonNotes422() {
    const x = plin(2, [1, 0]), y = plin(2, [0, 1]);
    const f = padd(ppow(padd(x, pconst(2, 1)), 4, 2), pmul(x, y), ppow(padd(y, pconst(2, 1)), 4, 2));
    const x0 = [F(0), F(1)];
    const run = runNewton(f, x0, 1, false);
    const st = run.its[0];
    return {
      type: 'quartic', f, x0, run, sense: 'min', names: XY, notes: true, places: 4,
      fTxt: '(x + 1)<sup>4</sup> + xy + (y + 1)<sup>4</sup>',
      gxTxt: '4(x + 1)<sup>3</sup> + y',
      gyTxt: 'x + 4(y + 1)<sup>3</sup>',
      hxxTxt: '12(x + 1)<sup>2</sup>',
      hxyTxt: '1',
      hyyTxt: '12(y + 1)<sup>2</sup>',
      detH: det2(st.H),
    };
  }

  function genNewtonQuartic(r) {
    const x = plin(2, [1, 0]), y = plin(2, [0, 1]);
    for (let t = 0; t < 3000; t++) {
      const a = r.int(-1, 1), b = r.int(-1, 1), k = r.pick([1, -1, 2, -2]);
      const base = padd(ppow(padd(x, pconst(2, a)), 4, 2), pscale(pmul(x, y), k), ppow(padd(y, pconst(2, b)), 4, 2));
      const x0 = [F(r.int(-1, 1)), F(r.int(-1, 2))];
      if (x0[0].add(a).isZero() || x0[1].add(b).isZero()) continue;
      const d0 = [F(r.int(-3, 3)).div(2), F(r.int(-3, 3)).div(2)];
      if (d0[0].isZero() || d0[1].isZero()) continue;
      const g0 = [0, 1].map((i) => pevQ(pdiff(base, i), x0));
      const H0 = [0, 1].map((i) => [0, 1].map((j) => pevQ(pdiff(pdiff(base, i), j), x0)));
      if (det2(H0).le(0) || H0[0][0].le(0)) continue;
      const c = mv(H0, d0).map((q, i) => q.add(g0[i]).neg());
      if (c.some((q) => !q.isInt() || q.abs().gt(24))) continue;
      const f = padd(base, plin(2, c));
      const run = runNewton(f, x0, 1, false);
      const st = run.its[0];
      if (st.g.some((q) => q.isZero())) continue;
      if (![...st.g, ...st.H.flat(), ...st.dx, ...st.nx, ...run.gEnd].every(isN2)) continue;
      if (!(norm2(run.gEnd) < norm2(st.g) * 0.6)) continue;
      const shift = (nm, sh) => (sh === 0 ? nm : `(${nm} ${sh < 0 ? '−' : '+'} ${Math.abs(sh)})`);
      const lin = (q, nm) => (q.isZero() ? '' : `${q.lt(0) ? ' − ' : ' + '}${q.abs().eq(1) ? '' : decQ(q.abs(), 2)}${nm}`);
      const fTxt = `${shift('x', a)}<sup>4</sup> ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}xy + ${shift('y', b)}<sup>4</sup>${lin(c[0], 'x')}${lin(c[1], 'y')}`;
      const gxTxt = `4${shift('x', a)}<sup>3</sup> ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}y${c[0].isZero() ? '' : (c[0].lt(0) ? ' − ' : ' + ') + decQ(c[0].abs(), 2)}`;
      const gyTxt = `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}x + 4${shift('y', b)}<sup>3</sup>${c[1].isZero() ? '' : (c[1].lt(0) ? ' − ' : ' + ') + decQ(c[1].abs(), 2)}`;
      return {
        type: 'quartic', f, x0, run, sense: 'min', names: XY, notes: false, places: 2,
        fTxt, gxTxt, gyTxt,
        hxxTxt: `12${shift('x', a)}<sup>2</sup>`,
        hxyTxt: dec(k, 2),
        hyyTxt: `12${shift('y', b)}<sup>2</sup>`,
        detH: det2(st.H),
      };
    }
    return newtonNotes422();
  }

  function turnGradSeed0() {
    // min f(x1, x2) = x1² + 3x2² − 2x1 − 6x2 + 5, v0 = (4, 2) (notlarda yok)
    // ∇f(4, 2) = (6, 6), d = (-6, -6), φ(t) = 144t² − 72t + 13, t* = 0.25, v1 = (2.5, 0.5), ∇f(v1) = (3, -3)
    const H = [[F(2), Z()], [Z(), F(6)]];
    const c = [F(-2), F(-6)];
    const c0 = F(5);
    const v0 = [F(4), F(2)];
    const run = runGrad(H, c, c0, v0, 'min', 1);
    const f = quadPoly(H, c, c0);
    return {
      H, c, c0, v0, sense: 'min', xs: [F(1), F(1)], run, f,
      fTxt: fmtPoly(f, X12),
      fx1Txt: fmtPoly(pdiff(f, 0), X12),
      fx2Txt: fmtPoly(pdiff(f, 1), X12),
      iso: false, notes: false, notInNotes: true,
    };
  }

  function turnNewtonSeed0() {
    // min f(x1, x2) = 2x1² + 2x1x2 + x2² − 10x1 − 6x2 + 15, x0 = (0, 2) (notlarda yok)
    // ∇f(0, 2) = (-6, -2), H = [[4, 2], [2, 2]], det H = 4, Δx = (2, -1), x1 = (2, 1), ∇f(2, 1) = (0, 0)
    const H = [[F(4), F(2)], [F(2), F(2)]];
    const c = [F(-10), F(-6)];
    const c0 = F(15);
    const f = quadPoly(H, c, c0);
    const x0 = [F(0), F(2)];
    const run = runNewton(f, x0, 1, false);
    return {
      type: 'quad', f, x0, run, sense: 'min', names: X12, notes: false, notInNotes: true, places: 2,
      fTxt: fmtPoly(f, X12),
      gxTxt: fmtPoly(pdiff(f, 0), X12),
      gyTxt: fmtPoly(pdiff(f, 1), X12),
      hxxTxt: '4', hxyTxt: '2', hyyTxt: '2',
      detH: det2(H),
    };
  }

  function genNewtonQuadWalk(r) {
    for (let t = 0; t < 3000; t++) {
      const sense = r.pick(['min', 'max']);
      const s = sense === 'max' ? -1 : 1;
      const a = 2 * r.int(1, 3), b = 2 * r.int(1, 3), off = r.pick([-2, -1, 1, 2]);
      if (a * b - off * off <= 0) continue;
      const H = [[F(s * a), F(s * off)], [F(s * off), F(s * b)]];
      const xs = [F(r.int(-2, 3)), F(r.int(-2, 3))];
      const c = mv(H, xs).map((q) => q.neg());
      const f = quadPoly(H, c, F(r.int(-4, 8)));
      const x0 = [F(r.int(-2, 3)), F(r.int(-2, 3))];
      if (x0[0].eq(xs[0]) && x0[1].eq(xs[1])) continue;
      if (x0[0].isZero() && x0[1].isZero()) continue;
      const run = runNewton(f, x0, 1, false);
      const st = run.its[0];
      if (st.g.some((q) => q.isZero()) || st.dx.some((q) => q.isZero())) continue;
      if (![...st.g, ...st.H.flat(), ...st.dx, ...st.nx, ...run.gEnd].every(isN2)) continue;
      if (st.g.some((q) => q.abs().gt(24))) continue;
      return {
        type: 'quad', f, x0, run, sense, names: X12, notes: false, notInNotes: false, places: 2,
        fTxt: fmtPoly(f, X12),
        gxTxt: fmtPoly(pdiff(f, 0), X12),
        gyTxt: fmtPoly(pdiff(f, 1), X12),
        hxxTxt: decQ(H[0][0], 2),
        hxyTxt: decQ(H[0][1], 2),
        hyyTxt: decQ(H[1][1], 2),
        detH: det2(H),
      };
    }
    return turnNewtonSeed0();
  }

  function newtonTableSpec(N) {
    const st = N.run.its[0];
    const [n1, n2] = N.names;
    const g1 = toN(st.g[0]), g2 = toN(st.g[1]);
    const h11 = toN(st.H[0][0]), h12 = toN(st.H[0][1]), h22 = toN(st.H[1][1]);
    return {
      head: [`∂f/∂${n1}`, `∂f/∂${n2}`, `H<sub>11</sub>`, `H<sub>12</sub>`, `H<sub>22</sub>`],
      hint: `x⁽⁰⁾ = ${vec2(N.x0, 2)} noktasını ∇f ve H ifadelerinde yerine koy.`,
      rows: [[
        { ans: g1, tol: 0.01, show: dec(g1, 2), aria: 'gradyan 1. bileşen', hint: `∂f/∂${n1} kısmi türevini alıp x⁽⁰⁾ noktasını yerine koy.`, traps: [safeTrap(g1, 0.01, -g1, 0.01, 'Gradyanın işaretini kontrol et.')].filter(Boolean) },
        { ans: g2, tol: 0.01, show: dec(g2, 2), aria: 'gradyan 2. bileşen', hint: `∂f/∂${n2} kısmi türevini alıp x⁽⁰⁾ noktasını yerine koy.`, traps: [safeTrap(g2, 0.01, -g2, 0.01, 'Gradyanın işaretini kontrol et.')].filter(Boolean) },
        { ans: h11, tol: 0.01, show: dec(h11, 2), aria: 'H11 değeri', hint: `H₁₁ = ∂²f/∂${n1}² ikinci türevini x⁽⁰⁾ noktasında hesapla.`, traps: [] },
        { ans: h12, tol: 0.01, show: dec(h12, 2), aria: 'H12 değeri', hint: `H₁₂ = ∂²f/∂${n1}∂${n2} çapraz türevini x⁽⁰⁾ noktasında hesapla.`, traps: [] },
        { ans: h22, tol: 0.01, show: dec(h22, 2), aria: 'H22 değeri', hint: `H₂₂ = ∂²f/∂${n2}² ikinci türevini x⁽⁰⁾ noktasında hesapla.`, traps: [] },
      ]],
    };
  }

  function newtonStepSpecs(N) {
    const st = N.run.its[0];
    const p = N.places || 2;
    const tol = p === 4 ? 0.0015 : 0.01;
    const [n1, n2] = N.names;
    const dx1 = toN(st.dx[0]), dx2 = toN(st.dx[1]);
    const x01 = toN(N.x0[0]), x02 = toN(N.x0[1]);
    const x11 = toN(st.nx[0]), x12 = toN(st.nx[1]);
    const h11 = toN(st.H[0][0]), h12 = toN(st.H[0][1]), h22 = toN(st.H[1][1]);
    const g1 = toN(st.g[0]), g2 = toN(st.g[1]);
    const dt = toN(N.detH);
    const rdNote = p === 4 ? '; 4 ondalığa yuvarla' : '';
    const rdPar = p === 4 ? ' (4 ondalığa yuvarla)' : '';
    return [
      {
        label: `① Newton adımı Δ${n1} (H Δx = −∇f sisteminden${rdNote}) =`,
        aria: 'Newton adımı ilk bileşen',
        ans: p === 4 ? r4(dx1) : dx1, tol, show: dec(dx1, p),
        sol: `det H = ${dec(dt, 2)}, Δ${n1} = −(${par(h22)}·${par(g1)} − ${par(h12)}·${par(g2)}) / ${par(dt)} = ${dec(dx1, p)}`,
        ok: `Δ${n1} = ${dec(dx1, p)}`,
        hint: `2×2 sistem: ${dec(h11, 2)}·Δ${n1} + ${dec(h12, 2)}·Δ${n2} = ${dec(-g1, 2)} ve ${dec(h12, 2)}·Δ${n1} + ${dec(h22, 2)}·Δ${n2} = ${dec(-g2, 2)}.`,
        traps: [
          safeTrap(dx1, tol, -dx1, tol * 2, 'H Δx = −∇f denklemindeki eksi işaretini unuttun.'),
          safeTrap(dx1, tol, -g1 / h11, tol * 2, 'Köşegen dışı terimi (H₁₂) ihmal edemezsin; 2×2 sistemi birlikte çöz.'),
        ].filter(Boolean),
      },
      {
        label: `② Newton adımı Δ${n2}${rdPar} =`,
        aria: 'Newton adımı ikinci bileşen',
        ans: p === 4 ? r4(dx2) : dx2, tol, show: dec(dx2, p),
        sol: `Δ${n2} = −(${par(h11)}·${par(g2)} − ${par(h12)}·${par(g1)}) / ${par(dt)} = ${dec(dx2, p)}`,
        ok: `Δ${n2} = ${dec(dx2, p)}`,
        hint: `2×2 lineer sistemi (det H = ${dec(dt, 2)}) çözerek Δ${n2} değerini bul.`,
        traps: [
          safeTrap(dx2, tol, -dx2, tol * 2, 'H Δx = −∇f denklemindeki eksi işaretini unuttun.'),
          safeTrap(dx2, tol, -g2 / h22, tol * 2, 'Köşegen dışı terimi (H₁₂) ihmal edemezsin; 2×2 sistemi birlikte çöz.'),
        ].filter(Boolean),
      },
      {
        label: `③ Yeni nokta x<sup>(1)</sup> = x<sup>(0)</sup> + Δx için ${n1}${rdPar} =`,
        aria: 'yeni nokta ilk bileşen',
        ans: p === 4 ? r4(x11) : x11, tol, show: dec(x11, p),
        sol: `${dec(x01, 2)} + ${par(dx1, p)} = ${dec(x11, p)}`,
        ok: `${n1} = ${dec(x11, p)}`,
        hint: `x⁽¹⁾ = x⁽⁰⁾ + Δx: başlangıç noktasına Δ${n1} ekle.`,
        traps: [
          safeTrap(x11, tol, x01 - dx1, tol * 2, 'Δx işareti zaten içinde; x⁽⁰⁾ üzerine eklemelisin (çıkarma değil).'),
        ].filter(Boolean),
      },
      {
        label: `④ Yeni nokta x<sup>(1)</sup> için ${n2}${rdPar} =`,
        aria: 'yeni nokta ikinci bileşen',
        ans: p === 4 ? r4(x12) : x12, tol, show: dec(x12, p),
        sol: `${dec(x02, 2)} + ${par(dx2, p)} = ${dec(x12, p)}`,
        ok: `${n2} = ${dec(x12, p)}`,
        hint: `x⁽¹⁾ = x⁽⁰⁾ + Δx: başlangıç noktasına Δ${n2} ekle.`,
        traps: [
          safeTrap(x12, tol, x02 - dx2, tol * 2, 'Δx işareti zaten içinde; x⁽⁰⁾ üzerine eklemelisin (çıkarma değil).'),
        ].filter(Boolean),
      },
    ];
  }

  // ------------------------------------------------------------------ Adım 1, 3, 6 ve 9 MCQ'ları (saf)
  function step1Mcq(rs) {
    return mcq(
      rs,
      'Türevlenebilir kısıtsız bir fonksiyonda <b>∇f(x*) = 0</b> çıkması tek başına neyi garanti eder?',
      [
        'x* bir stationary point\'tir; local min, local max ya da saddle olabilir — Hessian kontrolü gerekir',
        'x* kesinlikle bir local optimumdur (min veya max)',
        'x* kesinlikle global optimumdur',
        'Hessian matrisi x* noktasında positive definite olur',
      ],
      0,
      'First-order necessary condition: her kısıtsız local optimum durağan noktadır (∇f = 0), ama tersi doğru değildir; saddle point\'te de ∇f = 0 olur.',
      {
        1: 'Saddle point\'te de ∇f = 0 çıkar (ör. f = x² − y² için (0, 0)), ama local optimum değildir.',
        2: 'Global optimum için ek olarak convexity/concavity gerekir; ∇f = 0 yerel ekstremumu bile tek başına garantilemez.',
        3: 'Hessian positive definite, negative definite veya indefinite olabilir; ∇f = 0 bunu belirlemez.',
      }
    );
  }

  function step3Mcq(rs) {
    return mcq(
      rs,
      'Bir <b>minimizasyon</b> probleminde v noktasında <b>∇f(v) = (4, −2)</b> bulundu. Küçük bir adımda f değerini en hızlı azaltan yön hangisidir?',
      [
        '−∇f(v) = (−4, 2)',
        '+∇f(v) = (4, −2)',
        'Eş-değer eğrisine teğet olan (2, 4) yönü',
        'Yalnızca en büyük bileşen yönü (4, 0)',
      ],
      0,
      'Gradyan +∇f en hızlı artış (steepest ascent) yönüdür. Minimizasyonda amaç azaltmak olduğundan iyileştiren yön −∇f(v) = (−4, 2) olur.',
      {
        1: '+∇f maksimizasyon (steepest ascent) yönüdür; minimizasyonda f değerini artırır.',
        2: 'Eş-değer eğrisine teğet yönde birinci derece değişim sıfırdır (f sabit kalır).',
        3: 'İki bileşen birlikte kullanılmalıdır; en dik iniş −∇f yönündedir.',
      },
      { optw: 210 }
    );
  }

  function step6Mcq(rs) {
    return mcq(
      rs,
      'Gradient search dar elips eş-değer eğrilerinde neden <b>zigzag</b> yapar?',
      [
        'Tam adım boyu seçildiğinde yeni gradyan bir önceki arama yönüne dik (∇f(v<sub>k+1</sub>) ⊥ ∇f(v<sub>k</sub>)) çıkar',
        'Her iterasyonda adım boyu t negatif seçildiği için geri döner',
        'Gradyan eş-değer eğrisine paralel olduğu için merkezden uzaklaşır',
        'Hessian matrisi her adımda ters çevrildiği için salınım oluşur',
      ],
      0,
      'φ\'(t*) = ∇f(v<sub>k+1</sub>)·d<sub>k</sub> = 0 koşulu ardışık arama yönlerini birbirine dik yapar. Dar elipslerde gradyan merkeze değil duvara dik baktığı için iki duvar arasında zikzak oluşur.',
      {
        1: 'Adım boyu her zaman t ≥ 0 seçilir; f her adımda iyileşir ama ilerleme yavaşlar.',
        2: 'Gradyan eş-değer eğrisine paralel değil, her zaman diktir.',
        3: 'Gradient search Hessian matrisini kullanmaz; yalnız birinci türevlerle ilerler.',
      }
    );
  }

  function genQuiz(r, rs, def) {
    // 1) Hessian testi tuzağı: f_xx > 0 ama det H < 0 (yalnız f_xx'e bakma tuzağı!)
    const hCases = [
      { h11: 2, h12: 4, h22: 2, det: -12, kind: 'saddle' },
      { h11: -4, h12: 5, h22: -4, det: -9, kind: 'saddle' },
      { h11: 4, h12: 2, h22: 3, det: 8, kind: 'min' },
      { h11: -6, h12: 2, h22: -2, det: 8, kind: 'max' },
    ];
    const hc = def ? hCases[0] : r.pick(hCases);
    const q1Ans = hc.kind === 'saddle' ? 0 : hc.kind === 'min' ? 1 : 2;
    const q1Why = {};
    if (q1Ans !== 0) q1Why[0] = `det H = ${dec(hc.det, 2)} &gt; 0 olduğu için saddle point değildir.`;
    if (q1Ans !== 1) q1Why[1] = hc.kind === 'saddle' ? `f<sub>xx</sub> işaretine tek başına bakılmaz; det H = ${dec(hc.det, 2)} &lt; 0 olduğu için H indefinite olur.` : `det H &gt; 0 ama f<sub>xx</sub> = ${dec(hc.h11, 2)} &lt; 0; bu local minimum vermez.`;
    if (q1Ans !== 2) q1Why[2] = hc.kind === 'saddle' ? `det H = ${dec(hc.det, 2)} &lt; 0 iken H negative definite olamaz.` : `det H &gt; 0 ve f<sub>xx</sub> = ${dec(hc.h11, 2)} &gt; 0; negative definite değil.`;
    q1Why[3] = `det H = ${dec(hc.det, 2)} ≠ 0 olduğundan test kesin karar verir (belirsizlik yalnız det H = 0 durumunda çıkar).`;
    const q1 = mcq(
      rs,
      `Bir durağan noktada H = [[${dec(hc.h11, 2)}, ${dec(hc.h12, 2)}], [${dec(hc.h12, 2)}, ${dec(hc.h22, 2)}]] bulundu (det H = ${dec(hc.det, 2)}). Bu nokta nedir?`,
      ['Saddle point (local extremum değil)', 'Local minimum', 'Local maximum', 'Test karar veremez'],
      q1Ans,
      hc.kind === 'saddle'
        ? `det H = (${dec(hc.h11, 2)})(${dec(hc.h22, 2)}) − (${dec(hc.h12, 2)})<sup>2</sup> = ${dec(hc.det, 2)} &lt; 0 ⇒ H indefinite ⇒ <b>saddle point</b>. Yalnız f<sub>xx</sub> işaretine bakmak yetmez.`
        : `det H = ${dec(hc.det, 2)} &gt; 0 ve f<sub>xx</sub> = ${dec(hc.h11, 2)} ${hc.kind === 'min' ? '&gt; 0 ⇒ H positive definite ⇒ <b>local minimum</b>' : '&lt; 0 ⇒ H negative definite ⇒ <b>local maximum</b>'}.`,
      q1Why
    );

    // 2) Gradient search işaret ve t* >= 0
    const isMin = def ? true : r.chance(0.5);
    const q2 = isMin
      ? mcq(
        rs,
        `<b>Minimizasyon</b> probleminde steepest descent (gradient search) güncellemesi ve adım boyu koşulu hangisidir?`,
        [
          'v<sub>k+1</sub> = v<sub>k</sub> − t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> ≥ 0: min f(v<sub>k</sub> − t∇f(v<sub>k</sub>))',
          'v<sub>k+1</sub> = v<sub>k</sub> + t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> ≥ 0: min f(v<sub>k</sub> + t∇f(v<sub>k</sub>))',
          'v<sub>k+1</sub> = v<sub>k</sub> − t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> herhangi bir reel sayı olabilir',
          'v<sub>k+1</sub> = v<sub>k</sub> − ∇f(v<sub>k</sub>), &nbsp; adım boyu t her zaman 1 alınır',
        ],
        0,
        'Minimizasyonda iyileştiren yön −∇f(v<sub>k</sub>) olduğundan v<sub>k+1</sub> = v<sub>k</sub> − t<sub>k</sub>∇f(v<sub>k</sub>) yazılır ve t<sub>k</sub> ≥ 0 tek değişkenli minimizasyondan bulunur.',
        {
          1: '+∇f maksimizasyon (steepest ascent) yönüdür; t ≥ 0 ile f değerini artırır.',
          2: 't ≥ 0 kısıtı aranır; yön zaten iyileştiren yön olarak seçilmiştir.',
          3: 'Sabit t = 1 optimumu aşabilir (overshoot); en iyi t tek değişkenli aramayla bulunur.',
        }
      )
      : mcq(
        rs,
        `<b>Maksimizasyon</b> probleminde steepest ascent (gradient search) güncellemesi ve adım boyu koşulu hangisidir?`,
        [
          'v<sub>k+1</sub> = v<sub>k</sub> + t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> ≥ 0: max f(v<sub>k</sub> + t∇f(v<sub>k</sub>))',
          'v<sub>k+1</sub> = v<sub>k</sub> − t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> ≥ 0: max f(v<sub>k</sub> − t∇f(v<sub>k</sub>))',
          'v<sub>k+1</sub> = v<sub>k</sub> + t<sub>k</sub>∇f(v<sub>k</sub>), &nbsp; t<sub>k</sub> ≤ 0 seçilir',
          'v<sub>k+1</sub> = v<sub>k</sub> + ∇f(v<sub>k</sub>), &nbsp; adım boyu t her zaman 1 alınır',
        ],
        0,
        'Maksimizasyonda iyileştiren yön +∇f(v<sub>k</sub>) olduğundan v<sub>k+1</sub> = v<sub>k</sub> + t<sub>k</sub>∇f(v<sub>k</sub>) yazılır ve t<sub>k</sub> ≥ 0 tek değişkenli maksimizasyondan bulunur.',
        {
          1: '−∇f minimizasyon (steepest descent) yönüdür.',
          2: 't ≥ 0 alınır; negatif t ters yöne gider.',
          3: 'Sabit t = 1 yerine her iterasyonda φ(t) = f(v<sub>k</sub> + t∇f) fonksiyonunu enbüyükleyen t<sub>k</sub> ≥ 0 bulunur.',
        }
      );

    // 3) Newton formülü & notlardaki baskı hatası
    const q3 = mcq(
      rs,
      'Newton yönteminde adım Δx nasıl hesaplanır? (Tek değişkenli hâli dahil)',
      [
        'H(x<sup>(k)</sup>) Δx = −∇f(x<sup>(k)</sup>); tek değişkende Δx = −f\'(x) / f\'\'(x)',
        'H(x<sup>(k)</sup>) Δx = +∇f(x<sup>(k)</sup>); tek değişkende Δx = +f\'(x) / f\'\'(x)',
        '∇f(x<sup>(k)</sup>) Δx = −H(x<sup>(k)</sup>); tek değişkende Δx = −f\'\'(x) / f\'(x)',
        'Maksimizasyonda +∇f, minimizasyonda −∇f kullanılır',
      ],
      0,
      'İkinci derece Taylor yaklaşımının türevini sıfırlamak H Δx = −∇f verir; tek değişkende Δx = −f\'(x)/f\'\'(x) olur (notlarda s. 74\'teki tek değişkenli formülde eksi işareti baskıda düşmüştür).',
      {
        1: 'Eksi işareti unutulmuş! Artı işaret durağan noktadan uzaklaştırır (notlarda s. 74\'te tek değişken formülündeki baskı hatası bu tuzağa yol açar).',
        2: 'Hessian ile gradyan yer değiştirmiş; lineer sistemde katsayı matrisi H(x) olur.',
        3: 'Newton hem max hem min için aynı H Δx = −∇f formülünü kullanır; eğrilik işareti zaten H içindedir.',
      }
    );

    // 4) Durma ölçütü
    const q4 = mcq(
      rs,
      'Gradient search ve Newton yönteminde algoritma ne zaman durdurulur?',
      [
        'Gradyan normu ‖∇f(x<sup>(k)</sup>)‖ durma toleransından (ör. 0.01) küçük olunca',
        'Amaç fonksiyonu değeri |f(x<sup>(k)</sup>)| < 0.01 olunca',
        'Noktanın uzunluğu ‖x<sup>(k)</sup>‖ < 0.01 olunca',
        'Hessian determinantı det H = 0 olunca',
      ],
      0,
      'Durağan nokta koşulu ∇f = 0 olduğundan durma ölçütü ‖∇f(x<sup>(k)</sup>)‖ < ε (notlarda 0.01) biçimindedir.',
      {
        1: 'Optimumda f(x*) sıfır olmak zorunda değildir (ör. f = 20 − x² + 6x için f(3) = 29).',
        2: 'Optimum orijinde (0, 0) olmak zorunda değildir (ör. Ex 4.21\'de v* = (3, 2)).',
        3: 'det H = 0 Hessian\'ın tekil olduğunu gösterir, durma koşulu değildir.',
      }
    );

    // 5) Yöntem seçimi (analitik vs gradient vs Newton)
    const q5 = mcq(
      rs,
      'Gradient search ile Newton yöntemini karşılaştırırken hangisi doğrudur?',
      [
        'Newton genelde çok daha az iterasyonda (kuadratikte tek adımda) yakınsar; ancak her adımda H hesabı ve lineer sistem çözümü yüksek boyutta pahalıdır',
        'Gradient search kuadratik fonksiyonlarda her zaman tek adımda optimuma ulaşır',
        'Newton yöntemi türev gerektirmez, yalnız fonksiyon değerlerini kullanır',
        'Gradient search her zaman Newton\'dan daha az iterasyon yapar',
      ],
      0,
      'Newton 2. derece eğriliği (Hessian) kullandığı için kuadratikte 1 adımda durağan noktaya gider ve genelde çok az iterasyon ister; bedeli her adımda 2. türevler + lineer sistem çözümüdür.',
      {
        1: 'Gradient search yalnız çembersel eş-değerlerde (Ex 4.21 gibi) tek adımda biter; genel elipslerde zigzag yapar.',
        2: 'Türev kullanmayan yöntem Golden Section Search (4.5); Newton hem 1. hem 2. türevleri kullanır.',
        3: 'Tam tersi: gradient search zigzag yüzünden genellikle çok daha fazla iterasyon gerektirir.',
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const hess = plainify(def ? hessNotes419() : genHessWalk(r));
    const grad = plainify(def ? gradNotes421() : genGradWalk(r, null, false));
    const newtonEx = plainify(def ? newtonNotes422() : genNewtonQuartic(r));
    const turnGrad = plainify(def ? turnGradSeed0() : genGradWalk(r, null, true));
    const turnNewton = plainify(def ? turnNewtonSeed0() : genNewtonQuadWalk(r));
    return {
      seed,
      def,
      hess,
      hessStatQ: hessStatMcq(rs, hess),
      hessClassQs: hessClassMcqs(rs, hess),
      grad,
      gradStopQ: gradStopMcq(rs, grad),
      newtonEx,
      turnGrad,
      turnGradStopQ: gradStopMcq(rs, turnGrad),
      turnNewton,
      s1q: step1Mcq(rs),
      s3q: step3Mcq(rs),
      s6q: step6Mcq(rs),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Durağan noktalar' },
    { t: 'Hessian testi', sc: true, nt: true },
    { t: 'Gradient yönü' },
    { t: 'Adım boyu', sc: true, nt: true },
    { t: 'Gradient adımı', sc: true, nt: true },
    { t: 'Neden zigzag?' },
    { t: 'Newton adımı', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .uc-svgbox { position: relative; touch-action: pan-y; user-select: none; }
    .uc-hvis { fill: var(--card); stroke: var(--acc); stroke-width: 2.5; }
    .w-handle:hover .uc-hvis { stroke-width: 3.4; }
    .uc-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); background: var(--acc-soft); color: var(--acc); }
    .uc-badge.ok { background: var(--good-soft); color: var(--good); }
    .uc-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .uc-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .uc-mat { display: inline-grid; grid-template-columns: auto auto; gap: 2px 12px; padding: 4px 10px; border-left: 2px solid var(--ink); border-right: 2px solid var(--ink); border-radius: 4px; font-family: var(--mono); font-size: 13.5px; vertical-align: middle; }
    .uc-split { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; align-items: start; }
    .uc-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 14px; margin-top: 8px; }
    .uc-sliders label { font-size: 13px; display: block; }
    .uc-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12.5px; color: var(--muted); margin-top: 6px; }
    .uc-sw { display: inline-block; width: 12px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
    .uc-formula-flex { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 18px; white-space: normal; font-size: 19px; }
  `;

  // Ok başı SVG helper (marker kullanmadan tek parça, ID çakışması olmaz)
  function arrowSvg(x1, y1, x2, y2, color, width = 2.4, dash = '') {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return '';
    const ux = dx / len, uy = dy / len;
    const hl = Math.min(9, len * 0.45), hw = 4.2;
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    const p1x = bx - uy * hw, p1y = by + ux * hw;
    const p2x = bx + uy * hw, p2y = by - ux * hw;
    const da = dash ? ` stroke-dasharray="${dash}"` : '';
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${da}/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}" fill="${color}"/>`;
  }

  // Çakışmasız ve kenardan taşmayan SVG etiket yerleşimi
  function placeLabels(items, xLo, xHi, yLo, yHi) {
    const placed = [];
    const offsets = [
      [0, -13], [0, 18], [16, -10], [-16, -10], [16, 15], [-16, 15],
      [0, -26], [0, 30], [28, 0], [-28, 0], [28, -20], [-28, -20], [28, 22], [-28, 22],
    ];
    const hit = (a, b) => !(a.r < b.l - 3 || a.l > b.r + 3 || a.b < b.t - 3 || a.t > b.b + 3);
    return items.map((it) => {
      const hw = (it.w || (it.text.length * 7.2 + 8)) / 2;
      const hh = (it.h || 14) / 2;
      let best = null;
      const tries = it.pref ? [it.pref].concat(offsets) : offsets;
      for (const [ox, oy] of tries) {
        const cx = clamp(it.x + ox, xLo + hw, xHi - hw);
        const cy = clamp(it.y + oy, yLo + hh, yHi - hh);
        const box = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh, cx, cy };
        if (!placed.some((p) => hit(box, p))) { best = box; break; }
      }
      if (!best) {
        const cx = clamp(it.x, xLo + hw, xHi - hw);
        const cy = clamp(it.y - 13, yLo + hh, yHi - hh);
        best = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh, cx, cy };
      }
      placed.push(best);
      return `<text x="${best.cx.toFixed(1)}" y="${(best.cy + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="${it.style || 'font-size:11.5px;font-weight:700;fill:var(--ink)'}">${it.text}</text>`;
    }).join('');
  }

  /* ---------------- 1 · Durağan noktalar (sezgi, etkileşimli) */
  function s1(el, sc) {
    const SURFS = [
      {
        id: 'min', label: 'Local min', eq: 'f(x, y) = x<sup>2</sup> + 2y<sup>2</sup>',
        f: (x, y) => x * x + 2 * y * y,
        g: (x, y) => [2 * x, 4 * y],
        levels: [0.5, 1.5, 3, 5, 8, 12],
        hTxt: '[[2, 0], [0, 4]]', det: 8, fxx: 2, cls: 'Local min (H positive definite)',
        note: 'Orijin (0, 0) bir çukurun dibi: hangi yöne gidersen git f artar, ∇f her yerde dışa bakar.',
      },
      {
        id: 'max', label: 'Local max', eq: 'f(x, y) = −x<sup>2</sup> − 2y<sup>2</sup>',
        f: (x, y) => -x * x - 2 * y * y,
        g: (x, y) => [-2 * x, -4 * y],
        levels: [-0.5, -1.5, -3, -5, -8, -12],
        hTxt: '[[−2, 0], [0, −4]]', det: 8, fxx: -2, cls: 'Local max (H negative definite)',
        note: 'Orijin (0, 0) bir tepenin zirvesi: her yönde f azalır, ∇f her yerde merkeze bakar.',
      },
      {
        id: 'saddle', label: 'Saddle point', eq: 'f(x, y) = x<sup>2</sup> − y<sup>2</sup>',
        f: (x, y) => x * x - y * y,
        g: (x, y) => [2 * x, -2 * y],
        levels: [-4, -2, -0.6, 0, 0.6, 2, 4],
        hTxt: '[[2, 0], [0, −2]]', det: -4, fxx: 2, cls: 'Saddle point (H indefinite)',
        note: 'Orijinde de ∇f = (0, 0), ama x ekseni boyunca f artarken y ekseni boyunca f azalır — ne min ne max.',
      },
    ];
    let si = 0;
    let px = 1.4, py = 1.0;

    el.innerHTML = `${kick('Sezgi · Kısıtsız optimizasyon')}<h2>∇f = 0 neden yetmez?</h2>
    <p>Kısıt yokken her yerel optimumda yüzey düzleşir: <b>∇f = (0, 0)</b> (<i>stationary point</i>). Ama bunun tepe mi, çukur mu, yoksa eyer (<i>saddle</i>) mi olduğunu ikinci türevler (<b>Hessian</b>) söyler.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="seg1">${SURFS.map((s, i) => `<button type="button" data-i="${i}" class="${i === 0 ? 'on' : ''}">${s.label}</button>`).join('')}</div>
        <button class="btn ghost sm" id="b1zero" type="button">Merkeze (0, 0) git</button>
      </div>
      <div class="w-note" id="eq1" style="margin-bottom:6px"></div>
      <div class="uc-svgbox"><svg class="w-chart" id="c1" role="img" aria-label="Eş-değer eğrilerinde local min, local max ve saddle noktaları"></svg></div>
      <div class="uc-sliders">
        <label>x = <b id="vx1">1.4</b><input type="range" id="rx1" min="-2.4" max="2.4" step="0.2" value="1.4" aria-label="test noktası x koordinatı"></label>
        <label>y = <b id="vy1">1</b><input type="range" id="ry1" min="-2.4" max="2.4" step="0.2" value="1" aria-label="test noktası y koordinatı"></label>
      </div>
      <div class="w-kpi" id="k1"></div>
      <p class="w-note" id="n1" style="margin-bottom:0"></p>
    </div>
    <div class="w-callout"><b>Notlardaki 2 değişkenli pratik kural:</b> ∇f = 0 iken det H = f<sub>xx</sub>·f<sub>yy</sub> − f<sub>xy</sub><sup>2</sup> hesapla. <b>det H &gt; 0, f<sub>xx</sub> &gt; 0</b> ⇒ local min; <b>det H &gt; 0, f<sub>xx</sub> &lt; 0</b> ⇒ local max; <b>det H &lt; 0</b> ⇒ saddle. Global garanti için f ayrıca convex (min) veya concave (max) olmalı.</div>
    <div id="m1"></div>`;

    const svg = $(el, '#c1');
    let pl = null;

    function draw() {
      const S = SURFS[si];
      $(el, '#eq1').innerHTML = `<b>${S.eq}</b> · Noktayı grafikte sürükle veya kaydırıcılarla oynat.`;
      $(el, '#vx1').textContent = dec(px, 1);
      $(el, '#vy1').textContent = dec(py, 1);
      $(el, '#rx1').value = String(px);
      $(el, '#ry1').value = String(py);

      pl = plane(svg, { x: [-3.2, 3.2], y: [-3.2, 3.2], xt: 1, yt: 1, xl: 'x', yl: 'y', W: 440, narrow: 330 });
      let g = pl.axes();
      S.levels.forEach((lv) => {
        const col = S.id === 'saddle' ? (lv > 0 ? 'var(--c-conf)' : lv < 0 ? 'var(--c-acc)' : 'var(--muted)') : 'var(--muted)';
        const op = lv === 0 ? '0.65' : '0.45';
        const da = lv === 0 ? 'stroke-dasharray="4 3"' : '';
        g += pl.segs(contour(S.f, lv, -3.2, 3.2, -3.2, 3.2, 52), `stroke="${col}" stroke-width="1.3" opacity="${op}" ${da}`);
      });

      // Durağan nokta (0, 0)
      const ox = pl.X(0), oy = pl.Y(0);
      g += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="5" fill="${S.id === 'saddle' ? 'var(--warn)' : 'var(--good)'}" stroke="var(--card)" stroke-width="1.6"/>`;

      // Gradyan oku
      const [gx, gy] = S.g(px, py);
      const gn = Math.hypot(gx, gy);
      const sx = pl.X(px), sy = pl.Y(py);
      const labels = [{ x: ox, y: oy, text: S.label, w: 68, pref: [0, 18], style: `font-size:11.5px;font-weight:700;fill:${S.id === 'saddle' ? 'var(--warn)' : 'var(--good)'}` }];
      if (gn > 1e-6) {
        const scale = Math.min(1.05, 0.28 + 0.16 * gn) / gn;
        const tx = pl.X(clamp(px + gx * scale, -3.0, 3.0));
        const ty = pl.Y(clamp(py + gy * scale, -3.0, 3.0));
        g += arrowSvg(sx, sy, tx, ty, 'var(--c-conf)', 2.6);
        labels.push({ x: tx, y: ty, text: '∇f', w: 26, pref: [0, -12], style: 'font-size:12px;font-weight:700;fill:var(--c-conf)' });
      }
      // Sürüklenebilir tutamaç
      g += `<g class="w-handle" data-h="p"><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="17" fill="transparent"/><circle class="uc-hvis" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6"/></g>`;
      g += placeLabels(labels, 40, pl.W - 22, 20, pl.H - 38);
      svg.innerHTML = g;

      const fval = S.f(px, py);
      const atZero = gn < 1e-6;
      $(el, '#k1').innerHTML = `
        <div><div class="k">Nokta (x, y)</div><div class="v">(${dec(px, 1)}, ${dec(py, 1)})</div></div>
        <div><div class="k">f(x, y)</div><div class="v">${dec(fval, 2)}</div></div>
        <div><div class="k">∇f(x, y)</div><div class="v ${atZero ? 'hi' : 'ac'}">(${dec(gx, 2)}, ${dec(gy, 2)})</div></div>
        <div><div class="k">det H · f<sub>xx</sub></div><div class="v">${dec(S.det, 0)} · ${dec(S.fxx, 0)}</div></div>`;
      $(el, '#n1').innerHTML = atZero
        ? `<b>(0, 0) noktasındasın:</b> ∇f = (0, 0) oldu! ${S.note}`
        : `${S.note}`;
    }

    $(el, '#seg1').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      si = +b.dataset.i;
      $(el, '#seg1').querySelectorAll('button').forEach((x, i) => x.classList.toggle('on', i === si));
      draw();
    }));
    $(el, '#b1zero').onclick = () => { px = 0; py = 0; draw(); };
    $(el, '#rx1').addEventListener('input', (e) => { px = Number(e.target.value); draw(); });
    $(el, '#ry1').addEventListener('input', (e) => { py = Number(e.target.value); draw(); });
    drag(svg, (_, ev) => {
      if (!pl) return;
      const [nx, ny] = pl.inv(ev);
      px = Math.round(clamp(nx, -2.4, 2.4) * 5) / 5;
      py = Math.round(clamp(ny, -2.4, 2.4) * 5) / 5;
      draw();
    });
    mountMcq($(el, '#m1'), sc.s1q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Ex 4.19: Durağan noktalar ve Hessian testi */
  function s2(el, sc) {
    const H = sc.hess;
    const h11s = fmtPoly(H.H[0][0], XY);
    const h12s = fmtPoly(H.H[0][1], XY);
    const h22s = fmtPoly(H.H[1][1], XY);
    const st = { statOk: false, tblOk: false, clsOk: H.pts.map(() => false) };

    el.innerHTML = `${kick(H.notes ? 'Ders notu · Örnek 4.19' : 'İkinci türev testi · Yeni sayılar')}<h2>Durağan noktaları bul, Hessian ile sınıflandır</h2>
    <div class="w-quote"><b>f(x, y) = ${H.fTxt}</b> &nbsp; fonksiyonunun tüm local max, local min ve saddle point'lerini bul.</div>
    <div class="w-box">
      <div class="uc-svgbox"><svg class="w-chart" id="c2" role="img" aria-label="Fonksiyonun eş-değer eğrileri ve durağan noktaları"></svg></div>
      <div class="w-note" id="cn2" style="margin-top:6px">Eş-değer eğrileri çizildi; durağan noktaları buldukça grafikte işaretlenecek.</div>
    </div>
    <div id="m2stat"></div>
    <p class="w-note" id="w2b">Hessian tablosu ve sınıflandırma, durağan noktalar doğru bulununca açılır.</p>
    <div id="p2b" hidden>
      <div class="w-box">
        <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
          <span><b>2. adım · Hessian matrisi:</b> H(x, y) = <span class="uc-mat"><span>${h11s}</span><span>${h12s}</span><span>${h12s}</span><span>${h22s}</span></span></span>
          <span class="w-note">det H = f<sub>xx</sub>·f<sub>yy</sub> − (f<sub>xy</sub>)<sup>2</sup></span>
        </div>
        <div id="t2"></div>
      </div>
      <div id="c2qs">
        ${H.pts.map((_, i) => `<div id="m2c${i}"></div>`).join('')}
      </div>
    </div>
    <div id="done2"></div>`;

    const svg = $(el, '#c2');
    const xs = H.pts.map((q) => toN(q.p[0])), ys = H.pts.map((q) => toN(q.p[1]));
    const padX = Math.max(1.5, (Math.max(...xs) - Math.min(...xs)) * 0.45);
    const padY = Math.max(1.5, (Math.max(...ys) - Math.min(...ys)) * 0.45);
    const x0 = Math.floor(Math.min(...xs) - padX), x1 = Math.ceil(Math.max(...xs) + padX);
    const y0 = Math.floor(Math.min(...ys) - padY), y1 = Math.ceil(Math.max(...ys) + padY);
    const xt = x1 - x0 > 7 ? 2 : 1;
    const yt = y1 - y0 > 7 ? 2 : 1;

    // Eş-değer seviyeleri: durağan nokta değerleri + çevresinden birkaç değer
    const fEval = (x, y) => evalPoly(H.f, x, y);
    const lvlSet = new Set();
    H.pts.forEach((q) => {
      const fv = fEval(toN(q.p[0]), toN(q.p[1]));
      [-3, -1, 0, 1, 3, 6].forEach((d) => lvlSet.add(r2(fv + d)));
    });
    const levels = [...lvlSet].slice(0, 10);

    function draw() {
      const pl = plane(svg, { x: [x0, x1], y: [y0, y1], xt, yt, xl: 'x', yl: 'y', W: 440, narrow: 330 });
      let g = pl.axes();
      levels.forEach((lv) => {
        g += pl.segs(contour(fEval, lv, x0, x1, y0, y1, 50), 'stroke="var(--muted)" stroke-width="1.2" opacity="0.45"');
      });
      if (st.statOk) {
        const labels = [];
        H.pts.forEach((q, i) => {
          const qx = toN(q.p[0]), qy = toN(q.p[1]);
          const sx = pl.X(qx), sy = pl.Y(qy);
          const revealed = st.clsOk[i];
          const col = !revealed ? 'var(--acc)' : q.kind === 'saddle' ? 'var(--warn)' : 'var(--good)';
          g += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="5.5" fill="${col}" stroke="var(--card)" stroke-width="1.8"/>`;
          const tag = revealed ? `${vec2(q.p, 2)} ${q.kind}` : vec2(q.p, 2);
          labels.push({ x: sx, y: sy, text: tag, w: tag.length * 7 + 10, style: `font-size:11px;font-weight:700;fill:${col}` });
        });
        g += placeLabels(labels, 40, pl.W - 20, 20, pl.H - 36);
      }
      svg.innerHTML = g;
    }

    function upd() {
      $(el, '#p2b').hidden = !st.statOk;
      $(el, '#w2b').hidden = st.statOk;
      if (st.statOk) $(el, '#cn2').textContent = 'Durağan noktalar işaretlendi. Sınıflandırdıkça türleri grafikte görünür.';
      draw();
      if (st.statOk && st.tblOk && st.clsOk.every(Boolean)) {
        const sum = H.pts.map((q) => `<b>${vec2(q.p, 2)}</b>: ${KIND_TR[q.kind]} (det H = ${decQ(q.det, 2)})`).join(' · ');
        const noteExtra = H.notes ? ' Dikkat: (0, −1) yalnızca <i>local</i> min\'dir; büyük x ve y &gt; 1 için f → −∞ gittiğinden global min yoktur.' : '';
        $(el, '#done2').innerHTML = `<div class="w-callout"><b>Tamamlandı.</b> ${sum}.${noteExtra}</div>`;
      }
    }

    mountMcq($(el, '#m2stat'), sc.hessStatQ, null, () => { st.statOk = true; upd(); });
    mountTable($(el, '#t2'), hessTableSpec(H), () => { st.tblOk = true; upd(); });
    sc.hessClassQs.forEach((q, i) => mountMcq($(el, `#m2c${i}`), q, null, () => { st.clsOk[i] = true; upd(); }));
    onResize(el, draw);
    upd();
  }

  /* ---------------- 3 · Gradient yönü (sürükle, diklik, +∇f / −∇f) */
  function s3(el, sc) {
    let sense = 'max';
    let px = 0.6, py = 2.0;

    el.innerHTML = `${kick('En dik yön · Eş-değer eğrisi')}<h2>∇f eş-değer eğrisine her zaman diktir</h2>
    <p>Analitik olarak ∇f = 0 çözülemiyorsa sayısal arama yapılır. Noktayı sürükle: <b>+∇f</b> eş-değer eğrisine diktir ve f değerini en hızlı artırır (<i>steepest ascent</i>); <b>−∇f</b> en hızlı azaltır (<i>steepest descent</i>).</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="seg3">
          <button type="button" data-s="max" class="on">Max · +∇f (ascent)</button>
          <button type="button" data-s="min">Min · −∇f (descent)</button>
        </div>
        <span class="w-note" id="eq3"></span>
      </div>
      <div class="uc-svgbox"><svg class="w-chart" id="c3" role="img" aria-label="Eş-değer eğrisine dik gradyan vektörü ve teğet doğrusu"></svg></div>
      <div class="uc-legend">
        <span><i class="uc-sw" style="background:var(--good)"></i>İyileştiren yön d</span>
        <span><i class="uc-sw" style="background:var(--bad)"></i>Ters yön</span>
        <span><i class="uc-sw" style="background:var(--muted)"></i>Eş-değer eğrisine teğet (⊥ ∇f)</span>
      </div>
      <div class="uc-sliders">
        <label>x<sub>1</sub> = <b id="vx3">0.6</b><input type="range" id="rx3" min="-0.4" max="4.4" step="0.2" value="0.6" aria-label="nokta x1 koordinatı"></label>
        <label>x<sub>2</sub> = <b id="vy3">2</b><input type="range" id="ry3" min="-0.6" max="3" step="0.2" value="2" aria-label="nokta x2 koordinatı"></label>
      </div>
      <div class="w-kpi" id="k3"></div>
    </div>
    <div id="m3"></div>`;

    const svg = $(el, '#c3');
    let pl = null;

    function draw() {
      const isMax = sense === 'max';
      const f = (x, y) => (isMax ? 12 - (x - 2) * (x - 2) - 2 * (y - 1) * (y - 1) : (x - 2) * (x - 2) + 2 * (y - 1) * (y - 1));
      const gFn = (x, y) => (isMax ? [-2 * (x - 2), -4 * (y - 1)] : [2 * (x - 2), 4 * (y - 1)]);
      $(el, '#eq3').innerHTML = isMax ? 'max f = 12 − (x<sub>1</sub> − 2)<sup>2</sup> − 2(x<sub>2</sub> − 1)<sup>2</sup>' : 'min f = (x<sub>1</sub> − 2)<sup>2</sup> + 2(x<sub>2</sub> − 1)<sup>2</sup>';
      $(el, '#vx3').textContent = dec(px, 1);
      $(el, '#vy3').textContent = dec(py, 1);
      $(el, '#rx3').value = String(px);
      $(el, '#ry3').value = String(py);

      pl = plane(svg, { x: [-1.2, 5.2], y: [-1.4, 3.8], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 460, narrow: 330 });
      let g = pl.axes();
      const baseLv = isMax ? [11.5, 10, 8, 5, 1] : [0.5, 2, 4, 7, 11];
      baseLv.forEach((lv) => {
        g += pl.segs(contour(f, lv, -1.2, 5.2, -1.4, 3.8, 52), 'stroke="var(--muted)" stroke-width="1.15" opacity="0.4"');
      });
      // Noktadan geçen eş-değer eğrisi
      const fv = f(px, py);
      g += pl.segs(contour(f, fv, -1.2, 5.2, -1.4, 3.8, 56), 'stroke="var(--acc)" stroke-width="2" opacity="0.85"');

      // Optimum (2, 1)
      const cx = pl.X(2), cy = pl.Y(1);
      g += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.5"/>`;

      const [gx, gy] = gFn(px, py);
      const gn = Math.hypot(gx, gy);
      const sx = pl.X(px), sy = pl.Y(py);
      const labels = [{ x: cx, y: cy, text: 'x*', w: 26, pref: [14, 14], style: 'font-size:12px;font-weight:700;fill:var(--good)' }];

      if (gn > 1e-6) {
        const ux = gx / gn, uy = gy / gn;
        // Teğet doğru parçası (∇f'ye dik: (-uy, ux))
        const tLen = 1.1;
        g += `<line x1="${pl.X(clamp(px - uy * tLen, -1, 5)).toFixed(1)}" y1="${pl.Y(clamp(py + ux * tLen, -1.2, 3.6)).toFixed(1)}" x2="${pl.X(clamp(px + uy * tLen, -1, 5)).toFixed(1)}" y2="${pl.Y(clamp(py - ux * tLen, -1.2, 3.6)).toFixed(1)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3"/>`;

        const aLen = 1.05;
        const pTipX = pl.X(clamp(px + ux * aLen, -1, 5));
        const pTipY = pl.Y(clamp(py + uy * aLen, -1.2, 3.6));
        const mTipX = pl.X(clamp(px - ux * aLen, -1, 5));
        const mTipY = pl.Y(clamp(py - uy * aLen, -1.2, 3.6));

        // Dik açı işareti (ekran koordinatlarında)
        const dpx = pTipX - sx, dpy = pTipY - sy;
        const dpn = Math.hypot(dpx, dpy) || 1;
        const ex = (dpx / dpn) * 9, ey = (dpy / dpn) * 9;
        const tx = -ey, ty = ex;
        g += `<polyline points="${(sx + ex).toFixed(1)},${(sy + ey).toFixed(1)} ${(sx + ex + tx).toFixed(1)},${(sy + ey + ty).toFixed(1)} ${(sx + tx).toFixed(1)},${(sy + ty).toFixed(1)}" fill="none" stroke="var(--muted)" stroke-width="1.2"/>`;

        g += arrowSvg(sx, sy, pTipX, pTipY, isMax ? 'var(--good)' : 'var(--bad)', isMax ? 2.8 : 2, isMax ? '' : '4 3');
        g += arrowSvg(sx, sy, mTipX, mTipY, isMax ? 'var(--bad)' : 'var(--good)', isMax ? 2 : 2.8, isMax ? '4 3' : '');

        labels.push({ x: pTipX, y: pTipY, text: '+∇f', w: 34, pref: [0, -12], style: `font-size:11.5px;font-weight:700;fill:${isMax ? 'var(--good)' : 'var(--bad)'}` });
        labels.push({ x: mTipX, y: mTipY, text: '−∇f', w: 34, pref: [0, 16], style: `font-size:11.5px;font-weight:700;fill:${isMax ? 'var(--bad)' : 'var(--good)'}` });
      }
      g += `<g class="w-handle" data-h="v"><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="17" fill="transparent"/><circle class="uc-hvis" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6"/></g>`;
      g += placeLabels(labels, 40, pl.W - 20, 20, pl.H - 36);
      svg.innerHTML = g;

      const d = isMax ? [gx, gy] : [-gx, -gy];
      $(el, '#k3').innerHTML = `
        <div><div class="k">Nokta v</div><div class="v">(${dec(px, 1)}, ${dec(py, 1)})</div></div>
        <div><div class="k">f(v)</div><div class="v">${dec(fv, 2)}</div></div>
        <div><div class="k">∇f(v)</div><div class="v ac">(${dec(gx, 2)}, ${dec(gy, 2)})</div></div>
        <div><div class="k">İyileştiren yön d</div><div class="v hi">${isMax ? '+∇f' : '−∇f'} = (${dec(d[0], 2)}, ${dec(d[1], 2)})</div></div>`;
    }

    $(el, '#seg3').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      sense = b.dataset.s;
      $(el, '#seg3').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.s === sense));
      draw();
    }));
    $(el, '#rx3').addEventListener('input', (e) => { px = Number(e.target.value); draw(); });
    $(el, '#ry3').addEventListener('input', (e) => { py = Number(e.target.value); draw(); });
    drag(svg, (_, ev) => {
      if (!pl) return;
      const [nx, ny] = pl.inv(ev);
      px = Math.round(clamp(nx, -0.4, 4.4) * 5) / 5;
      py = Math.round(clamp(ny, -0.6, 3.0) * 5) / 5;
      draw();
    });
    mountMcq($(el, '#m3'), sc.s3q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · Adım boyu φ(t) = f(v ± t∇f) (Ex 4.21 sayıları) */
  function s4(el, sc) {
    const G = sc.grad;
    const it = G.run.its[0];
    const tStar = toN(it.t);
    const tMax = r2(Math.max(1, tStar * 2.2));
    const stepT = tMax <= 1.5 ? 0.05 : 0.1;
    let tCur = r2(Math.max(stepT, Math.round((tStar * 0.4) / stepT) * stepT));
    const sgn = G.sense === 'max' ? '+' : '−';
    const d1 = toN(it.d[0]), d2 = toN(it.d[1]);
    const v0x = toN(it.v[0]), v0y = toN(it.v[1]);
    const al = toN(it.alpha), be = toN(it.beta), ga = toN(it.gam);
    const phi = (t) => al * t * t + be * t + ga;
    const dphi = (t) => 2 * al * t + be;
    const fEval = (x, y) => evalPoly(G.f, x, y);

    el.innerHTML = `${kick(G.notes ? 'Adım boyu · Örnek 4.21' : 'Adım boyu · Tek değişkenli arama')}<h2>Ne kadar ilerleyelim? φ(t) eğrisi</h2>
    <div class="w-quote"><b>${G.sense}</b> f(x<sub>1</sub>, x<sub>2</sub>) = ${G.fTxt}, &nbsp; v<sub>0</sub> = ${vec2(it.v, 2)}, &nbsp; ∇f(v<sub>0</sub>) = ${vec2(it.g, 2)}.</div>
    <p>Yön belli: <b>d = ${G.sense === 'max' ? '+∇f' : '−∇f'} = ${vec2(it.d, 2)}</b>. Bu ışın boyunca <b>v(t) = v<sub>0</sub> ${sgn} t·∇f(v<sub>0</sub>)</b> (t ≥ 0) noktasını gezdir ve <b>φ(t) = f(v(t))</b> değerinin en iyi olduğu t'yi gör.</p>
    <div class="w-box">
      <div class="uc-split">
        <div class="uc-svgbox"><svg class="w-chart" id="c4p" role="img" aria-label="Eş-değer düzleminde v0 + t d ışını"></svg></div>
        <div class="uc-svgbox"><svg class="w-chart" id="c4f" role="img" aria-label="φ(t) tek değişkenli adım boyu eğrisi"></svg></div>
      </div>
      <div class="w-row" style="margin-top:10px">
        <label style="flex:1;min-width:190px;font-size:13.5px">Adım boyu <b>t = <span id="vt4">${dec(tCur, 2)}</span></b> (t ≥ 0)
          <input type="range" id="rt4" min="0" max="${tMax}" step="${stepT}" value="${tCur}" aria-label="adım boyu t">
        </label>
        <button class="btn ghost sm" id="b4opt" type="button">φ'(t) = 0 noktasına git</button>
      </div>
      <div class="w-kpi" id="k4"></div>
      <p class="w-note" id="n4" style="margin-bottom:0"></p>
    </div>
    <div class="w-callout"><b>Geometrik anlam:</b> φ'(t*) = 0 olduğunda arama ışını eş-değer eğrisine <b>teğet</b> olur. Bu yüzden yeni noktadaki gradyan ∇f(v<sub>1</sub>), arama yönüne diktir (∇f(v<sub>1</sub>)·d = 0).</div>`;

    const svgP = $(el, '#c4p'), svgF = $(el, '#c4f');
    const xsAll = [v0x, v0x + tMax * d1, toN(G.xs[0])];
    const ysAll = [v0y, v0y + tMax * d2, toN(G.xs[1])];
    const x0 = Math.floor(Math.min(...xsAll) - 1), x1 = Math.ceil(Math.max(...xsAll) + 1);
    const y0 = Math.floor(Math.min(...ysAll) - 1), y1 = Math.ceil(Math.max(...ysAll) + 1);
    const xt = x1 - x0 > 7 ? 2 : 1;
    const yt = y1 - y0 > 7 ? 2 : 1;

    function draw() {
      $(el, '#vt4').textContent = dec(tCur, 2);
      $(el, '#rt4').value = String(tCur);
      const vx = v0x + tCur * d1, vy = v0y + tCur * d2;
      const pv = phi(tCur), dpv = dphi(tCur);
      const atOpt = Math.abs(tCur - tStar) <= stepT * 0.6;

      // Sol: eş-değer düzlemi
      const pl = plane(svgP, { x: [x0, x1], y: [y0, y1], xt, yt, xl: 'x₁', yl: 'x₂', W: 360, narrow: 320 });
      let gp = pl.axes();
      const fOpt = fEval(toN(G.xs[0]), toN(G.xs[1]));
      const spanF = Math.max(2, Math.abs(ga - fOpt));
      const mul = G.sense === 'max' ? -1 : 1;
      [0.2, 0.5, 1, 1.8, 2.8].forEach((k) => {
        gp += pl.segs(contour(fEval, fOpt + mul * k * spanF * 0.6, x0, x1, y0, y1, 46), 'stroke="var(--muted)" stroke-width="1.1" opacity="0.42"');
      });
      // v(t) üzerinden geçen eş-değer eğrisi
      gp += pl.segs(contour(fEval, pv, x0, x1, y0, y1, 50), `stroke="${atOpt ? 'var(--good)' : 'var(--acc)'}" stroke-width="1.9" opacity="0.85"`);
      // Işın v0 -> v0 + tMax*d
      gp += `<line x1="${pl.X(v0x).toFixed(1)}" y1="${pl.Y(v0y).toFixed(1)}" x2="${pl.X(v0x + tMax * d1).toFixed(1)}" y2="${pl.Y(v0y + tMax * d2).toFixed(1)}" stroke="var(--c-conf)" stroke-width="1.7" stroke-dasharray="5 3"/>`;
      gp += `<circle cx="${pl.X(toN(G.xs[0])).toFixed(1)}" cy="${pl.Y(toN(G.xs[1])).toFixed(1)}" r="4" fill="var(--good)" opacity="0.7"/>`;
      gp += `<circle cx="${pl.X(v0x).toFixed(1)}" cy="${pl.Y(v0y).toFixed(1)}" r="4.5" fill="var(--c-conf)"/>`;
      gp += `<circle cx="${pl.X(vx).toFixed(1)}" cy="${pl.Y(vy).toFixed(1)}" r="6" fill="${atOpt ? 'var(--good)' : 'var(--acc)'}" stroke="var(--card)" stroke-width="1.8"/>`;
      gp += placeLabels([
        { x: pl.X(v0x), y: pl.Y(v0y), text: 'v₀', w: 24, style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' },
        { x: pl.X(vx), y: pl.Y(vy), text: 'v(t)', w: 34, style: `font-size:11.5px;font-weight:700;fill:${atOpt ? 'var(--good)' : 'var(--acc)'}` },
        { x: pl.X(toN(G.xs[0])), y: pl.Y(toN(G.xs[1])), text: 'x*', w: 24, style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
      ], 40, pl.W - 20, 20, pl.H - 36);
      svgP.innerHTML = gp;

      // Sağ: φ(t) 1D grafiği
      const H = 260, L = 44, Rt = 18, Tp = 24, B = 34;
      const W = fitW(svgF, H, 360, 320);
      let yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i <= 60; i++) {
        const yv = phi((tMax * i) / 60);
        if (yv < yMin) yMin = yv;
        if (yv > yMax) yMax = yv;
      }
      const pad = Math.max(1, (yMax - yMin) * 0.16);
      yMin -= pad; yMax += pad;
      const Xt = (t) => L + (t / tMax) * (W - L - Rt);
      const Yt = (y) => H - B - ((y - yMin) / (yMax - yMin)) * (H - Tp - B);
      let gf = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/><line x1="${L}" y1="${Tp}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      for (let i = 0; i <= 4; i++) {
        const tv = (tMax * i) / 4;
        gf += `<line x1="${Xt(tv).toFixed(1)}" y1="${H - B}" x2="${Xt(tv).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/><text x="${Xt(tv).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${dec(tv, 2)}</text>`;
      }
      [yMin + (yMax - yMin) * 0.12, (yMin + yMax) / 2, yMax - (yMax - yMin) * 0.12].forEach((yv) => {
        gf += `<text x="${L - 6}" y="${(Yt(yv) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(yv, 1)}</text>`;
      });
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (tMax * i) / 80;
        pts.push(`${Xt(tv).toFixed(1)},${Yt(phi(tv)).toFixed(1)}`);
      }
      gf += `<polyline points="${pts.join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
      // Teğet çizgisi (tCur noktasında)
      const dt = tMax * 0.14;
      const ta = clamp(tCur - dt, 0, tMax), tb = clamp(tCur + dt, 0, tMax);
      const ya = clamp(pv + dpv * (ta - tCur), yMin, yMax), yb = clamp(pv + dpv * (tb - tCur), yMin, yMax);
      gf += `<line x1="${Xt(ta).toFixed(1)}" y1="${Yt(ya).toFixed(1)}" x2="${Xt(tb).toFixed(1)}" y2="${Yt(yb).toFixed(1)}" stroke="${atOpt ? 'var(--good)' : 'var(--c-acc)'}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      gf += `<circle cx="${Xt(tCur).toFixed(1)}" cy="${Yt(pv).toFixed(1)}" r="5.5" fill="${atOpt ? 'var(--good)' : 'var(--acc)'}" stroke="var(--card)" stroke-width="1.6"/>`;
      gf += `<text x="${W - Rt}" y="${Tp - 8}" text-anchor="end" style="font-size:11.5px;font-weight:700;fill:var(--ink)">φ(t) = f(v₀ ${sgn} t·∇f)</text>`;
      svgF.innerHTML = gf;

      $(el, '#k4').innerHTML = `
        <div><div class="k">v(t)</div><div class="v">(${dec(vx, 2)}, ${dec(vy, 2)})</div></div>
        <div><div class="k">φ(t) = f(v(t))</div><div class="v ${atOpt ? 'hi' : ''}">${dec(pv, 2)}</div></div>
        <div><div class="k">Eğim φ'(t)</div><div class="v ${atOpt ? 'hi' : 'ac'}">${dec(dpv, 2)}</div></div>`;
      $(el, '#n4').innerHTML = atOpt
        ? `<b>φ'(t) ≈ 0!</b> En iyi adım boyu <b>t<sub>0</sub>* = ${dec(tStar, 2)}</b> ⇒ v<sub>1</sub> = ${vec2(it.nv, 2)}, f(v<sub>1</sub>) = ${decQ(it.fnv, 2)}.`
        : (G.sense === 'max' ? (dpv > 0 ? 'φ\'(t) &gt; 0: t değerini biraz daha artırırsan f yükselmeye devam eder.' : 'φ\'(t) &lt; 0: tepeyi geçtin (overshoot), t değerini küçült.')
          : (dpv < 0 ? 'φ\'(t) &lt; 0: t değerini biraz daha artırırsan f düşmeye devam eder.' : 'φ\'(t) &gt; 0: çukuru geçtin (overshoot), t değerini küçült.'));
    }

    $(el, '#rt4').addEventListener('input', (e) => { tCur = Number(e.target.value); draw(); });
    $(el, '#b4opt').onclick = () => { tCur = tStar; draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · Ex 4.21'i tamamla (sayı soruları) */
  function s5(el, sc) {
    const G = sc.grad;
    const it = G.run.its[0];
    const specs = gradStepSpecs(G, true);
    const st = { q: 0, gEndDone: 0, stopOk: false };

    el.innerHTML = `${kick(G.notes ? 'Ders notu · Örnek 4.21' : 'Gradyan araması · 1 iterasyon')}<h2>${G.notes ? 'Örnek 4.21\'i baştan sona tamamla' : 'Bir gradient iterasyonunu tamamla'}</h2>
    <div class="w-quote"><b>${G.sense}</b> z = f(x<sub>1</sub>, x<sub>2</sub>) = ${G.fTxt}, &nbsp; başlangıç <b>v<sub>0</sub> = ${vec2(it.v, 2)}</b>.</div>
    <p class="w-note">Önce ∇f(v<sub>0</sub>), sonra en iyi adım boyu t<sub>0</sub>*, yeni nokta v<sub>1</sub> ve durma kontrolü ∇f(v<sub>1</sub>) değerlerini hesapla.</p>
    ${qslots(7)}
    <p class="w-note" id="w5m">Durma kararı, ⑥ ve ⑦ doğru cevaplanınca açılır.</p>
    <div id="m5" hidden></div>
    <div id="done5"></div>`;

    const upd = () => {
      const unlockStop = st.gEndDone >= 2;
      $(el, '#m5').hidden = !unlockStop;
      $(el, '#w5m').hidden = unlockStop;
      if (st.q === 7 && st.stopOk) {
        const stop = norm2(G.run.gEnd) < 0.01;
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>İterasyon tamamlandı.</b> v<sub>0</sub> = ${vec2(it.v, 2)} → <b>v<sub>1</sub> = ${vec2(it.nv, 2)}</b> (f: ${decQ(it.fv, 2)} → ${decQ(it.fnv, 2)}). ${stop ? `∇f(v<sub>1</sub>) = (0, 0) olduğu için algoritma tek adımda durdu${G.notes ? ' (notlardaki gibi v* = (3, 2), z = 0)' : ''}.` : `‖∇f(v<sub>1</sub>)‖ ≥ 0.01 olduğundan bir sonraki adımda devam edilir.`}</div>`;
      }
    };

    specs.forEach((sp, i) => mountQ($(el, `#wq${i + 1}`), sp, () => {
      st.q++;
      if (i >= 5) st.gEndDone++;
      upd();
    }));
    mountMcq($(el, '#m5'), sc.gradStopQ, null, () => { st.stopOk = true; upd(); });
    upd();
  }

  /* ---------------- 6 · Zigzag (notlarda yok) */
  function s6(el, sc) {
    let a = 6, k = 4, timer = null;

    const stopPlay = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#b6play');
      if (b) b.textContent = '▶ Oynat';
    };

    el.innerHTML = `${kick('Sezgi · Yavaş yakınsama (notlarda yok)')}<h2>Uzun elipslerde neden zigzag olur?</h2>
    <p>Ex 4.21'de eş-değer eğrileri <b>çember</b> (a = 1) olduğu için gradient search tek adımda hedefe vardı. Aşağıda <b>min f(x<sub>1</sub>, x<sub>2</sub>) = x<sub>1</sub><sup>2</sup> + a·x<sub>2</sub><sup>2</sup></b> (v<sub>0</sub> = (3, 1), notlarda yok) için elips oranını <b>a</b> ile uzat ve adımları izle.</p>
    <div class="w-box">
      <div class="uc-svgbox"><svg class="w-chart" id="c6" role="img" aria-label="Elips eş-değer eğrilerinde gradient search zigzag yolu"></svg></div>
      <div class="uc-sliders">
        <label>Elips oranı <b>a = <span id="va6">6</span></b> <span class="w-note">(1 = çember, 10 = dar vadi)</span>
          <input type="range" id="ra6" min="1" max="10" step="1" value="6" aria-label="elips oranı a">
        </label>
        <label>İterasyon <b>k = <span id="vk6">4</span></b>
          <input type="range" id="rk6" min="0" max="8" step="1" value="4" aria-label="gösterilen iterasyon sayısı k">
        </label>
      </div>
      <div class="w-row" style="margin-top:8px">
        <button class="btn primary sm" id="b6play" type="button">▶ Oynat</button>
        <button class="btn ghost sm" id="b6circ" type="button">Çember (a = 1)</button>
        <button class="btn ghost sm" id="b6ell" type="button">Dar vadi (a = 8)</button>
      </div>
      <div class="w-kpi" id="k6"></div>
    </div>
    <div id="m6"></div>`;

    const svg = $(el, '#c6');

    function draw() {
      const ZG = zigzagRun(a, k);
      const pts = ZG.pts;
      const last = pts[pts.length - 1];
      const lastG = ZG.grads[ZG.grads.length - 1];
      const lastF = ZG.fvals[ZG.fvals.length - 1];
      const f = (x, y) => x * x + a * y * y;
      $(el, '#va6').textContent = String(a);
      $(el, '#vk6').textContent = String(k);
      $(el, '#ra6').value = String(a);
      $(el, '#rk6').value = String(k);

      const pl = plane(svg, { x: [-0.8, 3.8], y: [-1.5, 1.5], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 480, narrow: 330 });
      let g = pl.axes();
      const f0 = 9 + a;
      [0.06, 0.2, 0.45, 0.75, 1].forEach((r) => {
        g += pl.segs(contour(f, f0 * r, -0.8, 3.8, -1.5, 1.5, 56), 'stroke="var(--muted)" stroke-width="1.15" opacity="0.45"');
      });
      // Optimum (0, 0)
      g += `<circle cx="${pl.X(0).toFixed(1)}" cy="${pl.Y(0).toFixed(1)}" r="5" fill="var(--good)" stroke="var(--card)" stroke-width="1.5"/>`;

      // Zigzag yolu
      for (let i = 0; i + 1 < pts.length; i++) {
        g += arrowSvg(pl.X(pts[i][0]), pl.Y(pts[i][1]), pl.X(pts[i + 1][0]), pl.Y(pts[i + 1][1]), 'var(--acc)', 2.3);
      }
      pts.forEach((p, i) => {
        g += `<circle cx="${pl.X(p[0]).toFixed(1)}" cy="${pl.Y(p[1]).toFixed(1)}" r="${i === pts.length - 1 ? 5.5 : 3.5}" fill="${i === 0 ? 'var(--c-conf)' : 'var(--acc)'}"/>`;
      });

      const labels = [
        { x: pl.X(0), y: pl.Y(0), text: 'x*', w: 24, pref: [-14, 15], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
        { x: pl.X(3), y: pl.Y(1), text: 'v₀', w: 24, pref: [12, -12], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' },
      ];
      if (pts.length > 1 && Math.hypot(last[0], last[1]) > 0.15) {
        labels.push({ x: pl.X(last[0]), y: pl.Y(last[1]), text: `v${subs(pts.length - 1)}`, w: 26, pref: [0, 16], style: 'font-size:11.5px;font-weight:700;fill:var(--acc)' });
      }
      g += placeLabels(labels, 40, pl.W - 20, 20, pl.H - 36);
      svg.innerHTML = g;

      const gn = Math.hypot(lastG[0], lastG[1]);
      $(el, '#k6').innerHTML = `
        <div><div class="k">Aktif nokta v<sub>${pts.length - 1}</sub></div><div class="v">(${dec(last[0], 2)}, ${dec(last[1], 2)})</div></div>
        <div><div class="k">f(v<sub>${pts.length - 1}</sub>)</div><div class="v ${lastF < 0.05 ? 'hi' : ''}">${dec(lastF, 3)}</div></div>
        <div><div class="k">‖∇f‖</div><div class="v ${gn < 0.01 ? 'hi' : 'ac'}">${dec(gn, 2)}</div></div>
        <div><div class="k">Gerçek adım</div><div class="v">${pts.length - 1}${a === 1 && k >= 1 ? ' (bitti!)' : ''}</div></div>`;
    }

    $(el, '#ra6').addEventListener('input', (e) => { stopPlay(); a = +e.target.value; draw(); });
    $(el, '#rk6').addEventListener('input', (e) => { stopPlay(); k = +e.target.value; draw(); });
    $(el, '#b6circ').onclick = () => { stopPlay(); a = 1; k = 1; draw(); };
    $(el, '#b6ell').onclick = () => { stopPlay(); a = 8; k = 6; draw(); };
    $(el, '#b6play').onclick = () => {
      if (timer) { stopPlay(); return; }
      k = 0; draw();
      $(el, '#b6play').textContent = '⏸ Duraklat';
      const delay = reducedMotion() ? 350 : 650;
      const tick = () => {
        if (!el.isConnected || k >= 8 || (a === 1 && k >= 1)) { stopPlay(); return; }
        k++; draw();
        if (el.isConnected && k < 8 && !(a === 1 && k >= 1)) timer = setTimeout(tick, delay);
        else stopPlay();
      };
      timer = setTimeout(tick, 250);
    };

    mountMcq($(el, '#m6'), sc.s6q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 7 · Newton adımı + Ex 4.22 ilk iterasyonu */
  function s7(el, sc) {
    const N = sc.newtonEx;
    const st = N.run.its[0];
    let aDemo = 6;
    const done = { tbl: false, qs: 0 };

    el.innerHTML = `${kick(N.notes ? 'Newton yöntemi · Örnek 4.22' : 'Newton yöntemi · Yeni sayılar')}<h2>İkinci derece eğrilikle doğrudan atla</h2>
    <p>Zigzag'ı aşmak için f'yi bulunduğu noktada <b>2. derece Taylor</b> ile yaklaştırıp o çanağın durağan noktasına atlarız:</p>
    <div class="w-formula uc-formula-flex">
      <span>H(x<sup>(k)</sup>) Δx = −∇f(x<sup>(k)</sup>)</span>
      <span>x<sup>(k+1)</sup> = x<sup>(k)</sup> + Δx</span>
      <span>Tek değişken: Δx = −${frac('f\'(x)', 'f\'\'(x)')}</span>
    </div>
    <div class="w-callout"><b>Notlardaki baskı hatasına dikkat (s. 74):</b> Tek değişken formülünde notlarda <code>Δx = f'(x) / f''(x)</code> yazıyor; doğrusu genel <code>H Δx = −∇f</code> denklemiyle tutarlı olarak <b>Δx = −f'(x) / f''(x)</b> biçimindedir.</div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:4px">
        <b>Kuadratik karşılaştırma: Gradient vs Newton (notlarda yok)</b>
        <span class="uc-badge ok">Newton: 1 adım</span>
      </div>
      <div class="uc-svgbox"><svg class="w-chart" id="c7" role="img" aria-label="Gradient search zigzag yolu ile Newton tek adım karşılaştırması"></svg></div>
      <label style="font-size:13px;display:block;margin-top:6px">Elips oranı <b>a = <span id="va7">6</span></b> (min x<sub>1</sub><sup>2</sup> + a·x<sub>2</sub><sup>2</sup>, başlangıç (3, 1))
        <input type="range" id="ra7" min="1" max="10" step="1" value="6" aria-label="kuadratik karşılaştırma elips oranı a">
      </label>
      <p class="w-note" style="margin-bottom:0">Elips ne kadar uzarsa uzasın kuadratik bir fonksiyonun 2. derece Taylor yaklaşımı <i>kendisi</i> olduğundan Newton <b>tek adımda</b> x* = (0, 0) noktasına iner.</p>
    </div>

    <div class="w-box">
      <h3 style="margin-top:0">${N.notes ? 'Örnek 4.22 · İlk Newton iterasyonu' : '4. derece fonksiyonda ilk Newton iterasyonu'}</h3>
      <div class="w-quote"><b>min f(x, y) = ${N.fTxt}</b>, &nbsp; başlangıç <b>x<sup>(0)</sup> = ${vec2(N.x0, 2)}</b>.
        ${N.notes ? '<span class="w-note">(Notlarda s. 75\'te çözüm verilmemiş; burada 4 ondalıkla ilk adımı yapıyoruz.)</span>' : ''}
      </div>
      <p class="w-note">∇f(x, y) = (${N.gxTxt}, &nbsp; ${N.gyTxt}) &nbsp;|&nbsp; H(x, y) = <span class="uc-mat"><span>${N.hxxTxt}</span><span>${N.hxyTxt}</span><span>${N.hxyTxt}</span><span>${N.hyyTxt}</span></span></p>
      <div id="t7"></div>
      <div style="margin-top:10px">${qslots(4)}</div>
    </div>
    <div id="done7"></div>`;

    const svg = $(el, '#c7');
    function drawDemo() {
      $(el, '#va7').textContent = String(aDemo);
      const ZG = zigzagRun(aDemo, 6);
      const f = (x, y) => x * x + aDemo * y * y;
      const pl = plane(svg, { x: [-0.8, 3.8], y: [-1.4, 1.4], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 460, narrow: 330 });
      let g = pl.axes();
      const f0 = 9 + aDemo;
      [0.12, 0.35, 0.7, 1].forEach((r) => {
        g += pl.segs(contour(f, f0 * r, -0.8, 3.8, -1.4, 1.4, 50), 'stroke="var(--muted)" stroke-width="1.1" opacity="0.4"');
      });
      // Gradient zigzag (turuncu kesikli)
      for (let i = 0; i + 1 < ZG.pts.length; i++) {
        g += arrowSvg(pl.X(ZG.pts[i][0]), pl.Y(ZG.pts[i][1]), pl.X(ZG.pts[i + 1][0]), pl.Y(ZG.pts[i + 1][1]), 'var(--c-acc)', 1.8, '4 3');
      }
      // Newton tek adım (yeşil düz)
      g += arrowSvg(pl.X(3), pl.Y(1), pl.X(0), pl.Y(0), 'var(--good)', 3);
      g += `<circle cx="${pl.X(3).toFixed(1)}" cy="${pl.Y(1).toFixed(1)}" r="4.5" fill="var(--c-conf)"/>`;
      g += `<circle cx="${pl.X(0).toFixed(1)}" cy="${pl.Y(0).toFixed(1)}" r="5" fill="var(--good)" stroke="var(--card)" stroke-width="1.5"/>`;
      g += placeLabels([
        { x: pl.X(3), y: pl.Y(1), text: 'x⁰', w: 24, pref: [12, -12], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' },
        { x: pl.X(0), y: pl.Y(0), text: 'x*', w: 24, pref: [-14, 14], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
        { x: pl.X(1.5), y: pl.Y(0.5), text: 'Newton (1 adım)', w: 102, pref: [-14, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
        { x: pl.X(2.1), y: pl.Y(-0.35), text: 'Gradient', w: 60, pref: [0, 14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-acc)' },
      ], 40, pl.W - 20, 20, pl.H - 36);
      svg.innerHTML = g;
    }

    const updDone = () => {
      if (done.tbl && done.qs === 4) {
        const p = N.places;
        const extra = N.notes
          ? ' İterasyonlara devam edilirse 6 adımda x* = (−0.5, −0.5) (∇f = (0, 0), f = 0.375) yerel minimumuna ulaşılır.'
          : ` Yeni noktada ‖∇f(x⁽¹⁾)‖ ≈ ${dec(norm2(N.run.gEnd), 2)} (başlangıçta ${dec(norm2(st.g), 2)}).`;
        $(el, '#done7').innerHTML = `<div class="w-callout"><b>İlk Newton iterasyonu tamam.</b> Δx = ${vec2(st.dx, p)} ⇒ <b>x<sup>(1)</sup> = ${vec2(st.nx, p)}</b>.${extra} Bedeli: her adımda Hessian + lineer sistem çözmek yüksek boyutta pahalıdır.</div>`;
      }
    };

    mountTable($(el, '#t7'), newtonTableSpec(N), () => { done.tbl = true; updDone(); });
    chain(el, newtonStepSpecs(N), () => { done.qs = 4; updDone(); });
    $(el, '#ra7').addEventListener('input', (e) => { aDemo = +e.target.value; drawDemo(); });
    onResize(el, drawDemo);
    drawDemo();
  }

  /* ---------------- 8 · Sıra sende: 1 gradient + 1 Newton iterasyonu */
  function s8(el, sc) {
    const G = sc.turnGrad;
    const N = sc.turnNewton;
    const st = { gQ: 0, gStop: false, nTbl: false, nQ: 0 };

    el.innerHTML = `${kick(G.notInNotes ? 'Sıra sende · Yeni sayılar (notlarda yok)' : 'Sıra sende · Rastgele sayılar')}<h2>Bir gradient, bir Newton iterasyonu çöz</h2>
    <p>İki yöntemi art arda dene. Tüm ara sonuçlar en fazla 2 ondalık basamaklı çıkar.</p>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <b>Bölüm A · Gradient Search (1 iterasyon)</b>
        <span class="uc-badge">${G.sense === 'max' ? 'max · +∇f' : 'min · −∇f'}</span>
      </div>
      <div class="w-quote"><b>${G.sense}</b> f(x<sub>1</sub>, x<sub>2</sub>) = ${G.fTxt}, &nbsp; <b>v<sub>0</sub> = ${vec2(G.v0, 2)}</b>.</div>
      <div id="g8q">${qslots(5)}</div>
      <p class="w-note" id="w8gm">Durma kararı, v<sub>1</sub> bulunduktan sonra açılır.</p>
      <div id="m8g" hidden></div>
    </div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <b>Bölüm B · Newton's Method (1 iterasyon)</b>
        <span class="uc-badge ok">H Δx = −∇f</span>
      </div>
      <div class="w-quote"><b>${N.sense}</b> f(x<sub>1</sub>, x<sub>2</sub>) = ${N.fTxt}, &nbsp; <b>x<sup>(0)</sup> = ${vec2(N.x0, 2)}</b>.</div>
      <div id="t8n"></div>
      <div id="n8q" style="margin-top:10px">${qslots(4)}</div>
    </div>
    <div id="done8"></div>`;

    const upd = () => {
      const unlockG = st.gQ >= 5;
      $(el, '#m8g').hidden = !unlockG;
      $(el, '#w8gm').hidden = unlockG;
      if (st.gQ === 5 && st.gStop && st.nTbl && st.nQ === 4) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>İki bölüm de tamam.</b> Gradient: v<sub>1</sub> = <b>${vec2(G.run.vEnd, 2)}</b> (gerçek optimum ${vec2(G.xs, 2)}). Newton: x<sup>(1)</sup> = <b>${vec2(N.run.xEnd, 2)}</b> — f kuadratik olduğundan Newton tek adımda ∇f = (0, 0) noktasına indi.</div>`;
      }
    };

    const gWrap = $(el, '#g8q');
    gradStepSpecs(G, false).forEach((sp, i) => mountQ($(gWrap, `#wq${i + 1}`), sp, () => { st.gQ++; upd(); }));
    mountMcq($(el, '#m8g'), sc.turnGradStopQ, null, () => { st.gStop = true; upd(); });

    mountTable($(el, '#t8n'), newtonTableSpec(N), () => { st.nTbl = true; upd(); });
    const nWrap = $(el, '#n8q');
    newtonStepSpecs(N).forEach((sp, i) => mountQ($(nWrap, `#wq${i + 1}`), sp, () => { st.nQ++; upd(); }));
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Analitik çözümü dene (∇f = 0):</b> Tüm birinci kısmi türevleri sıfıra eşitleyip bütün durağan noktaları bul.</li>
      <li><b>Hessian ile sınıflandır:</b> 2 değişkende det H = f<sub>xx</sub>·f<sub>yy</sub> − f<sub>xy</sub><sup>2</sup>. det H &gt; 0 ve f<sub>xx</sub> &gt; 0 ⇒ local min; det H &gt; 0 ve f<sub>xx</sub> &lt; 0 ⇒ local max; det H &lt; 0 ⇒ saddle; det H = 0 ise test karar vermez. Global için convexity/concavity kontrol et.</li>
      <li><b>Gradient search yönü ve adım boyu:</b> Max'ta v<sub>k+1</sub> = v<sub>k</sub> + t<sub>k</sub>∇f(v<sub>k</sub>), min'de v<sub>k+1</sub> = v<sub>k</sub> − t<sub>k</sub>∇f(v<sub>k</sub>). t<sub>k</sub> ≥ 0 değerini tek değişkenli φ(t) = f(v<sub>k</sub> ± t∇f) probleminden bul.</li>
      <li><b>Newton adımı ve eksi işareti:</b> H(x<sup>(k)</sup>) Δx = −∇f(x<sup>(k)</sup>) sistemini çöz, x<sup>(k+1)</sup> = x<sup>(k)</sup> + Δx. Tek değişkende Δx = −f'(x)/f''(x) (notlar s. 74'te eksi eksik). Kuadratik fonksiyonda tek adımda durağan noktaya gider.</li>
      <li><b>Durma ölçütü:</b> Sayısal yöntemlerde ‖∇f(x<sup>(k)</sup>)‖ &lt; 0.01 olunca dur; sonuç durağan noktaya yakındır.</li>
    </ol></div>
    <div id="quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/hessian-classify">🧮 Hessian alıştırması</a>
      <a class="btn ghost" href="#/d/gradient-search">🧮 Gradient Search alıştırması</a>
      <a class="btn ghost" href="#/d/newton-method">🧮 Newton alıştırması</a>
      <a class="btn ghost" href="#/t/4.6/kavram">✅ 4.6 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 71–75 (Winston 11.6–11.7).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    injectStyle('uc-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '4.6',
    title: 'Adım adım: Kısıtsız NLP (Hessian, Gradient, Newton)',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      poly, pdiff, evalPoly, fmtPoly,
      hessNotes419, genHessWalk, hessStatMcq, hessTableSpec, hessClassMcqs,
      gradNotes421, genGradWalk, gradStepSpecs, gradStopMcq,
      zigzagRun,
      newtonNotes422, genNewtonQuartic, turnGradSeed0, turnNewtonSeed0, genNewtonQuadWalk,
      newtonTableSpec, newtonStepSpecs,
      step1Mcq, step3Mcq, step6Mcq, genQuiz,
    },
  });
})();
