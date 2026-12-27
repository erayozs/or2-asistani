/* Adım adım interaktif anlatım — 6.4 DP: Inventory Problem (ders notu s. 89–94, Winston 18.3).
   OR.registerWalk({ topic: '6.4', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.4: d = [1, 3, 2, 4], K = 3, c = 1, h = 0.5, cap = 5, store = 4, i0 = 0)
   ve adım 8 için 3 aylık temiz örnek (notlarda yok); başka seed = OR.rng(seed) ile deterministik yeni sayılar.
   Çözücü ve üreteç yeniden yazılmaz: OR.drills['dp-inventory'].solve ve .gen çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-dp-inventory.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, clamp, subs, trap, mcq, $, kick, reducedMotion,
    mountQ, mountMcq, mountTable, mountQuiz, hatchDef, fitW, onResize,
  } = K;

  const drill = () => OR.drills['dp-inventory'];
  const prodCost = (P, x) => (x > 0 ? P.K + P.c * x : 0);
  const cFormula = (P) => `c(0) = 0,  x &gt; 0 için c(x) = ${dec(P.K)} + ${P.c === 1 ? 'x' : `${dec(P.c)}x`}`;

  // ------------------------------------------------------------------ saf yardımcılar
  function remDemand(P, fromMonth) {
    let s = 0;
    for (let t = fromMonth; t <= P.T; t++) s += P.d[t - 1];
    return s;
  }

  function feasibleX(P, t, i) {
    const dt = P.d[t - 1];
    const endMax = t === P.T ? 0 : Math.min(P.store, remDemand(P, t + 1));
    const items = [];
    const list = [];
    for (let q = 0; q <= P.cap; q++) {
      const e = i + q - dt;
      const reason = e < 0 ? 'short' : e > endMax ? (t === P.T ? 'endzero' : 'over') : 'ok';
      items.push({ x: q, e, ok: reason === 'ok', reason });
      if (reason === 'ok') list.push(q);
    }
    const lo = Math.max(0, dt - i);
    const hi = Math.min(P.cap, endMax + dt - i);
    return { t, i, dt, endMax, lo, hi, list, items };
  }

  function evalPlan(P, xs) {
    let inv = P.i0;
    let setupTotal = 0;
    let varTotal = 0;
    let holdTotal = 0;
    let feasible = true;
    const months = [];
    const badMonths = [];
    for (let k = 0; k < P.T; k++) {
      const t = k + 1;
      const x = xs[k];
      const d = P.d[k];
      const beg = inv;
      const end = beg + x - d;
      const shortage = end < 0;
      const overflow = end > P.store;
      const overCap = x < 0 || x > P.cap;
      const bad = shortage || overflow || overCap;
      if (bad) {
        feasible = false;
        badMonths.push(t);
      }
      const setup = x > 0 ? P.K : 0;
      const varCost = P.c * x;
      const hold = end > 0 ? P.h * end : 0;
      setupTotal += setup;
      varTotal += varCost;
      holdTotal += hold;
      months.push({
        t, beg, x, d, end, shortage, overflow, overCap, bad,
        setup, varCost, hold, monthCost: setup + varCost + hold,
      });
      inv = end;
    }
    return {
      months,
      feasible,
      badMonths,
      setupTotal,
      varTotal,
      holdTotal,
      total: setupTotal + varTotal + holdTotal,
      endLeftover: inv > 0,
    };
  }

  // Adım 2: Ay 3 başında aynı başlangıç stoğu iTarget'a ulaşan iki farklı geçerli (x1, x2) geçmişi
  function twoPathsToMonth3(M) {
    const optE1 = M.i0 + M.sol.plan[0] - M.d[0];
    const optE2 = optE1 + M.sol.plan[1] - M.d[1];
    const order = [optE2, 2, 1, 3, 0].filter((v, idx, a) => v >= 0 && v <= M.store && a.indexOf(v) === idx);
    for (const target of order) {
      const found = [];
      for (let x1 = 0; x1 <= M.cap; x1++) {
        const e1 = M.i0 + x1 - M.d[0];
        if (e1 < 0 || e1 > M.store) continue;
        const x2 = target + M.d[1] - e1;
        if (x2 < 0 || x2 > M.cap) continue;
        const c1 = prodCost(M, x1) + M.h * e1;
        const c2 = prodCost(M, x2) + M.h * target;
        found.push({ x1, e1, x2, e2: target, pastCost: c1 + c2 });
      }
      if (found.length >= 2) {
        const optIdx = found.findIndex((p) => p.x1 === M.sol.plan[0] && p.x2 === M.sol.plan[1]);
        const pathA = optIdx >= 0 ? found[optIdx] : found[0];
        const pathB = found.find((p) => p.x1 !== pathA.x1) || found[1];
        return {
          iTarget: target,
          pathA,
          pathB,
          remCost: M.sol.f[3][target],
          nextX: M.sol.x[3][target],
        };
      }
    }
    return null;
  }

  function pickTargets(P, sol) {
    // Adım 3: depo sınırını test eden bir Ay 3 state'i (i + cap - d3 > store)
    const s3i = P.d[2] === 2 && P.store === 4 ? 3 : P.store - 1;
    // Adım 4: x = 0 iken holding > 0 olan bir satır ve x > 0 iken holding > 0 olan bir satır (Ay 3)
    const zeroI = Math.min(P.store, P.d[2] + 1);
    let posRow = null;
    if (P.d[2] === 2 && P.cap === 5 && P.store === 4 && sol.cand[3][1]) {
      posRow = sol.cand[3][1].find((c) => c.x === 5);
    }
    let posI = 1;
    if (!posRow) {
      for (const i of sol.states[3]) {
        const cand = sol.cand[3][i].find((c) => c.x > 0 && c.j > 0 && c.x === sol.x[3][i])
          || sol.cand[3][i].find((c) => c.x > 0 && c.j > 0);
        if (cand) { posI = i; posRow = cand; break; }
      }
    }
    // Adım 5: Ay 3 etkileşimli state (ders notu için i = 1: x = 5 kazanır ve Ay 4 kurulumunu siler)
    let m3i = 1;
    if (!(P.d[2] === 2 && P.store === 4 && P.cap === 5 && P.K === 3 && P.c === 1 && P.h === 0.5)) {
      const pref = sol.states[3].find((i) => {
        const o = sol.cand[3][i];
        return o.length >= 3 && o.length <= 5 && sol.x[3][i] !== Math.max(0, P.d[2] - i);
      });
      const fallback = sol.states[3].find((i) => sol.cand[3][i].length >= 3 && sol.cand[3][i].length <= 5);
      m3i = pref !== undefined ? pref : (fallback !== undefined ? fallback : sol.states[3][0]);
    }
    return { s3i, zeroI, posI, posRow, m3i };
  }

  function wrapProblem(P, notes, notInNotes) {
    const sol = drill().solve(P);
    const naive = evalPlan(P, P.d);
    const optEval = evalPlan(P, sol.plan);
    const out = Object.assign({}, P, {
      sol,
      naive,
      optEval,
      notes: !!notes,
      notInNotes: !!notInNotes,
    });
    if (P.T === 4) {
      out.twoPaths = twoPathsToMonth3(out);
      out.targets = pickTargets(P, sol);
    }
    return out;
  }

  function genMain(rng) {
    for (let tries = 0; tries < 4000; tries++) {
      const Q = drill().gen(rng, 4);
      if (Q.d[3] < Q.store) continue;
      if (Q.cap - Q.d[2] < 2) continue;
      if (Q.d[2] + 1 > Q.store) continue;
      const sol = drill().solve(Q);
      if (!sol.feasible || !sol.unique) continue;
      if (!sol.plan.some((q) => q === 0)) continue;
      const naive = evalPlan(Q, Q.d);
      if (!naive.feasible || !(sol.z < naive.total)) continue;
      if (sol.cand[2][0].length < 2 || sol.cand[2][0].length > 5) continue;
      if (sol.cand[1][0].length < 2 || sol.cand[1][0].length > 5) continue;
      const M = wrapProblem(Q, false, false);
      if (!M.twoPaths || !M.targets.posRow) continue;
      if (sol.cand[3][M.targets.m3i].length < 3 || sol.cand[3][M.targets.m3i].length > 5) continue;
      return M;
    }
    throw new Error('DP inventory main scenario generation failed');
  }

  function turnSeed0() {
    const P = { T: 3, d: [2, 2, 3], K: 4, c: 1, h: 0.5, cap: 5, store: 3, i0: 0 };
    return wrapProblem(P, false, true);
  }

  function genTurn(rng) {
    for (let tries = 0; tries < 4000; tries++) {
      const Q = drill().gen(rng, 3);
      if (Q.d[2] < Q.store) continue;
      const sol = drill().solve(Q);
      if (!sol.feasible || !sol.unique) continue;
      if (!sol.plan.some((q) => q === 0)) continue;
      const naive = evalPlan(Q, Q.d);
      if (!naive.feasible || !(sol.z < naive.total)) continue;
      return wrapProblem(Q, false, false);
    }
    throw new Error('DP inventory turn scenario generation failed');
  }

  // ------------------------------------------------------------------ MCQ üreteçleri (saf)
  function step2Mcqs(M, rs) {
    const q1 = mcq(rs,
      'Bu üretim-envanter DP modelinde <b>stage</b>, <b>state</b> ve <b>decision</b> eşleştirmesi hangisidir?',
      [
        'Stage = ay t; state = ay başı stok i; decision = o aydaki üretim x',
        'Stage = stok düzeyi i; state = ay t; decision = talep d<sub>t</sub>',
        'Stage = ay t; state = o aydaki üretim x; decision = ay sonu stoğu',
        'Stage = kurulum sayısı; state = toplam maliyet; decision = depo kapasitesi',
      ],
      0,
      'Son 1 ay kaldığında (Ay 4) karar çok kolay olduğu için stage = ay t seçilir. Karar vermek için gereken yeterli bilgi ay başı stoğu i (state), seçtiğimiz değişken ise üretim x (decision).',
      {
        1: 'Talep d<sub>t</sub> dışarıdan verilen sabit veridir, karar değişkeni değildir; zaman ise stage olarak seçilir.',
        2: 'Üretim x bizim verdiğimiz karardır (decision), state değil.',
        3: 'Depo kapasitesi sabit kısıttır; stage zaman (ay), state ay başı stoğudur.',
      });

    const tp = M.twoPaths;
    const q2 = mcq(rs,
      `Ay 3'ün başında depoda <b>i = ${tp.iTarget}</b> birim stok var. Ay 3 ve Ay 4'ün optimal üretim kararlarını belirlemek için aşağıdakilerden hangisi yeterlidir?`,
      [
        `Yalnızca Ay 3 başındaki stok (i = ${tp.iTarget}) ve kalan ayların talep/maliyet verileri`,
        'Ay 1 ve Ay 2\'de hangi aylarda kurulum (setup) yapıldığı da bilinmeli',
        'Ay 1 ve Ay 2\'de toplam kaç lira harcandığı da state\'e eklenmeli',
        'Stokların hangi ayda üretildiğinin ayrı ayrı kaydı tutulmalı',
      ],
      0,
      `<i>Principle of optimality</i>: mevcut state (i = ${tp.iTarget}) bilindiğinde kalan ayların optimal kararı önceki kararlara ve geçmiş maliyetlere bağlı değildir.`,
      {
        1: 'Geçmişteki kurulumlar ödenip bitmiştir; gelecekteki maliyeti yalnızca eldeki mevcut stok etkiler.',
        2: 'Geçmiş harcamalar batık (sunk) maliyettir; kalan ayların en ucuz planını değiştirmez.',
        3: 'Ürünler özdeştir; eldeki stoğun hangi ayda üretildiği gelecek maliyetini değiştirmez.',
      });

    return [q1, q2];
  }

  function step3Challenge(M, rs) {
    const t = 3;
    const iOver = M.targets.s3i;
    const fxOver = feasibleX(M, t, iOver);
    const fxShort = feasibleX(M, t, 0);
    const setStr = (arr) => `{${arr.join(', ')}}`;
    const allCap = Array.from({ length: M.cap + 1 }, (_, k) => k);
    const wrongNoLower = allCap;
    const wrongOverCap = [];
    for (let q = fxShort.lo; q <= M.store + M.d[2]; q++) wrongOverCap.push(q);
    const wrongShift = fxShort.list.length > 1 ? fxShort.list.slice(0, -1) : [0, 1];
    // Benzersiz şıklar sağla
    const opts = [setStr(fxShort.list)];
    const whys = {};
    const addOpt = (arr, why) => {
      const s = setStr(arr);
      if (opts.includes(s)) return false;
      whys[opts.length] = why;
      opts.push(s);
      return true;
    };
    addOpt(wrongNoLower, `x = 0 seçilirse ay sonu stok ${dec(-M.d[2])} olur; talep karşılanmaz (i + x − d<sub>3</sub> ≥ 0 bozulur).`);
    if (wrongOverCap.length > fxShort.list.length) {
      addOpt(wrongOverCap, `Üretim kapasitesi üst sınırı (x ≤ ${M.cap}) unutuldu.`);
    }
    addOpt(wrongShift, `Üst sınırı fazla daralttın: x = ${fxShort.hi} hâlâ hem kapasite (≤ ${M.cap}) hem depo (≤ ${M.store}) sınırında kalır.`);
    if (opts.length < 4) {
      const alt = Array.from({ length: M.store + 1 }, (_, k) => k);
      addOpt(alt, `Depo sınırı (${M.store}) ile üretim kapasitesini (${M.cap}) veya talep alt sınırını karıştırdın.`);
    }
    if (opts.length < 4) {
      const alt2 = fxShort.list.slice(1);
      addOpt(alt2, `Alt sınırı fazla yükselttin: x = ${fxShort.lo} ay sonu stoğunu tam 0 yaparak talebi karşılar.`);
    }

    const q = mcq(rs,
      `Ay 3 (d<sub>3</sub> = ${M.d[2]}) için başlangıç stoğu <b>i = 0</b> iken izin verilen üretim kümesi hangisidir? (x ≤ ${M.cap}, ay sonu stok ≤ ${M.store})`,
      opts,
      0,
      `0 ≤ 0 + x − ${M.d[2]} ≤ ${M.store} ⇒ ${M.d[2]} ≤ x ≤ ${M.store + M.d[2]}. Kapasite x ≤ ${M.cap} ile kesiştirilince <b>${setStr(fxShort.list)}</b> elde edilir.`,
      whys,
      { optw: 165 });

    return { t, iOver, fxOver, q };
  }

  function optChoiceMcq(M, t, i, rs) {
    const cands = M.sol.cand[t][i];
    const bestX = M.sol.x[t][i];
    const bestC = cands.find((c) => c.x === bestX);
    const others = cands
      .filter((c) => c.x !== bestX)
      .sort((a, b) => a.v - b.v || a.x - b.x)
      .slice(0, 3);
    const picked = [bestC].concat(others);
    const opts = picked.map((c) => `x<sub>${t}</sub>(${i}) = ${c.x}`);
    const why = {};
    picked.forEach((c, idx) => {
      if (idx === 0) return;
      if (c.x === 0) {
        why[idx] = `x = 0 kurulum maliyetinden kurtarır, ama kalan aylardaki f<sub>${t + 1}</sub>(${c.j}) yükü toplamı daha pahalı yapıyor.`;
      } else if (c.x < bestX) {
        why[idx] = `x = ${c.x} bu ay daha az üretim ve holding gerektirir, fakat sonraki aylardaki f<sub>${t + 1}</sub>(${c.j}) toplamı yükseltir.`;
      } else {
        why[idx] = `x = ${c.x} için ek üretim ve ay sonu holding maliyeti (e = ${c.j}), gelecekten sağlanan tasarrufu karşılamıyor.`;
      }
    });
    return mcq(rs,
      `Tablodaki toplam maliyetlere göre Ay ${t}, başlangıç stoğu <b>i = ${i}</b> için optimal üretim kararı hangisidir?`,
      opts,
      0,
      `En küçük toplam maliyet <b>f<sub>${t}</sub>(${i}) = ${dec(bestC.v)}</b> değerini veren <b>x<sub>${t}</sub>(${i}) = ${bestX}</b> kararıdır (ay sonu stok e = ${bestC.j}).`,
      why,
      { optw: 140 });
  }

  // ------------------------------------------------------------------ sayı soruları ve tablolar (saf)
  function step4Specs(M) {
    const dt = M.d[2];
    const i0 = M.targets.zeroI;
    const e0 = i0 - dt;
    const f4e0 = M.sol.f[4][e0];
    const h0 = M.h * e0;
    const ans0 = h0 + 0 + f4e0;

    const pRow = M.targets.posRow;
    const ip = M.targets.posI;
    const ansP = pRow.v;

    return [
      {
        label: `① Ay 3 (d<sub>3</sub> = ${dt}), başlangıç stoğu <b>i = ${i0}</b>, üretim <b>x = 0</b> ve f<sub>4</sub>(${e0}) = ${dec(f4e0)} veriliyor. Toplam maliyet (Ay 3–4) =`,
        aria: 'x=0 satırı toplam maliyet',
        ans: ans0,
        tol: 1e-6,
        show: dec(ans0),
        sol: `e = ${i0} + 0 − ${dt} = ${e0} ⇒ ${dec(M.h)}·${e0} + c(0) + f₄(${e0}) = ${dec(h0)} + 0 + ${dec(f4e0)} = ${dec(ans0)}`,
        ok: `Toplam maliyet = ${dec(ans0)} (x = 0 olduğundan setup ödenmedi).`,
        hint: 'Ay sonu stoğunu (e = i + x − d₃) bul; h·e + c(0) + f₄(e) topla. x = 0 iken c(0) = 0.',
        traps: [
          trap(ans0, ans0 + M.K, 0.01, 'x = 0 iken üretim yapılmadığı için sabit kurulum (setup) maliyeti ödenmez: c(0) = 0.'),
          trap(ans0, M.h * i0 + f4e0, 0.01, 'Holding maliyeti ay başı stoğuna (i) değil, ay sonu stoğuna (i + x − d₃) uygulanır.'),
          trap(ans0, h0, 0.01, 'Yalnızca Ay 3 maliyetini yazdın; sonraki ayın maliyeti f₄(e) de eklenmeli.'),
          trap(ans0, f4e0, 0.01, 'Ay sonunda elde kalan stoğun holding maliyetini (h·e) eklemeyi unuttun.'),
        ].filter(Boolean),
      },
      {
        label: `② Ay 3 (d<sub>3</sub> = ${dt}), başlangıç stoğu <b>i = ${ip}</b>, üretim <b>x = ${pRow.x}</b> ve f<sub>4</sub>(${pRow.j}) = ${dec(pRow.fut)} veriliyor. Toplam maliyet (Ay 3–4) =`,
        aria: 'x>0 satırı toplam maliyet',
        ans: ansP,
        tol: 1e-6,
        show: dec(ansP),
        sol: `e = ${ip} + ${pRow.x} − ${dt} = ${pRow.j} ⇒ ${dec(M.h)}·${pRow.j} + (${dec(M.K)} + ${dec(M.c * pRow.x)}) + ${dec(pRow.fut)} = ${dec(pRow.hold)} + ${dec(pRow.pc)} + ${dec(pRow.fut)} = ${dec(ansP)}`,
        ok: `Toplam maliyet = ${dec(ansP)}.`,
        hint: 'e = i + x − d₃ hesapla; h·e + (K + c·x) + f₄(e) topla.',
        traps: [
          trap(ansP, ansP - M.K, 0.01, 'x > 0 olduğunda birim maliyetin yanında sabit kurulum (setup) maliyeti de eklenir.'),
          trap(ansP, pRow.pc + pRow.fut, 0.01, 'Ay sonunda elde kalan stoğun holding maliyetini (h·e) eklemeyi unuttun.'),
          trap(ansP, M.h * ip + pRow.pc + pRow.fut, 0.01, 'Holding maliyeti ay başı stoğuna (i) değil, ay sonu stoğuna (i + x − d₃) uygulanır.'),
          trap(ansP, pRow.hold + pRow.pc, 0.01, 'Yalnızca Ay 3 maliyetini yazdın; sonraki ayın maliyeti f₄(e) de eklenmeli.'),
        ].filter(Boolean),
      },
    ];
  }

  function candCell(P, t, i, c) {
    const traps = [
      c.x === 0
        ? trap(c.v, c.v + P.K, 0.01, 'x = 0 iken kurulum (setup) maliyeti ödenmez: c(0) = 0.')
        : trap(c.v, c.v - P.K, 0.01, 'x > 0 iken sabit kurulum (setup) maliyetini eklemeyi unuttun.'),
      c.j !== i ? trap(c.v, P.h * i + c.pc + c.fut, 0.01, 'Holding maliyeti ay başı stoğuna (i) değil, ay sonu stoğuna (e) uygulanır.') : null,
      c.j > 0 ? trap(c.v, c.pc + c.fut, 0.01, 'Ay sonu stoğu pozitif; holding maliyetini (h·e) eklemeyi unuttun.') : null,
      c.fut > 0 ? trap(c.v, c.hold + c.pc, 0.01, `Sonraki ayların maliyeti f<sub>${t + 1}</sub>(${c.j}) eklenmeli.`) : null,
    ].filter(Boolean);
    return {
      ans: c.v,
      tol: 1e-6,
      show: dec(c.v),
      aria: `Ay ${t}, i=${i}, x=${c.x} toplam maliyet`,
      traps,
      hint: `Bu satırda h·e + c(x) + f<sub>${t + 1}</sub>(e) toplamını yeniden hesapla.`,
    };
  }

  function month4Table(M) {
    const d4 = M.d[3];
    const rows = M.sol.states[4].map((i) => {
      const q = d4 - i;
      const val = M.sol.f[4][i];
      if (i === 0) {
        return [String(i), String(q), `${dec(M.K)} + ${dec(M.c * q)} = <b>${dec(val)}</b>`];
      }
      const traps = q === 0
        ? [trap(val, M.K, 0.01, 'Üretim 0 iken kurulum (setup) maliyeti ödenmez: c(0) = 0.')]
        : [
          trap(val, M.c * q, 0.01, 'Üretim pozitif olduğu için sabit kurulum (setup) maliyetini eklemeyi unuttun.'),
          trap(val, M.h * i + val, 0.01, 'Son ayda ay sonu stoğu 0 olduğu için holding maliyeti oluşmaz.'),
        ];
      return [
        String(i),
        String(q),
        {
          ans: val,
          tol: 1e-6,
          show: dec(val),
          aria: `f4(${i}) değeri`,
          traps: traps.filter(Boolean),
          hint: 'Son ayda stok bırakılmaz: f₄(i) = c(d₄ − i). x = 0 ise c(0) = 0.',
        },
      ];
    });
    return {
      head: ['Başlangıç i', `x<sub>4</sub>(i) = ${d4} − i`, 'f<sub>4</sub>(i) = c(x)'],
      rows,
      hint: 'c(0) = 0 ve x > 0 için c(x) = K + c·x formülünü kullan.',
    };
  }

  function stageTable(M, t, i) {
    const dt = M.d[t - 1];
    const cands = M.sol.cand[t][i];
    return {
      head: ['Üretim x', `Ay sonu e = ${i} + x − ${dt}`, `f<sub>${t + 1}</sub>(e)`, `Toplam = ${dec(M.h)}e + c(x) + f<sub>${t + 1}</sub>(e)`],
      rows: cands.map((c) => [
        String(c.x),
        String(c.j),
        dec(c.fut),
        candCell(M, t, i, c),
      ]),
      hint: `Her satırda ${dec(M.h)}·e + c(x) + f<sub>${t + 1}</sub>(e) hesapla (x = 0 için c(0) = 0).`,
    };
  }

  function traceTable(M) {
    let inv = M.i0;
    const rows = [];
    for (let k = 0; k < M.T; k++) {
      const t = k + 1;
      const dt = M.d[k];
      const q = M.sol.plan[k];
      const end = inv + q - dt;
      const xCell = {
        ans: q,
        tol: 1e-6,
        show: String(q),
        aria: `Ay ${t} optimal üretimi x${t}`,
        traps: [
          q !== dt ? trap(q, dt, 0.01, 'Talebe eşit üretim burada optimal değil; tablodaki xₜ(i) sütununa bak.') : null,
          q !== M.sol.f[t][inv] ? trap(q, M.sol.f[t][inv], 0.01, 'Bu fₜ(i) maliyeti; buraya üretim miktarı xₜ(i) yazılır.') : null,
        ].filter(Boolean),
        hint: `Ay ${t} sütununda bu ayın başlangıç stoğu satırına bakıp x değerini oku.`,
      };
      const eCell = t === M.T
        ? '0'
        : {
          ans: end,
          tol: 1e-6,
          show: String(end),
          aria: `Ay ${t} sonu stoğu e${t}`,
          traps: [
            trap(end, inv + q, 0.01, 'Ayın talebini (dₜ) çıkarmayı unuttun: eₜ = iₜ + xₜ − dₜ.'),
            q > 0 && end !== q ? trap(end, q, 0.01, 'Ay sonu stoğu üretimle aynı değil: iₜ + xₜ − dₜ hesapla.') : null,
          ].filter(Boolean),
          hint: 'Ay sonu stoğu: eₜ = başlangıç stoğu + üretim − talep.',
        };
      rows.push([
        `Ay ${t}`,
        String(dt),
        t === 1 ? String(M.i0) : `= e<sub>${t - 1}</sub>`,
        xCell,
        eCell,
      ]);
      inv = end;
    }
    return {
      head: ['Ay t', 'Talep d<sub>t</sub>', 'Ay başı i<sub>t</sub>', 'Optimal x<sub>t</sub>(i<sub>t</sub>)', 'Ay sonu e<sub>t</sub>'],
      rows,
      hint: 'Her ay için tablodan xₜ(iₜ) oku, sonra eₜ = iₜ + xₜ − dₜ ile sonraki ayın stoğunu bul.',
    };
  }

  // Adım 8 (Sıra sende: 3 aylık problem) tabloları
  function turnM3Table(T) {
    const d3 = T.d[2];
    return {
      head: ['Başlangıç i', `x<sub>3</sub>(i) = ${d3} − i`, 'f<sub>3</sub>(i) = c(x)'],
      rows: T.sol.states[3].map((i) => {
        const q = d3 - i;
        const val = T.sol.f[3][i];
        return [
          String(i),
          String(q),
          {
            ans: val,
            tol: 1e-6,
            show: dec(val),
            aria: `Ay 3 f3(${i})`,
            traps: (q === 0
              ? [trap(val, T.K, 0.01, 'x = 0 iken kurulum maliyeti ödenmez: c(0) = 0.')]
              : [trap(val, T.c * q, 0.01, 'x > 0 iken sabit kurulum maliyetini eklemeyi unuttun.')]
            ).filter(Boolean),
            hint: `f₃(i) = c(${d3} − i). Üretim 0 ise c(0) = 0, pozitifse K + c·x.`,
          },
        ];
      }),
      hint: 'Son ayda stok bırakılmaz: x₃(i) = d₃ − i ve f₃(i) = c(d₃ − i).',
    };
  }

  function turnM2Table(T) {
    const d2 = T.d[1];
    return {
      head: ['Başlangıç i', 'Uygun x kümesi', 'f<sub>2</sub>(i)', 'Optimal x<sub>2</sub>(i)'],
      rows: T.sol.states[2].map((i) => {
        const fx = feasibleX(T, 2, i);
        const fVal = T.sol.f[2][i];
        const xVal = T.sol.x[2][i];
        const exactX = Math.max(0, d2 - i);
        const exactCand = T.sol.cand[2][i].find((c) => c.x === exactX);
        return [
          String(i),
          `{${fx.list.join(', ')}}`,
          {
            ans: fVal,
            tol: 1e-6,
            show: dec(fVal),
            aria: `Ay 2 f2(${i})`,
            traps: [
              exactCand && exactCand.v !== fVal ? trap(fVal, exactCand.v, 0.01, 'Tam talep kadar üretmek burada en ucuzu değil; tüm uygun x değerlerini karşılaştır.') : null,
            ].filter(Boolean),
            hint: `i = ${i} için her uygun x değerinde ${dec(T.h)}(i + x − ${d2}) + c(x) + f₃(i + x − ${d2}) hesaplayıp en küçüğünü yaz.`,
          },
          {
            ans: xVal,
            tol: 1e-6,
            show: String(xVal),
            aria: `Ay 2 optimal x2(${i})`,
            traps: [
              xVal !== fVal ? trap(xVal, fVal, 0.01, 'Bu f₂(i) maliyeti; bu sütuna minimum maliyeti veren üretim miktarı x₂(i) yazılır.') : null,
            ].filter(Boolean),
            hint: `f₂(${i}) minimumunu sağlayan x değerini yaz.`,
          },
        ];
      }),
      hint: `Her satırda uygun x değerleri için ${dec(T.h)}·e + c(x) + f₃(e) hesapla, en küçük toplamı f₂(i) sütununa ve o üretimi x₂(i) sütununa yaz.`,
    };
  }

  function turnPlanTable(T) {
    const z = T.sol.z;
    const p = T.sol.plan;
    return {
      head: ['f<sub>1</sub>(0) (min maliyet)', 'x<sub>1</sub>', 'x<sub>2</sub>', 'x<sub>3</sub>'],
      rows: [[
        {
          ans: z,
          tol: 1e-6,
          show: dec(z),
          aria: 'Minimum toplam maliyet f1(0)',
          traps: [
            trap(z, T.naive.total, 0.01, 'Her ay tam talep kadar üretmenin maliyeti bu; DP tablosu daha ucuz bir plan buluyor.'),
          ].filter(Boolean),
          hint: `Ay 1 (i = 0) için her uygun x değerinde ${dec(T.h)}(x − ${T.d[0]}) + c(x) + f₂(x − ${T.d[0]}) hesaplayıp minimumu al.`,
        },
        {
          ans: p[0], tol: 1e-6, show: String(p[0]), aria: 'Ay 1 optimal üretim x1',
          traps: [p[0] !== T.d[0] ? trap(p[0], T.d[0], 0.01, 'Ay 1 için talebe eşit üretim burada optimal değil; f₁(0) minimumunu veren x₁ değerine bak.') : null].filter(Boolean),
          hint: 'f₁(0) minimumunu sağlayan x₁(0) değerini yaz.',
        },
        {
          ans: p[1], tol: 1e-6, show: String(p[1]), aria: 'Ay 2 optimal üretim x2',
          traps: [p[1] !== T.d[1] ? trap(p[1], T.d[1], 0.01, 'Ay 1 sonu stoğunu (e₁ = x₁ − d₁) bulup Ay 2 tablosundan x₂(e₁) oku.') : null].filter(Boolean),
          hint: 'Ay 2 başlangıç stoğu e₁ = x₁ − d₁ için tablodan x₂(e₁) oku.',
        },
        {
          ans: p[2], tol: 1e-6, show: String(p[2]), aria: 'Ay 3 optimal üretim x3',
          traps: [p[2] !== T.d[2] ? trap(p[2], T.d[2], 0.01, 'Ay 2 sonu stoğu e₂ = e₁ + x₂ − d₂ için Ay 3 tablosundan x₃(e₂) = d₃ − e₂ oku.') : null].filter(Boolean),
          hint: 'Ay 3 başlangıç stoğu e₂ için x₃(e₂) = d₃ − e₂.',
        },
      ]],
      hint: 'Önce Ay 1 (i = 0) için f₁(0) ve x₁(0) değerlerini bul, sonra e₁ ve e₂ üzerinden ileriye izle.',
    };
  }

  // ------------------------------------------------------------------ Adım 9: Tuzak testi (5 MCQ)
  function genQuiz(r, rs, def) {
    // 1) Holding maliyeti dönem sonu stoğuna uygulanır
    const h1 = def ? 0.5 : r.pick([0.5, 1]);
    const i1 = def ? 3 : r.int(2, 4);
    const x1 = def ? 2 : r.int(1, 3);
    // x = d olursa ay başı ve ay sonu stoğu aynı çıkar, iki şık çakışır
    const d1 = def ? 4 : r.pick(Array.from({ length: i1 + x1 - 2 }, (_, k) => k + 2).filter((v) => v !== x1));
    const e1 = i1 + x1 - d1;
    const holdRight = h1 * e1;
    const holdBeg = h1 * i1;
    const holdSup = h1 * (i1 + x1);
    const holdZero = 0;
    const q1 = mcq(rs,
      `Ay başında <b>i = ${i1}</b> birim stok var; bu ay <b>x = ${x1}</b> birim üretildi, talep <b>d<sub>t</sub> = ${d1}</b>. Birim holding maliyeti <b>h = ${dec(h1)}</b> ise bu ayın holding maliyeti kaçtır?`,
      [dec(holdRight), dec(holdBeg), dec(holdSup), dec(holdZero)],
      0,
      `Holding maliyeti daima <b>ay sonu stoğuna</b> uygulanır: e = i + x − d<sub>t</sub> = ${i1} + ${x1} − ${d1} = ${e1} ⇒ ${dec(h1)} · ${e1} = <b>${dec(holdRight)}</b>.`,
      {
        1: `Holding maliyetini ay başı stoğuna (i = ${i1}) uyguladın; doğrusu ay sonu stoğu e = i + x − d<sub>t</sub>.`,
        2: `Dönem talebini (d<sub>t</sub> = ${d1}) düşmeyi unuttun; ay sonu stoğu i + x − d<sub>t</sub> olur.`,
        3: `Ay sonunda e = ${e1} birim stok elde kalıyor; bu stok için holding maliyeti ödenir.`,
      },
      { optw: 120 });

    // 2) Setup maliyeti yalnız x > 0 iken: c(0) = 0
    const K2 = def ? 3 : r.int(3, 6);
    const c2 = def ? 1 : r.int(1, 2);
    const h2 = def ? 0.5 : r.pick([0.5, 1]);
    const i2 = def ? 4 : r.int(3, 4);
    const d2 = def ? 2 : r.int(1, i2 - 1);
    const e2 = i2 - d2;
    const fNext2 = def ? 5 : r.int(4, 9);
    const ans2 = h2 * e2 + fNext2;
    const q2 = mcq(rs,
      `Setup K = ${K2}, birim maliyet c = ${c2}, holding h = ${dec(h2)}. Ay başı stok i = ${i2}, talep d<sub>t</sub> = ${d2}, sonraki ay maliyeti f<sub>t+1</sub>(${e2}) = ${fNext2}. Bu ay hiç üretim yapılmazsa (<b>x = 0</b>) kalan toplam maliyet kaçtır?`,
      [dec(ans2), dec(ans2 + K2), dec(fNext2), dec(h2 * e2)],
      0,
      `x = 0 olduğunda üretim yoktur, dolayısıyla <b>c(0) = 0</b> (kurulum maliyeti ödenmez). Ay sonu stok e = ${i2} − ${d2} = ${e2} ⇒ ${dec(h2)}·${e2} + 0 + ${fNext2} = <b>${dec(ans2)}</b>.`,
      {
        1: `c(0) = 0 tuzağı: x = 0 iken sabit kurulum (setup) maliyeti K = ${K2} eklenmez.`,
        2: `Ay sonunda kalan e = ${e2} birimin holding maliyetini (${dec(h2 * e2)}) eklemeyi unuttun.`,
        3: `Yalnız bu ayın holding maliyetini aldın; kalan ayların maliyeti f<sub>t+1</sub>(${e2}) = ${fNext2} da eklenmeli.`,
      },
      { optw: 120 });

    // 3) Uygun üretim sınırları (hem kapasite hem depo)
    const cap3 = def ? 5 : r.pick([4, 5]);
    const store3 = def ? 4 : r.pick([3, 4]);
    const d3 = def ? 2 : r.int(1, 2);
    const i3 = store3 - 1;
    const hi3 = Math.min(cap3, store3 + d3 - i3);
    const lo3 = Math.max(0, d3 - i3);
    const goodSet3 = `{${Array.from({ length: hi3 - lo3 + 1 }, (_, k) => lo3 + k).join(', ')}}`;
    const badCapAll = `{${Array.from({ length: cap3 + 1 }, (_, k) => k).join(', ')}}`;
    const badNoZero = `{${Array.from({ length: hi3 }, (_, k) => k + 1).join(', ')}}`;
    const badStoreOnly = `{${Array.from({ length: store3 }, (_, k) => k).join(', ')}}`;
    const opts3 = [goodSet3];
    const why3 = {};
    const add3 = (s, w) => { if (!opts3.includes(s)) { why3[opts3.length] = w; opts3.push(s); } };
    add3(badCapAll, `Depo üst sınırını unuttun: x = ${cap3} için ay sonu stok ${i3 + cap3 - d3} > ${store3} olur.`);
    add3(badNoZero, `x = 0 da uygundur: başlangıç stoğu i = ${i3} zaten talebi (d<sub>t</sub> = ${d3}) karşılıyor.`);
    add3(badStoreOnly, `Üst sınırı fazla kıstın: x = ${hi3} için ay sonu stok ${i3 + hi3 - d3} ≤ ${store3} hâlâ geçerlidir.`);
    if (opts3.length < 4) add3(`{${d3}, ${d3 + 1}, ${d3 + 2}}`, `i = ${i3} başlangıç stoğunu hesaba katmadın; talep zaten stoktan karşılanabilir.`);

    const q3 = mcq(rs,
      `Üretim kapasitesi en çok <b>${cap3}</b>, depo en çok <b>${store3}</b>. Talep d<sub>t</sub> = ${d3} ve ay başı stok <b>i = ${i3}</b> iken uygun üretim kümesi hangisidir?`,
      opts3,
      0,
      `0 ≤ ${i3} + x − ${d3} ≤ ${store3} ⇒ 0 ≤ x ≤ ${store3 + d3 - i3}. Kapasite x ≤ ${cap3} ile birlikte <b>${goodSet3}</b> bulunur.`,
      why3,
      { optw: 150 });

    // 4) Ay 1'de neden yalnız f_1(i_0) hesaplanır?
    const q4 = mcq(rs,
      'Geriye doğru çözerken Ay 4, Ay 3 ve Ay 2\'de tüm stok state\'leri (i = 0, 1, …, depo) hesaplandığı hâlde <b>Ay 1\'de neden yalnız f<sub>1</sub>(0)</b> hesaplanır?',
      [
        'Problemin başlangıç stoğu i<sub>0</sub> = 0 olarak verildiği için Ay 1\'e başka bir stokla başlamıyoruz',
        'Ay 1\'de depo kapasitesi 0 kabul edildiği için başka state tanımlı değildir',
        'Ay 1\'de kurulum maliyeti ödenmediği için diğer state\'ler eşittir',
        'Ay 1\'de talep daima 0 olduğundan tek satır yeterlidir',
      ],
      0,
      'Ay 2–4\'te hangi stokla giriş yapacağımızı baştan bilmediğimiz için tüm mümkün state\'leri çözeriz; Ay 1\'de ise başlangıç stoğu i<sub>0</sub> = 0 bellidir.',
      {
        1: 'Depo kapasitesi her ay aynıdır; yalnızca başlangıçtaki eldeki stok 0 verilir.',
        2: 'Ay 1\'de de x<sub>1</sub> > 0 ise kurulum maliyeti ödenir.',
        3: 'Ay 1\'in pozitif bir talebi vardır (Örnek 6.4\'te d<sub>1</sub> = 1).',
      });

    // 5) İleri izleme state geçişi
    let i5 = 0, x5 = 5, d5 = 3;
    if (!def) do { i5 = r.int(0, 1); x5 = r.int(4, 5); d5 = r.int(2, 3); } while (i5 + x5 - d5 === d5);
    const next5 = i5 + x5 - d5;
    const q5 = mcq(rs,
      `İleri izleme yaparken Ay 2 başında stok <b>i<sub>2</sub> = ${i5}</b>, tablodan okunan optimal üretim <b>x<sub>2</sub>(${i5}) = ${x5}</b> ve Ay 2 talebi <b>d<sub>2</sub> = ${d5}</b>. Ay 3 tablosunda hangi başlangıç stoğu satırına bakmalısın?`,
      [`i<sub>3</sub> = ${next5}`, `i<sub>3</sub> = ${i5}`, `i<sub>3</sub> = ${i5 + x5}`, `i<sub>3</sub> = ${d5}`],
      0,
      `Sonraki ayın başlangıç stoğu, bu ayın sonu stoğudur: i<sub>3</sub> = i<sub>2</sub> + x<sub>2</sub> − d<sub>2</sub> = ${i5} + ${x5} − ${d5} = <b>${next5}</b>.`,
      {
        1: `Bu, Ay 2 başındaki stok. Üretim eklenip talep düşülünce state değişir.`,
        2: `Dönem talebini (d<sub>2</sub> = ${d5}) çıkarmayı unuttun: i<sub>3</sub> = i<sub>2</sub> + x<sub>2</sub> − d<sub>2</sub>.`,
        3: `Bu Ay 2 talebi; sonraki ayın state'i elde kalan stoktur (i<sub>2</sub> + x<sub>2</sub> − d<sub>2</sub>).`,
      },
      { optw: 120 });

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ scenario(seed)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? wrapProblem(drill().INV_NOTES, true, false) : genMain(r);
    const turn = def ? turnSeed0() : genTurn(r);
    return {
      seed,
      def,
      main,
      turn,
      s2Mcq: step2Mcqs(main, rs),
      s3Chal: step3Challenge(main, rs),
      m3Mcq: optChoiceMcq(main, 3, main.targets.m3i, rs),
      m2Mcq: optChoiceMcq(main, 2, 0, rs),
      m1Mcq: optChoiceMcq(main, 1, 0, rs),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Elle dene', sc: true, nt: true },
    { t: 'Stage ve state', sc: true, nt: true },
    { t: 'Uygun üretim', sc: true, nt: true },
    { t: 'Maliyet formülü', sc: true, nt: true },
    { t: 'Ay 4 ve Ay 3', sc: true, nt: true },
    { t: 'Ay 2 ve Ay 1', sc: true, nt: true },
    { t: 'İleri izleme', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .di-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin: 10px 0; }
    .di-sl { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; }
    .di-sl label { display: block; font-size: 13px; font-weight: 600; }
    .di-sl .di-sub { font-size: 12px; color: var(--muted); font-family: var(--mono); }
    .di-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .di-chip { font: 600 13px var(--mono); padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }
    .di-chip:hover { border-color: var(--acc); }
    .di-chip.on { background: var(--acc-soft); border-color: var(--acc); color: var(--acc); }
    .di-chip.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .di-chip.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .di-ref { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .di-ref span { font: 600 12.5px var(--mono); padding: 3px 9px; border-radius: 999px; background: var(--acc-soft); color: var(--ink); border: 1px solid var(--line); }
    .di-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; font-size: 19px; white-space: normal; line-height: 1.6; }
    .di-partbox { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin-top: 8px; font-size: 14px; }
    .di-tbl-opt { background: var(--good-soft); font-weight: 700; color: var(--good); }
    .di-tbl-path { background: var(--acc-soft); font-weight: 700; }
    .di-warn { border-left: 4px solid var(--warn); background: var(--warn-soft); padding: 8px 12px; border-radius: 0 8px 8px 0; margin: 10px 0; font-size: 13.5px; }
  `;

  function paramBanner(P) {
    return `<div class="w-quote">Talepler: ${P.d.map((v, k) => `<b>d<sub>${k + 1}</sub> = ${v}</b>`).join(', ')} · Setup <b>K = ${dec(P.K)}</b>, birim <b>c = ${dec(P.c)}</b>, holding <b>h = ${dec(P.h)}</b> · Kapasite <b>x ≤ ${P.cap}</b>, depo <b>e ≤ ${P.store}</b>, başlangıç <b>i<sub>0</sub> = ${P.i0}</b>.</div>`;
  }

  function stageSummaryHtml(M, t) {
    const st = M.sol.states[t];
    return `<div class="w-tblwrap"><table class="w-tbl">
      <thead><tr><th>Başlangıç i</th>${st.map((i) => `<th>i = ${i}</th>`).join('')}</tr></thead>
      <tbody>
        <tr><td><b>f<sub>${t}</sub>(i)</b></td>${st.map((i) => `<td class="num"><b>${dec(M.sol.f[t][i])}</b></td>`).join('')}</tr>
        <tr><td><b>x<sub>${t}</sub>(i)</b></td>${st.map((i) => `<td class="num">${M.sol.x[t][i]}</td>`).join('')}</tr>
      </tbody>
    </table></div>`;
  }

  function fullStageDetailsHtml(M, t) {
    const dt = M.d[t - 1];
    const rows = [];
    M.sol.states[t].forEach((i) => {
      M.sol.cand[t][i].forEach((c, idx) => {
        const best = c.x === M.sol.x[t][i];
        rows.push(`<tr>
          <td class="num">${i}</td>
          <td class="num">${c.x}</td>
          <td class="num">${c.j}</td>
          <td class="num">${dec(c.hold)} + ${dec(c.pc)} = ${dec(c.hold + c.pc)}</td>
          <td class="num">${dec(c.fut)}</td>
          <td class="num ${best ? 'hl' : ''}">${dec(c.v)}${best ? ' *' : ''}</td>
          ${idx === 0 ? `<td class="num" rowspan="${M.sol.cand[t][i].length}"><b>f<sub>${t}</sub>(${i}) = ${dec(M.sol.f[t][i])}</b><br>x<sub>${t}</sub>(${i}) = ${M.sol.x[t][i]}</td>` : ''}
        </tr>`);
      });
    });
    return `<details><summary>Ay ${t} tam tablosu (tüm state'ler)</summary>
      <div class="w-tblwrap" style="margin-top:8px"><table class="w-tbl">
        <thead><tr><th>i</th><th>x</th><th>e</th><th>${dec(M.h)}e + c(x)</th><th>f<sub>${t + 1}</sub>(e)</th><th>Toplam</th><th>Sonuç</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table></div>
    </details>`;
  }

  /* ---------------- 1 · Elle dene (sezgi, oyun) */
  function s1(el, sc) {
    const M = sc.main;
    let plan = M.d.slice();

    el.innerHTML = `${kick('Sezgi · Üretim ve stok dengesi')}<h2>4 aylık planı kur, maliyeti ${dec(M.sol.z)} düzeyine indir</h2>
    <p>Her ay üretim yaparsan her seferinde sabit kurulum (setup) maliyeti <b>K = ${dec(M.K)}</b> ödersin. Bir ayda fazla üretip ertesi ay hiç üretmezsen kurulumdan kurtulursun ama ay sonunda elde kalan her birim için <b>h = ${dec(M.h)}</b> holding maliyeti ödersin.</p>
    ${paramBanner(M)}
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c1" viewBox="0 0 680 236" role="img" aria-label="4 aylık üretim, talep ve ay sonu stok çubuk grafiği"></svg></div>
      <div class="di-sliders">
        ${M.d.map((d, k) => `<div class="di-sl">
          <label for="s1x${k}">Ay ${k + 1} üretimi <b>x<sub>${k + 1}</sub> = <span id="v1x${k}">${d}</span></b></label>
          <input type="range" id="s1x${k}" min="0" max="${M.cap}" step="1" value="${d}" aria-label="Ay ${k + 1} üretim miktarı">
          <div class="di-sub" id="m1sub${k}">talep d${subs(k + 1)} = ${d}</div>
        </div>`).join('')}
      </div>
      <div class="w-row">
        <button class="btn ghost sm" id="b1eq" type="button">Talebe eşit (d<sub>t</sub>)</button>
        <button class="btn ghost sm" id="b1opt" type="button">Optimal planı göster</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-fb" id="fb1"></div>
    </div>
    <div class="w-callout"><b>Denge:</b> Talebe eşit üretmek (<b>${M.d.join(', ')}</b>) hiç stok tutmaz ama ${M.T} kurulum yüzünden <b>${dec(M.naive.total)}</b> tutar. Daha ucuz planı bulmak için deneme-yanılma yerine <b>Dynamic Programming</b> kullanacağız.</div>`;

    const svgEl = $(el, '#c1');

    function draw() {
      const ev = evalPlan(M, plan);
      const H = 236;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const L = 30, Rt = 14, T = 28, B = 48;
      const plotW = W - L - Rt;
      const plotH = H - T - B;
      const maxVal = Math.max(M.cap, M.store) + 1;
      const colW = plotW / M.T;
      const Y = (v) => T + plotH - (clamp(v, 0, maxVal) / maxVal) * plotH;

      let g = hatchDef('di-h1');
      // Yatay ızgara ve depo sınırı çizgisi
      for (let v = 0; v <= maxVal; v++) {
        const y = Y(v);
        g += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - Rt}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        if (v <= Math.max(M.cap, M.store)) {
          g += `<text x="${L - 7}" y="${(y + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${v}</text>`;
        }
      }
      // Depo sınırı kesikli çizgi
      const yStore = Y(M.store);
      g += `<line x1="${L}" y1="${yStore.toFixed(1)}" x2="${W - Rt}" y2="${yStore.toFixed(1)}" stroke="var(--warn)" stroke-width="1.6" stroke-dasharray="5 4"/>`;
      g += `<text x="${W - Rt}" y="15" text-anchor="end" style="fill:var(--warn);font-weight:700;font-size:11.5px">╌ depo ≤ ${M.store}</text>`;

      // Her ay için 2 çubuk: üretim x ve ay sonu stoğu e
      const gap = narrow ? 4 : 8;
      const barW = narrow ? Math.min(24, (colW - 14 - gap) / 2) : Math.min(44, (colW - 36 - gap) / 2);

      ev.months.forEach((m, idx) => {
        const cx = L + colW * (idx + 0.5);
        const xProd = cx - barW - gap / 2;
        const xEnd = cx + gap / 2;

        // Üretim çubuğu
        const yP = Y(m.x);
        const hP = Y(0) - yP;
        if (hP > 0) {
          g += `<rect x="${xProd.toFixed(1)}" y="${yP.toFixed(1)}" width="${barW.toFixed(1)}" height="${hP.toFixed(1)}" rx="4" fill="var(--c-conf)" opacity="0.82"/>`;
        } else {
          g += `<line x1="${xProd.toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${(xProd + barW).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--good)" stroke-width="3"/>`;
        }
        g += `<text x="${(xProd + barW / 2).toFixed(1)}" y="${Math.max(T + 11, yP - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:11.5px">x=${m.x}</text>`;

        // Ay sonu stok çubuğu
        if (m.shortage) {
          const boxH = 26;
          g += `<rect x="${xEnd.toFixed(1)}" y="${(Y(0) - boxH).toFixed(1)}" width="${barW.toFixed(1)}" height="${boxH}" rx="4" fill="url(#di-h1)" stroke="var(--bad)" stroke-width="1.5"/>`;
          g += `<text x="${(xEnd + barW / 2).toFixed(1)}" y="${(Y(0) - boxH - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--bad);font-family:var(--mono);font-weight:700;font-size:11.5px">e=${dec(m.end)}</text>`;
        } else if (m.overflow) {
          const yE = Y(Math.min(m.end, maxVal));
          g += `<rect x="${xEnd.toFixed(1)}" y="${yE.toFixed(1)}" width="${barW.toFixed(1)}" height="${(Y(0) - yE).toFixed(1)}" rx="4" fill="url(#di-h1)" stroke="var(--bad)" stroke-width="1.6"/>`;
          g += `<text x="${(xEnd + barW / 2).toFixed(1)}" y="${Math.max(T + 11, yE - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--bad);font-family:var(--mono);font-weight:700;font-size:11.5px">e=${m.end}!</text>`;
        } else {
          const yE = Y(m.end);
          const hE = Y(0) - yE;
          if (hE > 0) {
            g += `<rect x="${xEnd.toFixed(1)}" y="${yE.toFixed(1)}" width="${barW.toFixed(1)}" height="${hE.toFixed(1)}" rx="4" fill="var(--c-var)" opacity="0.82"/>`;
          }
          g += `<text x="${(xEnd + barW / 2).toFixed(1)}" y="${Math.max(T + 11, yE - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:11.5px">e=${m.end}</text>`;
        }

        // Alt etiketler
        g += `<text x="${cx.toFixed(1)}" y="${(H - B + 17).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:12px">Ay ${m.t} (d=${m.d})</text>`;
        const statusTxt = m.shortage ? 'kıtlık!' : m.overflow ? 'depo taştı!' : m.x === 0 ? 'setup yok' : `setup +${dec(M.K)}`;
        const statusCol = m.bad ? 'var(--bad)' : m.x === 0 ? 'var(--good)' : 'var(--muted)';
        g += `<text x="${cx.toFixed(1)}" y="${(H - B + 34).toFixed(1)}" text-anchor="middle" style="fill:${statusCol};font-size:11px;font-weight:${m.bad || m.x === 0 ? 700 : 500}">${statusTxt}</text>`;
      });

      // Eksen tabanı ve kısa açıklama
      g += `<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W - Rt}" y2="${Y(0).toFixed(1)}" stroke="var(--ink)" stroke-width="1.4"/>`;
      g += `<text x="${L}" y="15" style="fill:var(--c-conf);font-weight:700;font-size:11.5px">■ Üretim (x)</text>`;
      g += `<text x="${L + (narrow ? 96 : 112)}" y="15" style="fill:var(--c-var);font-weight:700;font-size:11.5px">■ Ay sonu stok (e)</text>`;
      svgEl.innerHTML = g;

      // Slider alt satırları
      ev.months.forEach((m, k) => {
        $(el, `#v1x${k}`).textContent = String(m.x);
        $(el, `#s1x${k}`).value = String(m.x);
        $(el, `#m1sub${k}`).textContent = `i=${dec(m.beg)}, d=${m.d} → e=${dec(m.end)}`;
      });

      const isOpt = ev.feasible && Math.abs(ev.total - M.sol.z) < 1e-9;
      $(el, '#k1').innerHTML = `
        <div><div class="k">Kurulum (setup)</div><div class="v">${dec(ev.setupTotal)}</div></div>
        <div><div class="k">Değişken (c·x)</div><div class="v">${dec(ev.varTotal)}</div></div>
        <div><div class="k">Holding (h·e)</div><div class="v">${dec(ev.holdTotal)}</div></div>
        <div><div class="k">Toplam maliyet</div><div class="v ${!ev.feasible ? 'bad' : isOpt ? 'hi' : 'ac'}">${ev.feasible ? dec(ev.total) : 'Uygunsuz'}</div></div>`;

      const fb = $(el, '#fb1');
      if (!ev.feasible) {
        const b = ev.months.find((m) => m.bad);
        fb.className = 'w-fb bad';
        fb.innerHTML = b.shortage
          ? `✗ Ay ${b.t} talebi karşılanamadı: başlangıç stoğu (${dec(b.beg)}) + üretim (${b.x}) &lt; talep (${b.d}).`
          : `✗ Ay ${b.t} sonunda depo taştı: e<sub>${b.t}</sub> = ${b.end} &gt; ${M.store}.`;
      } else if (isOpt) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>Optimal maliyete ulaştın: ${dec(M.sol.z)}</b> (plan: ${plan.join(', ')}). Üretim yapılmayan ayda kurulum ödenmediği için toplam maliyet düştü.`;
      } else {
        fb.className = 'w-fb';
        const extra = ev.endLeftover ? ` Son ayda elinde ${ev.months[M.T - 1].end} birim gereksiz stok kaldı.` : '';
        fb.innerHTML = `Geçerli plan, toplam maliyet <b>${dec(ev.total)}</b>. Hedef minimum maliyet <b>${dec(M.sol.z)}</b>: bir ayda fazla üretip ertesi ay x = 0 bırakmayı dene.${extra}`;
      }
    }

    M.d.forEach((_, k) => {
      $(el, `#s1x${k}`).addEventListener('input', (e) => {
        plan[k] = +e.target.value;
        draw();
      });
    });
    $(el, '#b1eq').onclick = () => { plan = M.d.slice(); draw(); };
    $(el, '#b1opt').onclick = () => { plan = M.sol.plan.slice(); draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Stage ve state */
  function s2(el, sc) {
    const M = sc.main;
    const tp = M.twoPaths;
    let activePath = 'A';

    el.innerHTML = `${kick('Model kurulumu · Stage ve state')}<h2>Neden stage = ay, state = başlangıç stoğu?</h2>
    <p>DP'de <b>stage</b> öyle seçilir ki <i>yalnız 1 stage kaldığında problem kolay</i> çözülsün. Son ayın (Ay ${M.T}) başında elinde <b>i</b> birim stok varsa tek mantıklı karar tam <b>d<sub>${M.T}</sub> − i</b> birim üretip ayı 0 stokla bitirmektir. Bu yüzden <b>stage = ay t</b> seçilir.</p>
    <p>Stok her ayın sonunda gözlenip ay başında üretim kararı verildiği için bu bir <b>periodic review</b> modelidir (stokun her an izlendiği <i>continuous review</i> modelinin tersi).</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <b>İki farklı geçmiş, aynı state (i = ${tp.iTarget})</b>
        <div class="w-seg" role="group" aria-label="Geçmiş yol seçimi">
          <button type="button" id="p2A" class="on">Yol A: (${tp.pathA.x1}, ${tp.pathA.x2})</button>
          <button type="button" id="p2B">Yol B: (${tp.pathB.x1}, ${tp.pathB.x2})</button>
        </div>
      </div>
      <p class="w-note">Aşağıda iki farklı Ay 1–2 üretim geçmişinin ikisi de Ay 3 başına aynı stokla (<b>i = ${tp.iTarget}</b>) ulaşır. Geçmiş değişse de Ay 3–4 için optimal karar değişmez.</p>
      <div class="w-svgwrap"><svg class="w-chart" id="c2" viewBox="0 0 680 180" role="img" aria-label="İki farklı geçmişin aynı Ay 3 state düğümünde birleşmesi"></svg></div>
      <div id="info2" class="w-note" style="margin-top:6px"></div>
    </div>
    <div id="m2a"></div>
    <div id="m2b"></div>`;

    const svgEl = $(el, '#c2');

    function draw() {
      const H = 180;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const x1 = narrow ? 38 : 66;
      const x2 = narrow ? 128 : 230;
      const x3 = narrow ? 222 : 415;
      const x4 = narrow ? 306 : 600;
      const yA = 46, yB = 132, yMid = 89;

      const isA = activePath === 'A';
      const colA = isA ? 'var(--acc)' : 'var(--line)';
      const colB = !isA ? 'var(--acc)' : 'var(--line)';
      const wA = isA ? 3 : 1.6;
      const wB = !isA ? 3 : 1.6;

      let g = '';
      // Geçmiş okları (Ay 1 -> Ay 2 -> Ay 3)
      g += `<line x1="${x1}" y1="${yMid}" x2="${x2}" y2="${yA}" stroke="${colA}" stroke-width="${wA}"/>`;
      g += `<line x1="${x2}" y1="${yA}" x2="${x3}" y2="${yMid}" stroke="${colA}" stroke-width="${wA}"/>`;
      g += `<line x1="${x1}" y1="${yMid}" x2="${x2}" y2="${yB}" stroke="${colB}" stroke-width="${wB}"/>`;
      g += `<line x1="${x2}" y1="${yB}" x2="${x3}" y2="${yMid}" stroke="${colB}" stroke-width="${wB}"/>`;
      // Gelecek oku (Ay 3 -> Ay 4) — her iki geçmişte aynı!
      g += `<line x1="${x3}" y1="${yMid}" x2="${x4}" y2="${yMid}" stroke="var(--good)" stroke-width="3.2"/>`;

      // Düğümler
      const node = (cx, cy, r, lbl, sub, fill, stroke) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`
        + `<text x="${cx}" y="${cy + 4}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:11.5px">${lbl}</text>`
        + (sub ? `<text x="${cx}" y="${cy + r + 15}" text-anchor="middle" style="fill:var(--muted);font-size:11px">${sub}</text>` : '');

      g += node(x1, yMid, 18, `i=0`, 'Ay 1', 'var(--card)', 'var(--ink)');
      g += node(x2, yA, 17, `e=${tp.pathA.e1}`, '', isA ? 'var(--acc-soft)' : 'var(--card)', colA);
      g += node(x2, yB, 17, `e=${tp.pathB.e1}`, '', !isA ? 'var(--acc-soft)' : 'var(--card)', colB);
      g += node(x3, yMid, 21, `i=${tp.iTarget}`, 'Ay 3 başı', 'var(--good-soft)', 'var(--good)');
      g += node(x4, yMid, 18, `e=0`, 'Ay 4 sonu', 'var(--good-soft)', 'var(--good)');

      // Etiketler (çakışmasız)
      g += `<text x="${x2}" y="${yA - 24}" text-anchor="middle" style="fill:${isA ? 'var(--acc)' : 'var(--muted)'};font-family:var(--mono);font-weight:700;font-size:11.5px">A: x₁=${tp.pathA.x1}, x₂=${tp.pathA.x2}</text>`;
      g += `<text x="${x2}" y="${yB + 32}" text-anchor="middle" style="fill:${!isA ? 'var(--acc)' : 'var(--muted)'};font-family:var(--mono);font-weight:700;font-size:11.5px">B: x₁=${tp.pathB.x1}, x₂=${tp.pathB.x2}</text>`;
      g += `<text x="${((x3 + x4) / 2).toFixed(1)}" y="${yMid - 14}" text-anchor="middle" class="w-halo" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">x₃=${tp.nextX}</text>`;
      g += `<text x="${((x3 + x4) / 2).toFixed(1)}" y="${yMid + 22}" text-anchor="middle" class="w-halo" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">f₃(${tp.iTarget})=${dec(tp.remCost)}</text>`;

      svgEl.innerHTML = g;
      const cur = isA ? tp.pathA : tp.pathB;
      $(el, '#info2').innerHTML = `Seçili geçmiş <b>Yol ${activePath}</b> (x<sub>1</sub> = ${cur.x1}, x<sub>2</sub> = ${cur.x2}; ilk 2 ay maliyeti ${dec(cur.pastCost)}) ⇒ Ay 3 başına <b>i = ${tp.iTarget}</b> ile gelir. Buradan sonrası her iki geçmişte de aynı: <b>x<sub>3</sub>(${tp.iTarget}) = ${tp.nextX}</b> ve kalan minimum maliyet <b>f<sub>3</sub>(${tp.iTarget}) = ${dec(tp.remCost)}</b>.`;
    }

    $(el, '#p2A').onclick = () => { activePath = 'A'; $(el, '#p2A').classList.add('on'); $(el, '#p2B').classList.remove('on'); draw(); };
    $(el, '#p2B').onclick = () => { activePath = 'B'; $(el, '#p2B').classList.add('on'); $(el, '#p2A').classList.remove('on'); draw(); };

    mountMcq($(el, '#m2a'), sc.s2Mcq[0]);
    mountMcq($(el, '#m2b'), sc.s2Mcq[1]);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Uygun üretim aralığı */
  function s3(el, sc) {
    const M = sc.main;
    const ch = sc.s3Chal;
    let curT = 3;
    let curI = 0;
    const chosen = new Set();

    el.innerHTML = `${kick('Kısıtlar · Uygun karar kümesi')}<h2>Hangi üretim miktarları izinli?</h2>
    <p>Ay t başında stok <b>i</b> iken <b>x</b> birim üretilirse ay sonu stoğu <b>e = i + x − d<sub>t</sub></b> olur. Bir x kararının geçerli olması için üç sınır birden sağlanmalıdır: <b>0 ≤ x ≤ ${M.cap}</b> (kapasite), <b>e ≥ 0</b> (talep zamanında karşılanır) ve <b>e ≤ ${M.store}</b> (depo sınırı; son ayda e = 0).</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <div class="w-seg" id="seg3" role="group" aria-label="Ay seçimi">
          ${M.d.map((d, k) => `<button type="button" data-t="${k + 1}" class="${k + 1 === curT ? 'on' : ''}">Ay ${k + 1} (d=${d})</button>`).join('')}
        </div>
        <span class="w-note" id="alg3"></span>
      </div>
      <label style="display:block;margin-top:10px;font-size:13.5px">Ay başı stok <b>i = <span id="vi3">0</span></b>
        <input type="range" id="ri3" min="0" max="${M.store}" step="1" value="0" aria-label="ay başı stok i">
      </label>
      <div class="w-svgwrap"><svg class="w-chart" id="c3" viewBox="0 0 680 144" role="img" aria-label="Her x üretim miktarının uygunluk ve ay sonu stok durumu"></svg></div>
    </div>

    <div class="w-box">
      <b>Sen işaretle (depo üst sınırı):</b> Ay ${ch.t} (d<sub>${ch.t}</sub> = ${M.d[ch.t - 1]}), başlangıç stoğu <b>i = ${ch.iOver}</b> iken uygun olan <b>tüm x</b> değerlerini seç (x ≤ ${M.cap}, 0 ≤ e ≤ ${M.store}):
      <div class="di-chips" id="ch3">
        ${Array.from({ length: M.cap + 1 }, (_, q) => `<button type="button" class="di-chip" data-q="${q}">x = ${q}</button>`).join('')}
      </div>
      <div class="w-row">
        <button class="btn primary sm" id="b3chk" type="button">Kontrol</button>
        <button class="btn ghost sm" id="b3show" type="button">Göster</button>
      </div>
      <div class="w-fb" id="fb3"></div>
    </div>
    <div id="m3"></div>`;

    const svgEl = $(el, '#c3');

    function draw() {
      const fx = feasibleX(M, curT, curI);
      $(el, '#vi3').textContent = String(curI);
      $(el, '#alg3').innerHTML = `Uygun küme: <b>{${fx.list.join(', ')}}</b>`;

      const H = 144;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const pad = 10;
      const n = fx.items.length;
      const gap = narrow ? 5 : 10;
      const cw = (W - 2 * pad - gap * (n - 1)) / n;
      const cy = 22, chBox = 98;

      let g = hatchDef('di-h3');
      fx.items.forEach((it, idx) => {
        const x0 = pad + idx * (cw + gap);
        const mid = x0 + cw / 2;
        if (it.ok) {
          g += `<rect x="${x0.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${chBox}" rx="8" fill="var(--good-soft)" stroke="var(--good)" stroke-width="2"/>`;
        } else {
          g += `<rect x="${x0.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${chBox}" rx="8" fill="url(#di-h3)" stroke="var(--bad)" stroke-width="1.5"/>`;
        }
        g += `<text x="${mid.toFixed(1)}" y="${cy + 24}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:13px">x=${it.x}</text>`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 52}" text-anchor="middle" style="fill:${it.ok ? 'var(--ink)' : 'var(--bad)'};font-family:var(--mono);font-size:12px">e=${dec(it.e)}</text>`;
        const tag = it.ok ? 'uygun' : it.reason === 'short' ? 'kıtlık' : it.reason === 'endzero' ? 'artar' : `>${M.store}`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 80}" text-anchor="middle" style="fill:${it.ok ? 'var(--good)' : 'var(--bad)'};font-weight:700;font-size:11.5px">${tag}</text>`;
      });
      g += `<text x="${pad}" y="14" style="fill:var(--muted);font-size:11.5px">Ay ${curT} (d=${fx.dt}), başlangıç i = ${curI} → e = ${curI} + x − ${fx.dt}</text>`;
      svgEl.innerHTML = g;
    }

    $(el, '#seg3').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      curT = +b.dataset.t;
      $(el, '#seg3').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    $(el, '#ri3').addEventListener('input', (e) => { curI = +e.target.value; draw(); });

    const chipBtns = [...$(el, '#ch3').querySelectorAll('.di-chip')];
    const fb3 = $(el, '#fb3');
    chipBtns.forEach((b) => (b.onclick = () => {
      const q = +b.dataset.q;
      b.classList.remove('right', 'wrong');
      if (chosen.has(q)) { chosen.delete(q); b.classList.remove('on'); }
      else { chosen.add(q); b.classList.add('on'); }
    }));

    const goodSet = new Set(ch.fxOver.list);
    $(el, '#b3chk').onclick = () => {
      let hasOver = false, hasShort = false, missing = false;
      chipBtns.forEach((b) => {
        const q = +b.dataset.q;
        const sel = chosen.has(q), ok = goodSet.has(q);
        b.classList.remove('right', 'wrong');
        if (sel && ok) b.classList.add('right');
        else if (sel && !ok) {
          b.classList.add('wrong');
          const e = ch.iOver + q - M.d[ch.t - 1];
          if (e > M.store) hasOver = true;
          else hasShort = true;
        } else if (!sel && ok) missing = true;
      });
      if (!hasOver && !hasShort && !missing) {
        fb3.className = 'w-fb ok';
        fb3.innerHTML = `✓ Doğru! Uygun küme <b>{${ch.fxOver.list.join(', ')}}</b>: daha büyük üretimlerde ay sonu stoğu depo sınırı ${M.store} değerini aşar.`;
      } else {
        fb3.className = 'w-fb bad';
        if (hasOver) fb3.innerHTML = `✗ Kırmızı işaretli üretimde ay sonu stoğu (i + x − d<sub>${ch.t}</sub>) depo sınırını (${M.store}) aşıyor.`;
        else if (hasShort) fb3.innerHTML = `✗ Kırmızı işaretli üretimde talep karşılanmıyor (i + x − d<sub>${ch.t}</sub> &lt; 0).`;
        else fb3.innerHTML = `✗ Eksik bıraktığın uygun üretim var; x = 0 dahil her değer için 0 ≤ ${ch.iOver} + x − ${M.d[ch.t - 1]} ≤ ${M.store} koşulunu kontrol et.`;
      }
    };
    $(el, '#b3show').onclick = () => {
      chosen.clear();
      chipBtns.forEach((b) => {
        const q = +b.dataset.q;
        const ok = goodSet.has(q);
        b.classList.remove('wrong', 'on', 'right');
        if (ok) { chosen.add(q); b.classList.add('right'); }
      });
      fb3.className = 'w-fb ok';
      fb3.innerHTML = `→ Uygun küme: <b>{${ch.fxOver.list.join(', ')}}</b> (0 ≤ ${ch.iOver} + x − ${M.d[ch.t - 1]} ≤ ${M.store} ve x ≤ ${M.cap}).`;
    };

    mountMcq($(el, '#m3'), ch.q);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · Maliyet formülü ve c(0) = 0 tuzağı */
  function s4(el, sc) {
    const M = sc.main;
    let activePart = 1;
    const demoI = M.targets.zeroI;
    const demoFx = feasibleX(M, 3, demoI);
    let demoX = demoFx.list[0];

    const parts = [
      `<b>Dönem sonu holding maliyeti:</b> Ay sonunda depoda kalan stok <b>e = i + x − d<sub>t</sub></b> birimdir. Holding maliyeti daima ay sonu stoğuna uygulanır (ay başı stoğu i değerine değil): <b>${dec(M.h)} · (i + x − d<sub>t</sub>)</b>.`,
      `<b>Üretim maliyeti c(x):</b> ${cFormula(M)}. Kritik tuzak: <b>x = 0 iken kurulum (setup) maliyeti ödenmez</b>; c(0) = 0. Ancak 1 birim bile üretirsen K = ${dec(M.K)} hemen devreye girer.`,
      `<b>Gelecek ayların optimal maliyeti f<sub>t+1</sub>(e):</b> Ay t sonunda elinde e = i + x − d<sub>t</sub> birim stokla Ay t+1 başına geçersin. <i>Principle of optimality</i> gereği kalan ayların minimum maliyeti f<sub>t+1</sub>(i + x − d<sub>t</sub>) olur.`,
    ];

    el.innerHTML = `${kick('Maliyet formülü · Kurulum tuzağı')}<h2>Maliyet satırının üç parçası</h2>
    <p>Formüldeki her parçaya tıklayarak anlamını gör:</p>
    <div class="w-box">
      <div class="w-formula di-formula" id="f4wrap">
        <span>f<sub>t</sub>(i) = min<sub>x</sub> {</span>
        <span class="w-part w-var" data-p="0" role="button" tabindex="0">${dec(M.h)}(i + x − d<sub>t</sub>)</span>
        <span>+</span>
        <span class="w-part w-conf on" data-p="1" role="button" tabindex="0">c(x)</span>
        <span>+</span>
        <span class="w-part w-acc" data-p="2" role="button" tabindex="0">f<sub>t+1</sub>(i + x − d<sub>t</sub>)</span>
        <span>}</span>
      </div>
      <div class="di-partbox" id="pb4">${parts[activePart]}</div>
    </div>

    <div class="w-box">
      <b>c(x) sıçraması ve canlı satır hesabı</b> (Ay 3, d<sub>3</sub> = ${M.d[2]}, başlangıç i = ${demoI}):
      <div class="w-svgwrap" style="margin-top:6px"><svg class="w-chart" id="c4" viewBox="0 0 680 184" role="img" aria-label="Üretim maliyeti c(x) fonksiyonunda x=0 noktasındaki sıçrama grafiği"></svg></div>
      <label style="display:block;margin-top:8px;font-size:13.5px">Ay 3 üretimi <b>x = <span id="vx4">${demoX}</span></b> (uygun aralık: ${demoFx.lo} … ${demoFx.hi})
        <input type="range" id="rx4" min="${demoFx.lo}" max="${demoFx.hi}" step="1" value="${demoX}" aria-label="Ay 3 örnek üretim miktarı x">
      </label>
      <div class="w-kpi" id="k4"></div>
    </div>

    <div id="wq1"></div>
    <div id="wq2"></div>`;

    const svgEl = $(el, '#c4');

    function draw() {
      const H = 184;
      const W = fitW(svgEl, H, 680, 340);
      const L = 40, Rt = 18, T = 26, B = 36;
      const maxY = prodCost(M, M.cap) + 1;
      const X = (v) => L + (v / M.cap) * (W - L - Rt);
      const Y = (v) => H - B - (v / maxY) * (H - T - B);

      let g = '';
      // Yatay ızgara
      const stepY = maxY > 12 ? 4 : 2;
      for (let v = 0; v <= maxY; v += stepY) {
        g += `<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W - Rt}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${v}</text>`;
      }
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.4"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.2"/>`;
      for (let q = 0; q <= M.cap; q++) {
        g += `<text x="${X(q).toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">${q}</text>`;
      }
      g += `<text x="${W - Rt}" y="${H - 4}" text-anchor="end" style="font-size:11.5px;font-weight:700">x (üretim)</text>`;
      g += `<text x="${L + 4}" y="16" style="font-size:11.5px;font-weight:700">c(x)</text>`;

      // Sıçrama: (0,0) → açık daire (0, K) → doğru (1, K+c) .. (cap, K+c*cap)
      g += `<line x1="${X(0).toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${X(0).toFixed(1)}" y2="${Y(M.K).toFixed(1)}" stroke="var(--warn)" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      g += `<line x1="${X(1).toFixed(1)}" y1="${Y(prodCost(M, 1)).toFixed(1)}" x2="${X(M.cap).toFixed(1)}" y2="${Y(prodCost(M, M.cap)).toFixed(1)}" stroke="var(--c-conf)" stroke-width="2.4"/>`;
      g += `<circle cx="${X(0).toFixed(1)}" cy="${Y(M.K).toFixed(1)}" r="4.5" fill="var(--card)" stroke="var(--warn)" stroke-width="2"/>`;

      for (let q = 0; q <= M.cap; q++) {
        const yv = prodCost(M, q);
        const sel = q === demoX;
        const fill = q === 0 ? 'var(--good)' : 'var(--c-conf)';
        if (sel) g += `<circle cx="${X(q).toFixed(1)}" cy="${Y(yv).toFixed(1)}" r="9" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
        g += `<circle cx="${X(q).toFixed(1)}" cy="${Y(yv).toFixed(1)}" r="5" fill="${fill}"/>`;
      }
      // Açıklama etiketleri (çakışmasız)
      g += `<text x="${(X(0) + 12).toFixed(1)}" y="${(Y(0) - 6).toFixed(1)}" class="w-halo" style="fill:var(--good);font-weight:700;font-size:11.5px">c(0) = 0 (setup yok)</text>`;
      g += `<text x="${(X(1) + 8).toFixed(1)}" y="${(Y(prodCost(M, 1)) - 10).toFixed(1)}" class="w-halo" style="fill:var(--c-conf);font-weight:700;font-size:11.5px">c(x) = ${dec(M.K)} + ${M.c === 1 ? 'x' : dec(M.c) + 'x'}</text>`;
      svgEl.innerHTML = g;

      // Canlı maliyet satırı
      const e = demoI + demoX - M.d[2];
      const hold = M.h * e;
      const pc = prodCost(M, demoX);
      const fut = M.sol.f[4][e];
      $(el, '#vx4').textContent = String(demoX);
      $(el, '#k4').innerHTML = `
        <div><div class="k">Ay sonu e</div><div class="v">${e}</div></div>
        <div><div class="k">Holding (${dec(M.h)}·${e})</div><div class="v">${dec(hold)}</div></div>
        <div><div class="k">Üretim c(${demoX})</div><div class="v ${demoX === 0 ? 'hi' : ''}">${dec(pc)}</div></div>
        <div><div class="k">f<sub>4</sub>(${e})</div><div class="v">${dec(fut)}</div></div>
        <div><div class="k">Toplam (Ay 3–4)</div><div class="v ac">${dec(hold + pc + fut)}</div></div>`;
    }

    $(el, '#f4wrap').querySelectorAll('.w-part').forEach((sp) => {
      const act = () => {
        activePart = +sp.dataset.p;
        $(el, '#f4wrap').querySelectorAll('.w-part').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#pb4').innerHTML = parts[activePart];
      };
      sp.onclick = act;
      sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });
    $(el, '#rx4').addEventListener('input', (e) => { demoX = +e.target.value; draw(); });

    const specs = step4Specs(M);
    mountQ($(el, '#wq1'), specs[0]);
    mountQ($(el, '#wq2'), specs[1]);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · Ay 4 ve Ay 3 tablosu */
  function s5(el, sc) {
    const M = sc.main;
    const m3i = M.targets.m3i;
    const d4 = M.d[3], d3 = M.d[2];
    const st = { m4: false, m3t: false, m3q: false };

    el.innerHTML = `${kick('Geriye çözüm · Birinci bölüm')}<h2>Sondan başla: Ay 4 ve Ay 3 tabloları</h2>
    <p><b>Ay 4 (d<sub>4</sub> = ${d4}):</b> Son ayda stok bırakmak gereksiz maliyet yaratır; elinde <b>i</b> birim varken tam <b>x<sub>4</sub>(i) = ${d4} − i</b> birim üretirsin. İlk satır hazır, kalan f<sub>4</sub>(i) değerlerini doldur (${cFormula(M)}).</p>
    <div class="w-box" id="t5m4"></div>

    <p class="w-note" id="w5b">Ay 3 tablosu, Ay 4 tablosu doğru doldurulunca açılır.</p>
    <div id="p5b" hidden>
      <h3>Ay 3 (d<sub>3</sub> = ${d3}) · Seçilmiş state: i = ${m3i}</h3>
      <div class="di-ref">${M.sol.states[4].map((i) => `<span>f<sub>4</sub>(${i}) = ${dec(M.sol.f[4][i])}</span>`).join('')}</div>
      <p>Başlangıç stoğu <b>i = ${m3i}</b> için her uygun x satırında <b>${dec(M.h)}·e + c(x) + f<sub>4</sub>(e)</b> toplamını doldur, ardından en ucuz kararı seç.</p>
      <div class="w-box" id="t5m3"></div>
      <div id="q5m3"></div>
      <div id="sum5" hidden></div>
    </div>`;

    const upd = () => {
      $(el, '#p5b').hidden = !st.m4;
      $(el, '#w5b').hidden = st.m4;
      if (st.m3t && st.m3q) {
        const sEl = $(el, '#sum5');
        sEl.hidden = false;
        sEl.innerHTML = `<div class="w-callout"><b>Ay 3 özeti hazır.</b> Tüm state'ler aynı şekilde hesaplandığında Ay 3 sonuç tablosu şöyle olur:</div>
          ${stageSummaryHtml(M, 3)}
          ${fullStageDetailsHtml(M, 3)}`;
      }
    };

    mountTable($(el, '#t5m4'), month4Table(M), () => { st.m4 = true; upd(); });
    mountTable($(el, '#t5m3'), stageTable(M, 3, m3i), () => { st.m3t = true; upd(); });
    mountMcq($(el, '#q5m3'), sc.m3Mcq, null, () => { st.m3q = true; upd(); });
    upd();
  }

  /* ---------------- 6 · Ay 2 ve Ay 1 tablosu */
  function s6(el, sc) {
    const M = sc.main;
    const d2 = M.d[1], d1 = M.d[0];
    const st = { m2t: false, m2q: false, m1t: false, m1q: false };

    el.innerHTML = `${kick('Geriye çözüm · İkinci bölüm')}<h2>Ay 2 tablosu ve tek satırlık Ay 1</h2>
    <p>Ay 3'ten elde ettiğimiz <b>f<sub>3</sub>(e)</b> değerleri aşağıda. Şimdi <b>Ay 2 (d<sub>2</sub> = ${d2})</b> için başlangıç stoğu <b>i = 0</b> satırlarını doldur ve optimal üretimi seç.</p>
    <div class="di-ref">${M.sol.states[3].map((i) => `<span>f<sub>3</sub>(${i}) = ${dec(M.sol.f[3][i])}</span>`).join('')}</div>
    <div class="w-box" id="t6m2"></div>
    <div id="q6m2"></div>

    <p class="w-note" id="w6b">Ay 2 özeti ve Ay 1 tablosu, Ay 2 sorusu doğru tamamlanınca açılır.</p>
    <div id="p6b" hidden>
      <div class="w-callout"><b>Ay 2 özeti:</b> Tüm i = 0, …, ${M.store} için hesaplanan f<sub>2</sub>(i) ve x<sub>2</sub>(i) değerleri:</div>
      ${stageSummaryHtml(M, 2)}
      ${M.notes ? '<div class="di-warn"><b>Ders notu baskı hatası:</b> Ay 2 tablosunda f<sub>2</sub>(3) = 12 satırında “x<sub>3</sub>(3) = 0” yazıyor (doğrusu <b>x<sub>2</sub>(3) = 0</b>). Ayrıca i = 4, x = 1 satırında orta sütun “1 + 5 = 6” basılmış (doğrusu 1 + 4 = 5; toplam 5 + 7 = 12 doğru).</div>' : ''}
      ${fullStageDetailsHtml(M, 2)}

      <h3 style="margin-top:16px">Ay 1 (d<sub>1</sub> = ${d1}) · Neden yalnız i = 0?</h3>
      <p>Başlangıç stoğumuz <b>i<sub>0</sub> = 0</b> olarak verildiği için Ay 1'de diğer stok değerlerini hesaplamaya gerek yok; yalnız <b>f<sub>1</sub>(0)</b> yeterlidir.</p>
      <div class="w-box" id="t6m1"></div>
      <div id="q6m1"></div>
      <div id="done6"></div>
    </div>`;

    const upd = () => {
      const m2Done = st.m2t && st.m2q;
      $(el, '#p6b').hidden = !m2Done;
      $(el, '#w6b').hidden = m2Done;
      if (m2Done && st.m1t && st.m1q) {
        $(el, '#done6').innerHTML = `<div class="w-callout"><b>Geriye çözüm tamamlandı:</b> Minimum 4 aylık toplam maliyet <b>f<sub>1</sub>(0) = ${dec(M.sol.z)}</b> ve ilk ay üretimi <b>x<sub>1</sub>(0) = ${M.sol.x[1][0]}</b>. Sıradaki adımda bu tablolardan tüm üretim planını ileriye doğru okuyacağız.</div>`;
      }
    };

    mountTable($(el, '#t6m2'), stageTable(M, 2, 0), () => { st.m2t = true; upd(); });
    mountMcq($(el, '#q6m2'), sc.m2Mcq, null, () => { st.m2q = true; upd(); });
    mountTable($(el, '#t6m1'), stageTable(M, 1, 0), () => { st.m1t = true; upd(); });
    mountMcq($(el, '#q6m1'), sc.m1Mcq, null, () => { st.m1q = true; upd(); });
    upd();
  }

  /* ---------------- 7 · İleri izleme */
  function s7(el, sc) {
    const M = sc.main;
    let shownSteps = 0;
    let timer = null;
    const stopAnim = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#b7play');
      if (b) b.textContent = '▶ Adım adım izle';
    };

    // Başlangıç stok dizisi: beg[0]=0, beg[1]=e1, ...
    const beg = [M.i0];
    for (let k = 0; k < M.T; k++) beg.push(beg[k] + M.sol.plan[k] - M.d[k]);

    const allI = Array.from({ length: M.store + 1 }, (_, i) => i);
    const lookupHtml = `<div class="w-tblwrap"><table class="w-tbl" id="lk7">
      <thead><tr><th>i</th>${M.d.map((d, k) => `<th>Ay ${k + 1} (d=${d})</th>`).join('')}</tr></thead>
      <tbody>${allI.map((i) => `<tr>
        <td class="num"><b>${i}</b></td>
        ${M.d.map((_, k) => {
          const t = k + 1;
          const has = M.sol.f[t][i] != null;
          return `<td class="num" data-t="${t}" data-i="${i}">${has ? `${dec(M.sol.f[t][i])} (x=${M.sol.x[t][i]})` : '—'}</td>`;
        }).join('')}
      </tr>`).join('')}</tbody>
    </table></div>`;

    el.innerHTML = `${kick('İleri izleme · Optimal üretim planı')}<h2>Tablolardan stoktan stoğa planı oku</h2>
    <p>Geriye doğru doldurduğumuz özet tablo aşağıda (her hücre: <b>f<sub>t</sub>(i) (x = x<sub>t</sub>(i))</b>). <b>i<sub>1</sub> = 0</b> ile başla, her ayın optimal üretimini oku ve <b>e<sub>t</sub> = i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub></b> ile sonraki ayın başlangıç stoğuna geç.</p>
    <div class="w-box">
      ${lookupHtml}
      <div class="w-svgwrap" style="margin-top:10px"><svg class="w-chart" id="c7" viewBox="0 0 680 124" role="img" aria-label="4 aylık stoktan stoğa ileri izleme diyagramı"></svg></div>
      <div class="w-row" style="margin-top:6px">
        <button class="btn ghost sm" id="b7play" type="button">▶ Adım adım izle</button>
        <button class="btn ghost sm" id="b7rst" type="button">↻ Sıfırla</button>
      </div>
    </div>
    <div class="w-box" id="t7"></div>
    <div id="done7"></div>`;

    const svgEl = $(el, '#c7');

    function draw() {
      // Tabloda izlenen hücreleri vurgula
      $(el, '#lk7').querySelectorAll('td[data-t]').forEach((td) => {
        const t = +td.dataset.t, i = +td.dataset.i;
        const active = t <= shownSteps && i === beg[t - 1];
        td.classList.toggle('di-tbl-opt', active);
      });

      const H = 124;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const pad = narrow ? 24 : 44;
      const span = (W - 2 * pad) / M.T;
      const yMid = 64;
      const r = narrow ? 16 : 20;

      let g = '';
      for (let k = 0; k < M.T; k++) {
        const xA = pad + k * span;
        const xB = pad + (k + 1) * span;
        const done = k < shownSteps;
        const col = done ? 'var(--good)' : 'var(--line)';
        g += `<line x1="${(xA + r).toFixed(1)}" y1="${yMid}" x2="${(xB - r).toFixed(1)}" y2="${yMid}" stroke="${col}" stroke-width="${done ? 3 : 1.8}" ${done ? '' : 'stroke-dasharray="4 3"'}/>`;
        const xm = (xA + xB) / 2;
        g += `<text x="${xm.toFixed(1)}" y="${yMid - 14}" text-anchor="middle" style="fill:${done ? 'var(--good)' : 'var(--muted)'};font-family:var(--mono);font-weight:700;font-size:11.5px">${done ? `x${subs(k + 1)}=${M.sol.plan[k]}` : `x${subs(k + 1)}=?`}</text>`;
        g += `<text x="${xm.toFixed(1)}" y="${yMid + 22}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11px">d${subs(k + 1)}=${M.d[k]}</text>`;
      }
      for (let k = 0; k <= M.T; k++) {
        const cx = pad + k * span;
        const rev = k === 0 || k <= shownSteps;
        const fill = rev ? 'var(--good-soft)' : 'var(--card)';
        const stroke = rev ? 'var(--good)' : 'var(--muted)';
        g += `<circle cx="${cx.toFixed(1)}" cy="${yMid}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${yMid + 4}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:11.5px">${rev ? `i=${beg[k]}` : '?'}</text>`;
        const sub = k < M.T ? `Ay ${k + 1}` : 'Son';
        g += `<text x="${cx.toFixed(1)}" y="${yMid + r + 16}" text-anchor="middle" style="fill:var(--muted);font-size:11px">${sub}</text>`;
      }
      svgEl.innerHTML = g;
    }

    $(el, '#b7play').onclick = () => {
      if (timer) { stopAnim(); return; }
      if (shownSteps >= M.T) { shownSteps = 0; draw(); }
      $(el, '#b7play').textContent = '⏸ Duraklat';
      const delay = reducedMotion() ? 250 : 750;
      const tick = () => {
        if (!el.isConnected || shownSteps >= M.T) { stopAnim(); return; }
        shownSteps++;
        draw();
        if (shownSteps < M.T && el.isConnected) timer = setTimeout(tick, delay);
        else stopAnim();
      };
      timer = setTimeout(tick, 180);
    };
    $(el, '#b7rst').onclick = () => { stopAnim(); shownSteps = 0; draw(); };

    mountTable($(el, '#t7'), traceTable(M), () => {
      stopAnim();
      shownSteps = M.T;
      draw();
      const oe = M.optEval;
      $(el, '#done7').innerHTML = `<div class="w-callout"><b>Optimal plan: ${M.sol.plan.join(', ')} birim.</b> Sağlama: kurulum <b>${dec(oe.setupTotal)}</b> + değişken <b>${dec(oe.varTotal)}</b> + holding <b>${dec(oe.holdTotal)}</b> = <b>${dec(oe.total)} = f<sub>1</sub>(0) ✓</b> (talebe eşit üretimden <b>${dec(M.naive.total - oe.total)}</b> tasarruf).</div>`;
    });

    onResize(el, draw);
    draw();
  }

  /* ---------------- 8 · Sıra sende (3 dönemlik yeni problem) */
  function s8(el, sc) {
    const T = sc.turn;
    const st = { m3: false, m2: false, m1: false };

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · 3 aylık örnek (notlarda yok)' : 'Sıra sende · 3 aylık yeni problem')}<h2>Baştan sona kendin çöz</h2>
    <p>Bu kez 3 aylık bir problemi sondan başa kendin çöz: Ay 3 → Ay 2 → Ay 1 ve optimal plan.${T.notInNotes ? ' <span class="w-note">(Varsayılan örnek notlarda yok; yeni sayılarla da deneyebilirsin.)</span>' : ''}</p>
    ${paramBanner(T)}
    <p class="w-note">${cFormula(T)}. Her ayda 0 ≤ x ≤ ${T.cap} ve 0 ≤ i + x − d<sub>t</sub> ≤ ${T.store} (Ay 3 sonunda stok 0).</p>

    <h3>① Ay 3 (d<sub>3</sub> = ${T.d[2]})</h3>
    <div class="w-box" id="t8m3"></div>

    <p class="w-note" id="w8m2">Ay 2 tablosu, Ay 3 doğru doldurulunca açılır.</p>
    <div id="p8m2" hidden>
      <h3>② Ay 2 (d<sub>2</sub> = ${T.d[1]})</h3>
      <div class="di-ref">${T.sol.states[3].map((i) => `<span>f<sub>3</sub>(${i}) = ${dec(T.sol.f[3][i])}</span>`).join('')}</div>
      <div class="w-box" id="t8m2"></div>
    </div>

    <p class="w-note" id="w8m1">Ay 1 ve optimal plan, Ay 2 doğru doldurulunca açılır.</p>
    <div id="p8m1" hidden>
      <h3>③ Ay 1 (d<sub>1</sub> = ${T.d[0]}, i<sub>0</sub> = 0) ve optimal plan</h3>
      <div class="di-ref">${T.sol.states[2].map((i) => `<span>f<sub>2</sub>(${i}) = ${dec(T.sol.f[2][i])}, x<sub>2</sub>(${i}) = ${T.sol.x[2][i]}</span>`).join('')}</div>
      <div class="w-box" id="t8m1"></div>
    </div>
    <div id="done8"></div>`;

    const upd = () => {
      $(el, '#p8m2').hidden = !st.m3;
      $(el, '#w8m2').hidden = st.m3;
      $(el, '#p8m1').hidden = !(st.m3 && st.m2);
      $(el, '#w8m1').hidden = st.m3 && st.m2;
      if (st.m3 && st.m2 && st.m1) {
        const oe = T.optEval;
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam!</b> Optimal 3 aylık plan: <b>${T.sol.plan.join(', ')}</b> birim. Sağlama: kurulum <b>${dec(oe.setupTotal)}</b> + değişken <b>${dec(oe.varTotal)}</b> + holding <b>${dec(oe.holdTotal)}</b> = <b>${dec(oe.total)} = f<sub>1</sub>(0)</b> (talebe eşit üretim: ${dec(T.naive.total)}).</div>`;
      }
    };

    mountTable($(el, '#t8m3'), turnM3Table(T), () => { st.m3 = true; upd(); });
    mountTable($(el, '#t8m2'), turnM2Table(T), () => { st.m2 = true; upd(); });
    mountTable($(el, '#t8m1'), turnPlanTable(T), () => { st.m1 = true; upd(); });
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Stage, state ve sınırları yaz:</b> Stage = ay t, state = ay başı stok i. Uygun x için <b>0 ≤ x ≤ kapasite</b> ve <b>0 ≤ i + x − d<sub>t</sub> ≤ depo</b> koşullarını birlikte kontrol et.</li>
      <li><b>Son aydan başla (Ay T):</b> Son ayda stok bırakılmaz; <b>x<sub>T</sub>(i) = d<sub>T</sub> − i</b> ve <b>f<sub>T</sub>(i) = c(d<sub>T</sub> − i)</b>. Üretim sıfırsa <b>c(0) = 0</b> (kurulum maliyeti yok).</li>
      <li><b>Geriye doğru doldur (Ay T−1 … 2):</b> Her uygun x için <b>e = i + x − d<sub>t</sub></b> bul; <b>h·e + c(x) + f<sub>t+1</sub>(e)</b> hesapla. Holding maliyeti daima <b>ay sonu</b> stoğuna uygulanır.</li>
      <li><b>Ay 1'de yalnız i<sub>0</sub> hesapla:</b> Başlangıç stoğu verildiği için sadece f<sub>1</sub>(i<sub>0</sub>) ve x<sub>1</sub>(i<sub>0</sub>) yeterlidir.</li>
      <li><b>İleriye doğru izle ve sağlama yap:</b> i<sub>1</sub> = i<sub>0</sub> ile başla, tablodan x<sub>t</sub>(i<sub>t</sub>) oku, i<sub>t+1</sub> = i<sub>t</sub> + x<sub>t</sub> − d<sub>t</sub> ile ilerle. Toplam kurulum + değişken + holding = f<sub>1</sub>(i<sub>0</sub>) eşitliğini kontrol et.</li>
    </ol></div>
    <div id="qz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-inventory">🧮 DP · Inventory alıştırması</a>
      <a class="btn ghost" href="#/t/6.4/kavram">✅ 6.4 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 89–94 (Winston 18.3).</p>`;

    mountQuiz($(el, '#qz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('di-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.4',
    title: 'Adım adım: DP – Inventory Problem',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      prodCost, feasibleX, evalPlan, twoPathsToMonth3,
      step2Mcqs, step3Challenge, optChoiceMcq, step4Specs,
      month4Table, stageTable, traceTable,
      turnM3Table, turnM2Table, turnPlanTable, genQuiz,
    },
  });
})();
