// Usage: node tests/walk-dp-recursions.test.js [seedCount]
// js/walks/dp-recursions.js (6.7 Formulating DP Recursions adım adım anlatım) için:
//   1) seed 0: Ders notu kontrol sayıları (Fishery Ex 6.12 Python doğrulamalı, Power Plant Ex 6.9,
//      Wheat Ex 6.10, Refinery Ex 6.11, Multiplicative Ex 6.13a, Minimax Ex 6.13b)
//   2) Bağımsız ikinci yollarla doğrulama:
//      - Fishery: bağımsız aşağıdan-yukarı (bottom-up) tablo DP + küçük T'de kaba kuvvet ağaç araması
//      - Multiplicative: bağımsız kaba kuvvet (tüm x1+x2+x3 = S üçlüleri)
//      - Minimax & Additive: bağımsız kaba kuvvet (1→10 tüm yolların sayımı)
//   3) 400 rastgele seed: çözücü çapraz kontrolü, T.specs / T.table / T.mcq, ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('6.7', ['js/walks/dp-recursions.js']);
const { W, X } = T;

T.ok(W.steps.length === 9, '9 adım');

// ---------------------------------------------------------------- bağımsız ikinci yol çözücüleri
// 1) Fishery bağımsız bottom-up DP (memoization kullanmadan tablo doldurur)
function indepFisheryBottomUp(P, betaOverride) {
  const beta = betaOverride !== undefined ? betaOverride : P.beta;
  const maxB = Math.round(P.b0 * Math.pow(P.growth, P.T)) + 5;
  let fNext = new Array(maxB + 1).fill(0);
  const decX = {};
  for (let t = P.T; t >= 1; t--) {
    const fCur = new Array(maxB + 1).fill(-Infinity);
    decX[t] = new Array(maxB + 1).fill(0);
    for (let b = 0; b <= maxB; b++) {
      let best = -Infinity;
      let bx = 0;
      for (let x = 0; x <= b; x++) {
        const nb = Math.round(P.growth * (b - x));
        const rev = x === 0 ? 0 : P.revA * Math.sqrt(x);
        const cost = b === 0 || x === 0 ? 0 : (P.costK * x) / b;
        const val = rev - cost + beta * (nb <= maxB ? fNext[nb] : 0);
        if (val > best) { best = val; bx = x; }
      }
      fCur[b] = best;
      decX[t][b] = bx;
    }
    fNext = fCur;
  }
  const catches = [];
  let b = P.b0;
  for (let t = 1; t <= P.T; t++) {
    const x = decX[t][b];
    catches.push(x);
    b = Math.round(P.growth * (b - x));
  }
  return { totalProfit: fNext[P.b0], catches };
}

// 1b) Fishery küçük horizon (T = 4, b0 = 8) tam kaba kuvvet doğrulaması
function bruteFishery(P, beta) {
  let best = -Infinity;
  let bestPlan = null;
  function dfs(t, b, disc, acc, plan) {
    if (t > P.T) {
      if (acc > best) { best = acc; bestPlan = plan.slice(); }
      return;
    }
    for (let x = 0; x <= b; x++) {
      const rev = x === 0 ? 0 : P.revA * Math.sqrt(x);
      const cost = b === 0 || x === 0 ? 0 : (P.costK * x) / b;
      const nb = Math.round(P.growth * (b - x));
      plan.push(x);
      dfs(t + 1, nb, disc * beta, acc + disc * (rev - cost), plan);
      plan.pop();
    }
  }
  dfs(1, P.b0, 1, 0, []);
  return { totalProfit: best, catches: bestPlan };
}

// 2) Multiplicative bağımsız kaba kuvvet
function bruteMult(M) {
  const S = M.S;
  let best = -Infinity;
  const bests = [];
  for (let x1 = 0; x1 <= S; x1++) {
    for (let x2 = 0; x2 <= S - x1; x2++) {
      const x3 = S - x1 - x2;
      const v = M.g[0][x1] * M.g[1][x2] * M.g[2][x3];
      if (v > best) { best = v; bests.length = 0; bests.push([x1, x2, x3]); }
      else if (v === best) bests.push([x1, x2, x3]);
    }
  }
  return { best, bests };
}

// 3) Minimax & Additive bağımsız kaba kuvvet (1→10 tüm yollar)
function bruteNet(P) {
  const all = [];
  function dfs(u, path, sum, peak) {
    if (u === P.n) { all.push({ path: path.slice(), sum, peak }); return; }
    const adj = P.c[u] || {};
    Object.keys(adj).map(Number).sort((a, b) => a - b).forEach((v) => {
      const w = adj[v];
      path.push(v);
      dfs(v, path, sum + w, Math.max(peak, w));
      path.pop();
    });
  }
  dfs(1, [1], 0, -Infinity);
  const bestPeak = Math.min(...all.map((p) => p.peak));
  const bestSum = Math.min(...all.map((p) => p.sum));
  return {
    all,
    bestPeak,
    peakPaths: all.filter((p) => p.peak === bestPeak).map((p) => p.path),
    bestSum,
    sumPaths: all.filter((p) => p.sum === bestSum).map((p) => p.path),
  };
}

