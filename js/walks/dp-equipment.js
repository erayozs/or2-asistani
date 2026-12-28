/* Adım adım interaktif anlatım — 6.6 DP: Equipment Replacement (ders notu s. 102–104, Winston 18.5).
   OR.registerWalk({ topic: '6.6', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.7: p = 1000, m = [60, 80, 120], s = [800, 600, 500], T = 5, L = 3)
   ve adım 8 için 4 yıllık temiz örnek (notlarda yok); başka seed = OR.rng(seed) ile deterministik yeni sayılar.
   Çözücü ve üreteç yeniden yazılmaz: OR.drills['dp-equipment'].solve, .gen ve .ctx çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-dp-equipment.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, clamp, subs, trap, mcq, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, hatchDef, fitW, onResize,
  } = K;

  const drill = () => OR.drills['dp-equipment'];
  const ctx = (P, k) => drill().ctx(P, k);

  // ------------------------------------------------------------------ saf yardımcılar
  function allowedX(P, t) {
    const lo = t + 1;
    const hi = Math.min(t + P.L, P.T);
    const list = [];
    for (let x = lo; x <= hi; x++) list.push(x);
    const items = [];
    for (let x = 1; x <= P.T; x++) {
      const reason = x <= t ? 'past' : x > t + P.L ? 'overL' : 'ok';
      items.push({ x, k: x - t, ok: reason === 'ok', reason });
    }
    return { t, lo, hi, list, items };
  }

  function optPolicies(sol, T) {
    const out = [];
    (function rec(p) {
      const t = p[p.length - 1];
      if (t === T) { out.push(p.slice()); return; }
      sol.ties[t].forEach((y) => rec(p.concat([y])));
    })([0]);
    return out;
  }

  function allPolicies(P) {
    const out = [];
    (function rec(p, v) {
      const t = p[p.length - 1];
      if (t === P.T) { out.push({ p: p.slice(), v }); return; }
      for (let k = 1; k <= P.L && t + k <= P.T; k++) rec(p.concat([t + k]), v + ctx(P, k));
    })([0], 0);
    return out.sort((a, b) => a.v - b.v || a.p.join(',').localeCompare(b.p.join(',')));
  }

  function evalPolicy(P, stops, optZ) {
    const segs = [];
    let total = 0;
    let valid = Array.isArray(stops) && stops.length >= 1 && stops[0] === 0;
    for (let i = 0; valid && i + 1 < stops.length; i++) {
      const t = stops[i], x = stops[i + 1], k = x - t;
      if (k < 1 || k > P.L || x > P.T) { valid = false; break; }
      const c = ctx(P, k);
      total += c;
      segs.push({ t, x, k, c });
    }
    const last = valid ? stops[stops.length - 1] : 0;
    const complete = valid && last === P.T;
    const optimal = complete && optZ !== undefined && Math.abs(total - optZ) < 1e-9;
    return { valid, complete, optimal, last, segs, total };
  }

  const fmtPath = (p) => p.join('–');
  const fmtTradeIns = (p) => p.slice(1).join('–');

  function wrapEq(P, notes, notInNotes) {
    const sol = drill().solve(P);
    const cs = [1, 2, 3].map((k) => ctx(P, k));
    const optP = optPolicies(sol, P.T);
    const allP = allPolicies(P);
    const yearly = Array.from({ length: P.T + 1 }, (_, i) => i);
    const yearlyCost = P.T * cs[0];
    return {
      T: P.T,
      L: P.L,
      p: P.p,
      m: P.m.slice(),
      s: P.s.slice(),
      cs,
      sol,
      optPolicies: optP,
      allPolicies: allP,
      yearly,
      yearlyCost,
      notes: !!notes,
      notInNotes: !!notInNotes,
    };
  }

  function genMain(rng) {
    for (let tries = 0; tries < 5000; tries++) {
      const Q = drill().gen(rng, 5);
      if (Q.s[2] < 100) continue;
      const c1 = ctx(Q, 1), c2 = ctx(Q, 2), c3 = ctx(Q, 3);
      if (c1 <= 0 || c2 <= 0 || c3 <= 0) continue;
      if (c1 === c2 || c2 === c3 || c1 === c3) continue;
      const sol = drill().solve(Q);
      if (sol.ties[3].length !== 1 || sol.ties[2].length !== 1) continue;
      if (sol.ties[1].length < 2 && sol.ties[0].length < 2) continue;
      const op = optPolicies(sol, 5);
      if (op.length < 2 || op.length > 4) continue;
      if (!(sol.z < 5 * c1)) continue;
      return wrapEq(Q, false, false);
    }
    throw new Error('DP equipment main scenario generation failed');
  }

  function genTurn(rng, notInNotes) {
    for (let tries = 0; tries < 5000; tries++) {
      const Q = drill().gen(rng, 4);
      if (Q.s[2] < 100) continue;
      const c1 = ctx(Q, 1), c2 = ctx(Q, 2), c3 = ctx(Q, 3);
      if (c1 <= 0 || c2 <= 0 || c3 <= 0) continue;
      if (c1 === c2 || c2 === c3 || c1 === c3) continue;
      const sol = drill().solve(Q);
      const op = optPolicies(sol, 4);
      if (op.length < 1 || op.length > 3) continue;
      if (!(sol.z < 4 * c1)) continue;
      return wrapEq(Q, false, !!notInNotes);
    }
    throw new Error('DP equipment turn scenario generation failed');
  }

  // ------------------------------------------------------------------ sayı soruları ve tablolar (saf)
  function cTraps(P, k, ans) {
    const sumM = P.m.slice(0, k).reduce((a, b) => a + b, 0);
    const sk = P.s[k - 1];
    const mk = P.m[k - 1];
    return [
      trap(ans, P.p + sumM + sk, 0.01, 'Salvage değeri satışta eline geçen gelirdir; net maliyete eklenmez, çıkarılır (− s<sub>k</sub>).'),
      k >= 2 ? trap(ans, P.p + mk - sk, 0.01, 'Önceki yılların bakım maliyetlerini eklemeyi unuttun: m₁ + … + m<sub>k</sub> toplamını al.') : null,
      trap(ans, P.p - sk, 0.01, 'Kullanım yıllarındaki bakım maliyetlerini eklemeyi unuttun.'),
      trap(ans, sumM - sk, 0.01, 'Yeni makine satın alma bedelini (p) eklemeyi unuttun.'),
      k >= 2 ? trap(ans, k * P.p + sumM - sk, 0.01, 'Yeni makine satın alma bedeli yalnızca bir kez (alış anında) ödenir; yıl sayısıyla çarpılmaz.') : null,
    ].filter(Boolean);
  }

  function step2Specs(M) {
    return [1, 2, 3].map((k) => {
      const ans = M.cs[k - 1];
      const mParts = M.m.slice(0, k).map((v) => dec(v)).join(' + ');
      const idx = ['①', '②', '③'][k - 1];
      return {
        label: `${idx} ${k} yıl tutma net maliyeti <b>c<sub>0${k}</sub></b> (= c<sub>t,t+${k}</sub>) =`,
        aria: `${k} yıl tutma net maliyeti c0${k}`,
        ans,
        tol: 1e-6,
        show: dec(ans),
        sol: `c₀${subs(k)} = ${dec(M.p)} + ${mParts} − ${dec(M.s[k - 1])} = ${dec(ans)}`,
        ok: `c₀${subs(k)} = ${dec(ans)} (${k} yıl tutmanın net maliyeti).`,
        hint: 'Formül: yeni makine fiyatı + ilk k yılın bakımları toplamı − k yaşındaki salvage değeri.',
        traps: cTraps(M, k, ans),
      };
    });
  }

  function step5G4Spec(M) {
    const ans = M.sol.g[4];
    const traps = [
      trap(ans, 0, 0.01, 'g(5) = 0; fakat t = 4 anında yeni makine alınıp 1 yıl kullanıldığı için c₄₅ maliyeti oluşur.'),
      trap(ans, M.p, 0.01, 'Yalnız satın alma fiyatını yazdın; 1. yıl bakımını ekleyip 1 yaşındaki salvage değerini çıkar.'),
      trap(ans, M.cs[1], 0.01, 't = 4 anından t = 5 anına kadar yalnız 1 yıl vardır; 1 yıllık c maliyetini kullan.'),
      trap(ans, M.cs[2], 0.01, 't = 4 anından t = 5 anına kadar yalnız 1 yıl vardır; 1 yıllık c maliyetini kullan.'),
    ].filter(Boolean);
    return [{
      label: `<b>g(4)</b> = c<sub>45</sub> + g(5) =`,
      aria: 'g(4) değeri',
      ans,
      tol: 1e-6,
      show: dec(ans),
      sol: `g(4) = c₄₅ + g(5) = ${dec(M.cs[0])} + 0 = ${dec(ans)}`,
      ok: `g(4) = ${dec(ans)} (tek mantıklı karar: x = 5).`,
      hint: 't = 4 anında alınan makine t = 5 anında satılır: 1 yıllık net maliyet + g(5).',
      traps,
    }];
  }

  function stageTable(M, t) {
    const cands = M.sol.cand[t];
    return {
      head: ['Değiştirme x', 'Süre (x − t)', 'c<sub>tx</sub>', 'g(x)', 'Toplam = c<sub>tx</sub> + g(x)'],
      rows: cands.map((c) => {
        const k = c.x - t;
        const gx = M.sol.g[c.x];
        const wrongCs = M.cs.filter((v, idx) => idx + 1 !== k);
        const traps = [
          gx > 0 ? trap(c.v, c.c, 0.01, 'Sonraki dönemin optimal maliyeti olan g(x) değerini eklemeyi unuttun.') : null,
          trap(c.v, gx, 0.01, 'Bu makinenin kendi net maliyeti olan c<sub>tx</sub> değerini eklemeyi unuttun.'),
          ...wrongCs.map((wc) => trap(c.v, wc + gx, 0.01, 'Süreye (x − t) uygun c değerini seçtiğinden emin ol.')),
        ].filter(Boolean);
        return [
          `x = ${c.x}`,
          `${k} yıl`,
          dec(c.c),
          dec(gx),
          {
            ans: c.v,
            tol: 1e-6,
            show: dec(c.v),
            aria: `t=${t}, x=${c.x} toplam maliyet`,
            traps,
            hint: 'Bu satırda c<sub>tx</sub> + g(x) toplamını yeniden hesapla.',
          },
        ];
      }),
      hint: 'Her satırda c<sub>tx</sub> ile karşısındaki g(x) değerini topla.',
    };
  }

  function turnCTable(U) {
    return {
      head: ['Tutma süresi k', 'Bakımlar (m₁ + … + m<sub>k</sub>)', 'Salvage s<sub>k</sub>', 'Net maliyet c<sub>0k</sub>'],
      rows: [1, 2, 3].map((k) => {
        const ans = U.cs[k - 1];
        const mTxt = U.m.slice(0, k).map((v) => dec(v)).join(' + ');
        return [
          `${k} yıl`,
          mTxt,
          dec(U.s[k - 1]),
          {
            ans,
            tol: 1e-6,
            show: dec(ans),
            aria: `Sıra sende ${k} yıllık net maliyet`,
            traps: cTraps(U, k, ans),
            hint: 'Fiyat + bu yılların bakımları toplamı − salvage değeri.',
          },
        ];
      }),
      hint: 'Her satırda yeni makine fiyatı + ilgili yılların bakımları toplamı − salvage değeri hesapla.',
    };
  }

  function turnGTable(U) {
    const ts = [];
    for (let t = U.T - 1; t >= 0; t--) ts.push(t);
    return {
      head: ['Alım zamanı t', 'İzinli x kümesi', 'g(t) = min { c<sub>tx</sub> + g(x) }'],
      rows: ts.map((t) => {
        const cands = U.sol.cand[t];
        const ans = U.sol.g[t];
        const traps = [];
        cands.forEach((c) => {
          if (c.v !== ans) {
            traps.push(trap(ans, c.v, 0.01, `x = ${c.x} kararı en ucuz sonucu vermiyor; tüm izinli x değerlerinin toplamlarını karşılaştır.`));
          }
          if (U.sol.g[c.x] > 0) {
            traps.push(trap(ans, c.c, 0.01, 'Yalnız c<sub>tx</sub> değerini yazdın; kalan sürenin maliyeti g(x) de eklenmeli.'));
          }
        });
        return [
          `t = ${t}`,
          `{${cands.map((c) => c.x).join(', ')}}`,
          {
            ans,
            tol: 1e-6,
            show: dec(ans),
            aria: `Sıra sende g(${t})`,
            traps: traps.filter(Boolean),
            hint: `t = ${t} için her izinli x değerinde c<sub>tx</sub> + g(x) hesaplayıp en küçüğünü yaz.`,
          },
        ];
      }),
      hint: 'g(4) = 0 ile başla; t = 3, 2, 1, 0 sırasıyla her izinli x için c<sub>tx</sub> + g(x) minimumunu al.',
    };
  }

  // ------------------------------------------------------------------ MCQ üreteçleri (saf)
  function step3Mcqs(M, rs) {
    const q1 = mcq(rs,
      `Neden <b>c<sub>14</sub></b> ile <b>c<sub>25</sub></b> birbirine eşittir (= ${dec(M.cs[2])})?`,
      [
        'Satın alma fiyatı, yıllık bakım ve salvage değerleri zamanla değişmediği için net maliyet yalnız tutma süresine (x − t = 3 yıl) bağlıdır',
        'İki yay da aynı başlangıç yılına ait olduğu için maliyetleri eşit olmak zorundadır',
        'Planlama ufku 5 yıl olduğu için tüm 3 yıllık yaylar 0 maliyetli sayılır',
        'c<sub>tx</sub> yalnızca satış zamanı x değerine bağlıdır, alış zamanı t önemsizdir',
      ],
      0,
      `Maliyetler zamanla sabit (stationary) olduğundan 1→4 ile 2→5 yaylarının ikisi de makineyi 3 yıl tutar: c<sub>14</sub> = c<sub>25</sub> = c<sub>03</sub> = <b>${dec(M.cs[2])}</b>.`,
      {
        1: 'Birinin başlangıcı t = 1, diğerinin t = 2; ortak olan şey başlangıç zamanı değil, tutma süresi (x − t = 3).',
        2: 'Makineyi 3 yıl tutmanın pozitif bir net maliyeti vardır; 0 değildir.',
        3: 'Net maliyet hem alış hem satış arasındaki süre farkına (x − t) bağlıdır; yalnız x yeterli değildir.',
      });

    const q2 = mcq(rs,
      'Fiyatlar veya bakım maliyetleri yıldan yıla değişseydi (maliyetler zamanla sabit olmasaydı) DP modeli nasıl etkilenirdi?',
      [
        'Aynı g(t) = min { c<sub>tx</sub> + g(x) } recursion\'ı geçerli kalır; yalnızca her (t, x) çifti için c<sub>tx</sub> ayrı hesaplanır',
        'Dynamic Programming artık kullanılamaz; tüm yolları tek tek denemek zorunlu olur',
        'Taban koşulu g(5) = 0 geçersiz kalır ve g(0) = 0 alınır',
        'Makinenin en fazla 3 yıl kullanılma sınırı (x ≤ t + 3) ortadan kalkar',
      ],
      0,
      'Ders notlarındaki Review bölümünde vurgulandığı gibi, sabit maliyet varsayımı yalnızca c<sub>tx</sub> hesabını kısaltır; DP recursion\'ının kendisi değişmez.',
      {
        1: 'DP en kısa yol yapısı maliyetler zamana bağlı olsa da aynen çalışır.',
        2: 'Problem t = 5 anında bittiği için g(5) = 0 taban koşulu yine geçerlidir.',
        3: 'Maksimum kullanım ömrü fiziksel bir kısıttır; fiyatların değişmesiyle kalkmaz.',
      });

    return [q1, q2];
  }

  function step4Mcq(M, rs) {
    return mcq(rs,
      `Planlama ufku T = ${M.T} ve maksimum kullanım süresi ${M.L} yıl iken, <b>t = 3</b> anında yeni makine alındığında izin verilen değiştirme zamanları (x) kümesi hangisidir?`,
      ['{4, 5}', '{4, 5, 6}', '{3, 4, 5}', '{1, 2, 3}'],
      0,
      't + 1 ≤ x ≤ t + 3 kısıtı 4 ≤ x ≤ 6 verir; planlama ufku x ≤ 5 ile kesiştirilince yalnız <b>{4, 5}</b> kalır.',
      {
        1: 'Planlama ufku sınırını (x ≤ 5) unuttun; problem t = 5 anında biter.',
        2: 'x = 3 seçilirse makine 0 yıl kullanılmış olur; en az 1 yıl kullanım gerekir (x ≥ t + 1).',
        3: 'Bunlar izinli değiştirme zamanı x değil, makinenin tutulabileceği yıl sayılarıdır (x − t).',
      },
      { optw: 150 });
  }

  function optChoiceMcq(M, t, rs) {
    const cands = M.sol.cand[t];
    const bestX = M.sol.ties[t][0];
    const bestC = cands.find((c) => c.x === bestX);
    const others = cands.filter((c) => c.x !== bestX);
    const picked = [bestC].concat(others);
    const opts = picked.map((c) => `x = ${c.x} (${c.x - t} yıl tut)`);
    const why = {};
    picked.forEach((c, idx) => {
      if (idx === 0) return;
      why[idx] = `x = ${c.x} seçildiğinde toplam maliyet minimumdan +${dec(c.v - bestC.v)} daha yüksek çıkıyor; tablodaki en küçük toplama bak.`;
    });
    return mcq(rs,
      `Tablodaki c<sub>${t}x</sub> + g(x) toplamlarına göre <b>t = ${t}</b> anında alınan makineyi hangi zamanda değiştirmelisin?`,
      opts,
      0,
      `En küçük toplam <b>g(${t}) = ${dec(bestC.v)}</b> değerini veren <b>x = ${bestX}</b> kararıdır.`,
      why,
      { optw: 170 });
  }

  function step6TieMcq(M, rs) {
    const tieT = M.sol.ties[1].length >= 2 ? 1 : 0;
    const xs = M.sol.ties[tieT];
    const gVal = M.sol.g[tieT];
    return mcq(rs,
      `<b>g(${tieT})</b> hesabında <b>x = ${xs.join(' ve x = ')}</b> aynı minimum maliyeti (${dec(gVal)}) verdi. Bu eşitlik (tie) ne anlama gelir?`,
      [
        'Bu kararların hepsi aynı minimum toplam maliyeti verir; hepsi optimaldir ve alternatif optimal politikalar doğurur',
        'Hesapta çakışma vardır; mutlaka yalnız en küçük x değeri optimal kabul edilir',
        'Eşit çıkan seçeneklerin maliyetleri toplanarak g(t) bulunur',
        'Bu durumda makine değiştirilmez ve planlama ufku uzatılır',
      ],
      0,
      'Eşitlik, birden fazla kararın aynı minimum maliyete ulaştığını gösterir. Sınavda herhangi biri keyfi seçilebilir; tüm optimal politikaları bulmak için eşit dalların tamamı izlenir.',
      {
        1: 'Küçük x zorunlu değildir; eşit minimumu veren her x aynı toplam maliyeti üretir ve optimaldir.',
        2: 'Recursion minimum alır (min), eşit seçenekleri toplamaz.',
        3: 'Planlama ufku sabittir; eşitlik birden fazla en kısa yol olduğunu gösterir.',
      });
  }

  function turnPolicyChoices(U, rs) {
    const optSet = new Set(U.optPolicies.map(fmtPath));
    const optItems = U.allPolicies.filter((q) => optSet.has(fmtPath(q.p)));
    const badItems = U.allPolicies.filter((q) => !optSet.has(fmtPath(q.p))).slice(0, Math.max(2, 4 - optItems.length));
    const list = optItems.concat(badItems).map((q) => ({
      p: q.p.slice(),
      v: q.v,
      label: fmtPath(q.p),
      tradeIns: fmtTradeIns(q.p),
      correct: optSet.has(fmtPath(q.p)),
    }));
    return rs.shuffle(list);
  }

  // ------------------------------------------------------------------ Adım 9: Tuzak testi (5 MCQ)
  function genQuiz(r, rs, def) {
    // 1) c_tx hesabı: salvage çıkarma + birikimli bakım
    const p1 = def ? 1000 : r.int(7, 14) * 100;
    const m1 = def ? 60 : r.int(3, 9) * 10;
    const m2 = def ? 80 : m1 + r.int(2, 7) * 10;
    const s2 = def ? 600 : p1 - r.int(4, 8) * 50;
    const ans1 = p1 + m1 + m2 - s2;
    const badAddS = p1 + m1 + m2 + s2;
    const badOneM = p1 + m2 - s2;
    const badNoM = p1 - s2;
    const q1 = mcq(rs,
      `Yeni makine fiyatı <b>${dec(p1)}</b>, yıllık bakımlar <b>m<sub>1</sub> = ${dec(m1)}</b>, <b>m<sub>2</sub> = ${dec(m2)}</b> ve 2 yaşındaki salvage değeri <b>s<sub>2</sub> = ${dec(s2)}</b>. Makineyi 2 yıl tutmanın net maliyeti <b>c<sub>t,t+2</sub></b> kaçtır?`,
      [dec(ans1), dec(badAddS), dec(badOneM), dec(badNoM)],
      0,
      `c<sub>t,t+2</sub> = p + m<sub>1</sub> + m<sub>2</sub> − s<sub>2</sub> = ${dec(p1)} + ${dec(m1)} + ${dec(m2)} − ${dec(s2)} = <b>${dec(ans1)}</b>.`,
      {
        1: 'Salvage değeri eline geçen gelirdir; net maliyete eklenmez, çıkarılır (− s₂).',
        2: 'İlk yılın bakım maliyetini (m₁) eklemeyi unuttun; 2 yıl kullanımda m₁ + m₂ ödenir.',
        3: 'Bakım maliyetlerini (m₁ + m₂) eklemeyi unuttun.',
      },
      { optw: 130 });

    // 2) İzinli x sınırları
    const T2 = def ? 5 : r.pick([5, 6]);
    const t2 = T2 - 2;
    const q2 = mcq(rs,
      `Planlama ufku <b>T = ${T2}</b> yıl ve makine en fazla <b>3 yıl</b> kullanılabiliyor. <b>t = ${t2}</b> anında yeni makine alındığında izinli değiştirme zamanları (x) kümesi hangisidir?`,
      [
        `{${t2 + 1}, ${T2}}`,
        `{${t2 + 1}, ${T2}, ${T2 + 1}}`,
        `{${t2}, ${t2 + 1}, ${T2}}`,
        '{1, 2, 3}',
      ],
      0,
      `t + 1 ≤ x ≤ t + 3 ve x ≤ ${T2} koşulları birlikte <b>{${t2 + 1}, ${T2}}</b> kümesini verir.`,
      {
        1: `Planlama ufku sınırı (x ≤ ${T2}) unutuldu; problem t = ${T2} anında biter.`,
        2: `x = ${t2} seçilirse makine 0 yıl kullanılmış olur; x ≥ t + 1 koşulu bozulur.`,
        3: 'Bunlar değiştirme zamanı x değil, izinli kullanım süreleridir (x − t).',
      },
      { optw: 150 });

    // 3) Recursion g(t) = min { c_tx + g(x) }
    const c3a = def ? 260 : r.int(18, 30) * 10;
    const c3b = def ? 540 : 2 * c3a + r.int(2, 6) * 10;
    const ans3 = 2 * c3a;
    const q3 = mcq(rs,
      `T = 5 yıllık problemde 1 yıl tutma <b>c<sub>1</sub> = ${dec(c3a)}</b>, 2 yıl tutma <b>c<sub>2</sub> = ${dec(c3b)}</b>, <b>g(5) = 0</b> ve <b>g(4) = ${dec(c3a)}</b> veriliyor. <b>g(3)</b> kaçtır?`,
      [dec(ans3), dec(c3b), dec(c3a), dec(c3b + c3a)],
      0,
      `g(3) = min{ c<sub>34</sub> + g(4), c<sub>35</sub> + g(5) } = min{ ${dec(c3a)} + ${dec(c3a)} = <b>${dec(ans3)}</b>, ${dec(c3b)} + 0 = ${dec(c3b)} } = <b>${dec(ans3)}</b> (x = 4).`,
      {
        1: `x = 5 seçeneği (${dec(c3b)}) minimum değildir; x = 4 için c₃₄ + g(4) toplamı daha ucuzdur.`,
        2: 'Yalnız c₃₄ değerini aldın; t = 4 sonrasının maliyeti g(4) değerini eklemeyi unuttun.',
        3: 'x = 5 seçildiğinde g(5) = 0 eklenir, g(4) değil.',
      },
      { optw: 130 });

    // 4) Eşit optimum (tie)
    const q4 = mcq(rs,
      'Geriye çözümde <b>g(0)</b> için hem x = 1 hem x = 3 aynı minimum maliyeti veriyorsa aşağıdakilerden hangisi doğrudur?',
      [
        'Her iki karar da optimaldir; x = 1 ve x = 3 dallarından ayrı ayrı optimal değiştirme politikaları elde edilir',
        'Sadece daha erken değiştirme yapan x = 1 optimaldir, x = 3 elenir',
        'İki yol aynı maliyeti verdiği için gerçek minimum maliyet bunların yarısıdır',
        'En az bir yıllık veri eksiktir; problem çözülemez',
      ],
      0,
      'Eşitlik (tie), alternatif optimal politikalar olduğunu gösterir. Maliyetler sabitken aynı tutma sürelerinin farklı sırası aynı toplam maliyeti verir.',
      {
        1: 'İki karar da tam aynı minimum toplam maliyete ulaştığı için ikisi de optimaldir.',
        2: 'Minimum değer eşit seçeneklerin ortak değeridir; ikiye bölünmez.',
        3: 'Eşitlik bir veri eksikliği değil, DP ağında birden fazla en kısa yol bulunmasıdır.',
      });

    // 5) Planlama ufku duyarlılığı (Review, ders notu s. 104)
    const q5 = mcq(rs,
      'Ders notlarındaki değerlendirmeye (Review, s. 104) göre çok <b>kısa</b> bir planlama ufku kullanmanın temel sakıncası nedir?',
      [
        'Optimal değiştirme politikası ufuk uzunluğuna aşırı duyarlı olabilir; daha anlamlı sonuç için daha uzun bir planlama ufku kullanılmalıdır',
        'Kısa ufukta g(T) = 0 koşulu bozulur ve geriye çözüm yapılamaz',
        'Kısa ufukta salvage değeri negatif kabul edilmek zorundadır',
        'Kısa ufukta en kısa yol formülasyonu geçersiz hâle gelir',
      ],
      0,
      'Notlar (Review): Kısa planlama ufkunda optimal politika ufuk uzunluğuna çok duyarlı olabilir; daha anlamlı sonuçlar için daha uzun planlama ufku önerilir.',
      {
        1: 'Ufuk ne olursa olsun problem T anında bittiğinden g(T) = 0 geçerlidir.',
        2: 'Salvage değerleri makinenin yaşına bağlı verilerdir; ufuk kısalınca negatif olmaz.',
        3: 'Equipment replacement her ufukta 0 → T en kısa yol problemidir.',
      });

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ scenario(seed)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? wrapEq(drill().EQ_NOTES, true, false) : genMain(r);
    const turn = def ? genTurn(OR.rng(2026), true) : genTurn(r, false);
    return {
      seed,
      def,
      main,
      turn,
      s3Mcq: step3Mcqs(main, rs),
      s4Mcq: step4Mcq(main, rs),
      s5G3Mcq: optChoiceMcq(main, 3, rs),
      s5G2Mcq: optChoiceMcq(main, 2, rs),
      s6TieMcq: step6TieMcq(main, rs),
      turnChoices: turnPolicyChoices(turn, rs),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Zaman çizgisi', sc: true, nt: true },
    { t: 'Net maliyet', sc: true, nt: true },
    { t: 'Neden x − t?', sc: true, nt: true },
    { t: 'Özyineleme g(t)', sc: true, nt: true },
    { t: 'g(4), g(3), g(2)', sc: true, nt: true },
    { t: 'g(1), g(0) ve eşitlik', sc: true, nt: true },
    { t: 'Optimal politikalar', sc: true, nt: true },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .eq-ref { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .eq-ref span { font: 600 12.5px var(--mono); padding: 3px 9px; border-radius: 999px; background: var(--acc-soft); color: var(--ink); border: 1px solid var(--line); }
    .eq-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; font-size: 19px; white-space: normal; line-height: 1.6; }
    .eq-partbox { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin-top: 8px; font-size: 14px; }
    .eq-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .eq-chip { font: 600 13px var(--mono); padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }
    .eq-chip:hover { border-color: var(--acc); }
    .eq-chip.on { background: var(--acc-soft); border-color: var(--acc); color: var(--acc); }
    .eq-chip.right { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .eq-chip.wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .eq-warn { border-left: 4px solid var(--warn); background: var(--warn-soft); padding: 8px 12px; border-radius: 0 8px 8px 0; margin: 10px 0; font-size: 13.5px; }
    .eq-pils { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .eq-pil { font: 600 13px var(--mono); padding: 4px 10px; border-radius: 8px; border: 1px solid var(--good); background: var(--good-soft); color: var(--good); cursor: pointer; }
    .eq-pil.active { outline: 2px solid var(--acc); outline-offset: 1px; }
    .eq-node-click { cursor: pointer; }
  `;

  function paramBanner(P) {
    return `<div class="w-quote">Yeni makine <b>p = ${dec(P.p)}</b> · Bakım: ${P.m.map((v, k) => `<b>m<sub>${k + 1}</sub> = ${dec(v)}</b>`).join(', ')} · Salvage: ${P.s.map((v, k) => `<b>s<sub>${k + 1}</sub> = ${dec(v)}</b>`).join(', ')} · Süre: <b>1–${P.L} yıl</b>, ufuk: <b>${P.T} yıl</b>.</div>`;
  }

  /* Ortak zaman çizgisi SVG: düğümler 0..T, üstte k=1,2,3 katmanlı yaylar, altta Yıl ve opsiyonel g(t).
     Yatay ve dikey bantlar ayrıldığı için 375px telefonda bile etiket çakışması oluşmaz. */
  function drawTimeline(svgEl, P, opts) {
    opts = opts || {};
    const hasG = !!opts.knownG;
    const H = hasG ? 210 : 186;
    const W = fitW(svgEl, H, 680, 340);
    const narrow = W < 450;
    const pad = narrow ? 26 : 46;
    const span = (W - 2 * pad) / P.T;
    const X = (t) => pad + t * span;
    const Y = 146;
    const r = narrow ? 13 : 15;
    const y0 = Y - r;
    const arcH = { 1: 34, 2: 72, 3: 110 };
    const lblY = { 1: 99, 2: 70, 3: 41 };

    let g = '';
    if (opts.caption) {
      const capTxt = typeof opts.caption === 'function' ? opts.caption(narrow) : opts.caption;
      g += `<text x="${narrow ? 8 : pad}" y="15" style="fill:var(--muted);font-size:11.5px;font-weight:600">${capTxt}</text>`;
    }

    // Taban çizgisi
    g += `<line x1="${X(0).toFixed(1)}" y1="${Y}" x2="${X(P.T).toFixed(1)}" y2="${Y}" stroke="var(--line)" stroke-width="2.4"/>`;

    // Yaylar (önce soluklar, sonra vurgular)
    const arcs = (opts.arcs || []).slice().sort((a, b) => (a.z || 0) - (b.z || 0));
    arcs.forEach((a) => {
      const k = a.x - a.t;
      const x1 = X(a.t), x2 = X(a.x);
      const h = arcH[k] || 72;
      const col = a.kind === 'hi' ? 'var(--acc)'
        : a.kind === 'opt' ? 'var(--good)'
          : a.kind === 'warn' ? 'var(--c-acc)'
            : a.kind === 'k1' ? 'var(--c-conf)'
              : a.kind === 'k2' ? 'var(--c-var)'
                : a.kind === 'k3' ? 'var(--c-acc)'
                  : 'var(--line)';
      const sw = a.kind === 'dim' ? 1.5 : a.kind === 'hi' ? 3.4 : 2.5;
      const dash = a.dash ? ' stroke-dasharray="5 4"' : '';
      g += `<path d="M ${x1.toFixed(1)} ${y0} C ${x1.toFixed(1)} ${(y0 - h).toFixed(1)}, ${x2.toFixed(1)} ${(y0 - h).toFixed(1)}, ${x2.toFixed(1)} ${y0}" fill="none" stroke="${col}" stroke-width="${sw}"${dash}/>`;
    });

    // Yay etiketleri (tüm yaylar çizildikten sonra üstte)
    arcs.forEach((a) => {
      if (!a.label) return;
      const k = a.x - a.t;
      const xm = (X(a.t) + X(a.x)) / 2;
      const col = a.kind === 'hi' ? 'var(--acc)'
        : a.kind === 'opt' ? 'var(--good)'
          : a.kind === 'k1' ? 'var(--c-conf)'
            : a.kind === 'k2' ? 'var(--c-var)'
              : a.kind === 'k3' ? 'var(--c-acc)'
                : 'var(--ink)';
      const txt = typeof a.label === 'string' ? a.label : (narrow ? dec(ctx(P, k)) : `c=${dec(ctx(P, k))}`);
      g += `<text x="${xm.toFixed(1)}" y="${lblY[k] || 70}" text-anchor="middle" class="w-halo" style="fill:${col};font-family:var(--mono);font-weight:700;font-size:11.5px">${txt}</text>`;
    });

    // Yıl etiketleri (Band 1)
    for (let t = 0; t < P.T; t++) {
      const xm = (X(t) + X(t + 1)) / 2;
      g += `<text x="${xm.toFixed(1)}" y="176" text-anchor="middle" style="fill:var(--muted);font-size:11px">${narrow ? `Y${t + 1}` : `Yıl ${t + 1}`}</text>`;
    }

    // Düğümler 0..T ve g(t) (Band 2)
    const known = opts.knownG || {};
    const clickable = opts.clickableNodes || null;
    for (let t = 0; t <= P.T; t++) {
      const cx = X(t);
      const isCur = opts.curNode === t;
      const isOnPath = opts.pathSet && opts.pathSet.has(t);
      const isKnown = known[t] != null;
      const isClick = clickable && clickable.has(t);
      const fill = isCur ? 'var(--acc-soft)' : (isOnPath || isKnown) ? 'var(--good-soft)' : 'var(--card)';
      const stroke = isCur ? 'var(--acc)' : (isOnPath || isKnown) ? 'var(--good)' : 'var(--muted)';
      const sw = isCur ? 3 : 2.1;
      g += `<g${isClick ? ` class="eq-node-click" data-node="${t}"` : ''}>`;
      if (isClick) g += `<circle cx="${cx.toFixed(1)}" cy="${Y}" r="${r + 7}" fill="transparent"/>`;
      g += `<circle cx="${cx.toFixed(1)}" cy="${Y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      g += `<text x="${cx.toFixed(1)}" y="${Y + 4}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:12px">${t}</text>`;
      g += '</g>';
      if (hasG && isKnown) {
        const gTxt = narrow ? dec(known[t]) : `g=${dec(known[t])}`;
        g += `<text x="${cx.toFixed(1)}" y="198" text-anchor="middle" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">${gTxt}</text>`;
      }
    }
    svgEl.innerHTML = g;
  }

  /* ---------------- 1 · Zaman çizgisi (sezgi, oyun) */
  function s1(el, sc) {
    const M = sc.main;
    let stops = M.yearly.slice();

    el.innerHTML = `${kick('Sezgi · Yenileme planı')}<h2>5 yıllık yenileme planını kur, maliyeti ${dec(M.sol.z)} düzeyine indir</h2>
    <p>t = 0 anında yeni makine almak zorundayız. Her makineyi <b>1, 2 veya 3 yıl</b> kullanıp yenisiyle değiştirebilirsin (trade-in). Zaman çizgisinde düğümlere ya da alttaki düğmelere tıklayarak kendi yaylarını kur; hedef minimum net maliyet <b>${dec(M.sol.z)}</b>.</p>
    ${paramBanner(M)}
    <div class="eq-ref">
      <span>1 yıl tutma: c = ${dec(M.cs[0])}</span>
      <span>2 yıl tutma: c = ${dec(M.cs[1])}</span>
      <span>3 yıl tutma: c = ${dec(M.cs[2])}</span>
    </div>
    <p class="w-note">Bu üç tutma maliyetinin nasıl hesaplandığını bir sonraki adımda kendin çıkaracaksın.</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c1" viewBox="0 0 680 186" role="img" aria-label="5 yıllık zaman çizgisinde makine değiştirme yayları"></svg></div>
      <div class="w-row" id="act1" style="margin-top:8px"></div>
      <div class="w-row" style="margin-top:8px">
        <button class="btn ghost sm" id="b1rst" type="button">↻ Sıfırdan kur</button>
        <button class="btn ghost sm" id="b1undo" type="button">← Son yayı geri al</button>
        <button class="btn ghost sm" id="b1yr" type="button">Her yıl değiştir</button>
        <button class="btn ghost sm" id="b1opt" type="button">Optimal bir planı göster</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-fb" id="fb1"></div>
    </div>
    <div class="w-callout"><b>Denge:</b> Her yıl değiştirmek (<b>${fmtPath(M.yearly)}</b>) toplam <b>${dec(M.yearlyCost)}</b> tutar. Daha uzun tutmak bazen alım maliyetini yayar ama yaşlanan makinenin bakımı artar, satış (salvage) değeri düşer. En ucuz zinciri sistematik bulmak için <b>Dynamic Programming</b> kullanacağız.</div>`;

    const svgEl = $(el, '#c1');

    function draw() {
      const ev = evalPolicy(M, stops, M.sol.z);
      const cur = ev.last;
      const clickable = new Set();
      for (let t = 0; t < stops.length - 1; t++) clickable.add(stops[t]);
      for (let k = 1; k <= M.L && cur + k <= M.T; k++) clickable.add(cur + k);

      const arcs = ev.segs.map((sg) => ({
        t: sg.t,
        x: sg.x,
        kind: ev.optimal ? 'opt' : 'hi',
        label: true,
        z: 2,
      }));
      // Sırada seçilebilecek aday yayları kesikli göster
      if (!ev.complete) {
        for (let k = 1; k <= M.L && cur + k <= M.T; k++) {
          arcs.push({ t: cur, x: cur + k, kind: 'dim', dash: true, label: false, z: 1 });
        }
      }

      drawTimeline(svgEl, M, {
        arcs,
        curNode: ev.complete ? null : cur,
        pathSet: new Set(stops),
        clickableNodes: clickable,
        caption: (narrow) => (ev.complete
          ? `Plan: ${fmtPath(stops)}`
          : (narrow ? `t = ${cur} · sonraki değişimi seç` : `Şu an t = ${cur} · sonraki değişim zamanını seç`)),
      });

      const act = $(el, '#act1');
      if (!ev.complete) {
        const opts = allowedX(M, cur).list;
        act.innerHTML = `<span class="w-note">t = ${cur} anından devam et:</span>`
          + opts.map((nx) => `<button class="btn primary sm" type="button" data-nx="${nx}">+${nx - cur} yıl (→ t = ${nx}, c = ${dec(M.cs[nx - cur - 1])})</button>`).join('');
        act.querySelectorAll('[data-nx]').forEach((b) => (b.onclick = () => {
          stops.push(+b.dataset.nx);
          draw();
        }));
      } else {
        act.innerHTML = '<span class="w-note">Plan t = 5 anına ulaştı. Farklı bir zincir denemek için <b>Sıfırdan kur</b> veya <b>Son yayı geri al</b> kullan.</span>';
      }

      $(el, '#b1undo').disabled = stops.length <= 1;

      $(el, '#k1').innerHTML = `
        <div><div class="k">Seçilen zincir</div><div class="v">${fmtPath(stops)}</div></div>
        <div><div class="k">Makine sayısı</div><div class="v">${ev.segs.length}</div></div>
        <div><div class="k">Toplam net maliyet</div><div class="v ${!ev.complete ? '' : ev.optimal ? 'hi' : 'ac'}">${dec(ev.total)}</div></div>
        <div><div class="k">Minimum hedef g(0)</div><div class="v">${dec(M.sol.z)}</div></div>`;

      const fb = $(el, '#fb1');
      if (!ev.complete) {
        fb.className = 'w-fb';
        fb.innerHTML = `t = ${cur} anındasın; t = ${M.T} anına kadar ${M.T - cur} yıl daha planlamalısın.`;
      } else if (ev.optimal) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>Optimal maliyete ulaştın: ${dec(M.sol.z)}</b> (değiştirme zamanları: ${fmtTradeIns(stops)}).`
          + (M.optPolicies.length > 1 ? ` Bu problemde aynı maliyeti veren toplam <b>${M.optPolicies.length}</b> farklı optimal politika var.` : '');
      } else {
        fb.className = 'w-fb';
        fb.innerHTML = `Geçerli bir 5 yıllık plan kurdun, toplam maliyet <b>${dec(ev.total)}</b> (minimumdan +${dec(ev.total - M.sol.z)} fazla). Farklı tutma sürelerini birleştirerek <b>${dec(M.sol.z)}</b> düzeyine inmeyi dene.`;
      }
    }

    svgEl.addEventListener('click', (e) => {
      const gNode = e.target.closest && e.target.closest('[data-node]');
      if (!gNode) return;
      const target = +gNode.dataset.node;
      const idx = stops.indexOf(target);
      if (idx >= 0 && idx < stops.length - 1) {
        stops = stops.slice(0, idx + 1);
        draw();
        return;
      }
      const cur = stops[stops.length - 1];
      if (target > cur && target <= Math.min(cur + M.L, M.T)) {
        stops.push(target);
        draw();
      }
    });

    $(el, '#b1rst').onclick = () => { stops = [0]; draw(); };
    $(el, '#b1undo').onclick = () => { if (stops.length > 1) { stops.pop(); draw(); } };
    $(el, '#b1yr').onclick = () => { stops = M.yearly.slice(); draw(); };
    $(el, '#b1opt').onclick = () => { stops = M.optPolicies[0].slice(); draw(); };

    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Net maliyet c_tx */
  function s2(el, sc) {
    const M = sc.main;
    let activePart = 2;
    const solved = [false, false, false];

    const parts = [
      `<b>Satın alma maliyeti (p = ${dec(M.p)}):</b> t anında alınan yeni makine için bir kez ödenir. Makineyi 2 veya 3 yıl tutsan bile satın alma bedeli yıl sayısıyla çarpılmaz.`,
      `<b>Birikimli bakım (m<sub>1</sub> + … + m<sub>x−t</sub>):</b> Makineyi k yıl kullanırsan ilk yıldan k. yıla kadar <b>tüm yılların</b> bakımını ödersin (yalnız son yılın bakımını değil).`,
      `<b>Salvage değeri (− s<sub>x−t</sub>):</b> Makineyi x anında trade-in ettiğinde eline geçen satış geliridir. Maliyeti düşürdüğü için <b>çıkarılır</b>, eklenmez.`,
    ];

    el.innerHTML = `${kick('Net maliyet · Tutma süresi')}<h2>Bir makineyi k yıl tutmanın net maliyeti</h2>
    <p>t anında alınıp x anında satılan makinenin net maliyeti <b>c<sub>tx</sub></b> üç parçadan oluşur. Her parçaya tıklayıp kuralını gör:</p>
    ${paramBanner(M)}
    <div class="w-box">
      <div class="w-formula eq-formula" id="f2wrap">
        <span>c<sub>tx</sub> =</span>
        <span class="w-part w-conf" data-p="0" role="button" tabindex="0">p</span>
        <span>+</span>
        <span class="w-part w-var" data-p="1" role="button" tabindex="0">(m<sub>1</sub> + … + m<sub>x−t</sub>)</span>
        <span>−</span>
        <span class="w-part w-acc on" data-p="2" role="button" tabindex="0">s<sub>x−t</sub></span>
      </div>
      <div class="eq-partbox" id="pb2">${parts[activePart]}</div>
      <div class="w-svgwrap" style="margin-top:10px"><svg class="w-chart" id="c2raw" viewBox="0 0 680 176" role="img" aria-label="Makine yaşına göre artan bakım maliyeti ve düşen salvage değeri grafiği"></svg></div>
    </div>
    <div id="wq1"></div>
    <div id="wq2"></div>
    <div id="wq3"></div>
    <div id="sum2" hidden></div>`;

    const svgRaw = $(el, '#c2raw');

    function drawRaw() {
      const H = 176;
      const W = fitW(svgRaw, H, 680, 340);
      const narrow = W < 450;
      const L = 42, Rt = 16, T = 26, B = 36;
      const maxY = Math.max(...M.s, ...M.m) * 1.15;
      const colW = (W - L - Rt) / 3;
      const Y = (v) => H - B - (v / maxY) * (H - T - B);
      const gap = narrow ? 6 : 12;
      const bw = narrow ? 28 : 54;

      let g = '';
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<text x="${L}" y="15" style="fill:var(--c-var);font-weight:700;font-size:11.5px">■ Yıllık bakım mᵢ</text>`;
      g += `<text x="${L + (narrow ? 128 : 150)}" y="15" style="fill:var(--c-acc);font-weight:700;font-size:11.5px">■ Salvage sᵢ</text>`;

      [0, 1, 2].forEach((i) => {
        const cx = L + colW * (i + 0.5);
        const xM = cx - bw - gap / 2;
        const xS = cx + gap / 2;
        const yM = Y(M.m[i]), yS = Y(M.s[i]);
        g += `<rect x="${xM.toFixed(1)}" y="${yM.toFixed(1)}" width="${bw}" height="${(H - B - yM).toFixed(1)}" rx="4" fill="var(--c-var)" opacity="0.85"/>`;
        g += `<text x="${(xM + bw / 2).toFixed(1)}" y="${Math.max(T + 10, yM - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:11.5px">${dec(M.m[i])}</text>`;

        g += `<rect x="${xS.toFixed(1)}" y="${yS.toFixed(1)}" width="${bw}" height="${(H - B - yS).toFixed(1)}" rx="4" fill="var(--c-acc)" opacity="0.85"/>`;
        g += `<text x="${(xS + bw / 2).toFixed(1)}" y="${Math.max(T + 10, yS - 5).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-acc);font-family:var(--mono);font-weight:700;font-size:11.5px">${dec(M.s[i])}</text>`;

        g += `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:12px">Yaş ${i + 1}</text>`;
      });
      svgRaw.innerHTML = g;
    }

    $(el, '#f2wrap').querySelectorAll('.w-part').forEach((sp) => {
      const act = () => {
        activePart = +sp.dataset.p;
        $(el, '#f2wrap').querySelectorAll('.w-part').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#pb2').innerHTML = parts[activePart];
      };
      sp.onclick = act;
      sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });

    const specs = step2Specs(M);
    specs.forEach((sp, i) => {
      mountQ($(el, '#wq' + (i + 1)), sp, () => {
        solved[i] = true;
        if (solved.every(Boolean)) {
          const avg = M.cs.map((v, k) => dec(v / (k + 1), 2));
          const sumEl = $(el, '#sum2');
          sumEl.hidden = false;
          sumEl.innerHTML = `<div class="w-callout"><b>Üç tutma maliyeti hazır:</b>
            1 yıl = <b>${dec(M.cs[0])}</b> (yıllık ort. ${avg[0]}),
            2 yıl = <b>${dec(M.cs[1])}</b> (yıllık ort. ${avg[1]}),
            3 yıl = <b>${dec(M.cs[2])}</b> (yıllık ort. ${avg[2]}).</div>`;
        }
      });
    });

    onResize(el, drawRaw);
    drawRaw();
  }

  /* ---------------- 3 · Neden c yalnız x − t'ye bağlı? */
  function s3(el, sc) {
    const M = sc.main;
    let mode = 1; // 1, 2, 3 veya 0 (tümü)

    el.innerHTML = `${kick('Zaman değişmezliği · Kısa yol ağı')}<h2>Neden c<sub>tx</sub> yalnızca x − t süresine bağlı?</h2>
    <p>Yeni makine fiyatı, yıllık bakım maliyetleri ve salvage değerleri zaman içinde değişmediği (<i>stationary</i>) için makineyi hangi yılda aldığın değil, <b>kaç yıl tuttuğun (x − t)</b> önemlidir. Bu sayede 5 yıllık problem 0…5 düğümlü bir <b>en kısa yol ağına</b> dönüşür.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <div class="w-seg" id="seg3" role="group" aria-label="Yay süresi seçimi">
          <button type="button" data-k="1" class="on">1 yıl (x − t = 1)</button>
          <button type="button" data-k="2">2 yıl (x − t = 2)</button>
          <button type="button" data-k="3">3 yıl (x − t = 3)</button>
          <button type="button" data-k="0">Tüm yaylar</button>
        </div>
      </div>
      <div class="w-svgwrap" style="margin-top:8px"><svg class="w-chart" id="c3" viewBox="0 0 680 186" role="img" aria-label="Aynı tutma süresindeki yayların eşit maliyetli olduğunu gösteren zaman ağı"></svg></div>
      <div class="eq-partbox" id="eq3"></div>
    </div>
    <div id="m3a"></div>
    <div id="m3b"></div>`;

    const svgEl = $(el, '#c3');

    function draw() {
      const arcs = [];
      for (let t = 0; t < M.T; t++) {
        for (let k = 1; k <= M.L && t + k <= M.T; k++) {
          const hot = mode === 0 || mode === k;
          const kind = hot ? `k${k}` : 'dim';
          // Tümü modunda 12 etiketi yığma; tek süre seçiliyken o sürenin tüm yaylarını etiketle
          arcs.push({ t, x: t + k, kind, label: mode === k, z: hot ? 2 : 1 });
        }
      }
      const cap = (narrow) => (mode === 0
        ? `1 yıl: ${dec(M.cs[0])} · 2 yıl: ${dec(M.cs[1])} · 3 yıl: ${dec(M.cs[2])}`
        : (narrow ? `${mode} yıllık yaylar: c = ${dec(M.cs[mode - 1])}` : `${mode} yıllık tüm yaylar aynı maliyette: c = ${dec(M.cs[mode - 1])}`));
      drawTimeline(svgEl, M, { arcs, caption: cap });

      const eqBox = $(el, '#eq3');
      if (mode === 0) {
        eqBox.innerHTML = [1, 2, 3].map((k) => {
          const names = [];
          for (let t = 0; t + k <= M.T; t++) names.push(`c<sub>${t}${t + k}</sub>`);
          return `<div>${names.join(' = ')} = <b>${dec(M.cs[k - 1])}</b></div>`;
        }).join('');
      } else {
        const names = [];
        for (let t = 0; t + mode <= M.T; t++) names.push(`c<sub>${t}${t + mode}</sub>`);
        const mSum = M.m.slice(0, mode).map((v) => dec(v)).join(' + ');
        eqBox.innerHTML = `<b>${names.join(' = ')} = ${dec(M.cs[mode - 1])}</b><br><span class="w-note">Hepsi aynı hesap: ${dec(M.p)} + ${mSum} − ${dec(M.s[mode - 1])} = ${dec(M.cs[mode - 1])}.</span>`;
      }
    }

    $(el, '#seg3').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      mode = +b.dataset.k;
      $(el, '#seg3').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));

    mountMcq($(el, '#m3a'), sc.s3Mcq[0]);
    mountMcq($(el, '#m3b'), sc.s3Mcq[1]);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · Özyineleme g(t) ve izinli x */
  function s4(el, sc) {
    const M = sc.main;
    let activePart = 0;
    let curT = 2;
    const chosen = new Set();
    const chalT = 1;
    const chalFx = allowedX(M, chalT);

    const parts = [
      `<b>g(t):</b> t anında yeni makine alınmışsa, t anından t = ${M.T} anına kadar oluşacak <b>minimum net maliyet</b> (t anında alınan makinenin alış ve satış değeri dahil).`,
      `<b>c<sub>tx</sub>:</b> t anında alınan makineyi x anına kadar kullanıp trade-in etmenin net maliyeti.`,
      `<b>g(x):</b> x anında yeni makine alındıktan sonra kalan sürenin (x → ${M.T}) optimal net maliyeti (<i>principle of optimality</i>).`,
      `<b>İzinli x sınırları:</b> Makine en az 1 yıl (x ≥ t + 1), en çok ${M.L} yıl (x ≤ t + ${M.L}) tutulabilir ve problem t = ${M.T} anında biter (x ≤ ${M.T}).`,
      `<b>Taban koşulu g(${M.T}) = 0:</b> t = ${M.T} anında planlama ufku biter; sonrası için maliyet yoktur.`,
    ];

    el.innerHTML = `${kick('Geriye özyineleme · İzinli kararlar')}<h2>Recursion: g(t) = min { c<sub>tx</sub> + g(x) }</h2>
    <p>t anında yeni makine alındığında tek kararımız onu hangi <b>x</b> anında değiştireceğimizdir. Parçalara tıklayarak formülü incele:</p>
    <div class="w-box">
      <div class="w-formula eq-formula" id="f4wrap">
        <span class="w-part w-conf on" data-p="0" role="button" tabindex="0">g(t)</span>
        <span>= min<sub>x</sub> {</span>
        <span class="w-part w-var" data-p="1" role="button" tabindex="0">c<sub>tx</sub></span>
        <span>+</span>
        <span class="w-part w-acc" data-p="2" role="button" tabindex="0">g(x)</span>
        <span>} ,</span>
        <span class="w-part w-var" data-p="3" role="button" tabindex="0">t + 1 ≤ x ≤ t + ${M.L}, x ≤ ${M.T}</span>
        <span>;</span>
        <span class="w-part w-conf" data-p="4" role="button" tabindex="0">g(${M.T}) = 0</span>
      </div>
      <div class="eq-partbox" id="pb4">${parts[activePart]}</div>
    </div>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <div class="w-seg" id="seg4" role="group" aria-label="Alım zamanı t seçimi">
          ${[0, 1, 2, 3, 4].map((t) => `<button type="button" data-t="${t}" class="${t === curT ? 'on' : ''}">t = ${t}</button>`).join('')}
        </div>
        <span class="w-note" id="alg4"></span>
      </div>
      <label style="display:block;margin-top:8px;font-size:13.5px">Alım zamanı <b>t = <span id="vt4">${curT}</span></b>
        <input type="range" id="rt4" min="0" max="4" step="1" value="${curT}" aria-label="alım zamanı t">
      </label>
      <div class="w-svgwrap"><svg class="w-chart" id="c4" viewBox="0 0 680 144" role="img" aria-label="Her x değiştirme zamanının uygunluk durumu"></svg></div>
    </div>

    <div class="w-box">
      <b>Sen işaretle:</b> <b>t = ${chalT}</b> anında yeni makine alındığında izinli olan <b>tüm x</b> değerlerini seç (t + 1 ≤ x ≤ t + ${M.L} ve x ≤ ${M.T}):
      <div class="eq-chips" id="ch4">
        ${[1, 2, 3, 4, 5].map((x) => `<button type="button" class="eq-chip" data-x="${x}">x = ${x}</button>`).join('')}
      </div>
      <div class="w-row">
        <button class="btn primary sm" id="b4chk" type="button">Kontrol</button>
        <button class="btn ghost sm" id="b4show" type="button">Göster</button>
      </div>
      <div class="w-fb" id="fb4"></div>
    </div>
    <div id="m4"></div>`;

    const svgEl = $(el, '#c4');

    function draw() {
      const fx = allowedX(M, curT);
      $(el, '#vt4').textContent = String(curT);
      $(el, '#rt4').value = String(curT);
      $(el, '#alg4').innerHTML = `İzinli x kümesi: <b>{${fx.list.join(', ')}}</b>`;

      const H = 144;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const pad = 10;
      const n = fx.items.length;
      const gap = narrow ? 6 : 12;
      const cw = (W - 2 * pad - gap * (n - 1)) / n;
      const cy = 24, chBox = 96;

      let g = hatchDef('eq-h4');
      g += `<text x="${pad}" y="15" style="fill:var(--muted);font-size:11.5px">t = ${curT} için aday x zamanları (${curT + 1} ≤ x ≤ ${Math.min(curT + M.L, M.T)})</text>`;
      fx.items.forEach((it, idx) => {
        const x0 = pad + idx * (cw + gap);
        const mid = x0 + cw / 2;
        if (it.ok) {
          g += `<rect x="${x0.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${chBox}" rx="8" fill="var(--good-soft)" stroke="var(--good)" stroke-width="2"/>`;
        } else {
          g += `<rect x="${x0.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${chBox}" rx="8" fill="url(#eq-h4)" stroke="var(--bad)" stroke-width="1.5"/>`;
        }
        g += `<text x="${mid.toFixed(1)}" y="${cy + 25}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:13px">x=${it.x}</text>`;
        const durTxt = it.k <= 0 ? 'geçmiş' : `${it.k} yıl`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 52}" text-anchor="middle" style="fill:${it.ok ? 'var(--ink)' : 'var(--bad)'};font-family:var(--mono);font-size:12px">${durTxt}</text>`;
        const tag = it.ok ? 'uygun' : it.reason === 'past' ? 'x ≤ t' : `> ${M.L} yıl`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 79}" text-anchor="middle" style="fill:${it.ok ? 'var(--good)' : 'var(--bad)'};font-weight:700;font-size:11.5px">${tag}</text>`;
      });
      svgEl.innerHTML = g;
    }

    $(el, '#f4wrap').querySelectorAll('.w-part').forEach((sp) => {
      const act = () => {
        activePart = +sp.dataset.p;
        $(el, '#f4wrap').querySelectorAll('.w-part').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#pb4').innerHTML = parts[activePart];
      };
      sp.onclick = act;
      sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });

    $(el, '#seg4').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      curT = +b.dataset.t;
      $(el, '#seg4').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    $(el, '#rt4').addEventListener('input', (e) => {
      curT = +e.target.value;
      $(el, '#seg4').querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.t === curT));
      draw();
    });

    const chipBtns = [...$(el, '#ch4').querySelectorAll('.eq-chip')];
    const fb4 = $(el, '#fb4');
    const goodSet = new Set(chalFx.list);
    chipBtns.forEach((b) => (b.onclick = () => {
      const q = +b.dataset.x;
      b.classList.remove('right', 'wrong');
      if (chosen.has(q)) { chosen.delete(q); b.classList.remove('on'); }
      else { chosen.add(q); b.classList.add('on'); }
    }));
    $(el, '#b4chk').onclick = () => {
      let hasPast = false, hasOver = false, missing = false;
      chipBtns.forEach((b) => {
        const q = +b.dataset.x;
        const sel = chosen.has(q), ok = goodSet.has(q);
        b.classList.remove('right', 'wrong');
        if (sel && ok) b.classList.add('right');
        else if (sel && !ok) {
          b.classList.add('wrong');
          if (q <= chalT) hasPast = true;
          else hasOver = true;
        } else if (!sel && ok) missing = true;
      });
      if (!hasPast && !hasOver && !missing) {
        fb4.className = 'w-fb ok';
        fb4.innerHTML = `✓ Doğru! t = ${chalT} için izinli küme <b>{${chalFx.list.join(', ')}}</b>.`;
      } else {
        fb4.className = 'w-fb bad';
        if (hasOver) fb4.innerHTML = `✗ Kırmızı seçimin makineyi ${M.L} yıldan fazla tutuyor (x − t > ${M.L}).`;
        else if (hasPast) fb4.innerHTML = `✗ Değiştirme zamanı alış zamanından büyük olmalı (x ≥ t + 1).`;
        else fb4.innerHTML = '✗ Eksik bıraktığın izinli x değeri var; t + 1 ≤ x ≤ t + 3 koşulunu tekrar kontrol et.';
      }
    };
    $(el, '#b4show').onclick = () => {
      chosen.clear();
      chipBtns.forEach((b) => {
        const q = +b.dataset.x;
        const ok = goodSet.has(q);
        b.classList.remove('wrong', 'on', 'right');
        if (ok) { chosen.add(q); b.classList.add('right'); }
      });
      fb4.className = 'w-fb ok';
      fb4.innerHTML = `→ İzinli küme: <b>{${chalFx.list.join(', ')}}</b> (${chalT + 1} ≤ x ≤ ${chalT + M.L}).`;
    };

    mountMcq($(el, '#m4'), sc.s4Mcq);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · g(4), g(3), g(2) geriye hesap */
  function s5(el, sc) {
    const M = sc.main;
    const st = { g4: false, g3t: false, g3q: false, g2t: false, g2q: false };

    el.innerHTML = `${kick('Geriye çözüm · Birinci bölüm')}<h2>Sondan başla: g(4), g(3) ve g(2)</h2>
    <p>Taban koşulu <b>g(5) = 0</b> ile geriye doğru başlıyoruz. Her düğüm tamamlandıkça zaman çizgisinde g(t) değeri ve optimal yayı açılır.</p>
    <div class="eq-ref">
      <span>c₁ = ${dec(M.cs[0])}</span>
      <span>c₂ = ${dec(M.cs[1])}</span>
      <span>c₃ = ${dec(M.cs[2])}</span>
      <span>g(5) = 0</span>
    </div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c5" viewBox="0 0 680 210" role="img" aria-label="g(4), g(3), g(2) geriye çözüm zaman çizgisi"></svg></div>
    </div>

    <h3>① t = 4 · Tek seçenek: x = 5</h3>
    <div id="wq1"></div>

    <p class="w-note" id="w5b">t = 3 hesabı, g(4) doğru bulununca açılır.</p>
    <div id="p5b" hidden>
      <h3>② t = 3 · İzinli x ∈ {4, 5}</h3>
      <div class="w-box" id="t5g3"></div>
      <div id="q5g3"></div>
    </div>

    <p class="w-note" id="w5c">t = 2 hesabı, g(3) tamamlanınca açılır.</p>
    <div id="p5c" hidden>
      <h3>③ t = 2 · İzinli x ∈ {3, 4, 5}</h3>
      <div class="w-box" id="t5g2"></div>
      <div id="q5g2"></div>
      <div id="done5"></div>
    </div>`;

    const svgEl = $(el, '#c5');

    function draw() {
      const knownG = { 5: 0 };
      const arcs = [];
      if (st.g4) {
        knownG[4] = M.sol.g[4];
        M.sol.ties[4].forEach((x) => arcs.push({ t: 4, x, kind: 'opt', label: true, z: 2 }));
      }
      if (st.g3t && st.g3q) {
        knownG[3] = M.sol.g[3];
        M.sol.ties[3].forEach((x) => arcs.push({ t: 3, x, kind: 'opt', label: true, z: 2 }));
      }
      if (st.g2t && st.g2q) {
        knownG[2] = M.sol.g[2];
        M.sol.ties[2].forEach((x) => arcs.push({ t: 2, x, kind: 'opt', label: true, z: 2 }));
      }
      drawTimeline(svgEl, M, {
        arcs,
        knownG,
        caption: (narrow) => (narrow ? 'Geriye çözüm: g(5) → g(4) → g(3) → g(2)' : 'Geriye çözüm ilerleyişi (g(5) → g(4) → g(3) → g(2))'),
      });
    }

    const upd = () => {
      const g3Done = st.g3t && st.g3q;
      const g2Done = st.g2t && st.g2q;
      $(el, '#p5b').hidden = !st.g4;
      $(el, '#w5b').hidden = st.g4;
      $(el, '#p5c').hidden = !(st.g4 && g3Done);
      $(el, '#w5c').hidden = st.g4 && g3Done;
      if (st.g4 && g3Done && g2Done) {
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>İlk yarı tamamlandı:</b>
          g(4) = <b>${dec(M.sol.g[4])}</b> (x = ${M.sol.ties[4].join(' veya ')}),
          g(3) = <b>${dec(M.sol.g[3])}</b> (x = ${M.sol.ties[3].join(' veya ')}),
          g(2) = <b>${dec(M.sol.g[2])}</b> (x = ${M.sol.ties[2].join(' veya ')}).
          Sıradaki adımda g(1) ve g(0) hesaplarında <b>eşitliklerle</b> karşılaşacağız.</div>`;
      }
      draw();
    };

    mountQ($(el, '#wq1'), step5G4Spec(M)[0], () => { st.g4 = true; upd(); });
    mountTable($(el, '#t5g3'), stageTable(M, 3), () => { st.g3t = true; upd(); });
    mountMcq($(el, '#q5g3'), sc.s5G3Mcq, null, () => { st.g3q = true; upd(); });
    mountTable($(el, '#t5g2'), stageTable(M, 2), () => { st.g2t = true; upd(); });
    mountMcq($(el, '#q5g2'), sc.s5G2Mcq, null, () => { st.g2q = true; upd(); });

    onResize(el, draw);
    upd();
  }

  /* ---------------- 6 · g(1), g(0) ve eşitlikler */
  function s6(el, sc) {
    const M = sc.main;
    const st = { g1t: false, g1q: false, g0t: false, g0q: false };

    el.innerHTML = `${kick('Geriye çözüm · Eşit optimumlar')}<h2>g(1) ve g(0): Eşitlikler ne anlama gelir?</h2>
    <p>Önceki adımdan <b>g(5), g(4), g(3), g(2)</b> değerleri elimizde. Şimdi <b>g(1)</b> ve <b>g(0)</b> tablolarını doldur. Aynı minimumu veren birden fazla x varsa <b>her doğru karar kabul edilir</b>.</p>
    <div class="eq-ref">
      <span>c₁ = ${dec(M.cs[0])}</span>
      <span>c₂ = ${dec(M.cs[1])}</span>
      <span>c₃ = ${dec(M.cs[2])}</span>
      <span>g(5) = 0</span>
      <span>g(4) = ${dec(M.sol.g[4])}</span>
      <span>g(3) = ${dec(M.sol.g[3])}</span>
      <span>g(2) = ${dec(M.sol.g[2])}</span>
    </div>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c6" viewBox="0 0 680 210" role="img" aria-label="g(1) ve g(0) eşit optimal yayları zaman çizgisi"></svg></div>
    </div>

    <h3>① t = 1 · İzinli x ∈ {2, 3, 4}</h3>
    <div class="w-box" id="t6g1"></div>
    <div class="w-box" id="d6g1"></div>

    <p class="w-note" id="w6b">t = 0 hesabı, g(1) tablosu ve kararı doğru tamamlanınca açılır.</p>
    <div id="p6b" hidden>
      <h3>② t = 0 · İzinli x ∈ {1, 2, 3}</h3>
      ${M.notes ? '<div class="eq-warn"><b>Ders notu baskı hatası:</b> s. 104\'te g(0) formülünün üstündeki satırda “time 1, time 3, or time 4” yazıyor; hemen altındaki formül doğru biçimde <b>x = 1, 2, 3</b> (c<sub>01</sub>, c<sub>02</sub>, c<sub>03</sub>) kullanır.</div>' : ''}
      <div class="eq-ref"><span>g(1) = ${dec(M.sol.g[1])}</span><span>g(2) = ${dec(M.sol.g[2])}</span><span>g(3) = ${dec(M.sol.g[3])}</span></div>
      <div class="w-box" id="t6g0"></div>
      <div class="w-box" id="d6g0"></div>
    </div>

    <div id="p6c" hidden>
      <div class="w-callout"><b>Neden eşitlik (tie) çıkıyor?</b> Maliyetler zamanla değişmediği için aynı tutma sürelerini farklı sırayla dizmek aynı toplam maliyeti verir. Örneğin t = 0 anından t = 5 anına giderken optimal toplam <b>g(0) = ${dec(M.sol.z)}</b> değerine ulaşan <b>${M.optPolicies.length}</b> farklı optimal politika vardır.</div>
      <div id="q6tie"></div>
      <div id="sum6"></div>
    </div>`;

    const svgEl = $(el, '#c6');

    function mountTiePicker(slot, t, onRight) {
      const cands = M.sol.cand[t];
      const ties = M.sol.ties[t];
      const gVal = M.sol.g[t];
      slot.innerHTML = `<div class="w-mq"><b>t = ${t}</b> için optimal değiştirme zamanı x hangisidir? <span class="w-note">(Eşitlik varsa herhangi bir doğru x seçilebilir.)</span></div>
        <div class="eq-chips">${cands.map((c) => `<button type="button" class="eq-chip" data-x="${c.x}">x = ${c.x} (${c.x - t} yıl)</button>`).join('')}</div>
        <div class="w-fb"></div>`;
      const fb = slot.querySelector('.w-fb');
      const btns = [...slot.querySelectorAll('.eq-chip')];
      let solved = false;
      btns.forEach((b) => (b.onclick = () => {
        const picked = +b.dataset.x;
        const ok = ties.includes(picked);
        btns.forEach((btn) => btn.classList.remove('right', 'wrong'));
        if (ok) {
          ties.forEach((tx) => {
            const tb = slot.querySelector(`[data-x="${tx}"]`);
            if (tb) tb.classList.add('right');
          });
          fb.className = 'w-fb ok';
          if (ties.length > 1) {
            const others = ties.filter((tx) => tx !== picked);
            fb.innerHTML = `✓ Doğru! <b>x = ${picked}</b> minimum maliyet <b>g(${t}) = ${dec(gVal)}</b> değerini verir. Ayrıca <b>x = ${others.join(', ')}</b> de aynı minimumu verir (<b>eşitlik</b>: hepsi optimaldir).`;
          } else {
            fb.innerHTML = `✓ Doğru! <b>x = ${picked}</b> tek minimum <b>g(${t}) = ${dec(gVal)}</b> değerini verir.`;
          }
          if (!solved) { solved = true; if (onRight) onRight(); }
        } else {
          b.classList.add('wrong');
          const cand = cands.find((c) => c.x === picked);
          fb.className = 'w-fb bad';
          fb.innerHTML = `✗ x = ${picked} minimum değil (en küçük toplamdan +${dec(cand.v - gVal)} daha pahalı). Tablodaki en küçük toplama bak.`;
        }
      }));
    }

    function draw() {
      const knownG = { 5: 0, 4: M.sol.g[4], 3: M.sol.g[3], 2: M.sol.g[2] };
      const arcs = [];
      [4, 3, 2].forEach((t) => M.sol.ties[t].forEach((x) => arcs.push({ t, x, kind: 'opt', label: false, z: 1 })));
      if (st.g1t && st.g1q) {
        knownG[1] = M.sol.g[1];
        M.sol.ties[1].forEach((x) => arcs.push({ t: 1, x, kind: 'hi', label: true, z: 2 }));
      }
      if (st.g0t && st.g0q) {
        knownG[0] = M.sol.g[0];
        M.sol.ties[0].forEach((x) => arcs.push({ t: 0, x, kind: 'opt', label: true, z: 3 }));
      }
      drawTimeline(svgEl, M, {
        arcs,
        knownG,
        caption: (narrow) => (narrow ? 'Optimal yaylar (eşitlikler dahil)' : 'Optimal yaylar (eşitliklerde tüm optimal dallar gösterilir)'),
      });
    }

    const upd = () => {
      const g1Done = st.g1t && st.g1q;
      const g0Done = st.g0t && st.g0q;
      $(el, '#p6b').hidden = !g1Done;
      $(el, '#w6b').hidden = g1Done;
      $(el, '#p6c').hidden = !(g1Done && g0Done);
      if (g1Done && g0Done) {
        const rows = [5, 4, 3, 2, 1, 0].map((t) => `<tr>
          <td class="num"><b>t = ${t}</b></td>
          <td class="num">${dec(M.sol.g[t])}</td>
          <td class="num">${t === M.T ? '—' : M.sol.ties[t].join(' veya ')}</td>
        </tr>`).join('');
        $(el, '#sum6').innerHTML = `<div class="w-tblwrap" style="margin-top:10px"><table class="w-tbl">
          <thead><tr><th>Zaman t</th><th>g(t)</th><th>Optimal x*(t)</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>`;
      }
      draw();
    };

    mountTable($(el, '#t6g1'), stageTable(M, 1), () => { st.g1t = true; upd(); });
    mountTiePicker($(el, '#d6g1'), 1, () => { st.g1q = true; upd(); });
    mountTable($(el, '#t6g0'), stageTable(M, 0), () => { st.g0t = true; upd(); });
    mountTiePicker($(el, '#d6g0'), 0, () => { st.g0q = true; upd(); });
    mountMcq($(el, '#q6tie'), sc.s6TieMcq);

    onResize(el, draw);
    upd();
  }

  /* ---------------- 7 · Bütün optimal politikaları izle */
  function s7(el, sc) {
    const M = sc.main;
    let stops = [0];
    const found = new Map(); // key -> path array
    let activeKey = null;

    const summaryRows = [0, 1, 2, 3, 4, 5].map((t) => `<tr>
      <td class="num"><b>${t}</b></td>
      <td class="num">${dec(M.sol.g[t])}</td>
      <td class="num">${t === M.T ? '—' : M.sol.ties[t].join(' veya ')}</td>
    </tr>`).join('');

    el.innerHTML = `${kick('İleri izleme · Tüm optimal politikalar')}<h2>Optimal yayları seç, bütün politikaları bul</h2>
    <p>t = 0 düğümünden başlayıp tablodaki <b>x*(t)</b> kararlarını ileriye doğru izle. Eşitlik olan düğümlerde her dalı izleyerek toplam <b>${M.optPolicies.length} optimal politikanın</b> tamamını bul.</p>
    <div class="w-box">
      <div class="w-tblwrap"><table class="w-tbl">
        <thead><tr><th>t</th><th>g(t)</th><th>Optimal x*(t)</th></tr></thead>
        <tbody>${summaryRows}</tbody>
      </table></div>
      <div class="w-svgwrap" style="margin-top:10px"><svg class="w-chart" id="c7" viewBox="0 0 680 210" role="img" aria-label="Optimal değiştirme yaylarını ileri izleme diyagramı"></svg></div>
      <div class="w-row" id="act7" style="margin-top:8px"></div>
      <div class="w-fb" id="fb7"></div>
      <div class="w-row" style="margin-top:8px">
        <button class="btn ghost sm" id="b7new" type="button">↻ t = 0 anından yeni yol izle</button>
        <button class="btn ghost sm" id="b7all" type="button">Tüm optimal politikaları göster</button>
      </div>
      <div style="margin-top:10px">
        <span class="w-note" id="cnt7"></span>
        <div class="eq-pils" id="pils7"></div>
      </div>
    </div>
    <div id="done7"></div>`;

    const svgEl = $(el, '#c7');
    const fb7 = $(el, '#fb7');

    function draw() {
      const shownPath = activeKey ? found.get(activeKey) : stops;
      const cur = stops[stops.length - 1];
      const knownG = {};
      for (let t = 0; t <= M.T; t++) knownG[t] = M.sol.g[t];

      // Tüm optimal yaylar arka planda kesikli yeşil; seçili yol üstte kalın
      const arcs = [];
      const segSet = new Set();
      for (let i = 0; i + 1 < shownPath.length; i++) segSet.add(`${shownPath[i]}-${shownPath[i + 1]}`);
      for (let t = 0; t < M.T; t++) {
        M.sol.ties[t].forEach((x) => {
          const onSel = segSet.has(`${t}-${x}`);
          arcs.push({ t, x, kind: onSel ? 'hi' : 'opt', dash: !onSel, label: onSel, z: onSel ? 3 : 1 });
        });
      }

      const clickable = new Set();
      if (!activeKey && cur < M.T) {
        allowedX(M, cur).list.forEach((nx) => clickable.add(nx));
      }

      drawTimeline(svgEl, M, {
        arcs,
        knownG,
        curNode: activeKey ? null : (cur < M.T ? cur : null),
        pathSet: new Set(shownPath),
        clickableNodes: clickable,
        caption: (narrow) => (activeKey
          ? (narrow ? `Politika: ${fmtPath(shownPath)}` : `Seçili optimal politika: ${fmtPath(shownPath)} (trade-in: ${fmtTradeIns(shownPath)})`)
          : `İzlenen yol: ${fmtPath(stops)}`),
      });

      const act = $(el, '#act7');
      if (!activeKey && cur < M.T) {
        const opts = allowedX(M, cur).list;
        act.innerHTML = `<span class="w-note">t = ${cur} anından hangi x düğümüne gidersin?</span>`
          + opts.map((nx) => `<button class="btn primary sm" type="button" data-go="${nx}">t = ${cur} → ${nx}</button>`).join('');
        act.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => pickNext(+b.dataset.go)));
      } else {
        act.innerHTML = found.size < M.optPolicies.length
          ? '<span class="w-note">Bir optimal yol tamamlandı. Eşitlik düğümünde diğer dalı izlemek için <b>t = 0 anından yeni yol izle</b> düğmesine tıkla.</span>'
          : '<span class="w-note">Tüm optimal politikalar bulundu. Aşağıdaki etiketlere tıklayarak her birini zaman çizgisinde görebilirsin.</span>';
      }

      $(el, '#cnt7').innerHTML = `Bulunan optimal politika: <b>${found.size} / ${M.optPolicies.length}</b>`;
      const pils = $(el, '#pils7');
      pils.innerHTML = [...found.entries()].map(([k, p]) =>
        `<button type="button" class="eq-pil ${activeKey === k ? 'active' : ''}" data-pk="${k}">trade-in: ${fmtTradeIns(p)} (${fmtPath(p)})</button>`
      ).join('');
      pils.querySelectorAll('[data-pk]').forEach((b) => (b.onclick = () => {
        activeKey = b.dataset.pk;
        draw();
      }));

      if (found.size === M.optPolicies.length) {
        const lines = M.optPolicies.map((p) => {
          const ev = evalPolicy(M, p, M.sol.z);
          const sumTxt = ev.segs.map((sg) => dec(sg.c)).join(' + ');
          return `<b>${fmtTradeIns(p)}</b> (${fmtPath(p)}): ${sumTxt} = <b>${dec(ev.total)}</b>`;
        }).join('<br>');
        $(el, '#done7').innerHTML = `<div class="w-callout"><b>Tüm optimal politikalar (g(0) = ${dec(M.sol.z)}):</b><br>${lines}${
          M.notes ? '<br><span class="w-note">Ders notları keyfi olarak 1–2–5 politikasını seçip 1–4–5 ve 3–4–5 politikalarının da optimal olduğunu doğrular.</span>' : ''
        }</div>`;
      }
    }

    function pickNext(nx) {
      const cur = stops[stops.length - 1];
      if (!M.sol.ties[cur].includes(nx)) {
        fb7.className = 'w-fb bad';
        fb7.innerHTML = `✗ t = ${cur} anı için x = ${nx} optimal karar değil; üstteki tablodaki x*(${cur}) satırına bak.`;
        return;
      }
      stops.push(nx);
      if (nx === M.T) {
        const key = fmtPath(stops);
        const isNew = !found.has(key);
        found.set(key, stops.slice());
        activeKey = key;
        fb7.className = 'w-fb ok';
        fb7.innerHTML = isNew
          ? `✓ Optimal politika bulundu: <b>${fmtTradeIns(stops)}</b> (${key}), maliyet <b>${dec(M.sol.z)}</b>.`
          : `Bu optimal politikayı (${fmtTradeIns(stops)}) zaten bulmuştun; eşitlik olan düğümde diğer dalı dene.`;
      } else {
        fb7.className = 'w-fb ok';
        fb7.innerHTML = `✓ Doğru adım: ${cur} → ${nx}. Şimdi t = ${nx} satırından devam et.`;
      }
      draw();
    }

    svgEl.addEventListener('click', (e) => {
      const gNode = e.target.closest && e.target.closest('[data-node]');
      if (!gNode || activeKey) return;
      pickNext(+gNode.dataset.node);
    });

    $(el, '#b7new').onclick = () => {
      activeKey = null;
      stops = [0];
      fb7.className = 'w-fb';
      fb7.innerHTML = '';
      draw();
    };
    $(el, '#b7all').onclick = () => {
      M.optPolicies.forEach((p) => found.set(fmtPath(p), p.slice()));
      activeKey = fmtPath(M.optPolicies[0]);
      fb7.className = 'w-fb ok';
      fb7.innerHTML = `→ Tüm optimal politikalar (${M.optPolicies.map(fmtTradeIns).join(', ')}) açıldı.`;
      draw();
    };

    onResize(el, draw);
    draw();
  }

  /* ---------------- 8 · Sıra sende (4 yıllık yeni problem) */
  function s8(el, sc) {
    const U = sc.turn;
    const st = { c: false, g: false, p: false };
    let pickedPath = null;

    el.innerHTML = `${kick(U.notInNotes ? 'Sıra sende · 4 yıllık örnek' : 'Sıra sende · Yeni yenileme problemi')}<h2>Baştan sona kendin çöz (${U.T} yıl)</h2>
    <p>Bu kez <b>${U.T} yıllık</b> yeni bir problemi baştan sona çöz: önce c<sub>01</sub>, c<sub>02</sub>, c<sub>03</sub> değerlerini hesapla, sonra g(3) → g(0) tablosunu doldur ve optimal politikayı seç.${U.notInNotes ? ' <span class="w-note">(Varsayılan örnek notlarda yok; yeni sayılarla da deneyebilirsin.)</span>' : ''}</p>
    ${paramBanner(U)}

    <h3>① Tutma maliyetleri: c<sub>01</sub>, c<sub>02</sub>, c<sub>03</sub></h3>
    <div class="w-box" id="t8c"></div>

    <p class="w-note" id="w8g">Geriye çözüm tablosu, c değerleri doğru doldurulunca açılır.</p>
    <div id="p8g" hidden>
      <h3>② Geriye çözüm: g(3), g(2), g(1), g(0)</h3>
      <div class="eq-ref">
        <span>c₁ = ${dec(U.cs[0])}</span>
        <span>c₂ = ${dec(U.cs[1])}</span>
        <span>c₃ = ${dec(U.cs[2])}</span>
        <span>g(${U.T}) = 0</span>
      </div>
      <div class="w-box" id="t8g"></div>
    </div>

    <p class="w-note" id="w8p">Optimal politika seçimi, g(t) tablosu doğru tamamlanınca açılır.</p>
    <div id="p8p" hidden>
      <h3>③ Optimal politikayı seç</h3>
      <div class="w-box">
        <div class="w-svgwrap"><svg class="w-chart" id="c8" viewBox="0 0 680 210" role="img" aria-label="4 yıllık sıra sende problemi zaman çizgisi"></svg></div>
        <div class="w-mq" style="margin-top:8px">Aşağıdaki ${U.T} yıllık politikalardan hangisi <b>g(0) = ${dec(U.sol.z)}</b> minimum maliyetini verir? ${U.optPolicies.length > 1 ? '<span class="w-note">(Eşitlik olduğu için herhangi bir optimal politika kabul edilir.)</span>' : ''}</div>
        <div class="eq-chips" id="ch8">
          ${sc.turnChoices.map((c, idx) => `<button type="button" class="eq-chip" data-idx="${idx}">${c.label} (trade-in: ${c.tradeIns})</button>`).join('')}
        </div>
        <div class="w-fb" id="fb8"></div>
      </div>
    </div>
    <div id="done8"></div>`;

    const svgEl = $(el, '#c8');

    function draw() {
      if (!st.c || !st.g) return;
      const knownG = {};
      for (let t = 0; t <= U.T; t++) knownG[t] = U.sol.g[t];
      const arcs = [];
      if (pickedPath) {
        for (let i = 0; i + 1 < pickedPath.length; i++) {
          arcs.push({ t: pickedPath[i], x: pickedPath[i + 1], kind: 'opt', label: true, z: 2 });
        }
      }
      drawTimeline(svgEl, U, {
        arcs,
        knownG,
        pathSet: pickedPath ? new Set(pickedPath) : null,
        caption: (narrow) => (pickedPath
          ? (narrow ? `Politika: ${fmtPath(pickedPath)} (${dec(U.sol.z)})` : `Optimal politika: ${fmtPath(pickedPath)} (toplam = ${dec(U.sol.z)})`)
          : 'g(t) hazır · optimal zinciri seç'),
      });
    }

    const upd = () => {
      $(el, '#p8g').hidden = !st.c;
      $(el, '#w8g').hidden = st.c;
      $(el, '#p8p').hidden = !(st.c && st.g);
      $(el, '#w8p').hidden = st.c && st.g;
      if (st.c && st.g) draw();
      if (st.c && st.g && st.p) {
        const listTxt = U.optPolicies.map((p) => {
          const ev = evalPolicy(U, p, U.sol.z);
          return `<b>${fmtPath(p)}</b> (${ev.segs.map((sg) => dec(sg.c)).join(' + ')} = ${dec(ev.total)})`;
        }).join(', ');
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam!</b> Minimum net maliyet <b>g(0) = ${dec(U.sol.z)}</b> (her yıl değiştirmek ${dec(U.yearlyCost)} tutardı). Optimal politika${U.optPolicies.length > 1 ? 'lar' : ''}: ${listTxt}.</div>`;
      }
    };

    const chBtns = [...$(el, '#ch8').querySelectorAll('.eq-chip')];
    const fb8 = $(el, '#fb8');
    chBtns.forEach((b) => (b.onclick = () => {
      const item = sc.turnChoices[+b.dataset.idx];
      chBtns.forEach((x) => x.classList.remove('right', 'wrong'));
      if (item.correct) {
        sc.turnChoices.forEach((c, i) => { if (c.correct) chBtns[i].classList.add('right'); });
        pickedPath = item.p;
        st.p = true;
        fb8.className = 'w-fb ok';
        fb8.innerHTML = `✓ Doğru! <b>${item.label}</b> politikası minimum maliyet <b>${dec(U.sol.z)}</b> değerini verir.`
          + (U.optPolicies.length > 1 ? ` Bu problemde aynı maliyeti veren ${U.optPolicies.length} eşit optimal politika var.` : '');
        upd();
      } else {
        b.classList.add('wrong');
        fb8.className = 'w-fb bad';
        fb8.innerHTML = `✗ Bu politikanın toplam maliyeti ${dec(item.v)} (minimumdan +${dec(item.v - U.sol.z)} fazla). g(0) değerinden başlayıp minimumu veren x kararlarını ileriye izle.`;
      }
    }));

    mountTable($(el, '#t8c'), turnCTable(U), () => { st.c = true; upd(); });
    mountTable($(el, '#t8g'), turnGTable(U), () => { st.g = true; upd(); });
    onResize(el, draw);
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Tutma maliyetlerini hesapla:</b> Her süre k = 1, …, L için <b>c<sub>0k</sub> = p + m<sub>1</sub> + … + m<sub>k</sub> − s<sub>k</sub></b>. Satın almayı bir kez ekle, tüm kullanım yıllarının bakımını topla, salvage değerini <b>çıkar</b>.</li>
      <li><b>Sınırları ve taban koşulunu yaz:</b> <b>g(T) = 0</b>. Her t için izinli değiştirme zamanları <b>t + 1 ≤ x ≤ t + L</b> ve <b>x ≤ T</b>.</li>
      <li><b>Sondan başa g(t) hesapla:</b> t = T − 1, …, 0 sırasıyla <b>g(t) = min<sub>x</sub> { c<sub>tx</sub> + g(x) }</b> bul.</li>
      <li><b>Eşitlikleri (tie) işaretle:</b> Aynı minimumu veren birden fazla x varsa hepsini yıldızla (<code>*</code>) not et.</li>
      <li><b>İleriye izle ve sağlama yap:</b> t = 0 düğümünden yıldızlı x kararlarını t = T anına kadar izle (eşitliklerde her dal ayrı optimal politikadır); yay maliyetleri toplamının g(0) olduğunu doğrula.</li>
    </ol></div>
    <div id="qz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-equipment">🧮 DP · Equipment Replacement alıştırması</a>
      <a class="btn ghost" href="#/t/6.6/kavram">✅ 6.6 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 102–104 (Winston 18.5).</p>`;

    mountQuiz($(el, '#qz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('eq-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.6',
    title: 'Adım adım: DP – Equipment Replacement',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      ctx, allowedX, optPolicies, allPolicies, evalPolicy,
      step2Specs, step5G4Spec, stageTable, turnCTable, turnGTable,
      step3Mcqs, step4Mcq, optChoiceMcq, step6TieMcq, turnPolicyChoices, genQuiz,
    },
  });
})();
