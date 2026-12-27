// Kullanım: node tests/walk-convexity.test.js [seedSayısı]
// js/walks/convexity.js (4.4 adım adım anlatım) için:
//   1) Ders notu kontrol sayıları sabit olarak (Ex 4.7, 4.8, 4.10, 4.11, 4.12, 4.13, 4.14, 4.15 + semidefinite tuzağı)
//   2) Adım 1 küme geometrisi, Adım 2 kiriş kuralı, Adım 5/6/7 sabit soru ve MCQ doğrulaması
//   3) Rastgele seed'ler (varsayılan 400): bağımsız özdeğer (Jacobi) + bağımsız determinant ile doğrulama,
//      T.table / T.specs / T.mcq, ilk 25 seed'de T.deterministic
const T = require('./walk-kit')('4.4', ['js/drills/nlp-calc.js', 'js/walks/convexity.js']);
const { W, X, ok, near } = T;

ok(W.steps.length === 10, `walk 4.4: 10 adım (bulunan ${W.steps.length})`);

// ------------------------------------------------------------------ Bağımsız doğrulayıcılar
// 1) Bağımsız determinant (kofaktör açılımı, float)
function indepDet(M) {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  let s = 0;
  for (let j = 0; j < n; j++) {
    const sub = M.slice(1).map((r) => r.filter((_, k) => k !== j));
    s += (j % 2 ? -1 : 1) * M[0][j] * indepDet(sub);
  }
  return s;
}

// 2) Bağımsız simetrik matris özdeğerleri (Jacobi yöntemi) → definite/semidefinite sınıflandırması
function jacobiEigs(M) {
  const n = M.length;
  const A = M.map((r) => r.slice());
  for (let iter = 0; iter < 120; iter++) {
    let p = 0, q = 1, mx = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j]) > mx) { mx = Math.abs(A[i][j]); p = i; q = j; }
    }
    if (mx < 1e-12) break;
    const tau = (A[q][q] - A[p][p]) / (2 * A[p][q]);
    const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t), s = t * c;
    const app = A[p][p], aqq = A[q][q], apq = A[p][q];
    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = A[q][p] = 0;
    for (let k = 0; k < n; k++) if (k !== p && k !== q) {
      const akp = A[k][p], akq = A[k][q];
      A[k][p] = A[p][k] = c * akp - s * akq;
      A[k][q] = A[q][k] = s * akp + c * akq;
    }
  }
  return Array.from({ length: n }, (_, i) => A[i][i]);
}

function indepClassify(M) {
  const eigs = jacobiEigs(M);
  const eps = 1e-9;
  const pos = eigs.filter((e) => e > eps).length;
  const neg = eigs.filter((e) => e < -eps).length;
  const zero = eigs.length - pos - neg;
  if (zero === eigs.length) return 'zero';
  if (pos === eigs.length) return 'sconvex';
  if (neg === eigs.length) return 'sconcave';
  if (neg === 0 && pos > 0) return 'convex';
  if (pos === 0 && neg > 0) return 'concave';
  return 'neither';
}

