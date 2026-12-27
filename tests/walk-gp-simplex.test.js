// Usage: node tests/walk-gp-simplex.test.js [seedCount]
// js/walks/gp-simplex.js (3.2.2 adım adım anlatım) için:
//   1) seed 0: Preemptive Priceler (ders notu s. 52–54) üç tablosu, oranlar, eşitlik ve son çözüm sabit olarak
//   2) adım 1 weightTradeoff + adım 4 vetoCases doğrulaması
//   3) en az 300 rastgele seed (varsayılan 320): bağımsız Gauss-Jordan yeniden hesap + lexLP doğrulaması,
//      T.table / T.specs / T.mcq, ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('3.2.2', [
  'js/drills/goal-prog.js',
  'js/walks/gp-simplex.js',
]);
const { OR, W, X } = T;
const D = OR.drills['gp-simplex'];

T.ok(W.steps.length === 9, '9 adım kayıtlı');

// Bağımsız kayan-noktalı Gauss-Jordan GP simplex doğrulayıcı (gpSimplex'ten bağımsız)
function indepVerify(M, tag) {
  const m = M.inst.goals.length;
  const h = M.inst.hard.length;
  const N = 2 + 2 * m + h;
  const K = M.inst.prio.length;
  const cOf = (g, side) => 2 + 2 * g + (side === '-' ? 0 : 1);

  // Başlangıç kısıt matrisi
  const A = [];
  const b = [];
  const basis = [];
  M.inst.goals.forEach((G, g) => {
    const r = Array(N).fill(0);
    r[0] = G.a[0];
    r[1] = G.a[1];
    r[cOf(g, '-')] = 1;
    r[cOf(g, '+')] = -1;
    A.push(r);
    b.push(G.t);
    basis.push(cOf(g, '-'));
  });
  M.inst.hard.forEach((H, i) => {
    const r = Array(N).fill(0);
    r[0] = H.a[0];
    r[1] = H.a[1];
    r[2 + 2 * m + i] = 1;
    A.push(r);
    b.push(H.b);
    basis.push(2 + 2 * m + i);
  });

  // Row 0'ları kur ve başlangıç BV'yi temizle
  const R0 = [];
  const Z = [];
  M.inst.prio.forEach((p, k) => {
    const r = Array(N).fill(0);
    const col = cOf(p.g, p.side);
    r[col] = -1;
    let zk = 0;
    const bi = basis.indexOf(col);
    if (bi >= 0) {
      for (let j = 0; j < N; j++) r[j] += A[bi][j];
      zk += b[bi];
    }
    R0.push(r);
    Z.push(zk);
  });

  const checkSnap = (S, label) => {
    for (let k = 0; k < K; k++) {
      T.near(S.z[k], Z[k], 5e-4, `${label} z[${k}]`);
      for (let j = 0; j < N; j++) T.near(S.row0[k][j], R0[k][j], 5e-4, `${label} row0[${k}][${j}]`);
    }
    for (let i = 0; i < A.length; i++) {
      T.ok(S.basis[i] === basis[i], `${label} basis[${i}]`);
      T.near(S.rhs[i], b[i], 5e-4, `${label} rhs[${i}]`);
      for (let j = 0; j < N; j++) T.near(S.T[i][j], A[i][j], 5e-4, `${label} T[${i}][${j}]`);
    }
  };

  checkSnap(M.init, `${tag} init`);

  M.iters.forEach((it, idx) => {
    const k = it.enter.k;
    const ej = it.enter.j;
    T.ok(Z[k] > 1e-9, `${tag} it${idx + 1}: aktif hedef karşılanmamış`);
    for (let hi = 0; hi < k; hi++) {
      // üst öncelik ya karşılanmış ya da tüm pozitifleri veto edilmiş olmalı
      if (Z[hi] > 1e-9) {
        for (let j = 0; j < N; j++) {
          if (!basis.includes(j) && R0[hi][j] > 1e-9) {
            let blocked = false;
            for (let u = 0; u < hi; u++) if (R0[u][j] < -1e-9) blocked = true;
            T.ok(blocked, `${tag} it${idx + 1}: üst hedef ${hi} gerçekten veto edilmiş`);
          }
        }
      }
      T.ok(R0[hi][ej] >= -1e-9, `${tag} it${idx + 1}: giren değişken üst öncelikte veto değil`);
    }
    T.ok(!basis.includes(ej) && R0[k][ej] > 1e-9, `${tag} it${idx + 1}: giren pozitif ve nonbasic`);
    // Oran testi
    const minRatio = Math.min(...A.map((r, i) => (r[ej] > 1e-9 ? b[i] / r[ej] : Infinity)));
    const pr = it.pr;
    T.ok(A[pr][ej] > 1e-9, `${tag} it${idx + 1}: pivot > 0`);
    T.near(b[pr] / A[pr][ej], minRatio, 5e-4, `${tag} it${idx + 1}: çıkan satır min oran`);

    // Gauss-Jordan pivot
    const pv = A[pr][ej];
    for (let j = 0; j < N; j++) A[pr][j] /= pv;
    b[pr] /= pv;
    for (let i = 0; i < A.length; i++) {
      if (i === pr) continue;
      const f = A[i][ej];
      if (Math.abs(f) < 1e-12) continue;
      for (let j = 0; j < N; j++) A[i][j] -= f * A[pr][j];
      b[i] -= f * b[pr];
    }
    for (let kk = 0; kk < K; kk++) {
      const f = R0[kk][ej];
      if (Math.abs(f) < 1e-12) continue;
      for (let j = 0; j < N; j++) R0[kk][j] -= f * A[pr][j];
      Z[kk] -= f * b[pr];
    }
    basis[pr] = ej;
    checkSnap(it.after, `${tag} it${idx + 1} after`);
  });

  // Son tablo optimalite + lexLP çapraz doğrulama
  const lx = D.lexLP(M.inst);
  T.ok(lx && lx.unique, `${tag}: lexLP tek optimum`);
  T.near(M.final.vals[0], lx.x[0].toNumber(), 5e-4, `${tag}: x1 == lexLP`);
  T.near(M.final.vals[1], lx.x[1].toNumber(), 5e-4, `${tag}: x2 == lexLP`);
  for (let k = 0; k < K; k++) T.near(M.final.z[k], lx.opt[k].toNumber(), 5e-4, `${tag}: z[${k}] == lexLP`);
}

