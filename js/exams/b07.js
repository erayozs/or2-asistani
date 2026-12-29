/* Çıkmış sorular – batch 07: NLP Formülasyon, Convexity & Unconstrained NLP (6, 9, 14, 20, 64, 76, 86, 93, 100) */
OR.addExam([
  {
    n: 6,
    topic: 'nlp-form',
    ref: ['4.4'],
    title: 'Convexity & Concavity – Hessian ve Tek Değişken',
    q: String.raw`<p>Answer the following questions:</p>
<ol type="a">
  <li>For what values of \(a\), \(b\), and \(c\) will \(ax_1^2 + bx_1x_2 + cx_2^2\) be a convex function on \(\mathbb{R}^2\)?</li>
  <li>For what values of \(a\), \(b\), and \(c\) will \(ax_1^2 + bx_1x_2 + cx_2^2\) be a concave function on \(\mathbb{R}^2\)?</li>
  <li>On the given set \(S = (0, \infty)\), determine whether \(x^a\) (\(0 \le a \le 1\)) is convex, concave, or neither.</li>
</ol>`,
    ans: String.raw`(a) Convex \(\iff a \ge 0,\ c \ge 0,\ 4ac - b^2 \ge 0\); &nbsp;(b) Concave \(\iff a \le 0,\ c \le 0,\ 4ac - b^2 \ge 0\); &nbsp;(c) Concave on \(S = (0, \infty)\) (\(0 < a < 1\) için strictly concave; \(a = 0\) veya \(a = 1\) için doğrusal/sabit olduğundan hem convex hem concave).`,
    sol: String.raw`<h4>(a) ve (b) için ortak hazırlık: Hessian matrisi ve principal minor'lar</h4>
<p>\(f(x_1, x_2) = ax_1^2 + bx_1x_2 + cx_2^2\) fonksiyonunun 1. ve 2. mertebe kısmi türevlerini hesaplayalım:</p>
\[\frac{\partial f}{\partial x_1} = 2ax_1 + bx_2, \qquad \frac{\partial f}{\partial x_2} = bx_1 + 2cx_2\]
\[\frac{\partial^2 f}{\partial x_1^2} = 2a, \qquad \frac{\partial^2 f}{\partial x_1 \partial x_2} = \frac{\partial^2 f}{\partial x_2 \partial x_1} = b, \qquad \frac{\partial^2 f}{\partial x_2^2} = 2c\]
<p>Buna göre <b>Hessian</b> matrisi tüm \((x_1, x_2) \in \mathbb{R}^2\) için sabittir:</p>
\[H = \begin{pmatrix} 2a & b \\ b & 2c \end{pmatrix}\]
<p>\(H\) matrisinin <b>principal minor</b>'ları:</p>
<ul>
  <li><b>1. mertebe principal minor'lar:</b> \(2a\) (leading) ve \(2c\).</li>
  <li><b>2. mertebe principal minor:</b> \(\det(H) = (2a)(2c) - b^2 = 4ac - b^2\).</li>
</ul>

<h4>(a) Convexity koşulu (\(\mathbb{R}^2\) üzerinde)</h4>
<p>Ders notlarındaki teoreme (Bölüm 4.4) göre 2. türevleri sürekli bir \(f\) fonksiyonu \(\mathbb{R}^2\) üzerinde <b>convex</b>'tir \(\iff\) Hessian matrisinin <b>tüm</b> principal minor'ları \(\ge 0\)'dır (positive semidefinite):</p>
<ul>
  <li>1. mertebe minor'lar: \(2a \ge 0 \iff a \ge 0\) ve \(2c \ge 0 \iff c \ge 0\).</li>
  <li>2. mertebe minor: \(4ac - b^2 \ge 0 \iff b^2 \le 4ac\).</li>
</ul>
<div class="box"><b>(a) Sonuç:</b> \(f(x_1, x_2)\) fonksiyonu \(\mathbb{R}^2\) üzerinde <b>convex</b>'tir \(\iff\) \(a \ge 0\), \(c \ge 0\) ve \(4ac - b^2 \ge 0\).<br>
(<em>Ek not:</em> Strictly convex olması için tüm minor'lar kesin pozitif olmalıdır: \(a > 0\), \(c > 0\), \(4ac - b^2 > 0\).)</div>

<h4>(b) Concavity koşulu (\(\mathbb{R}^2\) üzerinde)</h4>
<p>Bölüm 4.4'e göre \(f\) fonksiyonu \(\mathbb{R}^2\) üzerinde <b>concave</b>'dir \(\iff\) her \(k = 1, 2\) için sıfırdan farklı tüm \(k\). mertebe principal minor'lar \((-1)^k\) ile aynı işarettedir (negative semidefinite):</p>
<ul>
  <li>1. mertebe minor'lar (\((-1)^1 = -1\)): \(2a \le 0 \iff a \le 0\) ve \(2c \le 0 \iff c \le 0\).</li>
  <li>2. mertebe minor (\((-1)^2 = +1\)): \(4ac - b^2 \ge 0 \iff b^2 \le 4ac\).</li>
</ul>
<div class="box"><b>(b) Sonuç:</b> \(f(x_1, x_2)\) fonksiyonu \(\mathbb{R}^2\) üzerinde <b>concave</b>'dir \(\iff\) \(a \le 0\), \(c \le 0\) ve \(4ac - b^2 \ge 0\).<br>
(<em>Ek not:</em> Strictly concave olması için \(a < 0\), \(c < 0\) ve \(4ac - b^2 > 0\) gerekir.)</div>

<div class="warnbox"><b>Sınav tuzağı:</b>
<ul>
  <li>Concave için 2. mertebe minor (\(\det H = 4ac - b^2\)) <b>negatif değil, \(\ge 0\)</b> olmalıdır; çünkü \((-1)^2 = +1\)'dir. \(4ac - b^2 < 0\) ise fonksiyon ne convex ne concave'dir.</li>
  <li>Yalnızca leading minor \(2a \ge 0\) ve \(4ac - b^2 \ge 0\) yazmak yetmez: \(a = 0, b = 0, c = -1\) seçildiğinde \(2a = 0\) ve \(4ac - b^2 = 0\) sağlanır ama \(f = -x_2^2\) concave'dir. Bu yüzden \(c \ge 0\) (veya b şıkkında \(c \le 0\)) koşulu mutlaka belirtilmelidir.</li>
</ul></div>

<h4>(c) \(g(x) = x^a\) (\(0 \le a \le 1\)) fonksiyonunun \(S = (0, \infty)\) üzerindeki durumu</h4>
<p>\(S = (0, \infty)\) convex bir kümedir (açık aralık) ve \(g(x) = x^a\) bu kümede iki kez türevlenebilirdir:</p>
\[g'(x) = a x^{a-1}, \qquad g''(x) = a(a - 1)x^{a-2}\]
<p>Her \(x \in (0, \infty)\) için \(x^{a-2} > 0\)'dır. Parametre aralığına bakıldığında \(0 \le a \le 1\) için \(a \ge 0\) ve \(a - 1 \le 0\) olduğundan:</p>
\[a(a - 1) \le 0 \implies g''(x) = a(a - 1)x^{a-2} \le 0 \quad \forall x \in (0, \infty)\]
<p>Tek değişkenli convexity/concavity testine göre \(g''(x) \le 0\) olduğundan \(g(x) = x^a\) fonksiyonu \(S = (0, \infty)\) üzerinde <b>concave</b>'dir:</p>
<ul>
  <li>\(0 < a < 1\) ise \(a(a - 1) < 0 \implies g''(x) < 0\) (<b>strictly concave</b>).</li>
  <li>\(a = 0\) (\(g(x) = 1\)) veya \(a = 1\) (\(g(x) = x\)) ise \(g''(x) = 0\) olup fonksiyon sabit/doğrusaldır; dolayısıyla <b>hem concave hem convex</b>'tir (strict değil).</li>
</ul>`,
  },

  {
    n: 9,
    topic: 'nlp-search',
    ref: ['4.2', '4.6'],
    title: 'Collusive Duopoly Model (Unconstrained NLP)',
    q: String.raw`<p><b>COLLUSIVE DUOPOLY MODEL:</b> There are two firms producing "hobalays". It costs the first firm \(q_1\) dollars to produce \(q_1\) hobalays and the second firm \(0.5q_2^2\) dollars to produce \(q_2\) hobalays. If a total of \(q\) hobalays are produced, consumers will pay \(\$200 - q\) for each hobalay. If the two manufacturers want to collude in an attempt to maximize the sum of their profits, how many hobalays should each company produce?</p>
<p><em>Collusion is an agreement between parties to refrain in participating in an activity that they normally would in order to reduce competition and gain higher profits (collude: combine together secretly).</em></p>`,
    ans: String.raw`\(q_1^* = 98.50\), \(q_2^* = 1\) (toplam üretim \(q^* = 99.50\), birim fiyat \(\$100.50\), toplam maksimum kâr \(\$9900.75\)).`,
    sol: String.raw`<h4>1. Karar değişkenleri ve kâr fonksiyonları</h4>
<p>Karar değişkenleri: \(q_1 \ge 0\) (1. firmanın ürettiği hobalay miktarı) ve \(q_2 \ge 0\) (2. firmanın ürettiği hobalay miktarı). Toplam üretim \(q = q_1 + q_2\) ve piyasa satış fiyatı \(p = 200 - q_1 - q_2\) dolardır.</p>
<ul>
  <li>1. firmanın kârı: \(\pi_1(q_1, q_2) = q_1(200 - q_1 - q_2) - q_1 = 199q_1 - q_1^2 - q_1q_2\)</li>
  <li>2. firmanın kârı: \(\pi_2(q_1, q_2) = q_2(200 - q_1 - q_2) - 0.5q_2^2 = 200q_2 - q_1q_2 - 1.5q_2^2\)</li>
</ul>
<p>İki firma iş birliği (collusion) yaparak <b>toplam kârı</b> maksimize etmek istediğinden amaç fonksiyonu:</p>
\[\begin{aligned}
\max\ f(q_1, q_2) &= \pi_1(q_1, q_2) + \pi_2(q_1, q_2) \\
&= (q_1 + q_2)(200 - q_1 - q_2) - q_1 - 0.5q_2^2 \\
&= 199q_1 + 200q_2 - q_1^2 - 2q_1q_2 - 1.5q_2^2
\end{aligned}\]

<h4>2. Birinci mertebe koşulları (First-Order Conditions: \(\nabla f = 0\))</h4>
<p>Önce unconstrained problem gibi stationary point arayalım; sonuç \(q_1, q_2 \ge 0\) koşulunu sağlarsa optimal aday iç noktadır:</p>
\[\frac{\partial f}{\partial q_1} = 199 - 2q_1 - 2q_2 = 0 \implies 2q_1 + 2q_2 = 199\]
\[\frac{\partial f}{\partial q_2} = 200 - 2q_1 - 3q_2 = 0 \implies 2q_1 + 3q_2 = 200\]
<p>İkinci denklemden birinci denklemi çıkaralım:</p>
\[(2q_1 + 3q_2) - (2q_1 + 2q_2) = 200 - 199 \implies q_2^* = 1\]
<p>Bulunan \(q_2^* = 1\) değerini birinci denklemde yerine koyalım:</p>
\[2q_1 + 2(1) = 199 \implies 2q_1 = 197 \implies q_1^* = 98.50\]
<p>Her iki değer de pozitiftir (\(q_1^* = 98.50 > 0,\ q_2^* = 1 > 0\)), dolayısıyla negatif olmama koşulları sağlanır.</p>

<h4>3. İkinci mertebe / Hessian kontrolü (Global maksimum kanıtı)</h4>
<p>\(f(q_1, q_2)\) için Hessian matrisi tüm \((q_1, q_2) \in \mathbb{R}^2\) üzerinde sabittir:</p>
\[H(q_1, q_2) = \begin{pmatrix} \frac{\partial^2 f}{\partial q_1^2} & \frac{\partial^2 f}{\partial q_1 \partial q_2} \\ \frac{\partial^2 f}{\partial q_2 \partial q_1} & \frac{\partial^2 f}{\partial q_2^2} \end{pmatrix} = \begin{pmatrix} -2 & -2 \\ -2 & -3 \end{pmatrix}\]
<ul>
  <li><b>1. mertebe principal minor'lar:</b> \(-2 < 0\) (leading) ve \(-3 < 0\).</li>
  <li><b>2. mertebe principal minor:</b> \(\det(H) = (-2)(-3) - (-2)(-2) = 6 - 4 = 2 > 0\).</li>
</ul>
<p>İşaretler sırayla değiştiği (\(-, +\)) için \(H\) her yerde <b>negative definite</b>'tir. Dolayısıyla \(f(q_1, q_2)\) <b>strictly concave</b> bir fonksiyondur ve bulunan tek stationary point olan \((q_1^*, q_2^*) = (98.50, 1)\) <b>tek global maximum</b>'dur.</p>

<h4>4. Sonuç ve ekonomik yorum</h4>
<p>Toplam üretim \(q^* = 98.50 + 1 = 99.50\), birim satış fiyatı \(p^* = 200 - 99.50 = \$100.50\)'dir. Kârlar:</p>
<ul>
  <li>\(\pi_1 = 98.50(100.50) - 98.50 = \$9800.75\)</li>
  <li>\(\pi_2 = 1(100.50) - 0.5(1)^2 = \$100.00\)</li>
  <li>Toplam kâr: \(f(98.50, 1) = \$9900.75\)</li>
</ul>
<div class="box"><b>Yorum:</b> 1. firmanın marjinal maliyeti sabit \(MC_1 = 1\), 2. firmanınki ise \(MC_2 = q_2\)'dir. İş birliği altında maliyet minimizasyonu marjinal maliyetlerin eşitlenmesini gerektirir (\(MC_2 = MC_1 \implies q_2^* = 1\)); bundan sonraki tüm üretim daha ucuz olan 1. firmaya bırakılır.</div>`,
  },

  {
    n: 14,
    topic: 'nlp-search',
    ref: ['4.2', '4.6'],
    title: 'Cournot Duopoly Model (Nash Dengesi)',
    q: String.raw`<p><b>COURNOT DUOPOLY MODEL:</b> Let's consider "collusive duopoly model" problem. The Cournot solution to this problem is obtained as follows: Firm \(i\) will produce \(q_i^*\), where if firm 1 changes its production level from \(q_1^*\) (and firm 2 still produces \(q_2^*\)), then firm 1's profit will decrease. Also if firm 2 changes its production level from \(q_2^*\) (and firm 1 still produces \(q_1^*\)), then firm 2's profit will decrease. Firm \(i\) will produce \(q_i^*\), this solution is stable, because if either firm changes its production level, it will do worse. Find \(q_1^*\) and \(q_2^*\).</p>
<p><em>A Cournot game is a game between two firms. Both produce a certain good. No other firms do. The price they receive is a decreasing function of the total quantity of goods that the firms produce. That function is known to both firms. Each chooses a quantity to produce without knowing how much the other will produce.</em></p>
<p><small><em>(Soru 9'daki veri: 1. firmanın maliyeti \(q_1\) dolar, 2. firmanın maliyeti \(0.5q_2^2\) dolar; toplam \(q = q_1 + q_2\) üretimde birim fiyat \(\$200 - q\).)</em></small></p>`,
    ans: String.raw`\(q_1^* = 79.40\), \(q_2^* = 40.20\) (toplam üretim \(q^* = 119.60\), fiyat \(\$80.40\), kârlar \(\pi_1^* = \$6304.36\), \(\pi_2^* = \$2424.06\), toplam \(\$8728.42\)).`,
    sol: String.raw`<h4>1. Firmaların bireysel kâr fonksiyonları</h4>
<p>Soru 9'daki iş birliği (collusion) durumundan farklı olarak, Cournot modelinde her firma rakibinin üretim miktarını sabit kabul ederek <b>yalnızca kendi kârını</b> maksimize eder:</p>
\[\pi_1(q_1, q_2) = q_1(200 - q_1 - q_2) - q_1 = 199q_1 - q_1^2 - q_1q_2\]
\[\pi_2(q_1, q_2) = q_2(200 - q_1 - q_2) - 0.5q_2^2 = 200q_2 - q_1q_2 - 1.5q_2^2\]

<h4>2. Birinci mertebe koşulları (Best-response / tepki denklemleri)</h4>
<p><b>1. firma için:</b> \(q_2 = q_2^*\) sabitken \(\pi_1(q_1, q_2^*)\) fonksiyonunu \(q_1\)'e göre maksimize eder:</p>
\[\frac{\partial \pi_1}{\partial q_1} = 199 - 2q_1 - q_2 = 0 \implies 2q_1 + q_2 = 199 \qquad (1)\]
<p><b>2. firma için:</b> \(q_1 = q_1^*\) sabitken \(\pi_2(q_1^*, q_2)\) fonksiyonunu \(q_2\)'ye göre maksimize eder:</p>
\[\frac{\partial \pi_2}{\partial q_2} = 200 - q_1 - 3q_2 = 0 \implies q_1 + 3q_2 = 200 \qquad (2)\]

<h4>3. İkinci mertebe (concavity / 1×1 Hessian) kontrolü</h4>
<p>Her firma kendi tek karar değişkenine göre optimizasyon yaptığı için 2. türevlere bakılır:</p>
\[\frac{\partial^2 \pi_1}{\partial q_1^2} = -2 < 0, \qquad \frac{\partial^2 \pi_2}{\partial q_2^2} = -3 < 0\]
<p>Her iki kâr fonksiyonu kendi karar değişkenine göre <b>strictly concave</b> olduğundan:</p>
<ul>
  <li>\(q_2 = q_2^*\) sabitken \(q_1^*\) noktası \(\pi_1\)'in tek global maksimumudur (1. firma saparsa kârı kesin azalır).</li>
  <li>\(q_1 = q_1^*\) sabitken \(q_2^*\) noktası \(\pi_2\)'nin tek global maksimumudur (2. firma saparsa kârı kesin azalır).</li>
</ul>

<h4>4. Denklem sisteminin çözümü (Cournot dengesi)</h4>
<p>(2) denkleminden \(q_1 = 200 - 3q_2\) çekilip (1) denkleminde yerine yazılır:</p>
\[2(200 - 3q_2) + q_2 = 199 \implies 400 - 5q_2 = 199 \implies 5q_2 = 201 \implies q_2^* = 40.20\]
<p>Bu değer \(q_1 = 200 - 3q_2\) ifadesinde yerine konur:</p>
\[q_1^* = 200 - 3(40.20) = 200 - 120.60 = 79.40\]
<p>Kontrol: \(2(79.40) + 40.20 = 199\) ✓ ve \(79.40 + 3(40.20) = 200\) ✓; her iki miktar da pozitiftir.</p>

<h4>5. Kârlar ve Collusive model (Soru 9) ile karşılaştırma</h4>
<p>Toplam üretim \(q^* = 79.40 + 40.20 = 119.60\), piyasa fiyatı \(p^* = 200 - 119.60 = \$80.40\):</p>
<ul>
  <li>\(\pi_1^* = 79.40(80.40) - 79.40 = \$6304.36\)</li>
  <li>\(\pi_2^* = 40.20(80.40) - 0.5(40.20)^2 = 3232.08 - 808.02 = \$2424.06\)</li>
  <li>Toplam kâr: \(\$6304.36 + \$2424.06 = \$8728.42\)</li>
</ul>
<table>
  <tr><th>Model</th><th>\(q_1^*\)</th><th>\(q_2^*\)</th><th>Toplam \(q^*\)</th><th>Fiyat \(p^*\)</th><th>Toplam Kâr</th></tr>
  <tr><td>Collusive (Soru 9)</td><td>98.50</td><td>1.00</td><td>99.50</td><td>$100.50</td><td>$9900.75</td></tr>
  <tr><td>Cournot (Soru 14)</td><td>79.40</td><td>40.20</td><td>119.60</td><td>$80.40</td><td>$8728.42</td></tr>
</table>
<div class="warnbox"><b>Sınav tuzağı:</b> Collusive modelde tek bir ortak amaç \(f = \pi_1 + \pi_2\) türevlenir (\(2q_1 + 2q_2 = 199,\ 2q_1 + 3q_2 = 200\)); Cournot modelinde ise her firma <em>kendi</em> kârının kısmi türevini sıfırlar (\(\partial \pi_1 / \partial q_1 = 0\) ve \(\partial \pi_2 / \partial q_2 = 0\)). Bu yüzden çarpraz terim \(-q_1q_2\) katsayısı 2 değil 1 gelir!</div>`,
  },

  {
    n: 20,
    topic: 'nlp-form',
    ref: ['4.2'],
    title: 'NLP Formülasyonu – 60 m Çit ile Maksimum Üçgen Alanı',
    q: String.raw`<p>We have 60 meters of fence and want to fence a triangular shaped area. Please formulate an NLP (<em>do not try to solve</em>) that will enable us to maximize the fenced area (<em>Hint: The area of a triangle with sides of length \(a\), \(b\), and \(c\) is \((s(s - a)(s - b)(s - c))^{0.5}\), where \(s\) is half the perimeter of the triangle</em>).</p>`,
    ans: String.raw`\(\max\ [s(s-a)(s-b)(s-c)]^{0.5}\) s.t. \(a+b+c \le 60\), \(s = 0.5(a+b+c)\), \(a+b \ge c\), \(a+c \ge b\), \(b+c \ge a\), \(a,b,c \ge 0\).`,
    sol: String.raw`<h4>1. Karar değişkenleri</h4>
<ul>
  <li>\(a, b, c\): üçgenin kenar uzunlukları (metre).</li>
  <li>\(s\): üçgenin yarı çevresi (metre), yardımcı değişken olarak \(s = 0.5(a + b + c)\).</li>
</ul>

<h4>2. Amaç fonksiyonu</h4>
<p>İpucunda verilen Heron formülüyle üçgenin alanını maksimize ediyoruz:</p>
\[\max\ z = \bigl[s(s - a)(s - b)(s - c)\bigr]^{0.5}\]

<h4>3. Kısıtlar</h4>
<ol>
  <li><b>Çit uzunluğu kısıtı:</b> Toplam 60 metre çit kullanılabilir:
  \[a + b + c \le 60\]</li>
  <li><b>Yarı çevre tanımı:</b>
  \[s = 0.5(a + b + c)\]</li>
  <li><b>Üçgen eşitsizlikleri (triangle inequalities):</b> \(a, b, c\) kenarlarının geçerli bir üçgen oluşturması ve karekök içindeki \((s - a), (s - b), (s - c)\) çarpanlarının negatif olmaması için her iki kenarın toplamı üçüncü kenardan büyük veya eşit olmalıdır:
  \[a + b \ge c, \qquad a + c \ge b, \qquad b + c \ge a\]
  (Dikkat: \(a + b + c = 2s\) olduğundan bu üç kısıt sırasıyla \(s - c \ge 0\), \(s - b \ge 0\), \(s - a \ge 0\) ile tamamen eşdeğerdir.)</li>
  <li><b>İşaret kısıtları:</b> \(a, b, c \ge 0\) (ve \(s \ge 0\)).</li>
</ol>

<h4>4. Tam NLP modeli</h4>
<div class="box">
\[\begin{aligned}
\max\ z &= \bigl[s(s - a)(s - b)(s - c)\bigr]^{0.5} \\
\text{s.t.}\quad a + b + c &\le 60 \\
s &= 0.5(a + b + c) \\
a + b - c &\ge 0 \\
a + c - b &\ge 0 \\
b + c - a &\ge 0 \\
a, b, c &\ge 0
\end{aligned}\]
</div>

<h4>5. Alternatif (eşdeğer) sade gösterim</h4>
<p>Alanı maksimize etmek için 60 m çitin tamamı kullanılacağından kısıt eşitlik olarak alınabilir (\(a + b + c = 60 \implies s = 30\)). Bu durumda \(s\) değişkeni elenerek model şu şekilde de yazılabilir:</p>
\[\begin{aligned}
\max\ z &= \bigl[30(30 - a)(30 - b)(30 - c)\bigr]^{0.5} \\
\text{s.t.}\quad a + b + c &= 60 \\
a \le 30,\quad b \le 30,\quad c &\le 30 \\
a, b, c &\ge 0
\end{aligned}\]
<div class="warnbox"><b>Sınav tuzağı:</b> Üçgen eşitsizliklerini (\(a+b \ge c\) vb., veya \(a, b, c \le 30\)) unutmayın! Bu kısıtlar yazılmazsa örneğin \(a = 40, b = 10, c = 10\) çevresi 60 olduğu halde \((s - a) = -10 < 0\) olup karekök tanımsız hale gelir. (Soru çözüm istemiyor; bilgi amaçlı not: optimum çözüm eşkenar üçgendir, \(a = b = c = 20\text{ m}\), \(z^* \approx 173.21\text{ m}^2\).)</div>`,
  },

  {
    n: 64,
    topic: 'nlp-search',
    ref: ['4.6'],
    title: 'Warehouse Location (Centroid) ve Optimalite Kanıtı',
    q: String.raw`<p>A company has \(n\) factories. Factory \(i\) is located at point \((x_i, y_i)\), in the \(x\)-\(y\) plane. The company wants to locate a warehouse at point \((x, y)\) that minimizes</p>
\[\sum_{i=1}^{n} (\text{euclidean distance from factory } i \text{ to warehouse})^2\]
<p>Where should the warehouse be located? Prove that your solution is optimal.</p>`,
    ans: String.raw`Depo fabrikaların ağırlık merkezine (centroid) kurulmalıdır: \((x^*, y^*) = \left(\frac{1}{n}\sum_{i=1}^n x_i,\ \frac{1}{n}\sum_{i=1}^n y_i\right)\). Hessian \(H = \begin{pmatrix} 2n & 0 \\ 0 & 2n \end{pmatrix}\) her yerde positive definite olduğundan global minimumdur.`,
    sol: String.raw`<h4>1. Unconstrained NLP modelinin kurulması</h4>
<p>Fabrika \(i\)'nin koordinatı \((x_i, y_i)\), deponun bilinmeyen koordinatı \((x, y) \in \mathbb{R}^2\) olsun. Fabrika \(i\) ile depo arasındaki Öklid (Euclidean) uzaklığı \(d_i = \sqrt{(x - x_i)^2 + (y - y_i)^2}\) olduğundan karesi:</p>
\[d_i^2 = (x - x_i)^2 + (y - y_i)^2\]
<p>Kısıt olmadığı için problem bir <b>unconstrained NLP</b>'dir:</p>
\[\min_{(x, y) \in \mathbb{R}^2}\ f(x, y) = \sum_{i=1}^{n} \bigl[(x - x_i)^2 + (y - y_i)^2\bigr]\]

<h4>2. Birinci mertebe koşulları (\(\nabla f(x, y) = 0\))</h4>
<p>Smooth bir unconstrained NLP'de her local minimum bir <b>stationary point</b> olmak zorundadır. Kısmi türevleri alıp sıfıra eşitleyelim:</p>
\[\frac{\partial f}{\partial x} = \sum_{i=1}^{n} 2(x - x_i) = 2nx - 2\sum_{i=1}^{n} x_i = 0 \implies x^* = \frac{1}{n}\sum_{i=1}^{n} x_i = \bar{x}\]
\[\frac{\partial f}{\partial y} = \sum_{i=1}^{n} 2(y - y_i) = 2ny - 2\sum_{i=1}^{n} y_i = 0 \implies y^* = \frac{1}{n}\sum_{i=1}^{n} y_i = \bar{y}\]
<p>Böylece tek stationary point, \(n\) fabrikanın koordinatlarının aritmetik ortalaması olan <b>ağırlık merkezidir (centroid)</b>:</p>
\[(x^*, y^*) = \left(\frac{1}{n}\sum_{i=1}^{n} x_i,\; \frac{1}{n}\sum_{i=1}^{n} y_i\right)\]

<h4>3. Global optimalite kanıtı (Hessian &amp; Strict Convexity)</h4>
<p>İkinci mertebe kısmi türevleri hesaplayalım:</p>
\[\frac{\partial^2 f}{\partial x^2} = \sum_{i=1}^{n} 2 = 2n, \qquad \frac{\partial^2 f}{\partial y^2} = \sum_{i=1}^{n} 2 = 2n, \qquad \frac{\partial^2 f}{\partial x \partial y} = \frac{\partial^2 f}{\partial y \partial x} = 0\]
<p>Dolayısıyla Hessian matrisi tüm \((x, y) \in \mathbb{R}^2\) için sabittir:</p>
\[H(x, y) = \begin{pmatrix} 2n & 0 \\ 0 & 2n \end{pmatrix}\]
<p>\(n \ge 1\) fabrika için \(H\)'nin <b>principal minor</b>'larını kontrol edelim:</p>
<ul>
  <li><b>1. mertebe principal minor'lar:</b> \(2n > 0\) (leading) ve \(2n > 0\).</li>
  <li><b>2. mertebe principal minor:</b> \(\det(H) = (2n)(2n) - 0^2 = 4n^2 > 0\).</li>
</ul>
<div class="box"><b>Kanıt sonucu:</b> Tüm principal minor'lar her \((x, y) \in \mathbb{R}^2\) için kesin pozitif olduğundan \(H(x, y)\) her yerde <b>positive definite</b>'tir. Buna göre \(f(x, y)\) tüm \(\mathbb{R}^2\) üzerinde <b>strictly convex</b>'tir. Bölüm 4.4.3 ve 4.6.1 teoremleri uyarınca strictly convex bir fonksiyonun tek stationary point'i olan \((x^*, y^*) = (\bar{x}, \bar{y})\) noktasının <b>tek global minimum</b> olduğu kanıtlanmış olur.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Yalnızca \(\nabla f = 0\) çözüp \((x^*, y^*)\) bulmak <em>necessary</em> koşuldur, tek başına kanıt değildir! "Prove that your solution is optimal" istendiğinde Hessian matrisini yazıp principal minor'ların \(> 0\) olduğunu ve bunun <b>strict convexity \(\implies\) global minimum</b> verdiğini mutlaka gösterin.</div>`,
  },

  {
    n: 76,
    topic: 'nlp-search',
    ref: ['4.6', '4.7.1'],
    fig: 'assets/exams/q076.png',
    title: 'Norman Window – Renkli Yarım Daire ile Maksimum Işık',
    q: String.raw`<p>A window is in the form of a rectangle surmounted by a semicircle. If the rectangle is of clear glass while the semicircle is of colored glass which transmits only half as much light per square foot as clear glass does, and the total perimeter is fixed, find the proportions of the window that will admit the most light.</p>`,
    ans: String.raw`\(a^* / r^* = 1 + 0.25\pi \approx 1.79\) (veya dikdörtgen genişlik/yükseklik oranı \(2r^* / a^* = \frac{8}{4 + \pi} \approx 1.12\), yükseklik/genişlik oranı \(a^* / (2r^*) \approx 0.89\)).`,
    sol: String.raw`<h4>1. Değişkenler ve NLP modelinin kurulması</h4>
<p>Şekildeki gösterimi kullanalım:</p>
<ul>
  <li>\(r > 0\): üstteki yarım dairenin yarıçapı (dolayısıyla dikdörtgenin taban genişliği \(BC = AD = 2r\)).</li>
  <li>\(a > 0\): dikdörtgen kısmın yüksekliği (\(AB = CD = a\)).</li>
  <li>\(P > 0\): pencerenin sabit toplam dış çevresi.</li>
</ul>
<p><b>Çevre kısıtı:</b> Pencerenin dış çevresi alt kenar (\(2r\)), iki yan kenar (\(2a\)) ve yarım çember yayı (\(\pi r\)) toplamından oluşur:</p>
\[2a + 2r + \pi r = P \iff 2a + (2 + \pi)r = P\]
<p><b>Amaç fonksiyonu (ışık miktarı):</b> Şeffaf cam birim alan başına \(k > 0\) ışık geçirsin; renkli cam bunun yarısını (\(0.5k\)) geçirir:</p>
<ul>
  <li>Dikdörtgen alanı (clear glass): \(A_{\text{rect}} = (2r)(a) = 2ar\)</li>
  <li>Yarım daire alanı (colored glass): \(A_{\text{semi}} = 0.5 \pi r^2\)</li>
</ul>
<p>Toplam ışık \(I = k(2ar) + 0.5k(0.5\pi r^2) = k(2ar + 0.25\pi r^2)\). \(k > 0\) sabit pozitif çarpan olduğundan eşitlik kısıtlı NLP modelimiz:</p>
\[\begin{aligned}
\max\ f(a, r) &= 2ar + 0.25\pi r^2 \\
\text{s.t.}\quad 2a + (2 + \pi)r &= P \\
a, r &> 0
\end{aligned}\]

<h4>2. Lagrange Multiplier yöntemi ile çözüm (Bölüm 4.7.1)</h4>
<p>Lagrangian fonksiyonu (notlardaki \(f + \lambda[b - g]\) düzeniyle):</p>
\[\mathcal{L}(a, r, \lambda) = 2ar + 0.25\pi r^2 + \lambda\bigl[P - 2a - (2 + \pi)r\bigr]\]
<p>Stationary point koşulları (\(\nabla \mathcal{L} = 0\)):</p>
<ol>
  <li>\(\frac{\partial \mathcal{L}}{\partial a} = 2r - 2\lambda = 0 \implies \lambda = r\)</li>
  <li>\(\frac{\partial \mathcal{L}}{\partial r} = 2a + 0.5\pi r - (2 + \pi)\lambda = 0\)</li>
  <li>\(\frac{\partial \mathcal{L}}{\partial \lambda} = P - 2a - (2 + \pi)r = 0\)</li>
</ol>
<p>1. denklemden \(\lambda = r\) değerini 2. denklemde yerine koyalım:</p>
\[2a + 0.5\pi r - (2 + \pi)r = 0 \implies 2a = (2 + 0.5\pi)r \implies a^* = (1 + 0.25\pi)r^*\]
<p>3. denklemde \(2a = (2 + 0.5\pi)r\) yerine yazılarak \(P\) cinsinden boyutlar elde edilir:</p>
\[(2 + 0.5\pi)r + (2 + \pi)r = P \implies (4 + 1.5\pi)r = P\]
\[r^* = \frac{P}{4 + 1.5\pi} \approx 0.1148P, \qquad a^* = \frac{1 + 0.25\pi}{4 + 1.5\pi}P \approx 0.2049P\]

<h4>3. Global maksimum kanıtı (Yerine koyma ve 2. türev kontrolü – Bölüm 4.6)</h4>
<p>Dikkat: \(f(a, r) = 2ar + 0.25\pi r^2\) fonksiyonunun 2 değişkenli Hessian'ı \(\begin{pmatrix} 0 & 2 \\ 2 & 0.5\pi \end{pmatrix}\) olup determinantı \(-4 < 0\)'dır (kısıtsız olarak concave değildir). Bu nedenle kısıt üzerinde global maksimum olduğunu göstermek için kısıttan \(2a = P - (2 + \pi)r\) ifadesini amaçta yerine koyarak tek değişkenli fonksiyona bakalım:</p>
\[g(r) = \bigl[P - (2 + \pi)r\bigr]r + 0.25\pi r^2 = Pr - (2 + 0.75\pi)r^2\]
\[g'(r) = P - (4 + 1.5\pi)r = 0 \implies r^* = \frac{P}{4 + 1.5\pi}\]
\[g''(r) = -(4 + 1.5\pi) \approx -8.71 < 0 \quad \forall r\]
<p>\(g''(r) < 0\) her yerde geçerli olduğundan \(g(r)\) <b>strictly concave</b>'dir; dolayısıyla bulunan \((a^*, r^*)\) kesin olarak <b>tek global maximum</b>'dur.</p>

<h4>4. Pencerenin optimal oranları (Proportions)</h4>
<div class="box">
<ul>
  <li><b>Dikdörtgen yüksekliği / yarıçap oranı:</b> \(\frac{a^*}{r^*} = 1 + 0.25\pi = \frac{4 + \pi}{4} \approx \mathbf{1.79}\) (daha hassas: \(1.785\))</li>
  <li><b>Dikdörtgen genişliği / yüksekliği oranı:</b> \(\frac{2r^*}{a^*} = \frac{8}{4 + \pi} \approx \mathbf{1.12}\)</li>
  <li><b>Dikdörtgen yüksekliği / genişliği oranı:</b> \(\frac{a^*}{2r^*} = \frac{4 + \pi}{8} \approx \mathbf{0.89}\)</li>
</ul>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b>
<ul>
  <li>İçteki ayırıcı çizgi \(AD\) dış çevreye dahil değildir; çevre \(2a + 2r + \pi r = P\) olarak alınır.</li>
  <li>Yarım daire tamamen şeffaf cam olsaydı \(a^*/r^* = 1\) (genişlik = 2 × yükseklik) çıkardı. Renkli cam yarı ışık geçirdiği için model üstteki yarım daireyi küçültüp alttaki şeffaf dikdörtgeni uzatır (\(a^*/r^* \approx 1.79 > 1\)).</li>
</ul></div>`,
  },

  {
    n: 86,
    topic: 'nlp-form',
    ref: ['4.4'],
    title: 'Teorem Kanıtı – İki Convex Kümenin Kesişimi Convex\'tir',
    q: String.raw`<p>Prove that the intersection of two convex sets is a convex set.</p>`,
    ans: String.raw`\(A, B\) convex ise her \(x, y \in A \cap B\) ve \(\lambda \in [0, 1]\) için \(\lambda x + (1 - \lambda)y\) hem \(A\)'da hem \(B\)'de yer alır; dolayısıyla \(A \cap B\)'dedir \(\implies A \cap B\) convex'tir.`,
    sol: String.raw`<h4>1. Kullanılacak tanım (Convex set – Bölüm 4.4)</h4>
<p>Bir \(S \subseteq \mathbb{R}^n\) kümesi <b>convex set</b>'tir \(\iff\) her \(x, y \in S\) ve her \(\lambda \in [0, 1]\) için:</p>
\[\lambda x + (1 - \lambda)y \in S\]

<h4>2. Kanıt</h4>
<p>\(A\) ve \(B\) iki convex küme olsun. Kesişim kümeleri \(S = A \cap B\)'nin de convex olduğunu göstermek istiyoruz.</p>
<ol>
  <li><b>Özel (boş/tek nokta) durum:</b> Eğer \(A \cap B = \emptyset\) (veya tek bir noktadan oluşuyorsa), tanım gereksiz olarak (vacuously) sağlanır; yani \(A \cap B\) convex'tir.</li>
  <li><b>Genel durum:</b> Keyfi iki nokta \(x, y \in A \cap B\) ve keyfi bir reel sayı \(\lambda \in [0, 1]\) alalım.</li>
  <li>Küme kesişimi tanımına göre \(x, y \in A \cap B\) olması demek:
  \[x \in A \ \text{ ve }\ y \in A, \qquad \text{aynı zamanda} \qquad x \in B \ \text{ ve }\ y \in B\]
  demektir.</li>
  <li>\(A\) bir convex küme olduğundan ve \(x, y \in A\) sağlandığından:
  \[\lambda x + (1 - \lambda)y \in A\]</li>
  <li>\(B\) bir convex küme olduğundan ve \(x, y \in B\) sağlandığından:
  \[\lambda x + (1 - \lambda)y \in B\]</li>
  <li>\(\lambda x + (1 - \lambda)y\) noktası hem \(A\)'nın hem de \(B\)'nin elemanı olduğu için küme kesişimi tanımından:
  \[\lambda x + (1 - \lambda)y \in A \cap B\]</li>
</ol>
<div class="box"><b>Sonuç:</b> Her \(x, y \in A \cap B\) ve her \(\lambda \in [0, 1]\) için \(\lambda x + (1 - \lambda)y \in A \cap B\) sağlandığından, iki convex kümenin kesişimi \(A \cap B\) de bir <b>convex set</b>'tir. \(\square\)</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Bu özellik sonlu (hatta herhangi bir) sayıda convex kümenin kesişimi için de geçerlidir (LP'nin feasible bölgesinin convex olmasının nedeni, doğrusal kısıtların tanımladığı yarı-uzayların kesişimi olmasıdır). Ancak <b>birleşim (union)</b> için geçerli <em>değildir</em>: iki ayrık diskin birleşimi convex değildir.</div>`,
  },

  {
    n: 93,
    topic: 'nlp-form',
    ref: ['4.2'],
    title: 'NLP Formülasyonu – n Noktayı Çevreleyen En Küçük Çember',
    q: String.raw`<p>Consider \(n\) points in \(\mathbb{R}^2\) such that \((x_1, y_1), (x_2, y_2), \dots, (x_n, y_n)\). Formulate an NLP whose solution will yield the circle of smallest radius enclosing these \(n\) points.</p>`,
    ans: String.raw`\(\min\ r\) s.t. \((x - x_i)^2 + (y - y_i)^2 \le r^2\) (\(i = 1, \dots, n\)), \(r \ge 0\), \(x, y\ \text{urs}\).`,
    sol: String.raw`<h4>1. Verilen parametreler</h4>
<p>Düzlemde sabit \(n\) noktanın koordinatları: \((x_i, y_i) \in \mathbb{R}^2\), \(i = 1, 2, \dots, n\).</p>

<h4>2. Karar değişkenleri</h4>
<ul>
  <li>\(x, y\): çemberin merkez koordinatları (düzlemde herhangi bir yerde olabileceğinden işaretsiz, <b>urs</b>).</li>
  <li>\(r\): çemberin yarıçapı (\(r \ge 0\)).</li>
</ul>

<h4>3. Amaç fonksiyonu ve kısıtların oluşturulması</h4>
<p><b>Amaç:</b> Çemberin yarıçapını en küçük yapmak istiyoruz:</p>
\[\min\ z = r\]
<p><b>Kapsama (enclosing) kısıtları:</b> \((x_i, y_i)\) noktasının \((x, y)\) merkezli \(r\) yarıçaplı çemberin içinde veya üzerinde kalması için merkeze olan Öklid uzaklığı en fazla \(r\) olmalıdır:</p>
\[\bigl[(x - x_i)^2 + (y - y_i)^2\bigr]^{0.5} \le r, \qquad i = 1, 2, \dots, n\]
<p>\(r \ge 0\) olduğundan her iki tarafın karesini almak eşdeğerdir ve karekökün \((x, y) = (x_i, y_i)\) noktasındaki türevlenememe sorununu ortadan kaldırır:</p>
\[(x - x_i)^2 + (y - y_i)^2 \le r^2, \qquad i = 1, 2, \dots, n\]

<h4>4. Tam NLP modeli</h4>
<div class="box">
\[\begin{aligned}
\min\ z &= r \\
\text{s.t.}\quad (x - x_i)^2 + (y - y_i)^2 &\le r^2, \qquad i = 1, 2, \dots, n \\
r &\ge 0 \\
x, y &\ \text{urs}
\end{aligned}\]
</div>
<p><b>Alternatif convex yazım (not):</b> \(R = r^2\) dönüşümü yapılarak \(\min\ R\) s.t. \((x - x_i)^2 + (y - y_i)^2 - R \le 0,\ R \ge 0,\ x,y\ \text{urs}\) yazılırsa hem amaç fonksiyonu doğrusal hem de tüm kısıt fonksiyonları \((x, y, R)\)'ye göre convex olur; çözüm bulunduktan sonra en küçük yarıçap \(r^* = \sqrt{R^*}\) olarak alınır.</p>
<div class="warnbox"><b>Sınav tuzağı:</b>
<ul>
  <li>Merkez koordinatları \((x, y)\) negatif de olabileceğinden \(x, y \ge 0\) yazmak hatadır; <b>\(x, y\ \text{urs}\)</b> olmalıdır.</li>
  <li>\(x_i, y_i\) karar değişkeni değil, <em>verilen parametrelerdir</em>; karar değişkenleri yalnızca \(x, y\) ve \(r\)'dir.</li>
</ul></div>`,
  },

  {
    n: 100,
    topic: 'nlp-form',
    ref: ['4.4'],
    title: 'Teorem Kanıtı – İki Convex Kümenin Kesişimi (İpucu ile)',
    q: String.raw`<p>Prove that the intersection of two convex set is also convex. (<em>Hint: use definition of convex set and formal definition of intersection of two sets: \(x \in A \text{ and } x \in B \leftrightarrow x \in (A \cap B)\)</em>)</p>`,
    ans: String.raw`Her \(x, y \in A \cap B\) ve \(\lambda \in [0, 1]\) için kesişim tanımıyla \(x, y \in A\) ve \(x, y \in B\); convexity tanımıyla \(\lambda x + (1-\lambda)y \in A\) ve \(\lambda x + (1-\lambda)y \in B\); tekrar kesişim tanımıyla \(\lambda x + (1-\lambda)y \in A \cap B\).`,
    sol: String.raw`<h4>1. İpucundaki iki tanımın açık yazımı</h4>
<ul>
  <li><b>Convex set tanımı (Bölüm 4.4):</b> Bir \(S\) kümesi convex'tir \(\iff\) her \(x, y \in S\) ve her \(\lambda \in [0, 1]\) için \(\lambda x + (1 - \lambda)y \in S\).</li>
  <li><b>Kesişim (intersection) tanımı:</b> Her \(p\) elemanı için \(p \in (A \cap B) \iff p \in A \text{ ve } p \in B\).</li>
</ul>

<h4>2. Adım adım kanıt</h4>
<p>\(A\) ve \(B\) iki convex küme olsun. \(A \cap B\) kümesinin de convex olduğunu göstermek için (eğer \(A \cap B = \emptyset\) ise tanım doğrudan sağlanır) \(A \cap B\) içinden keyfi \(x, y\) noktaları ve keyfi \(\lambda \in [0, 1]\) seçelim:</p>
<ol>
  <li><b>Kesişim tanımının (\(\leftarrow\) yönünden) açılması:</b>
  \[x \in (A \cap B) \implies x \in A \ \text{ ve }\ x \in B\]
  \[y \in (A \cap B) \implies y \in A \ \text{ ve }\ y \in B\]</li>
  <li><b>\(A\) kümesinin convexity özelliğinin uygulanması:</b> \(x, y \in A\) ve \(A\) convex olduğundan, her \(\lambda \in [0, 1]\) için:
  \[\lambda x + (1 - \lambda)y \in A\]</li>
  <li><b>\(B\) kümesinin convexity özelliğinin uygulanması:</b> \(x, y \in B\) ve \(B\) convex olduğundan, aynı \(\lambda \in [0, 1]\) için:
  \[\lambda x + (1 - \lambda)y \in B\]</li>
  <li><b>Kesişim tanımının (\(\rightarrow\) yönünden) tekrar uygulanması:</b> \(p = \lambda x + (1 - \lambda)y\) noktası hem \(A\)'nın hem \(B\)'nin elemanı olduğuna göre:
  \[\lambda x + (1 - \lambda)y \in A \ \text{ ve }\ \lambda x + (1 - \lambda)y \in B \implies \lambda x + (1 - \lambda)y \in (A \cap B)\]</li>
</ol>
<div class="box"><b>Sonuç:</b> Keyfi seçilen her \(x, y \in (A \cap B)\) ve her \(\lambda \in [0, 1]\) için doğru parçası üzerindeki \(\lambda x + (1 - \lambda)y\) noktası yine \(A \cap B\) içindedir. Dolayısıyla \(A \cap B\) bir <b>convex set</b>'tir. \(\square\)</div>`,
  },
]);
