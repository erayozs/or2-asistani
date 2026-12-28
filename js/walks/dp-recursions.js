/* Adım adım interaktif anlatım — 6.7 Formulating DP Recursions (ders notu s. 104–113, Winston 18.6).
   OR.registerWalk({ topic: '6.7', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notundaki örnekler:
     - Inventory kalıbı (6.4 / s. 104–105)
     - Fishery (Örnek 6.8 & 6.12: r = 40√x, c = 120x/b, β = 0.95, b₁ = 20, T = 10)
     - Power Plant (Örnek 6.9) & Wheat Sale (Örnek 6.10)
     - Refinery Capacity (Örnek 6.11)
     - Multiplicative Recursion (Örnek 6.13a: x₁+x₂+x₃ = 4, g₁ = x, g₂ = 2 − x, g₃ = x²)
     - Minimax Shortest Route (Örnek 6.13b: 10 şehir, f₁(1) = 8, yollar 1–3–5–8–10 ve 1–4–6–8–10)
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Bu konunun drill'i yok: çözücüler saf fonksiyon olarak yazılır ve tests/walk-dp-recursions.test.js içinde
   bağımsız ikinci yollarla (kaba kuvvet / alt-yukarı DP) doğrulanır. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, clamp, trap, mcq, $, kick, frac,
    mountQ, mountMcq, mountTable, mountQuiz, fitW, onResize,
  } = K;

  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const pathDash = (arr) => arr.join('–');
  const pathArrow = (arr) => arr.join(' → ');

  // ------------------------------------------------------------------ 1) Fishery saf çözücüsü (Örnek 6.8 & 6.12)
  const FISHERY_NOTES = { b0: 20, T: 10, beta: 0.95, revA: 40, costK: 120, growth: 1.2, bLast: 4, notes: true };

  const fishRev = (P, x) => (x <= 0 ? 0 : P.revA * Math.sqrt(x));
  const fishCost = (P, x, b) => (b <= 0 || x <= 0 ? 0 : (P.costK * x) / b);
  const fishNext = (P, b, x) => Math.round(P.growth * (b - x));

  // Örnek 6.12'deki Python kodunun birebir JS karşılığı: memoization ile özyinelemeli DP
  function solveFishery(P, betaOverride) {
    const beta = betaOverride !== undefined ? betaOverride : P.beta;
    const T = P.T;
    const memo = Object.create(null);
    const decX = Object.create(null);
    const nxtB = Object.create(null);
    let cacheHits = 0;
    let statesComputed = 0;

    function dp(t, b) {
      if (t === T + 1) return 0;
      const key = `${t},${b}`;
      if (memo[key] !== undefined) {
        cacheHits++;
        return memo[key];
      }
      statesComputed++;
      let best = -Infinity;
      let bx = 0;
      let bn = fishNext(P, b, 0);
      for (let x = 0; x <= b; x++) {
        const nb = fishNext(P, b, x);
        const val = fishRev(P, x) - fishCost(P, x, b) + beta * dp(t + 1, nb);
        if (val > best) {
          best = val;
          bx = x;
          bn = nb;
        }
      }
      memo[key] = best;
      decX[key] = bx;
      nxtB[key] = bn;
      return best;
    }

    const totalProfit = dp(1, P.b0);
    const plan = [];
    let b = P.b0;
    let disc = 1;
    for (let t = 1; t <= T; t++) {
      const key = `${t},${b}`;
      const x = decX[key];
      const rev = fishRev(P, x);
      const cost = fishCost(P, x, b);
      const profit = rev - cost;
      const nb = nxtB[key];
      plan.push({
        t,
        b,
        x,
        rev: r4(rev),
        cost: r4(cost),
        profit: r4(profit),
        discProfit: r4(disc * profit),
        nextB: nb,
      });
      b = nb;
      disc *= beta;
    }
    const maxStock = Math.max(...plan.map((s) => s.b));
    return {
      beta,
      totalProfit: r4(totalProfit),
      rawProfit: totalProfit,
      plan,
      catches: plan.map((s) => s.x),
      stocks: plan.map((s) => s.b),
      maxStock,
      statesComputed,
      cacheHits,
    };
  }

  function evalFisheryPlan(P, catches, betaOverride) {
    const beta = betaOverride !== undefined ? betaOverride : P.beta;
    let b = P.b0;
    let disc = 1;
    let total = 0;
    let valid = catches.length <= P.T;
    const steps = [];
    for (let i = 0; i < catches.length; i++) {
      const x = catches[i];
      if (!Number.isInteger(x) || x < 0 || x > b) valid = false;
      const cx = clamp(Math.round(x), 0, b);
      const rev = fishRev(P, cx);
      const cost = fishCost(P, cx, b);
      const profit = rev - cost;
      const nb = fishNext(P, b, cx);
      total += disc * profit;
      steps.push({ t: i + 1, b, x: cx, rev: r4(rev), cost: r4(cost), profit: r4(profit), discProfit: r4(disc * profit), nextB: nb });
      b = nb;
      disc *= beta;
    }
    return { valid, totalProfit: r4(total), rawProfit: total, nextB: b, steps };
  }

  function solveFisheryLastYear(P, bLast) {
    const rows = [];
    let bestF = -Infinity;
    let bestX = 0;
    for (let x = 0; x <= bLast; x++) {
      const rev = fishRev(P, x);
      const cost = fishCost(P, x, bLast);
      const profit = rev - cost;
      rows.push({ x, rev: r4(rev), cost: r4(cost), profit: r4(profit) });
      if (profit > bestF) { bestF = profit; bestX = x; }
    }
    return { b: bLast, bestF: r4(bestF), bestX, rows };
  }

  function genFishery(rng) {
    const b0 = rng.pick([16, 18, 20, 24]);
    const T = rng.pick([8, 9, 10]);
    const beta = rng.pick([0.85, 0.9, 0.95]);
    const bLast = rng.pick([4, 5, 6]);
    return { b0, T, beta, revA: 40, costK: 120, growth: 1.2, bLast, notes: false };
  }

  // ------------------------------------------------------------------ 2) Power Plant, Wheat, Refinery saf yardımcıları
  function powerPlantCheck(i, r, x) {
    const minX = r - i;
    const feasible = x >= minX - 1e-9;
    const nextState = r4(0.9 * i + x);
    const wrongAllDecay = r4(0.9 * (i + x));
    const wrongNoDecay = r4(i + x);
    const wrongLostPart = r4(0.1 * i + x);
    return { i, r, x, minX, feasible, nextState, wrongAllDecay, wrongNoDecay, wrongLostPart };
  }

  function wheatBounds(c, w, p, cap) {
    cap = cap || 1000;
    const minDw = -w;
    const cashCap = r4(c / p);
    const storeCap = cap - w;
    const maxDw = Math.min(cashCap, storeCap);
    return { minDw, maxDw, cashCap, storeCap, cap };
  }

  function wheatStep(c, w, p, dw, cap) {
    cap = cap || 1000;
    const okCash = p * dw <= c + 1e-9;
    const okSell = dw >= -w - 1e-9;
    const okStore = w + dw <= cap + 1e-9;
    return {
      feasible: okCash && okSell && okStore,
      okCash,
      okSell,
      okStore,
      nextC: r4(c - p * dw),
      nextW: r4(w + dw),
    };
  }

  function refineryStep(o, g, x, y) {
    const feasible = x >= 0 && x <= o && y >= 0 && y <= g;
    return { feasible, nextO: o - x, nextG: g - y };
  }

  function genStateCases(rng, def) {
    if (def) {
      return {
        power: { i: 100, r: 115, x: 20, unit: 'bin kWh', notes: true },
        wheat: { c: 3000, w: 600, p: 10, cap: 1000, sampleDw: -200, initC: 5000, initW: 1000, notes: true },
        refinery: { o: 5000, g: 10000, x: 1500, y: 3000, notes: true },
      };
    }
    const pi = rng.pick([80, 100, 120, 140]);
    const pr = pi + rng.pick([10, 15, 20, 25]);
    const px = pr - pi + rng.pick([5, 10, 15]);

    const wp = rng.pick([5, 8, 10, 12]);
    const cashBushels = rng.pick([200, 250, 300, 350]);
    const storeRoom = rng.pick([200, 300, 400, 500].filter((v) => v !== cashBushels));
    const wc = cashBushels * wp;
    const ww = 1000 - storeRoom;
    const sampleDw = -rng.pick([100, 150, 200, 250].filter((v) => v <= ww));

    const ro = rng.pick([4000, 5000, 6000]);
    const rg = rng.pick([8000, 10000, 12000]);
    const rx = rng.pick([1000, 1500, 2000].filter((v) => v < ro));
    const ry = rng.pick([2000, 3000, 4000].filter((v) => v < rg && v !== rx));

    return {
      power: { i: pi, r: pr, x: px, unit: 'bin kWh', notes: false },
      wheat: { c: wc, w: ww, p: wp, cap: 1000, sampleDw, initC: 5000, initW: 1000, notes: false },
      refinery: { o: ro, g: rg, x: rx, y: ry, notes: false },
    };
  }

  // ------------------------------------------------------------------ 3) Multiplicative Recursion saf çözücüsü (Örnek 6.13a)
  const MULT_NOTES = {
    S: 4,
    g: [
      [0, 1, 2, 3, 4],
      [2, 1, 0, -1, -2],
      [0, 1, 4, 9, 16],
    ],
    gTxt: ['x', '2 − x', 'x<sup>2</sup>'],
    notes: true,
  };

  function solveMult(M) {
    const S = M.S;
    const [g1, g2, g3] = M.g;
    const f3 = g3.slice(0, S + 1);
    const f2 = [];
    const x2 = [];
    const cands2 = [];
    let unique2 = true;
    for (let s = 0; s <= S; s++) {
      let best = -Infinity;
      let bx = 0;
      let ties = 0;
      const list = [];
      for (let x = 0; x <= s; x++) {
        const v = g2[x] * f3[s - x];
        list.push({ x, g: g2[x], fNext: f3[s - x], v });
        if (v > best) { best = v; bx = x; ties = 1; }
        else if (v === best) ties++;
      }
      f2[s] = best;
      x2[s] = bx;
      cands2[s] = list;
      if (s >= 1 && ties !== 1) unique2 = false;
    }

    let best1 = -Infinity;
    let bx1 = 0;
    let ties1 = 0;
    const cands1 = [];
    for (let x = 0; x <= S; x++) {
      const v = g1[x] * f2[S - x];
      cands1.push({ x, g: g1[x], fNext: f2[S - x], v });
      if (v > best1) { best1 = v; bx1 = x; ties1 = 1; }
      else if (v === best1) ties1++;
    }
    const a1 = bx1;
    const a2 = x2[S - a1];
    const a3 = S - a1 - a2;
    return {
      f3,
      f2,
      x2,
      cands2,
      f1: best1,
      x1: bx1,
      cands1,
      alloc: [a1, a2, a3],
      unique: unique2 && ties1 === 1,
      unique1: ties1 === 1,
      unique2,
    };
  }

  function genMult(rng) {
    const S = 4;
    const arr = (fn) => Array.from({ length: S + 1 }, (_, x) => fn(x));
    const G1 = [
      { txt: 'x', vals: arr((x) => x) },
      { txt: 'x + 1', vals: arr((x) => x + 1) },
      { txt: '2x', vals: arr((x) => 2 * x) },
      { txt: '2x + 1', vals: arr((x) => 2 * x + 1) },
    ];
    const G2 = [
      { txt: '3 − x', vals: arr((x) => 3 - x) },
      { txt: '4 − x', vals: arr((x) => 4 - x) },
      { txt: 'x + 1', vals: arr((x) => x + 1) },
      { txt: 'x + 2', vals: arr((x) => x + 2) },
      { txt: '2x + 1', vals: arr((x) => 2 * x + 1) },
    ];
    const G3 = [
      { txt: 'x<sup>2</sup>', vals: arr((x) => x * x) },
      { txt: 'x<sup>2</sup> + 1', vals: arr((x) => x * x + 1) },
      { txt: '2x + 1', vals: arr((x) => 2 * x + 1) },
      { txt: 'x + 1', vals: arr((x) => x + 1) },
    ];
    for (let tries = 0; tries < 2000; tries++) {
      const a = rng.pick(G1);
      const b = rng.pick(G2);
      const c = rng.pick(G3);
      if (a.txt === 'x' && b.txt === '2 − x' && c.txt === 'x<sup>2</sup>') continue;
      const M = { S, g: [a.vals, b.vals, c.vals], gTxt: [a.txt, b.txt, c.txt], notes: false };
      const sol = solveMult(M);
      if (!sol.unique) continue;
      if (sol.f1 <= 0 || sol.f1 > 180) continue;
      if (sol.f2.some((v) => v < 0)) continue;
      if (sol.alloc.filter((v) => v > 0).length < 2) continue;
      // Toplama tuzağı doğru cevapla çakışmasın (en azından f1 için)
      const addF1 = Math.max(...Array.from({ length: S + 1 }, (_, x) => M.g[0][x] + sol.f2[S - x]));
      if (addF1 === sol.f1) continue;
      return { M, sol };
    }
    throw new Error('dp-recursions multiplicative scenario generation failed');
  }

  // ------------------------------------------------------------------ 4) Minimax Shortest Route saf çözücüsü (Örnek 6.13b)
  const MINIMAX_STAGES = [[1], [2, 3, 4], [5, 6], [7, 8, 9], [10]];
  const MINIMAX_NOTES = {
    N: 5,
    n: 10,
    stages: MINIMAX_STAGES,
    c: {
      1: { 2: 10, 3: 7, 4: 6 },
      2: { 5: 9 },
      3: { 5: 7 },
      4: { 5: 11, 6: 7 },
      5: { 7: 8, 8: 7, 9: 10 },
      6: { 7: 8, 8: 6, 9: 7 },
      7: { 10: 13 },
      8: { 10: 8 },
      9: { 10: 9 },
    },
    notes: true,
  };

  const neighbors = (P, i) => Object.keys(P.c[i] || {}).map(Number).sort((a, b) => a - b);

  function collectPaths(opts, start, dest) {
    const out = [];
    function dfs(u, cur) {
      if (u === dest) { out.push(cur.slice()); return; }
      (opts[u] || []).forEach((v) => { cur.push(v); dfs(v, cur); cur.pop(); });
    }
    dfs(start, [start]);
    return out;
  }

  function solveMinimax(P) {
    const f = { [P.n]: 0 };
    const opts = {};
    const cands = {};
    for (let s = P.N - 2; s >= 0; s--) {
      for (const i of P.stages[s]) {
        const js = neighbors(P, i);
        let best = Infinity;
        const list = [];
        for (const j of js) {
          const w = P.c[i][j];
          const val = s === P.N - 2 ? w : Math.max(w, f[j]);
          list.push({ j, c: w, fNext: f[j], v: val });
          if (val < best) best = val;
        }
        f[i] = best;
        opts[i] = list.filter((x) => x.v === best).map((x) => x.j);
        cands[i] = list;
      }
    }
    const paths = collectPaths(opts, 1, P.n);
    return { f, opts, cands, paths, best: f[1] };
  }

  function solveAdditive(P) {
    const f = { [P.n]: 0 };
    const opts = {};
    const cands = {};
    for (let s = P.N - 2; s >= 0; s--) {
      for (const i of P.stages[s]) {
        const js = neighbors(P, i);
        let best = Infinity;
        const list = [];
        for (const j of js) {
          const w = P.c[i][j];
          const val = w + f[j];
          list.push({ j, c: w, fNext: f[j], v: val });
          if (val < best) best = val;
        }
        f[i] = best;
        opts[i] = list.filter((x) => x.v === best).map((x) => x.j);
        cands[i] = list;
      }
    }
    const paths = collectPaths(opts, 1, P.n);
    return { f, opts, cands, paths, best: f[1] };
  }

  function evalNetPath(P, path) {
    const legs = [];
    let sum = 0;
    let peak = -Infinity;
    for (let k = 0; k + 1 < path.length; k++) {
      const w = P.c[path[k]][path[k + 1]];
      legs.push(w);
      sum += w;
      if (w > peak) peak = w;
    }
    return { path, legs, sum, peak };
  }

  function allPathsEval(P) {
    const out = [];
    function dfs(u, path, sum, peak) {
      if (u === P.n) { out.push({ path: path.slice(), sum, peak }); return; }
      neighbors(P, u).forEach((v) => {
        const w = P.c[u][v];
        path.push(v);
        dfs(v, path, sum + w, Math.max(peak, w));
        path.pop();
      });
    }
    dfs(1, [1], 0, -Infinity);
    return out;
  }

  function genMinimax(rng) {
    const topo = {
      1: [2, 3, 4],
      2: [5],
      3: [5],
      4: [5, 6],
      5: [7, 8, 9],
      6: [7, 8, 9],
      7: [10],
      8: [10],
      9: [10],
    };
    for (let tries = 0; tries < 4000; tries++) {
      const c = {};
      Object.keys(topo).forEach((u) => {
        c[u] = {};
        topo[u].forEach((v) => { c[u][v] = rng.int(4, 15); });
      });
      const P = { N: 5, n: 10, stages: MINIMAX_STAGES, c, notes: false };
      const mm = solveMinimax(P);
      const add = solveAdditive(P);
      if (mm.paths.length !== 1 || add.paths.length !== 1) continue;
      if (mm.opts[5].length !== 1 || mm.opts[6].length !== 1 || mm.opts[4].length !== 1) continue;
      // Minimax'ta üst arc büyükse gizli eşit yollar çıkabilir; tüm 1→10 yolları arasında tek optimum olsun
      const all = allPathsEval(P);
      const peakHits = all.filter((e) => e.peak === mm.best);
      if (peakHits.length !== 1) continue;
      const mEv = evalNetPath(P, mm.paths[0]);
      const aEv = evalNetPath(P, add.paths[0]);
      // Minimax en iyi yol ile toplamsal en kısa yol farklı olsun (fark net görünsün)
      if (pathDash(mm.paths[0]) === pathDash(add.paths[0])) continue;
      if (aEv.peak <= mEv.peak || mEv.sum <= aEv.sum) continue;
      // Stage 1 adayları tamamen eşit olmasın
      const s1vals = new Set(mm.cands[1].map((x) => x.v));
      if (s1vals.size < 2) continue;
      return { P, mm, add };
    }
    throw new Error('dp-recursions minimax scenario generation failed');
  }

  // ------------------------------------------------------------------ 5) Saf soru & tablo üreteçleri
  // Adım 1: Üç soru kalıbı (Inventory Ex 6.4 üzerinde)
  function step1Mcqs(rs) {
    return [
      mcq(
        rs,
        '<b>Soru 1 — İzin verilen kararlar (feasible decisions):</b> Ay t başında i<sub>t</sub> stok, talep d<sub>t</sub>, üretim kapasitesi 5 ve ay sonu depo sınırı 4. Üretim x<sub>t</sub> ∈ {0, 1, …, 5} hangi koşulu sağlamalıdır?',
        [
          '0 ≤ i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub> ≤ 4',
          '0 ≤ i<sub>t</sub> + x<sub>t</sub> ≤ 4',
          '0 ≤ x<sub>t</sub> − d<sub>t</sub> ≤ 4',
          'i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub> ≥ 5',
        ],
        0,
        'Ay sonu stoğu i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub> olur: talebi karşılamak için ≥ 0, depo kapasitesi yüzünden ≤ 4 olmalıdır.',
        {
          1: 'Ay t talebi d<sub>t</sub> düşülmedi; depo sınırı üretim sonrası değil, talep karşılandıktan sonraki ay sonu stoğuna uygulanır.',
          2: 'Ay başı stoğu i<sub>t</sub> unutuldu; eldeki stok da talebi karşılamada kullanılır.',
          3: '5 sayısı ay sonu depo alt sınırı değil, üretim üst sınırıdır (x<sub>t</sub> ≤ 5).',
        },
        { optw: 220 }
      ),
      mcq(
        rs,
        '<b>Soru 2 — Stage t maliyeti:</b> Ay t\'de x<sub>t</sub> birim üretilirse o ayda oluşan maliyet nedir? (Üretim c(x<sub>t</sub>), ay sonu holding birim başı 0.50)',
        [
          'c(x<sub>t</sub>) + 0.50(i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>)',
          'c(x<sub>t</sub>) + 0.50·i<sub>t</sub>',
          'c(x<sub>t</sub>)',
          'c(x<sub>t</sub>) + 0.50(i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>) + f<sub>t+1</sub>(i<sub>t</sub>)',
        ],
        0,
        'O stage\'in kendi maliyeti: üretim maliyeti c(x<sub>t</sub>) artı ay sonu stoğu (i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>) üzerinden holding maliyetidir.',
        {
          1: 'Holding maliyeti ay başı stoğuna (i<sub>t</sub>) değil, ay sonu stoğuna (i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>) uygulanır.',
          2: 'Stokta kalan ürünlerin holding maliyeti (0.50 birim başı) unutuldu.',
          3: 'f<sub>t+1</sub> gelecek ayların maliyetidir (stage t maliyeti değildir); ayrıca yeni state i<sub>t</sub> değil i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub> olur.',
        },
        { optw: 240 }
      ),
      mcq(
        rs,
        '<b>Soru 3 — Sonraki state:</b> Ay t\'de x<sub>t</sub> üretilince ay t + 1 başındaki state i<sub>t+1</sub> ne olur?',
        [
          'i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>',
          'i<sub>t</sub> + x<sub>t</sub>',
          'x<sub>t</sub> − d<sub>t</sub>',
          'i<sub>t</sub> − d<sub>t</sub>',
        ],
        0,
        'Ay t\'nin sonundaki stok, bir sonraki ayın başlangıç stoğudur: i<sub>t+1</sub> = i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>.',
        {
          1: 'Ay t talebi d<sub>t</sub> müşteriye teslim edildiği için stoktan düşülmelidir.',
          2: 'Önceki aydan devreden başlangıç stoğu i<sub>t</sub> eklenmedi.',
          3: 'Ay t içinde üretilen x<sub>t</sub> birimler stoğa eklenmedi.',
        },
        { optw: 180 }
      ),
    ];
  }

  // Adım 2: Son yıl (t = T) hızlı kontrol sorusu
  function step2LastYearSpec(fish) {
    const b = fish.bLast;
    const ly = solveFisheryLastYear(fish, b);
    const ans = ly.bestF;
    const unitCost = fish.costK / b; // b ∈ {4, 5, 6} için tam sayı: 30, 24, 20
    return {
      label: `Son yılda (t = T) gelecek yok: f<sub>T</sub>(b) = max<sub>0 ≤ x ≤ b</sub> { 40√x − ${frac('120x', 'b')} }. Gölde <b>b = ${b}</b> bin levrek varken x = 0, 1, …, ${b} için maksimum net kâr <b>f<sub>T</sub>(${b})</b> kaçtır?`,
      aria: `Son yıl b=${b} için maksimum net kâr fT`,
      ans,
      tol: 1e-6,
      show: dec(ans),
      sol: `x = 1 için 40√1 − (${fish.costK} · 1) ÷ ${b} = 40 − ${unitCost} = ${dec(ans)} (x = 0 ⇒ 0, x = 2 ⇒ ${dec(ly.rows[2].profit, 2)}). En büyük değer ${dec(ans)}.`,
      ok: `Doğru: f<sub>T</sub>(${b}) = ${dec(ans)} (x<sub>T</sub> = ${ly.bestX}). Gölde az balık varken tümünü avlamak maliyeti patlatır.`,
      hint: `x = 0, 1, 2 için 40√x − ${unitCost}x değerlerini hesapla ve en büyüğünü yaz.`,
      traps: [
        trap(ans, ly.bestX, 0.01, 'Bu avlanan miktar x<sub>T</sub>; soru maksimum net kâr olan f<sub>T</sub> değerini soruyor.'),
        trap(ans, 40, 0.01, 'Yalnızca gelir r(1) = 40 alındı; av maliyeti c(1, b) düşülmedi.'),
        trap(ans, 0, 0.01, 'x = 0 hiç avlamamak 0 verir; x = 1 için pozitif kâr elde ediliyor.'),
        trap(ans, ly.rows[b].profit, 0.05, 'Son yılda gölü tamamen boşaltmak (x = b) maliyet 120 olduğundan her zaman kârlı değildir; daha küçük x değerlerini dene.'),
      ].filter(Boolean),
    };
  }

  // Adım 3: Fishery recursion parça kurulumu (3 MCQ)
  function step3Mcqs(rs) {
    return [
      mcq(
        rs,
        '<b>Parça ① — İzin verilen kararlar:</b> Yıl t başında gölde b<sub>t</sub> levrek varken av miktarı x<sub>t</sub> hangi aralıktadır?',
        [
          '0 ≤ x<sub>t</sub> ≤ b<sub>t</sub>',
          '0 ≤ x<sub>t</sub> ≤ 1.2·b<sub>t</sub>',
          'x<sub>t</sub> ≥ b<sub>t</sub>',
          '0 ≤ x<sub>t</sub> ≤ b<sub>t+1</sub>',
        ],
        0,
        'Gölde olandan fazla levrek avlanamaz ve av miktarı negatif olamaz: 0 ≤ x<sub>t</sub> ≤ b<sub>t</sub>.',
        {
          1: 'Üreme (%20 artış) avlamadan önce değil, yıl sonunda kalan balıklar üzerinde gerçekleşir.',
          2: 'Gölde mevcut olandan fazla balık avlamak imkânsızdır.',
          3: 'b<sub>t+1</sub> gelecek yılın stoğudur ve seçeceğin x<sub>t</sub> kararına bağlıdır; karar sınırı mevcut stok b<sub>t</sub> ile belirlenir.',
        },
        { optw: 180 }
      ),
      mcq(
        rs,
        '<b>Parça ② — Yıl t net kârı:</b> b<sub>t</sub> balık varken x<sub>t</sub> balık avlanırsa o yılın net kârı nedir?',
        [
          'r(x<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub>)',
          'r(x<sub>t</sub>) + c(x<sub>t</sub>, b<sub>t</sub>)',
          'r(b<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub>)',
          'r(x<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub> − x<sub>t</sub>)',
        ],
        0,
        'Gelir satılan miktara r(x<sub>t</sub>), yakalama maliyeti ise hem av miktarına hem yıl başı stoğuna c(x<sub>t</sub>, b<sub>t</sub>) bağlıdır; net kâr gelir − maliyet.',
        {
          1: 'c(x<sub>t</sub>, b<sub>t</sub>) bir maliyettir; kârı bulmak için toplanmaz, gelirden çıkarılır.',
          2: 'Gelir göldeki tüm balıktan (b<sub>t</sub>) değil, yalnızca avlanıp satılan x<sub>t</sub> balıktan gelir.',
          3: 'Problem tanımında maliyet yıl sonu kalan balığa değil, yıl başındaki stok b<sub>t</sub> değerine bağlıdır.',
        },
        { optw: 220 }
      ),
      mcq(
        rs,
        '<b>Parça ③ — Sonraki yılın state\'i b<sub>t+1</sub>:</b> Yıl sonunda kalan balıklar %20 çoğaldığına göre t + 1. yıl başındaki balık sayısı nedir?',
        [
          '1.2(b<sub>t</sub> − x<sub>t</sub>)',
          '1.2·b<sub>t</sub> − x<sub>t</sub>',
          '0.2(b<sub>t</sub> − x<sub>t</sub>)',
          'b<sub>t</sub> − x<sub>t</sub>',
        ],
        0,
        'Önce x<sub>t</sub> avlanır, gölde b<sub>t</sub> − x<sub>t</sub> kalır; sonra kalan balıklar %20 artarak 1.2(b<sub>t</sub> − x<sub>t</sub>) olur.',
        {
          1: 'Bu formül avlanan balıkların da %20 ürediğini varsayar! Çoğalma yalnızca kalan b<sub>t</sub> − x<sub>t</sub> üzerinde olur.',
          2: '0.2(b<sub>t</sub> − x<sub>t</sub>) yalnızca yeni doğan artıştır; mevcut b<sub>t</sub> − x<sub>t</sub> balığı da eklemelisin.',
          3: 'Balıkların %20 üremesini (1.2 çarpanını) unuttun.',
        },
        { optw: 180 }
      ),
    ];
  }

  // Adım 4: β iskonto MCQ
  function step4Mcq(rs) {
    return mcq(
      rs,
      'İskonto faktörü <b>β</b> küçüldükçe (örneğin 0.95 değerinden 0.50 değerine indiğinde) optimal av politikası nasıl değişir ve recursion\'da β hangi terimi çarpar?',
      [
        'Gelecek kârların bugünkü değeri azalır ⇒ ilk yıllarda daha çok avlanır; β yalnızca f<sub>t+1</sub> terimini çarpar',
        'Gelecek kârların değeri artar ⇒ ilk yıllarda daha az avlanır; β yalnızca f<sub>t+1</sub> terimini çarpar',
        'İlk yıllarda daha çok avlanır; β hem bugünün kârını hem f<sub>t+1</sub> terimini çarpar',
        'β yalnızca sonraki state içindeki 1.2 çoğalma katsayısını küçültür',
      ],
      0,
      'β &lt; 1, t + 1. yıldaki $1 tutarının t. yıldaki β dolar değerinde olduğunu gösterir. Bugünün kârı r(x) − c(x, b) iskontolanmaz; yalnız gelecek değeri f<sub>t+1</sub> terimi β ile çarpılır. β düştükçe yarın beklemenin cazibesi azalır ve bugün daha çok avlanır.',
      {
        1: 'Tam tersi: β küçülünce yarının parası bugüne göre ucuzlar; bu yüzden beklemek yerine erken avlanmak avantajlı olur.',
        2: 'Bugünün kârı zaten t. yılın başındadır, tekrar β ile çarpılmaz.',
        3: '1.2 biyolojik üreme oranıdır; β ise finansal iskonto faktörüdür ve state geçişine değil f<sub>t+1</sub> önüne gelir.',
      }
    );
  }

  // Adım 5: Power Plant ve Wheat sayı soruları + 2D state MCQ
  function step5PowerSpecs(pw) {
    const chk = powerPlantCheck(pw.i, pw.r, pw.x);
    return [
      {
        label: `① Yıl başında kapasite i<sub>t</sub> = ${pw.i}, gereken kapasite r<sub>t</sub> = ${pw.r} (${pw.unit}). Talebi karşılamak için eklenmesi gereken <b>en az</b> kapasite (x<sub>t</sub> ≥ r<sub>t</sub> − i<sub>t</sub>) =`,
        aria: 'Power plant en az eklenmesi gereken kapasite',
        ans: chk.minX,
        tol: 1e-6,
        show: dec(chk.minX),
        sol: `i<sub>t</sub> + x<sub>t</sub> ≥ r<sub>t</sub> ⇒ x<sub>t</sub> ≥ ${pw.r} − ${pw.i} = ${dec(chk.minX)}`,
        ok: `Doğru: en az ${dec(chk.minX)} ${pw.unit} eklenmeli (x<sub>t</sub> ≥ ${dec(chk.minX)}).`,
        hint: 'i_t + x_t ≥ r_t eşitsizliğinden x_t için alt sınırı (r_t − i_t) hesapla.',
        traps: [
          trap(chk.minX, pw.r, 0.01, 'Bu toplam gereken kapasite r<sub>t</sub>; eldeki i<sub>t</sub> kapasitesini düşmeyi unuttun.'),
          trap(chk.minX, -chk.minX, 0.01, 'İşaret ters: r<sub>t</sub> − i<sub>t</sub> hesaplanmalı, i<sub>t</sub> − r<sub>t</sub> değil.'),
        ].filter(Boolean),
      },
      {
        label: `② Bu yıl x<sub>t</sub> = ${pw.x} (${pw.unit}) eklenirse, gelecek yılın başındaki kapasite state'i <b>i<sub>t+1</sub></b> =`,
        aria: 'Power plant gelecek yıl kapasite state değeri',
        ans: chk.nextState,
        tol: 1e-6,
        show: dec(chk.nextState),
        sol: `0.9·${pw.i} + ${pw.x} = ${dec(0.9 * pw.i)} + ${pw.x} = ${dec(chk.nextState)}`,
        ok: `Doğru: i<sub>t+1</sub> = ${dec(chk.nextState)} ${pw.unit}. Eski kapasite %10 eskir, yeni eklenen ilk yıl eskimez.`,
        hint: 'Eski kapasitenin %90\'ı kalır (0.9·i_t) ve yeni eklenen x_t tam olarak eklenir.',
        traps: [
          trap(chk.nextState, chk.wrongAllDecay, 0.05, 'Yeni eklenen kapasite ilk yıl eskimez! 0.9 katsayısı (i<sub>t</sub> + x<sub>t</sub>) toplamına değil, yalnız eski kapasite i<sub>t</sub> değerine uygulanır.'),
          trap(chk.nextState, chk.wrongNoDecay, 0.05, 'Eski kapasitenin %10 eskimesini unuttun; 0.9·i<sub>t</sub> + x<sub>t</sub> hesapla.'),
          trap(chk.nextState, chk.wrongLostPart, 0.05, '0.1·i<sub>t</sub> eskiyen kısımdır, kalan kısım değil; kalan kısım 0.9·i<sub>t</sub> olur.'),
        ].filter(Boolean),
      },
    ];
  }

  function step5WheatMcq(rs) {
    return mcq(
      rs,
      '<b>Wheat Sale (Örnek 6.10):</b> Ay t\'de kaç bushel buğday alacağını (Δw<sub>t</sub> ≥ 0) veya satacağını (Δw<sub>t</sub> ≤ 0) seçmek için yalnız buğday stoğu w<sub>t</sub> yeterli midir?',
      [
        'Hayır; harcama sınırını kontrol etmek için eldeki nakit c<sub>t</sub> de bilinmelidir ⇒ state iki boyutludur: (c<sub>t</sub>, w<sub>t</sub>)',
        'Evet; yalnız w<sub>t</sub> yeterlidir çünkü nakit sadece ay 6 sonunda gerekir',
        'Hayır; önceki aylardaki tüm buğday fiyatları da state içine konmalıdır',
        'Evet; çünkü her ay sabit 1000 bushel buğday alınır',
      ],
      0,
      'Alım kısıtı p<sub>t</sub>·Δw<sub>t</sub> ≤ c<sub>t</sub> eldeki nakde, satış ve ambar kısıtları ise w<sub>t</sub> stoğuna bağlıdır. İkisi birden bilinmeden feasible karar kümesi kurulamaz ⇒ state = (c<sub>t</sub>, w<sub>t</sub>).',
      {
        1: 'Ay t içinde eldeki nakitten fazla buğday satın alamazsın; nakit c<sub>t</sub> bilinmeden üst sınır c<sub>t</sub> ÷ p<sub>t</sub> bulunamaz.',
        2: 'Geçmiş fiyatlar kalan aylardaki kararları etkilemez; deterministik modelde gelecek fiyatlar p<sub>t</sub> zaten bilinmektedir.',
        3: 'Ambar kapasitesi 1000 bushel üst sınırdır; her ay alım veya satım miktarı serbestçe seçilir.',
      }
    );
  }

  function step5WheatSpecs(wh) {
    const bnd = wheatBounds(wh.c, wh.w, wh.p, wh.cap);
    const otherBound = bnd.cashCap === bnd.maxDw ? bnd.storeCap : bnd.cashCap;
    const st = wheatStep(wh.c, wh.w, wh.p, wh.sampleDw, wh.cap);
    const wrongSignC = r4(wh.c + wh.p * wh.sampleDw);
    return [
      {
        label: `① Nakit c<sub>t</sub> = $${wh.c}, stok w<sub>t</sub> = ${wh.w} bushel, fiyat p<sub>t</sub> = $${wh.p} ve ambar sınırı ${wh.cap}. Bu ay <b>en fazla kaç bushel satın alınabilir</b> (Δw<sub>t</sub> üst sınırı)?`,
        aria: 'Wheat en fazla satın alınabilecek bushel miktarı',
        ans: bnd.maxDw,
        tol: 1e-6,
        show: dec(bnd.maxDw),
        sol: `min{ ${wh.c} ÷ ${wh.p} = ${dec(bnd.cashCap)}, ${wh.cap} − ${wh.w} = ${dec(bnd.storeCap)} } = ${dec(bnd.maxDw)}`,
        ok: `Doğru: en çok ${dec(bnd.maxDw)} bushel alınabilir (iki sınırın küçüğü).`,
        hint: 'Hem nakit sınırını (c_t ÷ p_t) hem boş ambar yerini (1000 − w_t) hesapla ve ikisinin küçüğünü al.',
        traps: [
          trap(bnd.maxDw, otherBound, 0.01, 'İki kısıtın büyüğünü değil <b>küçüğünü</b> almalısın: hem nakit hem ambar sınırı aynı anda sağlanmalı.'),
          trap(bnd.maxDw, wh.cap, 0.01, '1000 toplam ambar kapasitesidir; mevcut w<sub>t</sub> stoğunu ve nakit sınırını dikkate al.'),
          trap(bnd.maxDw, wh.w, 0.01, 'Bu eldeki mevcut stok (satış sınırı); soru bu ay en fazla kaç bushel <b>alınabileceğini</b> soruyor.'),
        ].filter(Boolean),
      },
      {
        label: `② Aynı durumda <b>Δw<sub>t</sub> = ${dec(wh.sampleDw)}</b> (satış) seçilirse, sonraki ayın nakdi <b>c<sub>t+1</sub> = c<sub>t</sub> − p<sub>t</sub>·Δw<sub>t</sub></b> kaç dolar olur?`,
        aria: 'Wheat sonraki ay nakit c t+1',
        ans: st.nextC,
        tol: 1e-6,
        show: dec(st.nextC),
        sol: `${wh.c} − ${wh.p}·(${dec(wh.sampleDw)}) = ${wh.c} + ${dec(wh.p * Math.abs(wh.sampleDw))} = ${dec(st.nextC)}`,
        ok: `Doğru: satış yapınca nakit artar, c<sub>t+1</sub> = $${dec(st.nextC)} (yeni stok w<sub>t+1</sub> = ${dec(st.nextW)}).`,
        hint: 'Δw_t negatif olduğu için satış yapılıyor; c_t − p_t·Δw_t işleminde eksi ile eksi artı olur.',
        traps: [
          trap(st.nextC, wrongSignC, 0.01, 'İşaret tuzağı! Δw<sub>t</sub> negatif olduğu için buğday <b>satılıyor</b> ve nakit azalmaz, artar.'),
          trap(st.nextC, st.nextW, 0.01, 'Bu yeni buğday stoğu w<sub>t+1</sub>; soru yeni nakit c<sub>t+1</sub> değerini soruyor.'),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 6: Refinery MCQ ve sayı soruları
  function step6Mcq(rs) {
    return mcq(
      rs,
      'Ders notunda (17) denkleminde baskı hatasıyla <code>c<sub>t</sub>(o<sub>t</sub>, g<sub>t</sub>)</code> yazıyor. Saha t\'nin kurulum maliyeti neden <b>c<sub>t</sub>(x<sub>t</sub>, y<sub>t</sub>)</b> olmalıdır?',
      [
        'Saha t\'de kalan toplam kapasite (o<sub>t</sub>, g<sub>t</sub>) değil, yalnızca o sahada kurulmasına karar verilen (x<sub>t</sub>, y<sub>t</sub>) miktarı için ödeme yapılır',
        'Çünkü o<sub>t</sub> ve g<sub>t</sub> yalnızca stage 4\'te tanımlıdır',
        'Çünkü c<sub>t</sub> fonksiyonu her sahada sıfırdır',
        'Çünkü x<sub>t</sub> ve y<sub>t</sub> tüm sahaların toplam kapasitesidir',
      ],
      0,
      'State (o<sub>t</sub>, g<sub>t</sub>) sahalar t, …, 4 boyunca hâlâ kurulması gereken <b>kalan</b> kapasitedir. Saha t\'de bunun (x<sub>t</sub>, y<sub>t</sub>) kadarı kurulur; gerisi (o<sub>t</sub> − x<sub>t</sub>, g<sub>t</sub> − y<sub>t</sub>) sonraki sahalara kalır. Tek saha kaldığında (t = 4) zorunlu olarak x<sub>4</sub> = o<sub>4</sub>, y<sub>4</sub> = g<sub>4</sub> olur ve f<sub>4</sub>(o<sub>4</sub>, g<sub>4</sub>) = c<sub>4</sub>(o<sub>4</sub>, g<sub>4</sub>) elde edilir.',
      {
        1: '(o<sub>t</sub>, g<sub>t</sub>) her stage\'de tanımlı state çiftidir; sorun maliyetin kalan miktara değil o sahada kurulan miktara bağlı olmasıdır.',
        2: 'Her sahada rafineri kurmanın pozitif bir maliyeti c<sub>t</sub>(x<sub>t</sub>, y<sub>t</sub>) vardır.',
        3: 'Toplam kalan kapasite (o<sub>t</sub>, g<sub>t</sub>) çiftidir; (x<sub>t</sub>, y<sub>t</sub>) yalnız saha t\'de kurulan miktardır.',
      }
    );
  }

  function step6RefSpecs(rf) {
    const st = refineryStep(rf.o, rf.g, rf.x, rf.y);
    return [
      {
        label: `① Başlangıçta (o<sub>1</sub>, g<sub>1</sub>) = (${rf.o}, ${rf.g}). Saha 1'de x<sub>1</sub> = ${rf.x} petrol ve y<sub>1</sub> = ${rf.y} benzin kapasitesi kurulursa, sahalar 2–4 için kalan petrol kapasitesi <b>o<sub>2</sub></b> =`,
        aria: 'Refinery saha 2 kalan petrol kapasitesi o2',
        ans: st.nextO,
        tol: 1e-6,
        show: dec(st.nextO),
        sol: `o<sub>2</sub> = o<sub>1</sub> − x<sub>1</sub> = ${rf.o} − ${rf.x} = ${dec(st.nextO)}`,
        ok: `Doğru: o<sub>2</sub> = ${dec(st.nextO)} varil/gün.`,
        hint: 'Başlangıç petrol hedefinden (o₁) saha 1\'de kurulan petrol kapasitesini (x₁) çıkar.',
        traps: [
          trap(st.nextO, rf.o + rf.x, 0.01, 'Kapasite kurdukça kalan ihtiyaç artmaz, azalır: o<sub>1</sub> − x<sub>1</sub>.'),
          trap(st.nextO, st.nextG, 0.01, 'Bu kalan benzin kapasitesi g<sub>2</sub>; burada petrol kapasitesi o<sub>2</sub> soruluyor.'),
        ].filter(Boolean),
      },
      {
        label: `② Aynı karar için sahalar 2–4'e kalan benzin kapasitesi <b>g<sub>2</sub></b> =`,
        aria: 'Refinery saha 2 kalan benzin kapasitesi g2',
        ans: st.nextG,
        tol: 1e-6,
        show: dec(st.nextG),
        sol: `g<sub>2</sub> = g<sub>1</sub> − y<sub>1</sub> = ${rf.g} − ${rf.y} = ${dec(st.nextG)}`,
        ok: `Doğru: g<sub>2</sub> = ${dec(st.nextG)} varil/gün. Sonraki state: (${dec(st.nextO)}, ${dec(st.nextG)}).`,
        hint: 'Başlangıç benzin hedefinden (g₁) saha 1\'de kurulan benzin kapasitesini (y₁) çıkar.',
        traps: [
          trap(st.nextG, rf.g + rf.y, 0.01, 'Kalan kapasite azalır: g<sub>1</sub> − y<sub>1</sub> hesapla.'),
          trap(st.nextG, st.nextO, 0.01, 'Bu petrol kapasitesi o<sub>2</sub>; burada benzin kapasitesi g<sub>2</sub> soruluyor.'),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 7: Multiplicative Stage 2 tablosu ve Stage 1 + retrace soruları
  function multStage2Table(M, sol) {
    const S = M.S;
    const rows = [];
    for (let s = 0; s <= S; s++) {
      if (s === 0) {
        rows.push(['0', dec(sol.f3[0]), dec(sol.f2[0]), dec(sol.x2[0])]);
      } else {
        const f2s = sol.f2[s];
        const x2s = sol.x2[s];
        const addWrong = Math.max(...Array.from({ length: s + 1 }, (_, x) => M.g[1][x] + sol.f3[s - x]));
        rows.push([
          String(s),
          dec(sol.f3[s]),
          {
            ans: f2s,
            tol: 1e-6,
            show: dec(f2s),
            aria: `Stage 2 s=${s} için f2 değeri`,
            hint: `x = 0, …, ${s} için g₂(x) · f₃(${s} − x) çarpımlarının en büyüğünü yaz.`,
            traps: [
              trap(f2s, addWrong, 0.01, 'Toplama yaptın! Bu çarpımsal bir recursion: g<sub>2</sub>(x) ile f<sub>3</sub>(s − x) toplanmaz, <b>çarpılır</b>.'),
              trap(f2s, sol.f3[s], 0.01, 'Yalnızca f<sub>3</sub>(s) değerini yazdın; g<sub>2</sub>(x) ile çarpmayı unutma.'),
              trap(f2s, x2s, 0.01, 'Bu sütuna karar x<sub>2</sub> değil, maksimum çarpım değeri f<sub>2</sub>(s) yazılır.'),
            ].filter(Boolean),
          },
          {
            ans: x2s,
            tol: 1e-6,
            show: dec(x2s),
            aria: `Stage 2 s=${s} için optimal x2 kararı`,
            hint: `f₂(${s}) maksimum çarpımını veren x₂ değerini yaz.`,
            traps: [
              trap(x2s, f2s, 0.01, 'Bu çarpım değeri f<sub>2</sub>(s); bu sütuna onu sağlayan x<sub>2</sub> kararı yazılır.'),
              trap(x2s, s - x2s, 0.01, 'Bu x<sub>3</sub> için kalan pay (s − x<sub>2</sub>); burada x<sub>2</sub> soruluyor.'),
            ].filter(Boolean),
          },
        ]);
      }
    }
    return {
      head: ['Kalan s', `f<sub>3</sub>(s) = ${M.gTxt[2]}`, 'f<sub>2</sub>(s)', 'x<sub>2</sub>(s)'],
      rows,
      hint: 'Her satırda x = 0, …, s için g₂(x) · f₃(s − x) çarpımını hesaplayıp en büyüğünü seç.',
    };
  }

  function multStage1Specs(M, sol) {
    const S = M.S;
    const [a1, a2, a3] = sol.alloc;
    const addWrong = Math.max(...Array.from({ length: S + 1 }, (_, x) => M.g[0][x] + sol.f2[S - x]));
    const rem1 = S - a1;
    return [
      {
        label: `① Stage 1: f<sub>1</sub>(${S}) = max<sub>0 ≤ x ≤ ${S}</sub> { g<sub>1</sub>(x) · f<sub>2</sub>(${S} − x) } =`,
        aria: `Stage 1 maksimum çarpım f1(${S})`,
        ans: sol.f1,
        tol: 1e-6,
        show: dec(sol.f1),
        sol: `max{ ${sol.cands1.map((c) => `${dec(c.g)}·${dec(c.fNext)}=${dec(c.v)}`).join(', ')} } = ${dec(sol.f1)}`,
        ok: `Doğru: f<sub>1</sub>(${S}) = ${dec(sol.f1)}.`,
        hint: `x = 0, …, ${S} için g₁(x) · f₂(${S} − x) çarpımlarını hesapla ve en büyüğünü seç.`,
        traps: [
          trap(sol.f1, addWrong, 0.01, 'Toplama yaptın! Stage 1\'de de g<sub>1</sub>(x) ile f<sub>2</sub>(s − x) <b>çarpılır</b>.'),
          trap(sol.f1, sol.f2[S], 0.01, 'Bu f<sub>2</sub>(S) değeri; g<sub>1</sub>(x<sub>1</sub>) çarpanını hesaba kat.'),
          trap(sol.f1, a1, 0.01, 'Bu karar x<sub>1</sub>; burada maksimum çarpım değeri f<sub>1</sub> soruluyor.'),
        ].filter(Boolean),
      },
      {
        label: `② Optimal ilk karar x<sub>1</sub> =`,
        aria: 'Multiplicative optimal x1',
        ans: a1,
        tol: 1e-6,
        show: dec(a1),
        sol: `x<sub>1</sub> = ${a1} (g<sub>1</sub>(${a1}) · f<sub>2</sub>(${rem1}) = ${dec(M.g[0][a1])} · ${dec(sol.f2[rem1])} = ${dec(sol.f1)})`,
        ok: `Doğru: x<sub>1</sub> = ${a1} ⇒ kalan s<sub>2</sub> = ${S} − ${a1} = ${rem1}.`,
        hint: `f₁(${S}) maksimumunu sağlayan x₁ değerini yaz.`,
        traps: [
          trap(a1, sol.f1, 0.01, 'Bu maksimum çarpım değeri; burada x<sub>1</sub> kararı soruluyor.'),
          trap(a1, rem1, 0.01, 'Bu kalan miktar (S − x<sub>1</sub>); burada x<sub>1</sub> soruluyor.'),
        ].filter(Boolean),
      },
      {
        label: `③ İleri izle: kalan ${rem1} için x<sub>2</sub>(${rem1}) =`,
        aria: 'Multiplicative optimal x2',
        ans: a2,
        tol: 1e-6,
        show: dec(a2),
        sol: `Tabloda s = ${rem1} satırından x<sub>2</sub>(${rem1}) = ${a2}`,
        ok: `Doğru: x<sub>2</sub> = ${a2}.`,
        hint: `Yukarıdaki Stage 2 tablosunda s = ${rem1} satırındaki x₂ sütununu oku.`,
        traps: [
          trap(a2, sol.f2[rem1], 0.01, 'Bu f<sub>2</sub> değeri; karar sütunu x<sub>2</sub> okunmalı.'),
        ].filter(Boolean),
      },
      {
        label: `④ Son değişkene kalan x<sub>3</sub> = ${S} − x<sub>1</sub> − x<sub>2</sub> =`,
        aria: 'Multiplicative optimal x3',
        ans: a3,
        tol: 1e-6,
        show: dec(a3),
        sol: `x<sub>3</sub> = ${S} − ${a1} − ${a2} = ${a3}`,
        ok: `Doğru: optimal çözüm (${a1}, ${a2}, ${a3}), çarpım ${dec(M.g[0][a1])} · ${dec(M.g[1][a2])} · ${dec(M.g[2][a3])} = ${dec(sol.f1)}.`,
        hint: `Toplam ${S} değerinden x₁ ve x₂ değerlerini çıkar.`,
        traps: [
          trap(a3, sol.f3[a3], 0.01, 'Bu g<sub>3</sub>(x<sub>3</sub>) değeri; burada x<sub>3</sub> değişkeninin kendisi soruluyor.'),
        ].filter(Boolean),
      },
    ];
  }

  // Adım 8: Minimax tablosu ve yol MCQ'su
  function minimaxTable(mx) {
    const P = mx.P;
    const mm = mx.mm;
    const add = mx.add;
    const nodes = [5, 6, 2, 3, 4, 1];
    const stageOf = { 5: 3, 6: 3, 2: 2, 3: 2, 4: 2, 1: 1 };
    const rows = nodes.map((i) => {
      const t = stageOf[i];
      const cs = mm.cands[i];
      const expr = cs.map((x) => `max(${x.c}, f<sub>${t + 1}</sub>(${x.j}))`).join(', ');
      const ans = mm.f[i];
      const addVal = Math.min(...cs.map((x) => x.c + mm.f[x.j]));
      const addPure = add.f[i];
      const minMin = Math.min(...cs.map((x) => Math.min(x.c, mm.f[x.j])));
      const maxMax = Math.max(...cs.map((x) => x.v));
      return [
        `f<sub>${t}</sub>(${i})`,
        `min{ ${expr} }`,
        {
          ans,
          tol: 1e-6,
          show: dec(ans),
          aria: `Minimax f${t}(${i}) değeri`,
          hint: `Düğüm ${i} için her komşu j'de max(c, f_{t+1}(j)) hesapla, sonra bu değerlerin en küçüğünü al.`,
          traps: [
            trap(ans, addVal, 0.01, 'Toplama yaptın! Minimax yolunda c ile f<sub>t+1</sub> toplanmaz, ikisinin <b>büyüğü (max)</b> alınır.'),
            trap(ans, addPure, 0.01, 'Bu toplamsal en kısa yol değeri; burada her yoldaki <b>en yüksek rakım</b> (max) minimize edilir.'),
            trap(ans, minMin, 0.01, 'İçeride max yerine min aldın! Bir yolda karşılaşılan en yüksek rakım c ile f<sub>t+1</sub> değerlerinin <b>büyüğüdür</b>.'),
            trap(ans, maxMax, 0.01, 'Dışarıda min yerine max aldın! Amaç en yüksek rakımı <b>minimize</b> etmek, yani adayların en küçüğünü seçmek.'),
          ].filter(Boolean),
        },
      ];
    });
    return {
      head: ['Değer', 'Adaylar', 'f<sub>t</sub>(i)'],
      rows,
      hint: 'Her düğümde önce her çıkış için max(c_ij, f_{t+1}(j)) bul, sonra çıkışlar arasından en küçüğünü (min) yaz.',
    };
  }

  function minimaxPathMcq(mx, rs) {
    const P = mx.P;
    const mm = mx.mm;
    const add = mx.add;
    if (P.notes) {
      return mcq(
        rs,
        'Stage 1–4 tablosundan ileri izlendiğinde <b>f<sub>1</sub>(1) = 8</b> (8000 ft) değerini veren optimal yollar hangileridir?',
        [
          '1–3–5–8–10 ve 1–4–6–8–10 (ikisi de en çok 8)',
          'Yalnızca 1–2–5–8–10',
          'Yalnızca 1–4–5–8–10',
          '1–3–5–9–10 ve 1–4–6–9–10',
        ],
        0,
        'f<sub>1</sub>(1) = 8 değeri hem j = 3 (sonra 5 → 8 → 10: arclar 7, 7, 7, 8 ⇒ max = 8) hem de j = 4 (sonra 6 → 8 → 10: arclar 6, 7, 6, 8 ⇒ max = 8) ile sağlanır.',
        {
          1: '1 → 2 arc\'ı 10 olduğundan bu yolda tepe rakım en az 10 olur; 8 değerinden büyük.',
          2: '4 → 5 arc\'ı 11 olduğundan 1–4–5–8–10 yolunun tepe rakımı 11 olur.',
          3: '9 → 10 arc\'ı 9 olduğundan bu yolların tepe rakımı 9 olur; 8 değerinden büyük.',
        }
      );
    }
    const optP = mm.paths[0];
    const addP = add.paths[0];
    const mEv = evalNetPath(P, optP);
    const aEv = evalNetPath(P, addP);
    // İki farklı yanlış yol daha üret (ağdaki geçerli yollardan)
    const allPaths = [];
    for (const u2 of P.stages[1]) {
      for (const u3 of neighbors(P, u2)) {
        for (const u4 of neighbors(P, u3)) {
          allPaths.push([1, u2, u3, u4, 10]);
        }
      }
    }
    const others = allPaths
      .map((p) => evalNetPath(P, p))
      .filter((e) => pathDash(e.path) !== pathDash(optP) && pathDash(e.path) !== pathDash(addP) && e.peak > mEv.peak)
      .sort((a, b) => a.peak - b.peak);
    const d1 = others[0];
    const d2 = others[others.length - 1];
    return mcq(
      rs,
      `Bu ağda <b>minimax</b> optimal yol (en küçük tepe rakım f<sub>1</sub>(1) = ${mEv.peak}) hangisidir?`,
      [
        `${pathDash(optP)} (en yüksek arc ${mEv.peak}, toplam ${mEv.sum})`,
        `${pathDash(addP)} (toplam ${aEv.sum}, en yüksek arc ${aEv.peak})`,
        `${pathDash(d1.path)} (en yüksek arc ${d1.peak}, toplam ${d1.sum})`,
        `${pathDash(d2.path)} (en yüksek arc ${d2.peak}, toplam ${d2.sum})`,
      ],
      0,
      `Minimax yol <b>${pathDash(optP)}</b>: arclar (${mEv.legs.join(', ')}), en büyüğü <b>${mEv.peak}</b>. Toplamsal en kısa yol (${pathDash(addP)}) daha küçük toplam (${aEv.sum}) verse de ${aEv.peak} rakımlı arc\'tan geçer.`,
      {
        1: `Bu <b>toplam</b> uzunluğu en küçük olan yol (${aEv.sum} &lt; ${mEv.sum}), ama üzerindeki en yüksek arc ${aEv.peak} &gt; ${mEv.peak}.`,
        2: `Bu yolun en yüksek arc\'ı ${d1.peak}; tabloda daha küçük tepe rakımlı yol var.`,
        3: `Bu yolun en yüksek arc\'ı ${d2.peak}; tabloda daha küçük tepe rakımlı yol var.`,
      }
    );
  }

  // Adım 9: Tuzak testi (5 MCQ — yeni kısa hikâyeler + sayısal tuzaklar)
  function genQuiz(r, rs, def) {
    // 1) İki boyutlu state (yeni kısa hikâye)
    const q1 = mcq(
      rs,
      'Bir atölye her ay iki farklı hammadde (A ve B) alıyor; aylık harcama eldeki nakdi aşamaz ve A ile B ayrı depolarda saklanır. Ay t\'de ne kadar A ve B alınacağına karar vermek için <b>state</b> ne olmalıdır?',
      [
        'Üçlü (nakit, A stoğu, B stoğu): harcama ve iki depo sınırını belirleyen tüm mevcut büyüklükler',
        'Yalnızca ay numarası t',
        'Yalnızca eldeki nakit; depolar state olamaz',
        'Önceki aylarda yapılan tüm siparişlerin tam listesi',
      ],
      0,
      'State, mevcut stage\'de feasible kararları ve gelecek etkisini belirlemek için gereken en az bilgidir. Hem nakit hem iki hammaddenin stokları kısıtlara girdiği için hepsi state içinde yer almalıdır.',
      {
        1: 'Ay numarası t stage bilgisidir; eldeki nakit ve stoklar bilinmeden karar verilemez.',
        2: 'Depo kapasiteleri ve satış/kullanım sınırları için A ve B stokları da bilinmelidir (Wheat örneğindeki gibi çok boyutlu state).',
        3: 'Geçmiş siparişlerin listesi gereksizdir; mevcut nakit ve stoklar geçmişin tüm etkisini özetler.',
      }
    );

    // 2) Eskime/çoğalma sırası (yeni kısa hikâye)
    const pct = def ? 20 : r.pick([10, 15, 20, 25]);
    const keep = dec(1 - pct / 100, 2);
    const lost = dec(pct / 100, 2);
    const grow = dec(1 + pct / 100, 2);
    const q2 = mcq(
      rs,
      `Bir lojistik filosunda yıl başında <b>k<sub>t</sub></b> araç var; yıl içinde <b>x<sub>t</sub></b> yeni araç alınıyor. Eski araçların <b>%${pct}</b> kadarı yıl sonunda hurdaya çıkıyor; yeni alınanlar ilk yıl eskimez. Sonraki yılın state'i <b>k<sub>t+1</sub></b> nedir?`,
      [
        `${keep}·k<sub>t</sub> + x<sub>t</sub>`,
        `${keep}(k<sub>t</sub> + x<sub>t</sub>)`,
        `${lost}·k<sub>t</sub> + x<sub>t</sub>`,
        `${grow}·k<sub>t</sub> + x<sub>t</sub>`,
      ],
      0,
      `Power Plant (Örnek 6.9) mantığı: eski araçların %${100 - pct} kadarı (${keep}·k<sub>t</sub>) kalır, yeni alınan x<sub>t</sub> ilk yıl eskimediği için tam olarak eklenir: ${keep}·k<sub>t</sub> + x<sub>t</sub>.`,
      {
        1: 'Yeni alınan x<sub>t</sub> araçlar ilk yıl eskimez; parantez içine almak onları da eksiltir.',
        2: `${lost}·k<sub>t</sub> hurdaya çıkan kısımdır, filoda kalan kısım değil.`,
        3: 'Araçlar çoğalmıyor, eskiyor; katsayı 1\'den küçük olmalıdır.',
      },
      { optw: 180 }
    );

    // 3) İskonto β sayısal tuzağı (6.7.1): futP > nowP olduğundan 4 şık daima farklıdır
    const beta = def ? 0.9 : r.pick([0.8, 0.85, 0.9]);
    const nowP = def ? 100 : r.pick([60, 80, 100, 120]);
    const futP = def ? 200 : r.pick([160, 200, 240]);
    const ans3 = r4(nowP + beta * futP);
    const wrongBoth = r4(beta * (nowP + futP));
    const wrongNow = r4(beta * nowP + futP);
    const wrongNoDisc = r4(nowP + futP);
    const q3 = mcq(
      rs,
      `İskonto faktörü <b>β = ${dec(beta, 2)}</b> olan bir maksimizasyon probleminde bu yılın kârı <b>${nowP}</b>, sonraki yılın optimal değeri <b>f<sub>t+1</sub> = ${futP}</b>. Recursion'daki aday değer kaçtır?`,
      [
        dec(ans3),
        dec(wrongBoth),
        dec(wrongNow),
        dec(wrongNoDisc),
      ],
      0,
      `Yalnızca gelecek terim β ile çarpılır: ${nowP} + ${dec(beta, 2)}·${futP} = ${nowP} + ${dec(beta * futP)} = <b>${dec(ans3)}</b>.`,
      {
        1: 'Bugünün kârını da β ile çarptın! Bugünün kârı zaten t. yıldadır, yalnız f<sub>t+1</sub> iskontolanır.',
        2: 'Ters terimi iskontoladın: β bugünün kârını değil, gelecek değeri f<sub>t+1</sub> terimini çarpar.',
        3: 'İskonto faktörü β hiç uygulanmadı (β = 1 gibi toplandı).',
      },
      { optw: 140 }
    );

    // 4) Nonadditive minimax sayısal (6.7.3) — toplamsal ve minimax farklı seçsin!
    const pairs = [
      { cA: 10, fA: 5, cB: 8, fB: 9 },   // A: sum 15, max 10; B: sum 17, max 9 -> minimax B=9, add A=15
      { cA: 11, fA: 4, cB: 8, fB: 8 },   // A: sum 15, max 11; B: sum 16, max 8 -> minimax B=8
      { cA: 12, fA: 5, cB: 9, fB: 10 },  // A: sum 17, max 12; B: sum 19, max 10 -> minimax B=10
      { cA: 9, fA: 4, cB: 7, fB: 8 },    // A: sum 13, max 9; B: sum 15, max 8 -> minimax B=8
    ];
    const pr = def ? pairs[0] : r.pick(pairs);
    const mA = Math.max(pr.cA, pr.fA);
    const mB = Math.max(pr.cB, pr.fB);
    const sA = pr.cA + pr.fA;
    const minMin = Math.min(pr.cA, pr.fA, pr.cB, pr.fB);
    const q4 = mcq(
      rs,
      `Minimax yol probleminde (f<sub>t</sub>(i) = min<sub>j</sub> { max(c<sub>ij</sub>, f<sub>t+1</sub>(j)) }) bir düğümden iki çıkış var: <b>A</b> için c = ${pr.cA}, f<sub>t+1</sub>(A) = ${pr.fA}; <b>B</b> için c = ${pr.cB}, f<sub>t+1</sub>(B) = ${pr.fB}. Sonuç hangisidir?`,
      [
        `B seçilir, f<sub>t</sub> = ${mB}`,
        `A seçilir, f<sub>t</sub> = ${mA}`,
        `A seçilir, f<sub>t</sub> = ${sA}`,
        `A seçilir, f<sub>t</sub> = ${minMin}`,
      ],
      0,
      `A için max(${pr.cA}, ${pr.fA}) = ${mA}; B için max(${pr.cB}, ${pr.fB}) = ${mB}. İkisinin küçüğü <b>${mB}</b> olduğundan B seçilir (toplamda A daha küçük ${sA} olsa da).`,
      {
        1: `A'nın toplamı daha küçük ama max(${pr.cA}, ${pr.fA}) = ${mA} değeri B'nin maksimumundan büyüktür.`,
        2: 'Toplama yaptın! Minimax recursion toplamsal değildir: c + f yerine max(c, f) hesaplanır.',
        3: 'İçeride max yerine min aldın; yol boyunca karşılaşılan en büyük değer max(c, f) olur.',
      },
      { optw: 180 }
    );

    // 5) Zaman olmayan stage (Refinery tarzı yeni hikâye)
    const q5 = mcq(
      rs,
      'Bir şirket zaman boyutu olmadan 5 farklı proje ekibine toplam M milyon TL bütçe ve E mühendis dağıtmak istiyor; her ekibin maliyeti/getirisi kendine özgü. <b>Stage</b> ve <b>state</b> nasıl seçilmelidir?',
      [
        'Stage = kalan proje ekibi indeksi (t, …, 5); state = (kalan bütçe, kalan mühendis)',
        'Stage = yıl sayısı; state = ekip numarası',
        'Stage = toplam bütçe M; state = proje sayısı 5',
        'Zaman boyutu olmadığı için bu problem DP ile modellenemez',
      ],
      0,
      'Refinery (Örnek 6.11) ve Resource Allocation (6.5) gibi: zaman yoksa stage karar verilecek faaliyet/ekip sayısı olur (tek ekip kalınca problem kolay çözülür), state ise dağıtılmayı bekleyen kalan kaynak çiftidir.',
      {
        1: 'Problemde zaman boyutu yok; stage her zaman zaman olmak zorunda değildir.',
        2: 'Toplam bütçe M ve ekip sayısı 5 sabit problem parametreleridir, stage/state rolü ters kurulmuş.',
        3: 'DP için zaman şart değildir; önemli olan tek stage kaldığında kolay çözülebilen bir bölünme bulmaktır.',
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;

    const fish = def ? Object.assign({}, FISHERY_NOTES) : genFishery(r);
    const fishSol = solveFishery(fish);
    const states = genStateCases(r, def);
    const mult = def ? { M: MULT_NOTES, sol: solveMult(MULT_NOTES) } : genMult(r);
    const minimax = def
      ? { P: MINIMAX_NOTES, mm: solveMinimax(MINIMAX_NOTES), add: solveAdditive(MINIMAX_NOTES) }
      : genMinimax(r);

    return {
      seed,
      def,
      fish,
      fishSol,
      states,
      mult,
      minimax,
      step1Q: step1Mcqs(rs),
      step3Q: step3Mcqs(rs),
      step4Q: step4Mcq(rs),
      step5WheatQ: step5WheatMcq(rs),
      step6Q: step6Mcq(rs),
      step8PathQ: minimaxPathMcq(minimax, rs),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Üç soru kalıbı' },
    { t: 'Göl simülasyonu', sc: true, nt: true },
    { t: 'Fishery recursion' },
    { t: 'İskonto β', sc: true, nt: true },
    { t: 'State yetiyor mu?', sc: true, nt: true },
    { t: 'Zaman olmayan stage', sc: true, nt: true },
    { t: 'Çarpımsal recursion', sc: true, nt: true },
    { t: 'Minimax yol', sc: true, nt: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .dpr-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; white-space: normal; font-size: 19px; line-height: 1.5; }
    .dpr-slot { display: inline-block; padding: 2px 8px; border-radius: 7px; border: 1.5px dashed var(--line); background: var(--bg); font-family: var(--mono); font-size: 15px; color: var(--muted); }
    .dpr-slot.done { border-style: solid; border-color: var(--good); background: var(--good-soft); color: var(--good); font-weight: 700; }
    .dpr-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; color: var(--muted); margin-top: 6px; justify-content: center; }
    .dpr-sw { display: inline-block; width: 12px; height: 4px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
    .dpr-sw.bar { height: 10px; width: 10px; }
    .dpr-badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .dpr-badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font: 600 12px var(--mono); background: var(--good-soft); color: var(--good); border: 1px solid var(--good); }
    .dpr-badge.bad { background: var(--bad-soft); color: var(--bad); border-color: var(--bad); }
    .dpr-code { font-family: var(--mono); font-size: 12.5px; line-height: 1.55; background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; overflow-x: auto; white-space: pre; margin: 8px 0; }
    .dpr-node { cursor: pointer; }
    .dpr-node:hover circle { stroke-width: 3; }
    .dpr-bar-row { display: grid; grid-template-columns: 74px 1fr 90px; gap: 8px; align-items: center; margin: 6px 0; font-size: 13px; }
    .dpr-track { height: 16px; border-radius: 8px; background: var(--bg); border: 1px solid var(--line); overflow: hidden; display: flex; }
    .dpr-seg { height: 100%; transition: width 0.12s ease; }
    .dpr-note-card { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 8px 0; font-size: 13.5px; }
  `;

  // ------------------------------------------------------------------ Ortak Fishery SVG çizicisi (Adım 2 ve 4)
  function drawFishSvg(svgEl, T, series, dpStocks) {
    const H = 224;
    const W = fitW(svgEl, H, 680, 340);
    const L = 36, Rt = 16, Top = 22, Bot = 34;
    const plotW = W - L - Rt;
    const plotH = H - Top - Bot;

    let maxVal = 25;
    series.forEach((s) => { if (s.b > maxVal) maxVal = s.b; if (s.x > maxVal) maxVal = s.x; });
    if (dpStocks) dpStocks.forEach((v) => { if (v > maxVal) maxVal = v; });
    const stepY = maxVal <= 35 ? 10 : maxVal <= 70 ? 20 : 25;
    const yMax = Math.ceil((maxVal * 1.1) / stepY) * stepY;

    const slotW = plotW / T;
    const cx = (t) => L + (t - 0.5) * slotW;
    const Y = (v) => Top + plotH - (clamp(v, 0, yMax) / yMax) * plotH;

    let g = '';
    // Yatay ızgara
    for (let v = 0; v <= yMax; v += stepY) {
      g += `<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W - Rt}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="0.9"/>`;
      g += `<text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${v}</text>`;
    }
    g += `<text x="${L + 2}" y="13" style="font-size:11px;font-weight:600;fill:var(--muted)">bin levrek</text>`;

    // Eksenler
    g += `<line x1="${L}" y1="${Top + plotH}" x2="${W - Rt}" y2="${Top + plotH}" stroke="var(--ink)" stroke-width="1.3"/>`;
    for (let t = 1; t <= T; t++) {
      g += `<text x="${cx(t).toFixed(1)}" y="${H - 12}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">${t}</text>`;
    }
    g += `<text x="${W - Rt}" y="${H - 1}" text-anchor="end" style="font-size:11px;fill:var(--muted)">yıl</text>`;

    // DP optimum stok çizgisi (isteğe bağlı, kesikli yeşil)
    if (dpStocks && dpStocks.length) {
      const pts = dpStocks.map((v, i) => `${cx(i + 1).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
      g += `<polyline points="${pts}" fill="none" stroke="var(--good)" stroke-width="2.2" stroke-dasharray="5 4"/>`;
      dpStocks.forEach((v, i) => {
        g += `<circle cx="${cx(i + 1).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3.2" fill="var(--good)"/>`;
      });
    }

    // Av çubukları (x_t)
    const barW = Math.min(24, slotW * 0.48);
    series.forEach((s) => {
      const bh = Math.max(0, Y(0) - Y(s.x));
      if (bh > 0.5) {
        g += `<rect x="${(cx(s.t) - barW / 2).toFixed(1)}" y="${Y(s.x).toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="var(--c-acc)" opacity="0.82"/>`;
      }
    });

    // Göl stoğu çizgisi (b_t)
    if (series.length) {
      const pts = series.map((s) => `${cx(s.t).toFixed(1)},${Y(s.b).toFixed(1)}`).join(' ');
      g += `<polyline points="${pts}" fill="none" stroke="var(--c-conf)" stroke-width="2.5"/>`;
      series.forEach((s) => {
        g += `<circle cx="${cx(s.t).toFixed(1)}" cy="${Y(s.b).toFixed(1)}" r="4" fill="var(--card)" stroke="var(--c-conf)" stroke-width="2.2"/>`;
      });
    }

    svgEl.innerHTML = g;
  }

  // ------------------------------------------------------------------ Minimax ağ SVG çizicisi (Adım 8)
  function drawMinimaxSvg(svgEl, P, opts) {
    opts = opts || {};
    const N = P.N;
    const wide = 680, narrow = 340;
    const box = svgEl.parentElement;
    const bw = (box && box.clientWidth) || (typeof window !== 'undefined' ? window.innerWidth - 64 : 680);
    const isNarrow = bw < 560;
    const GY = isNarrow ? 84 : 92;
    const Top = 44, Bot = 24;
    const H = Top + Bot + 2 * GY + 24;
    const W = fitW(svgEl, H, wide, narrow);
    const L = isNarrow ? 22 : 40;
    const Rt = isNarrow ? 22 : 40;
    const dx = (W - L - Rt) / (N - 1);
    const midY = Top + 12 + GY;

    const pos = {};
    P.stages.forEach((st, s) => {
      st.forEach((v, k) => {
        pos[v] = [L + s * dx, midY + (k - (st.length - 1) / 2) * GY];
      });
    });

    const known = opts.known || {};
    const mainPaths = opts.mainPaths || [];
    const altPath = opts.altPath || null;
    const sel = opts.selectedNode || null;

    const mainSet = new Set();
    mainPaths.forEach((p) => { for (let k = 0; k + 1 < p.length; k++) mainSet.add(`${p[k]}-${p[k + 1]}`); });
    const altSet = new Set();
    if (altPath) { for (let k = 0; k + 1 < altPath.length; k++) altSet.add(`${altPath[k]}-${altPath[k + 1]}`); }

    // Her arc için çakışmasız etiket konumu (16 seyrek arc)
    const LABEL_POS = {
      '1-2': [0.52, -10], '1-3': [0.50, -9], '1-4': [0.52, 14],
      '2-5': [0.50, -10], '3-5': [0.42, -8], '4-5': [0.34, 0], '4-6': [0.52, 14],
      '5-7': [0.50, -10], '5-8': [0.28, -9], '5-9': [0.26, 11],
      '6-7': [0.72, -6], '6-8': [0.72, 10], '6-9': [0.50, 14],
      '7-10': [0.48, -10], '8-10': [0.50, -9], '9-10': [0.48, 14],
    };

    let g = '';
    // Stage başlıkları
    P.stages.forEach((_, s) => {
      const sx = L + s * dx;
      g += `<text x="${sx.toFixed(1)}" y="16" text-anchor="middle" style="font-size:11.5px;font-weight:600;fill:var(--muted)">${isNarrow ? `St.${s + 1}` : `Stage ${s + 1}`}</text>`;
    });

    const arcs = [];
    Object.keys(P.c).map(Number).forEach((i) => {
      neighbors(P, i).forEach((j) => arcs.push([i, j]));
    });

    // Önce normal arclar, sonra vurgulu arclar
    const rank = ([i, j]) => {
      const key = `${i}-${j}`;
      if (sel === i) return 4;
      if (mainSet.has(key)) return 3;
      if (altSet.has(key)) return 2;
      return 1;
    };
    arcs.slice().sort((a, b) => rank(a) - rank(b)).forEach(([i, j]) => {
      const [x1, y1] = pos[i], [x2, y2] = pos[j];
      const key = `${i}-${j}`;
      const isMain = mainSet.has(key);
      const isAlt = altSet.has(key);
      const isSel = sel === i;
      let stroke = 'var(--line)', sw = 1.6, op = 0.9, dash = '';
      if (isAlt && !isMain) { stroke = 'var(--c-conf)'; sw = 3.0; op = 0.92; dash = ' stroke-dasharray="6 4"'; }
      if (isMain) { stroke = 'var(--c-acc)'; sw = 3.6; op = 1; dash = ''; }
      if (isSel) { stroke = 'var(--acc)'; sw = 3.2; op = 1; dash = ''; }
      g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"${dash}/>`;
    });

    // Arc ağırlık etiketleri
    arcs.forEach(([i, j]) => {
      const [x1, y1] = pos[i], [x2, y2] = pos[j];
      const key = `${i}-${j}`;
      const [fr, dy] = LABEL_POS[key] || [0.5, -8];
      const lx = x1 + fr * (x2 - x1);
      const ly = y1 + fr * (y2 - y1) + dy;
      const isMain = mainSet.has(key);
      const isAlt = altSet.has(key);
      const isSel = sel === i;
      const fill = isSel ? 'var(--acc)' : isMain ? 'var(--c-acc)' : isAlt ? 'var(--c-conf)' : 'var(--ink)';
      const fw = isMain || isAlt || isSel ? 700 : 600;
      g += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-family:var(--mono);font-size:11.5px;font-weight:${fw};fill:${fill}">${P.c[i][j]}</text>`;
    });

    // Düğümler
    const rNode = isNarrow ? 12.5 : 14;
    P.stages.forEach((st, s) => {
      st.forEach((v) => {
        const [x, y] = pos[v];
        const isSel = sel === v;
        const isKnown = known[v] !== undefined;
        const canClick = s < N - 1;
        const fill = isSel ? 'var(--acc)' : isKnown ? 'var(--good-soft)' : 'var(--card)';
        const stroke = isSel ? 'var(--acc)' : isKnown ? 'var(--good)' : 'var(--muted)';
        const tFill = isSel ? '#fff' : 'var(--ink)';
        g += `<g${canClick ? ` class="dpr-node" data-node="${v}"` : ''}>`;
        if (canClick) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rNode + 6}" fill="transparent"/>`;
        g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rNode}" fill="${fill}" stroke="${stroke}" stroke-width="${isSel ? 2.6 : 2}"/>`;
        g += `<text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" style="font-family:var(--mono);font-size:12px;font-weight:700;fill:${tFill}">${v}</text>`;
        if (isKnown) {
          g += `<text x="${x.toFixed(1)}" y="${(y - rNode - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="font-family:var(--mono);font-size:11.5px;font-weight:700;fill:var(--good)">${known[v]}</text>`;
        }
        g += '</g>';
      });
    });

    svgEl.innerHTML = g;
    if (opts.onNodeClick) {
      svgEl.querySelectorAll('[data-node]').forEach((nd) => {
        nd.onclick = () => opts.onNodeClick(+nd.dataset.node);
      });
    }
  }

  // ================================================================== ADIMLAR

  /* ---------------- 1 · Üç soru kalıbı */
  function s1(el, sc) {
    const parts = [
      {
        id: 'p1',
        cls: 'w-var',
        title: '1) İzin verilen kararlar (feasible decisions)',
        body: 'Stage t ve state i verildiğinde hangi kararlar geçerlidir? Çoğu zaman hem t hem i değerine bağlıdır.',
      },
      {
        id: 'p2',
        cls: 'w-acc',
        title: '2) O stage\'in maliyeti veya kazancı',
        body: 'Stage t içinde, state i iken seçilen kararın hemen yarattığı maliyet (veya kâr) nedir?',
      },
      {
        id: 'p3',
        cls: 'w-conf',
        title: '3) Stage t + 1\'deki yeni state',
        body: 'Bu karar uygulandıktan sonra sistem bir sonraki aşamaya hangi state ile geçer?',
      },
    ];
    let activePart = 0;
    const solved = [false, false, false];

    el.innerHTML = `${kick('Modelleme · Genel kalıp')}
    <h2>Her recursion üç sorunun cevabıdır</h2>
    <p>Bu konunun zorluğu hesap değil <b>modelleme</b>. Birçok minimizasyon probleminde DP recursion'ı ders notundaki (10) kalıbına oturur. Formülün renkli parçalarına tıkla:</p>
    <div class="w-box">
      <div class="w-formula dpr-formula">
        <span>f<sub>t</sub>(i) =</span>
        <span class="w-part w-var on" data-p="0">min<sub>feasible</sub></span>
        <span>{</span>
        <span class="w-part w-acc" data-p="1">(stage t maliyeti)</span>
        <span>+ f<sub>t+1</sub>(</span>
        <span class="w-part w-conf" data-p="2">yeni state</span>
        <span>) }</span>
      </div>
      <div class="dpr-note-card" id="dpr-p1info"></div>
    </div>

    <div class="w-box">
      <b>Tanıdık örnek üzerinde yerleştir (Inventory · 6.4):</b> Ay t başında stok <b>i<sub>t</sub></b>, talep <b>d<sub>t</sub></b>, üretim <b>x<sub>t</sub> ∈ {0, …, 5}</b>, depo üst sınırı 4, üretim maliyeti <b>c(x<sub>t</sub>)</b> ve ay sonu holding birim başı <b>0.50</b>. Üç parçayı seç:
      <div id="dpr-s1q0"></div>
      <div id="dpr-s1q1"></div>
      <div id="dpr-s1q2"></div>
      <div id="dpr-s1done"></div>
    </div>`;

    const drawInfo = () => {
      const p = parts[activePart];
      $(el, '#dpr-p1info').innerHTML = `<b class="${p.cls}">${p.title}:</b> ${p.body}`;
      el.querySelectorAll('.w-part').forEach((sp) => sp.classList.toggle('on', +sp.dataset.p === activePart));
    };
    el.querySelectorAll('.w-part').forEach((sp) => {
      sp.onclick = () => { activePart = +sp.dataset.p; drawInfo(); };
    });
    drawInfo();

    const checkDone = () => {
      if (solved.every(Boolean)) {
        $(el, '#dpr-s1done').innerHTML = `<div class="w-callout"><b>Kalıp tamam.</b> Üç parçayı (10) içine koyunca 6.4'teki recursion doğrudan çıkar: <b>f<sub>t</sub>(i<sub>t</sub>) = min { c(x<sub>t</sub>) + 0.50(i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>) + f<sub>t+1</sub>(i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub>) }</b>. Dikkat: her recursion toplamsal (10) biçiminde değildir — 7. ve 8. adımlarda çarpımsal ve minimax yapıları göreceğiz.</div>`;
      }
    };
    [0, 1, 2].forEach((k) => {
      mountMcq($(el, `#dpr-s1q${k}`), sc.step1Q[k], null, () => { solved[k] = true; checkDone(); });
    });
  }

  /* ---------------- 2 · Fishery: Göl simülasyonu */
  function s2(el, sc) {
    const P = sc.fish;
    const dp = sc.fishSol;
    let catches = [];
    let curB = P.b0;
    let sliderVal = Math.min(2, curB);
    let showDp = false;

    el.innerHTML = `${kick('Sezgi · Göl simülasyonu')}
    <h2>Bugün mü avla, yarına mı bırak?</h2>
    <div class="w-quote"><b>${P.notes ? 'Örnek 6.8 & 6.12 (Fishery)' : 'Fishery (yeni sayılar)'}:</b> Gölde başlangıçta <b>b<sub>1</sub> = ${P.b0}</b> bin levrek var. Her yıl <b>x</b> bin levrek avlanır: gelir <b>r(x) = 40√x</b>, maliyet <b>c(x, b) = ${frac('120x', 'b')}</b>. Yıl sonunda kalan balıklar <b>%20</b> çoğalır (<b>round(1.2(b − x))</b>). <b>T = ${P.T}</b> yıl ve iskonto <b>β = ${dec(P.beta, 2)}</b> ile toplam kârı maksimize et.</div>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="dpr-fish2" viewBox="0 0 680 224" role="img" aria-label="Göl balık stoğu ve yıllık av grafiği"></svg></div>
      <div class="dpr-legend">
        <span><span class="dpr-sw" style="background:var(--c-conf)"></span>Senin göl stoğun b<sub>t</sub></span>
        <span><span class="dpr-sw bar" style="background:var(--c-acc)"></span>Yıllık av x<sub>t</sub></span>
        <span><span class="dpr-sw" style="background:var(--good)"></span>DP optimum stoğu (karşılaştırma)</span>
      </div>
      <div class="w-kpi" id="dpr-kpi2"></div>
      <div id="dpr-ctrl2">
        <label style="display:block;font-size:13.5px;margin-top:8px">
          <b id="dpr-yr2">Yıl 1</b> · Gölde <b id="dpr-stk2">${P.b0}</b> bin levrek var · Av miktarı <b>x = <span id="dpr-xv2">${sliderVal}</span></b> bin
          <input type="range" id="dpr-sl2" min="0" max="${P.b0}" step="1" value="${sliderVal}" aria-label="Bu yıl avlanacak levrek miktarı">
        </label>
        <p class="w-note" id="dpr-prev2" style="margin:4px 0 8px"></p>
      </div>
      <div class="w-row">
        <button class="btn primary sm" type="button" id="dpr-go2">Bu yılı avla</button>
        <button class="btn ghost sm" type="button" id="dpr-dp2">DP optimumunu uygula</button>
        <button class="btn ghost sm" type="button" id="dpr-rst2">↻ Sıfırla</button>
      </div>
      <div class="w-fb" id="dpr-fb2"></div>
    </div>

    <div class="w-box">
      <b>Son yıl sezgisi (t = T):</b> "Yıl T'de gelecek yok!" Gölü korumaya gerek kalmadığı için son yıl problemi kolaydır. Aşağıdaki değeri hesapla:
      <div id="dpr-q2"></div>
    </div>`;

    const svgEl = $(el, '#dpr-fish2');
    const sl = $(el, '#dpr-sl2');

    function redraw() {
      const ev = evalFisheryPlan(P, catches);
      curB = ev.nextB;
      const done = catches.length >= P.T;
      if (sliderVal > curB) sliderVal = curB;
      sl.max = String(curB);
      sl.value = String(sliderVal);
      sl.disabled = done;
      $(el, '#dpr-go2').disabled = done;

      const tNow = catches.length + 1;
      $(el, '#dpr-yr2').textContent = done ? `Tamamlandı (${P.T} yıl)` : `Yıl ${tNow}`;
      $(el, '#dpr-stk2').textContent = String(curB);
      $(el, '#dpr-xv2').textContent = String(sliderVal);

      if (!done) {
        const rev = fishRev(P, sliderVal);
        const cost = fishCost(P, sliderVal, curB);
        const prof = rev - cost;
        const nb = fishNext(P, curB, sliderVal);
        $(el, '#dpr-prev2').innerHTML = `Bu yıl net kâr: <b>${f2(prof)}</b> (gelir ${f2(rev)} − maliyet ${f2(cost)}) · Gelecek yıl başı stok: <b>${nb}</b> bin`;
      } else {
        $(el, '#dpr-prev2').innerHTML = `Tüm ${P.T} yıl tamamlandı. Av planın: <b>[${catches.join(', ')}]</b>.`;
      }

      // Grafik serisi: oynanan yıllar + mevcut yılın başlangıç stoğu önizlemesi
      const ser = ev.steps.map((s) => ({ t: s.t, b: s.b, x: s.x }));
      if (!done) ser.push({ t: tNow, b: curB, x: sliderVal });
      drawFishSvg(svgEl, P.T, ser, showDp || done ? dp.stocks : null);

      const diff = r4(dp.totalProfit - ev.totalProfit);
      $(el, '#dpr-kpi2').innerHTML = `
        <div><div class="k">Oynanan yıl</div><div class="v">${catches.length} / ${P.T}</div></div>
        <div><div class="k">Mevcut stok</div><div class="v">${curB} bin</div></div>
        <div><div class="k">Senin kârın</div><div class="v ac">${f2(ev.totalProfit)}</div></div>
        <div><div class="k">DP optimumu (hedef)</div><div class="v hi">${f2(dp.totalProfit)}</div></div>`;

      const fb = $(el, '#dpr-fb2');
      if (done) {
        fb.className = 'w-fb ' + (diff <= 0.05 ? 'ok' : '');
        fb.innerHTML = diff <= 0.05
          ? `✓ DP optimumunu yakaladın (${f2(dp.totalProfit)}). Optimal plan ilk yıllarda az avlayıp gölü büyütür, son yılda (${dp.catches[P.T - 1]} bin) hasat yapar.`
          : `Toplam kârın <b>${f2(ev.totalProfit)}</b>; DP optimumu <b>${f2(dp.totalProfit)}</b> (fark ${f2(diff)}). DP avları: [${dp.catches.join(', ')}].`;
      } else {
        fb.textContent = '';
      }
    }

    sl.oninput = () => { sliderVal = +sl.value; redraw(); };
    $(el, '#dpr-go2').onclick = () => {
      if (catches.length >= P.T) return;
      catches.push(sliderVal);
      const nb = fishNext(P, curB, sliderVal);
      sliderVal = Math.min(sliderVal, nb);
      redraw();
    };
    $(el, '#dpr-dp2').onclick = () => {
      catches = dp.catches.slice();
      showDp = true;
      redraw();
    };
    $(el, '#dpr-rst2').onclick = () => {
      catches = [];
      showDp = false;
      sliderVal = Math.min(2, P.b0);
      redraw();
    };

    onResize(el, redraw);
    redraw();
    mountQ($(el, '#dpr-q2'), step2LastYearSpec(P));
  }

  /* ---------------- 3 · Fishery recursion parça parça kur */
  function s3(el, sc) {
    const done = [false, false, false];
    const dp0 = solveFishery(FISHERY_NOTES);

    el.innerHTML = `${kick('Formül · Parça parça kurulum')}
    <h2>Fishery recursion'ını üç sorudan inşa et</h2>
    <p>Stage = yıl <b>t</b>, state = yıl başındaki balık <b>b<sub>t</sub></b>, karar = av miktarı <b>x<sub>t</sub></b>. Üç parçayı doğru seçerek (11) denklemini tamamla:</p>
    <div class="w-box">
      <div class="w-formula dpr-formula" id="dpr-f3">
        <span>f<sub>t</sub>(b<sub>t</sub>) = max</span>
        <span class="dpr-slot" id="dpr-sl3a">① karar aralığı?</span>
        <span>{</span>
        <span class="dpr-slot" id="dpr-sl3b">② yıl t kârı?</span>
        <span>+ f<sub>t+1</sub>(</span>
        <span class="dpr-slot" id="dpr-sl3c">③ sonraki state?</span>
        <span>) }</span>
      </div>
      <p class="w-note" style="text-align:center;margin-top:6px">Son yıl (gelecek yok): <b>f<sub>T</sub>(b<sub>T</sub>) = max<sub>0 ≤ x<sub>T</sub> ≤ b<sub>T</sub></sub> { r(x<sub>T</sub>) − c(x<sub>T</sub>, b<sub>T</sub>) }</b></p>
    </div>

    <div class="w-box">
      <div id="dpr-s3q0"></div>
      <div id="dpr-s3q1"></div>
      <div id="dpr-s3q2"></div>
      <div id="dpr-s3done"></div>
    </div>

    <details class="w-box">
      <summary>6.7.2 Bilgisayarla nasıl çözülür? (Örnek 6.12 · Memoization)</summary>
      <p style="margin-top:8px">Aynı <code>(t, b)</code> durumuna farklı av kararlarıyla birçok kez ulaşılır. Ders notundaki Python kodu, her hesaplanan <code>f<sub>t</sub>(b)</code> değerini <code>fonk[t, b]</code> sözlüğünde saklar ve tekrar geldiğinde yeniden hesaplamaz (<b>memoization</b>). Örnek 6.12'de (T = 10, b<sub>1</sub> = 20, β = 0.95) bu önbellek <b>${dp0.statesComputed}</b> farklı durum hesaplar ve <b>${dp0.cacheHits}</b> tekrar çağrıyı anında tablodan döndürür (sonuç f<sub>1</sub>(20) = <b>${dec(dp0.totalProfit, 4)}</b>).</p>
      <div class="dpr-code">if t == T + 1: return 0           # taban durum f_{T+1} = 0
if fonk[t, b] is not None: return fonk[t, b]  # memoization
for x in range(b + 1):
    val = r(x) - c(x, b) + beta * bassprofit(t + 1, round(1.2 * (b - x)))</div>
    </details>`;

    const updateFormula = () => {
      const sA = $(el, '#dpr-sl3a'), sB = $(el, '#dpr-sl3b'), sC = $(el, '#dpr-sl3c');
      if (done[0]) { sA.innerHTML = '0 ≤ x<sub>t</sub> ≤ b<sub>t</sub>'; sA.classList.add('done'); }
      if (done[1]) { sB.innerHTML = 'r(x<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub>)'; sB.classList.add('done'); }
      if (done[2]) { sC.innerHTML = '1.2(b<sub>t</sub> − x<sub>t</sub>)'; sC.classList.add('done'); }
      if (done.every(Boolean)) {
        $(el, '#dpr-s3done').innerHTML = `<div class="w-callout"><b>(11) tamamlandı:</b> f<sub>t</sub>(b<sub>t</sub>) = max<sub>0 ≤ x<sub>t</sub> ≤ b<sub>t</sub></sub> { r(x<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub>) + f<sub>t+1</sub>(1.2(b<sub>t</sub> − x<sub>t</sub>)) }. Ama bir eksik var: 10 yıl sonraki $1, bugünkü $1 ile aynı değerde sayıldı.</div>`;
      }
    };

    [0, 1, 2].forEach((k) => {
      mountMcq($(el, `#dpr-s3q${k}`), sc.step3Q[k], null, () => { done[k] = true; updateFormula(); });
    });
  }

  /* ---------------- 4 · β: Bugünün ve yarının parası */
  function s4(el, sc) {
    const P = sc.fish;
    let beta = P.beta;

    el.innerHTML = `${kick('İskonto · Paranın zaman değeri')}
    <h2>İskonto faktörü β kararı nasıl değiştirir?</h2>
    <p>Gelecek yılda (t + 1 başında) elde edilen $1, bugün (t başında) <b>β dolar</b> değerindeyse (0 &lt; β &lt; 1), gelecek yılların toplam değeri f<sub>t+1</sub> terimi <b>β</b> ile çarpılır:</p>
    <div class="w-box">
      <div class="w-formula dpr-formula">
        <span>f<sub>t</sub>(b<sub>t</sub>) = max<sub>0 ≤ x<sub>t</sub> ≤ b<sub>t</sub></sub> { r(x<sub>t</sub>) − c(x<sub>t</sub>, b<sub>t</sub>) + <b class="w-acc">β</b>·f<sub>t+1</sub>(1.2(b<sub>t</sub> − x<sub>t</sub>)) }</span>
      </div>
      <p class="w-note" style="text-align:center">(Notlarda 6.7.1'de baskı hatasıyla "(12)'yi (12) ile değiştir" yazıyor; doğrusu (11) yerine (12) yazılır.)</p>
    </div>

    <div class="w-box">
      <label style="display:block;font-size:13.5px">
        İskonto faktörü <b>β = <span id="dpr-bv4">${dec(beta, 2)}</span></b>
        <input type="range" id="dpr-bsl4" min="0.40" max="1.00" step="0.05" value="${beta.toFixed(2)}" aria-label="İskonto faktörü beta değeri">
      </label>
      <div class="w-row" style="margin:4px 0 8px">
        <button class="btn ghost sm" type="button" data-b="0.5">β = 0.50 (sabırsız)</button>
        <button class="btn ghost sm" type="button" data-b="0.75">β = 0.75</button>
        <button class="btn ghost sm" type="button" data-b="0.95">${P.notes ? 'β = 0.95 (Örnek 6.12)' : 'β = 0.95'}</button>
        <button class="btn ghost sm" type="button" data-b="1">β = 1.00 (iskontosuz)</button>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="dpr-fish4" viewBox="0 0 680 224" role="img" aria-label="Beta değerine göre optimal göl stoğu ve av miktarı"></svg></div>
      <div class="dpr-legend">
        <span><span class="dpr-sw" style="background:var(--c-conf)"></span>Optimal göl stoğu b<sub>t</sub></span>
        <span><span class="dpr-sw bar" style="background:var(--c-acc)"></span>Optimal yıllık av x<sub>t</sub></span>
      </div>
      <div class="w-kpi" id="dpr-kpi4"></div>
      <p class="w-note" id="dpr-note4"></p>
    </div>

    <div id="dpr-q4"></div>`;

    const svgEl = $(el, '#dpr-fish4');
    const bsl = $(el, '#dpr-bsl4');

    function redraw() {
      const sol = solveFishery(P, beta);
      $(el, '#dpr-bv4').textContent = f2(beta);
      bsl.value = beta.toFixed(2);
      drawFishSvg(svgEl, P.T, sol.plan, null);
      $(el, '#dpr-kpi4').innerHTML = `
        <div><div class="k">1. yıl avı x<sub>1</sub></div><div class="v ac">${sol.catches[0]} bin</div></div>
        <div><div class="k">Zirve göl stoğu</div><div class="v">${sol.maxStock} bin</div></div>
        <div><div class="k">Son yıl avı x<sub>${P.T}</sub></div><div class="v">${sol.catches[P.T - 1]} bin</div></div>
        <div><div class="k">f<sub>1</sub>(${P.b0}) (toplam)</div><div class="v hi">${dec(sol.totalProfit, 4)}</div></div>`;
      $(el, '#dpr-note4').innerHTML = `Optimal av dizisi: <b>[${sol.catches.join(', ')}]</b> · Göl stoğu: [${sol.stocks.join(', ')}]. ${beta <= 0.65 ? 'β küçük: yarının parası ucuz, ilk yıllarda agresif avlanıp gölü küçültmek kârlı.' : beta >= 0.9 ? 'β büyük: gelecek değerli, gölü büyütüp son yılda büyük hasat yapmak kârlı.' : 'Ara değer: göl neredeyse sabit bir stokta tutulur.'}`;
    }

    bsl.oninput = () => { beta = +bsl.value; redraw(); };
    el.querySelectorAll('[data-b]').forEach((btn) => {
      btn.onclick = () => { beta = +btn.dataset.b; redraw(); };
    });
    onResize(el, redraw);
    redraw();
    mountMcq($(el, '#dpr-q4'), sc.step4Q);
  }

  /* ---------------- 5 · State yetiyor mu? Power Plant & Wheat */
  function s5(el, sc) {
    const pw = sc.states.power;
    const wh = sc.states.wheat;
    const bnd = wheatBounds(wh.c, wh.w, wh.p, wh.cap);
    let dw = 0;

    el.innerHTML = `${kick('State seçimi · Tek ve iki boyut')}
    <h2>Karar vermek için neyi bilmem gerekiyor?</h2>
    <p>State, o stage'de optimal kararı vermek için gereken <b>en az bilgi</b>dir. Bazen tek sayı yeter (Power Plant), bazen iki sayı gerekir (Wheat Sale).</p>

    <div class="w-box">
      <h3 style="margin:0 0 6px">A) Power Plant (Örnek 6.9) — tek boyutlu state i<sub>t</sub></h3>
      <p>Yıl t'de gereken kapasite <b>r<sub>t</sub></b>, yıl başı kapasitesi <b>i<sub>t</sub></b>, eklenen kapasite <b>x<sub>t</sub></b> (negatif olabilir). Her yıl <b>eski</b> kapasitenin %10'u eskir; yeni kapasite ilk yıl eskimez. Maliyet: c<sub>t</sub>(x<sub>t</sub>) + m<sub>t</sub>(i<sub>t</sub> + x<sub>t</sub>).</p>
      <div class="w-formula dpr-formula" style="font-size:16.5px">
        <span>f<sub>t</sub>(i<sub>t</sub>) = min<sub>x<sub>t</sub> ≥ r<sub>t</sub> − i<sub>t</sub></sub> { c<sub>t</sub>(x<sub>t</sub>) + m<sub>t</sub>(i<sub>t</sub> + x<sub>t</sub>) + f<sub>t+1</sub>(0.9·i<sub>t</sub> + x<sub>t</sub>) }</span>
      </div>
      <p class="w-note">(Notlarda bir satırda "old capacity" için yanlışlıkla 0.9i<sub>t</sub> + x<sub>t</sub> yazıyor; eski kısım 0.9i<sub>t</sub>, yeni kısım x<sub>t</sub>, toplam sonraki state <b>0.9i<sub>t</sub> + x<sub>t</sub></b>.)</p>
      <div id="dpr-p5a"></div>
      <div id="dpr-p5b"></div>
    </div>

    <div class="w-box">
      <h3 style="margin:0 0 6px">B) Wheat Sale (Örnek 6.10) — iki boyutlu state (c<sub>t</sub>, w<sub>t</sub>)</h3>
      <p>Çiftçi Jones ay t başında nakit <b>c<sub>t</sub></b> ve buğday <b>w<sub>t</sub></b> (ambar sınırı ${wh.cap} bushel, fiyat <b>p<sub>t</sub></b>) ile ne kadar alıp satacağına (<b>Δw<sub>t</sub></b>) karar verir. Aylar 1–5'te anlık kazanç 0'dır (<i>bookkeeping</i>); ay 6 sonunda tüm buğday satılır: <b>f<sub>6</sub>(c<sub>6</sub>, w<sub>6</sub>) = c<sub>6</sub> + w<sub>6</sub>·p<sub>6</sub></b>.</p>
      <div id="dpr-w5mcq"></div>

      <div class="dpr-note-card">
        <b>Canlı deneme:</b> c<sub>t</sub> = $${wh.c}, w<sub>t</sub> = ${wh.w} bushel, fiyat p<sub>t</sub> = $${wh.p}, ambar ≤ ${wh.cap}. Kaydırıcıyla <b>Δw<sub>t</sub> = <span id="dpr-dwv">0</span></b> bushel dene:
        <input type="range" id="dpr-dwsl" min="${-wh.w - 150}" max="${Math.max(bnd.cashCap, bnd.storeCap) + 150}" step="50" value="0" aria-label="Buğday alım satım miktarı delta w">
        <div class="dpr-badges" id="dpr-wbdg"></div>
        <div class="w-note" id="dpr-wnxt"></div>
      </div>

      <div id="dpr-w5a"></div>
      <div id="dpr-w5b"></div>
    </div>`;

    const pwSpecs = step5PowerSpecs(pw);
    mountQ($(el, '#dpr-p5a'), pwSpecs[0]);
    mountQ($(el, '#dpr-p5b'), pwSpecs[1]);
    mountMcq($(el, '#dpr-w5mcq'), sc.step5WheatQ);

    const whSpecs = step5WheatSpecs(wh);
    mountQ($(el, '#dpr-w5a'), whSpecs[0]);
    mountQ($(el, '#dpr-w5b'), whSpecs[1]);

    const fmtDollar = (v) => (v < 0 ? `−$${dec(Math.abs(v))}` : `$${dec(v)}`);
    const dwSl = $(el, '#dpr-dwsl');
    const drawWheat = () => {
      const st = wheatStep(wh.c, wh.w, wh.p, dw, wh.cap);
      $(el, '#dpr-dwv').textContent = (dw > 0 ? '+' : '') + dec(dw);
      $(el, '#dpr-wbdg').innerHTML = `
        <span class="dpr-badge ${st.okCash ? '' : 'bad'}">${st.okCash ? '✓' : '✗'} Nakit ≥ 0 (${fmtDollar(st.nextC)})</span>
        <span class="dpr-badge ${st.okSell ? '' : 'bad'}">${st.okSell ? '✓' : '✗'} Stok ≥ 0 (${dec(st.nextW)})</span>
        <span class="dpr-badge ${st.okStore ? '' : 'bad'}">${st.okStore ? '✓' : '✗'} Ambar ≤ ${wh.cap}</span>`;
      $(el, '#dpr-wnxt').innerHTML = st.feasible
        ? `Geçerli karar (${dw > 0 ? 'alım' : dw < 0 ? 'satım' : 'işlem yok'}). Sonraki state: <b>(c<sub>t+1</sub>, w<sub>t+1</sub>) = (${fmtDollar(st.nextC)}, ${dec(st.nextW)})</b>.`
        : `<b>Uygunsuz (infeasible):</b> üç kısıttan en az biri bozuldu (kırmızı etiketlere bak).`;
    };
    dwSl.oninput = () => { dw = +dwSl.value; drawWheat(); };
    drawWheat();
  }

  /* ---------------- 6 · Zaman olmayan stage: Refinery Capacity */
  function s6(el, sc) {
    const rf = sc.states.refinery;
    let oAlloc = [Math.round(rf.o * 0.3), Math.round(rf.o * 0.25), Math.round(rf.o * 0.2)];

    el.innerHTML = `${kick('Stage seçimi · Zaman olmayan akış')}
    <h2>Zaman yoksa stage ne olur?</h2>
    <div class="w-quote"><b>${rf.notes ? 'Örnek 6.11 (Refinery Capacity)' : 'Refinery Capacity (yeni sayılar)'}:</b> Sunco Oil, <b>4 farklı sahada</b> günde toplam <b>o<sub>1</sub> = ${rf.o}</b> varil petrol ve <b>g<sub>1</sub> = ${rf.g}</b> varil benzin rafine kapasitesi kuracak. Saha t'de x petrol ve y benzin kapasitesi kurmanın maliyeti <b>c<sub>t</sub>(x, y)</b>.</div>
    <p>Problemde yıl veya ay yok. Peki stage nedir? Kural aynı: <b>bir stage kalınca problem kolay çözülsün.</b> Tek saha (saha 4) kalmışsa karar yoktur — kalan tüm kapasite orada kurulur: <b>f<sub>4</sub>(o<sub>4</sub>, g<sub>4</sub>) = c<sub>4</sub>(o<sub>4</sub>, g<sub>4</sub>)</b>.</p>

    <div class="w-box">
      <div class="w-formula dpr-formula" style="font-size:17px">
        <span>f<sub>t</sub>(o<sub>t</sub>, g<sub>t</sub>) = min<sub>0 ≤ x<sub>t</sub> ≤ o<sub>t</sub>, 0 ≤ y<sub>t</sub> ≤ g<sub>t</sub></sub> { c<sub>t</sub>(x<sub>t</sub>, y<sub>t</sub>) + f<sub>t+1</sub>(o<sub>t</sub> − x<sub>t</sub>, g<sub>t</sub> − y<sub>t</sub>) }</span>
      </div>
      <p class="w-note" style="text-align:center">Stage = kullanılabilir sahalar (t, …, 4) · State = (o<sub>t</sub>, g<sub>t</sub>) kalan petrol ve benzin hedefi.<br>(Notlarda (17) denkleminde yazım hatasıyla c<sub>t</sub>(o<sub>t</sub>, g<sub>t</sub>) yazıyor; doğrusu <b>c<sub>t</sub>(x<sub>t</sub>, y<sub>t</sub>)</b> olmalı.)</p>

      <div class="dpr-note-card">
        <b>Neden son sahada karar kalmaz?</b> İlk 3 sahadaki petrol kapasitelerini kaydır; 4. sahaya kalan <b>o<sub>4</sub></b> otomatik belirlenir:
        <div id="dpr-rsliders" style="margin-top:6px"></div>
        <div id="dpr-rbars" style="margin-top:8px"></div>
      </div>
    </div>

    <div id="dpr-q6m"></div>
    <div class="w-box">
      <b>Geçiş kontrolü (state güncellemesi):</b>
      <div id="dpr-q6a"></div>
      <div id="dpr-q6b"></div>
    </div>`;

    const colors = ['var(--c-conf)', 'var(--c-var)', 'var(--c-acc)', 'var(--good)'];
    const sBox = $(el, '#dpr-rsliders');
    sBox.innerHTML = [0, 1, 2].map((idx) => `
      <label style="display:block;font-size:13px">
        Saha ${idx + 1} petrol x<sub>${idx + 1}</sub> = <b id="dpr-rxv${idx}">${oAlloc[idx]}</b>
        <input type="range" id="dpr-rxs${idx}" min="0" max="${rf.o}" step="250" value="${oAlloc[idx]}" aria-label="Saha ${idx + 1} petrol kapasitesi">
      </label>`).join('');

    const drawBars = () => {
      const used3 = oAlloc[0] + oAlloc[1] + oAlloc[2];
      const o4 = rf.o - used3;
      const vals = [oAlloc[0], oAlloc[1], oAlloc[2], Math.max(0, o4)];
      $(el, '#dpr-rbars').innerHTML = vals.map((v, idx) => `
        <div class="dpr-bar-row">
          <span><b>Saha ${idx + 1}</b>${idx === 3 ? ' (oto)' : ''}</span>
          <div class="dpr-track"><div class="dpr-seg" style="width:${((v / rf.o) * 100).toFixed(1)}%;background:${colors[idx]}"></div></div>
          <span style="font-family:var(--mono);text-align:right">${v} varil</span>
        </div>`).join('') + `<p class="w-note" style="margin-top:6px">Kalan state dizisi: o<sub>1</sub> = ${rf.o} → o<sub>2</sub> = ${rf.o - oAlloc[0]} → o<sub>3</sub> = ${rf.o - oAlloc[0] - oAlloc[1]} → <b>o<sub>4</sub> = ${o4}</b> (saha 4'te seçim yok, f<sub>4</sub> = c<sub>4</sub>).</p>`;
    };

    [0, 1, 2].forEach((idx) => {
      const inp = $(el, `#dpr-rxs${idx}`);
      inp.oninput = () => {
        const other = oAlloc.reduce((a, b, k) => (k === idx ? a : a + b), 0);
        const cap = Math.max(0, rf.o - other);
        oAlloc[idx] = Math.min(+inp.value, cap);
        inp.value = String(oAlloc[idx]);
        $(el, `#dpr-rxv${idx}`).textContent = String(oAlloc[idx]);
        drawBars();
      };
    });
    drawBars();

    mountMcq($(el, '#dpr-q6m'), sc.step6Q);
    const rSpecs = step6RefSpecs(rf);
    mountQ($(el, '#dpr-q6a'), rSpecs[0]);
    mountQ($(el, '#dpr-q6b'), rSpecs[1]);
  }

  /* ---------------- 7 · Toplamsal olmayan 1: Multiplicative Recursion */
  function s7(el, sc) {
    const { M, sol } = sc.mult;
    const S = M.S;
    const st = { tbl: false, q: 0 };

    el.innerHTML = `${kick('Toplamsal olmayan · Çarpımsal amaç')}
    <h2>Toplama yerine çarpım: f<sub>t</sub>(s) = max { g<sub>t</sub>(x) · f<sub>t+1</sub>(s − x) }</h2>
    <div class="w-quote"><b>${M.notes ? 'Örnek 6.13a (Multiplicative Recursion)' : 'Çarpımsal DP (yeni sayılar)'}:</b> max g<sub>1</sub>(x<sub>1</sub>)·g<sub>2</sub>(x<sub>2</sub>)·g<sub>3</sub>(x<sub>3</sub>), &nbsp; x<sub>1</sub> + x<sub>2</sub> + x<sub>3</sub> = <b>${S}</b>, &nbsp; x<sub>j</sub> ≥ 0 tam sayı.<br>
    <b>g<sub>1</sub>(x) = ${M.gTxt[0]}</b>, &nbsp; <b>g<sub>2</sub>(x) = ${M.gTxt[1]}</b>, &nbsp; <b>g<sub>3</sub>(x) = ${M.gTxt[2]}</b>.</div>
    <p>Amaç toplam değil <b>çarpım</b> olduğu için (10) kalıbındaki <code>+</code> yerine <code>·</code> gelir. Stage = değişken (t = 1, 2, 3), state s = kalan toplam.</p>

    <div class="w-box">
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>x</th>${Array.from({ length: S + 1 }, (_, x) => `<th>${x}</th>`).join('')}</tr></thead>
        <tbody>
          <tr><td><b>g<sub>1</sub>(x) = ${M.gTxt[0]}</b></td>${M.g[0].map((v) => `<td class="num">${dec(v)}</td>`).join('')}</tr>
          <tr><td><b>g<sub>2</sub>(x) = ${M.gTxt[1]}</b></td>${M.g[1].map((v) => `<td class="num">${dec(v)}</td>`).join('')}</tr>
          <tr><td><b>g<sub>3</sub>(x) = f<sub>3</sub>(x) = ${M.gTxt[2]}</b></td>${M.g[2].map((v) => `<td class="num">${dec(v)}</td>`).join('')}</tr>
        </tbody>
      </table></div>
      <p class="w-note" style="margin-top:6px">Stage 3 tek değişken kaldığı için hazırdır: f<sub>3</sub>(s) = g<sub>3</sub>(s).</p>
    </div>

    <div class="w-box">
      <h3 style="margin:0 0 6px">1) Stage 2 tablosunu doldur: f<sub>2</sub>(s) = max<sub>0 ≤ x ≤ s</sub> { g<sub>2</sub>(x) · f<sub>3</sub>(s − x) }</h3>
      <div id="dpr-t7"></div>
    </div>

    <p class="w-note" id="dpr-w7">Stage 1 ve ileri izleme soruları, Stage 2 tablosu doğru doldurulunca açılır.</p>
    <div id="dpr-p7" hidden>
      <div class="w-box">
        <h3 style="margin:0 0 6px">2) Stage 1 ve ileri izleme (retrace)</h3>
        ${M.notes ? '<p class="w-note">(Notlarda bu adımın başlığında baskı hatasıyla "Stage 2 calculation: f<sub>1</sub>(4) = 18" yazıyor; doğrusu Stage 1 hesabıdır.)</p>' : ''}
        <div id="dpr-q7a"></div>
        <div id="dpr-q7b"></div>
        <div id="dpr-q7c"></div>
        <div id="dpr-q7d"></div>
        <div id="dpr-done7"></div>
      </div>
    </div>
    <p class="w-note">(Notlarda yok) Dikkat: çarpımsal DP'nin geçerli olması g<sub>t</sub> değerlerinin işaretine bağlıdır; bu örnekte g<sub>1</sub> ≥ 0 ve f<sub>2</sub> ≥ 0 kaldığı için negatif çarpan işaret terslemesi yaratmaz.</p>`;

    const upd = () => {
      $(el, '#dpr-p7').hidden = !st.tbl;
      $(el, '#dpr-w7').hidden = st.tbl;
      if (st.tbl && st.q === 4) {
        const [a1, a2, a3] = sol.alloc;
        $(el, '#dpr-done7').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal karar <b>(x<sub>1</sub>, x<sub>2</sub>, x<sub>3</sub>) = (${a1}, ${a2}, ${a3})</b>; kontrol: g<sub>1</sub>(${a1})·g<sub>2</sub>(${a2})·g<sub>3</sub>(${a3}) = ${dec(M.g[0][a1])}·${dec(M.g[1][a2])}·${dec(M.g[2][a3])} = <b>${dec(sol.f1)}</b> = f<sub>1</sub>(${S}) ✓.</div>`;
      }
    };

    mountTable($(el, '#dpr-t7'), multStage2Table(M, sol), () => { st.tbl = true; upd(); });
    const q7 = multStage1Specs(M, sol);
    ['#dpr-q7a', '#dpr-q7b', '#dpr-q7c', '#dpr-q7d'].forEach((id, i) => {
      mountQ($(el, id), q7[i], () => { st.q++; upd(); });
    });
    upd();
  }

  /* ---------------- 8 · Toplamsal olmayan 2: Minimax Shortest Route */
  function s8(el, sc) {
    const mx = sc.minimax;
    const { P, mm, add } = mx;
    let mode = 'minimax';
    let selNode = 5;
    let tblDone = false;
    let pathDone = false;

    el.innerHTML = `${kick('Toplamsal olmayan · En yüksek değer')}
    <h2>Toplam değil en yüksek tepe: min { max(c<sub>ij</sub>, f<sub>t+1</sub>(j)) }</h2>
    <div class="w-quote"><b>${P.notes ? 'Örnek 6.13b (Minimax Shortest Route)' : 'Minimax Yol (yeni sayılar)'}:</b> Joe 1'den 10'a giderken toplam mesafeyi değil, yol boyunca karşılaştığı <b>en yüksek rakımı</b> (bin feet) minimize etmek istiyor.</div>

    <div class="w-box">
      <div class="w-formula dpr-formula" style="font-size:18px">
        <span>f<sub>4</sub>(i) = c<sub>i,10</sub>, &nbsp;&nbsp; f<sub>t</sub>(i) = min<sub>j</sub> { max( c<sub>ij</sub>, f<sub>t+1</sub>(j) ) } &nbsp; (t = 1, 2, 3)</span>
      </div>
      <div class="w-row" style="justify-content:space-between;margin:8px 0">
        <div class="w-seg" role="group" aria-label="Ağ karşılaştırma modu">
          <button type="button" class="on" data-m="minimax">Minimax (en yüksek rakım)</button>
          <button type="button" data-m="add">Toplam (klasik en kısa yol)</button>
        </div>
        <span class="w-note">İncelemek için bir düğüme tıkla</span>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="dpr-net8" viewBox="0 0 680 252" role="img" aria-label="Minimax yol ağı"></svg></div>
      <div class="dpr-legend" id="dpr-leg8"></div>
      <div class="dpr-note-card" id="dpr-insp8"></div>
    </div>

    <div class="w-box">
      <h3 style="margin:0 0 6px">1) Geriye doğru minimax tablosunu doldur</h3>
      <p class="w-note" style="margin-top:0">Stage 4 hazır (hedefe tek arc): <b>f<sub>4</sub>(7) = ${mm.f[7]}</b>, <b>f<sub>4</sub>(8) = ${mm.f[8]}</b>, <b>f<sub>4</sub>(9) = ${mm.f[9]}</b>. Şimdi Stage 3 → 2 → 1 değerlerini bul:</p>
      <div id="dpr-t8"></div>
    </div>

    <p class="w-note" id="dpr-w8">Optimal yol sorusu, minimax tablosu doğru tamamlanınca açılır.</p>
    <div id="dpr-p8" hidden>
      <div class="w-box">
        <h3 style="margin:0 0 6px">2) Optimal yolu seç</h3>
        <div id="dpr-q8p"></div>
        <div id="dpr-done8"></div>
      </div>
    </div>`;

    const svgEl = $(el, '#dpr-net8');

    function redrawNet() {
      const known = {};
      // Stage 4 her zaman görünür; tablo bitince tüm f değerleri açılır
      [7, 8, 9].forEach((v) => { known[v] = mode === 'minimax' ? mm.f[v] : add.f[v]; });
      if (tblDone || mode === 'add') {
        [1, 2, 3, 4, 5, 6].forEach((v) => { known[v] = mode === 'minimax' ? mm.f[v] : add.f[v]; });
      }
      const showMain = mode === 'minimax' ? (tblDone ? mm.paths : []) : add.paths;
      const showAlt = mode === 'minimax' ? (tblDone ? add.paths[0] : null) : (tblDone ? mm.paths[0] : null);
      drawMinimaxSvg(svgEl, P, {
        known,
        mainPaths: showMain,
        altPath: showAlt,
        selectedNode: selNode,
        onNodeClick: (v) => { selNode = v; redrawNet(); },
      });

      $(el, '#dpr-leg8').innerHTML = mode === 'minimax'
        ? `<span><span class="dpr-sw" style="background:var(--c-acc)"></span>${tblDone ? 'Minimax optimal yol' : 'Tablo bitince optimal yol çizilir'}</span>
           <span><span class="dpr-sw" style="background:var(--c-conf)"></span>${tblDone ? 'Toplamsal en kısa yol (kesikli)' : 'Seçili düğüm çıkışları vurgulu'}</span>`
        : `<span><span class="dpr-sw" style="background:var(--c-acc)"></span>Toplamsal en kısa yol (${pathDash(add.paths[0])}, toplam ${add.best})</span>`;

      const js = neighbors(P, selNode);
      const isS4 = P.stages[3].includes(selNode);
      if (isS4) {
        $(el, '#dpr-insp8').innerHTML = `<b>Düğüm ${selNode} (Stage 4):</b> hedef 10'a tek arc var (c<sub>${selNode},10</sub> = ${P.c[selNode][10]}) ⇒ hem minimax hem toplamda f<sub>4</sub>(${selNode}) = <b>${P.c[selNode][10]}</b>.`;
      } else if (mode === 'minimax') {
        const lines = js.map((j) => {
          const w = P.c[selNode][j];
          const fjKnown = known[j] !== undefined;
          if (tblDone) return `j = ${j}: max(${w}, ${mm.f[j]}) = <b>${Math.max(w, mm.f[j])}</b>`;
          return fjKnown
            ? `j = ${j}: c = ${w}, f(${j}) = ${mm.f[j]}`
            : `j = ${j}: c = ${w} (önce f(${j}) tablodan hesaplanır)`;
        }).join(' &nbsp;·&nbsp; ');
        $(el, '#dpr-insp8').innerHTML = `<b>Düğüm ${selNode} · Minimax çıkışları:</b> ${lines}`;
      } else {
        const lines = js.map((j) => {
          const w = P.c[selNode][j];
          return `j = ${j}: ${w} + ${add.f[j]} = <b>${w + add.f[j]}</b>`;
        }).join(' &nbsp;·&nbsp; ');
        const aEv = evalNetPath(P, add.paths[0]);
        $(el, '#dpr-insp8').innerHTML = `<b>Düğüm ${selNode} · Toplamsal adaylar:</b> ${lines}<br><span class="w-note">Toplamsal en kısa yol <b>${pathArrow(add.paths[0])}</b>: toplam = ${aEv.sum}, ama en yüksek arc = ${aEv.peak}.</span>`;
      }
    }

    el.querySelectorAll('[data-m]').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.m;
        el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x.dataset.m === mode));
        redrawNet();
      };
    });

    const upd = () => {
      $(el, '#dpr-p8').hidden = !tblDone;
      $(el, '#dpr-w8').hidden = tblDone;
      if (tblDone && pathDone) {
        const pTxt = mm.paths.map((p) => {
          const ev = evalNetPath(P, p);
          return `<b>${pathDash(p)}</b> (arclar ${ev.legs.join(', ')} ⇒ max = ${ev.peak}, toplam = ${ev.sum})`;
        }).join(' ve ');
        $(el, '#dpr-done8').innerHTML = `<div class="w-callout"><b>Minimax çözüm tamam:</b> f<sub>1</sub>(1) = <b>${mm.best}</b> (${mm.best * 1000} ft). Optimal: ${pTxt}.</div>`;
      }
      redrawNet();
    };

    mountTable($(el, '#dpr-t8'), minimaxTable(mx), () => { tblDone = true; upd(); });
    mountMcq($(el, '#dpr-q8p'), sc.step8PathQ, null, () => { pathDone = true; upd(); });
    onResize(el, redrawNet);
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}
    <h2>Sınavda 5 adımda recursion kur</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Stage'i seç:</b> "Bir stage kaldığında problem kolay çözülsün" ilkesi. Çoğunlukla zaman (yıl, ay), ama zaman yoksa faaliyet/saha indeksi (Refinery, Resource Allocation).</li>
      <li><b>State'i belirle:</b> "Bu stage'de optimal kararı vermek için gereken en az bilgi nedir?" Tek sayı yetmezse iki boyutlu state kur: (c<sub>t</sub>, w<sub>t</sub>) veya (o<sub>t</sub>, g<sub>t</sub>).</li>
      <li><b>Üç soruyu yanıtla:</b> (1) Feasible karar kümesi (t ve state'e bağlı), (2) stage t'nin anlık maliyeti/kazancı (bookkeeping modellerinde 0 olabilir), (3) sonraki state geçişi.</li>
      <li><b>Birleştirme kuralını ve sınırı yaz:</b> Toplamsal (+), iskontolu (+ β·f<sub>t+1</sub>), çarpımsal (·) ya da minimax (max(c, f<sub>t+1</sub>)); son stage f<sub>T</sub> veya f<sub>T+1</sub> = 0 koşulunu unutma.</li>
      <li><b>İşaret ve sıra tuzaklarını kontrol et:</b> β yalnızca geleceği çarpar; eskime yalnız eski kapasiteye (0.9i<sub>t</sub> + x<sub>t</sub>), üreme yalnız kalan balığa (1.2(b<sub>t</sub> − x<sub>t</sub>)) uygulanır; alım-satımda nakit yönü c<sub>t</sub> − p<sub>t</sub>Δw<sub>t</sub>.</li>
    </ol></div>
    <div id="dpr-quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-network">🗺️ DP Network alıştırması</a>
      <a class="btn ghost" href="#/d/dp-inventory">📦 DP Inventory alıştırması</a>
      <a class="btn ghost" href="#/d/dp-resource">💰 DP Resource Allocation alıştırması</a>
      <a class="btn ghost" href="#/t/6.7/kavram">✅ 6.7 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 104–113 (Winston 18.6).</p>`;

    mountQuiz($(el, '#dpr-quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('dpr-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.7',
    title: 'Adım adım: DP – Recursion Kurmak',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      FISHERY_NOTES,
      MULT_NOTES,
      MINIMAX_NOTES,
      solveFishery,
      evalFisheryPlan,
      solveFisheryLastYear,
      genFishery,
      powerPlantCheck,
      wheatBounds,
      wheatStep,
      refineryStep,
      solveMult,
      genMult,
      solveMinimax,
      solveAdditive,
      evalNetPath,
      genMinimax,
      step1Mcqs,
      step2LastYearSpec,
      step3Mcqs,
      step4Mcq,
      step5PowerSpecs,
      step5WheatMcq,
      step5WheatSpecs,
      step6Mcq,
      step6RefSpecs,
      multStage2Table,
      multStage1Specs,
      minimaxTable,
      minimaxPathMcq,
      genQuiz,
    },
  });
})();
