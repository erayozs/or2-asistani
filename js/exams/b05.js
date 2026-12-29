/* Çıkmış sorular – batch 05: kombinatoryal optimizasyon (Scheduling, TSP, Euler/Hamilton) */
OR.addExam([
  {
    n: 13,
    topic: 'comb',
    ref: ['2.7'],
    title: 'Oahu Gasoline – Cheapest-Insertion Heuristic',
    q: String.raw`<p>Each day, Oahu manufactures four types of gasoline: lead-free regular (LFR), lead-free premium (LFP), low-sulphur premium (LSP), lead-free ultimate (LFU). Because of resetting of machinery, the time required to produce a batch of gasoline depends on the type of gasoline last produced. The time (in minutes) required to manufacture each day's gasoline requirements are shown in the following table. Use the Cheapest-Insertion Heuristic to determine the order in which the gasolines should be produced each day. Please only begin with the subtour LFR-LFP-LFR.</p>
<table>
  <tr><th rowspan="2">Last produced<br>gasoline</th><th colspan="4">Gas to be next produced</th></tr>
  <tr><th>LFR</th><th>LFP</th><th>LSP</th><th>LFU</th></tr>
  <tr><th>LFR</th><td>-</td><td>50</td><td>120</td><td>140</td></tr>
  <tr><th>LFP</th><td>60</td><td>-</td><td>140</td><td>110</td></tr>
  <tr><th>LSP</th><td>90</td><td>130</td><td>-</td><td>60</td></tr>
  <tr><th>LFU</th><td>130</td><td>120</td><td>80</td><td>-</td></tr>
</table>`,
    ans: String.raw`\(\text{LFR} \to \text{LFP} \to \text{LFU} \to \text{LSP} \to \text{LFR}\), toplam süre <b>330 dakika</b>.`,
    sol: String.raw`<h4>1. Yöntem ve başlangıç subtour'u</h4>
<p>Maliyet matrisi <b>asimetriktir</b> (\(c_{ij} \neq c_{ji}\)); bu yüzden her arc'ın yönüne dikkat edilmelidir. Başlangıç subtour'u soruda verilmiştir:</p>
<p>\[ \text{Subtour}_0: (\text{LFR}, \text{LFP}) - (\text{LFP}, \text{LFR}), \qquad \text{maliyet} = 50 + 60 = 110\text{ dk.} \]</p>
<p>Cheapest-Insertion kuralı: mevcut subtour'daki bir \((i,j)\) arc'ını, henüz subtour'da olmayan bir \(k\) düğümüyle \((i,k)-(k,j)\) şeklinde değiştirmenin ek maliyeti</p>
<p>\[ \Delta(i,j;k) = c_{ik} + c_{kj} - c_{ij} \]</p>
<p>en küçük olacak \((i,j,k)\) seçilir.</p>

<h4>2. Adım 1: LSP veya LFU'yu ekleme</h4>
<p>Aday düğümler \(\{\text{LSP}, \text{LFU}\}\), mevcut arc'lar \((\text{LFR},\text{LFP})\) ve \((\text{LFP},\text{LFR})\):</p>
<table>
  <tr><th>Çıkarılan arc \((i,j)\)</th><th>Eklenen arc'lar \((i,k)-(k,j)\)</th><th>Ek maliyet \(c_{ik} + c_{kj} - c_{ij}\)</th></tr>
  <tr><td>\((\text{LFR},\text{LFP})\)</td><td>\((\text{LFR},\text{LSP})-(\text{LSP},\text{LFP})\)</td><td>\(120 + 130 - 50 = 200\)</td></tr>
  <tr><td>\((\text{LFR},\text{LFP})\)</td><td>\((\text{LFR},\text{LFU})-(\text{LFU},\text{LFP})\)</td><td>\(140 + 120 - 50 = 210\)</td></tr>
  <tr><td><b>\((\text{LFP},\text{LFR})^*\)</b></td><td><b>\((\text{LFP},\text{LSP})-(\text{LSP},\text{LFR})\)</b></td><td><b>\(140 + 90 - 60 = 170\)</b></td></tr>
  <tr><td>\((\text{LFP},\text{LFR})\)</td><td>\((\text{LFP},\text{LFU})-(\text{LFU},\text{LFR})\)</td><td>\(110 + 130 - 60 = 180\)</td></tr>
</table>
<p>En ucuz ekleme <b>170 dk</b> ile <b>LSP</b>'yi \((\text{LFP},\text{LFR})\) yerine koymaktır:</p>
<p>\[ \text{Subtour}_1: \text{LFR} \to \text{LFP} \to \text{LSP} \to \text{LFR}, \qquad \text{maliyet} = 110 + 170 = 280\text{ dk.} \]</p>

<h4>3. Adım 2: Kalan son tür LFU'yu ekleme</h4>
<p>Aday düğüm yalnızca \(\text{LFU}\), mevcut arc'lar \((\text{LFR},\text{LFP})\), \((\text{LFP},\text{LSP})\) ve \((\text{LSP},\text{LFR})\):</p>
<table>
  <tr><th>Çıkarılan arc \((i,j)\)</th><th>Eklenen arc'lar \((i,k)-(k,j)\)</th><th>Ek maliyet \(c_{ik} + c_{kj} - c_{ij}\)</th></tr>
  <tr><td>\((\text{LFR},\text{LFP})\)</td><td>\((\text{LFR},\text{LFU})-(\text{LFU},\text{LFP})\)</td><td>\(140 + 120 - 50 = 210\)</td></tr>
  <tr><td><b>\((\text{LFP},\text{LSP})^*\)</b></td><td><b>\((\text{LFP},\text{LFU})-(\text{LFU},\text{LSP})\)</b></td><td><b>\(110 + 80 - 140 = 50\)</b></td></tr>
  <tr><td>\((\text{LSP},\text{LFR})\)</td><td>\((\text{LSP},\text{LFU})-(\text{LFU},\text{LFR})\)</td><td>\(60 + 130 - 90 = 100\)</td></tr>
</table>
<p>En ucuz ekleme <b>50 dk</b> ile <b>LFU</b>'yu \((\text{LFP},\text{LSP})\) yerine koymaktır.</p>

<div class="box"><b>Sonuç:</b> Üretim sırası <b>LFR → LFP → LFU → LSP → LFR</b>; toplam süre \(50 + 110 + 80 + 90 = \mathbf{330}\) dakikadır. (Bu örnekte CIH aynı zamanda global optimal turu da bulur.)</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Matris asimetrik olduğu için \((\text{LFR},\text{LFP})\) ve \((\text{LFP},\text{LFR})\) arc'larının maliyetleri farklıdır (\(50 \neq 60\)); ilk adımda her iki yönlü arc için de ayrı satır hesaplanmalıdır.</div>`,
  },
  {
    n: 15,
    topic: 'comb',
    ref: [],
    title: 'Hamiltonian Cycle vs. Euler Cycle (Tek Cümle)',
    q: String.raw`<p>Describe the difference between Hamiltonian cycle and Euler cycle (only one sentence)</p>`,
    ans: String.raw`A Hamiltonian cycle visits every <b>vertex</b> of a graph exactly once and returns to the starting vertex, whereas an Euler cycle traverses every <b>edge</b> of a graph exactly once and returns to the starting vertex.`,
    sol: String.raw`<h4>Tek cümlelik sınav cevabı (İngilizce)</h4>
<div class="box"><i>"A <b>Hamiltonian cycle</b> visits every <b>vertex</b> (node) of a graph exactly once, whereas an <b>Euler cycle</b> traverses every <b>edge</b> (arc) of a graph exactly once (both returning to the starting vertex)."</i></div>

<h4>Kısa açıklama</h4>
<ul>
  <li><b>Hamiltonian cycle (Hamilton çevrimi):</b> Çizgedeki tüm <b>düğümleri (vertices)</b> tam bir kez ziyaret edip başlangıca döner; tüm kenarların kullanılması gerekmez (TSP'nin temelidir).</li>
  <li><b>Euler cycle (Euler çevrimi):</b> Çizgedeki tüm <b>kenarları (edges)</b> tam bir kez dolaşıp başlangıca döner; bir düğümden birden fazla kez geçilebilir (Chinese Postman Problem ile ilişkilidir).</li>
</ul>
<div class="warnbox"><b>Sınav tuzağı:</b> Soru <i>"only one sentence"</i> dediği için yanıtı tek bir net karşılaştırma cümlesi olarak yazın; anahtar ayrım <b>vertex (düğüm)</b> vs. <b>edge (kenar)</b> üzerinedir.</div>`,
  },
  {
    n: 16,
    topic: 'comb',
    ref: [],
    title: 'Antik Ülke Çizgesi – TSP ve Chinese Postman',
    q: String.raw`<p>Let's assume that there are five cities in an ancient country: Fertilis, Pium, Munitus, Carus, and Unique. Also assume that there are ten roads connecting each pair of cities (R1: F-P, R2: F-M, R3: F-U, R4: F-C, R5: P-C, R6: C-U, R7: U-M, R8: M-P, R9: P-U, R10: C-M).</p>
<ol type="a">
  <li>Draw a graph representing cities and roads of this country.</li>
  <li>Reveal a feasible solution for a TSP problem on the network.</li>
  <li>Reveal a feasible solution for a Chinese postman problem on the network.</li>
</ol>`,
    ans: String.raw`5 şehirli tam çizge (\(K_5\)). <b>(b)</b> TSP: \(\text{F}-\text{P}-\text{C}-\text{U}-\text{M}-\text{F}\) (5 yol). <b>(c)</b> CPP: \(\text{F}-\text{P}-\text{C}-\text{U}-\text{M}-\text{F}-\text{U}-\text{P}-\text{M}-\text{C}-\text{F}\) (tüm 10 yol tam bir kez).`,
    sol: String.raw`<h4>a. Şehirler ve yollar çizgesi (\(K_5\))</h4>
<p>5 şehir (\(\text{F, P, M, C, U}\)) arasında \(\binom{5}{2} = 10\) yol bulunduğundan her şehir çifti bağlıdır; yani çizge 5 düğümlü tam çizgedir (\(K_5\), her düğümün derecesi 4).</p>
<svg width="320" height="275" viewBox="0 0 320 275" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="5 şehirli K5 çizgesi">
  <g stroke="currentColor" stroke-width="1.5" fill="none">
    <line x1="160" y1="36" x2="262" y2="110"/>
    <line x1="262" y1="110" x2="223" y2="230"/>
    <line x1="223" y1="230" x2="97" y2="230"/>
    <line x1="97" y1="230" x2="58" y2="110"/>
    <line x1="58" y1="110" x2="160" y2="36"/>
    <line x1="160" y1="36" x2="97" y2="230"/>
    <line x1="160" y1="36" x2="223" y2="230"/>
    <line x1="58" y1="110" x2="262" y2="110"/>
    <line x1="262" y1="110" x2="97" y2="230"/>
    <line x1="223" y1="230" x2="58" y2="110"/>
  </g>
  <g fill="currentColor" font-size="11" font-family="sans-serif" text-anchor="middle">
    <text x="220" y="64">R1</text>
    <text x="257" y="176">R5</text>
    <text x="160" y="246">R6</text>
    <text x="63" y="176">R7</text>
    <text x="100" y="64">R2</text>
    <text x="132" y="84">R3</text>
    <text x="188" y="84">R4</text>
    <text x="160" y="104">R8</text>
    <text x="224" y="148">R9</text>
    <text x="96" y="148">R10</text>
  </g>
  <g fill="currentColor">
    <circle cx="160" cy="36" r="13"/>
    <circle cx="262" cy="110" r="13"/>
    <circle cx="223" cy="230" r="13"/>
    <circle cx="97" cy="230" r="13"/>
    <circle cx="58" cy="110" r="13"/>
  </g>
  <g fill="#ffffff" font-size="12" font-weight="700" font-family="sans-serif" text-anchor="middle" dominant-baseline="central">
    <text x="160" y="36">F</text>
    <text x="262" y="110">P</text>
    <text x="223" y="230">C</text>
    <text x="97" y="230">U</text>
    <text x="58" y="110">M</text>
  </g>
</svg>
<table>
  <tr><th>Yol</th><td>R1</td><td>R2</td><td>R3</td><td>R4</td><td>R5</td><td>R6</td><td>R7</td><td>R8</td><td>R9</td><td>R10</td></tr>
  <tr><th>Bağlantı</th><td>F–P</td><td>F–M</td><td>F–U</td><td>F–C</td><td>P–C</td><td>C–U</td><td>U–M</td><td>M–P</td><td>P–U</td><td>C–M</td></tr>
</table>

<h4>b. TSP için feasible bir çözüm</h4>
<p>TSP çözümü, her <b>şehri (düğümü)</b> tam bir kez ziyaret edip başlangıca dönen bir <b>Hamiltonian cycle</b>'dır. Örneğin:</p>
<div class="box"><b>TSP turu:</b> \(\text{F} \xrightarrow{\text{R1}} \text{P} \xrightarrow{\text{R5}} \text{C} \xrightarrow{\text{R6}} \text{U} \xrightarrow{\text{R7}} \text{M} \xrightarrow{\text{R2}} \text{F}\)<br>
Kullanılan 5 yol: \(\{\text{R1, R5, R6, R7, R2}\}\).</div>

<h4>c. Chinese Postman Problem (CPP) için feasible bir çözüm</h4>
<p>CPP, her <b>yolu (kenarı)</b> en az bir kez dolaşan kapalı bir yürüyüş (circuit) ister. Bu çizgede her düğümün derecesi 4 (<b>çift sayı</b>) olduğundan çizge <b>Eulerian</b>'dır; yani hiçbir yolu iki kez geçmeden 10 yolun tamamını tam bir kez dolaşan bir <b>Euler cycle</b> vardır:</p>
<div class="box"><b>CPP turu (Euler cycle):</b><br>
\(\text{F} \xrightarrow{\text{R1}} \text{P} \xrightarrow{\text{R5}} \text{C} \xrightarrow{\text{R6}} \text{U} \xrightarrow{\text{R7}} \text{M} \xrightarrow{\text{R2}} \text{F} \xrightarrow{\text{R3}} \text{U} \xrightarrow{\text{R9}} \text{P} \xrightarrow{\text{R8}} \text{M} \xrightarrow{\text{R10}} \text{C} \xrightarrow{\text{R4}} \text{F}\)<br>
Kontrol — kullanılan yollar sırayla: R1, R5, R6, R7, R2, R3, R9, R8, R10, R4 (10 yolun tamamı tam 1 kez).</div>`,
  },
  {
    n: 30,
    topic: 'comb',
    ref: ['2.6.1'],
    title: 'Single Machine Scheduling B&B (Job 4 Son)',
    q: String.raw`<p>Four jobs must be processed on a single machine. The time required to perform each job, the due date, and the penalty (in YTL) per day the job is late are given in Table below. Please determine the order of performing the jobs that will minimize the total penalty costs due to delayed jobs (For simplicity, assume Job 4 as the last job).</p>
<table>
  <tr><th>Job</th><th>Time (Days)</th><th>Due Date</th><th>Penalty</th></tr>
  <tr><td>1</td><td>4</td><td>Day 4</td><td>4</td></tr>
  <tr><td>2</td><td>5</td><td>Day 2</td><td>5</td></tr>
  <tr><td>3</td><td>2</td><td>Day 13</td><td>7</td></tr>
  <tr><td>4</td><td>3</td><td>Day 8</td><td>2</td></tr>
</table>`,
    ans: String.raw`Optimal sıra: <b>2–1–3–4</b> (veya alternatif optimal <b>1–2–3–4</b>), minimum toplam gecikme cezası <b>47 YTL</b>.`,
    sol: String.raw`<h4>1. Geriye doğru B&amp;B yaklaşımı (Winston 9.6)</h4>
<p>Tüm işlerin toplam işlem süresi \(T = 4 + 5 + 2 + 3 = 14\) gündür. Dizi <b>son işten geriye doğru</b> kurulur: bir düğümde son \(k\) sıradaki işler sabitlendiğinde bu işlerin bitiş zamanları \(C_j\) ve gecikme cezaları \(w_j \max(0, C_j - d_j)\) kesinleşir. Kalan serbest işler için 0 gecikme varsayılarak geçerli bir <b>lower bound (LB)</b> elde edilir (min problemi olduğu için tam çizelgeler bir <b>upper bound (UB)</b> verir; \(\text{LB} \ge \text{UB}\) olan düğümler elenir/fathom edilir).</p>

<h4>2. Kök düğüm (Job 4 son iş varsayımı)</h4>
<ul>
  <li><b>Node 1 (\(\text{*-*-*-4}\)):</b> Job 4 en sonda \(C_4 = 14\) günde biter. Gecikmesi \(\max(0, 14 - 8) = 6\) gün \(\implies\) ceza \(2 \times 6 = 12\) YTL. \(\text{LB}_1 = 12\).</li>
  <li>Kalan 3 iş \(\{1, 2, 3\}\) ilk \(14 - 3 = 11\) günde tamamlanacaktır. 3. sıradaki iş için 3 dal açılır: \(\text{*-*-1-4}\), \(\text{*-*-2-4}\), \(\text{*-*-3-4}\).</li>
</ul>

<h4>3. Dallanma (LIFO / derinlik öncelikli)</h4>
<ol>
  <li><b>Node 2 (\(\text{*-*-1-4}\)):</b> Job 1, \(C_1 = 11\)'de biter \(\implies\) gecikme \(11 - 4 = 7\) gün, ceza \(4 \times 7 = 28\). \(\text{LB}_2 = 12 + 28 = 40\). Kalan \(\{2, 3\}\) ilk \(11 - 4 = 7\) günde biter. Dallan:
    <ul>
      <li><b>Node 3 (\(\text{3-2-1-4}\)):</b> \(C_3 = 2 \le 13 \implies 0\); \(C_2 = 7 \implies 5 \times (7-2) = 25\). Toplam \(z = 40 + 25 = 65\). İlk tam çizelge: <b>Candidate, \(\text{UB} = 65\)</b>.</li>
      <li><b>Node 4 (\(\text{2-3-1-4}\)):</b> \(C_2 = 5 \implies 5 \times (5-2) = 15\); \(C_3 = 7 \le 13 \implies 0\). Toplam \(z = 40 + 15 = 55\). Yeni <b>Candidate, \(\text{UB} = 55\)</b>.</li>
    </ul>
  </li>
  <li><b>Node 5 (\(\text{*-*-2-4}\)):</b> Job 2, \(C_2 = 11\)'de biter \(\implies\) gecikme \(11 - 2 = 9\) gün, ceza \(5 \times 9 = 45\). \(\text{LB}_5 = 12 + 45 = 57 \ge \text{UB} = 55 \implies\) <b>Fathomed</b> (altındaki 1–3–2–4 ve 3–1–2–4 hiç denenmeden elenir).</li>
  <li><b>Node 6 (\(\text{*-*-3-4}\)):</b> Job 3, \(C_3 = 11\)'de biter \(\implies C_3 = 11 \le d_3 = 13 \implies 0\) ceza. \(\text{LB}_6 = 12 + 0 = 12 < 55\). Kalan \(\{1, 2\}\) ilk \(11 - 2 = 9\) günde biter. Dallan:
    <ul>
      <li><b>Node 7 (\(\text{2-1-3-4}\)):</b> \(C_2 = 5 \implies 5 \times (5-2) = 15\); \(C_1 = 9 \implies 4 \times (9-4) = 20\). Toplam \(z = 12 + 15 + 20 = \mathbf{47}\). Yeni <b>Candidate, \(\text{UB} = 47\)</b>.</li>
      <li><b>Node 8 (\(\text{1-2-3-4}\)):</b> \(C_1 = 4 \le 4 \implies 0\); \(C_2 = 9 \implies 5 \times (9-2) = 35\). Toplam \(z = 12 + 35 = \mathbf{47}\) (UB ile eşit, <b>alternatif optimal</b>).</li>
    </ul>
  </li>
</ol>

<h4>4. Özet tablo</h4>
<table>
  <tr><th>Düğüm</th><th>Kısmi / Tam Sıra</th><th>Sabit İşler Cezası</th><th>LB</th><th>Durum</th></tr>
  <tr><td>1</td><td>*-*-*-4</td><td>Job 4: \(2(14-8)=12\)</td><td>12</td><td>Dallan (Node 2, 5, 6)</td></tr>
  <tr><td>2</td><td>*-*-1-4</td><td>\(12 + 4(11-4)=40\)</td><td>40</td><td>Dallan (Node 3, 4)</td></tr>
  <tr><td>3</td><td>3-2-1-4</td><td>\(40 + 0 + 5(7-2)=65\)</td><td>65</td><td>Candidate, \(\text{UB} = 65\)</td></tr>
  <tr><td>4</td><td>2-3-1-4</td><td>\(40 + 5(5-2) + 0=55\)</td><td>55</td><td>Candidate, \(\text{UB} = 55\)</td></tr>
  <tr><td>5</td><td>*-*-2-4</td><td>\(12 + 5(11-2)=57\)</td><td>57</td><td><b>Fathomed</b> (\(\text{LB} = 57 \ge 55\))</td></tr>
  <tr><td>6</td><td>*-*-3-4</td><td>\(12 + 0=12\)</td><td>12</td><td>Dallan (Node 7, 8)</td></tr>
  <tr><td>7</td><td><b>2-1-3-4</b></td><td>\(12 + 5(5-2) + 4(9-4)=47\)</td><td><b>47</b></td><td><b>OPTIMAL</b> (\(\text{UB} = 47\))</td></tr>
  <tr><td>8</td><td><b>1-2-3-4</b></td><td>\(12 + 0 + 5(9-2)=47\)</td><td><b>47</b></td><td><b>Alternatif Optimal</b> (\(47 \ge 47\))</td></tr>
</table>

<div class="box"><b>Sonuç:</b> Optimal işlem sırası <b>2–1–3–4</b> (veya alternatif olarak <b>1–2–3–4</b>) olup minimum toplam gecikme cezası <b>47 YTL</b>'dir.</div>`,
  },
  {
    n: 40,
    topic: 'comb',
    ref: ['2.7'],
    title: 'Fenerium Truck – Nearest-Neighbor Heuristic',
    q: String.raw`<p><em>Fenerium Truck:</em> Fenerbahçe's authentic licensed products are sold by Fenerbahçe Sportif Inc.'s "Fenerium" stores across the country, as well as the mobile "Fenerium Trucks". One of the Fenerium Trucks will visit Muğla, Nevşehir, Sinop, and Van. The distances between these cities are as follows:</p>
<table>
  <tr><th>km.</th><th>Muğla</th><th>Nevşehir</th><th>Sinop</th><th>Van</th></tr>
  <tr><th>İstanbul</th><td>784</td><td>729</td><td>701</td><td>1640</td></tr>
  <tr><th>Muğla</th><td></td><td>780</td><td>1063</td><td>1773</td></tr>
  <tr><th>Nevşehir</th><td></td><td></td><td>603</td><td>1023</td></tr>
  <tr><th>Sinop</th><td></td><td></td><td></td><td>1156</td></tr>
</table>
<p>Fenerium Truck should visit each city once and then return to İstanbul (make a round-trip route that minimizes the total distance traveled).</p>
<p>Please use the Nearest-Neighbor Heuristic method to solve the TSP applying this procedure beginning at İstanbul only</p>`,
    ans: String.raw`\(\text{İstanbul} \to \text{Sinop} \to \text{Nevşehir} \to \text{Muğla} \to \text{Van} \to \text{İstanbul}\), toplam mesafe <b>5497 km</b>.`,
    sol: String.raw`<h4>1. Nearest-Neighbor Heuristic (NNH) kuralı</h4>
<p>Her adımda <b>en son ziyaret edilen şehirde</b> durulur ve henüz ziyaret edilmemiş şehirler arasında mesafesi <b>en küçük</b> olan seçilir. Tüm şehirler gezildikten sonra başlangıç şehri İstanbul'a zorunlu dönüş yapılır. (Soru yalnızca İstanbul'dan başlamamızı istemiştir.)</p>

<h4>2. Adım adım uygulama</h4>
<table>
  <tr><th>Adım</th><th>Bulunulan şehir</th><th>Ziyaret edilmemiş adaylar ve mesafeler</th><th>Seçilen en yakın şehir</th><th>Arc mesafesi (km)</th></tr>
  <tr><td>1</td><td>İstanbul</td><td>Muğla (784), Nevşehir (729), <b>Sinop (701)</b>, Van (1640)</td><td><b>Sinop</b></td><td>701</td></tr>
  <tr><td>2</td><td>Sinop</td><td>Muğla (1063), <b>Nevşehir (603)</b>, Van (1156)</td><td><b>Nevşehir</b></td><td>603</td></tr>
  <tr><td>3</td><td>Nevşehir</td><td><b>Muğla (780)</b>, Van (1023)</td><td><b>Muğla</b></td><td>780</td></tr>
  <tr><td>4</td><td>Muğla</td><td><b>Van (1773)</b> (tek kalan şehir)</td><td><b>Van</b></td><td>1773</td></tr>
  <tr><td>5</td><td>Van</td><td>Başlangıca zorunlu dönüş: <b>İstanbul (1640)</b></td><td><b>İstanbul</b></td><td>1640</td></tr>
</table>

<div class="box"><b>Sonuç:</b> NNH turu <b>İstanbul → Sinop → Nevşehir → Muğla → Van → İstanbul</b>,<br>
toplam mesafe \(701 + 603 + 780 + 1773 + 1640 = \mathbf{5497\text{ km}}\).</div>
<div class="warnbox"><b>Sınav tuzağı:</b> NNH'de bir sonraki şehir <i>İstanbul'a</i> değil, <b>en son ziyaret edilen şehre</b> en yakın olandır. Ayrıca normalde NNH her şehirden ayrı ayrı uygulanır; burada soru açıkça <i>"beginning at İstanbul only"</i> dediği için yalnızca İstanbul başlangıcı çözülür.</div>`,
  },
  {
    n: 41,
    topic: 'comb',
    ref: ['2.6.2'],
    title: 'Fenerium Truck (4 Şehir) – TSP B&B (Hungarian)',
    q: String.raw`<p><em>Fenerium Truck:</em> Fenerbahçe's authentic licensed products are sold by Fenerbahçe Sportif Inc.'s "Fenerium" stores across the country, as well as the mobile "Fenerium Trucks". One of the Fenerium Trucks will visit Muğla, Nevşehir, Sinop, and Van. The distances between these cities are as follows:</p>
<table>
  <tr><th>km.</th><th>Muğla</th><th>Nevşehir</th><th>Sinop</th><th>Van</th></tr>
  <tr><th>İstanbul</th><td>784</td><td>729</td><td>701</td><td>1640</td></tr>
  <tr><th>Muğla</th><td></td><td>780</td><td>1063</td><td>1773</td></tr>
  <tr><th>Nevşehir</th><td></td><td></td><td>603</td><td>1023</td></tr>
  <tr><th>Sinop</th><td></td><td></td><td></td><td>1156</td></tr>
</table>
<p>Fenerium Truck should visit each city once and then return to İstanbul (make a round-trip route that minimizes the total distance traveled).</p>
<p>Assume that Fenerium truck will only visit Muğla, Nevşehir, and Sinop (Van will not be visited). Please treat this new problem as a combinatorial optimization problem. By using Branch and Bound approach that utilizes Hungarian method, please find the initial solution and propose two new branches for this initial solution</p>`,
    ans: String.raw`<b>Subp.1:</b> \(x_{12}=x_{21}=x_{34}=x_{43}=1\), \(z=2774\text{ km}\) (subtour'lar <b>1–2–1</b> ve <b>3–4–3</b>). Dallar (1–2–1 kırılarak): <b>Subp.2 (\(c_{12}=M\))</b> ve <b>Subp.3 (\(c_{21}=M\))</b>; her ikisi de optimal tur verir (\(z^* = \mathbf{2868\text{ km}}\)).`,
    sol: String.raw`<h4>1. Maliyet matrisi (Subp.1: Van hariç 4 şehir)</h4>
<p>Şehir numaraları: <b>1 = İstanbul</b>, <b>2 = Muğla</b>, <b>3 = Nevşehir</b>, <b>4 = Sinop</b>. Şehirde kalmayı önlemek için köşegen \(c_{ii} = M\) alınır:</p>
<table class="mtx">
  <tr><th></th><th>1 (İst)</th><th>2 (Muğ)</th><th>3 (Nev)</th><th>4 (Sin)</th></tr>
  <tr><th>1 (İst)</th><td class="m">M</td><td>784</td><td>729</td><td>701</td></tr>
  <tr><th>2 (Muğ)</th><td>784</td><td class="m">M</td><td>780</td><td>1063</td></tr>
  <tr><th>3 (Nev)</th><td>729</td><td>780</td><td class="m">M</td><td>603</td></tr>
  <tr><th>4 (Sin)</th><td>701</td><td>1063</td><td>603</td><td class="m">M</td></tr>
</table>

<h4>2. Subp.1 çözümü (Hungarian Method)</h4>
<p><b>Satır indirgemesi</b> (satır minimumları: \(701,\ 780,\ 603,\ 603\), toplam \(= 2687\)):</p>
<table class="mtx">
  <tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>1</th><td class="m">M</td><td>83</td><td>28</td><td>0</td></tr>
  <tr><th>2</th><td>4</td><td class="m">M</td><td>0</td><td>283</td></tr>
  <tr><th>3</th><td>126</td><td>177</td><td class="m">M</td><td>0</td></tr>
  <tr><th>4</th><td>98</td><td>460</td><td>0</td><td class="m">M</td></tr>
</table>
<p><b>Sütun indirgemesi</b> (sütun minimumları: \(4,\ 83,\ 0,\ 0\), toplam \(= 87\)):</p>
<table class="mtx">
  <tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>1</th><td class="m">M</td><td class="hl">0</td><td>28</td><td>0</td></tr>
  <tr><th>2</th><td class="hl">0</td><td class="m">M</td><td>0</td><td>283</td></tr>
  <tr><th>3</th><td>122</td><td>94</td><td class="m">M</td><td class="hl">0</td></tr>
  <tr><th>4</th><td>94</td><td>377</td><td class="hl">0</td><td class="m">M</td></tr>
</table>
<p>3. satırın tek sıfırı \((3,4)\), 4. satırın tek sıfırı \((4,3)\) olduğu için bunlar zorunludur; ardından 2. satır \((2,1)\)'i ve 1. satır \((1,2)\)'yi alır. 4 bağımsız sıfır bulundu:</p>
<div class="box"><b>Başlangıç çözümü (Subp.1):</b> \(x_{12} = x_{21} = x_{34} = x_{43} = 1\),<br>
\(z_{\text{Subp.1}} = 2687 + 87 = 784 + 784 + 603 + 603 = \mathbf{2774\text{ km}}\) (Lower Bound).<br>
İki subtour içerir: <b>1–2–1</b> (İstanbul–Muğla–İstanbul) ve <b>3–4–3</b> (Nevşehir–Sinop–Nevşehir). Tour olmadığı için TSP'de feasible değildir.</div>

<h4>3. İki yeni dal önerisi (Subtour kırma)</h4>
<p>Subp.1'deki subtour'lardan biri keyfi olarak seçilip yasaklanır. Örneğin <b>1–2–1</b> subtour'unu dışlamak için optimal turda \(x_{12} = 0\) veya \(x_{21} = 0\) olmalıdır:</p>
<ul>
  <li><b>Subp.2:</b> Subp.1 + \((x_{12} = 0,\ \text{yani } c_{12} = M)\)</li>
  <li><b>Subp.3:</b> Subp.1 + \((x_{21} = 0,\ \text{yani } c_{21} = M)\)</li>
</ul>
<p><i>(Alternatif olarak 3–4–3 subtour'u seçilip \(c_{34} = M\) ve \(c_{43} = M\) dalları da önerilebilir.)</i></p>

<h4>4. Tamamlama (not: soru yalnızca dalları sorar, aşağıdaki çözüm tam optimal turu gösterir)</h4>
<ul>
  <li><b>Subp.2 (\(c_{12} = M\)):</b> Satır minimumları \((701, 780, 603, 603) \implies 2687\); sütun minimumları \((4, 177, 0, 0) \implies 181\). Sıfır ataması: \(x_{14}=x_{43}=x_{32}=x_{21}=1 \implies\) <b>Tour 1–4–3–2–1</b> (İstanbul → Sinop → Nevşehir → Muğla → İstanbul), \(z = 701 + 603 + 780 + 784 = \mathbf{2868\text{ km}}\) (Candidate, \(\text{UB} = 2868\)).</li>
  <li><b>Subp.3 (\(c_{21} = M\)):</b> Satır minimumları \(2687\); sütun minimumları \((98, 83, 0, 0) \implies 181\). Sıfır ataması: \(x_{12}=x_{23}=x_{34}=x_{41}=1 \implies\) <b>Tour 1–2–3–4–1</b> (ters yön), \(z = \mathbf{2868\text{ km}} \ge \text{UB} \implies\) Fathomed.</li>
</ul>
<p>Açık düğüm kalmadığından optimal tur <b>2868 km</b>'dir (1–4–3–2–1 veya 1–2–3–4–1).</p>`,
  },
  {
    n: 45,
    topic: 'comb',
    ref: [],
    fig: 'assets/exams/q045.png',
    title: 'Grafikten Çevrim Tanıma – Hamiltonian Cycle & TSP',
    q: String.raw`<p>The path in the graph given below is a …………………………………………………………… cycle.<br>
This is a feasible solution to a ……………………………………………………………………………………………… problem.</p>`,
    ans: String.raw`1. boşluk: <b>Hamiltonian</b> cycle · 2. boşluk: <b>Traveling Salesperson (TSP)</b> problem.`,
    sol: String.raw`<h4>Çizgenin incelenmesi</h4>
<ul>
  <li>Verilen çizge 20 düğümlü (dodecahedron) bir çizgedir.</li>
  <li>Kırmızı kalın çizgiyle gösterilen kapalı yol, çizgedeki <b>her düğümü (vertex) tam bir kez</b> ziyaret edip başlangıç düğümüne geri dönmektedir; buna karşılık noktalı gösterilen bazı kenarları kullanmamaktadır.</li>
</ul>
<div class="box">
  <p><b>1. boşluk:</b> <b>Hamiltonian</b> cycle</p>
  <p><b>2. boşluk:</b> <b>Traveling Salesperson (TSP)</b> problem (veya Traveling Salesman Problem)</p>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Bazı kenarların (noktalı çizgiler) atlanmış olması bunun Euler cycle olmadığını hemen gösterir; amaç tüm <i>düğümleri</i> tam bir kez gezmekse bu Hamiltonian cycle ve TSP'dir.</div>`,
  },
  {
    n: 46,
    topic: 'comb',
    ref: [],
    fig: 'assets/exams/q046.png',
    title: 'Grafikten Çevrim Tanıma – Euler Cycle & Chinese Postman',
    q: String.raw`<p>A …………………………………………………………… cycle is given following the edges of the graph given below in alphabetical order.<br>
The ……………………………………………………………………………………………… problem is to find a shortest cycle (circuit) that visits every edge of a graph.</p>`,
    ans: String.raw`1. boşluk: <b>Euler (Eulerian)</b> cycle · 2. boşluk: <b>Chinese Postman</b> problem.`,
    sol: String.raw`<h4>Çizgenin incelenmesi</h4>
<ul>
  <li>Şekildeki kenarlar alfabetik sırayla \(\text{A} \to \text{B} \to \text{C} \to \text{D} \to \text{E} \to \text{F} \to \text{G} \to \text{H} \to \text{I} \to \text{J} \to \text{K}\) izlendiğinde, çizgedeki <b>tüm 11 kenar tam bir kez</b> geçilerek başlangıç noktasına geri dönülür (ara düğümlerden birden fazla kez geçilir).</li>
  <li>Her kenarı en az bir kez ziyaret eden en kısa kapalı rotayı bulma problemi <b>Chinese Postman Problem</b>'dir.</li>
</ul>
<div class="box">
  <p><b>1. boşluk:</b> <b>Euler</b> (veya <b>Eulerian</b>) cycle</p>
  <p><b>2. boşluk:</b> <b>Chinese Postman</b> problem</p>
</div>`,
  },
  {
    n: 74,
    topic: 'comb',
    ref: ['2.6.1'],
    title: 'Single Machine Scheduling B&B (Job 3 Son)',
    q: String.raw`<p>Four jobs must be processed on a single machine. The time required to perform each job, the due date, and the penalty (in TL) per day the job is late are given in the table below. Use branch and bound to determine the order of performing the jobs that will minimize the total penalty costs due to delayed jobs if Job 3 is the last job.</p>
<table>
  <tr><th>Job</th><th>Time (Days)</th><th>Due Date</th><th>Penalty</th></tr>
  <tr><td>1</td><td>4</td><td>Day 4</td><td>4</td></tr>
  <tr><td>2</td><td>5</td><td>Day 2</td><td>5</td></tr>
  <tr><td>3</td><td>2</td><td>Day 13</td><td>7</td></tr>
  <tr><td>4</td><td>3</td><td>Day 8</td><td>2</td></tr>
</table>`,
    ans: String.raw`Optimal sıra: <b>2–1–4–3</b> (veya alternatif optimal <b>1–2–4–3</b>), minimum toplam gecikme cezası <b>50 TL</b>.`,
    sol: String.raw`<h4>1. Geriye doğru B&amp;B kurulumu</h4>
<p>Toplam işlem süresi \(T = 4 + 5 + 2 + 3 = 14\) gündür. Dizi sondan başa doğru kurulur; her düğümde sabitlenen son işlerin gerçek gecikme cezası hesaplanıp kalan işler için 0 gecikme varsayılarak <b>LB</b> bulunur.</p>

<h4>2. Kök düğüm (Job 3 son iş)</h4>
<ul>
  <li><b>Node 1 (\(\text{*-*-*-3}\)):</b> Job 3 en sonda \(C_3 = 14\) günde biter. Gecikmesi \(14 - 13 = 1\) gün \(\implies\) ceza \(7 \times 1 = 7\) TL. \(\text{LB}_1 = 7\).</li>
  <li>Kalan 3 iş \(\{1, 2, 4\}\) ilk \(14 - 2 = 12\) günde biter. 3. sıradaki iş için dallan: \(\text{*-*-1-3}\), \(\text{*-*-2-3}\), \(\text{*-*-4-3}\).</li>
</ul>

<h4>3. Dallanma (LIFO)</h4>
<ol>
  <li><b>Node 2 (\(\text{*-*-1-3}\)):</b> \(C_1 = 12 \implies 4 \times (12 - 4) = 32\). \(\text{LB}_2 = 7 + 32 = 39\). Kalan \(\{2, 4\}\) ilk \(12 - 4 = 8\) günde biter. Dallan:
    <ul>
      <li><b>Node 3 (\(\text{4-2-1-3}\)):</b> \(C_4 = 3 \le 8 \implies 0\); \(C_2 = 8 \implies 5 \times (8-2) = 30\). Toplam \(z = 39 + 30 = 69\). <b>Candidate, \(\text{UB} = 69\)</b>.</li>
      <li><b>Node 4 (\(\text{2-4-1-3}\)):</b> \(C_2 = 5 \implies 5 \times (5-2) = 15\); \(C_4 = 8 \le 8 \implies 0\). Toplam \(z = 39 + 15 = 54\). <b>Candidate, \(\text{UB} = 54\)</b>.</li>
    </ul>
  </li>
  <li><b>Node 5 (\(\text{*-*-2-3}\)):</b> \(C_2 = 12 \implies 5 \times (12 - 2) = 50\). \(\text{LB}_5 = 7 + 50 = 57 \ge \text{UB} = 54 \implies\) <b>Fathomed</b> (1–4–2–3 ve 4–1–2–3 elenir).</li>
  <li><b>Node 6 (\(\text{*-*-4-3}\)):</b> \(C_4 = 12 \implies 2 \times (12 - 8) = 8\). \(\text{LB}_6 = 7 + 8 = 15 < 54\). Kalan \(\{1, 2\}\) ilk \(12 - 3 = 9\) günde biter. Dallan:
    <ul>
      <li><b>Node 7 (\(\text{2-1-4-3}\)):</b> \(C_2 = 5 \implies 5 \times (5-2) = 15\); \(C_1 = 9 \implies 4 \times (9-4) = 20\). Toplam \(z = 15 + 15 + 20 = \mathbf{50}\). <b>Candidate, \(\text{UB} = 50\)</b>.</li>
      <li><b>Node 8 (\(\text{1-2-4-3}\)):</b> \(C_1 = 4 \le 4 \implies 0\); \(C_2 = 9 \implies 5 \times (9-2) = 35\). Toplam \(z = 15 + 35 = \mathbf{50}\) (<b>alternatif optimal</b>).</li>
    </ul>
  </li>
</ol>

<h4>4. Özet tablo</h4>
<table>
  <tr><th>Düğüm</th><th>Sıra</th><th>Sabit İşler Cezası</th><th>LB</th><th>Durum</th></tr>
  <tr><td>1</td><td>*-*-*-3</td><td>Job 3: \(7(14-13)=7\)</td><td>7</td><td>Dallan (Node 2, 5, 6)</td></tr>
  <tr><td>2</td><td>*-*-1-3</td><td>\(7 + 4(12-4)=39\)</td><td>39</td><td>Dallan (Node 3, 4)</td></tr>
  <tr><td>3</td><td>4-2-1-3</td><td>\(39 + 0 + 5(8-2)=69\)</td><td>69</td><td>Candidate, \(\text{UB} = 69\)</td></tr>
  <tr><td>4</td><td>2-4-1-3</td><td>\(39 + 5(5-2) + 0=54\)</td><td>54</td><td>Candidate, \(\text{UB} = 54\)</td></tr>
  <tr><td>5</td><td>*-*-2-3</td><td>\(7 + 5(12-2)=57\)</td><td>57</td><td><b>Fathomed</b> (\(\text{LB} = 57 \ge 54\))</td></tr>
  <tr><td>6</td><td>*-*-4-3</td><td>\(7 + 2(12-8)=15\)</td><td>15</td><td>Dallan (Node 7, 8)</td></tr>
  <tr><td>7</td><td><b>2-1-4-3</b></td><td>\(15 + 5(5-2) + 4(9-4)=50\)</td><td><b>50</b></td><td><b>OPTIMAL</b> (\(\text{UB} = 50\))</td></tr>
  <tr><td>8</td><td><b>1-2-4-3</b></td><td>\(15 + 0 + 5(9-2)=50\)</td><td><b>50</b></td><td><b>Alternatif Optimal</b> (\(50 \ge 50\))</td></tr>
</table>

<div class="box"><b>Sonuç:</b> Optimal sıralama <b>2–1–4–3</b> (veya <b>1–2–4–3</b>), minimum toplam ceza <b>50 TL</b>'dir. (Soru 30 ile aynı veri tablosudur; burada son iş Job 4 yerine Job 3 seçildiği için toplam ceza 47'den 50'ye çıkar.)</div>`,
  },
  {
    n: 92,
    topic: 'comb',
    ref: ['2.6.1'],
    title: 'Single Machine Scheduling B&B (Job 4 Son, 136 TL)',
    q: String.raw`<p>Four jobs must be processed on a single machine. The time required to perform each job, the due date, and the penalty (in TL) per day the job is late are given in the table below. Use branch and bound approach to determine the order of performing the jobs that will minimize the total penalty costs due to delayed jobs if Job 4 is the last job. Indicate the total penalty cost for the determined order.</p>
<table>
  <tr><th>Job</th><th>Time (Days)</th><th>Due Date</th><th>Penalty</th></tr>
  <tr><td>1</td><td>3</td><td>Day 11</td><td>8</td></tr>
  <tr><td>2</td><td>1</td><td>Day 2</td><td>3</td></tr>
  <tr><td>3</td><td>6</td><td>Day 7</td><td>6</td></tr>
  <tr><td>4</td><td>9</td><td>Day 2</td><td>8</td></tr>
</table>`,
    ans: String.raw`Optimal sıra: <b>2–3–1–4</b>, minimum toplam gecikme cezası <b>136 TL</b>.`,
    sol: String.raw`<h4>1. Geriye doğru B&amp;B kurulumu</h4>
<p>Toplam işlem süresi \(T = 3 + 1 + 6 + 9 = 19\) gündür. Son işten geriye doğru dallanıyoruz; sabitlenmiş işlerin kesin gecikme cezalarının toplamı düğümün lower bound'unu (\(\text{LB}\)) verir.</p>

<h4>2. Kök düğüm (Job 4 son iş)</h4>
<ul>
  <li><b>Node 1 (\(\text{*-*-*-4}\)):</b> Job 4 en sonda \(C_4 = 19\) günde biter. Gecikmesi \(19 - 2 = 17\) gün \(\implies\) ceza \(8 \times 17 = 136\) TL. \(\text{LB}_1 = 136\).</li>
  <li>Kalan 3 iş \(\{1, 2, 3\}\) ilk \(19 - 9 = 10\) günde tamamlanacaktır. 3. sıradaki iş için dallan: \(\text{*-*-1-4}\), \(\text{*-*-2-4}\), \(\text{*-*-3-4}\).</li>
</ul>

<h4>3. Dallanma (LIFO)</h4>
<ol>
  <li><b>Node 2 (\(\text{*-*-1-4}\)):</b> \(C_1 = 10 \le d_1 = 11 \implies 0\) ceza. \(\text{LB}_2 = 136 + 0 = 136\). Kalan \(\{2, 3\}\) ilk \(10 - 3 = 7\) günde biter. Dallan:
    <ul>
      <li><b>Node 3 (\(\text{3-2-1-4}\)):</b> \(C_3 = 6 \le 7 \implies 0\); \(C_2 = 7 \implies 3 \times (7-2) = 15\). Toplam \(z = 136 + 15 = 151\). <b>Candidate, \(\text{UB} = 151\)</b>.</li>
      <li><b>Node 4 (\(\text{2-3-1-4}\)):</b> \(C_2 = 1 \le 2 \implies 0\); \(C_3 = 7 \le 7 \implies 0\). Toplam \(z = 136 + 0 = \mathbf{136}\). Yeni <b>Candidate, \(\text{UB} = 136\)</b>.</li>
    </ul>
  </li>
  <li><b>Node 5 (\(\text{*-*-2-4}\)):</b> \(C_2 = 10 \implies 3 \times (10 - 2) = 24\). \(\text{LB}_5 = 136 + 24 = 160 \ge \text{UB} = 136 \implies\) <b>Fathomed</b>.</li>
  <li><b>Node 6 (\(\text{*-*-3-4}\)):</b> \(C_3 = 10 \implies 6 \times (10 - 7) = 18\). \(\text{LB}_6 = 136 + 18 = 154 \ge \text{UB} = 136 \implies\) <b>Fathomed</b>.</li>
</ol>

<h4>4. Özet tablo</h4>
<table>
  <tr><th>Düğüm</th><th>Sıra</th><th>Sabit İşler Cezası</th><th>LB</th><th>Durum</th></tr>
  <tr><td>1</td><td>*-*-*-4</td><td>Job 4: \(8(19-2)=136\)</td><td>136</td><td>Dallan (Node 2, 5, 6)</td></tr>
  <tr><td>2</td><td>*-*-1-4</td><td>\(136 + 0=136\)</td><td>136</td><td>Dallan (Node 3, 4)</td></tr>
  <tr><td>3</td><td>3-2-1-4</td><td>\(136 + 0 + 3(7-2)=151\)</td><td>151</td><td>Candidate, \(\text{UB} = 151\)</td></tr>
  <tr><td>4</td><td><b>2-3-1-4</b></td><td>\(136 + 0 + 0=136\)</td><td><b>136</b></td><td><b>OPTIMAL</b> (\(\text{UB} = 136\))</td></tr>
  <tr><td>5</td><td>*-*-2-4</td><td>\(136 + 3(10-2)=160\)</td><td>160</td><td><b>Fathomed</b> (\(\text{LB} = 160 \ge 136\))</td></tr>
  <tr><td>6</td><td>*-*-3-4</td><td>\(136 + 6(10-7)=154\)</td><td>154</td><td><b>Fathomed</b> (\(\text{LB} = 154 \ge 136\))</td></tr>
</table>

<div class="box"><b>Sonuç:</b> Optimal işlem sırası <b>2–3–1–4</b> olup minimum toplam gecikme cezası <b>136 TL</b>'dir (Job 2, Job 3 ve Job 1 tam zamanında veya öncesinde biter; yalnızca son iş Job 4, 17 gün gecikir).</div>`,
  },
  {
    n: 105,
    topic: 'comb',
    ref: ['2.6.2'],
    title: 'Duvar Kağıdı Kesimi – TSP B&B (Waste Matrix)',
    q: String.raw`<p>Consider a long roll of wallpaper that repeats its pattern every 1 meter. Four sheets of wall paper must be cut from the roll. With reference to the beginning (point 0) of the wallpaper, the beginning and end of each sheet are located as shown in the Table. Thus, sheet 1 begins 0.3 m from the beginning of the roll (or 1.3 m, 2.3 m, etc. from the beginning of the roll) and sheet 1 ends 0.7 m from the beginning of the roll (or 1.7 m, 2.7 m, etc. from the beginning of the roll). Assume we are at the beginning of the roll. A final cut is made to bring the roll back to the beginning of the pattern. In what order should the sheets be cut to minimize the total amount of wasted paper? Assume the problem as a Traveling Salesperson Problem and utilize Branch and Bound approach covered at "Solving Combinatorial Optimization Problems" class to find the optimal order.</p>
<table>
  <tr><th>Sheet</th><th>Beginning (meters)</th><th>End (meters)</th></tr>
  <tr><td>1</td><td>0.3</td><td>0.7</td></tr>
  <tr><td>2</td><td>0.4</td><td>0.8</td></tr>
  <tr><td>3</td><td>0.2</td><td>0.5</td></tr>
  <tr><td>4</td><td>0.7</td><td>0.9</td></tr>
</table>`,
    ans: String.raw`Minimum fire <b>1.7 m</b>; optimal kesim sıralarından biri: <b>2–3–1–4</b> (veya <b>1–2–3–4</b>; toplam 14 alternatif optimal sıra 1.7 m verir).`,
    sol: String.raw`<h4>1. Fire (waste) matrisinin kurulması</h4>
<p>Başlangıç/bitiş noktası <b>0</b> (\(b_0 = 0,\ e_0 = 0\)) olmak üzere 5 düğümlü (\(0, 1, 2, 3, 4\)) asimetrik bir TSP kurulur. \(i\) parçasını kestikten sonra \(e_i\) konumundayken \(j\) parçasının başlangıcı \(b_j\)'ye ilerlerken oluşan fire (metre):</p>
<p>\[ c_{ij} = \begin{cases} b_j - e_i, & \text{eğer } e_i \le b_j \\ 1 + b_j - e_i, & \text{eğer } e_i > b_j \end{cases} \qquad (i \neq j), \qquad c_{ii} = M \]</p>
<p>Örneğin \(1 \to 2\): \(e_1 = 0.7 > b_2 = 0.4 \implies c_{12} = 1 + 0.4 - 0.7 = 0.7\text{ m}\); \(1 \to 4\): \(e_1 = 0.7 = b_4 \implies c_{14} = 0\text{ m}\); \(4 \to 0\): \(e_4 = 0.9 > 0 \implies c_{40} = 1 - 0.9 = 0.1\text{ m}\).</p>
<table class="mtx">
  <tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>0</th><td class="m">M</td><td>0.3</td><td>0.4</td><td>0.2</td><td>0.7</td></tr>
  <tr><th>1</th><td>0.3</td><td class="m">M</td><td>0.7</td><td>0.5</td><td>0.0</td></tr>
  <tr><th>2</th><td>0.2</td><td>0.5</td><td class="m">M</td><td>0.4</td><td>0.9</td></tr>
  <tr><th>3</th><td>0.5</td><td>0.8</td><td>0.9</td><td class="m">M</td><td>0.2</td></tr>
  <tr><th>4</th><td>0.1</td><td>0.4</td><td>0.5</td><td>0.3</td><td class="m">M</td></tr>
</table>

<h4>2. Subp.1 çözümü (Hungarian Method)</h4>
<p><b>Adım 1 (Satır ve sütun indirgemesi):</b><br>
Satır minimumları: \((0.2,\ 0.0,\ 0.2,\ 0.2,\ 0.1)\), toplam \(= 0.7\). Çıkarıldıktan sonra sütun minimumları: \((0.0,\ 0.1,\ 0.2,\ 0.0,\ 0.0)\), toplam \(= 0.3\) (kümülatif indirgeme \(= 1.0\)):</p>
<table class="mtx">
  <tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>0</th><td class="m">M</td><td>0.0</td><td>0.0</td><td>0.0</td><td>0.5</td></tr>
  <tr><th>1</th><td>0.3</td><td class="m">M</td><td>0.5</td><td>0.5</td><td>0.0</td></tr>
  <tr><th>2</th><td>0.0</td><td>0.2</td><td class="m">M</td><td>0.2</td><td>0.7</td></tr>
  <tr><th>3</th><td>0.3</td><td>0.5</td><td>0.5</td><td class="m">M</td><td>0.0</td></tr>
  <tr><th>4</th><td>0.0</td><td>0.2</td><td>0.2</td><td>0.2</td><td class="m">M</td></tr>
</table>
<p><b>Adım 2 (Sıfırları örtme — 3 çizgi):</b> Satır 0, Sütun 0 ve Sütun 4 tüm sıfırları örter (3 çizgi &lt; 5). Örtülmeyen en küçük eleman \(\theta_1 = 0.2\): örtülmeyenlerden 0.2 çıkarılır, çift örtülen \((0,0)\) ve \((0,4)\)'e 0.2 eklenir (kümülatif sınır \(1.0 + (5-3)\cdot 0.2 = 1.4\)):</p>
<table class="mtx">
  <tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>0</th><td class="m">M</td><td>0.0</td><td>0.0</td><td>0.0</td><td>0.7</td></tr>
  <tr><th>1</th><td>0.3</td><td class="m">M</td><td>0.3</td><td>0.3</td><td>0.0</td></tr>
  <tr><th>2</th><td>0.0</td><td>0.0</td><td class="m">M</td><td>0.0</td><td>0.7</td></tr>
  <tr><th>3</th><td>0.3</td><td>0.3</td><td>0.3</td><td class="m">M</td><td>0.0</td></tr>
  <tr><th>4</th><td>0.0</td><td>0.0</td><td>0.0</td><td>0.0</td><td class="m">M</td></tr>
</table>
<p><b>Adım 3 (Sıfırları örtme — 4 çizgi):</b> Satır 0, Satır 2, Satır 4 ve Sütun 4 tüm sıfırları örter (4 çizgi &lt; 5). Örtülmeyen en küçük eleman \(\theta_2 = 0.3\): örtülmeyenlerden 0.3 çıkarılır, çift örtülen \((0,4), (2,4), (4,4)\)'e 0.3 eklenir (kümülatif sınır \(1.4 + (5-4)\cdot 0.3 = \mathbf{1.7}\)):</p>
<table class="mtx">
  <tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><th>0</th><td class="m">M</td><td>0.0</td><td class="hl">0.0</td><td>0.0</td><td>1.0</td></tr>
  <tr><th>1</th><td>0.0</td><td class="m">M</td><td>0.0</td><td>0.0</td><td class="hl">0.0</td></tr>
  <tr><th>2</th><td>0.0</td><td>0.0</td><td class="m">M</td><td class="hl">0.0</td><td>1.0</td></tr>
  <tr><th>3</th><td>0.0</td><td class="hl">0.0</td><td>0.0</td><td class="m">M</td><td>0.0</td></tr>
  <tr><th>4</th><td class="hl">0.0</td><td>0.0</td><td>0.0</td><td>0.0</td><td class="m">M</td></tr>
</table>

<h4>3. Optimal atama ve dallanma kontrolü</h4>
<p>Son tabloda köşegen dışında yalnızca \((0,4)=1.0\) ve \((2,4)=1.0\) pozitiftir; diğer tüm hücreler 0 olduğu için çok sayıda alternatif sıfır ataması vardır:</p>
<ul>
  <li><b>Doğrudan tur seçimi:</b> Sıfırlardan \(x_{02} = x_{23} = x_{31} = x_{14} = x_{40} = 1\) ataması seçilirse tek bir tam tur elde edilir: <b>0 → 2 → 3 → 1 → 4 → 0</b>, toplam fire \(0.4 + 0.4 + 0.8 + 0.0 + 0.1 = \mathbf{1.7\text{ m}}\). Subp.1'in kendisi geçerli bir TSP turu verdiği için B&amp;B dallanmaya gerek kalmadan hemen durur!</li>
  <li><b>Alternatif subtour seçilirse:</b> Eğer başlangıçta sıfırlardan subtour içeren bir atama (ör. 0–1–0 ve 2–3–4–2, \(z = 1.7\)) seçilmiş olsaydı, 0–1–0'ı kırmak için açılan dallar (\(\text{Subp.2}: c_{01}=M\) ve \(\text{Subp.3}: c_{10}=M\)) yine \(z = 1.7\text{ m}\)'lik geçerli turlar üretir ve alt sınır \(1.7\) olduğundan aynı optimuma ulaşılırdı.</li>
</ul>

<div class="box"><b>Sonuç:</b> Minimum fire <b>1.7 metre</b>dir (toplam \(0.4 + 0.4 + 0.3 + 0.2 = 1.3\text{ m}\) parça ile birlikte 3 tekrar = 3.0 m rulo kullanılır). Optimal sıralamalardan biri <b>2–3–1–4</b> (veya <b>1–2–3–4</b>: \(0.3 + 0.7 + 0.4 + 0.2 + 0.1 = 1.7\text{ m}\)); \((0,4)\) ve \((2,4)\) yaylarını kullanmayan tüm 14 sıra aynı 1.7 m minimum fireyi verir.</div>`,
  },
]);