function checkVetoCases(list, tag) {
  T.ok(Array.isArray(list) && list.length === 4, `${tag}: 4 veto vakası`);
  T.ok(list.filter((c) => c.canEnter).length === 2 && list.filter((c) => !c.canEnter).length === 2, `${tag}: 2 girebilir, 2 giremez`);
  list.forEach((c, i) => {
    const joined = [c.title, c.cand, c.okMsg, c.badMsg].concat(c.z, c.col).join(' ');
    T.text(joined, `${tag} vaka ${i + 1}`);
    c.col.forEach((cell) => T.ok(!/^−?1P/.test(T.strip(cell).trim()), `${tag} vaka ${i + 1}: 1P yerine P yazılır (${cell})`));
  });
}

// ---------------------------------------------------------------- 1) Seed 0: Preemptive Priceler (ders notu s. 52–54)
{
  const sc0 = W.scenario(0);
  const M = sc0.main;
  T.ok(sc0.def && sc0.seed === 0 && M.notes, 'seed 0 = ders notu');
  T.ok(M.iters.length === 2, 'Preemptive Priceler 2 pivot');
  T.ok(M.init.basis.join(',') === '2,4,6,8', 'başlangıç BV = {s1-, s2-, s3-, s4}');

  // Tableau 0 kontrolleri
  T.near(M.init.row0[0][0], 7, 1e-9, 'T0 Row0 HIM x1 = 7');
  T.near(M.init.row0[0][1], 3, 1e-9, 'T0 Row0 HIM x2 = 3');
  T.near(M.init.row0[0][3], -1, 1e-9, 'T0 Row0 HIM s1+ = -1');
  T.near(M.init.z[0], 40, 1e-9, 'T0 z1 = 40');
  T.near(M.init.z[1], 60, 1e-9, 'T0 z2 = 60');
  T.near(M.init.z[2], 35, 1e-9, 'T0 z3 = 35');

  // Pivot 1 kontrolleri
  const it1 = M.iters[0];
  T.ok(it1.enter.k === 0 && it1.enter.j === 0 && it1.pr === 0 && it1.leaving === 2, 'Pivot 1: x1 girer, s1- (HIM) çıkar');
  const r1 = it1.ratios.map((q) => q.r);
  T.near(r1[0], 5.7143, 1e-4, 'Pivot 1 oran HIM = 5.7143');
  T.near(r1[1], 6, 1e-9, 'Pivot 1 oran LIP = 6');
  T.near(r1[2], 7, 1e-9, 'Pivot 1 oran HIW = 7');
  T.near(r1[3], 6, 1e-9, 'Pivot 1 oran Budget = 6');

  // Tableau 1 kontrolleri
  const T1 = it1.after;
  T.near(T1.rhs[0], 5.7143, 1e-4, 'T1 x1 = 5.7143');
  T.near(T1.rhs[1], 2.8571, 1e-4, 'T1 s2- = 2.8571');
  T.near(T1.rhs[2], 6.4286, 1e-4, 'T1 s3- = 6.4286');
  T.near(T1.rhs[3], 28.5714, 1e-4, 'T1 s4 = 28.5714');
  T.near(T1.row0[1][1], 0.7143, 1e-4, 'T1 Row0 LIP x2 = 0.7143');
  T.near(T1.row0[1][3], 1.4286, 1e-4, 'T1 Row0 LIP s1+ = 1.4286');
  T.near(T1.z[0], 0, 1e-9, 'T1 z1 = 0');
  T.near(T1.z[1], 2.8571, 1e-4, 'T1 z2 = 2.8571');
  T.near(T1.z[2], 6.4286, 1e-4, 'T1 z3 = 6.4286');

  // Pivot 2 kontrolleri (eşitlik: LIP = 2, HIW = 9, Budget = 2 → notlar Budget seçer)
  const it2 = M.iters[1];
  T.ok(it2.enter.k === 1 && it2.enter.j === 3 && it2.pr === 3 && it2.leaving === 8, 'Pivot 2: s1+ girer, s4 (Budget) çıkar');
  T.ok(it2.ratios.length === 3, 'Pivot 2: 3 pozitif satır (HIM negatif olduğu için hariç)');
  T.near(it2.ratios[0].r, 2, 1e-9, 'Pivot 2 oran LIP = 2');
  T.near(it2.ratios[1].r, 9, 1e-9, 'Pivot 2 oran HIW = 9');
  T.near(it2.ratios[2].r, 2, 1e-9, 'Pivot 2 oran Budget = 2');

  // Son tablo (Tableau 2) kontrolleri
  const F = M.final;
  T.ok(F.basis.join(',') === '0,4,6,3', 'Son BV = {x1, s2-, s3-, s1+}');
  T.near(F.vals[0], 6, 1e-9, 'Son x1 = 6');
  T.near(F.vals[1], 0, 1e-9, 'Son x2 = 0');
  T.near(F.vals[3], 2, 1e-9, 'Son s1+ = 2');
  T.near(F.vals[4], 0, 1e-9, 'Son s2- = 0 (dejenere)');
  T.near(F.vals[6], 5, 1e-9, 'Son s3- = 5');
  T.near(F.z[0], 0, 1e-9, 'Son z1 = 0');
  T.near(F.z[1], 0, 1e-9, 'Son z2 = 0');
  T.near(F.z[2], 5, 1e-9, 'Son z3 = 5');
  T.near(F.row0[2][1], 1, 1e-9, 'Son Row0 HIW x2 = +1');
  T.near(F.row0[1][1], -1, 1e-9, 'Son Row0 LIP x2 = -1 (veto)');
  T.near(F.row0[2][8], -0.05, 1e-9, 'Son Row0 HIW s4 = -0.05');
  T.near(F.row0[1][8], -0.1, 1e-9, 'Son Row0 LIP s4 = -0.1');
  T.ok(M.status === 'blocked', 'Son tablo: veto nedeniyle optimal');

  // Alternatif eşitlik yolu (LIP çıkarsa) aynı çözüme varır
  T.ok(M.tieAlt && M.tieAlt.afterAltPivot3, 'tieAlt verisi var');
  T.near(M.tieAlt.afterAltPivot3.vals[0], 6, 1e-9, 'Alternatif yol x1 = 6');
  T.near(M.tieAlt.afterAltPivot3.vals[1], 0, 1e-9, 'Alternatif yol x2 = 0');
  T.near(M.tieAlt.afterAltPivot3.z[2], 5, 1e-9, 'Alternatif yol z3 = 5');

  // Bağımsız Gauss-Jordan + lexLP
  const ts0 = X.turnScenario(0);
  indepVerify(M, 'seed 0 main');
  indepVerify(ts0.turn, 'seed 0 turn');

  // Seed 0 tüm tablo / sayı / MCQ kontrolleri
  T.table(X.pricingTable(M), 'seed 0 pricingTable');
  T.table(X.ratioTable(M, 0), 'seed 0 ratioTable');
  T.specs(X.pivotSpecs(M, 0), 'seed 0 pivot1Specs');
  T.specs(X.pivotSpecs(M, 1), 'seed 0 pivot2Specs');
  T.specs(X.readSolutionSpecs(M), 'seed 0 readSol');
  T.specs(X.readSolutionSpecs(ts0.turn), 'seed 0 turn readSol');
  T.mcq(sc0.step1Q, 'seed 0 step1Q');
  T.mcq(sc0.bvQ, 'seed 0 bvQ');
  T.mcq(sc0.optQ, 'seed 0 optQ');
  Object.entries(ts0.turnQ).forEach(([k, q]) => T.mcq(q, `seed 0 turnQ.${k}`));
  sc0.quiz.forEach((q, i) => T.mcq(q, `seed 0 quiz${i + 1}`));
  checkVetoCases(sc0.vetos, 'seed 0');
  T.deterministic(0);
  T.ok(JSON.stringify(ts0) === JSON.stringify(X.turnScenario(0)), 'seed 0 turnScenario deterministik');
}

