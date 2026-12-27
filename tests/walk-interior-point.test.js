// Usage: node tests/walk-interior-point.test.js [seedCount]
// js/walks/interior-point.js (5.0): Örnek 5.1'in ilk iterasyonu, rastgele LP'lerde P matrisini açıkça kuran bağımsız hesap, soru ve tablolar.
const T = require('./walk-kit')('5.0', ['js/walks/interior-point.js']);
const { W, X, ok, near } = T;

function problem(M, tag) {
  const D = M.x0, At = M.A.map((a, i) => a * D[i]), ct = M.c.map((c, i) => c * D[i]), S = M.step1;
  near(M.A.reduce((s, a, i) => s + a * D[i], 0), M.b, 1e-9, `${tag}: x0 kısıtı sağlar`);
  ok(D.every((v) => v > 0), `${tag}: x0 interior`);
  const aa = At.reduce((s, a) => s + a * a, 0);
  const P = At.map((a, i) => At.map((b, j) => (i === j ? 1 : 0) - (a * b) / aa)); // P = I − Ãᵀ(ÃÃᵀ)⁻¹Ã
  const cp = P.map((r) => (M.sense === 'max' ? 1 : -1) * r.reduce((s, v, j) => s + v * ct[j], 0));
  const v = Math.max(...cp.filter((q) => q < 0).map(Math.abs));
  const x = cp.map((q, i) => D[i] * (1 + (0.8 / v) * q));
  cp.forEach((q, i) => near(S.cp[i], q, 1e-8, `${tag}: c_p[${i}]`));
  near(S.v, v, 1e-8, `${tag}: v`);
  x.forEach((q, i) => near(S.xNew[i], q, 1e-8, `${tag}: x yeni[${i}]`));
  near(Math.min(...S.xTilde), 0.2, 1e-9, `${tag}: en çok azalan bileşen 1 − α = 0.2 olur`);
  near(M.A.reduce((s, a, i) => s + a * x[i], 0), M.b, 1e-8, `${tag}: yeni nokta kısıtı sağlar`);
  const z = (p) => p.reduce((s, q, i) => s + q * M.c[i], 0), up = M.sense === 'max' ? 1 : -1;
  near(S.z0, z(D), 1e-8, `${tag}: z0`);
  near(S.z1, z(x), 1e-8, `${tag}: z1`);
  ok(up * (z(x) - z(D)) > 0, `${tag}: amaç iyileşir`);
  const V = [0, 1, 2].filter((i) => M.A[i] > 0).map((i) => [0, 1, 2].map((j) => (i === j ? M.b / M.A[i] : 0)));
  const best = V.reduce((a, b) => (up * (z(b) - z(a)) > 1e-9 ? b : a));
  near(M.opt.z, z(best), 1e-8, `${tag}: optimum z`);
  M.opt.x.forEach((q, i) => near(q, best[i], 1e-8, `${tag}: optimum x[${i}]`));
}

function questions(sc, tag) {
  const M = sc.main, U = sc.turn;
  [].concat(sc.s1q, sc.s2q, sc.s4q, sc.s7q, sc.s8SignQ, sc.quiz).forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  T.table(X.step5TableSpec(M), `${tag} adım 5`);
  T.specs(X.step6ScalarSpecs(M), `${tag} adım 6`);
  T.table(X.step6CpTableSpec(M), `${tag} adım 6 c_p`);
  T.specs([X.step6VSpec(M)], `${tag} adım 6 v`);
  T.table(X.step6UpdateTableSpec(M), `${tag} adım 6 yeni nokta`);
  T.table(X.step8TableSpec(U), `${tag} adım 8`);
  T.specs(X.step8Specs(U), `${tag} adım 8`);
}

{ // Örnek 5.1 (s. 82; ilk iterasyon notlarda yok, formüllerle hesaplandı)
  const sc = W.scenario(0), M = sc.main, S = M.step1;
  ok(M.A.join() === '0.5,1,1' && M.b === 3 && M.c.join() === '90,150,0' && M.x0.join() === '1,0.5,2', 'Örnek 5.1 verileri');
  [[S.aa, 4.5], [S.ac, 82.5], [S.lam, 18.3333], [S.cp[0], 80.8333], [S.cp[1], 65.8333], [S.cp[2], -36.6667], [S.v, 36.6667],
    [S.xTilde[0], 2.7636], [S.xTilde[1], 2.4364], [S.xTilde[2], 0.2], [S.xNew[0], 2.7636], [S.xNew[1], 1.2182], [S.xNew[2], 0.4], [S.z0, 165], [S.z1, 431.4545]]
    .forEach(([a, b], i) => near(a, b, 6e-5, `Örnek 5.1 değer ${i + 1}`));
  ok(M.opt.x.join() === '6,0,0' && M.opt.z === 540, 'Örnek 5.1 optimum');
  problem(M, 'seed 0');
  problem(sc.turn, 'seed 0 sıra sende');
  questions(sc, 'seed 0');
  T.table(X.step3TableSpec(), 'adım 3');
}

const N = +(process.argv[2] || 300);
const clean = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;
for (let k = 1; k <= N; k++) {
  const seed = k * 7919, sc = W.scenario(seed), tag = `seed ${seed}`;
  [sc.main, sc.turn].forEach((M, i) => {
    problem(M, `${tag} ${i ? 'sıra sende' : 'ana'}`);
    ok([].concat(M.step1.At, M.step1.ct, M.step1.cp, M.step1.v, M.step1.xNew).every(clean), `${tag}: değerler en çok 2 ondalık`);
  });
  questions(sc, tag);
  if (k <= 25) T.deterministic(seed);
}
T.done(`${N} seed`);