// ------------------------------------------------------------------ 1) Ders notu kontrol sayıları (sabit)
{
  // Ex 4.10 A: [[-2, -1], [-1, -4]] → PM: -2, -4, 7
  const pmA = X.pminorsNum(X.EX410_A);
  near(pmA[0][0].val, -2, 1e-9, 'Ex 4.10 A 1. PM (leading) = -2');
  near(pmA[0][1].val, -4, 1e-9, 'Ex 4.10 A 1. PM = -4');
  near(pmA[1][0].val, 7, 1e-9, 'Ex 4.10 A 2. PM = 7');
  ok(X.classifyH(X.EX410_A) === 'sconcave' && indepClassify(X.EX410_A) === 'sconcave', 'Ex 4.10 A negative definite');

  // Ex 4.10 B: [[-2, 1, 3], [5, -4, 2], [6, 3, 7]] → 1. PM: -2, -4, 7; 2. PM: 3, -32, -34; 3. PM: 162
  const pmB = X.pminorsNum(X.EX410_B);
  ok(pmB[0].map((m) => m.val).join(',') === '-2,-4,7', `Ex 4.10 B 1. PM = -2,-4,7 (got ${pmB[0].map((m) => m.val)})`);
  ok(pmB[1].map((m) => m.val).join(',') === '3,-32,-34', `Ex 4.10 B 2. PM = 3,-32,-34 (got ${pmB[1].map((m) => m.val)})`);
  near(pmB[2][0].val, 162, 1e-9, 'Ex 4.10 B 3. PM = 162');
  near(X.subDet(X.EX410_B, [0, 1]), 3, 1e-9, 'subDet Ex 4.10 B [0,1] = 3');
  near(X.subDet(X.EX410_B, [0, 2]), -32, 1e-9, 'subDet Ex 4.10 B [0,2] = -32');
  near(X.subDet(X.EX410_B, [1, 2]), -34, 1e-9, 'subDet Ex 4.10 B [1,2] = -34');
  near(X.subDet(X.EX410_B, [0, 1, 2]), 162, 1e-9, 'subDet Ex 4.10 B [0,1,2] = 162');

  // Ex 4.11: x1^2 + 2x1x2 + x2^2 → H = [[2,2],[2,2]], PM 2, 2, 0 → convex (strict değil)
  const pm11 = X.pminorsNum(X.NOTES_EX.ex411.H);
  ok(pm11[0].map((m) => m.val).join(',') === '2,2' && pm11[1][0].val === 0, 'Ex 4.11 PM = 2, 2, 0');
  ok(X.classifyH(X.NOTES_EX.ex411.H) === 'convex' && indepClassify(X.NOTES_EX.ex411.H) === 'convex', 'Ex 4.11 convex (not strict)');

  // Ex 4.12: 1. PM 2, 2, 4; 2. PM 7, 7, 3; 3. PM 6 → strictly convex
  const pm12 = X.pminorsNum(X.NOTES_EX.ex412.H);
  ok(pm12[0].map((m) => m.val).join(',') === '2,2,4', 'Ex 4.12 1. PM = 2, 2, 4');
  // subsets(3,2): [0,1] (del 3) -> 3, [0,2] (del 2) -> 7, [1,2] (del 1) -> 7
  ok(pm12[1].map((m) => m.val).join(',') === '3,7,7', `Ex 4.12 2. PM = 3, 7, 7 (got ${pm12[1].map((m) => m.val)})`);
  near(pm12[2][0].val, 6, 1e-9, 'Ex 4.12 3. PM = 6');
  ok(X.classifyH(X.NOTES_EX.ex412.H) === 'sconvex' && indepClassify(X.NOTES_EX.ex412.H) === 'sconvex', 'Ex 4.12 strictly convex');

  // Ex 4.13: LPM -2, 3.75, -15 → strictly concave
  const pm13 = X.pminorsNum(X.NOTES_EX.ex413.H);
  near(pm13[0].find((m) => m.leading).val, -2, 1e-9, 'Ex 4.13 D1 = -2');
  near(pm13[1].find((m) => m.leading).val, 3.75, 1e-9, 'Ex 4.13 D2 = 3.75');
  near(pm13[2][0].val, -15, 1e-9, 'Ex 4.13 D3 = -15');
  ok(X.classifyH(X.NOTES_EX.ex413.H) === 'sconcave' && indepClassify(X.NOTES_EX.ex413.H) === 'sconcave', 'Ex 4.13 strictly concave');

  // Ex 4.14: H = [[2, -3], [-3, 4]], 1. PM 2, 4; 2. PM -1 → neither
  const pm14 = X.pminorsNum(X.NOTES_EX.ex414.H);
  ok(pm14[0].map((m) => m.val).join(',') === '2,4' && pm14[1][0].val === -1, 'Ex 4.14 PM = 2, 4, -1');
  ok(X.classifyH(X.NOTES_EX.ex414.H) === 'neither' && indepClassify(X.NOTES_EX.ex414.H) === 'neither', 'Ex 4.14 neither');

  // Ex 4.15: H = [[2, 0], [0, -2]] → PM 2, -2, -4 → saddle (neither)
  const pm15 = X.pminorsNum(X.NOTES_EX.ex415.H);
  ok(pm15[0].map((m) => m.val).join(',') === '2,-2' && pm15[1][0].val === -4, 'Ex 4.15 PM = 2, -2, -4');
  ok(X.classifyH(X.NOTES_EX.ex415.H) === 'neither' && indepClassify(X.NOTES_EX.ex415.H) === 'neither', 'Ex 4.15 saddle (neither)');

  // Semidefinite leading-only tuzağı: [[0,0],[0,-1]] leading PM'ler 0, 0 ama concave!
  const trapH = [[0, 0], [0, -1]];
  ok(X.classifyH(trapH) === 'concave' && indepClassify(trapH) === 'concave', 'Tuzak [[0,0],[0,-1]] = concave (convex değil)');
}

