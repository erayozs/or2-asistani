/* Adım adım interaktif anlatım — 3.2.2 Goal Programming Simplex (ders notu s. 52–54, Örnek 4: Preemptive Priceler).
   OR.registerWalk({ topic: '3.2.2', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Preemptive Priceler, 3 tablo; Pivot 2 eşitliğinde notlar Budget satırını seçer) ve adım 8 için
   genSimplex ile sabit bir 2-pivotluk örnek (notlarda yok); başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   GP simplex çözücüsü ve üreteci çağrı anında OR.drills['gp-simplex'] üzerinden kullanılır.
   Saf kısım Node'da test edilir: tests/walk-gp-simplex.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, num, near, clamp, subs, trap, mcq, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, fitW, onResize, hatchDef,
  } = K;

  const drill = () => OR.drills['gp-simplex'];

  // ------------------------------------------------------------------ sabitler & biçimlendirme (saf)
  const PRICELER_INST = {
    goals: [
      { a: [7, 3], t: 40 },
      { a: [10, 5], t: 60 },
      { a: [5, 4], t: 35 },
    ],
    hard: [{ a: [100, 60], b: 600 }],
    prio: [
      { g: 0, side: '-' },
      { g: 1, side: '-' },
      { g: 2, side: '-' },
    ],
  };
  const PRICELER_GNAMES = ['HIM', 'LIP', 'HIW'];
  const PRICELER_HNAMES = ['Budget'];

  // Adım 8 seed 0 için sabit 2-pivotluk temiz problem (notlarda yok; gpSimplex ile anında çözülür)
  const TURN_SEED0_INST = {
    goals: [
      { a: [4, 3], t: 11 },
      { a: [1, 6], t: 4 },
      { a: [6, 1], t: 45 },
    ],
    hard: [],
    prio: [
      { g: 0, side: '-' },
      { g: 1, side: '+' },
      { g: 2, side: '-' },
    ],
  };

  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const Pk = (k) => `P<sub>${k + 1}</sub>`;
  const dv = (g, side) => `s<sub>${g + 1}</sub><sup>${side === '-' ? '−' : '+'}</sup>`;

  // Ondalık biçim (asla a/b yok, eksi işareti "−")
  const fmtV = (v, p) => {
    const x = Math.abs(v) < 1e-10 ? 0 : v;
    return dec(x, p != null ? p : 4);
  };

  // c · P_{k+1} gösterimi ("7P₁", "−P₂", "1.4286P₂", "0")
  const fmtP = (v, k, p) => {
    const x = Math.abs(v) < 1e-10 ? 0 : v;
    if (x === 0) return '0';
    if (Math.abs(x - 1) < 1e-10) return Pk(k);
    if (Math.abs(x + 1) < 1e-10) return '−' + Pk(k);
    return fmtV(x, p) + Pk(k);
  };

  // Doğrusal ifade (ekranda daima ondalık): [7, 3] → "7x₁ + 3x₂"
  const fmtLin = (a) => {
    const parts = [];
    a.forEach((c, i) => {
      if (Math.abs(c) < 1e-10) return;
      const neg = c < 0;
      const mag = Math.abs(c);
      const coef = Math.abs(mag - 1) < 1e-10 ? '' : fmtV(mag, 2);
      const term = `${coef}x<sub>${i + 1}</sub>`;
      if (!parts.length) parts.push((neg ? '−' : '') + term);
      else parts.push((neg ? ' − ' : ' + ') + term);
    });
    return parts.join('') || '0';
  };

  // Güvenli tuzak: doğru cevabın 4*tol + 0.01 çevresindeki yuvarlama hatalarında asla tetiklenmez
  const safeTrap = (ans, wrong, tol, msg) => {
    const t = tol || 1e-4;
    if (!Number.isFinite(wrong)) return null;
    if (Math.abs(wrong - ans) <= Math.max(0.05, 4 * t + 0.015)) return null;
    return trap(ans, wrong, Math.min(0.01, Math.max(t, 0.002)), msg);
  };

  // ------------------------------------------------------------------ GP simplex paketleme (JSON-dostu, BigInt'siz)
  function packFrac(f) {
    return r4(f.toNumber());
  }

  // Tek bir pivot adımı (OR.F ile tam hesap) — yalnız ders notu örneğinin Pivot 2 eşitliğinde Budget satırını seçmek için
  function pivotSnapExact(S, pr, col) {
    const T = S.T.map((r) => r.slice());
    const rhs = S.rhs.slice();
    const basis = S.basis.slice();
    const row0 = S.row0.map((r) => r.slice());
    const z = S.z.slice();
    const pv = T[pr][col];
    T[pr] = T[pr].map((c) => c.div(pv));
    rhs[pr] = rhs[pr].div(pv);
    for (let i = 0; i < T.length; i++) {
      if (i === pr || T[i][col].isZero()) continue;
      const f = T[i][col];
      T[i] = T[i].map((c, j) => c.sub(f.mul(T[pr][j])));
      rhs[i] = rhs[i].sub(f.mul(rhs[pr]));
    }
    for (let k = 0; k < row0.length; k++) {
      const f = row0[k][col];
      if (f.isZero()) continue;
      row0[k] = row0[k].map((c, j) => c.sub(f.mul(T[pr][j])));
      z[k] = z[k].sub(f.mul(rhs[pr]));
    }
    const leaving = basis[pr];
    basis[pr] = col;
    return { after: { T, rhs, basis, row0, z }, pivot: pv, leaving };
  }

  function packSnap(S, N) {
    const T = S.T.map((r) => r.map(packFrac));
    const rhs = S.rhs.map(packFrac);
    const basis = S.basis.slice();
    const row0 = S.row0.map((r) => r.map(packFrac));
    const z = S.z.map(packFrac);
    const vals = Array(N).fill(0);
    basis.forEach((b, i) => { vals[b] = rhs[i]; });
    return { T, rhs, basis, row0, z, vals };
  }

  function classifyFinal(S, N, Kcnt) {
    const unmet = [];
    for (let k = 0; k < Kcnt; k++) if (Math.abs(S.z[k]) > 1e-9) unmet.push(k);
    const unmetCls = unmet.map((k) => {
      const pos = [];
      for (let j = 0; j < N; j++) {
        if (!S.basis.includes(j) && S.row0[k][j] > 1e-9) {
          const blockedBy = [];
          for (let i = 0; i < k; i++) if (S.row0[i][j] < -1e-9) blockedBy.push(i);
          pos.push({ j, blockedBy });
        }
      }
      return { k, pos, kind: pos.length ? 'blocked' : 'noPos' };
    });
    const status = !unmet.length ? 'allmet' : unmetCls[0].kind;
    return { status, unmetCls };
  }

  function packRun(R, meta) {
    const N = R.N;
    const cols = R.cols.map((c) => ({ html: c.html, kind: c.kind, g: c.g != null ? c.g : -1, side: c.side || '' }));
    const inst = {
      goals: R.inst.goals.map((g) => ({ a: g.a.slice(), t: g.t })),
      hard: (R.inst.hard || []).map((h) => ({ a: h.a.slice(), b: h.b })),
      prio: R.inst.prio.map((p) => ({ g: p.g, side: p.side })),
    };
    const raw = {
      row0: R.raw.row0.map((r) => r.map(packFrac)),
      z: R.raw.z.map(packFrac),
    };
    const init = packSnap(R.init, N);
    const iters = R.iters.map((it) => ({
      before: packSnap(it.before, N),
      enter: {
        k: it.enter.k,
        j: it.enter.j,
        pos: it.enter.pos.slice(),
        ok: it.enter.ok.slice(),
        skipped: (it.enter.skipped || []).map((sk) => ({ k: sk.k, pos: sk.pos.slice() })),
      },
      ratios: it.ratios.map((q) => ({ i: q.i, r: packFrac(q.r) })),
      pr: it.pr,
      pivot: packFrac(it.pivot),
      leaving: it.leaving,
      after: packSnap(it.after, N),
    }));
    const fin = packSnap(R.final, N);
    const finCls = classifyFinal(fin, N, R.K);
    return Object.assign({
      inst,
      cols,
      N,
      n: R.n,
      m: R.m,
      h: R.h,
      K: R.K,
      raw,
      init,
      priced: R.priced.slice(),
      iters,
      final: fin,
      status: finCls.status,
      unmetCls: finCls.unmetCls,
      colOf: (g, side) => 2 + 2 * g + (side === '-' ? 0 : 1),
      places: 2,
      notes: false,
      goalNames: ['Goal 1', 'Goal 2', 'Goal 3'],
      hardNames: R.h ? ['Kısıt'] : [],
      tieAlt: null,
    }, meta || {});
  }

  // Ders notu örneği (Örnek 4: Preemptive Priceler, s. 53–54)
  function pricelerNotes() {
    const D = drill();
    const R0 = D.gpSimplex(PRICELER_INST); // Pivot 1 aynı; Pivot 2'de s₂⁻ seçer (alternatif yol)
    const it1 = R0.iters[0];
    const it2Alt = R0.iters[1];
    // Notlardaki seçim: Pivot 2'de eşitlik (LIP = 2, Budget = 2) → Budget (Row 4, indeks 3) çıkar
    const p2Notes = pivotSnapExact(it1.after, 3, it2Alt.enter.j);
    const notesR = Object.assign({}, R0, {
      iters: [
        it1,
        {
          before: it1.after,
          enter: it2Alt.enter,
          ratios: it2Alt.ratios,
          pr: 3,
          pivot: p2Notes.pivot,
          leaving: p2Notes.leaving,
          after: p2Notes.after,
        },
      ],
      final: p2Notes.after,
    });
    const packed = packRun(notesR, {
      notes: true,
      places: 4,
      goalNames: PRICELER_GNAMES,
      hardNames: PRICELER_HNAMES,
      tieAlt: {
        altLeaveRow: 1,
        altLeaveCol: it2Alt.leaving,
        afterAltPivot2: packSnap(it2Alt.after, R0.N),
        pivot3Enter: R0.iters[2] ? R0.iters[2].enter.j : 1,
        pivot3Leave: R0.iters[2] ? R0.iters[2].leaving : 8,
        afterAltPivot3: packSnap(R0.final, R0.N),
      },
    });
    // JSON-serializable olması için fonksiyon alanını kaldır
    delete packed.colOf;
    return packed;
  }

  function genTwoPivot(r) {
    const D = drill();
    for (let t = 0; t < 40; t++) {
      const R = D.genSimplex(r);
      if (R.iters.length === 2) {
        const p = packRun(R, { notes: false, places: 2 });
        delete p.colOf;
        return p;
      }
    }
    const R = D.genSimplex(r);
    const p = packRun(R, { notes: false, places: 2 });
    delete p.colOf;
    return p;
  }

  function colOf(g, side) {
    return 2 + 2 * g + (side === '-' ? 0 : 1);
  }

  // ------------------------------------------------------------------ Adım 1, 2, 4, 5, 6, 7, 8, 9 saf soru üreteçleri
  // Adım 1: Tek Row 0 vs n tane Row 0 ağırlık deneyi (saf hesap)
  function weightTradeoff(M, planIdx) {
    const plans = [
      { id: 'b1', name: 'Plan B₁', s2: 0.25, s3: 0, breakM: 20, desc: 'P₂ hedefine 0.25 eksik, P₃ tam' },
      { id: 'b2', name: 'Plan B₂', s2: 0.1, s3: 0, breakM: 50, desc: 'P₂ hedefine 0.10 eksik, P₃ tam' },
    ];
    const planA = { name: 'Plan A (preemptive)', s2: 0, s3: 5, score: 5 };
    const b = plans[planIdx === 1 ? 1 : 0];
    const scoreB = r4(M * b.s2 + b.s3);
    const wrongPick = scoreB < planA.score - 1e-9;
    const tie = Math.abs(scoreB - planA.score) <= 1e-9;
    return { M, planA, planB: Object.assign({}, b, { score: scoreB }), wrongPick, tie };
  }

  function genStep1Mcq(rs) {
    return mcq(rs,
      'Preemptive GP (P<sub>1</sub> ⋙ P<sub>2</sub> ⋙ P<sub>3</sub>) için bir tabloda <b>z<sub>1</sub> = 0</b>, <b>z<sub>2</sub> = 2.8571P<sub>2</sub></b>, <b>z<sub>3</sub> = 6.4286P<sub>3</sub></b> okunuyor. Giren değişkeni aramak için ilk olarak hangi satıra bakılır?',
      [
        'Row 0 (goal 2) — karşılanmamış en yüksek öncelikli hedef',
        'Row 0 (goal 1) — en yüksek öncelik olduğu için hep ona bakılır',
        'Row 0 (goal 3) — sapma değeri (6.4286) en büyük olduğu için',
        'Üç satırın katsayılarını toplayıp tek bir satıra bakılır',
      ],
      0,
      'Goal 1 zaten karşılandı (z<sub>1</sub> = 0). Kural: karşılanmamış (z<sub>k</sub> &gt; 0) <b>en yüksek öncelikli</b> hedef seçilir ⇒ Row 0 (goal 2).',
      {
        1: 'Goal 1 zaten karşılandı (z₁ = 0); karşılanmış bir hedefin satırına bakılmaz (yalnız veto kontrolünde kullanılır).',
        2: 'Sayısal büyüklük önceliğin önüne geçmez: P₂ ⋙ P₃ olduğu için önce Goal 2 ele alınır.',
        3: 'Satırları toplamak P₁, P₂, P₃ ağırlıklarını eşitlemek demektir; preemptive sıralamayı bozar.',
      });
  }

  // Adım 2: Başlangıç BV sorusu + Row 0 temizleme tablosu
  function bvMcq(M, rs) {
    const bvTxt = M.init.basis.map((b) => M.cols[b].html).join(', ');
    const plusSet = M.inst.goals.map((_, g) => dv(g, '+')).concat(M.h ? [`s<sub>${M.m + 1}</sub>`] : []).join(', ');
    const xSet = `x<sub>1</sub>, x<sub>2</sub>${M.h ? `, s<sub>${M.m + 1}</sub>` : ''}`;
    const allDev = M.inst.goals.map((_, g) => `${dv(g, '-')}, ${dv(g, '+')}`).join(', ');
    return mcq(rs,
      'Başlangıçta x<sub>1</sub> = 0, x<sub>2</sub> = 0 alınıyor. Her kısıtta +1 katsayılı ve negatif olmayan bir temel değişken seçilirse <b>başlangıç BV</b> kümesi hangisi olur?',
      [
        `{${bvTxt}}`,
        `{${plusSet}}`,
        `{${xSet}}`,
        `{${allDev}}`,
      ],
      0,
      `x = 0 iken her goal kısıtında s<sub>i</sub><sup>−</sup> değişkeninin katsayısı +1 olduğu için s<sub>i</sub><sup>−</sup> = hedef ≥ 0 olur${M.h ? `; kesin kısıtta slack ${M.cols[M.N - 1].html}` : ''}. ⇒ BV = {${bvTxt}}.`,
      {
        1: 'sᵢ⁺ değişkeninin kısıttaki katsayısı −1 olduğundan x = 0 iken negatif değer alırdı; temel değişken olamaz.',
        2: 'Başlangıçta x₁ ve x₂ temel dışı (0) alınır; ayrıca temel değişken sayısı kısıt sayısına eşit olmalıdır.',
        3: 'Temel değişken sayısı kısıt sayısına eşit olmalı; ayrıca bir hedefte sᵢ⁻ ile sᵢ⁺ aynı anda temel olamaz.',
      }, { optw: 185 });
  }

  function pricingTable(M) {
    const p0 = M.inst.prio[0];
    const g0 = M.inst.goals[p0.g];
    const r0 = M.init.row0[0];
    const cPlus = colOf(p0.g, '+');
    const tol = 1e-4;
    const cellSpec = (ans, aria, traps, hint) => ({
      ans,
      tol,
      show: fmtV(ans, 2),
      aria,
      traps: (traps || []).filter(Boolean),
      hint,
    });
    const rows = [
      [
        `Row 0 (${M.goalNames[0]} · ${Pk(0)})`,
        cellSpec(r0[0], 'Row 0 goal 1 x1 katsayısı', [
          safeTrap(r0[0], -r0[0], tol, 'İşaret ters: P₁ × Row 1 satırını çıkarmıyor, <b>ekliyorsun</b>.'),
          safeTrap(r0[0], g0.a[1], tol, 'Bu x₂ sütununun katsayısı; ilk sütun x₁ katsayısıdır.'),
        ], 'z₁ − P₁s₁⁻ = 0 satırına P₁ × Row 1 ekle ve x₁ katsayısını oku.'),
        cellSpec(r0[1], 'Row 0 goal 1 x2 katsayısı', [
          safeTrap(r0[1], -r0[1], tol, 'İşaret ters: P₁ × Row 1 satırını <b>ekle</b>.'),
          safeTrap(r0[1], g0.a[0], tol, 'Bu x₁ sütununun katsayısı; ikinci sütun x₂ katsayısıdır.'),
        ], 'P₁ × Row 1 eklendiğinde x₂ katsayısı doğrudan kısıttaki x₂ katsayısına eşit olur.'),
        cellSpec(r0[cPlus], 'Row 0 goal 1 s1 artı katsayısı', [
          safeTrap(r0[cPlus], 1, tol, 'Kısıtta s₁⁺ teriminin işareti eksi (−1); P₁ ile çarpıp ekleyince negatif kalır.'),
          safeTrap(r0[cPlus], 0, tol, 's₁⁺ temel dışı olduğu için yok olmaz; kısıttaki −1 katsayısı satıra taşınır.'),
        ], 'Goal kısıtında + s₁⁻ − s₁⁺ = hedef biçiminde s₁⁺ katsayısı −1 dir.'),
        cellSpec(M.init.z[0], 'Row 0 goal 1 RHS', [
          safeTrap(M.init.z[0], 0, tol, 'Sağ tarafı (RHS) güncellemeyi unuttun; 0 + P₁ × hedef olur.'),
          safeTrap(M.init.z[0], -M.init.z[0], tol, 'Sağ taraf negatif olamaz: 0 + P₁ × hedef pozitif olur.'),
        ], 'Sağ tarafa da P₁ × (Row 1 RHS) eklemelisin.'),
      ],
    ];
    for (let k = 1; k < M.K; k++) {
      const pk = M.inst.prio[k];
      const gk = M.inst.goals[pk.g];
      const rk = M.init.row0[k];
      const zk = M.init.z[k];
      const priced = M.priced[k];
      const pkPlus = colOf(pk.g, '+');
      rows.push([
        `Row 0 (${M.goalNames[k]} · ${Pk(k)})`,
        fmtV(rk[0], 2),
        fmtV(rk[1], 2),
        fmtV(rk[pkPlus], 2),
        cellSpec(zk, `Row 0 goal ${k + 1} RHS`, priced ? [
          safeTrap(zk, 0, tol, `Goal ${k + 1} için cezalı ${dv(pk.g, '-')} başlangıçta temeldir; sağ tarafa P${subs(k + 1)} × hedef eklenir.`),
          safeTrap(zk, -zk, tol, 'Sağ taraf pozitif olmalı: hedef değerini P katsayısıyla ekle.'),
        ] : [
          safeTrap(zk, gk.t, tol, `Goal ${k + 1} için cezalı ${dv(pk.g, '+')} başlangıçta temel dışıdır; düzeltme gerekmez ve RHS değişmez.`),
        ], priced
          ? `Goal ${k + 1} için cezalı değişken temel olduğu için P${subs(k + 1)} × Row ${pk.g + 1} eklenir.`
          : `Goal ${k + 1} için cezalı ${dv(pk.g, '+')} zaten temel dışı; Row 0 (goal ${k + 1}) değişmez.`),
      ]);
    }
    return {
      head: ['Satır (P katsayısı)', 'x<sub>1</sub>', 'x<sub>2</sub>', 'İlgili s<sub>i</sub><sup>+</sup>', 'RHS (z<sub>k</sub>)'],
      rows,
      hint: 'Kırmızı hücreleri kontrol et: cezalı değişken başlangıç BV içindeyse Pₖ × Row satırını ekle; temel dışıysa satır değişmez.',
    };
  }

  // Adım 4: Veto kuralı 4 mini vaka (saf)
  function vetoCases(r, def) {
    const a1 = def ? 1 : r.pick([1, 2, 3]);
    const b1 = def ? 1 : r.pick([1, 2]);
    const a2 = def ? 1.43 : r.pick([1.5, 2, 2.5, 3]);
    const c2 = def ? 0.71 : r.pick([0.5, 1, 1.5]);
    const a3 = def ? 2 : r.pick([1, 2, 3, 4]);
    const c3 = def ? -3 : -r.pick([1, 2, 3, 4]);
    const b4 = def ? -1 : -r.pick([1, 2]);
    const a4 = def ? 2.5 : r.pick([2, 3, 4]);
    return [
      {
        title: 'Vaka 1 · Üst öncelikte negatif',
        activeK: 2,
        cand: 'x<sub>2</sub>',
        z: ['0 ✓', '0 ✓', `${def ? '5' : r.pick([4, 5, 6])}P<sub>3</sub>`],
        col: ['0', fmtP(-b1, 1, 2), fmtP(a1, 2, 2)],
        canEnter: false,
        okMsg: 'Doğru: Goal 3 satırında pozitif olsa da daha yüksek öncelikli Goal 2 satırında negatif katsayı var ⇒ veto!',
        badMsg: 'Dikkat: Goal 2 daha yüksek önceliklidir (P₂ ⋙ P₃). Goal 2 satırındaki negatif katsayı, bu değişken girerse z₂ değerinin artacağını söyler.',
      },
      {
        title: 'Vaka 2 · Üst öncelikte sıfır',
        activeK: 1,
        cand: 's<sub>1</sub><sup>+</sup>',
        z: ['0 ✓', `${def ? '2.86' : r.pick([3, 4, 6])}P<sub>2</sub>`, `${def ? '6.43' : r.pick([5, 8])}P<sub>3</sub>`],
        col: ['0', fmtP(a2, 1, 2), fmtP(c2, 2, 2)],
        canEnter: true,
        okMsg: 'Doğru: Daha yüksek öncelikli Goal 1 satırında katsayı 0 (negatif değil). Goal 1 bozulmadan Goal 2 iyileşir ⇒ girebilir.',
        badMsg: 'Üst öncelikteki katsayı negatif değil, sıfırdır. Sıfır katsayı üst önceliği bozmaz; bu değişken girebilir.',
      },
      {
        title: 'Vaka 3 · Alt öncelikte negatif (tuzak!)',
        activeK: 1,
        cand: 'x<sub>1</sub>',
        z: ['0 ✓', `${def ? '4' : r.pick([3, 5, 6])}P<sub>2</sub>`, `${def ? '2' : r.pick([2, 4])}P<sub>3</sub>`],
        col: ['0', fmtP(a3, 1, 2), fmtP(c3, 2, 2)],
        canEnter: true,
        okMsg: 'Doğru! Negatif katsayı Goal 3 satırında, yani daha DÜŞÜK öncelikte. P₂ ⋙ P₃ olduğu için alt öncelik veto koyamaz.',
        badMsg: 'Tuzak! Veto yalnız daha YÜKSEK öncelikli satırlardaki negatif katsayılar için geçerlidir. Goal 3 daha düşük önceliktedir.',
      },
      {
        title: 'Vaka 4 · Goal 1 vetosu',
        activeK: 1,
        cand: 's<sub>1</sub><sup>−</sup>',
        z: ['0 ✓', `${def ? '6' : r.pick([4, 6, 8])}P<sub>2</sub>`, `${def ? '3' : r.pick([2, 5])}P<sub>3</sub>`],
        col: [fmtP(b4, 0, 2), fmtP(a4, 1, 2), 'P<sub>3</sub>'],
        canEnter: false,
        okMsg: 'Doğru: Goal 2 katsayısı ne kadar büyük olursa olsun, Goal 1 (P₁) satırında negatif olduğu için giremez.',
        badMsg: 'Goal 1 satırında negatif katsayı var! Bu değişken girerse karşılanmış olan P₁ hedefi bozulur.',
      },
    ];
  }

  // Adım 5: Oran testi tablosu + Pivot 1 yeni değer soruları
  function ratioTable(M, iterIdx) {
    const it = M.iters[iterIdx];
    const S = it.before;
    const j = it.enter.j;
    const p = M.places;
    const tol = M.notes ? 0.0015 : 0.005;
    const rows = S.T.map((row, i) => {
      const bv = M.cols[S.basis[i]].html;
      const aij = row[j];
      const bi = S.rhs[i];
      const rObj = it.ratios.find((q) => q.i === i);
      const ratioCell = rObj
        ? {
            ans: rObj.r,
            tol,
            show: fmtV(rObj.r, p),
            aria: `Satır ${i + 1} oranı`,
            traps: [
              safeTrap(rObj.r, aij / Math.max(bi, 1e-9), tol, 'Bölmeyi ters yaptın: oran = RHS ÷ sütun katsayısı olmalı.'),
              safeTrap(rObj.r, bi, tol, 'Sadece RHS değerini yazdın; giren sütun katsayısına bölmelisin.'),
            ].filter(Boolean),
            hint: `Satır ${i + 1} için RHS ÷ (${M.cols[j].html} katsayısı) hesabını yap.`,
          }
        : '— (katsayı ≤ 0)';
      return [
        `Row ${i + 1} · ${bv}`,
        fmtV(bi, p),
        fmtV(aij, p),
        ratioCell,
      ];
    });
    return {
      head: ['Satır (BV)', 'RHS', `${M.cols[j].html} kats.`, 'Oran (RHS ÷ kats.)'],
      rows,
      hint: `Yalnız ${M.cols[j].html} katsayısı kesin pozitif olan satırlar için RHS ÷ katsayı hesaplanır.`,
    };
  }

  function pivotSpecs(M, iterIdx) {
    const it = M.iters[iterIdx];
    const B = it.before;
    const A = it.after;
    const j = it.enter.j;
    const pr = it.pr;
    const p = M.places;
    const tol = M.notes ? 0.0015 : 0.005;
    const evHtml = M.cols[j].html;
    const newVal = A.rhs[pr];
    const specs = [
      {
        label: `① Yeni pivot satırı RHS (yeni <b>${evHtml}</b> değeri) = ${fmtV(B.rhs[pr], p)} ÷ ${fmtV(it.pivot, p)} =`,
        aria: `yeni ${evHtml} değeri`,
        ans: newVal,
        tol,
        show: fmtV(newVal, p),
        sol: `${evHtml} = ${fmtV(B.rhs[pr], p)} ÷ ${fmtV(it.pivot, p)} = ${fmtV(newVal, p)}`,
        ok: `${evHtml} = ${fmtV(newVal, p)}`,
        hint: 'Pivot satırındaki RHS değerini pivot elemanına böl.',
        traps: [
          safeTrap(newVal, B.rhs[pr], tol, 'Pivot elemanına bölmeyi unuttun.'),
          safeTrap(newVal, it.pivot / Math.max(B.rhs[pr], 1e-9), tol, 'Bölme ters: RHS ÷ pivot elemanı olmalı.'),
        ].filter(Boolean),
      },
    ];
    for (let k = 0; k < M.K; k++) {
      const zkOld = B.z[k];
      const coef = B.row0[k][j];
      const zkNew = A.z[k];
      const plusErr = r4(zkOld + coef * newVal);
      specs.push({
        label: `${['②', '③', '④'][k]} Yeni <b>z<sub>${k + 1}</sub></b> (${Pk(k)} katsayısı) = ${fmtV(zkOld, p)} − (${fmtV(coef, p)})·(${fmtV(newVal, p)}) =`,
        aria: `yeni z${k + 1} katsayısı`,
        ans: zkNew,
        tol,
        show: fmtV(zkNew, p),
        sol: `z${subs(k + 1)} = ${fmtV(zkNew, p)} (${fmtP(zkNew, k, p)})`,
        ok: `z${subs(k + 1)} = ${fmtP(zkNew, k, p)}`,
        hint: `Eski z${subs(k + 1)} değerinden (Row 0 satırındaki ${evHtml} katsayısı × yeni ${evHtml}) çarpımını çıkar.`,
        traps: [
          safeTrap(zkNew, plusErr, tol, 'İşaret hatası: Row 0 güncellenirken katsayı × yeni RHS çıkarılır, eklenmez.'),
          safeTrap(zkNew, zkOld, tol, 'Bu eski z değeri; pivotta tüm Row 0 satırları güncellenir.'),
        ].filter(Boolean),
      });
    }
    return specs;
  }

  // Adım 6 (rastgele seed için): Çıkan satır MCQ
  function leavingMcq(M, iterIdx, rs, hideEnterName) {
    const it = M.iters[iterIdx];
    const S = it.before;
    const j = it.enter.j;
    const p = M.places;
    const opts = S.basis.map((b, i) => `Row ${i + 1} · ${M.cols[b].html}`);
    const why = {};
    S.basis.forEach((b, i) => {
      if (i === it.pr) return;
      const rObj = it.ratios.find((q) => q.i === i);
      if (!rObj) why[i] = `Row ${i + 1} satırında giren sütun katsayısı pozitif değil (${fmtV(S.T[i][j], p)} ≤ 0); oran testine girmez.`;
      else why[i] = `Row ${i + 1} oranı ${fmtV(rObj.r, p)}; daha küçük pozitif oran veren bir satır var.`;
    });
    const ratioSummary = S.T.map((row, i) => {
      const rObj = it.ratios.find((q) => q.i === i);
      return `Row ${i + 1} (${M.cols[S.basis[i]].html}): ${rObj ? fmtV(rObj.r, p) : 'yok'}`;
    }).join(' · ');
    return mcq(rs,
      hideEnterName
        ? 'Seçtiğin giren sütun için oran testine göre hangi satır (BV) çıkar?'
        : `<b>${M.cols[j].html}</b> giriyor. Oran testine göre hangi temel değişken (satır) çıkar?`,
      opts,
      it.pr,
      `Oranlar: ${ratioSummary}. En küçük pozitif oran Row ${it.pr + 1} (${fmtV(it.ratios.find((q) => q.i === it.pr).r, p)}) ⇒ <b>${M.cols[it.leaving].html}</b> çıkar.`,
      why,
      { optw: 155 }
    );
  }

  // Adım 7 & 8: Durma / optimalite MCQ
  function optimalityMcq(M, rs) {
    const fin = M.final;
    const opts = [
      'Karşılanmayan hedefin Row 0 satırında pozitif katsayılı değişken var, ama hepsi daha yüksek öncelikli bir Row 0 satırında negatif katsayıya sahip (veto)',
      'Karşılanmayan hedefin Row 0 satırında pozitif katsayılı hiçbir temel dışı değişken yok (sapma daha fazla azaltılamaz)',
      'Tüm hedefler tam olarak karşılandı (bütün z<sub>k</sub> = 0)',
      'Tablo optimal değil: karşılanmayan hedefin satırındaki en pozitif katsayılı değişken girmeli',
    ];
    const ans = M.status === 'blocked' ? 0 : M.status === 'noPos' ? 1 : 2;
    const unmetDesc = M.unmetCls.map((c) => {
      const posTxt = c.pos.map((item) => {
        const hi = item.blockedBy.map((i) => `Goal ${i + 1}: ${fmtP(fin.row0[i][item.j], i, M.places)}`).join(', ');
        return `${M.cols[item.j].html} (${fmtP(fin.row0[c.k][item.j], c.k, M.places)}; ${hi})`;
      }).join(', ');
      return `Goal ${c.k + 1} (z<sub>${c.k + 1}</sub> = ${fmtP(fin.z[c.k], c.k, M.places)}): ${c.pos.length ? `${posTxt} üst öncelikte negatif ⇒ giremez.` : 'pozitif katsayı yok.'}`;
    }).join(' ');
    const why = {};
    if (ans !== 0) why[0] = 'Bu tabloda karşılanmayan hedefin Row 0 satırında üst öncelik tarafından veto edilen bir pozitif katsayı yok.';
    if (ans !== 1) why[1] = 'Karşılanmayan hedefin Row 0 satırına tekrar bak: pozitif katsayılı bir temel dışı değişken hâlâ var, ancak üst öncelikte veto ediliyor.';
    if (ans !== 2) why[2] = 'Sağ tarafa (RHS) bak: en az bir hedefin z değeri sıfırdan büyük, yani tüm hedefler karşılanmadı.';
    why[3] = 'GP simplex kuralını hatırla: bir değişkeni sokmadan önce daha yüksek öncelikli Row 0 satırlarında negatif katsayısı olmamalıdır.';
    return mcq(rs,
      'Son tabloya bak. GP simplex neden bu tabloda <b>durur (optimal)</b>?',
      opts,
      ans,
      `${unmetDesc} Daha yüksek önceliği bozmadan hiçbir hedef iyileştirilemediği için tablo optimaldir.`,
      why
    );
  }

  // Adım 7 & 8: Son tablodan çözüm okuma soruları
  function readSolutionSpecs(M) {
    const fin = M.final;
    const p = M.places;
    const tol = M.notes ? 0.005 : 0.005;
    const specs = [
      {
        label: '① Son tablodan <b>x<sub>1</sub></b> =',
        aria: 'optimal x1 değeri',
        ans: fin.vals[0],
        tol,
        show: fmtV(fin.vals[0], p),
        sol: `x₁ = ${fmtV(fin.vals[0], p)}`,
        ok: `x₁ = ${fmtV(fin.vals[0], p)}`,
        hint: fin.basis.includes(0) ? 'x₁ temel değişkendir; kendi satırındaki RHS değerini oku.' : 'x₁ temel dışıdır; temel dışı değişkenler 0 değerini alır.',
        traps: [
          M.iters[0] ? safeTrap(fin.vals[0], M.iters[0].after.vals[0], tol, 'Bu bir önceki tablodaki x₁ değeri; son tablodan oku.') : null,
          safeTrap(fin.vals[0], fin.vals[1], tol, 'Bu x₂ değeri; x₁ satırına bak.'),
        ].filter(Boolean),
      },
      {
        label: '② Son tablodan <b>x<sub>2</sub></b> =',
        aria: 'optimal x2 değeri',
        ans: fin.vals[1],
        tol,
        show: fmtV(fin.vals[1], p),
        sol: `x₂ = ${fmtV(fin.vals[1], p)}`,
        ok: `x₂ = ${fmtV(fin.vals[1], p)}`,
        hint: fin.basis.includes(1) ? 'x₂ temel değişkendir; kendi satırındaki RHS değerini oku.' : 'x₂ temel dışıdır; temel dışı değişkenler 0 değerini alır.',
        traps: [
          safeTrap(fin.vals[1], fin.vals[0], tol, 'Bu x₁ değeri; x₂ sütununun temel olup olmadığına bak.'),
        ].filter(Boolean),
      },
    ];
    if (M.notes) {
      const s1p = fin.vals[colOf(0, '+')];
      const s3m = fin.vals[colOf(2, '-')];
      specs.push(
        {
          label: '③ Goal 1 fazlası <b>s<sub>1</sub><sup>+</sup></b> =',
          aria: 'optimal s1 artı değeri',
          ans: s1p,
          tol,
          show: fmtV(s1p, p),
          sol: `s₁⁺ = ${fmtV(s1p, p)} (HIM hedefi 2 milyon aşıldı)`,
          ok: `s₁⁺ = ${fmtV(s1p, p)}`,
          hint: 'Row 4 satırındaki temel değişken s₁⁺ değerini RHS sütunundan oku.',
          traps: [
            safeTrap(s1p, 0, tol, 's₁⁺ temel değişken (Row 4); değeri 0 değil, satırın RHS değeridir.'),
            safeTrap(s1p, s3m, tol, 'Bu s₃⁻ değeri; s₁⁺ temel değişkeninin satırına bak.'),
          ].filter(Boolean),
        },
        {
          label: '④ Goal 3 eksiği <b>s<sub>3</sub><sup>−</sup></b> (ve z<sub>3</sub> katsayısı) =',
          aria: 'optimal s3 eksi değeri',
          ans: s3m,
          tol,
          show: fmtV(s3m, p),
          sol: `s₃⁻ = ${fmtV(s3m, p)} ⇒ z₃ = ${fmtV(s3m, p)}P₃`,
          ok: `s₃⁻ = ${fmtV(s3m, p)}, z₃ = ${fmtV(s3m, p)}P₃`,
          hint: 'Row 3 (BV s₃⁻) satırının RHS değerine ve Row 0 (HIW) RHS değerine bak.',
          traps: [
            safeTrap(s3m, 0, tol, 'Goal 3 karşılanmadı; Row 0 (HIW) RHS ve Row 3 RHS sıfırdan büyüktür.'),
            safeTrap(s3m, 30, tol, '30 erişilen HIW değeridir; s₃⁻ hedeften (35) eksik kalınan miktardır.'),
          ].filter(Boolean),
        }
      );
    } else {
      M.inst.prio.forEach((pr, k) => {
        const col = colOf(pr.g, pr.side);
        const val = fin.vals[col];
        if (k === M.K - 1 || Math.abs(val) > 1e-9) {
          specs.push({
            label: `${specs.length === 2 ? '③' : specs.length === 3 ? '④' : '⑤'} Amaçtaki <b>${M.cols[col].html}</b> (z<sub>${k + 1}</sub> katsayısı) =`,
            aria: `optimal z${k + 1} sapması`,
            ans: val,
            tol,
            show: fmtV(val, p),
            sol: `${M.cols[col].html} = ${fmtV(val, p)} (z${subs(k + 1)} = ${fmtP(fin.z[k], k, p)})`,
            ok: `${M.cols[col].html} = ${fmtV(val, p)}`,
            hint: `Row 0 (Goal ${k + 1}) RHS değerini ve ${M.cols[col].html} değişkeninin temel durumunu kontrol et.`,
            traps: [
              safeTrap(val, M.init.z[k], tol, 'Bu başlangıçtaki sapma değeri; son tablodaki RHS değerini oku.'),
            ].filter(Boolean),
          });
        }
      });
    }
    return specs;
  }

  // Adım 8: Sıra sende için entering MCQ (her iterasyon)
  function enteringMcq(M, iterIdx, rs) {
    const it = M.iters[iterIdx];
    const S = it.before;
    const k = it.enter.k;
    const p = M.places;
    const nbs = [];
    for (let j = 0; j < M.N; j++) if (!S.basis.includes(j)) nbs.push(j);
    const opts = nbs.map((j) => M.cols[j].html);
    const ansIdx = nbs.indexOf(it.enter.j);
    const why = {};
    nbs.forEach((j, idx) => {
      if (j === it.enter.j) return;
      const c = S.row0[k][j];
      const vetoes = [];
      for (let i = 0; i < k; i++) if (S.row0[i][j] < -1e-9) vetoes.push(`Goal ${i + 1}`);
      if (c <= 1e-9) {
        why[idx] = `Aktif satır olan Row 0 (Goal ${k + 1}) içinde ${M.cols[j].html} katsayısı pozitif değil (${fmtP(c, k, p)}).`;
      } else if (vetoes.length) {
        why[idx] = `${M.cols[j].html} satırda pozitif ama daha yüksek öncelikli ${vetoes.join(', ')} satırında negatif ⇒ veto (giremez).`;
      } else {
        why[idx] = `${M.cols[j].html} pozitif (${fmtP(c, k, p)}) ama girebilenler arasında en pozitif değil.`;
      }
    });
    return mcq(rs,
      `<b>İterasyon ${iterIdx + 1} · Giren değişken:</b> Karşılanmamış en yüksek öncelikli hedefi bul ve veto kuralını uygula. Hangi temel dışı değişken girer?`,
      opts,
      ansIdx,
      `Aktif hedef: Goal ${k + 1} (z<sub>${k + 1}</sub> = ${fmtP(S.z[k], k, p)}). Veto edilmeyenler arasında en pozitif katsayı <b>${M.cols[it.enter.j].html}</b> (${fmtP(S.row0[k][it.enter.j], k, p)}).`,
      why,
      { optw: 110 }
    );
  }

  function turnMcqs(T, rs) {
    return {
      enter1: enteringMcq(T, 0, rs),
      leave1: leavingMcq(T, 0, rs, true),
      enter2: enteringMcq(T, 1, rs),
      leave2: leavingMcq(T, 1, rs, true),
      opt: optimalityMcq(T, rs),
    };
  }

  // Adım 9: 5 soruluk Tuzak Testi (saf)
  function genQuiz(r, rs, def) {
    // 1) Veto yönü: alt öncelikteki negatif engel değil
    const p2c = def ? 2 : r.pick([1.5, 2, 3, 4]);
    const p3c = def ? -3 : -r.pick([2, 3, 4, 5]);
    const q1 = mcq(rs,
      `z<sub>1</sub> = 0, z<sub>2</sub> &gt; 0, z<sub>3</sub> &gt; 0 olan bir GP simplex tablosunda nonbasic x<sub>2</sub> değişkeninin katsayıları: Row 0 (P<sub>1</sub>) = 0, Row 0 (P<sub>2</sub>) = ${fmtV(p2c, 2)}P<sub>2</sub>, Row 0 (P<sub>3</sub>) = ${fmtV(p3c, 2)}P<sub>3</sub>. x<sub>2</sub> temele girebilir mi?`,
      [
        'Evet: P₁ satırında negatif değil; negatif katsayı daha düşük öncelikli P₃ satırında olduğu için engel değildir',
        'Hayır: P₃ satırındaki negatif katsayı her durumda girişi engeller',
        'Hayır: P₁ satırındaki katsayı 0 olduğu için giremez, pozitif olmalıydı',
        'Yalnızca P₃ katsayısının mutlak değeri P₂ katsayısından küçükse girebilir',
      ],
      0,
      'Veto kuralı yalnız <b>daha yüksek öncelikli</b> Row 0 satırları için geçerlidir. P₁ satırında 0 (bozulmaz), P₃ ise P₂ altında olduğu için engel oluşturmaz.',
      {
        1: 'Daha düşük öncelikli bir hedefteki negatif katsayı girişi engellemez (P₂ ⋙ P₃).',
        2: 'Üst öncelikteki 0 katsayısı o hedefin değişmeyeceğini gösterir; veto yalnız negatif katsayıda olur.',
        3: 'Preemptive GP ağırlıkları sayısal karşılaştırılmaz: P₂ ⋙ P₃ sonsuz üstünlük taşır.',
      });

    // 2) Pivotta hangi Row 0'lar güncellenir?
    const q2 = mcq(rs,
      'GP simplex yönteminde bir pivot işlemi yapılırken hangi <b>Row 0</b> satırları güncellenir?',
      [
        'Karşılanmış olsun olmasın, her hedefin Row 0 satırı güncellenir',
        'Yalnızca giren değişkenin seçildiği aktif hedefin Row 0 satırı',
        'Yalnızca henüz karşılanmamış (z<sub>k</sub> &gt; 0) hedeflerin Row 0 satırları',
        'Hiçbiri; Row 0 satırları yalnız başlangıç tablosunda temizlenir',
      ],
      0,
      'Pivotta <b>tüm Row 0</b> satırları güncellenir; aksi halde üst önceliklerin negatif (veto) katsayıları ve güncel z<sub>k</sub> değerleri doğru izlenemez.',
      {
        1: 'Diğer satırlar güncellenmezse sonraki iterasyonlarda veto kontrolü ve z değerleri bozulur.',
        2: 'Karşılanmış (z = 0) bir hedefin Row 0 satırı da güncellenmelidir; veto katsayıları orada oluşur.',
        3: 'Her pivotta tüm Row 0 satırlarında giren sütun sıfırlanır.',
      });

    // 3) Optimalite koşulu
    const q3 = mcq(rs,
      'Bir GP simplex tablosunda z<sub>1</sub> = 0, z<sub>2</sub> = 0, z<sub>3</sub> = 5P<sub>3</sub> ve Row 0 (goal 3) içinde x<sub>2</sub> katsayısı +P<sub>3</sub>, fakat Row 0 (goal 2) içinde −P<sub>2</sub>. Başka pozitif katsayı yok. Ne karar verilir?',
      [
        'Tablo optimaldir: Goal 3 hedefini iyileştirebilecek tek değişken daha yüksek öncelikli Goal 2 sapmasını artırır',
        'Tablo optimal değildir: Row 0 (goal 3) içinde +P₃ olduğu için x₂ girmelidir',
        'Problem infeasible olur: Goal 3 karşılanamadı',
        'Goal 2 ile Goal 3 satırları yer değiştirilip devam edilir',
      ],
      0,
      'GP simplex optimalite koşulu: tüm hedefler karşılandıysa ya da karşılanmayan hedefi iyileştirebilecek her değişken üst öncelikli bir hedefi bozuyorsa tablo optimaldir.',
      {
        1: 'Sıradan simplex kuralını uyguladın! GP simplex satırında pozitif katsayı kalsa bile üst öncelikte veto varsa tablo optimaldir.',
        2: 'Bir hedefin karşılanamaması (z₃ > 0) infeasible demek değildir; GP zaten en yakın uzlaşmayı bulur.',
        3: 'Öncelik sırası problem tanımıdır, çözüm sırasında değiştirilmez.',
      });

    // 4) ≤ tipi goal'de başlangıç Row 0 düzeltmesi
    const t4 = def ? 120 : r.pick([40, 60, 80, 100, 120]);
    const q4 = mcq(rs,
      `Başlangıç BV = {s<sub>1</sub><sup>−</sup>, s<sub>2</sub><sup>−</sup>, s<sub>3</sub><sup>−</sup>} iken Goal 2 bir "en fazla ${t4}" hedefidir (min P<sub>2</sub>s<sub>2</sub><sup>+</sup>). Başlangıç tablosunda <b>Row 0 (goal 2)</b> için ne yapılır?`,
      [
        'Düzeltme gerekmez: s<sub>2</sub><sup>+</sup> başlangıçta temel dışı olduğu için z<sub>2</sub> = 0 olarak kalır',
        'P<sub>2</sub> × Row 2 satırı Row 0 (goal 2) satırına eklenir ve z<sub>2</sub> = ' + t4 + 'P<sub>2</sub> olur',
        '−P<sub>2</sub> × Row 2 satırı eklenir ve s<sub>2</sub><sup>+</sup> başlangıç BV içine alınır',
        's<sub>2</sub><sup>+</sup> yerine s<sub>2</sub><sup>−</sup> cezalandırılır',
      ],
      0,
      'Row 0 düzeltmesi yalnız başlangıç <b>temel değişkenlerini (BV)</b> Row 0 içinden yok etmek için yapılır. s<sub>2</sub><sup>+</sup> temel dışıdır; x = 0 noktasında "en fazla" hedefi zaten sağlanır (z<sub>2</sub> = 0).',
      {
        1: 'Bu işlem cezalı değişken s₂⁻ (temel) olsaydı yapılırdı; s₂⁺ temel dışıdır.',
        2: 's₂⁺ kısıtta −1 katsayılıdır, x = 0 iken başlangıç BV olamaz.',
        3: '"En fazla" hedefinde kötü olan aşmaktır (s₂⁺); amaç değiştirilmez.',
      });

    // 5) Oran testi: negatif katsayı ve eşitlik
    const q5 = mcq(rs,
      'Pivot 2 sırasında giren sütunda Row 1 katsayısı <b>−0.1429</b>, Row 2 oranı <b>2</b>, Row 3 oranı <b>9</b>, Row 4 oranı <b>2</b> bulunuyor. Hangi ifade doğrudur?',
      [
        'Row 1 oran testine girmez (katsayı ≤ 0); Row 2 ile Row 4 arasında eşitlik vardır, herhangi biri seçilebilir ve diğerinin yeni RHS değeri 0 (dejenere) olur',
        'Row 1 negatif oran verdiği için en küçük oran odur ve Row 1 çıkar',
        'Eşitlik çıktığı için problem sınırsız (unbounded) olur',
        'Eşitlikte her iki satır aynı anda temelden çıkarılır',
      ],
      0,
      'Oran testine yalnız kesin pozitif katsayılı satırlar girer. En küçük oranda eşitlik varsa biri seçilir (notlar Örnek 4 içinde Budget satırını seçer); yeni çözüm dejenere olur ama aynı optimuma ulaşılır.',
      {
        1: 'Negatif ya da sıfır katsayılı satırlar oran testine asla dahil edilmez.',
        2: 'Eşitlik sınırsızlık değil, yalnızca dejenere temel çözüm oluşturur.',
        3: 'Her pivotta yalnızca tek bir değişken girer ve tek bir değişken çıkar.',
      });

    return [q1, q2, q3, q4, q5];
  }

  // Adım 8 senaryosu (saf, deterministik; yalnız Adım 8 açıldığında ve testlerde çağrılır)
  function turnScenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    let turn;
    if (def) {
      const R = drill().gpSimplex(TURN_SEED0_INST);
      turn = packRun(R, { notes: false, places: 2 });
      delete turn.colOf;
    } else {
      turn = genTwoPivot(OR.rng((seed ^ 0x9e3779b9) >>> 0));
    }
    const rs = OR.rng(def ? 97 : seed + 503);
    return { turn, turnQ: turnMcqs(turn, rs) };
  }

  // ------------------------------------------------------------------ senaryo (saf, JSON-serializable)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 20260322 : seed);
    const rs = OR.rng(def ? 1 : seed + 137);
    const main = def ? pricelerNotes() : genTwoPivot(r);
    return {
      seed,
      def,
      main,
      step1Q: genStep1Mcq(rs),
      bvQ: bvMcq(main, rs),
      vetos: vetoCases(r, def),
      optQ: optimalityMcq(main, rs),
      leave2Q: def ? null : leavingMcq(main, 1, rs, false),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM yardımcıları
  const STEPS = [
    { t: 'Neden n satır?' },
    { t: 'Başlangıç tablosu', sc: true, nt: true },
    { t: 'Giren değişken', sc: true, nt: true },
    { t: 'Veto kuralı', sc: true },
    { t: 'Pivot 1', sc: true, nt: true },
    { t: 'Pivot 2 ve eşitlik', sc: true, nt: true },
    { t: 'Durma ve sonuç', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .gps-tbl { font-size: 12.5px; }
    .gps-tbl th, .gps-tbl td { padding: 4px 6px; white-space: nowrap; }
    .gps-tbl tr.gps-r0 td, .gps-tbl tr.gps-r0 th { background: var(--bg); }
    .gps-tbl tr.gps-r0-last td, .gps-tbl tr.gps-r0-last th { border-bottom: 2px solid var(--ink); }
    .gps-tbl tr.gps-r0-act td, .gps-tbl tr.gps-r0-act th { background: var(--acc-soft); }
    .gps-tbl .gps-col-hi { background: var(--acc-soft); font-weight: 700; }
    .gps-tbl .gps-row-hi td, .gps-tbl .gps-row-hi th { background: var(--good-soft); }
    .gps-tbl .gps-piv { background: var(--good-soft); color: var(--good); font-weight: 800; outline: 2px solid var(--good); outline-offset: -2px; }
    .gps-tbl .gps-veto { background: repeating-linear-gradient(45deg, var(--bad-soft), var(--bad-soft) 4px, transparent 4px, transparent 8px); color: var(--bad); font-weight: 700; }
    .gps-tbl .gps-met { color: var(--good); font-weight: 700; }
    .gps-tbl .gps-unmet { color: var(--bad); font-weight: 700; }
    .gps-tbl th.gps-rlbl { text-align: left; font-weight: 600; background: var(--bg); }
    .gps-colbtn, .gps-rowbtn { font: 600 12.5px var(--font); padding: 3px 7px; border-radius: 6px; border: 1px solid var(--line); background: var(--card); color: var(--ink); cursor: pointer; }
    .gps-colbtn:hover, .gps-rowbtn:hover { border-color: var(--acc); color: var(--acc); }
    .gps-colbtn.ok, .gps-rowbtn.ok { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .gps-colbtn.bad, .gps-rowbtn.bad { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .gps-badge { display: inline-block; padding: 1px 6px; border-radius: 999px; font: 600 11px var(--mono); margin-left: 4px; vertical-align: 1px; }
    .gps-badge.ok { background: var(--good-soft); color: var(--good); }
    .gps-badge.bad { background: var(--bad-soft); color: var(--bad); }
    .gps-badge.warn { background: var(--warn-soft); color: var(--warn); }
    .gps-model { font: 13.5px/1.55 var(--mono); background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0; overflow-x: auto; white-space: pre; }
    .gps-vgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin: 10px 0; }
    .gps-vcard { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; }
    .gps-vcard.ok { border-color: var(--good); }
    .gps-vcard.bad { border-color: var(--bad); }
    .gps-vhead { font-weight: 650; font-size: 13.5px; }
    .gps-vbtns { display: flex; gap: 6px; margin-top: auto; }
    .gps-vbtns button { flex: 1; padding: 6px 8px; font: 600 12.5px var(--font); border: 1px solid var(--line); border-radius: 7px; background: var(--bg); color: var(--ink); cursor: pointer; }
    .gps-vbtns button:hover { border-color: var(--acc); }
    .gps-vbtns button.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .gps-vbtns button.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .gps-vfb { font-size: 12.5px; color: var(--muted); min-height: 18px; }
    .gps-vfb.ok { color: var(--good); }
    .gps-vfb.bad { color: var(--bad); }
    .gps-mini { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .gps-mini th, .gps-mini td { border: 1px solid var(--line); padding: 3px 6px; text-align: center; }
    .gps-mini th { background: var(--bg); font-weight: 600; }
    .gps-mini tr.act td, .gps-mini tr.act th { background: var(--acc-soft); font-weight: 700; }
    .gps-mini td.neg { background: repeating-linear-gradient(45deg, var(--bad-soft), var(--bad-soft) 4px, transparent 4px, transparent 8px); color: var(--bad); font-weight: 700; }
    .gps-stepbox { border: 1px solid var(--line); border-radius: 10px; padding: 12px; margin: 12px 0; background: var(--card); }
  `;

  function modelBoxHtml(M) {
    const obj = M.inst.prio.map((p, k) => `${Pk(k)}${dv(p.g, p.side)}`).join(' + ');
    const lines = M.inst.goals.map((g, i) => `     ${fmtLin(g.a)} + ${dv(i, '-')} − ${dv(i, '+')} = ${g.t}   (${M.goalNames[i]})`);
    M.inst.hard.forEach((h, i) => {
      lines.push(`     ${fmtLin(h.a)} + s<sub>${M.m + i + 1}</sub> = ${h.b}   (${M.hardNames[i] || 'Kesin kısıt'})`);
    });
    return `<div class="gps-model">min z = ${obj}\ns.t.\n${lines.join('\n')}\n     tüm değişkenler ≥ 0</div>`;
  }

  /* GP Simplex tablosu render eder.
     opts: { actK, enterCol, leaveRow, showRatios, ratios, clickCol, clickRow, raw, markVeto, caption } */
  function tableauHtml(M, S, opts) {
    opts = opts || {};
    const p = opts.places != null ? opts.places : M.places;
    const row0 = opts.raw ? M.raw.row0 : S.row0;
    const zArr = opts.raw ? M.raw.z : S.z;
    const showR = !!opts.showRatios;
    const vetoMap = new Set();
    if (opts.markVeto && M.unmetCls) {
      M.unmetCls.forEach((c) => c.pos.forEach((item) => item.blockedBy.forEach((i) => vetoMap.add(`${i}:${item.j}`))));
    }

    const headCols = M.cols.map((c, j) => {
      const hi = opts.enterCol === j ? ' class="gps-col-hi"' : '';
      if (opts.clickCol) {
        return `<th${hi}><button type="button" class="gps-colbtn" data-col="${j}" aria-label="Sütun seç">${c.html}</button></th>`;
      }
      return `<th${hi}>${c.html}</th>`;
    }).join('');

    const r0Rows = row0.map((r, k) => {
      const isLast = k === M.K - 1;
      const isAct = opts.actK === k;
      const trCls = ['gps-r0', isLast ? 'gps-r0-last' : '', isAct ? 'gps-r0-act' : ''].filter(Boolean).join(' ');
      const met = !opts.raw && Math.abs(zArr[k]) < 1e-9;
      const badge = opts.raw ? '' : met ? ' <span class="gps-badge ok">✓</span>' : ' <span class="gps-badge bad">açık</span>';
      const cells = r.map((v, j) => {
        const cls = ['num'];
        if (opts.enterCol === j) cls.push('gps-col-hi');
        if (vetoMap.has(`${k}:${j}`)) cls.push('gps-veto');
        const vetoTag = vetoMap.has(`${k}:${j}`) ? ' ✕' : '';
        return `<td class="${cls.join(' ')}">${fmtP(v, k, p)}${vetoTag}</td>`;
      }).join('');
      const rhsCls = opts.raw ? 'num' : met ? 'num gps-met' : 'num gps-unmet';
      return `<tr class="${trCls}"><th class="gps-rlbl">Row 0 (${M.goalNames[k]})</th>${cells}<td class="${rhsCls}">${fmtP(zArr[k], k, p)}${badge}</td>${showR ? '<td class="num">—</td>' : ''}</tr>`;
    }).join('');

    const cRows = S.T.map((r, i) => {
      const bvHtml = M.cols[S.basis[i]].html;
      const isLeave = opts.leaveRow === i;
      const trCls = isLeave ? 'gps-row-hi' : '';
      const rowName = M.notes ? (i < M.m ? M.goalNames[i] : M.hardNames[i - M.m]) : `Row ${i + 1}`;
      const lbl = opts.clickRow
        ? `<button type="button" class="gps-rowbtn" data-row="${i}">${rowName} · ${bvHtml}</button>`
        : `${rowName} · ${bvHtml}`;
      const cells = r.map((v, j) => {
        const cls = ['num'];
        if (opts.leaveRow === i && opts.enterCol === j) cls.push('gps-piv');
        else if (opts.enterCol === j) cls.push('gps-col-hi');
        return `<td class="${cls.join(' ')}">${fmtV(v, p)}</td>`;
      }).join('');
      let rTd = '';
      if (showR) {
        const q = (opts.ratios || []).find((x) => x.i === i);
        rTd = `<td class="num${isLeave ? ' hl' : ''}">${q ? fmtV(q.r, p) : '—'}</td>`;
      }
      return `<tr class="${trCls}"><th class="gps-rlbl">${lbl}</th>${cells}<td class="num">${fmtV(S.rhs[i], p)}</td>${rTd}</tr>`;
    }).join('');

    const cap = opts.caption ? `<div class="w-note" style="margin-bottom:6px">${opts.caption}</div>` : '';
    return `${cap}<div class="w-tblwrap"><table class="w-tbl gps-tbl"><thead><tr><th>Satır (BV)</th>${headCols}<th>RHS</th>${showR ? '<th>Oran</th>' : ''}</tr></thead><tbody>${r0Rows}${cRows}</tbody></table></div>`;
  }

  // ---------------- 1 · Neden n tane Row 0? (sezgi + etkileşimli deney)
  function s1(el, sc) {
    let Mval = 10;
    let planIdx = 0;

    el.innerHTML = `${kick('Sezgi · Çoklu öncelik')}<h2>Neden tek Row 0 yetmez?</h2>
    <p>Preemptive GP hedefleri <b>P<sub>1</sub> ⋙ P<sub>2</sub> ⋙ P<sub>3</sub></b> sırasıyla ele alır: daha yüksek öncelikli bir hedeften en küçük taviz bile verilemez. Tek bir Row 0 içinde sonlu bir <b>M</b> ağırlığı (P<sub>2</sub> = M, P<sub>3</sub> = 1) kullanmayı dene; ne zaman bozulduğunu gör.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between;margin-bottom:6px">
        <span class="w-note">Karşılaştırılan alternatif:</span>
        <div class="w-seg" id="seg1">
          <button type="button" data-p="0" class="on">Plan B₁ (s₂⁻ = 0.25)</button>
          <button type="button" data-p="1">Plan B₂ (s₂⁻ = 0.10)</button>
        </div>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="c1" viewBox="0 0 620 198" role="img" aria-label="Tek Row 0 ağırlık tuzağı grafiği"></svg></div>
      <div class="w-row" style="margin-top:8px">
        <label style="flex:1;min-width:200px;font-size:13.5px">Tek Row 0 ağırlık oranı <b>M = <span id="vm1">10</span></b> (z = M·s<sub>2</sub><sup>−</sup> + s<sub>3</sub><sup>−</sup>)
          <input type="range" id="rm1" min="2" max="40" step="1" value="10" aria-label="P2 bölü P3 ağırlık oranı M">
        </label>
      </div>
      <div id="fb1" class="w-fb"></div>
    </div>

    <div class="w-cards" id="cards1">
      <div class="w-card on" data-c="0">
        <b>Sıradan Simplex</b>
        <p class="w-note">Tek Row 0, tek amaç z. Tüm katsayılar ≤ 0 olunca durur.</p>
      </div>
      <div class="w-card" data-c="1">
        <b>GP Simplex (notlar s. 52)</b>
        <p class="w-note">Her hedef için ayrı Row 0 (toplam n satır). Öncelik sırasıyla çalışır, üst öncelikte veto vardır.</p>
      </div>
    </div>
    <div id="cdesc1" class="w-callout"></div>
    <div id="m1"></div>`;

    const DESCS = [
      '<b>Sıradan Simplex:</b> Amaç fonksiyonu tek satırdır. Sayısal ağırlık (M) verirsen yeterince küçük bir üst-öncelik sapması alt öncelikle takas edilir. Preemptive (sözlüksel) sıralama garanti edilmez.',
      '<b>Goal Programming Simplex:</b> Amaç n parçaya ayrılır (z<sub>1</sub>, z<sub>2</sub>, …, z<sub>n</sub>). Önce karşılanmamış en yüksek öncelikli hedef iyileştirilir; daha yüksek öncelikli satırda negatif katsayısı olan değişken giremez; her pivotta <b>tüm Row 0 satırları</b> güncellenir.',
    ];

    const svgEl = $(el, '#c1');
    const H = 198;

    function draw() {
      const W = fitW(svgEl, H, 620, 340);
      const res = weightTradeoff(Mval, planIdx);
      const maxScore = Math.max(10, res.planA.score, res.planB.score);
      const L = 12, Rt = 12, barW = W - L - Rt;
      const sx = (v) => (clamp(v, 0, maxScore) / maxScore) * barW;
      const wA = sx(res.planA.score);
      const wB = sx(res.planB.score);
      const x5 = L + sx(5);

      $(el, '#vm1').textContent = String(Mval);
      const fb = $(el, '#fb1');
      if (res.wrongPick) {
        fb.className = 'w-fb bad';
        fb.innerHTML = `✗ Tek Row 0, M = ${Mval} ile <b>${res.planB.name}</b> seçer (${fmtV(res.planB.score, 2)} &lt; 5) ve daha yüksek öncelikli P<sub>2</sub> hedefini bozar. ${planIdx === 1 ? 'M = 40 bile yetmedi!' : 'Kaydırıcıyı 20 üstüne çıkar, sonra Plan B₂ düğmesini dene.'}`;
      } else if (res.tie) {
        fb.className = 'w-fb bad';
        fb.innerHTML = `Eşitlik (${fmtV(res.planB.score, 2)} = 5): tek Row 0 hâlâ P<sub>2</sub> önceliğini kesin ayıramıyor.`;
      } else {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ Bu M = ${Mval} değeri ${res.planB.name} için doğru seçimi verdi (${fmtV(res.planB.score, 2)} &gt; 5); ama <b>Plan B₂</b> (s<sub>2</sub><sup>−</sup> = 0.10) düğmesine basarsan M = 40 bile yine bozulur. Çözüm: sonlu M yerine <b>n ayrı Row 0</b>.`;
      }

      const statusTxt = res.wrongPick
        ? `Tek Row 0: ${res.planB.name} seçer (YANLIŞ)`
        : res.tie
          ? 'Tek Row 0: Eşitlik (kararsız)'
          : 'Tek Row 0: Plan A seçer (bu M ile)';
      const statusCol = res.wrongPick || res.tie ? 'var(--bad)' : 'var(--good)';

      let g = hatchDef('gps-h1', 'var(--bad)');
      g += `<text x="${L}" y="22" style="font-size:12px;font-weight:700;fill:${statusCol}">${statusTxt}</text>`;
      // Bar A
      g += `<text x="${L}" y="50" style="font-size:11.5px;font-weight:600;fill:var(--ink)">Plan A (P₂ tam, s₃⁻ = 5)</text>`;
      g += `<text x="${W - Rt}" y="50" text-anchor="end" style="font-family:var(--mono);font-size:11.5px;font-weight:700;fill:var(--good)">z = ${fmtV(res.planA.score, 2)}</text>`;
      g += `<rect x="${L}" y="58" width="${barW}" height="24" rx="5" fill="var(--bg)" stroke="var(--line)"/>`;
      g += `<rect x="${L}" y="58" width="${Math.max(4, wA).toFixed(1)}" height="24" rx="5" fill="var(--good)" opacity="0.72"/>`;

      // Bar B
      g += `<text x="${L}" y="114" style="font-size:11.5px;font-weight:600;fill:var(--ink)">${res.planB.name} (s₂⁻ = ${fmtV(res.planB.s2, 2)}, s₃⁻ = 0)</text>`;
      g += `<text x="${W - Rt}" y="114" text-anchor="end" style="font-family:var(--mono);font-size:11.5px;font-weight:700;fill:${res.wrongPick ? 'var(--bad)' : 'var(--acc)'}">z = ${fmtV(res.planB.score, 2)}</text>`;
      g += `<rect x="${L}" y="122" width="${barW}" height="24" rx="5" fill="var(--bg)" stroke="var(--line)"/>`;
      if (res.wrongPick) {
        g += `<rect x="${L}" y="122" width="${Math.max(4, wB).toFixed(1)}" height="24" rx="5" fill="url(#gps-h1)" stroke="var(--bad)" stroke-width="1.5"/>`;
      } else {
        g += `<rect x="${L}" y="122" width="${Math.max(4, wB).toFixed(1)}" height="24" rx="5" fill="var(--acc)" opacity="0.65"/>`;
      }

      // Eşik çizgisi (z = 5)
      g += `<line x1="${x5.toFixed(1)}" y1="54" x2="${x5.toFixed(1)}" y2="152" stroke="var(--ink)" stroke-dasharray="4 3" stroke-width="1.2"/>`;
      g += `<text x="${Math.min(W - 44, Math.max(L + 44, x5)).toFixed(1)}" y="170" text-anchor="middle" style="font-size:11px;font-family:var(--mono);fill:var(--muted)">eşik z = 5</text>`;
      g += `<text x="${L}" y="190" style="font-size:11px;fill:var(--muted)">Daha kısa çubuk (küçük z) kazanır</text>`;
      svgEl.innerHTML = g;
    }

    $(el, '#rm1').addEventListener('input', (e) => { Mval = +e.target.value; draw(); });
    $(el, '#seg1').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      planIdx = +b.dataset.p;
      $(el, '#seg1').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    const setCard = (idx) => {
      $(el, '#cards1').querySelectorAll('.w-card').forEach((c, i) => c.classList.toggle('on', i === idx));
      $(el, '#cdesc1').innerHTML = DESCS[idx];
    };
    $(el, '#cards1').querySelectorAll('.w-card').forEach((c, i) => (c.onclick = () => setCard(i)));
    setCard(0);
    mountMcq($(el, '#m1'), sc.step1Q);
    onResize(el, draw);
    draw();
  }

  // ---------------- 2 · Başlangıç tablosu ve Row 0 temizleme
  function s2(el, sc) {
    const M = sc.main;
    const rawOpLines = M.inst.prio.map((p, k) => (M.priced[k]
      ? `<li><b>Row 0 (${M.goalNames[k]}):</b> ${dv(p.g, p.side)} başlangıç BV içinde ⇒ <b>${Pk(k)} × Row ${p.g + 1}</b> ekle.</li>`
      : `<li><b>Row 0 (${M.goalNames[k]}):</b> ${dv(p.g, p.side)} temel dışı ⇒ düzeltme gerekmez (z<sub>${k + 1}</sub> = 0).</li>`)).join('');

    el.innerHTML = `${kick('Başlangıç tablosu')}<h2>Temel değişkenleri Row 0 satırlarından temizle</h2>
    <p>${M.notes ? '<b>Örnek 4 (Preemptive Priceler):</b> x<sub>1</sub> = futbol, x<sub>2</sub> = soap opera reklam dakikası. ' : ''}Amaç her hedef için ayrı bir Row 0 olarak yazılır: <b>z<sub>k</sub> − P<sub>k</sub>·(sapma) = 0</b>.</p>
    ${modelBoxHtml(M)}
    <div id="m2bv"></div>
    <div class="w-box">
      ${tableauHtml(M, M.init, { raw: true, caption: 'Ham başlangıç tablosu — Row 0 satırlarında temel değişkenler henüz sıfırlanmadı.' })}
    </div>
    <div class="w-callout"><b>Temizleme kuralı:</b> Başlangıç BV içindeki her cezalı sapma kendi Row 0 satırından yok edilir:
      <ul style="margin:6px 0 0;padding-left:20px">${rawOpLines}</ul>
    </div>
    <p>Düzeltilmiş Row 0 hücrelerini doldur <span class="w-note">(yalnız sayısal katsayıyı gir; ör. 7P<sub>1</sub> için 7)</span>:</p>
    <div id="t2"></div>
    <div id="full2" hidden></div>`;

    mountMcq($(el, '#m2bv'), sc.bvQ);
    mountTable($(el, '#t2'), pricingTable(M), () => {
      const box = $(el, '#full2');
      box.hidden = false;
      box.innerHTML = `<div class="w-callout"><b>Düzeltilmiş Tableau 0 hazır.</b> Sağ taraftaki z<sub>k</sub> değerleri başlangıçta (x = 0) her hedefin kaç birim eksik olduğunu gösterir.</div>
        <div class="w-box">${tableauHtml(M, M.init, { caption: 'Tableau 0 (düzeltilmiş başlangıç tablosu)' })}</div>`;
    });
  }

  // ---------------- 3 · Giren değişken (tablo üzerinde sütuna tıklat)
  function s3(el, sc) {
    const M = sc.main;
    const it1 = M.iters[0];
    const k = it1.enter.k;
    const ej = it1.enter.j;

    el.innerHTML = `${kick('Giren değişken kuralı')}<h2>Hangi sütun temele girer?</h2>
    <p>PGP bir <b>minimizasyon</b> problemidir ve Row 0 satırları <code>z<sub>j</sub> − c<sub>j</sub></code> biçimindedir:</p>
    <ol class="w-steps">
      <li>Karşılanmamış (<b>z<sub>k</sub> &gt; 0</b>) en yüksek öncelikli hedefi bul: burada <b>${M.goalNames[k]}</b> (z<sub>${k + 1}</sub> = ${fmtP(M.init.z[k], k, M.places)}).</li>
      <li>Bu hedefin Row 0 satırındaki <b>en pozitif</b> katsayılı temel dışı değişkeni seç. (En üst öncelik olduğu için üstünde veto koyacak satır yok.)</li>
    </ol>
    <div class="w-box">
      <p class="w-note" style="margin-top:0">Tableau 0 üst başlığında <b>giren değişkenin sütun düğmesine tıkla</b>:</p>
      <div id="tbl3">${tableauHtml(M, M.init, { actK: k, clickCol: true })}</div>
      <div id="fb3" class="w-fb"></div>
    </div>
    <div id="done3"></div>`;

    const fb = $(el, '#fb3');
    $(el, '#tbl3').querySelectorAll('.gps-colbtn').forEach((btn) => (btn.onclick = () => {
      const j = +btn.dataset.col;
      $(el, '#tbl3').querySelectorAll('.gps-colbtn').forEach((b) => b.classList.remove('ok', 'bad'));
      if (j === ej) {
        btn.classList.add('ok');
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ Doğru! Row 0 (${M.goalNames[k]}) satırındaki en pozitif katsayı <b>${M.cols[ej].html}</b> sütununda (${fmtP(M.init.row0[k][ej], k, M.places)}).`;
        $(el, '#done3').innerHTML = `<div class="w-callout"><b>Seçilen giren değişken: ${M.cols[ej].html}.</b> Şimdi bir alt öncelikli hedefe geçildiğinde hangi sütunların <i>veto</i> yiyeceğine bakalım.</div>`;
        return;
      }
      btn.classList.add('bad');
      fb.className = 'w-fb bad';
      if (M.init.basis.includes(j)) {
        fb.innerHTML = `✗ ${M.cols[j].html} zaten temel değişken (BV) içinde; giren değişken temel dışı olmalı.`;
      } else if (M.init.row0[k][j] <= 1e-9) {
        fb.innerHTML = `✗ Row 0 (${M.goalNames[k]}) satırında ${M.cols[j].html} katsayısı pozitif değil (${fmtP(M.init.row0[k][j], k, M.places)}); bu değişkeni artırmak z<sub>${k + 1}</sub> değerini azaltmaz.`;
      } else {
        fb.innerHTML = `✗ ${M.cols[j].html} pozitif (${fmtP(M.init.row0[k][j], k, M.places)}) ama en büyük değil; min probleminde hedef satırdaki en pozitif katsayılı sütun seçilir.`;
      }
    }));
  }

  // ---------------- 4 · Veto kuralı (4 mini vaka)
  function s4(el, sc) {
    const cases = sc.vetos;
    const solved = cases.map(() => false);

    el.innerHTML = `${kick('Veto kuralı')}<h2>Üst öncelik bozulamaz</h2>
    <p>Hedef i' satırında pozitif katsayılı bir değişken seçilmeden önce <b>daha yüksek öncelikli</b> Row 0 satırlarına bakılır: üst satırlardan birinde katsayısı <b>negatif</b> ise o değişken <b>giremez</b> (girerse üst önceliğin sapması artar). Sıfır veya alt öncelikteki negatif katsayı engel değildir.</p>
    <div class="w-row" style="justify-content:space-between;margin:8px 0">
      <b>Aşağıdaki 4 vakada aday değişken girebilir mi?</b>
      <span id="sc4" class="w-note">0 / ${cases.length} doğru</span>
    </div>
    <div class="gps-vgrid" id="vg4">
      ${cases.map((c, i) => `
        <div class="gps-vcard" data-i="${i}">
          <div class="gps-vhead">${c.title}</div>
          <table class="gps-mini">
            <thead><tr><th>Row 0</th><th>${c.cand}</th><th>RHS</th></tr></thead>
            <tbody>
              ${[0, 1, 2].map((k) => {
                const isAct = k === c.activeK;
                const isVeto = c.col[k].startsWith('−') && k < c.activeK;
                return `<tr class="${isAct ? 'act' : ''}"><th>P<sub>${k + 1}</sub>${isAct ? ' ◀' : ''}</th><td data-veto="${isVeto ? '1' : '0'}">${c.col[k]}</td><td>${c.z[k]}</td></tr>`;
              }).join('')}
            </tbody>
          </table>
          <div class="gps-vbtns">
            <button type="button" data-c="1">Girebilir ✓</button>
            <button type="button" data-c="0">Giremez ✕</button>
          </div>
          <div class="gps-vfb" id="vfb${i}"></div>
        </div>`).join('')}
    </div>
    <div id="done4"></div>
    <div class="w-callout"><b>Aktif satırda hiç girebilen kalmazsa ne olur?</b> O hedefin Row 0 satırındaki tüm pozitif katsayılar üst öncelik tarafından veto edildiyse bir alt öncelikli hedefe (Row 0 goal i'+1) geçilir. Hiçbir satırda girebilen kalmazsa tablo <b>optimaldir</b>.</div>`;

    $(el, '#vg4').querySelectorAll('.gps-vcard').forEach((card, i) => {
      const c = cases[i];
      card.querySelectorAll('button').forEach((btn) => (btn.onclick = () => {
        const pick = btn.dataset.c === '1';
        const right = pick === c.canEnter;
        card.querySelectorAll('button').forEach((b) => b.classList.remove('right', 'wrong'));
        btn.classList.add(right ? 'right' : 'wrong');
        card.classList.toggle('ok', right);
        card.classList.toggle('bad', !right);
        const fb = $(el, '#vfb' + i);
        fb.className = 'gps-vfb ' + (right ? 'ok' : 'bad');
        fb.textContent = (right ? '✓ ' : '✗ ') + (right ? c.okMsg : c.badMsg);
        if (right) {
          solved[i] = true;
          card.querySelectorAll('td[data-veto="1"]').forEach((td) => {
            if (!td.classList.contains('neg')) {
              td.classList.add('neg');
              td.insertAdjacentHTML('beforeend', ' ✕');
            }
          });
        }
        const cnt = solved.filter(Boolean).length;
        $(el, '#sc4').textContent = `${cnt} / ${cases.length} doğru`;
        if (cnt === cases.length) {
          $(el, '#done4').innerHTML = '<div class="w-callout"><b>Dört vaka da tamam.</b> Artık veto kontrolünü gözden kaçırmadan pivot adımlarına geçebilirsin.</div>';
        }
      }));
    });
  }

  // ---------------- 5 · Oran testi ve Pivot 1
  function s5(el, sc) {
    const M = sc.main;
    const it1 = M.iters[0];
    const ej = it1.enter.j;
    const roundNote = M.notes ? ' <span class="w-note">(ondalıklar 4 basamağa yuvarlanmıştır; hesaplar tam değerle yapılır)</span>' : '';

    el.innerHTML = `${kick('İlk pivot')}<h2>Oran testi ve Pivot 1</h2>
    <p><b>${M.cols[ej].html}</b> temele giriyor. Önce pozitif katsayılı satırlarda <b>RHS ÷ katsayı</b> oranlarını hesapla, sonra tablo üzerinde <b>çıkan satıra tıkla</b>.${roundNote}</p>
    <div id="rt5"></div>
    <div class="w-box">
      <p class="w-note" style="margin-top:0">En küçük pozitif oranı veren <b>çıkan satır düğmesine tıkla</b>:</p>
      <div id="tbl5a">${tableauHtml(M, M.init, { actK: it1.enter.k, enterCol: ej, clickRow: true })}</div>
      <div id="fb5row" class="w-fb"></div>
    </div>
    <p class="w-note" id="w5b">Çıkan satır doğru seçilince Pivot 1 hesapları açılır.</p>
    <div id="p5b" hidden>
      <div class="w-callout"><b>Pivot kuralı:</b> Pivot satırını pivot elemanına (${fmtV(it1.pivot, M.places)}) böl; diğer tüm kısıt satırlarında ve <b>tüm Row 0 satırlarında</b> ${M.cols[ej].html} sütununu sıfırla.</div>
      <div id="q5wrap"></div>
      <div id="tbl5b" hidden></div>
    </div>`;

    mountTable($(el, '#rt5'), ratioTable(M, 0));

    let rowOk = false;
    const fbRow = $(el, '#fb5row');
    $(el, '#tbl5a').querySelectorAll('.gps-rowbtn').forEach((btn) => (btn.onclick = () => {
      const i = +btn.dataset.row;
      $(el, '#tbl5a').querySelectorAll('.gps-rowbtn').forEach((b) => b.classList.remove('ok', 'bad'));
      if (i === it1.pr) {
        btn.classList.add('ok');
        const rMin = it1.ratios.find((q) => q.i === i).r;
        fbRow.className = 'w-fb ok';
        fbRow.innerHTML = `✓ En küçük pozitif oran Row ${i + 1} (${fmtV(rMin, M.places)}) ⇒ <b>${M.cols[it1.leaving].html}</b> temelden çıkar, pivot elemanı <b>${fmtV(it1.pivot, M.places)}</b>.`;
        if (!rowOk) {
          rowOk = true;
          $(el, '#w5b').hidden = true;
          $(el, '#p5b').hidden = false;
        }
        return;
      }
      btn.classList.add('bad');
      fbRow.className = 'w-fb bad';
      const q = it1.ratios.find((x) => x.i === i);
      if (!q) fbRow.innerHTML = `✗ Row ${i + 1} satırında ${M.cols[ej].html} katsayısı pozitif değil; oran testine girmez.`;
      else fbRow.innerHTML = `✗ Row ${i + 1} oranı ${fmtV(q.r, M.places)}; daha küçük pozitif oran veren bir satır var.`;
    }));

    const specs = pivotSpecs(M, 0);
    let qDone = 0;
    const qWrap = $(el, '#q5wrap');
    specs.forEach((sp, idx) => {
      const slot = document.createElement('div');
      qWrap.appendChild(slot);
      mountQ(slot, sp, () => {
        if (++qDone === specs.length) {
          const out = $(el, '#tbl5b');
          out.hidden = false;
          const g1Met = Math.abs(it1.after.z[0]) < 1e-9;
          const g1Note = g1Met
            ? `${M.goalNames[0]} karşılandı: z<sub>1</sub> = 0 ✓`
            : `${M.goalNames[0]} sapması ${fmtV(it1.before.z[0], M.places)} → ${fmtV(it1.after.z[0], M.places)} azaldı`;
          out.innerHTML = `<div class="w-box">${tableauHtml(M, it1.after, {
            leaveRow: it1.pr,
            enterCol: ej,
            caption: `Tableau 1 (Pivot 1 sonrası · ${g1Note}${M.notes ? ', 4 ondalık' : ''})`,
          })}</div>`;
        }
      });
    });
  }

  // ---------------- 6 · Pivot 2 (ve seed 0'da eşitlik / dejenere çözüm)
  function s6(el, sc) {
    const M = sc.main;
    const it2 = M.iters[1];
    const k = it2.enter.k;
    const ej = it2.enter.j;

    const g1Met = Math.abs(it2.before.z[0]) < 1e-9;
    const intro6 = g1Met
      ? `Tableau 1 üzerinde <b>z<sub>1</sub> = 0</b> (${M.goalNames[0]} tamam). Şimdi karşılanmamış en yüksek öncelikli hedef olan <b>${M.goalNames[k]}</b> satırına bak ve <b>giren sütun düğmesine tıkla</b> (üst öncelikte veto kontrolünü unutma!).`
      : `Tableau 1 üzerinde <b>${M.goalNames[0]}</b> henüz tam karşılanmadı (<b>z<sub>1</sub> = ${fmtP(it2.before.z[0], 0, M.places)}</b>). Yine karşılanmamış en yüksek öncelikli hedef olan <b>${M.goalNames[k]}</b> satırına bak ve <b>giren sütun düğmesine tıkla</b>.`;

    el.innerHTML = `${kick('İkinci pivot')}<h2>${M.notes ? 'Pivot 2 ve oran eşitliği' : 'Pivot 2'}</h2>
    <p>${intro6}</p>
    <div class="w-box">
      <div id="tbl6a">${tableauHtml(M, it2.before, { actK: k, clickCol: true, caption: `Tableau 1 · Aktif hedef: ${M.goalNames[k]} (z<sub>${k + 1}</sub> = ${fmtP(it2.before.z[k], k, M.places)})` })}</div>
      <div id="fb6col" class="w-fb"></div>
    </div>
    <p class="w-note" id="w6b">Giren değişken doğru seçilince oran testi ve Pivot 2 açılır.</p>
    <div id="p6b" hidden>
      <div id="leave6"></div>
      <div id="tie6"></div>
      <div id="q6wrap"></div>
      <div id="tbl6b" hidden></div>
    </div>`;

    let colOk = false;
    const fbCol = $(el, '#fb6col');
    $(el, '#tbl6a').querySelectorAll('.gps-colbtn').forEach((btn) => (btn.onclick = () => {
      const j = +btn.dataset.col;
      $(el, '#tbl6a').querySelectorAll('.gps-colbtn').forEach((b) => b.classList.remove('ok', 'bad'));
      if (j === ej) {
        btn.classList.add('ok');
        fbCol.className = 'w-fb ok';
        fbCol.innerHTML = `✓ Doğru! Row 0 (${M.goalNames[k]}) satırında en pozitif ve üst önceliklerde negatif olmayan sütun <b>${M.cols[ej].html}</b> (${fmtP(it2.before.row0[k][ej], k, M.places)}).`;
        if (!colOk) {
          colOk = true;
          $(el, '#w6b').hidden = true;
          $(el, '#p6b').hidden = false;
        }
        return;
      }
      btn.classList.add('bad');
      fbCol.className = 'w-fb bad';
      if (it2.before.basis.includes(j)) {
        fbCol.innerHTML = `✗ ${M.cols[j].html} zaten temel değişken (BV) içinde.`;
      } else {
        const vetoes = [];
        for (let i = 0; i < k; i++) if (it2.before.row0[i][j] < -1e-9) vetoes.push(M.goalNames[i]);
        if (vetoes.length) {
          fbCol.innerHTML = `✗ ${M.cols[j].html} daha yüksek öncelikli ${vetoes.join(', ')} satırında negatif katsayıya sahip ⇒ veto (giremez).`;
        } else if (it2.before.row0[k][j] <= 1e-9) {
          fbCol.innerHTML = `✗ Row 0 (${M.goalNames[k]}) satırında ${M.cols[j].html} katsayısı pozitif değil (${fmtP(it2.before.row0[k][j], k, M.places)}).`;
        } else {
          fbCol.innerHTML = `✗ ${M.cols[j].html} pozitif (${fmtP(it2.before.row0[k][j], k, M.places)}) ama veto edilmeyenler arasında en büyük değil.`;
        }
      }
    }));

    if (M.notes && M.tieAlt) {
      // Ders notu örneğinde eşitlik (LIP = 2, Budget = 2) + karşılaştırma düğmesi
      $(el, '#leave6').innerHTML = `<div class="w-callout"><b>Oran testi eşitliği (dejenere çözüm):</b> ${M.cols[ej].html} sütununda HIM katsayısı −0.1429 ≤ 0 (oran yok). Pozitif satırlar: <b>LIP</b> = 2.8571 ÷ 1.4286 = <b>2</b>, <b>HIW</b> = 6.4286 ÷ 0.7143 = <b>9</b>, <b>Budget</b> = 28.5714 ÷ 14.2857 = <b>2</b> (tam değerlerle 2, 9, 2). LIP ile Budget eşit; ders notları <b>Budget (s<sub>4</sub>)</b> satırını çıkarır ve LIP satırının yeni RHS değeri 0 (dejenere) olur.</div>`;
      $(el, '#tie6').innerHTML = `<div class="w-box">
        <div class="w-row" style="justify-content:space-between;margin-bottom:8px">
          <b>Eşitlikte hangi satır çıkarsa ne olur?</b>
          <div class="w-seg" id="seg6">
            <button type="button" data-m="0" class="on">📘 Budget (s₄) çıkar (notlar)</button>
            <button type="button" data-m="1">🔀 LIP (s₂⁻) çıkarsa?</button>
          </div>
        </div>
        <div id="tieview6"></div>
      </div>`;
      const showTie = (mode) => {
        const tv = $(el, '#tieview6');
        if (mode === 0) {
          tv.innerHTML = `<p class="w-note" style="margin-top:0"><b>Budget (s<sub>4</sub>)</b> seçilince 2. pivotta doğrudan optimal tabloya ulaşılır (s<sub>2</sub><sup>−</sup> = 0 temel, dejenere).</p>
            ${tableauHtml(M, it2.before, { actK: k, enterCol: ej, leaveRow: 3, showRatios: true, ratios: it2.ratios })}`;
        } else {
          tv.innerHTML = `<p class="w-note" style="margin-top:0"><b>LIP (s<sub>2</sub><sup>−</sup>)</b> çıkarılırsa s<sub>4</sub> = 0 kalır; ardından x<sub>2</sub> girip s<sub>4</sub> çıktığı (oran 0) ek bir dejenere 3. pivot gerekir ve yine <b>aynı optimal çözüm</b> (x<sub>1</sub> = 6, x<sub>2</sub> = 0, s<sub>1</sub><sup>+</sup> = 2, s<sub>3</sub><sup>−</sup> = 5, z<sub>3</sub> = 5P<sub>3</sub>) bulunur.</p>
            ${tableauHtml(M, M.tieAlt.afterAltPivot2, { places: 2, caption: 'Alternatif: LIP çıkarıldıktan sonraki ara tablo (s₄ = 0 dejenere; 1 ek pivot daha gerekir)' })}`;
        }
      };
      $(el, '#seg6').querySelectorAll('button').forEach((b) => (b.onclick = () => {
        $(el, '#seg6').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        showTie(+b.dataset.m);
      }));
      showTie(0);
    } else if (sc.leave2Q) {
      const slot = document.createElement('div');
      $(el, '#leave6').appendChild(slot);
      mountMcq(slot, sc.leave2Q);
    }

    const specs = pivotSpecs(M, 1);
    let qDone = 0;
    const qWrap = $(el, '#q6wrap');
    specs.forEach((sp) => {
      const slot = document.createElement('div');
      qWrap.appendChild(slot);
      mountQ(slot, sp, () => {
        if (++qDone === specs.length) {
          const out = $(el, '#tbl6b');
          out.hidden = false;
          out.innerHTML = `<div class="w-box">${tableauHtml(M, it2.after, {
            leaveRow: it2.pr,
            enterCol: ej,
            places: 2,
            caption: 'Tableau 2 (Pivot 2 sonrası)',
          })}</div>`;
        }
      });
    });
  }

  // ---------------- 7 · Durma koşulu ve çözüm raporu
  function s7(el, sc) {
    const M = sc.main;
    const fin = M.final;
    const goalReport = M.inst.prio.map((p, k) => {
      const G = M.inst.goals[p.g];
      const achieved = r4(G.a[0] * fin.vals[0] + G.a[1] * fin.vals[1]);
      const met = Math.abs(fin.z[k]) < 1e-9;
      return `<li><b>${M.goalNames[k]} (${Pk(k)}):</b> ${fmtLin(G.a)} = <b>${fmtV(achieved, 2)}</b> (hedef ${p.side === '-' ? '≥' : '≤'} ${G.t}) ⇒ ${met ? '<span class="w-ok">karşılandı ✓</span>' : `<span class="w-bad">karşılanmadı (sapma ${fmtV(fin.z[k], 2)})</span>`}</li>`;
    }).join('');

    el.innerHTML = `${kick('Durma ve sonuç')}<h2>Tablo ne zaman optimaldir?</h2>
    <p>GP simplex iki durumda durur: (1) tüm hedefler karşılandı (bütün <b>z<sub>k</sub> = 0</b>), ya da (2) karşılanmayan bir hedefi iyileştirebilecek her değişken <b>daha yüksek öncelikli</b> bir hedefin sapmasını artırıyor (veto).</p>
    <div class="w-box">
      ${tableauHtml(M, fin, { places: 2, markVeto: true, caption: 'Son tablo (taralı ✕ hücreler üst öncelik vetosunu gösterir)' })}
    </div>
    <div id="m7opt"></div>
    <div id="q7wrap"></div>
    <div id="rep7" hidden></div>`;

    let optOk = false;
    const specs = readSolutionSpecs(M);
    let qDone = 0;
    const checkDone = () => {
      if (optOk && qDone === specs.length) {
        const rep = $(el, '#rep7');
        rep.hidden = false;
        rep.innerHTML = `<div class="w-callout">
          <b>Optimal çözüm raporu${M.notes ? ' (Örnek 4: Preemptive Priceler)' : ''}:</b>
          ${M.notes ? ' <b>6 dakika futbol</b> reklamı, <b>0 dakika soap opera</b> reklamı. Goal 1 (HIM) ve Goal 2 (LIP) karşılanır; en düşük öncelikli Goal 3 (HIW) 30 milyon izleyiciyle 5 milyon eksik kalır (z<sub>3</sub> = 5P<sub>3</sub>).' : ''}
          <ul style="margin:6px 0 0;padding-left:20px">${goalReport}</ul>
        </div>`;
      }
    };

    mountMcq($(el, '#m7opt'), sc.optQ, null, () => { optOk = true; checkDone(); });
    const qWrap = $(el, '#q7wrap');
    specs.forEach((sp) => {
      const slot = document.createElement('div');
      qWrap.appendChild(slot);
      mountQ(slot, sp, () => { qDone++; checkDone(); });
    });
  }

  // ---------------- 8 · Sıra sende (genSimplex ile yeni 2-pivotluk problem)
  function s8(el, sc) {
    const { turn: T, turnQ: tq } = turnScenario(sc.seed);
    const specs = readSolutionSpecs(T);

    el.innerHTML = `${kick(sc.def ? 'Sıra sende · Yeni problem (notlarda yok)' : 'Sıra sende · Yeni sayılar')}<h2>Baştan sona kendin çöz</h2>
    <p>Aşağıdaki 2 pivotluk preemptive GP modelinde bütün değerler en fazla 2 ondalıklıdır${sc.def ? ' (notlarda yok)' : ''}. Her iterasyonda giren ve çıkan değişkeni seç; son tabloda durma gerekçesini belirle ve çözümü oku.</p>
    ${modelBoxHtml(T)}
    <div class="gps-stepbox">
      <b>İterasyon 1 · Tableau 0 (düzeltilmiş)</b>
      <div style="margin-top:6px">${tableauHtml(T, T.init, { places: 2 })}</div>
      <div id="m8e1"></div>
      <div id="m8l1"></div>
    </div>
    <p class="w-note" id="w8i2">İterasyon 1 kararları doğru seçilince Tableau 1 (İterasyon 2) açılır.</p>
    <div class="gps-stepbox" id="p8i2" hidden>
      <b>İterasyon 2 · Tableau 1</b>
      <div style="margin-top:6px">${tableauHtml(T, T.iters[0].after, { places: 2, leaveRow: T.iters[0].pr, enterCol: T.iters[0].enter.j })}</div>
      <div id="m8e2"></div>
      <div id="m8l2"></div>
    </div>
    <p class="w-note" id="w8fin" hidden>İterasyon 2 kararları doğru seçilince son tablo açılır.</p>
    <div class="gps-stepbox" id="p8fin" hidden>
      <b>Son tablo · Durma ve çözüm</b>
      <div style="margin-top:6px">${tableauHtml(T, T.final, { places: 2, markVeto: true, leaveRow: T.iters[1].pr, enterCol: T.iters[1].enter.j })}</div>
      <div id="m8opt"></div>
      <div id="q8wrap"></div>
    </div>
    <div id="done8"></div>`;

    const st = { e1: false, l1: false, e2: false, l2: false, opt: false, q: 0 };
    const upd = () => {
      const i1 = st.e1 && st.l1;
      const i2 = i1 && st.e2 && st.l2;
      $(el, '#p8i2').hidden = !i1;
      $(el, '#w8i2').hidden = i1;
      $(el, '#w8fin').hidden = !i1 || i2;
      $(el, '#p8fin').hidden = !i2;
      if (i2 && st.opt && st.q === specs.length) {
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal nokta: <b>x<sub>1</sub> = ${fmtV(T.final.vals[0], 2)}</b>, <b>x<sub>2</sub> = ${fmtV(T.final.vals[1], 2)}</b> · z = (${T.final.z.map((zk, k) => fmtP(zk, k, 2)).join(', ')}).</div>`;
      }
    };

    mountMcq($(el, '#m8e1'), tq.enter1, null, () => { st.e1 = true; upd(); });
    mountMcq($(el, '#m8l1'), tq.leave1, null, () => { st.l1 = true; upd(); });
    mountMcq($(el, '#m8e2'), tq.enter2, null, () => { st.e2 = true; upd(); });
    mountMcq($(el, '#m8l2'), tq.leave2, null, () => { st.l2 = true; upd(); });
    mountMcq($(el, '#m8opt'), tq.opt, null, () => { st.opt = true; upd(); });
    const qWrap = $(el, '#q8wrap');
    specs.forEach((sp) => {
      const slot = document.createElement('div');
      qWrap.appendChild(slot);
      mountQ(slot, sp, () => { st.q++; upd(); });
    });
    upd();
  }

  // ---------------- 9 · Özet ve tuzak testi
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 6 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Her önceliğe ayrı Row 0 yaz:</b> z<sub>k</sub> − P<sub>k</sub>·(istenmeyen sapma) = 0; başlangıç BV = {s<sub>i</sub><sup>−</sup>, slack}.</li>
      <li><b>Temel değişkenleri Row 0 satırlarından temizle:</b> Başlangıç BV içindeki her cezalı s<sub>i</sub><sup>−</sup> için P<sub>k</sub> × Row i ekle. (Cezalı s<sub>i</sub><sup>+</sup> temel dışı olduğundan düzeltme gerekmez, z<sub>k</sub> = 0.)</li>
      <li><b>Aktif hedefi seç:</b> Karşılanmamış (z<sub>k</sub> &gt; 0) en yüksek öncelikli goal i' satırına git.</li>
      <li><b>Giren değişkeni veto kuralıyla seç:</b> Row 0 (goal i') içindeki <b>en pozitif</b> katsayılı temel dışı değişken adaydır; ama <b>daha yüksek öncelikli</b> bir Row 0 satırında negatif katsayısı varsa <b>giremez</b>. Hiçbiri giremiyorsa Row 0 (goal i'+1) satırına geç.</li>
      <li><b>Oran testi ve pivot:</b> Yalnız kesin pozitif katsayılı satırlar için RHS ÷ katsayı en küçüğünü seç (eşitlikte biri seçilir, çözüm dejenere olur). Pivotta <b>tüm Row 0 satırlarını</b> güncelle.</li>
      <li><b>Durma ve rapor:</b> Tüm z<sub>k</sub> = 0 ya da kalan hedefi iyileştiren her değişken üst önceliği bozuyorsa <b>optimal</b>. Temel değişkenleri RHS sütunundan oku, temel dışıları 0 yaz.</li>
    </ol></div>
    <div id="quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/gp-simplex">🧮 GP Simplex alıştırması</a>
      <a class="btn ghost" href="#/t/3.2.2/kavram">✅ 3.2.2 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 52–54 (Örnek 4: Preemptive Priceler).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('gps-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '3.2.2',
    title: 'Adım adım: Goal Programming Simplex',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      PRICELER_INST,
      TURN_SEED0_INST,
      pricelerNotes,
      genTwoPivot,
      turnScenario,
      weightTradeoff,
      pricingTable,
      ratioTable,
      pivotSpecs,
      readSolutionSpecs,
      vetoCases,
      bvMcq,
      leavingMcq,
      enteringMcq,
      optimalityMcq,
      turnMcqs,
      genQuiz,
      fmtV,
      fmtP,
      fmtLin,
      colOf,
    },
  });
})();
