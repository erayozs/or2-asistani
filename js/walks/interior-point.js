/* Adım adım interaktif anlatım — 5.0 Interior Point Methods: Affine Scaling (ders notu s. 80–82, Rardin 6.1).
   OR.registerWalk({ topic: '5.0', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 5.1 Frannie's Firewood: max 90x₁ + 150x₂, 0.5x₁ + x₂ + s₁ = 3, x⁰ = (1, 0.5, 2))
            ve adım 8 için temiz bir min örneği (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar (tüm ara değerler en fazla 2 ondalık).
   Saf kısım Node'da test edilir: tests/walk-interior-point.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, num, near, clamp, subs, trap, mcq, clipHalf,
    $, kick, frac, reducedMotion, injectStyle,
    mountQ, mountMcq, chain, qslots, mountQuiz, mountTable,
    hatchDef, onResize, plane, drag, mountWalk,
  } = K;

  const F = (x) => OR.F(x);
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const toN = (q) => (typeof q === 'number' ? q : q.toNumber());
  const isN2 = (q) => F(q).isNice(2);
  const par = (v, p = 4) => (v < 0 ? `(${dec(v, p)})` : dec(v, p));
  const vec3 = (v, p = 4) => `(${dec(v[0], p)}, ${dec(v[1], p)}, ${dec(v[2], p)})`;
  const vec2 = (v, p = 2) => `(${dec(v[0], p)}, ${dec(v[1], p)})`;

  function safeTrap(ans, spTol, v, trTol, msg) {
    if (!Number.isFinite(v)) return null;
    if (Math.abs(v - ans) <= Math.max(0.015, 3.2 * (spTol || 1e-6) + trTol)) return null;
    return trap(ans, v, trTol, msg);
  }

  function fmtLin2(c1, c2, names) {
    const nm = names || ['x<sub>1</sub>', 'x<sub>2</sub>'];
    const parts = [];
    [c1, c2].forEach((v, i) => {
      if (Math.abs(v) < 1e-12) return;
      const neg = v < 0;
      const mag = Math.abs(v);
      const cs = Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 2);
      if (!parts.length) parts.push(`${neg ? '−' : ''}${cs}${nm[i]}`);
      else parts.push(`${neg ? ' − ' : ' + '}${cs}${nm[i]}`);
    });
    return parts.join('') || '0';
  }

  // ------------------------------------------------------------------ saf matematik çekirdeği
  // Tek kısıtlı LP (a1·x1 + a2·x2 + s1 = b, x >= 0) için tam rasyonel 1 affine scaling iterasyonu
  function affineStepExact(A, c, x0, sense, alpha) {
    const Av = A.map(F), cv = c.map(F), xv = x0.map(F);
    const al = F(alpha === undefined ? '0.8' : alpha);
    const s = sense === 'max' ? F(1) : F(-1);
    const D = xv.slice();
    const At = Av.map((a, i) => a.mul(D[i]));
    const ct = cv.map((ci, i) => ci.mul(D[i]));
    const aa = At.reduce((acc, q) => acc.add(q.mul(q)), F(0));
    const ac = At.reduce((acc, q, i) => acc.add(q.mul(ct[i])), F(0));
    const lam = ac.div(aa);
    const Pc = ct.map((q, i) => q.sub(At[i].mul(lam)));
    const cp = Pc.map((q) => q.mul(s));
    const negs = cp.filter((q) => q.lt(0));
    if (!negs.length) return null;
    let v = negs[0].abs();
    for (const q of negs) if (q.abs().gt(v)) v = q.abs();
    const stepScale = al.div(v);
    const xTilde = cp.map((q) => F(1).add(stepScale.mul(q)));
    const xNew = xTilde.map((q, i) => D[i].mul(q));
    const z0 = cv.reduce((acc, q, i) => acc.add(q.mul(xv[i])), F(0));
    const z1 = cv.reduce((acc, q, i) => acc.add(q.mul(xNew[i])), F(0));
    const checkAx = Av.reduce((acc, q, i) => acc.add(q.mul(xNew[i])), F(0));
    return { D, At, ct, aa, ac, lam, Pc, cp, v, stepScale, xTilde, xNew, z0, z1, checkAx, alpha: al };
  }

  function plainStep(st) {
    return {
      D: st.D.map(toN),
      At: st.At.map(toN),
      ct: st.ct.map(toN),
      aa: toN(st.aa),
      ac: toN(st.ac),
      lam: toN(st.lam),
      Pc: st.Pc.map(toN),
      cp: st.cp.map(toN),
      v: toN(st.v),
      stepScale: toN(st.stepScale),
      xTilde: st.xTilde.map(toN),
      xNew: st.xNew.map(toN),
      z0: toN(st.z0),
      z1: toN(st.z1),
      checkAx: toN(st.checkAx),
      alpha: toN(st.alpha),
    };
  }

  // Çoklu iterasyon (ondalık — Adım 1 ve Adım 7 görselleri için)
  function affineRun(A, c, x0, sense, alpha, steps) {
    let x = x0.slice();
    const s = sense === 'max' ? 1 : -1;
    const zOf = (v) => c[0] * v[0] + c[1] * v[1] + (c[2] || 0) * v[2];
    const out = [{ k: 0, x: x.slice(), xTilde: [1, 1, 1], cp: null, v: null, z: zOf(x) }];
    for (let k = 1; k <= steps; k++) {
      const At = A.map((a, i) => a * x[i]);
      const ct = c.map((ci, i) => ci * x[i]);
      const aa = At[0] * At[0] + At[1] * At[1] + At[2] * At[2];
      if (aa < 1e-18) break;
      const ac = At[0] * ct[0] + At[1] * ct[1] + At[2] * ct[2];
      const lam = ac / aa;
      const cp = ct.map((v, i) => s * (v - At[i] * lam));
      const negs = cp.filter((q) => q < -1e-12);
      if (!negs.length) break;
      const v = Math.max(...negs.map(Math.abs));
      if (v < 1e-12) break;
      const xTilde = cp.map((ci) => 1 + (alpha / v) * ci);
      const next = xTilde.map((xi, i) => x[i] * xi);
      if (next.some((q) => !Number.isFinite(q) || q <= 1e-14)) break;
      x = next;
      out.push({ k, x: x.slice(), xTilde, cp, v, z: zOf(x) });
    }
    return out;
  }

  // Tek satırlı A için d vektörünü {AΔx = 0} uzayına projekte eder: Pd = d − Aᵀ (Ad / AAᵀ)
  function projectVec(A, d) {
    const aa = A.reduce((s, a) => s + a * a, 0);
    const ad = A.reduce((s, a, i) => s + a * d[i], 0);
    const lam = ad / aa;
    const pd = d.map((di, i) => di - A[i] * lam);
    const check = A.reduce((s, a, i) => s + a * pd[i], 0);
    return { aa, ad, lam, pd, check };
  }

  // Ölçeklemesiz projeksiyon adımı (Adım 4 karşılaştırması için)
  function unscaledStep(A, c, x0, sense, alpha) {
    const s = sense === 'max' ? 1 : -1;
    const pr = projectVec(A, c);
    const d = pr.pd.map((v) => s * v);
    let tMax = Infinity;
    d.forEach((di, i) => {
      if (di < -1e-12) tMax = Math.min(tMax, -x0[i] / di);
    });
    if (!Number.isFinite(tMax)) return { d, tMax: 0, xNew: x0.slice(), z1: c[0] * x0[0] + c[1] * x0[1] };
    const xNew = x0.map((xi, i) => xi + alpha * tMax * d[i]);
    const z1 = c[0] * xNew[0] + c[1] * xNew[1];
    return { d, tMax, xNew, z1 };
  }

  // Tek kısıtlı LP'nin üç köşesi, optimumu ve Dantzig simplex yolu
  function solveCorners(A, b, c, sense) {
    const xMax = b / A[0], yMax = b / A[1];
    const corners = [
      { id: 'O', x: [0, 0, b], z: 0 },
      { id: 'X1', x: [xMax, 0, 0], z: c[0] * xMax },
      { id: 'X2', x: [0, yMax, 0], z: c[1] * yMax },
    ];
    const sorted = corners.slice().sort((u, v) => (sense === 'max' ? v.z - u.z : u.z - v.z));
    const opt = sorted[0];
    // Simplex yolu (O'dan başlayarak en büyük anlık iyileştiren kenardan)
    const s = sense === 'max' ? 1 : -1;
    const path = [corners[0]];
    if (opt.id !== 'O') {
      const imp1 = s * c[0], imp2 = s * c[1];
      const first = imp1 >= imp2 ? corners[1] : corners[2];
      if (s * first.z > 1e-9) {
        path.push(first);
        if (first.id !== opt.id) path.push(opt);
      } else {
        path.push(opt);
      }
    }
    return { corners, opt, second: sorted[1], xMax, yMax, simplex: path };
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function buildLP(A, b, c, x0, sense, meta) {
    const exact = affineStepExact(A, c, x0, sense, F('0.8'));
    const step1 = plainStep(exact);
    const An = A.map(toN), bn = toN(b), cn = c.map(toN), x0n = x0.map(toN);
    const geom = solveCorners(An, bn, cn, sense);
    return Object.assign({
      A: An, b: bn, c: cn, x0: x0n, sense,
      objTxt: fmtLin2(cn[0], cn[1]),
      conTxt: `${fmtLin2(An[0], An[1])} + s<sub>1</sub> = ${dec(bn, 2)}`,
      ineqTxt: `${fmtLin2(An[0], An[1])} ≤ ${dec(bn, 2)}`,
      step1,
      opt: geom.opt,
      xMax: geom.xMax,
      yMax: geom.yMax,
      simplex: geom.simplex,
      places: 2,
      notes: false,
      notInNotes: false,
    }, meta || {});
  }

  // Ders notu Örnek 5.1: Frannie's Firewood (s. 82)
  function notesExample() {
    return buildLP(
      [F('0.5'), F(1), F(1)],
      F(3),
      [F(90), F(150), F(0)],
      [F(1), F('0.5'), F(2)],
      'max',
      { places: 4, notes: true, name: "Frannie's Firewood (Örnek 5.1)" }
    );
  }

  // Adım 8 seed 0: temiz 2 ondalıklı min örneği (notlarda yok)
  // min −12x1 + 9x2, s.t. 2x1 + x2 + s1 = 6, x0 = (1, 2, 2)
  // D = diag(1,2,2), At = [2,2,2], ct = [-12,18,0], aa = 12, ac = 12, lam = 1
  // Pc = (-14, 16, -2) => min: cp = -Pc = (14, -16, 2), v = 16, a/v = 0.05
  // xTilde = (1.7, 0.2, 1.1), x1 = (1.7, 0.4, 2.2), z: 6 -> -16.8, opt (3, 0, 0), z* = -36
  function turnSeed0() {
    return buildLP(
      [F(2), F(1), F(1)],
      F(6),
      [F(-12), F(9), F(0)],
      [F(1), F(2), F(2)],
      'min',
      { places: 2, notes: false, notInNotes: true }
    );
  }

  // Temiz geometri havuzu (tek kısıtlı, 2 değişkenli + slack, b tam sayı, eksen kesimleri 2..12)
  const CLEAN_GEOMS = (() => {
    const aOpts = [F('0.5'), F(1), F(2)];
    const xOpts = [F('0.5'), F(1), F('1.5'), F(2), F(3), F(4)];
    const list = [];
    for (const a1 of aOpts) {
      for (const a2 of aOpts) {
        for (const x1 of xOpts) {
          for (const x2 of xOpts) {
            for (const s1 of xOpts) {
              if (x1.eq(x2) && x2.eq(s1)) continue;
              const b = a1.mul(x1).add(a2.mul(x2)).add(s1);
              if (!b.isInt() || b.lt(3) || b.gt(12)) continue;
              const xm = b.div(a1), ym = b.div(a2);
              if (xm.lt(2) || xm.gt(12) || ym.lt(2) || ym.gt(12)) continue;
              const t1 = a1.mul(x1), t2 = a2.mul(x2), t3 = s1;
              const aa = t1.mul(t1).add(t2.mul(t2)).add(t3.mul(t3));
              if (!aa.isNice(2)) continue;
              list.push({ A: [a1, a2, F(1)], b, x0: [x1, x2, s1] });
            }
          }
        }
      }
    }
    return list;
  })();

  function genCleanLP(r, sensePref) {
    const alpha = F('0.8');
    for (let t = 0; t < 4000; t++) {
      const g = r.pick(CLEAN_GEOMS);
      const sense = sensePref || r.pick(['max', 'min']);
      let c1, c2;
      if (sense === 'max') {
        c1 = F(r.int(1, 14) * r.pick([2, 3, 4, 5]));
        c2 = F(r.int(1, 14) * r.pick([2, 3, 4, 5]));
      } else {
        const mode = r.pick([0, 1, 2]);
        if (mode === 0) {
          c1 = F(-r.int(1, 12) * r.pick([2, 3, 4]));
          c2 = F(r.int(1, 12) * r.pick([2, 3, 4]));
        } else if (mode === 1) {
          c1 = F(r.int(1, 12) * r.pick([2, 3, 4]));
          c2 = F(-r.int(1, 12) * r.pick([2, 3, 4]));
        } else {
          c1 = F(r.int(1, 12) * r.pick([2, 3, 4]));
          c2 = F(r.int(1, 12) * r.pick([2, 3, 4]));
        }
      }
      const c = [c1, c2, F(0)];
      const An = g.A.map(toN), bn = toN(g.b), cn = c.map(toN);
      const geom = solveCorners(An, bn, cn, sense);
      if (Math.abs(geom.opt.z - geom.second.z) < 4) continue;
      const st = affineStepExact(g.A, c, g.x0, sense, alpha);
      if (!st) continue;
      if (st.cp.some((q) => q.isZero()) || st.lam.isZero()) continue;
      if (st.cp.some((q) => q.abs().gt(80))) continue;
      if (![...st.At, ...st.ct, st.aa, st.ac, st.lam, ...st.cp, st.v, ...st.xTilde, ...st.xNew, st.z0, st.z1].every(isN2)) continue;
      if (sense === 'max' ? !st.z1.gt(st.z0) : !st.z1.lt(st.z0)) continue;
      return buildLP(g.A, g.b, c, g.x0, sense, { places: 2, notes: false, notInNotes: false });
    }
    return sensePref === 'max' ? notesExample() : turnSeed0();
  }

  // ------------------------------------------------------------------ soru ve tablo üreteçleri (saf)
  // Adım 1 MCQ: Simplex vs IPM
  function step1Mcq(rs) {
    return mcq(
      rs,
      'Interior Point Methods (IPM) ile Simplex karşılaştırıldığında hangisi doğrudur?',
      [
        'IPM iterasyon başına daha çok hesap yapar ama çok daha az iterasyonda (polynomial: b·n<sup>c</sup>) sonuca ulaşır',
        'IPM iterasyon başına daha az hesap yapar ama daha çok iterasyon gerektirir',
        'İkisi de feasible bölgenin sınırında extreme point\'ten extreme point\'e yürür',
        'Simplex polynomial (b·n<sup>c</sup>), IPM ise exponential (a·2<sup>n</sup>) zamanlıdır',
      ],
      0,
      'Notlar (s. 80): IPM iterasyon başına daha fazla iş (projeksiyon ve matris işlemleri) yapar, ancak iterasyon sayısı dramatik biçimde düşer ve en kötü durum süresi polynomial (b·n<sup>c</sup>) olur.',
      {
        1: 'Tam tersi: Simplex tek pivotla hızlı iterasyon yapar ama çok adım atabilir; IPM iterasyon başına ağırdır ama çok az adım atar.',
        2: 'Sınırda köşeden köşeye giden Simplex\'tir; IPM doğrudan iç bölgeden geçer, sınıra yalnız optimal çözümde yaklaşır.',
        3: 'Süre sınırları ters yazılmış: Simplex exponential (a·2<sup>n</sup>), IPM polynomial (b·n<sup>c</sup>).',
      }
    );
  }

  // Adım 2 MCQ: Hangisi interior point?
  function step2Mcq(rs, M) {
    const [a1, a2] = M.A;
    const b = M.b;
    const [x1, x2, s1] = M.x0;
    const good = vec3([x1, x2, s1], 2);
    // Sınır noktası 1: s1 = 0 (kenar üzerinde, x1 > 0, x2 > 0)
    const bx1 = r2(M.xMax / 2), bx2 = r2((b - a1 * bx1) / a2);
    const bnd1 = vec3([bx1, bx2, 0], 2);
    // Köşe noktası: x2 = 0, s1 = 0
    const bnd2 = vec3([r2(M.xMax), 0, 0], 2);
    // Infeasible nokta: tüm bileşenler > 0 ama Ax != b
    const inf = vec3([x1, x2, r2(s1 + 1)], 2);
    const opts = [good, bnd1, bnd2, inf];
    return mcq(
      rs,
      `Standart formdaki <b>${M.conTxt}</b> (x<sub>1</sub>, x<sub>2</sub>, s<sub>1</sub> ≥ 0) kısıtı için aşağıdakilerden hangisi bir <b>interior point</b>'tir?`,
      opts,
      0,
      `${good}: ${dec(a1, 2)}·${dec(x1, 2)} + ${dec(a2, 2)}·${dec(x2, 2)} + ${dec(s1, 2)} = ${dec(b, 2)} (feasible) ve tüm bileşenler kesinlikle pozitif (&gt; 0) ⇒ <b>interior point</b>.`,
      {
        1: `${bnd1} eşitliği sağlar ama s<sub>1</sub> = 0 olduğu için feasible bölgenin <b>sınırındadır</b>, iç noktası değildir.`,
        2: `${bnd2} bir extreme point (köşe) çözümüdür; x<sub>2</sub> = 0 ve s<sub>1</sub> = 0 olduğundan sınırda kalır.`,
        3: `Tüm bileşenler pozitif görünse de ${dec(a1, 2)}·${dec(x1, 2)} + ${dec(a2, 2)}·${dec(x2, 2)} + ${dec(r2(s1 + 1), 2)} = ${dec(r2(b + 1), 2)} ≠ ${dec(b, 2)} — bu nokta <b>infeasible</b>.`,
      },
      { optw: 160 }
    );
  }

  // Adım 3 tablo: A = [1, 1, 1], d = (3, 0, 0) projeksiyonu (notlarda yok, ch5 özetindeki küçük örnek)
  function step3TableSpec() {
    // AA^T = 3, Ad = 3, lam = 1, Pd = (2, -1, -1)
    return {
      head: ['Bileşen', 'Δx<sub>1</sub>', 'Δx<sub>2</sub>', 'Δx<sub>3</sub>'],
      hint: 'Pd = d − A<sup>T</sup>·(Ad ÷ AA<sup>T</sup>) formülünü her bileşene uygula ve toplamın 0 olduğunu kontrol et.',
      rows: [[
        '<b>Δx = Pd</b>',
        {
          ans: 2, tol: 0.01, show: '2', aria: 'projeksiyon birinci bileşen',
          hint: 'd₁ − a₁·(Ad ÷ AAᵀ) değerini hesapla.',
          traps: [
            safeTrap(2, 0.01, 3, 0.01, 'Bu projekte edilmemiş d₁ bileşeni; Aᵀ·(Ad ÷ AAᵀ) terimini çıkarmalısın.'),
            safeTrap(2, 0.01, 1, 0.01, 'Bu d − Pd (satır uzayı bileşeni) olur; P = I − Aᵀ(AAᵀ)⁻¹A için d\'den çıkarmalısın.'),
          ].filter(Boolean),
        },
        {
          ans: -1, tol: 0.01, show: '−1', aria: 'projeksiyon ikinci bileşen',
          hint: 'd₂ = 0 olduğundan 0 − a₂·(Ad ÷ AAᵀ) negatif çıkar.',
          traps: [
            safeTrap(-1, 0.01, 1, 0.01, 'İşaret hatası: P = I − Aᵀ(AAᵀ)⁻¹A denkleminde çıkarma var.'),
            safeTrap(-1, 0.01, 0, 0.01, 'd₂ = 0 olsa bile projeksiyon sonrası Δx₂ sıfır kalmaz; AΔx = 0 sağlanmalı.'),
          ].filter(Boolean),
        },
        {
          ans: -1, tol: 0.01, show: '−1', aria: 'projeksiyon üçüncü bileşen',
          hint: 'd₃ = 0 olduğundan 0 − a₃·(Ad ÷ AAᵀ) negatif çıkar.',
          traps: [
            safeTrap(-1, 0.01, 1, 0.01, 'İşaret hatası: P = I − Aᵀ(AAᵀ)⁻¹A denkleminde çıkarma var.'),
            safeTrap(-1, 0.01, 0, 0.01, 'd₃ = 0 olsa bile projeksiyon sonrası Δx₃ sıfır kalmaz; AΔx = 0 sağlanmalı.'),
          ].filter(Boolean),
        },
      ]],
    };
  }

  // Adım 4 MCQ: Ölçeklemenin amacı
  function step4Mcq(rs) {
    return mcq(
      rs,
      'Affine scaling yönteminde <b>D = diag(x\')</b> ile <b>x̃ = D<sup>−1</sup>x</b> dönüşümü yapmanın temel amacı nedir?',
      [
        'Mevcut noktayı (1, 1, …, 1)\'e taşıyıp tüm sınırlardan eşit uzaklıkta merkezlemek (centering scheme)',
        'Kısıt sayısını azaltıp problemi tek değişkene indirmek',
        'Amaç fonksiyonunun tüm katsayılarını pozitif yapmak',
        'Başlangıç noktasını bir köşeye (extreme point) taşımak',
      ],
      0,
      'x̃ = D<sup>−1</sup>x\' = (1, 1, …, 1) dönüşümü her bileşeni 1 yapar; böylece nokta tüm x̃<sub>i</sub> = 0 duvarlarından eşit uzaklıkta merkezlenir ve sınıra çarpmadan uzun iyileştirici adım atılabilir.',
      {
        1: 'Değişken ve kısıt sayısı değişmez; yalnızca koordinat ölçeği değişir (Ã = AD, c̃ = Dc).',
        2: 'D pozitif köşegen matris olduğundan c̃ = Dc dönüşümü katsayıların işaretini değiştirmez.',
        3: 'Köşede en az bir bileşen 0 olur; affine scaling noktayı köşeye değil iç bölgenin merkezine (1, 1, …, 1)\'e taşır.',
      }
    );
  }

  // Adım 5 tablo: Ã = AD ve c̃ = Dc (2 satır × 4 sütun)
  function step5TableSpec(M) {
    const st = M.step1;
    const p = M.places;
    const tol = 0.01;
    const names = ['x₁', 'x₂', 's₁'];
    return {
      head: ['Vektör', 'x<sub>1</sub>', 'x<sub>2</sub>', 's<sub>1</sub>'],
      hint: 'Her sütunu D\'nin ilgili köşegen elemanı (x⁽⁰⁾ bileşeni) ile çarp: Ã = AD, c̃ = Dc.',
      rows: [
        ['<b>Ã = AD</b>'].concat([0, 1, 2].map((i) => ({
          ans: st.At[i], tol, show: dec(st.At[i], p), aria: `A tilde ${names[i]} bileşeni`,
          hint: `Ã bileşeni için A\'nın ${names[i]} katsayısını x⁽⁰⁾ içindeki ${names[i]} değeriyle çarp.`,
          traps: [
            safeTrap(st.At[i], tol, M.A[i], tol, 'D ile çarpmayı unuttun; bu orijinal A bileşeni.'),
            safeTrap(st.At[i], tol, M.A[i] / M.x0[i], tol, 'D⁻¹ ile böldün; Ã = A·D olduğu için x⁽⁰⁾ bileşeniyle çarpmalısın.'),
          ].filter(Boolean),
        }))),
        ['<b>c̃ = Dc</b>'].concat([0, 1, 2].map((i) => ({
          ans: st.ct[i], tol, show: dec(st.ct[i], p), aria: `c tilde ${names[i]} bileşeni`,
          hint: i === 2
            ? 'Slack değişkeni s₁ amaç fonksiyonunda 0 katsayısına sahiptir: D₃·0.'
            : `c̃ bileşeni için c\'nin ${names[i]} katsayısını x⁽⁰⁾ içindeki ${names[i]} değeriyle çarp.`,
          traps: [
            safeTrap(st.ct[i], tol, M.c[i], tol, 'D ile çarpmayı unuttun; bu orijinal c bileşeni.'),
            safeTrap(st.ct[i], tol, M.c[i] / M.x0[i], tol, 'D⁻¹ ile böldün; c̃ = D·c olduğu için x⁽⁰⁾ bileşeniyle çarpmalısın.'),
            i === 2 ? safeTrap(st.ct[i], tol, M.x0[2], tol, 'Slack değişkeninin amaç katsayısı c₃ = 0 olduğu için D₃·0 sonucu verir.') : null,
          ].filter(Boolean),
        }))),
      ],
    };
  }

  // Adım 6 Bölüm A: ÃÃᵀ, Ãc̃, λ = Ãc̃ / (ÃÃᵀ)
  function step6ScalarSpecs(M) {
    const st = M.step1;
    const p = M.places;
    const tol = p === 4 ? 0.002 : 0.01;
    const rd = p === 4 ? ' (4 ondalığa yuvarla)' : '';
    const sumAt = st.At[0] + st.At[1] + st.At[2];
    const origAA = M.A[0] * M.A[0] + M.A[1] * M.A[1] + M.A[2] * M.A[2];
    const origAc = M.A[0] * M.c[0] + M.A[1] * M.c[1];
    return [
      {
        label: `① ÃÃ<sup>T</sup> = ã<sub>1</sub><sup>2</sup> + ã<sub>2</sub><sup>2</sup> + ã<sub>3</sub><sup>2</sup> =`,
        aria: 'A tilde A tilde transpoz skaler değeri',
        ans: st.aa, tol: 0.01, show: dec(st.aa, p),
        sol: `${dec(st.At[0], 2)}² + ${dec(st.At[1], 2)}² + ${dec(st.At[2], 2)}² = ${dec(st.aa, p)}`,
        ok: `ÃÃᵀ = ${dec(st.aa, p)}`,
        hint: 'Ã bileşenlerinin karelerini topla.',
        traps: [
          safeTrap(st.aa, 0.01, sumAt, 0.01, 'Karelerini almayı unuttun; ÃÃᵀ bileşenlerin kareleri toplamıdır.'),
          safeTrap(st.aa, 0.01, origAA, 0.01, 'Orijinal A yerine ölçeklenmiş Ã = AD vektörünü kullanmalısın.'),
        ].filter(Boolean),
      },
      {
        label: `② Ãc̃ = ã<sub>1</sub>c̃<sub>1</sub> + ã<sub>2</sub>c̃<sub>2</sub> + ã<sub>3</sub>c̃<sub>3</sub> =`,
        aria: 'A tilde c tilde iç çarpımı',
        ans: st.ac, tol: 0.01, show: dec(st.ac, p),
        sol: `${dec(st.At[0], 2)}·${par(st.ct[0], 2)} + ${dec(st.At[1], 2)}·${par(st.ct[1], 2)} + ${dec(st.At[2], 2)}·${par(st.ct[2], 2)} = ${dec(st.ac, p)}`,
        ok: `Ãc̃ = ${dec(st.ac, p)}`,
        hint: 'Ã ile c̃ bileşenlerini karşılıklı çarpıp topla.',
        traps: [
          safeTrap(st.ac, 0.01, origAc, 0.01, 'Orijinal A ve c yerine ölçeklenmiş Ã ve c̃ kullanmalısın.'),
        ].filter(Boolean),
      },
      {
        label: `③ Oran λ = (ÃÃ<sup>T</sup>)<sup>−1</sup>Ãc̃${rd} =`,
        aria: 'projeksiyon oranı lambda',
        ans: p === 4 ? r4(st.lam) : st.lam, tol, show: dec(st.lam, p),
        sol: `${dec(st.ac, p)} ÷ ${dec(st.aa, p)} = ${dec(st.lam, p)}`,
        ok: `λ = ${dec(st.lam, p)}`,
        hint: '②\'de bulduğun Ãc̃ değerini ①\'de bulduğun ÃÃᵀ değerine böl.',
        traps: [
          safeTrap(st.lam, tol, st.aa / st.ac, tol * 2, 'Pay ile paydayı ters böldün: Ãc̃ değerini ÃÃᵀ değerine bölmelisin.'),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 6 Bölüm B: c_p tablosu (1 satır × 4 sütun)
  function step6CpTableSpec(M) {
    const st = M.step1;
    const p = M.places;
    const tol = p === 4 ? 0.005 : 0.01;
    const names = ['x₁', 'x₂', 's₁'];
    return {
      head: ['Vektör', 'c<sub>p1</sub>', 'c<sub>p2</sub>', 'c<sub>p3</sub>'],
      hint: M.sense === 'max'
        ? 'Max problemde c_p = c̃ − Ãᵀ·λ formülünü her bileşene uygula.'
        : 'Min problemde c_p = −(c̃ − Ãᵀ·λ) formülünü her bileşene uygula.',
      rows: [[
        `<b>c<sub>p</sub> = ${M.sense === 'max' ? '+' : '−'}Pc̃</b>`,
        ...[0, 1, 2].map((i) => ({
          ans: p === 4 ? r4(st.cp[i]) : st.cp[i],
          tol,
          show: dec(st.cp[i], p),
          aria: `cp ${names[i]} bileşeni`,
          hint: `c̃ ve Ã vektörlerinin ${names[i]} bileşenini kullanarak c_p bileşenini hesapla.`,
          traps: [
            safeTrap(st.cp[i], tol, -st.cp[i], tol * 2, 'İşaret ters: c̃ − Ãᵀ·λ sırasını ve max/min işaretini kontrol et.'),
            safeTrap(st.cp[i], tol, st.ct[i] + st.At[i] * st.lam, tol * 2, 'Projeksiyonda Ãᵀ·λ terimi toplanmaz, c̃\'den çıkarılır.'),
          ].filter(Boolean),
        })),
      ]],
    };
  }

  // Adım 6 Bölüm B2: v sorusu
  function step6VSpec(M) {
    const st = M.step1;
    const p = M.places;
    const tol = p === 4 ? 0.005 : 0.01;
    const maxPos = Math.max(...st.cp.filter((q) => q > 0));
    const rd = p === 4 ? ' (4 ondalığa yuvarla)' : '';
    return {
      label: `④ Adım ölçeği <b>v</b> (c<sub>p</sub>'nin en büyük mutlak değerli negatif bileşeninin mutlak değeri)${rd} =`,
      aria: 'adım ölçeği v değeri',
      ans: p === 4 ? r4(st.v) : st.v, tol, show: dec(st.v, p),
      sol: `Negatif bileşen(ler)den mutlak değeri en büyük olanın mutlak değeri: v = ${dec(st.v, p)}`,
      ok: `v = ${dec(st.v, p)}`,
      hint: 'Yalnızca c_p\'nin negatif (< 0) bileşenlerine bak ve mutlak değeri en büyük olanı pozitif olarak yaz.',
      traps: [
        safeTrap(st.v, tol, -st.v, tol * 2, 'v mutlak değerdir, yani her zaman pozitif (> 0) yazılır.'),
        Number.isFinite(maxPos) ? safeTrap(st.v, tol, maxPos, tol * 2, 'Pozitif bileşeni aldın! v yalnız c_p\'nin negatif bileşenlerinden bulunur (sınıra yaklaşan bileşenler negatif olanlardır).') : null,
      ].filter(Boolean),
    };
  }

  // Adım 6 Bölüm C: x̃ ve x¹ tablosu (2 satır × 4 sütun)
  function step6UpdateTableSpec(M) {
    const st = M.step1;
    const p = M.places;
    const tol = p === 4 ? 0.006 : 0.01;
    const names = ['x₁', 'x₂', 's₁'];
    return {
      head: ['Nokta', 'x<sub>1</sub>', 'x<sub>2</sub>', 's<sub>1</sub>'],
      hint: 'Önce x̃⁽¹⁾ = (1, 1, 1) + (α ÷ v)·c_p hesapla; ardından her bileşeni D = diag(x⁽⁰⁾) ile çarpıp x⁽¹⁾ = D·x̃⁽¹⁾ bul.',
      rows: [
        ['<b>x̃<sup>(1)</sup></b>'].concat([0, 1, 2].map((i) => ({
          ans: p === 4 ? r4(st.xTilde[i]) : st.xTilde[i],
          tol,
          show: dec(st.xTilde[i], p),
          aria: `ölçekli yeni nokta x tilde ${names[i]}`,
          hint: `1 + (α ÷ v)·c_p formülünü ${names[i]} bileşenine uygula.`,
          traps: [
            safeTrap(st.xTilde[i], tol, st.stepScale * st.cp[i], tol * 2, 'Merkez nokta (1, 1, 1) bileşeni olan 1\'i eklemeyi unuttun.'),
            safeTrap(st.xTilde[i], tol, M.x0[i] + st.stepScale * st.cp[i], tol * 2, 'Ölçekli uzayda başlangıç noktası x⁽⁰⁾ değil, (1, 1, 1)\'dir.'),
            safeTrap(st.xTilde[i], tol, st.xNew[i], tol * 2, 'Bu orijinal uzaydaki x⁽¹⁾ bileşeni; bu satıra D ile çarpmadan önceki x̃⁽¹⁾ değerini yaz.'),
          ].filter(Boolean),
        }))),
        ['<b>x<sup>(1)</sup> = Dx̃<sup>(1)</sup></b>'].concat([0, 1, 2].map((i) => ({
          ans: p === 4 ? r4(st.xNew[i]) : st.xNew[i],
          tol,
          show: dec(st.xNew[i], p),
          aria: `orijinal yeni nokta x1 ${names[i]}`,
          hint: `Orijinal koordinata dönmek için x̃⁽¹⁾ bileşenini x⁽⁰⁾ içindeki ${names[i]} değeriyle çarp.`,
          traps: [
            safeTrap(st.xNew[i], tol, st.xTilde[i], tol * 2, 'Orijinal koordinatlara dönmeyi (D ile çarpmayı) unuttun!'),
            safeTrap(st.xNew[i], tol, st.xTilde[i] / M.x0[i], tol * 2, 'D⁻¹ ile böldün; x⁽¹⁾ = D·x̃⁽¹⁾ olduğu için çarpmalısın.'),
          ].filter(Boolean),
        }))),
      ],
    };
  }

  // Adım 7 MCQ: α'nın 1'e çok yakın seçilmesi
  function step7Mcq(rs) {
    return mcq(
      rs,
      'Affine scaling yönteminde <b>α</b> değerini 1\'e <b>çok yakın</b> (ör. 0.999) seçmenin temel sakıncası nedir?',
      [
        'Yeni deneme noktası bir kısıt sınırına sıkışır ve sonraki iterasyonlarda büyük iyileştirici adımlar atmak zorlaşır',
        'İlk iterasyonda çözüm feasible bölgenin dışına çıkar (infeasible olur)',
        'Projection matrix P tekil (tersi alınamaz) hâle gelir',
        'İlk iterasyonda amaç fonksiyonu kötüleşir',
      ],
      0,
      'Notlar (s. 81): α &lt; 1 kaldıkça nokta interior\'da kalır ve amaç iyileşir; ancak 1\'e çok yakın α yeni noktayı bir kısıt sınırına yapıştırır, sonraki adımlarda hareket alanını daraltır.',
      {
        1: 'α &lt; 1 olduğu sürece en negatif bileşen 1 − α &gt; 0 kalır; yani nokta hâlâ strictly interior ve feasible olur.',
        2: 'α &lt; 1 iken tüm bileşenler pozitif kalır, D tersinirdir ve P tanımlı olmaya devam eder.',
        3: '1\'e yakın α ilk iterasyonda tam tersine çok büyük bir iyileştirme sağlar; sorun sonraki iterasyonlarda çıkar.',
      }
    );
  }

  // Adım 8: Sıra sende — işaret MCQ + tablo (Ã, c̃, c_p) + 5 sayı sorusu (v, x1, x2, s1, z1)
  function step8SignMcq(rs, T) {
    const isMin = T.sense === 'min';
    const ans = isMin ? 1 : 0;
    return mcq(
      rs,
      `Bu bir <b>${isMin ? 'minimizasyon (min)' : 'maksimizasyon (max)'}</b> problemi. Ölçeklenmiş uzayda projekte gradyan <b>c<sub>p</sub></b> nasıl alınır?`,
      [
        'c<sub>p</sub> = +Pc̃',
        'c<sub>p</sub> = −Pc̃',
        'c<sub>p</sub> = +c̃ (projeksiyonsuz)',
        'c<sub>p</sub> = −c̃ (projeksiyonsuz)',
      ],
      ans,
      isMin
        ? 'Minimizasyonda iyileştiren yön <b>−Pc̃</b> olur: önce P ile kısıtı koruyan projeksiyonu al, sonra eksiyle çevir.'
        : 'Maksimizasyonda iyileştiren yön <b>+Pc̃</b> olur: P eşitlik kısıtını korur, + işareti z\'yi artırır.',
      {
        [isMin ? 0 : 1]: isMin
          ? '+Pc̃ maksimizasyon (artış) yönüdür; minimizasyonda z\'yi küçültmek için −Pc̃ gerekir.'
          : '−Pc̃ minimizasyon (azalış) yönüdür; maksimizasyonda z\'yi büyütmek için +Pc̃ gerekir.',
        2: 'Projeksiyonsuz c̃ genellikle ÃΔx̃ = 0 koşulunu bozar ve eşitlik kısıtından çıkar.',
        3: 'Projeksiyonsuz −c̃ genellikle ÃΔx̃ = 0 koşulunu bozar ve eşitlik kısıtından çıkar.',
      },
      { optw: 185 }
    );
  }

  function step8TableSpec(T) {
    const st = T.step1;
    const tol = 0.01;
    const names = ['x₁', 'x₂', 's₁'];
    return {
      head: ['Vektör', 'x<sub>1</sub>', 'x<sub>2</sub>', 's<sub>1</sub>'],
      hint: `Ã = AD, c̃ = Dc ve ${T.sense === 'max' ? 'c_p = +Pc̃' : 'c_p = −Pc̃'} değerlerini doldur (tüm sonuçlar en fazla 2 ondalıklı).`,
      rows: [
        ['<b>Ã = AD</b>'].concat([0, 1, 2].map((i) => ({
          ans: st.At[i], tol, show: dec(st.At[i], 2), aria: `sıra sende A tilde ${names[i]}`,
          hint: `A'nın ${names[i]} katsayısını x⁽⁰⁾ içindeki ${names[i]} ile çarp.`,
          traps: [safeTrap(st.At[i], tol, T.A[i], tol, 'D ile çarpmayı unuttun.')].filter(Boolean),
        }))),
        ['<b>c̃ = Dc</b>'].concat([0, 1, 2].map((i) => ({
          ans: st.ct[i], tol, show: dec(st.ct[i], 2), aria: `sıra sende c tilde ${names[i]}`,
          hint: i === 2 ? 's₁ amaç fonksiyonunda yer almaz (c₃ = 0).' : `c'nin ${names[i]} katsayısını x⁽⁰⁾ içindeki ${names[i]} ile çarp.`,
          traps: [safeTrap(st.ct[i], tol, T.c[i], tol, 'D ile çarpmayı unuttun.')].filter(Boolean),
        }))),
        [`<b>c<sub>p</sub> = ${T.sense === 'max' ? '+' : '−'}Pc̃</b>`].concat([0, 1, 2].map((i) => ({
          ans: st.cp[i], tol, show: dec(st.cp[i], 2), aria: `sıra sende cp ${names[i]}`,
          hint: `λ = Ãc̃ ÷ ÃÃᵀ hesaplayıp Pc̃ = c̃ − Ãᵀ·λ bul${T.sense === 'min' ? '; min olduğu için işareti ters çevir' : ''}.`,
          traps: [
            safeTrap(st.cp[i], tol, -st.cp[i], tol * 2, T.sense === 'min'
              ? 'Min probleminde c_p = −Pc̃ olur; eksi işaretini unuttun!'
              : 'Max probleminde c_p = +Pc̃ olur; işareti ters çevirdin!'),
          ].filter(Boolean),
        }))),
      ],
    };
  }

  function step8Specs(T) {
    const st = T.step1;
    const tol = 0.01;
    const maxPos = Math.max(...st.cp.filter((q) => q > 0));
    const wrongSignStep = affineStepExact(T.A, T.c, T.x0, T.sense === 'max' ? 'min' : 'max', F('0.8'));
    const ws = wrongSignStep ? plainStep(wrongSignStep) : null;
    return [
      {
        label: `① Adım ölçeği <b>v</b> (c<sub>p</sub>'nin en büyük mutlak değerli negatif bileşeninin mutlak değeri) =`,
        aria: 'sıra sende v değeri',
        ans: st.v, tol, show: dec(st.v, 2),
        sol: `c_p = ${vec3(st.cp, 2)} ⇒ v = ${dec(st.v, 2)}`,
        ok: `v = ${dec(st.v, 2)}`,
        hint: 'c_p\'nin negatif bileşenleri arasında mutlak değeri en büyük olanın mutlak değerini yaz.',
        traps: [
          safeTrap(st.v, tol, -st.v, tol * 2, 'v mutlak değerdir, pozitif olmalı.'),
          Number.isFinite(maxPos) ? safeTrap(st.v, tol, maxPos, tol * 2, 'Pozitif bileşeni seçtin; v yalnız c_p\'nin negatif bileşenlerinden alınır.') : null,
          ws ? safeTrap(st.v, tol, ws.v, tol * 2, `${T.sense === 'min' ? 'Min' : 'Max'} işaretini ters aldığın için farklı bileşen negatif çıktı.`) : null,
        ].filter(Boolean),
      },
      {
        label: `② Orijinal koordinatta yeni <b>x<sub>1</sub><sup>(1)</sup></b> = D<sub>1</sub>·(1 + (0.8 ÷ v)·c<sub>p1</sub>) =`,
        aria: 'sıra sende yeni x1',
        ans: st.xNew[0], tol, show: dec(st.xNew[0], 2),
        sol: `x̃₁ = ${dec(st.xTilde[0], 2)} ⇒ x₁⁽¹⁾ = ${dec(T.x0[0], 2)}·${dec(st.xTilde[0], 2)} = ${dec(st.xNew[0], 2)}`,
        ok: `x₁⁽¹⁾ = ${dec(st.xNew[0], 2)}`,
        hint: 'Önce x̃₁ = 1 + (α ÷ v)·c_p1 bul, sonra x₁⁽⁰⁾ ile çarp.',
        traps: [
          safeTrap(st.xNew[0], tol, st.xTilde[0], tol * 2, 'Bu ölçekli x̃₁ değeri; orijinal koordinata dönmek için x₁⁽⁰⁾ ile çarpmalısın.'),
          ws ? safeTrap(st.xNew[0], tol, ws.xNew[0], tol * 2, 'c_p işaretini ters kullandın.') : null,
        ].filter(Boolean),
      },
      {
        label: `③ Orijinal koordinatta yeni <b>x<sub>2</sub><sup>(1)</sup></b> =`,
        aria: 'sıra sende yeni x2',
        ans: st.xNew[1], tol, show: dec(st.xNew[1], 2),
        sol: `x̃₂ = ${dec(st.xTilde[1], 2)} ⇒ x₂⁽¹⁾ = ${dec(T.x0[1], 2)}·${dec(st.xTilde[1], 2)} = ${dec(st.xNew[1], 2)}`,
        ok: `x₂⁽¹⁾ = ${dec(st.xNew[1], 2)}`,
        hint: 'Önce x̃₂ = 1 + (α ÷ v)·c_p2 bul, sonra x₂⁽⁰⁾ ile çarp.',
        traps: [
          safeTrap(st.xNew[1], tol, st.xTilde[1], tol * 2, 'Bu ölçekli x̃₂ değeri; orijinal koordinata dönmek için x₂⁽⁰⁾ ile çarpmalısın.'),
          ws ? safeTrap(st.xNew[1], tol, ws.xNew[1], tol * 2, 'c_p işaretini ters kullandın.') : null,
        ].filter(Boolean),
      },
      {
        label: `④ Orijinal koordinatta yeni <b>s<sub>1</sub><sup>(1)</sup></b> =`,
        aria: 'sıra sende yeni s1',
        ans: st.xNew[2], tol, show: dec(st.xNew[2], 2),
        sol: `x̃₃ = ${dec(st.xTilde[2], 2)} ⇒ s₁⁽¹⁾ = ${dec(T.x0[2], 2)}·${dec(st.xTilde[2], 2)} = ${dec(st.xNew[2], 2)}`,
        ok: `s₁⁽¹⁾ = ${dec(st.xNew[2], 2)}`,
        hint: 'Önce x̃₃ = 1 + (α ÷ v)·c_p3 bul, sonra s₁⁽⁰⁾ ile çarp. Kontrol: Ax⁽¹⁾ = b olmalı.',
        traps: [
          safeTrap(st.xNew[2], tol, st.xTilde[2], tol * 2, 'Bu ölçekli x̃₃ değeri; orijinal koordinata dönmek için s₁⁽⁰⁾ ile çarpmalısın.'),
        ].filter(Boolean),
      },
      {
        label: `⑤ Yeni amaç değeri <b>z<sup>(1)</sup></b> = ${T.objTxt} =`,
        aria: 'sıra sende yeni amaç değeri z1',
        ans: st.z1, tol: 0.02, show: dec(st.z1, 2),
        sol: `z⁽¹⁾ = ${dec(st.z1, 2)} (başlangıç z⁽⁰⁾ = ${dec(st.z0, 2)} değerinden ${T.sense === 'max' ? 'arttı' : 'azaldı'} ✓)`,
        ok: `z⁽¹⁾ = ${dec(st.z1, 2)}`,
        hint: `Yeni orijinal koordinatları (x₁⁽¹⁾, x₂⁽¹⁾) amaç fonksiyonunda yerine koy.`,
        traps: [
          safeTrap(st.z1, 0.02, st.z0, 0.02, 'Bu başlangıç değeri z⁽⁰⁾; yeni nokta x⁽¹⁾ için hesaplamalısın.'),
          safeTrap(st.z1, 0.02, T.c[0] * st.xTilde[0] + T.c[1] * st.xTilde[1], 0.05, 'Orijinal c vektörüyle ölçekli x̃⁽¹⁾ noktasını çarptın; orijinal x⁽¹⁾ kullanmalısın.'),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 9: 5 soruluk tuzak testi (saf)
  function genQuiz(r, rs, def) {
    // 1) Exponential vs Polynomial
    const q1 = mcq(
      rs,
      'Boyutu n olan bir LP için Simplex ve IPM\'nin en kötü durum zaman karmaşıklıkları nasıldır?',
      [
        'Simplex: exponential (a·2<sup>n</sup>) · IPM: polynomial (b·n<sup>c</sup>)',
        'Simplex: polynomial (b·n<sup>c</sup>) · IPM: exponential (a·2<sup>n</sup>)',
        'Her ikisi de polynomial (b·n<sup>c</sup>)',
        'Simplex: doğrusal (a·n) · IPM: logaritmik (b·ln n)',
      ],
      0,
      'Simplex en kötü durumda a·2<sup>n</sup> (exponential), IPM ise b·n<sup>c</sup> (polynomial) sürede sonuca ulaşır (a, b, c &gt; 0).',
      {
        1: 'Sıralama ters: exponential olan Simplex, polynomial olan IPM\'dir.',
        2: 'Simplex pratikte hızlı olsa da teorik en kötü durumda exponential zamanlıdır.',
        3: 'LP çözüm karmaşıklığı notlarda Simplex için a·2<sup>n</sup>, IPM için b·n<sup>c</sup> olarak verilir.',
      }
    );

    // 2) v'nin tanımı (sayısal tuzak)
    const vCases = [
      { cp: [80, 35, -20], ans: 20, pos: 80, norm: 89.58 },
      { cp: [60, -15, -40], ans: 40, pos: 60, norm: 73.65 },
      { cp: [-25, 50, -10], ans: 25, pos: 50, norm: 56.79 },
      { cp: [45, -30, 12], ans: 30, pos: 45, norm: 55.4 },
    ];
    const vc = def ? vCases[0] : r.pick(vCases);
    const q2 = mcq(
      rs,
      `Affine scaling adımında <b>c<sub>p</sub> = (${dec(vc.cp[0], 0)}, ${dec(vc.cp[1], 0)}, ${dec(vc.cp[2], 0)})</b> bulundu. Güncellemedeki <b>v</b> değeri kaçtır?`,
      [
        dec(vc.ans, 0),
        dec(vc.pos, 0),
        dec(-vc.ans, 0),
        dec(vc.norm, 2),
      ],
      0,
      `v, c<sub>p</sub>'nin <b>negatif</b> bileşenleri içinde mutlak değeri en büyük olanın mutlak değeridir: v = |${dec(-vc.ans, 0)}| = <b>${dec(vc.ans, 0)}</b>.`,
      {
        1: 'En büyük pozitif bileşeni aldın! Pozitif bileşenler sınırdan uzaklaşır; sınıra (0\'a) yaklaşanlar yalnız negatif bileşenlerdir.',
        2: 'v bir mutlak değerdir; negatif alınmaz, yoksa α/v negatif olur ve ters yöne gidilir.',
        3: 'Bu vektörün Öklid normu ‖c_p‖; affine scaling\'de v olarak en büyük mutlak değerli negatif bileşen kullanılır.',
      },
      { optw: 130 }
    );

    // 3) Orijinal koordinata dönüş (x = D x̃)
    const dCases = [
      { d: [2, 0.5, 4], xt: [1.5, 2.4, 0.2], x: [3, 1.2, 0.8], inv: [0.75, 4.8, 0.05] },
      { d: [1, 2, 3], xt: [1.8, 0.2, 1.2], x: [1.8, 0.4, 3.6], inv: [1.8, 0.1, 0.4] },
      { d: [4, 1, 2], xt: [0.2, 2.5, 1.5], x: [0.8, 2.5, 3], inv: [0.05, 2.5, 0.75] },
    ];
    const dc = def ? dCases[0] : r.pick(dCases);
    const q3 = mcq(
      rs,
      `D = diag${vec3(dc.d, 2)} ve ölçeklenmiş yeni nokta x̃<sub>new</sub> = ${vec3(dc.xt, 2)} bulundu. Orijinal koordinatlardaki <b>x<sub>new</sub></b> noktası nedir?`,
      [
        vec3(dc.x, 2),
        vec3(dc.xt, 2),
        vec3(dc.inv, 2),
        vec3(dc.d.map((v, i) => v + dc.xt[i]), 2),
      ],
      0,
      `x<sub>new</sub> = D·x̃<sub>new</sub>: her bileşeni D'nin karşılık gelen köşegen elemanıyla çarp ⇒ ${vec3(dc.x, 2)}.`,
      {
        1: 'Orijinal koordinatlara dönmeyi unuttun! x̃<sub>new</sub> hâlâ ölçeklenmiş uzaydadır; D ile çarpman gerekir.',
        2: 'D⁻¹ ile böldün! D⁻¹ orijinalden ölçekli uzaya geçerken kullanılır; geri dönüşte x = D·x̃ çarpımı yapılır.',
        3: 'Köşegen matrisle çarpım bileşenleri toplamak değil, karşılıklı çarpmaktır.',
      },
      { optw: 170 }
    );

    // 4) Min'de -Pc ve AΔx = 0
    const q4 = mcq(
      rs,
      'Bir <b>minimizasyon</b> LP\'sinde (Ax = b, x ≥ 0) eşitlik kısıtlarını koruyan ve amacı iyileştiren yön hangisidir?',
      [
        'Δx = −Pc &nbsp; (AΔx = 0 sağlanır)',
        'Δx = +Pc &nbsp; (AΔx = 0 sağlanır)',
        'Δx = −c &nbsp; (AΔx = b sağlanır)',
        'Δx = +P<sup>−1</sup>c &nbsp; (Ax = 0 sağlanır)',
      ],
      0,
      'Projeksiyon P = I − A<sup>T</sup>(AA<sup>T</sup>)<sup>−1</sup>A her zaman A(Pc) = 0 verir. Maksimizasyonda +Pc, minimizasyonda <b>−Pc</b> iyileştiren yöndür.',
      {
        1: '+Pc maksimizasyon yönüdür; minimizasyonda amaç değerini büyütür.',
        2: 'Projeksiyonsuz −c eşitlik kısıtını bozar; ayrıca feasible yön koşulu AΔx = b değil AΔx = 0\'dır.',
        3: 'Projeksiyon matrisi P tekildir (tersi yoktur) ve feasible yön koşulu AΔx = 0\'dır.',
      },
      { optw: 200 }
    );

    // 5) Interior point / α = 0.8 sonucu
    const q5 = mcq(
      rs,
      'Affine scaling güncellemesinde α = 0.8 kullanıldığında, x̃<sub>new</sub> = (1, 1, 1)<sup>T</sup> + (α / v)·c<sub>p</sub> vektöründe <b>en negatif c<sub>p</sub> bileşenine</b> karşılık gelen yeni değer kaç olur?',
      [
        'Tam 0.2 (yani 1 − α &gt; 0, sınıra değmez)',
        'Tam 0 (sınıra oturur)',
        'Tam 0.8 (yani α)',
        '−0.8 (negatif olur)',
      ],
      0,
      'En negatif bileşende c<sub>p,i</sub> = −v olduğundan x̃<sub>new,i</sub> = 1 + (α / v)·(−v) = 1 − α = 1 − 0.8 = <b>0.2</b> olur; sınırın (0) içinde kalır.',
      {
        1: 'Sıfıra ancak α = 1 seçilirse ulaşılır; α = 0.8 sınıra kalan yolun %80\'ini gider, %20 bırakır.',
        2: '0.8, gidilen adım kesridir; 1\'den 0.8 geriye gidilince 1 − 0.8 kalır.',
        3: 'Başlangıç 1\'dir ve α &lt; 1 olduğundan x̃<sub>new</sub> bileşenleri asla negatif olmaz.',
      },
      { optw: 200 }
    );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? notesExample() : genCleanLP(r, 'max');
    const turn = def ? turnSeed0() : genCleanLP(r, null);
    return {
      seed,
      def,
      main,
      turn,
      s1q: step1Mcq(rs),
      s2q: step2Mcq(rs, main),
      s4q: step4Mcq(rs),
      s7q: step7Mcq(rs),
      s8SignQ: step8SignMcq(rs, turn),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM & SVG yardımcıları
  const STEPS = [
    { t: 'Sınır vs iç bölge' },
    { t: 'Interior point', sc: true, nt: true },
    { t: 'Projeksiyon (P)' },
    { t: 'Ölçekleme (D)' },
    { t: '1. iter: D, Ã, c̃', sc: true, nt: true },
    { t: '1. iter: c_p → x¹', sc: true, nt: true },
    { t: 'α ve yakınsama', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    /* sistem yazı tipi x̃ ve c̃ üzerindeki tildeyi sağa kaydırıyor; Arial doğru yerleştiriyor */
    .ip-font { --font: Arial, 'Helvetica Neue', Roboto, sans-serif; font-family: var(--font); }
    .ip-svgbox { position: relative; touch-action: pan-y; user-select: none; }
    .ip-hvis { fill: var(--card); stroke: var(--acc); stroke-width: 2.5; }
    .w-handle:hover .ip-hvis { stroke-width: 3.4; }
    .ip-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); background: var(--acc-soft); color: var(--acc); }
    .ip-badge.ok { background: var(--good-soft); color: var(--good); }
    .ip-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .ip-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .ip-split { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; align-items: start; }
    .ip-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 14px; margin-top: 8px; }
    .ip-sliders label { font-size: 13px; display: block; }
    .ip-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 12.5px; color: var(--muted); margin-top: 6px; }
    .ip-sw { display: inline-block; width: 12px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
    .ip-formula-flex { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 18px; white-space: normal; font-size: 18px; }
    .ip-mat3 { display: inline-grid; grid-template-columns: repeat(3, auto); gap: 2px 10px; padding: 4px 10px; border-left: 2px solid var(--ink); border-right: 2px solid var(--ink); border-radius: 4px; font-family: var(--mono); font-size: 13px; vertical-align: middle; text-align: center; }
    .ip-subcard { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; }
    .ip-subcard h4 { margin: 0 0 6px; font-size: 13.5px; }
  `;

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
      [0, -14], [0, 18], [18, -12], [-18, -12], [18, 16], [-18, 16],
      [0, -28], [0, 30], [32, 0], [-32, 0], [32, -22], [-32, -22], [32, 24], [-32, 24],
      [0, -42], [0, 44], [46, -12], [-46, -12],
    ];
    const hit = (a, b) => !(a.r < b.l - 4 || a.l > b.r + 4 || a.b < b.t - 4 || a.t > b.b + 4);
    return items.map((it) => {
      const hw = (it.w || (it.text.length * 7.8 + 10)) / 2;
      const hh = (it.h || 16) / 2;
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
        const cy = clamp(it.y - 14, yLo + hh, yHi - hh);
        best = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh, cx, cy };
      }
      placed.push(best);
      return `<text x="${best.cx.toFixed(1)}" y="${(best.cy + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="${it.style || 'font-size:11.5px;font-weight:700;fill:var(--ink)'}">${it.text}</text>`;
    }).join('');
  }

  // Tek kısıtlı LP için 2D üçgen pencere sınırları ve eksen adımları
  function triBounds(M) {
    const xHi = Math.ceil(M.xMax * 1.15);
    const yHi = Math.ceil(M.yMax * 1.2);
    const xt = xHi > 8 ? 2 : 1;
    const yt = yHi > 6 ? 2 : 1;
    return { x: [-0.4, xHi], y: [-0.4, yHi], xt, yt };
  }

  // Üçgen feasible bölge + taralı uygunsuz bölge + eş-değer çizgileri
  function drawTriangleBase(pl, M, hatchId, showIso) {
    const [a1, a2] = M.A;
    const b = M.b;
    const xHi = Math.ceil(M.xMax * 1.15);
    const yHi = Math.ceil(M.yMax * 1.2);
    let g = hatchDef(hatchId, 'var(--bad)');

    // Birinci çeyrekte uygunsuz üst bölge (a1·x1 + a2·x2 >= b)
    const q1 = [[0, 0], [xHi, 0], [xHi, yHi], [0, yHi]];
    const infeas = clipHalf(q1, -a1, -a2, -b);
    if (infeas.length > 2) {
      g += pl.poly(infeas, `fill="url(#${hatchId})"`);
      g += pl.poly(infeas, 'fill="var(--bad)" opacity="0.06"');
    }

    // Feasible üçgen
    const tri = [[0, 0], [M.xMax, 0], [0, M.yMax]];
    g += pl.poly(tri, 'fill="var(--acc)" opacity="0.11" stroke="var(--acc)" stroke-width="2"');

    // Eş-değer doğruları (isteğe bağlı)
    if (showIso) {
      const zMin = Math.min(0, M.c[0] * M.xMax, M.c[1] * M.yMax);
      const zMax = Math.max(0, M.c[0] * M.xMax, M.c[1] * M.yMax);
      [0.25, 0.5, 0.75, 1.0].forEach((f) => {
        const lv = zMin + f * (zMax - zMin);
        g += pl.line(M.c[0], M.c[1], lv, 'stroke="var(--muted)" stroke-width="1" stroke-dasharray="3 3" opacity="0.45"');
      });
    }

    g += pl.axes();
    return g;
  }

  /* ---------------- 1 · Sınırdan mı içeriden mi? (Simplex vs IPM) */
  function s1(el, sc) {
    const F51 = notesExample();
    const ipm = affineRun(F51.A, F51.c, F51.x0, 'max', 0.8, 5);
    const simp = F51.simplex; // (0,0) -> (0,3) -> (6,0)
    let mode = 'both'; // 'both' | 'simplex' | 'ipm'
    let k = 2;
    let timer = null;

    const stopPlay = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#b1play');
      if (b) b.textContent = '▶ Oynat';
    };

    el.innerHTML = `${kick('Sezgi · Yol karşılaştırması')}<h2>Sınırdan köşe köşe mi, doğrudan içeriden mi?</h2>
    <p><b>Simplex</b> feasible bölgenin sınırında köşeden köşeye (<i>extreme point</i>) yürür. <b>Interior Point Methods (IPM)</b> ise doğrudan iç bölgeden geçer ve sınıra yalnızca optimal çözümde yaklaşır.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <div class="w-seg" id="seg1">
          <button type="button" data-m="both" class="on">İkisi birlikte</button>
          <button type="button" data-m="simplex">Yalnız Simplex</button>
          <button type="button" data-m="ipm">Yalnız IPM</button>
        </div>
        <button class="btn primary sm" id="b1play" type="button">▶ Oynat</button>
      </div>
      <div class="ip-svgbox"><svg class="w-chart" id="c1" role="img" aria-label="Frannie's Firewood üzerinde Simplex ve Interior Point yollarının karşılaştırması"></svg></div>
      <div class="ip-legend">
        <span><span class="ip-sw" style="background:var(--c-acc)"></span>Simplex (sınırda, köşe → köşe)</span>
        <span><span class="ip-sw" style="background:var(--c-conf)"></span>Affine Scaling IPM (iç bölgeden, α = 0.8)</span>
        <span><span class="ip-sw" style="background:var(--good)"></span>Optimum x* = (6, 0)</span>
      </div>
      <label style="font-size:13px;display:block;margin-top:8px">Adım <b>k = <span id="vk1">2</span></b> <span class="w-note">(Örnek 5.1: max 90x<sub>1</sub> + 150x<sub>2</sub>, 0.5x<sub>1</sub> + x<sub>2</sub> ≤ 3)</span>
        <input type="range" id="rk1" min="0" max="5" step="1" value="2" aria-label="karşılaştırma adım sayısı k">
      </label>
      <div class="w-kpi" id="k1"></div>
    </div>
    <div class="w-box">
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>Özellik</th><th>Simplex</th><th>Interior Point (IPM)</th></tr></thead>
        <tbody>
          <tr><td><b>En kötü durum süresi</b></td><td>Exponential: <b>a·2<sup>n</sup></b></td><td>Polynomial: <b>b·n<sup>c</sup></b></td></tr>
          <tr><td><b>İzlediği yol</b></td><td>Sınırda, extreme point → extreme point</td><td>Doğrudan iç bölgeden (interior)</td></tr>
          <tr><td><b>İterasyon başına iş / sayı</b></td><td>Az iş · çok iterasyon olabilir</td><td>Çok iş · çok az iterasyon</td></tr>
        </tbody>
      </table></div>
      <p class="w-note" style="margin-bottom:0">Notlardaki popüler IPM yöntemleri: <b>Karmarkar's Projective Transformation</b> · <b>Affine Scaling</b> · <b>Log Barrier</b>.</p>
    </div>
    <div id="m1"></div>`;

    const svg = $(el, '#c1');

    function draw() {
      $(el, '#vk1').textContent = String(k);
      $(el, '#rk1').value = String(k);
      const bnd = triBounds(F51);
      const pl = plane(svg, { x: bnd.x, y: bnd.y, xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 500, narrow: 330 });
      let g = drawTriangleBase(pl, F51, 'ip-h1', true);

      const labels = [];
      // Uygunsuz etiket
      labels.push({ x: pl.X(5.2), y: pl.Y(2.6), text: 'uygunsuz', w: 68, pref: [0, 0], style: 'font-size:11px;font-weight:700;fill:var(--bad)' });

      // Simplex yolu
      const sLim = Math.min(k, simp.length - 1);
      if (mode === 'both' || mode === 'simplex') {
        for (let i = 0; i < sLim; i++) {
          g += arrowSvg(pl.X(simp[i].x[0]), pl.Y(simp[i].x[1]), pl.X(simp[i + 1].x[0]), pl.Y(simp[i + 1].x[1]), 'var(--c-acc)', 2.4, '5 3');
        }
        for (let i = 0; i <= sLim; i++) {
          g += `<circle cx="${pl.X(simp[i].x[0]).toFixed(1)}" cy="${pl.Y(simp[i].x[1]).toFixed(1)}" r="4.5" fill="var(--c-acc)"/>`;
        }
        if (sLim === 1) {
          labels.push({ x: pl.X(0), y: pl.Y(3), text: 'Simplex (0, 3)', w: 94, pref: [54, -10], style: 'font-size:11px;font-weight:700;fill:var(--c-acc)' });
        }
      }

      // IPM yolu
      const iLim = Math.min(k, ipm.length - 1);
      if (mode === 'both' || mode === 'ipm') {
        for (let i = 0; i < iLim; i++) {
          g += arrowSvg(pl.X(ipm[i].x[0]), pl.Y(ipm[i].x[1]), pl.X(ipm[i + 1].x[0]), pl.Y(ipm[i + 1].x[1]), 'var(--c-conf)', 2.6);
        }
        for (let i = 0; i <= iLim; i++) {
          g += `<circle cx="${pl.X(ipm[i].x[0]).toFixed(1)}" cy="${pl.Y(ipm[i].x[1]).toFixed(1)}" r="${i === iLim ? 5.2 : 3.4}" fill="var(--c-conf)"/>`;
        }
        labels.push({ x: pl.X(1), y: pl.Y(0.5), text: 'x⁰', w: 24, pref: [0, 16], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' });
        if (iLim > 0) {
          const cur = ipm[iLim].x;
          labels.push({ x: pl.X(cur[0]), y: pl.Y(cur[1]), text: `x${subs(iLim)}`, w: 26, pref: [0, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' });
        }
      }

      // Optimum köşe
      g += `<circle cx="${pl.X(6).toFixed(1)}" cy="${pl.Y(0).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;
      labels.push({ x: pl.X(6), y: pl.Y(0), text: 'x*=(6, 0)', w: 72, pref: [-14, -18], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' });

      g += placeLabels(labels, 42, pl.W - 20, 22, pl.H - 38);
      svg.innerHTML = g;

      const sCur = simp[sLim];
      const iCur = ipm[iLim];
      $(el, '#k1').innerHTML = `
        <div><div class="k">Simplex (adım ${sLim})</div><div class="v">${vec2(sCur.x, 1)} · z = ${dec(sCur.z, 0)}</div></div>
        <div><div class="k">IPM (iter ${iLim})</div><div class="v ac">${vec2(iCur.x, 2)} · z = ${dec(iCur.z, 2)}</div></div>
        <div><div class="k">Optimum z*</div><div class="v hi">540 (x* = (6, 0))</div></div>`;
    }

    $(el, '#seg1').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      $(el, '#seg1').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === mode));
      draw();
    }));
    $(el, '#rk1').addEventListener('input', (e) => { stopPlay(); k = +e.target.value; draw(); });
    $(el, '#b1play').onclick = () => {
      if (timer) { stopPlay(); return; }
      k = 0; draw();
      $(el, '#b1play').textContent = '⏸ Duraklat';
      const delay = reducedMotion() ? 350 : 700;
      const tick = () => {
        if (!el.isConnected || k >= 5) { stopPlay(); return; }
        k++; draw();
        if (el.isConnected && k < 5) timer = setTimeout(tick, delay);
        else stopPlay();
      };
      timer = setTimeout(tick, 260);
    };

    mountMcq($(el, '#m1'), sc.s1q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Interior point nedir? */
  function s2(el, sc) {
    const M = sc.main;
    const [a1, a2] = M.A;
    const b = M.b;
    const xMaxR = r2(M.xMax * 1.1);
    const yMaxR = r2(M.yMax * 1.1);
    let px = M.x0[0], py = M.x0[1];
    let pl = null;

    el.innerHTML = `${kick('Kavram · İç bölge')}<h2>Hangi noktalar interior point'tir?</h2>
    <p>IPM standart formdaki (<b>Ax = b, x ≥ 0</b>) LP'ye uygulanır. Bir feasible çözüm, herhangi bir feasible çözümde pozitif olabilen <b>her bileşeni kesinlikle pozitif (&gt; 0)</b> ise <b>interior point</b>'tir.</p>
    <div class="w-quote">Standart form: <b>${M.conTxt}</b>, &nbsp; x<sub>1</sub>, x<sub>2</sub>, s<sub>1</sub> ≥ 0</div>
    <div class="w-box">
      <div class="w-row" style="margin-bottom:8px">
        <button class="btn ghost sm" type="button" id="b2in">İç nokta x<sup>(0)</sup></button>
        <button class="btn ghost sm" type="button" id="b2edge">Sınır (s<sub>1</sub> = 0)</button>
        <button class="btn ghost sm" type="button" id="b2cor">Köşe (x<sub>2</sub> = s<sub>1</sub> = 0)</button>
        <button class="btn ghost sm" type="button" id="b2inf">Uygunsuz (s<sub>1</sub> &lt; 0)</button>
      </div>
      <div class="ip-svgbox"><svg class="w-chart" id="c2" role="img" aria-label="Feasible üçgende interior, sınır ve uygunsuz noktalar"></svg></div>
      <div class="ip-sliders">
        <label>x<sub>1</sub> = <b id="vx2">${dec(px, 2)}</b>
          <input type="range" id="rx2" min="0" max="${xMaxR}" step="0.1" value="${px}" aria-label="test noktası x1 koordinatı">
        </label>
        <label>x<sub>2</sub> = <b id="vy2">${dec(py, 2)}</b>
          <input type="range" id="ry2" min="0" max="${yMaxR}" step="0.1" value="${py}" aria-label="test noktası x2 koordinatı">
        </label>
      </div>
      <div class="w-kpi" id="k2"></div>
      <p class="w-note" id="n2" style="margin-bottom:0"></p>
    </div>
    <div id="m2"></div>`;

    const svg = $(el, '#c2');

    function draw() {
      const s1 = r4(b - a1 * px - a2 * py);
      const eps = 1e-4;
      const infeas = px < -eps || py < -eps || s1 < -eps;
      const interior = !infeas && px > eps && py > eps && s1 > eps;
      const status = infeas ? 'infeas' : interior ? 'interior' : 'boundary';

      $(el, '#vx2').textContent = dec(px, 2);
      $(el, '#vy2').textContent = dec(py, 2);
      $(el, '#rx2').value = String(px);
      $(el, '#ry2').value = String(py);

      const bnd = triBounds(M);
      pl = plane(svg, { x: bnd.x, y: bnd.y, xt: bnd.xt, yt: bnd.yt, xl: 'x₁', yl: 'x₂', W: 480, narrow: 330 });
      let g = drawTriangleBase(pl, M, 'ip-h2', false);

      const col = status === 'interior' ? 'var(--good)' : status === 'boundary' ? 'var(--warn)' : 'var(--bad)';
      const sx = pl.X(px), sy = pl.Y(py);
      g += `<g class="w-handle" data-h="p"><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="17" fill="transparent"/><circle class="ip-hvis" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6.5" style="stroke:${col}"/></g>`;

      const labels = [
        { x: pl.X(M.xMax * 0.85), y: pl.Y(M.yMax * 0.88), text: 'uygunsuz (s₁ < 0)', w: 118, pref: [0, 0], style: 'font-size:11px;font-weight:700;fill:var(--bad)' },
        { x: sx, y: sy, text: status === 'interior' ? 'interior' : status === 'boundary' ? 'sınır' : 'uygunsuz', w: 66, pref: [0, -16], style: `font-size:11.5px;font-weight:700;fill:${col}` },
      ];
      g += placeLabels(labels, 42, pl.W - 20, 22, pl.H - 38);
      svg.innerHTML = g;

      const sLbl = status === 'interior'
        ? '<span class="ip-badge ok">Interior point</span>'
        : status === 'boundary'
          ? '<span class="ip-badge warn">Sınırda (feasible)</span>'
          : '<span class="ip-badge bad">Uygunsuz (infeasible)</span>';

      $(el, '#k2').innerHTML = `
        <div><div class="k">Nokta (x<sub>1</sub>, x<sub>2</sub>, s<sub>1</sub>)</div><div class="v">${vec3([px, py, s1], 2)}</div></div>
        <div><div class="k">Slack s<sub>1</sub> = ${dec(b, 2)} − (${M.objTxt ? fmtLin2(a1, a2) : ''})</div><div class="v ${s1 > eps ? 'hi' : s1 < -eps ? 'bad' : ''}">${dec(s1, 2)}</div></div>
        <div><div class="k">Durum</div><div class="v" style="font-size:14px">${sLbl}</div></div>`;

      const zeros = [];
      if (Math.abs(px) <= eps) zeros.push('x₁ = 0');
      if (Math.abs(py) <= eps) zeros.push('x₂ = 0');
      if (Math.abs(s1) <= eps) zeros.push('s₁ = 0');
      $(el, '#n2').innerHTML = status === 'interior'
        ? 'Üç bileşen de kesinlikle pozitif (&gt; 0) ve eşitlik sağlanıyor: <b>IPM buradan başlayabilir</b>.'
        : status === 'boundary'
          ? `Feasible ama <b>${zeros.join(', ')}</b> olduğu için nokta sınırda kalıyor; interior point değil.`
          : 's<sub>1</sub> &lt; 0 çıktığı için kısıt aşıldı — bu nokta feasible bölgenin dışında.';
    }

    $(el, '#b2in').onclick = () => { px = M.x0[0]; py = M.x0[1]; draw(); };
    $(el, '#b2edge').onclick = () => { px = r2(M.xMax * 0.5); py = r2((b - a1 * px) / a2); draw(); };
    $(el, '#b2cor').onclick = () => { px = r2(M.xMax); py = 0; draw(); };
    $(el, '#b2inf').onclick = () => { px = r2(Math.min(xMaxR, M.xMax * 0.7)); py = r2(Math.min(yMaxR, M.yMax * 0.7)); draw(); };
    $(el, '#rx2').addEventListener('input', (e) => { px = Number(e.target.value); draw(); });
    $(el, '#ry2').addEventListener('input', (e) => { py = Number(e.target.value); draw(); });
    drag(svg, (_, ev) => {
      if (!pl) return;
      const [nx, ny] = pl.inv(ev);
      px = Math.round(clamp(nx, 0, xMaxR) * 10) / 10;
      py = Math.round(clamp(ny, 0, yMaxR) * 10) / 10;
      draw();
    });

    mountMcq($(el, '#m2'), sc.s2q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Neden projeksiyon? (AΔx = 0, P = I − Aᵀ(AAᵀ)⁻¹A) */
  function s3(el) {
    // 2D görsel illüstrasyon (notlarda yok): x1 + x2 = 4 doğrusu, başlangıç x = (2, 2), A = [1, 1]
    let d1 = 1.6, d2 = 0.6;
    let pl = null;

    el.innerHTML = `${kick('Kavram · Eşitlik kısıtını korumak')}<h2>Neden doğrudan c yönünde gidemeyiz?</h2>
    <p>Eğer <b>Ax = b</b> eşitliğini sağlayan bir x noktasından Δx yönünde ilerlersek <b>A(x + λΔx) = b</b> kalması için <b>AΔx = 0</b> gerekir. Ham c vektörü bunu genelde bozar; <b>projeksiyon matrisi P</b>, kısıtı koruyan en yakın yönü verir.</p>
    <div class="w-formula ip-formula-flex">
      <span>AΔx = 0</span>
      <span>P = I − A<sup>T</sup>(AA<sup>T</sup>)<sup>−1</sup>A</span>
      <span>max: +Pc &nbsp;·&nbsp; min: −Pc</span>
    </div>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <b>2 boyutlu projeksiyon (notlarda yok): x<sub>1</sub> + x<sub>2</sub> = 4, başlangıç (2, 2)</b>
        <button class="btn ghost sm" type="button" id="b3def">Varsayılan d = (1.6, 0.6)</button>
      </div>
      <div class="ip-svgbox"><svg class="w-chart" id="c3" role="img" aria-label="Ham d yönü ile kısıt doğrusuna projekte edilmiş Pd yönü"></svg></div>
      <div class="ip-legend">
        <span><span class="ip-sw" style="background:var(--c-acc)"></span>Ham yön d (kısıtı bozar)</span>
        <span><span class="ip-sw" style="background:var(--good)"></span>Projeksiyon Pd (x₁ + x₂ = 4 üzerinde kalır)</span>
      </div>
      <div class="ip-sliders">
        <label>d<sub>1</sub> = <b id="vd1">1.6</b>
          <input type="range" id="rd1" min="-1.8" max="1.8" step="0.2" value="1.6" aria-label="ham yön d1 bileşeni">
        </label>
        <label>d<sub>2</sub> = <b id="vd2">0.6</b>
          <input type="range" id="rd2" min="-1.8" max="1.8" step="0.2" value="0.6" aria-label="ham yön d2 bileşeni">
        </label>
      </div>
      <div class="w-kpi" id="k3"></div>
    </div>
    <div class="w-box">
      <h3 style="margin-top:0">Sayısal kontrol <span class="w-note">(notlarda yok)</span></h3>
      <p><b>A = [1, 1, 1]</b> (x<sub>1</sub> + x<sub>2</sub> + x<sub>3</sub> = b) ve ham yön <b>d = (3, 0, 0)<sup>T</sup></b> verilsin. AA<sup>T</sup> = 3 ve Ad = 3 ⇒ (AA<sup>T</sup>)<sup>−1</sup>Ad = 1. Projekte yön <b>Δx = Pd = d − A<sup>T</sup>·1</b> bileşenlerini doldur:</p>
      <div id="t3"></div>
      <div id="done3"></div>
    </div>`;

    const svg = $(el, '#c3');

    function draw() {
      $(el, '#vd1').textContent = dec(d1, 1);
      $(el, '#vd2').textContent = dec(d2, 1);
      $(el, '#rd1').value = String(d1);
      $(el, '#rd2').value = String(d2);

      const pr = projectVec([1, 1], [d1, d2]);
      const p1 = pr.pd[0], p2 = pr.pd[1];
      pl = plane(svg, { x: [0, 4.4], y: [0, 4.4], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 460, narrow: 330 });
      let g = pl.axes();

      // Kısıt doğrusu x1 + x2 = 4
      g += pl.line(1, 1, 4, 'stroke="var(--acc)" stroke-width="2.4"');
      const ox = pl.X(2), oy = pl.Y(2);
      const dx = pl.X(2 + d1), dy = pl.Y(2 + d2);
      const px = pl.X(2 + p1), py = pl.Y(2 + p2);

      // Dik izdüşüm çizgisi (d ucundan Pd ucuna)
      g += `<line x1="${dx.toFixed(1)}" y1="${dy.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      // Ham d oku (kesikli turuncu)
      g += arrowSvg(ox, oy, dx, dy, 'var(--c-acc)', 2.4, '5 3');
      // Projekte Pd oku (düz yeşil)
      g += arrowSvg(ox, oy, px, py, 'var(--good)', 3);

      // Başlangıç noktası (2, 2) ve sürüklenebilir d ucu
      g += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="4.5" fill="var(--ink)"/>`;
      g += `<g class="w-handle" data-h="d"><circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="17" fill="transparent"/><circle class="ip-hvis" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="6" style="stroke:var(--c-acc)"/></g>`;

      const labels = [
        { x: pl.X(0.6), y: pl.Y(3.4), text: 'x₁ + x₂ = 4', w: 80, pref: [36, -12], style: 'font-size:11px;font-weight:700;fill:var(--acc)' },
        { x: dx, y: dy, text: 'd', w: 22, pref: [14, -12], style: 'font-size:12px;font-weight:700;fill:var(--c-acc)' },
      ];
      if (Math.hypot(p1, p2) > 0.15) {
        labels.push({ x: px, y: py, text: 'Pd', w: 28, pref: [-14, 16], style: 'font-size:12px;font-weight:700;fill:var(--good)' });
      }
      g += placeLabels(labels, 42, pl.W - 20, 22, pl.H - 38);
      svg.innerHTML = g;

      const viol = Math.abs(pr.ad) > 1e-6;
      $(el, '#k3').innerHTML = `
        <div><div class="k">Ham yön d</div><div class="v">${vec2([d1, d2], 1)}</div></div>
        <div><div class="k">Ad (kısıt hatası)</div><div class="v ${viol ? 'bad' : 'hi'}">${dec(pr.ad, 2)}${viol ? ' (bozulur)' : ' ✓'}</div></div>
        <div><div class="k">Projeksiyon Pd</div><div class="v hi">${vec2([p1, p2], 2)}</div></div>
        <div><div class="k">A(Pd)</div><div class="v hi">0 ✓</div></div>`;
    }

    $(el, '#b3def').onclick = () => { d1 = 1.6; d2 = 0.6; draw(); };
    $(el, '#rd1').addEventListener('input', (e) => { d1 = Number(e.target.value); draw(); });
    $(el, '#rd2').addEventListener('input', (e) => { d2 = Number(e.target.value); draw(); });
    drag(svg, (_, ev) => {
      if (!pl) return;
      const [nx, ny] = pl.inv(ev);
      d1 = Math.round(clamp(nx - 2, -1.8, 1.8) * 5) / 5;
      d2 = Math.round(clamp(ny - 2, -1.8, 1.8) * 5) / 5;
      draw();
    });

    mountTable($(el, '#t3'), step3TableSpec(), () => {
      $(el, '#done3').innerHTML = '<div class="w-callout"><b>Doğrulama:</b> AΔx = 1·(2) + 1·(−1) + 1·(−1) = <b>0</b> ✓. Projeksiyon, ham d yönüne kareler toplamı anlamında en yakın feasible yönü üretti.</div>';
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · Neden ölçekleme? (D = diag(x'), centering scheme (1,1,1)) */
  function s4(el, sc) {
    const F51 = notesExample();
    // Presets on Frannie's Firewood (0.5x1 + x2 + s1 = 3)
    let x1 = 2.5, x2 = 1.65; // s1 = 0.10 — sınıra çok yakın!

    el.innerHTML = `${kick('Kavram · Merkezleme şeması')}<h2>Neden D ile (1, 1, 1) noktasına ölçekliyoruz?</h2>
    <p>Mevcut nokta bir kısıt duvarına çok yakınsa ölçeklemesiz <b>Pc</b> yönü duvara hemen çarpar ve çok kısa kalır. <b>D = diag(x')</b> ile <b>x̃ = D<sup>−1</sup>x</b> dönüşümü yapınca mevcut nokta her duvarla eşit (1 birim) uzaklıktaki <b>(1, 1, 1)</b> merkezine oturur.</p>
    <div class="w-formula ip-formula-flex">
      <span>D = diag(x<sub>1</sub>', x<sub>2</sub>', s<sub>1</sub>')</span>
      <span>x̃ = D<sup>−1</sup>x</span>
      <span>Ã = AD &nbsp;·&nbsp; c̃ = Dc</span>
    </div>
    <div class="w-box">
      <div class="w-row" style="margin-bottom:8px">
        <button class="btn ghost sm" type="button" id="b4wall">Duvara yakın (2.5, 1.65, 0.1)</button>
        <button class="btn ghost sm" type="button" id="b4ex">Örnek 5.1 başlangıcı (1, 0.5, 2)</button>
        <button class="btn ghost sm" type="button" id="b4x2">Alt duvara yakın (4, 0.1, 0.9)</button>
      </div>
      <div class="ip-split">
        <div class="ip-subcard">
          <h4>Orijinal uzay (x<sub>1</sub>, x<sub>2</sub>)</h4>
          <div class="ip-svgbox"><svg class="w-chart" id="c4a" role="img" aria-label="Orijinal uzayda ölçeklemesiz ve ölçekli adım karşılaştırması"></svg></div>
        </div>
        <div class="ip-subcard">
          <h4>Ölçekli uzay (x̃<sub>1</sub>, x̃<sub>2</sub>) · Merkez (1, 1)</h4>
          <div class="ip-svgbox"><svg class="w-chart" id="c4b" role="img" aria-label="Ölçeklenmiş uzayda merkezlenmiş nokta (1, 1) ve adım yönü"></svg></div>
        </div>
      </div>
      <div class="ip-legend">
        <span><span class="ip-sw" style="background:var(--c-acc)"></span>Ölçeklemesiz Pc adımı</span>
        <span><span class="ip-sw" style="background:var(--good)"></span>Affine scaling adımı (D·c<sub>p</sub>)</span>
      </div>
      <div class="ip-sliders">
        <label>x<sub>1</sub>' = <b id="v4x1">2.5</b>
          <input type="range" id="r4x1" min="0.2" max="5.0" step="0.1" value="2.5" aria-label="mevcut nokta x1 değeri">
        </label>
        <label>x<sub>2</sub>' = <b id="v4x2">1.65</b> <span class="w-note">(s<sub>1</sub>' ≥ 0.10 kalacak biçimde sınırlı)</span>
          <input type="range" id="r4x2" min="0.1" max="2.6" step="0.05" value="1.65" aria-label="mevcut nokta x2 değeri">
        </label>
      </div>
      <div class="w-kpi" id="k4"></div>
      <p class="w-note" id="n4" style="margin-bottom:0"></p>
    </div>
    <div id="m4"></div>`;

    const svgA = $(el, '#c4a');
    const svgB = $(el, '#c4b');

    function clampFeas() {
      x1 = clamp(r2(x1), 0.2, 5.0);
      const maxX2 = Math.max(0.1, r2(2.9 - 0.5 * x1));
      x2 = clamp(r2(x2), 0.1, maxX2);
    }

    function draw() {
      clampFeas();
      const s1 = r4(3 - 0.5 * x1 - x2);
      const x0 = [x1, x2, s1];
      const z0 = 90 * x1 + 150 * x2;
      $(el, '#v4x1').textContent = dec(x1, 2);
      $(el, '#v4x2').textContent = dec(x2, 2);
      $(el, '#r4x1').value = String(x1);
      $(el, '#r4x2').value = String(x2);

      const un = unscaledStep(F51.A, F51.c, x0, 'max', 0.8);
      const aff = affineRun(F51.A, F51.c, x0, 'max', 0.8, 1)[1];

      // Sol grafik: Orijinal uzay
      const plA = plane(svgA, { x: [-0.4, 6.8], y: [-0.4, 3.6], xt: 2, yt: 1, xl: 'x₁', yl: 'x₂', W: 360, narrow: 320 });
      let gA = drawTriangleBase(plA, F51, 'ip-h4a', false);
      // Ölçeklemesiz ok
      gA += arrowSvg(plA.X(x1), plA.Y(x2), plA.X(un.xNew[0]), plA.Y(un.xNew[1]), 'var(--c-acc)', 2.4, '4 3');
      // Affine scaling ok
      gA += arrowSvg(plA.X(x1), plA.Y(x2), plA.X(aff.x[0]), plA.Y(aff.x[1]), 'var(--good)', 2.8);
      gA += `<circle cx="${plA.X(x1).toFixed(1)}" cy="${plA.Y(x2).toFixed(1)}" r="5" fill="var(--c-conf)" stroke="var(--card)" stroke-width="1.5"/>`;
      gA += `<circle cx="${plA.X(6).toFixed(1)}" cy="${plA.Y(0).toFixed(1)}" r="4.5" fill="var(--good)"/>`;
      gA += placeLabels([
        { x: plA.X(x1), y: plA.Y(x2), text: 'x\'', w: 22, pref: [-14, 14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' },
        { x: plA.X(aff.x[0]), y: plA.Y(aff.x[1]), text: 'x¹', w: 24, pref: [12, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
        { x: plA.X(6), y: plA.Y(0), text: 'x*', w: 24, pref: [-10, -16], style: 'font-size:11px;font-weight:700;fill:var(--good)' },
      ], 38, plA.W - 18, 20, plA.H - 36);
      svgA.innerHTML = gA;

      // Sağ grafik: Ölçekli uzay (x̃1, x̃2), merkez her zaman (1, 1)
      // Kısıt: (0.5·x1)·x̃1 + (1·x2)·x̃2 <= 3  => kesimler: 6/x1, 3/x2
      const txMax = 6 / x1, tyMax = 3 / x2;
      const winX = clamp(Math.max(3.4, aff.xTilde[0] * 1.25), 3.4, 14);
      const winY = clamp(Math.max(3.4, aff.xTilde[1] * 1.25), 3.4, 14);
      const xtB = winX > 8 ? 3 : winX > 5 ? 2 : 1;
      const ytB = winY > 8 ? 3 : winY > 5 ? 2 : 1;
      const plB = plane(svgB, { x: [-0.3, Math.ceil(winX)], y: [-0.3, Math.ceil(winY)], xt: xtB, yt: ytB, xl: 'x̃₁', yl: 'x̃₂', W: 360, narrow: 320 });
      // Ölçekli üçgeni pencereye kırp
      const bx = Math.ceil(winX), by = Math.ceil(winY);
      const triScaled = clipHalf([[0, 0], [bx, 0], [bx, by], [0, by]], 0.5 * x1, x2, 3);
      let gB = '';
      if (triScaled.length > 2) gB += plB.poly(triScaled, 'fill="var(--acc)" opacity="0.11" stroke="var(--acc)" stroke-width="2"');
      gB += plB.axes();
      // Duvarlardan 1 birim uzaklık kılavuz çizgileri
      gB += `<line x1="${plB.X(0).toFixed(1)}" y1="${plB.Y(1).toFixed(1)}" x2="${plB.X(1).toFixed(1)}" y2="${plB.Y(1).toFixed(1)}" stroke="var(--c-conf)" stroke-width="1.3" stroke-dasharray="3 3"/>`;
      gB += `<line x1="${plB.X(1).toFixed(1)}" y1="${plB.Y(0).toFixed(1)}" x2="${plB.X(1).toFixed(1)}" y2="${plB.Y(1).toFixed(1)}" stroke="var(--c-conf)" stroke-width="1.3" stroke-dasharray="3 3"/>`;
      // Ölçekli adım oku (1,1) -> (x̃1, x̃2)
      const txEnd = clamp(aff.xTilde[0], 0, bx - 0.1);
      const tyEnd = clamp(aff.xTilde[1], 0, by - 0.1);
      gB += arrowSvg(plB.X(1), plB.Y(1), plB.X(txEnd), plB.Y(tyEnd), 'var(--good)', 2.8);
      gB += `<circle cx="${plB.X(1).toFixed(1)}" cy="${plB.Y(1).toFixed(1)}" r="5.2" fill="var(--c-conf)" stroke="var(--card)" stroke-width="1.5"/>`;
      gB += placeLabels([
        { x: plB.X(1), y: plB.Y(1), text: '(1, 1)', w: 46, pref: [-18, -14], style: 'font-size:11px;font-weight:700;fill:var(--c-conf)' },
        { x: plB.X(txEnd), y: plB.Y(tyEnd), text: 'x̃¹', w: 24, pref: [12, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
      ], 38, plB.W - 18, 20, plB.H - 36);
      svgB.innerHTML = gB;

      const dzU = un.z1 - z0, dzA = aff.z - z0;
      $(el, '#k4').innerHTML = `
        <div><div class="k">Mevcut x' = (x<sub>1</sub>', x<sub>2</sub>', s<sub>1</sub>')</div><div class="v">${vec3(x0, 2)}</div></div>
        <div><div class="k">Ölçeklemesiz Δz</div><div class="v">${dzU >= 0 ? '+' : ''}${dec(dzU, 1)}</div></div>
        <div><div class="k">Affine scaling Δz</div><div class="v hi">${dzA >= 0 ? '+' : ''}${dec(dzA, 1)}</div></div>`;
      $(el, '#n4').innerHTML = s1 <= 0.2
        ? `Nokta hipotenüse çok yakın (s<sub>1</sub>' = ${dec(s1, 2)}): ölçeklemesiz Pc hemen duvara çarpıp <b>+${dec(dzU, 1)}</b> ilerlerken, D ile ölçeklenen yön duvardan uzaklaşıp <b>+${dec(dzA, 1)}</b> kazandırıyor.`
        : `Ölçekli uzayda mevcut nokta hep <b>(1, 1, 1)</b> merkezinde kalır; eksen kesimleri (${dec(txMax, 1)}, ${dec(tyMax, 1)}) olarak yeniden ölçeklenir.`;
    }

    $(el, '#b4wall').onclick = () => { x1 = 2.5; x2 = 1.65; draw(); };
    $(el, '#b4ex').onclick = () => { x1 = 1; x2 = 0.5; draw(); };
    $(el, '#b4x2').onclick = () => { x1 = 4; x2 = 0.1; draw(); };
    $(el, '#r4x1').addEventListener('input', (e) => { x1 = Number(e.target.value); draw(); });
    $(el, '#r4x2').addEventListener('input', (e) => { x2 = Number(e.target.value); draw(); });

    mountMcq($(el, '#m4'), sc.s4q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · Ders notu örneği, 1. iterasyon A: D, Ã, c̃ */
  function s5(el, sc) {
    const M = sc.main;
    const st = M.step1;

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 5.1 (Bölüm 1)' : 'Birinci iterasyon · Ölçekleme')}<h2>${M.notes ? "Frannie's Firewood: D, Ã ve c̃ kur" : 'Ölçekleme matrisi D, Ã ve c̃ kur'}</h2>
    <div class="w-quote"><b>${M.sense}</b> z = ${M.objTxt}<br>
    <b>s.t.</b> ${M.conTxt}, &nbsp; x<sub>1</sub>, x<sub>2</sub>, s<sub>1</sub> ≥ 0, &nbsp; başlangıç <b>x<sup>(0)</sup> = ${vec3(M.x0, 2)}<sup>T</sup></b>.
    ${M.notes ? '<br><span class="w-note">(Notlarda s. 82\'de çözüm web sayfasına bırakılmış; burada standart affine scaling formülleriyle adım adım çözüyoruz.)</span>' : ''}</div>
    <div class="w-box">
      <p style="margin-top:0">Başlangıç kontrolü: ${dec(M.A[0], 2)}·${dec(M.x0[0], 2)} + ${dec(M.A[1], 2)}·${dec(M.x0[1], 2)} + ${dec(M.x0[2], 2)} = <b>${dec(M.b, 2)}</b> ve tüm bileşenler &gt; 0 ⇒ <b>interior point</b> ✓. Başlangıç amaç değeri z<sup>(0)</sup> = <b>${dec(st.z0, 2)}</b>.</p>
      <div class="w-row" style="gap:16px;margin:10px 0">
        <span><b>D =</b> <span class="ip-mat3">
          <span>${dec(M.x0[0], 2)}</span><span>0</span><span>0</span>
          <span>0</span><span>${dec(M.x0[1], 2)}</span><span>0</span>
          <span>0</span><span>0</span><span>${dec(M.x0[2], 2)}</span>
        </span></span>
        <span><b>A =</b> [${dec(M.A[0], 2)}, ${dec(M.A[1], 2)}, 1]</span>
        <span><b>c =</b> (${dec(M.c[0], 2)}, ${dec(M.c[1], 2)}, 0)<sup>T</sup></span>
      </div>
      <p class="w-note">Köşegen matrisle çarpım her sütunu ilgili x<sup>(0)</sup> bileşeniyle çarpar: <b>Ã = A·D</b> ve <b>c̃ = D·c</b>.</p>
      <div id="t5"></div>
    </div>
    <div id="done5"></div>`;

    mountTable($(el, '#t5'), step5TableSpec(M), () => {
      $(el, '#done5').innerHTML = `<div class="w-callout"><b>Ölçekleme tamam.</b> Yeni koordinatlarda mevcut nokta x̃<sup>(0)</sup> = (1, 1, 1)<sup>T</sup>, kısıt matrisi <b>Ã = [${dec(st.At[0], 2)}, ${dec(st.At[1], 2)}, ${dec(st.At[2], 2)}]</b>, amaç vektörü <b>c̃ = ${vec3(st.ct, 2)}<sup>T</sup></b>. Şimdi projeksiyonu alıp x<sup>(1)</sup>'i bulalım.</div>`;
    });
  }

  /* ---------------- 6 · Ders notu örneği, 1. iterasyon B: c_p, v, x̃, x¹ */
  function s6(el, sc) {
    const M = sc.main;
    const st = M.step1;
    const p = M.places;
    const done = { sc: 0, cp: false, v: false, upd: false };

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 5.1 (Bölüm 2)' : 'Birinci iterasyon · Projeksiyon ve güncelleme')}<h2>c<sub>p</sub>, v, x̃<sup>(1)</sup> ve x<sup>(1)</sup> hesapla</h2>
    <div class="w-quote"><b>Ã = [${dec(st.At[0], 2)}, ${dec(st.At[1], 2)}, ${dec(st.At[2], 2)}]</b>, &nbsp; <b>c̃ = ${vec3(st.ct, 2)}<sup>T</sup></b>, &nbsp; <b>D = diag${vec3(M.x0, 2)}</b>, &nbsp; <b>α = 0.8</b>.</div>
    <div class="w-box">
      <p style="margin-top:0"><b>Sınav kısayolu (tek eşitlik kısıtı):</b> 3×3 <b>P</b> matrisini açmak gerekmez! Ã tek satırlı olduğu için <b>ÃÃ<sup>T</sup></b> ve <b>Ãc̃</b> birer skalerdir:</p>
      <div class="w-formula ip-formula-flex">
        <span>Pc̃ = c̃ − Ã<sup>T</sup> · ${frac('Ãc̃', 'ÃÃ<sup>T</sup>')}</span>
        <span>x̃<sup>(1)</sup> = (1, 1, 1)<sup>T</sup> + ${frac('α', 'v')}·c<sub>p</sub></span>
        <span>x<sup>(1)</sup> = D·x̃<sup>(1)</sup></span>
      </div>
      ${p === 4 ? '<p class="w-note" style="margin-bottom:0">Ara hesapları tam değerle yapıp ekrana <b>4 ondalığa</b> yuvarlayarak yaz.</p>' : ''}
    </div>
    <div class="w-box">
      <h3 style="margin-top:0">A · Skalerler: ÃÃ<sup>T</sup>, Ãc̃ ve oran λ</h3>
      ${qslots(3)}
    </div>
    <div class="w-box">
      <h3 style="margin-top:0">B · Projekte gradyan c<sub>p</sub> ve adım ölçeği v</h3>
      <div id="t6cp"></div>
      <div id="q6v" style="margin-top:10px"></div>
    </div>
    <div class="w-box">
      <h3 style="margin-top:0">C · Güncelleme x̃<sup>(1)</sup> ve orijinal koordinat x<sup>(1)</sup> = D·x̃<sup>(1)</sup></h3>
      <div id="t6upd"></div>
    </div>
    <div id="done6"></div>`;

    const checkDone = () => {
      if (done.sc === 3 && done.cp && done.v && done.upd) {
        $(el, '#done6').innerHTML = `<div class="w-callout"><b>1. iterasyon tamam!</b> x<sup>(0)</sup> = ${vec3(M.x0, 2)} → <b>x<sup>(1)</sup> = ${vec3(st.xNew, p)}</b>.
        <br>Kontrol: ${dec(M.A[0], 2)}·${dec(st.xNew[0], p)} + ${dec(M.A[1], 2)}·${dec(st.xNew[1], p)} + ${dec(st.xNew[2], p)} = <b>${dec(M.b, 2)}</b> ✓ ve tüm bileşenler &gt; 0.
        <br>Amaç değeri: <b>z: ${dec(st.z0, 2)} → ${dec(st.z1, p)}</b> (optimum x* = ${vec3(M.opt.x, 2)}, z* = ${dec(M.opt.z, 2)}). En negatif bileşenin ölçekli değeri tam <b>1 − α = 0.2</b> oldu.</div>`;
      }
    };

    chain(el, step6ScalarSpecs(M), () => { done.sc = 3; checkDone(); });
    mountTable($(el, '#t6cp'), step6CpTableSpec(M), () => { done.cp = true; checkDone(); });
    mountQ($(el, '#q6v'), step6VSpec(M), () => { done.v = true; checkDone(); });
    mountTable($(el, '#t6upd'), step6UpdateTableSpec(M), () => { done.upd = true; checkDone(); });
  }

  /* ---------------- 7 · α'yı oynat ve iterasyonları izle */
  function s7(el, sc) {
    const M = sc.main;
    let alpha = 0.80;
    let k = 4;
    let timer = null;

    const stopPlay = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#b7play');
      if (b) b.textContent = '▶ Oynat';
    };

    el.innerHTML = `${kick('Keşif · Adım kesri ve yakınsama')}<h2>α değerini değiştir, yörüngeyi izle</h2>
    <p><b>α</b> (0 &lt; α &lt; 1), sınıra çarpmadan gidilebilecek mesafenin kullanılan kesridir. Kaydırıcıyla α'yı <b>0.10</b>'dan <b>0.99</b>'a oynat ve noktanın optimuma nasıl yaklaştığını gör.</p>
    <div class="w-box">
      <div class="w-row" style="margin-bottom:8px">
        <button class="btn ghost sm" type="button" id="b7low">Temkinli (α = 0.30)</button>
        <button class="btn ghost sm" type="button" id="b7mid">📘 Notlar (α = 0.80)</button>
        <button class="btn ghost sm" type="button" id="b7hi">Sınıra yapışık (α = 0.99)</button>
        <button class="btn primary sm" type="button" id="b7play">▶ Oynat</button>
      </div>
      <div class="ip-svgbox"><svg class="w-chart" id="c7" role="img" aria-label="Farklı alpha değerleri için affine scaling iterasyon yörüngesi"></svg></div>
      <div class="ip-sliders">
        <label>Adım kesri <b>α = <span id="va7">0.80</span></b>
          <input type="range" id="ra7" min="0.10" max="0.99" step="0.01" value="0.80" aria-label="adım kesri alpha">
        </label>
        <label>İterasyon sayısı <b>k = <span id="vk7">4</span></b>
          <input type="range" id="rk7" min="1" max="8" step="1" value="4" aria-label="gösterilen iterasyon sayısı">
        </label>
      </div>
      <div class="w-kpi" id="k7"></div>
      <p class="w-note" id="n7"></p>
      <div class="w-tblwrap" id="tb7"></div>
    </div>
    <div id="m7"></div>`;

    const svg = $(el, '#c7');

    function draw() {
      $(el, '#va7').textContent = f2(alpha);
      $(el, '#vk7').textContent = String(k);
      $(el, '#ra7').value = alpha.toFixed(2);
      $(el, '#rk7').value = String(k);

      const run = affineRun(M.A, M.c, M.x0, M.sense, alpha, k);
      const last = run[run.length - 1];
      const bnd = triBounds(M);
      const pl = plane(svg, { x: bnd.x, y: bnd.y, xt: bnd.xt, yt: bnd.yt, xl: 'x₁', yl: 'x₂', W: 500, narrow: 330 });
      let g = drawTriangleBase(pl, M, 'ip-h7', true);

      // Yörünge
      for (let i = 0; i + 1 < run.length; i++) {
        g += arrowSvg(pl.X(run[i].x[0]), pl.Y(run[i].x[1]), pl.X(run[i + 1].x[0]), pl.Y(run[i + 1].x[1]), 'var(--c-conf)', 2.4);
      }
      run.forEach((it, i) => {
        g += `<circle cx="${pl.X(it.x[0]).toFixed(1)}" cy="${pl.Y(it.x[1]).toFixed(1)}" r="${i === run.length - 1 ? 5.2 : 3.2}" fill="${i === 0 ? 'var(--c-acc)' : 'var(--c-conf)'}"/>`;
      });
      g += `<circle cx="${pl.X(M.opt.x[0]).toFixed(1)}" cy="${pl.Y(M.opt.x[1]).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;

      const labels = [
        { x: pl.X(M.x0[0]), y: pl.Y(M.x0[1]), text: 'x⁰', w: 24, pref: [-14, 14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-acc)' },
        { x: pl.X(M.opt.x[0]), y: pl.Y(M.opt.x[1]), text: 'x*', w: 24, pref: [-14, -16], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' },
      ];
      if (run.length > 1) {
        const distOpt = Math.hypot(last.x[0] - M.opt.x[0], last.x[1] - M.opt.x[1]);
        if (distOpt > 0.35) {
          labels.push({ x: pl.X(last.x[0]), y: pl.Y(last.x[1]), text: `x${subs(last.k)}`, w: 26, pref: [0, -15], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' });
        }
      }
      g += placeLabels(labels, 42, pl.W - 20, 22, pl.H - 38);
      svg.innerHTML = g;

      const gap = Math.abs(M.opt.z - last.z);
      const minComp1 = run[1] ? Math.min(...run[1].x) : Math.min(...M.x0);
      $(el, '#k7').innerHTML = `
        <div><div class="k">Son nokta x<sup>(${last.k})</sup></div><div class="v">${vec2(last.x, 2)}</div></div>
        <div><div class="k">Amaç z<sup>(${last.k})</sup></div><div class="v ac">${dec(last.z, 2)}</div></div>
        <div><div class="k">Optimuma fark |z* − z|</div><div class="v ${gap < 5 ? 'hi' : ''}">${dec(gap, 2)}</div></div>
        <div><div class="k">1. adımda en küçük bileşen</div><div class="v ${minComp1 < 0.05 ? 'bad' : ''}">${dec(minComp1, 3)}</div></div>`;

      $(el, '#n7').innerHTML = alpha >= 0.95
        ? `<b>α = ${f2(alpha)} sınıra çok yakın:</b> 1. iterasyonda en küçük bileşen <b>${dec(minComp1, 3)}</b> değerine inip duvara yapıştı. Bu tek kısıtlı üçgende kenar boyunca kayabilse de çok kısıtlı LP'lerde duvara yapışmak sonraki büyük adımları zorlaştırır (notlar s. 81).`
        : alpha <= 0.40
          ? `<b>α = ${f2(alpha)} temkinli:</b> duvarlardan uzak kalıyor ama optimuma ulaşmak çok daha fazla iterasyon istiyor.`
          : `<b>α = ${f2(alpha)} dengeli:</b> sınıra çarpmadan hızlı ilerliyor; amaç değeri pek değişmeyince algoritma durdurulur.`;

      $(el, '#tb7').innerHTML = `<table class="w-tbl">
        <thead><tr><th>k</th><th>x<sub>1</sub></th><th>x<sub>2</sub></th><th>s<sub>1</sub></th><th>z</th></tr></thead>
        <tbody>${run.map((it) => `<tr><td class="num">${it.k}</td><td class="num">${dec(it.x[0], 3)}</td><td class="num">${dec(it.x[1], 3)}</td><td class="num">${dec(it.x[2], 3)}</td><td class="num"><b>${dec(it.z, 2)}</b></td></tr>`).join('')}</tbody>
      </table>`;
    }

    $(el, '#b7low').onclick = () => { stopPlay(); alpha = 0.30; draw(); };
    $(el, '#b7mid').onclick = () => { stopPlay(); alpha = 0.80; draw(); };
    $(el, '#b7hi').onclick = () => { stopPlay(); alpha = 0.99; draw(); };
    $(el, '#ra7').addEventListener('input', (e) => { stopPlay(); alpha = Number(e.target.value); draw(); });
    $(el, '#rk7').addEventListener('input', (e) => { stopPlay(); k = +e.target.value; draw(); });
    $(el, '#b7play').onclick = () => {
      if (timer) { stopPlay(); return; }
      k = 1; draw();
      $(el, '#b7play').textContent = '⏸ Duraklat';
      const delay = reducedMotion() ? 350 : 650;
      const tick = () => {
        if (!el.isConnected || k >= 8) { stopPlay(); return; }
        k++; draw();
        if (el.isConnected && k < 8) timer = setTimeout(tick, delay);
        else stopPlay();
      };
      timer = setTimeout(tick, 260);
    };

    mountMcq($(el, '#m7'), sc.s7q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 8 · Sıra sende: tek kısıtlı küçük LP (max ve min işareti) */
  function s8(el, sc) {
    const T = sc.turn;
    const st = T.step1;
    const prog = { sign: false, tbl: false, qs: 0 };

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · Yeni problem' : 'Sıra sende · Rastgele sayılar')}<h2>Bir affine scaling iterasyonunu kendin çöz${T.notInNotes ? ' <span class="w-note">(notlarda yok)</span>' : ''}</h2>
    <div class="w-quote"><b>${T.sense}</b> z = ${T.objTxt}<br>
    <b>s.t.</b> ${T.conTxt}, &nbsp; x<sub>1</sub>, x<sub>2</sub>, s<sub>1</sub> ≥ 0, &nbsp; başlangıç <b>x<sup>(0)</sup> = ${vec3(T.x0, 2)}<sup>T</sup></b>, &nbsp; <b>α = 0.8</b>.</div>
    <p class="w-note">Tüm ara değerler ve sonuçlar tam (en fazla 2 ondalıklı) çıkar. Önce max/min işaretini seç, sonra tabloyu ve yeni noktayı hesapla.</p>
    <div class="w-box">
      <div class="ip-svgbox"><svg class="w-chart" id="c8" role="img" aria-label="Sıra sende LP feasible üçgeni ve başlangıç noktası"></svg></div>
    </div>
    <div id="m8sign"></div>
    <p class="w-note" id="w8b">Hesap tablosu ve sayı soruları, yön işareti doğru seçilince açılır.</p>
    <div id="p8b" hidden>
      <div class="w-box">
        <div id="t8"></div>
      </div>
      ${qslots(5)}
    </div>
    <div id="done8"></div>`;

    const svg = $(el, '#c8');

    function draw() {
      const solved = prog.sign && prog.tbl && prog.qs === 5;
      const bnd = triBounds(T);
      const pl = plane(svg, { x: bnd.x, y: bnd.y, xt: bnd.xt, yt: bnd.yt, xl: 'x₁', yl: 'x₂', W: 440, narrow: 330 });
      let g = drawTriangleBase(pl, T, 'ip-h8', true);
      g += `<circle cx="${pl.X(T.x0[0]).toFixed(1)}" cy="${pl.Y(T.x0[1]).toFixed(1)}" r="5" fill="var(--c-acc)" stroke="var(--card)" stroke-width="1.5"/>`;
      const labels = [
        { x: pl.X(T.x0[0]), y: pl.Y(T.x0[1]), text: 'x⁰', w: 24, pref: [-14, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-acc)' },
      ];
      if (solved) {
        g += arrowSvg(pl.X(T.x0[0]), pl.Y(T.x0[1]), pl.X(st.xNew[0]), pl.Y(st.xNew[1]), 'var(--c-conf)', 2.8);
        g += `<circle cx="${pl.X(st.xNew[0]).toFixed(1)}" cy="${pl.Y(st.xNew[1]).toFixed(1)}" r="5" fill="var(--c-conf)" stroke="var(--card)" stroke-width="1.5"/>`;
        g += `<circle cx="${pl.X(T.opt.x[0]).toFixed(1)}" cy="${pl.Y(T.opt.x[1]).toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.5"/>`;
        labels.push({ x: pl.X(st.xNew[0]), y: pl.Y(st.xNew[1]), text: 'x¹', w: 24, pref: [14, -14], style: 'font-size:11.5px;font-weight:700;fill:var(--c-conf)' });
        labels.push({ x: pl.X(T.opt.x[0]), y: pl.Y(T.opt.x[1]), text: 'x*', w: 24, pref: [14, 16], style: 'font-size:11.5px;font-weight:700;fill:var(--good)' });
      }
      g += placeLabels(labels, 42, pl.W - 20, 22, pl.H - 38);
      svg.innerHTML = g;
    }

    const upd = () => {
      $(el, '#p8b').hidden = !prog.sign;
      $(el, '#w8b').hidden = prog.sign;
      draw();
      if (prog.sign && prog.tbl && prog.qs === 5) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>İterasyon tamam!</b> x<sup>(0)</sup> = ${vec3(T.x0, 2)} → <b>x<sup>(1)</sup> = ${vec3(st.xNew, 2)}</b> (Ax<sup>(1)</sup> = ${dec(T.b, 2)} ✓). Amaç değeri z: <b>${dec(st.z0, 2)} → ${dec(st.z1, 2)}</b> (gerçek optimum x* = ${vec3(T.opt.x, 2)}, z* = ${dec(T.opt.z, 2)}).</div>`;
      }
    };

    mountMcq($(el, '#m8sign'), sc.s8SignQ, null, () => { prog.sign = true; upd(); });
    mountTable($(el, '#t8'), step8TableSpec(T), () => { prog.tbl = true; upd(); });
    chain(el, step8Specs(T), () => { prog.qs = 5; upd(); });
    onResize(el, draw);
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 6 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Standart form ve interior kontrolü:</b> Kısıtları <b>Ax = b, x ≥ 0</b> yaz; başlangıç x<sup>(0)</sup> eşitliği sağlamalı ve tüm bileşenleri kesinlikle pozitif (&gt; 0) olmalı.</li>
      <li><b>Ölçekle (centering):</b> D = diag(x<sup>(0)</sup>) kur; <b>Ã = A·D</b>, <b>c̃ = D·c</b>. Mevcut nokta ölçekli uzayda <b>(1, 1, …, 1)</b> olur.</li>
      <li><b>Projeksiyonu al:</b> P = I − Ã<sup>T</sup>(ÃÃ<sup>T</sup>)<sup>−1</sup>Ã ile <b>Pc̃ = c̃ − Ã<sup>T</sup>(ÃÃ<sup>T</sup>)<sup>−1</sup>Ãc̃</b> (tek kısıtta ÃÃ<sup>T</sup> ve Ãc̃ skaler!). <b>max'ta c<sub>p</sub> = +Pc̃, min'de c<sub>p</sub> = −Pc̃</b>.</li>
      <li><b>v değerini bul:</b> c<sub>p</sub>'nin yalnızca <b>negatif</b> bileşenlerine bak; mutlak değeri en büyük olanın mutlak değerini <b>v</b> al (her zaman pozitif).</li>
      <li><b>Ölçekli noktayı güncelle:</b> <b>x̃<sub>new</sub> = (1, 1, …, 1)<sup>T</sup> + (α / v)·c<sub>p</sub></b> (notlarda α = 0.8). En negatif bileşen tam 1 − α = 0.2 olur.</li>
      <li><b>Orijinal koordinata dön ve kontrol et:</b> <b>x<sub>new</sub> = D·x̃<sub>new</sub></b>. Ax<sub>new</sub> = b ve x<sub>new</sub> &gt; 0 doğrula; amaç değeri artık pek değişmiyorsa dur.</li>
    </ol></div>
    <div id="quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/t/5.0/kavram">✅ 5.0 kavram testi</a>
      <a class="btn ghost" href="#/t/5.0">📖 5.0 konu özeti</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 80–82 (Rardin 6.1).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    host.classList.add('ip-font');
    injectStyle('ip-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '5.0',
    title: 'Adım adım: Interior Point Methods (Affine Scaling)',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      affineStepExact, plainStep, affineRun, projectVec, unscaledStep, solveCorners,
      notesExample, turnSeed0, genCleanLP,
      step1Mcq, step2Mcq, step3TableSpec, step4Mcq, step5TableSpec,
      step6ScalarSpecs, step6CpTableSpec, step6VSpec, step6UpdateTableSpec,
      step7Mcq, step8SignMcq, step8TableSpec, step8Specs, genQuiz,
    },
  });
})();
