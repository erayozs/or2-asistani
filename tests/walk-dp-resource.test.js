// Usage: node tests/walk-dp-resource.test.js [seedCount]
// js/walks/dp-resource.js (6.5 DP – Resource Allocation adım adım anlatım) için:
//   1) seed 0: Örnek 6.5 (Finco) tüm f3, f2, x2, f1(6), x1(6) ve dağıtım (4, 1, 1) sabit kontrolü
//   2) seed 0 adım 8 (D = 4, notlarda yok) sabit kontrolü
//   3) evalAlloc, propCheck, combCount saf yardımcı testleri
//   4) 400 rastgele seed: bağımsız kaba kuvvet + bağımsız DP doğrulama,
//      T.specs / T.table / T.mcq, ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('6.5', ['js/drills/dp-basic.js', 'js/walks/dp-resource.js']);
const { W, X } = T;

T.ok(W.steps.length === 9, '9 adım');

// Bağımsız kaba kuvvet çözücü (tüm d1 + d2 + d3 = D üçlülerini dener)
function bruteSolve(P) {
  const D = P.D;
  let best = -Infinity;
  const bests = [];
  for (let d1 = 0; d1 <= D; d1++) {
    for (let d2 = 0; d2 <= D - d1; d2++) {
      const d3 = D - d1 - d2;
      const v = P.r[0][d1] + P.r[1][d2] + P.r[2][d3];
      if (v > best) {
        best = v;
        bests.length = 0;
        bests.push([d1, d2, d3]);
      } else if (v === best) {
        bests.push([d1, d2, d3]);
      }
    }
  }
  return { z: best, bests };
}

// Bağımsız backward DP çözücü
function indepDp(P) {
  const D = P.D;
  const f3 = P.r[2].slice();
  const f2 = [], x2 = [];
  for (let d = 0; d <= D; d++) {
    let best = -Infinity, bx = 0, ties = 0;
    for (let k = 0; k <= d; k++) {
      const v = P.r[1][k] + f3[d - k];
      if (v > best) { best = v; bx = k; ties = 1; }
      else if (v === best) ties++;
    }
    f2[d] = best;
    x2[d] = bx;
    if (ties !== 1) return { unique: false };
  }
  let best1 = -Infinity, bx1 = 0, ties1 = 0;
  for (let k = 0; k <= D; k++) {
    const v = P.r[0][k] + f2[D - k];
    if (v > best1) { best1 = v; bx1 = k; ties1 = 1; }
    else if (v === best1) ties1++;
  }
  if (ties1 !== 1) return { unique: false };
  const a1 = bx1, a2 = x2[D - a1], a3 = D - a1 - a2;
  return { unique: true, f3, f2, x2, f1D: best1, x1D: bx1, alloc: [a1, a2, a3] };
}