// ------------------------------------------------------------------ 2) Adım 1 (Ex 4.7) & Adım 2 (Kiriş)
{
  ok(X.EX47_SETS.length === 7, 'Ex 4.7: 7 küme');
  X.EX47_SETS.forEach((s) => {
    const chk = X.checkSegmentInSet(s.id, s.initP, s.initQ);
    ok(chk.pIn && chk.qIn, `Ex 4.7 ${s.id}: başlangıç noktaları kümede`);
    if (s.convex) ok(chk.allIn, `Ex 4.7 ${s.id}: convex başlangıç parçası kümede`);
    else ok(!chk.allIn && !!chk.outPt, `Ex 4.7 ${s.id}: convex olmayan başlangıç parçası dışarı çıkar`);
  });

  // Convex kümelerde (B, C, BnC) rastgele çiftler hep içeride kalmalı
  const rGeo = T.OR.rng(20261228);
  ['B', 'C', 'BnC'].forEach((id) => {
    const insidePts = [];
    for (let k = 0; k < 2000 && insidePts.length < 40; k++) {
      const pt = [rGeo() * 10, rGeo() * 7.5];
      if (X.inSet(id, pt)) insidePts.push(pt);
    }
    ok(insidePts.length >= 25, `Ex 4.7 ${id}: yeterli iç nokta bulundu (${insidePts.length})`);
    let bad = 0;
    for (let i = 0; i < 60; i++) {
      const p = rGeo.pick(insidePts), q = rGeo.pick(insidePts);
      if (!X.checkSegmentInSet(id, p, q).allIn) bad++;
    }
    ok(bad === 0, `Ex 4.7 ${id}: convex kümede tüm rastgele doğru parçaları içeride (${bad} ihlal)`);
  });

  // Adım 2: kiriş kuralı
  const eCvx = X.chordEval('cvx', -1, 2, 0.5);
  near(eCvx.xm, 0.5, 1e-9, 'kiriş cvx xm');
  near(eCvx.fxm, 0.25, 1e-9, 'kiriş cvx f(0.5) = 0.25');
  near(eCvx.chord, 2.5, 1e-9, 'kiriş cvx kiriş = 2.5');
  ok(eCvx.diff > 0, 'kiriş cvx: kiriş eğrinin üstünde');

  const eCcv = X.chordEval('ccv', -1, 2, 0.5);
  ok(eCcv.diff < 0, 'kiriş ccv: kiriş eğrinin altında');

  const eLin = X.chordEval('lin', -1, 2, 0.35);
  near(eLin.diff, 0, 1e-9, 'kiriş lin: kiriş = eğri');
}

// ------------------------------------------------------------------ 3) Sabit soru & MCQ doğrulaması (Adım 5, 6, 7)
{
  T.specs(X.pmStepSpecs(), 'adım 5 (Ex 4.10)');
  const nSp = X.notesExSpecs();
  T.specs(nSp.ex412, 'adım 7 Ex 4.12');
  T.specs(nSp.ex413, 'adım 7 Ex 4.13');
  T.specs(nSp.ex414, 'adım 7 Ex 4.14');
  const nMq = X.notesExMcqs();
  T.mcq(nMq.ex412, 'adım 7 MCQ 4.12');
  T.mcq(nMq.ex413, 'adım 7 MCQ 4.13');
  T.mcq(nMq.ex414, 'adım 7 MCQ 4.14');
  T.mcq(X.step6TrapMcq(), 'adım 6 tuzak MCQ');
}

