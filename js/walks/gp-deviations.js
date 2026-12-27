/* Adım adım interaktif anlatım — 3.0 Goal Programming ve Deviational Variables (ders notu s. 47–49).
   OR.registerWalk({ topic: '3.0', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Örnek 1 Priceler ve Örnek 2 Modified Priceler) + adım 7 için karışık yönlü pratik;
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Saf kısım Node'da test edilir: tests/walk-gp-deviations.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const F = OR.F;
  const ZERO = F(0);
  const {
    dec, num, clamp, trap, mcq, clipHalf,
    $, kick, injectStyle, mountQ, mountMcq, mountQuiz, mountTable,
    hatchDef, fitW, onResize, plane, drag, mountWalk,
  } = K;

  // ------------------------------------------------------------------ biçimlendirme (saf)
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const sv = (i, side) => `s<sub>${i}</sub><sup>${side === '-' ? '−' : '+'}</sup>`;
  const svTxt = (i, side) => `s${K.subs(i)}${side === '-' ? '⁻' : '⁺'}`;
  const linHtml = (a) => OR.util.linExpr(a);
  const fDec = (fr, p = 4) => dec(F(fr).toNumber(), p);
  const fNum = (fr) => F(fr).toNumber();
  const isNice = (fr, p = 2) => F(fr).isNice(p);
  const isHalf = (fr) => F(fr).mul(2).isInt();
  const dirSym = (d) => (d === 'ge' ? '≥' : d === 'le' ? '≤' : '=');
  const dirWord = (d) => (d === 'ge' ? 'en az' : d === 'le' ? 'en fazla' : 'tam olarak');
  const penSides = (d) => (d === 'ge' ? ['-'] : d === 'le' ? ['+'] : ['-', '+']);

  // ------------------------------------------------------------------ 2D kesin ağırlıklı GP çözücü (saf)
  /* İki karar değişkenli (x₁, x₂) ağırlıklı GP:
     goals: [{ a:[a1,a2], t, dir:'ge'|'le'|'eq', w, name, ... }]
     budget: { a:[b1,b2], b, w, name, ... } | null
     mode: 'hard' (bütçe kesin kısıt) | 'goal' (bütçe 4. hedef, aşım cezası wBudget) | 'none' */
  function evalPoint(pt, goals, budget, mode, wBudget) {
    const x1 = F(pt[0]);
    const x2 = F(pt[1]);
    let z = ZERO;
    const gOut = goals.map((G) => {
      const lhs = F(G.a[0]).mul(x1).add(F(G.a[1]).mul(x2));
      const diff = F(G.t).sub(lhs);
      const sm = diff.gt(0) ? diff : ZERO;
      const sp = diff.lt(0) ? diff.neg() : ZERO;
      const met = G.dir === 'ge' ? sm.isZero() : G.dir === 'le' ? sp.isZero() : sm.isZero() && sp.isZero();
      const pen = G.dir === 'ge' ? sm.mul(G.w) : G.dir === 'le' ? sp.mul(G.w) : sm.add(sp).mul(G.w);
      z = z.add(pen);
      return { lhs, sm, sp, met, pen };
    });
    let bOut = null;
    let bOk = true;
    if (budget) {
      const blhs = F(budget.a[0]).mul(x1).add(F(budget.a[1]).mul(x2));
      const bdiff = F(budget.b).sub(blhs);
      const bm = bdiff.gt(0) ? bdiff : ZERO;
      const bp = bdiff.lt(0) ? bdiff.neg() : ZERO;
      bOk = bp.isZero();
      const wb = wBudget != null ? F(wBudget) : F(budget.w != null ? budget.w : 1);
      const bPen = mode === 'goal' ? bp.mul(wb) : ZERO;
      z = z.add(bPen);
      bOut = { lhs: blhs, sm: bm, sp: bp, ok: bOk, pen: bPen, w: wb };
    }
    const feasible = x1.ge(0) && x2.ge(0) && (mode !== 'hard' || bOk);
    return { x: [x1, x2], goals: gOut, budget: bOut, z, feasible };
  }

  function intersectLines(L1, L2) {
    const det = L1[0].mul(L2[1]).sub(L1[1].mul(L2[0]));
    if (det.isZero()) return null;
    const x1 = L1[2].mul(L2[1]).sub(L1[1].mul(L2[2])).div(det);
    const x2 = L1[0].mul(L2[2]).sub(L1[2].mul(L2[0])).div(det);
    return [x1, x2];
  }

  function problemLines(goals, budget) {
    const lines = [
      [F(1), ZERO, ZERO],
      [ZERO, F(1), ZERO],
    ];
    goals.forEach((G) => lines.push([F(G.a[0]), F(G.a[1]), F(G.t)]));
    if (budget) lines.push([F(budget.a[0]), F(budget.a[1]), F(budget.b)]);
    return lines;
  }

  /* Bütün hedefleri ve bütçeyi hard constraint olarak yazan LP uygun mu? (Kesin Frac kontrolü) */
  function checkHardLPFeasible(goals, budget) {
    const lines = problemLines(goals, budget);
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const pt = intersectLines(lines[i], lines[j]);
        if (!pt || pt[0].lt(0) || pt[1].lt(0)) continue;
        const ev = evalPoint(pt, goals, budget, 'hard');
        if (ev.feasible && ev.goals.every((g) => g.met)) return true;
      }
    }
    return false;
  }

  /* 2D ağırlıklı GP kesin çözücü: tüm parça-doğrusal köşe adaylarında (doğru kesişimleri) z'yi değerlendirir. */
  function solveWeightedGP(goals, budget, mode, wBudget) {
    const lines = problemLines(goals, budget);
    const seen = new Set();
    let bestZ = null;
    let optima = [];
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const pt = intersectLines(lines[i], lines[j]);
        if (!pt || pt[0].lt(0) || pt[1].lt(0)) continue;
        const key = pt[0].key() + ',' + pt[1].key();
        if (seen.has(key)) continue;
        seen.add(key);
        const ev = evalPoint(pt, goals, budget, mode, wBudget);
        if (!ev.feasible) continue;
        if (!bestZ || ev.z.lt(bestZ)) {
          bestZ = ev.z;
          optima = [ev];
        } else if (ev.z.eq(bestZ)) {
          optima.push(ev);
        }
      }
    }
    if (!optima.length) return null;
    return {
      z: bestZ,
      x: optima[0].x,
      eval: optima[0],
      optima,
      unique: optima.length === 1,
    };
  }

  function packEval(ev) {
    return {
      x: [fNum(ev.x[0]), fNum(ev.x[1])],
      xKey: [ev.x[0].key(), ev.x[1].key()],
      goals: ev.goals.map((g) => ({
        lhs: fNum(g.lhs), sm: fNum(g.sm), sp: fNum(g.sp), met: g.met, pen: fNum(g.pen),
        smKey: g.sm.key(), spKey: g.sp.key(),
      })),
      budget: ev.budget ? {
        lhs: fNum(ev.budget.lhs), sm: fNum(ev.budget.sm), sp: fNum(ev.budget.sp),
        ok: ev.budget.ok, pen: fNum(ev.budget.pen), w: fNum(ev.budget.w),
        smKey: ev.budget.sm.key(), spKey: ev.budget.sp.key(),
      } : null,
      z: fNum(ev.z),
      zKey: ev.z.key(),
      feasible: ev.feasible,
    };
  }

  function packOpt(opt) {
    return {
      z: fNum(opt.z),
      zKey: opt.z.key(),
      x: [fNum(opt.x[0]), fNum(opt.x[1])],
      xKey: [opt.x[0].key(), opt.x[1].key()],
      eval: packEval(opt.eval),
      unique: opt.unique,
    };
  }

  // ------------------------------------------------------------------ senaryo: varsayılan (Priceler) ve rastgele
  function notesMain() {
    const goals = [
      { name: 'HIM', full: 'HIM (yüksek gelirli erkek)', unit: 'milyon', a: [7, 3], t: 40, dir: 'ge', w: 200 },
      { name: 'LIP', full: 'LIP (düşük gelirli)', unit: 'milyon', a: [10, 5], t: 60, dir: 'ge', w: 100 },
      { name: 'HIW', full: 'HIW (yüksek gelirli kadın)', unit: 'milyon', a: [5, 4], t: 35, dir: 'ge', w: 50 },
    ];
    const budget = { name: 'Bütçe', unit: 'bin $', a: [100, 60], b: 600, w: 1 };
    const hardOpt = packOpt(solveWeightedGP(goals, budget, 'hard'));
    const goalOpt = packOpt(solveWeightedGP(goals, budget, 'goal', 1));
    const lpFeasible = checkHardLPFeasible(goals, budget);
    return {
      notes: true,
      vNames: ['futbol maçı reklamı (dk)', 'soap opera reklamı (dk)'],
      vShort: ['Futbol', 'Soap Opera'],
      goals,
      budget,
      hardOpt,
      goalOpt,
      lpFeasible,
      startPt: [3, 3],
      plotMax: [8, 14],
      sliderStep: 0.25,
    };
  }

  function genMain(r) {
    const BUDGETS = [
      { a: [100, 60], b: 600 },
      { a: [80, 50], b: 400 },
      { a: [100, 50], b: 500 },
      { a: [120, 60], b: 600 },
      { a: [90, 60], b: 540 },
      { a: [80, 40], b: 480 },
      { a: [100, 80], b: 800 },
    ];
    const WEIGHTS = [
      [200, 100, 50],
      [180, 90, 40],
      [160, 80, 40],
      [150, 100, 50],
      [240, 120, 60],
      [120, 80, 40],
    ];
    for (let tries = 0; tries < 5000; tries++) {
      const bSpec = r.pick(BUDGETS);
      const budget = { name: 'Bütçe', unit: 'bin $', a: bSpec.a.slice(), b: bSpec.b, w: 1 };
      const bx = budget.b / budget.a[0];
      const by = budget.b / budget.a[1];
      const W = r.pick(WEIGHTS);
      const gMeta = [
        { name: 'HIM', full: 'HIM (yüksek gelirli erkek)', unit: 'milyon' },
        { name: 'LIP', full: 'LIP (düşük gelirli)', unit: 'milyon' },
        { name: 'HIW', full: 'HIW (yüksek gelirli kadın)', unit: 'milyon' },
      ];
      const goals = [];
      let badSlope = false;
      for (let g = 0; g < 3; g++) {
        const a1 = r.int(3, 10);
        const a2 = r.int(2, 8);
        const mid = a1 * (bx * 0.55) + a2 * (by * 0.55);
        const t = Math.max(15, Math.round((mid * r.pick([0.95, 1.0, 1.05, 1.1, 1.15])) / 5) * 5);
        goals.push(Object.assign({}, gMeta[g], { a: [a1, a2], t, dir: 'ge', w: W[g] }));
      }
      for (let i = 0; i < 3; i++) {
        for (let j = i + 1; j < 3; j++) {
          if (goals[i].a[0] * goals[j].a[1] === goals[i].a[1] * goals[j].a[0]) badSlope = true;
        }
      }
      if (badSlope) continue;
      if (checkHardLPFeasible(goals, budget)) continue;

      const hardOpt = solveWeightedGP(goals, budget, 'hard');
      if (!hardOpt || !hardOpt.unique || !hardOpt.z.gt(0)) continue;
      if (!isHalf(hardOpt.x[0]) || !isHalf(hardOpt.x[1]) || !isNice(hardOpt.z)) continue;
      if (hardOpt.x[0].isZero() && hardOpt.x[1].isZero()) continue;

      const hOver = hardOpt.eval.goals.filter((g) => g.sp.gt(0) && isNice(g.sp));
      const hUnder = hardOpt.eval.goals.filter((g) => g.sm.gt(0) && isNice(g.sm));
      if (!hOver.length || !hUnder.length) continue;

      const goalOpt = solveWeightedGP(goals, budget, 'goal', 1);
      if (!goalOpt || !goalOpt.unique) continue;
      if (!goalOpt.z.lt(hardOpt.z)) continue;
      if (!goalOpt.eval.budget.sp.gt(0)) continue;
      if (!goalOpt.eval.goals.every((g) => g.met)) continue;

      const hx = fNum(hardOpt.x[0]), hy = fNum(hardOpt.x[1]);
      const gx = fNum(goalOpt.x[0]), gy = fNum(goalOpt.x[1]);
      if (Math.hypot(hx - gx, hy - gy) < 1.0) continue;

      const plotX = Math.max(8, Math.ceil((Math.max(bx, gx, hx) + 1.5) / 2) * 2);
      const plotY = Math.max(10, Math.ceil((Math.max(by, gy, hy) + 2) / 2) * 2);
      if (plotX > 14 || plotY > 18) continue;

      // Yüksek bütçe cezasında optimum tekrar hard çözüme yaklaşmalı
      const hiW = solveWeightedGP(goals, budget, 'goal', 25);
      if (!hiW || !hiW.z.gt(goalOpt.z)) continue;

      // Başlangıç noktası: bütçe içinde ama optimal değil
      let startPt = [Math.max(1, Math.floor(bx / 2)), Math.max(1, Math.floor(by / 3))];
      const stEv = evalPoint(startPt, goals, budget, 'hard');
      if (!stEv.feasible || stEv.z.eq(hardOpt.z)) startPt = [1, 1];
      if (!evalPoint(startPt, goals, budget, 'hard').feasible) continue;

      return {
        notes: false,
        vNames: ['futbol maçı reklamı (dk)', 'soap opera reklamı (dk)'],
        vShort: ['Futbol', 'Soap Opera'],
        goals,
        budget,
        hardOpt: packOpt(hardOpt),
        goalOpt: packOpt(goalOpt),
        lpFeasible: false,
        startPt,
        plotMax: [plotX, plotY],
        sliderStep: 0.25,
      };
    }
    throw new Error('GP senaryo üretilemedi');
  }

  // ------------------------------------------------------------------ adım 7 ("Sıra sende") üreticisi (saf)
  function buildTurnObjMcq(rs, goals) {
    const term = (g, flip) => {
      const G = goals[g];
      if (G.dir === 'eq') return `${G.w}(${sv(g + 1, '-')} + ${sv(g + 1, '+')})`;
      const s = flip ? (G.dir === 'ge' ? '+' : '-') : (G.dir === 'ge' ? '-' : '+');
      return `${G.w}${sv(g + 1, s)}`;
    };
    const rightStr = `min z = ${[0, 1, 2].map((g) => term(g, false)).join(' + ')}`;
    const flipStr = `min z = ${[0, 1, 2].map((g) => term(g, true)).join(' + ')}`;
    const maxStr = `max z = ${[0, 1, 2].map((g) => term(g, false)).join(' + ')}`;
    const subEqStr = `min z = ${[0, 1, 2].map((g) => {
      const G = goals[g];
      if (G.dir === 'eq') return `${G.w}(${sv(g + 1, '-')} − ${sv(g + 1, '+')})`;
      return term(g, false);
    }).join(' + ')}`;

    const eqIdx = goals.findIndex((g) => g.dir === 'eq');
    return mcq(
      rs,
      'Bu üç hedef için doğru <b>amaç fonksiyonu</b> hangisidir?',
      [rightStr, flipStr, maxStr, subEqStr],
      0,
      `Her hedef yönüne göre cezalı sapma seçilir ("en az" → s<sup>−</sup>, "en fazla" → s<sup>+</sup>, "tam olarak" → s<sup>−</sup> + s<sup>+</sup>) ve toplam ceza <b>minimize</b> edilir: <b>${rightStr}</b>.`,
      {
        1: 'Sapma yönleri ters alınmış: "en az" hedefte s<sup>−</sup>, "en fazla" hedefte s<sup>+</sup> cezalandırılmalıdır.',
        2: 'Goal programming sapmaları küçültmeye çalışır; amaç fonksiyonu daima <b>min</b> olmalıdır, max değil.',
        3: `Goal ${eqIdx + 1} "tam olarak" hedefidir; iki sapmanın farkı (${sv(eqIdx + 1, '-')} − ${sv(eqIdx + 1, '+')}) yazılmaz, ikisi de pozitif katsayıyla <b>toplanır</b>.`,
      }
    );
  }

  function makeTurn(goals, cand, rs, notInNotes) {
    const ev = evalPoint(cand, goals, null, 'none');
    let zAll = 0;
    let zFlip = 0;
    let zUnw = 0;
    goals.forEach((G, i) => {
      const sm = fNum(ev.goals[i].sm);
      const sp = fNum(ev.goals[i].sp);
      zAll += G.w * (sm + sp);
      if (G.dir === 'ge') {
        zFlip += G.w * sp;
        zUnw += sm;
      } else if (G.dir === 'le') {
        zFlip += G.w * sm;
        zUnw += sp;
      } else {
        zFlip += G.w * (sm + sp);
        zUnw += sm + sp;
      }
    });
    return {
      notInNotes: !!notInNotes,
      vNames: ['kase sayısı', 'kupa sayısı'],
      goals,
      cand,
      eval: packEval(ev),
      z: fNum(ev.z),
      zAll,
      zFlip,
      zUnw,
      objMcq: buildTurnObjMcq(rs, goals),
    };
  }

  function turnSeed0(rs) {
    const goals = [
      { name: 'İşgücü', unit: 'saat', a: [2, 3], t: 30, dir: 'ge', w: 10 },
      { name: 'Kil', unit: 'kg', a: [4, 2], t: 36, dir: 'le', w: 8 },
      { name: 'Kâr', unit: 'bin TL', a: [5, 4], t: 45, dir: 'eq', w: 15 },
    ];
    return makeTurn(goals, [6, 5], rs, true);
  }

  function genTurn(r, rs) {
    const META = [
      { name: 'İşgücü', unit: 'saat' },
      { name: 'Kil', unit: 'kg' },
      { name: 'Kâr', unit: 'bin TL' },
    ];
    for (let tries = 0; tries < 2000; tries++) {
      const dirs = r.shuffle(['ge', 'le', 'eq']);
      const ws = r.shuffle([5, 8, 10, 12, 15, 20, 25]).slice(0, 3);
      const cand = [r.int(2, 7), r.int(2, 7)];
      const goals = [];
      let unpenPos = false;
      let penPos = false;
      for (let i = 0; i < 3; i++) {
        const a = [r.int(2, 6), r.int(2, 6)];
        const lhs = a[0] * cand[0] + a[1] * cand[1];
        const delta = r.int(2, 8);
        let under;
        if (dirs[i] === 'ge') under = r.chance(0.6);
        else if (dirs[i] === 'le') under = r.chance(0.55);
        else under = r.chance(0.5);
        const t = under ? lhs + delta : lhs - delta;
        if (t < 10) continue;
        if ((dirs[i] === 'ge' && !under) || (dirs[i] === 'le' && under)) unpenPos = true;
        if ((dirs[i] === 'ge' && under) || (dirs[i] === 'le' && !under)) penPos = true;
        goals.push(Object.assign({}, META[i], { a, t, dir: dirs[i], w: ws[i] }));
      }
      if (goals.length < 3 || !unpenPos || !penPos) continue;
      const T = makeTurn(goals, cand, rs, false);
      if (T.z <= 0) continue;
      if (T.zAll === T.z || T.zFlip === T.z || T.zUnw === T.z) continue;
      return T;
    }
    throw new Error('GP sıra sende üretilemedi');
  }

  // ------------------------------------------------------------------ adım 1, 3, 4, 6, 8 soruları (saf)
  function genStepMcqs(r, rs, def, M) {
    // Adım 1 MCQ: neden GP gerekir?
    const s1Mcq = mcq(
      rs,
      'Üç hedefi ve bütçeyi normal LP kısıtı olarak yazarsak (z = 0x<sub>1</sub> + 0x<sub>2</sub>) bu LP için ne söylenir?',
      [
        'Infeasible: bütçeyi sağlayan hiçbir nokta üç hedefi birden karşılamaz',
        `Tek optimal nokta (${dec(M.hardOpt.x[0], 2)}, ${dec(M.hardOpt.x[1], 2)}) tüm hedefleri tam karşılar`,
        'Unbounded: reklam dakikaları sınırsız büyüyebilir',
        'Alternatif optimumlar vardır: bütçe üçgeni içinde birden fazla nokta tüm hedefleri sağlar',
      ],
      0,
      'Bütçe üçgeni ile "üç hedefi birden karşılayan bölge" kesişmez; yani klasik LP <b>infeasible</b> olur. Bu yüzden hedefler esnetilir ve karşılanmamanın cezası (penalty) minimize edilir.',
      {
        1: `(${dec(M.hardOpt.x[0], 2)}, ${dec(M.hardOpt.x[1], 2)}) noktası bütçe içinde en iyi uzlaşmadır ama üç hedefi birden karşılamaz (en az bir hedefte açık kalır).`,
        2: `Bütçe kısıtı (${linHtml(M.budget.a)} ≤ ${M.budget.b}) değişkenleri üstten sınırlar; bölge sınırlıdır.`,
        3: 'Grafikte bütçe içi bölge ile üç hedefin birden sağlandığı bölge ayrıktır; ortak tek bir nokta bile yoktur.',
      }
    );

    // Adım 3 MCQ: Goal constraint biçimi
    const gi = def ? 2 : r.int(0, 2);
    const G = M.goals[gi];
    const ex = linHtml(G.a);
    const s3Mcq = mcq(
      rs,
      `<b>Goal ${gi + 1} (${G.name})</b>: "${ex} en az ${G.t} ${G.unit}" hedefinin doğru <b>goal constraint</b>'i hangisidir?`,
      [
        `${ex} + ${sv(gi + 1, '-')} − ${sv(gi + 1, '+')} = ${G.t}`,
        `${ex} − ${sv(gi + 1, '-')} + ${sv(gi + 1, '+')} = ${G.t}`,
        `${ex} + ${sv(gi + 1, '-')} − ${sv(gi + 1, '+')} ≥ ${G.t}`,
        `${ex} + ${sv(gi + 1, '-')} = ${G.t}`,
      ],
      0,
      `Goal constraint her zaman <b>eşitlik</b>tir: eksik kalınırsa ${sv(gi + 1, '-')} eklenir (+), aşılırsa ${sv(gi + 1, '+')} çıkarılır (−). "En az" bilgisi kısıtta değil amaç fonksiyonunda kullanılır.`,
      {
        1: `İşaretler ters! Hedefin altında kalınca ${sv(gi + 1, '-')} sol tarafa <b>eklenmeli</b>, aşınca ${sv(gi + 1, '+')} <b>çıkarılmalı</b>dır.`,
        2: 'Goal programming\'in temel fikri eşitsizliği <b>eşitliğe (=)</b> çevirmektir; iki sapma da varken ≥ bırakılmaz.',
        3: `Sadece ${sv(gi + 1, '-')} yazılırsa hedefin aşılmasına izin verilmemiş olur; aşım için − ${sv(gi + 1, '+')} de gerekir.`,
      },
      { optw: 220 }
    );

    // Adım 4 kartları (3.1 kuralı)
    const tGe = def ? 40 : r.pick([30, 45, 50, 60]);
    const tLe = def ? 600 : r.pick([400, 500, 700, 800]);
    const tEq = def ? 50 : r.pick([25, 40, 60, 80]);
    const s4Cards = [
      {
        id: 'ge',
        title: 'Hedef A · "En az"',
        desc: `Reklamlar <b>en az ${tGe} milyon</b> HIM tarafından görülmeli.`,
        ans: 'm',
        ok: 'Altında kalmak (değer < hedef) başarısızlıktır → amaçta <b>s<sub>i</sub><sup>−</sup></b> cezalanır.',
        why: {
          p: 'Tuzak! s<sub>i</sub><sup>+</sup> hedefi <b>aşmayı</b> ölçer. "En az" hedefte hedefi aşmak iyi bir şeydir, cezalanmaz.',
          b: 'Hedefi aşmak burada sorun değil; yalnızca hedefin altında kalmak cezalanır.',
        },
      },
      {
        id: 'le',
        title: 'Hedef B · "En fazla"',
        desc: `Reklam harcaması <b>en fazla ${tLe} bin $</b> olmalı.`,
        ans: 'p',
        ok: 'Hedefi aşmak (değer > hedef) başarısızlıktır → amaçta <b>s<sub>i</sub><sup>+</sup></b> cezalanır.',
        why: {
          m: 's<sub>i</sub><sup>−</sup> bütçenin <b>altında kalmayı</b> (tasarrufu) ölçer; bütçede kötü olan aşmaktır.',
          b: 'Bütçenin altında kalmak istenmeyen bir durum değil; yalnızca bütçeyi aşmak cezalanır.',
        },
      },
      {
        id: 'eq',
        title: 'Hedef C · "Tam olarak"',
        desc: `Günlük üretim <b>tam olarak ${tEq} birim</b> olmalı (ne eksik ne fazla).`,
        ans: 'b',
        ok: 'Hem altında kalmak hem aşmak istenmiyor → amaçta <b>s<sub>i</sub><sup>−</sup> ve s<sub>i</sub><sup>+</sup></b> birlikte cezalanır.',
        why: {
          m: 'Yalnız s<sub>i</sub><sup>−</sup> cezalanırsa hedefin üstüne çıkmak cezasız kalır; burada aşım da istenmiyor.',
          p: 'Yalnız s<sub>i</sub><sup>+</sup> cezalanırsa hedefin altında kalmak cezasız kalır; burada eksik de istenmiyor.',
        },
      },
    ];

    const s4Mcq = mcq(
      rs,
      'Bir hedefin <b>tam olarak</b> tutturulması istendiğinde amaç fonksiyonuna neden <code>s<sub>i</sub><sup>−</sup> − s<sub>i</sub><sup>+</sup></code> yazılmaz?',
      [
        'Çünkü min probleminde s<sub>i</sub><sup>+</sup> büyüdükçe amaç değeri küçülür (negatifleşir); her iki sapma da pozitif katsayıyla toplanmalıdır',
        'Çünkü s<sub>i</sub><sup>+</sup> her zaman sıfır olduğu için terim anlamsız olur',
        'Çünkü "tam olarak" hedeflerde sapma değişkeni kullanılmaz, hard constraint yazılır',
        'Çünkü GP bir maksimizasyon problemidir',
      ],
      0,
      'GP bir <b>min</b> problemidir. Eksi işaretle −s<sub>i</sub><sup>+</sup> yazılırsa çözücü hedefi sınırsız aşarak z\'yi küçültmeye çalışır. Doğrusu <b>w<sup>−</sup>s<sub>i</sub><sup>−</sup> + w<sup>+</sup>s<sub>i</sub><sup>+</sup></b> toplamıdır.',
      {
        1: 's<sub>i</sub><sup>+</sup> sıfır olmak zorunda değildir; hedef aşıldığında pozitif değer alır.',
        2: 'Tam olarak tutturulmak istenen bir goal de eşitliğe çevrilir (+ s<sub>i</sub><sup>−</sup> − s<sub>i</sub><sup>+</sup> = hedef) ve her iki sapma cezalandırılır.',
        3: 'GP sapmaları küçültmeyi amaçlar, bu yüzden her zaman <b>min</b> problemidir.',
      }
    );

    // Adım 6 MCQ: Bütçe goal olunca
    const s6Mcq = mcq(
      rs,
      'Bütçe kısıtı hard constraint yerine <b>goal</b> yapıldığında (aşım cezası 1) toplam ceza z neden düşer ve bütçenin hangi sapması amaca girer?',
      [
        `Feasible bölge genişler; bütçeyi biraz aşmak (${sv(4, '+')}) yüksek reklam cezasından ucuzdur`,
        `Feasible bölge daralır; bütçenin altında kalmak (${sv(4, '-')}) cezalandırılır`,
        `Feasible bölge değişmez; yalnızca amaç fonksiyonuna ${sv(4, '+')} eklenir`,
        `Bütçe artık hiç dikkate alınmaz; amaçta ${sv(4, '-')} ve ${sv(4, '+')} yer almaz`,
      ],
      0,
      `Hard constraint kaldırılıp goal yapılınca bütçe doğrusunun ötesi de <b>feasible</b> olur. Aşım (${sv(4, '+')}) birim başına 1 ceza getirir; bu, reklam hedeflerindeki yüksek cezalardan ucuz olduğundan z değeri ${dec(M.hardOpt.z, 2)} seviyesinden ${dec(M.goalOpt.z, 4)} seviyesine düşer.`,
      {
        1: `Bir hard constraint'i gevşetip goal yapmak feasible bölgeyi daraltmaz, <b>genişletir</b>; ayrıca bütçede cezalanan ${sv(4, '+')} aşımıdır.`,
        2: 'Bütçe sınırı artık geçilebilir olduğu için feasible bölge genişler (tüm x<sub>1</sub>, x<sub>2</sub> ≥ 0 bölgesi olur).',
        3: `Bütçe hâlâ bir goal constraint olarak modeldedir ve aşımı ${sv(4, '+')} amaçta cezalandırılır.`,
      }
    );

    return { s1Mcq, s3Mcq, s4Cards, s4Mcq, s6Mcq };
  }

  function genQuiz(r, rs, def, M) {
    // 1) Goal constraint işaretleri
    const g1 = def ? M.goals[0] : M.goals[r.int(0, 2)];
    const ex1 = linHtml(g1.a);
    const q1 = mcq(
      rs,
      `"${ex1} en fazla ${g1.t}" hedefi için doğru <b>goal constraint</b> hangisidir?`,
      [
        `${ex1} + ${sv(1, '-')} − ${sv(1, '+')} = ${g1.t}`,
        `${ex1} − ${sv(1, '-')} + ${sv(1, '+')} = ${g1.t}`,
        `${ex1} + ${sv(1, '+')} = ${g1.t}`,
        `${ex1} + ${sv(1, '-')} − ${sv(1, '+')} ≤ ${g1.t}`,
      ],
      0,
      `Hedefin yönü "en fazla" olsa bile goal constraint <b>daima</b> ${ex1} + ${sv(1, '-')} − ${sv(1, '+')} = ${g1.t} biçimindedir. "En fazla" bilgisi amaçta ${sv(1, '+')} cezalanarak verilir.`,
      {
        1: `İşaretler ters: eksik kalınca ${sv(1, '-')} eklenir (+), aşınca ${sv(1, '+')} çıkarılır (−).`,
        2: `Sadece + ${sv(1, '+')} yazmak hem eksik sapmayı yok sayar hem de ${sv(1, '+')} işaretini ters yapar.`,
        3: 'Goal constraint eşitsizlik değil, <b>eşitlik (=)</b> olmak zorundadır.',
      },
      { optw: 220 }
    );

    // 2) Hangi sapma cezalanır? (3.1 kuralı)
    const kind2 = def ? 'le' : r.pick(['ge', 'le', 'eq']);
    const q2Map = {
      ge: {
        txt: 'elde edilen değer hedeften <b>küçük</b> olduğunda (en az hedefi)',
        ans: 0,
        ex: 'Notlar 3.1: Değer hedeften küçükse başarısızlık oluşuyorsa amaç fonksiyonunda <b>s<sub>i</sub><sup>−</sup></b> yer alır.',
        why: {
          1: 's<sub>i</sub><sup>+</sup> hedefin aşılmasını ölçer; "en az" hedefte aşmak sorun değildir.',
          2: 'Her iki sapma yalnız "tam olarak" hedeflerde birlikte cezalanır.',
          3: 'Goal\'ler sapma değişkeniyle esnetilir; hard constraint yapılırsa LP infeasible olabilir.',
        },
      },
      le: {
        txt: 'elde edilen değer hedeften <b>büyük</b> olduğunda (en fazla hedefi)',
        ans: 1,
        ex: 'Notlar 3.1: Değer hedeften büyükse başarısızlık oluşuyorsa amaç fonksiyonunda <b>s<sub>i</sub><sup>+</sup></b> yer alır (ör. Modified Priceler bütçe aşımı s<sub>4</sub><sup>+</sup>).',
        why: {
          0: 's<sub>i</sub><sup>−</sup> hedefin altında kalmayı ölçer; "en fazla" hedefte altında kalmak sorun değildir.',
          2: 'Her iki sapma yalnız "tam olarak" hedeflerde birlikte cezalanır.',
          3: 'Bütçe gibi bir hedef esnetildiğinde hard constraint değil goal constraint olarak yazılır.',
        },
      },
      eq: {
        txt: 'hem hedefin <b>altında kalma</b> hem de <b>aşma</b> cezalandırıldığında (tam hedefi)',
        ans: 2,
        ex: 'Notlar 3.1: Hedefi tam tutturmak istiyor ve iki yönde de ceza veriyorsak amaç fonksiyonunda <b>hem s<sub>i</sub><sup>−</sup> hem s<sub>i</sub><sup>+</sup></b> toplanarak yer alır.',
        why: {
          0: 'Yalnız s<sub>i</sub><sup>−</sup> yazılırsa hedefi aşmak cezasız kalır.',
          1: 'Yalnız s<sub>i</sub><sup>+</sup> yazılırsa hedefin altında kalmak cezasız kalır.',
          3: 'Eşitlik goal\'ü de deviational variable alır; hard constraint yapılırsa çözüm bulunamayabilir.',
        },
      },
    };
    const m2 = q2Map[kind2];
    const q2 = mcq(
      rs,
      `Bir goal'de başarısızlık ${m2.txt} ortaya çıkıyorsa amaç fonksiyonunda hangi sapma yer alır?`,
      ['Yalnızca s<sub>i</sub><sup>−</sup>', 'Yalnızca s<sub>i</sub><sup>+</sup>', 'Hem s<sub>i</sub><sup>−</sup> hem s<sub>i</sub><sup>+</sup>', 'Hiçbiri; sapma eklenmeden hard constraint yazılır'],
      m2.ans,
      m2.ex,
      m2.why,
      { optw: 220 }
    );

    // 3) En az biri 0 kuralı
    const lhs3 = def ? 30 : r.pick([24, 28, 30, 32]);
    const t3 = lhs3 + (def ? 5 : r.pick([4, 5, 6, 8]));
    const d3 = t3 - lhs3;
    const extra3 = def ? 2 : r.pick([2, 3, 4]);
    const q3 = mcq(
      rs,
      `Bir goal constraint'te sol taraf <b>${lhs3}</b>, hedef <b>${t3}</b>. Eşitliği sağlayan <code>${sv(3, '-')} = ${d3 + extra3}, ${sv(3, '+')} = ${extra3}</code> çifti neden optimal GP çözümünde yer almaz?`,
      [
        `Bir goal constraint'te ${sv(3, '-')} ve ${sv(3, '+')} değişkenlerinden en az biri 0 olmalıdır (${sv(3, '-')} = ${d3}, ${sv(3, '+')} = 0); ikisi de pozitifse gereksiz ceza ödenir`,
        `Çünkü ${lhs3} + ${d3 + extra3} − ${extra3} toplamı ${t3} değerine eşit değildir`,
        `Çünkü ${sv(3, '+')} hiçbir zaman sıfırdan büyük olamaz`,
        `Çünkü sapma değişkenleri negatif değer de alabilir`,
      ],
      0,
      `Notlar: "At least one or both deviational variables in a goal constraint must equal zero." Aynı anda hem eksik hem fazla olmak anlamsızdır ve simplex'te iki sütun lineer bağımlıdır; doğru değerler ${sv(3, '-')} = ${d3}, ${sv(3, '+')} = 0.`,
      {
        1: `Aritmetik olarak ${lhs3} + ${d3 + extra3} − ${extra3} = ${t3} tutar; sorun eşitlik değil, ikisinin birden pozitif olmasıdır.`,
        2: `Hedef aşıldığında ${sv(3, '+')} pozitif olur (ve o zaman ${sv(3, '-')} = 0 olur).`,
        3: 'Tüm deviational variable\'lar negatif olamaz (≥ 0).',
      }
    );

    // 4) Hard constraint vs Goal constraint
    const q4 = mcq(
      rs,
      'Aşağıdaki ifadelerden hangisi <b>hard constraint</b> ile <b>goal constraint</b> farkını doğru açıklar?',
      [
        'Hard constraint kesinlikle ihlal edilemez ve sapma değişkeni almaz; goal constraint esnektir ve sapma değişkenleriyle eşitliğe çevrilir',
        'Hard constraint de s<sub>i</sub><sup>−</sup> ve s<sub>i</sub><sup>+</sup> alır ama amaç fonksiyonuna girmez',
        'Hard constraint\'i goal constraint\'e çevirmek optimal ceza değerini her zaman artırır',
        'Goal programming modelinde hiçbir hard constraint bulunamaz',
      ],
      0,
      'Örnek 1 (Priceler) modelinde bütçe (100x<sub>1</sub> + 60x<sub>2</sub> ≤ 600) bir <b>hard constraint</b> olarak yazılır: sapma almaz ve aşılamaz. Örnek 2\'de goal yapılınca sapma alır, bölge genişler ve optimal ceza z artmaz (genellikle düşer).',
      {
        1: 'Hard constraint\'e s<sub>i</sub><sup>−</sup>, s<sub>i</sub><sup>+</sup> eklenirse kısıt ihlal edilebilir hâle gelir; hard constraint normal LP eşitsizliği olarak kalır.',
        2: 'Bir kısıtı gevşetip goal yapmak feasible bölgeyi büyütür; dolayısıyla optimal min z artamaz (ya düşer ya aynı kalır).',
        3: 'Örnek 1 (Priceler) modelinde üç goal constraint\'in yanında bir hard constraint (bütçe) vardır.',
      }
    );

    // 5) Somut noktada ceza hesabı + min yönü
    const g5 = M.goals[1]; // LIP: 10x1 + 5x2 >= 60, w = 100
    let x1v = 4, x2v = 2;
    if (!def) {
      for (let t = 0; t < 50; t++) {
        const c1 = r.int(1, 6), c2 = r.int(1, 6);
        const cv = g5.a[0] * c1 + g5.a[1] * c2;
        const cd = Math.abs(g5.t - cv);
        if (cd > 0 && cd !== cv) { x1v = c1; x2v = c2; break; }
      }
    }
    const v5 = g5.a[0] * x1v + g5.a[1] * x2v;
    const under5 = v5 < g5.t;
    const diff5 = Math.abs(g5.t - v5);
    const pen5 = under5 ? diff5 * g5.w : 0;
    const q5 = under5
      ? mcq(
        rs,
        `${g5.name} hedefi: <b>${linHtml(g5.a)} ≥ ${g5.t}</b> (eksik her birim için ceza <b>${g5.w}</b>). Aday çözüm x<sub>1</sub> = ${x1v}, x<sub>2</sub> = ${x2v} için ${sv(2, '-')} ve bu hedeften gelen ceza nedir?`,
        [
          `${sv(2, '-')} = ${diff5}, ceza = ${pen5}`,
          `${sv(2, '+')} = ${diff5}, ceza = ${pen5}`,
          `${sv(2, '-')} = ${diff5}, ceza = 0`,
          `${sv(2, '-')} = ${v5}, ceza = ${v5 * g5.w}`,
        ],
        0,
        `${linHtml(g5.a)} = ${v5} &lt; ${g5.t} ⇒ hedef ${diff5} eksik kaldı: ${sv(2, '-')} = ${diff5}, ${sv(2, '+')} = 0. Ceza = ${g5.w} × ${diff5} = <b>${pen5}</b>.`,
        {
          1: `Değer (${v5}) hedefin (${g5.t}) altında kaldığı için bu bir aşım değil, eksikliktir.`,
          2: '"En az" hedefinde altında kalmak cezalandırılır; ceza sıfır değildir.',
          3: 'Ceza elde edilen değerle değil, hedeften sapma miktarıyla (hedef − elde edilen değer) çarpılır.',
        },
        { optw: 185 }
      )
      : mcq(
        rs,
        `${g5.name} hedefi: <b>${linHtml(g5.a)} ≥ ${g5.t}</b> (eksik her birim için ceza <b>${g5.w}</b>). Aday çözüm x<sub>1</sub> = ${x1v}, x<sub>2</sub> = ${x2v} için ${sv(2, '+')} ve bu hedeften gelen ceza nedir?`,
        [
          `${sv(2, '+')} = ${diff5}, ceza = 0`,
          `${sv(2, '+')} = ${diff5}, ceza = ${diff5 * g5.w}`,
          `${sv(2, '-')} = ${diff5}, ceza = ${diff5 * g5.w}`,
          `${sv(2, '+')} = ${v5}, ceza = 0`,
        ],
        0,
        `${linHtml(g5.a)} = ${v5} ≥ ${g5.t} ⇒ hedef ${diff5} aşıldı: ${sv(2, '+')} = ${diff5}, ${sv(2, '-')} = 0. "En az" hedefinde aşım (${sv(2, '+')}) amaçta olmadığından ceza = <b>0</b>.`,
        {
          1: '"En az" hedefinde yalnız altında kalma cezalanır; hedefi aşmak cezasızdır.',
          2: `Değer (${v5}) hedefin (${g5.t}) üstünde olduğu için eksik değil aşım vardır.`,
          3: `${sv(2, '+')} toplam değer değil, hedefi aşan kısımdır (elde edilen değer − hedef).`,
        },
        { optw: 185 }
      );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? notesMain() : genMain(r);
    const stepMcqs = genStepMcqs(r, rs, def, main);
    const turn = def ? turnSeed0(rs) : genTurn(r, rs);
    const quiz = genQuiz(r, rs, def, main);
    return {
      seed,
      def,
      main,
      s1Mcq: stepMcqs.s1Mcq,
      s3Mcq: stepMcqs.s3Mcq,
      s4Cards: stepMcqs.s4Cards,
      s4Mcq: stepMcqs.s4Mcq,
      s6Mcq: stepMcqs.s6Mcq,
      turn,
      quiz,
    };
  }

  // ------------------------------------------------------------------ saf tablo & sayı soruları
  function step2Table() {
    const T = 40;
    const row = (v) => {
      const sm = Math.max(0, T - v);
      const sp = Math.max(0, v - T);
      return [
        String(v),
        String(T),
        {
          ans: sm, tol: 1e-6, show: String(sm), aria: `değer ${v} için s1 eksi`,
          hint: 'Eğer değer hedefin altındaysa hedef − değer; üstündeyse veya eşitse 0.',
          traps: [
            [(x) => x < 0, 'Deviational variable negatif olamaz (s₁⁻ ≥ 0).'],
            sp > 0 ? trap(sm, sp, 1e-4, 'Değer hedefin üstünde: bu miktar aşım (s₁⁺), eksiklik (s₁⁻) değil.') : null,
          ].filter(Boolean),
        },
        {
          ans: sp, tol: 1e-6, show: String(sp), aria: `değer ${v} için s1 artı`,
          hint: 'Eğer değer hedefin üstündeyse değer − hedef; altındaysa veya eşitse 0.',
          traps: [
            [(x) => x < 0, 'Deviational variable negatif olamaz (s₁⁺ ≥ 0).'],
            sm > 0 ? trap(sp, sm, 1e-4, 'Değer hedefin altında: bu miktar eksiklik (s₁⁻), aşım (s₁⁺) değil.') : null,
          ].filter(Boolean),
        },
      ];
    };
    return {
      head: ['Elde edilen', 'Hedef', sv(1, '-'), sv(1, '+')],
      rows: [row(30), row(40), row(48)],
      hint: 'Her satırda s₁⁻ ve s₁⁺ negatif olamaz ve en az biri 0 olmalıdır.',
    };
  }

  function step5Specs(M) {
    const ev = M.hardOpt.eval;
    const x1 = dec(M.hardOpt.x[0], 2), x2 = dec(M.hardOpt.x[1], 2);
    const overIdx = ev.goals.findIndex((g) => g.sp > 1e-9);
    const underIdx = ev.goals.findIndex((g) => g.sm > 1e-9);
    const gO = M.goals[overIdx], eO = ev.goals[overIdx];
    const gU = M.goals[underIdx], eU = ev.goals[underIdx];
    const spVal = eO.sp, smVal = eU.sm, zVal = ev.z;
    const unwSum = ev.goals.reduce((s, g) => s + g.sm, 0);
    const withOverPen = zVal + gO.w * spVal;

    return [
      {
        label: `① Optimal nokta (${x1}, ${x2}) için ${gO.name} hedefinde aşım ${sv(overIdx + 1, '+')} =`,
        aria: `optimal noktada ${gO.name} aşımı`,
        ans: spVal, tol: 0.01, show: dec(spVal, 2),
        sol: `${linHtml(gO.a)} = ${dec(eO.lhs, 2)} &gt; ${gO.t} ⇒ ${sv(overIdx + 1, '+')} = ${dec(eO.lhs, 2)} − ${gO.t} = ${dec(spVal, 2)} (cezasız).`,
        ok: `${sv(overIdx + 1, '+')} = ${dec(spVal, 2)} (hedef aşıldı, "en az" hedefinde cezasız).`,
        hint: `Önce bu noktada ${linHtml(gO.a)} değerini hesapla, sonra hedefi çıkar.`,
        traps: [
          [(x) => x < 0, 'Sapma değişkenleri negatif olamaz (≥ 0).'],
          trap(spVal, eO.lhs, 0.01, 'Bu sol tarafın toplam değeri; aşım için hedefi çıkarmalısın.'),
        ].filter(Boolean),
      },
      {
        label: `② Optimal nokta (${x1}, ${x2}) için ${gU.name} hedefinde eksiklik ${sv(underIdx + 1, '-')} =`,
        aria: `optimal noktada ${gU.name} eksikliği`,
        ans: smVal, tol: 0.01, show: dec(smVal, 2),
        sol: `${linHtml(gU.a)} = ${dec(eU.lhs, 2)} &lt; ${gU.t} ⇒ ${sv(underIdx + 1, '-')} = ${gU.t} − ${dec(eU.lhs, 2)} = ${dec(smVal, 2)}.`,
        ok: `${sv(underIdx + 1, '-')} = ${dec(smVal, 2)}.`,
        hint: `Önce bu noktada ${linHtml(gU.a)} değerini hesapla, sonra hedeften farkı al.`,
        traps: [
          [(x) => x < 0, 'Sapma değişkenleri negatif olamaz (≥ 0); hedef − değer al.'],
          trap(smVal, eU.lhs, 0.01, 'Bu sol tarafın toplam değeri; eksiklik için hedef ile farkını almalısın.'),
        ].filter(Boolean),
      },
      {
        label: `③ Optimal nokta (${x1}, ${x2}) için toplam ceza z =`,
        aria: 'optimal toplam ceza z',
        ans: zVal, tol: 0.05, show: dec(zVal, 2),
        sol: M.goals.map((G, i) => `${G.w}·${dec(ev.goals[i].sm, 2)}`).join(' + ') + ` = ${dec(zVal, 2)}`,
        ok: `z = ${dec(zVal, 2)}.`,
        hint: 'Yalnız cezalı sapmaları (sᵢ⁻) kendi birim cezalarıyla çarpıp topla.',
        traps: [
          trap(zVal, unwSum, 0.05, 'Birim cezalarla (penalty) çarpmayı unuttun.'),
          trap(zVal, withOverPen, 0.05, 'Hedef aşımını (s⁺) da cezaya ekledin; "en az" hedeflerde yalnız s⁻ cezalanır.'),
        ].filter(Boolean),
      },
    ];
  }

  function turnTable(T) {
    return {
      head: ['Goal', 'Sol taraf', 'Hedef', sv('i', '-'), sv('i', '+')],
      rows: T.goals.map((G, i) => {
        const eg = T.eval.goals[i];
        const lhs = eg.lhs, sm = eg.sm, sp = eg.sp;
        return [
          `<b>G${i + 1}</b> (${G.name}, ${dirWord(G.dir)})`,
          {
            ans: lhs, tol: 1e-6, show: String(lhs), aria: `goal ${i + 1} sol taraf`,
            hint: `x₁ = ${T.cand[0]}, x₂ = ${T.cand[1]} değerlerini ${linHtml(G.a)} ifadesinde yerine koy.`,
          },
          String(G.t),
          {
            ans: sm, tol: 1e-6, show: String(sm), aria: `goal ${i + 1} s eksi`,
            hint: 'Sol taraf hedeften küçükse (hedef − sol taraf), değilse 0.',
            traps: [
              [(x) => x < 0, 'Sapma değişkeni negatif olamaz (≥ 0).'],
              sp > 0 ? trap(sm, sp, 1e-4, 'Sol taraf hedefin üstünde: bu aşım (s⁺), eksiklik (s⁻) değil.') : null,
            ].filter(Boolean),
          },
          {
            ans: sp, tol: 1e-6, show: String(sp), aria: `goal ${i + 1} s artı`,
            hint: 'Sol taraf hedeften büyükse (sol taraf − hedef), değilse 0.',
            traps: [
              [(x) => x < 0, 'Sapma değişkeni negatif olamaz (≥ 0).'],
              sm > 0 ? trap(sp, sm, 1e-4, 'Sol taraf hedefin altında: bu eksiklik (s⁻), aşım (s⁺) değil.') : null,
            ].filter(Boolean),
          },
        ];
      }),
      hint: 'Her satırda sol tarafı hesapla; sapmalar ≥ 0 ve en az biri 0 olmalı.',
    };
  }

  function turnZSpec(T) {
    const terms = [];
    T.goals.forEach((G, i) => {
      const eg = T.eval.goals[i];
      penSides(G.dir).forEach((s) => {
        const v = s === '-' ? eg.sm : eg.sp;
        terms.push(`${G.w}·${v}`);
      });
    });
    return {
      label: `Aday nokta (${T.cand[0]}, ${T.cand[1]}) için toplam ceza <b>z =</b>`,
      aria: 'aday nokta toplam ceza z',
      ans: T.z, tol: 1e-6, show: String(T.z),
      sol: `z = ${terms.join(' + ')} = ${T.z}`,
      ok: `z = ${T.z}`,
      hint: 'Yalnız amaç fonksiyonunda yer alan (cezalı) sapmaları ağırlıklarıyla çarpıp topla.',
      traps: [
        trap(T.z, T.zAll, 1e-4, 'Cezasız sapmayı da toplama kattın! Yalnız amaç fonksiyonundaki sapmaları çarp.'),
        trap(T.z, T.zFlip, 1e-4, 'En az / en fazla hedeflerinde s⁻ ile s⁺ yönlerini ters aldın.'),
        trap(T.z, T.zUnw, 1e-4, 'Sapmaları birim ceza katsayılarıyla çarpmayı unuttun.'),
      ].filter(Boolean),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Hepsi olmuyor', sc: true, nt: true },
    { t: 'Sapma ölçeği' },
    { t: 'Eşitliğe çevir', sc: true, nt: true },
    { t: 'Hangi sapma?', sc: true },
    { t: 'Ağırlıklı GP', sc: true, nt: true },
    { t: 'Bütçe de goal', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .gp0-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; justify-content: center; font-size: 12.5px; color: var(--muted); margin-top: 6px; }
    .gp0-lg { display: inline-flex; align-items: center; gap: 5px; }
    .gp0-sw { display: inline-block; width: 14px; height: 4px; border-radius: 2px; }
    .gp0-sw-box { display: inline-block; width: 12px; height: 12px; border-radius: 3px; border: 1px solid var(--line); }
    .gp0-sw-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; }
    .gp0-sw-sq { display: inline-block; width: 10px; height: 10px; border-radius: 2px; }
    .gp0-model { font: 13.5px/1.6 var(--mono); background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; overflow-x: auto; white-space: pre; margin: 10px 0; }
    .gp0-builder { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; padding: 12px 8px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; font: 650 17px var(--mono); margin: 10px 0; }
    .gp0-test { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin: 10px 0; }
    .gp0-tcard { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font-size: 13.5px; }
    .gp0-tcard.ok { border-color: var(--good); background: var(--good-soft); }
    .gp0-tcard.bad { border-color: var(--bad); background: var(--bad-soft); }
    .gp0-mcards { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 10px; margin: 10px 0; }
    .gp0-mcard { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    .gp0-mcard.ok { border-color: var(--good); }
    .gp0-mcard.bad { border-color: var(--bad); }
    .gp0-mbtns { display: flex; gap: 6px; flex-wrap: wrap; }
    .gp0-mbtns button { flex: 1; min-width: 60px; padding: 6px 8px; font: 650 13px var(--font); border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--ink); cursor: pointer; }
    .gp0-mbtns button:hover { border-color: var(--acc); }
    .gp0-mbtns button.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .gp0-mbtns button.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .gp0-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px 16px; margin-top: 8px; }
    .gp0-sliders label { font-size: 13.5px; display: block; }
    .gp0-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); }
    .gp0-badge.ok { background: var(--good-soft); color: var(--good); }
    .gp0-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .gp0-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .gp0-handle circle.gp0-vis { fill: var(--card); stroke: var(--acc); stroke-width: 2.8; }
    .gp0-handle:hover circle.gp0-vis { stroke-width: 3.6; }
  `;

  const GCOLS = ['var(--c-conf)', 'var(--c-var)', 'var(--c-acc)'];

  // 2D grafikte bütçe ve 3 hedef bölgelerini çizen ortak yardımcı
  function drawPlaneBase(svg, M, opts) {
    opts = opts || {};
    const [xm, ym] = M.plotMax;
    const P = plane(svg, {
      x: [0, xm], y: [0, ym],
      xt: xm <= 10 ? 2 : 3, yt: ym <= 14 ? 2 : 3,
      xl: 'x₁', yl: '',
      W: 460, narrow: 340, H: 295,
    });
    const box = [[0, 0], [xm, 0], [xm, ym], [0, ym]];
    const B = M.budget;
    const budIn = clipHalf(box, B.a[0], B.a[1], B.b);
    const budOut = clipHalf(box, -B.a[0], -B.a[1], -B.b);
    let goalsMet = box;
    M.goals.forEach((G) => { goalsMet = clipHalf(goalsMet, -G.a[0], -G.a[1], -G.t); });

    let g = hatchDef(opts.hatchId || 'gp0-h', 'var(--bad)');
    // Bütçe içi bölge
    g += P.poly(budIn, 'fill="var(--acc)" fill-opacity="0.11"');
    // Bütçe dışı bölge (hard modda taralı, goal modda tarasız açık sarı ton)
    if (opts.budgetGoal) {
      g += P.poly(budOut, 'fill="var(--warn)" fill-opacity="0.08"');
    } else {
      g += P.poly(budOut, `fill="url(#${opts.hatchId || 'gp0-h'})"`);
      g += P.poly(budOut, 'fill="var(--bad)" fill-opacity="0.06"');
    }
    // Üç hedefi birden karşılayan bölge
    if (goalsMet.length > 2) {
      g += P.poly(goalsMet, 'fill="var(--good)" fill-opacity="0.18" stroke="var(--good)" stroke-width="1" stroke-dasharray="3 3"');
    }
    // 3 hedef doğrusu
    M.goals.forEach((G, i) => {
      g += P.line(G.a[0], G.a[1], G.t, `stroke="${GCOLS[i]}" stroke-width="2"`);
    });
    // Bütçe doğrusu
    g += P.line(B.a[0], B.a[1], B.b, `stroke="${opts.budgetGoal ? 'var(--warn)' : 'var(--bad)'}" stroke-width="2.2" stroke-dasharray="6 4"`);
    // Eksenler + y ekseni etiketi (walkKit.plane'in yl'si üst y tikiyle çakışabildiği için eksenin sağına çizilir)
    g += P.axes();
    g += `<text x="${(P.X(0) + 6).toFixed(1)}" y="13" class="w-halo" style="fill:var(--ink);font-size:12px;font-weight:700">x₂</text>`;
    // Sağ üst köşeye çakışmayan tek durum etiketi
    const tagTxt = opts.topTag || (opts.budgetGoal ? 'Aşım izinli (s₄⁺)' : 'Bütçe dışı');
    const tagCol = opts.budgetGoal ? 'var(--warn)' : 'var(--bad)';
    g += `<text x="${(P.W - 20).toFixed(1)}" y="31" text-anchor="end" class="w-halo" style="fill:${tagCol};font-weight:700;font-size:11.5px">${tagTxt}</text>`;
    return { P, g };
  }

  /* ---------------- 1 · Hepsi birden olmuyor (sezgi) */
  function s1(el, sc) {
    const M = sc.main;
    let pt = M.startPt.slice();
    const bx = r4(M.budget.b / M.budget.a[0]);
    const by = r4(M.budget.b / M.budget.a[1]);
    const gx = r4(M.goalOpt.x[0]), gy = r4(M.goalOpt.x[1]);

    el.innerHTML = `${kick('Sezgi · Birden fazla hedef')}<h2>${M.notes ? 'Priceler: hepsi birden olmuyor' : 'Üç hedef ve bütçe: hepsi birden olmuyor'}</h2>
    <p>Bir reklam ajansı <b>x<sub>1</sub></b> = ${M.vNames[0]} ve <b>x<sub>2</sub></b> = ${M.vNames[1]} seçiyor. Dört koşul var: üç izleyici hedefi ve bütçe sınırı. Noktayı düzlemde sürükle: bütçe içinde kalarak üç hedefi birden tutturabilir misin?</p>
    <div class="w-box">
      <div class="w-tblwrap" style="margin-bottom:10px"><table class="w-tbl">
        <thead><tr><th>Koşul</th><th>${M.vShort[0]} (x<sub>1</sub>)</th><th>${M.vShort[1]} (x<sub>2</sub>)</th><th>İstenen</th></tr></thead>
        <tbody>
          ${M.goals.map((G, i) => `<tr><td><b style="color:${GCOLS[i]}">G${i + 1} · ${G.name}</b></td><td class="num">${G.a[0]}</td><td class="num">${G.a[1]}</td><td class="num">≥ ${G.t} ${G.unit}</td></tr>`).join('')}
          <tr><td><b style="color:var(--bad)">${M.budget.name}</b></td><td class="num">${M.budget.a[0]}</td><td class="num">${M.budget.a[1]}</td><td class="num">≤ ${M.budget.b} ${M.budget.unit}</td></tr>
        </tbody>
      </table></div>
      <div class="w-svgwrap"><svg class="w-chart" id="c1" role="img" aria-label="Üç hedef ve bütçe doğrusunun düzlemdeki görünümü"></svg></div>
      <div class="gp0-legend">
        <span class="gp0-lg"><span class="gp0-sw-box" style="background:var(--acc-soft)"></span>Bütçe içi</span>
        <span class="gp0-lg"><span class="gp0-sw-box" style="background:var(--bad-soft)"></span>Bütçe dışı (taralı)</span>
        <span class="gp0-lg"><span class="gp0-sw-box" style="background:var(--good-soft)"></span>3 hedef birden ✓</span>
        ${M.goals.map((G, i) => `<span class="gp0-lg"><span class="gp0-sw" style="background:${GCOLS[i]}"></span>G${i + 1} ${G.name}</span>`).join('')}
      </div>
      <div class="gp0-sliders">
        <label>x<sub>1</sub> (${M.vShort[0]}) = <b id="v1x"></b>
          <input type="range" id="r1x" min="0" max="${M.plotMax[0]}" step="${M.sliderStep}" value="${pt[0]}" aria-label="futbol reklam dakikası x1">
        </label>
        <label>x<sub>2</sub> (${M.vShort[1]}) = <b id="v1y"></b>
          <input type="range" id="r1y" min="0" max="${M.plotMax[1]}" step="${M.sliderStep}" value="${pt[1]}" aria-label="soap opera reklam dakikası x2">
        </label>
      </div>
      <div class="w-row" style="margin-top:6px">
        <span class="w-note">Hızlı dene:</span>
        <button class="btn ghost sm" type="button" data-pt="${bx},0">Bütçe köşesi (${dec(bx, 2)}, 0)</button>
        <button class="btn ghost sm" type="button" data-pt="0,${by}">Bütçe köşesi (0, ${dec(by, 2)})</button>
        <button class="btn ghost sm" type="button" data-pt="${dec(Math.min(M.plotMax[0], Math.ceil(gx)), 2)},${dec(Math.min(M.plotMax[1], Math.ceil(gy)), 2)}">3 hedefi sağlayan nokta</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-fb" id="st1"></div>
    </div>
    <div id="m1"></div>
    <div id="done1"></div>`;

    const svg = $(el, '#c1');
    let curP = null;

    function draw() {
      const { P, g: base } = drawPlaneBase(svg, M, { hatchId: 'gp0-h1' });
      curP = P;
      const px = P.X(pt[0]), py = P.Y(pt[1]);
      const ev = evalPoint(pt, M.goals, M.budget, 'hard');
      const metN = ev.goals.filter((x) => x.met).length;
      const dotStroke = ev.feasible ? 'var(--acc)' : 'var(--bad)';

      let g = base;
      g += `<g class="w-handle gp0-handle" data-h="pt">
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="18" fill="transparent"/>
        <circle class="gp0-vis" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6.5" style="stroke:${dotStroke}"/>
      </g>`;
      svg.innerHTML = g;

      $(el, '#v1x').textContent = dec(pt[0], 2);
      $(el, '#v1y').textContent = dec(pt[1], 2);
      $(el, '#r1x').value = pt[0];
      $(el, '#r1y').value = pt[1];

      $(el, '#k1').innerHTML = M.goals.map((G, i) => {
        const eg = ev.goals[i];
        return `<div><div class="k">G${i + 1} · ${G.name} (≥ ${G.t})</div><div class="v ${eg.met ? 'hi' : 'bad'}">${fDec(eg.lhs, 2)} ${eg.met ? '✓' : '✗'}</div></div>`;
      }).join('') + `<div><div class="k">${M.budget.name} (≤ ${M.budget.b})</div><div class="v ${ev.budget.ok ? 'hi' : 'bad'}">${fDec(ev.budget.lhs, 2)} ${ev.budget.ok ? '✓' : '✗'}</div></div>`;

      const st = $(el, '#st1');
      if (metN === 3 && !ev.budget.ok) {
        st.className = 'w-fb bad';
        st.innerHTML = `Üç izleyici hedefi de tutuyor ama bütçe <b>${fDec(ev.budget.sp, 2)} ${M.budget.unit}</b> aşıldı.`;
      } else if (ev.budget.ok) {
        st.className = 'w-fb';
        st.innerHTML = `Bütçe içinde: <b>${metN} / 3</b> hedef tutuyor. Bütçe üçgeni ile yeşil "3 hedef ✓" bölgesi hiç kesişmiyor.`;
      } else {
        st.className = 'w-fb bad';
        st.innerHTML = `Bütçe aşıldı ve yalnızca <b>${metN} / 3</b> hedef tutuyor.`;
      }
    }

    drag(svg, (h, ev) => {
      if (!curP || h !== 'pt') return;
      const [x, y] = curP.inv(ev);
      const st = M.sliderStep;
      pt = [r4(Math.round(x / st) * st), r4(Math.round(y / st) * st)];
      draw();
    });
    $(el, '#r1x').addEventListener('input', (e) => { pt[0] = +e.target.value; draw(); });
    $(el, '#r1y').addEventListener('input', (e) => { pt[1] = +e.target.value; draw(); });
    el.querySelectorAll('[data-pt]').forEach((b) => {
      b.onclick = () => {
        const p = b.dataset.pt.split(',').map(Number);
        pt = [clamp(p[0], 0, M.plotMax[0]), clamp(p[1], 0, M.plotMax[1])];
        draw();
      };
    });

    mountMcq($(el, '#m1'), sc.s1Mcq, null, () => {
      $(el, '#done1').innerHTML = `<div class="w-callout"><b>Fikir:</b> Bütün hedefleri kesin kısıt yaparsak çözüm kalmaz (LP infeasible). <b>Goal Programming</b> bu çıkmazı çözer: her hedeften sapmaya izin verir ve istenmeyen sapmaların toplam cezasını minimize eder.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Sapma ölçeği (deviational variables) */
  function s2(el) {
    const T = 40;
    const MAX = 70;
    let val = 30;

    el.innerHTML = `${kick('Kavram · Sapma değişkenleri')}<h2>Hedeften iki yönlü sapma: s<sub>i</sub><sup>−</sup> ve s<sub>i</sub><sup>+</sup></h2>
    <p>Bir çözümün hedefi aşıp aşmayacağını önceden bilmediğimiz için her hedefe iki negatif olmayan <i>deviational variable</i> tanımlarız: <b>s<sub>i</sub><sup>−</sup></b> hedefin altında kalınan (<i>underachieved</i>), <b>s<sub>i</sub><sup>+</sup></b> hedefi aşan (<i>exceeded</i>) miktardır.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c2" viewBox="0 0 680 172" role="img" aria-label="Hedef 40 üzerinde s1 eksi ve s1 artı sapma ölçeği"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:6px">Elde edilen HIM değeri = <b id="v2">30</b> milyon (hedef = ${T})
        <input type="range" id="r2" min="0" max="${MAX}" step="1" value="${val}" aria-label="elde edilen HIM değeri">
      </label>
      <div class="w-row" style="margin-top:6px">
        <button class="btn ghost sm" type="button" data-v="30">Eksik (30)</button>
        <button class="btn ghost sm" type="button" data-v="40">Tam hedef (40)</button>
        <button class="btn ghost sm" type="button" data-v="48">Aşım (48)</button>
      </div>
      <div class="w-kpi" id="k2"></div>
    </div>
    <p><b>Hızlı deneme:</b> Hedef 40 iken üç farklı değer için ${sv(1, '-')} ve ${sv(1, '+')} değerlerini doldur.</p>
    <div id="tb2"></div>
    <div id="done2"></div>`;

    const svg = $(el, '#c2');
    const H = 172, L = 24, Rt = 24;
    let W = 680;
    const X = (v) => L + (v / MAX) * (W - L - Rt);

    function draw() {
      W = fitW(svg, H, 680, 340);
      const sm = Math.max(0, T - val);
      const sp = Math.max(0, val - T);
      const xT = X(T), xV = X(val);
      const lblX = clamp(xV, L + 44, W - Rt - 44);
      const barY = 82;

      let g = '';
      // Lane 1 (y=20): hedef etiketi
      g += `<text x="${xT.toFixed(1)}" y="20" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:12px">Hedef = ${T}</text>`;
      // Lane 2 (y=46): değer etiketi
      g += `<text x="${lblX.toFixed(1)}" y="46" text-anchor="middle" style="fill:var(--acc);font-weight:700;font-size:12px">Değer = ${val}</text>`;
      // Sayı doğrusu gövdesi
      g += `<line x1="${L}" y1="${barY}" x2="${W - Rt}" y2="${barY}" stroke="var(--line)" stroke-width="6" stroke-linecap="round"/>`;
      // Sapma çubuğu
      if (sm > 0) {
        g += `<rect x="${xV.toFixed(1)}" y="${barY - 6}" width="${Math.max(2, xT - xV).toFixed(1)}" height="12" rx="4" fill="var(--c-acc)" opacity="0.75"/>`;
      } else if (sp > 0) {
        g += `<rect x="${xT.toFixed(1)}" y="${barY - 6}" width="${Math.max(2, xV - xT).toFixed(1)}" height="12" rx="4" fill="var(--good)" opacity="0.75"/>`;
      }
      // Hedef dik çizgisi
      g += `<line x1="${xT.toFixed(1)}" y1="28" x2="${xT.toFixed(1)}" y2="${barY + 18}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="4 3"/>`;
      // Sürüklenen tutamaç
      g += `<g class="w-handle gp0-handle" data-h="val">
        <line x1="${xV.toFixed(1)}" y1="54" x2="${xV.toFixed(1)}" y2="${barY}" stroke="var(--acc)" stroke-width="1.6"/>
        <circle cx="${xV.toFixed(1)}" cy="${barY}" r="18" fill="transparent"/>
        <circle class="gp0-vis" cx="${xV.toFixed(1)}" cy="${barY}" r="7"/>
      </g>`;
      // Lane 4 (y=124): sapma açıklaması
      const devTxt = sm > 0
        ? `s₁⁻ = ${sm} (eksik),  s₁⁺ = 0`
        : sp > 0
          ? `s₁⁻ = 0,  s₁⁺ = ${sp} (aşım)`
          : 'Tam hedef: s₁⁻ = 0,  s₁⁺ = 0';
      const devCol = sm > 0 ? 'var(--c-acc)' : sp > 0 ? 'var(--good)' : 'var(--ink)';
      g += `<text x="${(W / 2).toFixed(1)}" y="124" text-anchor="middle" style="fill:${devCol};font-family:var(--mono);font-weight:700;font-size:12.5px">${devTxt}</text>`;
      // Lane 5 (y=158): eksen işaretleri
      g += `<line x1="${L}" y1="140" x2="${W - Rt}" y2="140" stroke="var(--ink)" stroke-width="1.2"/>`;
      [0, 10, 20, 30, 40, 50, 60, 70].forEach((tk) => {
        const tx = X(tk);
        g += `<line x1="${tx.toFixed(1)}" y1="140" x2="${tx.toFixed(1)}" y2="145" stroke="var(--ink)"/>`;
        g += `<text x="${tx.toFixed(1)}" y="159" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${tk}</text>`;
      });
      svg.innerHTML = g;

      $(el, '#v2').textContent = String(val);
      $(el, '#r2').value = val;
      $(el, '#k2').innerHTML = `
        <div><div class="k">${sv(1, '-')} (altında kalınan)</div><div class="v ${sm > 0 ? 'bad' : ''}">${sm}</div></div>
        <div><div class="k">${sv(1, '+')} (aşılan)</div><div class="v ${sp > 0 ? 'hi' : ''}">${sp}</div></div>
        <div><div class="k">Temel kural</div><div class="v ac">${sv(1, '-')} · ${sv(1, '+')} = 0</div></div>`;
    }

    drag(svg, (h, ev) => {
      if (h !== 'val') return;
      const rc = svg.getBoundingClientRect();
      const px = ((ev.clientX - rc.left) / rc.width) * W;
      val = Math.round(clamp(((px - L) / (W - L - Rt)) * MAX, 0, MAX));
      draw();
    });
    $(el, '#r2').addEventListener('input', (e) => { val = +e.target.value; draw(); });
    el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { val = +b.dataset.v; draw(); }; });

    mountTable($(el, '#tb2'), step2Table(), () => {
      $(el, '#done2').innerHTML = `<div class="w-callout"><b>Altın kural:</b> Her <i>goal constraint</i>'te ${sv('i', '-')} ≥ 0, ${sv('i', '+')} ≥ 0 ve <b>en az biri (ya da ikisi) mutlaka 0'dır</b>. Aynı anda hem eksik hem fazla olmak anlamsızdır.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Eşitsizlikten eşitliğe */
  function s3(el, sc) {
    const M = sc.main;
    const G1 = M.goals[0];
    const ex1 = linHtml(G1.a);
    const underV = G1.t - 10;
    const overV = G1.t + 2;
    let signM = -1; // öğrencinin düzeltmesi için başta ters başlar
    let signP = 1;
    let rel = '>=';

    el.innerHTML = `${kick('Modelleme · Kısıt kurma')}<h2>Eşitsizliği eşitliğe çevir</h2>
    <p>Goal programming'de her hedef eşitsizliği <b>eşitliğe</b> dönüştürülür. ${G1.name} hedefi (<b>${ex1}</b>, hedef <b>${G1.t}</b>) için işaretleri ve ilişkiyi seç; alttaki iki test noktasında eşitliğin tuttuğunu gör.</p>
    <div class="w-box">
      <div class="gp0-builder">
        <span>${ex1}</span>
        <span class="w-seg" id="sgM">
          <button type="button" data-v="1">+</button>
          <button type="button" data-v="-1" class="on">−</button>
        </span>
        <span>${sv(1, '-')}</span>
        <span class="w-seg" id="sgP">
          <button type="button" data-v="1" class="on">+</button>
          <button type="button" data-v="-1">−</button>
        </span>
        <span>${sv(1, '+')}</span>
        <span class="w-seg" id="sgR">
          <button type="button" data-v="=">=</button>
          <button type="button" data-v=">=" class="on">≥</button>
          <button type="button" data-v="<=">≤</button>
        </span>
        <span>${G1.t}</span>
      </div>
      <div class="gp0-test" id="t3"></div>
      <div class="w-fb" id="fb3"></div>
    </div>
    <div class="w-quote"><b>İpucu:</b> Hedef "en az", "en fazla" ya da "tam" olsun, tüm hedefler aynı kalıpla eşitliğe çevrilir. Hedefin yönü kısıtta değil, sonraki adımda göreceğimiz <b>amaç fonksiyonunda</b> yer alır.</div>
    <div id="m3"></div>
    <div id="done3"></div>`;

    let builtOk = false;
    let mcqOk = false;
    const checkAll = () => {
      if (builtOk && mcqOk) {
        $(el, '#done3').innerHTML = `<div class="w-callout"><b>Tamam.</b> ${M.notes ? 'Priceler' : 'Bu problem'} için üç goal constraint hazır: her birinde <b>+ s<sub>i</sub><sup>−</sup> − s<sub>i</sub><sup>+</sup> = hedef</b>.</div>`;
      }
    };

    function renderBuilder() {
      const sM = signM > 0 ? '+' : '−';
      const sP = signP > 0 ? '+' : '−';
      const vUnder = underV + signM * 10;
      const vOver = overV + signP * 2;
      const eqOk = rel === '=';
      const uOk = eqOk && vUnder === G1.t;
      const oOk = eqOk && vOver === G1.t;

      $(el, '#t3').innerHTML = `
        <div class="gp0-tcard ${uOk ? 'ok' : 'bad'}">
          <b>Test 1 · Hedefin altında (${underV} &lt; ${G1.t})</b><br>
          ${sv(1, '-')} = 10, ${sv(1, '+')} = 0<br>
          Sol taraf: <code>${underV} ${sM} 10 ${sP} 0 = ${vUnder}</code> ${uOk ? `= ${G1.t} ✓` : (eqOk ? `≠ ${G1.t} ✗` : ' (eşitlik kurulmadı ✗)')}
        </div>
        <div class="gp0-tcard ${oOk ? 'ok' : 'bad'}">
          <b>Test 2 · Hedefin üstünde (${overV} &gt; ${G1.t})</b><br>
          ${sv(1, '-')} = 0, ${sv(1, '+')} = 2<br>
          Sol taraf: <code>${overV} ${sM} 0 ${sP} 2 = ${vOver}</code> ${oOk ? `= ${G1.t} ✓` : (eqOk ? `≠ ${G1.t} ✗` : ' (eşitlik kurulmadı ✗)')}
        </div>`;

      const fb = $(el, '#fb3');
      if (uOk && oOk) {
        builtOk = true;
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>${ex1} + ${sv(1, '-')} − ${sv(1, '+')} = ${G1.t}</b>. Eksik kalınca ${sv(1, '-')} eklenip hedefe tamamlanır, aşınca ${sv(1, '+')} fazlayı çıkarır.`;
        checkAll();
      } else {
        fb.className = 'w-fb bad';
        if (!eqOk) fb.innerHTML = '✗ Önce eşitsizliği <b>eşitliğe (=)</b> çevir.';
        else if (!uOk && !oOk) fb.innerHTML = '✗ İki işaret de ters: eksik miktarı sol tarafa <b>ekle</b> (+), aşımı <b>çıkar</b> (−).';
        else if (!uOk) fb.innerHTML = `✗ Hedefin altında kalınca ${sv(1, '-')} sol tarafa <b>eklenmelidir</b> (+).`;
        else fb.innerHTML = `✗ Hedefi aşınca fazlalık ${sv(1, '+')} sol taraftan <b>çıkarılmalıdır</b> (−).`;
      }
    }

    const bindSeg = (id, fn) => {
      const box = $(el, id);
      box.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          box.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
          b.classList.add('on');
          fn(b.dataset.v);
          renderBuilder();
        };
      });
    };
    bindSeg('#sgM', (v) => { signM = +v; });
    bindSeg('#sgP', (v) => { signP = +v; });
    bindSeg('#sgR', (v) => { rel = v; });

    mountMcq($(el, '#m3'), sc.s3Mcq, null, () => { mcqOk = true; checkAll(); });
    renderBuilder();
  }

  /* ---------------- 4 · Hangi sapma cezalanır? (Bölüm 3.1) */
  function s4(el, sc) {
    const cards = sc.s4Cards;
    const solved = new Set();
    let mcqOk = false;

    el.innerHTML = `${kick('Kural · Amaç fonksiyonu')}<h2>Hangi sapma cezalandırılır? (Bölüm 3.1)</h2>
    <p>Goal constraint hepsinde aynı (+ s<sub>i</sub><sup>−</sup> − s<sub>i</sub><sup>+</sup> = hedef). Peki amaç fonksiyonunda (<b>min z</b>) hangi sapma yer alır? Her hedef kartı için cezalanacak sapmayı seç.</p>
    <div class="gp0-mcards" id="mc4">
      ${cards.map((c, idx) => `
        <div class="gp0-mcard" id="card4-${idx}">
          <b>${c.title}</b>
          <div style="font-size:13.5px">${c.desc}</div>
          <div class="gp0-mbtns">
            <button type="button" data-i="${idx}" data-c="m">${sv('i', '-')}</button>
            <button type="button" data-i="${idx}" data-c="p">${sv('i', '+')}</button>
            <button type="button" data-i="${idx}" data-c="b">${sv('i', '-')} ve ${sv('i', '+')}</button>
          </div>
          <div class="w-fb" id="cfb4-${idx}"></div>
        </div>`).join('')}
    </div>
    <p class="w-note" id="w4tbl">Bölüm 3.1 özet tablosu, üç kart doğru eşlenince açılır (<span id="cnt4">0 / 3 kart tamam</span>).</p>
    <div class="w-box" id="box4tbl" hidden>
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <b>Bölüm 3.1 özet tablosu</b>
        <span class="w-note">3 / 3 kart tamam ✓</span>
      </div>
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>Goal tipi</th><th>Başarısızlık ne zaman?</th><th>Amaç fonksiyonunda (min)</th></tr></thead>
        <tbody>
          <tr><td>"en az" (≥ hedef)</td><td>Değer hedeften <b>küçük</b></td><td class="num"><b>${sv('i', '-')}</b></td></tr>
          <tr><td>"en fazla" (≤ hedef)</td><td>Değer hedeften <b>büyük</b></td><td class="num"><b>${sv('i', '+')}</b></td></tr>
          <tr><td>"tam olarak" (= hedef)</td><td>İki yönde de sapma</td><td class="num"><b>${sv('i', '-')} ve ${sv('i', '+')}</b></td></tr>
        </tbody>
      </table></div>
    </div>
    <div id="m4"></div>
    <div id="done4"></div>`;

    const checkAll = () => {
      $(el, '#cnt4').textContent = `${solved.size} / ${cards.length} kart tamam`;
      const allCards = solved.size === cards.length;
      $(el, '#box4tbl').hidden = !allCards;
      $(el, '#w4tbl').hidden = allCards;
      if (allCards && mcqOk) {
        $(el, '#done4').innerHTML = `<div class="w-callout"><b>Kural net:</b> Kötü olan yönü cezala. GP her zaman <b>min</b> problemidir ve amaçtaki tüm ceza katsayıları pozitiftir.</div>`;
      }
    };

    el.querySelectorAll('.gp0-mbtns button').forEach((b) => {
      b.onclick = () => {
        const idx = +b.dataset.i;
        const ch = b.dataset.c;
        const card = cards[idx];
        const box = $(el, `#card4-${idx}`);
        const fb = $(el, `#cfb4-${idx}`);
        box.querySelectorAll('button').forEach((x) => x.classList.remove('right', 'wrong'));
        if (ch === card.ans) {
          b.classList.add('right');
          box.classList.remove('bad');
          box.classList.add('ok');
          fb.className = 'w-fb ok';
          fb.innerHTML = '✓ ' + card.ok;
          solved.add(idx);
        } else {
          b.classList.add('wrong');
          box.classList.remove('ok');
          box.classList.add('bad');
          fb.className = 'w-fb bad';
          fb.innerHTML = '✗ ' + card.why[ch];
        }
        checkAll();
      };
    });

    mountMcq($(el, '#m4'), sc.s4Mcq, null, () => { mcqOk = true; checkAll(); });
  }

  /* ---------------- 5 · Priceler modeli (Örnek 1) */
  function s5(el, sc) {
    const M = sc.main;
    let pt = M.startPt.slice();
    const bx = r4(M.budget.b / M.budget.a[0]);
    const by = r4(M.budget.b / M.budget.a[1]);
    const optX = M.hardOpt.x[0], optY = M.hardOpt.x[1];
    const optZ = M.hardOpt.z;

    const modelTxt = [
      `min z = ${M.goals.map((G, i) => `${G.w}${sv(i + 1, '-')}`).join(' + ')}`,
      ...M.goals.map((G, i) => `${i === 0 ? 's.t.  ' : '      '}${linHtml(G.a)} + ${sv(i + 1, '-')} − ${sv(i + 1, '+')} = ${G.t}  (${G.name})`),
      `      ${linHtml(M.budget.a)} ≤ ${M.budget.b}  (${M.budget.name}, hard)`,
      '      tüm değişkenler ≥ 0',
    ].join('\n');

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 1' : 'Ağırlıklı model · Yeni sayılar')}<h2>${M.notes ? 'Priceler modeli: en düşük cezalı noktayı bul' : 'Ağırlıklı GP: en düşük cezalı noktayı bul'}</h2>
    <p>Üç hedef de "en az" tipinde olduğu için yalnız ${sv(1, '-')}, ${sv(2, '-')}, ${sv(3, '-')} cezalanır. Bütçe ise <b>hard constraint</b> olduğu için sapma değişkeni almaz ve aşılamaz.</p>
    <div class="gp0-model">${modelTxt}</div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c5" role="img" aria-label="Bütçe içi bölgede toplam cezayı minimize etme grafiği"></svg></div>
      <div class="gp0-sliders">
        <label>x<sub>1</sub> (${M.vShort[0]}) = <b id="v5x"></b>
          <input type="range" id="r5x" min="0" max="${M.plotMax[0]}" step="${M.sliderStep}" value="${pt[0]}" aria-label="adım 5 x1 reklam dakikası">
        </label>
        <label>x<sub>2</sub> (${M.vShort[1]}) = <b id="v5y"></b>
          <input type="range" id="r5y" min="0" max="${M.plotMax[1]}" step="${M.sliderStep}" value="${pt[1]}" aria-label="adım 5 x2 reklam dakikası">
        </label>
      </div>
      <div class="w-row" style="margin-top:6px">
        <span class="w-note">Bütçe köşelerini dene:</span>
        <button class="btn ghost sm" type="button" data-p="${M.startPt[0]},${M.startPt[1]}">Başlangıç (${M.startPt[0]}, ${M.startPt[1]})</button>
        <button class="btn ghost sm" type="button" data-p="${bx},0">Yalnız futbol (${dec(bx, 2)}, 0)</button>
        <button class="btn ghost sm" type="button" data-p="0,${by}">Yalnız soap opera (0, ${dec(by, 2)})</button>
      </div>
      <div class="w-kpi" id="k5"></div>
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>Goal</th><th>Değer</th><th>Hedef</th><th>${sv('i', '-')}</th><th>${sv('i', '+')}</th><th>Ceza</th></tr></thead>
        <tbody id="tb5"></tbody>
      </table></div>
      <div class="w-fb" id="st5"></div>
    </div>
    <p><b>Optimal çözümü doğrula:</b> Bütçe içinde en düşük cezayı veren <b>(${dec(M.hardOpt.x[0], 2)}, ${dec(M.hardOpt.x[1], 2)})</b> noktasında aşağıdaki değerleri gir.</p>
    ${K.qslots(3)}
    <div id="done5"></div>`;

    const svg = $(el, '#c5');
    let curP = null;

    function draw() {
      const { P, g: base } = drawPlaneBase(svg, M, { hatchId: 'gp0-h5' });
      curP = P;
      const ev = evalPoint(pt, M.goals, M.budget, 'hard');
      const atOpt = ev.feasible && Math.hypot(pt[0] - optX, pt[1] - optY) < 0.08;
      const px = P.X(pt[0]), py = P.Y(pt[1]);
      const col = !ev.feasible ? 'var(--bad)' : atOpt ? 'var(--good)' : 'var(--acc)';

      let g = base;
      g += `<g class="w-handle gp0-handle" data-h="pt">
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="18" fill="transparent"/>
        <circle class="gp0-vis" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6.5" style="stroke:${col}"/>
      </g>`;
      svg.innerHTML = g;

      $(el, '#v5x').textContent = dec(pt[0], 2);
      $(el, '#v5y').textContent = dec(pt[1], 2);
      $(el, '#r5x').value = pt[0];
      $(el, '#r5y').value = pt[1];

      $(el, '#k5').innerHTML = `
        <div><div class="k">Nokta (x<sub>1</sub>, x<sub>2</sub>)</div><div class="v">(${dec(pt[0], 2)}, ${dec(pt[1], 2)})</div></div>
        <div><div class="k">${M.budget.name} (≤ ${M.budget.b})</div><div class="v ${ev.budget.ok ? 'hi' : 'bad'}">${fDec(ev.budget.lhs, 2)} ${ev.budget.ok ? '✓' : '✗'}</div></div>
        <div><div class="k">Toplam ceza z</div><div class="v ${!ev.feasible ? 'bad' : atOpt ? 'hi' : 'ac'}">${ev.feasible ? fDec(ev.z, 2) : 'Uygunsuz'}</div></div>`;

      $(el, '#tb5').innerHTML = M.goals.map((G, i) => {
        const eg = ev.goals[i];
        return `<tr>
          <td><b style="color:${GCOLS[i]}">G${i + 1} · ${G.name}</b></td>
          <td class="num">${fDec(eg.lhs, 2)}</td>
          <td class="num">${G.t}</td>
          <td class="num ${eg.sm.gt(0) ? 'badc' : ''}">${fDec(eg.sm, 2)}</td>
          <td class="num ${eg.sp.gt(0) ? 'hl' : ''}">${fDec(eg.sp, 2)}</td>
          <td class="num">${fDec(eg.pen, 2)}</td>
        </tr>`;
      }).join('');

      const st = $(el, '#st5');
      if (!ev.feasible) {
        st.className = 'w-fb bad';
        st.innerHTML = `Bütçe aşıldı (${fDec(ev.budget.lhs, 2)} &gt; ${M.budget.b}). Hard constraint ihlal edilemez; bütçe içine dön.`;
      } else if (atOpt) {
        st.className = 'w-fb ok';
        st.innerHTML = `✓ Optimal noktadasın: (${dec(optX, 2)}, ${dec(optY, 2)}), en düşük ceza <b>z = ${dec(optZ, 2)}</b>.`;
      } else {
        st.className = 'w-fb';
        st.innerHTML = `Şu anki ceza z = ${fDec(ev.z, 2)}. Daha düşük cezalı bir bütçe-içi nokta var.`;
      }
    }

    drag(svg, (h, ev) => {
      if (!curP || h !== 'pt') return;
      const [x, y] = curP.inv(ev);
      const st = M.sliderStep;
      pt = [r4(Math.round(x / st) * st), r4(Math.round(y / st) * st)];
      draw();
    });
    $(el, '#r5x').addEventListener('input', (e) => { pt[0] = +e.target.value; draw(); });
    $(el, '#r5y').addEventListener('input', (e) => { pt[1] = +e.target.value; draw(); });
    el.querySelectorAll('[data-p]').forEach((b) => {
      b.onclick = () => {
        const p = b.dataset.p.split(',').map(Number);
        pt = [clamp(p[0], 0, M.plotMax[0]), clamp(p[1], 0, M.plotMax[1])];
        draw();
      };
    });

    K.chain(el, step5Specs(M), () => {
      $(el, '#done5').innerHTML = `<div class="w-callout"><b>Sonuç (${M.notes ? 'Örnek 1 · Priceler' : 'Ağırlıklı GP'}):</b> Optimal çözüm x = (${dec(M.hardOpt.x[0], 2)}, ${dec(M.hardOpt.x[1], 2)}), z = ${dec(M.hardOpt.z, 2)}. En yüksek cezalı hedefler korunur, açık en ucuz cezalı hedefe kaydırılır.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 6 · Modified Priceler (bütçe de goal) */
  function s6(el, sc) {
    const M = sc.main;
    let mode = 'goal';
    let w4 = 1;

    const hOpt = M.hardOpt;
    const gOpt = M.goalOpt;
    const overIdx = Math.max(0, hOpt.eval.goals.findIndex((g) => g.sp > 1e-9));
    const underIdx = Math.max(0, hOpt.eval.goals.findIndex((g) => g.sm > 1e-9));

    el.innerHTML = `${kick(M.notes ? 'Ders notu · Örnek 2' : 'Kesin kısıt ile hedef farkı')}<h2>${M.notes ? 'Modified Priceler: bütçe de bir goal olunca' : 'Bütçe de bir goal olunca ne değişir?'}</h2>
    <p>Şimdi bütçe kesin kısıt değil, 4. hedef olsun: <b>${linHtml(M.budget.a)} + ${sv(4, '-')} − ${sv(4, '+')} = ${M.budget.b}</b>. Aşılan her 1 ${M.budget.unit} için ceza <b>1</b> (${sv(4, '+')} amaca eklenir). İki modeli kıyasla.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
        <div class="w-seg" id="m6seg">
          <button type="button" data-m="hard">Model A: Bütçe hard</button>
          <button type="button" data-m="goal" class="on">Model B: Bütçe goal (+ s<sub>4</sub><sup>+</sup>)</button>
        </div>
        <span class="gp0-badge ok" id="b6">Feasible bölge genişledi</span>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="c6" role="img" aria-label="Hard bütçe ve goal bütçe optimal noktalarının karşılaştırması"></svg></div>
      <div class="gp0-legend">
        <span class="gp0-lg"><span class="gp0-sw-sq" style="background:var(--c-conf)"></span>Model A optimum (Hard)</span>
        <span class="gp0-lg"><span class="gp0-sw-dot" style="background:var(--good)"></span>Model B optimum (Goal)</span>
        <span class="gp0-lg"><span class="gp0-sw-box" style="background:var(--good-soft)"></span>3 hedef birden ✓</span>
      </div>
      <div style="margin-top:10px">
        <label style="display:block;font-size:13.5px">Bütçe aşım cezası <b>w<sub>4</sub> = <span id="vw6">1</span></b> <span class="w-note">(ders notunda w<sub>4</sub> = 1; ağırlığı oynatmak ek sezgi, notlarda yok)</span>
          <input type="range" id="rw6" min="0.5" max="20" step="0.5" value="1" aria-label="bütçe aşım cezası w4">
        </label>
        <div class="w-row" style="margin-top:4px">
          <button class="btn ghost sm" type="button" data-w="1">Not değeri (w₄ = 1)</button>
          <button class="btn ghost sm" type="button" data-w="15">Yüksek ceza (w₄ = 15)</button>
        </div>
      </div>
      <div class="w-kpi" id="k6"></div>
      <div class="w-tblwrap" style="margin-top:8px"><table class="w-tbl">
        <thead><tr><th>Model</th><th>x<sub>1</sub></th><th>x<sub>2</sub></th><th>${sv(overIdx + 1, '+')}</th><th>${sv(underIdx + 1, '-')}</th><th>${sv(4, '+')} (bütçe aşımı)</th><th>Toplam ceza z</th></tr></thead>
        <tbody id="tb6"></tbody>
      </table></div>
      <p class="w-note" style="margin-top:6px">Devirli ondalıklar 4 basamağa yuvarlanarak gösterilir${M.notes ? ' (notlarda Örnek 2 kesin kesirle verilir; burada ondalık karşılıkları gösterilir)' : ''}.</p>
    </div>
    <div id="m6"></div>
    <div id="done6"></div>`;

    const svg = $(el, '#c6');

    function draw() {
      const isGoal = mode === 'goal';
      const curG = packOpt(solveWeightedGP(M.goals, M.budget, 'goal', w4));
      const { P, g: base } = drawPlaneBase(svg, M, {
        hatchId: 'gp0-h6',
        budgetGoal: isGoal,
        topTag: isGoal ? 'Aşım izinli (s₄⁺)' : 'Bütçe dışı (yasak)',
      });
      const ax = P.X(hOpt.x[0]), ay = P.Y(hOpt.x[1]);
      const bx = P.X(curG.x[0]), by = P.Y(curG.x[1]);

      let g = base;
      // A'dan B'ye kayma çizgisi (farklılarsa)
      if (isGoal && Math.hypot(ax - bx, ay - by) > 8) {
        g += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="var(--good)" stroke-width="2" stroke-dasharray="4 3"/>`;
      }
      // Model A (kare işaret — renk körlüğü için farklı şekil)
      g += `<rect x="${(ax - 5.5).toFixed(1)}" y="${(ay - 5.5).toFixed(1)}" width="11" height="11" rx="2" fill="var(--c-conf)" stroke="var(--card)" stroke-width="1.8"/>`;
      // Model B (daire işaret)
      if (isGoal) {
        g += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.8"/>`;
      }
      svg.innerHTML = g;

      $(el, '#vw6').textContent = dec(w4, 1);
      $(el, '#rw6').value = w4;
      const bd = $(el, '#b6');
      if (!isGoal) {
        bd.className = 'gp0-badge bad';
        bd.textContent = 'Bütçe hard: aşım yasak';
      } else if (curG.eval.budget.sp <= 1e-9) {
        bd.className = 'gp0-badge warn';
        bd.textContent = 'w₄ çok yüksek: bütçe aşılmıyor';
      } else {
        bd.className = 'gp0-badge ok';
        bd.textContent = 'Bütçe goal: 3 hedef de tamam';
      }

      const active = isGoal ? curG : hOpt;
      $(el, '#k6').innerHTML = `
        <div><div class="k">Aktif optimum</div><div class="v">(${dec(active.x[0], 4)}, ${dec(active.x[1], 4)})</div></div>
        <div><div class="k">Bütçe aşımı ${sv(4, '+')}</div><div class="v ${active.eval.budget.sp > 1e-9 ? 'ac' : ''}">${dec(active.eval.budget.sp, 4)}</div></div>
        <div><div class="k">Toplam ceza z</div><div class="v hi">${dec(active.z, 4)}</div></div>`;

      const rowHtml = (name, res, hi) => `<tr class="${hi ? 'hlx' : ''}">
        <td><b>${name}</b></td>
        <td class="num">${dec(res.x[0], 4)}</td>
        <td class="num">${dec(res.x[1], 4)}</td>
        <td class="num">${dec(res.eval.goals[overIdx].sp, 4)}</td>
        <td class="num">${dec(res.eval.goals[underIdx].sm, 4)}</td>
        <td class="num">${dec(res.eval.budget.sp, 4)}</td>
        <td class="num"><b>${dec(res.z, 4)}</b></td>
      </tr>`;

      const extraRow = Math.abs(w4 - 1) > 1e-6
        ? rowHtml(`Model B (w₄ = ${dec(w4, 1)})`, curG, isGoal)
        : '';
      $(el, '#tb6').innerHTML =
        rowHtml('Model A (Hard bütçe)', hOpt, !isGoal) +
        rowHtml(M.notes ? 'Model B (Notlar, w₄ = 1)' : 'Model B (w₄ = 1)', gOpt, isGoal && Math.abs(w4 - 1) <= 1e-6) +
        extraRow;
    }

    $(el, '#m6seg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.m;
        $(el, '#m6seg').querySelectorAll('button').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        draw();
      };
    });
    $(el, '#rw6').addEventListener('input', (e) => {
      w4 = +e.target.value;
      mode = 'goal';
      $(el, '#m6seg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === 'goal'));
      draw();
    });
    el.querySelectorAll('[data-w]').forEach((b) => {
      b.onclick = () => {
        w4 = +b.dataset.w;
        mode = 'goal';
        $(el, '#m6seg').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.m === 'goal'));
        draw();
      };
    });

    mountMcq($(el, '#m6'), sc.s6Mcq, null, () => {
      $(el, '#done6').innerHTML = `<div class="w-callout"><b>Önemli fark:</b> Bir hard constraint'i goal'e çevirmek feasible bölgeyi genişletir; ceza ağırlığı çok büyürse (w<sub>4</sub> kaydırıcısında gördüğün gibi) goal davranışı hard constraint'e yaklaşır.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 7 · Sıra sende */
  function s7(el, sc) {
    const T = sc.turn;
    const st = { obj: false, tbl: false, z: false };

    el.innerHTML = `${kick(T.notInNotes ? 'Alıştırma · Karışık yönlü hedefler (notlarda yok)' : 'Alıştırma · Yeni sayılarla sıra sende')}<h2>Sıra sende: amaç kur, sapmaları ve cezayı hesapla</h2>
    <p>Bir atölyede x<sub>1</sub> = ${T.vNames[0]}, x<sub>2</sub> = ${T.vNames[1]}. Aşağıdaki üç hedefin yönü birbirinden farklı. Önce amaç fonksiyonunu seç, ardından verilen aday noktada sapmaları ve toplam cezayı hesapla.${T.notInNotes ? ' <span class="w-note">(Pratik örnek, notlarda yok.)</span>' : ''}</p>
    <div class="w-box">
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>Goal</th><th>İfade</th><th>Hedef</th><th>Birim ceza</th></tr></thead>
        <tbody>
          ${T.goals.map((G, i) => `<tr>
            <td><b>Goal ${i + 1} · ${G.name}</b></td>
            <td class="num">${linHtml(G.a)}</td>
            <td class="num">${dirWord(G.dir)} ${G.t} ${G.unit} (${dirSym(G.dir)})</td>
            <td class="num">${G.w}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
      <div class="w-quote" style="margin-bottom:0"><b>Aday çözüm:</b> x<sub>1</sub> = <b>${T.cand[0]}</b>, &nbsp; x<sub>2</sub> = <b>${T.cand[1]}</b>.</div>
    </div>
    <div id="m7"></div>
    <p class="w-note" id="w7">Sapma tablosu ve toplam ceza sorusu, amaç fonksiyonu doğru seçilince açılır.</p>
    <div id="p7" hidden>
      <p><b>1. Sapmaları hesapla:</b> (${T.cand[0]}, ${T.cand[1]}) noktasında her goal için sol tarafı, ${sv('i', '-')} ve ${sv('i', '+')} değerlerini doldur.</p>
      <div id="tb7"></div>
      <div id="q7z" style="margin-top:12px"></div>
    </div>
    <div id="done7"></div>`;

    const upd = () => {
      $(el, '#p7').hidden = !st.obj;
      $(el, '#w7').hidden = st.obj;
      if (st.obj && st.tbl && st.z) {
        $(el, '#done7').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> (${T.cand[0]}, ${T.cand[1]}) noktasında toplam ceza <b>z = ${T.z}</b>. Yalnızca amaç fonksiyonunda yer alan sapmaların cezalandığına dikkat et.</div>`;
      }
    };

    mountMcq($(el, '#m7'), T.objMcq, null, () => { st.obj = true; upd(); });
    mountTable($(el, '#tb7'), turnTable(T), () => { st.tbl = true; upd(); });
    mountQ($(el, '#q7z'), turnZSpec(T), () => { st.z = true; upd(); });
    upd();
  }

  /* ---------------- 8 · Özet ve tuzak testi */
  function s8(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Hard kısıt ile goal'ü ayır:</b> Kesinlikle ihlal edilemeyen kısıtlar (bütçe, Örnek 1) sapma almaz, normal LP kısıtı kalır.</li>
      <li><b>Her goal'ü eşitliğe çevir:</b> Daima <code>(sol taraf) + s<sub>i</sub><sup>−</sup> − s<sub>i</sub><sup>+</sup> = hedef</code> ve tüm değişkenler ≥ 0.</li>
      <li><b>Cezalanacak sapmayı seç (3.1):</b> "En az" → s<sub>i</sub><sup>−</sup>, "en fazla" → s<sub>i</sub><sup>+</sup>, "tam olarak" → s<sub>i</sub><sup>−</sup> ve s<sub>i</sub><sup>+</sup> birlikte.</li>
      <li><b>Amaç fonksiyonunu kur:</b> GP her zaman <b>min</b> problemidir; ağırlıklı GP'de <code>min z = Σ (ceza × istenmeyen sapma)</code>.</li>
      <li><b>Çözümü kontrol et:</b> Her goal constraint'te s<sub>i</sub><sup>−</sup> ve s<sub>i</sub><sup>+</sup> değişkenlerinden en az biri 0 olmalı; cezasız sapmalar z'ye katılmaz.</li>
    </ol></div>
    <div id="qz8"></div>
    <div class="w-row" style="margin-top:14px">
      <a class="btn ghost" href="#/d/gp-formulate">🧮 GP formülasyon alıştırması</a>
      <a class="btn ghost" href="#/t/3.0/kavram">✅ 3.0 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 47–49 (Bölüm 3 ve 3.1; Örnek 1 Priceler, Örnek 2 Modified Priceler).</p>`;

    mountQuiz($(el, '#qz8'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8];

  function mount(host, o) {
    injectStyle('gp0-walk-style', CSS);
    mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '3.0',
    title: 'Adım adım: Goal Programming & Deviational Variables',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      evalPoint,
      checkHardLPFeasible,
      solveWeightedGP,
      notesMain,
      genMain,
      turnSeed0,
      genTurn,
      step2Table,
      step5Specs,
      turnTable,
      turnZSpec,
    },
  });
})();
