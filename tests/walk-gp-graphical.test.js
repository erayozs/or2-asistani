// Usage: node tests/walk-gp-graphical.test.js [seedCount]
// js/walks/gp-graphical.js (3.2.1 Preemptive GP · Grafik Çözüm) testi:
//   1) seed 0: Beaver Creek (ders notu s. 50–52) sabit kontrol sayıları + öncelik takasları + adım 8
//   2) saf yardımcılar: evalGoal, lexCompare, plotBounds, regionPoly, discardedHalf
//   3) 300+ rastgele seed: bağımsız sıralı LP (OR.lp / lexLP) doğrulaması, T.mcq / T.table / T.specs,
//      ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('3.2.1', ['js/drills/goal-prog.js', 'js/walks/gp-graphical.js']);
const { OR, W, X } = T;

T.ok(W.steps.length === 9, '3.2.1 9 adım');

// Bağımsız doğrulayıcı: sıralı (lexicographic) LP çözümü — OR.lp.solve (köşe taraması) üzerinden
function indepLexLP(goals, prio) {
  const m = goals.length;
  const N = 2 + 2 * m;
  const A = [], b = [], sense = [];
  goals.forEach((G, i) => {
    const r = Array(N).fill(0);
    r[0] = G.a[0];
    r[1] = G.a[1];
    r[2 + 2 * i] = 1;
    r[3 + 2 * i] = -1;
    A.push(r); b.push(G.t); sense.push('=');
  });
  // Sınırlı arama kutusu (lexSolve'daki BOX=1000 ile tutarlı, fakat tamamen bağımsız LP çözücüsü)
  const rX = Array(N).fill(0); rX[0] = 1; A.push(rX); b.push(1000); sense.push('<=');
  const rY = Array(N).fill(0); rY[1] = 1; A.push(rY); b.push(1000); sense.push('<=');
  const devs = [];
  let res = null;
  for (let k = 0; k < prio.length; k++) {
    const p = prio[k];
    const c = Array(N).fill(0);
    c[2 + 2 * p.g + (p.side === '-' ? 0 : 1)] = -1;
    res = OR.lp.solve({ c, A, b, sense });
    if (res.status !== 'optimal') return null;
    const v = res.z.neg();
    devs.push(v.toNumber());
    A.push(c.map((x) => -x));
    b.push(v);
    sense.push('=');
  }
  const uniq = new Set(res.optima.map((o) => o[0].key() + ',' + o[1].key()));
  return {
    opt: [res.x[0].toNumber(), res.x[1].toNumber()],
    devs,
    unique: uniq.size === 1,
  };
}

function checkSolvedAgainstLP(S, tag) {
  const lp = indepLexLP(S.goals, S.prio);
  T.ok(!!lp && lp.unique, `${tag}: bağımsız LP tekil optimum`);
  if (!lp) return;
  T.near(S.opt[0], lp.opt[0], 1e-6, `${tag}: opt x1`);
  T.near(S.opt[1], lp.opt[1], 1e-6, `${tag}: opt x2`);
  S.steps.forEach((st, k) => {
    T.near(st.dev, lp.devs[k], 1e-6, `${tag}: P${k + 1} dev`);
    T.ok(OR.F(st.dev).isNice(2), `${tag}: P${k + 1} dev <= 2 ondalık`);
  });
  T.ok(OR.F(S.opt[0]).isNice(2) && OR.F(S.opt[1]).isNice(2), `${tag}: opt <= 2 ondalık`);
}