// ------------------------------------------------------------------ 4) Seed 0 kontrolü
{
  const sc0 = W.scenario(0);
  ok(sc0.hessProb.notes && sc0.hessProb.ex === '4.11' && sc0.hessProb.cls === 'convex', 'seed 0 adım 4 = Ex 4.11');
  ok(sc0.turn.notInNotes && sc0.turn.n === 2 && sc0.turn.cls === 'sconcave', 'seed 0 adım 9 = 2×2 strictly concave');
  near(sc0.turn.pm[1][0].val, 20, 1e-9, 'seed 0 adım 9 det H = 20');
  T.table(X.hessianTable(sc0.hessProb), 'seed 0 adım 4 tablo');
  T.table(X.hessianTable(sc0.turn), 'seed 0 adım 9 tablo');
  T.specs(X.turnPmSpecs(sc0.turn), 'seed 0 adım 9 PM');
  T.mcq(X.turnClassMcq(sc0.turn), 'seed 0 adım 9 sınıf');
  ok(sc0.quiz.length === 5, 'seed 0 quiz: 5 soru');
  sc0.quiz.forEach((q, i) => T.mcq(q, `seed 0 quiz ${i + 1}`));
}

// ------------------------------------------------------------------ 5) Rastgele seed'ler (400 seed, bağımsız doğrulama)
function verifyQuad(P, tag) {
  const n = P.n;
  ok(P.H.length === n && P.H.every((r) => r.length === n), `${tag}: H boyutu ${n}×${n}`);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) ok(P.H[i][j] === P.H[j][i], `${tag}: H simetrik`);
  // Bağımsız özdeğer sınıflandırması ile tam uyum
  ok(P.cls === indepClassify(P.H), `${tag}: classifyH (${P.cls}) == Jacobi (${indepClassify(P.H)})`);
  // Bağımsız determinant ile tüm principal minor'lar
  P.pm.forEach((lvl) => lvl.forEach((m) => {
    const sub = m.idx.map((i) => m.idx.map((j) => P.H[i][j]));
    near(m.val, indepDet(sub), 1e-9, `${tag} PM [${m.idx.join(',')}]`);
  }));
  T.text(P.txt, `${tag} f(x)`);
}

const N = +(process.argv[2] || 400);
const clsCounts = {};
let n2Count = 0, n3Count = 0;
for (let seed = 1; seed <= N; seed++) {
  const s = seed * 7919;
  const sc = W.scenario(s);
  const tag = `seed ${s}`;
  ok(!sc.def && sc.seed === s, `${tag}: rastgele`);
  verifyQuad(sc.hessProb, `${tag} hess`);
  verifyQuad(sc.turn, `${tag} turn`);

  clsCounts[sc.turn.cls] = (clsCounts[sc.turn.cls] || 0) + 1;
  if (sc.turn.n === 2) n2Count++; else if (sc.turn.n === 3) n3Count++;

  T.table(X.hessianTable(sc.hessProb), `${tag} adım 4 tablo`);
  T.table(X.hessianTable(sc.turn), `${tag} adım 9 tablo`);
  T.specs(X.turnPmSpecs(sc.turn), `${tag} adım 9 PM`);
  T.mcq(X.turnClassMcq(sc.turn), `${tag} adım 9 sınıf`);
  sc.quiz.forEach((q, i) => T.mcq(q, `${tag} quiz ${i + 1}`));

  if (seed <= 25) T.deterministic(s);
}

ok(n2Count > 0 && n3Count > 0, `turn n=2 ve n=3 karışık (n2=${n2Count}, n3=${n3Count})`);
['sconvex', 'convex', 'sconcave', 'concave', 'neither'].forEach((c) => {
  ok((clsCounts[c] || 0) > 10, `turn sınıf çeşitliliği ${c}: ${clsCounts[c] || 0}`);
});

T.done(`${N} seed · n2=${n2Count}, n3=${n3Count} · sınıflar=${JSON.stringify(clsCounts)}`);
