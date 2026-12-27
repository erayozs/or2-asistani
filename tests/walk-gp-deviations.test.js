// Usage: node tests/walk-gp-deviations.test.js [seedCount]
// js/walks/gp-deviations.js (3.0 adım adım anlatım) için:
//   1) seed 0: Örnek 1 Priceler ve Örnek 2 Modified Priceler sabit kontrol sayıları + bağımsız OR.lp doğrulama
//   2) adım 2 tablosu, adım 5 sayı soruları, adım 7 sıra sende tablosu ve z sorusu
//   3) 350+ rastgele seed: bağımsız LP / kaba kuvvet doğrulaması, T.specs/T.table/T.mcq, ilk 25 seed determinizm
const T = require('./walk-kit')('3.0', ['js/drills/goal-prog.js', 'js/walks/gp-deviations.js']);
const { OR, W, X } = T;
const F = OR.F;

// Bağımsız LP doğrulayıcı: 2D ağırlıklı GP'yi doğrudan OR.lp.solve ile çözer (tamamen farklı algoritma)
function lpSolveWeighted(goals, budget, mode, wBudget) {
  const m = goals.length + (mode === 'goal' && budget ? 1 : 0);
  const N = 2 + 2 * m; // x1, x2, s1-, s1+, ...
  const c = Array(N).fill(0);
  const A = [];
  const b = [];
  const sense = [];
  goals.forEach((G, i) => {
    const r = Array(N).fill(0);
    r[0] = G.a[0];
    r[1] = G.a[1];
    r[2 + 2 * i] = 1;
    r[3 + 2 * i] = -1;
    A.push(r);
    b.push(G.t);
    sense.push('=');
    if (G.dir === 'ge' || G.dir === 'eq') c[2 + 2 * i] = -G.w;
    if (G.dir === 'le' || G.dir === 'eq') c[3 + 2 * i] = -G.w;
  });
  if (budget && mode === 'hard') {
    const r = Array(N).fill(0);
    r[0] = budget.a[0];
    r[1] = budget.a[1];
    A.push(r);
    b.push(budget.b);
    sense.push('<=');
  } else if (budget && mode === 'goal') {
    const i = goals.length;
    const r = Array(N).fill(0);
    r[0] = budget.a[0];
    r[1] = budget.a[1];
    r[2 + 2 * i] = 1;
    r[3 + 2 * i] = -1;
    A.push(r);
    b.push(budget.b);
    sense.push('=');
    c[3 + 2 * i] = -(wBudget != null ? wBudget : budget.w);
  }
  const res = OR.lp.solve({ c, A, b, sense });
  if (res.status !== 'optimal') return res;
  return { status: 'optimal', x: [res.x[0], res.x[1]], z: res.z.neg(), alternative: res.alternative };
}

function lpCheckHardFeasible(goals, budget) {
  const A = goals.map((G) => G.a.slice());
  const b = goals.map((G) => G.t);
  const sense = goals.map((G) => (G.dir === 'ge' ? '>=' : G.dir === 'le' ? '<=' : '='));
  if (budget) {
    A.push(budget.a.slice());
    b.push(budget.b);
    sense.push('<=');
  }
  const res = OR.lp.solve({ c: [0, 0], A, b, sense });
  return res.status === 'optimal';
}