function checkAllQuestions(sc, tag) {
  T.ok(sc.lexRounds.length === 4, `${tag}: 4 lexicographic tur`);
  sc.lexRounds.forEach((rd, i) => {
    T.mcq(rd.q, `${tag} s1 tur ${i + 1}`);
    const cmp = X.lexCompare(rd.A, rd.B);
    T.ok(cmp.winner === rd.winner && cmp.decider === rd.decider, `${tag} s1 tur ${i + 1} lexCompare tutarlı`);
  });
  T.mcq(sc.s2q, `${tag} s2`);
  T.mcq(sc.s3q.mcq, `${tag} s3`);
  T.mcq(sc.s4q2.mcq, `${tag} s4 P2`);
  T.mcq(sc.s4q3.mcq, `${tag} s4 P3`);
  T.table(sc.s5t, `${tag} s5 tablo`);
  T.mcq(sc.s5q, `${tag} s5 opt`);
  T.table(sc.s6t, `${tag} s6 tablo`);
  T.mcq(sc.s6q, `${tag} s6 yorum`);
  T.mcq(sc.s7q, `${tag} s7 sıra`);
  sc.s8m.pre.forEach((p, i) => T.mcq(p.mcq, `${tag} s8 P${i + 1}`));
  T.mcq(sc.s8m.metQ, `${tag} s8 met`);
  T.specs(sc.s8n, `${tag} s8 sayı`);
  T.ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz ${i + 1}`));
}

// ---------------------------------------------------------------- 1) Ders notu: Beaver Creek (seed 0)
{
  const sc = W.scenario(0);
  T.ok(sc.def && sc.seed === 0, 'seed 0 = ders notu');
  const M = sc.main;
  T.ok(M.notes === true, 'Beaver Creek notes bayrağı');
  T.ok(M.goals.length === 3 && M.prio.length === 4, 'Beaver Creek 3 hedef, 4 öncelik');
  T.ok(M.steps[0].met && M.steps[1].met && M.steps[2].met && !M.steps[3].met, 'Beaver Creek P1-P3 karşılanır, P4 karşılanmaz');

  // Üçgen köşeleri: A(0, 32), B(0, 40), C(15, 20)
  const expCorners = [
    { name: 'A', x: 0, y: 32, lhs: 64, d1p: 24 },
    { name: 'B', x: 0, y: 40, lhs: 80, d1p: 40 },
    { name: 'C', x: 15, y: 20, lhs: 55, d1p: 15 },
  ];
  T.ok(M.corners.length === 3, 'Beaver Creek P1-P3 sonrası üçgen (3 köşe)');
  expCorners.forEach((e, i) => {
    const c = M.corners[i];
    T.ok(c.name === e.name, `köşe ${e.name} adı`);
    T.near(c.p[0], e.x, 1e-9, `köşe ${e.name} x1`);
    T.near(c.p[1], e.y, 1e-9, `köşe ${e.name} x2`);
    const ev = X.evalGoal(M.goals[0], c.p[0], c.p[1]);
    T.near(ev.lhs, e.lhs, 1e-9, `köşe ${e.name} x1+2x2`);
    T.near(ev.dp, e.d1p, 1e-9, `köşe ${e.name} d1+`);
    T.near(ev.dm, 0, 1e-9, `köşe ${e.name} d1- = 0`);
  });

  // Optimal çözüm: x = (15, 20), d1+ = 15, diğer tüm sapmalar 0
  T.near(M.opt[0], 15, 1e-9, 'Beaver Creek opt x1 = 15');
  T.near(M.opt[1], 20, 1e-9, 'Beaver Creek opt x2 = 20');
  T.near(M.steps[3].dev, 15, 1e-9, 'Beaver Creek d1+ = 15');
  const evs = X.evalAllGoals(M.goals, 15, 20);
  T.near(evs[0].dm, 0, 1e-9, 'BC d1- = 0');
  T.near(evs[0].dp, 15, 1e-9, 'BC d1+ = 15');
  T.near(evs[1].dm, 0, 1e-9, 'BC d2- = 0');
  T.near(evs[1].dp, 0, 1e-9, 'BC d2+ = 0');
  T.near(evs[2].dm, 0, 1e-9, 'BC d3- = 0');
  T.near(evs[2].dp, 0, 1e-9, 'BC d3+ = 0');

  // Bağımsız LP kontrolü: orijinal + iki takas (P3<->P4 ve P2<->P4)
  checkSolvedAgainstLP(M, 'BC orijinal');
  T.ok(M.swaps.length === 3, 'BC 3 sıralama (orijinal + 2 takas)');
  T.near(M.swaps[1].solved.opt[0], 40, 1e-9, 'BC P3<->P4 opt x1 = 40');
  T.near(M.swaps[1].solved.opt[1], 0, 1e-9, 'BC P3<->P4 opt x2 = 0');
  T.near(M.swaps[1].solved.steps[3].dev, 40, 1e-9, 'BC P3<->P4 d3+ = 40');
  T.near(M.swaps[2].solved.opt[0], 24, 1e-9, 'BC P2<->P4 opt x1 = 24');
  T.near(M.swaps[2].solved.opt[1], 8, 1e-9, 'BC P2<->P4 opt x2 = 8');
  T.near(M.swaps[2].solved.steps[3].dev, 240, 1e-9, 'BC P2<->P4 d2- = 240');
  checkSolvedAgainstLP(M.swaps[1].solved, 'BC P3<->P4');
  checkSolvedAgainstLP(M.swaps[2].solved, 'BC P2<->P4');

  // Adım 8 seed 0: genGraphical(33) => (5, 5.5), d2+ = 23
  T.near(sc.turn.opt[0], 5, 1e-9, 'seed 0 turn x1 = 5');
  T.near(sc.turn.opt[1], 5.5, 1e-9, 'seed 0 turn x2 = 5.5');
  T.near(sc.turn.steps[2].dev, 23, 1e-9, 'seed 0 turn d2+ = 23');
  checkSolvedAgainstLP(sc.turn, 'seed 0 turn');

  checkAllQuestions(sc, 'seed 0');
  T.deterministic(0);
}

// ---------------------------------------------------------------- 2) Saf yardımcılar
{
  const c1 = X.lexCompare([0, 50, 50], [1, 0, 0]);
  T.ok(c1.winner === 'A' && c1.decider === 0, 'lexCompare üst öncelik baskın');
  const c2 = X.lexCompare([2, 8, 0], [2, 3, 99]);
  T.ok(c2.winner === 'B' && c2.decider === 1, 'lexCompare eşitlikte alta bak');
  const c3 = X.lexCompare([0, 4, 1], [0, 4, 1]);
  T.ok(c3.winner === 'tie' && c3.decider === -1, 'lexCompare tam eşit');

  const g = { a: [1, 2], t: 40 };
  const e1 = X.evalGoal(g, 10, 10);
  T.ok(e1.lhs === 30 && e1.dm === 10 && e1.dp === 0, 'evalGoal altında');
  const e2 = X.evalGoal(g, 15, 20);
  T.ok(e2.lhs === 55 && e2.dm === 0 && e2.dp === 15, 'evalGoal üstünde');
  const e3 = X.evalGoal(g, 20, 10);
  T.ok(e3.lhs === 40 && e3.dm === 0 && e3.dp === 0, 'evalGoal tam doğru üzerinde');

  const bc = X.beaverCreek();
  const poly = X.regionPoly(bc.steps[2].cons, 45, 45);
  T.ok(poly.length === 3, 'regionPoly Beaver Creek üçgeni 3 köşe');
  const bnd = X.plotBounds(bc.goals, [bc.opt]);
  T.ok(bnd.x[1] > 40 && bnd.y[1] > 40 && bnd.xt === 10 && bnd.yt === 10, 'plotBounds Beaver Creek');
}

// ---------------------------------------------------------------- 3) 300+ rastgele seed doğrulaması
const N = +(process.argv[2] || 300);
let k3 = 0, k4 = 0;
for (let i = 1; i <= N; i++) {
  const s = i * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  T.ok(!sc.def && sc.seed === s, `${tag}: rastgele bayrak`);
  T.ok(sc.main.prio.length === 4 && sc.main.steps[0].met && sc.main.steps[1].met && sc.main.steps[2].met && !sc.main.steps[3].met, `${tag}: main MMMU`);
  T.ok(sc.main.corners.length >= 3 && sc.main.corners.length <= 4, `${tag}: main sonlu çokgen (3-4 köşe)`);
  T.ok(sc.main.swaps.length >= 2, `${tag}: en az 1 takas var`);

  checkSolvedAgainstLP(sc.main, `${tag} main`);
  sc.main.swaps.slice(1).forEach((sw, j) => checkSolvedAgainstLP(sw.solved, `${tag} swap${j + 1}`));
  checkSolvedAgainstLP(sc.turn, `${tag} turn`);

  if (sc.turn.prio.length === 3) k3++; else k4++;
  checkAllQuestions(sc, tag);
  if (i <= 25) T.deterministic(s);
}
T.ok(k3 > 0 && k4 > 0, `turn 3 ve 4 öncelikli karışık (K3=${k3}, K4=${k4})`);

T.done(`${N} seed · K3=${k3}, K4=${k4}`);
