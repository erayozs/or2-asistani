/* Çıkmış sorular – batch 03: Branch & Bound (IP, Mixed, Binary, Knapsack) + Interior Point */
OR.addExam([
  {
    n: 5,
    topic: 'bnb',
    ref: ['2.5.2'],
    title: 'Binary IP – Branch & Bound',
    q: String.raw`<p>Use Branch and Bound method to find the optimal solution to the following IP:</p>
\[\begin{aligned}
\max\ z &= 11x_1 + 2x_2 \\
\text{s.t.}\quad 2x_1 + x_2 &\le 1 \\
x_1 + 3x_2 &\le 2 \\
x_i &= 0\text{ or }1
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 0,\ x_2 = 0,\ z^* = 0\)`,
    sol: String.raw`<h4>1. LP Relaxation (LR)</h4>
<p>Binary IP olduğu için \(x_i \in \{0, 1\}\) koşulu yerine \(0 \le x_i \le 1\) (\(i = 1, 2\)) yazılarak LR elde edilir. Feasible bölgenin köşe noktalarını kontrol edelim:</p>
<ul>
  <li>\((0, 0) \Rightarrow z = 0\)</li>
  <li>\((0.50, 0)\): \(2(0.50) + 0 = 1 \le 1\), \(0.50 + 0 = 0.50 \le 2 \Rightarrow z = 11(0.50) = 5.50\)</li>
  <li>\((0, 0.67)\): \(0 + 0.67 \le 1\), \(0 + 3(0.67) = 2 \le 2 \Rightarrow z = 2(0.67) = 1.33\)</li>
  <li>İki kısıtın kesişimi \((0.20, 0.60) \Rightarrow z = 11(0.20) + 2(0.60) = 3.40\)</li>
</ul>
<p>Dolayısıyla kök (LR) optimumu \(x_1 = 0.50,\ x_2 = 0,\ z = 5.50\) (UB = 5.50). \(x_1\) kesirli olduğu için \(x_1\) üzerinden binary branching yapılır (\(x_1 = 0\) ve \(x_1 = 1\)).</p>

<h4>2. Branch &amp; Bound Ağacı (Jumptracking)</h4>
<table>
  <thead>
    <tr><th>Subproblem</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR (Kök)</b></td><td>\(0 \le x_1, x_2 \le 1\)</td><td>\((0.50,\ 0)\)</td><td>\(5.50\)</td><td><b>Branch</b> (\(x_1 = 0.50\) kesirli)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_1 = 0\)</td><td>\((0,\ 0.67)\)</td><td>\(1.33\)</td><td><b>Branch</b> (\(x_2 = 0.67\) kesirli; \(x_2 \le 1\) ve \(3x_2 \le 2 \Rightarrow x_2 \le 0.67\))</td></tr>
    <tr><td><b>P2</b></td><td>\(x_1 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: \(2(1) + x_2 \le 1 \Rightarrow x_2 \le -1\), \(x_2 \ge 0\) ile çelişir</td></tr>
    <tr><td><b>P3</b></td><td>\(x_1 = 0,\ x_2 = 0\)</td><td>\((0,\ 0)\)</td><td>\(0\)</td><td><b>Fathomed (Candidate, LB = 0)</b>: tüm değişkenler binary ve feasible</td></tr>
    <tr><td><b>P4</b></td><td>\(x_1 = 0,\ x_2 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: \(0 + 3(1) = 3 \not\le 2\)</td></tr>
  </tbody>
</table>

<h4>3. Sonuç</h4>
<div class="box">Aktif (branch edilmeyi bekleyen) alt problem kalmadı. Optimal binary çözüm: <b>\(x_1 = 0,\ x_2 = 0,\ z^* = 0\)</b>.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> \((0, 0)\) gibi sıfır çözümünün optimal çıkması şaşırtıcı gelebilir; ancak 1. kısıt (\(2x_1 + x_2 \le 1\)) \(x_1 = 1\)'i, 2. kısıt (\(x_1 + 3x_2 \le 2\)) ise \(x_2 = 1\)'i imkânsız kılar. Orijinal IP'nin tek feasible noktası \((0, 0)\)'dır.</div>`,
  },

  {
    n: 17,
    topic: 'bnb',
    ref: ['2.5.3'],
    title: '0-1 Knapsack – Branch & Bound (W = 40)',
    q: String.raw`<p>Solve the knapsack problem below if the maximum possible total weight is 40. Interpret the results.</p>
<table>
  <thead>
    <tr><th>Item</th><th>Weight</th><th>Value</th></tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>15</td><td>20</td></tr>
    <tr><td>2</td><td>12</td><td>24</td></tr>
    <tr><td>3</td><td>9</td><td>15</td></tr>
    <tr><td>4</td><td>8</td><td>14</td></tr>
  </tbody>
</table>`,
    ans: String.raw`\(x_1 = 1,\ x_2 = 1,\ x_3 = 1,\ x_4 = 0,\ z^* = 59\) (toplam ağırlık \(36 \le 40\))`,
    sol: String.raw`<h4>1. Model ve Oran Sıralaması (Inspection)</h4>
<p>\(x_i = 1\) eğer \(i\). eşya çantaya alınırsa, \(0\) aksi halde (\(i = 1, 2, 3, 4\)):</p>
\[\begin{aligned}
\max\ z &= 20x_1 + 24x_2 + 15x_3 + 14x_4 \\
\text{s.t.}\quad 15x_1 + 12x_2 + 9x_3 + 8x_4 &\le 40 \\
x_i &\in \{0, 1\}
\end{aligned}\]
<p>Knapsack B&amp;B yönteminde her alt problemin LP relaxation'ı <b>birim ağırlık başına değer</b> oranlarına (\(r_i = c_i / a_i\)) göre büyükten küçüğe doldurularak (inspection) çözülür:</p>
<table>
  <thead>
    <tr><th>Eşya</th><th>Değer (\(c_i\))</th><th>Ağırlık (\(a_i\))</th><th>Oran \(r_i = c_i / a_i\)</th><th>Öncelik Sırası</th></tr>
  </thead>
  <tbody>
    <tr><td>2</td><td>24</td><td>12</td><td>\(24 / 12 = 2.00\)</td><td><b>1.</b></td></tr>
    <tr><td>4</td><td>14</td><td>8</td><td>\(14 / 8 = 1.75\)</td><td><b>2.</b></td></tr>
    <tr><td>3</td><td>15</td><td>9</td><td>\(15 / 9 \approx 1.67\)</td><td><b>3.</b></td></tr>
    <tr><td>1</td><td>20</td><td>15</td><td>\(20 / 15 \approx 1.33\)</td><td><b>4.</b></td></tr>
  </tbody>
</table>
<p>Doldurma sırası: <b>\(x_2 \to x_4 \to x_3 \to x_1\)</b>.</p>

<h4>2. Branch &amp; Bound Ağacı (Jumptracking)</h4>
<p><b>LR (Kök):</b> Kapasite 40. Sırayla \(x_2 = 1\) (kalan 28), \(x_4 = 1\) (kalan 20), \(x_3 = 1\) (kalan 11), \(x_1 = 11 / 15 \approx 0.73\). Toplam \(z = 24 + 14 + 15 + 20(0.7333) = 67.67\). Kesirli \(x_1\) üzerinden dallanılır.</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2, x_3, x_4)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR</b></td><td>—</td><td>\((0.73,\ 1,\ 1,\ 1)\)</td><td>\(67.67\)</td><td><b>Branch</b> (\(x_1\) kesirli)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_1 = 0\)</td><td>\((0,\ 1,\ 1,\ 1)\)</td><td>\(53.00\)</td><td><b>Fathomed (Candidate, LB = 53)</b>: tümü integer (ağırlık \(29 \le 40\))</td></tr>
    <tr><td><b>P2</b></td><td>\(x_1 = 1\)</td><td>\((1,\ 1,\ 0.56,\ 1)\)</td><td>\(66.33\)</td><td><b>Branch</b> (\(x_3 = 5 / 9 \approx 0.56\) kesirli; \(66.33 \gt 53\))</td></tr>
    <tr><td><b>P3</b></td><td>\(x_1 = 1,\ x_3 = 0\)</td><td>\((1,\ 1,\ 0,\ 1)\)</td><td>\(58.00\)</td><td><b>Fathomed (Yeni Candidate, LB = 58)</b>: tümü integer (ağırlık \(35 \le 40\); P1 geçersiz)</td></tr>
    <tr><td><b>P4</b></td><td>\(x_1 = 1,\ x_3 = 1\)</td><td>\((1,\ 1,\ 1,\ 0.50)\)</td><td>\(66.00\)</td><td><b>Branch</b> (\(x_4 = 4 / 8 = 0.50\) kesirli; \(66 \gt 58\))</td></tr>
    <tr><td><b>P5</b></td><td>\(x_1 = 1,\ x_3 = 1,\ x_4 = 0\)</td><td>\((1,\ 1,\ 1,\ 0)\)</td><td>\(59.00\)</td><td><b>Fathomed (Yeni Candidate, LB = 59)</b>: tümü integer (ağırlık \(36 \le 40\); P3 geçersiz)</td></tr>
    <tr><td><b>P6</b></td><td>\(x_1 = 1,\ x_3 = 1,\ x_4 = 1\)</td><td>\((1,\ 0.67,\ 1,\ 1)\)</td><td>\(65.00\)</td><td><b>Branch</b> (\(x_2 = 8 / 12 \approx 0.67\) kesirli; \(65 \gt 59\))</td></tr>
    <tr><td><b>P7</b></td><td>\(x_1 = 1,\ x_3 = 1,\ x_4 = 1,\ x_2 = 0\)</td><td>\((1,\ 0,\ 1,\ 1)\)</td><td>\(49.00\)</td><td><b>Fathomed (Bound &amp; Integer)</b>: \(z = 49 \le \text{LB} = 59\)</td></tr>
    <tr><td><b>P8</b></td><td>\(x_1 = 1,\ x_3 = 1,\ x_4 = 1,\ x_2 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: ağırlık \(15 + 12 + 9 + 8 = 44 \gt 40\)</td></tr>
  </tbody>
</table>
<p><i>Not:</i> P2'de kalan kapasite \(40 - 15 - 12 - 8 = 5\), bu yüzden \(x_3 = 5 / 9 \approx 0.56\) ve \(z = 20 + 24 + 14 + 15(5 / 9) = 66.33\). P4'te kalan kapasite \(40 - 15 - 9 - 12 = 4 \Rightarrow x_4 = 0.50\). P6'da kalan kapasite \(40 - 15 - 9 - 8 = 8 \Rightarrow x_2 = 8 / 12 \approx 0.67\).</p>

<h4>3. Sonuçların Yorumu</h4>
<div class="box">Optimal çözüm <b>P5</b> düğümünde elde edilir: <b>Eşya 1, Eşya 2 ve Eşya 3</b> çantaya alınmalı, <b>Eşya 4</b> alınmamalıdır (\(x_1 = x_2 = x_3 = 1,\ x_4 = 0\)). Toplam ağırlık \(15 + 12 + 9 = 36\) birimdir (40 birimlik sınırın 4 birim altında kalır) ve elde edilen maksimum toplam değer <b>\(z^* = 59\)</b>'dur.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Oranı en yüksek ikinci eşya olan Eşya 4 (\(r_4 = 1.75\)) optimal çözüme girmez; çünkü Eşya 1, 2, 3 kombinasyonu kapasiteyi daha iyi doldurup (36'ya karşı 35) 1 birim fazla değer (59'a karşı 58) üretir. Knapsack'te sadece oranlara bakıp durmak (greedy) her zaman optimal vermez.</div>`,
  },

  {
    n: 19,
    topic: 'bnb',
    ref: ['2.5.2'],
    title: '4-Queens Problemi – Binary IP & Branch & Bound',
    q: String.raw`<p>Please use B&amp;B to determine a way if any exists to place four queens on a \(4 \times 4\) chessboard so that no queen can capture another queen (<i>Hint: Let \(x_{ij} = 1\) if a queen is placed in row \(i\) and column \(j\) of the chessboard and \(x_{ij} = 0\) otherwise. A queen can move in a straight line vertically, horizontally, or diagonally, any number of unoccupied squares. She captures in the same way that she moves, replacing the opposing piece that got in her way</i>).</p>`,
    ans: String.raw`Çözüm vardır: \(x_{12} = x_{24} = x_{31} = x_{43} = 1\) (diğer tüm \(x_{ij} = 0\)), \(z^* = 4\) (ayna simetriği: \((1,3),(2,1),(3,4),(4,2)\))`,
    sol: String.raw`<h4>1. Binary IP Formülasyonu</h4>
<p>İpucundaki tanımı kullanarak \(x_{ij} \in \{0, 1\}\) (\(i, j = 1, 2, 3, 4\)) binary değişkenlerini tanımlayalım. 4 satıra 4 vezir yerleştirileceği ve iki vezir aynı satır/sütunda olamayacağı için her satırda ve her sütunda <b>tam olarak 1</b> vezir bulunmalı; her köşegende ise <b>en fazla 1</b> vezir bulunmalıdır:</p>
\[\begin{aligned}
\max\ z &= \sum_{i=1}^{4}\sum_{j=1}^{4} x_{ij} \quad (\text{hedef: } z = 4\text{ sağlayan feasible yerleşim bulmak}) \\
\text{s.t.}\quad \sum_{j=1}^{4} x_{ij} &= 1 \quad (i = 1, 2, 3, 4) \qquad\text{(satır kısıtları)} \\
\sum_{i=1}^{4} x_{ij} &= 1 \quad (j = 1, 2, 3, 4) \qquad\text{(sütun kısıtları)} \\
\sum_{i - j = k} x_{ij} &\le 1 \quad (k = -2, -1, 0, 1, 2) \qquad\text{(ana köşegenler)} \\
\sum_{i + j = k} x_{ij} &\le 1 \quad (k = 3, 4, 5, 6, 7) \qquad\text{(ters köşegenler)} \\
x_{ij} &\in \{0, 1\}
\end{aligned}\]
<p><i>Not:</i> Satır toplamları 1 olduğundan her feasible nokta \(z = 4\) verir (dolayısıyla \(\text{UB} = 4\)). İlk feasible integer çözüm bulunduğu anda \(z = 4 = \text{UB}\) olacağından arama durabilir ("determine a way if any exists").</p>

<h4>2. Branch &amp; Bound Ağacı</h4>
<p>Kök LP relaxation'da (LR) kesirli çözümler vardır (örneğin \((1,2),(2,4),(3,1),(4,3)\) ile \((1,3),(2,1),(3,4),(4,2)\) yerleşimlerinin ortalaması \(0.50\) değerleriyle \(z = 4\) verir). 1. satır kısıtı \(x_{11} + x_{12} + x_{13} + x_{14} = 1\) olduğundan 1. satırdaki vezirin konumu üzerinden dallanabiliriz (\(x_{11}=1,\ x_{12}=1,\ x_{13}=1,\ x_{14}=1\)) ve her dalda kısıtların zorladığı değişken değerleri ile LP relaxation'ı çözeriz:</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Relaxation Çözümü / Zorlanan Değerler</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR</b></td><td>\(0 \le x_{ij} \le 1\)</td><td>Kesirli (örn. 8 hücre \(0.50\))</td><td>\(4\)</td><td><b>Branch</b> (1. satırda \(x_{1j} = 1\) seçimi)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_{11} = 1\)</td><td>1. satır, 1. sütun ve \((2,2),(3,3),(4,4)\) sıfır olur. Kalan 6 hücre \((2,3),(2,4),(3,2),(3,4),(4,2),(4,3)\) için tek LP çözümü hepsinin \(0.50\) olmasıdır.</td><td>\(4\)</td><td><b>Branch</b> (\(x_{23} = 0.50\) kesirli → \(x_{23}=0\) / \(x_{23}=1\))</td></tr>
    <tr><td><b>P1a</b></td><td>\(x_{11} = 1,\ x_{23} = 0\)</td><td>2. satır \(\Rightarrow x_{24}=1\); 4. sütun ve ters köşegen \((2,4),(3,3),(4,2)\) \(\Rightarrow x_{34}=x_{42}=0\); 3. satır \(\Rightarrow x_{32}=1\); ana köşegen \((3,2),(4,3)\) \(\Rightarrow x_{43}=0\). 4. satırda tüm hücreler \(0\) olur!</td><td>—</td><td><b>Fathomed (Infeasible)</b>: 4. satır toplamı \(0 \ne 1\) (maks. 3 vezir sığar)</td></tr>
    <tr><td><b>P1b</b></td><td>\(x_{11} = 1,\ x_{23} = 1\)</td><td>Köşegenler \((2,3),(3,4)\) ve \((2,3),(3,2)\) \(\Rightarrow x_{34}=x_{32}=0\). 3. satırda tüm hücreler \(0\) olur!</td><td>—</td><td><b>Fathomed (Infeasible)</b>: 3. satır toplamı \(0 \ne 1\)</td></tr>
    <tr><td><b>P2</b></td><td>\(x_{12} = 1\)</td><td>1. satır, 2. sütun ve köşegenler \(\Rightarrow x_{21}=x_{22}=x_{23}=0 \Rightarrow\) <b>2. satır \(x_{24}=1\)</b> zorlar \(\Rightarrow\) 4. sütun ve köşegen \(x_{33}=x_{34}=0 \Rightarrow\) <b>3. satır \(x_{31}=1\)</b> zorlar \(\Rightarrow\) 1. sütun \(x_{41}=0 \Rightarrow\) <b>4. satır \(x_{43}=1\)</b> zorlar.</td><td>\(4\)</td><td><b>Fathomed (Candidate, LB = 4 = UB)</b>: tüm değişkenler binary, tüm köşegenler \(\le 1\) ✓</td></tr>
  </tbody>
</table>
<p><i>Not:</i> P1 düğümünde \(x_{23} = t\) dersek satır/sütun eşitlikleri \(x_{24} = x_{43} = x_{32} = 1 - t\) ve \(x_{34} = x_{42} = t\) verir; \(x_{23} + x_{34} = 2t \le 1\) ve \(x_{32} + x_{43} = 2(1 - t) \le 1\) köşegen kısıtları birlikte yalnızca \(t = 0.50\)'ye izin verir. Bu yüzden P1a (\(t=0\)) ve P1b (\(t=1\)) anında infeasible çıkar.</p>

<h4>3. Bulunan Yerleşim (Tahta Görünümü)</h4>
<svg viewBox="0 0 200 200" width="190" height="190" role="img" aria-label="4x4 chessboard solution">
  <g font-family="sans-serif" font-size="12" fill="currentColor" text-anchor="middle">
    <text x="44" y="16">1</text><text x="84" y="16">2</text><text x="124" y="16">3</text><text x="164" y="16">4</text>
    <text x="12" y="49">1</text><text x="12" y="89">2</text><text x="12" y="129">3</text><text x="12" y="169">4</text>
  </g>
  <g stroke="currentColor" stroke-width="1">
    <rect x="24" y="24" width="40" height="40" fill="none"/>
    <rect x="64" y="24" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="104" y="24" width="40" height="40" fill="none"/>
    <rect x="144" y="24" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="24" y="64" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="64" y="64" width="40" height="40" fill="none"/>
    <rect x="104" y="64" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="144" y="64" width="40" height="40" fill="none"/>
    <rect x="24" y="104" width="40" height="40" fill="none"/>
    <rect x="64" y="104" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="104" y="104" width="40" height="40" fill="none"/>
    <rect x="144" y="104" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="24" y="144" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="64" y="144" width="40" height="40" fill="none"/>
    <rect x="104" y="144" width="40" height="40" fill="currentColor" fill-opacity="0.12"/>
    <rect x="144" y="144" width="40" height="40" fill="none"/>
  </g>
  <g stroke="currentColor" stroke-width="1.6" fill="none">
    <circle cx="84" cy="44" r="13"/><circle cx="164" cy="84" r="13"/>
    <circle cx="44" cy="124" r="13"/><circle cx="124" cy="164" r="13"/>
  </g>
  <g font-family="sans-serif" font-size="14" font-weight="700" fill="currentColor" text-anchor="middle">
    <text x="84" y="49">Q</text><text x="164" y="89">Q</text>
    <text x="44" y="129">Q</text><text x="124" y="169">Q</text>
  </g>
</svg>
<div class="box">P2 düğümünde \(\text{LB} = 4 = \text{UB}\) elde edildiği için arama durur. Vezirler <b>\((1,2),\ (2,4),\ (3,1),\ (4,3)\)</b> karelerine yerleştirilmelidir (\(x_{12} = x_{24} = x_{31} = x_{43} = 1\), diğerleri \(0\)). (Tamamlayıcı not: \(x_{13} = 1\) dalı bunun yatay ayna simetriği olan \((1,3),(2,1),(3,4),(4,2)\) çözümünü verir; \(x_{14} = 1\) ise \(x_{11} = 1\)'in simetriği olup infeasible'dır.)</div>`,
  },

  {
    n: 33,
    topic: 'bnb',
    ref: ['2.5.3'],
    title: 'Fenerbahçe SK Oyuncu Seçimi – Knapsack B&B',
    q: String.raw`<p>Fenerbahce SK is trying to determine which of the following players should be signed for contract extension: Alexsandro de Souza, Semih Şentürk, Gökhan Gönül, Uğur Boral, Diego Alfredo Moreno Lugano. The cost of signing each player and the value each player will add to the team are shown in Table below. Fenerbahce SK wants to sign the players who will add the most value to the team concerning the $17 million budget limit. Which of the players should be signed?</p>
<table>
  <thead>
    <tr><th>Player</th><th>Cost of signing player ($ millions)</th><th>Value added to the team</th></tr>
  </thead>
  <tbody>
    <tr><td>Alex</td><td>7</td><td>8</td></tr>
    <tr><td>Semih</td><td>5</td><td>7</td></tr>
    <tr><td>Gökhan</td><td>4</td><td>6</td></tr>
    <tr><td>Uğur</td><td>3</td><td>4</td></tr>
    <tr><td>Lugano</td><td>3</td><td>3</td></tr>
  </tbody>
</table>`,
    ans: String.raw`\(z^* = 21\) — iki alternatif optimal çözüm: <b>Alex, Gökhan, Uğur, Lugano</b> ($17M) veya <b>Alex, Semih, Gökhan</b> ($16M)`,
    sol: String.raw`<h4>1. Knapsack Modeli ve Oran Sıralaması</h4>
<p>Karar değişkenleri (\(x_i \in \{0, 1\}\)): \(x_1\) = Alex, \(x_2\) = Semih, \(x_3\) = Gökhan, \(x_4\) = Uğur, \(x_5\) = Lugano.</p>
\[\begin{aligned}
\max\ z &= 8x_1 + 7x_2 + 6x_3 + 4x_4 + 3x_5 \\
\text{s.t.}\quad 7x_1 + 5x_2 + 4x_3 + 3x_4 + 3x_5 &\le 17 \\
x_i &\in \{0, 1\}
\end{aligned}\]
<p>Değer/maliyet oranları (\(r_i = c_i / a_i\)):</p>
<table>
  <thead>
    <tr><th>Değişken</th><th>Oyuncu</th><th>Değer (\(c_i\))</th><th>Maliyet (\(a_i\))</th><th>Oran \(r_i\)</th><th>Sıra</th></tr>
  </thead>
  <tbody>
    <tr><td>\(x_3\)</td><td>Gökhan</td><td>6</td><td>4</td><td>\(6 / 4 = 1.50\)</td><td><b>1.</b></td></tr>
    <tr><td>\(x_2\)</td><td>Semih</td><td>7</td><td>5</td><td>\(7 / 5 = 1.40\)</td><td><b>2.</b></td></tr>
    <tr><td>\(x_4\)</td><td>Uğur</td><td>4</td><td>3</td><td>\(4 / 3 \approx 1.33\)</td><td><b>3.</b></td></tr>
    <tr><td>\(x_1\)</td><td>Alex</td><td>8</td><td>7</td><td>\(8 / 7 \approx 1.14\)</td><td><b>4.</b></td></tr>
    <tr><td>\(x_5\)</td><td>Lugano</td><td>3</td><td>3</td><td>\(3 / 3 = 1.00\)</td><td><b>5.</b></td></tr>
  </tbody>
</table>
<p>Doldurma sırası: <b>\(x_3 \to x_2 \to x_4 \to x_1 \to x_5\)</b>.</p>

<h4>2. Branch &amp; Bound Ağacı (Jumptracking + Integer-Objective Floor Kuralı)</h4>
<p>Tüm amaç katsayıları tam sayı olduğu için bir alt problemde elde edilebilecek tam sayı çözüm en fazla \(\lfloor z \rfloor\) olabilir (notlardaki Example 8 kuralı). Her adımda açık düğümler arasında en yüksek \(z\) değerine sahip olan dallandırılır:</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2, x_3, x_4, x_5)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR</b></td><td>—</td><td>\((0.71,\ 1,\ 1,\ 1,\ 0)\)</td><td>\(22.71\)</td><td><b>Branch</b> (\(x_1 = 5 / 7\) kesirli)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_1 = 0\)</td><td>\((0,\ 1,\ 1,\ 1,\ 1)\)</td><td>\(20.00\)</td><td><b>Fathomed (Candidate, LB = 20)</b>: tümü integer (maliyet \(15 \le 17\))</td></tr>
    <tr><td><b>P2</b></td><td>\(x_1 = 1\)</td><td>\((1,\ 1,\ 1,\ 0.33,\ 0)\)</td><td>\(22.33\)</td><td><b>Branch</b> (\(x_4 = 1 / 3\) kesirli; \(22.33 \gt 20\))</td></tr>
    <tr><td><b>P3</b></td><td>\(x_1 = 1,\ x_4 = 0\)</td><td>\((1,\ 1,\ 1,\ 0,\ 0.33)\)</td><td>\(22.00\)</td><td>Aktif (\(x_5 = 1 / 3\) kesirli) — sonra dallanacak</td></tr>
    <tr><td><b>P4</b></td><td>\(x_1 = 1,\ x_4 = 1\)</td><td>\((1,\ 0.60,\ 1,\ 1,\ 0)\)</td><td>\(22.20\)</td><td><b>Branch (en yüksek \(z\))</b>: \(x_2 = 3 / 5 = 0.60\) kesirli</td></tr>
    <tr><td><b>P5</b></td><td>\(x_1 = 1,\ x_4 = 1,\ x_2 = 0\)</td><td>\((1,\ 0,\ 1,\ 1,\ 1)\)</td><td>\(21.00\)</td><td><b>Fathomed (Yeni Candidate, LB = 21)</b>: tümü integer (maliyet \(17 \le 17\); P1 geçersiz)</td></tr>
    <tr><td><b>P6</b></td><td>\(x_1 = 1,\ x_4 = 1,\ x_2 = 1\)</td><td>\((1,\ 1,\ 0.50,\ 1,\ 0)\)</td><td>\(22.00\)</td><td>Aktif (\(x_3 = 0.50\) kesirli; \(22 \gt 21\))</td></tr>
    <tr><td><b>P7</b></td><td>P3 + \(x_5 = 0\)</td><td>\((1,\ 1,\ 1,\ 0,\ 0)\)</td><td>\(21.00\)</td><td><b>Fathomed (Bound &amp; Integer)</b>: \(z = 21 \le \text{LB} = 21\) — <b>alternatif optimal!</b> (maliyet \(16\))</td></tr>
    <tr><td><b>P8</b></td><td>P3 + \(x_5 = 1\)</td><td>\((1,\ 0.60,\ 1,\ 0,\ 1)\)</td><td>\(21.20\)</td><td><b>Fathomed (Bound, floor kuralı)</b>: tam sayı çözüm en fazla \(\lfloor 21.20 \rfloor = 21 \le \text{LB}\)</td></tr>
    <tr><td><b>P9</b></td><td>P6 + \(x_3 = 0\)</td><td>\((1,\ 1,\ 0,\ 1,\ 0.67)\)</td><td>\(21.00\)</td><td><b>Fathomed (Bound)</b>: \(z = 21.00 \le \text{LB} = 21\)</td></tr>
    <tr><td><b>P10</b></td><td>P6 + \(x_3 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: maliyet \(7 + 3 + 5 + 4 = 19 \gt 17\)</td></tr>
  </tbody>
</table>
<p><i>Not:</i> P3 ve P6'nın ikisi de \(z = 22.00\) olduğu için eşitlikte önce oluşturulan P3 dallandırıldı, ardından P6 dallandırıldı. P8'de floor kuralı kullanılmasa bile P8'in çocukları (\(x_2 = 0 \Rightarrow z = 17\) ve \(x_2 = 1 \Rightarrow z = 21\)) yine \(\text{LB} = 21\)'i aşmaz ve fathom edilir.</p>

<h4>3. Sonuç ve Yorum</h4>
<div class="box">Maksimum toplam değer <b>\(z^* = 21\)</b> olup iki alternatif optimal çözüm vardır:
<ul>
  <li><b>Çözüm 1 (P5):</b> Alex, Gökhan, Uğur ve Lugano (\(x = (1, 0, 1, 1, 1)\)) — toplam maliyet <b>$17 milyon</b>, değer <b>21</b>.</li>
  <li><b>Çözüm 2 (P7):</b> Alex, Semih ve Gökhan (\(x = (1, 1, 1, 0, 0)\)) — toplam maliyet <b>$16 milyon</b>, değer <b>21</b>.</li>
</ul>
Her iki seçim de $17 milyon bütçe sınırında aynı maksimum değeri (21) verir; pratikte $1 milyon bütçe tasarrufu sağladığı için <b>Alex, Semih ve Gökhan</b> seçeneği özellikle öne çıkar.</div>`,
  },

  {
    n: 51,
    topic: 'ipm',
    ref: ['5.0'],
    title: 'Interior Point – Initial Interior Point Seçimi',
    q: String.raw`<p>Determine an initial interior point for the LP model of the Advertisement Example:</p>
\[\begin{aligned}
\min\ & 50x_1 + 100x_2 \\
\text{s.t.}\quad 7x_1 + 2x_2 &\ge 28 \\
2x_1 + 12x_2 &\ge 24 \\
x_1, x_2 &\ge 0
\end{aligned}\]`,
    ans: String.raw`Örneğin standart formda \(x^{(0)} = (x_1, x_2, e_1, e_2)^T = (4,\ 2,\ 4,\ 8)^T\) (tekil değildir; \(x_1, x_2 \gt 0\), \(7x_1 + 2x_2 \gt 28\) ve \(2x_1 + 12x_2 \gt 24\) sağlayan her nokta geçerlidir)`,
    sol: String.raw`<h4>1. Standart Form (\(Ax = b,\ x \ge 0\))</h4>
<p>Interior Point Methods (IPM), LP modelinin standart formuna uygulanır. Her iki kısıt "\(\ge\)" türünde olduğundan eşitliğe dönüştürmek için negatif olmayan <b>excess (surplus) değişkenleri</b> \(e_1, e_2 \ge 0\) çıkarılır (minimizasyon problemi istenirse \(\max\ -50x_1 - 100x_2\) olarak da yazılabilir; feasible bölge ve interior point koşulu değişmez):</p>
\[\begin{aligned}
\min\ & 50x_1 + 100x_2 \\
\text{s.t.}\quad 7x_1 + 2x_2 - e_1 &= 28 \\
2x_1 + 12x_2 - e_2 &= 24 \\
x_1,\ x_2,\ e_1,\ e_2 &\ge 0
\end{aligned}\]

<h4>2. Interior Point Tanımı ve Koşullar</h4>
<p>Ders notlarındaki (Bölüm 5) tanıma göre standart formdaki bir feasible çözüm, <b>herhangi bir feasible çözümde pozitif olabilen her bileşeni kesinlikle pozitif (&gt; 0)</b> ise bir <b>interior point</b>'tir.</p>
<p>Bu modelde \(x_1, x_2, e_1, e_2\) değişkenlerinin tamamı feasible çözümlerde pozitif değer alabilir. Dolayısıyla başlangıç noktası \(x^{(0)} = (x_1, x_2, e_1, e_2)^T\) şu dört koşulu sağlamalıdır:</p>
<ol>
  <li>\(x_1 \gt 0\) ve \(x_2 \gt 0\)</li>
  <li>\(e_1 = 7x_1 + 2x_2 - 28 \gt 0 \iff 7x_1 + 2x_2 \gt 28\)</li>
  <li>\(e_2 = 2x_1 + 12x_2 - 24 \gt 0 \iff 2x_1 + 12x_2 \gt 24\)</li>
</ol>
<p>Geometrik olarak \((x_1, x_2)\) noktası feasible bölgenin <b>tam içinde</b> yer almalı, ne eksenler ne de iki kısıt doğrusu üzerinde (sınırda) bulunmalıdır.</p>

<h4>3. Somut Bir Başlangıç Noktasının Seçimi ve Doğrulama</h4>
<p>Kolay hesaplanan pozitif değerler olarak \(x_1 = 4\) ve \(x_2 = 2\) seçelim:</p>
<ul>
  <li>1. kısıt: \(7(4) + 2(2) = 28 + 4 = 32 \gt 28 \Rightarrow e_1 = 32 - 28 = 4 \gt 0\) ✓</li>
  <li>2. kısıt: \(2(4) + 12(2) = 8 + 24 = 32 \gt 24 \Rightarrow e_2 = 32 - 24 = 8 \gt 0\) ✓</li>
  <li>Tüm bileşenler kesinlikle pozitif: \(x_1 = 4 \gt 0,\ x_2 = 2 \gt 0,\ e_1 = 4 \gt 0,\ e_2 = 8 \gt 0\) ✓</li>
</ul>
<div class="box">Geçerli bir initial interior point: <b>\(x^{(0)} = (x_1, x_2, e_1, e_2)^T = (4,\ 2,\ 4,\ 8)^T\)</b> (amaç değeri \(z = 50(4) + 100(2) = 400\)).</div>
<p><i>Not:</i> Initial interior point tekil değildir; örneğin \(x_1 = 5, x_2 = 2 \Rightarrow (5, 2, 11, 10)^T\) veya \(x_1 = 5, x_2 = 3 \Rightarrow (5, 3, 13, 22)^T\) noktaları da aynı derecede geçerlidir.</p>
<div class="warnbox"><b>Sınav tuzağı:</b>
<ul>
  <li>Sadece \((x_1, x_2)\) yazıp standart formdaki \(e_1, e_2\) bileşenlerini belirtmemek eksik kabul edilir (Affine Scaling'de \(D = \text{diag}(x^{(0)})\) tüm standart-form değişkenlerini içerir).</li>
  <li>\((4, 0)\) veya optimal köşe noktası \((3.60, 1.40)\) gibi bir kısıtı <b>eşitlikle</b> sağlayan noktalar seçilmemelidir; çünkü o noktalarda en az bir bileşen \(0\) olur (\(e_i = 0\) veya \(x_i = 0\)) ve nokta sınırda kalır, interior point olmaz.</li>
</ul></div>`,
  },

  {
    n: 53,
    topic: 'bnb',
    ref: ['2.5.2'],
    title: 'Kadıköy Otopark Projeleri – Min Binary IP & B&B',
    q: String.raw`<p>Kadıköy municipality wants to add a minimum of one thousand new parking spaces in the downtown area. The following table shows the estimated cost (in millions TL) of the four proposed projects and the number of spaces each would yield (in hundreds).</p>
<table>
  <thead>
    <tr><th></th><th colspan="4">Project</th></tr>
    <tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  </thead>
  <tbody>
    <tr><th>Cost</th><td>16</td><td>9</td><td>11</td><td>13</td></tr>
    <tr><th>Spaces</th><td>8</td><td>3</td><td>6</td><td>6</td></tr>
  </tbody>
</table>
<p>The municipality wants to meet its goal at minimum total cost. Assume that every project is available only on an all-or-nothing basis.</p>
<ol type="a">
  <li>Formulate an IP model to choose an optimal parking program.</li>
  <li>Solve this IP model by utilizing Branch and Bound method.</li>
  <li>Give an executive summary for your solution.</li>
</ol>`,
    ans: String.raw`\(x_1 = 0,\ x_2 = 0,\ x_3 = 1,\ x_4 = 1,\ z^* = 24\) milyon TL (Proje 3 ve 4; toplam 1.200 yeni park yeri)`,
    sol: String.raw`<h4>(a) IP Modelinin Formülasyonu</h4>
<p><b>Karar değişkenleri:</b> \(x_i = 1\) eğer Proje \(i\) seçilirse, \(0\) aksi halde (\(i = 1, 2, 3, 4\)). Park yeri sayıları yüzlük birimdedir; en az 1.000 yeni park yeri hedefi sağ tarafta \(10\) (yüz) olur.</p>
\[\begin{aligned}
\min\ z &= 16x_1 + 9x_2 + 11x_3 + 13x_4 \quad (\text{milyon TL}) \\
\text{s.t.}\quad 8x_1 + 3x_2 + 6x_3 + 6x_4 &\ge 10 \quad (\text{yüz park yeri}) \\
x_i &\in \{0, 1\} \quad (i = 1, 2, 3, 4)
\end{aligned}\]

<h4>(b) Branch &amp; Bound Çözümü (Minimizasyon)</h4>
<p>Bu bir <b>minimizasyon</b> problemi olduğu için B&amp;B kuralları maksimizasyonun aynasıdır:</p>
<ul>
  <li>Her LP relaxation (LR) çözümü o alt ağaç için bir <b>Lower Bound</b> verir.</li>
  <li>Her feasible binary (candidate) çözüm en iyi <b>Upper Bound (UB)</b> değerini günceller.</li>
  <li>Bir alt problem <i>infeasible</i> ise, tüm değişkenleri integer ise veya \(z \ge \text{UB}\) ise <b>fathomed</b> olur.</li>
</ul>
<p>Tek kısıtlı minimizasyon binary IP'sinin LP relaxation'ı da oran sıralamasıyla (inspection) çözülebilir: <b>park yeri başına maliyet</b> \(r_i = c_i / a_i\) hesaplanır ve <b>en ucuzdan en pahalıya</b> doğru 10 birimlik hedef dolana kadar seçilir:</p>
<table>
  <thead>
    <tr><th>Proje</th><th>Maliyet (\(c_i\))</th><th>Park Yeri (\(a_i\))</th><th>Oran \(r_i = c_i / a_i\)</th><th>Öncelik (En Ucuz)</th></tr>
  </thead>
  <tbody>
    <tr><td>3</td><td>11</td><td>6</td><td>\(11 / 6 \approx 1.83\)</td><td><b>1.</b></td></tr>
    <tr><td>1</td><td>16</td><td>8</td><td>\(16 / 8 = 2.00\)</td><td><b>2.</b></td></tr>
    <tr><td>4</td><td>13</td><td>6</td><td>\(13 / 6 \approx 2.17\)</td><td><b>3.</b></td></tr>
    <tr><td>2</td><td>9</td><td>3</td><td>\(9 / 3 = 3.00\)</td><td><b>4.</b></td></tr>
  </tbody>
</table>
<p>Seçim sırası: <b>\(x_3 \to x_1 \to x_4 \to x_2\)</b>. Jumptracking ile (aktif düğümler arasında en düşük \(z\) değerine sahip olan dallandırılır):</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2, x_3, x_4)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR</b></td><td>\(0 \le x_i \le 1\)</td><td>\((0.50,\ 0,\ 1,\ 0)\)</td><td>\(19.00\)</td><td><b>Branch</b> (\(x_1 = 4 / 8 = 0.50\) kesirli)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_1 = 0\)</td><td>\((0,\ 0,\ 1,\ 0.67)\)</td><td>\(19.67\)</td><td><b>Branch</b> (eşitlikte ilk düğüm; \(x_4 = 4 / 6 \approx 0.67\) kesirli)</td></tr>
    <tr><td><b>P2</b></td><td>\(x_1 = 1\)</td><td>\((1,\ 0,\ 0.33,\ 0)\)</td><td>\(19.67\)</td><td>Aktif (\(x_3 = 2 / 6 \approx 0.33\) kesirli) — P1'den sonra dallanır</td></tr>
    <tr><td><b>P3</b></td><td>\(x_1 = 0,\ x_4 = 0\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: maks. alan \(6 + 3 = 9 \lt 10\)</td></tr>
    <tr><td><b>P4</b></td><td>\(x_1 = 0,\ x_4 = 1\)</td><td>\((0,\ 0,\ 0.67,\ 1)\)</td><td>\(20.33\)</td><td>Aktif (\(x_3 = 4 / 6 \approx 0.67\) kesirli)</td></tr>
    <tr><td><b>P5</b></td><td>P2 + \(x_3 = 0\)</td><td>\((1,\ 0,\ 0,\ 0.33)\)</td><td>\(20.33\)</td><td>Aktif (\(x_4 = 2 / 6 \approx 0.33\) kesirli)</td></tr>
    <tr><td><b>P6</b></td><td>P2 + \(x_3 = 1\)</td><td>\((1,\ 0,\ 1,\ 0)\)</td><td>\(27.00\)</td><td><b>Fathomed (Candidate, UB = 27)</b>: tümü binary (\(8 + 6 = 14 \ge 10\))</td></tr>
    <tr><td><b>P7</b></td><td>P4 + \(x_3 = 0\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: maks. alan \(6 + 3 = 9 \lt 10\)</td></tr>
    <tr><td><b>P8</b></td><td>P4 + \(x_3 = 1\)</td><td>\((0,\ 0,\ 1,\ 1)\)</td><td>\(24.00\)</td><td><b>Fathomed (Yeni Candidate, UB = 24)</b>: tümü binary (\(6 + 6 = 12 \ge 10\); P6 geçersiz)</td></tr>
    <tr><td><b>P9</b></td><td>P5 + \(x_4 = 0\)</td><td>\((1,\ 0.67,\ 0,\ 0)\)</td><td>\(22.00\)</td><td><b>Branch</b> (\(x_2 = 2 / 3 \approx 0.67\) kesirli; \(22 \lt \text{UB} = 24\))</td></tr>
    <tr><td><b>P10</b></td><td>P5 + \(x_4 = 1\)</td><td>\((1,\ 0,\ 0,\ 1)\)</td><td>\(29.00\)</td><td><b>Fathomed (Bound &amp; Integer)</b>: \(z = 29 \ge \text{UB} = 24\)</td></tr>
    <tr><td><b>P11</b></td><td>P9 + \(x_2 = 0\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: alan \(8 \lt 10\)</td></tr>
    <tr><td><b>P12</b></td><td>P9 + \(x_2 = 1\)</td><td>\((1,\ 1,\ 0,\ 0)\)</td><td>\(25.00\)</td><td><b>Fathomed (Bound &amp; Integer)</b>: \(z = 25 \ge \text{UB} = 24\)</td></tr>
  </tbody>
</table>

<h4>(c) Yönetici Özeti (Executive Summary)</h4>
<div class="box">Kadıköy Belediyesi, en az 1.000 yeni otopark yeri hedefine en düşük maliyetle ulaşmak için <b>Proje 3 ve Proje 4</b>'ü hayata geçirmeli, Proje 1 ve Proje 2'yi seçmemelidir (\(x_1 = 0,\ x_2 = 0,\ x_3 = 1,\ x_4 = 1\)). Bu programla toplam <b>1.200 yeni park yeri</b> (hedeften 200 fazla) sağlanır ve toplam maliyet minimum <b>24 milyon TL</b> olur.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Minimizasyon probleminde oranlar \(c_i / a_i\) küçükten büyüğe sıralanır (en ucuz birim maliyet önce), candidate değeri <b>UB</b>'dir ve \(z \ge \text{UB}\) olan düğümler fathom edilir — maksimizasyonla yönleri karıştırmayın! Ayrıca 1.000 park yerini tabloyla aynı birim olan <b>10</b> (yüz) şeklinde yazmaya dikkat edin.</div>`,
  },

  {
    n: 61,
    topic: 'bnb',
    ref: ['2.5'],
    title: 'Pure IP – Branch & Bound',
    q: String.raw`<p>Use Branch and Bound method to find the optimal solution to the following IP:</p>
\[\begin{aligned}
\max\ z &= 5x_1 + 2x_2 \\
\text{s.t.}\quad x_1 + x_2 &\le 3 \\
2x_1 + 4x_2 &\le 5 \\
x_i &\ge 0\text{ and integer}
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 2,\ x_2 = 0,\ z^* = 10\)`,
    sol: String.raw`<h4>1. LP Relaxation (Subp.1)</h4>
<p>Pure IP olduğu için "\(x_1, x_2 \ge 0\) and integer" yerine "\(x_1, x_2 \ge 0\)" yazılarak LR elde edilir. İkinci kısıta dikkat edelim: \(2x_1 + 4x_2 \le 5 \iff x_1 + 2x_2 \le 2.50\). \(x_2 \ge 0\) olduğundan \(x_1 + x_2 \le x_1 + 2x_2 \le 2.50 \lt 3\) her zaman sağlanır; yani 1. kısıt (\(x_1 + x_2 \le 3\)) gereksizdir (redundant).</p>
<p>Feasible bölgenin köşeleri: \((0, 0) \to z = 0\), \((2.50, 0) \to z = 12.50\), \((0, 1.25) \to z = 2.50\). Dolayısıyla LR optimumu \(x_1 = 2.50,\ x_2 = 0,\ z = 12.50\) (UB = 12.50). Kesirli \(x_1 = 2.50\) üzerinden \(x_1 \ge 3\) ve \(x_1 \le 2\) dalları oluşturulur.</p>

<h4>2. Branch &amp; Bound Ağacı (Jumptracking)</h4>
<p>Ders notlarındaki Pure IP numaralandırmasına (önce \(\ge\), sonra \(\le\)) uyarak Jumptracking ile çözelim (her dalın iki çocuğu da çözülüp en yüksek \(z\) seçilir):</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>Subp.1 (LR)</b></td><td>\(x_1, x_2 \ge 0\)</td><td>\((2.50,\ 0)\)</td><td>\(12.50\)</td><td><b>Branch</b> (\(x_1 = 2.50\) kesirli)</td></tr>
    <tr><td><b>Subp.2</b></td><td>\(x_1 \ge 3\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: \(2(3) + 4x_2 = 6 + 4x_2 \gt 5\)</td></tr>
    <tr><td><b>Subp.3</b></td><td>\(x_1 \le 2\)</td><td>\((2,\ 0.25)\)</td><td>\(10.50\)</td><td><b>Branch</b> (\(x_2 = 0.25\) kesirli; \(x_1 = 2 \Rightarrow 4x_2 \le 1\))</td></tr>
    <tr><td><b>Subp.4</b></td><td>\(x_1 \le 2,\ x_2 \ge 1\)</td><td>\((0.50,\ 1)\)</td><td>\(4.50\)</td><td><b>Fathomed (Bound)</b>: Subp.5 sonrası \(z = 4.50 \le \text{LB} = 10\)</td></tr>
    <tr><td><b>Subp.5</b></td><td>\(x_1 \le 2,\ x_2 \le 0\)</td><td>\((2,\ 0)\)</td><td>\(10.00\)</td><td><b>Fathomed (Candidate, LB = 10)</b>: tümü integer</td></tr>
  </tbody>
</table>
<p><i>Not:</i> Subp.3'te \(x_1 \le 2\) eklendiğinde \(x_1\)'in birim katkısı (\(5/2 = 2.50\)) \(x_2\)'ninkinden (\(2/4 = 0.50\)) büyük olduğundan \(x_1 = 2\) alınır ve kalan \(5 - 4 = 1\) kapasiteyle \(x_2 = 1 / 4 = 0.25\), \(z = 5(2) + 2(0.25) = 10.50\) bulunur. Subp.4'te \(x_2 \ge 1\) olduğundan \(2x_1 \le 5 - 4 = 1 \Rightarrow x_1 = 0.50\), \(z = 5(0.50) + 2(1) = 4.50\). Subp.5 tümü integer ve \(\text{LB} = 10\) verdiğinde Subp.4 hemen \(4.50 \le 10\) sınır kuralıyla fathom edilir (LIFO ile önce Subp.4 seçilseydi Subp.4 altında gereksiz 4 alt problem daha açılırdı).</p>

<h4>3. Sonuç</h4>
<div class="box">Optimal integer çözüm: <b>\(x_1 = 2,\ x_2 = 0,\ z^* = 10\)</b>.</div>`,
  },

  {
    n: 84,
    topic: 'bnb',
    ref: ['2.5.3'],
    title: '3 Eşyalı Knapsack – Hikâye, Model & B&B Ağacı',
    q: String.raw`<p>Consider a knapsack problem with three items. Assume that</p>
<ul>
  <li>benefits obtained if item \(i\) is chosen (\(c_i\)) are \(4, 5, 7\);</li>
  <li>amounts of the available resource used by item \(i\) (\(a_i\)) are \(6, 7, 8\); and</li>
  <li>total amount of an available resource (\(b\)) is \(13\).</li>
</ul>
<ol type="a">
  <li>How many possible solutions can be generated?</li>
  <li>Write your own story for this problem (easy stories are welcome)</li>
  <li>Formulate an IP model for your problem. Please define decision variables, the objective function, constraints, and sign restrictions (if any).</li>
  <li>Solve your knapsack problem with Branch and Bound method. Draw the B&amp;B tree.</li>
  <li>Interpret the optimal solution you have found (submit an executive summary).</li>
</ol>`,
    ans: String.raw`(a) \(2^3 = 8\) olası çözüm; (d–e) \(x_1 = 1,\ x_2 = 1,\ x_3 = 0,\ z^* = 9\) (kaynak kullanımı \(13 / 13\))`,
    sol: String.raw`<h4>(a) Kaç Olası Çözüm Üretilebilir?</h4>
<p>3 adet binary (0–1) karar değişkeni vardır. Her değişken 2 değer alabildiğinden complete enumeration ile toplam <b>\(2^3 = 8\)</b> olası 0–1 çözümü üretilebilir. (Bu 8 çözümden 5'i feasible, 3'ü \([(1,0,1), (0,1,1), (1,1,1)]\) ise 13 sınırını aştığı için infeasible'dır.)</p>

<h4>(b) Örnek Problem Hikâyesi</h4>
<p>Bir teknoloji girişiminin bu yıl yeni yazılım projelerine ayırabileceği toplam <b>13 milyon TL</b> bütçesi vardır. Değerlendirilen üç bağımsız projenin maliyetleri ve beklenen net getirileri (NPV) şöyledir:</p>
<ul>
  <li><b>Proje 1:</b> Maliyet 6 milyon TL, beklenen getiri 4 milyon TL</li>
  <li><b>Proje 2:</b> Maliyet 7 milyon TL, beklenen getiri 5 milyon TL</li>
  <li><b>Proje 3:</b> Maliyet 8 milyon TL, beklenen getiri 7 milyon TL</li>
</ul>
<p>Her proje ya tamamen üstlenilecek ya da hiç yapılmayacaktır. Girişim, 13 milyon TL'lik bütçe sınırı içinde toplam getiriyi maksimize etmek için hangi projeleri seçmelidir?</p>
<p><i>Not (değerlendirme kriteri):</i> Açık uçlu bu kısımda hikâyenin \(c = (4, 5, 7)\), \(a = (6, 7, 8)\) ve \(b = 13\) verilerini birebir kullanması ve her öğenin bölünemez (0–1) karar olduğunu belirtmesi beklenir.</p>

<h4>(c) IP Modeli</h4>
<ul>
  <li><b>Karar değişkenleri:</b> \(x_i = 1\) eğer Proje \(i\) seçilirse, \(0\) aksi halde (\(i = 1, 2, 3\)).</li>
  <li><b>Amaç fonksiyonu:</b> \(\max\ z = 4x_1 + 5x_2 + 7x_3\) (toplam getiri, milyon TL)</li>
  <li><b>Kısıt (bütçe):</b> \(6x_1 + 7x_2 + 8x_3 \le 13\)</li>
  <li><b>İşaret / Binary kısıtı:</b> \(x_1, x_2, x_3 \in \{0, 1\}\)</li>
</ul>

<h4>(d) Branch &amp; Bound Çözümü ve B&amp;B Ağacı</h4>
<p>Fayda/kaynak oranları (\(r_i = c_i / a_i\)):</p>
<ul>
  <li>\(r_3 = 7 / 8 = 0.875\) (1. sıra)</li>
  <li>\(r_2 = 5 / 7 \approx 0.714\) (2. sıra)</li>
  <li>\(r_1 = 4 / 6 \approx 0.667\) (3. sıra)</li>
</ul>
<p>Doldurma sırası: <b>\(x_3 \to x_2 \to x_1\)</b>. Jumptracking ile alt problemler:</p>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2, x_3)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>LR</b></td><td>—</td><td>\((0,\ 0.71,\ 1)\)</td><td>\(10.57\)</td><td><b>Branch</b> (\(x_2 = 5 / 7 \approx 0.71\) kesirli)</td></tr>
    <tr><td><b>P1</b></td><td>\(x_2 = 0\)</td><td>\((0.83,\ 0,\ 1)\)</td><td>\(10.33\)</td><td><b>Branch (en yüksek \(z\))</b>: \(x_1 = 5 / 6 \approx 0.83\) kesirli</td></tr>
    <tr><td><b>P2</b></td><td>\(x_2 = 1\)</td><td>\((0,\ 1,\ 0.75)\)</td><td>\(10.25\)</td><td><b>Branch</b> (P1'den sonra en yüksek \(z\)): \(x_3 = 6 / 8 = 0.75\) kesirli</td></tr>
    <tr><td><b>P3</b></td><td>\(x_2 = 0,\ x_1 = 0\)</td><td>\((0,\ 0,\ 1)\)</td><td>\(7.00\)</td><td><b>Fathomed (Candidate, LB = 7)</b>: tümü integer (kaynak \(8 \le 13\))</td></tr>
    <tr><td><b>P4</b></td><td>\(x_2 = 0,\ x_1 = 1\)</td><td>\((1,\ 0,\ 0.875)\)</td><td>\(10.125\)</td><td><b>Branch</b> (\(x_3 = 7 / 8 = 0.875\); P5 sonrası \(\lfloor 10.125 \rfloor = 10 \gt \text{LB} = 9\))</td></tr>
    <tr><td><b>P5</b></td><td>\(x_2 = 1,\ x_3 = 0\)</td><td>\((1,\ 1,\ 0)\)</td><td>\(9.00\)</td><td><b>Fathomed (Yeni Candidate, LB = 9)</b>: tümü integer (kaynak \(13 \le 13\); P3 geçersiz)</td></tr>
    <tr><td><b>P6</b></td><td>\(x_2 = 1,\ x_3 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: kaynak \(7 + 8 = 15 \gt 13\)</td></tr>
    <tr><td><b>P7</b></td><td>P4 + \(x_3 = 0\)</td><td>\((1,\ 0,\ 0)\)</td><td>\(4.00\)</td><td><b>Fathomed (Bound &amp; Integer)</b>: \(z = 4 \le \text{LB} = 9\)</td></tr>
    <tr><td><b>P8</b></td><td>P4 + \(x_3 = 1\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: kaynak \(6 + 8 = 14 \gt 13\)</td></tr>
  </tbody>
</table>

<svg viewBox="0 0 540 315" width="540" height="315" role="img" aria-label="B&amp;B tree for Q84">
  <g stroke="currentColor" stroke-width="1.2" fill="none">
    <!-- LR to P1, P2 -->
    <line x1="270" y1="48" x2="145" y2="88"/>
    <line x1="270" y1="48" x2="405" y2="88"/>
    <!-- P1 to P3, P4 -->
    <line x1="145" y1="132" x2="65" y2="174"/>
    <line x1="145" y1="132" x2="215" y2="174"/>
    <!-- P2 to P5, P6 -->
    <line x1="405" y1="132" x2="345" y2="174"/>
    <line x1="405" y1="132" x2="475" y2="174"/>
    <!-- P4 to P7, P8 -->
    <line x1="215" y1="218" x2="145" y2="262"/>
    <line x1="215" y1="218" x2="285" y2="262"/>
  </g>
  <g font-family="sans-serif" font-size="10.5" fill="currentColor" text-anchor="middle">
    <!-- Edge labels -->
    <text x="192" y="66">x2=0</text><text x="352" y="66">x2=1</text>
    <text x="90" y="152">x1=0</text><text x="195" y="152">x1=1</text>
    <text x="358" y="152">x3=0</text><text x="458" y="152">x3=1</text>
    <text x="165" y="242">x3=0</text><text x="265" y="242">x3=1</text>
  </g>
  <g stroke="currentColor" stroke-width="1.3" fill="none">
    <rect x="200" y="6" width="140" height="42" rx="5"/>
    <rect x="80" y="88" width="130" height="44" rx="5"/>
    <rect x="340" y="88" width="130" height="44" rx="5"/>
    <rect x="8" y="174" width="114" height="44" rx="5"/>
    <rect x="150" y="174" width="130" height="44" rx="5"/>
    <rect x="292" y="174" width="112" height="44" rx="5" stroke-width="2.4"/>
    <rect x="418" y="174" width="114" height="44" rx="5"/>
    <rect x="88" y="262" width="114" height="44" rx="5"/>
    <rect x="228" y="262" width="114" height="44" rx="5"/>
  </g>
  <g font-family="sans-serif" font-size="10" fill="currentColor" text-anchor="middle">
    <text x="270" y="21" font-weight="700">LR · z = 10.57</text>
    <text x="270" y="37">(0, 0.71, 1)</text>
    <text x="145" y="104" font-weight="700">P1 · z = 10.33</text>
    <text x="145" y="120">(0.83, 0, 1)</text>
    <text x="405" y="104" font-weight="700">P2 · z = 10.25</text>
    <text x="405" y="120">(0, 1, 0.75)</text>
    <text x="65" y="190" font-weight="700">P3 · z = 7</text>
    <text x="65" y="206">(0,0,1) LB=7</text>
    <text x="215" y="190" font-weight="700">P4 · z = 10.13</text>
    <text x="215" y="206">(1, 0, 0.88)</text>
    <text x="348" y="190" font-weight="700">P5 · z = 9 ★</text>
    <text x="348" y="206">(1,1,0) OPT</text>
    <text x="475" y="190" font-weight="700">P6 · INF</text>
    <text x="475" y="206">7+8 = 15 &gt; 13</text>
    <text x="145" y="278" font-weight="700">P7 · z = 4</text>
    <text x="145" y="294">Bound (≤ 9)</text>
    <text x="285" y="278" font-weight="700">P8 · INF</text>
    <text x="285" y="294">6+8 = 14 &gt; 13</text>
  </g>
</svg>

<h4>(e) Yönetici Özeti (Executive Summary)</h4>
<div class="box">Optimal çözüm <b>P5</b> düğümündedir: <b>Proje 1 ve Proje 2</b> seçilmeli, <b>Proje 3</b> seçilmemelidir (\(x_1 = 1,\ x_2 = 1,\ x_3 = 0\)). Toplam bütçe/kaynak kullanımı \(6 + 7 = 13\) milyon TL olup mevcut kaynağın tamamı değerlendirilir (atıl kaynak \(0\)) ve maksimum toplam getiri <b>\(z^* = 9\) milyon TL</b> olur.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> P5'te \(\text{LB} = 9\) bulunduktan sonra P4 (\(z = 10.125\)) fathom <b>edilemez</b>; çünkü \(\lfloor 10.125 \rfloor = 10 \gt 9\) olduğundan teorik olarak \(z = 10\) veren bir integer çözüm çıkma ihtimali vardır. P4 mutlaka dallandırılıp çocuklarının elendiği gösterilmelidir.</div>`,
  },

  {
    n: 106,
    topic: 'bnb',
    ref: ['2.5.1'],
    title: 'Mixed IP – Branch & Bound',
    q: String.raw`<p>Use Branch and Bound method to find the optimal solution to the following IP (do not utilize other methods such as graphical solution technique or cutting plane algorithm).</p>
\[\begin{aligned}
\max\ z &= 10x_1 + x_2 \\
\text{s.t.}\quad 10x_1 &\le 15 \\
x_1 + x_2 &\le 10 \\
x_1 &\ge 0\text{ and integer};\quad x_2 \ge 0
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 1,\ x_2 = 9,\ z^* = 19\)`,
    sol: String.raw`<h4>1. Mixed IP Kuralı ve LP Relaxation (Subp.1)</h4>
<p>Bu bir <b>Mixed IP (MIP)</b>'dir: yalnızca \(x_1\) tam sayı olmak zorundadır, \(x_2\) sürekli (continuous) değişkendir. Dolayısıyla B&amp;B boyunca <b>yalnızca \(x_1\)</b> üzerinden dallanılır ve bir çözümde \(x_1\)'in tam sayı olması candidate sayılması için yeterlidir.</p>
<p><b>Subp.1 (LR):</b> "\(x_1 \ge 0\) and integer" koşulu "\(x_1 \ge 0\)" yapılır. Grafiksel yöntem kullanmadan cebirsel/simpleks mantığıyla çözelim:</p>
<ul>
  <li>1. kısıt \(10x_1 \le 15 \iff x_1 \le 1.50\) üst sınırını verir.</li>
  <li>2. kısıt \(x_2 \le 10 - x_1\) olduğundan amaç fonksiyonu \(z = 10x_1 + x_2 \le 10x_1 + (10 - x_1) = 10 + 9x_1\) olur.</li>
  <li>\(9x_1\)'i maksimize etmek için \(x_1\) olabildiğince büyük seçilir: \(x_1 = 1.50\), buna karşılık \(x_2 = 10 - 1.50 = 8.50\) ve \(z = 10(1.50) + 8.50 = 23.50\).</li>
</ul>
<p>(Simpleks kontrolü: \(x_1, x_2\) bazda iken \(s_1 = 15 - 10x_1 = 0,\ s_2 = 10 - x_1 - x_2 = 0\) ve Row 0 indirgenmiş maliyetleri \(s_1\) için \(0.90 \gt 0\), \(s_2\) için \(1 \gt 0\) olduğundan çözüm optimaldir.) \(x_1 = 1.50\) kesirli olduğu için \(x_1 \ge 2\) ve \(x_1 \le 1\) olarak iki alt problem oluşturulur.</p>

<h4>2. Branch &amp; Bound Ağacı</h4>
<table>
  <thead>
    <tr><th>Subp.</th><th>Eklenen Kısıtlar</th><th>LP Çözümü \((x_1, x_2)\)</th><th>\(z\)</th><th>Durum &amp; Gerekçe</th></tr>
  </thead>
  <tbody>
    <tr><td><b>Subp.1 (LR)</b></td><td>\(x_1, x_2 \ge 0\)</td><td>\((1.50,\ 8.50)\)</td><td>\(23.50\)</td><td><b>Branch</b> (\(x_1 = 1.50\) kesirli; \(x_2\) sürekli olduğu için dallanılmaz)</td></tr>
    <tr><td><b>Subp.2</b></td><td>\(x_1 \ge 2\)</td><td>—</td><td>—</td><td><b>Fathomed (Infeasible)</b>: \(x_1 \ge 2\) ile \(10x_1 \le 15 \iff x_1 \le 1.50\) çelişir</td></tr>
    <tr><td><b>Subp.3</b></td><td>\(x_1 \le 1\)</td><td>\((1,\ 9)\)</td><td>\(19.00\)</td><td><b>Fathomed (Candidate, LB = 19)</b>: \(x_1 = 1\) tam sayı (MIP için feasible)</td></tr>
  </tbody>
</table>
<p><i>Subp.3 hesabı:</i> \(x_1 \le 1\) kısıtı \(x_1 \le 1.50\)'den daha sıkı olduğundan \(z \le 10 + 9x_1\) ifadesi \(x_1 = 1\) ve \(x_2 = 10 - 1 = 9\) noktasında maksimum değerini (\(z = 19\)) alır.</p>

<h4>3. Sonuç</h4>
<div class="box">Açık alt problem kalmadı. Optimal MIP çözümü: <b>\(x_1 = 1,\ x_2 = 9,\ z^* = 19\)</b>.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> LR'de \(x_2 = 8.50\) de kesirli çıkar ama \(x_2\)'nin integer zorunluluğu <b>yoktur</b>; sakın \(x_2\) üzerinden branch etmeyin! Ayrıca soruda özellikle belirtildiği gibi grafiksel yöntem veya Gomory cut yerine sadece B&amp;B kullanılmalıdır.</div>`,
  },
]);
