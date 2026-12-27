/* Adım adım interaktif anlatım — 6.2 DP: Network (Shortest Path) Problem
   (6.1 Two Puzzles ve 6.3 Characteristics of DP Applications fikrini de taşır; ders notu s. 83–89, Winston 18.1–18.2).
   OR.registerWalk({ topic: '6.2', title, steps, scenario(seed), mount(host, { step, seed, onState }) })
   seed 0 = ders notu örneği (Example 6.3, Joe Cougar: 10 şehir, 5 stage, f₁(1) = 2870, yol 1-2-5-8-10)
            + Match Puzzle (Example 6.1, 30 kibrit) + açgözlünün yanıldığı küçük ağ (notlarda yok);
   başka seed = OR.rng(seed) ile deterministik yeni ağlar (açgözlü < optimal olmayan, tek optimumlu).
   Ağ çözücüsü ve üreteci yeniden yazılmaz: OR.drills['dp-network'].{solve, gen, JOE} çağrı anında kullanılır.
   Saf kısım Node'da test edilir: tests/walk-dp-network.test.js. DOM yalnız mount() içinde kullanılır. */
(function () {
  const OR = window.OR;
  const K = OR.walkKit;
  const {
    dec, num, clamp, subs, trap, mcq, $, kick,
    mountQ, mountMcq, mountTable, mountQuiz, fitW, onResize,
  } = K;

  // ------------------------------------------------------------------ sabitler & yardımcılar
  const JOE_NAMES = {
    1: 'New York',
    2: 'Columbus',
    3: 'Nashville',
    4: 'Louisville',
    5: 'Kansas City',
    6: 'Omaha',
    7: 'Dallas',
    8: 'Denver',
    9: 'San Antonio',
    10: 'Los Angeles',
  };

  // Açgözlünün yanıldığı küçük 4 stage'li karşı-örnek (notlarda yok):
  // Greedy: 1→2 (2) → 5 (8) → 6 (7) = 17; DP: 1→3 (5) → 4 (3) → 6 (2) = 10.
  const COUNTER_NET = {
    N: 4,
    stages: [[1], [2, 3], [4, 5], [6]],
    c: {
      1: { 2: 2, 3: 5 },
      2: { 4: 9, 5: 8 },
      3: { 4: 3, 5: 4 },
      4: { 6: 2 },
      5: { 6: 7 },
    },
    n: 6,
    notInNotes: true,
  };

  const drill = () => OR.drills['dp-network'];
  const solveNet = (P) => drill().solve(P);
  const genNet = (rng, N) => drill().gen(rng, N);
  const joeNet = () => drill().JOE;

  // Büyük tam sayıları noktasız/virgülsüz boşlukla ayır (16 777 216)
  const fmtInt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  const nodeLbl = (P, i) => (P.names && P.names[i] ? `${i} (${P.names[i]})` : `düğüm ${i}`);
  const nodeShort = (P, i) => (P.names && P.names[i] ? `${i} · ${P.names[i]}` : `${i}`);
  const pathStr = (arr) => arr.join(' → ');
  const pathDash = (arr) => arr.join('–');

  // ------------------------------------------------------------------ Adım 1: Match Puzzle (Example 6.1)
  // 1–3 kibrit alınır, son kibriti alan kaybeder ⇒ sıradaki oyuncu için 1, 5, 9, …, 29 (1 mod 4) kaybeden konumdur.
  const isLosingPos = (m) => m >= 1 && m % 4 === 1;

  function matchBotMove(rem) {
    if (rem <= 0) return 0;
    if (rem === 1) return 1;
    const mod = (rem - 1) % 4;
    if (mod >= 1 && mod <= 3) return mod; // optimal: rakibe 1 mod 4 bırak
    // Bot kaybeden konumda (rem ≡ 1 mod 4): geçerli bir hamle seç (oyun ilerlesin)
    return rem >= 3 ? 2 : 1;
  }

  function matchSpec() {
    return {
      label: '30 kibritle sen başlıyorsun (son kibriti alan kaybeder). Rakibe 29 bırakmak için ilk hamlede kaç kibrit almalısın?',
      aria: 'ilk hamlede alınacak kibrit sayısı',
      ans: 1,
      tol: 1e-6,
      show: '1',
      sol: '30 − 29 = 1 kibrit al. Rakip ne alırsa (1, 2 veya 3) sen toplam 4 olacak şekilde tamamla; rakip 25, 21, …, 5, 1 ile karşılaşır ve kaybeder.',
      ok: 'Doğru: 1 kibrit alıp rakibe 29 bırakırsın; ardından her turda toplam 4 kibrit tamamlayarak kazanmayı garantilersin.',
      hint: 'Rakibin sırasında 1, 5, 9, …, 29 (1 mod 4) kalmalı. 30 sayısından kaça inmelisin?',
      traps: [
        trap(1, 2, 0.01, '2 kibrit alırsan 28 kalır; rakip 3 alıp seni 25 konumuna (kaybeden konum) düşürür.'),
        trap(1, 3, 0.01, '3 kibrit alırsan 27 kalır; rakip 2 alıp seni 25 konumuna (kaybeden konum) düşürür.'),
        trap(1, 29, 0.01, '29, rakibe bırakacağın sayıdır; ilk hamlede yalnızca 1, 2 veya 3 kibrit alabilirsin.'),
        [(x) => x <= 0 || x > 3 || !Number.isInteger(x), 'Her hamlede yalnızca 1, 2 veya 3 kibrit alınabilir.'],
      ],
    };
  }

  // ------------------------------------------------------------------ Adım 2: Açgözlü (greedy) yol
  function greedyPath(P) {
    const path = [1];
    let len = 0;
    let unique = true;
    for (let s = 0; s < P.N - 1; s++) {
      const i = path[s];
      const opts = P.stages[s + 1].map((j) => ({ j, c: P.c[i][j] })).sort((a, b) => a.c - b.c);
      if (opts.length > 1 && opts[0].c === opts[1].c) unique = false;
      len += opts[0].c;
      path.push(opts[0].j);
    }
    return { path, len, unique };
  }

  function evalPath(P, path) {
    let sum = 0;
    const legs = [];
    for (let k = 0; k + 1 < path.length; k++) {
      const w = P.c[path[k]][path[k + 1]];
      legs.push(w);
      sum += w;
    }
    return { sum, legs };
  }

  // ------------------------------------------------------------------ senaryo üreteci (saf)
  function genMainNetwork(rng) {
    for (let tries = 0; tries < 2500; tries++) {
      const Q = genNet(rng, 5);
      // Stage 2: 2–3, Stage 3: 2–3, Stage 4: 2 (tablolar mobilde rahat kalsın, en az bir 3 düğümlü katman olsun)
      if (Q.stages[3].length !== 2) continue;
      if (Q.stages[1].length < 2 || Q.stages[2].length < 2) continue;
      if (Q.stages[1].length === 2 && Q.stages[2].length === 2) continue;
      const sol = solveNet(Q);
      if (!sol.unique) continue;
      const g = greedyPath(Q);
      if (!g.unique || g.len <= sol.f[1]) continue;
      // Principle of optimality demosu için 2. düğümde en az 2 alternatif olsun (zaten stages[2].length >= 2)
      return { P: Q, sol, greedy: g, notes: false };
    }
    throw new Error('dp-network main senaryosu üretilemedi');
  }

  function genTurnNetwork(rng, notInNotes) {
    for (let tries = 0; tries < 2500; tries++) {
      const Q = genNet(rng, 4);
      // 4 stage: Stage 2'de 3 düğüm, Stage 3'te 2 düğüm (toplam 7 düğüm; elle çözmesi hızlı ve öğretici)
      if (Q.stages[1].length !== 3 || Q.stages[2].length !== 2) continue;
      const sol = solveNet(Q);
      if (!sol.unique) continue;
      const g = greedyPath(Q);
      if (!g.unique || g.len <= sol.f[1]) continue;
      return { P: Q, sol, greedy: g, notInNotes: !!notInNotes };
    }
    throw new Error('dp-network turn senaryosu üretilemedi');
  }

  function greedyMcq(rs) {
    return mcq(
      rs,
      'Her adımda yalnızca önündeki en kısa arc\'ı seçen açgözlü (greedy) yaklaşım neden en kısa yolu garanti etmez?',
      [
        'Başlangıçta ucuz görünen bir arc, ileride çok pahalı yollara saplanmaya yol açabilir; kalan maliyeti f<sub>t+1</sub>(j) hesaba katmaz',
        'Açgözlü yöntem her zaman en uzun yolu bulur',
        'Ağda tüm arc uzunlukları pozitif olduğu için hiçbir yol karşılaştırılamaz',
        'Açgözlü yöntem yalnızca 5 stage\'den küçük ağlarda çalışmaz',
      ],
      0,
      'Açgözlü seçim yalnızca anlık c<sub>ij</sub> maliyetine bakar; o düğümden hedefe kalan en kısa mesafe f<sub>t+1</sub>(j) değerini görmediği için tuzağa düşebilir.',
      {
        1: 'Açgözlü yol mutlaka en uzun yol değildir; hatta Joe Cougar örneğinde tesadüfen en kısa yolla aynı çıkar.',
        2: 'Pozitif uzunluklar karşılaştırmaya engel değildir; sorun yerel seçimin gelecek maliyeti göz ardı etmesidir.',
        3: 'Stage sayısı küçük olsa bile (örneğin 4 stage\'li karşı-örnekte) açgözlü seçim yanılabilir.',
      }
    );
  }

  function conceptMcqs(rs) {
    const q1 = mcq(
      rs,
      'Joe şu an <b>Kansas City\'de (şehir 5, stage 3)</b>. Los Angeles\'a kalan en kısa yolu seçmek için hangisini bilmesi yeterlidir?',
      [
        'Yalnızca şu an şehir 5\'te olduğunu (state)',
        'Şehir 5\'e 2\'den mi, 3\'ten mi yoksa 4\'ten mi geldiğini',
        'New York\'tan şehir 5\'e kadar toplam kaç mil sürdüğünü',
        'Ağdaki tüm 18 yolun tam listesini',
      ],
      0,
      '<b>State</b>, o stage\'de optimal kararı vermek için gereken bilgidir. Şehir 5\'ten sonraki en iyi karar, oraya nasıl gelindiğine bağlı değildir.',
      {
        1: 'Geçmiş rota kalan kararları değiştirmez; DP\'de state yalnızca karar için gerekli mevcut bilgidir.',
        2: 'Şimdiye kadar kat edilen mesafe sabittir; kalan kısmın en kısa olması toplamı da en kısa yapar.',
        3: 'Tüm yolları listelemek gerekmez; yalnızca stage 4\'ün f<sub>4</sub> değerleri yeterlidir.',
      }
    );

    const q2 = mcq(
      rs,
      'Ağ probleminde <b>f<sub>t</sub>(i)</b> fonksiyonu tam olarak neyi gösterir?',
      [
        'Stage t\'deki i düğümünden hedef düğüme kadar olan <b>en kısa yolun uzunluğunu</b>',
        'Başlangıç düğümü 1\'den i düğümüne kadar olan en kısa yolun uzunluğunu',
        'i düğümünden çıkan en kısa tek arc\'ın uzunluğunu',
        'Stage t\'deki tüm düğümlerin hedefe uzaklıkları toplamını',
      ],
      0,
      'Geriye doğru (backward) DP\'de f<sub>t</sub>(i) daima mevcut düğüm i\'den sona kadar <b>kalan</b> en iyi maliyettir.',
      {
        1: 'Bu ileri (forward) mesafedir; ders notlarındaki geriye doğru yöntemde f<sub>t</sub>(i) düğüm i\'den hedefe kalan mesafeyi verir.',
        2: 'Tek bir arc uzunluğu c<sub>ij</sub>\'dir; f<sub>t</sub>(i) bunun üstüne f<sub>t+1</sub>(j) kalan mesafesini de ekler.',
        3: 'f<sub>t</sub>(i) her state i için ayrı tanımlanır; düğümler arası toplam değildir.',
      }
    );

    return [q1, q2];
  }

  function optimalityMcq(rs, M) {
    const u = M.sol.path[1];
    const dest = M.P.n;
    const sub = M.sol.path.slice(1);
    const uLbl = M.P.names && M.P.names[u] ? `${u} (${M.P.names[u]})` : `${u} numaralı düğüm`;
    return mcq(
      rs,
      `1'den ${dest} hedefine en kısa yol <b>${uLbl}</b> üzerinden geçiyorsa, <b>principle of optimality</b> ne söyler?`,
      [
        `Bu yolun ${u} → ${dest} parçası da ${u} düğümünden hedefe en kısa yol (${pathDash(sub)}) olmak zorundadır`,
        `1 → ${u} parçası mutlaka tek en kısa arc olmak zorundadır`,
        `${u} düğümünden sonraki karar, 1'den ${u} düğümüne hangi yoldan gelindiğine göre değişir`,
        `${u} düğümünden hedefe herhangi bir yol seçilse de toplam değişmez`,
      ],
      0,
      `Aksi olsaydı ${u} → ${dest} kısmını daha kısa bir yolla değiştirip toplamda f<sub>1</sub>(1) = ${M.sol.f[1]} değerinden daha kısa bir yol elde ederdik; bu çelişki yaratır.`,
      {
        1: 'Bu arc tek başına en küçük olmayabilir; önemli olan c<sub>1j</sub> + f<sub>2</sub>(j) toplamıdır.',
        2: 'Tam tersi: principle of optimality, mevcut state biliniyorken kalan kararın geçmişten bağımsız olduğunu söyler.',
        3: 'Daha uzun bir alt yol seçmek toplam mesafeyi kesinlikle büyütür.',
      }
    );
  }

  // ------------------------------------------------------------------ Adım 4 & 5: Tablo ve soru üreticileri (saf)
  function stage4Table(M) {
    const P = M.P, sol = M.sol, dest = P.n;
    const st = P.stages[P.N - 2]; // Stage 4
    const t = P.N - 1;
    const otherVals = st.map((i) => sol.f[i]);
    return {
      head: ['State i', `c<sub>i,${dest}</sub>`, `f<sub>${P.N}</sub>(${dest})`, `f<sub>${t}</sub>(i)`],
      rows: st.map((i) => {
        const ans = sol.f[i];
        const others = otherVals.filter((v) => v !== ans);
        return [
          nodeShort(P, i),
          String(P.c[i][dest]),
          '0',
          {
            ans,
            tol: 1e-6,
            show: String(ans),
            aria: `f${t}(${i}) değeri`,
            hint: `Stage ${t} düğümünden hedefe tek arc var: c + f<sub>${P.N}</sub>(${dest}) = c + 0.`,
            traps: [
              trap(ans, 0, 0.01, `f<sub>${P.N}</sub>(${dest}) = 0 hedefteki kalan mesafedir; düğüm ${i} ile hedef arasındaki arc uzunluğunu unutma.`),
              ...others.map((ov) => trap(ans, ov, 0.01, `Bu başka bir Stage ${t} düğümünün arc uzunluğu; satırdaki düğüm ${i} için c değerine bak.`)),
            ].filter(Boolean),
          },
        ];
      }),
      hint: `Stage ${t}'te hedefe tek yol vardır: f<sub>${t}</sub>(i) = c<sub>i,${dest}</sub>.`,
    };
  }

  // Genel stage tablosu (s: 0-indexed stage; Stage 3 → s = 2, Stage 2 → s = 1, Turn Stage 2 → s = 1)
  // mode === 'full': her c_{ij} + f_{t+1}(j) hücresi + f_t(i) + j* doldurulur
  // mode === 'compact': c_{ij} + f_{t+1}(j) ifadeleri gösterilir, öğrenci f_t(i) ve j* doldurur
  function stageTable(P, sol, s, mode) {
    const t = s + 1;
    const rows = P.stages[s];
    const cols = P.stages[s + 1];
    const head = ['State i']
      .concat(cols.map((j) => `j = ${j}<br><span class="w-note">f<sub>${t + 1}</sub>=${sol.f[j]}</span>`))
      .concat([`f<sub>${t}</sub>(i)`, 'Sonraki j*']);

    const tblRows = rows.map((i) => {
      const cands = cols.map((j) => ({ j, c: P.c[i][j], fn: sol.f[j], tot: P.c[i][j] + sol.f[j] }));
      const bestF = sol.f[i];
      const bestJ = sol.nxt[i];
      const worstF = Math.max(...cands.map((x) => x.tot));
      const minC = Math.min(...cands.map((x) => x.c));
      const minCNode = cands.find((x) => x.c === minC).j;
      const minFn = Math.min(...cands.map((x) => x.fn));
      const minFnNode = cands.find((x) => x.fn === minFn).j;

      const candCells = cands.map((x) => {
        if (mode === 'compact') return `${x.c} + ${x.fn}`;
        return {
          ans: x.tot,
          tol: 1e-6,
          show: String(x.tot),
          aria: `düğüm ${i} → ${x.j} toplamı`,
          hint: `c<sub>${i},${x.j}</sub> (${x.c}) ile f<sub>${t + 1}</sub>(${x.j}) (${x.fn}) değerini topla.`,
          traps: [
            trap(x.tot, x.c, 0.01, `Yalnızca c<sub>${i},${x.j}</sub> arc uzunluğunu yazdın; f<sub>${t + 1}</sub>(${x.j}) kalan mesafesini eklemeyi unutma.`),
            trap(x.tot, x.fn, 0.01, `Yalnızca f<sub>${t + 1}</sub>(${x.j}) değerini yazdın; c<sub>${i},${x.j}</sub> arc uzunluğunu da ekle.`),
            ...cands
              .filter((o) => o.j !== x.j)
              .map((o) => trap(x.tot, x.c + o.fn, 0.01, `Yanlış sütunun f<sub>${t + 1}</sub> değerini topladın; j = ${x.j} sütununun başlığındaki değeri kullan.`)),
          ].filter(Boolean),
        };
      });

      const fCell = {
        ans: bestF,
        tol: 1e-6,
        show: String(bestF),
        aria: `f${t}(${i}) minimum değeri`,
        hint: `Satırdaki tüm c<sub>ij</sub> + f<sub>${t + 1}</sub>(j) toplamlarından en küçüğünü seç.`,
        traps: [
          trap(bestF, worstF, 0.01, 'En büyük toplamı seçtin; en kısa yol için minimumu (en küçüğü) al.'),
          trap(bestF, minC, 0.01, 'Yalnızca en küçük arc uzunluğunu yazdın; kalan mesafe f<sub>t+1</sub>(j) de toplama katılmalı.'),
          trap(bestF, minFn, 0.01, 'Yalnızca f<sub>t+1</sub>(j) değerini yazdın; mevcut arc uzunluğu c<sub>ij</sub> de eklenmeli.'),
          ...cands
            .filter((o) => o.tot !== bestF && o.tot !== worstF)
            .map((o) => trap(bestF, o.tot, 0.01, 'Bu satırda daha küçük bir aday toplam var; hepsini karşılaştır.')),
        ].filter(Boolean),
      };

      const jCell = {
        ans: bestJ,
        tol: 1e-6,
        show: String(bestJ),
        aria: `düğüm ${i} için optimal sonraki düğüm`,
        hint: `f<sub>${t}</sub>(${i}) minimumunu veren sütunun düğüm numarasını (j) yaz.`,
        traps: [
          trap(bestJ, bestF, 0.01, 'Toplam mesafeyi değil, o minimumu veren sonraki düğümün numarasını (j) yaz.'),
          minCNode !== bestJ
            ? trap(bestJ, minCNode, 0.01, 'Bu yalnızca c<sub>ij</sub> arc\'ı en kısa olan düğüm; c<sub>ij</sub> + f<sub>t+1</sub>(j) toplamı en küçük olanı seç.')
            : null,
          minFnNode !== bestJ && minFnNode !== minCNode
            ? trap(bestJ, minFnNode, 0.01, 'Bu yalnızca kalan f<sub>t+1</sub> değeri en küçük olan düğüm; c<sub>ij</sub> eklenince toplam büyür.')
            : null,
          ...cols
            .filter((j) => j !== bestJ && j !== minCNode && j !== minFnNode)
            .map((j) => trap(bestJ, j, 0.01, `j = ${j} bu satırda minimum toplamı vermiyor; en küçük toplamın sütununa bak.`)),
          [(x) => !cols.includes(x), `Sonraki düğüm Stage ${t + 1} düğümlerinden biri olmalı (${cols.join(', ')}).`],
        ].filter(Boolean),
      };

      return [nodeShort(P, i)].concat(candCells, [fCell, jCell]);
    });

    return {
      head,
      rows: tblRows,
      hint: `Her satırda c<sub>ij</sub> + f<sub>${t + 1}</sub>(j) toplamlarını hesapla; en küçüğü f<sub>${t}</sub>(i), onu veren sütun j* olur.`,
    };
  }

  // Stage 1 tablosu: aday j satırları (c_{1j} + f_2(j) doldurulur) + f_1(1) ve j* soruları
  function stage1Table(P, sol) {
    const cols = P.stages[1];
    return {
      head: ['Sonraki j', 'c<sub>1j</sub>', 'f<sub>2</sub>(j)', 'c<sub>1j</sub> + f<sub>2</sub>(j)'],
      rows: cols.map((j) => {
        const c = P.c[1][j];
        const fn = sol.f[j];
        const tot = c + fn;
        return [
          nodeShort(P, j),
          String(c),
          String(fn),
          {
            ans: tot,
            tol: 1e-6,
            show: String(tot),
            aria: `1 → ${j} toplamı`,
            hint: `c<sub>1,${j}</sub> (${c}) ile f<sub>2</sub>(${j}) (${fn}) değerini topla.`,
            traps: [
              trap(tot, c, 0.01, 'Yalnızca ilk arc uzunluğunu yazdın; f<sub>2</sub>(j) kalan mesafesini ekle.'),
              trap(tot, fn, 0.01, 'Yalnızca f<sub>2</sub>(j) değerini yazdın; ilk arc c<sub>1j</sub> uzunluğunu ekle.'),
            ].filter(Boolean),
          },
        ];
      }),
      hint: 'Her aday şehir j için ilk gün mesafesi c<sub>1j</sub> ile kalan en kısa mesafe f<sub>2</sub>(j) toplanır.',
    };
  }

  function stage1Specs(P, sol, greedy) {
    const cols = P.stages[1];
    const cands = cols.map((j) => ({ j, c: P.c[1][j], fn: sol.f[j], tot: P.c[1][j] + sol.f[j] }));
    const bestF = sol.f[1];
    const bestJ = sol.nxt[1];
    const worstF = Math.max(...cands.map((x) => x.tot));
    const minC = Math.min(...cands.map((x) => x.c));
    const minCNode = cands.find((x) => x.c === minC).j;
    const minFn = Math.min(...cands.map((x) => x.fn));
    const minFnNode = cands.find((x) => x.fn === minFn).j;
    const gLen = greedy ? greedy.len : null;

    return [
      {
        label: `① En kısa toplam mesafe f<sub>1</sub>(1) = min<sub>j</sub> { c<sub>1j</sub> + f<sub>2</sub>(j) } =`,
        aria: 'en kısa toplam mesafe f1(1)',
        ans: bestF,
        tol: 1e-6,
        show: String(bestF),
        sol: `min{ ${cands.map((x) => `${x.c} + ${x.fn} = ${x.tot}`).join(', ')} } = ${bestF}`,
        ok: `f₁(1) = ${bestF} (1'den ${P.n} hedefine en kısa yolun uzunluğu).`,
        hint: 'Stage 1 aday toplamları arasından en küçüğünü seç.',
        traps: [
          trap(bestF, worstF, 0.01, 'En büyük toplamı seçtin; en kısa yol için minimumu al.'),
          gLen && gLen !== bestF && gLen !== worstF
            ? trap(bestF, gLen, 0.01, 'Bu açgözlü (greedy) yolun uzunluğu; DP tablosundaki en küçük toplam daha kısadır.')
            : null,
          trap(bestF, minC, 0.01, 'Yalnızca ilk arc uzunluğunu yazdın; f₂(j) kalan mesafesini ekle.'),
          trap(bestF, minFn, 0.01, 'Yalnızca f₂(j) değerini yazdın; ilk arc c₁ⱼ uzunluğunu ekle.'),
          ...cands
            .filter((x) => x.tot !== bestF && x.tot !== worstF && x.tot !== gLen)
            .map((x) => trap(bestF, x.tot, 0.01, 'Bu geçerli bir aday toplam ama daha küçük bir seçenek var.')),
        ].filter(Boolean),
      },
      {
        label: `② 1 numaralı düğümden sonra gidilecek optimal şehir j* =`,
        aria: '1 numaralı düğümden sonraki optimal şehir',
        ans: bestJ,
        tol: 1e-6,
        show: String(bestJ),
        sol: `Minimum toplam (${bestF}), j = ${bestJ} ile elde edilir.`,
        ok: `Optimal ilk karar: 1 → ${bestJ}.`,
        hint: `f₁(1) minimumunu veren Stage 2 düğümünün numarasını (${cols.join(', ')}) yaz.`,
        traps: [
          trap(bestJ, bestF, 0.01, 'Toplam mesafeyi değil, gidilecek sonraki düğüm numarasını (j*) yaz.'),
          minCNode !== bestJ
            ? trap(bestJ, minCNode, 0.01, 'Bu yalnızca ilk arc uzunluğu en küçük olan düğüm (açgözlü); c₁ⱼ + f₂(j) toplamına bak.')
            : null,
          minFnNode !== bestJ && minFnNode !== minCNode
            ? trap(bestJ, minFnNode, 0.01, 'Bu yalnızca f₂(j) kalan mesafesi en küçük olan düğüm; ilk arc c₁ⱼ eklenince toplam daha büyük olur.')
            : null,
          ...cols
            .filter((j) => j !== bestJ && j !== minCNode && j !== minFnNode)
            .map((j) => trap(bestJ, j, 0.01, `j = ${j} minimum toplamı vermiyor; en küçük toplamlı satıra bak.`)),
          [(x) => !cols.includes(x), `Stage 2 düğümlerinden birini yaz (${cols.join(', ')}).`],
        ].filter(Boolean),
      },
    ];
  }

  // ------------------------------------------------------------------ Adım 7: Verimlilik (notlarda yok)
  // S stage: 1 – m – m – … – m – 1  (S - 2 ara katman, her birinde m düğüm)
  function complexityStats(S, m) {
    const mid = S - 2;
    const paths = Math.pow(m, mid);
    const enumAdds = mid * paths; // her yolda S-1 arc → S-2 toplama
    const enumCmps = paths - 1;
    const enumOps = enumAdds + enumCmps;

    const dpArcs = 2 * m + (S - 3) * m * m;
    // Stage S-1'de hedefe tek arc var (f_S = 0, toplama ve karşılaştırma gerekmez)
    const dpAdds = m + (S - 3) * m * m;
    const dpCmps = (m - 1) * (1 + (S - 3) * m);
    const dpOps = dpAdds + dpCmps;
    return {
      S, m, paths, enumAdds, enumCmps, enumOps,
      dpArcs, dpAdds, dpCmps, dpOps,
      ratioPaths: paths / dpArcs,
      ratioOps: enumOps / Math.max(1, dpOps),
    };
  }

  function joeComplexity() {
    // Joe Cougar: stages [1, 3, 3, 2, 1]
    const paths = 3 * 3 * 2; // 18
    const enumAdds = 3 * paths; // 4 arc → 3 toplama / yol = 54
    const enumCmps = paths - 1; // 17
    const dpArcs = 3 + 9 + 6 + 2; // 20
    const dpAdds = 3 + 9 + 6; // 18 (Stage 4'te f5(10)=0)
    const dpCmps = 2 + 3 * 2 + 3 * 1; // 11
    return { paths, enumAdds, enumCmps, enumOps: enumAdds + enumCmps, dpArcs, dpAdds, dpCmps, dpOps: dpAdds + dpCmps };
  }

  function effSpec() {
    return {
      label: 'Her ara katmanda 4 düğüm bulunan 6 stage\'li bir ağda (1 – 4 – 4 – 4 – 4 – 1) başlangıçtan hedefe toplam kaç farklı yol vardır?',
      aria: '6 stage ve ara katmanlarda 4 düğümlü ağda toplam yol sayısı',
      ans: 256,
      tol: 1e-6,
      show: '256',
      sol: '4 ara katman var: 4 × 4 × 4 × 4 = 4⁴ = 256 farklı yol. (DP ise yalnızca 2·4 + 3·16 = 56 arc değerlendirir.)',
      ok: 'Doğru: 4⁴ = 256 yol. DP aynı ağı yalnızca 56 arc ile çözer.',
      hint: '6 stage\'in ilki ve sonu tek düğüm; ortada 4 ara katman ve her birinde 4 seçenek var. Seçenek sayılarını çarp.',
      traps: [
        trap(256, 16, 0.01, '4 ile 4\'ü çarptın ama ortada 4 ara katman var: 4 · 4 · 4 · 4 hesapla.'),
        trap(256, 64, 0.01, 'Bir ara katmanı eksik çarptın (4³ = 64); 6 stage\'de S − 2 = 4 ara katman vardır.'),
        trap(256, 1024, 0.01, 'Bir katman fazla çarptın (4⁵); 6 stage\'in başı ve sonu tek düğümdür, ortada 4 katman kalır.'),
        trap(256, 56, 0.01, '56, DP\'nin değerlendirdiği toplam arc sayısıdır; soru tüm farklı yolların sayısını soruyor.'),
      ],
    };
  }

  // ------------------------------------------------------------------ Adım 9: Tuzak testi (5 MCQ)
  function genQuiz(r, rs, def) {
    // 1) f_t(i) tanımı ve geriye çalışma sırası
    const q1 = mcq(
      rs,
      'Geriye doğru (backward) DP ile en kısa yol çözerken <b>f<sub>t</sub>(i)</b> neyi verir ve hangi sırayla hesaplanır?',
      [
        'Stage t\'deki i düğümünden hedefe kalan en kısa mesafeyi verir; sondan başa (f<sub>N−1</sub> → … → f<sub>1</sub>) hesaplanır',
        '1\'den i düğümüne kadar olan en kısa mesafeyi verir; baştan sona (f<sub>1</sub> → … → f<sub>N−1</sub>) hesaplanır',
        'i düğümünden çıkan en kısa tek arc\'ı verir; herhangi bir sırayla hesaplanır',
        'Stage t\'deki i düğümünden hedefe en uzun mesafeyi verir; sondan başa hesaplanır',
      ],
      0,
      'Backward DP, hedefte f<sub>N</sub>(n) = 0 ile başlar ve her stage\'de bir sonraki stage\'in kalan en kısa mesafesini (f<sub>t+1</sub>) kullanarak geriye ilerler.',
      {
        1: 'f<sub>t</sub>(i) başlangıçtan değil, mevcut düğümden hedefe <b>kalan</b> maliyettir; önce sonraki stage bilinmelidir.',
        2: 'Tek arc maliyeti c<sub>ij</sub>\'dir; f<sub>t</sub>(i) hem c<sub>ij</sub> hem de f<sub>t+1</sub>(j) toplamını minimize eder ve stage sırası zorunludur.',
        3: 'En kısa yol probleminde min alınır; en uzun yol istenirse max kullanılır.',
      }
    );

    // 2) Sayısal açgözlü tuzağı: c_a < c_b ama c_a + f_a > c_b + f_b
    const ca = def ? 510 : r.int(3, 8);
    const cb = def ? 680 : ca + r.int(2, 5);
    const fb = def ? 1570 : r.int(8, 16);
    const fa = def ? 1850 : fb + (cb - ca) + r.int(2, 6);
    const ta = ca + fa;
    const tb = cb + fb;
    const q2 = mcq(
      rs,
      `Bir düğümden iki çıkış var: <b>A</b> için c = ${ca}, f<sub>sonraki</sub>(A) = ${fa}; <b>B</b> için c = ${cb}, f<sub>sonraki</sub>(B) = ${fb}. En kısa yol için hangisi seçilir ve yeni f değeri kaçtır?`,
      [
        `B seçilir, f = ${tb}`,
        `A seçilir, f = ${ta}`,
        `A seçilir, f = ${ca}`,
        `B seçilir, f = ${fb}`,
      ],
      0,
      `c + f<sub>sonraki</sub> toplamları: A için ${ca} + ${fa} = ${ta}, B için ${cb} + ${fb} = ${tb}. Küçük olan <b>${tb}</b> olduğu için B seçilir (c<sub>A</sub> &lt; c<sub>B</sub> olsa da).`,
      {
        1: `Açgözlü tuzak! A'nın tek arc'ı daha ucuz (${ca} &lt; ${cb}) ama kalan mesafeyle birlikte toplam ${ta} olur; B daha kısa bir toplam verir.`,
        2: 'Yalnızca tek arc uzunluğu c alındı; kalan mesafe f<sub>sonraki</sub> eklenmeden karar verilemez.',
        3: 'Yalnızca kalan mesafe f<sub>sonraki</sub> alındı; bulunduğun düğümden B\'ye giden arc uzunluğu c de eklenmelidir.',
      }
    );

    // 3) Principle of optimality & state bağımsızlığı
    const q3 = mcq(
      rs,
      'Ağ probleminde <b>principle of optimality</b> hangi ifadeyle doğru özetlenir?',
      [
        'Mevcut düğüm biliniyorken kalan en kısa yol, o düğüme daha önce hangi yoldan gelindiğine bağlı değildir',
        'İlk aşamada en küçük arc\'ı seçmek her zaman optimal sonucu verir',
        'Bir düğüme ulaşan en ucuz yol, her zaman tüm ağdaki en kısa yolun parçasıdır',
        'Stage sayısı arttıkça DP\'nin incelediği arc sayısı üstel olarak artar',
      ],
      0,
      'Mevcut state bilindiğinde kalan stage\'ler için optimal karar geçmişten bağımsızdır; en kısa yol bir düğümden geçiyorsa o düğümden hedefe kalan kısmı da en kısa yoldur.',
      {
        1: 'Bu açgözlü (greedy) kuraldır ve optimumu garanti etmez.',
        2: 'Bir düğüme ucuza varmak yetmez; o düğümden hedefe kalan yol çok pahalıysa optimal rota o düğümden hiç geçmeyebilir.',
        3: 'Üstel artan şey tüm yolların sayısıdır; DP\'nin incelediği arc sayısı katman düğüm sayısının karesiyle (polinom) büyür.',
      }
    );

    // 4) Match puzzle (6.1) — geriye çalışma
    const mStart = def ? 30 : r.pick([26, 27, 28, 30]);
    const take = (mStart - 1) % 4;
    const leave = mStart - take;
    const wrong1 = take === 1 ? 2 : 1;
    const wrong2 = take === 3 ? 2 : 3;
    const wrongMod0 = mStart % 4 === 0 ? 3 : mStart % 4; // 0 mod 4 bırakmaya çalışan tuzak
    const opts4 = [
      `${take} kibrit (${leave} bırakırım)`,
      `${wrong1} kibrit (${mStart - wrong1} bırakırım)`,
      `${wrong2} kibrit (${mStart - wrong2} bırakırım)`,
      'Kazanmayı garantileyemem',
    ];
    const why4 = {
      1: `${mStart - wrong1} sayısı 1 mod 4 değildir; rakip uygun hamleyle seni 1 mod 4 konumuna itebilir.`,
      2: `${mStart - wrong2} sayısı 1 mod 4 değildir; rakip bir sonraki hamlede kontrolü ele geçirir.${wrong2 === wrongMod0 ? ' (Son kibriti alan kazansaydı 0 mod 4 hedeflenirdi; burada son kibriti alan kaybeder!)' : ''}`,
      3: `${mStart} sayısı 1 mod 4 olmadığı için ilk oynayan doğru hamleyle kazanmayı garantiler.`,
    };
    const q4 = mcq(
      rs,
      `Kibrit oyununda (1, 2 veya 3 kibrit alınır; <b>son kibriti alan kaybeder</b>) masada <b>${mStart} kibrit</b> var ve sen başlıyorsun. Kazanmayı garantilemek için ilk hamlen ne olmalı?`,
      opts4,
      0,
      `Rakibe 1, 5, 9, …, 29 (1 mod 4) bırakmalısın. ${mStart} − ${take} = ${leave} ≡ 1 (mod 4) ⇒ ilk hamlede <b>${take} kibrit</b> al.`,
      why4
    );

    // 5) Retrace ve en uzun yol uyarlaması
    const q5 = mcq(
      rs,
      'Backward DP tabloları bittikten sonra optimal rota nasıl okunur ve aynı ağda <b>en uzun yol</b> istenirse recursion\'da ne değişir? (En uzun yol notlarda yok.)',
      [
        'Rota 1\'den hedefe <b>ileriye doğru</b> j* kararları izlenerek okunur; en uzun yol için min yerine max alınır',
        'Rota hedeften 1\'e geriye doğru okunur; en uzun yol için f<sub>N</sub>(n) = 1 yapılır',
        'Rota yalnız f<sub>1</sub>(1) değerinden tek başına okunur; en uzun yol DP ile çözülemez',
        'Rota herhangi bir sırayla okunur; en uzun yol için tüm c<sub>ij</sub> değerlerinin sırası ters çevrilir',
      ],
      0,
      'Hesaplama sondan başa (f<sub>N−1</sub> → f<sub>1</sub>), optimal rotayı okuma (retrace) baştan sona (1 → … → n) yapılır. En uzun yol için recursion\'da min yerine max konur.',
      {
        1: 'f değerleri geriye doğru hesaplanır ama optimal karar tablosu (j*) baştan sona ileriye doğru takip edilir; hedefte kalan mesafe yine 0\'dır.',
        2: 'f<sub>1</sub>(1) yalnızca toplam uzunluğu verir; rotayı çıkarmak için her stage\'de saklanan j* kararları ileri izlenir. En uzun yol da max ile çözülür.',
        3: 'Her düğümdeki j* kararı bir sonraki stage\'e işaret eder; ileri sırayla takip edilmelidir.',
      }
    );

    return [q1, q2, q3, q4, q5];
  }

  function scenario(seed) {
    seed = seed ? seed >>> 0 : 0;
    const def = !seed;
    const r = OR.rng(def ? 1 : seed);
    const rs = def ? OR.rng(1) : r;

    let main;
    if (def) {
      const J = Object.assign({}, joeNet(), { names: JOE_NAMES });
      const sol = solveNet(J);
      main = { P: J, sol, greedy: greedyPath(J), notes: true };
    } else {
      main = genMainNetwork(r);
    }

    const counterSol = solveNet(COUNTER_NET);
    const counter = { P: COUNTER_NET, sol: counterSol, greedy: greedyPath(COUNTER_NET) };
    const turn = genTurnNetwork(r, def);

    return {
      seed,
      def,
      main,
      counter,
      turn,
      greedyQ: greedyMcq(rs),
      conceptQ: conceptMcqs(rs),
      optQ: optimalityMcq(rs, main),
      quiz: genQuiz(r, rs, def),
    };
  }

  // ================================================================== DOM
  const STEPS = [
    { t: 'Geriye düşün' },
    { t: 'Açgözlü yol', sc: true, nt: true },
    { t: 'Stage, state, f' },
    { t: 'Stage 4 ve 3', sc: true, nt: true },
    { t: 'Stage 2 ve 1', sc: true, nt: true },
    { t: 'Yolu izle', sc: true, nt: true },
    { t: 'Neden verimli?' },
    { t: 'Sıra sende', sc: true },
    { t: 'Tuzak testi', sc: true },
  ];

  const CSS = `
    .dpn-kpi { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 8px; margin: 10px 0; }
    .dpn-kpi > div { background: var(--bg); border: 1px solid var(--line); border-radius: 9px; padding: 8px 10px; }
    .dpn-kpi .k { font-size: 12px; color: var(--muted); }
    .dpn-kpi .v { font: 700 16px var(--mono); color: var(--ink); margin-top: 2px; word-break: break-word; }
    .dpn-kpi .v.hi { color: var(--good); }
    .dpn-kpi .v.ac { color: var(--acc); }
    .dpn-kpi .v.bad { color: var(--bad); }
    .dpn-mgrid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; margin: 8px 0; }
    @media (max-width: 520px) { .dpn-mgrid { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
    .dpn-mbtn { font: 600 13px var(--mono); padding: 6px 2px; border: 1px solid var(--line); border-radius: 7px; background: var(--bg); color: var(--ink); cursor: pointer; text-align: center; }
    .dpn-mbtn:hover { border-color: var(--acc); }
    .dpn-mbtn.lose { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .dpn-mbtn.safe { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); opacity: 0.72; }
    .dpn-mbtn.cur { outline: 2px solid var(--acc); outline-offset: 1px; }
    .dpn-sticks { display: flex; flex-wrap: wrap; gap: 4px; padding: 10px; background: var(--bg); border: 1px solid var(--line); border-radius: 9px; min-height: 46px; align-items: center; margin: 8px 0; }
    .dpn-stick { width: 7px; height: 28px; border-radius: 3px; background: var(--c-acc); position: relative; }
    .dpn-stick::before { content: ''; position: absolute; top: -4px; left: -1px; width: 9px; height: 8px; border-radius: 50%; background: var(--bad); }
    .dpn-stick.gone { opacity: 0.14; }
    .dpn-node { cursor: pointer; }
    .dpn-node:hover circle { stroke-width: 3; }
    .dpn-pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
    .dpn-pill { font: 600 13px var(--font); padding: 5px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }
    .dpn-pill:hover { border-color: var(--acc); }
    .dpn-pill.on { background: var(--acc); border-color: var(--acc); color: #fff; }
    .dpn-pill.ok { background: var(--good-soft); border-color: var(--good); color: var(--good); }
    .dpn-pill.bad { background: var(--bad-soft); border-color: var(--bad); color: var(--bad); }
    .dpn-legend { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; color: var(--muted); margin-top: 6px; justify-content: center; }
    .dpn-dot { display: inline-block; width: 11px; height: 4px; border-radius: 2px; vertical-align: middle; margin-right: 4px; }
    .dpn-fwrap { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 10px; white-space: normal; font-size: 19px; }
    .dpn-halo { paint-order: stroke; stroke: var(--card); stroke-width: 4.5px; stroke-linejoin: round; }
    .dpn-stage-bar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 6px 0; }
  `;

  // ------------------------------------------------------------------ Ortak ağ SVG çizicisi
  /* opts:
     known: { nodeId: fVal } — yeşil f_t(i) etiketi gösterilecek düğümler
     bestArcs: { i: j } — yeşil optimal arc'lar
     path: [n1, n2, ...] — vurgulu ana yol (turuncu/accent)
     altPath: [n1, n2, ...] — ikinci karşılaştırma yolu (kırmızı kesikli, ör. greedy)
     activeStage: 0-indexed stage vurgusu (arka plan şeridi)
     selectedNode: vurgulu düğüm id'si
     clickableNodes: Set/array — tıklanabilir düğümler
     showWeights: 'all' | 'focus' | 'none' — arc uzunluğu etiketleri
     focusStages: array of 0-indexed stages (yalnızca bu stage'lerden çıkan arc etiketleri)
     dimOtherStages: boolean
     highlightArcs: Set of 'i-j' — özellikle vurgulu arc'lar (ör. seçili düğümün çıkışları)
     onNodeClick(nodeId)
  */
  function drawNetSvg(svgEl, P, opts) {
    opts = opts || {};
    const N = P.N;
    const maxM = Math.max(...P.stages.map((st) => st.length));
    const wide = 680, narrow = 340;
    const box = svgEl.parentElement;
    const bw = (box && box.clientWidth) || (typeof window !== 'undefined' ? window.innerWidth - 64 : 680);
    const isNarrow = bw < 560;
    const GY = maxM >= 3 ? (isNarrow ? 88 : 96) : 84;
    const T = 44, B = 28;
    const H = T + B + (maxM - 1) * GY + 24;
    const W = fitW(svgEl, H, wide, narrow);
    const L = isNarrow ? 24 : 42;
    const Rt = isNarrow ? 24 : 42;
    const dx = (W - L - Rt) / (N - 1);
    const midY = T + 12 + ((maxM - 1) * GY) / 2;

    const pos = {};
    const idxOf = {};
    P.stages.forEach((st, s) => {
      st.forEach((v, k) => {
        pos[v] = [L + s * dx, midY + (k - (st.length - 1) / 2) * GY];
        idxOf[v] = { s, k, m: st.length };
      });
    });

    const known = opts.known || {};
    const bestArcs = opts.bestArcs || {};
    const pathSet = new Set();
    if (opts.path) {
      for (let k = 0; k + 1 < opts.path.length; k++) pathSet.add(`${opts.path[k]}-${opts.path[k + 1]}`);
    }
    const altSet = new Set();
    if (opts.altPath) {
      for (let k = 0; k + 1 < opts.altPath.length; k++) altSet.add(`${opts.altPath[k]}-${opts.altPath[k + 1]}`);
    }
    const hlArcs = opts.highlightArcs || new Set();
    const clickSet = new Set(opts.clickableNodes || []);
    const focusStages = opts.focusStages ? new Set(opts.focusStages) : null;

    let g = '';

    // Aktif stage şerit vurgusu
    if (opts.activeStage != null) {
      const sx = L + opts.activeStage * dx;
      const sw = Math.min(dx * 0.68, isNarrow ? 54 : 88);
      g += `<rect x="${(sx - sw / 2).toFixed(1)}" y="24" width="${sw.toFixed(1)}" height="${H - 34}" rx="10" fill="var(--acc)" opacity="0.09"/>`;
    }
    if (opts.highlightStages) {
      opts.highlightStages.forEach((stIdx) => {
        const sx = L + stIdx * dx;
        const sw = Math.min(dx * 0.68, isNarrow ? 54 : 88);
        g += `<rect x="${(sx - sw / 2).toFixed(1)}" y="24" width="${sw.toFixed(1)}" height="${H - 34}" rx="10" fill="var(--c-conf)" opacity="0.11"/>`;
      });
    }

    // Stage başlıkları
    P.stages.forEach((st, s) => {
      const sx = L + s * dx;
      const act = opts.activeStage === s || (opts.highlightStages && opts.highlightStages.includes(s));
      const lbl = isNarrow ? `St.${s + 1}` : `Stage ${s + 1}`;
      g += `<text x="${sx.toFixed(1)}" y="16" text-anchor="middle" style="font-size:11.5px;font-weight:${act ? 700 : 600};fill:${act ? 'var(--acc)' : 'var(--muted)'}">${lbl}</text>`;
    });

    // Arc çizgileri
    const arcs = [];
    for (let s = 0; s < N - 1; s++) {
      for (const i of P.stages[s]) {
        for (const j of P.stages[s + 1]) arcs.push([s, i, j]);
      }
    }

    // Önce normal/soluk arc'lar, sonra vurgulu arc'lar üstte çizilsin
    const arcOrder = arcs.slice().sort((a, b) => {
      const rank = ([s, i, j]) => {
        const key = `${i}-${j}`;
        if (pathSet.has(key)) return 5;
        if (altSet.has(key)) return 4;
        if (hlArcs.has(key)) return 3;
        if (bestArcs[i] === j) return 2;
        return 1;
      };
      return rank(a) - rank(b);
    });

    arcOrder.forEach(([s, i, j]) => {
      const [x1, y1] = pos[i], [x2, y2] = pos[j];
      const key = `${i}-${j}`;
      const isPath = pathSet.has(key);
      const isAlt = altSet.has(key);
      const isHl = hlArcs.has(key);
      const isBest = bestArcs[i] === j;
      const dimmed = opts.dimOtherStages && focusStages && !focusStages.has(s) && !isPath && !isAlt && !isHl && !isBest;

      let stroke = 'var(--line)', sw = 1.5, op = dimmed ? 0.25 : 0.85, dash = '';
      if (isBest) { stroke = 'var(--good)'; sw = 2.6; op = 0.9; }
      if (isHl) { stroke = 'var(--acc)'; sw = 2.8; op = 0.95; }
      if (isAlt) { stroke = 'var(--bad)'; sw = 3.0; op = 0.92; dash = ' stroke-dasharray="6 4"'; }
      if (isPath) { stroke = 'var(--c-acc)'; sw = 3.8; op = 1; dash = ''; }

      g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linecap="round"${dash}/>`;
    });

    // Arc uzunluğu etiket konumları (çakışmasız geometrik yerleşim)
    function arcLabelPos(s, i, j) {
      const [x1, y1] = pos[i], [x2, y2] = pos[j];
      const a = idxOf[i], b = idxOf[j];
      const m1 = a.m, m2 = b.m, k = a.k, m = b.k;
      let fr = 0.5, dy = 0;
      if (m1 === 1) {
        fr = 0.52;
        dy = m === 0 ? -9 : m === m2 - 1 ? 13 : -8;
      } else if (m2 === 1) {
        fr = 0.48;
        dy = k === 0 ? -9 : 13;
      } else if (m1 === 3 && m2 === 3) {
        if (k === m) { fr = 0.5; dy = k === 2 ? 14 : -10; }
        else if (k === 0 && m === 1) { fr = 0.24; dy = 0; }
        else if (k === 1 && m === 2) { fr = 0.24; dy = 0; }
        else if (k === 0 && m === 2) { fr = 0.34; dy = 0; }
        else if (k === 1 && m === 0) { fr = 0.76; dy = 0; }
        else if (k === 2 && m === 1) { fr = 0.76; dy = 0; }
        else if (k === 2 && m === 0) { fr = 0.66; dy = 0; }
      } else if (m1 === 3 && m2 === 2) {
        if (k === 0 && m === 0) { fr = 0.50; dy = -9; }
        else if (k === 0 && m === 1) { fr = 0.28; dy = 0; }
        else if (k === 1 && m === 0) { fr = 0.62; dy = 0; }
        else if (k === 1 && m === 1) { fr = 0.62; dy = 0; }
        else if (k === 2 && m === 0) { fr = 0.28; dy = 0; }
        else if (k === 2 && m === 1) { fr = 0.50; dy = 13; }
      } else if (m1 === 2 && m2 === 3) {
        if (k === 0 && m === 0) { fr = 0.50; dy = -9; }
        else if (k === 1 && m === 0) { fr = 0.72; dy = 0; }
        else if (k === 0 && m === 1) { fr = 0.38; dy = 0; }
        else if (k === 1 && m === 1) { fr = 0.38; dy = 0; }
        else if (k === 0 && m === 2) { fr = 0.72; dy = 0; }
        else if (k === 1 && m === 2) { fr = 0.50; dy = 13; }
      } else {
        // 2x2: diyagonalleri sol tarafta (fr = 0.28) dikey ayır; dar ekranda da hiç çakışmaz
        if (k === m) { fr = 0.50; dy = k === 0 ? -9 : 13; }
        else { fr = 0.28; dy = 0; }
      }
      return [x1 + fr * (x2 - x1), y1 + fr * (y2 - y1) + dy];
    }

    const modeW = opts.showWeights || 'all';
    if (modeW !== 'none') {
      arcs.forEach(([s, i, j]) => {
        const key = `${i}-${j}`;
        const isPath = pathSet.has(key);
        const isAlt = altSet.has(key);
        const isHl = hlArcs.has(key);
        const isBest = bestArcs[i] === j;

        let show = false;
        if (modeW === 'focus') {
          show = isHl || isPath || isAlt || (focusStages && focusStages.has(s) && (!isNarrow || P.stages[s].length * P.stages[s + 1].length <= 4));
        } else {
          // 'all': dar 5-stage ekranda 6+ geçişli katmanlarda yalnız odak/yol etiketleri göster (çakışma olmasın)
          const dense = isNarrow && N >= 5 && P.stages[s].length * P.stages[s + 1].length >= 6;
          if (!dense) show = !focusStages || focusStages.has(s) || isPath || isAlt || isHl;
          else show = isHl || isPath || isAlt;
        }
        if (!show) return;

        const [lx, ly] = arcLabelPos(s, i, j);
        const fill = isPath ? 'var(--c-acc)' : isAlt ? 'var(--bad)' : isHl ? 'var(--acc)' : isBest ? 'var(--good)' : 'var(--ink)';
        const fw = isPath || isAlt || isHl || isBest ? 700 : 600;
        g += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" class="dpn-halo" style="font-family:var(--mono);font-size:11.5px;font-weight:${fw};fill:${fill}">${P.c[i][j]}</text>`;
      });
    }

    // Düğümler
    const rNode = isNarrow ? 12.5 : 14;
    for (let s = 0; s < N; s++) {
      for (const v of P.stages[s]) {
        const [x, y] = pos[v];
        const isKnown = known[v] != null;
        const isSel = opts.selectedNode === v;
        const onMain = opts.path && opts.path.includes(v);
        const canClick = clickSet.has(v);
        const fill = isSel ? 'var(--acc)' : onMain ? 'var(--acc-soft)' : isKnown ? 'var(--good-soft)' : 'var(--card)';
        const stroke = isSel ? 'var(--acc)' : onMain ? 'var(--c-acc)' : isKnown ? 'var(--good)' : canClick ? 'var(--acc)' : 'var(--muted)';
        const textFill = isSel ? '#fff' : 'var(--ink)';
        const cls = canClick ? ' class="dpn-node"' : '';
        const da = canClick ? ` data-node="${v}"` : '';
        g += `<g${cls}${da}>`;
        if (canClick) g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rNode + 6}" fill="transparent"/>`;
        g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rNode}" fill="${fill}" stroke="${stroke}" stroke-width="${isSel || onMain ? 2.6 : 2}"/>`;
        g += `<text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" style="font-family:var(--mono);font-size:12.5px;font-weight:700;fill:${textFill}">${v}</text>`;
        if (isKnown) {
          g += `<text x="${x.toFixed(1)}" y="${(y - rNode - 5).toFixed(1)}" text-anchor="middle" class="dpn-halo" style="font-family:var(--mono);font-size:11.5px;font-weight:700;fill:var(--good)">${known[v]}</text>`;
        }
        g += '</g>';
      }
    }

    svgEl.innerHTML = g;
    if (opts.onNodeClick) {
      svgEl.querySelectorAll('[data-node]').forEach((nd) => {
        nd.onclick = () => opts.onNodeClick(+nd.dataset.node);
      });
    }
  }

  // ------------------------------------------------------------------ Adım 1 · Geriye düşün (Match Puzzle)
  function s1(el) {
    let startN = 30;
    let rem = 30;
    let over = false;
    let logMsg = 'Sen başlıyorsun: 1, 2 veya 3 kibrit al.';
    const marked = new Set(); // kullanıcı tıkladıkları (lose/safe)

    el.innerHTML = `${kick('Sezgi · Geriye doğru düşünme')}
    <h2>Önce sondan başla: kibrit bulmacası</h2>
    <p>Dynamic Programming'in temel fikri <b>sondan başa çalışmaktır (working backward)</b>. Ders notundaki ilk bulmacayı bilgisayara karşı oyna: masada <b>30 kibrit</b> var, sırayla <b>1, 2 veya 3</b> kibrit alınır ve <b>son kibriti alan kaybeder</b>.</p>

    <div class="w-box">
      <div class="w-row" style="justify-content:space-between">
        <b>Kibrit oyunu · Kalan: <span id="mrem" class="w-acc">30</span></b>
        <div class="w-row">
          <button class="btn ghost sm" type="button" id="mfast">⚡ 10 kibritle dene</button>
          <button class="btn ghost sm" type="button" id="mrst">↻ 30'a sıfırla</button>
        </div>
      </div>
      <div class="dpn-sticks" id="msticks" aria-label="Kalan kibritlerin görseli"></div>
      <div class="w-row">
        <button class="btn primary sm" type="button" data-tk="1">1 kibrit al</button>
        <button class="btn primary sm" type="button" data-tk="2">2 kibrit al</button>
        <button class="btn primary sm" type="button" data-tk="3">3 kibrit al</button>
      </div>
      <div class="w-fb" id="mlog"></div>
    </div>

    <div class="w-box">
      <b>Sondan başa keşfet:</b> Rakibin sırası geldiğinde masada hangi sayılar kalmışsa rakip <i>kesin kaybeder</i>? <b>1</b>'den başlayıp geriye doğru işaretle (tıkla).
      <div class="dpn-mgrid" id="mgrid"></div>
      <div class="w-row">
        <button class="btn ghost sm" type="button" id="mshow">Tüm güvenli (tuzak) sayıları göster</button>
        <span class="w-note" id="mprog"></span>
      </div>
      <div class="w-fb" id="mfb"></div>
    </div>

    <div id="mq1"></div>
    <div id="mcall"></div>`;

    function drawGame() {
      $(el, '#mrem').textContent = String(rem);
      const sticks = $(el, '#msticks');
      let h = '';
      for (let i = 1; i <= startN; i++) {
        h += `<span class="dpn-stick${i > rem ? ' gone' : ''}"></span>`;
      }
      sticks.innerHTML = h;
      el.querySelectorAll('[data-tk]').forEach((b) => {
        b.disabled = over || +b.dataset.tk > rem;
      });
      const lg = $(el, '#mlog');
      lg.className = 'w-fb' + (over ? (logMsg.includes('Kazandın') ? ' ok' : ' bad') : '');
      lg.innerHTML = logMsg;
    }

    function playTurn(k) {
      if (over || k < 1 || k > 3 || k > rem) return;
      rem -= k;
      if (rem === 0) {
        over = true;
        logMsg = `Son kibriti sen aldın (${k} kibrit). <b>Kaybettin.</b> Tekrar dene veya sondan başa haritaya bak.`;
        drawGame();
        return;
      }
      const b = matchBotMove(rem);
      const afterMe = rem;
      rem -= b;
      if (rem === 0) {
        over = true;
        logMsg = `Sen ${k} aldın (${afterMe} kaldı). Bilgisayar son kibriti almak zorunda kaldı. <b>✓ Kazandın!</b>`;
      } else {
        logMsg = `Sen ${k} aldın (${afterMe} kaldı) · Bilgisayar ${b} aldı → <b>${rem} kibrit</b> kaldı.`;
      }
      drawGame();
    }

    el.querySelectorAll('[data-tk]').forEach((b) => (b.onclick = () => playTurn(+b.dataset.tk)));
    $(el, '#mrst').onclick = () => { startN = 30; rem = 30; over = false; logMsg = '30 kibrit ile sen başlıyorsun.'; drawGame(); };
    $(el, '#mfast').onclick = () => { startN = 10; rem = 10; over = false; logMsg = '10 kibrit ile hızlı pratik: sen başlıyorsun.'; drawGame(); };

    function drawGrid(msg, ok) {
      const grid = $(el, '#mgrid');
      let h = '';
      for (let n = 1; n <= 30; n++) {
        const cls = marked.has(n) ? (isLosingPos(n) ? ' lose' : ' safe') : '';
        h += `<button class="dpn-mbtn${cls}" type="button" data-n="${n}">${n}</button>`;
      }
      grid.innerHTML = h;
      const found = [1, 5, 9, 13, 17, 21, 25, 29].filter((n) => marked.has(n)).length;
      $(el, '#mprog').textContent = `Bulunan tuzak sayı: ${found} / 8`;
      const fb = $(el, '#mfb');
      if (msg) {
        fb.className = 'w-fb ' + (ok ? 'ok' : 'bad');
        fb.innerHTML = msg;
      }
      grid.querySelectorAll('[data-n]').forEach((b) => {
        b.onclick = () => {
          const n = +b.dataset.n;
          marked.add(n);
          if (isLosingPos(n)) {
            const explain = n === 1
              ? '✓ <b>1</b>: Rakip tek kalan son kibriti almak zorunda ⇒ kesin kaybeder.'
              : `✓ <b>${n}</b>: Rakip 1, 2 veya 3 alınca sen 3, 2 veya 1 alıp <b>${n - 4}</b> sayısına indirirsin (her tur 4 kibrit gider).`;
            drawGrid(explain, true);
          } else {
            const bot = matchBotMove(n);
            drawGrid(`✗ <b>${n}</b> rakibi kaybettirmez: rakip ${bot} kibrit alıp masada ${n - bot} bırakarak üstünlüğü ele geçirir.`, false);
          }
        };
      });
    }

    $(el, '#mshow').onclick = () => {
      [1, 5, 9, 13, 17, 21, 25, 29].forEach((n) => marked.add(n));
      drawGrid('→ Rakibe bırakılacak güvenli sayılar: <b>1, 5, 9, 13, 17, 21, 25, 29</b> (4 ile bölünce 1 kalanlar).', true);
    };

    mountQ($(el, '#mq1'), matchSpec(), () => {
      $(el, '#mcall').innerHTML = `<div class="w-callout"><b>Ana fikir:</b> 30 kibritle ileriye doğru deneme-yanılma zordur; ama sondan (1 kibrit) geriye 4'er adım gelince çözüm anında ortaya çıkar. Ders notundaki ikinci bulmaca (9 L ve 4 L kaplarla 6 L süt) da aynı şekilde sondaki ara hedeften (4 L kapta 1 L) geriye çözülür.</div>`;
    });

    drawGame();
    drawGrid('', true);
  }

  // ------------------------------------------------------------------ Adım 2 · Açgözlü yol vs DP
  function s2(el, sc) {
    let tab = 'main'; // 'main' | 'counter' (seed 0'da sekme var)
    let curPath = [1];
    let showGreedy = false;
    let showOpt = false;

    const activeObj = () => (tab === 'counter' ? sc.counter : sc.main);

    el.innerHTML = `${kick('Ağ problemi · Açgözlü yaklaşım')}
    <h2>Her adımda en kısa yola gitmek yeter mi?</h2>
    <p>${sc.def
      ? 'Joe Cougar (Örnek 6.3), New York\'tan (1) Los Angeles\'a (10) 4 günde en az mille gitmek istiyor. Aşağıda düğümlere tıklayarak kendi yolunu kur, sonra açgözlü (greedy) yol ile DP optimumunu karşılaştır.'
      : 'Bu 5 stage\'li ağda 1 numaralı düğümden hedefe kendi yolunu kur; her adımda en ucuz arc\'ı seçen açgözlü (greedy) yol ile DP optimumunu karşılaştır.'}</p>

    ${sc.def ? `<div class="w-row" style="margin-bottom:8px">
      <div class="w-seg" id="s2tabs">
        <button type="button" class="on" data-tb="main">📘 Joe Cougar (Örnek 6.3)</button>
        <button type="button" data-tb="counter">⚠️ Açgözlünün yanıldığı ağ (notlarda yok)</button>
      </div>
    </div>` : ''}

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg2" viewBox="0 0 680 300" role="img" aria-label="Ağ üzerinde yol seçimi ve açgözlü karşılaştırma"></svg></div>
      <div class="dpn-legend">
        <span><i class="dpn-dot" style="background:var(--c-acc)"></i>Senin yolun</span>
        <span><i class="dpn-dot" style="background:var(--bad)"></i>Açgözlü (greedy) yol</span>
        <span><i class="dpn-dot" style="background:var(--good)"></i>DP en kısa yol</span>
      </div>
      <div class="w-note" id="s2hint" style="margin-top:6px"></div>
      <div class="dpn-pills" id="s2choices"></div>
      <div class="w-row" style="margin-top:6px">
        <button class="btn ghost sm" type="button" id="b2greedy">Açgözlü yolu göster</button>
        <button class="btn ghost sm" type="button" id="b2opt">DP optimumunu göster</button>
        <button class="btn ghost sm" type="button" id="b2rst">↻ Yolu sıfırla</button>
      </div>
      <div class="dpn-kpi" id="k2"></div>
      <div id="c2"></div>
    </div>

    <div id="m2"></div>`;

    function draw() {
      const obj = activeObj();
      const P = obj.P, sol = obj.sol, g = obj.greedy;
      const curNode = curPath[curPath.length - 1];
      const curStage = curPath.length - 1;
      const done = curNode === P.n;
      const nextNodes = done ? [] : P.stages[curStage + 1];

      const hlArcs = new Set();
      nextNodes.forEach((j) => hlArcs.add(`${curNode}-${j}`));

      const bestArcs = {};
      if (showOpt) {
        for (let k = 0; k + 1 < sol.path.length; k++) bestArcs[sol.path[k]] = sol.path[k + 1];
      }

      drawNetSvg($(el, '#svg2'), P, {
        selectedNode: curNode,
        clickableNodes: nextNodes,
        path: curPath,
        altPath: showGreedy ? g.path : null,
        bestArcs,
        highlightArcs: hlArcs,
        showWeights: 'all',
        onNodeClick: (j) => {
          if (nextNodes.includes(j)) {
            curPath.push(j);
            draw();
          }
        },
      });

      $(el, '#s2hint').innerHTML = done
        ? `Hedefe ulaştın (${pathStr(curPath)}). Açgözlü ve DP düğmeleriyle karşılaştır.`
        : `Şu an <b>${nodeLbl(P, curNode)}</b> konumundasın. Stage ${curStage + 2} için bir sonraki düğümü seç:`;

      const ch = $(el, '#s2choices');
      ch.innerHTML = nextNodes.map((j) => `<button class="dpn-pill" type="button" data-nx="${j}">${nodeShort(P, j)} (c = ${P.c[curNode][j]})</button>`).join('');
      ch.querySelectorAll('[data-nx]').forEach((b) => (b.onclick = () => {
        curPath.push(+b.dataset.nx);
        draw();
      }));

      const ev = evalPath(P, curPath);
      const sameAsOpt = g.len === sol.f[1];
      $(el, '#k2').innerHTML = `
        <div><div class="k">Senin yolun</div><div class="v ac">${pathDash(curPath)}</div></div>
        <div><div class="k">Toplam mesafe</div><div class="v">${ev.sum}${done ? '' : ' …'}</div></div>
        <div><div class="k">Açgözlü (greedy)</div><div class="v ${showGreedy ? (sameAsOpt ? 'hi' : 'bad') : ''}">${showGreedy ? `${pathDash(g.path)} = ${g.len}` : '—'}</div></div>
        <div><div class="k">DP en kısa yol</div><div class="v ${showOpt ? 'hi' : ''}">${showOpt ? `${pathDash(sol.path)} = ${sol.f[1]}` : '—'}</div></div>`;

      const call = $(el, '#c2');
      if (showGreedy && showOpt) {
        if (sameAsOpt) {
          call.innerHTML = `<div class="w-callout"><b>Dürüst not:</b> Joe Cougar örneğinde açgözlü seçim (<b>${pathDash(g.path)} = ${g.len}</b>) tesadüfen DP optimumuyla aynı çıkar! Ancak bu her ağda geçerli değildir. Yukarıdan <b>Açgözlünün yanıldığı ağ</b> sekmesine geç ve farkı gör.</div>`;
        } else {
          call.innerHTML = `<div class="w-callout"><b>Fark ortaya çıktı:</b> Açgözlü seçim ilk adımda ucuz görünen 1 → ${g.path[1]} (${P.c[1][g.path[1]]}) yoluna girip toplam <b>${g.len}</b> öder. DP ise 1 → ${sol.path[1]} (${P.c[1][sol.path[1]]}) ile devam ederek <b>${sol.f[1]}</b> bulur (<b>${g.len - sol.f[1]}</b> daha kısa).</div>`;
        }
      } else {
        call.innerHTML = '';
      }
    }

    if (sc.def) {
      el.querySelectorAll('#s2tabs button').forEach((b) => {
        b.onclick = () => {
          tab = b.dataset.tb;
          curPath = [1];
          showGreedy = false;
          showOpt = false;
          el.querySelectorAll('#s2tabs button').forEach((x) => x.classList.toggle('on', x === b));
          draw();
        };
      });
    }

    $(el, '#b2greedy').onclick = () => { showGreedy = true; draw(); };
    $(el, '#b2opt').onclick = () => { showOpt = true; draw(); };
    $(el, '#b2rst').onclick = () => { curPath = [1]; draw(); };

    mountMcq($(el, '#m2'), sc.greedyQ);
    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 3 · Stage, state, decision, f_t(i) (6.3)
  function s3(el, sc) {
    const J = Object.assign({}, joeNet(), { names: JOE_NAMES });
    const sol = solveNet(J);
    let activeCard = 0;

    const CARDS = [
      {
        title: '1. Stage (t)',
        desc: 'Joe\'nun t. günün başında bulunabileceği şehir katmanı. Çoğu DP probleminde stage zamandır.',
        detail: '<b>Stage 1:</b> {1 (New York)} · <b>Stage 2:</b> {2, 3, 4} · <b>Stage 3:</b> {5, 6, 7} · <b>Stage 4:</b> {8, 9} · <b>Stage 5:</b> {10 (LA)}. Bazı DP\'lerde her stage\'de karar gerekmeyebilir.',
        viz: { highlightStages: [0, 1, 2, 3, 4], showWeights: 'none' },
      },
      {
        title: '2. State (i)',
        desc: 'O stage\'de optimal kararı vermek için gereken bilgi: yalnızca bulunulan şehir.',
        detail: 'Joe <b>Stage 3, şehir 5 (Kansas City)</b> konumundaysa, kalan en iyi karar oraya 2, 3 ya da 4\'ten nasıl geldiğine bağlı değildir; yalnız şehir 5\'te olması yeterlidir.',
        viz: { activeStage: 2, selectedNode: 5, showWeights: 'none' },
      },
      {
        title: '3. Decision (j)',
        desc: 'Bulunulan stage\'de seçilen sonraki şehir; mevcut state\'i bir sonraki stage\'in state\'ine dönüştürür.',
        detail: 'Şehir 5\'teki karar <b>j ∈ {8, 9}</b> (Denver veya San Antonio) seçimidir. Bu derste karar sonraki state\'i kesin belirler (deterministik DP); olasılıklı hâli stochastic DP\'dir.',
        viz: { activeStage: 2, selectedNode: 5, highlightArcs: new Set(['5-8', '5-9']), showWeights: 'focus' },
      },
      {
        title: '4. Principle of optimality',
        desc: 'Mevcut state biliniyorken kalan kararlar geçmiş state ve kararlardan bağımsızdır.',
        detail: '1 → 10 en kısa yolu şehir 5\'ten geçiyorsa, bu yolun 5 → 10 parçası da 5\'ten 10\'a en kısa yol (<b>5 → 8 → 10</b>) olmak zorundadır.',
        viz: { selectedNode: 5, path: [5, 8, 10], known: { 5: 1640, 8: 1030, 10: 0 }, showWeights: 'focus' },
      },
      {
        title: '5. Recursion',
        desc: 'Stage t maliyeti ile stage t+1 maliyetini bağlayan geriye doğru denklem.',
        detail: '<b>f<sub>t</sub>(i) = min<sub>j</sub> { c<sub>ij</sub> + f<sub>t+1</sub>(j) }</b>, j bir stage t+1 şehri ve sınır koşulu <b>f<sub>5</sub>(10) = 0</b>.',
        viz: { activeStage: 2, selectedNode: 5, highlightArcs: new Set(['5-8', '5-9']), known: { 8: 1030, 9: 1390, 10: 0 }, showWeights: 'focus' },
      },
    ];

    const FPARTS = {
      ft: '<b>f<sub>t</sub>(i):</b> Stage t\'deki i düğümünden hedefe (10) en kısa yolun uzunluğu.',
      min: '<b>min<sub>j</sub>:</b> Stage t+1\'deki tüm erişilebilir sonraki düğümler j arasından en küçük toplamı seç.',
      cij: '<b>c<sub>ij</sub>:</b> Mevcut düğüm i\'den seçilen sonraki düğüm j\'ye tek adımlık arc uzunluğu.',
      fn: '<b>f<sub>t+1</sub>(j):</b> Bir sonraki stage\'de daha önce (geriye çalışırken) bulduğumuz kalan en kısa mesafe.',
      base: '<b>f<sub>5</sub>(10) = 0:</b> Hedefte (Los Angeles) kalan yol sıfırdır; geriye doğru hesabın başlangıç noktasıdır.',
    };

    el.innerHTML = `${kick('Kavramlar · Beş temel özellik')}
    <h2>DP'nin beş özelliği ve recursion</h2>
    <p>Bölüm 6.3, ağ problemindeki yapıyı tüm DP uygulamalarının beş ortak özelliğine bağlar. Kartlara tıklayarak her bileşeni Joe Cougar ağı üzerinde gör.</p>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg3" viewBox="0 0 680 300" role="img" aria-label="Joe Cougar ağı üzerinde DP bileşenleri"></svg></div>
      <div class="w-cards" id="cards3" style="margin-top:10px"></div>
      <div class="w-callout" id="det3" style="margin-bottom:0"></div>
    </div>

    <div class="w-box">
      <div class="w-note" style="text-align:center">Formülün parçalarına tıkla:</div>
      <div class="w-formula dpn-fwrap" id="form3">
        <span class="w-part w-ok on" data-fp="ft">f<sub>t</sub>(i)</span>
        <span>=</span>
        <span class="w-part w-conf" data-fp="min">min<sub>j</sub></span>
        <span>{</span>
        <span class="w-part w-acc" data-fp="cij">c<sub>ij</sub></span>
        <span>+</span>
        <span class="w-part w-var" data-fp="fn">f<sub>t+1</sub>(j)</span>
        <span>},</span>
        <span class="w-part" data-fp="base">f<sub>5</sub>(10) = 0</span>
      </div>
      <div class="w-note" id="fexp3" style="text-align:center;margin-top:4px">${FPARTS.ft}</div>
    </div>

    <div id="m3a"></div>
    <div id="m3b"></div>`;

    function draw() {
      const c = CARDS[activeCard];
      drawNetSvg($(el, '#svg3'), J, c.viz);
      const box = $(el, '#cards3');
      box.innerHTML = CARDS.map((it, idx) => `<button class="w-card${idx === activeCard ? ' on' : ''}" type="button" data-ci="${idx}" style="text-align:left"><b>${it.title}</b><p class="w-note">${it.desc}</p></button>`).join('');
      box.querySelectorAll('[data-ci]').forEach((b) => (b.onclick = () => { activeCard = +b.dataset.ci; draw(); }));
      $(el, '#det3').innerHTML = c.detail;
    }

    el.querySelectorAll('[data-fp]').forEach((sp) => {
      sp.onclick = () => {
        el.querySelectorAll('[data-fp]').forEach((x) => x.classList.toggle('on', x === sp));
        $(el, '#fexp3').innerHTML = FPARTS[sp.dataset.fp];
      };
    });

    mountMcq($(el, '#m3a'), sc.conceptQ[0]);
    mountMcq($(el, '#m3b'), sc.conceptQ[1]);
    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 4 · Stage 4 ve Stage 3 (geriye)
  function s4(el, sc) {
    const M = sc.main;
    const P = M.P, sol = M.sol, dest = P.n;
    const st4 = P.stages[3], st3 = P.stages[2];
    let done4 = false;
    let done3 = false;
    let selNode = st4[0];

    el.innerHTML = `${kick('Örnek çözüm · İlk iki katman')}
    <h2>Geriye doğru başla: Stage 4 ve Stage 3</h2>
    <p>Hedefte <b>f<sub>5</sub>(${dest}) = 0</b>. Önce hedefe tek adımlık uzaklıktaki <b>Stage 4</b> düğümlerini, ardından bunları kullanarak <b>Stage 3</b> düğümlerini hesapla. Düğüme tıklayarak çıkan arc uzunluklarını incele.</p>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg4" viewBox="0 0 680 300" role="img" aria-label="Stage 4 ve Stage 3 geriye doğru hesap ağı"></svg></div>
      <div class="dpn-stage-bar" id="p4bar"></div>
      <div class="w-note" id="p4info"></div>
    </div>

    <div class="w-box">
      <b>Stage 4 tablosu</b> <span class="w-note">(hedefe tek arc var)</span>
      <div id="t4a" style="margin-top:8px"></div>
    </div>

    <p class="w-note" id="w4b">Stage 3 tablosu, Stage 4 değerleri doğru doldurulunca açılır.</p>
    <div class="w-box" id="p4b" hidden>
      <b>Stage 3 tablosu:</b> f<sub>3</sub>(i) = min<sub>j</sub> { c<sub>ij</sub> + f<sub>4</sub>(j) }
      <div id="t4b" style="margin-top:8px"></div>
    </div>
    <div id="done4"></div>`;

    function draw() {
      const known = { [dest]: 0 };
      const bestArcs = {};
      if (done4) {
        st4.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = dest; });
      }
      if (done3) {
        st3.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = sol.nxt[i]; });
      }
      const nextMap = st4.includes(selNode) ? [dest] : st3.includes(selNode) ? st4 : [];
      const hlArcs = new Set(nextMap.map((j) => `${selNode}-${j}`));

      drawNetSvg($(el, '#svg4'), P, {
        activeStage: done4 ? 2 : 3,
        selectedNode: selNode,
        clickableNodes: done4 ? st4.concat(st3) : st4,
        known,
        bestArcs,
        highlightArcs: hlArcs,
        focusStages: done4 ? [2, 3] : [3],
        dimOtherStages: true,
        showWeights: 'focus',
        onNodeClick: (v) => { selNode = v; draw(); },
      });

      const pool = done4 ? st3.concat(st4) : st4;
      const bar = $(el, '#p4bar');
      bar.innerHTML = '<span class="w-note">İncele:</span>' + pool.map((v) =>
        `<button class="dpn-pill${v === selNode ? ' on' : ''}" type="button" data-nd="${v}">${nodeShort(P, v)}</button>`
      ).join('');
      bar.querySelectorAll('[data-nd]').forEach((b) => (b.onclick = () => { selNode = +b.dataset.nd; draw(); }));

      const arcsTxt = nextMap.map((j) => `c<sub>${selNode},${j}</sub> = <b>${P.c[selNode][j]}</b>${known[j] != null ? ` (f<sub>${st4.includes(selNode) ? 5 : 4}</sub>(${j}) = ${known[j]})` : ''}`).join(' &nbsp;·&nbsp; ');
      $(el, '#p4info').innerHTML = `Seçili <b>${nodeLbl(P, selNode)}</b> çıkışları: ${arcsTxt}`;
    }

    mountTable($(el, '#t4a'), stage4Table(M), () => {
      done4 = true;
      selNode = st3[0];
      $(el, '#w4b').hidden = true;
      $(el, '#p4b').hidden = false;
      mountTable($(el, '#t4b'), stageTable(P, sol, 2, 'full'), () => {
        done3 = true;
        $(el, '#done4').innerHTML = `<div class="w-callout"><b>Stage 4 ve Stage 3 tamam.</b> Bulunan değerler: ${st3.map((i) => `f<sub>3</sub>(${i}) = <b>${sol.f[i]}</b> (→ ${sol.nxt[i]})`).join(', ')}. Şimdi bir katman daha geriye, Stage 2 ve Stage 1'e geçebilirsin.</div>`;
        draw();
      });
      draw();
    });

    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 5 · Stage 2 ve Stage 1 (geriye)
  function s5(el, sc) {
    const M = sc.main;
    const P = M.P, sol = M.sol, dest = P.n;
    const st4 = P.stages[3], st3 = P.stages[2], st2 = P.stages[1];
    let done2 = false;
    let done1T = false;
    let done1Q = 0;
    let selNode = st2[0];

    el.innerHTML = `${kick('Örnek çözüm · Son iki katman')}
    <h2>Geriye devam: Stage 2 ve Stage 1</h2>
    <p>Stage 3'te bulduğumuz f<sub>3</sub> değerleri ağın üzerinde hazır. Şimdi <b>Stage 2</b> satırlarındaki toplamları hesaplayıp f<sub>2</sub>(i) ve optimal sonraki düğüm j* değerlerini bul; ardından <b>Stage 1</b> ile f<sub>1</sub>(1) sonucuna ulaş.</p>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg5" viewBox="0 0 680 300" role="img" aria-label="Stage 2 ve Stage 1 geriye doğru hesap ağı"></svg></div>
      <div class="dpn-stage-bar" id="p5bar"></div>
      <div class="w-note" id="p5info"></div>
    </div>

    <div class="w-box">
      <b>Stage 2 tablosu:</b> f<sub>2</sub>(i) = min<sub>j</sub> { c<sub>ij</sub> + f<sub>3</sub>(j) }
      <div id="t5a" style="margin-top:8px"></div>
    </div>

    <p class="w-note" id="w5b">Stage 1 hesabı, Stage 2 tablosu doğru tamamlanınca açılır.</p>
    <div class="w-box" id="p5b" hidden>
      <b>Stage 1 hesabı:</b> 1 numaralı düğümden hedefe en kısa yol f<sub>1</sub>(1)
      <div id="t5b" style="margin-top:8px"></div>
      <div id="q5_1" style="margin-top:8px"></div>
      <div id="q5_2"></div>
    </div>
    <div id="done5"></div>`;

    function draw() {
      const known = { [dest]: 0 };
      const bestArcs = {};
      st4.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = dest; });
      st3.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = sol.nxt[i]; });
      if (done2) st2.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = sol.nxt[i]; });
      if (done1Q >= 2) { known[1] = sol.f[1]; bestArcs[1] = sol.nxt[1]; }

      const nextList = selNode === 1 ? st2 : st3;
      const hlArcs = new Set(nextList.map((j) => `${selNode}-${j}`));

      drawNetSvg($(el, '#svg5'), P, {
        activeStage: done2 ? 0 : 1,
        selectedNode: selNode,
        clickableNodes: done2 ? [1].concat(st2) : st2,
        known,
        bestArcs,
        highlightArcs: hlArcs,
        focusStages: done2 ? [0, 1] : [1],
        dimOtherStages: true,
        showWeights: 'focus',
        onNodeClick: (v) => { selNode = v; draw(); },
      });

      const pool = done2 ? [1].concat(st2) : st2;
      const bar = $(el, '#p5bar');
      bar.innerHTML = '<span class="w-note">İncele:</span>' + pool.map((v) =>
        `<button class="dpn-pill${v === selNode ? ' on' : ''}" type="button" data-nd="${v}">${nodeShort(P, v)}</button>`
      ).join('');
      bar.querySelectorAll('[data-nd]').forEach((b) => (b.onclick = () => { selNode = +b.dataset.nd; draw(); }));

      const stNext = selNode === 1 ? 2 : 3;
      const arcsTxt = nextList.map((j) => `c<sub>${selNode},${j}</sub> = <b>${P.c[selNode][j]}</b>${known[j] != null ? `, f<sub>${stNext}</sub>(${j}) = ${known[j]}` : ''}`).join(' &nbsp;·&nbsp; ');
      $(el, '#p5info').innerHTML = `Seçili <b>${nodeLbl(P, selNode)}</b> çıkışları: ${arcsTxt}`;
    }

    function checkAllDone() {
      if (done1T && done1Q >= 2) {
        $(el, '#done5').innerHTML = `<div class="w-callout"><b>Geriye doğru hesap bitti!</b> En kısa yolun uzunluğu <b>f<sub>1</sub>(1) = ${sol.f[1]}</b> ve ilk adım <b>1 → ${sol.nxt[1]}</b>. Sıradaki adımda bu tablodan ileriye doğru tüm rotayı okuyacağız.</div>`;
        draw();
      }
    }

    mountTable($(el, '#t5a'), stageTable(P, sol, 1, 'compact'), () => {
      done2 = true;
      selNode = 1;
      $(el, '#w5b').hidden = true;
      $(el, '#p5b').hidden = false;
      mountTable($(el, '#t5b'), stage1Table(P, sol), () => { done1T = true; checkAllDone(); });
      const sp = stage1Specs(P, sol, M.greedy);
      mountQ($(el, '#q5_1'), sp[0], () => { done1Q++; checkAllDone(); });
      mountQ($(el, '#q5_2'), sp[1], () => { done1Q++; checkAllDone(); });
      draw();
    });

    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 6 · İleri izle & Principle of optimality
  function s6(el, sc) {
    const M = sc.main;
    const P = M.P, sol = M.sol, dest = P.n;
    let traced = [1];
    let traceMsg = '1 numaralı düğümden başla: tablodaki j* kararını izleyerek sonraki düğüme tıkla.';
    let traceOk = true;

    // Principle of optimality demo: optimal yolun 2. düğümü u = sol.path[1]
    const u = sol.path[1];
    const uAlts = sol.cand[u].map((c) => {
      // u -> c.x -> ... -> dest alt yolunu oluştur
      const sub = [u, c.x];
      while (sub[sub.length - 1] !== dest) sub.push(sol.nxt[sub[sub.length - 1]]);
      return { j: c.x, sub, subLen: c.v, total: P.c[1][u] + c.v, isOpt: c.x === sol.nxt[u] };
    });
    let poIdx = uAlts.findIndex((a) => a.isOpt);

    // Özet tablo satırları (Stage 1..4)
    const sumRows = [];
    for (let s = 0; s < P.N - 1; s++) {
      for (const i of P.stages[s]) sumRows.push([s + 1, nodeShort(P, i), sol.f[i], sol.nxt[i]]);
    }

    el.innerHTML = `${kick('İleri izleme · Eniyilik ilkesi')}
    <h2>Optimal rotayı oku ve principle of optimality'yi gör</h2>
    <p>Hesaplama sondan başa (Stage 4 → 1) yapıldı; şimdi <b>optimal rotayı 1'den hedefe ileriye doğru (retrace)</b> oku. Her düğümde tablodaki <b>j*</b> düğümüne tıkla.</p>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg6" viewBox="0 0 680 300" role="img" aria-label="Optimal yolun ileri doğru izlenmesi"></svg></div>
      <div class="dpn-pills" id="p6btns"></div>
      <div class="w-row">
        <button class="btn ghost sm" type="button" id="b6fill">Yolu tamamla</button>
        <button class="btn ghost sm" type="button" id="b6rst">↻ Baştan izle</button>
      </div>
      <div class="w-fb" id="fb6"></div>
      <div class="w-tblwrap" style="margin-top:10px">
        <table class="w-tbl">
          <thead><tr><th>Stage</th><th>State i</th><th>f<sub>t</sub>(i)</th><th>Optimal j*</th></tr></thead>
          <tbody id="tb6"></tbody>
        </table>
      </div>
    </div>

    <div class="w-box">
      <b>Principle of optimality (neden alt yol da en kısa olmak zorunda?)</b>
      <p style="margin-top:4px">1'den ${dest} hedefine en kısa yol <b>${nodeLbl(P, u)}</b> üzerinden geçiyor (ilk arc c<sub>1,${u}</sub> = ${P.c[1][u]}). Şimdi ${u} düğümünden sonraki alt yolu değiştir ve toplam mesafenin nasıl arttığını gör:</p>
      <div class="dpn-pills" id="po6btns"></div>
      <div class="dpn-kpi" id="po6kpi"></div>
      <div class="w-note" id="po6note"></div>
    </div>

    <div id="m6"></div>`;

    function draw() {
      const cur = traced[traced.length - 1];
      const done = cur === dest;
      const curStage = traced.length - 1;
      const nextChoices = done ? [] : P.stages[curStage + 1];

      const known = { [dest]: 0 };
      const bestArcs = {};
      for (let s = 0; s < P.N - 1; s++) {
        for (const i of P.stages[s]) { known[i] = sol.f[i]; bestArcs[i] = sol.nxt[i]; }
      }
      const hlArcs = new Set(nextChoices.map((j) => `${cur}-${j}`));

      drawNetSvg($(el, '#svg6'), P, {
        selectedNode: cur,
        clickableNodes: nextChoices,
        known,
        bestArcs,
        path: traced,
        highlightArcs: hlArcs,
        showWeights: 'focus',
        onNodeClick: pickNext,
      });

      const btns = $(el, '#p6btns');
      btns.innerHTML = nextChoices.map((j) => `<button class="dpn-pill" type="button" data-nx="${j}">→ ${nodeShort(P, j)} (c = ${P.c[cur][j]})</button>`).join('');
      btns.querySelectorAll('[data-nx]').forEach((b) => (b.onclick = () => pickNext(+b.dataset.nx)));

      const fb = $(el, '#fb6');
      fb.className = 'w-fb ' + (traceOk ? (done ? 'ok' : '') : 'bad');
      fb.innerHTML = traceMsg;

      $(el, '#tb6').innerHTML = sumRows.map(([st, lbl, fv, nx], idx) => {
        const node = P.stages[st - 1].find((v) => nodeShort(P, v) === lbl);
        const isOn = traced.includes(node);
        const isCur = node === cur && !done;
        const cls = isCur ? 'hlx' : isOn ? 'hl' : '';
        return `<tr class="${cls}"><td>${st}</td><td>${lbl}</td><td class="num">${fv}</td><td class="num">${nx}</td></tr>`;
      }).join('');
    }

    function pickNext(j) {
      const cur = traced[traced.length - 1];
      if (cur === dest) return;
      if (j === sol.nxt[cur]) {
        traced.push(j);
        traceOk = true;
        if (j === dest) {
          const ev = evalPath(P, traced);
          traceMsg = `✓ <b>Optimal yol tamamlandı:</b> ${pathStr(traced)} · Kontrol: ${ev.legs.join(' + ')} = <b>${ev.sum} = f<sub>1</sub>(1)</b>.`;
        } else {
          traceMsg = `✓ Doğru: ${cur} → ${j} (c = ${P.c[cur][j]}). Şimdi düğüm ${j} satırındaki j* kararına bak.`;
        }
      } else {
        traceOk = false;
        traceMsg = `✗ Düğüm ${cur} için f<sub>${traced.length}</sub>(${cur}) minimumunu veren sonraki düğüm bu değil; tablodaki j* sütununa bak.`;
      }
      draw();
    }

    function drawPo() {
      const alt = uAlts[poIdx];
      const box = $(el, '#po6btns');
      box.innerHTML = uAlts.map((a, i) => `<button class="dpn-pill${i === poIdx ? (a.isOpt ? ' ok' : ' bad') : ''}" type="button" data-pi="${i}">${a.isOpt ? '★ Optimal: ' : 'Alternatif: '}${pathDash(a.sub)} (${a.subLen})</button>`).join('');
      box.querySelectorAll('[data-pi]').forEach((b) => (b.onclick = () => { poIdx = +b.dataset.pi; drawPo(); }));

      $(el, '#po6kpi').innerHTML = `
        <div><div class="k">İlk arc c<sub>1,${u}</sub></div><div class="v">${P.c[1][u]}</div></div>
        <div><div class="k">Alt yol (${u} → ${dest})</div><div class="v ${alt.isOpt ? 'hi' : 'bad'}">${alt.subLen}</div></div>
        <div><div class="k">Toplam 1 → ${dest}</div><div class="v ${alt.isOpt ? 'hi' : 'bad'}">${alt.total}</div></div>
        <div><div class="k">f<sub>1</sub>(1) ile fark</div><div class="v ${alt.isOpt ? 'hi' : 'bad'}">${alt.isOpt ? '0 (en kısa)' : `+${alt.total - sol.f[1]}`}</div></div>`;

      $(el, '#po6note').innerHTML = alt.isOpt
        ? `✓ ${u} düğümünden hedefe en kısa alt yol (${pathDash(alt.sub)} = f<sub>2</sub>(${u}) = ${alt.subLen}) seçildiğinde toplam <b>${alt.total} = f<sub>1</sub>(1)</b> elde edilir.`
        : `c<sub>1,${u}</sub> + (${alt.subLen} &gt; f<sub>2</sub>(${u})) = <b>${alt.total} &gt; ${sol.f[1]}</b>. ${u} düğümünden sonra en kısa olmayan bir alt yol seçmek toplamı mutlaka büyütür; bu yüzden en kısa yolun her kalan parçası da en kısa olmak zorundadır.`;
    }

    $(el, '#b6fill').onclick = () => {
      traced = sol.path.slice();
      traceOk = true;
      const ev = evalPath(P, traced);
      traceMsg = `→ Optimal yol: <b>${pathStr(traced)}</b> (${ev.legs.join(' + ')} = <b>${ev.sum}</b>).`;
      draw();
    };
    $(el, '#b6rst').onclick = () => {
      traced = [1];
      traceOk = true;
      traceMsg = '1 numaralı düğümden başla: tablodaki j* kararını izleyerek sonraki düğüme tıkla.';
      draw();
    };

    mountMcq($(el, '#m6'), sc.optQ);
    onResize(el, draw);
    draw();
    drawPo();
  }

  // ------------------------------------------------------------------ Adım 7 · Neden verimli? (notlarda yok)
  function s7(el) {
    let S = 5, m = 3;
    let joeMode = false;

    el.innerHTML = `${kick('Verimlilik · İşlem sayısı')}
    <h2>Tüm yolları saymak yerine neden DP?</h2>
    <p>Ders notu (s. 84) büyük ağlarda DP'nin tüm yolları tek tek saymaktan (<i>explicit enumeration</i>) çok daha verimli olduğunu söyler. Aşağıdaki kaydırıcılarla ağ büyüdükçe farkın nasıl açıldığını gör <span class="w-note">(sayım formülleri notlarda yok)</span>.</p>

    <div class="w-box">
      <div class="w-row" style="margin-bottom:8px">
        <button class="btn ghost sm" type="button" id="p7joe">📘 Joe Cougar (1-3-3-2-1)</button>
        <button class="btn ghost sm" type="button" id="p7mid">Orta ağ (S=6, m=4)</button>
        <button class="btn ghost sm" type="button" id="p7big">Büyük ağ (S=10, m=6)</button>
      </div>
      <div class="w-grid2">
        <label style="font-size:13.5px">Stage sayısı <b>S = <span id="v7s">5</span></b> <span class="w-note">(ara katman: S − 2)</span>
          <input type="range" id="r7s" min="3" max="10" step="1" value="5" aria-label="stage sayısı S">
        </label>
        <label style="font-size:13.5px">Her ara katmanda düğüm <b>m = <span id="v7m">3</span></b>
          <input type="range" id="r7m" min="2" max="8" step="1" value="3" aria-label="ara katman düğüm sayısı m">
        </label>
      </div>
      <div class="dpn-kpi" id="k7"></div>
      <div class="w-svgwrap"><svg class="w-chart" id="svg7" viewBox="0 0 680 235" role="img" aria-label="Tüm yol sayısı ile DP arc sayısının logaritmik karşılaştırma grafiği"></svg></div>
      <div class="w-note" id="n7" style="margin-top:6px"></div>
    </div>

    <div id="q7"></div>
    <div id="done7"></div>`;

    function draw() {
      $(el, '#v7s').textContent = String(S);
      $(el, '#v7m').textContent = String(m);
      $(el, '#r7s').value = String(S);
      $(el, '#r7m').value = String(m);

      const st = joeMode ? joeComplexity() : complexityStats(S, m);
      const ratio = st.paths >= st.dpArcs ? `${dec(st.paths / st.dpArcs, 1)}× daha az arc` : 'küçük ağ (yakın)';
      $(el, '#k7').innerHTML = `
        <div><div class="k">Toplam yol (kaba kuvvet)</div><div class="v bad">${fmtInt(st.paths)}</div></div>
        <div><div class="k">DP arc sayısı</div><div class="v hi">${fmtInt(st.dpArcs)}</div></div>
        <div><div class="k">Toplama + karşılaştırma</div><div class="v">${fmtInt(st.enumOps)} vs <span class="w-ok">${fmtInt(st.dpOps)}</span></div></div>
        <div><div class="k">DP kazancı</div><div class="v ac">${ratio}</div></div>`;

      $(el, '#n7').innerHTML = joeMode
        ? '<b>Joe Cougar (1 – 3 – 3 – 2 – 1):</b> 3 × 3 × 2 = <b>18</b> yol (54 toplama + 17 karşılaştırma = 71 işlem). DP her arc\'a yalnız bir kez bakar: <b>20 arc</b> (18 toplama + 11 karşılaştırma = 29 işlem).'
        : `<b>1 – ${Array(S - 2).fill(m).join(' – ')} – 1 ağı:</b> Tüm yollar = m<sup>S−2</sup> = ${m}<sup>${S - 2}</sup> = <b>${fmtInt(st.paths)}</b> (üstel). DP arc sayısı = 2m + (S−3)m² = <b>${fmtInt(st.dpArcs)}</b> (polinom).`;

      // Log10 grafik: S = 3..10 (mevcut m için)
      const svgEl = $(el, '#svg7');
      const H = 235, L = 46, Rt = 18, T = 34, B = 36;
      const W = fitW(svgEl, H);
      const sVals = [3, 4, 5, 6, 7, 8, 9, 10];
      const maxLog = Math.max(2, Math.ceil(Math.log10(Math.pow(m, 8))));
      const X = (sv) => L + ((sv - 3) / 7) * (W - L - Rt);
      const Y = (val) => H - B - (Math.log10(Math.max(1, val)) / maxLog) * (H - T - B);

      let g = '';
      // Üstte çakışmasız sabit açıklama (legend)
      g += `<line x1="${L}" y1="14" x2="${L + 20}" y2="14" stroke="var(--bad)" stroke-width="2.5"/>`;
      g += `<text x="${L + 26}" y="18" style="font-size:11.5px;font-weight:700;fill:var(--bad)">Tüm yollar (m^(S−2))</text>`;
      const lx2 = W < 420 ? W - 118 : L + 185;
      g += `<line x1="${lx2}" y1="14" x2="${lx2 + 20}" y2="14" stroke="var(--good)" stroke-width="2.5"/>`;
      g += `<text x="${lx2 + 26}" y="18" style="font-size:11.5px;font-weight:700;fill:var(--good)">DP arc sayısı</text>`;

      // Yatay ızgara (log10 basamakları; fazla sık olmasın diye adım 1 veya 2)
      const yStep = maxLog > 5 ? 2 : 1;
      for (let e = 0; e <= maxLog; e += yStep) {
        const py = Y(Math.pow(10, e));
        g += `<line x1="${L}" y1="${py.toFixed(1)}" x2="${W - Rt}" y2="${py.toFixed(1)}" stroke="var(--line)" stroke-width="0.9"/>`;
        const lbl = e === 0 ? '1' : e === 1 ? '10' : `10${String(e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`;
        g += `<text x="${L - 7}" y="${(py + 4).toFixed(1)}" text-anchor="end" style="font-family:var(--mono);font-size:11.5px">${lbl}</text>`;
      }

      // Eksenler
      g += `<line x1="${L}" y1="${H - B}" x2="${W - Rt}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${H - B}" stroke="var(--ink)" stroke-width="1.3"/>`;
      sVals.forEach((sv) => {
        const px = X(sv);
        g += `<line x1="${px.toFixed(1)}" y1="${H - B}" x2="${px.toFixed(1)}" y2="${H - B + 4}" stroke="var(--ink)"/>`;
        g += `<text x="${px.toFixed(1)}" y="${H - B + 18}" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px;font-weight:${sv === S ? 700 : 400};fill:${sv === S ? 'var(--acc)' : 'var(--muted)'}">${sv}</text>`;
      });
      g += `<text x="${(L + W - Rt) / 2}" y="${H - 4}" text-anchor="middle" style="font-size:11.5px;fill:var(--muted)">Stage sayısı (S) · logaritmik ölçek</text>`;

      // Seçili S dikey çizgisi
      g += `<line x1="${X(S).toFixed(1)}" y1="${T}" x2="${X(S).toFixed(1)}" y2="${H - B}" stroke="var(--acc)" stroke-dasharray="4 3" stroke-width="1.3" opacity="0.65"/>`;

      // Eğriler
      const pPts = sVals.map((sv) => `${X(sv).toFixed(1)},${Y(complexityStats(sv, m).paths).toFixed(1)}`).join(' ');
      const dPts = sVals.map((sv) => `${X(sv).toFixed(1)},${Y(complexityStats(sv, m).dpArcs).toFixed(1)}`).join(' ');
      g += `<polyline points="${pPts}" fill="none" stroke="var(--bad)" stroke-width="2.5"/>`;
      g += `<polyline points="${dPts}" fill="none" stroke="var(--good)" stroke-width="2.5"/>`;

      // Seçili S noktaları
      const curSt = complexityStats(S, m);
      g += `<circle cx="${X(S).toFixed(1)}" cy="${Y(curSt.paths).toFixed(1)}" r="5" fill="var(--bad)" stroke="var(--card)" stroke-width="1.6"/>`;
      g += `<circle cx="${X(S).toFixed(1)}" cy="${Y(curSt.dpArcs).toFixed(1)}" r="5" fill="var(--good)" stroke="var(--card)" stroke-width="1.6"/>`;

      svgEl.innerHTML = g;
    }

    $(el, '#r7s').addEventListener('input', (e) => { joeMode = false; S = +e.target.value; draw(); });
    $(el, '#r7m').addEventListener('input', (e) => { joeMode = false; m = +e.target.value; draw(); });
    $(el, '#p7joe').onclick = () => { joeMode = true; S = 5; m = 3; draw(); };
    $(el, '#p7mid').onclick = () => { joeMode = false; S = 6; m = 4; draw(); };
    $(el, '#p7big').onclick = () => { joeMode = false; S = 10; m = 6; draw(); };

    mountQ($(el, '#q7'), effSpec(), () => {
      $(el, '#done7').innerHTML = '<div class="w-callout"><b>Neden böyle?</b> Bir ara düğüme kaç farklı yoldan gelinirse gelinsin, DP o düğümden hedefe en kısa yolu <i>bir kez</i> hesaplar ve saklar. Üstel yol patlamasını bu alt-problem paylaşımı kırar.</div>';
    });

    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 8 · Sıra sende (4 stage'li yeni ağ)
  function s8(el, sc) {
    const T = sc.turn;
    const P = T.P, sol = T.sol, dest = P.n;
    const st3 = P.stages[2], st2 = P.stages[1];
    let done3 = false;
    let done2 = false;
    let done1Q = 0;
    let traced = [1];
    let traceDone = false;
    let traceMsg = '';
    let traceOk = true;

    el.innerHTML = `${kick(T.notInNotes ? 'Sıra sende · Yeni ağ (notlarda yok)' : 'Sıra sende · Yeni ağ')}
    <h2>Baştan sona kendin çöz</h2>
    <p>4 stage'li bu ağda <b>1 numaralı düğümden ${dest} hedefine</b> en kısa yolu geriye doğru hesapla, sonra ileriye doğru rotayı işaretle (f<sub>4</sub>(${dest}) = 0).</p>

    <div class="w-box">
      <div class="w-svgwrap"><svg class="w-chart" id="svg8" viewBox="0 0 680 300" role="img" aria-label="Sıra sende 4 stage ağ problemi"></svg></div>
    </div>

    <div class="w-box">
      <b>① Stage 3 tablosu</b> <span class="w-note">(hedefe tek arc var)</span>
      <div id="t8a" style="margin-top:8px"></div>
    </div>

    <p class="w-note" id="w8b">Stage 2 tablosu, Stage 3 doğru tamamlanınca açılır.</p>
    <div class="w-box" id="p8b" hidden>
      <b>② Stage 2 tablosu:</b> f<sub>2</sub>(i) = min<sub>j</sub> { c<sub>ij</sub> + f<sub>3</sub>(j) }
      <div id="t8b" style="margin-top:8px"></div>
    </div>

    <p class="w-note" id="w8c">Stage 1 ve ileri izleme, Stage 2 doğru tamamlanınca açılır.</p>
    <div class="w-box" id="p8c" hidden>
      <b>③ Stage 1 ve optimal rota</b>
      <div id="q8_1" style="margin-top:8px"></div>
      <div id="q8_2"></div>
      <div style="margin-top:10px">
        <b>Optimal rotayı 1'den ${dest} hedefine ileriye doğru tıkla:</b>
        <div class="dpn-pills" id="p8path"></div>
        <div class="w-row">
          <button class="btn ghost sm" type="button" id="b8show">Rotayı göster</button>
          <button class="btn ghost sm" type="button" id="b8rst">↻ Sıfırla</button>
        </div>
        <div class="w-fb" id="fb8p"></div>
      </div>
    </div>

    <div id="done8"></div>`;

    function draw() {
      const known = { [dest]: 0 };
      const bestArcs = {};
      if (done3) st3.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = dest; });
      if (done2) st2.forEach((i) => { known[i] = sol.f[i]; bestArcs[i] = sol.nxt[i]; });
      if (done1Q >= 2) { known[1] = sol.f[1]; bestArcs[1] = sol.nxt[1]; }

      const cur = traced[traced.length - 1];
      const nextNodes = done2 && cur !== dest ? P.stages[traced.length] : [];

      drawNetSvg($(el, '#svg8'), P, {
        activeStage: !done3 ? 2 : !done2 ? 1 : 0,
        selectedNode: done2 ? cur : null,
        clickableNodes: nextNodes,
        known,
        bestArcs,
        path: done2 ? traced : null,
        showWeights: 'all',
        onNodeClick: pickStep,
      });

      if (done2) {
        const pbox = $(el, '#p8path');
        pbox.innerHTML = nextNodes.map((j) => `<button class="dpn-pill" type="button" data-nx="${j}">→ düğüm ${j} (c = ${P.c[cur][j]})</button>`).join('');
        pbox.querySelectorAll('[data-nx]').forEach((b) => (b.onclick = () => pickStep(+b.dataset.nx)));
        const fb = $(el, '#fb8p');
        fb.className = 'w-fb ' + (traceOk ? (traceDone ? 'ok' : '') : 'bad');
        fb.innerHTML = traceMsg;
      }
    }

    function checkFinish() {
      if (done1Q >= 2 && traceDone) {
        const g = T.greedy;
        $(el, '#done8').innerHTML = `<div class="w-callout"><b>Çözüm tamam!</b> Optimal yol: <b>${pathStr(sol.path)}</b>, uzunluk <b>f<sub>1</sub>(1) = ${sol.f[1]}</b>. Karşılaştırma: açgözlü (greedy) seçim <b>${pathDash(g.path)} = ${g.len}</b> verirdi — DP <b>${g.len - sol.f[1]}</b> birim daha kısa yolu buldu.</div>`;
      }
    }

    function pickStep(j) {
      const cur = traced[traced.length - 1];
      if (cur === dest) return;
      if (j === sol.nxt[cur]) {
        traced.push(j);
        traceOk = true;
        if (j === dest) {
          traceDone = true;
          const ev = evalPath(P, traced);
          traceMsg = `✓ Rota tamam: <b>${pathStr(traced)}</b> (${ev.legs.join(' + ')} = ${ev.sum}).`;
          checkFinish();
        } else {
          traceMsg = `✓ ${cur} → ${j}. Şimdi düğüm ${j} için optimal sonraki düğümü seç.`;
        }
      } else {
        traceOk = false;
        traceMsg = `✗ Düğüm ${cur} için minimumu veren sonraki düğüm bu değil; tablondaki j* değerine bak.`;
      }
      draw();
    }

    mountTable($(el, '#t8a'), stage4Table(T), () => {
      done3 = true;
      $(el, '#w8b').hidden = true;
      $(el, '#p8b').hidden = false;
      mountTable($(el, '#t8b'), stageTable(P, sol, 1, 'full'), () => {
        done2 = true;
        $(el, '#w8c').hidden = true;
        $(el, '#p8c').hidden = false;
        const sp = stage1Specs(P, sol, T.greedy);
        mountQ($(el, '#q8_1'), sp[0], () => { done1Q++; checkFinish(); draw(); });
        mountQ($(el, '#q8_2'), sp[1], () => { done1Q++; checkFinish(); draw(); });
        $(el, '#b8show').onclick = () => {
          traced = sol.path.slice();
          traceDone = true;
          traceOk = true;
          const ev = evalPath(P, traced);
          traceMsg = `→ Optimal rota: <b>${pathStr(traced)}</b> (${ev.legs.join(' + ')} = ${ev.sum}).`;
          checkFinish();
          draw();
        };
        $(el, '#b8rst').onclick = () => {
          traced = [1];
          traceDone = false;
          traceOk = true;
          traceMsg = '';
          draw();
        };
        draw();
      });
      draw();
    });

    onResize(el, draw);
    draw();
  }

  // ------------------------------------------------------------------ Adım 9 · Özet ve tuzak testi
  function s9(el, sc) {
    el.innerHTML = `${kick('Özet ve sınav tuzakları')}
    <h2>Sınavda 5 adımda çöz</h2>
    <div class="w-box"><ol class="w-steps">
      <li><b>Stage, state ve sınır koşulunu yaz:</b> Stage t = t. adımdaki düğüm katmanı, state i = bulunulan düğüm, hedef düğümde <b>f<sub>N</sub>(n) = 0</b>.</li>
      <li><b>Sondan başa (backward) başla:</b> Önce Stage N−1 düğümleri için tek arc uzunluklarını yaz: f<sub>N−1</sub>(i) = c<sub>i,n</sub>.</li>
      <li><b>Her stage'de recursion uygula:</b> f<sub>t</sub>(i) = min<sub>j</sub> { c<sub>ij</sub> + f<sub>t+1</sub>(j) }. Her state i için hem f<sub>t</sub>(i) değerini hem de minimumu veren sonraki düğümü (<b>j*</b>) işaretle.</li>
      <li><b>İleriye doğru yolu oku (retrace):</b> 1'den başlayıp her düğümde işaretlediğin j* kararını hedefe kadar izle; arc uzunluklarının toplamı f<sub>1</sub>(1) ile eşit olmalı.</li>
      <li><b>Tuzaklara düşme:</b> Yalnız c<sub>ij</sub>'ye bakmak (açgözlü) yetmez; c<sub>ij</sub> + f<sub>t+1</sub>(j) toplanır. En uzun yol istenirse min yerine max alınır (notlarda yok).</li>
    </ol></div>

    <div id="quiz9"></div>

    <div class="w-row" style="margin-top:12px">
      <a class="btn ghost" href="#/d/dp-network">🧮 DP Network alıştırması</a>
      <a class="btn ghost" href="#/t/6.2/kavram">✅ 6.2 kavram testi</a>
    </div>
    <p class="w-note">Kaynak: ders notu s. 83–89 (6.1–6.3, Winston 18.1–18.2).</p>`;

    mountQuiz($(el, '#quiz9'), sc.quiz);
  }

  const RENDER = [s1, s2, s3, s4, s5, s6, s7, s8, s9];

  function mount(host, o) {
    K.injectStyle('dpn-walk-style', CSS);
    K.mountWalk(host, o, { steps: STEPS, render: RENDER, scenario });
  }

  OR.registerWalk({
    topic: '6.2',
    title: 'Adım adım: DP – Network (Shortest Path)',
    steps: STEPS.map((s) => s.t),
    scenario,
    mount,
    _: {
      JOE_NAMES,
      COUNTER_NET,
      isLosingPos,
      matchBotMove,
      matchSpec,
      greedyPath,
      evalPath,
      genMainNetwork,
      genTurnNetwork,
      greedyMcq,
      conceptMcqs,
      optimalityMcq,
      stage4Table,
      stageTable,
      stage1Table,
      stage1Specs,
      complexityStats,
      joeComplexity,
      effSpec,
      genQuiz,
    },
  });
})();