function checkAllQuestions(sc, tag) {
  T.ok(sc.step1Q.length === 3, `${tag} step1Q sayısı`);
  sc.step1Q.forEach((q, i) => T.mcq(q, `${tag} step1Q[${i}]`));

  T.specs([X.step2LastYearSpec(sc.fish)], `${tag} step2LastYear`);

  T.ok(sc.step3Q.length === 3, `${tag} step3Q sayısı`);
  sc.step3Q.forEach((q, i) => T.mcq(q, `${tag} step3Q[${i}]`));

  T.mcq(sc.step4Q, `${tag} step4Q`);

  T.specs(X.step5PowerSpecs(sc.states.power), `${tag} step5Power`);
  T.mcq(sc.step5WheatQ, `${tag} step5WheatQ`);
  T.specs(X.step5WheatSpecs(sc.states.wheat), `${tag} step5Wheat`);

  T.mcq(sc.step6Q, `${tag} step6Q`);
  T.specs(X.step6RefSpecs(sc.states.refinery), `${tag} step6Ref`);

  T.table(X.multStage2Table(sc.mult.M, sc.mult.sol), `${tag} multStage2Table`);
  T.specs(X.multStage1Specs(sc.mult.M, sc.mult.sol), `${tag} multStage1`);

  T.table(X.minimaxTable(sc.minimax), `${tag} minimaxTable`);
  T.mcq(sc.step8PathQ, `${tag} step8PathQ`);

  T.ok(sc.quiz.length === 5, `${tag} quiz sayısı`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz[${i}]`));
}

// ---------------------------------------------------------------- 1) Seed 0: Ders notu sabit kontrol sayıları
{
  const sc = W.scenario(0);

  // Fishery (Örnek 6.12: Python kodu ile birebir doğrulanan sayılar)
  T.ok(sc.fish.b0 === 20 && sc.fish.T === 10 && sc.fish.beta === 0.95 && sc.fish.notes === true, 'Ex 6.12 parametreleri');
  T.near(sc.fishSol.totalProfit, 502.3567, 1e-4, 'Ex 6.12 f1(20) = 502.3567');
  T.ok(JSON.stringify(sc.fishSol.catches) === JSON.stringify([1, 2, 2, 2, 3, 3, 4, 7, 7, 40]), 'Ex 6.12 optimal av planı');
  T.ok(JSON.stringify(sc.fishSol.stocks) === JSON.stringify([20, 23, 25, 28, 31, 34, 37, 40, 40, 40]), 'Ex 6.12 optimal stok seyri');
  const evEx = X.evalFisheryPlan(sc.fish, sc.fishSol.catches);
  T.ok(evEx.valid, 'Ex 6.12 evalFisheryPlan geçerli');
  T.near(evEx.totalProfit, sc.fishSol.totalProfit, 1e-4, 'Ex 6.12 evalFisheryPlan kâr eşleşir');

  // Diğer β değerleri (Python çapraz kontrolü + bottom-up doğrulama)
  const expectedBetas = [
    [0.5, 111.1749, [6, 4, 3, 3, 3, 3, 3, 3, 5, 5]],
    [0.7, 175.4669, [2, 4, 4, 4, 4, 4, 4, 4, 7, 9]],
    [0.85, 305.0129, [2, 3, 2, 2, 5, 5, 5, 5, 5, 22]],
    [1.0, 669.7857, [1, 1, 1, 1, 2, 2, 3, 9, 14, 46]],
  ];
  expectedBetas.forEach(([b, expP, expC]) => {
    const s = X.solveFishery(sc.fish, b);
    const bu = indepFisheryBottomUp(sc.fish, b);
    T.near(s.totalProfit, expP, 1e-4, `Fishery β=${b} Python kontrol`);
    T.near(s.rawProfit, bu.totalProfit, 1e-9, `Fishery β=${b} bottom-up eşleşir`);
    T.ok(JSON.stringify(s.catches) === JSON.stringify(expC), `Fishery β=${b} av planı`);
  });

  // Küçük Fishery kaba kuvvet çapraz kontrolü (T = 4, b0 = 8)
  const smallFish = { b0: 8, T: 4, beta: 0.9, revA: 40, costK: 120, growth: 1.2 };
  const sfDp = X.solveFishery(smallFish);
  const sfBr = bruteFishery(smallFish, 0.9);
  T.near(sfDp.rawProfit, sfBr.totalProfit, 1e-9, 'Küçük Fishery kaba kuvvet eşleşir');
  T.ok(JSON.stringify(sfDp.catches) === JSON.stringify(sfBr.catches), 'Küçük Fishery kaba kuvvet av planı');

  // Son yıl f_T(4) = 10, x = 1
  const ly4 = X.solveFisheryLastYear(sc.fish, 4);
  T.ok(ly4.bestF === 10 && ly4.bestX === 1, 'Ex 6.12 f_T(4) = 10, x = 1');

  // Power Plant (Ex 6.9)
  const pw = X.powerPlantCheck(100, 115, 20);
  T.ok(pw.minX === 15 && pw.feasible && pw.nextState === 110 && pw.wrongAllDecay === 108, 'Ex 6.9 Power Plant');

  // Wheat Sale (Ex 6.10): başlangıç (5000, 1000) ve senaryo (3000, 600, p=10)
  const wbInit = X.wheatBounds(5000, 1000, 10, 1000);
  T.ok(wbInit.minDw === -1000 && wbInit.maxDw === 0, 'Ex 6.10 başlangıç ambar dolu ⇒ max alım 0');
  const wsInit = X.wheatStep(5000, 1000, 10, -200, 1000);
  T.ok(wsInit.feasible && wsInit.nextC === 7000 && wsInit.nextW === 800, 'Ex 6.10 (5000, 1000) Δw=−200 ⇒ (7000, 800)');
  const wb0 = X.wheatBounds(3000, 600, 10, 1000);
  T.ok(wb0.minDw === -600 && wb0.maxDw === 300, 'Ex 6.10 (3000, 600, p=10) sınırlar');
  const wsBad = X.wheatStep(3000, 600, 10, 350, 1000);
  T.ok(!wsBad.feasible && !wsBad.okCash && wsBad.okStore, 'Ex 6.10 nakit aşımı yakalanır');

  // Refinery (Ex 6.11)
  const rf = X.refineryStep(5000, 10000, 1500, 3000);
  T.ok(rf.feasible && rf.nextO === 3500 && rf.nextG === 7000, 'Ex 6.11 Refinery geçişi');

  // Multiplicative (Ex 6.13a)
  const M0 = sc.mult.M, ms0 = sc.mult.sol;
  T.ok(JSON.stringify(ms0.f3) === JSON.stringify([0, 1, 4, 9, 16]), 'Ex 6.13a f3 = [0,1,4,9,16]');
  T.ok(JSON.stringify(ms0.f2) === JSON.stringify([0, 2, 8, 18, 32]), 'Ex 6.13a f2(0..4) = [0,2,8,18,32]');
  T.ok(ms0.f1 === 18 && ms0.x1 === 1 && JSON.stringify(ms0.alloc) === JSON.stringify([1, 0, 3]), 'Ex 6.13a f1(4) = 18, x = (1, 0, 3)');
  const brM0 = bruteMult(M0);
  T.ok(brM0.best === 18 && brM0.bests.length === 1 && JSON.stringify(brM0.bests[0]) === '[1,0,3]', 'Ex 6.13a kaba kuvvet eşleşir');

  // Minimax (Ex 6.13b)
  const P0 = sc.minimax.P, mm0 = sc.minimax.mm, ad0 = sc.minimax.add;
  T.ok(mm0.f[7] === 13 && mm0.f[8] === 8 && mm0.f[9] === 9, 'Ex 6.13b f4 = 13, 8, 9');
  T.ok(mm0.f[5] === 8 && mm0.f[6] === 8, 'Ex 6.13b f3(5) = 8, f3(6) = 8');
  T.ok(mm0.f[2] === 9 && mm0.f[3] === 8 && mm0.f[4] === 8, 'Ex 6.13b f2 = 9, 8, 8');
  T.ok(mm0.f[1] === 8, 'Ex 6.13b f1(1) = 8');
  const pStrs = mm0.paths.map((p) => p.join('-')).sort();
  T.ok(JSON.stringify(pStrs) === JSON.stringify(['1-3-5-8-10', '1-4-6-8-10']), 'Ex 6.13b optimal yollar 1-3-5-8-10 ve 1-4-6-8-10');
  const brN0 = bruteNet(P0);
  T.ok(brN0.bestPeak === 8 && JSON.stringify(brN0.peakPaths.map((p) => p.join('-')).sort()) === JSON.stringify(pStrs), 'Ex 6.13b kaba kuvvet minimax eşleşir');
  T.ok(ad0.best === brN0.bestSum && ad0.best === 27, 'Ex 6.13b toplamsal kontrol (27)');

  checkAllQuestions(sc, 'seed 0');

  // Doğru şık konumları çeşitli
  const allMcqs = [...sc.step1Q, ...sc.step3Q, sc.step4Q, sc.step5WheatQ, sc.step6Q, sc.step8PathQ, ...sc.quiz];
  T.ok(new Set(allMcqs.map((q) => q.ans)).size > 1, 'seed 0 doğru şık konumları çeşitli');
}

// ---------------------------------------------------------------- 2) Rastgele seed'ler (varsayılan 400)
const N = +(process.argv[2] || 400);
const b0Set = new Set();
const multForms = new Set();
const mmPeaks = new Set();

for (let i = 1; i <= N; i++) {
  const seed = i * 7919;
  const sc = W.scenario(seed);
  const tag = `seed ${seed}`;
  T.ok(!sc.def && sc.seed === seed, `${tag}: rastgele bayrak`);

  // Fishery: memoized DP vs bottom-up DP + evalFisheryPlan + β monotonluğu
  const fBu = indepFisheryBottomUp(sc.fish);
  T.near(sc.fishSol.rawProfit, fBu.totalProfit, 1e-8, `${tag} Fishery bottom-up eşleşir`);
  const fEv = X.evalFisheryPlan(sc.fish, sc.fishSol.catches);
  T.ok(fEv.valid, `${tag} Fishery eval geçerli`);
  T.near(fEv.rawProfit, sc.fishSol.rawProfit, 1e-8, `${tag} Fishery eval kâr eşleşir`);
  const fLow = X.solveFishery(sc.fish, 0.5);
  T.ok(sc.fishSol.rawProfit > fLow.rawProfit && fLow.catches[0] >= sc.fishSol.catches[0], `${tag} Fishery β monotonluğu`);
  b0Set.add(sc.fish.b0);

  // State yardımcıları
  const pw = sc.states.power;
  const pwChk = X.powerPlantCheck(pw.i, pw.r, pw.x);
  T.ok(pwChk.feasible && pwChk.minX > 0 && Number.isInteger(pwChk.nextState), `${tag} Power Plant temiz sayılar`);
  const wh = sc.states.wheat;
  const wb = X.wheatBounds(wh.c, wh.w, wh.p, wh.cap);
  T.ok(wb.cashCap !== wb.storeCap && Number.isInteger(wb.cashCap) && wb.maxDw > 0, `${tag} Wheat sınırları temiz ve farklı`);
  const ws = X.wheatStep(wh.c, wh.w, wh.p, wh.sampleDw, wh.cap);
  T.ok(ws.feasible && ws.nextC > wh.c, `${tag} Wheat satış geçişi geçerli`);

  // Multiplicative: backward DP vs kaba kuvvet
  const brM = bruteMult(sc.mult.M);
  T.ok(sc.mult.sol.unique && brM.bests.length === 1, `${tag} mult tek optimum`);
  T.ok(sc.mult.sol.f1 === brM.best, `${tag} mult f1 kaba kuvvetle eşleşir`);
  T.ok(JSON.stringify(sc.mult.sol.alloc) === JSON.stringify(brM.bests[0]), `${tag} mult alloc kaba kuvvetle eşleşir`);
  multForms.add(sc.mult.M.gTxt.join('|'));

  // Minimax & Additive: backward DP vs kaba kuvvet
  const brN = bruteNet(sc.minimax.P);
  T.ok(sc.minimax.mm.best === brN.bestPeak && brN.peakPaths.length === 1, `${tag} minimax kaba kuvvetle eşleşir`);
  T.ok(JSON.stringify(sc.minimax.mm.paths[0]) === JSON.stringify(brN.peakPaths[0]), `${tag} minimax yol kaba kuvvetle eşleşir`);
  T.ok(sc.minimax.add.best === brN.bestSum && brN.sumPaths.length === 1, `${tag} additive kaba kuvvetle eşleşir`);
  T.ok(sc.minimax.mm.paths[0].join('-') !== sc.minimax.add.paths[0].join('-'), `${tag} minimax != additive yol`);
  mmPeaks.add(sc.minimax.mm.best);

  checkAllQuestions(sc, tag);
  if (i <= 25) T.deterministic(seed);
}

T.ok(b0Set.size >= 3, `Fishery b0 çeşitliliği (${b0Set.size})`);
T.ok(multForms.size >= 6, `Multiplicative çeşitliliği (${multForms.size})`);
T.ok(mmPeaks.size >= 4, `Minimax peak çeşitliliği (${mmPeaks.size})`);
T.done(`${N} seed (b0=${b0Set.size}, mult=${multForms.size}, mmPeaks=${mmPeaks.size})`);
