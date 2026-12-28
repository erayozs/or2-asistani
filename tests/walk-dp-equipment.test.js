// Usage: node tests/walk-dp-equipment.test.js [seedCount]
// js/walks/dp-equipment.js (6.6): Örnek 6.7 sabitleri, rastgele problemlerde tüm yolları sayan bağımsız doğrulama, soru ve tablolar.
const T = require('./walk-kit')('6.6', ['js/drills/dp-inventory.js', 'js/walks/dp-equipment.js']);
const { W, X, ok, near } = T;

// Bağımsız kaba kuvvet: t anından T anına tüm 1..L yıllık zincirleri dener.
function brute(P, t) {
  if (t === P.T) return { v: 0, first: [], paths: [[P.T]] };
  let best = Infinity, first = [], paths = [];
  for (let k = 1; k <= P.L && t + k <= P.T; k++) {
    let mSum = 0;
    for (let i = 0; i < k; i++) mSum += P.m[i];
    const c = P.p + mSum - P.s[k - 1];
    const sub = brute(P, t + k);
    const v = c + sub.v;
    if (v < best - 1e-9) {
      best = v;
      first = [t + k];
      paths = sub.paths.map((q) => [t].concat(q));
    } else if (Math.abs(v - best) < 1e-9) {
      first.push(t + k);
      paths.push(...sub.paths.map((q) => [t].concat(q)));
    }
  }
  return { v: best, first, paths };
}

function problem(M, tag) {
  for (let k = 1; k <= M.L; k++) {
    let mSum = 0;
    for (let i = 0; i < k; i++) mSum += M.m[i];
    near(M.cs[k - 1], M.p + mSum - M.s[k - 1], 1e-9, `${tag} c0${k}`);
    ok(M.cs[k - 1] > 0, `${tag} c0${k} > 0`);
  }
  near(M.sol.g[M.T], 0, 1e-9, `${tag} g(${M.T}) = 0`);
  for (let t = 0; t < M.T; t++) {
    const b = brute(M, t);
    near(M.sol.g[t], b.v, 1e-9, `${tag} g(${t})`);
    ok(M.sol.ties[t].join(',') === b.first.join(','), `${tag} ties[${t}]: ${M.sol.ties[t]} vs ${b.first}`);
  }
  const b0 = brute(M, 0);
  const gotKeys = M.optPolicies.map((p) => p.join('-')).sort();
  const expKeys = b0.paths.map((p) => p.join('-')).sort();
  ok(gotKeys.join('|') === expKeys.join('|'), `${tag} tüm optimal politikalar: ${gotKeys.join(', ')}`);
  M.optPolicies.forEach((p) => {
    const ev = X.evalPolicy(M, p, M.sol.z);
    ok(ev.valid && ev.complete && ev.optimal, `${tag} optimal politika geçerli: ${p.join('-')}`);
  });
  ok(M.sol.z < M.yearlyCost, `${tag} optimal < her yıl değiştirme`);
}

function questions(sc, tag) {
  const M = sc.main, U = sc.turn;
  [].concat(sc.s3Mcq, sc.s4Mcq, sc.s5G3Mcq, sc.s5G2Mcq, sc.s6TieMcq, sc.quiz).forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  T.specs(X.step2Specs(M), `${tag} adım 2`);
  T.specs(X.step5G4Spec(M), `${tag} adım 5 g(4)`);
  [3, 2, 1, 0].forEach((t) => T.table(X.stageTable(M, t), `${tag} tablo t=${t}`));
  ok(M.sol.ties[3].length === 1 && M.sol.ties[2].length === 1, `${tag} adım 5 kararları tekil`);
  ok(M.sol.ties[1].length >= 2 || M.sol.ties[0].length >= 2, `${tag} adım 6 eşitlik içerir`);
  T.table(X.turnCTable(U), `${tag} sıra sende c`);
  T.table(X.turnGTable(U), `${tag} sıra sende g`);
  ok(sc.turnChoices.length >= 3, `${tag} sıra sende politika şıkları`);
  ok(new Set(sc.turnChoices.map((c) => c.label)).size === sc.turnChoices.length, `${tag} sıra sende şıklar benzersiz`);
  ok(sc.turnChoices.filter((c) => c.correct).length === U.optPolicies.length, `${tag} tüm optimal politikalar kabul edilir`);
  sc.turnChoices.forEach((c) => ok(c.correct === (c.v === U.sol.z), `${tag} politika doğruluğu: ${c.label}`));
}

{ // Örnek 6.7 (ders notu s. 102–104)
  const sc = W.scenario(0), M = sc.main, S = M.sol;
  ok(M.cs.join() === '260,540,760', 'c = 260, 540, 760');
  ok([5, 4, 3, 2, 1, 0].map((t) => S.g[t]).join() === '0,260,520,760,1020,1280', 'g(5..0) = 0,260,520,760,1020,1280');
  ok(S.ties[4].join() === '5' && S.ties[3].join() === '4' && S.ties[2].join() === '5', 'x*(4)=5, x*(3)=4, x*(2)=5');
  ok(S.ties[1].join() === '2,4' && S.ties[0].join() === '1,3', 'g(1) tie 2,4 ve g(0) tie 1,3');
  const trades = M.optPolicies.map((p) => p.slice(1).join('-')).sort().join(',');
  ok(trades === '1-2-5,1-4-5,3-4-5', 'optimal politikalar: 1-2-5, 1-4-5, 3-4-5');
  problem(M, 'seed 0');
  problem(sc.turn, 'seed 0 sıra sende');
  questions(sc, 'seed 0');
  T.deterministic(0);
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
