// Usage: node tests/walk-kkt.test.js [seedCount]
// js/walks/kkt.js (4.7.2): Örnek 4.24 sabitleri, rastgele problemlerde her case'i ayrıca çözen Gauss eleme + örneklemeyle optimallik, sorular.
const T = require('./walk-kit')('4.7.2', ['js/drills/nlp-calc.js', 'js/drills/nlp-constrained.js', 'js/walks/kkt.js']);
const { OR, W, X, ok, near } = T;

function solve(A, b) { // Gauss–Jordan; tekilse null
  const n = b.length, M = A.map((r, i) => r.concat(b[i]));
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let i = 0; i < n; i++) if (i !== c) { const f = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}

function problem(M, tag) {
  const n = M.c.length, m = M.b.length;
  const f = (x) => (M.c0 || 0) + x.reduce((s, xi, i) => s + M.c[i] * xi + 0.5 * xi * M.H[i].reduce((q, h, j) => q + h * x[j], 0), 0);
  const slack = (x, i) => (M.types[i] === '≤' ? 1 : -1) * (M.b[i] - M.A[i].reduce((s, a, j) => s + a * x[j], 0));
  let kkt = 0;
  M.cases.forEach((cs) => {
    const act = cs.act, sz = n + act.length;
    // bilinmeyenler (x, aktif λ): Hx − Σ λ∇g = −c ve aktif kısıtlar eşitlik
    const A = [], b = [];
    for (let i = 0; i < n; i++) { A.push(M.H[i].concat(act.map((k) => -M.A[k][i]))); b.push(-M.c[i]); }
    act.forEach((k) => { A.push(M.A[k].concat(act.map(() => 0))); b.push(M.b[k]); });
    const s = solve(A, b);
    const name = `${tag} case {${act.map((k) => k + 1).join()}}`;
    if (!s) { ok(cs.status !== 'unique' || !cs.kkt, `${name}: tekil sistem KKT sayılmaz`); return; }
    ok(cs.status === 'unique' && s.length === sz, `${name}: çözülebilir`);
    s.slice(0, n).forEach((v, i) => near(cs.x[i], v, 1e-7, `${name} x${i + 1}`));
    const lam = Array(m).fill(0);
    act.forEach((k, i) => { lam[k] = s[n + i]; });
    lam.forEach((v, i) => near(cs.lam[i], v, 1e-7, `${name} λ${i + 1}`));
    // işaret kuralı (s. 77): max/≤ ve min/≥ ⇒ λ ≥ 0; max/≥ ve min/≤ ⇒ λ ≤ 0
    const signOk = lam.every((v, i) => ((M.sense === 'max') === (M.types[i] === '≤') ? v >= -1e-9 : v <= 1e-9));
    const primOk = M.b.every((_, i) => slack(cs.x, i) >= -1e-9);
    ok(cs.kkt === (signOk && primOk), `${name}: KKT kararı`);
    if (cs.kkt) kkt++;
  });
  ok(kkt === 1 && M.cases[M.winIdx].kkt, `${tag}: tam bir case KKT'yi sağlar`);
  const best = M.cases[M.winIdx].x, z = f(best), r = OR.rng(12345);
  near(M.z, z, 1e-7, `${tag}: z*`);
  for (let k = 0; k < 400; k++) {
    const y = best.map((v) => v + (r.int(-600, 600) / 100) * (k % 2 ? 1 : 0.1));
    if (!M.b.every((_, i) => slack(y, i) >= 0)) continue;
    ok(M.sense === 'max' ? f(y) <= z + 1e-9 : f(y) >= z - 1e-9, `${tag}: uygun hiçbir nokta daha iyi değil`);
  }
}

function questions(sc, tag) {
  const M = sc.main, U = sc.turn;
  [].concat(sc.s1q, sc.s3q, sc.s4qs, sc.s5qs, sc.s6qs, sc.s7q, sc.s8SignQ, sc.s8CaseQ, sc.quiz).forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  T.specs(X.step5NumSpecs(M), `${tag} adım 5`);
  T.table(X.step6HessTable(M), `${tag} adım 6`);
  T.specs([X.step7SpecsAndMcq(OR.rng(1), M).qNum], `${tag} adım 7`);
  T.specs(X.step8NumSpecs(U), `${tag} adım 8`);
}

{ // Örnek 4.24 (s. 78–79)
  const sc = W.scenario(0), C = sc.main.cases, by = (k) => C.find((c) => c.act.join() === k);
  ok(by('').status === 'none', 'Case 1: gradient denklemi tutmaz');
  near(by('1').lam[1], -10, 1e-9, 'Case 2: λ2 = −10');
  ok(by('0').x.join() === '8.5,8.75,17.25' && by('0').lam.join() === '10,0' && by('0').kkt, 'Case 3 optimal');
  [[by('0,1').x[0], 10.3333], [by('0,1').x[1], 9.6667], [by('0,1').x[2], 20], [by('0,1').lam[0], 6.3333], [by('0,1').lam[1], -3.6667]].forEach(([a, b], i) => near(a, b, 6e-5, `Case 4 değer ${i + 1}`));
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