function checkAllQuestions(sc, tag) {
  T.mcq(sc.step2Q, `${tag} step2Q`);
  T.ok(sc.step3Q.length === 2, `${tag} step3Q sayısı`);
  sc.step3Q.forEach((q, i) => T.mcq(q, `${tag} step3Q[${i}]`));
  T.mcq(sc.step5Q, `${tag} step5Q`);
  T.ok(sc.genQ.length === 4, `${tag} genQ sayısı`);
  sc.genQ.forEach((q, i) => T.mcq(q, `${tag} genQ[${i}]`));
  T.ok(sc.quiz.length === 5, `${tag} quiz sayısı`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz[${i}]`));

  const M = sc.main;
  T.specs(X.stage3Specs(M.P, M.sol), `${tag} stage3`);
  T.table(X.stage2TableSpec(M.P, M.sol, 3), `${tag} stage2Table`);
  T.specs(X.stage2Specs(M.P, M.sol, 3), `${tag} stage2`);
  T.table(X.stage1TableSpec(M.P, M.sol), `${tag} stage1Table`);
  T.specs(X.stage1Specs(M.P, M.sol), `${tag} stage1`);
  T.specs(X.retraceSpecs(M.P, M.sol), `${tag} retrace`);

  const Tr = sc.turn;
  T.table(X.turnTableSpec(Tr), `${tag} turnTable`);
  T.specs(X.turnStage1Specs(Tr), `${tag} turnStage1`);
  T.specs(X.turnRetraceSpecs(Tr), `${tag} turnRetrace`);
}

// ---------------------------------------------------------------- 1) Seed 0: Örnek 6.5 (Finco) sabit kontrol
{
  const sc = W.scenario(0);
  const M = sc.main;
  T.ok(M.P.D === 6 && M.P.notes === true, 'Finco D = 6');
  T.ok(JSON.stringify(M.P.r[0]) === JSON.stringify([0, 9, 16, 23, 30, 37, 44]), 'Finco r1');
  T.ok(JSON.stringify(M.P.r[1]) === JSON.stringify([0, 10, 13, 16, 19, 22, 25]), 'Finco r2');
  T.ok(JSON.stringify(M.P.r[2]) === JSON.stringify([0, 9, 13, 17, 21, 25, 29]), 'Finco r3');
  T.ok(JSON.stringify(M.sol.f[3]) === JSON.stringify([0, 9, 13, 17, 21, 25, 29]), 'Finco f3');
  T.ok(JSON.stringify(M.sol.f[2]) === JSON.stringify([0, 10, 19, 23, 27, 31, 35]), 'Finco f2');
  T.ok(JSON.stringify(M.sol.x[2]) === JSON.stringify([0, 1, 1, 1, 1, 1, 1]), 'Finco x2');
  T.ok(M.sol.f[1][6] === 49 && M.sol.x[1][6] === 4, 'Finco f1(6) = 49, x1(6) = 4');
  T.ok(JSON.stringify(M.sol.alloc) === JSON.stringify([4, 1, 1]) && M.sol.z === 49, 'Finco dağıtım (4, 1, 1)');
  T.ok(M.sol.unique === true, 'Finco tek optimum');

  // Kaba kuvvetle çapraz kontrol
  const br = bruteSolve(M.P);
  T.ok(br.z === 49 && br.bests.length === 1 && JSON.stringify(br.bests[0]) === '[4,1,1]', 'Finco brute force eşleşir');

  // Nottaki orantısızlık kontrolü: r1(2) = 16 != 2*r1(1) = 18
  const pc = X.propCheck(M.P, 0, 2);
  T.ok(pc.actual === 16 && pc.prop === 18 && !pc.proportional, 'Finco r1(2) = 16 != 18');
  const pc1 = X.propCheck(M.P, 0, 1);
  T.ok(pc1.actual === 9 && pc1.prop === 9 && pc1.proportional, 'd = 1 çakışır');

  // evalAlloc ve combCount
  const evOpt = X.evalAlloc(M.P, 4, 1, 1);
  T.ok(evOpt.valid && evOpt.r1 === 30 && evOpt.r2 === 10 && evOpt.r3 === 9 && evOpt.total === 49, 'evalAlloc optimum');
  const evBad = X.evalAlloc(M.P, 4, 2, 1);
  T.ok(!evBad.valid && evBad.sum === 7, 'evalAlloc bütçe aşımı');
  T.ok(X.combCount(6) === 28 && X.combCount(5) === 21 && X.combCount(4) === 15, 'combCount');
  T.ok(X.GEN651_ROWS.length === 4, '6.5.1 4 uygulama');

  // Seed 0 Adım 8 (notlarda yok, D = 4)
  const Tr = sc.turn;
  T.ok(Tr.P.D === 4 && Tr.P.notInNotes === true && Tr.sol.unique === true, 'Adım 8 seed 0 parametreleri');
  T.ok(JSON.stringify(Tr.sol.f[3]) === JSON.stringify([0, 8, 12, 16, 19]), 'Adım 8 seed 0 f3');
  T.ok(JSON.stringify(Tr.sol.f[2]) === JSON.stringify([0, 8, 15, 22, 26]), 'Adım 8 seed 0 f2');
  T.ok(JSON.stringify(Tr.sol.x[2]) === JSON.stringify([0, 0, 1, 2, 2]), 'Adım 8 seed 0 x2');
  T.ok(Tr.sol.f[1][4] === 31 && Tr.sol.x[1][4] === 1, 'Adım 8 seed 0 f1(4) = 31, x1(4) = 1');
  T.ok(JSON.stringify(Tr.sol.alloc) === JSON.stringify([1, 2, 1]), 'Adım 8 seed 0 dağıtım (1, 2, 1)');
  const brT = bruteSolve(Tr.P);
  T.ok(brT.z === 31 && brT.bests.length === 1 && JSON.stringify(brT.bests[0]) === '[1,2,1]', 'Adım 8 seed 0 brute force');

  checkAllQuestions(sc, 'seed 0');

  // Doğru şık konumları çeşitli
  const pos = [sc.step2Q, ...sc.step3Q, sc.step5Q, ...sc.genQ, ...sc.quiz].map((q) => q.ans);
  T.ok(new Set(pos).size > 1, `seed 0 doğru şık konumları çeşitli (${pos.join(',')})`);
}

// ---------------------------------------------------------------- 2) Rastgele seed'ler (varsayılan 400)
const N = +(process.argv[2] || 400);
let d5 = 0, d6 = 0, turnAff = 0, turnTab = 0;

function verifyInstance(inst, tag, requireNonProp) {
  const { P, sol } = inst;
  const br = bruteSolve(P);
  const dp = indepDp(P);
  T.ok(sol.unique && dp.unique, `${tag}: tek optimum`);
  T.ok(sol.z === br.z && sol.z === dp.f1D, `${tag}: z brute+dp eşleşir`);
  T.ok(br.bests.length === 1, `${tag}: tek optimal dağıtım`);
  T.ok(JSON.stringify(sol.alloc) === JSON.stringify(br.bests[0]) && JSON.stringify(sol.alloc) === JSON.stringify(dp.alloc), `${tag}: alloc eşleşir`);
  T.ok(JSON.stringify(sol.f[3]) === JSON.stringify(dp.f3), `${tag}: f3 eşleşir`);
  T.ok(JSON.stringify(sol.f[2]) === JSON.stringify(dp.f2), `${tag}: f2 eşleşir`);
  T.ok(JSON.stringify(sol.x[2]) === JSON.stringify(dp.x2), `${tag}: x2 eşleşir`);
  const [a1, a2, a3] = sol.alloc;
  T.ok(a1 + a2 + a3 === P.D, `${tag}: toplam bütçe = D`);
  T.ok(P.r[0][a1] + P.r[1][a2] + P.r[2][a3] === sol.z, `${tag}: getiri toplamı = z`);
  T.ok(sol.alloc.filter((a) => a > 0).length >= 2, `${tag}: en az 2 yatırım aktif`);
  if (requireNonProp) {
    T.ok(P.r[0][2] !== 2 * P.r[0][1], `${tag}: r1 orantısız`);
  }
}

for (let i = 1; i <= N; i++) {
  const seed = i * 7919;
  const sc = W.scenario(seed);
  const tag = `seed ${seed}`;
  T.ok(!sc.def && sc.seed === seed, `${tag}: rastgele bayrak`);
  verifyInstance(sc.main, `${tag} main`, true);
  verifyInstance(sc.turn, `${tag} turn`, false);
  T.ok(sc.turn.P.D === 4, `${tag}: turn D = 4`);

  if (sc.main.P.D === 5) d5++; else if (sc.main.P.D === 6) d6++;
  if (sc.turn.P.affine) turnAff++; else turnTab++;

  checkAllQuestions(sc, tag);
  if (i <= 25) T.deterministic(seed);
}

T.ok(d5 > 0 && d6 > 0, `main D çeşitliliği (D5=${d5}, D6=${d6})`);
T.ok(turnAff > 0 && turnTab > 0, `turn affine/tablo çeşitliliği (aff=${turnAff}, tab=${turnTab})`);
T.done(`${N} seed (D5=${d5}, D6=${d6}, turnAff=${turnAff}, turnTab=${turnTab})`);
