// Usage: node tests/walk-dp-knapsack.test.js [seedCount]
// js/walks/dp-knapsack.js (6.5.2 DP – Knapsack Problem adım adım anlatım) için:
//   1) seed 0: Örnek 6.6 tüm f3, x3, f2, x2, f1(10)=25, x=(1,2,0), g(0..10), açgözlü (22) ve 0-1 (23) sabit kontrolü
//   2) seed 0 adım 8 (W = 8, notlarda yok) sabit kontrolü
//   3) evalPack, solveGreedy, solve01, traceG saf yardımcı testleri
//   4) 400 rastgele seed: bağımsız kaba kuvvet + bağımsız backward DP + bağımsız g(w) + bağımsız 0-1 doğrulama,
//      T.specs / T.table / T.mcq, ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('6.5.2', ['js/drills/dp-basic.js', 'js/walks/dp-knapsack.js']);
const { W, X } = T;

T.ok(W.steps.length === 9, '9 adım');

// Bağımsız kaba kuvvet çözücü (tüm w1*x1 + w2*x2 + w3*x3 <= W üçlülerini dener)
function bruteUnbounded(P) {
  const [w1, w2, w3] = P.w;
  const [b1, b2, b3] = P.b;
  let best = -1;
  const bests = [];
  for (let x1 = 0; x1 * w1 <= P.W; x1++) {
    for (let x2 = 0; x1 * w1 + x2 * w2 <= P.W; x2++) {
      for (let x3 = 0; x1 * w1 + x2 * w2 + x3 * w3 <= P.W; x3++) {
        const v = x1 * b1 + x2 * b2 + x3 * b3;
        if (v > best) {
          best = v;
          bests.length = 0;
          bests.push([x1, x2, x3]);
        } else if (v === best) {
          bests.push([x1, x2, x3]);
        }
      }
    }
  }
  return { z: best, bests };
}

// Bağımsız backward stage DP
function indepStageDp(P) {
  const [w1, w2, w3] = P.w;
  const [b1, b2, b3] = P.b;
  const f3 = [], x3 = [], f2 = [], x2 = [];
  for (let d = 0; d <= P.W; d++) {
    x3[d] = Math.floor(d / w3);
    f3[d] = b3 * x3[d];
  }
  for (let d = 0; d <= P.W; d++) {
    let best = -1, bx = 0, ties = 0;
    for (let k = 0; k * w2 <= d; k++) {
      const v = b2 * k + f3[d - w2 * k];
      if (v > best) { best = v; bx = k; ties = 1; }
      else if (v === best) ties++;
    }
    if (ties !== 1) return { unique: false };
    f2[d] = best;
    x2[d] = bx;
  }
  let best1 = -1, bx1 = 0, ties1 = 0;
  for (let k = 0; k * w1 <= P.W; k++) {
    const v = b1 * k + f2[P.W - w1 * k];
    if (v > best1) { best1 = v; bx1 = k; ties1 = 1; }
    else if (v === best1) ties1++;
  }
  if (ties1 !== 1) return { unique: false };
  const n1 = bx1;
  const n2 = x2[P.W - w1 * n1];
  const n3 = x3[P.W - w1 * n1 - w2 * n2];
  return { unique: true, f3, x3, f2, x2, f1W: best1, x1W: bx1, counts: [n1, n2, n3] };
}

// Bağımsız ileri g(w) çözücü
function indepG(P) {
  const g = new Array(P.W + 1).fill(0);
  for (let w = 1; w <= P.W; w++) {
    let best = 0;
    for (let j = 0; j < 3; j++) {
      if (P.w[j] <= w) best = Math.max(best, P.b[j] + g[w - P.w[j]]);
    }
    g[w] = best;
  }
  return g;
}

// Bağımsız 0-1 kaba kuvvet
function indep01(P) {
  let best = 0;
  for (let m = 0; m < 8; m++) {
    let u = 0, v = 0;
    for (let j = 0; j < 3; j++) {
      if ((m >> j) & 1) { u += P.w[j]; v += P.b[j]; }
    }
    if (u <= P.W && v > best) best = v;
  }
  return best;
}

