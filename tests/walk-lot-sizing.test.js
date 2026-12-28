// Usage: node tests/walk-lot-sizing.test.js [seedCount]
// js/walks/lot-sizing.js (6.8): Örnek 6.14 sabitleri, tüm 2^(T-1) sıfır-stok planlarını sayan bağımsız WW çözücüsü,
// bağımsız Silver-Meal doğrulaması, Lemma 1-2 kısmi üretim testi, soru ve tablolar.
const T = require('./walk-kit')('6.8', ['js/drills/dp-lotsize.js', 'js/walks/lot-sizing.js']);
const { W, X, ok, near } = T;

// Bağımsız WW: t döneminden T sonuna kadar tüm 2^(T-t) sıfır-stok kurulum kombinasyonlarını dener
function bruteWW(P, startT) {
  const Tlen = P.T;
  const rem = Tlen - startT;
  let best = Infinity;
  let bestMasks = [];
  for (let bits = 0; bits < (1 << rem); bits++) {
    const setups = [startT];
    for (let k = 0; k < rem; k++) if (bits & (1 << k)) setups.push(startT + 1 + k);
    let cost = 0;
    for (let s = 0; s < setups.length; s++) {
      const a = setups[s];
      const b = s + 1 < setups.length ? setups[s + 1] - 1 : Tlen;
      let q = 0, hc = 0;
      for (let p = a; p <= b; p++) {
        q += P.d[p - 1];
        hc += P.h * (p - a) * P.d[p - 1];
      }
      cost += P.K + P.c * q + hc;
    }
    if (cost < best - 1e-9) { best = cost; bestMasks = [setups]; }
    else if (Math.abs(cost - best) < 1e-9) bestMasks.push(setups);
  }
  return { best, bestMasks };
}

// Bağımsız Silver-Meal çözücüsü (tam sayı çapraz çarpımı ile, drill().sm'den bağımsız)
function indepSM(P) {
  const Tlen = P.T;
  const x = Array(Tlen).fill(0);
  const cycles = [];
  let s = 1;
  let totalNoVar = 0;
  while (s <= Tlen) {
    let hc = 0;
    let prevTc = null;
    let prevK = null;
    let tstar = null;
    const rows = [];
    for (let k = 1; s + k - 1 <= Tlen; k++) {
      if (k > 1) hc += P.h * (k - 1) * P.d[s + k - 2];
      const tc = P.K + hc;
      rows.push({ k, tc, ac: tc / k });
      if (k > 1 && tc * prevK > prevTc * k) {
        tstar = k - 1;
        break;
      }
      prevTc = tc;
      prevK = k;
    }
    if (tstar === null) tstar = rows.length;
    let q = 0;
    for (let p = s; p < s + tstar; p++) q += P.d[p - 1];
    x[s - 1] = q;
    totalNoVar += rows[tstar - 1].tc;
    cycles.push({ s, tstar, q, rows });
    s += tstar;
  }
  return { x, cycles, cost: totalNoVar };
}

function verifyProblem(P, tag, requireNiceSm) {
  // Her t = 1..T için bağımsız bruteWW kontrolü
  for (let t = 1; t <= P.T; t++) {
    const b = bruteWW(P, t);
    near(P.ww.f[t], b.best, 1e-9, `${tag}: f_${t}`);
    ok(b.bestMasks.length === 1, `${tag}: f_${t} tek optimum`);
  }
  // Plan sağlama
  const ev = X.evalSchedule(P, P.optMask);
  ok(ev.x.join() === P.ww.x.join(), `${tag}: evalSchedule planı WW ile aynı`);
  near(ev.total, P.ww.z, 1e-9, `${tag}: plan maliyeti = f1`);
  near(ev.noVar, P.ww.zNoVar, 1e-9, `${tag}: c hariç maliyet = zNoVar`);

  // Bağımsız Silver-Meal kontrolü
  const smi = indepSM(P);
  ok(smi.x.join() === P.sm.x.join(), `${tag}: SM planı`);
  near(smi.cost, P.sm.cost, 1e-9, `${tag}: SM setup+holding maliyeti`);
  ok(smi.cycles.length === P.sm.cycles.length, `${tag}: SM tur sayısı`);
  smi.cycles.forEach((c, idx) => {
    const got = P.sm.cycles[idx];
    ok(got.s === c.s && got.tstar === c.tstar && got.q === c.q, `${tag}: SM tur ${idx + 1}`);
    ok(got.rows.length === c.rows.length, `${tag}: SM tur ${idx + 1} satır sayısı`);
    c.rows.forEach((r, ri) => {
      near(got.rows[ri].tc, r.tc, 1e-9, `${tag}: SM tur ${idx + 1} TC(${r.k})`);
      near(got.rows[ri].ac, r.ac, 1e-9, `${tag}: SM tur ${idx + 1} AC(${r.k})`);
      if (requireNiceSm) ok(got.rows[ri].nice2, `${tag}: SM tur ${idx + 1} AC(${r.k}) temiz ondalık`);
    });
  });
  ok(P.sm.cost >= P.ww.zNoVar - 1e-9, `${tag}: SM maliyeti WW optimumundan küçük olamaz`);
}

function verifyLemmaWindow(M, tag) {
  const a = M.lemmaA;
  const db = M.d[a];
  const e0 = X.evalPartialWindow(M, a, 0);
  const eFull = X.evalPartialWindow(M, a, db);
  ok(!e0.partial && !eFull.partial, `${tag}: uç noktalar kısmi değil`);
  for (let q = 1; q < db; q++) {
    const eq = X.evalPartialWindow(M, a, q);
    ok(eq.partial && eq.total > e0.total, `${tag}: q=${q} kısmi üretimi q=0 noktasından pahalı`);
  }
}