// ---------------------------------------------------------------- 1) Seed 0: Priceler & Modified Priceler sabit sayıları
{
  const sc0 = W.scenario(0);
  T.ok(W.steps.length === 8, '8 adım');
  T.ok(sc0.def && sc0.seed === 0, 'seed 0 = ders notu');
  const M = sc0.main;

  // Klasik LP infeasible
  T.ok(M.lpFeasible === false, 'Priceler LP infeasible (walk)');
  T.ok(lpCheckHardFeasible(M.goals, M.budget) === false, 'Priceler LP infeasible (OR.lp)');

  // Örnek 1: Priceler (bütçe hard, ceza 200, 100, 50)
  const h = M.hardOpt;
  T.ok(h.unique, 'Örnek 1 tek optimum');
  T.near(h.z, 250, 1e-12, 'Örnek 1 z = 250');
  T.near(h.x[0], 6, 1e-12, 'Örnek 1 x1 = 6');
  T.near(h.x[1], 0, 1e-12, 'Örnek 1 x2 = 0');
  T.near(h.eval.goals[0].sm, 0, 1e-12, 'Örnek 1 s1- = 0');
  T.near(h.eval.goals[0].sp, 2, 1e-12, 'Örnek 1 s1+ = 2');
  T.near(h.eval.goals[1].sm, 0, 1e-12, 'Örnek 1 s2- = 0');
  T.near(h.eval.goals[1].sp, 0, 1e-12, 'Örnek 1 s2+ = 0');
  T.near(h.eval.goals[2].sm, 5, 1e-12, 'Örnek 1 s3- = 5');
  T.near(h.eval.goals[2].sp, 0, 1e-12, 'Örnek 1 s3+ = 0');

  const hLp = lpSolveWeighted(M.goals, M.budget, 'hard');
  T.ok(hLp.status === 'optimal' && !hLp.alternative, 'Örnek 1 OR.lp optimal ve tek');
  T.ok(hLp.z.key() === h.zKey && hLp.x[0].key() === h.xKey[0] && hLp.x[1].key() === h.xKey[1], 'Örnek 1 OR.lp ile birebir eşit');

  // Örnek 2: Modified Priceler (bütçe de goal, ceza 1)
  const g = M.goalOpt;
  T.ok(g.unique, 'Örnek 2 tek optimum');
  T.near(g.z, 100 / 3, 1e-12, 'Örnek 2 z = 33.3333');
  T.near(g.x[0], 13 / 3, 1e-12, 'Örnek 2 x1 = 4.3333');
  T.near(g.x[1], 10 / 3, 1e-12, 'Örnek 2 x2 = 3.3333');
  T.near(g.eval.goals[0].sp, 1 / 3, 1e-12, 'Örnek 2 s1+ = 0.3333');
  T.near(g.eval.goals[0].sm, 0, 1e-12, 'Örnek 2 s1- = 0');
  T.near(g.eval.goals[1].sm, 0, 1e-12, 'Örnek 2 s2- = 0');
  T.near(g.eval.goals[1].sp, 0, 1e-12, 'Örnek 2 s2+ = 0');
  T.near(g.eval.goals[2].sm, 0, 1e-12, 'Örnek 2 s3- = 0');
  T.near(g.eval.goals[2].sp, 0, 1e-12, 'Örnek 2 s3+ = 0');
  T.near(g.eval.budget.sp, 100 / 3, 1e-12, 'Örnek 2 s4+ = 33.3333');
  T.near(g.eval.budget.sm, 0, 1e-12, 'Örnek 2 s4- = 0');

  const gLp = lpSolveWeighted(M.goals, M.budget, 'goal', 1);
  T.ok(gLp.status === 'optimal' && !gLp.alternative, 'Örnek 2 OR.lp optimal ve tek');
  T.ok(gLp.z.key() === g.zKey && gLp.x[0].key() === g.xKey[0] && gLp.x[1].key() === g.xKey[1], 'Örnek 2 OR.lp ile birebir eşit');

  // Yüksek bütçe cezasında hard çözüme dönüş (w4 = 15)
  const hi = X.solveWeightedGP(M.goals, M.budget, 'goal', 15);
  T.ok(hi.z.eq(250) && hi.x[0].eq(6) && hi.x[1].eq(0), 'Örnek 2 w4=15 → (6, 0), z=250');

  // Seed 0 Adım 7 (Sıra sende)
  const tr = sc0.turn;
  T.ok(tr.notInNotes === true, 'Adım 7 seed 0 notInNotes');
  T.ok(tr.cand[0] === 6 && tr.cand[1] === 5, 'Adım 7 seed 0 aday (6, 5)');
  T.near(tr.z, 105, 1e-12, 'Adım 7 seed 0 z = 105');
  T.ok(tr.zAll === 121 && tr.zFlip === 91 && tr.zUnw === 8, 'Adım 7 seed 0 tuzak değerleri');

  // Seed 0 tablo, sayı soruları, MCQ kontrolleri
  T.table(X.step2Table(), 'seed 0 adım 2 tablo');
  T.specs(X.step5Specs(M), 'seed 0 adım 5');
  T.table(X.turnTable(tr), 'seed 0 adım 7 tablo');
  T.specs([X.turnZSpec(tr)], 'seed 0 adım 7 z');
  T.mcq(sc0.s1Mcq, 'seed 0 s1Mcq');
  T.mcq(sc0.s3Mcq, 'seed 0 s3Mcq');
  T.mcq(sc0.s4Mcq, 'seed 0 s4Mcq');
  T.mcq(sc0.s6Mcq, 'seed 0 s6Mcq');
  T.mcq(tr.objMcq, 'seed 0 turn.objMcq');
  T.ok(sc0.quiz.length === 5, 'seed 0 quiz 5 soru');
  sc0.quiz.forEach((q, i) => T.mcq(q, `seed 0 quiz ${i + 1}`));
  sc0.s4Cards.forEach((c, i) => {
    T.text([c.title, c.desc, c.ok, ...Object.values(c.why)].join(' '), `seed 0 card ${i + 1}`);
    T.ok(['m', 'p', 'b'].includes(c.ans) && Object.keys(c.why).length === 2, `seed 0 card ${i + 1} yapı`);
  });
}

