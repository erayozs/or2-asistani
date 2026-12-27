// Usage: node tests/walk-dp-inventory.test.js [seedCount]
// js/walks/dp-inventory.js (6.4): Örnek 6.4 sabitleri, rastgele problemlerde bütün planları sayan bağımsız çözüm, soru ve tablolar.
const T = require('./walk-kit')('6.4', ['js/drills/dp-inventory.js', 'js/walks/dp-inventory.js']);
const { W, X, ok, near } = T;

// Bağımsız: (t, i) durumundan sona kadar tüm üretim dizilerini dener. En küçük maliyet + onu veren ilk kararlar.
function brute(P, t, i) {
  if (t > P.T) return { v: 0, first: [] };
  let best = Infinity, first = [];
  for (let x = 0; x <= P.cap; x++) {
    const e = i + x - P.d[t - 1];
    if (e < 0 || e > P.store) continue;
    const v = (x ? P.K + P.c * x : 0) + P.h * e + brute(P, t + 1, e).v;
    if (v < best - 1e-9) { best = v; first = [x]; } else if (Math.abs(v - best) < 1e-9) first.push(x);
  }
  return { v: best, first };
}

function problem(M, tag) {
  for (let t = 1; t <= M.T; t++) Object.keys(M.sol.f[t]).forEach((i) => {
    const b = brute(M, t, +i);
    near(M.sol.f[t][i], b.v, 1e-9, `${tag} f${t}(${i})`);
    ok(b.first.includes(M.sol.x[t][i]), `${tag} x${t}(${i}) optimal`);
  });
  let i = M.i0, z = 0;
  M.sol.plan.forEach((x, k) => {
    const e = i + x - M.d[k];
    ok(e >= 0 && e <= M.store && x >= 0 && x <= M.cap, `${tag}: plan uygun (ay ${k + 1})`);
    ok(brute(M, k + 1, i).first.length === 1, `${tag}: optimal yol tek (ay ${k + 1})`);
    z += (x ? M.K + M.c * x : 0) + M.h * e;
    i = e;
  });
  near(z, M.sol.z, 1e-9, `${tag}: planın maliyeti = z`);
  ok(i === 0, `${tag}: sonda stok kalmaz`);
}

function questions(sc, tag) {
  const M = sc.main, U = sc.turn;
  [].concat(sc.s2Mcq, sc.s3Chal.q, sc.m3Mcq, sc.m2Mcq, sc.m1Mcq, sc.quiz).forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  T.specs(X.step4Specs(M), `${tag} adım 4`);
  T.table(X.month4Table(M), `${tag} ay 4`);
  [[3, M.targets.m3i], [2, 0], [1, 0]].forEach(([t, i]) => {
    T.table(X.stageTable(M, t, i), `${tag} ay ${t}`);
    ok(brute(M, t, i).first.length === 1, `${tag}: x${t}(${i}) sorusunun tek cevabı var`);
  });
  T.table(X.traceTable(M), `${tag} izleme`);
  T.table(X.turnM3Table(U), `${tag} sıra sende ay 3`);
  T.table(X.turnM2Table(U), `${tag} sıra sende ay 2`);
  T.table(X.turnPlanTable(U), `${tag} sıra sende plan`);
}

{ // Örnek 6.4 (s. 90–94)
  const sc = W.scenario(0), S = sc.main.sol;
  const row = (o) => [0, 1, 2, 3, 4].map((i) => o[i]).join();
  ok(row(S.f[4]) === '7,6,5,4,0', 'f4');
  ok(row(S.f[3]) === '12,10,7,6.5,6' && row(S.x[3]) === '2,5,0,0,0', 'f3, x3');
  ok(row(S.f[2]) === '16,15,14,12,10.5' && row(S.x[2]) === '5,4,3,0,0', 'f2, x2');
  ok(S.f[1][0] === 20 && S.x[1][0] === 1 && S.plan.join() === '1,5,0,4', 'f1(0) = 20, plan 1, 5, 0, 4');
  problem(sc.main, 'seed 0');
  problem(sc.turn, 'seed 0 sıra sende');
  questions(sc, 'seed 0');
}

const N = +(process.argv[2] || 300);
for (let k = 1; k <= N; k++) {
  const seed = k * 7919, sc = W.scenario(seed), tag = `seed ${seed}`;
  problem(sc.main, tag);
  problem(sc.turn, `${tag} sıra sende`);
  questions(sc, tag);
  if (k <= 25) T.deterministic(seed);
}
T.done(`${N} seed`);