function verifyQuestions(sc, tag) {
  const M = sc.main;
  const F = sc.failEx;
  const U = sc.turn;

  [sc.s2Mcq, sc.s3Mcq, sc.f4Mcq, sc.f1Mcq, sc.s6Mcq, sc.s8FailMcq]
    .concat(sc.quiz)
    .forEach((q, i) => T.mcq(q, `${tag} mcq${i + 1}`));
  ok(sc.quiz.length === 5, `${tag}: 5 tuzak sorusu`);

  T.specs([X.step3Spec(M)], `${tag} adım 3`);
  T.table(X.step4HoldTable(M), `${tag} adım 4 tutma tablosu`);
  T.specs(X.step4Specs(M), `${tag} adım 4 c_tj`);
  T.table(X.wwTableA(M), `${tag} adım 5 f5-f4`);
  T.table(X.wwTableStage(M, 3, false), `${tag} adım 5 f3`);
  T.table(X.wwTableStage(M, 2, true), `${tag} adım 5 f2`);
  T.table(X.wwTableStage(M, 1, true), `${tag} adım 5 f1`);
  T.table(X.traceTable(M), `${tag} adım 6 izleme`);

  M.sm.cycles.forEach((_, ci) => {
    T.table(X.smCycleTable(M, ci), `${tag} adım 7 SM tur ${ci + 1}`);
    T.specs([X.smCycleXSpec(M, ci)], `${tag} adım 7 SM x tur ${ci + 1}`);
  });

  ok(F.sm.cost > F.ww.zNoVar, `${tag}: failEx örneğinde SM optimumu kaçırıyor`);
  T.table(X.turnWwTable(U), `${tag} adım 8 sıra sende WW`);
  T.table(X.turnPlanTable(U), `${tag} adım 8 sıra sende plan`);
  T.table(X.turnSmTable(U), `${tag} adım 8 sıra sende SM`);
}

// ------------------------------------------------------------------ Örnek 6.14 (ders notu s. 113–117)
{
  const sc = W.scenario(0);
  const M = sc.main;
  const Ww = M.ww;
  const Sm = M.sm;

  ok(M.K === 30 && M.c === 5 && M.h === 1 && M.d.join() === '40,60,10,20,25', 'Örnek 6.14 verileri');
  ok(Ww.f[6] === 0 && Ww.f[5] === 155 && Ww.f[4] === 280 && Ww.f[3] === 355 && Ww.f[2] === 670 && Ww.f[1] === 900, 'f6..f1 not sayıları');
  ok(Ww.cand[4].map((o) => o.v).join() === '285,280', 'f4 adayları 285, 280');
  ok(Ww.cand[3].map((o) => o.v).join() === '360,355,375', 'f3 adayları 360, 355, 375');
  ok(Ww.cand[2].map((o) => o.v).join() === '685,670,685,730', 'f2 adayları 685, 670, 685, 730');
  ok(Ww.cand[1].map((o) => o.v).join() === '900,945,940,975,1045', 'f1 adayları 900, 945, 940, 975, 1045');
  ok(Ww.x.join() === '40,70,0,45,0' && Ww.zNoVar === 125 && M.varTotal === 775, 'WW planı ve değişken maliyet');

  // Silver-Meal not sayıları
  ok(Sm.cycles.length === 3, 'SM 3 tur');
  ok(Sm.cycles[0].rows.map((r) => r.ac).join() === '30,45' && Sm.cycles[0].tstar === 1, 'SM tur 1: 30, 45 -> t*=1');
  near(Sm.cycles[1].rows[0].ac, 30, 1e-9, 'SM tur 2 AC(1)');
  near(Sm.cycles[1].rows[1].ac, 20, 1e-9, 'SM tur 2 AC(2)');
  near(Sm.cycles[1].rows[2].ac, 80 / 3, 1e-9, 'SM tur 2 AC(3) = 26.67');
  ok(Sm.cycles[1].tstar === 2, 'SM tur 2 t*=2');
  ok(Sm.cycles[2].rows.map((r) => r.ac).join() === '30,27.5' && Sm.cycles[2].tstar === 2, 'SM tur 3: 30, 27.5 -> t*=2');
  ok(Sm.x.join() === '40,70,0,45,0' && Sm.cost === 125, 'SM planı WW ile aynı');

  // Adım 8 seed 0 sabitleri
  ok(sc.failEx.sm.cost === 310 && sc.failEx.ww.zNoVar === 290, 'seed 0 ayrım örneği: SM 310 vs WW 290');
  ok(sc.turn.ww.z === 265 && sc.turn.ww.zNoVar === 105 && sc.turn.ww.x.join() === '30,0,50,0', 'seed 0 sıra sende');

  verifyProblem(M, 'seed 0 main', false);
  verifyProblem(sc.failEx, 'seed 0 failEx', true);
  verifyProblem(sc.turn, 'seed 0 turn', true);
  verifyLemmaWindow(M, 'seed 0 lemma');
  verifyQuestions(sc, 'seed 0');
  T.deterministic(0);
}

// ------------------------------------------------------------------ 300 rastgele seed
const N = +(process.argv[2] || 300);
for (let k = 1; k <= N; k++) {
  const seed = k * 7919;
  const sc = W.scenario(seed);
  const tag = `seed ${seed}`;
  verifyProblem(sc.main, `${tag} main`, true);
  verifyProblem(sc.failEx, `${tag} failEx`, true);
  verifyProblem(sc.turn, `${tag} turn`, true);
  verifyLemmaWindow(sc.main, `${tag} lemma`);
  verifyQuestions(sc, tag);
  if (k <= 25) T.deterministic(seed);
}

T.done(`${N} seed`);