// ---------------------------------------------------------------- 2) Rastgele seed'ler (varsayılan 350)
const N = +(process.argv[2] || 350);
for (let k = 1; k <= N; k++) {
  const s = k * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  T.ok(!sc.def && sc.seed === s, `${tag}: rastgele`);

  const M = sc.main;
  T.ok(M.lpFeasible === false, `${tag}: hard LP infeasible`);
  T.ok(M.hardOpt.unique && M.hardOpt.z > 0, `${tag}: hardOpt tek ve z > 0`);
  T.ok(M.goalOpt.unique && M.goalOpt.z < M.hardOpt.z, `${tag}: goalOpt tek ve z < hardOpt.z`);
  T.ok(M.goalOpt.eval.budget.sp > 0, `${tag}: goalOpt bütçeyi aşar`);
  T.ok(M.goalOpt.eval.goals.every((g) => g.met), `${tag}: goalOpt 3 hedefi karşılar`);

  // Her hedefte en az bir sapma sıfır (optimal noktalarda)
  M.hardOpt.eval.goals.forEach((g, i) => T.ok(g.sm === 0 || g.sp === 0, `${tag}: hardOpt G${i + 1} s⁻·s⁺ = 0`));
  M.goalOpt.eval.goals.forEach((g, i) => T.ok(g.sm === 0 || g.sp === 0, `${tag}: goalOpt G${i + 1} s⁻·s⁺ = 0`));
  T.ok(M.goalOpt.eval.budget.sm === 0 || M.goalOpt.eval.budget.sp === 0, `${tag}: goalOpt budget s4⁻·s4⁺ = 0`);

  // Bağımsız OR.lp doğrulaması (ilk 35 seed'de tam LP çözücü ile, tüm seed'lerde 2D örnekleme alt sınırı ile)
  if (k <= 35) {
    T.ok(lpCheckHardFeasible(M.goals, M.budget) === false, `${tag}: OR.lp infeasible`);
    const hLp = lpSolveWeighted(M.goals, M.budget, 'hard');
    T.ok(hLp.status === 'optimal' && hLp.z.key() === M.hardOpt.zKey && hLp.x[0].key() === M.hardOpt.xKey[0] && hLp.x[1].key() === M.hardOpt.xKey[1], `${tag}: hardOpt == OR.lp`);
    const gLp = lpSolveWeighted(M.goals, M.budget, 'goal', 1);
    T.ok(gLp.status === 'optimal' && gLp.z.key() === M.goalOpt.zKey && gLp.x[0].key() === M.goalOpt.xKey[0] && gLp.x[1].key() === M.goalOpt.xKey[1], `${tag}: goalOpt == OR.lp`);
  } else {
    // Hızlı bağımsız kaba kuvvet kontrolü: hiçbir tamsayı grid noktası hardOpt/goalOpt'tan daha düşük z vermemeli
    let betterH = false, betterG = false;
    for (let x1 = 0; x1 <= M.plotMax[0]; x1++) {
      for (let x2 = 0; x2 <= M.plotMax[1]; x2++) {
        const eh = X.evalPoint([x1, x2], M.goals, M.budget, 'hard');
        if (eh.feasible && eh.z.lt(F(M.hardOpt.zKey))) betterH = true;
        const eg = X.evalPoint([x1, x2], M.goals, M.budget, 'goal', 1);
        if (eg.feasible && eg.z.lt(F(M.goalOpt.zKey))) betterG = true;
      }
    }
    T.ok(!betterH && !betterG, `${tag}: grid noktalarında daha iyi çözüm yok`);
  }

  // Adım 5 sayı soruları, Adım 7 tablo + z sorusu, tüm MCQ'lar
  T.specs(X.step5Specs(M), `${tag} adım 5`);
  T.table(X.turnTable(sc.turn), `${tag} adım 7 tablo`);
  T.specs([X.turnZSpec(sc.turn)], `${tag} adım 7 z`);
  T.mcq(sc.s1Mcq, `${tag} s1Mcq`);
  T.mcq(sc.s3Mcq, `${tag} s3Mcq`);
  T.mcq(sc.s4Mcq, `${tag} s4Mcq`);
  T.mcq(sc.s6Mcq, `${tag} s6Mcq`);
  T.mcq(sc.turn.objMcq, `${tag} turn.objMcq`);
  T.ok(sc.quiz.length === 5, `${tag} quiz 5 soru`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz ${i + 1}`));
  sc.s4Cards.forEach((c, i) => T.text([c.title, c.desc, c.ok, ...Object.values(c.why)].join(' '), `${tag} card ${i + 1}`));

  if (k <= 25) T.deterministic(s);
}

T.done(`${N} seed (35 OR.lp + ${N - 35} grid)`);
