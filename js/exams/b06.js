/* Çıkmış sorular – batch 06: Goal Programming (GP) */
OR.addExam([
  {
    n: 12,
    topic: 'gp',
    ref: ['3.0'],
    title: 'Fenerbahce College – Öğretim Ataması GP Formülasyonu',
    q: String.raw`<p>There will be four professors in the Fenerbahce College Business School. Each semester, 200 students will take each of the following courses: marketing, finance, OR, and statistics. The effectiveness of each professor in teaching each class is given at the following table. Each professor can teach a total of 200 students during the semester. The dean has set a goal of obtaining an average teaching effectiveness level of about 6 in each course. Deviations from this goal in any course are considered equally important. Formulate a goal programming model that can be used to determine the semester's teaching assignments.</p>
<table>
  <thead>
    <tr><th>Professor</th><th>Marketing</th><th>Finance</th><th>OR</th><th>Statistics</th></tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>7</td><td>5</td><td>8</td><td>2</td></tr>
    <tr><td>2</td><td>7</td><td>8</td><td>9</td><td>4</td></tr>
    <tr><td>3</td><td>3</td><td>5</td><td>7</td><td>9</td></tr>
    <tr><td>4</td><td>5</td><td>5</td><td>6</td><td>7</td></tr>
  </tbody>
</table>`,
    ans: String.raw`\(\min z = \sum_{j=1}^{4}(s_j^- + s_j^+)\); 4 profesör ve 4 ders hard constraint'i (\(= 200\)), 4 ortalama etkinlik goal constraint'i (\(\sum_{i=1}^{4} e_{ij} x_{ij} + s_j^- - s_j^+ = 1200\)).`,
    sol: String.raw`<h4>1. Karar Değişkenleri ve Sapma Değişkenleri</h4>
<p>Profesörler \(i \in \{1, 2, 3, 4\}\) ve dersler \(j \in \{1\text{ (Marketing)}, 2\text{ (Finance)}, 3\text{ (OR)}, 4\text{ (Statistics)}\}\) ile indekslensin:</p>
<ul>
  <li>\(x_{ij}\): \(i\). profesörün \(j\). derste okuttuğu öğrenci sayısı (\(i, j = 1, 2, 3, 4\)).</li>
  <li>\(s_j^-\): \(j\). derste toplam etkinlik puanının hedefin (1200) <b>altında kaldığı</b> miktar (underachievement).</li>
  <li>\(s_j^+\): \(j\). derste toplam etkinlik puanının hedefi (1200) <b>aştığı</b> miktar (overachievement).</li>
</ul>

<h4>2. Hard Constraints (Kesin Kısıtlar)</h4>
<p>Her profesör dönem boyunca en fazla 200 öğrenci okutabilir ve her dersi tam 200 öğrenci alır. Toplam öğrenci sayısı \(4 \times 200 = 800\) ve toplam profesör kapasitesi \(4 \times 200 = 800\) olduğundan tüm kapasiteler tam dolmak zorundadır (\(\le 200\) ile \(= 200\) aynıdır):</p>
<ul>
  <li><b>Profesör kapasite kısıtları</b> (\(i = 1, 2, 3, 4\)):
    \[\sum_{j=1}^{4} x_{ij} = 200 \qquad (i = 1, 2, 3, 4)\]
  </li>
  <li><b>Ders kayıt kısıtları</b> (\(j = 1, 2, 3, 4\)):
    \[\sum_{i=1}^{4} x_{ij} = 200 \qquad (j = 1, 2, 3, 4)\]
  </li>
</ul>

<h4>3. Goal Constraints (Hedef Kısıtları)</h4>
<p>Her derste 200 öğrenci olduğundan, \(j\). dersin ortalama öğretim etkinliği \(\frac{\sum_{i=1}^{4} e_{ij} x_{ij}}{200}\) olur. Bunun hedef değeri 6'dır:</p>
\[\frac{\sum_{i=1}^{4} e_{ij} x_{ij}}{200} = 6 \iff \sum_{i=1}^{4} e_{ij} x_{ij} = 1200\]
<p>Tüm derslerin öğrenci sayısı aynı (200) ve sapmalar eşit önemli olduğundan, hedef kısıtlarını 200 ile çarparak yazmak optimal çözümü değiştirmez ve kesirleri ortadan kaldırır. Her ders için \(+ s_j^- - s_j^+\) eklenir:</p>
\[\begin{aligned}
7x_{11} + 7x_{21} + 3x_{31} + 5x_{41} + s_1^- - s_1^+ &= 1200 \quad (\text{Marketing}) \\
5x_{12} + 8x_{22} + 5x_{32} + 5x_{42} + s_2^- - s_2^+ &= 1200 \quad (\text{Finance}) \\
8x_{13} + 9x_{23} + 7x_{33} + 6x_{43} + s_3^- - s_3^+ &= 1200 \quad (\text{OR}) \\
2x_{14} + 4x_{24} + 9x_{34} + 7x_{44} + s_4^- - s_4^+ &= 1200 \quad (\text{Statistics})
\end{aligned}\]

<h4>4. Amaç Fonksiyonu ve Tam GP Modeli</h4>
<p>Soru, her derste ortalama etkinliğin <b>"about 6"</b> (yaklaşık 6) olmasını ve hedeften <b>sapmaların</b> (deviations) her derste eşit önemli olduğunu belirtiyor. Çift yönlü hedef olduğundan hem \(s_j^-\) hem \(s_j^+\) eşit ağırlıkla (1) minimize edilir:</p>
<div class="box">
\[\begin{aligned}
\min z &= s_1^- + s_1^+ + s_2^- + s_2^+ + s_3^- + s_3^+ + s_4^- + s_4^+ \\
\text{s.t.}\quad & \sum_{j=1}^{4} x_{ij} = 200 \qquad (i = 1, 2, 3, 4) \\
& \sum_{i=1}^{4} x_{ij} = 200 \qquad (j = 1, 2, 3, 4) \\
& 7x_{11} + 7x_{21} + 3x_{31} + 5x_{41} + s_1^- - s_1^+ = 1200 \\
& 5x_{12} + 8x_{22} + 5x_{32} + 5x_{42} + s_2^- - s_2^+ = 1200 \\
& 8x_{13} + 9x_{23} + 7x_{33} + 6x_{43} + s_3^- - s_3^+ = 1200 \\
& 2x_{14} + 4x_{24} + 9x_{34} + 7x_{44} + s_4^- - s_4^+ = 1200 \\
& x_{ij} \ge 0,\quad s_j^-, s_j^+ \ge 0 \qquad (i, j = 1, 2, 3, 4)
\end{aligned}\]
</div>

<div class="warnbox"><b>Sınav tuzağı:</b> Ortalama etkinlik formülünü \(\sum_{i=1}^4 e_{ij} x_{ij} = 6\) diye yazmak çok yaygın bir hatadır; sol taraf öğrenci sayılarıyla çarpılmış <i>toplam</i> etkinlik olduğundan sağ taraf \(6 \times 200 = 1200\) olmalıdır. Ayrıca soruda "at least 6" değil "about 6" ve "deviations" dendiği için hem \(s_j^-\) hem \(s_j^+\) amaç fonksiyonuna girer. (Eğer dekan 6'nın üzerindeki etkinliği cezalandırmak istemiyorsa yalnızca \(\sum_{j=1}^{4} s_j^-\) yazılır; bu yorum farkını sınavda kısaca belirtmek faydalıdır.)</div>`,
  },

  {
    n: 23,
    topic: 'gp',
    ref: ['3.0'],
    title: 'Fenerium LCD TV & DVD Player – Preemptive GP Modeli',
    q: String.raw`<p>Fenerium must determine how many LCD TVs and DVD players should be stocked. It costs Fenerium $300 to purchase an LCD TV and $200 to purchase a DVD player. An LCD TV requires 3 units of storage space, and a DVD player requires 1 unit of storage space. The sale of an LCD TV earns Fenerium a profit of $150, and the sale of a DVD player earns Fenerium a profit of $100. Fenerium has set the following goals (listed in order of importance):</p>
<ul>
  <li>Goal 1: A maximum of $20,000 can be spent on purchasing LCD TVs and DVD players</li>
  <li>Goal 2: Fenerium should earn at least $11,000 in profits from the sale of LCD TVs and DVD players.</li>
  <li>Goal 3: LCD TVs and DVD players should use no more than 200 units of storage space.</li>
</ul>
<p>Please formulate (do not solve) a preemptive goal programming model that Fenerium could use to determine how many LCD TVs and DVD players to order.</p>`,
    ans: String.raw`\(\min z = P_1 s_1^+ + P_2 s_2^- + P_3 s_3^+\) (\(P_1 \gg P_2 \gg P_3\)); kısıtlar: bütçe \(= 20000\), kâr \(= 11000\), depolama \(= 200\).`,
    sol: String.raw`<h4>1. Karar ve Sapma Değişkenleri</h4>
<ul>
  <li>\(x_1\): sipariş edilecek (stoklanacak) LCD TV sayısı.</li>
  <li>\(x_2\): sipariş edilecek (stoklanacak) DVD player sayısı.</li>
  <li>\(s_i^-\): \(i\). hedef seviyesinin altında kalınan miktar (\(i = 1, 2, 3\)).</li>
  <li>\(s_i^+\): \(i\). hedef seviyesinin aşıldığı miktar (\(i = 1, 2, 3\)).</li>
</ul>

<h4>2. Hedeflerin Analizi ve İstenmeyen Sapmalar</h4>
<p>Hedefler önem sırasına göre \(P_1 \gg P_2 \gg P_3\) öncelikleriyle sıralanır:</p>
<table>
  <thead>
    <tr><th>Öncelik</th><th>Hedef</th><th>İfade ve Hedef Değer</th><th>İstenmeyen Sapma</th></tr>
  </thead>
  <tbody>
    <tr><td>\(P_1\)</td><td>Bütçe (en fazla $20,000)</td><td>\(300x_1 + 200x_2 \le 20000\)</td><td>\(s_1^+\) (bütçe aşımı)</td></tr>
    <tr><td>\(P_2\)</td><td>Kâr (en az $11,000)</td><td>\(150x_1 + 100x_2 \ge 11000\)</td><td>\(s_2^-\) (kâr eksiği)</td></tr>
    <tr><td>\(P_3\)</td><td>Depolama (en fazla 200 birim)</td><td>\(3x_1 + x_2 \le 200\)</td><td>\(s_3^+\) (depo aşımı)</td></tr>
  </tbody>
</table>
<p>Dikkat edilirse \(300x_1 + 200x_2 = 2(150x_1 + 100x_2)\) olduğundan, Goal 1 ($20,000 bütçe) sağlandığında elde edilebilecek en yüksek kâr $10,000'dır; yani Goal 1 ve Goal 2 aynı anda sağlanamaz. Bu nedenle modelin Preemptive GP olarak kurulması gerekir.</p>

<h4>3. Preemptive Goal Programming Modeli</h4>
<div class="box">
\[\begin{aligned}
\min z &= P_1 s_1^+ + P_2 s_2^- + P_3 s_3^+ \qquad (P_1 \gg P_2 \gg P_3) \\
\text{s.t.}\quad & 300x_1 + 200x_2 + s_1^- - s_1^+ = 20000 \qquad (\text{Goal 1: Budget}) \\
& 150x_1 + 100x_2 + s_2^- - s_2^+ = 11000 \qquad (\text{Goal 2: Profit}) \\
& 3x_1 + x_2 + s_3^- - s_3^+ = 200 \qquad\qquad (\text{Goal 3: Storage}) \\
& x_1, x_2, s_1^-, s_1^+, s_2^-, s_2^+, s_3^-, s_3^+ \ge 0
\end{aligned}\]
</div>

<div class="warnbox"><b>Sınav tuzağı:</b> "Maximum / no more than" (\(\le\)) tipindeki hedeflerde başarısızlık aşım olduğundan amaca \(s_i^+\), "at least" (\(\ge\)) tipindeki hedeflerde başarısızlık eksik kalma olduğundan \(s_i^-\) yazılır. Kısıt işaretleri ise <i>her zaman</i> \(+ s_i^- - s_i^+ = \text{hedef}\) biçimindedir. (Ürünler bölünemez kabul edilirse \(x_1, x_2 \in \mathbb{Z}_{\ge 0}\) eklenebilir; ancak standart GP formülasyonunda LP nonnegativity yeterlidir.)</div>`,
  },

  {
    n: 35,
    topic: 'gp',
    ref: ['3.0'],
    title: 'Işıl Electric – GP Yeniden Formülasyonu (Fazla Mesai & Kâr)',
    q: String.raw`<p><em>Background data from the Işıl Electric Problem (Q34):</em> The Işıl Electric Company produces two products: old-fashioned chandeliers and ceiling fans. Both products require wiring and assembly. It takes 2 hours to wire each chandelier and 3 hours to wire a ceiling fan. Final assembly requires 6 hours per chandelier and 5 hours per ceiling fan. Only 12 hours of wiring time and 30 hours of assembly time are available. Each chandelier yields a net profit of $7 and each ceiling fan yields $6.</p>
<p>Reformulate (do not solve) Işıl Electric Problem as a goal programming model with the following goals (in order of importance):</p>
<ul>
  <li>Goal 1: Produce <u>at least</u> 4 chandeliers and 3 ceiling fans.</li>
  <li>Goal 2: Limit <u>overtime</u> in the assembly department to 10 hrs. and in the wiring department to 6 hrs.</li>
  <li>Goal 3: Maximize profit</li>
</ul>`,
    ans: String.raw`\(\min z = P_1(s_1^- + s_2^-) + P_2(s_3^+ + s_4^+) + P_3 s_5^-\) (veya \(-P_3(7x_1+6x_2)\)); \(x_1 \approx 4\), \(x_2 \approx 3\), assembly \(\le 40\) saat, wiring \(\le 18\) saat.`,
    sol: String.raw`<h4>1. Karar ve Sapma Değişkenleri</h4>
<ul>
  <li>\(x_1\): üretilen avize (chandelier) sayısı.</li>
  <li>\(x_2\): üretilen tavan vantilatörü (ceiling fan) sayısı.</li>
  <li>\(s_i^-, s_i^+\): \(i\). hedef kısıtı için sırasıyla hedefin altında kalınan ve hedefi aşan sapma miktarları (\(i = 1, \dots, 5\)).</li>
</ul>

<h4>2. Hedeflerin Öncelik Sırasıyla Analizi (\(P_1 \gg P_2 \gg P_3\))</h4>
<ul>
  <li><b>Goal 1 (\(P_1\)) — En az 4 avize ve 3 vantilatör:</b> Aynı öncelik düzeyinde iki alt hedef vardır; ikisinde de "en az" (\(\ge\)) istendiğinden eksik kalma sapmaları \(s_1^-\) ve \(s_2^-\) cezalandırılır:
    \[x_1 + s_1^- - s_1^+ = 4, \qquad x_2 + s_2^- - s_2^+ = 3\]
  </li>
  <li><b>Goal 2 (\(P_2\)) — Fazla mesaiyi (overtime) assembly'de 10 saat, wiring'de 6 saatle sınırla:</b>
    Normal kapasiteler assembly için 30 saat, wiring için 12 saattir. Fazla mesaiyi sırasıyla 10 ve 6 saatle sınırlamak, toplam süreyi en fazla \(30 + 10 = 40\) saat (assembly) ve \(12 + 6 = 18\) saat (wiring) tutmak demektir:
    \[6x_1 + 5x_2 + s_3^- - s_3^+ = 40 \quad (\text{Assembly: } 30 + 10)\]
    \[2x_1 + 3x_2 + s_4^- - s_4^+ = 18 \quad (\text{Wiring: } 12 + 6)\]
    Bu sınırların aşılması istenmediğinden \(s_3^+\) ve \(s_4^+\) cezalandırılır.
    <br><small><i>Not:</i> Aynı hedef, önce normal kapasite kısıtı (\(6x_1 + 5x_2 + s_a^- - s_a^+ = 30\)) yazıp ardından fazla mesai olan \(s_a^+\) için ikinci bir hedef kısıtı (\(s_a^+ + s_3^- - s_3^+ = 10\)) ekleyerek de yazılabilir; matematiksel olarak yukarıdaki tek satırlık biçimle birebir eşdeğerdir.</small>
  </li>
  <li><b>Goal 3 (\(P_3\)) — Kârı maksimize et:</b> Soruda sayısal bir kâr hedefi verilmemiştir. İki eşdeğer yazım kullanılır:
    <ol>
      <li><b>Büyük hedef \(M\) yöntemi (standart GP biçimi):</b> Ulaşılamayacak kadar büyük bir \(M\) kâr hedefi seçilir (\(7x_1 + 6x_2 + s_5^- - s_5^+ = M\)). \(s_5^+ = 0\) olacağından \(s_5^- = M - (7x_1 + 6x_2)\)'yi minimize etmek, \(7x_1 + 6x_2\)'yi maksimize etmekle tamamen aynıdır.</li>
      <li><b>Doğrudan amaçta yazım:</b> Minimizasyon amacına \(-P_3(7x_1 + 6x_2)\) terimi eklenir.</li>
    </ol>
  </li>
</ul>

<h4>3. Tam Preemptive GP Modeli</h4>
<div class="box">
\[\begin{aligned}
\min z &= P_1(s_1^- + s_2^-) + P_2(s_3^+ + s_4^+) + P_3 s_5^- \qquad (P_1 \gg P_2 \gg P_3) \\
\text{s.t.}\quad & x_1 + s_1^- - s_1^+ = 4 \qquad\qquad\quad (\text{Goal 1a: Chandeliers}) \\
& x_2 + s_2^- - s_2^+ = 3 \qquad\qquad\quad (\text{Goal 1b: Ceiling fans}) \\
& 6x_1 + 5x_2 + s_3^- - s_3^+ = 40 \qquad (\text{Goal 2a: Assembly } \le 30 + 10\text{ h}) \\
& 2x_1 + 3x_2 + s_4^- - s_4^+ = 18 \qquad (\text{Goal 2b: Wiring } \le 12 + 6\text{ h}) \\
& 7x_1 + 6x_2 + s_5^- - s_5^+ = M \qquad (\text{Goal 3: Profit, } M \text{ çok büyük}) \\
& x_1, x_2 \ge 0,\quad s_i^-, s_i^+ \ge 0 \quad (i = 1, \dots, 5)
\end{aligned}\]
</div>
<p><small>(Eşdeğer olarak 5. kısıt kaldırılıp amaç fonksiyonunda \(+P_3 s_5^-\) yerine \(-P_3(7x_1 + 6x_2)\) yazılabilir. Ürünler tamsayı isteniyorsa \(x_1, x_2 \in \mathbb{Z}_{\ge 0}\) eklenir.)</small></p>

<div class="warnbox"><b>Sınav tuzağı:</b> Goal 2'de sağ tarafı 10 ve 6 yazmak en sık yapılan hatadır! 10 ve 6 saat <i>fazla mesai</i> (overtime) sınırıdır; normal kapasitelerle (30 ve 12 saat) toplanarak toplam kapasite sınırı 40 ve 18 saat bulunmalıdır. (Kontrol: \(x_1 = 4, x_2 = 3\) noktasında assembly \(= 39 \le 40\), wiring \(= 17 \le 18\), yani Goal 1 ve Goal 2 birlikte sağlanabilmektedir.)</div>`,
  },

  {
    n: 48,
    topic: 'gp',
    ref: ['3.2.2'],
    title: 'Dorian GP Simplex – Final Tableau ve A..I Koşulları',
    q: String.raw`<p>Dorian makes luxury cars and jeeps for high-income men and women. It wishes to advertise with 1 minute spots in comedy shows and football games. Each comedy spot costs $50K and is seen by 7M high-income women and 2M high-income men. Each football spot costs $100K and is seen by 2M high-income women and 12M high-income men.</p>
<p>Dorian has three goals (in order of importance):</p>
<ul>
  <li>Its ads should be seen by at least 24M high-income men (HIM)</li>
  <li>Its ads should be seen by at least 28M high-income women (HIW)</li>
  <li>At most $250K can be spent on ads (Budget)</li>
</ul>
<p>When the problem is solved using goal programming simplex, we come up with the following unique optimal table (\(x_1\): the number of comedy spots, \(x_2\): the number of football spots):</p>
<table>
  <thead>
    <tr><th></th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1^+\)</th><th>\(s_2^+\)</th><th>\(s_3^+\)</th><th>\(s_1^-\)</th><th>\(s_2^-\)</th><th>\(s_3^-\)</th><th>RHS</th></tr>
  </thead>
  <tbody>
    <tr><th>Row 0 (HIM)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_1\)</td><td>0</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (HIW)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_2\)</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (Budget)</th><td><b>A</b></td><td><b>B</b></td><td><b>C</b></td><td><b>D</b></td><td><b>E</b></td><td><b>F</b></td><td><b>G</b></td><td><b>H</b></td><td><b>I</b></td></tr>
    <tr><th>HIM</th><td>1</td><td>0</td><td>-0.15</td><td>0.025</td><td>0</td><td>0.15</td><td>-0.025</td><td>0</td><td>3.6</td></tr>
    <tr><th>HIW</th><td>0</td><td>0</td><td>-5</td><td>-7.5</td><td>1</td><td>5</td><td>7.5</td><td>-1</td><td>70</td></tr>
    <tr><th>Budget</th><td>0</td><td>1</td><td>0.025</td><td>-0.088</td><td>0</td><td>-0.025</td><td>0.0875</td><td>0</td><td>1.4</td></tr>
  </tbody>
</table>
<ol type="a">
  <li>HIM goal is met &nbsp; (TRUE / FALSE)</li>
  <li>HIW goal is met &nbsp; (TRUE / FALSE)</li>
  <li>Budget goal is met &nbsp; (TRUE / FALSE)</li>
  <li>State conditions (either exact value or range) on \(A, B, C, D, E, F, G, H\), and \(I\).</li>
</ol>`,
    ans: String.raw`(a) TRUE, (b) TRUE, (c) FALSE; (d) \(A = B = E = 0\); \(C, D, H < 0\); \(F, G \in \mathbb{R}\); \(I = 70P_3 > 0\) (tablodan tam değerler: \(C = -5P_3, D = -7.5P_3, F = 5P_3, G = 7.5P_3, H = -P_3\)).`,
    sol: String.raw`<h4>1. Modelin ve Tablodaki Basic Değişkenlerin Okunması</h4>
<p>Dorian'ın Preemptive GP modeli (\(P_1 \gg P_2 \gg P_3\)):</p>
\[\begin{aligned}
\min z &= P_1 s_1^- + P_2 s_2^- + P_3 s_3^+ \\
\text{s.t.}\quad & 2x_1 + 12x_2 + s_1^- - s_1^+ = 24 \quad (\text{HIM}) \\
& 7x_1 + 2x_2 + s_2^- - s_2^+ = 28 \quad (\text{HIW}) \\
& 50x_1 + 100x_2 + s_3^- - s_3^+ = 250 \quad (\text{Budget})
\end{aligned}\]
<p>Verilen final tableau'da birim sütunlar (basic variables, BV) şunlardır:</p>
<ul>
  <li>1. kısıt satırı: \(x_1 = 3.6\)</li>
  <li>2. kısıt satırı: \(s_3^+ = 70\)</li>
  <li>3. kısıt satırı: \(x_2 = 1.4\)</li>
</ul>
<p>Diğer tüm değişkenler nonbasic olduğu için sıfırdır: \(s_1^- = s_1^+ = s_2^- = s_2^+ = s_3^- = 0\).</p>

<h4>2. Şıkların Cevaplanması: (a), (b), (c)</h4>
<ul>
  <li><b>a) HIM goal is met → TRUE.</b> Row 0 (HIM) satırında \(\text{RHS} = z_1 = 0\) (ve \(s_1^- = 0\) nonbasic). Gerçekten \(2(3.6) + 12(1.4) = 7.2 + 16.8 = 24\text{M} \ge 24\text{M}\).</li>
  <li><b>b) HIW goal is met → TRUE.</b> Row 0 (HIW) satırında \(\text{RHS} = z_2 = 0\) (ve \(s_2^- = 0\) nonbasic). Gerçekten \(7(3.6) + 2(1.4) = 25.2 + 2.8 = 28\text{M} \ge 28\text{M}\).</li>
  <li><b>c) Budget goal is met → FALSE.</b> Bütçe hedefinde istenmeyen sapma \(s_3^+\)'tır ve tabloda \(s_3^+ = 70 > 0\) basic değişken olarak çıkmaktadır. Yani bütçe $70K aşılmıştır (\(50(3.6) + 100(1.4) = 320\text{K} > 250\text{K}\)).</li>
</ul>

<h4>3. (d) \(A, B, C, D, E, F, G, H, I\) Üzerindeki Koşullar</h4>
<p>Tablonun <b>unique optimal</b> (tekil optimal) bir GP simplex tablosu olması iki yoldan incelenir: (i) optimallik ve tekillik kuralları (değer veya aralık koşulları) ve (ii) tablodaki \(s_3^+\) satırından tam cebirsel hesaplama.</p>
<p><b>(i) GP Simplex Optimallik ve Tekillik Koşulları (exact value / range):</b></p>
<ul>
  <li><b>Basic değişkenler (\(x_1, x_2, s_3^+\)):</b> Her Row 0'da basic değişkenlerin katsayısı mutlaka 0 olmalıdır:
    \[A = 0, \qquad B = 0, \qquad E = 0\]
  </li>
  <li><b>Engellenmeyen nonbasic değişkenler (\(s_1^+, s_2^+, s_3^-\)):</b> Bu üç değişkenin hem Row 0 (HIM) hem Row 0 (HIW) katsayısı 0'dır; yani baza girmeleri yüksek öncelikli hedefleri bozmaz. Minimizasyon probleminde optimallik için katsayılar \(\le 0\) olmalı; çözümün <b>unique</b> (tekil) olması için de alternatif optimuma izin vermemek üzere kesin negatif olmalıdır:
    \[C < 0, \qquad D < 0, \qquad H < 0\]
    <small>(Sadece optimallik istenseydi \(C, D, H \le 0\) yeterli olurdu.)</small>
  </li>
  <li><b>Üst öncelik tarafından engellenen nonbasic değişkenler (\(s_1^-, s_2^-\)):</b>
    \(s_1^-\) sütununda Row 0 (HIM) katsayısı \(-P_1 < 0\); \(s_2^-\) sütununda Row 0 (HIW) katsayısı \(-P_2 < 0\)'dır. Bu değişkenler Row 0 (Budget) satırında pozitif katsayıya sahip olsalar bile baza <b>giremezler</b> (girerlerse daha yüksek öncelikli hedef bozulur). Dolayısıyla optimallik açısından hiçbir işaret kısıtı yoktur:
    \[F \in \mathbb{R} \text{ (serbest / herhangi bir değer)}, \qquad G \in \mathbb{R} \text{ (serbest / herhangi bir değer)}\]
  </li>
  <li><b>Sağ taraf (\(I\)):</b> Budget hedefi \(z_3 = P_3 s_3^+\) olup \(s_3^+ = 70\) olduğundan hedef karşılanmamıştır ve tam değeri:
    \[I = 70P_3 \quad (I > 0)\]
  </li>
</ul>

<p><b>(ii) Tablodan Tam Değerlerin Hesaplanması (Doğrulama):</b></p>
<p>Başlangıç bütçe satırı \(z_3 - P_3 s_3^+ = 0\) şeklindedir. Basic olan \(s_3^+\) değişkenini yok etmek için tablodaki \(s_3^+\) satırının (2. kısıt satırı: \(-5s_1^+ - 7.5s_2^+ + s_3^+ + 5s_1^- + 7.5s_2^- - s_3^- = 70\)) \(P_3\) katını ekleriz:</p>
<div class="box">
\[A = 0,\quad B = 0,\quad C = -5P_3,\quad D = -7.5P_3,\quad E = 0,\quad F = 5P_3,\quad G = 7.5P_3,\quad H = -P_3,\quad I = 70P_3\]
</div>
<p>Görüldüğü gibi \(C, D, H < 0\) (tekil optimal), \(F = 5P_3 > 0\) ve \(G = 7.5P_3 > 0\) (pozitif olmalarına rağmen \(-P_1\) ve \(-P_2\) tarafından engelleniyorlar) ve \(I = 70P_3 > 0\); tüm optimallik koşulları birebir doğrulanır.</p>

<div class="warnbox"><b>Sınav notu (tablodaki baskı detayı):</b> Sınav tablosu basılırken \(s_1^\pm\) ve \(s_2^\pm\) sütunları klasik Dorian sırasında (önce HIW, sonra HIM; bkz. Q51) bırakılmış ve \(-0.0875\) değeri \(-0.088\) olarak yuvarlanmıştır. HIM=1, HIW=2 sırasıyla sıfırdan hesaplandığında \(C = -7.5P_3, D = -5P_3, F = 7.5P_3, G = 5P_3\) çıkar; ancak bu sütun yer değişimi \(x_1 = 3.6, x_2 = 1.4, s_3^+ = 70\) çözümünü, (a)–(c) cevaplarını ve (d)'deki hiçbir koşulu değiştirmez.</div>`,
  },

  {
    n: 49,
    topic: 'gp',
    ref: ['3.2.2'],
    title: 'Dorian GP Simplex – HIM ve HIW İzleyici Sayıları',
    q: String.raw`<p><em>Shared Dorian problem (from Q48):</em> Each comedy spot (\(x_1\)) costs $50K and is seen by 7M HIW and 2M HIM. Each football spot (\(x_2\)) costs $100K and is seen by 2M HIW and 12M HIM. Goals (in order of importance): (1) at least 24M HIM, (2) at least 28M HIW, (3) at most $250K budget. Unique optimal GP simplex tableau:</p>
<table>
  <thead>
    <tr><th></th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1^+\)</th><th>\(s_2^+\)</th><th>\(s_3^+\)</th><th>\(s_1^-\)</th><th>\(s_2^-\)</th><th>\(s_3^-\)</th><th>RHS</th></tr>
  </thead>
  <tbody>
    <tr><th>Row 0 (HIM)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_1\)</td><td>0</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (HIW)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_2\)</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (Budget)</th><td>A</td><td>B</td><td>C</td><td>D</td><td>E</td><td>F</td><td>G</td><td>H</td><td>I</td></tr>
    <tr><th>HIM</th><td>1</td><td>0</td><td>-0.15</td><td>0.025</td><td>0</td><td>0.15</td><td>-0.025</td><td>0</td><td>3.6</td></tr>
    <tr><th>HIW</th><td>0</td><td>0</td><td>-5</td><td>-7.5</td><td>1</td><td>5</td><td>7.5</td><td>-1</td><td>70</td></tr>
    <tr><th>Budget</th><td>0</td><td>1</td><td>0.025</td><td>-0.088</td><td>0</td><td>-0.025</td><td>0.0875</td><td>0</td><td>1.4</td></tr>
  </tbody>
</table>
<p>.................. million HIM and .................. million HIW see Dorian's ads. Why?</p>`,
    ans: String.raw`<b>24</b> million HIM and <b>28</b> million HIW see Dorian's ads (\(x_1 = 3.6, x_2 = 1.4\) ve \(s_1^- = s_1^+ = s_2^- = s_2^+ = 0\)).`,
    sol: String.raw`<h4>1. Tablodan Optimal Çözümün Okunması</h4>
<p>Final tableau'nun basic değişkenleri (birim sütunlar) \(x_1 = 3.6\), \(s_3^+ = 70\) ve \(x_2 = 1.4\)'tür. Tüm diğer sapma değişkenleri nonbasic olduğu için sıfırdır:</p>
\[s_1^- = 0,\quad s_1^+ = 0,\quad s_2^- = 0,\quad s_2^+ = 0\]

<h4>2. İzleyici Sayılarının İki Yoldan Doğrulanması</h4>
<p><b>Yol 1 (Sapma değişkenlerinden doğrudan okuma):</b></p>
<ul>
  <li>HIM hedef kısıtı: \(2x_1 + 12x_2 + s_1^- - s_1^+ = 24\). Hem \(s_1^- = 0\) (eksik yok) hem \(s_1^+ = 0\) (aşım yok) olduğundan HIM izleyici sayısı tam <b>24 milyon</b>dur.</li>
  <li>HIW hedef kısıtı: \(7x_1 + 2x_2 + s_2^- - s_2^+ = 28\). Hem \(s_2^- = 0\) hem \(s_2^+ = 0\) olduğundan HIW izleyici sayısı tam <b>28 milyon</b>dur.</li>
</ul>
<p><b>Yol 2 (\(x_1 = 3.6, x_2 = 1.4\) yerine koyarak):</b></p>
<div class="box">
\[\text{HIM} = 2(3.6) + 12(1.4) = 7.2 + 16.8 = 24\text{ milyon}\]
\[\text{HIW} = 7(3.6) + 2(1.4) = 25.2 + 2.8 = 28\text{ milyon}\]
</div>
<p><b>Neden (Why)?</b> Çünkü tabloda \(s_1^- = s_1^+ = 0\) ve \(s_2^- = s_2^+ = 0\) nonbasic (sıfır) değişkenlerdir; yani 3.6 komedi ve 1.4 futbol reklamı ile her iki izleyici hedefi de ne eksik ne fazla, <b>tam olarak</b> hedef değerlerinde karşılanmıştır.</p>`,
  },

  {
    n: 50,
    topic: 'gp',
    ref: ['3.2.2'],
    title: 'Dorian GP Simplex – Toplam Reklam Harcaması',
    q: String.raw`<p><em>Shared Dorian problem (from Q48):</em> Each comedy spot (\(x_1\)) costs $50K and is seen by 7M HIW and 2M HIM. Each football spot (\(x_2\)) costs $100K and is seen by 2M HIW and 12M HIM. Goals (in order of importance): (1) at least 24M HIM, (2) at least 28M HIW, (3) at most $250K budget. Unique optimal GP simplex tableau:</p>
<table>
  <thead>
    <tr><th></th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1^+\)</th><th>\(s_2^+\)</th><th>\(s_3^+\)</th><th>\(s_1^-\)</th><th>\(s_2^-\)</th><th>\(s_3^-\)</th><th>RHS</th></tr>
  </thead>
  <tbody>
    <tr><th>Row 0 (HIM)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_1\)</td><td>0</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (HIW)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>\(-P_2\)</td><td>0</td><td>0</td></tr>
    <tr><th>Row 0 (Budget)</th><td>A</td><td>B</td><td>C</td><td>D</td><td>E</td><td>F</td><td>G</td><td>H</td><td>I</td></tr>
    <tr><th>HIM</th><td>1</td><td>0</td><td>-0.15</td><td>0.025</td><td>0</td><td>0.15</td><td>-0.025</td><td>0</td><td>3.6</td></tr>
    <tr><th>HIW</th><td>0</td><td>0</td><td>-5</td><td>-7.5</td><td>1</td><td>5</td><td>7.5</td><td>-1</td><td>70</td></tr>
    <tr><th>Budget</th><td>0</td><td>1</td><td>0.025</td><td>-0.088</td><td>0</td><td>-0.025</td><td>0.0875</td><td>0</td><td>1.4</td></tr>
  </tbody>
</table>
<p>The money spent by Dorian would be .................. thousand dollars. Why?</p>`,
    ans: String.raw`<b>320</b> thousand dollars ($320K = $250K hedef + \(s_3^+ = 70\)K aşım).`,
    sol: String.raw`<h4>1. İki Yoldan Harcama Hesabı</h4>
<p><b>Yol 1 (Bütçe hedef kısıtı ve sapma değişkeninden):</b></p>
<p>Bütçe kısıtı \(50x_1 + 100x_2 + s_3^- - s_3^+ = 250\) şeklindedir. Final tableau'da \(s_3^+ = 70\) (basic, 2. kısıt satırı) ve \(s_3^- = 0\) (nonbasic) okunur. Dolayısıyla toplam harcama:</p>
\[\text{Harcama} = 250 + s_3^+ - s_3^- = 250 + 70 - 0 = 320\text{ bin dolar (\$320K)}\]

<p><b>Yol 2 (Karar değişkenlerinden doğrudan hesaplama):</b></p>
<p>Tablodan \(x_1 = 3.6\) (komedi reklamı, birim maliyet $50K) ve \(x_2 = 1.4\) (futbol reklamı, birim maliyet $100K) okunur:</p>
<div class="box">
\[\text{Harcama} = 50(3.6) + 100(1.4) = 180 + 140 = 320\text{ bin dolar (\$320K)}\]
</div>

<h4>2. Neden (Why)?</h4>
<p>HIM (\(P_1\)) ve HIW (\(P_2\)) hedefleri bütçeden (\(P_3\)) daha yüksek önceliğe sahiptir. İlk iki hedefi tam olarak karşılayabilmek için en az $320K harcanması gerekir; bu nedenle $250K bütçe hedefi \(s_3^+ = 70\) bin dolar aşılmaktadır. Harcamayı düşürmenin tek yolu HIM veya HIW izleyici hedefinden taviz vermek olduğundan (Row 0'da \(s_1^-\) ve \(s_2^-\) engellidir), GP simplex 320 bin dolarda durur.</p>`,
  },

  {
    n: 69,
    topic: 'gp',
    ref: ['3.0'],
    title: 'City Parks Department – Ağırlıklı & Öncelikli GP Modeli',
    q: String.raw`<p>A city parks department has been given a grant of €600million to expand its public recreational facilities. Four different types of facilities have been requested by the city council members: gymnasiums, athletic fields, tennis courts, and swimming pools. The total demand by various neighborhoods has been estimated to be 7 gyms, 10 athletic fields, 8 tennis courts and 12 swimming pools. Each facility costs a certain amount, requires a certain number of hectares and has an expected usage as shown in the following table:</p>
<table>
  <thead>
    <tr><th>Facility</th><th>Cost (€million)</th><th>Required hectares</th><th>Expected usage (people/week)</th></tr>
  </thead>
  <tbody>
    <tr><td>Gymnasium</td><td>80</td><td>4</td><td>1500</td></tr>
    <tr><td>Athletic field</td><td>24</td><td>8</td><td>3000</td></tr>
    <tr><td>Tennis court</td><td>15</td><td>3</td><td>500</td></tr>
    <tr><td>Swimming pool</td><td>40</td><td>5</td><td>1000</td></tr>
  </tbody>
</table>
<p>The parks department has located a total of 50 hectares of land for construction (although more land could be located if necessary).</p>
<p>The council has established the following list of prioritised goals:</p>
<ol>
  <li>The parks department must spend at least the total grant (otherwise the amount not spent will be returned to the government).</li>
  <li>The facilities should be used by 20,000 or more people weekly.</li>
  <li>If more land is required, the additional amount should be limited to ten hectares.</li>
  <li>The parks department would like to meet the demands of the members of the city council. However, this priority should be weighted according to the number of people expected to use each facility.</li>
</ol>
<p>Formulate (do not solve) this Goal Programming problem.</p>`,
    ans: String.raw`\(\min z = P_1 s_1^- + P_2 s_2^- + P_3 s_3^+ + P_4(1500 s_4^- + 3000 s_5^- + 500 s_6^- + 1000 s_7^-)\) (veya \(P_4(3 s_4^- + 6 s_5^- + s_6^- + 2 s_7^-)\)); 7 goal constraint.`,
    sol: String.raw`<h4>1. Karar ve Sapma Değişkenleri</h4>
<ul>
  <li>\(x_1\): inşa edilecek spor salonu (gymnasium) sayısı.</li>
  <li>\(x_2\): inşa edilecek atletizm sahası (athletic field) sayısı.</li>
  <li>\(x_3\): inşa edilecek tenis kortu (tennis court) sayısı.</li>
  <li>\(x_4\): inşa edilecek yüzme havuzu (swimming pool) sayısı.</li>
  <li>\(s_i^-, s_i^+\): \(i\). hedef kısıtı için sırasıyla eksik kalma ve aşma sapmaları (\(i = 1, \dots, 7\)).</li>
</ul>

<h4>2. Öncelikli Hedeflerin İncelenmesi (\(P_1 \gg P_2 \gg P_3 \gg P_4\))</h4>
<ol>
  <li><b>Öncelik 1 (\(P_1\)) — Hibenin en az tamamını harcamak (\(\ge 600\) milyon €):</b>
    \[80x_1 + 24x_2 + 15x_3 + 40x_4 + s_1^- - s_1^+ = 600\]
    Harcanmayan tutar geri gideceğinden hedefin altında kalma sapması \(s_1^-\) minimize edilir: \(P_1 s_1^-\).
  </li>
  <li><b>Öncelik 2 (\(P_2\)) — Haftalık kullanım en az 20,000 kişi (\(\ge 20000\)):</b>
    \[1500x_1 + 3000x_2 + 500x_3 + 1000x_4 + s_2^- - s_2^+ = 20000\]
    Eksik kullanım sapması \(s_2^-\) minimize edilir: \(P_2 s_2^-\).
  </li>
  <li><b>Öncelik 3 (\(P_3\)) — Ek arazi en fazla 10 hektar:</b>
    Mevcut arazi 50 hektardır. Ek arazinin 10 hektarla sınırlanması, toplam arazi kullanımının en fazla \(50 + 10 = 60\) hektar olması demektir:
    \[4x_1 + 8x_2 + 3x_3 + 5x_4 + s_3^- - s_3^+ = 60\]
    60 hektarın aşılması istenmediğinden \(s_3^+\) minimize edilir: \(P_3 s_3^+\).
    <br><small><i>Eşdeğer yazım:</i> Önce \(4x_1 + 8x_2 + 3x_3 + 5x_4 + s_a^- - s_a^+ = 50\) yazıp ek arazi \(s_a^+\) için \(s_a^+ + s_3^- - s_3^+ = 10\) eklemek aynı sonucu verir.</small>
  </li>
  <li><b>Öncelik 4 (\(P_4\)) — Mahalle taleplerini beklenen kullanıma göre ağırlıklandırarak karşılamak:</b>
    Dört tesis türü için talep hedefleri:
    \[x_1 + s_4^- - s_4^+ = 7,\quad x_2 + s_5^- - s_5^+ = 10,\quad x_3 + s_6^- - s_6^+ = 8,\quad x_4 + s_7^- - s_7^+ = 12\]
    Karşılanmayan talep (\(s_4^-, s_5^-, s_6^-, s_7^-\)) haftalık beklenen kullanıcı sayıları (1500, 3000, 500, 1000) ile ağırlıklandırılır. (Oransal olarak 500'e bölünerek \(3, 6, 1, 2\) şeklinde sadeleştirilebilir; aynı \(P_4\) önceliği içindeki ağırlık oranları değişmediği için optimal çözüm birebir aynıdır.)
  </li>
</ol>

<h4>3. Tam Preemptive GP Modeli</h4>
<div class="box">
\[\begin{aligned}
\min z &= P_1 s_1^- + P_2 s_2^- + P_3 s_3^+ + P_4(1500 s_4^- + 3000 s_5^- + 500 s_6^- + 1000 s_7^-) \\
\text{s.t.}\quad & 80x_1 + 24x_2 + 15x_3 + 40x_4 + s_1^- - s_1^+ = 600 \qquad\qquad\quad (\text{Grant}) \\
& 1500x_1 + 3000x_2 + 500x_3 + 1000x_4 + s_2^- - s_2^+ = 20000 \quad (\text{Usage}) \\
& 4x_1 + 8x_2 + 3x_3 + 5x_4 + s_3^- - s_3^+ = 60 \qquad\qquad\qquad\quad (\text{Land: } 50 + 10) \\
& x_1 + s_4^- - s_4^+ = 7 \qquad\qquad\qquad\qquad\qquad\qquad\qquad\quad (\text{Gym demand}) \\
& x_2 + s_5^- - s_5^+ = 10 \qquad\qquad\qquad\qquad\qquad\qquad\qquad\ \ (\text{Field demand}) \\
& x_3 + s_6^- - s_6^+ = 8 \qquad\qquad\qquad\qquad\qquad\qquad\qquad\quad (\text{Tennis demand}) \\
& x_4 + s_7^- - s_7^+ = 12 \qquad\qquad\qquad\qquad\qquad\qquad\qquad\ \ (\text{Pool demand}) \\
& x_1, x_2, x_3, x_4 \ge 0,\quad s_i^-, s_i^+ \ge 0 \quad (i = 1, \dots, 7)
\end{aligned}\]
</div>
<p><small>Öncelik sıralaması: \(P_1 \gg P_2 \gg P_3 \gg P_4\). Tesis sayıları bölünemez olduğundan tamsayı koşulu (\(x_j \in \mathbb{Z}_{\ge 0}\)) istenirse modele eklenebilir.</small></p>

<div class="warnbox"><b>Sınav tuzağı:</b> 1. hedefte bütçe genellikle "\(\le\)" olarak düşünülür, ancak burada <i>"must spend at least the total grant"</i> dendiği için amaçta \(s_1^+\) değil \(s_1^-\) yer alır! 3. hedefte de sağ taraf 10 değil, mevcut 50 + ek 10 = 60 hektardır.</div>`,
  },

  {
    n: 78,
    topic: 'gp',
    ref: ['3.2.1'],
    title: 'Çok Amaçlı LP – Preemptive GP Grafik Çözümü',
    q: String.raw`<p>Consider the multiobjective LP given below</p>
\[\begin{aligned}
\max\ & 6x_1 + 4x_2 \\
\max\ & x_2 \\
\text{s.t.}\quad & 3x_1 + 2x_2 \le 12 \\
& x_1 + 2x_2 \le 10 \\
& x_1, x_2 \ge 0
\end{aligned}\]
<p>with the targets of minimum 20 for the first objective and 4 for the second objective. It is given that satisfying the first objective is more important than satisfying the second objective. Solve the problem using the graphical method.</p>`,
    ans: String.raw`Her iki hedef de tam karşılanır (\(s_1^- = s_2^- = 0\)); sonsuz alternatif optimal çözüm vardır: köşeleri \((0, 5)\), \((1, 4.5)\), \((1.33, 4)\) ve \((0.67, 4)\) olan dörtgenin tüm noktaları optimaldir.`,
    sol: String.raw`<h4>1. Preemptive GP Formülasyonu</h4>
<p>İki adet hard constraint (\(3x_1 + 2x_2 \le 12\) ve \(x_1 + 2x_2 \le 10\)) ve öncelik sıralı iki hedef (\(P_1 \gg P_2\)) vardır:</p>
\[\begin{aligned}
\min z &= P_1 s_1^- + P_2 s_2^- \qquad (P_1 \gg P_2) \\
\text{s.t.}\quad & 3x_1 + 2x_2 \le 12 \qquad\qquad\qquad (\text{Hard constraint 1}) \\
& x_1 + 2x_2 \le 10 \qquad\qquad\qquad (\text{Hard constraint 2}) \\
& 6x_1 + 4x_2 + s_1^- - s_1^+ = 20 \qquad (\text{Goal 1: } \ge 20) \\
& x_2 + s_2^- - s_2^+ = 4 \qquad\qquad\quad (\text{Goal 2: } \ge 4) \\
& x_1, x_2, s_1^-, s_1^+, s_2^-, s_2^+ \ge 0
\end{aligned}\]
<p>Goal 1 sadeleştirilirse \(6x_1 + 4x_2 = 20 \iff 3x_1 + 2x_2 = 10\) doğrusudur; yani 1. hard constraint (\(3x_1 + 2x_2 \le 12\)) ile <b>paraleldir</b>.</p>

<h4>2. Adım Adım Grafik Çözüm</h4>
<table>
  <thead>
    <tr><th>Adım</th><th>Koşul / İşlem</th><th>Elde Edilen Bölge ve Köşeleri</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><b>Başlangıç (\(R_0\))</b></td>
      <td>Hard constraints: \(3x_1 + 2x_2 \le 12\), \(x_1 + 2x_2 \le 10\), \(x_1, x_2 \ge 0\)</td>
      <td>Dörtgen: \((0, 0),\ (4, 0),\ (1, 4.5),\ (0, 5)\).<br><small>(Kesişim: \(3x_1 + 2x_2 = 12\) ve \(x_1 + 2x_2 = 10 \Rightarrow 2x_1 = 2 \Rightarrow x_1 = 1,\ x_2 = 4.5\).)</small></td>
    </tr>
    <tr>
      <td><b>Öncelik 1 (\(P_1\))</b><br>\(\min s_1^-\)</td>
      <td>\(6x_1 + 4x_2 \ge 20\) (doğrunun orijine karşı tarafı). Doğru eksenleri \((3.33, 0)\) ve \((0, 5)\)'te keser. \(R_0\) ile kesişimi boştan farklıdır.</td>
      <td>\(R_1\) bölgesi (\(s_1^- = 0\)): köşeleri \((3.33, 0),\ (4, 0),\ (1, 4.5),\ (0, 5)\) olan dar şerit.</td>
    </tr>
    <tr>
      <td><b>Öncelik 2 (\(P_2\))</b><br>\(\min s_2^-\)</td>
      <td>\(x_2 \ge 4\) (yatay \(x_2 = 4\) doğrusunun üstü). \(x_2 = 4\) doğrusu:<br>• \(3x_1 + 2(4) = 10 \Rightarrow x_1 = 0.67\)<br>• \(3x_1 + 2(4) = 12 \Rightarrow x_1 = 1.33\)</td>
      <td>\(R_2\) optimal bölgesi (\(s_1^- = 0,\ s_2^- = 0\)): köşeleri <b>\((0, 5),\ (1, 4.5),\ (1.33, 4),\ (0.67, 4)\)</b> olan dörtgen.</td>
    </tr>
  </tbody>
</table>

<h4>3. Grafik Çizimi</h4>
<svg viewBox="0 0 340 265" style="max-width:360px;width:100%;height:auto;display:block;margin:8px auto;" role="img" aria-label="Q78 Preemptive GP graphical solution">
  <line x1="45" y1="235" x2="310" y2="235" stroke="currentColor" stroke-width="1.3"/>
  <line x1="45" y1="235" x2="45" y2="18" stroke="currentColor" stroke-width="1.3"/>
  <text x="313" y="239" fill="currentColor" font-size="11">x₁</text>
  <text x="40" y="13" fill="currentColor" font-size="11">x₂</text>
  <!-- R0 hard feasible region -->
  <polygon points="45,235 269,235 101,82 45,65" fill="currentColor" fill-opacity="0.06"/>
  <!-- R1 (Hard + Goal 1) -->
  <polygon points="231.7,235 269,235 101,82 45,65" fill="#2563eb" fill-opacity="0.14"/>
  <!-- R2 optimal region (Hard + Goal 1 + Goal 2) -->
  <polygon points="45,65 101,82 119.7,99 82.3,99" fill="#16a34a" fill-opacity="0.45" stroke="#16a34a" stroke-width="1.8"/>
  <!-- Lines -->
  <line x1="45" y1="31" x2="269" y2="235" stroke="currentColor" stroke-width="1.4"/>
  <line x1="45" y1="65" x2="297" y2="141.5" stroke="currentColor" stroke-width="1.4"/>
  <line x1="45" y1="65" x2="231.7" y2="235" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="5,3"/>
  <line x1="45" y1="99" x2="305" y2="99" stroke="#d97706" stroke-width="1.5" stroke-dasharray="5,3"/>
  <!-- Optimal vertices -->
  <circle cx="45" cy="65" r="3" fill="#16a34a"/>
  <circle cx="101" cy="82" r="3" fill="#16a34a"/>
  <circle cx="119.7" cy="99" r="3" fill="#16a34a"/>
  <circle cx="82.3" cy="99" r="3" fill="#16a34a"/>
  <!-- Axis ticks -->
  <text x="42" y="248" fill="currentColor" font-size="10" text-anchor="middle">0</text>
  <text x="232" y="248" fill="#2563eb" font-size="10" text-anchor="middle">3.33</text>
  <text x="269" y="248" fill="currentColor" font-size="10" text-anchor="middle">4</text>
  <text x="38" y="34" fill="currentColor" font-size="10" text-anchor="end">6</text>
  <text x="38" y="68" fill="currentColor" font-size="10" text-anchor="end">5</text>
  <text x="38" y="102" fill="#d97706" font-size="10" text-anchor="end">4</text>
  <!-- Labels -->
  <text x="195" y="148" fill="currentColor" font-size="10">3x₁+2x₂=12</text>
  <text x="210" y="112" fill="currentColor" font-size="10">x₁+2x₂=10</text>
  <text x="132" y="198" fill="#2563eb" font-size="10">6x₁+4x₂=20 (P₁)</text>
  <text x="255" y="94" fill="#d97706" font-size="10">x₂=4 (P₂)</text>
  <text x="106" y="77" fill="#16a34a" font-size="10" font-weight="bold">(1, 4.5)</text>
  <text x="51" y="59" fill="#16a34a" font-size="10" font-weight="bold">(0, 5)</text>
  <text x="124" y="112" fill="#16a34a" font-size="10" font-weight="bold">(1.33, 4)</text>
  <text x="48" y="112" fill="#16a34a" font-size="10" font-weight="bold">(0.67, 4)</text>
</svg>

<h4>4. Sonuç ve Yorum</h4>
<div class="box">
<p>Hem Goal 1 (\(s_1^- = 0\)) hem Goal 2 (\(s_2^- = 0\)) hard constraint'ler içinde <b>tam olarak karşılanır</b>. Tek bir optimal nokta yerine <b>sonsuz alternatif optimal çözüm</b> vardır: köşeleri \((0, 5)\), \((1, 4.5)\), \((1.33, 4)\) ve \((0.67, 4)\) olan yeşil dörtgenin (sınırlar dahil) herhangi bir noktası optimaldir.</p>
</div>
<p>Örneğin \((1, 4.5)\) noktasında 1. amaç \(6(1) + 4(4.5) = 24 \ge 20\) (\(s_1^+ = 4, s_1^- = 0\)) ve 2. amaç \(x_2 = 4.5 \ge 4\) (\(s_2^+ = 0.5, s_2^- = 0\)) değerlerini alır.</p>`,
  },

  {
    n: 96,
    topic: 'gp',
    ref: ['3.2.1'],
    title: 'Giapetto – GP Formülasyonu, Grafik Çözümü ve Yorum',
    q: String.raw`<p>Giapetto produces wooden soldiers and trains. Each soldier sells for $27, uses $10 of raw materials and takes $14 of labor &amp; overhead costs. Each train sells for $21, uses $9 of raw materials, and takes $10 of overhead costs. Each soldier needs 2 hours finishing and 1 hour carpentry; each train needs 1 hour finishing and 1 hour carpentry. Giapetto has the following goals in order of importance:</p>
<ul>
  <li>would like to achieve a satisfactory profit level of $210</li>
  <li>does not want to use more than 100 hours of finishing</li>
  <li>does not want to use more than 80 hours of carpentry</li>
</ul>
<ol type="a">
  <li>Formulate a Goal Programming Model for Giapetto. (Please define decision variables and indicate an objective function, constraints, and sign restrictions).</li>
  <li>Solve your model graphically.</li>
  <li>Interpret your results (How many toys should be produced? Which goals are met, which goals are not met? Indicate deviations for unmet goals).</li>
</ol>`,
    ans: String.raw`Optimal: \(x_1 = 0\) asker, \(x_2 = 105\) tren. Goal 1 ($210 kâr) karşılanır (\(s_1^- = 0\)); Goal 2 (\(s_2^+ = 5\) saat finishing aşımı) ve Goal 3 (\(s_3^+ = 25\) saat carpentry aşımı) karşılanmaz.`,
    sol: String.raw`<h4>(a) Preemptive Goal Programming Modeli</h4>
<p>Birim kârlar:</p>
<ul>
  <li>Wooden soldier: \(27 - 10 - 14 = \$3\)</li>
  <li>Wooden train: \(21 - 9 - 10 = \$2\)</li>
</ul>
<p><b>Karar ve sapma değişkenleri:</b></p>
<ul>
  <li>\(x_1\): üretilecek ahşap asker (soldier) sayısı.</li>
  <li>\(x_2\): üretilecek ahşap tren (train) sayısı.</li>
  <li>\(s_i^-, s_i^+\): \(i\). hedef için sırasıyla eksik kalma ve aşma sapmaları (\(i = 1, 2, 3\)).</li>
</ul>
<p><b>Amaç fonksiyonu, hedef kısıtları ve işaret kısıtları (\(P_1 \gg P_2 \gg P_3\)):</b></p>
<div class="box">
\[\begin{aligned}
\min z &= P_1 s_1^- + P_2 s_2^+ + P_3 s_3^+ \qquad (P_1 \gg P_2 \gg P_3) \\
\text{s.t.}\quad & 3x_1 + 2x_2 + s_1^- - s_1^+ = 210 \qquad (\text{Goal 1: Profit } \ge 210) \\
& 2x_1 + x_2 + s_2^- - s_2^+ = 100 \qquad\ (\text{Goal 2: Finishing } \le 100) \\
& x_1 + x_2 + s_3^- - s_3^+ = 80 \qquad\quad\ (\text{Goal 3: Carpentry } \le 80) \\
& x_1, x_2, s_1^-, s_1^+, s_2^-, s_2^+, s_3^-, s_3^+ \ge 0
\end{aligned}\]
</div>

<h4>(b) Adım Adım Grafik Çözüm</h4>
<p>Hedef doğrularının eksen kesim noktaları:</p>
<ul>
  <li>Goal 1 (Profit): \(3x_1 + 2x_2 = 210 \implies (70, 0)\) ve \((0, 105)\).</li>
  <li>Goal 2 (Finishing): \(2x_1 + x_2 = 100 \implies (50, 0)\) ve \((0, 100)\).</li>
  <li>Goal 3 (Carpentry): \(x_1 + x_2 = 80 \implies (80, 0)\) ve \((0, 80)\).</li>
</ul>

<table>
  <thead>
    <tr><th>Öncelik</th><th>Grafik İşlem</th><th>Sonuç Bölgesi</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><b>\(P_1\): \(\min s_1^-\)</b></td>
      <td>\(3x_1 + 2x_2 \ge 210\) yarı-düzlemi (doğrunun orijine karşı tarafı, \(x_1, x_2 \ge 0\)).</td>
      <td>Sınırsız bölge (\(s_1^- = 0\)); köşeleri \((70, 0)\) ve \((0, 105)\).</td>
    </tr>
    <tr>
      <td><b>\(P_2\): \(\min s_2^+\)</b></td>
      <td>\(2x_1 + x_2 \le 100\) bölgesi \(P_1\) bölgesiyle <b>kesişmez</b>! (Çünkü \(2x_1 + x_2 \le 100 \implies 3x_1 + 2x_2 \le 4x_1 + 2x_2 \le 200 < 210\).) Dolayısıyla \(P_1\) bölgesi içinde \(2x_1 + x_2\) minimize edilir:<br>• \((70, 0)\) noktasında: \(2(70) + 0 = 140 \implies s_2^+ = 40\)<br>• \((0, 105)\) noktasında: \(2(0) + 105 = 105 \implies s_2^+ = 5\)</td>
      <td>Bölge <b>tek bir noktaya</b> iner: <b>\((0, 105)\)</b>; en küçük sapma \(s_2^+ = 5\).</td>
    </tr>
    <tr>
      <td><b>\(P_3\): \(\min s_3^+\)</b></td>
      <td>Bölge zaten tek nokta \((0, 105)\) olduğundan, \(P_1\) veya \(P_2\)'yi bozmadan başka bir noktaya gidilemez ve durulur.</td>
      <td>Optimal nokta <b>\((0, 105)\)</b>; carpentry \(= 0 + 105 = 105 \implies s_3^+ = 105 - 80 = 25\).</td>
    </tr>
  </tbody>
</table>

<svg viewBox="0 0 340 265" style="max-width:360px;width:100%;height:auto;display:block;margin:8px auto;" role="img" aria-label="Q96 Giapetto Preemptive GP graphical solution">
  <line x1="48" y1="235" x2="312" y2="235" stroke="currentColor" stroke-width="1.3"/>
  <line x1="48" y1="235" x2="48" y2="18" stroke="currentColor" stroke-width="1.3"/>
  <text x="315" y="239" fill="currentColor" font-size="11">x₁</text>
  <text x="42" y="13" fill="currentColor" font-size="11">x₂</text>
  <!-- P1 feasible half-plane: 3x1 + 2x2 >= 210 -->
  <polygon points="48,51.3 244,235 305,235 305,22 48,22" fill="#2563eb" fill-opacity="0.12"/>
  <!-- Goal 1 line: 3x1 + 2x2 = 210 -->
  <line x1="48" y1="51.3" x2="244" y2="235" stroke="#2563eb" stroke-width="1.8"/>
  <!-- Goal 2 line: 2x1 + x2 = 100 -->
  <line x1="48" y1="60" x2="188" y2="235" stroke="#d97706" stroke-width="1.6"/>
  <!-- Shifted Goal 2 line: 2x1 + x2 = 105 through (0, 105) -->
  <line x1="48" y1="51.3" x2="195" y2="235" stroke="#d97706" stroke-width="1.3" stroke-dasharray="4,3"/>
  <!-- Goal 3 line: x1 + x2 = 80 -->
  <line x1="48" y1="95" x2="272" y2="235" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5,3"/>
  <!-- Optimal point (0, 105) -->
  <circle cx="48" cy="51.3" r="4.5" fill="#dc2626" stroke="#ffffff" stroke-width="1.2"/>
  <!-- Ticks -->
  <text x="48" y="248" fill="currentColor" font-size="10" text-anchor="middle">0</text>
  <text x="188" y="248" fill="#d97706" font-size="10" text-anchor="middle">50</text>
  <text x="244" y="248" fill="#2563eb" font-size="10" text-anchor="middle">70</text>
  <text x="272" y="248" fill="#64748b" font-size="10" text-anchor="middle">80</text>
  <text x="41" y="51" fill="#dc2626" font-size="10" font-weight="bold" text-anchor="end">105</text>
  <text x="41" y="66" fill="#d97706" font-size="10" text-anchor="end">100</text>
  <text x="41" y="98" fill="#64748b" font-size="10" text-anchor="end">80</text>
  <!-- Labels -->
  <text x="58" y="45" fill="#dc2626" font-size="10.5" font-weight="bold">Optimal (0, 105)</text>
  <text x="195" y="138" fill="#2563eb" font-size="10">3x₁+2x₂=210 (P₁: ≥)</text>
  <text x="64" y="198" fill="#d97706" font-size="10">2x₁+x₂=100 (P₂: ≤)</text>
  <text x="208" y="182" fill="#64748b" font-size="10">x₁+x₂=80 (P₃: ≤)</text>
</svg>

<h4>(c) Sonuçların Yorumlanması</h4>
<div class="box">
<ul>
  <li><b>Üretim planı:</b> \(x_1 = 0\) ahşap asker ve \(x_2 = 105\) ahşap tren üretilmelidir.</li>
  <li><b>Goal 1 (Kâr \(\ge \$210\)) — KARŞILANDI:</b> Toplam kâr \(3(0) + 2(105) = \$210\) (\(s_1^- = 0, s_1^+ = 0\)).</li>
  <li><b>Goal 2 (Finishing \(\le 100\) saat) — KARŞILANMADI:</b> Kullanılan finishing süresi \(2(0) + 1(105) = 105\) saat; sapma \(s_2^+ = 5\) saat fazla mesai.</li>
  <li><b>Goal 3 (Carpentry \(\le 80\) saat) — KARŞILANMADI:</b> Kullanılan carpentry süresi \(1(0) + 1(105) = 105\) saat; sapma \(s_3^+ = 25\) saat fazla mesai.</li>
</ul>
</div>

<div class="warnbox"><b>Sınav tuzağı:</b> Finishing ve carpentry süreleri klasik Giapetto LP'sinde hard constraint'tir, fakat bu soruda <b>goal</b> olarak verilmiştir ("does not want to use more than..."). Eğer hard constraint olsalardı $210 kâra hiç ulaşılamazdı (klasik LP'nin maks. kârı \(x_1 = 20, x_2 = 60\) noktasında $180'dır). Burada \(P_1\) en yüksek öncelik olduğundan $210 kâr korunur ve \(P_2, P_3\) hedefleri en küçük sapmayla aşılır.</div>`,
  },
]);