function checkAllQuestions(sc, tag) {
  T.ok(sc.step2Q.length === 2, `${tag} step2Q sayısı`);
  sc.step2Q.forEach((q, i) => T.mcq(q, `${tag} step2Q[${i}]`));
  T.ok(sc.step7Q.length === 2, `${tag} step7Q sayısı`);
  sc.step7Q.forEach((q, i) => T.mcq(q, `${tag} step7Q[${i}]`));
  T.ok(sc.quiz.length === 5, `${tag} quiz sayısı`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz[${i}]`));

  const M = sc.main;
  T.specs(X.stage3Specs(M.P, M.sol), `${tag} stage3`);
  T.table(X.stage2TableSpec(M.P, M.sol, M.dA), `${tag} stage2Table`);
  T.specs(X.stage2Specs(M.P, M.sol, M.dA), `${tag} stage2`);
  T.table(X.stage1TableSpec(M.P, M.sol), `${tag} stage1Table`);
  T.specs(X.stage1Specs(M.P, M.sol), `${tag} stage1`);
  T.specs(X.retraceSpecs(M.P, M.sol), `${tag} retrace`);
  T.table(X.altGTableSpec(M.P, M.solG), `${tag} altGTable`);

  const Tr = sc.turn;
  T.table(X.turnTableSpec(Tr), `${tag} turnTable`);
  T.specs(X.turnStage1Specs(Tr), `${tag} turnStage1`);
  T.specs(X.turnRetraceSpecs(Tr), `${tag} turnRetrace`);
}

// ---------------------------------------------------------------- 1) Seed 0: Örnek 6.6 sabit kontrol
{
  const sc = W.scenario(0);
  const M = sc.main;
  T.ok(M.P.W === 10 && M.P.notes === true, 'Örnek 6.6 W = 10');
  T.ok(JSON.stringify(M.P.w) === '[4,3,5]' && JSON.stringify(M.P.b) === '[11,7,12]', 'Örnek 6.6 ağırlık ve fayda');
  T.ok(JSON.stringify(M.sol.f[3]) === '[0,0,0,0,0,12,12,12,12,12,24]', 'Örnek 6.6 f3');
  T.ok(JSON.stringify(M.sol.x[3]) === '[0,0,0,0,0,1,1,1,1,1,2]', 'Örnek 6.6 x3');
  T.ok(JSON.stringify(M.sol.f[2]) === '[0,0,0,7,7,12,14,14,19,21,24]', 'Örnek 6.6 f2');
  T.ok(JSON.stringify(M.sol.x[2]) === '[0,0,0,1,1,0,2,2,1,3,0]', 'Örnek 6.6 x2');
  T.ok(M.sol.f[1][10] === 25 && M.sol.x[1][10] === 1, 'Örnek 6.6 f1(10) = 25, x1(10) = 1');
  T.ok(JSON.stringify(M.sol.counts) === '[1,2,0]' && M.sol.z === 25, 'Örnek 6.6 counts = (1, 2, 0)');
  T.ok(M.sol.unique === true, 'Örnek 6.6 tek optimum');
  T.ok(M.dA === 8, 'Örnek 6.6 dA = 8 (karışık state)');

  // Alternatif g(w)
  T.ok(JSON.stringify(M.solG.g) === '[0,0,0,7,11,12,14,18,22,23,25]', 'Örnek 6.6 g(0..10)');
  T.ok(M.solG.z === 25 && JSON.stringify(M.solG.counts) === '[1,2,0]', 'Örnek 6.6 g(10) = 25');

  // Açgözlü ve 0-1
  T.ok(JSON.stringify(M.greedy.counts) === '[2,0,0]' && M.greedy.z === 22 && M.greedy.used === 8 && M.greedy.rem === 2, 'Örnek 6.6 açgözlü = (2,0,0), 22');
  T.ok(JSON.stringify(M.opt01.counts) === '[1,0,1]' && M.opt01.z === 23 && M.opt01.used === 9, 'Örnek 6.6 0-1 = (1,0,1), 23');

  // Kaba kuvvetle çapraz kontrol
  const br = bruteUnbounded(M.P);
  T.ok(br.z === 25 && br.bests.length === 1 && JSON.stringify(br.bests[0]) === '[1,2,0]', 'Örnek 6.6 brute force');

  // Saf yardımcılar
  const evOk = X.evalPack(M.P, 1, 2, 0);
  T.ok(evOk.feasible && evOk.used === 10 && evOk.rem === 0 && evOk.benefit === 25, 'evalPack optimum');
  const evOver = X.evalPack(M.P, 2, 1, 0);
  T.ok(!evOver.feasible && evOver.used === 11 && evOver.rem === -1, 'evalPack taşma');
  const tr = X.traceG(M.P, M.solG);
  T.ok(tr.rem === 0 && tr.steps.length === 3 && tr.steps[0].w === 10, 'traceG Örnek 6.6');

  // Seed 0 Adım 8 (W = 8, notlarda yok)
  const Tr = sc.turn;
  T.ok(Tr.P.W === 8 && Tr.P.notInNotes === true && Tr.sol.unique === true, 'Adım 8 seed 0 parametreleri');
  T.ok(JSON.stringify(Tr.sol.f[3]) === '[0,0,0,0,0,14,14,14,14]', 'Adım 8 seed 0 f3');
  T.ok(JSON.stringify(Tr.sol.f[2]) === '[0,0,5,5,10,14,15,19,20]', 'Adım 8 seed 0 f2');
  T.ok(JSON.stringify(Tr.sol.x[2]) === '[0,0,1,1,2,0,3,1,4]', 'Adım 8 seed 0 x2');
  T.ok(Tr.sol.f[1][8] === 21 && Tr.sol.x[1][8] === 1 && JSON.stringify(Tr.sol.counts) === '[1,0,1]', 'Adım 8 seed 0 optimum (1,0,1)=21');
  T.ok(Tr.solG.z === 21, 'Adım 8 seed 0 g(8) = 21');
  const brT = bruteUnbounded(Tr.P);
  T.ok(brT.z === 21 && brT.bests.length === 1 && JSON.stringify(brT.bests[0]) === '[1,0,1]', 'Adım 8 seed 0 brute force');

  checkAllQuestions(sc, 'seed 0');

  // Doğru şık konumları çeşitli
  const pos = [...sc.step2Q, ...sc.step7Q, ...sc.quiz].map((q) => q.ans);
  T.ok(new Set(pos).size > 1, `seed 0 doğru şık konumları çeşitli (${pos.join(',')})`);
}

// ---------------------------------------------------------------- 2) Rastgele seed'ler (varsayılan 400)
const N = +(process.argv[2] || 400);
const wCounts = {};

function verifyInstance(inst, tag, strictMain) {
  const { P, sol, solG } = inst;
  const br = bruteUnbounded(P);
  const dp = indepStageDp(P);
  const gArr = indepG(P);

  T.ok(sol.unique && dp.unique, `${tag}: tek optimum`);
  T.ok(sol.z === br.z && sol.z === dp.f1W && sol.z === solG.z && sol.z === gArr[P.W], `${tag}: z brute+dp+g eşleşir`);
  T.ok(br.bests.length === 1, `${tag}: tek optimal adet üçlüsü`);
  T.ok(JSON.stringify(sol.counts) === JSON.stringify(br.bests[0]) && JSON.stringify(sol.counts) === JSON.stringify(dp.counts), `${tag}: counts eşleşir`);
  T.ok(JSON.stringify(sol.counts) === JSON.stringify(solG.counts), `${tag}: g(w) retrace counts eşleşir`);
  T.ok(JSON.stringify(sol.f[3]) === JSON.stringify(dp.f3) && JSON.stringify(sol.x[3]) === JSON.stringify(dp.x3), `${tag}: f3/x3 eşleşir`);
  T.ok(JSON.stringify(sol.f[2]) === JSON.stringify(dp.f2) && JSON.stringify(sol.x[2]) === JSON.stringify(dp.x2), `${tag}: f2/x2 eşleşir`);
  T.ok(JSON.stringify(solG.g) === JSON.stringify(gArr), `${tag}: g(0..W) bağımsız eşleşir`);

  const ev = X.evalPack(P, sol.counts[0], sol.counts[1], sol.counts[2]);
  T.ok(ev.feasible && ev.benefit === sol.z, `${tag}: ağırlık <= W ve fayda = z`);
  T.ok(sol.counts.filter((c) => c > 0).length >= 2, `${tag}: en az 2 eşya tipi aktif`);

  if (strictMain) {
    T.ok(sol.counts[0] >= 1, `${tag}: x1 >= 1`);
    T.ok(inst.greedy.strictTop && inst.greedy.z < sol.z, `${tag}: açgözlü optimumu kaçırır`);
    T.ok(inst.opt01.z === indep01(P) && inst.opt01.z < sol.z, `${tag}: 0-1 bağımsız eşleşir ve < unbounded`);
    T.ok(inst.dA > P.w[1] && inst.dA < P.W, `${tag}: dA aralığı geçerli`);
    const tr = X.traceG(P, solG);
    const trSum = tr.steps.reduce((s, st) => s + st.bj, 0);
    T.ok(trSum === solG.z, `${tag}: traceG fayda toplamı`);
  }
}

for (let i = 1; i <= N; i++) {
  const seed = i * 7919;
  const sc = W.scenario(seed);
  const tag = `seed ${seed}`;
  T.ok(!sc.def && sc.seed === seed, `${tag}: rastgele bayrak`);
  verifyInstance(sc.main, `${tag} main`, true);
  verifyInstance(sc.turn, `${tag} turn`, false);
  T.ok(sc.turn.P.W <= 9, `${tag}: turn W <= 9`);

  wCounts[sc.main.P.W] = (wCounts[sc.main.P.W] || 0) + 1;
  checkAllQuestions(sc, tag);
  if (i <= 25) T.deterministic(seed);
}

T.ok(Object.keys(wCounts).length >= 3, `main W çeşitliliği (${JSON.stringify(wCounts)})`);
T.done(`${N} seed (W dağılımı: ${JSON.stringify(wCounts)})`);
