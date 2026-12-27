// Usage: node tests/walk-dp-network.test.js [seedCount]
// js/walks/dp-network.js (6.2): Joe Cougar (Örnek 6.3) sabitleri, rastgele ağlarda bütün yolları sayan bağımsız çözüm, soru ve tablolar.
const T = require('./walk-kit')('6.2', ['js/drills/dp-basic.js', 'js/walks/dp-network.js']);
const { W, X, ok } = T;

function allPaths(P, i) { // i düğümünden sona tüm yollar
  if (i === P.n) return [{ p: [i], len: 0 }];
  return Object.keys(P.c[i]).flatMap((j) => allPaths(P, +j).map((q) => ({ p: [i].concat(q.p), len: P.c[i][j] + q.len })));
}
function greedy(P) {
  const p = [1]; let len = 0;
  while (p[p.length - 1] !== P.n) {
    const c = P.c[p[p.length - 1]], j = Object.keys(c).reduce((a, b) => (c[b] < c[a] ? b : a));
    len += c[j]; p.push(+j);
  }
  return { p, len };
}
const full = (P, path) => (path[path.length - 1] === P.n ? path : path.concat(P.n));

function network(M, tag) {
  const { P, sol } = M;
  Object.keys(P.c).forEach((i) => ok(sol.f[i] === Math.min(...allPaths(P, +i).map((q) => q.len)), `${tag}: f(${i})`));
  const all = allPaths(P, 1).sort((a, b) => a.len - b.len);
  ok(all.length < 2 || all[0].len < all[1].len, `${tag}: en kısa yol tek`);
  ok(full(P, sol.path).join() === all[0].p.join(), `${tag}: yol`);
  const g = greedy(P);
  ok(full(P, M.greedy.path).join() === g.p.join() && M.greedy.len === g.len, `${tag}: açgözlü yol`);
}

function questions(sc, tag) {
  [].concat(sc.greedyQ, sc.conceptQ, sc.optQ, sc.quiz).forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  const M = sc.main, U = sc.turn;
  T.table(X.stage4Table(M), `${tag} son stage`);
  T.table(X.stageTable(M.P, M.sol, 2, 'full'), `${tag} stage 3`);
  T.table(X.stageTable(M.P, M.sol, 1, 'compact'), `${tag} stage 2`);
  T.table(X.stage1Table(M.P, M.sol), `${tag} stage 1`);
  T.specs(X.stage1Specs(M.P, M.sol), `${tag} stage 1`);
  T.table(X.stage4Table(U), `${tag} sıra sende son stage`);
  T.table(X.stageTable(U.P, U.sol, 1, 'full'), `${tag} sıra sende stage 2`);
  T.specs(X.stage1Specs(U.P, U.sol), `${tag} sıra sende stage 1`);
}

{ // Örnek 6.3 (s. 84–88)
  const sc = W.scenario(0), f = sc.main.sol.f;
  ok([8, 9, 5, 6, 7, 2, 3, 4, 1].map((i) => f[i]).join() === '1030,1390,1640,1570,1660,2320,2220,2150,2870', 'Joe Cougar f değerleri');
  ok(full(sc.main.P, sc.main.sol.path).join() === '1,2,5,8,10', 'Joe Cougar yolu');
  network(sc.main, 'seed 0');
  network(sc.counter, 'açgözlü örneği');
  ok(sc.counter.greedy.len > sc.counter.sol.f[1], 'açgözlü örneğinde açgözlü yol daha uzun');
  network(sc.turn, 'seed 0 sıra sende');
  questions(sc, 'seed 0');
  T.specs([X.effSpec()], 'verim sorusu');
}

const N = +(process.argv[2] || 300);
for (let k = 1; k <= N; k++) {
  const seed = k * 7919, sc = W.scenario(seed), tag = `seed ${seed}`;
  network(sc.main, tag);
  network(sc.turn, `${tag} sıra sende`);
  questions(sc, tag);
  if (k <= 25) T.deterministic(seed);
}
T.done(`${N} seed`);
