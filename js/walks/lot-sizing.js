/* Adım adım interaktif anlatım — 6.8 Wagner-Whitin ve Silver-Meal (ders notu s. 113–117, Winston 18.7).
   OR.registerWalk({ topic: '6.8', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.14: T = 5, d = [40, 60, 10, 20, 25], K = 30, c = 5, h = 1)
   ve adım 8 için iki 4 dönemlik örnek (SM'nin optimumu kaçırdığı örnek ve Sıra sende, notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni temiz sayılar.
   Çözücüler yeniden yazılmaz: OR.drills['wagner-whitin'].ww, .sm ve .gen çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-lot-sizing.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, f2, clamp, subs, trap, mcq, $, kick, frac, reducedMotion,
    mountQ, mountMcq, mountTable, mountQuiz, hatchDef, fitW, onResize,
  } = K;

  const drill = () => OR.drills['wagner-whitin'];
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const perSpan = (a, b) => (a === b ? `${a}` : `${a}–${b}`);
  const r2 = (x) => Math.round(x * 100) / 100 + 0;

  // ------------------------------------------------------------------ saf yardımcılar
  // drill().sm(P) içindeki OR.Frac (BigInt) değerlerini düz sayıya çevirir (JSON.stringify uyumlu)
  function plainSm(P) {
    const raw = drill().sm(P);
    const cycles = raw.cycles.map((cy) => ({
      s: cy.s,
      tstar: cy.tstar,
      q: cy.q,
      stoppedByEnd: cy.stoppedByEnd,
      rows: cy.rows.map((row) => ({
        k: row.k,
        hc: row.hc,
        tc: row.tc,
        ac: row.ac.toNumber(),
        ac2: r2(row.ac.toNumber()),
        nice2: row.ac.isNice(2),
        add: row.add,
      })),
    }));
    return {
      cycles,
      x: raw.x.slice(),
      tie: raw.tie,
      cost: raw.cost,
      setupCost: raw.setupCost,
      hold: raw.hold,
    };
  }

  // Sıfır-stok planı değerlendirme: mask[0] = true (i0 = 0), mask[k] = dönem k+1'de üretim var mı
  function evalSchedule(P, mask) {
    const T = P.T;
    const m = mask.slice();
    m[0] = true;
    const x = Array(T).fill(0);
    const inv = Array(T).fill(0);
    const lots = [];
    let t = 0;
    while (t < T) {
      let end = t;
      while (end + 1 < T && !m[end + 1]) end++;
      let q = 0;
      for (let k = t; k <= end; k++) q += P.d[k];
      x[t] = q;
      let rem = q;
      for (let k = t; k <= end; k++) {
        rem -= P.d[k];
        inv[k] = rem;
      }
      lots.push([t + 1, end + 1]);
      t = end + 1;
    }
    const setupCount = lots.length;
    const setupTotal = setupCount * P.K;
    const totalD = sum(P.d);
    const varTotal = P.c * totalD;
    const holdTotal = P.h * sum(inv);
    return {
      mask: m,
      x,
      inv,
      lots,
      setupCount,
      setupTotal,
      varTotal,
      holdTotal,
      noVar: setupTotal + holdTotal,
      total: setupTotal + varTotal + holdTotal,
    };
  }

  // Adım 2: Ardışık [a, a+1] iki döneminde kısmi üretim deneyi (x_a = d_a + q, x_{a+1} = d_{a+1} − q)
  function evalPartialWindow(P, a, q) {
    const da = P.d[a - 1];
    const db = P.d[a];
    q = clamp(Math.round(q), 0, db);
    const xa = da + q;
    const xb = db - q;
    const setups = (xa > 0 ? 1 : 0) + (xb > 0 ? 1 : 0);
    const setupCost = setups * P.K;
    const varCost = P.c * (da + db);
    const holdCost = P.h * q;
    const total = setupCost + varCost + holdCost;
    const partial = q > 0 && q < db;
    return { a, b: a + 1, da, db, q, xa, xb, setups, setupCost, varCost, holdCost, total, partial };
  }

  // Adım 7: Dönem s'den başlayarak k = 1 .. T − s + 1 için tam Silver-Meal eğrisi
  function smCurve(P, s) {
    const out = [];
    let hcUnits = 0;
    for (let k = 1; s + k - 1 <= P.T; k++) {
      if (k > 1) hcUnits += (k - 1) * P.d[s + k - 2];
      const hc = P.h * hcUnits;
      const tc = P.K + hc;
      out.push({
        k,
        endPeriod: s + k - 1,
        hc,
        tc,
        setupAvg: P.K / k,
        holdAvg: hc / k,
        ac: tc / k,
      });
    }
    return out;
  }

  function pickLemmaStart(P, wwRes) {
    // Tercih: optimal planda çok dönemli bir lotun ilk iki dönemi ve h·d_{a+1} < K
    for (const [a, b] of wwRes.setups) {
      if (b > a && P.h * P.d[a] < P.K) return a;
    }
    for (let a = 1; a < P.T; a++) {
      if (P.h * P.d[a] < P.K) return a;
    }
    return 1;
  }

  function wrapProblem(P, notes, notInNotes) {
    const ww = drill().ww(P);
    const sm = plainSm(P);
    const totalD = sum(P.d);
    const varTotal = P.c * totalD;
    const every = evalSchedule(P, Array(P.T).fill(true));
    const single = evalSchedule(P, Array(P.T).fill(false));
    const optMask = Array(P.T).fill(false);
    ww.setups.forEach(([a]) => { optMask[a - 1] = true; });
    const lemmaA = pickLemmaStart(P, ww);
    return {
      T: P.T,
      d: P.d.slice(),
      K: P.K,
      c: P.c,
      h: P.h,
      totalD,
      varTotal,
      ww,
      sm,
      every,
      single,
      optMask,
      lemmaA,
      notes: !!notes,
      notInNotes: !!notInNotes,
    };
  }

  function genMain(rng) {
    for (let tries = 0; tries < 6000; tries++) {
      const Q = drill().gen(rng, 5);
      const ww = drill().ww(Q);
      if (!ww.unique) continue;
      if (ww.setups.length < 2 || ww.setups.length > 4) continue;
      if (ww.setups.every(([a, b]) => a === b)) continue;
      // Lemma 2 adımında belirgin düşüş için çok dönemli bir lotta h·d_{a+1} < K olsun
      const hasDrop = ww.setups.some(([a, b]) => b > a && Q.h * Q.d[a] < Q.K);
      if (!hasDrop) continue;
      const smRaw = drill().sm(Q);
      if (smRaw.tie) continue;
      if (!smRaw.cycles.every((cy) => cy.rows.every((row) => row.ac.isNice(2)))) continue;
      if (smRaw.cycles.length < 2 || smRaw.cycles.length > 4) continue;
      if (smRaw.cycles.every((cy) => cy.tstar === 1)) continue;
      if (!smRaw.cycles.some((cy) => !cy.stoppedByEnd)) continue;
      const M = wrapProblem(Q, false, false);
      if (!(M.ww.z < M.every.total && M.ww.z < M.single.total)) continue;
      return M;
    }
    throw new Error('Lot-sizing main scenario generation failed');
  }

  function failSeed0() {
    // 4 dönemlik temiz örnek (notlarda yok): SM AC(1..4) = 100, 95, 70, 82.5 -> (120,0,0,40), noVar=310; WW -> (20,140,0,0), noVar=290
    return wrapProblem({ T: 4, d: [20, 90, 10, 40], K: 100, c: 2, h: 1 }, false, true);
  }

  function genFail(rng) {
    for (let tries = 0; tries < 8000; tries++) {
      const Q = drill().gen(rng, 4);
      const smRaw = drill().sm(Q);
      if (smRaw.tie) continue;
      if (!smRaw.cycles.every((cy) => cy.rows.every((row) => row.ac.isNice(2)))) continue;
      const ww = drill().ww(Q);
      if (!ww.unique) continue;
      if (!(smRaw.cost > ww.zNoVar)) continue;
      return wrapProblem(Q, false, true);
    }
    return failSeed0();
  }

  function turnSeed0() {
    // 4 dönemlik temiz örnek (notlarda yok): WW benzersiz, SM tüm AC'ler ≤ 2 ondalık
    return wrapProblem({ T: 4, d: [20, 10, 35, 15], K: 40, c: 2, h: 1 }, false, true);
  }

  function genTurn(rng) {
    for (let tries = 0; tries < 6000; tries++) {
      const Q = drill().gen(rng, 4);
      const ww = drill().ww(Q);
      if (!ww.unique) continue;
      if (ww.setups.length < 2 || ww.setups.every(([a, b]) => a === b)) continue;
      const smRaw = drill().sm(Q);
      if (smRaw.tie) continue;
      if (!smRaw.cycles.every((cy) => cy.rows.every((row) => row.ac.isNice(2)))) continue;
      if (smRaw.cycles.length < 2 || smRaw.cycles.every((cy) => cy.tstar === 1)) continue;
      if (!smRaw.cycles.some((cy) => !cy.stoppedByEnd)) continue;
      const U = wrapProblem(Q, false, false);
      if (!(U.ww.z < U.every.total)) continue;
      return U;
    }
    throw new Error('Lot-sizing turn scenario generation failed');
  }

  // ------------------------------------------------------------------ MCQ üreteçleri (saf)
  function step2Mcq(M, rs) {
    const a = M.lemmaA;
    const b = a + 1;
    const da = M.d[a - 1];
    const db = M.d[b - 1];
    const qMid = Math.max(1, Math.floor(db / 2));
    const save = M.h * qMid;
    return mcq(rs,
      `Dönem ${a} (d<sub>${a}</sub> = ${da}) ve Dönem ${b} (d<sub>${b}</sub> = ${db}) için kısmi üretimle x<sub>${a}</sub> = ${da + qMid}, x<sub>${b}</sub> = ${db - qMid} seçildi. Bu plan neden <b>optimal olamaz</b>?`,
      [
        `İki dönem de kurulum ödüyor; q = ${qMid} birimi Dönem ${b} içine kaydırırsak kurulum sayısı değişmez ve ${dec(save)} tutma maliyeti silinir`,
        `Üretim miktarları dönem taleplerinin toplamından küçük kaldığı için kıtlık oluşur`,
        `Değişken üretim maliyeti c · (x<sub>${a}</sub> + x<sub>${b}</sub>) kısmi üretimde daha yüksek çıkar`,
        `Dönem ${b} başında stok pozitifken üretim yapmak kısıtlar gereği yasaktır`,
      ],
      0,
      `Kısmi üretimde her iki dönem de pozitif üretim yaptığı için 2 kurulum (2K) ödenir; üstelik fazladan taşınan ${qMid} birim boşuna h·q = ${dec(save)} tutma maliyeti yaratır. Bu yüzden optimal planda ya tam dönem talepleri kapatılır (Lemma 1) ya da stok varken üretilmez (Lemma 2).`,
      {
        1: `Toplam üretim ${da + qMid} + ${db - qMid} = ${da + db} olduğu için talepler zamanında karşılanır; sorun uygunsuzluk değil, gereksiz maliyettir.`,
        2: `Toplam üretilen miktar aynı (${da + db} birim) olduğundan değişken üretim maliyeti değişmez.`,
        3: `Modelde böyle bir yasak yoktur; stok varken üretmemek bir kısıt değil, maliyet minimizasyonunun (Lemma 2) sonucudur.`,
      });
  }

  function step3Mcq(M, rs) {
    return mcq(rs,
      `Wagner-Whitin özyinelemesinde <b>f<sub>t</sub></b> değeri neyi ifade eder?`,
      [
        `Dönem t başında stok <b>sıfır</b> iken t, t + 1, …, ${M.T} dönemlerinin minimum maliyeti`,
        `Dönem 1 başından dönem t sonuna kadar biriken minimum toplam maliyet`,
        `Dönem t başında herhangi bir i stoğu varken yalnızca dönem t maliyeti`,
        `Dönem t sonunda elde kalan stok miktarının tutma maliyeti`,
      ],
      0,
      `Lemma 1 ve 2 sayesinde üretim yalnızca stok sıfırlandığında başlar. Bu yüzden f<sub>t</sub> tek indisli olur: dönem t başına <b>sıfır stokla</b> girildiğinde kalan t, …, ${M.T} dönemlerinin minimum maliyeti.`,
      {
        1: `Wagner-Whitin geriye doğru çalışır: f<sub>t</sub> geçmişi değil, dönem t'den dönem ${M.T} sonuna kadar kalan maliyeti tutar.`,
        2: `Yalnızca dönem t maliyetini değil, dönem ${M.T} sonuna kadar tüm kalan dönemleri kapsar ve giriş stoğu hep sıfırdır.`,
        3: `f<sub>t</sub> bir tutma maliyeti değil, kurulum + üretim + tutma dahil kalan dönemlerin minimum toplam maliyetidir.`,
      });
  }

  function wwChoiceMcq(M, t, rs) {
    const cands = M.ww.cand[t];
    const bestJ = M.ww.jb[t];
    const best = cands[bestJ];
    const others = cands
      .filter((o) => o.j !== bestJ)
      .sort((a, b) => a.v - b.v || a.j - b.j)
      .slice(0, 3);
    const picked = [best].concat(others);
    const lbl = (o) => `j = ${o.j} (dönem ${perSpan(t, t + o.j)} için üret, q = ${o.c.q})`;
    const opts = picked.map(lbl);
    const why = {};
    picked.forEach((o, idx) => {
      if (idx === 0) return;
      const diff = o.v - best.v;
      why[idx] = o.j < bestJ
        ? `Daha az dönem kapsamak tutma maliyetini düşürür ama kalan dönemlerdeki f<sub>${t + o.j + 1}</sub> yükü toplamı ${dec(diff)} daha pahalı yapıyor.`
        : `Daha fazla dönem kapsamak kurulum tasarrufu sağlasa da ek tutma maliyeti toplamı ${dec(diff)} yükseltiyor.`;
    });
    return mcq(rs,
      `Hesapladığın aday değerlere göre <b>f<sub>${t}</sub></b> minimumunu veren optimal karar hangisidir?`,
      opts,
      0,
      `En küçük toplam maliyet <b>f<sub>${t}</sub> = ${dec(best.v)}</b> değerini veren <b>j = ${bestJ}</b> (dönem ${perSpan(t, t + bestJ)} için q = ${best.c.q} birim üretim) kararıdır.`,
      why,
      { optw: 220 });
  }

  function step6Mcq(M, rs) {
    return mcq(rs,
      `Dönem başına birim üretim maliyeti sabit <b>c = ${dec(M.c)}</b> iken optimal üretim planını bulurken değişken maliyet neden ihmal edilebilir?`,
      [
        `Sonda gereksiz stok bırakmayan her plan tam Σd<sub>t</sub> = ${M.totalD} birim üretir; c · Σd<sub>t</sub> = ${dec(M.varTotal)} tüm adaylarda aynı sabit terimdir`,
        `Wagner-Whitin algoritmasında c değeri her zaman sıfır kabul edilir`,
        `Değişken maliyet yalnızca ilk dönemde ödenir, sonraki dönemlerde oluşmaz`,
        `Üretim kapasitesi sınırsız olduğu için birim maliyet sıfıra iner`,
      ],
      0,
      `Başlangıç stoğu 0 ve son dönem sonunda stok 0 olduğundan her optimal plan toplam <b>${M.totalD}</b> birim üretir. Değişken maliyet daima <b>${dec(M.c)} · ${M.totalD} = ${dec(M.varTotal)}</b> olur; sıralamayı yalnızca kurulum + tutma maliyeti belirler.`,
      {
        1: `c sıfır değildir; c sabit olduğu için toplam c·Σd<sub>t</sub> tüm planlarda aynı kalır ve karşılaştırmayı etkilemez.`,
        2: `Değişken maliyet üretimin yapıldığı her dönemde birim başına c olarak ödenir.`,
        3: `Sınırsız kapasite birim maliyeti sıfırlamaz; yalnızca her planın toplam üretim miktarını Σd<sub>t</sub> olarak sabitler.`,
      });
  }

  function step8FailMcq(F, rs) {
    const gap = F.sm.cost - F.ww.zNoVar;
    return mcq(rs,
      `Yukarıdaki 4 dönemlik örnekte Silver-Meal planı (${dec(F.sm.cost)}) Wagner-Whitin optimumundan (${dec(F.ww.zNoVar)}) <b>${dec(gap)}</b> daha pahalı çıktı. Bu neyi gösterir?`,
      [
        `Silver-Meal bir <b>sezgisel (heuristic)</b> yöntemdir: az işlemle optimala çok yakın planlar üretir ama optimaliteyi garanti etmez`,
        `Silver-Meal değişken maliyet c değerini ihmal ettiği için yanlış sonuca ulaştı`,
        `Wagner-Whitin bu örnekte Lemma 1 koşulunu bozduğu için daha ucuz bir plan buldu`,
        `Silver-Meal yalnızca 5 veya daha fazla dönemli problemlerde optimal verir`,
      ],
      0,
      `Silver-Meal her döngüde yerel ortalama maliyet AC(t) minimumuna göre ileriye doğru karar verir; ilerideki dönemlerin tüm bileşimlerini geriye doğru taramaz. Bu yüzden hızlıdır (geniş denemelerde çoğunlukla optimalin %1'i içinde), ama kesin optimumu yalnızca Wagner-Whitin garanti eder.`,
      {
        1: `c sabit olduğu için değişken maliyeti ihmal etmek optimumu değiştirmez; fark, Silver-Meal'in ileriye dönük yerel durma kuralından gelir.`,
        2: `Wagner-Whitin planı Lemma 1 ve 2 koşullarına tam uyar ve tüm sıfır-stok planları içinde kesin optimumdur.`,
        3: `Dönem sayısı 5 veya daha fazla olsa da Silver-Meal optimalite garantisi vermez.`,
      });
  }

  // ------------------------------------------------------------------ sayı soruları ve tablolar (saf)
  function step3Spec(M) {
    const maxInv = M.totalD - M.d[0];
    const states = maxInv + 1;
    return {
      label: `Standart DP (Bölüm 6.4) kullanırsak Dönem 1 üretimini d<sub>1</sub> = ${M.d[0]} ile Σd = ${M.totalD} arasında seçebiliriz. Dönem 2 başı stok state'i 0, 1, …, ${maxInv} kaç farklı değer alabilir?`,
      aria: 'Dönem 2 standart DP state sayısı',
      ans: states,
      tol: 1e-6,
      show: String(states),
      sol: `En fazla stok Σd − d₁ = ${M.totalD} − ${M.d[0]} = ${maxInv}; i = 0 dahil toplam ${maxInv} + 1 = ${states} state.`,
      ok: `Toplam ${states} state (i = 0, 1, …, ${maxInv}). Wagner-Whitin bunu tek bir i = 0 state'ine indirir.`,
      hint: '0, 1, …, (Σd − d₁) aralığında kaç tam sayı olduğunu say (0 değerini unutma).',
      traps: [
        trap(states, maxInv, 0.01, 'i = 0 state değerini saymayı unuttun: 0 ile N arasında N + 1 tam sayı vardır.'),
        trap(states, M.totalD, 0.01, 'Dönem 1 talebi (d₁) dönem 1 içinde tüketilir; Dönem 2 başına en fazla Σd − d₁ kalır.'),
        trap(states, M.totalD + 1, 0.01, 'Dönem 1 talebi (d₁) tüketildiği için en büyük stok Σd değil, Σd − d₁ olur.'),
      ].filter(Boolean),
    };
  }

  function step4HoldTable(M) {
    // Dönem 2'de üretip 2, 3, 4 dönemlerini karşılama (j = 2)
    const d2 = M.d[1], d3 = M.d[2], d4 = M.d[3];
    const h = M.h;
    return {
      head: ['Karşılanan dönem', 'Talep', 'Bekleme (dönem)', `Tutma maliyeti (h = ${dec(h)})`],
      rows: [
        [
          'Dönem 2 (aynı dönem)',
          String(d2),
          {
            ans: 0, tol: 1e-6, show: '0', aria: 'Dönem 2 bekleme süresi',
            traps: [trap(0, 1, 0.01, 'Dönem 2 talebi aynı dönemde tüketilir; dönem sonu stoğunda beklemez.')].filter(Boolean),
            hint: 'Üretimin yapıldığı dönemin kendi talebi stokta kaç dönem bekler?',
          },
          {
            ans: 0, tol: 1e-6, show: '0', aria: 'Dönem 2 tutma maliyeti',
            traps: [trap(0, h * d2, 0.01, 'Üretim döneminin kendi talebi için tutma maliyeti oluşmaz.')].filter(Boolean),
            hint: 'Bekleme süresi 0 olduğundan tutma maliyeti de 0 olur.',
          },
        ],
        [
          'Dönem 3 (1 dönem sonra)',
          String(d3),
          {
            ans: 1, tol: 1e-6, show: '1', aria: 'Dönem 3 bekleme süresi',
            traps: [
              trap(1, 0, 0.01, 'Dönem 3 talebi Dönem 2 sonunda depoda bekler.'),
              trap(1, 2, 0.01, 'Dönem 2 üretiminden Dönem 3 talebine yalnızca 1 dönem sonu geçer.'),
            ].filter(Boolean),
            hint: 'Dönem 3 talebi kaç dönem sonu stokta bekler?',
          },
          {
            ans: h * d3, tol: 1e-6, show: dec(h * d3), aria: 'Dönem 3 tutma maliyeti',
            traps: [
              h !== 1 ? trap(h * d3, d3, 0.01, `Birim tutma maliyeti h = ${dec(h)} ile çarpmayı unuttun.`) : null,
              trap(h * d3, 2 * h * d3, 0.01, 'Dönem 3 talebi 2 değil, 1 dönem sonu bekler.'),
            ].filter(Boolean),
            hint: 'Tutma maliyeti = h · (bekleme dönemi) · talep formülüyle hesapla.',
          },
        ],
        [
          'Dönem 4 (2 dönem sonra)',
          String(d4),
          {
            ans: 2, tol: 1e-6, show: '2', aria: 'Dönem 4 bekleme süresi',
            traps: [
              trap(2, 1, 0.01, 'Dönem 4 talebi hem Dönem 2 hem Dönem 3 sonunda stokta bekler.'),
              trap(2, 3, 0.01, 'Dönem 4 talebi kendi döneminin içinde tüketilir; 3 değil 2 dönem sonu bekler.'),
            ].filter(Boolean),
            hint: 'Dönem 4 talebi Dönem 2 sonu ve Dönem 3 sonu olmak üzere kaç dönem bekler?',
          },
          {
            ans: 2 * h * d4, tol: 1e-6, show: dec(2 * h * d4), aria: 'Dönem 4 tutma maliyeti',
            traps: [
              trap(2 * h * d4, h * d4, 0.01, 'Dönem 4 talebi 1 değil 2 dönem taşınır; çarpan 2 olmalı.'),
              h !== 1 ? trap(2 * h * d4, 2 * d4, 0.01, `Birim tutma maliyeti h = ${dec(h)} ile çarpmayı unuttun.`) : null,
              trap(2 * h * d4, 3 * h * d4, 0.01, 'Bekleme süresi 3 değil, 4 − 2 = 2 dönemdir.'),
            ].filter(Boolean),
            hint: 'Tutma maliyeti = h · (bekleme dönemi) · talep formülüyle hesapla.',
          },
        ],
      ],
      hint: 'Dönem t üretiminden m dönem sonraki talep (d_{t+m}) tam m dönem sonu stokta bekler; tutma maliyeti h · m · d_{t+m}.',
    };
  }

  function step4Specs(M) {
    // ① c_{2,1} (dönem 2 ve 3), ② c_{1,2} (dönem 1, 2 ve 3)
    const c21 = M.ww.cand[2][1].c;
    const h21 = M.h * c21.hold;
    const c12 = M.ww.cand[1][2].c;
    const h12 = M.h * c12.hold;
    const wrongMult12 = M.K + c12.var + M.h * (M.d[1] + M.d[2]);
    return [
      {
        label: `① <b>c<sub>21</sub></b> (Dönem 2 üretimi, dönem 2–3 taleplerini karşılar: d<sub>2</sub> = ${M.d[1]}, d<sub>3</sub> = ${M.d[2]}) =`,
        aria: 'c21 maliyeti',
        ans: c21.v,
        tol: 1e-6,
        show: dec(c21.v),
        sol: `K + c(d₂ + d₃) + h·d₃ = ${dec(M.K)} + ${dec(M.c)}·(${M.d[1]} + ${M.d[2]}) + ${dec(M.h)}·${M.d[2]} = ${dec(M.K)} + ${dec(c21.var)} + ${dec(h21)} = ${dec(c21.v)}`,
        ok: `c₂₁ = ${dec(c21.v)}.`,
        hint: `K + c·(d₂ + d₃) + h·(1·d₃) topla (d₂ aynı dönemde tüketildiği için tutulmaz).`,
        traps: [
          trap(c21.v, c21.v - M.K, 0.01, 'Sabit kurulum (setup) maliyeti K değerini eklemeyi unuttun.'),
          trap(c21.v, c21.v - c21.var, 0.01, 'Değişken üretim maliyeti c·(d₂ + d₃) terimini eklemeyi unuttun.'),
          trap(c21.v, c21.v - h21, 0.01, 'Dönem 3 talebinin 1 dönemlik tutma maliyetini (h·d₃) eklemeyi unuttun.'),
          trap(c21.v, c21.v + M.h * M.d[1], 0.01, 'Dönem 2 talebi aynı dönemde tüketilir; ona tutma maliyeti uygulanmaz.'),
        ].filter(Boolean),
      },
      {
        label: `② <b>c<sub>12</sub></b> (Dönem 1 üretimi, dönem 1–3 taleplerini karşılar: d<sub>1</sub> = ${M.d[0]}, d<sub>2</sub> = ${M.d[1]}, d<sub>3</sub> = ${M.d[2]}) =`,
        aria: 'c12 maliyeti',
        ans: c12.v,
        tol: 1e-6,
        show: dec(c12.v),
        sol: `K + c(${c12.q}) + h(d₂ + 2·d₃) = ${dec(M.K)} + ${dec(c12.var)} + ${dec(h12)} = ${dec(c12.v)}`,
        ok: `c₁₂ = ${dec(c12.v)}.`,
        hint: `K + c·(d₁ + d₂ + d₃) + h·(1·d₂ + 2·d₃) topla; d₃ iki dönem beklediği için 2 ile çarpılır.`,
        traps: [
          trap(c12.v, wrongMult12, 0.01, 'd₃ iki dönem sonu stokta bekler; tutma çarpanı 1 değil 2 olmalı.'),
          trap(c12.v, c12.v - M.K, 0.01, 'Sabit kurulum (setup) maliyeti K değerini eklemeyi unuttun.'),
          trap(c12.v, c12.v - c12.var, 0.01, 'Değişken üretim maliyeti c·(d₁ + d₂ + d₃) terimini eklemeyi unuttun.'),
          trap(c12.v, c12.v - h12, 0.01, 'Tutma maliyetini h·(d₂ + 2·d₃) eklemeyi unuttun.'),
          trap(c12.v, c12.v + M.h * M.d[0], 0.01, 'Dönem 1 talebi (d₁) dönem 1 içinde tüketilir; tutma maliyetine girmez.'),
        ].filter(Boolean),
      },
    ];
  }

  function wwCandCell(M, t, o) {
    const fut = M.ww.f[t + o.j + 1];
    const hCost = M.h * o.c.hold;
    const traps = [
      fut > 0 ? trap(o.v, o.c.v, 0.01, `Yalnız c<sub>${t}${o.j}</sub> maliyetini yazdın; kalan dönemler için f<sub>${t + o.j + 1}</sub> eklenmeli.`) : null,
      trap(o.v, o.v - M.K, 0.01, 'Sabit kurulum maliyeti K değerini eklemeyi unuttun.'),
      hCost > 0 ? trap(o.v, o.v - hCost, 0.01, 'Taşınan taleplerin tutma maliyetini eklemeyi unuttun.') : null,
      trap(o.v, o.v - o.c.var, 0.01, 'Değişken üretim maliyetini c·q eklemeyi unuttun (ders notunda f<sub>t</sub> toplam maliyeti tutar).'),
    ].filter(Boolean);
    return {
      ans: o.v,
      tol: 1e-6,
      show: dec(o.v),
      aria: `f${t} için j=${o.j} aday toplam maliyeti`,
      traps,
      hint: `c<sub>${t}${o.j}</sub> + f<sub>${t + o.j + 1}</sub> toplamını yeniden hesapla.`,
    };
  }

  function wwTableA(M) {
    // f5 (1 satır) ve f4 (2 satır)
    const o5 = M.ww.cand[5][0];
    const o40 = M.ww.cand[4][0];
    const o41 = M.ww.cand[4][1];
    return {
      head: ['Alt problem', 'Kapsanan dönemler', 'q', 'Sonraki', 'c<sub>tj</sub> + f<sub>t+j+1</sub>'],
      rows: [
        ['<b>f<sub>5</sub></b> (j = 0)', '5', String(o5.c.q), 'f<sub>6</sub> = 0', wwCandCell(M, 5, o5)],
        ['<b>f<sub>4</sub></b> (j = 0)', '4', String(o40.c.q), 'f<sub>5</sub>', wwCandCell(M, 4, o40)],
        ['<b>f<sub>4</sub></b> (j = 1)', '4–5', String(o41.c.q), 'f<sub>6</sub> = 0', wwCandCell(M, 4, o41)],
      ],
      hint: `Önce f₅ = K + c·d₅ + f₆ değerini bul, sonra f₄ satırlarında f₅ ve f₆ = 0 kullan.`,
    };
  }

  function wwTableStage(M, t, showCtj) {
    const cands = M.ww.cand[t];
    if (showCtj) {
      return {
        head: ['j', 'Kapsanan', 'c<sub>tj</sub>', 'f<sub>t+j+1</sub>', 'c<sub>tj</sub> + f<sub>t+j+1</sub>'],
        rows: cands.map((o) => [
          String(o.j),
          perSpan(t, t + o.j),
          dec(o.c.v),
          `f<sub>${t + o.j + 1}</sub> = ${dec(M.ww.f[t + o.j + 1])}`,
          wwCandCell(M, t, o),
        ]),
        hint: `Her satırda c<sub>${t}j</sub> ile sonraki sıfır-stok dönemi maliyeti f<sub>${t}+j+1</sub> değerini topla.`,
      };
    }
    return {
      head: ['j', 'Kapsanan', 'q', 'f<sub>t+j+1</sub>', 'c<sub>tj</sub> + f<sub>t+j+1</sub>'],
      rows: cands.map((o) => [
        String(o.j),
        perSpan(t, t + o.j),
        String(o.c.q),
        `f<sub>${t + o.j + 1}</sub> = ${dec(M.ww.f[t + o.j + 1])}`,
        wwCandCell(M, t, o),
      ]),
      hint: `Her satırda K + c·q + h·(tutma) + f<sub>${t}+j+1</sub> topla.`,
    };
  }

  function traceTable(M) {
    return {
      head: ['Dönem t', 'Talep d<sub>t</sub>', 'Optimal üretim x<sub>t</sub>'],
      rows: M.d.map((dt, k) => {
        const t = k + 1;
        const xVal = M.ww.x[k];
        const isSetup = M.optMask[k];
        const traps = [];
        if (!isSetup) {
          traps.push(trap(0, dt, 0.01, 'Bu dönemin talebi önceki bir üretim partisinde karşılandı; burada üretim yapılmaz.'));
        } else if (xVal !== dt) {
          traps.push(trap(xVal, dt, 0.01, `f<sub>${t}</sub> optimal kararı birden fazla dönemi kapsıyor; kapsanan talepleri topla.`));
        }
        return [
          `Dönem ${t}`,
          String(dt),
          {
            ans: xVal,
            tol: 1e-6,
            show: String(xVal),
            aria: `Dönem ${t} optimal üretim x${t}`,
            traps: traps.filter(Boolean),
            hint: isSetup
              ? `f<sub>${t}</sub> kararının kapsadığı dönemlerin taleplerini topla.`
              : `Önceki üretim bu dönemi de kapsadığı için x<sub>${t}</sub> = 0.`,
          },
        ];
      }),
      hint: 'f₁ kararından başla: kapsanan dönemlerin taleplerini topla, aradaki dönemlere 0 yaz, sonraki sıfır-stok dönemine atla.',
    };
  }

  function smCycleTable(M, ci) {
    const cy = M.sm.cycles[ci];
    const s = cy.s;
    const rows = cy.rows.map((row, idx) => {
      const span = perSpan(s, s + row.k - 1);
      if (idx === 0 && cy.rows.length > 1) {
        return [String(row.k), span, dec(row.tc), dec(row.ac)];
      }
      const q = sum(M.d.slice(s - 1, s - 1 + row.k));
      const tolAc = row.nice2 ? 1e-4 : 0.02;
      const showAc = row.nice2 ? dec(row.ac, 2) : f2(row.ac);
      const tcTraps = [
        trap(row.tc, row.tc + M.c * q, 0.01, 'Silver-Meal hesabında değişken üretim maliyeti (c·q) eklenmez: TC(t) = K + HC(t).'),
        row.hc > 0 ? trap(row.tc, row.hc, 0.01, 'Sabit kurulum maliyeti K değerini TC(t) toplamına eklemeyi unuttun.') : null,
        row.k >= 3 ? trap(row.tc, M.K + M.h * sum(M.d.slice(s, s + row.k - 1)), 0.01, 'Tutma çarpanları sırayla 1, 2, 3, … artar; her dönemi 1 ile çarpma.') : null,
      ].filter(Boolean);
      const acTraps = [
        trap(row.ac, row.tc, 0.05, `Ortalama maliyet için TC(${row.k}) toplamını dönem sayısı ${row.k} değerine bölmelisin.`),
        trap(row.ac, row.tc / q, 0.05, 'Silver-Meal toplam birim sayısına değil, kapsanan dönem sayısına (t) böler.'),
        trap(row.ac, (row.tc + M.c * q) / row.k, 0.05, 'Silver-Meal formülünde değişken maliyet c·q yer almaz.'),
      ].filter(Boolean);
      return [
        String(row.k),
        span,
        {
          ans: row.tc,
          tol: 1e-6,
          show: dec(row.tc),
          aria: `Tur ${ci + 1}, t=${row.k} için TC`,
          traps: tcTraps,
          hint: `TC(${row.k}) = K + HC(${row.k}); değişken maliyet c eklenmez.`,
        },
        {
          ans: row.ac,
          tol: tolAc,
          show: showAc,
          aria: `Tur ${ci + 1}, t=${row.k} için AC`,
          traps: acTraps,
          hint: `AC(${row.k}) = TC(${row.k}) ÷ ${row.k}${row.nice2 ? '' : ' (2 ondalığa yuvarla)'}.`,
        },
      ];
    });
    return {
      head: ['t', 'Kapsanan', 'TC(t) = K + HC(t)', 'AC(t) = TC(t) ÷ t'],
      rows,
      hint: 'TC(t) = K + HC(t) (değişken maliyet yok) ve AC(t) = TC(t) ÷ t hesapla.',
    };
  }

  function smCycleXSpec(M, ci) {
    const cy = M.sm.cycles[ci];
    const s = cy.s;
    const tstar = cy.tstar;
    const q = cy.q;
    const traps = [];
    if (tstar > 1) {
      traps.push(trap(q, M.d[s - 1], 0.01, 'AC değeri t = 2 aşamasında düştü; yalnızca tek dönem üretmek yerine minimum AC veren t* dönemini kapsa.'));
    }
    if (!cy.stoppedByEnd && s - 1 + tstar < M.T) {
      const qNext = sum(M.d.slice(s - 1, s + tstar));
      traps.push(trap(q, qNext, 0.01, 'AC arttığı anda durulur; artışa yol açan son dönemi üretim partisine katma.'));
    }
    const stopReason = cy.stoppedByEnd
      ? (cy.rows.length === 1 ? 'son dönem olduğu için yalnız kendi talebi üretilir' : 'dönemler bittiği ve AC artmadığı için kalan tüm dönemler kapatılır')
      : `AC(${tstar + 1}) > AC(${tstar}) olduğundan t* = ${tstar} seçilir`;
    return {
      label: `Tur ${ci + 1} kararı · Dönem ${s} üretim miktarı <b>x<sub>${s}</sub></b> =`,
      aria: `Tur ${ci + 1} Dönem ${s} üretim miktarı`,
      ans: q,
      tol: 1e-6,
      show: String(q),
      sol: `${stopReason} ⇒ dönem ${perSpan(s, s + tstar - 1)} için x<sub>${s}</sub> = ${q}.`,
      ok: `x<sub>${s}</sub> = ${q} (t* = ${tstar}, dönem ${perSpan(s, s + tstar - 1)}).`,
      hint: 'AC ilk kez arttığında bir önceki t* değerinde dur ve kapsanan dönem taleplerini topla.',
      traps: traps.filter(Boolean),
    };
  }

  // Adım 8B (Sıra sende — 4 dönemlik problem) tabloları
  function turnWwTable(U) {
    return {
      head: ['Dönem t', 'Talep d<sub>t</sub>', 'f<sub>t</sub> (c dahil)'],
      rows: [4, 3, 2, 1].map((t) => {
        const val = U.ww.f[t];
        const c0 = U.ww.cand[t][0];
        const traps = [
          trap(val, val - U.c * sum(U.d.slice(t - 1)), 0.01, 'Bu tabloda ders notundaki gibi değişken maliyet (c·q) dahildir.'),
          c0.v !== val ? trap(val, c0.v, 0.01, `Yalnızca dönem ${t} için üretmek burada en ucuzu değil; tüm j = 0, …, ${U.T - t} seçeneklerini karşılaştır.`) : null,
        ].filter(Boolean);
        return [
          `<b>f<sub>${t}</sub></b>`,
          String(U.d[t - 1]),
          {
            ans: val,
            tol: 1e-6,
            show: dec(val),
            aria: `Sıra sende f${t}`,
            traps,
            hint: `f<sub>${t}</sub> = min<sub>j=0..${U.T - t}</sub> { c<sub>${t}j</sub> + f<sub>${t}+j+1</sub> } (f<sub>5</sub> = 0).`,
          },
        ];
      }),
      hint: 'f₅ = 0 ile başla; f₄ → f₃ → f₂ → f₁ sırasıyla her t için tüm j seçeneklerinin en küçüğünü yaz.',
    };
  }

  function turnPlanTable(U) {
    return {
      head: ['x<sub>1</sub>', 'x<sub>2</sub>', 'x<sub>3</sub>', 'x<sub>4</sub>', 'Setup + tutma (c hariç)'],
      rows: [[
        ...U.ww.x.map((v, k) => ({
          ans: v,
          tol: 1e-6,
          show: String(v),
          aria: `Sıra sende optimal x${k + 1}`,
          traps: [
            v === 0 ? trap(0, U.d[k], 0.01, `Dönem ${k + 1} talebi önceki bir üretimle karşılandı; üretim 0 olmalı.`) : null,
            v > 0 && v !== U.d[k] ? trap(v, U.d[k], 0.01, `f<sub>${k + 1}</sub> kararı birden fazla dönemi kapsıyor; talepleri topla.`) : null,
          ].filter(Boolean),
          hint: `f₁ kararından başlayarak ileriye doğru x<sub>${k + 1}</sub> değerini oku.`,
        })),
        {
          ans: U.ww.zNoVar,
          tol: 1e-6,
          show: dec(U.ww.zNoVar),
          aria: 'Sıra sende setup + tutma maliyeti',
          traps: [
            trap(U.ww.zNoVar, U.ww.z, 0.01, 'Bu toplam f₁ (değişken maliyet dahil); c·Σd değerini çıkar.'),
          ].filter(Boolean),
          hint: 'Toplam f₁ maliyetinden sabit değişken maliyeti (c · Σd) çıkar.',
        },
      ]],
      hint: 'İleriye doğru x₁…x₄ planını yaz ve c·Σd çıkararak setup + tutma toplamını bul.',
    };
  }

  function turnSmTable(U) {
    const cy = U.sm.cycles[0];
    return {
      head: ['t', 'Kapsanan', 'TC(t) = K + HC(t)', 'AC(t) = TC(t) ÷ t'],
      rows: cy.rows.map((row, idx) => {
        if (idx === 0) return ['1', '1', dec(row.tc), dec(row.ac)];
        const q = sum(U.d.slice(0, row.k));
        return [
          String(row.k),
          perSpan(1, row.k),
          {
            ans: row.tc,
            tol: 1e-6,
            show: dec(row.tc),
            aria: `Sıra sende SM TC(${row.k})`,
            traps: [
              trap(row.tc, row.tc + U.c * q, 0.01, 'Silver-Meal hesabında değişken maliyet (c·q) eklenmez.'),
            ].filter(Boolean),
            hint: `TC(${row.k}) = K + HC(${row.k}).`,
          },
          {
            ans: row.ac,
            tol: 1e-4,
            show: dec(row.ac, 2),
            aria: `Sıra sende SM AC(${row.k})`,
            traps: [
              trap(row.ac, row.tc, 0.05, `TC(${row.k}) toplamını dönem sayısı ${row.k} değerine böl.`),
              trap(row.ac, row.tc / q, 0.05, 'Toplam birime değil, dönem sayısına (t) böl.'),
            ].filter(Boolean),
            hint: `AC(${row.k}) = TC(${row.k}) ÷ ${row.k}.`,
          },
        ];
      }),
      hint: 'Dönem 1 için Silver-Meal TC(t) ve AC(t) değerlerini AC artana kadar hesapla.',
    };
  }

  // ------------------------------------------------------------------ Adım 9: Tuzak testi (5 MCQ)
  function genQuiz(r, rs, def) {
    // 1) Silver-Meal AC'de değişken maliyet c yok
    const K1 = def ? 40 : r.pick([30, 40, 50, 60]);
    const c1 = def ? 5 : r.int(2, 6);
    const h1 = def ? 1 : r.pick([1, 2]);
    const d1a = def ? 20 : r.pick([10, 20, 30]);
    const d1b = def ? 20 : r.pick([10, 20, 30]);
    const tc1 = K1 + h1 * d1b;
    const ac1 = tc1 / 2;
    const withVar = (tc1 + c1 * (d1a + d1b)) / 2;
    const noDiv = tc1;
    const byUnits = r2(tc1 / (d1a + d1b));
    const opts1 = [dec(ac1, 2)];
    const why1 = {};
    const add1 = (val, w) => { const s = dec(val, 2); if (!opts1.includes(s)) { why1[opts1.length] = w; opts1.push(s); } };
    add1(withVar, 'Silver-Meal formülüne değişken üretim maliyeti c·(d₁ + d₂) eklenmez; yalnızca kurulum + tutma kullanılır.');
    add1(noDiv, 'Bu toplam maliyet TC(2); ortalama maliyet AC(2) için dönem sayısı 2 ile bölmeyi unuttun.');
    add1(byUnits, 'TC(2) toplamı birim sayısına (d₁ + d₂) değil, kapsanan dönem sayısına (t = 2) bölünür.');
    if (opts1.length < 4) add1(ac1 + K1, 'Kurulum maliyeti K yalnızca bir kez ödenir.');

    const q1 = mcq(rs,
      `Silver-Meal uygularken <b>K = ${K1}</b>, birim maliyet <b>c = ${c1}</b>, tutma <b>h = ${h1}</b> ve talepler <b>d<sub>1</sub> = ${d1a}, d<sub>2</sub> = ${d1b}</b>. Dönem 1'de iki dönemlik üretim için <b>AC(2)</b> kaçtır?`,
      opts1,
      0,
      `Değişken maliyet c ihmal edilir: TC(2) = K + h·d<sub>2</sub> = ${K1} + ${h1}·${d1b} = ${tc1}, AC(2) = ${tc1} ÷ 2 = <b>${dec(ac1, 2)}</b>.`,
      why1,
      { optw: 130 });

    // 2) Silver-Meal böleni t (dönem sayısı) ve durma kuralı
    const q2Cases = [
      { tc: 90, D: 90 },
      { tc: 60, D: 120 },
      { tc: 120, D: 120 },
    ];
    const c2p = def ? q2Cases[0] : r.pick(q2Cases);
    const tc2 = c2p.tc;
    const D2 = c2p.D;
    const ac2 = tc2 / 3;
    const q2 = mcq(rs,
      `Bir Silver-Meal döngüsünde 3 dönemlik toplam kurulum + tutma maliyeti <b>TC(3) = ${tc2}</b>, toplam talep <b>d<sub>1</sub> + d<sub>2</sub> + d<sub>3</sub> = ${D2}</b> birim. <b>AC(3)</b> nasıl hesaplanır?`,
      [
        `TC(3) ÷ 3 = ${dec(ac2, 2)} (kapsanan dönem sayısına bölünür)`,
        `TC(3) ÷ ${D2} = ${dec(tc2 / D2, 2)} (toplam talep birimine bölünür)`,
        `TC(3) = ${tc2} (bölme yapılmaz)`,
        `TC(3) ÷ 2 = ${dec(tc2 / 2, 2)} (yalnızca stok tutulan dönem sayısına bölünür)`,
      ],
      0,
      `Silver-Meal dönem başına ortalama maliyeti minimize eder: <b>AC(t) = TC(t) ÷ t</b>. Kapsanan dönem sayısı t = 3 olduğu için ${tc2} ÷ 3 = <b>${dec(ac2, 2)}</b>.`,
      {
        1: `AC(t) birim başına değil, <b>dönem başına</b> ortalama maliyettir; bölen birim sayısı değil t = 3 olmalı.`,
        2: `TC(t) dönem sayısı arttıkça büyür; farklı t değerlerini karşılaştırmak için t ile bölmek gerekir.`,
        3: `Kurulum maliyeti K, üretimin yapıldığı dönem dahil tüm t = 3 döneme yayılır.`,
      });

    // 3) h'nin dönem çarpanı (1, 2, 3...)
    const h3 = def ? 1 : r.pick([1, 2]);
    const d31 = def ? 40 : r.pick([20, 30, 40]);
    const d32 = def ? 60 : r.pick([20, 40, 50]);
    const d33 = def ? 10 : r.pick([10, 15, 20]);
    const d34 = def ? 20 : r.pick([10, 20, 25]);
    const holdRight = h3 * (d32 + 2 * d33 + 3 * d34);
    const holdAll1 = h3 * (d32 + d33 + d34);
    const holdWithD1 = h3 * (d31 + 2 * d32 + 3 * d33 + 4 * d34);
    const holdShift = h3 * (d31 + d32 + 2 * d33 + 3 * d34);
    const opts3 = [dec(holdRight)];
    const why3 = {};
    const add3 = (val, w) => { const s = dec(val); if (!opts3.includes(s)) { why3[opts3.length] = w; opts3.push(s); } };
    add3(holdAll1, 'Her gelecek dönemi 1 ile çarptın: d₃ iki dönem, d₄ üç dönem stokta bekler.');
    add3(holdWithD1, 'Üretim döneminin kendi talebi (d₁) stokta beklemez; çarpanlar d₂ için 1, d₃ için 2, d₄ için 3 olur.');
    add3(holdShift, 'd₁ aynı dönemde tüketildiği için tutma maliyetine girmez.');
    if (opts3.length < 4) add3(holdRight + h3 * d34, 'd₄ dört değil üç dönem sonu stokta bekler (4 − 1 = 3).');

    const q3 = mcq(rs,
      `Talepler <b>d<sub>1</sub> = ${d31}, d<sub>2</sub> = ${d32}, d<sub>3</sub> = ${d33}, d<sub>4</sub> = ${d34}</b> ve birim tutma maliyeti <b>h = ${h3}</b>. Dönem 1 üretiminde dört dönemin tüm talebi üretilirse <b>toplam tutma maliyeti</b> kaçtır?`,
      opts3,
      0,
      `d<sub>1</sub> aynı dönemde tüketilir (çarpan 0); d<sub>2</sub> 1 dönem, d<sub>3</sub> 2 dönem, d<sub>4</sub> 3 dönem bekler ⇒ ${h3} · (${d32} + 2·${d33} + 3·${d34}) = <b>${dec(holdRight)}</b>.`,
      why3,
      { optw: 130 });

    // 4) WW optimal vs SM heuristic
    const q4 = mcq(rs,
      `Kapasitesiz dinamik parti büyüklüğü (dynamic lot-size) modelinde <b>Wagner-Whitin</b> ile <b>Silver-Meal</b> arasındaki temel fark hangisidir?`,
      [
        `Wagner-Whitin her zaman kesin optimumu verir; Silver-Meal daha az hesap yapan ama optimalite garantisi olmayan bir sezgisel (heuristic) yöntemdir`,
        `Silver-Meal her zaman kesin optimumu verir; Wagner-Whitin yaklaşık çözümdür`,
        `İki yöntem de her zaman aynı planı üretir, yalnızca hesap yönü farklıdır`,
        `Wagner-Whitin kapasite ve depo üst sınırı olan 6.4 modelini de doğrudan çözer`,
      ],
      0,
      `Wagner-Whitin geriye doğru dinamik programlamayla kesin optimumu garanti eder. Silver-Meal ise ileriye doğru yerel AC(t) minimumunda duran bir sezgiseldir (çoğu problemde optimalin %1'i içinde kalır ama garanti etmez).`,
      {
        1: `Tam tersi: kesin optimumu garanti eden Wagner-Whitin algoritmasıdır; Silver-Meal bir sezgiseldir.`,
        2: `Örnek 6.14'te aynı planı verseler de Adım 8'de gördüğün gibi Silver-Meal optimumu kaçırabilir.`,
        3: `Wagner-Whitin'in Lemma 1–2 basitleştirmesi kapasitesiz model içindir; 6.4'teki gibi katı üretim/depo sınırı varsa standart DP gerekir.`,
      });

    // 5) Lemma 1 ve 2 (sıfır stok ve tam dönem talebi)
    const q5 = mcq(rs,
      `Başlangıç stoğu i<sub>0</sub> = 0 olan kapasitesiz lot-size modelinde <b>Lemma 1 ve Lemma 2</b> birlikte hangi sonucu verir?`,
      [
        `Üretim yalnızca dönem başı stok sıfırken yapılır ve bir ya da daha fazla ardışık dönemin talebini tam olarak kapatır`,
        `Her dönemde en az bir birim üretim yapmak optimaldir`,
        `Dönem başı stok dönem talebinden büyük olsa bile kurulum maliyetini bölmek için üretim yapılabilir`,
        `Üretim miktarı daima yalnızca o dönemin talebine (d<sub>t</sub>) eşit olmalıdır`,
      ],
      0,
      `Lemma 1 üretimin tam olarak d<sub>t</sub> + … + d<sub>t+j</sub> kadar olduğunu, Lemma 2 ise i<sub>t−1</sub> &lt; d<sub>t</sub> koşulunu söyler. Başlangıç stoğu 0 ile birleşince üretim yalnızca stok sıfırlandığında başlar.`,
      {
        1: `Birden fazla dönemi tek kurulumla kapatmak (aradaki dönemlerde x = 0 bırakmak) sıkça daha ucuzdur.`,
        2: `Lemma 2 bunu dışlar: stok dönem talebine yetiyorsa (i<sub>t−1</sub> ≥ d<sub>t</sub>) yeni kurulum ödemek gereksizdir.`,
        3: `Kurulum maliyeti K büyükse birden fazla dönemin talebini birleştirip üretmek daha ucuz olabilir.`,
      });

    return [q1, q2, q3, q4, q5];
  }

  // ------------------------------------------------------------------ scenario(seed)
  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;
    const main = def ? wrapProblem(drill().NOTES, true, false) : genMain(r);
    const failEx = def ? failSeed0() : genFail(r);
    const turn = def ? turnSeed0() : genTurn(r);
    return {
      seed,
      def,
      main,
      failEx,
      turn,
      s2Mcq: step2Mcq(main, rs),
      s3Mcq: step3Mcq(main, rs),
      f4Mcq: wwChoiceMcq(main, 4, rs),
      f1Mcq: wwChoiceMcq(main, 1, rs),
      s6Mcq: step6Mcq(main, rs),
      s8FailMcq: step8FailMcq(failEx, rs),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Parti sezgisi', sc: true, nt: true },
    { t: 'Lemma 1 ve 2', sc: true, nt: true },
    { t: 'Neden kolaylaşır', sc: true, nt: true },
    { t: 'Parti maliyeti', sc: true, nt: true },
    { t: 'Wagner-Whitin', sc: true, nt: true },
    { t: 'İleri izleme', sc: true, nt: true },
    { t: 'Silver-Meal', sc: true, nt: true },
    { t: 'Ayrım ve sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .ls-toggles { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin: 10px 0; }
    .ls-tog { text-align: left; padding: 8px 10px; border-radius: 9px; border: 1.5px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; font: inherit; }
    .ls-tog:hover:not(:disabled) { border-color: var(--acc); }
    .ls-tog.on { border-color: var(--c-conf); background: var(--acc-soft); }
    .ls-tog:disabled { cursor: default; opacity: 0.92; }
    .ls-tog .t-hd { font-weight: 700; font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
    .ls-tog .t-sub { font: 12px var(--mono); color: var(--muted); margin-top: 2px; }
    .ls-ref { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .ls-ref span { font: 600 12.5px var(--mono); padding: 3px 9px; border-radius: 999px; background: var(--acc-soft); color: var(--ink); border: 1px solid var(--line); }
    .ls-formula { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 4px 6px; font-size: 19px; white-space: normal; line-height: 1.7; }
    .ls-partbox { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; margin-top: 8px; font-size: 14px; }
    .ls-warn { border-left: 4px solid var(--warn); background: var(--warn-soft); padding: 8px 12px; border-radius: 0 8px 8px 0; margin: 10px 0; font-size: 13.5px; }
    .ls-tag { display: inline-block; font: 700 11px var(--mono); padding: 1px 6px; border-radius: 999px; background: var(--good-soft); color: var(--good); }
    .ls-tag.skip { background: var(--code); color: var(--muted); }
    .ls-tbl-hi { background: var(--good-soft); font-weight: 700; color: var(--good); }
    .ls-grid-cmp { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; margin: 10px 0; }
    .ls-cmp-card { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; }
    .ls-cmp-card.win { border-color: var(--good); }
    .ls-cmp-card.lose { border-color: var(--warn); }
  `;

  function paramBanner(P) {
    return `<div class="w-quote">Talepler: ${P.d.map((v, k) => `<b>d<sub>${k + 1}</sub> = ${v}</b>`).join(', ')} (Σd = ${P.totalD}) · Kurulum <b>K = ${dec(P.K)}</b>, birim <b>c = ${dec(P.c)}</b>, tutma <b>h = ${dec(P.h)}</b> · Başlangıç stoğu <b>i<sub>0</sub> = 0</b>.</div>`;
  }

  /* ---------------- 1 · Parti büyüklüğü sezgisi */
  function s1(el, sc) {
    const M = sc.main;
    let mask = Array(M.T).fill(true);

    el.innerHTML = `${kick('Sezgi · Parti büyüklüğü dengesi')}<h2>Hangi dönemlerde üretim açmalı?</h2>
    <p>Her üretim açılışında sabit <b>K = ${dec(M.K)}</b> kurulum (setup) ödersin. Bir dönemde sonraki dönemlerin talebini de üretirsen kurulumdan kurtulursun ama taşınan her birim dönem başına <b>h = ${dec(M.h)}</b> tutma (holding) maliyeti yaratır. Dönem 2–${M.T} düğmelerine tıklayarak toplam maliyeti <b>${dec(M.ww.z)}</b> düzeyine indir.</p>
    ${paramBanner(M)}
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c1" viewBox="0 0 680 236" role="img" aria-label="Dönemlere göre üretim ve dönem sonu stok çubuk grafiği"></svg></div>
      <div class="ls-toggles" id="tg1">
        ${M.d.map((d, k) => `<button type="button" class="ls-tog on" data-k="${k}" ${k === 0 ? 'disabled' : ''}>
          <div class="t-hd"><span>Dönem ${k + 1}</span><span class="ls-tag" id="tag1_${k}">${k === 0 ? 'zorunlu' : 'üret'}</span></div>
          <div class="t-sub" id="sub1_${k}">d${subs(k + 1)} = ${d}</div>
        </button>`).join('')}
      </div>
      <div class="w-row">
        <button class="btn ghost sm" id="b1all" type="button">Her dönem üret</button>
        <button class="btn ghost sm" id="b1one" type="button">Tek seferde üret</button>
        <button class="btn ghost sm" id="b1opt" type="button">Optimal planı göster</button>
      </div>
      <div class="w-kpi" id="k1"></div>
      <div class="w-fb" id="fb1"></div>
    </div>
    <div class="w-callout"><b>Dikkat:</b> Hangi dönemlerde üretim açarsan aç, <b>değişken maliyet (c · Σd = ${dec(M.varTotal)})</b> hiç değişmiyor. Yarış yalnız <b>kurulum</b> ile <b>tutma</b> maliyeti arasında!</div>`;

    const svgEl = $(el, '#c1');

    function draw() {
      const ev = evalSchedule(M, mask);
      const H = 236;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const L = 36, Rt = 12, T = 28, B = 48;
      const plotW = W - L - Rt;
      const plotH = H - T - B;
      const maxVal = Math.max(M.totalD, 10);
      const stepY = maxVal <= 80 ? 20 : maxVal <= 160 ? 40 : 50;
      const ceilY = Math.ceil(maxVal / stepY) * stepY;
      const colW = plotW / M.T;
      const Y = (v) => T + plotH - (clamp(v, 0, ceilY) / ceilY) * plotH;

      let g = '';
      for (let v = 0; v <= ceilY; v += stepY) {
        const y = Y(v);
        g += `<line x1="${L}" y1="${y.toFixed(1)}" x2="${W - Rt}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${v}</text>`;
      }

      const gap = narrow ? 3 : 7;
      const barW = narrow ? Math.min(20, (colW - 10 - gap) / 2) : Math.min(36, (colW - 28 - gap) / 2);

      M.d.forEach((d, idx) => {
        const cx = L + colW * (idx + 0.5);
        const xP = cx - barW - gap / 2;
        const xI = cx + gap / 2;
        const xv = ev.x[idx];
        const iv = ev.inv[idx];

        const yP = Y(xv);
        const hP = Y(0) - yP;
        if (hP > 0) {
          g += `<rect x="${xP.toFixed(1)}" y="${yP.toFixed(1)}" width="${barW.toFixed(1)}" height="${hP.toFixed(1)}" rx="3" fill="var(--c-conf)" opacity="0.85"/>`;
        } else {
          g += `<line x1="${xP.toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${(xP + barW).toFixed(1)}" y2="${Y(0).toFixed(1)}" stroke="var(--good)" stroke-width="3"/>`;
        }
        const yI = Y(iv);
        const hI = Y(0) - yI;
        if (hI > 0) {
          g += `<rect x="${xI.toFixed(1)}" y="${yI.toFixed(1)}" width="${barW.toFixed(1)}" height="${hI.toFixed(1)}" rx="3" fill="var(--c-var)" opacity="0.85"/>`;
        }

        // Üst etiketler (çakışmayı önle: dar ekranda yalnız pozitif çubukları veya kısa sayıyı yaz)
        const lblP = narrow ? String(xv) : `x=${xv}`;
        const lblI = narrow ? (iv > 0 ? String(iv) : '') : (iv > 0 ? `i=${iv}` : '');
        const xLblP = xP + barW / 2;
        const xLblI = xI + barW / 2;
        const yLblP = Math.max(T + 11, yP - 5);
        const yLblI = Math.max(T + 11, yI - 5);
        if (lblI && Math.abs(yLblP - yLblI) < 14 && (xLblI - xLblP) < (narrow ? 24 : 38)) {
          // Aynı yükseklikte yan yana çakışmasın: sağdakini biraz yukarı al
          g += `<text x="${xLblP.toFixed(1)}" y="${yLblP.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:11px">${lblP}</text>`;
          g += `<text x="${xLblI.toFixed(1)}" y="${Math.max(T + 11, yLblI - 13).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:11px">${lblI}</text>`;
        } else {
          g += `<text x="${xLblP.toFixed(1)}" y="${yLblP.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-conf);font-family:var(--mono);font-weight:700;font-size:11px">${lblP}</text>`;
          if (lblI) g += `<text x="${xLblI.toFixed(1)}" y="${yLblI.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--c-var);font-family:var(--mono);font-weight:700;font-size:11px">${lblI}</text>`;
        }

        g += `<text x="${cx.toFixed(1)}" y="${(H - B + 17).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:11.5px">${narrow ? `D${idx + 1}` : `Dönem ${idx + 1}`}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${(H - B + 34).toFixed(1)}" text-anchor="middle" style="fill:${xv > 0 ? 'var(--muted)' : 'var(--good)'};font-size:11px;font-weight:${xv > 0 ? 500 : 700}">d=${d}</text>`;
      });

      g += `<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W - Rt}" y2="${Y(0).toFixed(1)}" stroke="var(--ink)" stroke-width="1.4"/>`;
      g += `<text x="${L}" y="15" style="fill:var(--c-conf);font-weight:700;font-size:11.5px">■ Üretim (x)</text>`;
      g += `<text x="${L + (narrow ? 95 : 112)}" y="15" style="fill:var(--c-var);font-weight:700;font-size:11.5px">■ Dönem sonu stok (i)</text>`;
      svgEl.innerHTML = g;

      // Düğme etiketleri
      $(el, '#tg1').querySelectorAll('.ls-tog').forEach((btn) => {
        const k = +btn.dataset.k;
        const on = ev.mask[k];
        btn.classList.toggle('on', on);
        const tag = $(el, `#tag1_${k}`);
        tag.textContent = k === 0 ? 'zorunlu' : on ? 'üret' : 'atla';
        tag.className = 'ls-tag' + (on ? '' : ' skip');
        $(el, `#sub1_${k}`).textContent = `d=${M.d[k]} · x=${ev.x[k]}`;
      });

      const isOpt = ev.total === M.ww.z;
      $(el, '#k1').innerHTML = `
        <div><div class="k">Kurulum (${ev.setupCount} × K)</div><div class="v">${dec(ev.setupTotal)}</div></div>
        <div><div class="k">Değişken (c · Σd)</div><div class="v">${dec(ev.varTotal)}</div></div>
        <div><div class="k">Tutma (h · Σi)</div><div class="v">${dec(ev.holdTotal)}</div></div>
        <div><div class="k">Toplam maliyet</div><div class="v ${isOpt ? 'hi' : 'ac'}">${dec(ev.total)}</div></div>`;

      const fb = $(el, '#fb1');
      if (isOpt) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>En ucuz plana ulaştın: ${dec(M.ww.z)}</b> (setup + tutma = ${dec(M.ww.zNoVar)}; plan: ${ev.x.join(', ')}).`;
      } else {
        fb.className = 'w-fb';
        fb.innerHTML = `Şu anki toplam <b>${dec(ev.total)}</b> (setup + tutma = ${dec(ev.noVar)}). Hedef <b>${dec(M.ww.z)}</b>: küçük talepli dönemleri bir önceki üretime katmayı dene.`;
      }
    }

    $(el, '#tg1').querySelectorAll('.ls-tog').forEach((btn) => {
      btn.onclick = () => {
        const k = +btn.dataset.k;
        if (k === 0) return;
        mask[k] = !mask[k];
        draw();
      };
    });
    $(el, '#b1all').onclick = () => { mask = Array(M.T).fill(true); draw(); };
    $(el, '#b1one').onclick = () => { mask = [true].concat(Array(M.T - 1).fill(false)); draw(); };
    $(el, '#b1opt').onclick = () => { mask = M.optMask.slice(); draw(); };
    onResize(el, draw);
    draw();
  }

  /* ---------------- 2 · Lemma 1 ve 2 */
  function s2(el, sc) {
    const M = sc.main;
    const a = M.lemmaA;
    const b = a + 1;
    const da = M.d[a - 1];
    const db = M.d[b - 1];
    let q = Math.max(1, Math.floor(db / 2));

    el.innerHTML = `${kick('Temel özellikler · İki lemma')}<h2>Kısmi üretim neden asla optimal olmaz?</h2>
    <p>Adım 1'de hep tam dönem taleplerini birleştirdik. Peki <b>Dönem ${a}</b> (d<sub>${a}</sub> = ${da}) içinde, <b>Dönem ${b}</b> talebinin (d<sub>${b}</sub> = ${db}) yalnızca bir kısmını (<b>q</b> birim) önceden üretip kalanını Dönem ${b} içinde üretsek daha ucuza gelir mi?</p>
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c2" viewBox="0 0 680 220" role="img" aria-label="Kısmi üretim miktarına göre iki dönemlik toplam maliyet grafiği"></svg></div>
      <label style="display:block;margin-top:8px;font-size:13.5px">Önceden taşınan miktar <b>q = <span id="vq2">${q}</span></b> (x<sub>${a}</sub> = ${da} + q, x<sub>${b}</sub> = ${db} − q)
        <input type="range" id="rq2" min="0" max="${db}" step="1" value="${q}" aria-label="Dönem önceden taşınan üretim miktarı q">
      </label>
      <div class="w-row">
        <button class="btn ghost sm" id="b2z" type="button">q = 0 (iki ayrı parti)</button>
        <button class="btn ghost sm" id="b2mid" type="button">Kısmi üretim dene</button>
        <button class="btn ghost sm" id="b2full" type="button">q = ${db} (tam dönem kapat)</button>
      </div>
      <div class="w-kpi" id="k2"></div>
      <div class="w-fb" id="fb2"></div>
    </div>
    <div class="w-grid2">
      <div class="w-callout"><b>Lemma 1:</b> Dönem t içinde pozitif üretim optimalse, üretim miktarı bir j ∈ {0, …, T − t} için <b>tam olarak d<sub>t</sub> + d<sub>t+1</sub> + … + d<sub>t+j</sub></b> toplamını karşılar.</div>
      <div class="w-callout"><b>Lemma 2:</b> Dönem t içinde üretim optimalse <b>i<sub>t−1</sub> &lt; d<sub>t</sub></b> (stok dönem talebine yetmiyorsa üretilir). Başlangıç stoğu 0 ile birlikte üretim yalnızca <b>stok sıfırken</b> yapılır <span class="w-note">(zero-inventory özelliği, bu ad notlarda yok)</span>.</div>
    </div>
    <div id="m2"></div>`;

    const svgEl = $(el, '#c2');

    function draw() {
      const ev = evalPartialWindow(M, a, q);
      const ev0 = evalPartialWindow(M, a, 0);
      const evFull = evalPartialWindow(M, a, db);
      const evMax = evalPartialWindow(M, a, Math.max(1, db - 1));
      $(el, '#vq2').textContent = String(q);
      $(el, '#rq2').value = String(q);

      const H = 220;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const L = 48, Rt = 24, T = 26, B = 42;
      const yMin = Math.min(ev0.total, evFull.total) - M.K * 0.45;
      const yMax = evMax.total + M.K * 0.45;
      const X = (v) => L + (v / db) * (W - L - Rt);
      const Y = (v) => H - B - ((v - yMin) / (yMax - yMin)) * (H - T - B);

      let g = hatchDef('ls-h2');
      // Kısmi üretim bölgesi (0 < q < db): taralı
      const xStart = X(0) + 2;
      const xEnd = X(db) - 2;
      g += `<rect x="${xStart.toFixed(1)}" y="${T}" width="${Math.max(4, xEnd - xStart).toFixed(1)}" height="${H - T - B}" fill="url(#ls-h2)"/>`;
      g += `<rect x="${xStart.toFixed(1)}" y="${T}" width="${Math.max(4, xEnd - xStart).toFixed(1)}" height="${H - T - B}" fill="var(--bad)" opacity="0.06"/>`;
      g += `<text x="${((xStart + xEnd) / 2).toFixed(1)}" y="${T + 16}" text-anchor="middle" class="w-halo" style="fill:var(--bad);font-weight:700;font-size:11.5px">${narrow ? 'kısmi: 2 kurulum + tutma' : 'kısmi üretim bölgesi (2 kurulum + gereksiz tutma)'}</text>`;

      // Yatay referans çizgileri (q=0 ve q=db)
      g += `<line x1="${L}" y1="${Y(ev0.total).toFixed(1)}" x2="${W - Rt}" y2="${Y(ev0.total).toFixed(1)}" stroke="var(--line)" stroke-dasharray="4 3"/>`;
      g += `<text x="${L - 6}" y="${(Y(ev0.total) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${dec(ev0.total)}</text>`;
      if (Math.abs(Y(evFull.total) - Y(ev0.total)) > 16) {
        g += `<line x1="${L}" y1="${Y(evFull.total).toFixed(1)}" x2="${W - Rt}" y2="${Y(evFull.total).toFixed(1)}" stroke="var(--good)" stroke-dasharray="4 3" opacity="0.5"/>`;
        g += `<text x="${L - 6}" y="${(Y(evFull.total) + 4).toFixed(1)}" text-anchor="end" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11px">${dec(evFull.total)}</text>`;
      }

      // Eksenler
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.2"/>`;
      g += `<text x="${X(0).toFixed(1)}" y="${H - B + 16}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">q=0</text>`;
      g += `<text x="${X(db).toFixed(1)}" y="${H - B + 16}" text-anchor="middle" style="font-family:var(--mono);font-size:11px">q=${db}</text>`;
      g += `<text x="${((X(0) + X(db)) / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="fill:var(--muted);font-size:11px">Önceden taşınan miktar q</text>`;

      // Maliyet çizgisi: (0, ev0) -> (db, ev0 + h*db) açık uç -> dikey sıçrama -> (db, evFull)
      const yTopRight = Y(ev0.total + M.h * db);
      g += `<line x1="${X(0).toFixed(1)}" y1="${Y(ev0.total).toFixed(1)}" x2="${X(db).toFixed(1)}" y2="${yTopRight.toFixed(1)}" stroke="var(--bad)" stroke-width="2.4"/>`;
      g += `<line x1="${X(db).toFixed(1)}" y1="${yTopRight.toFixed(1)}" x2="${X(db).toFixed(1)}" y2="${Y(evFull.total).toFixed(1)}" stroke="var(--good)" stroke-width="2" stroke-dasharray="4 3"/>`;
      g += `<circle cx="${X(db).toFixed(1)}" cy="${yTopRight.toFixed(1)}" r="4.5" fill="var(--card)" stroke="var(--bad)" stroke-width="2"/>`;
      g += `<circle cx="${X(0).toFixed(1)}" cy="${Y(ev0.total).toFixed(1)}" r="5" fill="var(--good)"/>`;
      g += `<circle cx="${X(db).toFixed(1)}" cy="${Y(evFull.total).toFixed(1)}" r="5.5" fill="var(--good)"/>`;

      // Kurulum düşüşü etiketi
      const yMidDrop = (yTopRight + Y(evFull.total)) / 2;
      g += `<text x="${(X(db) - 8).toFixed(1)}" y="${(yMidDrop + 4).toFixed(1)}" text-anchor="end" class="w-halo" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11.5px">−K = −${dec(M.K)}</text>`;

      // Seçili nokta
      const px = X(q), py = Y(ev.total);
      g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
      g += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${ev.partial ? 'var(--bad)' : 'var(--good)'}"/>`;
      svgEl.innerHTML = g;

      $(el, '#k2').innerHTML = `
        <div><div class="k">Üretim (x<sub>${a}</sub>, x<sub>${b}</sub>)</div><div class="v">${ev.xa}, ${ev.xb}</div></div>
        <div><div class="k">Kurulum (${ev.setups} × K)</div><div class="v">${dec(ev.setupCost)}</div></div>
        <div><div class="k">Tutma (h · q)</div><div class="v">${dec(ev.holdCost)}</div></div>
        <div><div class="k">İki dönem toplamı</div><div class="v ${ev.partial ? 'bad' : 'hi'}">${dec(ev.total)}</div></div>`;

      const fb = $(el, '#fb2');
      if (ev.partial) {
        fb.className = 'w-fb bad';
        fb.innerHTML = `✗ Kısmi üretim: Dönem ${b} hâlâ x<sub>${b}</sub> = ${ev.xb} &gt; 0 ürettiği için <b>2 kurulum</b> ödeniyor, üstelik <b>${dec(ev.holdCost)}</b> gereksiz tutma maliyeti oluşuyor. Kaydırıcıyı 0 veya ${db} ucuna çek!`;
      } else if (q === db) {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>Tam dönem kapatıldı (q = ${db}):</b> Dönem ${b} üretimi sıfırlandı (x<sub>${b}</sub> = 0) ve bir kurulum maliyeti (<b>${dec(M.K)}</b>) silindi. Toplam <b>${dec(ev.total)}</b>.`;
      } else {
        fb.className = 'w-fb ok';
        fb.innerHTML = `✓ <b>Sıfır stok sınırı (q = 0):</b> İki dönem de kendi talebini üretiyor; tutma maliyeti 0. Kısmi üretimdeki tüm ara değerlerden daha ucuz (<b>${dec(ev.total)}</b>).`;
      }
    }

    $(el, '#rq2').addEventListener('input', (e) => { q = +e.target.value; draw(); });
    $(el, '#b2z').onclick = () => { q = 0; draw(); };
    $(el, '#b2mid').onclick = () => { q = Math.max(1, Math.floor(db / 2)); draw(); };
    $(el, '#b2full').onclick = () => { q = db; draw(); };

    mountMcq($(el, '#m2'), sc.s2Mcq);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 3 · Neden kolaylaşır? (state uzayı + f_t) */
  function s3(el, sc) {
    const M = sc.main;
    const maxInv = M.totalD - M.d[0];
    let mode = 'ww';
    let activePart = 0;

    const parts = [
      `<b>f<sub>t</sub>:</b> Dönem t başına <b>sıfır stokla</b> girildiğinde t, t + 1, …, ${M.T} dönemlerinin minimum maliyeti. Stok sıfır olduğundan Dönem t içinde en az d<sub>t</sub> üretmek zorundayız.`,
      `<b>min<sub>j = 0, …, T−t</sub>:</b> Lemma 1 gereği Dönem t üretimi t, …, t + j dönemlerinin talebini tam kapatır. j = 0 yalnızca kendi dönemini, j = T − t kalan tüm dönemleri kapsar.`,
      `<b>c<sub>tj</sub>:</b> Dönem t içinde t, …, t + j taleplerini üretip taşımanın maliyeti (kurulum + değişken + tutma).`,
      `<b>f<sub>t+j+1</sub>:</b> Dönem t + j sonunda stok tam <b>sıfırlanır</b>; dolayısıyla dönem t + j + 1 başına yine sıfır stokla girilir. Sonda f<sub>${M.T + 1}</sub> = 0.`,
    ];

    el.innerHTML = `${kick('Durum uzayı · Neden kolaylaşır')}<h2>Onlarca stok seviyesi yerine yalnız “stok sıfır”</h2>
    <p>Bölüm 6.4'teki standart DP ile çözseydik, Dönem 1 üretimi d<sub>1</sub> = ${M.d[0]} ile Σd = ${M.totalD} arasında herhangi bir sayı olabilirdi; Dönem 2 başı stoğu <b>0, 1, …, ${maxInv}</b> değerlerinin tamamını alabilirdi. Wagner-Whitin ile her dönemde yalnızca <b>stok = 0</b> state'i yeterlidir.</p>
    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <b>Durum uzayı karşılaştırması</b>
        <div class="w-seg" role="group" aria-label="DP modeli seçimi">
          <button type="button" id="m3dp">Standart DP (6.4)</button>
          <button type="button" id="m3ww" class="on">Wagner-Whitin (6.8)</button>
        </div>
      </div>
      <div class="w-svgwrap" style="margin-top:8px"><svg class="w-chart" id="c3" viewBox="0 0 680 190" role="img" aria-label="Standart DP ile Wagner-Whitin durum uzayı karşılaştırması"></svg></div>
      <div class="w-note" id="n3"></div>
    </div>

    <div class="w-box">
      <p style="margin-top:0"><b>Wagner-Whitin özyinelemesi</b> (parçalara tıkla):</p>
      <div class="w-formula ls-formula" id="f3wrap">
        <span class="w-part w-acc on" data-p="0" role="button" tabindex="0">f<sub>t</sub></span>
        <span>=</span>
        <span class="w-part w-conf" data-p="1" role="button" tabindex="0">min<sub>j=0..T−t</sub></span>
        <span>{</span>
        <span class="w-part w-var" data-p="2" role="button" tabindex="0">c<sub>tj</sub></span>
        <span>+</span>
        <span class="w-part w-acc" data-p="3" role="button" tabindex="0">f<sub>t+j+1</sub></span>
        <span>},  f<sub>${M.T + 1}</sub> = 0</span>
      </div>
      <div class="ls-partbox" id="pb3">${parts[activePart]}</div>
    </div>

    <div id="q3n"></div>
    <div id="m3q"></div>`;

    const svgEl = $(el, '#c3');

    function draw() {
      const H = 190;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      let g = '';

      if (mode === 'dp') {
        const cols = [1, 2, 3, 4, 5];
        const pad = narrow ? 28 : 56;
        const span = (W - 2 * pad) / (cols.length - 1);
        const rem = [0, M.totalD - M.d[0], M.totalD - M.d[0] - M.d[1], M.d[3] + M.d[4], M.d[4]];
        const heights = [18, 114, 96, 68, 42];
        cols.forEach((t, idx) => {
          const cx = pad + idx * span;
          const bh = heights[idx];
          const bw = narrow ? 38 : 66;
          const yTop = 148 - bh;
          g += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${bw}" height="${bh}" rx="6" fill="var(--bad-soft)" stroke="var(--bad)" stroke-width="1.6"/>`;
          if (idx > 0) {
            for (let k = 1; k < 5; k++) {
              const yl = yTop + (bh * k) / 5;
              g += `<line x1="${(cx - bw / 2 + 4).toFixed(1)}" y1="${yl.toFixed(1)}" x2="${(cx + bw / 2 - 4).toFixed(1)}" y2="${yl.toFixed(1)}" stroke="var(--bad)" stroke-opacity="0.28"/>`;
            }
          }
          g += `<text x="${cx.toFixed(1)}" y="${(yTop - 7).toFixed(1)}" text-anchor="middle" style="fill:var(--bad);font-family:var(--mono);font-weight:700;font-size:11px">${idx === 0 ? 'i=0' : `0..${rem[idx]}`}</text>`;
          g += `<text x="${cx.toFixed(1)}" y="170" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:11.5px">${narrow ? `D${t}` : `Dönem ${t}`}</text>`;
        });
        g += `<text x="${(W / 2).toFixed(1)}" y="16" text-anchor="middle" style="fill:var(--bad);font-weight:700;font-size:12px">${narrow ? `Çok state (D2: 0..${maxInv})` : `Standart DP: Dönem 2 stoğu 0 … ${maxInv} (f₂(0) … f₂(${maxInv}))`}</text>`;
        $(el, '#n3').innerHTML = `Standart DP'de her dönem için onlarca stok değeri ayrı ayrı hesaplanır; kapasite sınırı olmadığında tablo hızla büyür.`;
      } else {
        const nodes = M.T + 1;
        const pad = narrow ? 22 : 44;
        const span = (W - 2 * pad) / (nodes - 1);
        const yBase = 128;
        const r = narrow ? 15 : 20;

        // Örnek geçiş yayları (t=1'den tüm olası t+j+1 düğümlerine)
        for (let dest = 1; dest < nodes; dest++) {
          const x1 = pad;
          const x2 = pad + dest * span;
          const arcH = 22 + dest * (narrow ? 14 : 18);
          g += `<path d="M${x1.toFixed(1)},${(yBase - r).toFixed(1)} Q${((x1 + x2) / 2).toFixed(1)},${(yBase - r - arcH).toFixed(1)} ${x2.toFixed(1)},${(yBase - r).toFixed(1)}" fill="none" stroke="var(--acc)" stroke-width="${dest === M.ww.jb[1] + 1 ? 2.6 : 1.3}" stroke-opacity="${dest === M.ww.jb[1] + 1 ? 0.95 : 0.45}"/>`;
        }

        for (let k = 0; k < nodes; k++) {
          const cx = pad + k * span;
          const isEnd = k === M.T;
          g += `<circle cx="${cx.toFixed(1)}" cy="${yBase}" r="${r}" fill="${isEnd ? 'var(--good-soft)' : 'var(--acc-soft)'}" stroke="${isEnd ? 'var(--good)' : 'var(--acc)'}" stroke-width="2"/>`;
          g += `<text x="${cx.toFixed(1)}" y="${yBase + 4}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:11.5px">${isEnd ? `f${subs(M.T + 1)}` : `f${subs(k + 1)}`}</text>`;
          g += `<text x="${cx.toFixed(1)}" y="${yBase + r + 16}" text-anchor="middle" style="fill:var(--muted);font-size:11px">${isEnd ? 'son (=0)' : 'i=0'}</text>`;
        }
        g += `<text x="${(W / 2).toFixed(1)}" y="16" text-anchor="middle" style="fill:var(--good);font-weight:700;font-size:12px">${narrow ? `Yalnız ${M.T} düğüm · toplam 15 aday` : `Wagner-Whitin: her dönem tek state (i = 0) · toplam 1+2+3+4+5 = 15 aday`}</text>`;
        $(el, '#n3').innerHTML = `Dönem t başında stok sıfırken <b>t + j + 1</b> dönemine atlayan en çok <b>${M.T} − t + 1</b> yay değerlendirilir. Problem kısa bir ağ en-kısa-yol problemine dönüşür.`;
      }
      svgEl.innerHTML = g;
    }

    $(el, '#m3dp').onclick = () => { mode = 'dp'; $(el, '#m3dp').classList.add('on'); $(el, '#m3ww').classList.remove('on'); draw(); };
    $(el, '#m3ww').onclick = () => { mode = 'ww'; $(el, '#m3ww').classList.add('on'); $(el, '#m3dp').classList.remove('on'); draw(); };

    $(el, '#f3wrap').querySelectorAll('.w-part').forEach((sp) => {
      const act = () => {
        activePart = +sp.dataset.p;
        $(el, '#f3wrap').querySelectorAll('.w-part').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#pb3').innerHTML = parts[activePart];
      };
      sp.onclick = act;
      sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });

    mountQ($(el, '#q3n'), step3Spec(M));
    mountMcq($(el, '#m3q'), sc.s3Mcq);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 4 · c_tj ve tutma çarpanları */
  function s4(el, sc) {
    const M = sc.main;
    let curT = 3;
    let curJ = 2;

    el.innerHTML = `${kick('Maliyet bileşenleri · Tutma çarpanları')}<h2>c<sub>tj</sub> maliyetini parça parça kur</h2>
    <p>Dönem <b>t</b> içinde t, t + 1, …, t + j dönemlerinin talebini tek partide üretmenin maliyeti:</p>
    <div class="w-box">
      <div class="w-formula ls-formula">
        <span>c<sub>tj</sub> = K + c(d<sub>t</sub> + … + d<sub>t+j</sub>) + h(d<sub>t+1</sub> + 2·d<sub>t+2</sub> + … + j·d<sub>t+j</sub>)</span>
      </div>
      <p class="w-note" style="text-align:center;margin:4px 0 10px">Başlangıç dönemini ve kapsama uzunluğu <b>j</b> değerini oynat; her talebin kaç dönem sonu stokta beklediğini izle.</p>
      <div class="w-row" style="justify-content:space-between">
        <div class="w-seg" id="seg4" role="group" aria-label="Başlangıç dönemi seçimi">
          ${[1, 2, 3, 4].map((t) => `<button type="button" data-t="${t}" class="${t === curT ? 'on' : ''}">t = ${t}</button>`).join('')}
        </div>
        <span class="w-note" id="sp4"></span>
      </div>
      <label style="display:block;margin-top:8px;font-size:13.5px">Ek kapsanan dönem <b>j = <span id="vj4">${curJ}</span></b>
        <input type="range" id="rj4" min="0" max="${M.T - curT}" step="1" value="${curJ}" aria-label="ek kapsanan dönem sayısı j">
      </label>
      <div class="w-svgwrap"><svg class="w-chart" id="c4" viewBox="0 0 680 150" role="img" aria-label="c_tj partisinde her dönem talebinin stokta bekleme süresi"></svg></div>
      <div class="w-kpi" id="k4"></div>
    </div>

    <div class="w-box">
      <b>Tutma çarpanlarını yerleştir:</b> Dönem 2 üretimi <b>dönem 2, 3 ve 4</b> taleplerini (j = 2) karşılıyorsa her talebin bekleme süresini ve tutma maliyetini doldur:
      <div id="t4h" style="margin-top:8px"></div>
    </div>

    <div id="wq1"></div>
    <div id="wq2"></div>`;

    const svgEl = $(el, '#c4');

    function draw() {
      const maxJ = M.T - curT;
      curJ = clamp(curJ, 0, maxJ);
      const rj = $(el, '#rj4');
      rj.max = String(maxJ);
      rj.value = String(curJ);
      $(el, '#vj4').textContent = String(curJ);
      $(el, '#sp4').innerHTML = `Kapsanan dönemler: <b>${perSpan(curT, curT + curJ)}</b>`;

      const cObj = M.ww.cand[curT][curJ].c;
      const hCost = M.h * cObj.hold;

      const H = 150;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const pad = 10;
      const gap = narrow ? 5 : 10;
      const cw = (W - 2 * pad - gap * (M.T - 1)) / M.T;
      const cy = 24, ch = 96;

      let g = '';
      for (let k = 0; k < M.T; k++) {
        const p = k + 1;
        const x0 = pad + k * (cw + gap);
        const mid = x0 + cw / 2;
        const inLot = p >= curT && p <= curT + curJ;
        const m = p - curT;
        const fill = !inLot ? 'var(--bg)' : m === 0 ? 'var(--acc-soft)' : 'var(--good-soft)';
        const stroke = !inLot ? 'var(--line)' : m === 0 ? 'var(--acc)' : 'var(--good)';
        g += `<rect x="${x0.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${ch}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${inLot ? 2 : 1.2}"/>`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 20}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:11.5px">${narrow ? `D${p}` : `Dönem ${p}`}</text>`;
        g += `<text x="${mid.toFixed(1)}" y="${cy + 44}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-size:11.5px">d=${M.d[k]}</text>`;
        if (inLot) {
          g += `<text x="${mid.toFixed(1)}" y="${cy + 67}" text-anchor="middle" style="fill:${m === 0 ? 'var(--acc)' : 'var(--good)'};font-family:var(--mono);font-weight:700;font-size:11.5px">${m === 0 ? '× 0' : `× ${m}`}</text>`;
          g += `<text x="${mid.toFixed(1)}" y="${cy + 86}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11px">${m === 0 ? 'hemen' : `+${dec(M.h * m * M.d[k])}`}</text>`;
        } else {
          g += `<text x="${mid.toFixed(1)}" y="${cy + 72}" text-anchor="middle" style="fill:var(--muted);font-size:11px">hariç</text>`;
        }
      }
      g += `<text x="${pad}" y="15" style="fill:var(--muted);font-size:11.5px">c${subs(curT)}${subs(curJ)} · Dönem ${curT} üretimi (q = ${cObj.q} birim)</text>`;
      svgEl.innerHTML = g;

      $(el, '#k4').innerHTML = `
        <div><div class="k">Kurulum K</div><div class="v">${dec(M.K)}</div></div>
        <div><div class="k">Değişken (${dec(M.c)}·${cObj.q})</div><div class="v">${dec(cObj.var)}</div></div>
        <div><div class="k">Tutma (h = ${dec(M.h)})</div><div class="v">${dec(hCost)}</div></div>
        <div><div class="k">Toplam c<sub>${curT}${curJ}</sub></div><div class="v ac">${dec(cObj.v)}</div></div>`;
    }

    $(el, '#seg4').querySelectorAll('button').forEach((b) => (b.onclick = () => {
      curT = +b.dataset.t;
      $(el, '#seg4').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      draw();
    }));
    $(el, '#rj4').addEventListener('input', (e) => { curJ = +e.target.value; draw(); });

    mountTable($(el, '#t4h'), step4HoldTable(M));
    const specs = step4Specs(M);
    mountQ($(el, '#wq1'), specs[0]);
    mountQ($(el, '#wq2'), specs[1]);
    onResize(el, draw);
    draw();
  }

  /* ---------------- 5 · Wagner-Whitin geriye çözüm (f5 .. f1) */
  function s5(el, sc) {
    const M = sc.main;
    const st = { a: false, q4: false, f3: false, f2: false, f1: false, q1: false };

    const detailsRow = (t) => M.ww.cand[t].map((o) => {
      const best = o.j === M.ww.jb[t];
      const hCost = M.h * o.c.hold;
      return `<tr>
        <td class="num">f<sub>${t}</sub></td>
        <td class="num">${o.j} (${perSpan(t, t + o.j)})</td>
        <td class="num">${dec(M.K)} + ${dec(o.c.var)} + ${dec(hCost)} = ${dec(o.c.v)}</td>
        <td class="num">${dec(M.ww.f[t + o.j + 1])}</td>
        <td class="num ${best ? 'hl' : ''}">${dec(o.v)}${best ? ' *' : ''}</td>
      </tr>`;
    }).join('');

    el.innerHTML = `${kick('Geriye çözüm · Dinamik programlama')}<h2>Sondan başa: f<sub>5</sub> → f<sub>4</sub> → f<sub>3</sub> → f<sub>2</sub> → f<sub>1</sub></h2>
    ${paramBanner(M)}
    <p>Başlangıç değeri <b>f<sub>6</sub> = 0</b>. Önce son iki dönemi (<b>f<sub>5</sub></b> ve <b>f<sub>4</sub></b>) hesapla ve f<sub>4</sub> kararını seç.</p>
    <div class="w-box" id="t5a"></div>
    <div id="q5f4"></div>

    <p class="w-note" id="w5b">f<sub>3</sub> tablosu, f<sub>5</sub>–f<sub>4</sub> bölümü doğru tamamlanınca açılır.</p>
    <div id="p5b" hidden>
      <h3>① f<sub>3</sub> (Dönem 3 başında stok 0)</h3>
      <div class="ls-ref"><span>f<sub>6</sub> = 0</span><span>f<sub>5</sub> = ${dec(M.ww.f[5])}</span><span>f<sub>4</sub> = ${dec(M.ww.f[4])}</span></div>
      <div class="w-box" id="t5f3"></div>
    </div>

    <p class="w-note" id="w5c">f<sub>2</sub> tablosu, f<sub>3</sub> doğru doldurulunca açılır.</p>
    <div id="p5c" hidden>
      <h3>② f<sub>2</sub> (Dönem 2 başında stok 0)</h3>
      <div class="ls-ref"><span>f<sub>6</sub> = 0</span><span>f<sub>5</sub> = ${dec(M.ww.f[5])}</span><span>f<sub>4</sub> = ${dec(M.ww.f[4])}</span><span>f<sub>3</sub> = ${dec(M.ww.f[3])}</span></div>
      <p class="w-note">İşlem hızını korumak için c<sub>2j</sub> sütunu verildi; her satırda c<sub>2j</sub> + f<sub>3+j</sub> toplamını yaz.</p>
      <div class="w-box" id="t5f2"></div>
    </div>

    <p class="w-note" id="w5d">f<sub>1</sub> tablosu, f<sub>2</sub> doğru doldurulunca açılır.</p>
    <div id="p5d" hidden>
      <h3>③ f<sub>1</sub> (Dönem 1 başında stok 0)</h3>
      <div class="ls-ref"><span>f<sub>6</sub> = 0</span><span>f<sub>5</sub> = ${dec(M.ww.f[5])}</span><span>f<sub>4</sub> = ${dec(M.ww.f[4])}</span><span>f<sub>3</sub> = ${dec(M.ww.f[3])}</span><span>f<sub>2</sub> = ${dec(M.ww.f[2])}</span></div>
      <div class="w-box" id="t5f1"></div>
      <div id="q5f1"></div>
      <div id="done5" hidden>
        <div class="w-callout"><b>Geriye çözüm tamamlandı:</b> Minimum toplam maliyet <b>f<sub>1</sub> = ${dec(M.ww.z)}</b> (değişken maliyet hariç setup + tutma = <b>${dec(M.ww.zNoVar)}</b>). Sıradaki adımda bu sonuçlardan ileriye doğru üretim planını okuyacağız.</div>
        <details><summary>Tüm c<sub>tj</sub> + f<sub>t+j+1</sub> açılımlarını gör</summary>
          <div class="w-tblwrap" style="margin-top:8px"><table class="w-tbl">
            <thead><tr><th>f<sub>t</sub></th><th>j (dönem)</th><th>c<sub>tj</sub> = K + c·q + tutma</th><th>f<sub>t+j+1</sub></th><th>Toplam</th></tr></thead>
            <tbody>${[5, 4, 3, 2, 1].map(detailsRow).join('')}</tbody>
          </table></div>
        </details>
      </div>
    </div>`;

    const upd = () => {
      const aDone = st.a && st.q4;
      $(el, '#p5b').hidden = !aDone;
      $(el, '#w5b').hidden = aDone;
      const bDone = aDone && st.f3;
      $(el, '#p5c').hidden = !bDone;
      $(el, '#w5c').hidden = bDone;
      const cDone = bDone && st.f2;
      $(el, '#p5d').hidden = !cDone;
      $(el, '#w5d').hidden = cDone;
      $(el, '#done5').hidden = !(cDone && st.f1 && st.q1);
    };

    mountTable($(el, '#t5a'), wwTableA(M), () => { st.a = true; upd(); });
    mountMcq($(el, '#q5f4'), sc.f4Mcq, null, () => { st.q4 = true; upd(); });
    mountTable($(el, '#t5f3'), wwTableStage(M, 3, false), () => { st.f3 = true; upd(); });
    mountTable($(el, '#t5f2'), wwTableStage(M, 2, true), () => { st.f2 = true; upd(); });
    mountTable($(el, '#t5f1'), wwTableStage(M, 1, true), () => { st.f1 = true; upd(); });
    mountMcq($(el, '#q5f1'), sc.f1Mcq, null, () => { st.q1 = true; upd(); });
    upd();
  }

  /* ---------------- 6 · İleri izleme ve değişken maliyetin etkisizliği */
  function s6(el, sc) {
    const M = sc.main;
    let shownLots = 0;
    let timer = null;
    let simC = M.c;

    const stopAnim = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      const b = $(el, '#b6play');
      if (b) b.textContent = '▶ Adım adım izle';
    };

    const summaryRows = [1, 2, 3, 4, 5].map((t) => {
      const j = M.ww.jb[t];
      return `<tr data-t="${t}">
        <td class="num"><b>f<sub>${t}</sub> = ${dec(M.ww.f[t])}</b></td>
        <td class="num">j = ${j} (dönem ${perSpan(t, t + j)})</td>
        <td class="num">${t + j + 1 <= M.T ? `Dönem ${t + j + 1}` : 'Bitiş (f₆ = 0)'}</td>
      </tr>`;
    }).join('');

    el.innerHTML = `${kick('İleri izleme · Değişken maliyet')}<h2>f<sub>1</sub> kararından ileriye doğru planı oku</h2>
    <p>f<sub>1</sub> optimal kararından başla: o üretim dönem 1, …, 1 + j taleplerini kapatır; aradaki dönemlerde üretim <b>0</b> olur ve sıradaki sıfır-stok dönemi <b>1 + j + 1</b> satırına geçilir.</p>
    <div class="w-box">
      <div class="w-tblwrap"><table class="w-tbl" id="lk6">
        <thead><tr><th>Optimal f<sub>t</sub></th><th>En iyi karar</th><th>Sonraki sıfır-stok</th></tr></thead>
        <tbody>${summaryRows}</tbody>
      </table></div>
      <div class="w-svgwrap" style="margin-top:10px"><svg class="w-chart" id="c6" viewBox="0 0 680 132" role="img" aria-label="Optimal üretim partilerinin dönemler boyunca ileri izleme yayları"></svg></div>
      <div class="w-row" style="margin-top:6px">
        <button class="btn ghost sm" id="b6play" type="button">▶ Adım adım izle</button>
        <button class="btn ghost sm" id="b6rst" type="button">↻ Sıfırla</button>
      </div>
    </div>

    <div class="w-box" id="t6"></div>
    <div id="done6"></div>

    <div class="w-box">
      <h3>Birim maliyet c kararı etkiler mi?</h3>
      <p>Her optimal plan toplam <b>Σd<sub>t</sub> = ${M.totalD}</b> birim üretir. Aşağıdaki kaydırıcıyla birim üretim maliyeti <b>c</b> değerini 0 ile 10 arasında değiştir ve <b>f<sub>1</sub></b> adaylarının sırasını izle:</p>
      <label style="display:block;font-size:13.5px">Birim maliyet <b>c = <span id="vc6">${dec(simC)}</span></b> (toplam değişken maliyet c · ${M.totalD} = <b><span id="vvar6">${dec(simC * M.totalD)}</span></b>)
        <input type="range" id="rc6" min="0" max="10" step="1" value="${simC}" aria-label="birim üretim maliyeti c">
      </label>
      <div class="w-tblwrap" id="vcmp6"></div>
    </div>
    <div id="m6"></div>`;

    const svgEl = $(el, '#c6');

    function drawArcs() {
      const activeSetups = new Set(M.ww.setups.slice(0, shownLots).map(([a]) => a));
      $(el, '#lk6').querySelectorAll('tbody tr').forEach((tr) => {
        tr.classList.toggle('ls-tbl-hi', activeSetups.has(+tr.dataset.t));
      });

      const H = 132;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const pad = narrow ? 22 : 44;
      const span = (W - 2 * pad) / M.T;
      const yMid = 86;
      const r = narrow ? 15 : 19;

      let g = '';
      // Taban çizgisi
      g += `<line x1="${pad}" y1="${yMid}" x2="${(W - pad).toFixed(1)}" y2="${yMid}" stroke="var(--line)" stroke-width="2"/>`;

      // Parti yayları
      M.ww.setups.forEach(([a, b], idx) => {
        const rev = idx < shownLots;
        const x1 = pad + (a - 1) * span;
        const x2 = pad + b * span;
        const xm = (x1 + x2) / 2;
        const lift = 34 + (b - a) * (narrow ? 12 : 16);
        const col = rev ? 'var(--good)' : 'var(--line)';
        g += `<path d="M${x1.toFixed(1)},${(yMid - r).toFixed(1)} Q${xm.toFixed(1)},${(yMid - r - lift).toFixed(1)} ${x2.toFixed(1)},${(yMid - r).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${rev ? 3 : 1.6}" ${rev ? '' : 'stroke-dasharray="4 3"'}/>`;
        g += `<text x="${xm.toFixed(1)}" y="${Math.max(14, yMid - r - lift * 0.56).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${rev ? 'var(--good)' : 'var(--muted)'};font-family:var(--mono);font-weight:700;font-size:11.5px">${rev ? `x${subs(a)}=${M.ww.x[a - 1]}` : '?'}</text>`;
      });

      for (let k = 0; k <= M.T; k++) {
        const cx = pad + k * span;
        const isSetupNode = k < M.T && M.optMask[k];
        const isEnd = k === M.T;
        const fill = isEnd || isSetupNode ? 'var(--good-soft)' : 'var(--card)';
        const stroke = isEnd || isSetupNode ? 'var(--good)' : 'var(--muted)';
        g += `<circle cx="${cx.toFixed(1)}" cy="${yMid}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isSetupNode || isEnd ? 2.2 : 1.4}"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${yMid + 4}" text-anchor="middle" style="fill:var(--ink);font-family:var(--mono);font-weight:700;font-size:11.5px">${isEnd ? 'Son' : `D${k + 1}`}</text>`;
        if (k < M.T) {
          g += `<text x="${cx.toFixed(1)}" y="${yMid + r + 15}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11px">d=${M.d[k]}</text>`;
        }
      }
      svgEl.innerHTML = g;
    }

    function drawVarTable() {
      $(el, '#vc6').textContent = dec(simC);
      $(el, '#vvar6').textContent = dec(simC * M.totalD);
      const shift = (simC - M.c) * M.totalD;
      const rows = M.ww.cand[1].map((o) => {
        const best = o.j === M.ww.jb[1];
        const vNew = o.v + shift;
        const noVar = o.v - M.varTotal;
        return `<tr>
          <td class="num">j = ${o.j} (${perSpan(1, 1 + o.j)})</td>
          <td class="num">${dec(noVar)}</td>
          <td class="num">+ ${dec(simC * M.totalD)}</td>
          <td class="num ${best ? 'hl' : ''}">${dec(vNew)}${best ? ' *' : ''}</td>
        </tr>`;
      }).join('');
      $(el, '#vcmp6').innerHTML = `<table class="w-tbl">
        <thead><tr><th>f<sub>1</sub> adayı</th><th>Setup + tutma (c = 0)</th><th>Değişken (c · ${M.totalD})</th><th>Toplam (c = ${dec(simC)})</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    }

    $(el, '#b6play').onclick = () => {
      if (timer) { stopAnim(); return; }
      if (shownLots >= M.ww.setups.length) { shownLots = 0; drawArcs(); }
      $(el, '#b6play').textContent = '⏸ Duraklat';
      const delay = reducedMotion() ? 250 : 800;
      const tick = () => {
        if (!el.isConnected || shownLots >= M.ww.setups.length) { stopAnim(); return; }
        shownLots++;
        drawArcs();
        if (shownLots < M.ww.setups.length && el.isConnected) timer = setTimeout(tick, delay);
        else stopAnim();
      };
      timer = setTimeout(tick, 180);
    };
    $(el, '#b6rst').onclick = () => { stopAnim(); shownLots = 0; drawArcs(); };
    $(el, '#rc6').addEventListener('input', (e) => { simC = +e.target.value; drawVarTable(); });

    mountTable($(el, '#t6'), traceTable(M), () => {
      stopAnim();
      shownLots = M.ww.setups.length;
      drawArcs();
      $(el, '#done6').innerHTML = `<div class="w-callout"><b>Optimal üretim planı: (${M.ww.x.join(', ')}).</b> Toplam maliyet <b>${dec(M.ww.z)}</b> = değişken <b>${dec(M.varTotal)}</b> + setup ve tutma <b>${dec(M.ww.zNoVar)}</b>.</div>`;
    });
    mountMcq($(el, '#m6'), sc.s6Mcq);
    onResize(el, drawArcs);
    drawArcs();
    drawVarTable();
  }

  /* ---------------- 7 · Silver-Meal sezgisi */
  const SM_DEMO = { T: 4, d: [30, 20, 35, 30], K: 60, c: 0, h: 1 };

  function s7(el, sc) {
    const M = sc.main;
    const cycles = M.sm.cycles;
    let demoK = 1;
    let activePart = 0;

    const parts = [
      `<b>TC(t) = K + HC(t):</b> Değişken maliyet (c·q) her planda sabit olduğu için <b>eklenmez</b>. Yalnızca kurulum K ve t dönemlik tutma maliyeti HC(t) toplanır.`,
      `<b>Bölen t (dönem sayısı):</b> AC(t), birim başına değil <b>dönem başına ortalama</b> maliyettir. t arttıkça K ÷ t azalır, HC(t) ÷ t genellikle artar.`,
      `<b>Durma kuralı:</b> AC(t + 1) &gt; AC(t) olduğu ilk anda durulur ve <b>t* = t</b> seçilir (dönemler biterse kalan tüm dönemler alınır). Sonra s + t* döneminden yeni tur başlar.`,
    ];

    const doneFlags = cycles.map(() => ({ tbl: false, x: false }));

    el.innerHTML = `${kick('Sezgisel yöntem · Ortalama maliyet')}<h2>Silver-Meal: ortalama maliyet artınca dur</h2>
    <p>Silver-Meal geriye tablo kurmak yerine Dönem 1'den <b>ileriye doğru</b> gider. Mevcut başlangıç döneminden <b>t</b> dönemlik talebi tek partide üretmenin dönem başına ortalama maliyeti <b>AC(t) = TC(t) ÷ t</b> ilk kez arttığı anda durur.</p>
    <div class="w-box">
      <div class="w-formula ls-formula" id="f7wrap">
        <span class="w-part w-conf on" data-p="0" role="button" tabindex="0">TC(t) = K + HC(t)</span>
        <span>,</span>
        <span>AC(t) =</span>
        <span class="w-part w-acc" data-p="1" role="button" tabindex="0">${frac('TC(t)', 't')}</span>
        <span>=</span>
        <span>${frac('K', 't')} + ${frac('HC(t)', 't')}</span>
        <span class="w-part w-var" data-p="2" role="button" tabindex="0">· AC artınca dur</span>
      </div>
      <div class="ls-partbox" id="pb7">${parts[activePart]}</div>
    </div>

    <div class="w-box">
      <b>AC(t) eğrisi: K ÷ t düşerken HC(t) ÷ t yükselir</b> <span class="w-note">(örnek eğri, notlarda yok: K = 60, h = 1, d = 30, 20, 35, 30)</span>
      <div class="w-svgwrap" style="margin-top:8px"><svg class="w-chart" id="c7" viewBox="0 0 680 212" role="img" aria-label="Silver-Meal ortalama maliyet AC(t) eğrisi"></svg></div>
      <label style="display:block;margin-top:6px;font-size:13.5px">Kapsanan dönem sayısı <b>t = <span id="vk7">${demoK}</span></b>
        <input type="range" id="rk7" min="1" max="${SM_DEMO.T}" step="1" value="${demoK}" aria-label="kapsanan dönem sayısı t">
      </label>
      <div class="w-kpi" id="k7"></div>
    </div>

    <div id="cy7wrap">
      ${cycles.map((cy, idx) => `
        ${idx > 0 ? `<p class="w-note" id="w7_${idx}">Tur ${idx + 1}, önceki tur doğru tamamlanınca açılır.</p>` : ''}
        <div id="p7_${idx}" ${idx > 0 ? 'hidden' : ''}>
          <h3>Tur ${idx + 1} · Başlangıç Dönem ${cy.s} (${perSpan(cy.s, M.T)} dönemleri kaldı)</h3>
          <p class="w-note">K = ${dec(M.K)}, h = ${dec(M.h)}, kalan talepler: ${M.d.slice(cy.s - 1).map((v, k) => `d<sub>${cy.s + k}</sub> = ${v}`).join(', ')}${cy.rows.some((r) => !r.nice2) ? ' · bölünmeyen AC değerini 2 ondalığa yuvarla.' : '.'}</p>
          <div class="w-box" id="t7_${idx}"></div>
          <div id="q7_${idx}"></div>
        </div>`).join('')}
      <div id="done7" hidden></div>
    </div>`;

    const svgEl = $(el, '#c7');
    const demoCurve = smCurve(SM_DEMO, 1);

    function drawCurve() {
      const maxK = demoCurve.length;
      demoK = clamp(demoK, 1, maxK);
      $(el, '#rk7').value = String(demoK);
      $(el, '#vk7').textContent = String(demoK);

      const H = 212;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const L = 42, Rt = 18, T = 28, B = 38;
      const xPad = narrow ? 24 : 36;
      const maxY = 72;
      const X = (k) => (L + xPad) + ((k - 1) / (maxK - 1)) * (W - L - Rt - 2 * xPad);
      const Y = (v) => H - B - (v / maxY) * (H - T - B);

      let g = '';
      [0, 20, 40, 60].forEach((v) => {
        g += `<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W - Rt}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="0.8"/>`;
        g += `<text x="${L - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11px">${v}</text>`;
      });
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;

      const ptsK = demoCurve.map((p) => `${X(p.k).toFixed(1)},${Y(p.setupAvg).toFixed(1)}`).join(' ');
      const ptsH = demoCurve.map((p) => `${X(p.k).toFixed(1)},${Y(p.holdAvg).toFixed(1)}`).join(' ');
      const ptsA = demoCurve.map((p) => `${X(p.k).toFixed(1)},${Y(p.ac).toFixed(1)}`).join(' ');
      g += `<polyline points="${ptsK}" fill="none" stroke="var(--c-conf)" stroke-width="1.8" stroke-dasharray="5 3"/>`;
      g += `<polyline points="${ptsH}" fill="none" stroke="var(--c-var)" stroke-width="1.8" stroke-dasharray="3 3"/>`;
      g += `<polyline points="${ptsA}" fill="none" stroke="var(--c-acc)" stroke-width="2.8"/>`;

      demoCurve.forEach((p) => {
        const cx = X(p.k), cyP = Y(p.ac);
        const isStar = p.k === 2;
        const isSel = p.k === demoK;
        if (isSel) g += `<circle cx="${cx.toFixed(1)}" cy="${cyP.toFixed(1)}" r="9" fill="none" stroke="var(--acc)" stroke-width="2.4"/>`;
        g += `<circle cx="${cx.toFixed(1)}" cy="${cyP.toFixed(1)}" r="${isStar ? 6 : 4.5}" fill="${isStar ? 'var(--good)' : 'var(--c-acc)'}"/>`;
        g += `<text x="${cx.toFixed(1)}" y="${(cyP - 11).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:${isStar ? 'var(--good)' : 'var(--ink)'};font-family:var(--mono);font-weight:700;font-size:11.5px">${dec(p.ac, 0)}${isStar ? '*' : ''}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 17}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px">t=${p.k}</text>`;
      });

      g += `<text x="${L}" y="15" style="fill:var(--c-acc);font-weight:700;font-size:11.5px">— AC(t)</text>`;
      g += `<text x="${L + (narrow ? 68 : 78)}" y="15" style="fill:var(--c-conf);font-weight:700;font-size:11.5px">╌ K ÷ t</text>`;
      g += `<text x="${L + (narrow ? 132 : 154)}" y="15" style="fill:var(--c-var);font-weight:700;font-size:11.5px">┄ HC ÷ t</text>`;
      svgEl.innerHTML = g;

      const cur = demoCurve[demoK - 1];
      $(el, '#k7').innerHTML = `
        <div><div class="k">Kapsanan</div><div class="v">${perSpan(1, cur.endPeriod)}</div></div>
        <div><div class="k">K ÷ ${demoK}</div><div class="v">${dec(cur.setupAvg, 2)}</div></div>
        <div><div class="k">HC(${demoK}) ÷ ${demoK}</div><div class="v">${dec(cur.holdAvg, 2)}</div></div>
        <div><div class="k">AC(${demoK})</div><div class="v ${demoK === 2 ? 'hi' : 'ac'}">${dec(cur.ac, 2)}</div></div>`;
    }

    $(el, '#f7wrap').querySelectorAll('.w-part').forEach((sp) => {
      const act = () => {
        activePart = +sp.dataset.p;
        $(el, '#f7wrap').querySelectorAll('.w-part').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#pb7').innerHTML = parts[activePart];
      };
      sp.onclick = act;
      sp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } };
    });

    $(el, '#rk7').addEventListener('input', (e) => { demoK = +e.target.value; drawCurve(); });

    const upd = () => {
      let prevDone = true;
      cycles.forEach((_, idx) => {
        const p = $(el, `#p7_${idx}`);
        const w = $(el, `#w7_${idx}`);
        if (idx > 0) {
          p.hidden = !prevDone;
          if (w) w.hidden = prevDone;
        }
        prevDone = prevDone && doneFlags[idx].tbl && doneFlags[idx].x;
      });
      if (prevDone) {
        const same = M.sm.cost === M.ww.zNoVar;
        const dEl = $(el, '#done7');
        dEl.hidden = false;
        dEl.innerHTML = `<div class="w-callout"><b>Silver-Meal planı: (${M.sm.x.join(', ')}).</b> Setup + tutma = <b>${dec(M.sm.cost)}</b> (Wagner-Whitin optimumu: <b>${dec(M.ww.zNoVar)}</b>). ${same ? 'Bu örnekte Silver-Meal <b>optimal planla aynı</b> sonucu buldu!' : `Silver-Meal bu örnekte optimalden <b>${dec(M.sm.cost - M.ww.zNoVar)}</b> daha pahalı kaldı.`}</div>`;
      }
    };

    cycles.forEach((_, idx) => {
      mountTable($(el, `#t7_${idx}`), smCycleTable(M, idx), () => { doneFlags[idx].tbl = true; upd(); });
      mountQ($(el, `#q7_${idx}`), smCycleXSpec(M, idx), () => { doneFlags[idx].x = true; upd(); });
    });

    onResize(el, drawCurve);
    drawCurve();
    upd();
  }

  /* ---------------- 8 · İkisi ayrılınca + Sıra sende */
  function s8(el, sc) {
    const F = sc.failEx;
    const U = sc.turn;
    const gap = F.sm.cost - F.ww.zNoVar;
    const pct = ((100 * gap) / F.ww.zNoVar).toFixed(1);
    const st = { ww: false, plan: false, sm: false };

    const smTrace = F.sm.cycles.map((cy, idx) =>
      `<b>Tur ${idx + 1} (Dönem ${cy.s}):</b> ` + cy.rows.map((r) => `AC(${r.k}) = ${dec(r.ac, 2)}`).join(' → ')
      + ` ⇒ t* = ${cy.tstar}, x<sub>${cy.s}</sub> = ${cy.q}`
    ).join('<br>');

    el.innerHTML = `${kick('Karşılaştırma ve uygulama')}<h2>İkisi ayrılınca · sonra sıra sende</h2>
    <h3>Bölüm A · Silver-Meal optimumu kaçırabilir <span class="w-note">(notlarda yok)</span></h3>
    <p>Örnek 6.14'te iki yöntem aynı planı vermişti. Peki Silver-Meal <i>her zaman</i> optimal mi? Aşağıdaki 4 dönemlik örnekte iki çözücüyü karşılaştır:</p>
    ${paramBanner(F)}
    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="c8" viewBox="0 0 680 180" role="img" aria-label="Silver-Meal ve Wagner-Whitin üretim planlarının karşılaştırması"></svg></div>
      <div class="ls-grid-cmp">
        <div class="ls-cmp-card lose">
          <b>Silver-Meal (sezgisel)</b>
          <div class="w-note" style="margin:4px 0">${smTrace}</div>
          <div>Plan: <b>(${F.sm.x.join(', ')})</b> · Setup + tutma = <b>${dec(F.sm.cost)}</b></div>
        </div>
        <div class="ls-cmp-card win">
          <b>Wagner-Whitin (kesin optimum)</b>
          <div class="w-note" style="margin:4px 0">Geriye DP tüm sıfır-stok bileşimlerini tarar: f<sub>1</sub> (c hariç) = ${dec(F.ww.zNoVar)}.</div>
          <div>Plan: <b>(${F.ww.x.join(', ')})</b> · Setup + tutma = <b>${dec(F.ww.zNoVar)}</b> (${dec(gap)} daha ucuz; Silver-Meal optimumun %${pct} üstünde)</div>
        </div>
      </div>
    </div>
    <div id="m8f"></div>

    <h3 style="margin-top:18px">Bölüm B · Sıra sende (4 dönemlik problem${U.notInNotes ? ', notlarda yok' : ''})</h3>
    <p>Şimdi 4 dönemlik bir problemi hem <b>Wagner-Whitin</b> hem <b>Silver-Meal</b> ile kendin çöz.</p>
    ${paramBanner(U)}

    <p><b>① Wagner-Whitin geriye çözüm (c = ${dec(U.c)} dahil, f<sub>5</sub> = 0):</b></p>
    <div class="w-box" id="t8ww"></div>

    <p class="w-note" id="w8p">Optimal plan tablosu, f<sub>4</sub>…f<sub>1</sub> doğru doldurulunca açılır.</p>
    <div id="p8p" hidden>
      <p><b>② İleri izleme ve değişken maliyetsiz toplam:</b></p>
      <div class="w-box" id="t8pl"></div>
    </div>

    <p class="w-note" id="w8s">Silver-Meal Tur 1 tablosu, önceki adım tamamlanınca açılır.</p>
    <div id="p8s" hidden>
      <p><b>③ Aynı problemde Silver-Meal (Tur 1, Dönem 1, c ihmal):</b></p>
      <div class="w-box" id="t8sm"></div>
      <div id="done8" hidden></div>
    </div>`;

    const svgEl = $(el, '#c8');

    function drawCompare() {
      const H = 180;
      const W = fitW(svgEl, H, 680, 340);
      const narrow = W < 450;
      const L = 40, Rt = 14, T = 26, B = 42;
      const maxX = Math.max(...F.sm.x, ...F.ww.x, 10);
      const colW = (W - L - Rt) / F.T;
      const Y = (v) => H - B - (v / (maxX * 1.18)) * (H - T - B);
      const gapB = narrow ? 4 : 8;
      const barW = narrow ? Math.min(22, (colW - 12 - gapB) / 2) : Math.min(42, (colW - 36 - gapB) / 2);

      let g = '';
      g += `<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W - Rt}" y2="${Y(0).toFixed(1)}" stroke="var(--ink)" stroke-width="1.3"/>`;
      F.d.forEach((d, idx) => {
        const cx = L + colW * (idx + 0.5);
        const xSm = cx - barW - gapB / 2;
        const xWw = cx + gapB / 2;
        const vSm = F.sm.x[idx];
        const vWw = F.ww.x[idx];

        const ySm = Y(vSm), hSm = Y(0) - ySm;
        const yWw = Y(vWw), hWw = Y(0) - yWw;
        if (hSm > 0) g += `<rect x="${xSm.toFixed(1)}" y="${ySm.toFixed(1)}" width="${barW.toFixed(1)}" height="${hSm.toFixed(1)}" rx="3" fill="var(--warn)" opacity="0.82"/>`;
        if (hWw > 0) g += `<rect x="${xWw.toFixed(1)}" y="${yWw.toFixed(1)}" width="${barW.toFixed(1)}" height="${hWw.toFixed(1)}" rx="3" fill="var(--good)" opacity="0.82"/>`;

        const lySm = Math.max(T + 11, ySm - 5);
        const lyWw = Math.max(T + 11, yWw - 5);
        g += `<text x="${(xSm + barW / 2).toFixed(1)}" y="${lySm.toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--warn);font-family:var(--mono);font-weight:700;font-size:11px">${vSm}</text>`;
        g += `<text x="${(xWw + barW / 2).toFixed(1)}" y="${(Math.abs(lySm - lyWw) < 13 && narrow ? Math.max(T + 11, lyWw - 12) : lyWw).toFixed(1)}" text-anchor="middle" class="w-halo" style="fill:var(--good);font-family:var(--mono);font-weight:700;font-size:11px">${vWw}</text>`;

        g += `<text x="${cx.toFixed(1)}" y="${H - B + 16}" text-anchor="middle" style="fill:var(--ink);font-weight:700;font-size:11.5px">${narrow ? `D${idx + 1}` : `Dönem ${idx + 1}`}</text>`;
        g += `<text x="${cx.toFixed(1)}" y="${H - B + 32}" text-anchor="middle" style="fill:var(--muted);font-family:var(--mono);font-size:11px">d=${d}</text>`;
      });

      g += `<text x="${L}" y="15" style="fill:var(--warn);font-weight:700;font-size:11.5px">■ SM (${dec(F.sm.cost)})</text>`;
      g += `<text x="${L + (narrow ? 105 : 130)}" y="15" style="fill:var(--good);font-weight:700;font-size:11.5px">■ WW (${dec(F.ww.zNoVar)})</text>`;
      svgEl.innerHTML = g;
    }

    const upd = () => {
      $(el, '#p8p').hidden = !st.ww;
      $(el, '#w8p').hidden = st.ww;
      const pDone = st.ww && st.plan;
      $(el, '#p8s').hidden = !pDone;
      $(el, '#w8s').hidden = pDone;
      if (pDone && st.sm) {
        const same = U.sm.cost === U.ww.zNoVar;
        const dEl = $(el, '#done8');
        dEl.hidden = false;
        dEl.innerHTML = `<div class="w-callout"><b>Tamamlandı!</b> WW optimal planı: <b>(${U.ww.x.join(', ')})</b>, setup + tutma = <b>${dec(U.ww.zNoVar)}</b> (c dahil f<sub>1</sub> = ${dec(U.ww.z)}). Silver-Meal planı: <b>(${U.sm.x.join(', ')})</b>, setup + tutma = <b>${dec(U.sm.cost)}</b>${same ? ' — iki yöntem aynı planı verdi ✓' : ` — WW'den ${dec(U.sm.cost - U.ww.zNoVar)} daha pahalı`}.</div>`;
      }
    };

    mountMcq($(el, '#m8f'), sc.s8FailMcq);
    mountTable($(el, '#t8ww'), turnWwTable(U), () => { st.ww = true; upd(); });
    mountTable($(el, '#t8pl'), turnPlanTable(U), () => { st.plan = true; upd(); });
    mountTable($(el, '#t8sm'), turnSmTable(U), () => { st.sm = true; upd(); });
    onResize(el, drawCompare);
    drawCompare();
    upd();
  }

  /* ---------------- 9 · Özet ve tuzak testi */
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}<h2>Sınavda 6 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Modeli kontrol et:</b> Kapasite/depo üst sınırı yoksa ve başlangıç stoğu i<sub>0</sub> = 0 ise Wagner-Whitin (kesin) ve Silver-Meal (sezgisel) doğrudan uygulanır.</li>
      <li><b>c<sub>tj</sub> maliyetini doğru kur:</b> c<sub>tj</sub> = K + c(d<sub>t</sub> + … + d<sub>t+j</sub>) + h(d<sub>t+1</sub> + 2·d<sub>t+2</sub> + … + j·d<sub>t+j</sub>). Üretim döneminin kendi talebi (d<sub>t</sub>) tutma maliyetine girmez; sonraki talepler sırayla 1, 2, …, j dönem taşınır.</li>
      <li><b>Wagner-Whitin geriye çöz:</b> f<sub>T+1</sub> = 0 ile başla; f<sub>T</sub>, f<sub>T−1</sub>, …, f<sub>1</sub> için her j = 0, …, T − t seçeneğinde c<sub>tj</sub> + f<sub>t+j+1</sub> minimumunu al. (c sabitse kararları bulurken ihmal edilebilir.)</li>
      <li><b>İleriye izle:</b> f<sub>1</sub> kararından başla; kapsanan dönem taleplerini topla, aradaki dönemlere x = 0 yaz, sonraki sıfır-stok dönemi t + j + 1 satırına geç.</li>
      <li><b>Silver-Meal ileriye çöz:</b> Değişken maliyet c değerini çıkar; her başlangıç döneminden TC(t) = K + HC(t) ve <b>AC(t) = TC(t) ÷ t</b> hesapla (bölen dönem sayısı t).</li>
      <li><b>Artınca dur ve karşılaştır:</b> AC(t + 1) &gt; AC(t) olunca t* = t seçip dur; dönemler biterse kalanların tümünü al. Silver-Meal bir sezgiseldir; kesin optimumu Wagner-Whitin garanti eder.</li>
    </ol></div>
    <div id="qz9"></div>
    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/wagner-whitin">🧮 Wagner-Whitin alıştırması</a>
      <a class="btn ghost" href="#/d/silver-meal">🧮 Silver-Meal alıştırması</a>
      <a class="btn ghost" href="#/t/6.8/kavram">✅ 6.8 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 113–117 (Winston 18.7; Peterson &amp; Silver 1998). Notlarda 6.8 başlığında "Wagner-Within" yazım hatası vardır; doğrusu Wagner–Whitin.</p>`;

    mountQuiz($(el, '#qz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('ls-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.8',
    title: 'Adım adım: Wagner-Whitin ve Silver-Meal',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      plainSm, evalSchedule, evalPartialWindow, smCurve,
      step2Mcq, step3Spec, step3Mcq, step4HoldTable, step4Specs,
      wwTableA, wwTableStage, wwChoiceMcq, traceTable, step6Mcq,
      smCycleTable, smCycleXSpec, step8FailMcq,
      turnWwTable, turnPlanTable, turnSmTable, genQuiz,
    },
  });
})();