// ---------------------------------------------------------------- 2) Adım 1: weightTradeoff doğrulaması
{
  const a = X.weightTradeoff(10, 0);
  T.ok(a.wrongPick && a.planB.score === 2.5, 'M=10 Plan B1 yanlış seçim (2.5 < 5)');
  const b = X.weightTradeoff(20, 0);
  T.ok(b.tie && b.planB.score === 5, 'M=20 Plan B1 eşitlik (5 = 5)');
  const c = X.weightTradeoff(30, 0);
  T.ok(!c.wrongPick && !c.tie && c.planB.score === 7.5, 'M=30 Plan B1 doğru (7.5 > 5)');
  const d = X.weightTradeoff(40, 1);
  T.ok(d.wrongPick && d.planB.score === 4, 'M=40 Plan B2 hâlâ yanlış (4 < 5)');
}

// ---------------------------------------------------------------- 3) Rastgele seed'ler (varsayılan 320)
const N = +(process.argv[2] || 320);
let blockedCnt = 0, noPosCnt = 0, hard0 = 0, hard1 = 0, plusGoal = 0;

for (let i = 1; i <= N; i++) {
  const s = i * 7919;
  const sc = W.scenario(s);
  const ts = X.turnScenario(s);
  const tag = `seed ${s}`;
  T.ok(!sc.def && sc.seed === s, `${tag}: rastgele bayraklar`);
  T.ok(sc.main.iters.length === 2, `${tag}: main 2 pivot`);
  T.ok(ts.turn.iters.length === 2, `${tag}: turn 2 pivot`);

  if (sc.main.status === 'blocked') blockedCnt++; else noPosCnt++;
  if (sc.main.h === 0) hard0++; else hard1++;
  if (sc.main.inst.prio.some((p) => p.side === '+')) plusGoal++;

  // Bağımsız Gauss-Jordan + lexLP doğrulaması
  indepVerify(sc.main, `${tag} main`);
  indepVerify(ts.turn, `${tag} turn`);

  // Tüm rastgele sayılar en fazla 2 ondalıklı
  [sc.main, ts.turn].forEach((P, idx) => {
    const lbl = `${tag} ${idx ? 'turn' : 'main'}`;
    [P.init, P.iters[0].after, P.final].forEach((S) => {
      S.rhs.concat(S.z).forEach((v) => T.ok(OR.F(v).isNice(2), `${lbl}: ≤2 ondalık (${v})`));
    });
  });

  // Tüm soru ve tablolar
  T.table(X.pricingTable(sc.main), `${tag} pricingTable`);
  T.table(X.ratioTable(sc.main, 0), `${tag} ratioTable`);
  T.specs(X.pivotSpecs(sc.main, 0), `${tag} pivot1Specs`);
  T.specs(X.pivotSpecs(sc.main, 1), `${tag} pivot2Specs`);
  T.specs(X.readSolutionSpecs(sc.main), `${tag} readSol`);
  T.specs(X.readSolutionSpecs(ts.turn), `${tag} turn readSol`);

  T.mcq(sc.step1Q, `${tag} step1Q`);
  T.mcq(sc.bvQ, `${tag} bvQ`);
  T.mcq(sc.optQ, `${tag} optQ`);
  T.mcq(sc.leave2Q, `${tag} leave2Q`);
  Object.entries(ts.turnQ).forEach(([k, q]) => T.mcq(q, `${tag} turnQ.${k}`));
  sc.quiz.forEach((q, idx) => T.mcq(q, `${tag} quiz${idx + 1}`));
  checkVetoCases(sc.vetos, tag);

  if (i <= 25) {
    T.deterministic(s);
    T.ok(JSON.stringify(ts) === JSON.stringify(X.turnScenario(s)), `${tag}: turnScenario deterministik`);
  }
}

T.ok(blockedCnt > 0 && noPosCnt > 0, `durum çeşitliliği (blocked=${blockedCnt}, noPos=${noPosCnt})`);
T.ok(hard0 > 0 && hard1 > 0, `kısıt çeşitliliği (h0=${hard0}, h1=${hard1})`);
T.ok(plusGoal > 0, `≤ hedef (s+) çeşitliliği (plusGoal=${plusGoal})`);

T.done(`${N} seed · blocked=${blockedCnt}, noPos=${noPosCnt}, h0=${hard0}, h1=${hard1}`);
