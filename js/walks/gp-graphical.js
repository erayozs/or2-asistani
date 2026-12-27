/* Adım adım interaktif anlatım — 3.2.1 Preemptive GP · Grafik Çözüm (ders notu s. 50–52, Taylor s. 358).
   OR.registerWalk({ topic: '3.2.1', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 3: Beaver Creek Pottery) ve adım 8 için temiz bir genGraphical örneği;
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücü ve üreteç yeniden yazılmaz: OR.drills['gp-graphical'].lexSolve / genGraphical çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-gp-graphical.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    mi, dec, near, clamp, trap, mcq, clipHalf, lineInBox, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, chain, qslots, hatchDef, onResize, plane, drag,
  } = K;

  const F = () => OR.F;
  const drill = () => OR.drills['gp-graphical'];
  const BOX = 1000;
  const VNAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
  const GCOLS = ['var(--c-conf)', 'var(--c-var)', 'var(--c-acc)'];

  // ------------------------------------------------------------------ biçimlendirme (saf)
  const r2 = (x) => Math.round(x * 100) / 100 + 0;
  const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
  const numOf = (v) => (typeof v === 'number' ? v : v.toNumber());
  const dvHtml = (g, side) => `d<sub>${g + 1}</sub><sup>${side === '-' ? '−' : '+'}</sup>`;
  const dvPlain = (g, side) => `d${K.subs(g + 1)}${side === '-' ? '⁻' : '⁺'}`;
  const PkHtml = (k) => `P<sub>${k + 1}</sub>`;
  const PkPlain = (k) => `P${K.subs(k + 1)}`;
  const GHtml = (g) => `G<sub>${g + 1}</sub>`;
  const GPlain = (g) => `G${K.subs(g + 1)}`;
  const linHtml = (a) => OR.util.linExpr(a);
  const linPlain = (a) => {
    const out = [];
    a.forEach((c, i) => {
      if (!c) return;
      const neg = c < 0;
      const mag = Math.abs(c) === 1 ? '' : dec(Math.abs(c), 2);
      const term = `${mag}x${K.subs(i + 1)}`;
      if (!out.length) out.push((neg ? '−' : '') + term);
      else out.push((neg ? ' − ' : ' + ') + term);
    });
    return out.join('') || '0';
  };
  const ptHtml = (p) => `(${dec(numOf(p[0]), 2)}, ${dec(numOf(p[1]), 2)})`;
  const relHtml = (G, side, t) => `${linHtml(G.a)} ${side === '-' ? '≥' : '≤'} ${dec(t == null ? G.t : numOf(t), 2)}`;
  const eqHtml = (G) => `${linHtml(G.a)} = ${dec(G.t, 2)}`;
  const goalEqHtml = (G, g) => `${linHtml(G.a)} + ${dvHtml(g, '-')} − ${dvHtml(g, '+')} = ${dec(G.t, 2)}`;

  // ------------------------------------------------------------------ saf matematik yardımcıları
  function evalGoal(G, x1, x2) {
    const lhs = r4(G.a[0] * x1 + G.a[1] * x2);
    const dm = r4(Math.max(0, G.t - lhs));
    const dp = r4(Math.max(0, lhs - G.t));
    return { lhs, dm, dp };
  }

  function evalAllGoals(goals, x1, x2) {
    return goals.map((G, g) => Object.assign({ g }, evalGoal(G, x1, x2)));
  }

  /* İki aday planın öncelik sırasıyla (lexicographic) sapma vektörlerini karşılaştırır.
     dA[k], dB[k] = k. öncelikteki sapma (≥ 0; küçük olan daha iyi). */
  function lexCompare(dA, dB) {
    const n = Math.min(dA.length, dB.length);
    for (let k = 0; k < n; k++) {
      if (Math.abs(dA[k] - dB[k]) > 1e-9) {
        return { winner: dA[k] < dB[k] ? 'A' : 'B', decider: k };
      }
    }
    return { winner: 'tie', decider: -1 };
  }

  // Sonlu köşeleri düzenli sırala: x1 artan, eşitse x2 artan (Beaver Creek'te A(0,32), B(0,40), C(15,20) verir)
  function finiteCorners(verts) {
    return verts
      .filter((p) => numOf(p[0]) < BOX - 1e-6 && numOf(p[1]) < BOX - 1e-6)
      .map((p) => [r4(numOf(p[0])), r4(numOf(p[1]))])
      .sort((u, v) => (Math.abs(u[0] - v[0]) > 1e-9 ? u[0] - v[0] : u[1] - v[1]));
  }

  // Grafik penceresi [0, x1] × [0, y1] ve eksen adımları (son etiket xl/yl ile çakışmaz)
  function niceTick(m) {
    if (m <= 10) return 2;
    if (m <= 20) return 5;
    if (m <= 45) return 10;
    if (m <= 90) return 20;
    return 25;
  }

  function plotBounds(goals, extraPts) {
    let mx = 0, my = 0;
    goals.forEach((G) => {
      if (G.a[0] > 0) mx = Math.max(mx, G.t / G.a[0]);
      if (G.a[1] > 0) my = Math.max(my, G.t / G.a[1]);
    });
    (extraPts || []).forEach((p) => {
      const x = numOf(p[0]), y = numOf(p[1]);
      if (x < BOX - 1e-6) mx = Math.max(mx, x);
      if (y < BOX - 1e-6) my = Math.max(my, y);
    });
    const xt = niceTick(mx);
    const yt = niceTick(my);
    const xLast = Math.ceil(mx / xt) * xt;
    const yLast = Math.ceil(my / yt) * yt;
    // Son eksen işaretinden sonra ≥ 0.55 adım boşluk bırak → eksen etiketi x₁/x₂ ile çakışma olmaz
    return {
      x: [0, r2(xLast + 0.55 * xt)],
      y: [0, r2(yLast + 0.55 * yt)],
      xt,
      yt,
    };
  }

  // Pencere içinde yarı-düzlemlerin kesişim çokgeni: cons = [{ a:[a1,a2], op:'>='|'<='|'=', t }]
  function regionPoly(cons, x1, y1) {
    let pts = [[0, 0], [x1, 0], [x1, y1], [0, y1]];
    for (let i = 0; i < cons.length; i++) {
      const c = cons[i];
      const a0 = numOf(c.a[0]), a1 = numOf(c.a[1]), t = numOf(c.t);
      if (c.op === '<=') pts = clipHalf(pts, a0, a1, t);
      else if (c.op === '>=') pts = clipHalf(pts, -a0, -a1, -t);
      else {
        pts = clipHalf(pts, a0, a1, t);
        pts = clipHalf(pts, -a0, -a1, -t);
      }
      if (!pts.length) break;
    }
    return pts;
  }

  // Tek bir hedefin atılan (uygunsuz) yarı-düzlemi: side '-' (≥ t ister) ⇒ atılan ≤ t; side '+' (≤ t ister) ⇒ atılan ≥ t
  function discardedHalf(G, side, x1, y1) {
    const box = [[0, 0], [x1, 0], [x1, y1], [0, y1]];
    return side === '-' ? clipHalf(box, G.a[0], G.a[1], G.t) : clipHalf(box, -G.a[0], -G.a[1], -G.t);
  }

  // Çokgen ağırlık merkezi (etiket veya tıklama bölgesi merkezi)
  function polyCentroid(pts) {
    if (!pts || !pts.length) return null;
    let cx = 0, cy = 0;
    pts.forEach((p) => { cx += p[0]; cy += p[1]; });
    return [cx / pts.length, cy / pts.length];
  }

  // ------------------------------------------------------------------ Ders notu örneği & üreteç (saf)
  function serializeSolve(goals, prio, L) {
    return {
      goals: goals.map((G, i) => ({
        a: [G.a[0], G.a[1]],
        t: G.t,
        name: G.name || `Hedef ${i + 1}`,
        short: G.short || `Hedef ${i + 1}`,
        unit: G.unit || '',
      })),
      prio: prio.map((p) => ({ g: p.g, side: p.side })),
      steps: L.steps.map((s) => ({
        g: s.p.g,
        side: s.p.side,
        met: s.met,
        dev: r4(s.dev.toNumber()),
        best: r4(s.best.toNumber()),
        bound: r4(s.bound.toNumber()),
        before: finiteCorners(s.before),
        after: finiteCorners(s.after),
        beforeAll: s.before.map((q) => [r4(q[0].toNumber()), r4(q[1].toNumber())]),
        afterAll: s.after.map((q) => [r4(q[0].toNumber()), r4(q[1].toNumber())]),
        cons: s.cons.map((c) => ({ a: [numOf(c.a[0]), numOf(c.a[1])], op: c.op, t: r4(numOf(c.t)) })),
      })),
      opt: L.point ? [r4(L.point[0].toNumber()), r4(L.point[1].toNumber())] : null,
      unique: L.unique,
    };
  }

  function beaverCreek() {
    const goals = [
      { a: [1, 2], t: 40, name: 'İşgücü (saat)', short: 'İşgücü', unit: 'saat' },
      { a: [40, 50], t: 1600, name: 'Kâr ($)', short: 'Kâr', unit: '$' },
      { a: [4, 3], t: 120, name: 'Kil (pound)', short: 'Kil', unit: 'pound' },
    ];
    const prio = [
      { g: 0, side: '-' },
      { g: 1, side: '-' },
      { g: 2, side: '+' },
      { g: 0, side: '+' },
    ];
    const L = drill().lexSolve(goals, prio);
    const M = serializeSolve(goals, prio, L);
    M.notes = true;
    M.vars = ['bowl', 'mug'];
    M.story = 'Beaver Creek Pottery iki ürün üretiyor: x<sub>1</sub> = bowl, x<sub>2</sub> = mug.';
    M.prioDesc = [
      '40 saatten az işgücü kullanmamak (işçiler boş kalmasın)',
      'Günde en az $1600 kâra ulaşmak',
      'Elde 120 pound\'dan fazla kil bulundurmamak',
      'Fazla mesaiyi (overtime) minimize etmek',
    ];
    // Adım 7: öncelik yer değiştirme senaryoları (notlarda yok)
    const sw34 = [prio[0], prio[1], prio[3], prio[2]];
    const sw24 = [prio[0], prio[3], prio[2], prio[1]];
    M.swaps = [
      {
        id: 'orig',
        label: 'Orijinal (P₁, P₂, P₃, P₄)',
        desc: 'Ders notundaki sıra: işgücü ≥ 40, kâr ≥ 1600, kil ≤ 120, fazla mesaiyi azalt.',
        solved: null,
      },
      {
        id: 's34',
        label: 'P₃ ↔ P₄ yer değişirse',
        desc: 'Fazla mesaiyi azaltma (d₁⁺) kil hedefinin (d₃⁺) önüne geçer.',
        i: 2,
        j: 3,
        solved: serializeSolve(goals, sw34, drill().lexSolve(goals, sw34)),
      },
      {
        id: 's24',
        label: 'P₂ ↔ P₄ yer değişirse',
        desc: 'Fazla mesaiyi azaltma (d₁⁺) kâr hedefinin (d₂⁻) önüne geçer.',
        i: 1,
        j: 3,
        solved: serializeSolve(goals, sw24, drill().lexSolve(goals, sw24)),
      },
    ];
    // Köşe harfleri (A, B, C) ve P4 için uygunsuz çeldirici nokta (24, 8): P1, P3, P4'ü sağlar ama P2'yi bozar
    M.corners = M.steps[2].after.map((p, i) => ({ name: VNAMES[i], p }));
    M.trapPt = { p: [24, 8], reason: 'İşgücü 40 saat (d₁⁺ = 0) ve kil 120 pound, ama kâr 40·24 + 50·8 = 1360 < 1600 olduğundan P₂ bozulur.' };
    return M;
  }

  const GOAL_NAMES = [
    // rastgele problemde her hedefin yönü değişebilir: "kâr en fazla ..." gibi anlamsız kalmasın diye nötr adlar
    { name: 'Kaynak A', short: 'Kaynak A', unit: 'birim' },
    { name: 'Kaynak B', short: 'Kaynak B', unit: 'birim' },
    { name: 'Kaynak C', short: 'Kaynak C', unit: 'birim' },
  ];

  function prioDescFor(goals, prio) {
    return prio.map((p, k) => {
      const G = goals[p.g];
      const first = prio.findIndex((q) => q.g === p.g) === k;
      if (first) {
        return p.side === '-'
          ? `${G.short}: en az ${dec(G.t, 2)} ${G.unit} seviyesine ulaşmak`
          : `${G.short}: en fazla ${dec(G.t, 2)} ${G.unit} seviyesinde kalmak`;
      }
      return p.side === '+'
        ? `${G.short}: ${dec(G.t, 2)} ${G.unit} üstündeki aşımı minimize etmek`
        : `${G.short}: ${dec(G.t, 2)} ${G.unit} altındaki açığı minimize etmek`;
    });
  }

  function findTrapPoint(M) {
    // Son önceliğin hedef doğrusu üzerinde ama P1..P3 bölgesinin dışında temiz bir nokta bul
    const pLast = M.prio[M.prio.length - 1];
    const G = M.goals[pLast.g];
    const cands = [
      [r4(G.t / G.a[0]), 0],
      [0, r4(G.t / G.a[1])],
    ];
    for (let i = 0; i < cands.length; i++) {
      const pt = cands[i];
      if (!OR.F(pt[0]).isNice(2) || !OR.F(pt[1]).isNice(2)) continue;
      // En az bir üst önceliği bozmalı
      const badK = M.prio.slice(0, -1).findIndex((p) => {
        const g = M.goals[p.g];
        const v = g.a[0] * pt[0] + g.a[1] * pt[1];
        return p.side === '-' ? v < g.t - 1e-6 : v > g.t + 1e-6;
      });
      if (badK >= 0) {
        const bp = M.prio[badK];
        const bg = M.goals[bp.g];
        const bv = r4(bg.a[0] * pt[0] + bg.a[1] * pt[1]);
        return {
          p: pt,
          reason: `Bu noktada ${dvHtml(pLast.g, pLast.side)} = 0 olur, ama ${PkHtml(badK)} için ${linHtml(bg.a)} = ${dec(bv, 2)} ${bp.side === '-' ? '&lt;' : '&gt;'} ${dec(bg.t, 2)} olduğundan daha yüksek öncelik bozulur.`,
        };
      }
    }
    return null;
  }

  function genMain(r) {
    const D = drill();
    const Fr = F();
    const B = Fr(BOX);
    for (let tries = 0; tries < 250; tries++) {
      const g = D.genGraphical(r);
      if (g.prio.length !== 4) continue;
      if (!(g.L.steps[0].met && g.L.steps[1].met && g.L.steps[2].met && !g.L.steps[3].met)) continue;
      const poly3 = g.L.steps[2].after;
      if (poly3.length < 3 || poly3.length > 4) continue;
      if (poly3.some((q) => !q[0].lt(B) || !q[1].lt(B))) continue;
      const g4 = g.goals[g.prio[3].g];
      const bestV = g.L.steps[3].best;
      const p4vals = poly3.map((q) => Fr(g4.a[0]).mul(q[0]).add(Fr(g4.a[1]).mul(q[1])));
      if (p4vals.filter((v) => v.eq(bestV)).length !== 1) continue;
      let tooClose = false;
      for (let i = 0; i < poly3.length; i++) {
        for (let j = i + 1; j < poly3.length; j++) {
          if (Math.hypot(poly3[i][0].toNumber() - poly3[j][0].toNumber(), poly3[i][1].toNumber() - poly3[j][1].toNumber()) < 1.2) {
            tooClose = true;
          }
        }
      }
      if (tooClose) continue;
      // Öncelik sırası değişimi (Adım 7)
      const swaps = [];
      const pairs = [[2, 3], [1, 3], [0, 3], [1, 2]];
      for (let pi = 0; pi < pairs.length && swaps.length < 2; pi++) {
        const [i, j] = pairs[pi];
        const sp = g.prio.slice();
        const tmp = sp[i]; sp[i] = sp[j]; sp[j] = tmp;
        const L2 = D.lexSolve(g.goals, sp);
        if (
          L2.unique &&
          (!L2.point[0].eq(g.L.point[0]) || !L2.point[1].eq(g.L.point[1])) &&
          L2.point[0].isNice(2) &&
          L2.point[1].isNice(2) &&
          L2.steps.every((st) => st.dev.isNice(2)) &&
          L2.point[0].toNumber() <= 60 &&
          L2.point[1].toNumber() <= 60
        ) {
          const dup = swaps.some((sw) => Math.abs(sw.solved.opt[0] - L2.point[0].toNumber()) < 1e-6 && Math.abs(sw.solved.opt[1] - L2.point[1].toNumber()) < 1e-6);
          if (!dup) {
            const namedG = g.goals.map((G, idx) => Object.assign({}, G, GOAL_NAMES[idx]));
            swaps.push({
              id: `s${i + 1}${j + 1}`,
              label: `${PkPlain(i)} ↔ ${PkPlain(j)} yer değişirse`,
              desc: `${PkHtml(j)} (${dvHtml(g.prio[j].g, g.prio[j].side)}) ile ${PkHtml(i)} (${dvHtml(g.prio[i].g, g.prio[i].side)}) yer değiştirir.`,
              i,
              j,
              solved: serializeSolve(namedG, sp, L2),
            });
          }
        }
      }
      if (!swaps.length) continue;
      const namedGoals = g.goals.map((G, idx) => Object.assign({}, G, GOAL_NAMES[idx]));
      const M = serializeSolve(namedGoals, g.prio, g.L);
      M.notes = false;
      M.vars = ['ürün 1', 'ürün 2'];
      M.story = 'Bir atölye iki ürün üretiyor: x<sub>1</sub> = ürün 1, x<sub>2</sub> = ürün 2.';
      M.prioDesc = prioDescFor(M.goals, M.prio);
      M.swaps = [
        { id: 'orig', label: 'Orijinal (P₁, P₂, P₃, P₄)', desc: 'Başlangıç öncelik sırası.', solved: null },
      ].concat(swaps);
      M.corners = M.steps[2].after.map((p, idx) => ({ name: VNAMES[idx], p }));
      M.trapPt = findTrapPoint(M);
      return M;
    }
    throw new Error('GP graphical main scenario failed');
  }

  function genTurn(r, def) {
    const D = drill();
    const g = D.genGraphical(def ? OR.rng(33) : r);
    const namedGoals = g.goals.map((G, idx) => Object.assign({}, G, GOAL_NAMES[idx]));
    const T = serializeSolve(namedGoals, g.prio, g.L);
    T.notes = false;
    T.notInNotes = true;
    T.vars = ['bowl', 'mug'];
    T.prioDesc = prioDescFor(T.goals, T.prio);
    return T;
  }

  // ------------------------------------------------------------------ Adım 1: Lexicographic turları (saf)
  function genLexRounds(r, rs, def) {
    const raw = def
      ? [
        { title: 'Tur 1 · Üst öncelik her şeye baskındır', A: [0, 40, 25], B: [1, 0, 0] },
        { title: 'Tur 2 · P<sub>1</sub> eşitse P<sub>2</sub> belirler', A: [0, 12, 0], B: [0, 4, 30] },
        { title: 'Tur 3 · P<sub>1</sub> sıfır değil ama eşit', A: [3, 5, 20], B: [3, 9, 0] },
        { title: 'Tur 4 · İlk üç hedef tam, son öncelik belirler', A: [0, 0, 0, 24], B: [0, 0, 0, 15] },
      ]
      : [
        { title: 'Tur 1 · Üst öncelik her şeye baskındır', A: [0, r.int(15, 50), r.int(10, 40)], B: [r.int(1, 3), 0, 0] },
        { title: 'Tur 2 · P<sub>1</sub> eşitse P<sub>2</sub> belirler', A: [0, r.int(8, 20), 0], B: [0, r.int(1, 6), r.int(15, 45)] },
        { title: 'Tur 3 · P<sub>1</sub> sıfır değil ama eşit', A: [r.int(2, 6), r.int(2, 6), r.int(15, 35)], B: [0, 0, 0] },
        { title: 'Tur 4 · İlk üç hedef tam, son öncelik belirler', A: [0, 0, 0, r.int(12, 30)], B: [0, 0, 0, r.int(4, 11)] },
      ];
    if (!def) {
      raw[2].B = [raw[2].A[0], raw[2].A[1] + r.int(3, 8), 0];
      // Bazı turlarda A ile B'yi rastgele takas et ki hep aynı şık kazanmasın
      [0, 1, 2, 3].forEach((idx) => {
        if (r.chance(0.5)) { const t = raw[idx].A; raw[idx].A = raw[idx].B; raw[idx].B = t; }
      });
    }
    return raw.map((rd) => {
      const cmp = lexCompare(rd.A, rd.B);
      const ans = cmp.winner === 'A' ? 0 : cmp.winner === 'B' ? 1 : 2;
      const k = cmp.decider;
      const winLbl = cmp.winner === 'A' ? 'Plan A' : 'Plan B';
      const loseLbl = cmp.winner === 'A' ? 'Plan B' : 'Plan A';
      const wVal = cmp.winner === 'A' ? rd.A[k] : rd.B[k];
      const lVal = cmp.winner === 'A' ? rd.B[k] : rd.A[k];
      const prevTxt = k === 0 ? '' : k === 1 ? 'İlk öncelikte (P<sub>1</sub>) iki planın sapması eşit; ' : `İlk ${k} öncelikte iki planın sapması eşit; `;
      const ex = `${prevTxt}${PkHtml(k)} düzeyinde ${winLbl} daha küçük sapma veriyor (${dec(wVal, 2)} &lt; ${dec(lVal, 2)}). Daha alt önceliklere bakılmaz: <b>${winLbl}</b> kazanır.`;
      const why = {};
      if (ans !== 0) {
        why[0] = `${PkHtml(k)} düzeyinde Plan A'nın sapması daha büyük (${dec(rd.A[k], 2)} &gt; ${dec(rd.B[k], 2)}). Alt önceliklerdeki fark üst önceliği telafi edemez.`;
      }
      if (ans !== 1) {
        why[1] = `${PkHtml(k)} düzeyinde Plan B'nin sapması daha büyük (${dec(rd.B[k], 2)} &gt; ${dec(rd.A[k], 2)}). Alt önceliklerdeki kazanç üst öncelikteki kaybı kapatamaz.`;
      }
      why[2] = `Eşitlik ancak tüm önceliklerde sapmalar aynıysa olur; burada ${PkHtml(k)} düzeyinde ${loseLbl} geride kalıyor.`;
      return {
        title: rd.title,
        A: rd.A,
        B: rd.B,
        winner: cmp.winner,
        decider: k,
        q: mcq(rs, `${rd.title}: Hangi plan tercih edilir?`, ['Plan A daha iyi', 'Plan B daha iyi', 'İkisi de eşit'], ans, ex, why, { optw: 150 }),
      };
    });
  }

  // ------------------------------------------------------------------ Adım 2–7 soru üreteçleri (saf)
  function step2Mcq(M, rs) {
    const p = M.prio[0];
    const G = M.goals[p.g];
    const needGe = p.side === '-';
    const opts = [
      `Orijinin karşı tarafı (${linHtml(G.a)} ≥ ${dec(G.t, 2)}, doğru dahil)`,
      `Orijin tarafı (${linHtml(G.a)} ≤ ${dec(G.t, 2)}, doğru dahil)`,
      `Yalnızca doğrunun üzeri (${eqHtml(G)})`,
      `Tüm birinci bölge (x<sub>1</sub> ≥ 0, x<sub>2</sub> ≥ 0)`,
    ];
    const ans = needGe ? 0 : 1;
    const ex = needGe
      ? `${dvHtml(p.g, '-')} = 0 olması için sol taraf hedeften küçük olmamalı: ${linHtml(G.a)} ≥ ${dec(G.t, 2)} (doğru ve orijinin karşı tarafı).`
      : `${dvHtml(p.g, '+')} = 0 olması için sol taraf hedefi aşmamalı: ${linHtml(G.a)} ≤ ${dec(G.t, 2)} (doğru ve orijin tarafı).`;
    const why = {};
    if (ans !== 0) why[0] = `Orijinin karşı tarafında ifade ${dec(G.t, 2)} hedefini aşar (${dvHtml(p.g, '+')} &gt; 0); biz ${dvHtml(p.g, '+')} sapmasını sıfırlamak istiyoruz.`;
    if (ans !== 1) why[1] = `Orijin tarafında ifade ${dec(G.t, 2)} hedefinin altında kalır (${dvHtml(p.g, '-')} &gt; 0); biz ${dvHtml(p.g, '-')} sapmasını sıfırlamak istiyoruz.`;
    why[2] = `Sadece doğru üzeri hem ${dvHtml(p.g, '-')} = 0 hem ${dvHtml(p.g, '+')} = 0 demektir; burada yalnızca ${dvHtml(p.g, p.side)} cezalanıyor, diğer sapma serbest.`;
    why[3] = `Birinci bölgenin bir tarafında ${dvHtml(p.g, p.side)} &gt; 0 olur; yalnızca sapmanın sıfır olduğu yarı-düzlem kalır.`;
    return mcq(
      rs,
      `${GHtml(p.g)} doğrusu (${eqHtml(G)}) için <b>min ${dvHtml(p.g, p.side)}</b> hedefi (${dvHtml(p.g, p.side)} = 0) hangi bölgeyi ister?`,
      opts,
      ans,
      ex,
      why,
      { optw: 220 }
    );
  }

  function halfPlaneMcq(G, g, side, pkIndex, rs, extraCtx) {
    const needGe = side === '-';
    const opts = [
      `Orijinin karşı tarafı: ${linHtml(G.a)} ≥ ${dec(G.t, 2)}`,
      `Orijin tarafı: ${linHtml(G.a)} ≤ ${dec(G.t, 2)}`,
      `Yalnızca doğru üzeri: ${eqHtml(G)}`,
    ];
    const ans = needGe ? 0 : 1;
    const ex = needGe
      ? `${dvHtml(g, '-')} = 0 ⇔ ${linHtml(G.a)} ≥ ${dec(G.t, 2)}. Orijin (0, 0) bu eşitsizliği sağlamaz (0 &lt; ${dec(G.t, 2)}), dolayısıyla orijinin karşı tarafı kalır.`
      : `${dvHtml(g, '+')} = 0 ⇔ ${linHtml(G.a)} ≤ ${dec(G.t, 2)}. Orijin (0, 0) bu eşitsizliği sağlar (0 ≤ ${dec(G.t, 2)}), dolayısıyla orijin tarafı kalır.`;
    const why = {};
    if (ans !== 0) why[0] = `Bu tarafta ifade hedefin üstünde kalır (${dvHtml(g, '+')} &gt; 0). Hedefi aşmamak için (0, 0) noktasının sağladığı tarafı seç.`;
    if (ans !== 1) why[1] = `Bu tarafta ifade hedefin altında kalır (${dvHtml(g, '-')} &gt; 0). Eksik kalmamak için hedefin üstündeki tarafı seç.`;
    why[2] = `Sadece doğru üzerini alırsan diğer yöndeki serbest sapmayı da gereksiz yere sıfırlamış olursun; yarı-düzlem (doğru dahil) seçilir.`;
    const q = `${extraCtx || ''}${PkHtml(pkIndex)}: <b>min ${dvHtml(g, side)}</b> (${GHtml(g)}: ${eqHtml(G)}). Hangi yarı-düzlem kalır?`;
    return {
      needGe,
      mcq: mcq(rs, q, opts, ans, ex, why, { optw: 210 }),
    };
  }

  function step5Table(M) {
    const p4 = M.prio[3];
    const G = M.goals[p4.g];
    const isPlus = p4.side === '+';
    const dName = dvHtml(p4.g, p4.side);
    const rows = M.corners.map((c) => {
      const ev = evalGoal(G, c.p[0], c.p[1]);
      const ans = isPlus ? ev.dp : ev.dm;
      const tol = 0.015;
      const traps = [
        trap(ans, ev.lhs, 0.02, `Bu doğrudan ${linHtml(G.a)} ifadesinin değeri; ${dName} için hedeften mutlak farkını al.`),
        trap(ans, -ans, 0.02, `Sapma değişkeni negatif olamaz (${dName} ≥ 0); hedeften mutlak farkı yaz.`),
      ].filter(Boolean);
      return [
        `<b>${c.name}</b>`,
        ptHtml(c.p),
        dec(ev.lhs, 2),
        {
          ans,
          tol,
          show: dec(ans, 2),
          aria: `${c.name} köşesinde ${dvPlain(p4.g, p4.side)} sapması`,
          traps,
          hint: isPlus
            ? `${dName} için bu köşedeki (${linHtml(G.a)}) değerinden hedefi çıkar.`
            : `${dName} için hedeften bu köşedeki (${linHtml(G.a)}) değerini çıkar.`,
        },
      ];
    });
    return {
      head: ['Köşe', '(x<sub>1</sub>, x<sub>2</sub>)', linHtml(G.a), dName],
      rows,
      hint: `Her köşede ${dName} = |${linHtml(G.a)} − ${dec(G.t, 2)}| değerini yaz.`,
    };
  }

  function step5OptMcq(M, rs) {
    const p4 = M.prio[3];
    const G = M.goals[p4.g];
    const dName = dvHtml(p4.g, p4.side);
    const opts = [];
    const why = {};
    let ans = 0;
    M.corners.forEach((c, i) => {
      const ev = evalGoal(G, c.p[0], c.p[1]);
      const dev = p4.side === '+' ? ev.dp : ev.dm;
      opts.push(`Köşe ${c.name} ${ptHtml(c.p)}`);
      if (Math.abs(c.p[0] - M.opt[0]) < 1e-6 && Math.abs(c.p[1] - M.opt[1]) < 1e-6) {
        ans = i;
      } else {
        why[i] = `Köşe ${c.name} için ${dName} = ${dec(dev, 2)} oluyor; bölgede bundan daha küçük sapma veren bir köşe var.`;
      }
    });
    if (M.trapPt) {
      const ti = opts.length;
      opts.push(`Nokta ${ptHtml(M.trapPt.p)} (hedef doğrusu üzerinde)`);
      why[ti] = `Üst öncelik tuzağı! ${M.trapPt.reason}`;
    }
    const optCorner = M.corners[ans];
    const ex = `Üst önceliklerden (P<sub>1</sub>–P<sub>3</sub>) taviz vermeden kalan bölgede en küçük ${dName} sapması <b>Köşe ${optCorner.name} ${ptHtml(optCorner.p)}</b> noktasında oluşur (${dName} = ${dec(M.steps[3].dev, 2)}).`;
    return mcq(
      rs,
      `Tabloya göre <b>${PkHtml(3)}: min ${dName}</b> için optimal nokta hangisidir?`,
      opts,
      ans,
      ex,
      why,
      { optw: 200 }
    );
  }

  function step6Table(M) {
    const evs = evalAllGoals(M.goals, M.opt[0], M.opt[1]);
    const rows = evs.map((e, g) => {
      const G = M.goals[g];
      const cellOf = (side, val, other) => ({
        ans: val,
        tol: 0.015,
        show: dec(val, 2),
        aria: `G${g + 1} için ${dvPlain(g, side)}`,
        traps: [
          other > 0.01 ? trap(val, other, 0.02, `Eksik (${dvHtml(g, '-')}) ile aşım (${dvHtml(g, '+')}) yer değişti; sol taraf değerini hedefle karşılaştır.`) : null,
          trap(val, e.lhs, 0.02, `İfadenin kendisini değil, hedeften sapmasını yaz.`),
          val > 0 ? trap(val, -val, 0.02, `Sapma değişkeni negatif olamaz (d ≥ 0).`) : null,
        ].filter(Boolean),
        hint: `Sol taraf değerini hedefle karşılaştır. Altındaysa ${dvHtml(g, '-')} pozitif, üstündeyse ${dvHtml(g, '+')} pozitif; en az biri 0.`,
      });
      return [
        `<b>${GHtml(g)}</b> · ${G.short}`,
        `${dec(e.lhs, 2)} (hedef ${dec(G.t, 2)})`,
        cellOf('-', e.dm, e.dp),
        cellOf('+', e.dp, e.dm),
      ];
    });
    return {
      head: ['Hedef', 'Değer', 'd<sub>i</sub><sup>−</sup>', 'd<sub>i</sub><sup>+</sup>'],
      rows,
      hint: 'Her hedefte ifade − hedef farkına bak; en az bir sapma her zaman 0 olur.',
    };
  }

  function step6Mcq(M, rs) {
    const p4 = M.prio[3];
    const d4 = dvHtml(p4.g, p4.side);
    const dev4 = dec(M.steps[3].dev, 2);
    return mcq(
      rs,
      `Optimal çözümde ${PkHtml(3)} sapması (${d4} = ${dev4}) sıfır değil. Bu sapmayı daha da küçültmek istersek neden dururuz?`,
      [
        `Daha fazla yaklaşmanın tek yolu P<sub>1</sub>–P<sub>3</sub> hedeflerinden birinin sapmasını artırmaktır`,
        `Problem infeasible olduğundan hiçbir nokta ${d4} = 0 yapamaz`,
        `Grafik yöntemde en fazla üç kısıt dikkate alınabilir`,
        `P<sub>4</sub> ağırlığı sıfır olduğu için sapmanın önemi yoktur`,
      ],
      0,
      `Preemptive GP'de bir hedefe yaklaşmanın tek yolu daha yüksek öncelikli bir hedefin sapmasını artırmak olduğunda durulur. ${d4} = 0 yapan noktalar düzlemde vardır ama P<sub>1</sub>–P<sub>3</sub> bölgesinin dışındadır.`,
      {
        1: `Hedef doğrusu üzerinde ${d4} = 0 yapan noktalar vardır; sorun bu noktaların üst öncelikleri bozmasıdır.`,
        2: `Grafik yöntem iki değişkenli olduğu sürece istenildiği kadar önceliğe uygulanabilir.`,
        3: `P<sub>4</sub> sıfır ağırlıklı değildir; P<sub>1</sub>–P<sub>3</sub> korunduğu sürece ${d4} yine de olabildiğince küçültülür.`,
      }
    );
  }

  function step7Mcq(M, rs) {
    const sw = M.swaps[1];
    const oldOpt = ptHtml(M.opt);
    const newOpt = ptHtml(sw.solved.opt);
    const pOld = PkHtml(sw.j);
    const pNew = PkHtml(sw.i);
    const dPromoted = dvHtml(M.prio[sw.j].g, M.prio[sw.j].side);
    const dDemoted = dvHtml(M.prio[sw.i].g, M.prio[sw.i].side);
    return mcq(
      rs,
      `${pNew} ile ${pOld} yer değiştirdiğinde optimum ${oldOpt} noktasından ${newOpt} noktasına kayıyor. Bunun temel nedeni nedir?`,
      [
        `Öne alınan ${dPromoted} sapması artık önce sıfırlanır (veya en aza iner); geriye atılan ${dDemoted} ancak kalan bölgede minimize edilir`,
        `Goal constraint denklemlerinin katsayıları değiştiği için doğrular yer değiştirir`,
        `Yeni sırada tüm hedeflerin sapmaları aynı anda sıfırlanır`,
        `Karar değişkenleri x<sub>1</sub> ve x<sub>2</sub> yer değiştirdiği için nokta kayar`,
      ],
      0,
      `Goal doğruları aynı kalır; değişen yalnızca yarı-düzlemlerin <b>uygulanma sırasıdır</b>. Öne alınan hedef önce bölgeyi daraltır, geriye düşen hedef sonradan kalana uyar.`,
      {
        1: `Doğruların hiçbiri hareket etmez; sadece aynı doğruların öncelik sırası değişir.`,
        2: `Sıra değişse de çelişen hedeflerin tümü birden sıfırlanmaz; sapma bir hedeften diğerine aktarılır.`,
        3: `x<sub>1</sub> ve x<sub>2</sub> değişkenlerinin tanımı değişmez; değişen hedef öncelikleridir.`,
      }
    );
  }

  // ------------------------------------------------------------------ Adım 8: Sıra sende soruları (saf)
  function turnMcqs(T, rs) {
    // Karşılanan öncelikler (son öncelikten öncekiler) için yarı-düzlem seçimleri
    const Klen = T.prio.length;
    const pre = [];
    for (let k = 0; k < Klen - 1; k++) {
      const p = T.prio[k];
      pre.push(halfPlaneMcq(T.goals[p.g], p.g, p.side, k, rs, ''));
    }
    // Son öncelik için "mevcut bölgede tam karşılanabilir mi?"
    const lastK = Klen - 1;
    const pL = T.prio[lastK];
    const GL = T.goals[pL.g];
    const stL = T.steps[lastK];
    const metQ = mcq(
      rs,
      `${PkHtml(0)}–${PkHtml(lastK - 1)} uygulandıktan sonraki mavi bölgede <b>${PkHtml(lastK)}: min ${dvHtml(pL.g, pL.side)}</b> (${relHtml(GL, pL.side)}) tam olarak (${dvHtml(pL.g, pL.side)} = 0) karşılanabilir mi?`,
      [
        `Hayır — bölge ${relHtml(GL, pL.side)} yarı-düzlemiyle kesişmiyor; en yakın köşe seçilir (${dvHtml(pL.g, pL.side)} &gt; 0)`,
        `Evet — bölge ${relHtml(GL, pL.side)} ile kesişiyor; yeni bölge bu kesişimdir (${dvHtml(pL.g, pL.side)} = 0)`,
        `Hayır — problem infeasible olur ve çözüm yoktur`,
      ],
      stL.met ? 1 : 0,
      `Mavi bölgenin tamamı ${GHtml(pL.g)} doğrusunun yanlış tarafında kalıyor. Üst önceliklerden taviz verilmez: bölgede ${linHtml(GL.a)} ifadesini ${dec(GL.t, 2)} hedefine en yakın yapan köşe seçilir.`,
      stL.met
        ? {
          0: `Kesişim boş değil; hedef tam sağlanabiliyor.`,
          2: `Preemptive GP'de bir hedefin karşılanamaması problemi infeasible yapmaz.`,
        }
        : {
          1: `Grafikte mavi bölgeye ve ${GHtml(pL.g)} doğrusuna bak: köşelerin hiçbiri ${relHtml(GL, pL.side)} koşulunu sağlamıyor.`,
          2: `Bir alt önceliğin karşılanamaması problemi infeasible yapmaz; üst öncelikleri koruyarak en yakın nokta seçilir.`,
        },
      { optw: 240 }
    );
    return { pre, metQ };
  }

  function turnNumSpecs(T) {
    const lastK = T.prio.length - 1;
    const pL = T.prio[lastK];
    const GL = T.goals[pL.g];
    const stL = T.steps[lastK];
    const dName = dvHtml(pL.g, pL.side);
    const dPlain = dvPlain(pL.g, pL.side);
    const x1 = T.opt[0], x2 = T.opt[1], dev = stL.dev;
    return [
      {
        label: '① Optimal x<sub>1</sub>* =',
        aria: 'optimal x1 değeri',
        ans: x1,
        tol: 0.015,
        show: dec(x1, 2),
        sol: `x₁* = ${dec(x1, 2)}`,
        ok: `x₁* = ${dec(x1, 2)}`,
        hint: `Mavi bölgenin köşelerinde ${linHtml(GL.a)} değerini hesapla; hedefe en yakın köşenin x₁ koordinatı.`,
        traps: [
          trap(x1, x2, 0.02, 'Koordinatları karıştırdın: yatay eksen x₁, dikey eksen x₂.'),
        ].filter(Boolean),
      },
      {
        label: '② Optimal x<sub>2</sub>* =',
        aria: 'optimal x2 değeri',
        ans: x2,
        tol: 0.015,
        show: dec(x2, 2),
        sol: `x₂* = ${dec(x2, 2)}`,
        ok: `x₂* = ${dec(x2, 2)}`,
        hint: `Optimal köşenin dikey (x₂) koordinatını oku.`,
        traps: [
          trap(x2, x1, 0.02, 'Koordinatları karıştırdın: dikey eksen x₂, yatay eksen x₁.'),
        ].filter(Boolean),
      },
      {
        label: `③ Son önceliğin sapması ${dName} =`,
        aria: `son öncelik sapması ${dPlain}`,
        ans: dev,
        tol: 0.015,
        show: dec(dev, 2),
        sol: `${dName} = |${dec(stL.best, 2)} − ${dec(GL.t, 2)}| = ${dec(dev, 2)}`,
        ok: `${dName} = ${dec(dev, 2)}`,
        hint: `Optimal köşede ${linHtml(GL.a)} değerini bul ve hedeften farkını al.`,
        traps: [
          trap(dev, stL.best, 0.02, `Bu doğrudan ${linHtml(GL.a)} ifadesinin değeri; hedeften farkını al.`),
          trap(dev, -dev, 0.02, `Sapma değişkeni negatif olamaz (${dName} ≥ 0).`),
        ].filter(Boolean),
      },
    ];
  }

  // ------------------------------------------------------------------ Adım 9: 5 soruluk tuzak testi (saf)
  function genQuiz(M, r, rs, def) {
    // 1) Yön tuzağı (min d⁻ vs min d⁺)
    const isMinus = def ? true : r.chance(0.5);
    const a1 = def ? 4 : r.int(2, 6);
    const b1 = def ? 3 : r.int(2, 6);
    const t1 = def ? 120 : a1 * b1 * r.int(2, 5);
    const q1 = isMinus
      ? mcq(
        rs,
        `Bir goal constraint ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> + d<sub>1</sub><sup>−</sup> − d<sub>1</sub><sup>+</sup> = ${t1}. İlk öncelik <b>min d<sub>1</sub><sup>−</sup></b> grafikte hangi bölgeyi seçer?`,
        [
          `${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≥ ${t1} (orijinin karşı tarafı, doğru dahil)`,
          `${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≤ ${t1} (orijin tarafı, doğru dahil)`,
          `Yalnızca ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> = ${t1} doğrusu`,
          `Orijin ve çevresindeki tüm noktalar`,
        ],
        0,
        `d<sub>1</sub><sup>−</sup> hedefin altında kalınan miktardır. d<sub>1</sub><sup>−</sup> = 0 olması için ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≥ ${t1} (orijinin karşı tarafı) gerekir.`,
        {
          1: `Orijin tarafı d<sub>1</sub><sup>+</sup> = 0 (≤) bölgesidir; orada d<sub>1</sub><sup>−</sup> &gt; 0 olur.`,
          2: `Doğru üzeri hem d<sub>1</sub><sup>−</sup> hem d<sub>1</sub><sup>+</sup> sıfır demektir; burada aşım (d<sub>1</sub><sup>+</sup>) serbesttir.`,
          3: `Orijin (0, 0) noktasında sol taraf 0 &lt; ${t1} olduğundan d<sub>1</sub><sup>−</sup> = ${t1} &gt; 0 olur.`,
        }
      )
      : mcq(
        rs,
        `Bir goal constraint ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> + d<sub>1</sub><sup>−</sup> − d<sub>1</sub><sup>+</sup> = ${t1}. İlk öncelik <b>min d<sub>1</sub><sup>+</sup></b> grafikte hangi bölgeyi seçer?`,
        [
          `${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≤ ${t1} (orijin tarafı, doğru dahil)`,
          `${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≥ ${t1} (orijinin karşı tarafı, doğru dahil)`,
          `Yalnızca ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> = ${t1} doğrusu`,
          `Birinci bölgenin tamamı`,
        ],
        0,
        `d<sub>1</sub><sup>+</sup> hedefi aşan miktardır. d<sub>1</sub><sup>+</sup> = 0 olması için ${a1}x<sub>1</sub> + ${b1}x<sub>2</sub> ≤ ${t1} (orijin tarafı) gerekir.`,
        {
          1: `Orijinin karşı tarafı d<sub>1</sub><sup>−</sup> = 0 (≥) bölgesidir; orada hedef aşılır (d<sub>1</sub><sup>+</sup> &gt; 0).`,
          2: `Doğru üzeri her iki sapmayı da sıfırlar; burada hedefin altında kalmak (d<sub>1</sub><sup>−</sup>) cezasızdır.`,
          3: `Doğrunun üst tarafında d<sub>1</sub><sup>+</sup> &gt; 0 olur.`,
        }
      );

    // 2) Karşılanamayan alt öncelikte kural
    const q2 = mcq(
      rs,
      `Grafik PGP'de P<sub>1</sub> ve P<sub>2</sub> uygulandıktan sonra kalan bölge, P<sub>3</sub> hedefinin yarı-düzlemiyle <b>hiç kesişmiyor</b>. Ne yapılır?`,
      [
        `P<sub>1</sub>–P<sub>2</sub> bölgesinden çıkmadan, P<sub>3</sub> hedefine en yakın (en küçük sapmalı) nokta(lar) seçilir`,
        `P<sub>2</sub> hedefi biraz gevşetilir ki P<sub>3</sub> ile ortak nokta bulunsun`,
        `Problem infeasible ilan edilir ve durulur`,
        `P<sub>3</sub> tamamen yok sayılır ve bölgedeki herhangi bir nokta seçilir`,
      ],
      0,
      `Preemptive GP'de üst önceliklerden asla taviz verilmez. Kalan bölge içinde P<sub>3</sub> sapmasını minimum yapan köşe veya kenar seçilir.`,
      {
        1: `Üst önceliği gevşetmek P<sub>2</sub> ⋙ P<sub>3</sub> kuralını bozar; P<sub>3</sub> ne kadar iyileşirse iyileşsin P<sub>2</sub>'yi bozamaz.`,
        2: `Bir goal'ün tam sağlanamaması problemi infeasible yapmaz; goal programming tam da bu yüzden sapma değişkenleri kullanır.`,
        3: `P<sub>3</sub> sıfırlanamasa da kalan bölge içinde olabildiğince küçük sapma verecek şekilde minimize edilir.`,
      }
    );

    // 3) Aynı kısıtın iki sapması farklı önceliklerde
    const q3 = mcq(
      rs,
      `Beaver Creek'te P<sub>1</sub> (40 saatten az işgücü kullanma) için d<sub>1</sub><sup>−</sup>, P<sub>4</sub> (fazla mesaiyi azalt) için d<sub>1</sub><sup>+</sup> kullanılıyor. P<sub>4</sub> için modele yeni bir kısıt eklenir mi?`,
      [
        `Hayır; d<sub>1</sub><sup>+</sup> zaten işgücü goal constraint'inde (x<sub>1</sub> + 2x<sub>2</sub> + d<sub>1</sub><sup>−</sup> − d<sub>1</sub><sup>+</sup> = 40) tanımlıdır`,
        `Evet; x<sub>1</sub> + 2x<sub>2</sub> ≤ 40 şeklinde yeni bir hard constraint eklenir`,
        `Evet; d<sub>4</sub><sup>−</sup> ve d<sub>4</sub><sup>+</sup> içeren dördüncü bir goal constraint yazılır`,
        `Hayır; P<sub>1</sub> ve P<sub>4</sub> aynı kısıtta olduğu için birbirini götürür`,
      ],
      0,
      `Aynı goal constraint'in iki deviational variable'ı farklı önceliklerde yer alabilir: d<sub>1</sub><sup>−</sup> eksik işgücünü, d<sub>1</sub><sup>+</sup> ise 40 saatin üstündeki fazla mesaiyi ölçer.`,
      {
        1: `Hard constraint eklemek P<sub>4</sub>'ü kesin kısıta çevirir ve P<sub>2</sub>–P<sub>3</sub> ile çeliştiğinde problemi infeasible yapar.`,
        2: `Aynı sol taraf ve aynı hedef (40 saat) için ikinci bir eşitlik gereksizdir; d<sub>1</sub><sup>+</sup> zaten fazlalığı tutar.`,
        3: `Birbirini götürmezler: önce d<sub>1</sub><sup>−</sup> = 0 sağlanır (≥ 40), sonra P<sub>2</sub> ve P<sub>3</sub> korunarak d<sub>1</sub><sup>+</sup> en aza indirilir.`,
      }
    );

    // 4) Köşede sapma vs ifade değeri tuzağı
    const p4 = M.prio[3];
    const G4 = M.goals[p4.g];
    const bestV = M.steps[3].best;
    const devV = M.steps[3].dev;
    const wrongSum = r4(bestV + G4.t);
    const sameAsBest = Math.abs(bestV - devV) < 1e-6 || bestV < 1e-6;
    const d1Val = sameAsBest ? G4.t : bestV;
    const d1Why = sameAsBest
      ? `Bu doğrudan hedef değerinin kendisi; sapma için ifade ile hedef arasındaki farkı al.`
      : `Bu doğrudan ${linHtml(G4.a)} ifadesinin değeri; hedeften (${dec(G4.t, 2)}) farkını almayı unuttun.`;
    const d3Val = Math.abs(wrongSum - d1Val) < 1e-6 || Math.abs(wrongSum - devV) < 1e-6 ? r4(devV + G4.t) : wrongSum;
    const q4 = mcq(
      rs,
      `Kalan bölgedeki optimal köşe ${ptHtml(M.opt)} için ${linHtml(G4.a)} = ${dec(bestV, 2)} çıkıyor (hedef ${dec(G4.t, 2)}). Bu köşede <b>${dvHtml(p4.g, p4.side)}</b> sapması kaçtır?`,
      [
        `${dec(devV, 2)}`,
        `${dec(d1Val, 2)}`,
        `0`,
        `${dec(d3Val, 2)}`,
      ],
      0,
      `Sapma, ifadenin kendisi değil hedeften farkıdır: ${dvHtml(p4.g, p4.side)} = |${dec(bestV, 2)} − ${dec(G4.t, 2)}| = ${dec(devV, 2)}.`,
      {
        1: d1Why,
        2: `İfade hedefle eşit değil (${dec(bestV, 2)} ≠ ${dec(G4.t, 2)}); bu yüzden sapma sıfır olamaz.`,
        3: `Değeri hedefle topladın; sapma için ikisinin mutlak farkı alınır.`,
      },
      { optw: 130 }
    );

    // 5) P₁ ⋙ P₂ anlamı
    const q5 = mcq(
      rs,
      `Preemptive GP'de <b>P<sub>1</sub> ⋙ P<sub>2</sub> ⋙ P<sub>3</sub></b> ifadesi ne anlama gelir?`,
      [
        `P<sub>1</sub> sonlu bir kat sayı değildir; önce P<sub>1</sub> olabildiğince sağlanır, onu bozmadan P<sub>2</sub>'ye yaklaşılır`,
        `P<sub>1</sub> = 100, P<sub>2</sub> = 10, P<sub>3</sub> = 1 gibi sabit ağırlıklarla tek bir toplam minimize edilir`,
        `P<sub>1</sub> karşılanırsa P<sub>2</sub> ve P<sub>3</sub> artık kontrol edilmez`,
        `Sadece en son öncelik olan P<sub>3</sub> amaç fonksiyonuna girer`,
      ],
      0,
      `P<sub>k</sub> sayısal ceza değil, öncelik sırası (lexicographic) simgesidir. Üst öncelikte 1 birimlik bozulma, alt öncelikte sınırsız iyileşmeye bile tercih edilmez.`,
      {
        1: `Sabit sayısal cezalarla toplam minimize etmek weighted GP'dir; preemptive GP'de P<sub>1</sub> her sonlu kattan büyüktür.`,
        2: `P<sub>1</sub> karşılandığında süreç bitmez; P<sub>1</sub>'i sağlayan küme içinde P<sub>2</sub>, sonra P<sub>3</sub> minimize edilir.`,
        3: `Tüm öncelikler en önemliden en önemsize sırayla değerlendirilir.`,
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ scenario(seed)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? beaverCreek() : genMain(r);
    const turn = genTurn(r, def);
    return {
      seed,
      def,
      main,
      turn,
      lexRounds: genLexRounds(r, rs, def),
      s2q: step2Mcq(main, rs),
      s3q: halfPlaneMcq(main.goals[main.prio[0].g], main.prio[0].g, main.prio[0].side, 0, rs, ''),
      s4q2: halfPlaneMcq(main.goals[main.prio[1].g], main.prio[1].g, main.prio[1].side, 1, rs, 'P<sub>1</sub> bölgesinin içinde '),
      s4q3: halfPlaneMcq(main.goals[main.prio[2].g], main.prio[2].g, main.prio[2].side, 2, rs, 'P<sub>1</sub> ∩ P<sub>2</sub> bölgesinin içinde '),
      s5t: step5Table(main),
      s5q: step5OptMcq(main, rs),
      s6t: step6Table(main),
      s6q: step6Mcq(main, rs),
      s7q: step7Mcq(main, rs),
      s8m: turnMcqs(turn, rs),
      s8n: turnNumSpecs(turn),
      quiz: genQuiz(main, r, rs, def),
    };
  }

  // ================================================================== DOM & SVG Çizim Araçları
  const STEPS = [
    { t: 'Öncelik sırası', sc: true },
    { t: 'Hedef doğrusu', sc: true, nt: true },
    { t: 'İlk öncelik', sc: true, nt: true },
    { t: 'Bölgeyi daralt', sc: true, nt: true },
    { t: 'Son öncelik', sc: true, nt: true },
    { t: 'Çözümü yorumla', sc: true, nt: true },
    { t: 'Sıra değişirse', sc: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .gp-model { font: 13.5px/1.6 var(--mono); background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin: 8px 0; overflow-x: auto; white-space: pre-wrap; }
    .gp-leg { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12.5px; color: var(--muted); justify-content: center; margin-top: 6px; }
    .gp-leg > span { display: inline-flex; align-items: center; gap: 5px; }
    .gp-sw { display: inline-block; width: 14px; height: 3px; border-radius: 2px; }
    .gp-round { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; margin: 10px 0; }
    .gp-round.ok { border-left: 4px solid var(--good); }
    .gp-mini { width: 100%; border-collapse: collapse; font-size: 13px; margin: 6px 0 8px; }
    .gp-mini th, .gp-mini td { border: 1px solid var(--line); padding: 4px 8px; text-align: center; }
    .gp-mini th { background: var(--bg); font-weight: 600; color: var(--muted); }
    .gp-mini td.num { font-family: var(--mono); font-weight: 600; }
    .gp-mini tr.hi td { background: var(--acc-soft); }
    .gp-clickpoly { cursor: pointer; transition: opacity 0.15s; }
    .gp-clickpoly:hover { opacity: 0.34 !important; }
    .gp-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 16px; margin-top: 8px; }
    .gp-sliders label { font-size: 13.5px; display: block; }
    .gp-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font: 600 12px var(--mono); background: var(--good-soft); color: var(--good); }
    .gp-pill.bad { background: var(--bad-soft); color: var(--bad); }
    .gp-pill.warn { background: var(--warn-soft); color: var(--warn); }
    .gp-plist { margin: 6px 0; padding-left: 20px; font-size: 14px; }
    .gp-plist li { margin: 3px 0; }
    .gp-swaprow { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 8px 0; }
    .gp-swaprow[hidden] { display: none; }
    .gp-seg { display: flex; flex-wrap: wrap; gap: 6px; }
    .gp-seg button { border: 1px solid var(--line); background: var(--bg); color: var(--ink); border-radius: 8px; padding: 6px 10px; font: 600 12.5px var(--font); cursor: pointer; }
    .gp-seg button.on { background: var(--acc); border-color: var(--acc); color: #fff; }
  `;

  // Çakışmayan ve çizim alanından taşmayan SVG etiket yerleştirici
  function makeLabelPlacer(P, padExtra) {
    const L = 38, Rt = 18, T = 18, B = 36;
    const minX = L + (padExtra || 2), maxX = P.W - Rt - (padExtra || 2);
    const minY = T + 2, maxY = P.H - B - 4;
    const boxes = [];

    function overlapArea(a, b) {
      const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
      const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
      return w > 0 && h > 0 ? w * h : 0;
    }

    function place(cx, cy, text, opts) {
      opts = opts || {};
      const fs = opts.fs || 11.5;
      const w = Math.max(20, text.length * fs * 0.72 + 10);
      const h = fs + 6;
      const cands = opts.offsets || [
        [0, -14], [0, 16], [16, -10], [-16, -10], [16, 14], [-16, 14],
        [24, 0], [-24, 0], [0, -28], [0, 28], [30, -20], [-30, -20], [30, 22], [-30, 22],
        [-40, -14], [40, -14], [0, -40], [0, 40], [-42, -30], [42, -30], [0, -54],
      ];
      let best = null, bestScore = Infinity;
      for (let i = 0; i < cands.length; i++) {
        const [dx, dy] = cands[i];
        const x = clamp(cx + dx, minX + w / 2, maxX - w / 2);
        const y = clamp(cy + dy, minY + h / 2, maxY - h / 2);
        const bx = { x1: x - w / 2 - 3, x2: x + w / 2 + 3, y1: y - h / 2 - 3, y2: y + h / 2 + 3 };
        let ov = 0;
        for (let j = 0; j < boxes.length; j++) ov += overlapArea(bx, boxes[j]);
        const dist = Math.hypot(x - cx, y - cy);
        const score = ov * 100 + dist * 0.15 + i * 0.4;
        if (score < bestScore) {
          bestScore = score;
          best = { x, y, bx, ov };
        }
        if (ov === 0 && i === 0) break;
      }
      boxes.push(best.bx);
      const fill = opts.fill || 'var(--ink)';
      const fw = opts.bold === false ? '600' : '700';
      const mono = opts.mono ? 'font-family:var(--mono);' : '';
      return `<text x="${best.x.toFixed(1)}" y="${(best.y + fs * 0.35).toFixed(1)}" text-anchor="middle" class="w-halo" style="${mono}font-size:${fs}px;font-weight:${fw};fill:${fill}">${text}</text>`;
    }

    function reserveDot(x, y, r) {
      r = r || 7;
      boxes.push({ x1: x - r, x2: x + r, y1: y - r, y2: y + r });
    }

    return { place, reserveDot };
  }

  // Bir hedef doğrusunun üstüne d⁻ / d⁺ yön okları çizer (ders notundaki gibi)
  function devArrowsSvg(P, G, g, col, placer, showLabels) {
    const seg = lineInBox(G.a[0], G.a[1], G.t, P.x0, P.x1, P.y0, P.y1);
    if (!seg) return '';
    // Doğru üzerinde orta nokta
    const mx = seg[0][0] * 0.52 + seg[1][0] * 0.48;
    const my = seg[0][1] * 0.52 + seg[1][1] * 0.48;
    const px = P.X(mx), py = P.Y(my);
    // Dışa (d⁺) birim normal (piksel uzayında)
    const vx = P.X(mx + G.a[0]) - px;
    const vy = P.Y(my + G.a[1]) - py;
    const len = Math.hypot(vx, vy) || 1;
    const nx = vx / len, ny = vy / len;
    const L = 16;
    const arrow = (sx, sy, ex, ey, color) => {
      const ang = Math.atan2(ey - sy, ex - sx);
      const a1x = ex - 6 * Math.cos(ang - 0.5), a1y = ey - 6 * Math.sin(ang - 0.5);
      const a2x = ex - 6 * Math.cos(ang + 0.5), a2y = ey - 6 * Math.sin(ang + 0.5);
      return `<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${color}" stroke-width="1.8"/><polygon points="${ex.toFixed(1)},${ey.toFixed(1)} ${a1x.toFixed(1)},${a1y.toFixed(1)} ${a2x.toFixed(1)},${a2y.toFixed(1)}" fill="${color}"/>`;
    };
    const pxP = px + nx * L, pyP = py + ny * L;
    const pxM = px - nx * L, pyM = py - ny * L;
    let out = arrow(px, py, pxP, pyP, col) + arrow(px, py, pxM, pyM, col);
    if (showLabels && placer) {
      out += placer.place(pxP + nx * 12, pyP + ny * 12, dvPlain(g, '+'), {
        fs: 11.5, fill: col, offsets: [[0, 0], [nx * 10, ny * 10], [10, -8], [-10, -8], [10, 10], [-10, 10]],
      });
      out += placer.place(pxM - nx * 12, pyM - ny * 12, dvPlain(g, '-'), {
        fs: 11.5, fill: col, offsets: [[0, 0], [-nx * 10, -ny * 10], [-10, 10], [10, 10], [-10, -8], [10, -8]],
      });
    }
    return out;
  }

  function makePlane(svg, bounds) {
    const P = plane(svg, {
      x: bounds.x,
      y: bounds.y,
      xt: bounds.xt,
      yt: bounds.yt,
      xl: 'x₁',
      yl: 'x₂',
      W: 460,
      narrow: 340,
      H: 300,
    });
    P.x0 = bounds.x[0]; P.x1 = bounds.x[1];
    P.y0 = bounds.y[0]; P.y1 = bounds.y[1];
    return P;
  }

  function goalLegendHtml(goals, activeIdx) {
    return `<div class="gp-leg">${goals.map((G, g) => {
      const col = GCOLS[g % GCOLS.length];
      const dim = activeIdx !== undefined && activeIdx !== null && activeIdx !== g ? ' style="opacity:0.45"' : '';
      return `<span${dim}><i class="gp-sw" style="background:${col}"></i><span><b style="color:${col}">${GHtml(g)}</b>: ${eqHtml(G)}</span></span>`;
    }).join('')}</div>`;
  }

  function modelBoxHtml(M) {
    const obj = M.prio.map((p, k) => `${PkHtml(k)}${dvHtml(p.g, p.side)}`).join(', ');
    const rows = M.goals.map((G, g) => `${goalEqHtml(G, g)}   (${GHtml(g)}: ${G.short})`);
    return `<div class="gp-model">minimize  ${obj}\ns.t.      ${rows.join('\n          ')}\n          tüm değişkenler ≥ 0</div>`;
  }

  // Goal doğrularını ve (isteğe bağlı) etiketlerini çiz
  function drawGoalLines(P, goals, placer, opts) {
    opts = opts || {};
    let g = '';
    goals.forEach((G, idx) => {
      if (opts.only != null && opts.only !== idx) return;
      const col = GCOLS[idx % GCOLS.length];
      const dim = opts.focus != null && opts.focus !== idx;
      const sw = dim ? 1.4 : 2.3;
      const op = dim ? 0.38 : 0.95;
      g += P.line(G.a[0], G.a[1], G.t, `stroke="${col}" stroke-width="${sw}" opacity="${op}"`);
      if (opts.labels !== false && placer) {
        const seg = lineInBox(G.a[0], G.a[1], G.t, P.x0, P.x1, P.y0, P.y1);
        if (seg) {
          // Etiketi doğru üzerindeki iki uçtan üstte/sağda olanın biraz içine koy
          const tPos = idx === 0 ? 0.22 : idx === 1 ? 0.78 : 0.35;
          const lx = P.X(seg[0][0] * (1 - tPos) + seg[1][0] * tPos);
          const ly = P.Y(seg[0][1] * (1 - tPos) + seg[1][1] * tPos);
          g += placer.place(lx, ly, GPlain(idx), {
            fs: 11.5,
            fill: col,
            offsets: [[0, -13], [14, -10], [-14, -10], [0, 14], [18, 8], [-18, 8], [22, -16], [-22, 16]],
          });
        }
      }
    });
    return g;
  }

  // ================================================================== ADIM 1: Öncelik sırası (Lexicographic oyunu)
  function s1(el, sc) {
    const rounds = sc.lexRounds;
    let solved = 0;
    el.innerHTML = `${kick('Sezgi · Öncelik sırası')}<h2>Öncelik sırası ne demek?</h2>
    <p>Karar verici hedeflere kesin dolar cezası (<i>penalty</i>) veremiyorsa hedefleri önem sırasına dizer: <b>P<sub>1</sub> ⋙ P<sub>2</sub> ⋙ … ⋙ P<sub>n</sub></b>. Bu sonlu bir ağırlık oranı değil, <b>lexicographic</b> (sözlük) sırasıdır: üst öncelikteki sapma küçük olan her zaman kazanır; eşitse bir alt önceliğe bakılır.</p>
    <p class="w-note">Her turda Plan A ve Plan B'nin öncelik sapmalarını (0 = hedef tam karşılandı) karşılaştır ve daha iyi planı seç.</p>
    ${rounds.map((rd, i) => `
      <div class="gp-round" id="rd${i}">
        <div class="w-tblwrap"><table class="gp-mini">
          <thead><tr><th>Plan</th>${rd.A.map((_, k) => `<th>${PkHtml(k)} sapması</th>`).join('')}</tr></thead>
          <tbody>
            <tr><td><b>Plan A</b></td>${rd.A.map((v) => `<td class="num">${dec(v, 2)}</td>`).join('')}</tr>
            <tr><td><b>Plan B</b></td>${rd.B.map((v) => `<td class="num">${dec(v, 2)}</td>`).join('')}</tr>
          </tbody>
        </table></div>
        <div id="rq${i}"></div>
      </div>`).join('')}
    <div id="done1"></div>`;

    const doneFlags = rounds.map(() => false);
    rounds.forEach((rd, i) => {
      mountMcq($(el, '#rq' + i), rd.q, null, () => {
        if (!doneFlags[i]) {
          doneFlags[i] = true;
          solved++;
          $(el, '#rd' + i).classList.add('ok');
          if (solved === rounds.length) {
            $(el, '#done1').innerHTML = `<div class="w-callout"><b>Kural net:</b> Alt öncelikte ne kadar büyük kazanç olursa olsun, daha yüksek öncelikli bir hedefte <b>tek bir birimlik</b> bozulmayı telafi edemez. Eşitlik olduğunda bir sonraki önceliğe geçilir.</div>`;
          }
        }
      });
    });
  }

  // ================================================================== ADIM 2: Goal doğrusu ve iki yanı
  function s2(el, sc) {
    const M = sc.main;
    const bounds = plotBounds(M.goals, [M.opt]);
    let gIdx = 0;
    const xMax = Math.floor(bounds.x[1]);
    const yMax = Math.floor(bounds.y[1]);
    let pt = [
      clamp(Math.round(M.goals[0].t / M.goals[0].a[0] * 0.3), 1, xMax),
      clamp(Math.round(M.goals[0].t / M.goals[0].a[1] * 0.4), 1, yMax),
    ];

    el.innerHTML = `${kick('Kavram · Hedef doğrusu ve iki yanı')}<h2>Bir hedef doğrusunun hangi yanı d<sup>−</sup>, hangi yanı d<sup>+</sup>?</h2>
    <p>İki karar değişkeninde her <i>goal constraint</i> düzlemde bir doğrudur. Doğrunun <b>orijin tarafında</b> değer hedefin altında kalır (<b>d<sub>i</sub><sup>−</sup> &gt; 0</b>), <b>orijinin karşı tarafında</b> hedef aşılır (<b>d<sub>i</sub><sup>+</sup> &gt; 0</b>). Noktayı sürükleyip veya kaydırıcılarla oynayıp iki sapmayı izle.</p>
    <div class="w-box">
      <div class="gp-swaprow">
        <span class="w-note" style="margin:0">İncelenen hedef:</span>
        <div class="gp-seg" id="gseg2">
          ${M.goals.map((G, g) => `<button type="button" data-g="${g}" class="${g === 0 ? 'on' : ''}">${GHtml(g)}: ${G.short}</button>`).join('')}
        </div>
      </div>
      <div class="w-svgwrap"><svg class="w-chart" id="c2" role="img" aria-label="Hedef doğrusu ve sürüklenebilir test noktası"></svg></div>
      <div class="gp-sliders">
        <label>x<sub>1</sub> = <b id="v2x">${dec(pt[0], 1)}</b>
          <input type="range" id="r2x" min="0" max="${xMax}" step="0.5" value="${pt[0]}" aria-label="test noktası x1 koordinatı">
        </label>
        <label>x<sub>2</sub> = <b id="v2y">${dec(pt[1], 1)}</b>
          <input type="range" id="r2y" min="0" max="${yMax}" step="0.5" value="${pt[1]}" aria-label="test noktası x2 koordinatı">
        </label>
      </div>
      <div class="w-kpi" id="k2"></div>
    </div>
    <div id="m2"></div>
    <div id="done2"></div>`;

    const svgEl = $(el, '#c2');
    let curP = null;

    function draw() {
      const G = M.goals[gIdx];
      const col = GCOLS[gIdx % GCOLS.length];
      const P = makePlane(svgEl, bounds);
      curP = P;
      const placer = makeLabelPlacer(P, 2);
      const ev = evalGoal(G, pt[0], pt[1]);

      const below = clipHalf([[0, 0], [P.x1, 0], [P.x1, P.y1], [0, P.y1]], G.a[0], G.a[1], G.t);
      const above = clipHalf([[0, 0], [P.x1, 0], [P.x1, P.y1], [0, P.y1]], -G.a[0], -G.a[1], -G.t);

      let g = hatchDef('gp-h2', 'var(--warn)');
      // Orijin tarafı hafif taralı (d⁻ bölgesi), karşı taraf hafif renkli (d⁺ bölgesi)
      g += P.poly(below, 'fill="url(#gp-h2)" opacity="0.65"');
      g += P.poly(above, 'fill="var(--good)" opacity="0.10"');
      g += P.axes();
      g += P.line(G.a[0], G.a[1], G.t, `stroke="${col}" stroke-width="2.5"`);

      // Test noktası tutamacını önce rezerve et ki etiketler üstüne binmesin
      const px = P.X(pt[0]), py = P.Y(pt[1]);
      placer.reserveDot(px, py, 10);

      // Ders notundaki gibi dik d⁻ / d⁺ okları
      g += devArrowsSvg(P, G, gIdx, col, placer, true);

      // Test noktası
      const dotCol = ev.dm > 0 ? 'var(--warn)' : ev.dp > 0 ? 'var(--good)' : 'var(--acc)';
      g += `<g class="w-handle" data-h="pt">
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="18" fill="transparent"/>
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="6" fill="${dotCol}" stroke="var(--card)" stroke-width="2.2"/>
      </g>`;
      g += placer.place(px, py, `(${dec(pt[0], 1)}, ${dec(pt[1], 1)})`, {
        fs: 11.5, fill: 'var(--ink)', mono: true,
      });

      svgEl.innerHTML = g;
      $(el, '#v2x').textContent = dec(pt[0], 1);
      $(el, '#v2y').textContent = dec(pt[1], 1);
      $(el, '#r2x').value = pt[0];
      $(el, '#r2y').value = pt[1];

      const status = ev.dm > 0
        ? `Orijin tarafı (${dvHtml(gIdx, '-')} &gt; 0)`
        : ev.dp > 0
          ? `Karşı taraf (${dvHtml(gIdx, '+')} &gt; 0)`
          : 'Tam doğru üzerinde (iki sapma da 0)';
      $(el, '#k2').innerHTML = `
        <div><div class="k">${linHtml(G.a)} (hedef ${dec(G.t, 2)})</div><div class="v ac">${dec(ev.lhs, 2)}</div></div>
        <div><div class="k">Eksik · ${dvHtml(gIdx, '-')}</div><div class="v ${ev.dm > 0 ? 'bad' : 'hi'}">${dec(ev.dm, 2)}</div></div>
        <div><div class="k">Aşım · ${dvHtml(gIdx, '+')}</div><div class="v ${ev.dp > 0 ? 'ac' : 'hi'}">${dec(ev.dp, 2)}</div></div>
        <div><div class="k">Konum</div><div class="v" style="font-size:13.5px;font-family:var(--font)">${status}</div></div>`;
    }

    drag(svgEl, (h, ev) => {
      if (h !== 'pt' || !curP) return;
      const [nx, ny] = curP.inv(ev);
      pt = [Math.round(clamp(nx, 0, xMax) * 2) / 2, Math.round(clamp(ny, 0, yMax) * 2) / 2];
      draw();
    });

    $(el, '#r2x').addEventListener('input', (e) => { pt[0] = +e.target.value; draw(); });
    $(el, '#r2y').addEventListener('input', (e) => { pt[1] = +e.target.value; draw(); });
    $(el, '#gseg2').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        gIdx = +b.dataset.g;
        $(el, '#gseg2').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        draw();
      };
    });

    mountMcq($(el, '#m2'), sc.s2q, null, () => {
      $(el, '#done2').innerHTML = `<div class="w-callout"><b>Kural:</b> <b>min d<sup>−</sup></b> ⇒ hedefin altı atılır, <b>≥</b> tarafı (orijinin karşısı) kalır. <b>min d<sup>+</sup></b> ⇒ hedefin üstü atılır, <b>≤</b> tarafı (orijin tarafı) kalır.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 3: P₁ uygula (yarı-düzlem seç)
  function s3(el, sc) {
    const M = sc.main;
    const p0 = M.prio[0];
    const G0 = M.goals[p0.g];
    const bounds = plotBounds(M.goals, [M.opt]);
    let solved = false;

    el.innerHTML = `${kick(M.notes ? 'Ders notu örneği · Birinci öncelik' : 'Örnek problem · Birinci öncelik')}<h2>${M.notes ? 'Beaver Creek Pottery: P₁ hedefini uygula' : 'İlk öncelik P₁ hangi bölgeyi bırakır?'}</h2>
    <p>${M.story} Öncelik sırasıyla hedefler:</p>
    <ol class="gp-plist">${M.prioDesc.map((d, k) => `<li><b>${PkHtml(k)}</b>: ${d} → min ${dvHtml(M.prio[k].g, M.prio[k].side)}</li>`).join('')}</ol>
    ${modelBoxHtml(M)}
    <div class="w-box">
      <p class="w-note" style="margin-top:0">Doğrudan grafikte doğru tarafı tıkla ya da aşağıdaki şıklardan seç.</p>
      <div class="w-svgwrap"><svg class="w-chart" id="c3" role="img" aria-label="Birinci öncelik yarı-düzlem seçimi"></svg></div>
      ${goalLegendHtml(M.goals, p0.g)}
    </div>
    <div id="m3"></div>
    <div id="done3"></div>`;

    const svgEl = $(el, '#c3');

    function draw() {
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);
      const box = [[0, 0], [P.x1, 0], [P.x1, P.y1], [0, P.y1]];
      const below = clipHalf(box, G0.a[0], G0.a[1], G0.t);
      const above = clipHalf(box, -G0.a[0], -G0.a[1], -G0.t);

      let g = hatchDef('gp-h3');
      if (solved) {
        const keep = p0.side === '-' ? above : below;
        const drop = p0.side === '-' ? below : above;
        g += P.poly(drop, 'fill="url(#gp-h3)"');
        g += P.poly(drop, 'fill="var(--bad)" opacity="0.08"');
        g += P.poly(keep, 'fill="var(--acc)" opacity="0.18" stroke="var(--acc)" stroke-width="1.3"');
        const cd = polyCentroid(drop);
        const ck = polyCentroid(keep);
        if (cd) g += placer.place(P.X(cd[0]), P.Y(cd[1]), 'atıldı', { fs: 12, fill: 'var(--bad)' });
        if (ck) g += placer.place(P.X(ck[0]), P.Y(ck[1]), `${PkPlain(0)} bölgesi`, { fs: 12, fill: 'var(--acc)' });
      } else {
        // İki tıklanabilir yarı-düzlem
        g += P.poly(below, 'class="gp-clickpoly" data-side="le" fill="var(--warn)" opacity="0.16"');
        g += P.poly(above, 'class="gp-clickpoly" data-side="ge" fill="var(--acc)" opacity="0.14"');
      }

      g += P.axes();
      g += drawGoalLines(P, M.goals, placer, { focus: p0.g, labels: true });
      g += devArrowsSvg(P, G0, p0.g, GCOLS[p0.g % GCOLS.length], placer, true);

      svgEl.innerHTML = g;
      if (!solved) {
        svgEl.querySelectorAll('.gp-clickpoly').forEach((poly) => {
          poly.onclick = () => {
            const wantGe = poly.dataset.side === 'ge';
            const btns = [...$(el, '#m3').querySelectorAll('.w-opt')];
            const target = btns.find((b) => (wantGe ? b.textContent.includes('≥') : b.textContent.includes('≤')));
            if (target) target.click();
          };
        });
      }
    }

    mountMcq($(el, '#m3'), sc.s3q.mcq, null, () => {
      solved = true;
      draw();
      $(el, '#done3').innerHTML = `<div class="w-callout"><b>${PkHtml(0)} sağlandı (${dvHtml(p0.g, p0.side)} = 0).</b> Artık tüm aramayı <b>${relHtml(G0, p0.side)}</b> bölgesinin içinde yapacağız; taralı tarafa bir daha dönmeyeceğiz.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 4: P₂ ve P₃ ile bölgeyi daralt
  function s4(el, sc) {
    const M = sc.main;
    const p1 = M.prio[1], p2 = M.prio[2];
    const G1 = M.goals[p1.g], G2 = M.goals[p2.g];
    const bounds = plotBounds(M.goals, [M.opt]);
    let stage = 1; // 1 = P1 hazır (P2 soruluyor), 2 = P2 hazır (P3 soruluyor), 3 = P3 hazır (üçgen/çokgen)
    let viewStage = 1;

    el.innerHTML = `${kick(M.notes ? 'Ders notu örneği · Bölgeyi daraltma' : 'Örnek problem · Bölgeyi daraltma')}<h2>P<sub>2</sub> ve P<sub>3</sub> bölgeyi adım adım daraltır</h2>
    <p>Önceki bölgeyi bozmadan sırayla <b>${PkHtml(1)}</b> ve ardından <b>${PkHtml(2)}</b> yarı-düzlemleriyle kesiştir. Her yeni öncelik, bölgeyi küçültür.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c4" role="img" aria-label="P2 ve P3 öncelikleriyle daralan uygun bölge"></svg></div>
      ${goalLegendHtml(M.goals, null)}
      <div class="gp-swaprow" id="vbar4" hidden>
        <span class="w-note" style="margin:0">Aşamayı incele:</span>
        <div class="gp-seg">
          <button type="button" data-st="1">P₁ sonrası</button>
          <button type="button" data-st="2">P₁–P₂ sonrası</button>
          <button type="button" data-st="3" class="on">P₁–P₃ sonrası</button>
        </div>
      </div>
    </div>
    <div id="m4a"></div>
    <p class="w-note" id="w4b">${PkHtml(2)} adımı, ${PkHtml(1)} doğru seçilince açılır.</p>
    <div id="m4b" hidden></div>
    <div id="done4"></div>`;

    const svgEl = $(el, '#c4');

    function draw() {
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);
      const show = stage === 3 ? viewStage : stage;
      const stIdx = show - 1; // 0 => after P1, 1 => after P2, 2 => after P3
      const poly = regionPoly(M.steps[stIdx].cons, P.x1, P.y1);
      const focusG = show === 1 ? p1.g : show === 2 ? p2.g : null;

      let g = hatchDef('gp-h4');
      // Mevcut adımın atılan yarı-düzlemi (en son eklenen önceliğin tersi)
      const lastP = M.prio[stIdx];
      const drop = discardedHalf(M.goals[lastP.g], lastP.side, P.x1, P.y1);
      g += P.poly(drop, 'fill="url(#gp-h4)"');
      g += P.poly(drop, 'fill="var(--bad)" opacity="0.07"');

      // Kalan uygun bölge
      g += P.poly(poly, 'fill="var(--acc)" opacity="0.24" stroke="var(--acc)" stroke-width="1.8"');

      // Eğer aktif soru varsa (stage < 3), hedef doğrusunun tıklanabilir iki tarafını göster
      if (stage < 3) {
        const curP = stage === 1 ? p1 : p2;
        const curG = M.goals[curP.g];
        const subLe = clipHalf(poly, curG.a[0], curG.a[1], curG.t);
        const subGe = clipHalf(poly, -curG.a[0], -curG.a[1], -curG.t);
        g += P.poly(subLe, 'class="gp-clickpoly" data-side="le" fill="var(--warn)" opacity="0.12"');
        g += P.poly(subGe, 'class="gp-clickpoly" data-side="ge" fill="var(--good)" opacity="0.12"');
      }

      g += P.axes();
      g += drawGoalLines(P, M.goals, placer, { focus: focusG, labels: true });

      if (show === 1) {
        g += devArrowsSvg(P, G1, p1.g, GCOLS[p1.g % GCOLS.length], placer, true);
      } else if (show === 2) {
        g += devArrowsSvg(P, G2, p2.g, GCOLS[p2.g % GCOLS.length], placer, true);
      } else if (show === 3) {
        // Köşe noktalarını ve harflerini çiz (A, B, C)
        M.corners.forEach((c) => {
          const cx = P.X(c.p[0]), cy = P.Y(c.p[1]);
          placer.reserveDot(cx, cy, 8);
          g += P.dot(c.p[0], c.p[1], 'fill="var(--acc)" stroke="var(--card)" stroke-width="2"');
        });
        M.corners.forEach((c) => {
          g += placer.place(P.X(c.p[0]), P.Y(c.p[1]), `${c.name}${ptHtml(c.p)}`, {
            fs: 11.5, fill: 'var(--ink)', mono: true,
          });
        });
      }

      svgEl.innerHTML = g;
      if (stage < 3) {
        const slotId = stage === 1 ? '#m4a' : '#m4b';
        svgEl.querySelectorAll('.gp-clickpoly').forEach((pl) => {
          pl.onclick = () => {
            const wantGe = pl.dataset.side === 'ge';
            const btns = [...$(el, slotId).querySelectorAll('.w-opt')];
            const target = btns.find((b) => (wantGe ? b.textContent.includes('≥') : b.textContent.includes('≤')));
            if (target) target.click();
          };
        });
      }
    }

    mountMcq($(el, '#m4a'), sc.s4q2.mcq, null, () => {
      if (stage < 2) stage = 2;
      viewStage = stage;
      $(el, '#w4b').hidden = true;
      $(el, '#m4b').hidden = false;
      draw();
    });

    mountMcq($(el, '#m4b'), sc.s4q3.mcq, null, () => {
      stage = 3;
      viewStage = 3;
      $(el, '#vbar4').hidden = false;
      draw();
      const cTxt = M.corners.map((c) => `<b>${c.name}${ptHtml(c.p)}</b>`).join(', ');
      $(el, '#done4').innerHTML = `<div class="w-callout"><b>P<sub>1</sub>–P<sub>3</sub> tam sağlandı.</b> Kalan ${M.corners.length === 3 ? 'üçgen' : 'çokgen'} bölgenin köşeleri: ${cTxt}. Bu bölgedeki her nokta ilk üç hedefi sıfır sapmayla karşılar.</div>`;
    });

    $(el, '#vbar4').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        viewStage = +b.dataset.st;
        $(el, '#vbar4').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        draw();
      };
    });

    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 5: P₄ tam sağlanamıyor (köşe hesabı)
  function s5(el, sc) {
    const M = sc.main;
    const p4 = M.prio[3];
    const G4 = M.goals[p4.g];
    const isPlus = p4.side === '+';
    const dName = dvHtml(p4.g, p4.side);
    const bounds = plotBounds(M.goals, [M.opt]);
    const cornerDevs = M.corners.map((c) => {
      const ev = evalGoal(G4, c.p[0], c.p[1]);
      return isPlus ? ev.dp : ev.dm;
    });
    const maxDev = Math.ceil(Math.max(...cornerDevs));
    const stepDev = maxDev <= 15 ? 0.5 : maxDev <= 50 ? 1 : 2;
    let delta = 0;
    let tableOk = false;
    let optOk = false;

    el.innerHTML = `${kick(M.notes ? 'Ders notu örneği · Karşılanamayan hedef' : 'Örnek problem · Karşılanamayan hedef')}<h2>P<sub>4</sub> tam sağlanamıyor: üst öncelikten taviz verilmez</h2>
    <p>Şimdi <b>${PkHtml(3)}: min ${dName}</b> (${relHtml(G4, p4.side)}) hedefine bak. Hedef doğrusu (${eqHtml(G4)}) kalan bölgeyle <b>hiç kesişmiyor</b>. Kaydırıcıyla sapmayı 0'dan artırarak eş-değer doğrusunu bölgeye doğru kaydır ve ilk hangi köşeye değdiğini gör.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c5" role="img" aria-label="P4 eş-değer doğrusu ve kalan bölgenin köşeleri"></svg></div>
      <label style="display:block;font-size:13.5px;margin-top:6px">
        Test sapması <b>${dName} = <span id="v5d">0</span></b>
        <span class="w-note" id="v5st"></span>
        <input type="range" id="r5d" min="0" max="${maxDev}" step="${stepDev}" value="0" aria-label="P4 sapma kaydırıcısı">
      </label>
    </div>
    <p>Kalan bölgenin her köşesinde <b>${dName}</b> sapmasını hesapla:</p>
    <div id="t5"></div>
    <p class="w-note" id="w5m">Optimal köşe seçimi, tablo doğru doldurulunca açılır.</p>
    <div id="m5" hidden></div>
    <div id="done5"></div>`;

    const svgEl = $(el, '#c5');

    function draw() {
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);
      const poly3 = regionPoly(M.steps[2].cons, P.x1, P.y1);
      const lvl = isPlus ? G4.t + delta : G4.t - delta;
      const optDev = M.steps[3].dev;
      const hits = delta >= optDev - 1e-6;

      let g = hatchDef('gp-h5');
      // Kalan bölge (P1-P3)
      g += P.poly(poly3, 'fill="var(--acc)" opacity="0.22" stroke="var(--acc)" stroke-width="1.8"');
      g += P.axes();
      g += drawGoalLines(P, M.goals, placer, { focus: p4.g, labels: true });

      // Paralel eş-değer doğrusu (a·x = lvl)
      const isoCol = hits ? 'var(--good)' : 'var(--bad)';
      g += P.line(G4.a[0], G4.a[1], lvl, `stroke="${isoCol}" stroke-width="2.4" stroke-dasharray="6 4"`);

      // Köşeler
      M.corners.forEach((c) => {
        const cx = P.X(c.p[0]), cy = P.Y(c.p[1]);
        placer.reserveDot(cx, cy, 8);
        const isOpt = optOk && Math.abs(c.p[0] - M.opt[0]) < 1e-6 && Math.abs(c.p[1] - M.opt[1]) < 1e-6;
        g += P.dot(c.p[0], c.p[1], isOpt ? 'r="7" fill="var(--good)" stroke="var(--card)" stroke-width="2.2"' : 'fill="var(--acc)" stroke="var(--card)" stroke-width="2"');
      });
      M.corners.forEach((c) => {
        g += placer.place(P.X(c.p[0]), P.Y(c.p[1]), `${c.name}${ptHtml(c.p)}`, {
          fs: 11.5, fill: 'var(--ink)', mono: true,
        });
      });

      svgEl.innerHTML = g;
      $(el, '#v5d').textContent = dec(delta, 2);
      $(el, '#v5st').innerHTML = ` · ${linHtml(G4.a)} = ${dec(lvl, 2)} · ` + (hits
        ? `<span style="color:var(--good);font-weight:600">bölgeyle kesişiyor</span>`
        : `<span style="color:var(--bad);font-weight:600">bölgeye henüz değmiyor</span>`);
    }

    $(el, '#r5d').addEventListener('input', (e) => { delta = +e.target.value; draw(); });

    mountTable($(el, '#t5'), sc.s5t, () => {
      tableOk = true;
      $(el, '#w5m').hidden = true;
      $(el, '#m5').hidden = false;
    });

    mountMcq($(el, '#m5'), sc.s5q, null, () => {
      optOk = true;
      draw();
      if (tableOk) {
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>Optimal nokta bulundu:</b> <b>${ptHtml(M.opt)}</b>. İlk üç öncelik sıfır sapmayla korunur; ${PkHtml(3)} için ulaşılabilecek en küçük sapma <b>${dName} = ${dec(M.steps[3].dev, 2)}</b>.</div>`;
      }
    });

    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 6: Çözümü yorumla
  function s6(el, sc) {
    const M = sc.main;
    const p4 = M.prio[3];
    const d4 = dvHtml(p4.g, p4.side);
    const bounds = plotBounds(M.goals, [M.opt]);
    let tabOk = false, mcqOk = false;

    el.innerHTML = `${kick(M.notes ? 'Ders notu örneği · Çözüm raporu' : 'Örnek problem · Çözüm raporu')}<h2>Optimal çözümü yorumla</h2>
    <p>Bulunan optimal nokta <b>x<sub>1</sub> = ${dec(M.opt[0], 2)}</b> (${M.vars[0]}), <b>x<sub>2</sub> = ${dec(M.opt[1], 2)}</b> (${M.vars[1]}). Her hedef kısıtında eksik (<b>d<sub>i</sub><sup>−</sup></b>) ve aşım (<b>d<sub>i</sub><sup>+</sup></b>) sapmalarını doldur (her satırda en az biri 0 olur):</p>
    <div id="t6"></div>
    <div id="rep6" hidden>
      <div class="w-box">
        <div class="w-svgwrap"><svg class="w-chart" id="c6" role="img" aria-label="Optimal çözüm noktası ve hedef doğruları"></svg></div>
        <div class="w-kpi">
          <div><div class="k">Üretim kararı</div><div class="v hi">${dec(M.opt[0], 2)} ${M.vars[0]}, ${dec(M.opt[1], 2)} ${M.vars[1]}</div></div>
          <div><div class="k">Karşılanan hedefler</div><div class="v hi">P<sub>1</sub>, P<sub>2</sub>, P<sub>3</sub> (sapma 0)</div></div>
          <div><div class="k">Karşılanmayan hedef</div><div class="v bad">${PkHtml(3)}: ${d4} = ${dec(M.steps[3].dev, 2)}</div></div>
        </div>
        ${M.notes ? `<p class="w-note" style="margin-bottom:0">Ders notu raporu: <b>15 bowl, 20 mug</b> üretilir. İlk üç hedef tam sağlanır (40+ saat işgücü, tam $1600 kâr, tam 120 pound kil) ve <b>15 saat fazla mesai</b> (overtime) oluşur.</p>` : ''}
      </div>
    </div>
    <p class="w-note" id="w6m">Çözüm raporu ve yorum sorusu, sapma tablosu doğru doldurulunca açılır.</p>
    <div id="m6" hidden></div>
    <div id="done6"></div>`;

    const svgEl = $(el, '#c6');

    function draw() {
      if ($(el, '#rep6').hidden) return;
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);
      const poly3 = regionPoly(M.steps[2].cons, P.x1, P.y1);
      let g = P.poly(poly3, 'fill="var(--acc)" opacity="0.16" stroke="var(--acc)" stroke-width="1.4"');
      g += P.axes();
      g += drawGoalLines(P, M.goals, placer, { labels: true });
      const ox = P.X(M.opt[0]), oy = P.Y(M.opt[1]);
      placer.reserveDot(ox, oy, 10);
      g += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="7" fill="var(--good)" stroke="var(--card)" stroke-width="2.2"/>`;
      g += placer.place(ox, oy, `x*${ptHtml(M.opt)}`, { fs: 12, fill: 'var(--good)', mono: true });
      svgEl.innerHTML = g;
    }

    const checkDone = () => {
      if (tabOk && mcqOk) {
        $(el, '#done6').innerHTML = `<div class="w-callout"><b>Rapor tamam.</b> Sınavda yalnız (x<sub>1</sub>, x<sub>2</sub>) yazıp bırakma: tüm d<sub>i</sub><sup>−</sup>, d<sub>i</sub><sup>+</sup> değerlerini ve hangi hedeflerin karşılandığını mutlaka belirt.</div>`;
      }
    };

    mountTable($(el, '#t6'), sc.s6t, () => {
      tabOk = true;
      $(el, '#rep6').hidden = false;
      $(el, '#w6m').hidden = true;
      $(el, '#m6').hidden = false;
      draw();
      checkDone();
    });

    mountMcq($(el, '#m6'), sc.s6q, null, () => {
      mcqOk = true;
      checkDone();
    });

    onResize(el, draw);
  }

  // ================================================================== ADIM 7: Sıra ne değiştirir? (notlarda yok)
  function s7(el, sc) {
    const M = sc.main;
    const swaps = M.swaps;
    const allPts = swaps.map((sw) => (sw.solved || M).opt);
    const bounds = plotBounds(M.goals, allPts);
    let curIdx = 0;

    el.innerHTML = `${kick('Keşif · Öncelik sırasının etkisi')}<h2>Öncelik sırası değişirse optimum nereye kayar?</h2>
    <p><b>(Notlarda yok)</b> Aynı üç hedef doğrusunda öncelik sırasını değiştirince optimumun nasıl sıçradığını incele. Doğrular sabit kalır, yalnız yarı-düzlemlerin uygulanma sırası değişir.</p>
    <div class="w-box">
      <div class="gp-swaprow">
        <div class="gp-seg" id="seg7">
          ${swaps.map((sw, i) => `<button type="button" data-i="${i}" class="${i === 0 ? 'on' : ''}">${sw.label}</button>`).join('')}
        </div>
      </div>
      <p class="w-note" id="desc7" style="margin:4px 0 8px"></p>
      <div class="w-svgwrap"><svg class="w-chart" id="c7" role="img" aria-label="Öncelik sırası değişince kayan optimal nokta"></svg></div>
      ${goalLegendHtml(M.goals, null)}
      <div class="w-kpi" id="k7"></div>
    </div>
    <div id="m7"></div>
    <div id="done7"></div>`;

    const svgEl = $(el, '#c7');

    function draw() {
      const sw = swaps[curIdx];
      const S = sw.solved || M;
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);

      // Yeni sıranın son-önceki bölgesi (varsa çokgen veya doğru parçası)
      const prevSt = S.steps[S.steps.length - 2];
      const poly = regionPoly(prevSt.cons, P.x1, P.y1);

      let g = '';
      if (poly.length >= 3) {
        g += P.poly(poly, 'fill="var(--acc)" opacity="0.18" stroke="var(--acc)" stroke-width="1.4"');
      } else if (prevSt.after.length === 2) {
        const a = prevSt.after[0], b = prevSt.after[1];
        g += `<line x1="${P.X(a[0]).toFixed(1)}" y1="${P.Y(a[1]).toFixed(1)}" x2="${P.X(b[0]).toFixed(1)}" y2="${P.Y(b[1]).toFixed(1)}" stroke="var(--acc)" stroke-width="5" stroke-opacity="0.45" stroke-linecap="round"/>`;
      }
      g += P.axes();
      g += drawGoalLines(P, M.goals, placer, { labels: true });

      const ox = P.X(M.opt[0]), oy = P.Y(M.opt[1]);
      const nx = P.X(S.opt[0]), ny = P.Y(S.opt[1]);

      if (curIdx > 0) {
        placer.reserveDot(ox, oy, 9);
        placer.reserveDot(nx, ny, 10);
        // Eski optimumdan yeni optimuma kesikli ok
        g += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--c-acc)" stroke-width="2" stroke-dasharray="5 4"/>`;
        g += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="5.5" fill="var(--card)" stroke="var(--muted)" stroke-width="2.2"/>`;
        g += `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="7" fill="var(--good)" stroke="var(--card)" stroke-width="2.2"/>`;
        g += placer.place(ox, oy, `Eski${ptHtml(M.opt)}`, { fs: 11, fill: 'var(--muted)', mono: true });
        g += placer.place(nx, ny, `Yeni${ptHtml(S.opt)}`, { fs: 11.5, fill: 'var(--good)', mono: true });
      } else {
        placer.reserveDot(nx, ny, 10);
        g += `<circle cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="7" fill="var(--good)" stroke="var(--card)" stroke-width="2.2"/>`;
        g += placer.place(nx, ny, `x*${ptHtml(S.opt)}`, { fs: 12, fill: 'var(--good)', mono: true });
      }

      svgEl.innerHTML = g;
      $(el, '#desc7').innerHTML = sw.desc;

      const unmet = S.steps.filter((st) => !st.met);
      const unmetHtml = unmet.length
        ? unmet.map((st) => `${dvHtml(st.g, st.side)} = ${dec(st.dev, 2)}`).join(', ')
        : 'Tümü 0';
      const orderHtml = S.prio.map((p, k) => `${PkHtml(k)}:${dvHtml(p.g, p.side)}`).join(' · ');
      $(el, '#k7').innerHTML = `
        <div><div class="k">Optimal nokta</div><div class="v hi">${ptHtml(S.opt)}</div></div>
        <div><div class="k">Sıfır olmayan öncelik sapması</div><div class="v ${unmet.length ? 'bad' : 'hi'}">${unmetHtml}</div></div>
        <div><div class="k">Öncelik dizilimi</div><div class="v" style="font-size:12.5px">${orderHtml}</div></div>`;
    }

    $(el, '#seg7').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        curIdx = +b.dataset.i;
        $(el, '#seg7').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        draw();
      };
    });

    mountMcq($(el, '#m7'), sc.s7q, null, () => {
      $(el, '#done7').innerHTML = `<div class="w-callout"><b>Önemli çıkarım:</b> Preemptive GP'de öncelik sırasını belirlemek, çözümü kökten değiştirir; bu yüzden modellemede karar vericinin sıralaması kritik adımdır.</div>`;
    });

    onResize(el, draw);
    draw();
  }

  // ================================================================== ADIM 8: Sıra sende (genGraphical)
  function s8(el, sc) {
    const T = sc.turn;
    const Klen = T.prio.length;
    const preLen = Klen - 1;
    const lastK = Klen - 1;
    const pL = T.prio[lastK];
    const GL = T.goals[pL.g];
    const bounds = plotBounds(T.goals, [T.opt].concat(T.steps[lastK].before));

    const st = { pre: Array(preLen).fill(false), met: false, nums: 0 };
    const preDone = () => st.pre.every(Boolean);

    el.innerHTML = `${kick('Sıra sende · Yeni problem')}<h2>Yeni bir problemi baştan sona çöz</h2>
    <p>${sc.def ? '<b>(Notlarda yok)</b> ' : ''}Aşağıdaki ${Klen} öncelikli preemptive GP modelini grafikle adım adım çöz:</p>
    ${modelBoxHtml(T)}
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c8" role="img" aria-label="Sıra sende preemptive GP grafiği"></svg></div>
      ${goalLegendHtml(T.goals, null)}
      <div class="w-note" id="c8info" style="margin-top:6px">Önce ilk ${preLen} önceliğin yarı-düzlemlerini seç; grafik bölgeyi daraltacak.</div>
    </div>
    ${sc.s8m.pre.map((_, i) => `<div id="m8p${i}"></div>`).join('')}
    <p class="w-note" id="w8met">Son öncelik (${PkHtml(lastK)}) kararı, ilk ${preLen} önceliğin yönü doğru seçilince açılır.</p>
    <div id="m8met" hidden></div>
    <p class="w-note" id="w8num">Optimal koordinat ve sapma soruları, son öncelik kararı doğru cevaplanınca açılır.</p>
    <div id="p8num" hidden>
      <p class="w-note" id="corners8"></p>
      ${qslots(3)}
    </div>
    <div id="done8"></div>`;

    const svgEl = $(el, '#c8');

    function draw() {
      const P = makePlane(svgEl, bounds);
      const placer = makeLabelPlacer(P, 2);

      // Kaç öncelik doğru seçildiyse o kadarının kesişimini göster (ardışık doğru olanlar)
      let shown = 0;
      while (shown < preLen && st.pre[shown]) shown++;

      let g = hatchDef('gp-h8');
      if (shown > 0) {
        const poly = regionPoly(T.steps[shown - 1].cons, P.x1, P.y1);
        g += P.poly(poly, 'fill="var(--acc)" opacity="0.22" stroke="var(--acc)" stroke-width="1.6"');
      }
      g += P.axes();
      g += drawGoalLines(P, T.goals, placer, { labels: true });

      // İlk preLen öncelik bitince kalan bölgenin sonlu köşelerini işaretle
      if (preDone()) {
        const cs = T.steps[lastK].before;
        cs.forEach((p) => {
          placer.reserveDot(P.X(p[0]), P.Y(p[1]), 8);
          const isOpt = st.nums === 3 && Math.abs(p[0] - T.opt[0]) < 1e-6 && Math.abs(p[1] - T.opt[1]) < 1e-6;
          g += P.dot(p[0], p[1], isOpt ? 'r="7" fill="var(--good)" stroke="var(--card)" stroke-width="2.2"' : 'fill="var(--acc)" stroke="var(--card)" stroke-width="2"');
        });
        cs.forEach((p, idx) => {
          g += placer.place(P.X(p[0]), P.Y(p[1]), `${VNAMES[idx]}${ptHtml(p)}`, {
            fs: 11, fill: 'var(--ink)', mono: true,
          });
        });
      }

      svgEl.innerHTML = g;
    }

    const upd = () => {
      const pOk = preDone();
      $(el, '#w8met').hidden = pOk;
      $(el, '#m8met').hidden = !pOk;
      $(el, '#w8num').hidden = !pOk || st.met;
      $(el, '#p8num').hidden = !st.met;
      if (pOk) {
        const cs = T.steps[lastK].before;
        const cList = cs.map((p, i) => `<b>${VNAMES[i]}${ptHtml(p)}</b>`).join(', ');
        $(el, '#c8info').innerHTML = `${PkHtml(0)}–${PkHtml(lastK - 1)} sonrası mavi bölgenin sonlu köşeleri: ${cList}.`;
        $(el, '#corners8').innerHTML = `İpucu: Köşelerde (${cList}) <b>${linHtml(GL.a)}</b> değerini hesaplayıp hedef <b>${dec(GL.t, 2)}</b> ile karşılaştır.`;
      }
      draw();
      if (pOk && st.met && st.nums === 3) {
        const evs = evalAllGoals(T.goals, T.opt[0], T.opt[1]);
        const devSummary = evs.map((e, g) => `${dvHtml(g, '-')} = ${dec(e.dm, 2)}, ${dvHtml(g, '+')} = ${dec(e.dp, 2)}`).join(' · ');
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam.</b> Optimal nokta <b>${ptHtml(T.opt)}</b>, son öncelik sapması <b>${dvHtml(pL.g, pL.side)} = ${dec(T.steps[lastK].dev, 2)}</b>. Tüm sapmalar: ${devSummary}.</div>`;
      }
    };

    sc.s8m.pre.forEach((item, i) => {
      mountMcq($(el, '#m8p' + i), item.mcq, null, () => { st.pre[i] = true; upd(); });
    });
    mountMcq($(el, '#m8met'), sc.s8m.metQ, null, () => { st.met = true; upd(); });
    chain(el, sc.s8n.map((sp) => Object.assign({}, sp, { after: () => { st.nums++; upd(); } })));
    upd();

    onResize(el, draw);
  }

  // ================================================================== ADIM 9: Özet ve tuzak testi
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Hedef doğrularını çiz:</b> Her goal constraint (a<sub>1</sub>x<sub>1</sub> + a<sub>2</sub>x<sub>2</sub> + d<sub>i</sub><sup>−</sup> − d<sub>i</sub><sup>+</sup> = t<sub>i</sub>) için eksen kesim noktalarını bul; orijin tarafı <b>d<sub>i</sub><sup>−</sup></b>, karşı tarafı <b>d<sub>i</sub><sup>+</sup></b>.</li>
      <li><b>P<sub>1</sub> yarı-düzlemini seç:</b> <b>min d<sup>−</sup></b> için <b>≥</b> (orijinin karşı tarafı), <b>min d<sup>+</sup></b> için <b>≤</b> (orijin tarafı) yarı-düzlemini işaretle; doğru dahildir.</li>
      <li><b>Sırayla kesiştir:</b> Sonraki önceliğin yarı-düzlemini mevcut bölgeyle kesiştir; kesişim boş değilse hedef tam sağlanır (sapma = 0) ve bölge daralır.</li>
      <li><b>Karşılanamayan hedefte üst önceliği koru:</b> Kesişim boşsa mevcut bölgeden <b>çıkma</b>; bölgenin köşelerinde ifadeyi hesapla, hedeften farkı (<b>|değer − hedef|</b>) en küçük olan köşeyi seç.</li>
      <li><b>Tam rapor yaz:</b> Optimal (x<sub>1</sub>, x<sub>2</sub>) yanında tüm d<sub>i</sub><sup>−</sup> ve d<sub>i</sub><sup>+</sup> değerlerini (her kısıtta en az biri 0) ve hangi hedeflerin sağlandığını belirt.</li>
    </ol></div>
    <div id="quiz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/gp-graphical">🧮 Grafik PGP alıştırması</a>
      <a class="btn ghost" href="#/t/3.2.1/kavram">✅ 3.2.1 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 50–52 (Taylor, s. 358).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('gp-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '3.2.1',
    title: 'Adım adım: Preemptive GP (Grafik Çözüm)',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      evalGoal, evalAllGoals, lexCompare, finiteCorners, plotBounds, regionPoly, discardedHalf,
      beaverCreek, genMain, genTurn, genLexRounds, step2Mcq, halfPlaneMcq, step5Table, step5OptMcq,
      step6Table, step6Mcq, step7Mcq, turnMcqs, turnNumSpecs, genQuiz,
    },
  });
})();
