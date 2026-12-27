/* Adım adım interaktif anlatım — 4.4 Convexity, Concavity & Extreme Points (ders notu s. 61–68).
   OR.registerWalk({ topic: '4.4', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örnekleri (Ex 4.7–4.15) ve adım 9 için temiz bir 2×2 problem;
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Hessian sınıflandırıcısı yeniden yazılmaz: OR.drills.convexity.classify ve .pminors çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-convexity.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, near, clamp, trap, mcq, placePair, clipHalf, contour,
    $, kick, frac, injectStyle, mountQ, mountMcq, chain, qslots, mountQuiz, mountTable,
    hatchDef, fitW, onResize, plane, drag, mountWalk,
  } = K;

  // ------------------------------------------------------------------ matris & sınıflandırma (drill çözücüsünü kullanır)
  const toFMat = (M) => M.map((r) => r.map((v) => OR.F(v)));
  const getPMinors = (M) => OR.drills.convexity.pminors(toFMat(M));
  const classifyH = (M) => OR.drills.convexity.classify(toFMat(M));

  function pminorsNum(M) {
    const n = M.length;
    return getPMinors(M).map((lvl) => lvl.map((m) => {
      const del = [];
      for (let i = 0; i < n; i++) if (!m.idx.includes(i)) del.push(i + 1);
      return { idx: m.idx, del, val: m.val.toNumber(), leading: m.leading };
    }));
  }

  const CLS_LABEL = {
    sconvex: 'Strictly convex',
    convex: 'Convex (strict değil)',
    sconcave: 'Strictly concave',
    concave: 'Concave (strict değil)',
    neither: 'Ne convex ne concave',
    zero: 'Hem convex hem concave (H = 0)',
  };
  const CLS_KEYS = ['sconvex', 'convex', 'sconcave', 'concave', 'neither'];

  // Simetrik H matrisi, doğrusal katsayılar ve sabitten kuadratik f HTML metni üretir
  function fmtQuad(H, lin, c0) {
    const n = H.length;
    const L = lin || Array(n).fill(0);
    const terms = [];
    const push = (coef, body) => {
      if (Math.abs(coef) < 1e-12) return;
      const neg = coef < 0;
      const mag = Math.abs(coef);
      const cStr = body && Math.abs(mag - 1) < 1e-12 ? '' : dec(mag, 4);
      const t = cStr + body;
      if (!terms.length) terms.push((neg ? '−' : '') + t);
      else terms.push((neg ? ' − ' : ' + ') + t);
    };
    for (let i = 0; i < n; i++) push(H[i][i] / 2, `x<sub>${i + 1}</sub><sup>2</sup>`);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) push(H[i][j], `x<sub>${i + 1}</sub>x<sub>${j + 1}</sub>`);
    for (let i = 0; i < n; i++) push(L[i], `x<sub>${i + 1}</sub>`);
    if (c0) push(c0, '');
    return terms.length ? terms.join('') : '0';
  }

  function matHtml(M, rowLabels, colLabels) {
    const n = M.length;
    const rl = rowLabels || Array.from({ length: n }, (_, i) => `x<sub>${i + 1}</sub>`);
    const cl = colLabels || rl;
    return `<div class="w-tblwrap"><table class="w-tbl cx-mtx">
      <thead><tr><th>H</th>${cl.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${M.map((r, i) => `<tr><th>${rl[i]}</th>${r.map((v) => `<td class="num">${dec(v, 4)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  // ------------------------------------------------------------------ Adım 1: Convex set (Örnek 4.7) saf geometri
  function pointInPoly(pt, poly) {
    let inside = false;
    const [x, y] = pt;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      // Kenar üzerinde ise içeride say
      const dx = xj - xi, dy = yj - yi, len2 = dx * dx + dy * dy;
      if (len2 > 1e-12) {
        const t = clamp(((x - xi) * dx + (y - yi) * dy) / len2, 0, 1);
        const px = xi + t * dx, py = yi + t * dy;
        if ((x - px) * (x - px) + (y - py) * (y - py) <= 1e-4) return true;
      }
      const cross = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (cross) inside = !inside;
    }
    return inside;
  }

  const POLY_A = [[1.6, 1.3], [8.4, 1.3], [9.1, 4.9], [7.4, 6.4], [6.2, 4.0], [4.8, 3.3], [2.6, 6.3], [1.1, 4.5]];
  const POLY_B = [[2.2, 1.6], [7.8, 1.6], [7.8, 6.0], [2.2, 6.0]];
  const POLY_C = [[2.4, 3.8], [3.9, 1.3], [6.6, 1.3], [8.1, 3.8], [6.6, 6.3], [3.9, 6.3]];
  const POLY_B2 = [[1.4, 1.4], [5.6, 1.4], [5.6, 5.0], [1.4, 5.0]];
  const POLY_C2 = [[4.0, 4.2], [5.3, 2.0], [7.8, 2.0], [9.1, 4.2], [7.8, 6.4], [5.3, 6.4]];
  const POLY_BNC = clipHalf(clipHalf(clipHalf(clipHalf(POLY_C2, 1, 0, 5.6), -1, 0, -1.4), 0, 1, 5.0), 0, -1, -1.4);
  const GRID_D = [];
  [2.6, 5.0, 7.4].forEach((gx) => [1.7, 3.1, 4.5, 5.9].forEach((gy) => GRID_D.push([gx, gy])));

  function inSet(id, p) {
    if (id === 'A') return pointInPoly(p, POLY_A);
    if (id === 'B') return pointInPoly(p, POLY_B);
    if (id === 'C') return pointInPoly(p, POLY_C);
    if (id === 'D') return GRID_D.some((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 <= 0.14 * 0.14);
    if (id === 'BuC') return pointInPoly(p, POLY_B2) || pointInPoly(p, POLY_C2);
    if (id === 'BnC') return pointInPoly(p, POLY_B2) && pointInPoly(p, POLY_C2);
    if (id === 'BxC') return pointInPoly(p, POLY_B2) !== pointInPoly(p, POLY_C2);
    return false;
  }

  // Kaydırıcıyla gezilebilen, küme içindeki düzgün rota (fare ile serbest 2B sürükleme de çalışır)
  function samplePath(pts, t) {
    const u = clamp(t, 0, 1) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(u));
    const f = u - i;
    return [pts[i][0] + f * (pts[i + 1][0] - pts[i][0]), pts[i][1] + f * (pts[i + 1][1] - pts[i][1])];
  }

  const EX47_SETS = [
    {
      id: 'A', label: 'A', convex: false,
      initP: [2.5, 5.2], initQ: [7.5, 5.3],
      pathP: [[2.5, 5.2], [2.4, 2.2], [5.0, 2.1], [7.6, 2.2]],
      pathQ: [[7.5, 5.3], [7.8, 2.5], [5.0, 2.6], [2.8, 4.8]],
      why: 'Üstteki girinti yüzünden iki uç nokta arasındaki doğru parçası kümenin dışına çıkar ⇒ convex değil.',
    },
    {
      id: 'B', label: 'B', convex: true,
      initP: [3.0, 2.5], initQ: [7.0, 5.2],
      pathP: [[2.8, 2.2], [2.8, 5.4], [5.0, 3.8], [7.2, 2.2]],
      pathQ: [[7.2, 5.4], [7.2, 2.2], [5.0, 5.2], [2.8, 5.4]],
      why: 'Dikdörtgenin herhangi iki noktasını birleştiren doğru parçası tamamen içeride kalır ⇒ convex (köşeler 4 extreme point).',
    },
    {
      id: 'C', label: 'C', convex: true,
      initP: [3.4, 3.8], initQ: [7.0, 4.6],
      pathP: [[3.2, 3.8], [4.3, 5.6], [6.2, 5.6], [4.3, 2.0]],
      pathQ: [[7.3, 3.8], [6.2, 2.0], [4.3, 2.0], [6.2, 5.6]],
      why: 'Altıgenin tüm doğru parçaları içeridedir ⇒ convex (6 köşe extreme point).',
    },
    {
      id: 'D', label: 'D (noktalar)', convex: false,
      initP: [2.6, 3.1], initQ: [7.4, 4.5],
      pathP: GRID_D,
      pathQ: GRID_D.slice().reverse(),
      why: 'Ayrık nokta kümesinde iki nokta arasındaki doğru parçası boşluktan geçer ⇒ convex değil.',
    },
    {
      id: 'BuC', label: 'B ∪ C', convex: false,
      initP: [2.2, 4.5], initQ: [6.5, 5.8],
      pathP: [[2.2, 4.5], [2.2, 2.0], [4.6, 3.4], [7.6, 2.8]],
      pathQ: [[6.5, 5.8], [8.0, 4.2], [6.8, 2.6], [2.4, 4.4]],
      why: 'İki convex kümenin birleşimi convex olmak zorunda değildir: üst/alt köşeler arasındaki parça dışarı taşar.',
    },
    {
      id: 'BnC', label: 'B ∩ C', convex: true,
      initP: [4.5, 4.2], initQ: [5.3, 2.6],
      pathP: [[4.3, 4.1], [4.7, 4.7], [5.3, 4.7], [5.3, 2.4]],
      pathQ: [[5.3, 2.5], [5.3, 4.6], [4.4, 3.9], [4.9, 2.9]],
      why: 'Convex kümelerin kesişimi her zaman convex\'tir (LP kısıtlarının kesişimi bu yüzden convex).',
    },
    {
      id: 'BxC', label: 'B ⊕ C', convex: false,
      initP: [2.4, 3.4], initQ: [7.4, 4.0],
      pathP: [[2.4, 3.4], [2.4, 2.0], [2.8, 4.4], [7.4, 5.2]],
      pathQ: [[7.4, 4.0], [7.6, 2.6], [6.8, 5.6], [2.6, 2.2]],
      why: 'Simetrik fark ortadaki kesişimi çıkardığı için boşluk oluşur; iki parça arasındaki doğru parçası boşluktan geçer ⇒ convex değil.',
    },
  ];

  function checkSegmentInSet(setId, p, q) {
    const pIn = inSet(setId, p);
    const qIn = inSet(setId, q);
    const steps = 80;
    let outPt = null;
    for (let k = 1; k < steps; k++) {
      const lam = k / steps;
      const m = [lam * p[0] + (1 - lam) * q[0], lam * p[1] + (1 - lam) * q[1]];
      if (!inSet(setId, m)) {
        outPt = m;
        break;
      }
    }
    return { pIn, qIn, allIn: pIn && qIn && !outPt, outPt };
  }

  // ------------------------------------------------------------------ Adım 2: Kiriş kuralı (saf)
  const CHORD_FNS = [
    { id: 'cvx', name: 'x²', label: 'Convex: f(x) = x²', cls: 'sconvex', f: (x) => x * x, yRange: [-0.8, 5.6], note: 'Kiriş her zaman eğrinin üstündedir: f(x<sub>λ</sub>) &lt; kiriş.' },
    { id: 'ccv', name: '−x² + 4', label: 'Concave: f(x) = −x² + 4', cls: 'sconcave', f: (x) => -x * x + 4, yRange: [-1.5, 4.8], note: 'Kiriş her zaman eğrinin altındadır: f(x<sub>λ</sub>) &gt; kiriş.' },
    { id: 'lin', name: '0.5x + 2', label: 'Doğrusal: 0.5x + 2 (notlarda yok)', cls: 'both', f: (x) => 0.5 * x + 2, yRange: [0, 4.2], note: 'Kiriş eğriyle çakışır: hem ≤ hem ≥ sağlanır (hem convex hem concave, strict değil).' },
    { id: 'cub', name: '0.5x³ − 1.5x + 2', label: 'İkisi de değil: 0.5x³ − 1.5x + 2', cls: 'neither', f: (x) => 0.5 * x * x * x - 1.5 * x + 2, yRange: [-1.2, 5.2], note: 'Seçilen noktaya göre kiriş bazen eğrinin üstünde bazen altında kalır ⇒ ne convex ne concave.' },
  ];

  function chordEval(fnId, x1, x2, lam) {
    const fn = CHORD_FNS.find((u) => u.id === fnId) || CHORD_FNS[0];
    const xm = lam * x1 + (1 - lam) * x2;
    const f1 = fn.f(x1), f2v = fn.f(x2);
    const fxm = fn.f(xm);
    const chord = lam * f1 + (1 - lam) * f2v;
    const diff = chord - fxm; // > 0: kiriş üstte (convex), < 0: kiriş altta (concave)
    return { fn, x1, x2, lam, xm, f1, f2: f2v, fxm, chord, diff };
  }

  // ------------------------------------------------------------------ Adım 3: Tek değişkenli f'' kartları (saf)
  const ONE_VAR_CARDS = [
    {
      id: 'x2', title: 'f(x) = x² (R, Örnek 4.8)', ans: 'cvx',
      f: (x) => x * x, x0: -2, x1: 2,
      ok: 'f′′(x) = 2 > 0 her yerde ⇒ strictly convex.',
      why: {
        ccv: 'f′′(x) = 2 pozitiftir; concave için f′′ ≤ 0 gerekir.',
        both: 'Hem convex hem concave olmak için f′′(x) = 0 (doğrusal) olmalı.',
        nei: 'f′′(x) = 2 hiç işaret değiştirmez; her x için pozitiftir.',
      },
    },
    {
      id: 'nln', title: 'f(x) = −ln(x) (x > 0, Örnek 4.8)', ans: 'cvx',
      f: (x) => -Math.log(x), x0: 0.25, x1: 3.5,
      ok: 'f′(x) = −1/x, f′′(x) = 1/x² > 0 (x > 0) ⇒ strictly convex.',
      why: {
        ccv: 'Önündeki eksiye aldanma: (−ln x)′ = −1/x, ikinci türev +1/x² > 0 olur.',
        both: 'f′′(x) = 1/x² sıfır değil, kesin pozitiftir.',
        nei: 'x > 0 kümesinde 1/x² hep pozitiftir, işaret değiştirmez.',
      },
    },
    {
      id: 'nx2', title: 'f(x) = −x² + 2x (R)', ans: 'ccv',
      f: (x) => -x * x + 2 * x, x0: -1.5, x1: 3.5,
      ok: 'f′′(x) = −2 < 0 her yerde ⇒ strictly concave.',
      why: {
        cvx: 'f′′(x) = −2 negatiftir; convex için f′′ ≥ 0 gerekir.',
        both: 'f′′(x) = −2 sıfır değildir.',
        nei: 'f′′(x) = −2 sabittir, işaret değiştirmez.',
      },
    },
    {
      id: 'lin', title: 'f(x) = 2x − 1 (R, notlarda yok)', ans: 'both',
      f: (x) => 2 * x - 1, x0: -2, x1: 2,
      ok: 'f′′(x) = 0 her yerde ⇒ hem convex hem concave (strict değil).',
      why: {
        cvx: 'f′′(x) = 0 yalnız ≥ 0 koşulunu değil, diğer eşitsizlik yönünü de sağlar.',
        ccv: 'f′′(x) = 0 yalnız ≤ 0 koşulunu değil, diğer eşitsizlik yönünü de sağlar.',
        nei: 'f′′(x) = 0 hem ≥ 0 hem ≤ 0 koşulunu sağlar.',
      },
    },
    {
      id: 'x3R', title: 'f(x) = x³ (S = R)', ans: 'nei',
      f: (x) => x * x * x, x0: -1.8, x1: 1.8,
      ok: 'f′′(x) = 6x: x < 0 için negatif, x > 0 için pozitif ⇒ R üzerinde ne convex ne concave.',
      why: {
        cvx: 'x < 0 iken f′′(x) = 6x < 0 olur; tüm R üzerinde convex değildir.',
        ccv: 'x > 0 iken f′′(x) = 6x > 0 olur; tüm R üzerinde concave değildir.',
        both: 'f′′(x) = 6x sıfır değildir ve işaret değiştirir.',
      },
    },
    {
      id: 'x3P', title: 'f(x) = x³ (S = [0, ∞))', ans: 'cvx',
      f: (x) => x * x * x, x0: 0, x1: 2,
      ok: 'S = [0, ∞) üzerinde f′′(x) = 6x ≥ 0 ⇒ convex (x = 0 noktasında f′′ = 0, tanım kümesi sonucu değiştirir!).',
      why: {
        ccv: 'x ≥ 0 için f′′(x) = 6x ≥ 0 olur, negatif olmaz.',
        both: 'x > 0 iken f′′(x) > 0 olduğundan concave değildir.',
        nei: 'S artık tüm R değil, yalnızca x ≥ 0; burada 6x hiç negatif olmaz.',
      },
    },
  ];

  // ------------------------------------------------------------------ Adım 5: Örnek 4.10 matrisleri & sorular (saf)
  const EX410_A = [[-2, -1], [-1, -4]];
  const EX410_B = [[-2, 1, 3], [5, -4, 2], [6, 3, 7]];

  function subDet(M, keep) {
    const k = keep.length;
    if (k === 0) return null;
    if (k === 1) return M[keep[0]][keep[0]];
    if (k === 2) return M[keep[0]][keep[0]] * M[keep[1]][keep[1]] - M[keep[0]][keep[1]] * M[keep[1]][keep[0]];
    const a = M[keep[0]][keep[0]], b = M[keep[0]][keep[1]], c = M[keep[0]][keep[2]];
    const d = M[keep[1]][keep[0]], e = M[keep[1]][keep[1]], f = M[keep[1]][keep[2]];
    const g = M[keep[2]][keep[0]], h = M[keep[2]][keep[1]], i = M[keep[2]][keep[2]];
    return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  }

  function pmStepSpecs() {
    return [
      {
        label: '① Örnek 4.10 (2×2): det[[−2, −1], [−1, −4]] = 2. principal minor =',
        aria: 'Örnek 4.10 2x2 ikinci principal minor',
        ans: 7, tol: 1e-6, show: '7',
        sol: '(−2)(−4) − (−1)(−1) = 8 − 1 = 7',
        ok: '2. principal minor = 7. (1. PM\'ler −2 ve −4; işaretler −, + ⇒ negative definite.)',
        hint: '2×2 determinant ad − bc biçimindedir; eksi işaretlere dikkat et.',
        traps: [
          trap(7, 9, 1e-4, 'Çarpımı topladın (8 + 1). Determinantta köşegen çarpımından diğer köşegen çarpımı çıkarılır: ad − bc.'),
          trap(7, -7, 1e-4, 'İşaret hatası: (−2)(−4) = +8 ve (−1)(−1) = +1.'),
          trap(7, -9, 1e-4, 'İşaret hatası: (−2)(−4) pozitif +8 verir.'),
        ].filter(Boolean),
      },
      {
        label: '② Örnek 4.10 (3×3 B): 2. satır ve 2. sütun silinince kalan 2. principal minor =',
        aria: 'Örnek 4.10 B ikinci satır sütun silinince minor',
        ans: -32, tol: 1e-6, show: '−32',
        sol: 'det[[−2, 3], [6, 7]] = (−2)(7) − (3)(6) = −14 − 18 = −32',
        ok: '2. satır/sütun silinince kalan 2. PM = −32 (leading değil).',
        hint: '2. satır ve 2. sütunu kapat; kalan [[−2, 3], [6, 7]] matrisinin determinantını al.',
        traps: [
          trap(-32, 4, 1e-4, 'İkinci terimi çıkardığın yerde işaret hatası yaptın: −14 − 18 hesapla.'),
          trap(-32, 32, 1e-4, 'İşaret ters: (−2)(7) negatiftir.'),
          trap(-32, -34, 1e-4, 'Bu 1. satır ve 1. sütun silinince çıkan minor. Şimdi 2. satır ve 2. sütunu sil.'),
        ].filter(Boolean),
      },
      {
        label: '③ Örnek 4.10 (3×3 B): 1. satır ve 1. sütun silinince kalan 2. principal minor =',
        aria: 'Örnek 4.10 B birinci satır sütun silinince minor',
        ans: -34, tol: 1e-6, show: '−34',
        sol: 'det[[−4, 2], [3, 7]] = (−4)(7) − (2)(3) = −28 − 6 = −34',
        ok: '1. satır/sütun silinince kalan 2. PM = −34 (leading değil).',
        hint: '1. satır ve 1. sütunu kapat; kalan [[−4, 2], [3, 7]] matrisinin determinantını al.',
        traps: [
          trap(-34, -22, 1e-4, '2·3 çarpımını ekledin; ad − bc kuralında çıkarman gerekir.'),
          trap(-34, 34, 1e-4, 'İşaret ters: (−4)(7) negatiftir.'),
          trap(-34, 3, 1e-4, 'Bu 3. satır ve 3. sütun silinince çıkan (leading) minor.'),
        ].filter(Boolean),
      },
    ];
  }

  // ------------------------------------------------------------------ Adım 7: Ders notu örnekleri (Ex 4.12, 4.13, 4.14)
  const NOTES_EX = {
    ex411: { id: '4.11', H: [[2, 2], [2, 2]], lin: [0, 0], c0: 0 },
    ex412: { id: '4.12', H: [[2, -1, -1], [-1, 2, -1], [-1, -1, 4]], lin: [0, 0, 0], c0: 0 },
    ex413: { id: '4.13', H: [[-2, 0.5, 0], [0.5, -2, 0], [0, 0, -4]], lin: [0, 0, 0], c0: 0 },
    ex414: { id: '4.14', H: [[2, -3], [-3, 4]], lin: [0, 0], c0: 0 },
    ex415: { id: '4.15', H: [[2, 0], [0, -2]], lin: [-2, 0], c0: 0, pt: [1, 0] },
  };

  function notesExSpecs() {
    return {
      ex412: [
        {
          label: '① 1. satır ve 1. sütun silinince kalan 2. principal minor =',
          aria: 'Örnek 4.12 birinci satır sütun silinince 2. PM',
          ans: 7, tol: 1e-6, show: '7',
          sol: 'det[[2, −1], [−1, 4]] = 2(4) − (−1)(−1) = 8 − 1 = 7',
          ok: '7 (2. satır/sütun silinince de 7; 3. silinince det[[2, −1], [−1, 2]] = 3).',
          hint: '1. satır ve 1. sütun gidince [[2, −1], [−1, 4]] kalır; ad − bc hesapla.',
          traps: [
            trap(7, 9, 1e-4, '(−1)(−1) = +1 eder ve determinantta çıkarılır (8 − 1).'),
            trap(7, 3, 1e-4, 'Bu 3. satır ve 3. sütun silinince çıkan minor; burada 1. satır/sütunu sil.'),
          ].filter(Boolean),
        },
        {
          label: '② 3. principal minor (det H) =',
          aria: 'Örnek 4.12 determinant H',
          ans: 6, tol: 1e-6, show: '6',
          sol: '2(8 − 1) − (−1)(−4 − 1) + (−1)(1 − (−2)) = 14 − 5 − 3 = 6',
          ok: 'det H = 6 > 0.',
          hint: '1. satıra göre kofaktör açılımı: 2·M₁₁ − (−1)·M₁₂ + (−1)·M₁₃.',
          traps: [
            trap(6, 14, 1e-4, 'Yalnız ilk kofaktör terimini (2·7) hesapladın; ikinci ve üçüncü terimleri de ekle.'),
            trap(6, 16, 1e-4, 'Ortadaki kofaktörün işaretine dikkat: −(−1)·(−5) = −5 olur, +5 değil.'),
            trap(6, 12, 1e-4, 'Üçüncü kofaktörde (−1)(−1) − 2(−1) = 1 + 2 = 3; (−1) ile çarpınca −3 gelir.'),
          ].filter(Boolean),
        },
      ],
      ex413: [
        {
          label: '① 2. leading principal minor D<sub>2</sub> =',
          aria: 'Örnek 4.13 ikinci leading principal minor',
          ans: 3.75, tol: 1e-4, show: '3.75',
          sol: 'det[[−2, 0.5], [0.5, −2]] = (−2)(−2) − (0.5)(0.5) = 4 − 0.25 = 3.75',
          ok: 'D₂ = 3.75 > 0.',
          hint: 'Sol üst 2×2 bloğun determinantını al: (−2)(−2) − (0.5)(0.5).',
          traps: [
            trap(3.75, 4.25, 0.01, '0.25 terimini ekledin; determinantta çıkarılır.'),
            trap(3.75, -3.75, 0.01, '(−2)(−2) pozitif +4 verir; işaretini kontrol et.'),
            trap(3.75, 3.5, 0.01, '0.5 × 0.5 = 0.25 olur, 0.5 değil.'),
          ].filter(Boolean),
        },
        {
          label: '② 3. leading principal minor D<sub>3</sub> = det H =',
          aria: 'Örnek 4.13 üçüncü leading principal minor',
          ans: -15, tol: 1e-4, show: '−15',
          sol: 'Blok köşegen yapı: D₃ = (−4) · D₂ = −15',
          ok: 'D₃ = −15 < 0.',
          hint: '3. satırda yalnız köşegen elemanı −4 sıfırdan farklı; D₃ = (−4) · D₂.',
          traps: [
            trap(-15, 15, 0.05, '3. köşegen elemanı −4 negatif olduğu için D₃ negatif çıkar.'),
            trap(-15, -17, 0.05, 'Önce D₂ değerini doğru bul (4 − 0.25), sonra −4 ile çarp.'),
          ].filter(Boolean),
        },
      ],
      ex414: [
        {
          label: '① 2. principal minor det H =',
          aria: 'Örnek 4.14 determinant H',
          ans: -1, tol: 1e-6, show: '−1',
          sol: '2(4) − (−3)(−3) = 8 − 9 = −1',
          ok: 'det H = −1 < 0.',
          hint: 'ad − bc kuralıyla 2·4 − (−3)(−3) hesapla.',
          traps: [
            trap(-1, 17, 1e-4, '(−3)(−3) = +9 eder ve 8 değerinden çıkarılır (8 − 9).'),
            trap(-1, 1, 1e-4, 'Çıkarma sırası ters: 8 − 9 negatiftir.'),
          ].filter(Boolean),
        },
      ],
    };
  }

  function notesExMcqs() {
    const opts = CLS_KEYS.map((k) => CLS_LABEL[k]);
    return {
      ex412: mcq(null,
        'Bulduğun principal minor değerlerine göre <b>Örnek 4.12</b> fonksiyonu R<sup>3</sup> üzerinde nedir?',
        opts, 0,
        '1. PM\'ler 2, 2, 4; 2. PM\'ler 7, 7, 3; 3. PM 6 — tümü kesin pozitif (&gt; 0) ⇒ H positive definite ⇒ <b>strictly convex</b>.',
        {
          1: 'Hiçbir principal minor 0 değil; tüm minor\'ların kesin işaretli olduğu duruma dikkat et.',
          2: '1. mertebe minor\'lar pozitif (2, 2, 4 &gt; 0); concave olması için ≤ 0 gerekirdi.',
          3: '1. mertebe minor\'lar pozitif; concave olamaz.',
          4: 'Minor işaretleri arasında çelişki yok; tüm minor\'ların ortak işaretini kontrol et.',
        }, { optw: 195 }),
      ex413: mcq(null,
        'D<sub>1</sub> = −2, D<sub>2</sub> ve D<sub>3</sub> işaretlerine göre <b>Örnek 4.13</b> fonksiyonu R<sup>3</sup> üzerinde nedir?',
        opts, 2,
        'Leading PM\'ler kesin sırayla işaret değiştiriyor (−2 &lt; 0, 3.75 &gt; 0, −15 &lt; 0) ⇒ H negative definite ⇒ <b>strictly concave</b>. Definite durumda leading PM\'ler yeterlidir.',
        {
          0: 'Negatif principal minor var; convex için tüm minor\'lar ≥ 0 gerekir.',
          1: 'Negatif minor var; convex olamaz.',
          3: 'Leading minor\'ların hiçbiri 0 değil, kesin sırayla değişiyor; strict olmayan sınıf yalnız 0 minor varsa geçerlidir.',
          4: 'İşaretler (−, +, −) düzenli (−1)ᵏ desenine uyuyor; indefinite değil.',
        }, { optw: 195 }),
      ex414: mcq(null,
        '1. ve 2. principal minor işaretlerine göre <b>Örnek 4.14</b> fonksiyonu R<sup>2</sup> üzerinde nedir?',
        opts, 4,
        '1. PM\'ler pozitif (2, 4 &gt; 0) ⇒ concave olamaz; 2. PM = −1 &lt; 0 ⇒ convex olamaz ⇒ <b>ne convex ne concave</b>.',
        {
          0: '2. principal minor negatif; convex için tüm minor\'lar ≥ 0 gerekir.',
          1: '2. principal minor negatif; convex olamaz.',
          2: '1. principal minor\'lar (2 ve 4) pozitif; concave için ≤ 0 gerekir.',
          3: '1. principal minor\'lar pozitif; concave olamaz.',
        }, { optw: 195 }),
    };
  }

  // ------------------------------------------------------------------ Senaryo üreteci (Adım 4, 9, 10 — saf)
  function genQuad(r, n, targetPref) {
    const targets = targetPref ? [targetPref] : CLS_KEYS;
    for (let t = 0; t < 4000; t++) {
      const target = r.pick(targets);
      let H = Array.from({ length: n }, () => Array(n).fill(0));
      if (target === 'convex' || target === 'concave') {
        const rank = n === 2 ? 1 : r.pick([1, 2]);
        for (let q = 0; q < rank; q++) {
          const v = Array.from({ length: n }, () => r.int(-2, 2));
          if (v.every((x) => x === 0)) continue;
          const k = r.pick([1, 1, 2]);
          for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) H[i][j] += 2 * k * v[i] * v[j];
        }
        if (target === 'concave') H = H.map((row) => row.map((v) => -v));
      } else {
        const same = target !== 'neither' || r.chance(0.6);
        const s = target === 'sconcave' ? -1 : target === 'sconvex' ? 1 : r.pick([1, -1]);
        for (let i = 0; i < n; i++) {
          H[i][i] = same ? s * 2 * r.int(1, 4) : 2 * r.int(-3, 3);
          for (let j = i + 1; j < n; j++) H[i][j] = H[j][i] = r.int(-3, 3);
        }
      }
      // En az bir sıfırdan farklı çapraz terim olsun (3x3 için en az 2)
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (H[i][j] !== 0) off++;
      if (off < (n === 3 ? 2 : 1)) continue;
      if (H.some((row) => row.some((v) => Math.abs(v) > 8))) continue;
      if (H.some((row, i) => row[i] % 2 !== 0)) continue; // kare katsayıları tam sayı olsun
      if (classifyH(H) !== target) continue;
      const lin = Array.from({ length: n }, () => (r.chance(0.65) ? r.int(-5, 5) : 0));
      if (lin.every((v) => v === 0)) lin[0] = r.pick([-4, -2, 2, 3, 4]);
      const c0 = r.chance(0.45) ? r.int(-5, 6) : 0;
      const pm = pminorsNum(H);
      return { n, H, lin, c0, cls: target, pm, txt: fmtQuad(H, lin, c0), notes: false };
    }
    throw new Error('Quadratic generation failed');
  }

  function hessNotesProb() {
    const H = [[2, 2], [2, 2]], lin = [0, 0], c0 = 0;
    return { n: 2, H, lin, c0, cls: classifyH(H), pm: pminorsNum(H), txt: fmtQuad(H, lin, c0), notes: true, ex: '4.11' };
  }

  function turnSeed0() {
    const H = [[-4, 2], [2, -6]], lin = [4, 0], c0 = -5;
    return { n: 2, H, lin, c0, cls: classifyH(H), pm: pminorsNum(H), txt: fmtQuad(H, lin, c0), notes: false, notInNotes: true };
  }

  // Adım 4 ve 9 için Hessian tablosu spec'i (saf; T.table ile test edilir)
  function hessianTable(P) {
    const n = P.n;
    const head = ['∂²f / ∂x<sub>i</sub>∂x<sub>j</sub>'].concat(Array.from({ length: n }, (_, j) => `x<sub>${j + 1}</sub>`));
    const rows = Array.from({ length: n }, (_, i) => {
      const row = [`<b>x<sub>${i + 1}</sub></b>`];
      for (let j = 0; j < n; j++) {
        const ans = P.H[i][j];
        const traps = [];
        if (i === j) {
          traps.push(trap(ans, ans / 2, 1e-4, 'Kare terimin ikinci türevi katsayının iki katıdır: (a·x²)′′ = 2a.'));
          traps.push(trap(ans, -ans, 1e-4, 'Terimin önündeki eksi/artı işaretini kontrol et.'));
        } else {
          traps.push(trap(ans, ans * 2, 1e-4, 'Çapraz terim b·xᵢxⱼ için ikinci türev b olur; 2 ile çarpma.'));
          traps.push(trap(ans, ans / 2, 1e-4, 'Çapraz terimde katsayıyı ikiye bölme; ∂²(b·xᵢxⱼ)/∂xᵢ∂xⱼ = b.'));
          traps.push(trap(ans, -ans, 1e-4, 'Çapraz terimin işaretini kontrol et.'));
        }
        row.push({
          ans, tol: 1e-6, show: dec(ans),
          aria: `H_${i + 1}${j + 1} elemanı`,
          traps: traps.filter(Boolean),
          hint: i === j
            ? `x<sub>${i + 1}</sub><sup>2</sup> teriminin katsayısını 2 ile çarp; doğrusal ve sabit terimlerin 2. türevi 0 olur.`
            : `x<sub>${Math.min(i, j) + 1}</sub>x<sub>${Math.max(i, j) + 1}</sub> çapraz teriminin katsayısını doğrudan yaz (H simetriktir).`,
        });
      }
      return row;
    });
    return { head, rows, hint: 'Kırmızı hücreleri tekrar kontrol et: köşegende 2a, köşegen dışında b.' };
  }

  // Adım 9 için principal minor sayı soruları (saf; T.specs ile test edilir)
  function turnPmSpecs(P) {
    const H = P.H, pm = P.pm;
    if (P.n === 2) {
      const d = pm[1][0].val;
      const ad = H[0][0] * H[1][1], bc = H[0][1] * H[1][0];
      return [{
        label: '2. principal minor (det H = H<sub>11</sub>H<sub>22</sub> − H<sub>12</sub>H<sub>21</sub>) =',
        aria: 'ikinci principal minor det H',
        ans: d, tol: 1e-6, show: dec(d),
        sol: `(${dec(H[0][0])})(${dec(H[1][1])}) − (${dec(H[0][1])})(${dec(H[1][0])}) = ${dec(ad)} − ${dec(bc)} = ${dec(d)}`,
        ok: `det H = ${dec(d)}.`,
        hint: 'Köşegen çarpımından köşegen dışı çarpımı çıkar: H₁₁H₂₂ − H₁₂².',
        traps: [
          trap(d, ad + bc, 1e-4, 'Çapraz çarpımı topladın; determinantta H₁₁H₂₂ − H₁₂H₂₁ olarak çıkarılır.'),
          trap(d, -d, 1e-4, 'İşaret hatası var; çarpımların işaretlerini tekrar kontrol et.'),
        ].filter(Boolean),
      }];
    }
    // n === 3: 3 adet 2. PM + det H
    const specs = [];
    [2, 1, 0].forEach((del, idx) => {
      const keep = [0, 1, 2].filter((k) => k !== del);
      const m = pm[1].find((u) => u.idx[0] === keep[0] && u.idx[1] === keep[1]);
      const a = H[keep[0]][keep[0]], b = H[keep[0]][keep[1]], c = H[keep[1]][keep[1]];
      const leadTxt = del === 2 ? ' (leading)' : '';
      specs.push({
        label: `${['①', '②', '③'][idx]} ${del + 1}. satır ve sütun silinince kalan 2. PM${leadTxt} =`,
        aria: `${del + 1}. satır ve sütun silinince 2. principal minor`,
        ans: m.val, tol: 1e-6, show: dec(m.val),
        sol: `(${dec(a)})(${dec(c)}) − (${dec(b)})² = ${dec(a * c)} − ${dec(b * b)} = ${dec(m.val)}`,
        ok: `2. PM = ${dec(m.val)}.`,
        hint: `${del + 1}. satır ve sütunu kapatıp kalan 2×2 matrisin determinantını (ad − bc) al.`,
        traps: [
          trap(m.val, a * c + b * b, 1e-4, 'Çapraz terimin karesini topladın; determinantta çıkarılır.'),
          trap(m.val, -m.val, 1e-4, 'İşaret hatası; köşegen çarpımının işaretini kontrol et.'),
        ].filter(Boolean),
      });
    });
    const d3 = pm[2][0].val;
    specs.push({
      label: '④ 3. principal minor (det H) =',
      aria: 'üçüncü principal minor det H',
      ans: d3, tol: 1e-6, show: dec(d3),
      sol: `det H = ${dec(d3)}`,
      ok: `det H = ${dec(d3)}.`,
      hint: '1. satıra göre kofaktör açılımı yap: H₁₁·M₁₁ − H₁₂·M₁₂ + H₁₃·M₁₃.',
      traps: [
        trap(d3, -d3, 1e-4, 'Toplam determinantın işareti ters; kofaktör işaretlerini (+, −, +) kontrol et.'),
      ].filter(Boolean),
    });
    return specs;
  }

  function turnClassMcq(P) {
    const opts = CLS_KEYS.map((k) => CLS_LABEL[k]);
    const ans = CLS_KEYS.indexOf(P.cls);
    const pm = P.pm;
    const pmTxt = pm.map((lvl, k) => `${k + 1}. PM: ${lvl.map((m) => dec(m.val)).join(', ')}`).join(' · ');
    const why = {};
    CLS_KEYS.forEach((k, i) => {
      if (k === P.cls) return;
      if (k === 'sconvex') why[i] = 'Strictly convex olması için tüm principal minor\'ların kesin pozitif (> 0) olması gerekir.';
      else if (k === 'convex') why[i] = P.cls === 'sconvex'
        ? 'Hiçbir principal minor 0 değil; tümü kesin pozitif olduğunda strict olup olmadığını tekrar değerlendir.'
        : 'Convex (positive semidefinite) olması için tüm principal minor\'ların ≥ 0 olması gerekir.';
      else if (k === 'sconcave') why[i] = 'Strictly concave olması için k. mertebe tüm minor\'ların sıfırdan farklı ve (−1)ᵏ işaretinde (−, +, −, …) olması gerekir.';
      else if (k === 'concave') why[i] = P.cls === 'sconcave'
        ? 'Hiçbir principal minor 0 değil; tümü sıfırdan farklı olduğunda strict olup olmadığını tekrar değerlendir.'
        : 'Concave (negative semidefinite) olması için 1. PM\'ler ≤ 0, 2. PM\'ler ≥ 0, 3. PM ≤ 0 olmalı.';
      else why[i] = 'Minor\'lar tutarlı bir işaret desenine uyuyor; indefinite (ne convex ne concave) değil.';
    });
    return {
      q: `Hessian ve principal minor işaretlerine göre <b>f</b> fonksiyonu R<sup>${P.n}</sup> üzerinde nedir?`,
      opts, ans,
      ex: `${pmTxt} ⇒ <b>${CLS_LABEL[P.cls]}</b>.`,
      why, optw: 195,
    };
  }

  // Adım 6 leading-only tuzağı MCQ'su (saf)
  function step6TrapMcq() {
    return mcq(null,
      '(Notlarda yok) H = [[0, 0], [0, −1]] matrisi için leading principal minor\'lar D<sub>1</sub> = 0 ve D<sub>2</sub> = 0\'dır. Bu fonksiyon convex midir?',
      [
        'Hayır; diğer 1. principal minor H₂₂ = −1 < 0 olduğundan convex değildir (concave\'dir)',
        'Evet; tüm leading principal minor\'lar ≥ 0 olduğu için convex\'tir',
        'Evet; determinant 0 olduğu için her zaman convex\'tir',
        'Ne convex ne concave\'dir çünkü 0 minor içerir',
      ],
      0,
      'Semidefinite testte yalnızca leading değil <b>tüm</b> principal minor\'lar gerekir. 1. PM\'ler 0 ve −1 (≤ 0), 2. PM 0 (≥ 0) ⇒ H negative semidefinite ⇒ fonksiyon concave\'dir (f = −0.5x₂²).',
      {
        1: 'Leading PM\'ler yalnız definite (strict) durumda yeterlidir; semidefinite durumda diğer köşegen elemanı H₂₂ = −1 de kontrol edilmeli.',
        2: 'Determinantın 0 olması pozitif/negatif yarı-belirliliği tek başına ayırt etmez.',
        3: 'Sıfır minor içeren bir matris yine de semidefinite (convex veya concave) olabilir.',
      });
  }

  // Adım 10: 5 soruluk tuzak testi (saf, seed'e bağlı)
  function genQuiz(r, rs, def) {
    // 1) Concave işaret deseni tuzağı
    const dim = def ? 3 : r.pick([2, 3]);
    const q1 = mcq(rs,
      `${dim}×${dim} bir Hessian matrisinin <b>strictly concave</b> (negative definite) olması için k. mertebe principal minor işaretleri nasıl olmalıdır?`,
      [
        dim === 3 ? '1. PM < 0, 2. PM > 0, 3. PM < 0 (işaretler sırayla değişir)' : '1. PM < 0, 2. PM > 0 (işaretler sırayla değişir)',
        dim === 3 ? '1. PM < 0, 2. PM < 0, 3. PM < 0 (tümü negatif)' : '1. PM < 0, 2. PM < 0 (tümü negatif)',
        dim === 3 ? '1. PM > 0, 2. PM < 0, 3. PM > 0' : '1. PM > 0, 2. PM < 0',
        'Tümü ≥ 0 ve en az biri 0',
      ],
      0,
      `Concave için k. mertebe principal minor işareti (−1)<sup>k</sup> ile aynıdır: tek mertebeler negatif, çift mertebeler pozitif (${dim === 3 ? '−, +, −' : '−, +'}).`,
      {
        1: 'Klasik tuzak: 2×2 determinant (−)(−) = + olduğundan 2. mertebe minor\'lar negatif değil pozitif olmalıdır.',
        2: 'İşaret dizisi ilk terim negatif olacak biçimde başlamalıdır: 1. mertebe < 0.',
        3: 'Tümü ≥ 0 koşulu convex (positive semidefinite) içindir, concave için değil.',
      });

    // 2) Leading-only semidefinite tuzağı (notlarda yok)
    const d2 = def ? 2 : r.pick([1, 2, 3, 4]);
    const q2 = mcq(rs,
      `(Notlarda yok) H = [[0, 0], [0, −${d2}]] için leading principal minor'lar D<sub>1</sub> = 0, D<sub>2</sub> = 0'dır. Bu matrise ait fonksiyon hakkında hangisi doğrudur?`,
      [
        `Convex değildir (H<sub>22</sub> = −${d2} < 0); 1. PM'ler ≤ 0 ve 2. PM = 0 olduğundan concave'dir`,
        'Leading minor\'lar ≥ 0 olduğu için convex\'tir',
        'Strictly concave\'dir çünkü negatif bir minor vardır',
        'Hem strictly convex hem strictly concave\'dir',
      ],
      0,
      `Semidefinite durumda <b>tüm</b> principal minor'lar kontrol edilir: 1. PM'ler 0 ve −${d2} (≤ 0), 2. PM = 0 (≥ 0) ⇒ negative semidefinite ⇒ concave (strict değil).`,
      {
        1: 'Yalnızca leading minor\'lara bakmak semidefinite durumda yanlış sonuç verir; H₂₂ köşegen elemanını da kontrol et.',
        2: 'Strict (definite) olması için hiçbir minor 0 olmamalıdır; burada D₁ = 0 ve D₂ = 0.',
        3: 'Strict koşulları hiçbir fonksiyon aynı anda sağlayamaz.',
      });

    // 3) Sıfır minor: strict değil (Örnek 4.11 ailesi)
    const k3 = def ? 2 : r.pick([2, 4, 6]);
    const q3 = mcq(rs,
      `H = [[${k3}, ${k3}], [${k3}, ${k3}]] için principal minor'lar ${k3}, ${k3} ve 0'dır. Fonksiyonun doğru sınıfı hangisidir?`,
      [
        'Convex, fakat strictly convex değildir',
        'Strictly convex',
        'Ne convex ne concave (indefinite)',
        'Concave, fakat strictly concave değildir',
      ],
      0,
      `Tüm principal minor'lar ≥ 0 olduğu için H positive semidefinite ⇒ <b>convex</b>; ancak 2. minor 0 olduğundan "hepsi > 0" şartı bozulur ⇒ strict değildir (Örnek 4.11).`,
      {
        1: 'Strict convexity için tüm principal minor\'ların kesin pozitif (> 0) olması gerekir; 0 buna izin vermez.',
        2: 'Hiç negatif minor yok; 0 değeri semidefinite (convex) sınırındadır, indefinite değildir.',
        3: '1. principal minor\'lar pozitif olduğu için concave olamaz.',
      });

    // 4) Convex set ve extreme point
    const askUnion = def ? true : r.chance(0.5);
    const q4 = askUnion
      ? mcq(rs,
        'B ve C iki convex küme olsun (Örnek 4.7). Aşağıdakilerden hangisi <b>her zaman</b> doğrudur?',
        [
          'Kesişimleri B ∩ C her zaman convex\'tir; birleşimleri B ∪ C convex olmak zorunda değildir',
          'Birleşimleri B ∪ C her zaman convex\'tir; kesişimleri olmak zorunda değildir',
          'Her iki işlem (B ∪ C ve B ∩ C) her zaman convex verir',
          'Sınırında köşe yoksa bir convex kümenin hiç extreme point\'i yoktur',
        ],
        0,
        'İki nokta hem B\'de hem C\'de ise aralarındaki doğru parçası hem B\'de hem C\'de kalır ⇒ B ∩ C her zaman convex. B ∪ C\'de ise iki kümeden birer nokta alınınca doğru parçası dışarı çıkabilir.',
        {
          1: 'Tersi doğrudur: kesişim convexity\'yi korur, birleşim korumak zorunda değildir.',
          2: 'Örnek 4.7\'de B ∪ C\'de girinti oluşur ve doğru parçası dışarı taşar.',
          3: 'Örneğin bir diskin köşesi yoktur ama çember üzerindeki her nokta bir extreme point\'tir.',
        })
      : mcq(rs,
        'Bir v ∈ S noktasının <b>extreme point</b> olması ne demektir?',
        [
          'v, S içinde yer alan hiçbir doğru parçasının orta noktası değildir',
          'v, S kümesinin geometrik merkezidir',
          'v noktasında fonksiyonun gradyanı sıfırdır',
          'v, yalnızca 1. bölgede yer alan bir noktadır',
        ],
        0,
        'Ders notu tanımı: v ∈ S, S içindeki hiçbir doğru parçasının orta noktası (midpoint) değilse extreme point (vertex)\'tir.',
        {
          1: 'İçteki merkez noktalar bir doğru parçasının orta noktası olarak yazılabilir, extreme point olamaz.',
          2: 'Extreme point bir küme özelliğidir, gradyan (stationary point) tanımı değildir.',
          3: 'Koordinat bölgesi extreme point tanımının parçası değildir.',
        });

    // 5) Convexity'nin önemi (4.4.3)
    const isMax = def ? true : r.chance(0.5);
    const q5 = isMax
      ? mcq(rs,
        'Convex bir feasible bölge üzerinde <b>strictly concave</b> bir amaç fonksiyonu <b>maksimize</b> ediliyor. Hangisi garanti edilir?',
        [
          'Her local maximum aynı zamanda tek (unique) global maximum\'dur',
          'Optimum mutlaka feasible bölgenin bir köşesindedir',
          'Birden fazla farklı global maximum olabilir',
          'Her local minimum aynı zamanda global minimum\'dur',
        ],
        0,
        'Bölüm 4.4.3: Convex bölge + concave amaç (max) ⇒ her local max global max; strict concavity ⇒ global max tektir.',
        {
          1: 'Köşede olma garantisi LP içindir; NLP\'de optimum sınırın ortasında veya iç noktada olabilir.',
          2: 'Concave (strict olmayan) durumda birden fazla global max olabilir; strict concavity tekliği garanti eder.',
          3: 'Concave fonksiyon maksimizasyon için iyi huyludur; minimizasyonda convex amaç gerekir.',
        })
      : mcq(rs,
        'Convex bir feasible bölge üzerinde <b>strictly convex</b> bir amaç fonksiyonu <b>minimize</b> ediliyor. Hangisi garanti edilir?',
        [
          'Her local minimum aynı zamanda tek (unique) global minimum\'dur',
          'Optimum mutlaka feasible bölgenin bir köşesindedir',
          'Birden fazla farklı global minimum olabilir',
          'Her local maximum aynı zamanda global maximum\'dur',
        ],
        0,
        'Bölüm 4.4.3: Convex bölge + convex amaç (min) ⇒ her local min global min; strict convexity ⇒ global min tektir.',
        {
          1: 'NLP\'de feasible bölge convex olsa bile optimum köşe olmak zorunda değildir.',
          2: 'Strict convexity global minimumun tek (unique) olmasını garanti eder.',
          3: 'Convex fonksiyon minimizasyon için iyi huyludur; maksimizasyonda concave amaç gerekir.',
        });

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const hessProb = def ? hessNotesProb() : genQuad(r, 2);
    const turn = def ? turnSeed0() : genQuad(r, r.pick([2, 2, 3]));
    return {
      seed, def,
      hessProb,
      turn,
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Convex set' },
    { t: 'Kiriş kuralı' },
    { t: 'Tek değişken' },
    { t: 'Hessian matrisi', sc: true, nt: true },
    { t: 'Principal minor' },
    { t: 'İşaret deseni' },
    { t: 'Not örnekleri' },
    { t: 'Saddle ve önem' },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .cx-ugrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin: 10px 0; }
    .cx-ucard { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 6px; }
    .cx-ucard.ok { border-color: var(--good); }
    .cx-ucard.bad { border-color: var(--bad); }
    .cx-utitle { font-weight: 650; font-size: 13.5px; }
    .cx-ucard svg { width: 100%; height: auto; display: block; }
    .cx-ubtns { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; }
    .cx-ubtns button { padding: 5px 6px; font: 600 12px var(--font); border: 1px solid var(--line); border-radius: 7px; background: var(--bg); color: var(--ink); cursor: pointer; }
    .cx-ubtns button:hover { border-color: var(--acc); }
    .cx-ubtns button.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .cx-ubtns button.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .cx-ufb { font-size: 12.5px; color: var(--muted); min-height: 18px; }
    .cx-ufb.ok { color: var(--good); }
    .cx-ufb.bad { color: var(--bad); }
    .cx-mtx { max-width: 340px; margin: 6px auto; }
    .cx-mtx td.cx-del, .cx-mtx th.cx-del { background: var(--bad-soft); color: var(--muted); text-decoration: line-through; opacity: 0.5; }
    .cx-mtx td.cx-keep { background: var(--good-soft); font-weight: 700; color: var(--ink); }
    .cx-pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 10px; }
    .cx-pill { padding: 5px 10px; font: 600 12.5px var(--font); border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--ink); cursor: pointer; }
    .cx-pill:hover { border-color: var(--acc); }
    .cx-pill.on { background: var(--acc); border-color: var(--acc); color: #fff; }
    .cx-pill.done { border-color: var(--good); }
    .cx-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); background: var(--acc-soft); color: var(--acc); }
    .cx-badge.ok { background: var(--good-soft); color: var(--good); }
    .cx-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .cx-exbox { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 14px 16px; margin: 12px 0; }
    .cx-exbox h3 { margin: 0 0 6px; font-size: 16px; }
    .cx-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 6px 14px; margin: 8px 0; }
    .cx-sliders label { font-size: 13px; display: block; }
  `;

  function curvePts(f, x0, x1, X, Y, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      pts.push(`${X(x).toFixed(1)},${Y(f(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  /* ---------------- 1 · Convex set ve extreme point (Örnek 4.7) */
  function s1(el) {
    let curId = 'A';
    let curSet = EX47_SETS[0];
    let ptP = curSet.initP.slice();
    let ptQ = curSet.initQ.slice();
    const solved = {};

    el.innerHTML = `${kick('Sezgi · Kümeler')}<h2>İki noktayı birleştir: çizgi kümede kalıyor mu?</h2>
    <p>Bir <b>S</b> kümesindeki her <b>x, y</b> noktası ve her <b>λ ∈ [0, 1]</b> için <b>λx + (1 − λ)y ∈ S</b> ise S <b>convex set</b>'tir. Örnek 4.7'deki kümeleri seç; <b>x</b> ve <b>y</b> noktalarını sürükleyip doğru parçasının dışarı çıkıp çıkmadığını dene.</p>
    <div class="w-box">
      <div class="cx-pills" id="p1sets">${EX47_SETS.map((s) => `<button class="cx-pill" type="button" data-id="${s.id}">${s.label}</button>`).join('')}</div>
      <div class="w-svgwrap"><svg class="w-chart" id="c1" viewBox="0 0 460 340" role="img" aria-label="Örnek 4.7 convex küme denemesi"></svg></div>
      <div class="cx-sliders">
        <label>Nokta <b>x</b> konumu <input type="range" id="r1p" min="0" max="100" step="2" value="0" aria-label="x noktası konumu"></label>
        <label>Nokta <b>y</b> konumu <input type="range" id="r1q" min="0" max="100" step="2" value="0" aria-label="y noktası konumu"></label>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-row" style="margin-top:8px">
        <span style="font-weight:600;font-size:14px">Bu küme (<b><span id="nm1">A</span></b>) convex mi?</span>
        <button class="btn ghost sm" type="button" id="b1y">Convex</button>
        <button class="btn ghost sm" type="button" id="b1n">Convex değil</button>
        <span class="w-note" id="cnt1">0 / 7 küme sınıflandırıldı</span>
      </div>
      <div class="w-fb" id="fb1"></div>
    </div>
    <div class="w-callout"><b>Extreme point (vertex):</b> v ∈ S noktası, S içinde kalan hiçbir doğru parçasının orta noktası değilse <b>extreme point</b>'tir (çokgende köşeler, diskte çember üzerindeki tüm noktalar). Tüm kısıtları doğrusal olan bir LP'nin feasible bölgesi her zaman convex'tir.</div>`;

    const svgEl = $(el, '#c1');
    let pl = null;

    function syncPills() {
      $(el, '#p1sets').querySelectorAll('button').forEach((b) => {
        const s = EX47_SETS.find((u) => u.id === b.dataset.id);
        b.classList.toggle('on', s.id === curId);
        b.classList.toggle('done', !!solved[s.id]);
        b.textContent = s.label + (solved[s.id] ? ' ✓' : '');
      });
    }
    $(el, '#p1sets').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      curId = b.dataset.id;
      curSet = EX47_SETS.find((s) => s.id === curId);
      ptP = curSet.initP.slice();
      ptQ = curSet.initQ.slice();
      $(el, '#r1p').value = '0';
      $(el, '#r1q').value = '0';
      $(el, '#fb1').className = 'w-fb';
      $(el, '#fb1').innerHTML = '';
      syncPills();
      draw();
    }));

    function draw() {
      pl = plane(svgEl, { x: [0, 10], y: [0, 7.5], xt: 2, yt: 2, xl: '', yl: '', W: 440, narrow: 310 });
      const { X, Y } = pl;
      const chk = checkSegmentInSet(curId, ptP, ptQ);
      $(el, '#nm1').textContent = curSet.label;
      let g = hatchDef('cx-h1', 'var(--bad)');

      // Küme çizimi
      const fillSt = 'fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="2"';
      if (curId === 'A') g += pl.poly(POLY_A, fillSt);
      else if (curId === 'B') g += pl.poly(POLY_B, fillSt);
      else if (curId === 'C') g += pl.poly(POLY_C, fillSt);
      else if (curId === 'D') {
        GRID_D.forEach((d) => { g += `<circle cx="${X(d[0]).toFixed(1)}" cy="${Y(d[1]).toFixed(1)}" r="5" fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="2"/>`; });
      } else if (curId === 'BuC') {
        g += pl.poly(POLY_B2, 'fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.6"');
        g += pl.poly(POLY_C2, 'fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.6"');
      } else if (curId === 'BnC') {
        g += pl.poly(POLY_B2, 'fill="none" stroke="var(--line)" stroke-dasharray="4 3" stroke-width="1.4"');
        g += pl.poly(POLY_C2, 'fill="none" stroke="var(--line)" stroke-dasharray="4 3" stroke-width="1.4"');
        g += pl.poly(POLY_BNC, fillSt);
      } else if (curId === 'BxC') {
        g += pl.poly(POLY_B2, 'fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.6"');
        g += pl.poly(POLY_C2, 'fill="var(--acc-soft)" stroke="var(--acc)" stroke-width="1.6"');
        g += pl.poly(POLY_BNC, 'fill="var(--card)" stroke="var(--bad)" stroke-dasharray="4 3" stroke-width="1.6"');
        g += pl.poly(POLY_BNC, 'fill="url(#cx-h1)"');
      }

      // Doğru parçası (parçalı: içeride yeşil, dışarıda kesikli kırmızı)
      const segs = 40;
      for (let k = 0; k < segs; k++) {
        const t0 = k / segs, t1 = (k + 1) / segs, tm = (t0 + t1) / 2;
        const x0 = ptP[0] + t0 * (ptQ[0] - ptP[0]), y0 = ptP[1] + t0 * (ptQ[1] - ptP[1]);
        const x1 = ptP[0] + t1 * (ptQ[0] - ptP[0]), y1 = ptP[1] + t1 * (ptQ[1] - ptP[1]);
        const xm = ptP[0] + tm * (ptQ[0] - ptP[0]), ym = ptP[1] + tm * (ptQ[1] - ptP[1]);
        const okSeg = inSet(curId, [xm, ym]);
        g += `<line x1="${X(x0).toFixed(1)}" y1="${Y(y0).toFixed(1)}" x2="${X(x1).toFixed(1)}" y2="${Y(y1).toFixed(1)}" stroke="${okSeg ? 'var(--good)' : 'var(--bad)'}" stroke-width="${okSeg ? 3 : 3.2}" ${okSeg ? '' : 'stroke-dasharray="5 3"'}/>`;
      }

      // Dışarı taşan nokta işareti
      if (chk.outPt) {
        const ox = X(chk.outPt[0]), oy = Y(chk.outPt[1]);
        g += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="4.5" fill="var(--bad)" stroke="var(--card)" stroke-width="1.5"/>`;
      }

      // Sürüklenebilir tutamaçlar x ve y
      const px = X(ptP[0]), py = Y(ptP[1]), qx = X(ptQ[0]), qy = Y(ptQ[1]);
      const lyP = py < 34 ? py + 20 : py - 12;
      const lyQ = qy < 34 ? qy + 20 : qy - 12;
      let lxP = clamp(px, 24, pl.W - 24), lxQ = clamp(qx, 24, pl.W - 24);
      if (Math.abs(lyP - lyQ) < 16 && Math.abs(lxP - lxQ) < 28) {
        const [a, b] = placePair(Math.min(lxP, lxQ), 20, Math.max(lxP, lxQ), 20, 20, pl.W - 20);
        if (lxP <= lxQ) { lxP = a; lxQ = b; } else { lxQ = a; lxP = b; }
      }
      g += `<g class="w-handle" data-h="p"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="18" fill="transparent"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6.5" fill="var(--card)" stroke="var(--c-conf)" stroke-width="2.6"/><text x="${lxP.toFixed(1)}" y="${lyP.toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--c-conf)">x</text></g>`;
      g += `<g class="w-handle" data-h="q"><circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="18" fill="transparent"/><circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="6.5" fill="var(--card)" stroke="var(--c-var)" stroke-width="2.6"/><text x="${lxQ.toFixed(1)}" y="${lyQ.toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--c-var)">y</text></g>`;

      // Üst durum etiketi
      const stTxt = !chk.pIn || !chk.qIn ? 'Noktaları kümenin içine getir'
        : chk.allIn ? '✓ Doğru parçası tamamen kümede' : '✗ Doğru parçası küme dışına çıkıyor';
      const stCol = !chk.pIn || !chk.qIn ? 'var(--muted)' : chk.allIn ? 'var(--good)' : 'var(--bad)';
      g += `<text x="${(pl.W / 2).toFixed(1)}" y="15" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:${stCol}">${stTxt}</text>`;
      svgEl.innerHTML = g;

      $(el, '#k1').innerHTML = `
        <div><div class="k">Seçili küme</div><div class="v">${curSet.label}</div></div>
        <div><div class="k">x, y kümede mi?</div><div class="v ${chk.pIn && chk.qIn ? 'hi' : 'bad'}">${chk.pIn && chk.qIn ? 'İkisi de ✓' : 'Biri dışarıda'}</div></div>
        <div><div class="k">λx + (1−λ)y</div><div class="v ${chk.allIn ? 'hi' : 'bad'}">${!chk.pIn || !chk.qIn ? '—' : chk.allIn ? 'Tümü S içinde' : 'Dışarı taşıyor'}</div></div>`;
    }

    drag(svgEl, (h, ev) => {
      if (!pl) return;
      const [nx, ny] = pl.inv(ev);
      if (curId === 'D') {
        // En yakın ızgara noktasına yapış
        let best = GRID_D[0], bd = Infinity;
        GRID_D.forEach((d) => { const dist = (d[0] - nx) ** 2 + (d[1] - ny) ** 2; if (dist < bd) { bd = dist; best = d; } });
        if (h === 'p') ptP = best.slice(); else ptQ = best.slice();
      } else {
        if (h === 'p') ptP = [clamp(nx, 0.5, 9.5), clamp(ny, 0.5, 7.0)];
        else ptQ = [clamp(nx, 0.5, 9.5), clamp(ny, 0.5, 7.0)];
      }
      draw();
    });

    const moveFromSlider = (which, val) => {
      const t = val / 100;
      const path = which === 'p' ? curSet.pathP : curSet.pathQ;
      const pt = curId === 'D' ? path[Math.min(path.length - 1, Math.round(t * (path.length - 1)))] : samplePath(path, t);
      if (which === 'p') ptP = pt.slice(); else ptQ = pt.slice();
      draw();
    };
    $(el, '#r1p').addEventListener('input', (e) => moveFromSlider('p', +e.target.value));
    $(el, '#r1q').addEventListener('input', (e) => moveFromSlider('q', +e.target.value));

    const answer = (pickConvex) => {
      const right = pickConvex === curSet.convex;
      const fb = $(el, '#fb1');
      fb.className = 'w-fb ' + (right ? 'ok' : 'bad');
      if (right) {
        solved[curId] = true;
        fb.innerHTML = '✓ ' + curSet.why;
        $(el, '#cnt1').textContent = `${Object.keys(solved).length} / ${EX47_SETS.length} küme sınıflandırıldı`;
        syncPills();
      } else {
        fb.innerHTML = curSet.convex
          ? '✗ Hangi iki noktayı seçersen seç doğru parçası dışarı çıkmaz; noktaları hareket ettirip tekrar dene.'
          : '✗ Tüm noktalar için değil, en az bir çift için doğru parçası dışarı çıkıyorsa küme convex olamaz; noktaları uçlara kaydır.';
      }
    };
    $(el, '#b1y').onclick = () => answer(true);
    $(el, '#b1n').onclick = () => answer(false);

    onResize(el, draw);
    syncPills();
    draw();
  }

  /* ---------------- 2 · Convex ve concave fonksiyon — kiriş kuralı */
  function s2(el) {
    let fnId = 'cvx';
    let x1 = -1.4, x2 = 1.6, lam = 0.5;

    el.innerHTML = `${kick('Tanım · Kiriş kuralı')}<h2>Kiriş eğrinin üstünde mi, altında mı?</h2>
    <p>Convex bir <b>S</b> kümesi üzerinde herhangi iki <b>x′, x′′</b> ve <b>λ ∈ [0, 1]</b> için iki noktayı birleştiren <b>kiriş</b> (doğru parçası) eğrinin üstünde kalıyorsa fonksiyon <b>convex</b>, altında kalıyorsa <b>concave</b>'dir.</p>
    <div class="w-box">
      <div class="w-note" style="text-align:center;font-family:var(--mono);font-size:13.5px;color:var(--ink)">
        <b>Convex:</b> f[λx′ + (1−λ)x′′] ≤ λf(x′) + (1−λ)f(x′′) &nbsp;·&nbsp; <b>Concave:</b> ≥ &nbsp; (strict: &lt; / &gt;)
      </div>
      <div class="cx-pills" id="p2fns">${CHORD_FNS.map((u) => `<button class="cx-pill" type="button" data-id="${u.id}">${u.label}</button>`).join('')}</div>
      <svg class="w-chart" id="c2" viewBox="0 0 680 260" role="img" aria-label="Convex ve concave fonksiyon kiriş karşılaştırması"></svg>
      <div class="cx-sliders">
        <label>Sol nokta <b>x′ = <span id="v2a">−1.4</span></b><input type="range" id="r2a" min="-2.0" max="0.0" step="0.2" value="-1.4" aria-label="sol nokta x üssü"></label>
        <label>Sağ nokta <b>x′′ = <span id="v2b">1.6</span></b><input type="range" id="r2b" min="0.6" max="2.2" step="0.2" value="1.6" aria-label="sağ nokta x iki üssü"></label>
        <label>Ağırlık <b>λ = <span id="v2l">0.50</span></b><input type="range" id="r2l" min="0.1" max="0.9" step="0.05" value="0.5" aria-label="lambda ağırlığı"></label>
      </div>
      <div class="w-kpi" id="k2"></div>
      <p class="w-note" id="n2" style="margin-bottom:0"></p>
    </div>
    <div id="m2"></div>`;

    const svgEl = $(el, '#c2');
    const H = 260, L = 38, Rt = 20, Tp = 26, B = 32;

    function syncFns() {
      $(el, '#p2fns').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === fnId));
    }
    $(el, '#p2fns').querySelectorAll('button').forEach((b) => (b.onclick = () => { fnId = b.dataset.id; syncFns(); draw(); }));

    function draw() {
      const W = fitW(svgEl, H);
      const ev = chordEval(fnId, x1, x2, lam);
      const [ymin, ymax] = ev.fn.yRange;
      const x0 = -2.4, xMax = 2.6;
      const X = (v) => L + ((v - x0) / (xMax - x0)) * (W - L - Rt);
      const Y = (v) => H - B - ((v - ymin) / (ymax - ymin)) * (H - Tp - B);

      $(el, '#v2a').textContent = dec(x1, 1);
      $(el, '#v2b').textContent = dec(x2, 1);
      $(el, '#v2l').textContent = f2(lam);
      $(el, '#n2').innerHTML = ev.fn.note;

      let g = '';
      // Eksenler
      const y0Px = clamp(Y(0), Tp, H - B);
      g += `<line x1="${L}" y1="${y0Px.toFixed(1)}" x2="${W - Rt}" y2="${y0Px.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`;
      g += `<line x1="${X(0).toFixed(1)}" y1="${Tp}" x2="${X(0).toFixed(1)}" y2="${H - B}" stroke="var(--line)" stroke-width="1"/>`;
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      [-2, -1, 0, 1, 2].forEach((xv) => {
        g += `<line x1="${X(xv).toFixed(1)}" y1="${H - B}" x2="${X(xv).toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${X(xv).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${dec(xv)}</text>`;
      });

      // Eğri
      g += `<polyline points="${curvePts(ev.fn.f, x0, xMax, X, Y, 140)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;

      // Kiriş
      const px1 = X(x1), py1 = Y(ev.f1), px2 = X(x2), py2 = Y(ev.f2);
      g += `<line x1="${px1.toFixed(1)}" y1="${py1.toFixed(1)}" x2="${px2.toFixed(1)}" y2="${py2.toFixed(1)}" stroke="var(--c-conf)" stroke-width="2.3"/>`;

      // x_λ düşey çizgisi ve fark çubuğu
      const pxm = X(ev.xm), pyCurve = Y(ev.fxm), pyChord = Y(ev.chord);
      g += `<line x1="${pxm.toFixed(1)}" y1="${Math.min(pyCurve, pyChord).toFixed(1)}" x2="${pxm.toFixed(1)}" y2="${H - B}" stroke="var(--muted)" stroke-dasharray="3 3" stroke-width="1"/>`;
      const gapCol = Math.abs(ev.diff) < 1e-4 ? 'var(--muted)' : ev.diff > 0 ? 'var(--good)' : 'var(--c-acc)';
      g += `<line x1="${pxm.toFixed(1)}" y1="${pyCurve.toFixed(1)}" x2="${pxm.toFixed(1)}" y2="${pyChord.toFixed(1)}" stroke="${gapCol}" stroke-width="4" stroke-linecap="round"/>`;

      // Noktalar
      g += `<circle cx="${px1.toFixed(1)}" cy="${py1.toFixed(1)}" r="4.5" fill="var(--c-conf)"/>`;
      g += `<circle cx="${px2.toFixed(1)}" cy="${py2.toFixed(1)}" r="4.5" fill="var(--c-conf)"/>`;
      g += `<circle cx="${pxm.toFixed(1)}" cy="${pyCurve.toFixed(1)}" r="5" fill="var(--acc)" stroke="var(--card)" stroke-width="1.6"/>`;
      g += `<circle cx="${pxm.toFixed(1)}" cy="${pyChord.toFixed(1)}" r="5" fill="var(--c-conf)" stroke="var(--card)" stroke-width="1.6"/>`;

      // Üst özet etiketleri (çakışmasız, kenardan güvenli)
      const rel = Math.abs(ev.diff) < 1e-4 ? 'eğri = kiriş (doğrusal)'
        : ev.diff > 0 ? 'kiriş üstte ⇒ eğri < kiriş' : 'kiriş altta ⇒ eğri > kiriş';
      g += `<text x="${(W / 2).toFixed(1)}" y="16" text-anchor="middle" style="font-size:12px;font-weight:700;fill:${gapCol}">${rel}</text>`;

      // x', x'' etiketleri (x ekseninin hemen üstünde, placePair ile ayrı)
      const [lx1, lx2] = placePair(px1, 24, px2, 28, L + 16, W - Rt - 16);
      g += `<text x="${lx1.toFixed(1)}" y="${H - B - 6}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--c-conf)">x′</text>`;
      g += `<text x="${lx2.toFixed(1)}" y="${H - B - 6}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--c-conf)">x′′</text>`;
      svgEl.innerHTML = g;

      const cmp = Math.abs(ev.diff) < 1e-4 ? '=' : ev.diff > 0 ? '&lt;' : '&gt;';
      $(el, '#k2').innerHTML = `
        <div><div class="k">Ara nokta x<sub>λ</sub></div><div class="v">${dec(ev.xm, 2)}</div></div>
        <div><div class="k">Eğri: f(x<sub>λ</sub>)</div><div class="v ac">${dec(ev.fxm, 2)}</div></div>
        <div><div class="k">Kiriş: λf(x′)+(1−λ)f(x′′)</div><div class="v">${dec(ev.chord, 2)}</div></div>
        <div><div class="k">Eşitsizlik</div><div class="v ${ev.diff >= -1e-4 ? 'hi' : ''}">eğri ${cmp} kiriş</div></div>`;
    }

    $(el, '#r2a').addEventListener('input', (e) => { x1 = +e.target.value; draw(); });
    $(el, '#r2b').addEventListener('input', (e) => { x2 = +e.target.value; draw(); });
    $(el, '#r2l').addEventListener('input', (e) => { lam = +e.target.value; draw(); });

    mountMcq($(el, '#m2'), mcq(null,
      'Bir fonksiyon convex bir S kümesinde <b>concave</b> ise, iki noktayı birleştiren kiriş ile eğri arasındaki ilişki hangisidir?',
      [
        'Kiriş eğrinin altındadır: f[λx′ + (1−λ)x′′] ≥ λf(x′) + (1−λ)f(x′′)',
        'Kiriş eğrinin üstündedir: f[λx′ + (1−λ)x′′] ≤ λf(x′) + (1−λ)f(x′′)',
        'Kiriş eğrinin altındadır: f[λx′ + (1−λ)x′′] ≤ λf(x′) + (1−λ)f(x′′)',
        'Kiriş eğrinin üstündedir: f[λx′ + (1−λ)x′′] ≥ λf(x′) + (1−λ)f(x′′)',
      ],
      0,
      'Concave (kubbe) eğri kirişin üstünde kabarır; dolayısıyla kiriş eğrinin altındadır ve eğri değeri ≥ kiriş değeridir.',
      {
        1: 'Bu convex (çanak) fonksiyonun tanımıdır; concave için yön tersine döner.',
        2: 'Kiriş alttaysa eğri değeri kirişten büyük veya eşittir (≥), küçük değil.',
        3: 'Eğri ≥ kiriş ise kiriş eğrinin altında kalır, üstünde değil.',
      }));

    onResize(el, draw);
    syncFns();
    draw();
  }

  /* ---------------- 3 · Tek değişken: f'' işareti (Örnek 4.8 + kartlar) */
  function s3(el) {
    el.innerHTML = `${kick('Tek değişken · İkinci türev')}<h2>Tek değişkende f′′(x) işareti yeter</h2>
    <p>Convex bir <b>S</b> kümesinde f′′(x) her yerde varsa: <b>f′′(x) ≥ 0</b> ⇔ convex (<b>&gt; 0</b> strict); <b>f′′(x) ≤ 0</b> ⇔ concave (<b>&lt; 0</b> strict). Örnek 4.8: x<sup>2</sup> için f′′ = 2 &gt; 0 ve −ln(x) (x &gt; 0) için f′′ = ${frac('1', 'x<sup>2</sup>')} &gt; 0 ⇒ ikisi de strictly convex.</p>
    <div class="w-row" style="justify-content:space-between"><b>Aşağıdaki 6 fonksiyonu sınıflandır</b><span class="w-note" id="sc3">0 / 6 doğru</span></div>
    <div class="cx-ugrid" id="g3"></div>`;

    const grid = $(el, '#g3');
    const okSet = new Set();
    const BTNS = [['cvx', 'Convex'], ['ccv', 'Concave'], ['both', 'İkisi de'], ['nei', 'Hiçbiri']];

    ONE_VAR_CARDS.forEach((c) => {
      const card = document.createElement('div');
      card.className = 'cx-ucard';
      // Mini SVG (viewBox 240x105)
      let ymin = Infinity, ymax = -Infinity;
      for (let i = 0; i <= 60; i++) {
        const y = c.f(c.x0 + ((c.x1 - c.x0) * i) / 60);
        if (y < ymin) ymin = y;
        if (y > ymax) ymax = y;
      }
      const pad = Math.max(0.3, (ymax - ymin) * 0.16);
      ymin -= pad; ymax += pad;
      const X = (v) => 14 + ((v - c.x0) / (c.x1 - c.x0)) * 212;
      const Y = (v) => 94 - ((v - ymin) / (ymax - ymin)) * 82;
      const y0 = clamp(Y(0), 12, 94);
      const x0Line = c.x0 <= 0 && c.x1 >= 0 ? `<line x1="${X(0).toFixed(1)}" y1="12" x2="${X(0).toFixed(1)}" y2="94" stroke="var(--line)" stroke-width="1"/>` : '';

      card.innerHTML = `<div class="cx-utitle">${c.title}</div>
        <svg viewBox="0 0 240 105" role="img" aria-label="${c.title}">
          <line x1="14" y1="${y0.toFixed(1)}" x2="226" y2="${y0.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>
          ${x0Line}
          <polyline points="${curvePts(c.f, c.x0, c.x1, X, Y, 70)}" fill="none" stroke="var(--acc)" stroke-width="2.4"/>
        </svg>
        <div class="cx-ubtns">${BTNS.map(([k, lbl]) => `<button type="button" data-k="${k}">${lbl}</button>`).join('')}</div>
        <div class="cx-ufb"></div>`;

      const fb = card.querySelector('.cx-ufb');
      card.querySelectorAll('button').forEach((b) => (b.onclick = () => {
        const k = b.dataset.k, right = k === c.ans;
        card.classList.remove('ok', 'bad');
        card.classList.add(right ? 'ok' : 'bad');
        card.querySelectorAll('button').forEach((x) => x.classList.remove('right', 'wrong'));
        b.classList.add(right ? 'right' : 'wrong');
        fb.className = 'cx-ufb ' + (right ? 'ok' : 'bad');
        fb.innerHTML = right ? '✓ ' + c.ok : '✗ ' + c.why[k];
        if (right) {
          okSet.add(c.id);
          $(el, '#sc3').textContent = `${okSet.size} / ${ONE_VAR_CARDS.length} doğru`;
        }
      }));
      grid.appendChild(card);
    });
  }

  /* ---------------- 4 · Hessian matrisini kur */
  function s4(el, sc) {
    const P = sc.hessProb;
    el.innerHTML = `${kick('Çok değişken · İkinci türev matrisi')}<h2>Hessian matrisini kur</h2>
    <p>Çok değişkenli bir fonksiyonda ikinci türev f′′(x) yerini <b>n × n Hessian matrisi H</b> alır: <b>H<sub>ij</sub> = ∂<sup>2</sup>f / (∂x<sub>i</sub>∂x<sub>j</sub>)</b>. İkinci kısmi türevler sürekliyse <b>H<sub>ij</sub> = H<sub>ji</sub></b> (simetrik).</p>
    <div class="w-quote"><b>Hızlı kural (kuadratik):</b> a·x<sub>i</sub><sup>2</sup> teriminin ikinci türevi <b>2a</b> (iki katı); b·x<sub>i</sub>x<sub>j</sub> çapraz teriminin ikinci türevi doğrudan <b>b</b>'dir. Doğrusal ve sabit terimler <b>0</b> olur.</div>
    <div class="w-box">
      <div style="margin-bottom:8px">${P.notes ? '<b>Ders notu · Örnek 4.11:</b> ' : ''}<b>f(x<sub>1</sub>, x<sub>2</sub>) = ${P.txt}</b> için Hessian matrisini doldur:</div>
      <div id="t4"></div>
      <div id="done4"></div>
    </div>
    <div class="w-callout"><b>Dikkat (Örnek 4.9):</b> Hessian her zaman sabit değildir. Örneğin f(x<sub>1</sub>, x<sub>2</sub>) = x<sub>1</sub><sup>3</sup> + 2x<sub>1</sub>x<sub>2</sub> + x<sub>2</sub><sup>2</sup> için H(x<sub>1</sub>, x<sub>2</sub>) = [[6x<sub>1</sub>, 2], [2, 2]] x<sub>1</sub>'e bağlıdır (1. PM'ler 6x<sub>1</sub> ve 2; 2. PM 12x<sub>1</sub> − 4). Kuadratik fonksiyonlarda ise H sabittir.</div>`;

    mountTable($(el, '#t4'), hessianTable(P), () => {
      const pm = P.pm;
      $(el, '#done4').innerHTML = `<div class="w-callout" style="margin-bottom:0"><b>Hessian tamam!</b> 1. principal minor'lar köşegende (<b>${dec(P.H[0][0])}</b> ve <b>${dec(P.H[1][1])}</b>), 2. principal minor = <b>${dec(pm[1][0].val)}</b> ⇒ <b>${CLS_LABEL[P.cls]}</b>.${P.notes ? ' (Örnek 4.11: tüm minor\'lar ≥ 0 ama det H = 0 olduğu için strict değil.)' : ''}</div>`;
    });
  }

  /* ---------------- 5 · Principal minor'lar (Örnek 4.10) */
  function s5(el) {
    let mode = '3';
    const delSet = new Set([2]); // 3x3 için varsayılan olarak 3. satır/sütun silili (leading 2. PM)

    el.innerHTML = `${kick('Alt matris determinantları')}<h2>Principal minor: satır ve aynı sütunu sil</h2>
    <p>Bir n×n matristen <b>n − i</b> satır ve <b>aynı numaralı</b> n − i sütunu silip kalan i×i matrisin determinantını alınca <b>i. principal minor</b> elde edilir. Yalnızca <b>son</b> n − k satır ve sütun siliniyorsa buna <b>leading principal minor</b> denir.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="seg5">
          <button type="button" data-m="2">Örnek 4.10 · 2×2</button>
          <button type="button" data-m="3" class="on">Örnek 4.10 · 3×3 (B)</button>
        </div>
        <span class="w-note">Satır/sütun numarasına tıkla: sil veya geri al</span>
      </div>
      <div class="cx-pills" id="b5del"></div>
      <div id="m5tbl"></div>
      <div class="w-kpi" id="k5"></div>
      <p class="w-note" id="n5" style="margin-bottom:0"></p>
    </div>
    <p><b>Şimdi kendin hesapla (Örnek 4.10):</b></p>
    ${qslots(3)}
    <div id="done5"></div>`;

    function drawExp() {
      const M = mode === '2' ? EX410_A : EX410_B;
      const n = M.length;
      const validDel = [...delSet].filter((i) => i < n);
      const keep = [];
      for (let i = 0; i < n; i++) if (!validDel.includes(i)) keep.push(i);

      $(el, '#b5del').innerHTML = Array.from({ length: n }, (_, i) => {
        const off = validDel.includes(i);
        return `<button class="cx-pill ${off ? 'on' : ''}" type="button" data-i="${i}">${off ? '✕ ' : ''}${i + 1}. satır &amp; sütun ${off ? '(silindi)' : '(aktif)'}</button>`;
      }).join('') + `<button class="btn ghost sm" type="button" id="b5all">Hiçbirini silme (det)</button>`;

      $(el, '#b5del').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
        const idx = +b.dataset.i;
        if (delSet.has(idx)) delSet.delete(idx); else delSet.add(idx);
        drawExp();
      }));
      $(el, '#b5all').onclick = () => { delSet.clear(); drawExp(); };

      // Matris tablosu
      const hdr = Array.from({ length: n }, (_, j) => `<th class="${validDel.includes(j) ? 'cx-del' : ''}">süt ${j + 1}</th>`).join('');
      const rows = M.map((r, i) => `<tr><th class="${validDel.includes(i) ? 'cx-del' : ''}">sat ${i + 1}</th>${r.map((v, j) => {
        const isDel = validDel.includes(i) || validDel.includes(j);
        return `<td class="num ${isDel ? 'cx-del' : 'cx-keep'}">${dec(v)}</td>`;
      }).join('')}</tr>`).join('');
      $(el, '#m5tbl').innerHTML = `<div class="w-tblwrap"><table class="w-tbl cx-mtx"><thead><tr><th></th>${hdr}</tr></thead><tbody>${rows}</tbody></table></div>`;

      const k = keep.length;
      const isLead = k > 0 && keep.every((v, idx) => v === idx);
      const d = subDet(M, keep);
      $(el, '#k5').innerHTML = `
        <div><div class="k">Mertebe (i)</div><div class="v">${k ? `${k}. PM` : 'Boş'}</div></div>
        <div><div class="k">Determinant</div><div class="v ac">${k ? dec(d) : '—'}</div></div>
        <div><div class="k">Leading mi?</div><div class="v ${isLead ? 'hi' : ''}">${!k ? 'En az 1 bırak' : isLead ? 'Evet (sol üst)' : 'Hayır'}</div></div>`;
      $(el, '#n5').textContent = mode === '2'
        ? '2×2 matriste toplam 3 principal minor vardır: 1. PM\'ler −2 (leading), −4; 2. PM = 7 (leading).'
        : '3×3 matriste toplam 7 principal minor vardır: 1. PM\'ler −2 (L), −4, 7 · 2. PM\'ler 3 (L), −32, −34 · 3. PM = 162 (L). (Örnek 4.10 B simetrik değil; yalnızca minor hesabını göstermek içindir.)';
    }

    $(el, '#seg5').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      mode = b.dataset.m;
      $(el, '#seg5').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      delSet.clear();
      if (mode === '3') delSet.add(2);
      drawExp();
    }));

    chain(el, pmStepSpecs(), () => {
      $(el, '#done5').innerHTML = '<div class="w-callout"><b>Harika!</b> 2×2 matriste 3, 3×3 matriste 7 principal minor olduğunu unutma; semidefinite kontrolde yalnız leading olanlar yetmez.</div>';
    });
    drawExp();
  }

  /* ---------------- 6 · İşaret deseni ve eş-değer eğrileri */
  function s6(el) {
    let a = 2, b = 0, c = 2;

    el.innerHTML = `${kick('İşaret kuralı ve şekil')}<h2>Minor işaretleri yüzeyin şeklini belirler</h2>
    <div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>Sınıf</th><th>Hessian H</th><th>Principal minor koşulu (tüm PM'ler)</th></tr></thead>
      <tbody>
        <tr><td><b>Strictly convex</b></td><td>Positive definite</td><td class="num">tümü &gt; 0</td></tr>
        <tr><td><b>Convex</b></td><td>Positive semidefinite</td><td class="num">tümü ≥ 0</td></tr>
        <tr><td><b>Strictly concave</b></td><td>Negative definite</td><td class="num">k. PM: (−1)<sup>k</sup> işaretli (−, +, −, …)</td></tr>
        <tr><td><b>Concave</b></td><td>Negative semidefinite</td><td class="num">k. PM: (−1)<sup>k</sup> işaretli veya 0 (≤ 0, ≥ 0, ≤ 0, …)</td></tr>
        <tr><td><b>İkisi de değil</b></td><td>Indefinite</td><td>iki desene de uymaz</td></tr>
      </tbody>
    </table></div>
    <div class="w-box">
      <div class="cx-pills" id="p6pre">
        <button class="cx-pill" type="button" data-p="2,0,2">Çanak (strict convex)</button>
        <button class="cx-pill" type="button" data-p="2,2,2">Oluk (Örnek 4.11)</button>
        <button class="cx-pill" type="button" data-p="-2,0,-2">Kubbe (strict concave)</button>
        <button class="cx-pill" type="button" data-p="2,0,-2">Eyer (indefinite)</button>
        <button class="cx-pill" type="button" data-p="0,0,-1">Tuzak: [[0, 0], [0, −1]]</button>
      </div>
      <div style="text-align:center;font-weight:600;margin-bottom:6px" id="f6txt"></div>
      <svg class="w-chart" id="c6" viewBox="0 0 360 360" role="img" aria-label="İki değişkenli kuadratik eş-değer eğrileri"></svg>
      <div class="cx-sliders">
        <label><b>H<sub>11</sub> = <span id="v6a">2</span></b><input type="range" id="r6a" min="-4" max="4" step="1" value="2" aria-label="H11 katsayısı"></label>
        <label><b>H<sub>12</sub> = <span id="v6b">0</span></b><input type="range" id="r6b" min="-3" max="3" step="1" value="0" aria-label="H12 çapraz katsayısı"></label>
        <label><b>H<sub>22</sub> = <span id="v6c">2</span></b><input type="range" id="r6c" min="-4" max="4" step="1" value="2" aria-label="H22 katsayısı"></label>
      </div>
      <div class="w-kpi" id="k6"></div>
      <p class="w-note" style="margin-bottom:0">Düz çizgiler f &gt; 0, kesikli çizgiler f &lt; 0 eş-değer eğrileridir.</p>
    </div>
    <div class="w-callout"><b>Önemli uyarı:</b> <b>Definite (strict)</b> durumda yalnız leading principal minor'lar yeterlidir; ancak <b>semidefinite</b> durumda <b>tüm</b> principal minor'lar kontrol edilmelidir. Yukarıdaki <b>Tuzak</b> düğmesine basıp gör!</div>
    <div id="m6"></div>`;

    const svgEl = $(el, '#c6');

    function draw() {
      const H = [[a, b], [b, c]];
      const cls = classifyH(H);
      const det2 = a * c - b * b;
      $(el, '#v6a').textContent = dec(a);
      $(el, '#v6b').textContent = dec(b);
      $(el, '#v6c').textContent = dec(c);
      $(el, '#f6txt').innerHTML = `f(x<sub>1</sub>, x<sub>2</sub>) = ${fmtQuad(H, [0, 0], 0)} &nbsp;·&nbsp; H = [[${dec(a)}, ${dec(b)}], [${dec(b)}, ${dec(c)}]]`;

      const pl = plane(svgEl, { x: [-3, 3], y: [-3, 3], xt: 2, yt: 2, xl: 'x₁', yl: 'x₂', W: 360, narrow: 310 });
      let g = pl.axes();
      const f = (x, y) => 0.5 * a * x * x + b * x * y + 0.5 * c * y * y;
      const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), 1);

      if (cls !== 'zero') {
        const posLv = [0.4, 1.2, 2.5, 4.2].map((v) => v * scale);
        const negLv = [-0.4, -1.2, -2.5, -4.2].map((v) => v * scale);
        posLv.forEach((lv) => { g += pl.segs(contour(f, lv, -3, 3, -3, 3, 44), 'stroke="var(--c-conf)" stroke-width="1.6"'); });
        negLv.forEach((lv) => { g += pl.segs(contour(f, lv, -3, 3, -3, 3, 44), 'stroke="var(--c-acc)" stroke-width="1.6" stroke-dasharray="5 3"'); });
        if (cls === 'neither') g += pl.segs(contour(f, 0, -3, 3, -3, 3, 44), 'stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="2 3"');
      }
      g += pl.dot(0, 0, 'fill="var(--ink)"');

      const shape = cls === 'sconvex' ? 'Çanak (elips, tek min)'
        : cls === 'convex' ? 'Oluk (paralel çizgiler)'
          : cls === 'sconcave' ? 'Kubbe (elips, tek max)'
            : cls === 'concave' ? 'Ters oluk (paralel çizgiler)'
              : cls === 'neither' ? 'Eyer (hiperboller)'
                : 'Düzlem (f = 0)';
      g += `<text x="${(pl.W / 2).toFixed(1)}" y="14" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--ink)">${shape}</text>`;
      svgEl.innerHTML = g;

      const cCls = cls === 'sconvex' || cls === 'convex' ? 'hi' : cls === 'neither' ? 'bad' : 'ac';
      $(el, '#k6').innerHTML = `
        <div><div class="k">1. PM'ler (H<sub>11</sub>, H<sub>22</sub>)</div><div class="v">${dec(a)}, ${dec(c)}</div></div>
        <div><div class="k">2. PM (det H)</div><div class="v">${dec(det2)}</div></div>
        <div><div class="k">Sonuç</div><div class="v ${cCls}">${CLS_LABEL[cls]}</div></div>`;
    }

    $(el, '#r6a').addEventListener('input', (e) => { a = +e.target.value; draw(); });
    $(el, '#r6b').addEventListener('input', (e) => { b = +e.target.value; draw(); });
    $(el, '#r6c').addEventListener('input', (e) => { c = +e.target.value; draw(); });
    $(el, '#p6pre').querySelectorAll('button').forEach((btn) => (btn.onclick = () => {
      const [na, nb, nc] = btn.dataset.p.split(',').map(Number);
      a = na; b = nb; c = nc;
      $(el, '#r6a').value = String(a);
      $(el, '#r6b').value = String(b);
      $(el, '#r6c').value = String(c);
      draw();
    }));

    mountMcq($(el, '#m6'), step6TrapMcq());
    onResize(el, draw);
    draw();
  }

  /* ---------------- 7 · Ders notu örnekleri: 4.12, 4.13, 4.14 */
  function s7(el) {
    const sp = notesExSpecs();
    const mq = notesExMcqs();

    el.innerHTML = `${kick('Ders notu örnekleri')}<h2>Üç not örneğini sınıflandır</h2>
    <p>Adım 4'te <b>Örnek 4.11</b>'in (PM'ler 2, 2, 0) convex ama strict olmadığını gördük. Şimdi ders notundaki <b>4.12, 4.13 ve 4.14</b> örneklerini hesaplayıp sınıflandır.</p>

    <div class="cx-exbox">
      <h3>Örnek 4.12 · 3 değişken</h3>
      <p><b>f(x<sub>1</sub>, x<sub>2</sub>, x<sub>3</sub>) = ${fmtQuad(NOTES_EX.ex412.H)}</b></p>
      ${matHtml(NOTES_EX.ex412.H)}
      <p class="w-note">1. principal minor'lar köşegen elemanları: <b>2, 2, 4</b> (tümü &gt; 0). 3. satır/sütun silinince 2. PM = <b>3</b>.</p>
      <div id="q7a1"></div><div id="q7a2"></div><div id="m7a"></div>
    </div>

    <div class="cx-exbox">
      <h3>Örnek 4.13 · 3 değişken (leading minor yolu)</h3>
      <p><b>f(x<sub>1</sub>, x<sub>2</sub>, x<sub>3</sub>) = ${fmtQuad(NOTES_EX.ex413.H)}</b></p>
      ${matHtml(NOTES_EX.ex413.H)}
      <p class="w-note">1. leading principal minor <b>D<sub>1</sub> = −2 &lt; 0</b>. Blok köşegen yapıdan yararlanarak D<sub>2</sub> ve D<sub>3</sub>'ü bul:</p>
      <div id="q7b1"></div><div id="q7b2"></div><div id="m7b"></div>
    </div>

    <div class="cx-exbox">
      <h3>Örnek 4.14 · 2 değişken</h3>
      <p><b>f(x<sub>1</sub>, x<sub>2</sub>) = ${fmtQuad(NOTES_EX.ex414.H)}</b></p>
      ${matHtml(NOTES_EX.ex414.H)}
      <p class="w-note">1. principal minor'lar <b>2</b> ve <b>4</b> (&gt; 0).</p>
      <div id="q7c1"></div><div id="m7c"></div>
    </div>
    <div id="done7"></div>`;

    const st = { q: 0, m: 0 };
    const upd = () => {
      if (st.q === 5 && st.m === 3) {
        $(el, '#done7').innerHTML = '<div class="w-callout"><b>Üç not örneği de tamam!</b> Örnek 4.12 strictly convex, 4.13 strictly concave, 4.14 ne convex ne concave.</div>';
      }
    };
    mountQ($(el, '#q7a1'), sp.ex412[0], () => { st.q++; upd(); });
    mountQ($(el, '#q7a2'), sp.ex412[1], () => { st.q++; upd(); });
    mountQ($(el, '#q7b1'), sp.ex413[0], () => { st.q++; upd(); });
    mountQ($(el, '#q7b2'), sp.ex413[1], () => { st.q++; upd(); });
    mountQ($(el, '#q7c1'), sp.ex414[0], () => { st.q++; upd(); });

    const seenM = new Set();
    const markM = (id) => { if (!seenM.has(id)) { seenM.add(id); st.m++; upd(); } };
    mountMcq($(el, '#m7a'), mq.ex412, null, () => markM('a'));
    mountMcq($(el, '#m7b'), mq.ex413, null, () => markM('b'));
    mountMcq($(el, '#m7c'), mq.ex414, null, () => markM('c'));
  }

  /* ---------------- 8 · Saddle point (Örnek 4.15) ve convexity neden önemli (4.4.3) */
  function s8(el) {
    let deg = 0;
    let impMode = 'noncvx';

    el.innerHTML = `${kick('Durağan noktalar ve önem')}<h2>Saddle point ve "local = global" garantisi</h2>
    <p><b>Stationary point:</b> ∇f(a) = 0. Bu noktada H(a) <b>negative definite</b> ise local max, <b>positive definite</b> ise local min; ikisi de değilse <b>saddle point</b> olabilir. <b>Örnek 4.15:</b> f(x<sub>1</sub>, x<sub>2</sub>) = x<sub>1</sub><sup>2</sup> − 2x<sub>1</sub> − x<sub>2</sub><sup>2</sup> için ∇f = (2x<sub>1</sub> − 2, −2x<sub>2</sub>) = (0, 0) ⇒ <b>a = (1, 0)</b> ve H = [[2, 0], [0, −2]] (PM'ler 2, −2 ve −4; notlarda özetle 2 ve −4) ⇒ <b>saddle point</b>.</p>
    <div class="w-box">
      <div class="w-grid2">
        <div>
          <div class="w-note" style="margin-bottom:4px;text-align:center"><b>Eş-değer eğrileri · (1, 0) merkezli kesit</b></div>
          <svg class="w-chart" id="c8a" viewBox="0 0 320 300" role="img" aria-label="Örnek 4.15 saddle point eş-değer eğrileri"></svg>
        </div>
        <div>
          <div class="w-note" style="margin-bottom:4px;text-align:center"><b>Seçili yöndeki kesit g(t)</b></div>
          <svg class="w-chart" id="c8b" viewBox="0 0 320 300" role="img" aria-label="Saddle point yön kesiti"></svg>
        </div>
      </div>
      <label style="display:block;margin-top:8px;font-size:13.5px">Kesit açısı <b>θ = <span id="v8deg">0</span>°</b> (0°: x<sub>1</sub> yönü · 90°: x<sub>2</sub> yönü)
        <input type="range" id="r8deg" min="0" max="180" step="15" value="0" aria-label="saddle kesit açısı">
      </label>
      <div class="w-kpi" id="k8"></div>
    </div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <b>4.4.3 · Convexity neden bu kadar önemli?</b>
        <div class="w-seg" id="seg8">
          <button type="button" data-m="noncvx" class="on">Convex değil (tuzak)</button>
          <button type="button" data-m="ccv">Concave (max)</button>
          <button type="button" data-m="cvx">Convex (min)</button>
        </div>
      </div>
      <svg class="w-chart" id="c8c" viewBox="0 0 680 195" role="img" aria-label="Local ve global optimum karşılaştırması"></svg>
      <p class="w-note" id="n8c" style="margin-bottom:0"></p>
    </div>`;

    const svgA = $(el, '#c8a'), svgB = $(el, '#c8b'), svgC = $(el, '#c8c');

    function drawSaddle() {
      const rad = (deg * Math.PI) / 180;
      const dx = Math.cos(rad), dy = Math.sin(rad);
      const curv = dx * dx - dy * dy; // g(t) = -1 + curv * t^2
      $(el, '#v8deg').textContent = String(deg);

      // Sol: eş-değer eğrileri
      const pl = plane(svgA, { x: [-1, 3], y: [-2, 2], xt: 1, yt: 1, xl: 'x₁', yl: 'x₂', W: 320, narrow: 300 });
      let g = pl.axes();
      const f = (x, y) => (x - 1) * (x - 1) - 1 - y * y;
      [-0.2, 0.5, 1.5].forEach((lv) => { g += pl.segs(contour(f, lv, -1, 3, -2, 2, 42), 'stroke="var(--c-conf)" stroke-width="1.5"'); });
      [-1.8, -2.5, -3.5].forEach((lv) => { g += pl.segs(contour(f, lv, -1, 3, -2, 2, 42), 'stroke="var(--c-acc)" stroke-width="1.5" stroke-dasharray="5 3"'); });
      g += pl.segs(contour(f, -1, -1, 3, -2, 2, 42), 'stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="3 3"');
      // Kesit doğrusu
      const R = 1.65;
      g += `<line x1="${pl.X(1 - R * dx).toFixed(1)}" y1="${pl.Y(-R * dy).toFixed(1)}" x2="${pl.X(1 + R * dx).toFixed(1)}" y2="${pl.Y(R * dy).toFixed(1)}" stroke="var(--good)" stroke-width="2.6"/>`;
      g += pl.dot(1, 0, 'fill="var(--bad)" stroke="var(--card)" stroke-width="1.8"');
      g += `<text x="${(pl.X(1) + 12).toFixed(1)}" y="${(pl.Y(0) - 10).toFixed(1)}" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--bad)">(1, 0)</text>`;
      svgA.innerHTML = g;

      // Sağ: 1B kesit g(t) = -1 + curv * t^2
      const H = 260, W = fitW(svgB, H, 320, 300), L = 36, Rt = 16, Tp = 28, B = 32;
      const X = (t) => L + ((t + 1.5) / 3) * (W - L - Rt);
      const Y = (v) => H - B - ((v + 3.5) / 5.5) * (H - Tp - B);
      let gb = `<line x1="${L}" y1="${Y(-1).toFixed(1)}" x2="${W - Rt}" y2="${Y(-1).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/>`;
      gb += `<line x1="${X(0).toFixed(1)}" y1="${Tp}" x2="${X(0).toFixed(1)}" y2="${H - B}" stroke="var(--line)"/>`;
      gb += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.2"/>`;
      [-1, 0, 1].forEach((tv) => {
        gb += `<text x="${X(tv).toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${dec(tv)}</text>`;
      });
      const gf = (t) => -1 + curv * t * t;
      const col = Math.abs(curv) < 1e-4 ? 'var(--muted)' : curv > 0 ? 'var(--c-conf)' : 'var(--c-acc)';
      gb += `<polyline points="${curvePts(gf, -1.45, 1.45, X, Y, 80)}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
      gb += `<circle cx="${X(0).toFixed(1)}" cy="${Y(-1).toFixed(1)}" r="5" fill="var(--bad)" stroke="var(--card)" stroke-width="1.6"/>`;
      const desc = Math.abs(curv) < 1e-4 ? 'Düz çizgi (eğrilik = 0)'
        : curv > 0 ? 'Yukarı bakan çanak ⇒ bu yönde min' : 'Aşağı bakan kubbe ⇒ bu yönde max';
      gb += `<text x="${(W / 2).toFixed(1)}" y="16" text-anchor="middle" style="font-size:12px;font-weight:700;fill:${col}">${desc}</text>`;
      svgB.innerHTML = gb;

      const kTxt = Math.abs(curv) < 1e-4 ? 'Düz (0)' : curv > 0 ? 'Pozitif (çanak)' : 'Negatif (kubbe)';
      $(el, '#k8').innerHTML = `
        <div><div class="k">Kesit açısı θ</div><div class="v">${deg}°</div></div>
        <div><div class="k">g′′(0) = 2(cos²θ − sin²θ)</div><div class="v">${dec(2 * curv, 2)}</div></div>
        <div><div class="k">(1, 0) bu yönde</div><div class="v">${kTxt}</div></div>`;
    }

    function drawImp() {
      const H = 195, W = fitW(svgC, H), L = 28, Rt = 24, Tp = 26, B = 32;
      const X = (v) => L + (v / 10) * (W - L - Rt);
      const Y = (v) => H - B - (v / 6) * (H - Tp - B);
      let g = `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<rect x="${X(1).toFixed(1)}" y="${H - B - 5}" width="${(X(9) - X(1)).toFixed(1)}" height="5" fill="var(--good)" opacity="0.65" rx="2"/>`;
      g += `<text x="${((X(1) + X(9)) / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" style="font-size:11.5px;fill:var(--muted)">Convex feasible bölge S</text>`;

      if (impMode === 'noncvx') {
        const f = (x) => 1.8 + 1.5 * Math.exp(-0.7 * (x - 3) ** 2) + 3.1 * Math.exp(-0.8 * (x - 7.3) ** 2);
        g += `<polyline points="${curvePts(f, 1, 9, X, Y, 140)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
        const p1 = [X(3), Y(f(3))], p2 = [X(7.3), Y(f(7.3))];
        g += `<circle cx="${p1[0].toFixed(1)}" cy="${p1[1].toFixed(1)}" r="5" fill="var(--warn)" stroke="var(--card)" stroke-width="1.5"/>`;
        g += `<circle cx="${p2[0].toFixed(1)}" cy="${p2[1].toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.5"/>`;
        g += `<text x="${p1[0].toFixed(1)}" y="${(p1[1] - 10).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:11.5px;font-weight:700;fill:var(--warn)">local max</text>`;
        g += `<text x="${p2[0].toFixed(1)}" y="${(p2[1] - 10).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:11.5px;font-weight:700;fill:var(--good)">global max</text>`;
        $(el, '#n8c').textContent = 'Amaç concave değilse birden çok local max çıkabilir; türev tabanlı algoritma soldaki local tepeye takılıp global optimumu kaçırabilir.';
      } else if (impMode === 'ccv') {
        const f = (x) => 4.9 - 0.16 * (x - 5.4) ** 2;
        g += `<polyline points="${curvePts(f, 1, 9, X, Y, 120)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
        const p = [X(5.4), Y(f(5.4))];
        g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;
        g += `<text x="${p[0].toFixed(1)}" y="${(p[1] - 10).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--good)">local max = tek global max</text>`;
        $(el, '#n8c').textContent = 'Convex bölge + concave amaç (max): bulduğun her local max otomatik olarak global max\'tır. Strictly concave ise global max tektir.';
      } else {
        const f = (x) => 1.2 + 0.17 * (x - 4.6) ** 2;
        g += `<polyline points="${curvePts(f, 1, 9, X, Y, 120)}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>`;
        const p = [X(4.6), Y(f(4.6))];
        g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;
        g += `<text x="${p[0].toFixed(1)}" y="${(p[1] - 11).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-size:12px;font-weight:700;fill:var(--good)">local min = tek global min</text>`;
        $(el, '#n8c').textContent = 'Convex bölge + convex amaç (min): bulduğun her local min otomatik olarak global min\'dir. Strictly convex ise global min tektir.';
      }
      svgC.innerHTML = g;
    }

    $(el, '#r8deg').addEventListener('input', (e) => { deg = +e.target.value; drawSaddle(); });
    $(el, '#seg8').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      impMode = b.dataset.m;
      $(el, '#seg8').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      drawImp();
    }));

    const drawAll = () => { drawSaddle(); drawImp(); };
    onResize(el, drawAll);
    drawAll();
  }

  /* ---------------- 9 · Sıra sende: baştan sona kendin çöz */
  function s9(el, sc) {
    const T = sc.turn;
    const pmSp = turnPmSpecs(T);
    const clsQ = turnClassMcq(T);

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · Yeni problem (notlarda yok)' : 'Sıra sende · Yeni sayılar')}<h2>Hessian'dan sınıfa kendin çöz</h2>
    <div class="w-quote"><b>f(${Array.from({ length: T.n }, (_, i) => `x<sub>${i + 1}</sub>`).join(', ')}) = ${T.txt}</b> &nbsp; (S = R<sup>${T.n}</sup>${T.notInNotes ? ', notlarda yok' : ''})</div>
    <p><b>1)</b> Hessian matrisini doldur:</p>
    <div id="t9"></div>
    <p style="margin-top:14px"><b>2)</b> ${T.n === 2 ? '2. principal minor\'u' : '2. ve 3. principal minor\'ları'} hesapla (1. PM'ler köşegen elemanlarıdır):</p>
    ${qslots(pmSp.length)}
    <div id="m9"></div>
    <div id="done9"></div>`;

    const st = { tbl: false, q: 0, m: false };
    const upd = () => {
      if (st.tbl && st.q === pmSp.length && st.m) {
        const pmTxt = T.pm.map((lvl, k) => `${k + 1}. PM: ${lvl.map((m) => dec(m.val)).join(', ')}`).join(' · ');
        $(el, '#done9').innerHTML = `<div class="w-callout"><b>Çözüm tamam!</b> ${pmTxt} ⇒ <b>${CLS_LABEL[T.cls]}</b>.</div>`;
      }
    };
    mountTable($(el, '#t9'), hessianTable(T), () => { st.tbl = true; upd(); });
    chain(el, pmSp, () => { st.q = pmSp.length; upd(); });
    mountMcq($(el, '#m9'), clsQ, null, () => { st.m = true; upd(); });
  }

  /* ---------------- 10 · Özet ve tuzak testi */
  function s10(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Tek değişken mi, çok değişken mi?</b> Tek değişkende f′′(x) işaretine bak (≥ 0 convex, ≤ 0 concave; S üzerinde işaret değişiyorsa ikisi de değil).</li>
      <li><b>Hessian matrisini kur:</b> H<sub>ij</sub> = ∂<sup>2</sup>f / (∂x<sub>i</sub>∂x<sub>j</sub>). Kare terimin 2. türevi <b>2a</b>, çapraz teriminki doğrudan <b>b</b>'dir; doğrusal ve sabit terimler 0 olur.</li>
      <li><b>Principal minor'ları hesapla:</b> n − i satır ve aynı numaralı n − i sütunu silip determinant al (2×2'de 3, 3×3'te 7 minor).</li>
      <li><b>İşaret desenini kontrol et:</b> Tümü &gt; 0 ⇒ strictly convex; tümü ≥ 0 ⇒ convex. k. mertebe (−1)<sup>k</sup> işaretli (−, +, −, …) ⇒ strictly concave; 0'a izin verilirse concave. Semidefinite durumda <b>tüm</b> principal minor'ları kontrol et.</li>
      <li><b>Durağan nokta ve global garanti:</b> ∇f(a) = 0 iken H(a) negative definite ⇒ local max, positive definite ⇒ local min, indefinite ⇒ saddle point. Convex bölge + concave (max) veya convex (min) amaçta her local optimum global optimumdur (strict ise tek).</li>
    </ol></div>
    <div id="q10"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/convexity">🧮 Convexity alıştırması</a>
      <a class="btn ghost" href="#/t/4.4/kavram">✅ 4.4 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 61–68 (4.4 Convexity and Extreme Points).</p>`;

    mountQuiz($(el, '#q10'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10];

  function mount(host, o) {
    injectStyle('cx-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '4.4',
    title: 'Adım adım: Convexity, Concavity & Extreme Points',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      classifyH, pminorsNum, fmtQuad, subDet,
      EX47_SETS, inSet, checkSegmentInSet,
      CHORD_FNS, chordEval, ONE_VAR_CARDS,
      EX410_A, EX410_B, NOTES_EX,
      pmStepSpecs, notesExSpecs, notesExMcqs,
      hessianTable, turnPmSpecs, turnClassMcq, step6TrapMcq,
      genQuad, hessNotesProb, turnSeed0,
    },
  });
})();
