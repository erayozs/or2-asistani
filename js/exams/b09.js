/* Çıkmış sorular – batch 09: NLP – Lagrange & KKT */
OR.addExam([
  {
    n: 25,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Giapetto LP – KKT Koşulları ve Dual İlişkisi',
    q: String.raw`<p>Find the KKT conditions for Giapetto problem and discuss their relation to the dual of the Giapetto LP.</p>
\[\begin{aligned}
\max\ z &= 3x_1 + 2x_2 \\
\text{s.t.}\quad 2x_1 + x_2 &\le 100 \\
x_1 + x_2 &\le 80 \\
x_1 &\le 40 \\
x_1 &\ge 0 \\
x_2 &\ge 0
\end{aligned}\]`,
    ans: String.raw`\(x_1^* = 20,\ x_2^* = 60,\ z^* = 180\);\quad \(\lambda_1^* = 1,\ \lambda_2^* = 1,\ \lambda_3^* = 0\ (= y_1^*, y_2^*, y_3^*,\ w^* = 180)\).`,
    sol: String.raw`<h4>1. KKT koşullarının kurulması (notlardaki form)</h4>
<p>Amaç <b>maximize</b> olduğundan ders notlarındaki işaret tablosuna göre \(\le\) kısıtları için \(\lambda_i \ge 0\), \(\ge\) kısıtları için \(\lambda_i \le 0\) alınır. Beş kısıtı şu şekilde numaralandıralım:</p>
<ul>
  <li>\(g_1(x) = 2x_1 + x_2 \le 100\) (\(\lambda_1 \ge 0\)),</li>
  <li>\(g_2(x) = x_1 + x_2 \le 80\) (\(\lambda_2 \ge 0\)),</li>
  <li>\(g_3(x) = x_1 \le 40\) (\(\lambda_3 \ge 0\)),</li>
  <li>\(g_4(x) = x_1 \ge 0\) (\(\lambda_4 \le 0\)),</li>
  <li>\(g_5(x) = x_2 \ge 0\) (\(\lambda_5 \le 0\)).</li>
</ul>
<p>Amaç fonksiyonunun gradient'i \(\nabla f(x) = (3,\, 2)\) ve kısıt gradient'leri sırasıyla \((2,1),\,(1,1),\,(1,0),\,(1,0),\,(0,1)\)'dir. Dört KKT koşulu grubu:</p>
<ol>
  <li><b>Gradient equation</b> (\(\sum_{i=1}^5 \lambda_i \nabla g_i(x) = \nabla f(x)\)):
    \[\begin{aligned}
    2\lambda_1 + \lambda_2 + \lambda_3 + \lambda_4 &= 3 \\
    \lambda_1 + \lambda_2 + \lambda_5 &= 2
    \end{aligned}\]</li>
  <li><b>Complementary slackness</b> (\(\lambda_i [b_i - g_i(x)] = 0\)):
    \[\begin{aligned}
    \lambda_1 (100 - 2x_1 - x_2) &= 0, \qquad \lambda_2 (80 - x_1 - x_2) = 0, \qquad \lambda_3 (40 - x_1) = 0 \\
    \lambda_4 (0 - x_1) &= 0 \iff \lambda_4 x_1 = 0, \qquad \lambda_5 (0 - x_2) = 0 \iff \lambda_5 x_2 = 0
    \end{aligned}\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1, \lambda_2, \lambda_3 \ge 0\) ve \(\lambda_4, \lambda_5 \le 0\).</li>
  <li><b>Primal constraints (feasibility):</b> \(2x_1 + x_2 \le 100\), \(x_1 + x_2 \le 80\), \(x_1 \le 40\), \(x_1 \ge 0\), \(x_2 \ge 0\).</li>
</ol>
<p><em>Not:</em> \(x_1, x_2 \ge 0\) kısıtlarını \(-x_1 \le 0,\ -x_2 \le 0\) yazıp \(\mu_1 = -\lambda_4 \ge 0,\ \mu_2 = -\lambda_5 \ge 0\) almak birebir aynı sistemi verir.</p>

<h4>2. Giapetto LP'sinin duali ve KKT ile ilişkisi</h4>
<p>Giapetto primal LP'sinin dual problemi (dual değişkenler \(y_1, y_2, y_3\)):</p>
\[\begin{aligned}
\min\ w &= 100y_1 + 80y_2 + 40y_3 \\
\text{s.t.}\quad 2y_1 + y_2 + y_3 &\ge 3 \\
y_1 + y_2 &\ge 2 \\
y_1, y_2, y_3 &\ge 0
\end{aligned}\]
<p>KKT sisteminde \(\lambda_4 \le 0\) ve \(\lambda_5 \le 0\) olduğundan \(e_1 = -\lambda_4 \ge 0\) ve \(e_2 = -\lambda_5 \ge 0\) dersek (bunlar dual kısıtların <b>excess/surplus</b> değişkenleridir), gradient denklemleri tam olarak dual kısıtlara dönüşür:</p>
\[\begin{aligned}
2\lambda_1 + \lambda_2 + \lambda_3 - e_1 = 3 &\iff 2\lambda_1 + \lambda_2 + \lambda_3 \ge 3 \\
\lambda_1 + \lambda_2 - e_2 = 2 &\iff \lambda_1 + \lambda_2 \ge 2
\end{aligned}\]
<p>Böylece \(\lambda_1 = y_1,\ \lambda_2 = y_2,\ \lambda_3 = y_3\) (kaynakların <b>shadow price / dual price</b> değerleri) olmak üzere KKT koşulları ile LP dualite koşulları birebir örtüşür:</p>
<table>
  <tr><th>KKT Koşulu</th><th>LP Dualite Karşılığı</th></tr>
  <tr><td>Primal constraints</td><td><b>Primal feasibility</b> (Giapetto kısıtları)</td></tr>
  <tr><td>Gradient eq. + \(\lambda_1,\lambda_2,\lambda_3 \ge 0\), \(\lambda_4,\lambda_5 \le 0\)</td><td><b>Dual feasibility</b> (\(2y_1+y_2+y_3 \ge 3,\ y_1+y_2 \ge 2,\ y_i \ge 0\))</td></tr>
  <tr><td>\(\lambda_1(100-2x_1-x_2)=0,\ \lambda_2(80-x_1-x_2)=0,\ \lambda_3(40-x_1)=0\)</td><td><b>Complementary slackness (1):</b> dual değişken \(\times\) primal slack \(= 0\)</td></tr>
  <tr><td>\(x_1(2\lambda_1+\lambda_2+\lambda_3-3)=0,\ x_2(\lambda_1+\lambda_2-2)=0\)</td><td><b>Complementary slackness (2):</b> primal değişken \(\times\) dual excess \(= 0\)</td></tr>
</table>
<p>LP doğrusal olduğundan bir <b>convex program</b>'dır (amaç concave, tüm kısıtlar doğrusal). Bu nedenle KKT koşulları global optimallik için hem <b>necessary</b> hem <b>sufficient</b>'tir — yani LP'deki Strong Duality / Complementary Slackness optimallik teoremi, KKT teoreminin doğrusal özel halidir.</p>

<h4>3. Optimal çözüm ve Lagrange çarpanları</h4>
<p>İlk iki kısıtın binding (\(2x_1 + x_2 = 100\) ve \(x_1 + x_2 = 80\)), diğerlerinin non-binding olduğu durumda:</p>
<ul>
  <li>\(x_1^* = 20,\ x_2^* = 60 \implies z^* = 3(20) + 2(60) = 180\).</li>
  <li>Kısıt kontrolü: \(x_1^* = 20 < 40\) (slack \(= 20\)), \(x_1^* > 0\), \(x_2^* > 0 \implies\) complementary slackness ile \(\lambda_3^* = 0,\ \lambda_4^* = 0,\ \lambda_5^* = 0\).</li>
  <li>Gradient denklemleri: \(2\lambda_1 + \lambda_2 = 3\) ve \(\lambda_1 + \lambda_2 = 2 \implies \lambda_1^* = 1 \ge 0,\ \lambda_2^* = 1 \ge 0\).</li>
  <li>Dual amaç değeri: \(w^* = 100(1) + 80(1) + 40(0) = 180 = z^*\) (Strong Duality sağlanır).</li>
</ul>
<div class="box"><b>Özet:</b> Giapetto LP'sinin KKT çarpanları \(\lambda_1^* = 1,\ \lambda_2^* = 1,\ \lambda_3^* = 0\), tam olarak dual LP'nin optimal değişkenleri (dual prices) \(y_1^*, y_2^*, y_3^*\)'tür. İlk iki kaynak (finishing ve carpentry) marjinal olarak saat başına 1 birim kâr artırır; talep kısıtı (\(x_1 \le 40\)) binding olmadığından \(\lambda_3^* = 0\)'dır.</div>`
  },
  {
    n: 43,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Kuadratik Minimizasyon (y urs) – KKT',
    q: String.raw`<p>Minimize \(3x^2 + 4xy + 5y^2\) subject to \(x + y \ge 4\) where \(x \ge 0\) and \(y\) is urs.</p>`,
    ans: String.raw`\(x^* = 3,\ y^* = 1,\ z^* = 44\) (\(\lambda_1^* = 22,\ \lambda_2^* = 0\); global minimum).`,
    sol: String.raw`<h4>1. Convexity kontrolü (sufficiency)</h4>
<p>Amaç fonksiyonu \(f(x, y) = 3x^2 + 4xy + 5y^2\)'nin gradient ve Hessian matrisi:</p>
\[\nabla f(x, y) = \begin{bmatrix} 6x + 4y \\ 4x + 10y \end{bmatrix}, \qquad H = \begin{bmatrix} 6 & 4 \\ 4 & 10 \end{bmatrix}\]
<p>Principal minor'lar: 1. mertebe \(6 > 0\) ve \(10 > 0\); 2. mertebe \(\det(H) = 6(10) - 4^2 = 44 > 0\). Dolayısıyla \(H\) positive definite, \(f\) <b>strictly convex</b>'tir. Kısıtlar (\(x + y \ge 4\) ve \(x \ge 0\)) doğrusal olduğundan problem bir <b>convex program</b>'dır ve bulacağımız KKT noktası <b>tek global minimum</b> olacaktır.</p>

<h4>2. KKT koşulları (notlardaki form)</h4>
<p>Amaç <b>minimize</b> ve her iki kısıt \(\ge\) tipindedir (\(y\) urs olduğundan \(y\) için işaret kısıtı yoktur):</p>
<ul>
  <li>\(g_1(x, y) = x + y \ge 4 \implies \lambda_1 \ge 0\),</li>
  <li>\(g_2(x, y) = x \ge 0 \implies \lambda_2 \ge 0\).</li>
</ul>
<ol>
  <li><b>Gradient equation</b> (\(\lambda_1 \nabla g_1 + \lambda_2 \nabla g_2 = \nabla f\)):
    \[\begin{aligned}
    \lambda_1 + \lambda_2 &= 6x + 4y \\
    \lambda_1 &= 4x + 10y
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\lambda_1 (4 - x - y) = 0, \qquad \lambda_2 (0 - x) = 0 \iff \lambda_2 x = 0\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1 \ge 0,\ \lambda_2 \ge 0\).</li>
  <li><b>Primal constraints:</b> \(x + y \ge 4,\ x \ge 0\) (\(y\) urs).</li>
</ol>

<h4>3. Durum analizi (4 durum)</h4>
<table>
  <tr><th>Durum</th><th>Hesaplama</th><th>KKT Kontrolü</th></tr>
  <tr><td><b>Case 1:</b> \(\lambda_1 = 0,\ \lambda_2 = 0\)</td><td>\(6x + 4y = 0,\ 4x + 10y = 0 \implies x = 0,\ y = 0\)</td><td>\(x + y = 0 < 4\) (infeasible) ✗</td></tr>
  <tr><td><b>Case 2:</b> \(\lambda_1 = 0,\ \lambda_2 > 0\) (\(x = 0\))</td><td>\(4(0) + 10y = 0 \implies y = 0\)</td><td>\(x + y = 0 < 4\) (infeasible) ✗</td></tr>
  <tr><td><b>Case 3:</b> \(\lambda_1 > 0\) (\(x + y = 4\)), \(\lambda_2 = 0\)</td><td>\(\lambda_1 = 6x + 4y = 4x + 10y \implies 2x = 6y \implies x = 3y\).<br>\(3y + y = 4 \implies y = 1,\ x = 3\).<br>\(\lambda_1 = 4(3) + 10(1) = 22\).</td><td>\(x = 3 \ge 0,\ x+y = 4 \ge 4\) ✓<br>\(\lambda_1 = 22 \ge 0,\ \lambda_2 = 0 \ge 0\) ✓<br><b>Geçerli KKT noktası!</b></td></tr>
  <tr><td><b>Case 4:</b> \(\lambda_1 > 0\) (\(x + y = 4\)), \(\lambda_2 > 0\) (\(x = 0\))</td><td>\(x = 0 \implies y = 4\).<br>\(\lambda_1 = 4(0) + 10(4) = 40\).<br>\(\lambda_2 = 6(0) + 4(4) - 40 = -24\).</td><td>\(\lambda_2 = -24 < 0\) (\(\lambda_2 \ge 0\) ihlal) ✗</td></tr>
</table>

<h4>4. Optimal amaç değeri</h4>
<p>Case 3 tek KKT noktasıdır ve problem convex program olduğu için global minimumdur:</p>
\[z^* = 3(3)^2 + 4(3)(1) + 5(1)^2 = 27 + 12 + 5 = 44\]
<div class="box"><b>Sonuç:</b> Optimal çözüm \((x^*, y^*) = (3,\, 1)\), \(\lambda_1^* = 22,\ \lambda_2^* = 0\) ve minimum amaç değeri \(z^* = 44\)'tür.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Soruda \(y\) <b>urs</b> verildiği için \(y \ge 0\) kısıtı ve ona ait bir \(\lambda_3\) çarpanı yazılmaz; yalnızca \(x \ge 0\) için \(\lambda_2\) tanımlanır. Ayrıca minimize problemde \(\ge\) kısıtları için \(\lambda_i \ge 0\) olduğuna dikkat edin.</div>`
  },
  {
    n: 60,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Grafik Destekli KKT – En Kısa Mesafe (min x²+y²)',
    q: String.raw`<p>Solve the following optimization problem by using KKT optimality conditions. <em>(Hint: draw the feasible region and identify the active (binding, satisfied with equality) constraint(s) at the optimal point)</em></p>
\[\begin{aligned}
\min\quad & x^2 + y^2 \\
\text{s.t.}\quad & x + y \le 4 \\
& 3x + y \ge 3 \\
& -x + y \ge -2 \\
& y \le 2 \\
& y \ge 0
\end{aligned}\]`,
    ans: String.raw`\(x^* = 0.90,\ y^* = 0.30,\ z^* = 0.90\) (yalnızca \(3x + y \ge 3\) aktif, \(\lambda_2^* = 0.60\), diğer \(\lambda_i^* = 0\)).`,
    sol: String.raw`<h4>1. Grafiksel analiz ve aktif kısıtın belirlenmesi</h4>
<p>Beş doğrusal kısıtın oluşturduğu feasible bölge, köşeleri \((1, 0)\), \((2, 0)\), \((3, 1)\), \((2, 2)\) ve \((0.33, 2)\) olan konveks bir beşgendir. Amaç fonksiyonu \(f(x, y) = x^2 + y^2\), noktanın orijine \((0, 0)\) olan uzaklığının karesidir; eş-değer eğrileri (isocontour'lar) orijin merkezli çemberlerdir.</p>
<svg viewBox="0 0 320 230" style="max-width:340px;width:100%;display:block;margin:8px auto" role="img" aria-label="Feasible region and optimal circle for Q60">
  <line x1="35" y1="195" x2="300" y2="195" stroke="currentColor" stroke-width="1"/>
  <line x1="35" y1="195" x2="35" y2="15" stroke="currentColor" stroke-width="1"/>
  <text x="304" y="198" font-size="11" fill="currentColor">x</text>
  <text x="30" y="12" font-size="11" fill="currentColor">y</text>
  <line x1="105" y1="195" x2="105" y2="200" stroke="currentColor"/><text x="105" y="212" font-size="10" text-anchor="middle" fill="currentColor">1</text>
  <line x1="175" y1="195" x2="175" y2="200" stroke="currentColor"/><text x="175" y="212" font-size="10" text-anchor="middle" fill="currentColor">2</text>
  <line x1="245" y1="195" x2="245" y2="200" stroke="currentColor"/><text x="245" y="212" font-size="10" text-anchor="middle" fill="currentColor">3</text>
  <line x1="30" y1="125" x2="35" y2="125" stroke="currentColor"/><text x="24" y="129" font-size="10" text-anchor="end" fill="currentColor">1</text>
  <line x1="30" y1="55" x2="35" y2="55" stroke="currentColor"/><text x="24" y="59" font-size="10" text-anchor="end" fill="currentColor">2</text>
  <polygon points="105,195 175,195 245,125 175,55 58.3,55" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.6"/>
  <circle cx="35" cy="195" r="66.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 3"/>
  <line x1="35" y1="195" x2="98" y2="174" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2"/>
  <circle cx="98" cy="174" r="3.8" fill="currentColor"/>
  <text x="106" y="170" font-size="10" fill="currentColor">(0.90, 0.30)</text>
  <text x="72" y="102" font-size="9.5" fill="currentColor">3x+y=3</text>
  <text x="214" y="82" font-size="9.5" fill="currentColor">x+y=4</text>
  <text x="120" y="48" font-size="9.5" fill="currentColor">y=2</text>
  <text x="218" y="168" font-size="9.5" fill="currentColor">-x+y=-2</text>
</svg>
<p>Orijinden başlayarak çemberi büyüttüğümüzde feasible bölgeye <b>ilk olarak</b> \(3x + y = 3\) kenarının iç kısmında teğet olur. Yani optimal noktada <b>yalnızca 2. kısıt (\(3x + y \ge 3\)) aktif (binding)</b>, diğer dört kısıt inaktiftir.</p>

<h4>2. KKT koşulları (notlardaki form)</h4>
<p>Amaç <b>minimize</b> olduğundan işaret tablosuna göre \(\le\) kısıtları için \(\lambda_i \le 0\), \(\ge\) kısıtları için \(\lambda_i \ge 0\) alınır:</p>
<ul>
  <li>\(g_1: x + y \le 4\) (\(\lambda_1 \le 0\)),</li>
  <li>\(g_2: 3x + y \ge 3\) (\(\lambda_2 \ge 0\)),</li>
  <li>\(g_3: -x + y \ge -2\) (\(\lambda_3 \ge 0\)),</li>
  <li>\(g_4: y \le 2\) (\(\lambda_4 \le 0\)),</li>
  <li>\(g_5: y \ge 0\) (\(\lambda_5 \ge 0\)).</li>
</ul>
<ol>
  <li><b>Gradient equation</b> (\(\sum_{i=1}^5 \lambda_i \nabla g_i = \nabla f = (2x, 2y)\)):
    \[\begin{aligned}
    \lambda_1 + 3\lambda_2 - \lambda_3 &= 2x \\
    \lambda_1 + \lambda_2 + \lambda_3 + \lambda_4 + \lambda_5 &= 2y
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\begin{aligned}
    \lambda_1(4 - x - y) &= 0, & \lambda_2(3 - 3x - y) &= 0, & \lambda_3(-2 + x - y) &= 0 \\
    \lambda_4(2 - y) &= 0, & \lambda_5(0 - y) &= 0
    \end{aligned}\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1, \lambda_4 \le 0\); \(\lambda_2, \lambda_3, \lambda_5 \ge 0\).</li>
  <li><b>Primal constraints:</b> Yukarıdaki beş doğrusal eşitsizlik.</li>
</ol>

<h4>3. KKT çözümü (2. kısıt aktif)</h4>
<p>Grafiksel ipucuna göre 1., 3., 4. ve 5. kısıtlar inaktif olduğundan complementary slackness gereği \(\lambda_1 = \lambda_3 = \lambda_4 = \lambda_5 = 0\) alınır; 2. kısıt aktiftir (\(3x + y = 3\)):</p>
<ul>
  <li>Gradient denklemlerinden: \(3\lambda_2 = 2x \implies x = 1.50\,\lambda_2\) ve \(\lambda_2 = 2y \implies y = 0.50\,\lambda_2\).</li>
  <li>Aktif kısıta yerleştirirsek:
    \[3(1.50\,\lambda_2) + 0.50\,\lambda_2 = 3 \implies 5\lambda_2 = 3 \implies \lambda_2 = 0.60\]</li>
  <li>Buradan \(x = 1.50(0.60) = 0.90\) ve \(y = 0.50(0.60) = 0.30\) bulunur.</li>
</ul>

<h4>4. KKT ve global optimallik doğrulaması</h4>
<ul>
  <li><b>Sign restrictions:</b> \(\lambda_2 = 0.60 \ge 0\) ✓; diğerleri \(0\) ✓.</li>
  <li><b>Primal feasibility (tüm kısıtlar):</b>
    \(x + y = 1.20 < 4\) ✓, \(3x + y = 3.00 \ge 3\) ✓ (binding), \(-x + y = -0.60 > -2\) ✓, \(y = 0.30 < 2\) ✓, \(y = 0.30 > 0\) ✓.</li>
  <li><b>Sufficiency (global minimum):</b> \(f(x, y) = x^2 + y^2\)'nin Hessian'ı \(H = \begin{bmatrix} 2 & 0 \\ 0 & 2 \end{bmatrix}\) positive definite \(\implies f\) strictly convex; tüm kısıtlar doğrusal \(\implies\) <b>convex program</b>. Dolayısıyla bulunan tek KKT noktası <b>global minimum</b>dur.</li>
</ul>
<p>Optimal amaç değeri: \(z^* = 0.90^2 + 0.30^2 = 0.81 + 0.09 = 0.90\).</p>
<div class="box"><b>Sonuç:</b> \((x^*, y^*) = (0.90,\, 0.30)\), \(\lambda_2^* = 0.60\), \(\lambda_1^* = \lambda_3^* = \lambda_4^* = \lambda_5^* = 0\), global minimum \(z^* = 0.90\). (Not: Köşe noktası \((1, 0)\)'da \(z = 1.00 > 0.90\) olduğu için optimum bir köşe noktası değildir.)</div>`
  },
  {
    n: 77,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Convex Olmayan Max NLP – KKT, Yeterlilik ve Yerel Max',
    q: String.raw`<p>Consider the following nonlinear programming model;</p>
\[\begin{aligned}
\max\quad & 4x_1^2 + x_2^2 \\
\text{s.t.}\quad & x_2 \ge 3x_1 \\
& x_1^2 + 3x_2 \le 3 \\
& x_1 + x_2 \le 1 \\
& 4x_1 - x_2 \le 2 \\
& x_1 \ge 0
\end{aligned}\]
<ol type="a">
  <li>Write the Karush-Khun-Tucker (KKT) Optimality Conditions.</li>
  <li>Is this KKT Conditions are sufficient for optimality of the given problem?</li>
  <li>Analyze the existence of a local maximum given that the first and the third constraints are binding (use KKT conditions).</li>
</ol>`,
    ans: String.raw`(b) Hayır (amaç strictly convex, concave değil \(\implies\) convex program değil); (c) \((x_1, x_2) = (0.25, 0.75)\), \(\lambda_1 = 0.125,\ \lambda_3 = 1.625,\ \lambda_2 = \lambda_4 = \lambda_5 = 0\) bir KKT noktası ve <b>strict local maximum</b>dur (\(z = 0.8125\); global max değildir).`,
    sol: String.raw`<h4>(a) KKT optimallik koşulları</h4>
<p>Tüm değişkenleri sol tarafa alarak kısıtları <b>maximize</b> problemi için standart \(\le\) biçiminde yazalım (böylece tüm çarpanlar \(\lambda_i \ge 0\) olur):</p>
<ul>
  <li>(1) \(g_1(x) = 3x_1 - x_2 \le 0\) (\(\lambda_1 \ge 0\)),</li>
  <li>(2) \(g_2(x) = x_1^2 + 3x_2 \le 3\) (\(\lambda_2 \ge 0\)),</li>
  <li>(3) \(g_3(x) = x_1 + x_2 \le 1\) (\(\lambda_3 \ge 0\)),</li>
  <li>(4) \(g_4(x) = 4x_1 - x_2 \le 2\) (\(\lambda_4 \ge 0\)),</li>
  <li>(5) \(g_5(x) = -x_1 \le 0\) (\(\lambda_5 \ge 0\)).</li>
</ul>
<p>Amaç gradient'i \(\nabla f = (8x_1,\ 2x_2)\), kısıt gradient'leri \(\nabla g_1 = (3,-1)\), \(\nabla g_2 = (2x_1, 3)\), \(\nabla g_3 = (1,1)\), \(\nabla g_4 = (4,-1)\), \(\nabla g_5 = (-1,0)\).</p>
<ol>
  <li><b>Gradient equation</b> (\(\sum_{i=1}^5 \lambda_i \nabla g_i = \nabla f\)):
    \[\begin{aligned}
    3\lambda_1 + 2x_1\lambda_2 + \lambda_3 + 4\lambda_4 - \lambda_5 &= 8x_1 \\
    -\lambda_1 + 3\lambda_2 + \lambda_3 - \lambda_4 &= 2x_2
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\begin{aligned}
    \lambda_1 (x_2 - 3x_1) &= 0, & \lambda_2 (3 - x_1^2 - 3x_2) &= 0, & \lambda_3 (1 - x_1 - x_2) &= 0 \\
    \lambda_4 (2 - 4x_1 + x_2) &= 0, & \lambda_5 x_1 &= 0
    \end{aligned}\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1, \lambda_2, \lambda_3, \lambda_4, \lambda_5 \ge 0\).</li>
  <li><b>Primal constraints:</b> \(3x_1 - x_2 \le 0\), \(x_1^2 + 3x_2 \le 3\), \(x_1 + x_2 \le 1\), \(4x_1 - x_2 \le 2\), \(x_1 \ge 0\).</li>
</ol>
<p><em>Not:</em> 1. kısıt \(-3x_1 + x_2 \ge 0\) (\(\tilde{\lambda}_1 \le 0\)) ve 5. kısıt \(x_1 \ge 0\) (\(\tilde{\lambda}_5 \le 0\)) biçiminde bırakılsaydı \(\tilde{\lambda}_1 = -\lambda_1,\ \tilde{\lambda}_5 = -\lambda_5\) olur ve eşdeğer sistem elde edilirdi.</p>

<h4>(b) KKT koşulları optimallik için yeterli (sufficient) midir?</h4>
<p>KKT koşullarının global optimallik için yeterli olması, problemin bir <b>convex program</b> olmasına bağlıdır (max problemde: amaç fonksiyonu <b>concave</b>, \(\le\) kısıtların sol tarafları \(g_i\) <b>convex</b> olmalıdır):</p>
<ul>
  <li><b>Amaç fonksiyonu</b> \(f(x_1, x_2) = 4x_1^2 + x_2^2\): Hessian matrisi
    \[H_f = \begin{bmatrix} 8 & 0 \\ 0 & 2 \end{bmatrix}\]
    1. principal minor'lar \(8 > 0\), \(2 > 0\) ve 2. principal minor \(\det(H_f) = 16 > 0 \implies H_f\) positive definite \(\implies f\) <b>strictly convex</b>'tir (concave <b>değildir</b>).</li>
  <li><b>Kısıtlar:</b> (1), (3), (4), (5) doğrusal olduğundan hem convex hem concave'dir. (2) numaralı kısıt için \(g_2(x_1, x_2) = x_1^2 + 3x_2\)'nin Hessian'ı \(H_{g_2} = \begin{bmatrix} 2 & 0 \\ 0 & 0 \end{bmatrix}\); tüm principal minor'ları \(2, 0, 0 \ge 0 \implies g_2\) <b>convex</b>'tir. Dolayısıyla feasible region convex'tir.</li>
</ul>
<div class="box"><b>(b) Sonuç:</b> Feasible bölge convex olmasına rağmen, maksimize edilen amaç fonksiyonu \(f\) concave değil <b>strictly convex</b> olduğundan model bir <b>convex program değildir</b>. Bu nedenle KKT koşulları optimallik için <b>yeterli (sufficient) değildir</b> (bir KKT noktası global max olmak zorunda değildir).</div>

<h4>(c) 1. ve 3. kısıtların binding olduğu durumda yerel maksimum analizi</h4>
<p>1. ve 3. kısıtlar eşitlikle sağlansın:</p>
\[\begin{cases} 3x_1 - x_2 = 0 \\ x_1 + x_2 = 1 \end{cases} \implies 4x_1 = 1 \implies x_1 = 0.25,\quad x_2 = 0.75\]
<p>Diğer kısıtların \((0.25,\, 0.75)\) noktasındaki kontrolü:</p>
<ul>
  <li>(2) \(x_1^2 + 3x_2 = 0.25^2 + 3(0.75) = 0.0625 + 2.25 = 2.3125 < 3\) (strictly inactive \(\implies \lambda_2 = 0\)),</li>
  <li>(4) \(4x_1 - x_2 = 4(0.25) - 0.75 = 0.25 < 2\) (strictly inactive \(\implies \lambda_4 = 0\)),</li>
  <li>(5) \(x_1 = 0.25 > 0\) (strictly inactive \(\implies \lambda_5 = 0\)).</li>
</ul>
<p>Nokta primal feasible'dır. Complementary slackness'ten \(\lambda_2 = \lambda_4 = \lambda_5 = 0\) konulduğunda gradient denklemleri:</p>
\[\begin{aligned}
3\lambda_1 + \lambda_3 &= 8(0.25) = 2.00 \\
-\lambda_1 + \lambda_3 &= 2(0.75) = 1.50
\end{aligned}\]
<p>İlk denklemden ikinciyi çıkarırsak \(4\lambda_1 = 0.50 \implies \lambda_1 = 0.125 \ge 0\) ve \(\lambda_3 = 1.50 + 0.125 = 1.625 \ge 0\). İşaret kısıtları sağlandığından \((0.25,\, 0.75)\) bir <b>KKT noktasıdır</b> (\(z = 4(0.25)^2 + 0.75^2 = 0.25 + 0.5625 = 0.8125\)).</p>
<p><b>Gerçekten local maximum mu?</b> (b) şıkkı gereği KKT tek başına global max garantilemez; ancak bu nokta \(\mathbb{R}^2\)'de iki lineer bağımsız aktif kısıtın (\(\nabla g_1 = (3,-1)\) ve \(\nabla g_3 = (1,1)\)) kesişim köşesidir ve her iki çarpan da kesin pozitiftir (\(\lambda_1 = 0.125 > 0,\ \lambda_3 = 1.625 > 0\)). Bu köşeden feasible bölgeye doğru atılan her sıfırdan farklı küçük yön \(d = (d_1, d_2)\) için \(3d_1 - d_2 \le 0\) ve \(d_1 + d_2 \le 0\) (en az biri kesin negatif) olduğundan yönlü türev:</p>
\[\nabla f(0.25, 0.75) \cdot d = \lambda_1(3d_1 - d_2) + \lambda_3(d_1 + d_2) < 0\]
<p>Her feasible yönde amaç fonksiyonu kesin olarak azaldığından \((0.25,\, 0.75)\) <b>kesin bir local maximum</b>dur (\(z = 0.8125\)). Ancak <b>global maximum değildir</b>: örneğin feasible köşe \((0,\, 1)\)'de \(z = 4(0)^2 + 1^2 = 1.00 > 0.8125\)'tir.</p>
<div class="warnbox"><b>Sınav tuzağı:</b> Amaç fonksiyonu convex olduğundan (maximize edilirken!) "KKT yeterli değil, demek ki local max olamaz" demek yanlıştır. KKT noktası local maximum olabilir — fakat global maximum garantisi vermez.</div>`
  },
  {
    n: 87,
    topic: 'nlp-con',
    ref: ['4.7.1'],
    title: 'Lagrange Çarpanları – Elipsoid Üzerinde Doğrusal Fonksiyon',
    q: String.raw`<p>Considers the following function;</p>
\[f(x, y, z) = x + y + 2z\]
<p>on the surface \(x^2 + 2y^2 + z^2 = 3\).</p>
<ol type="a">
  <li>Use Lagrange multipliers to find all the critical values (stationary points) of \(f\) on the given surface.</li>
  <li>Determine the maxima and minima of \(f\) on the given surface by evaluating \(f\) at the critical values.</li>
</ol>`,
    ans: String.raw`Kritik noktalar: \(\pm(0.74,\ 0.37,\ 1.48)\); max \(f \approx 4.06\) (\(\sqrt{16.5}\)), min \(f \approx -4.06\) (\(-\sqrt{16.5}\)).`,
    sol: String.raw`<h4>(a) Lagrangian fonksiyonu ve kritik (stationary) noktalar</h4>
<p>Eşitlik kısıtı \(g(x, y, z) = x^2 + 2y^2 + z^2 = 3\) olduğundan ders notlarındaki Lagrangian fonksiyonu:</p>
\[L(x, y, z, \lambda) = x + y + 2z + \lambda(3 - x^2 - 2y^2 - z^2)\]
<p>Kısmi türevleri sıfıra eşitleyelim (\(\nabla L = 0\)):</p>
\[\begin{aligned}
\frac{\partial L}{\partial x} &= 1 - 2\lambda x = 0 \implies x = \frac{1}{2\lambda} \\
\frac{\partial L}{\partial y} &= 1 - 4\lambda y = 0 \implies y = \frac{1}{4\lambda} \\
\frac{\partial L}{\partial z} &= 2 - 2\lambda z = 0 \implies z = \frac{1}{\lambda} \\
\frac{\partial L}{\partial \lambda} &= 3 - x^2 - 2y^2 - z^2 = 0
\end{aligned}\]
<p>(\(\lambda = 0\) ilk denklemi \(1 = 0\) yapacağından imkânsızdır; dolayısıyla \(\lambda \ne 0\).) Bulduğumuz \(x, y, z\) ifadelerini kısıt denklemine yerleştirelim:</p>
\[\left(\frac{1}{2\lambda}\right)^2 + 2\left(\frac{1}{4\lambda}\right)^2 + \left(\frac{1}{\lambda}\right)^2 = 3\]
\[\frac{0.25 + 0.125 + 1}{\lambda^2} = 3 \implies \frac{1.375}{\lambda^2} = 3 \implies \lambda^2 = 1.375 / 3 \approx 0.4583\]
<p>Karekök alırsak iki \(\lambda\) değeri elde edilir (\(\lambda = \pm\sqrt{1.375/3} \approx \pm 0.6770\)):</p>
<ul>
  <li><b>1. Kritik Nokta (\(\lambda_1 \approx 0.6770\)):</b>
    \[x_1 = 1 / [2(0.6770)] \approx 0.74\ (0.7385), \quad y_1 = 1 / [4(0.6770)] \approx 0.37\ (0.3693), \quad z_1 = 1 / 0.6770 \approx 1.48\ (1.4771)\]</li>
  <li><b>2. Kritik Nokta (\(\lambda_2 \approx -0.6770\)):</b>
    \[x_2 \approx -0.74\ (-0.7385), \quad y_2 \approx -0.37\ (-0.3693), \quad z_2 \approx -1.48\ (-1.4771)\]</li>
</ul>
<p><em>Kontrol:</em> \(0.7385^2 + 2(0.3693)^2 + 1.4771^2 = 0.5454 + 0.2728 + 2.1818 = 3.00\) ✓.</p>

<h4>(b) Kritik noktalarda \(f\) değerleri, maksimum ve minimum</h4>
<p>Her iki kritik noktada amaç fonksiyonunu hesaplayalım (kesin değer \(f = \frac{0.50 + 0.25 + 2}{\lambda} = \frac{2.75}{\lambda} = \pm\sqrt{16.5}\)):</p>
<table>
  <tr><th>Kritik Nokta \((x, y, z)\)</th><th>\(\lambda\)</th><th>\(f(x, y, z) = x + y + 2z\)</th><th>Sınıflandırma</th></tr>
  <tr><td>\((0.74,\ 0.37,\ 1.48)\)</td><td>\(+0.6770\)</td><td>\(0.7385 + 0.3693 + 2(1.4771) \approx \mathbf{+4.06}\) (\(\sqrt{16.5}\))</td><td><b>Global Maximum</b></td></tr>
  <tr><td>\((-0.74,\ -0.37,\ -1.48)\)</td><td>\(-0.6770\)</td><td>\(-0.7385 - 0.3693 + 2(-1.4771) \approx \mathbf{-4.06}\) (\(-\sqrt{16.5}\))</td><td><b>Global Minimum</b></td></tr>
</table>
<p>Kısıt yüzeyi \(x^2 + 2y^2 + z^2 = 3\) kapalı ve sınırlı (compact) bir elipsoid, \(f\) sürekli bir fonksiyon ve yüzeyde \(\nabla g = (2x, 4y, 2z) \ne (0,0,0)\) olduğundan bu iki nokta kesinlikle elipsoid üzerindeki <b>global maximum</b> ve <b>global minimum</b>dur.</p>
<div class="box"><b>Sonuç:</b> Maksimum değer \(f_{\max} = \sqrt{16.5} \approx 4.06\) değeri \((0.74,\ 0.37,\ 1.48)\) noktasında; minimum değer \(f_{\min} = -\sqrt{16.5} \approx -4.06\) değeri \((-0.74,\ -0.37,\ -1.48)\) noktasında elde edilir.</div>`
  },
  {
    n: 94,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Kesirli Amaçlı Min NLP – KKT ve İç Nokta Analizi',
    q: String.raw`<p>Consider the following problem.</p>
\[\begin{aligned}
\min\ Z &= \frac{50}{x} + \frac{20}{y} + xy \\
\text{s.t.}\quad x &\ge 1,\quad y \ge 1
\end{aligned}\]
<ol type="a">
  <li>Write down the Kuhn-Tucker conditions for the problem.</li>
  <li>Is there any KKT point where both of the constraints are not binding? <em>(hint: if both constraints are not binding then \(x > 1\) and \(y > 1\))</em></li>
</ol>`,
    ans: String.raw`Evet: \((x, y) = (5,\, 2)\), \(\lambda_1 = \lambda_2 = 0\), \(Z = 30\) (her iki kısıt non-binding, \(5 > 1,\ 2 > 1\)).`,
    sol: String.raw`<h4>(a) KKT (Kuhn-Tucker) koşulları</h4>
<p>Amaç fonksiyonu <b>minimize</b> ve her iki kısıt \(\ge\) tipindedir (\(g_1(x,y) = x \ge 1\), \(g_2(x,y) = y \ge 1\)). Ders notlarındaki tabloya göre \(\lambda_1 \ge 0\) ve \(\lambda_2 \ge 0\)'dır. Amaç fonksiyonunun kısmi türevleri:</p>
\[\frac{\partial Z}{\partial x} = -\frac{50}{x^2} + y, \qquad \frac{\partial Z}{\partial y} = -\frac{20}{y^2} + x\]
<ol>
  <li><b>Gradient equation</b> (\(\lambda_1 \nabla g_1 + \lambda_2 \nabla g_2 = \nabla Z\)):
    \[\begin{aligned}
    \lambda_1 &= -\frac{50}{x^2} + y \\
    \lambda_2 &= -\frac{20}{y^2} + x
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\lambda_1 (1 - x) = 0, \qquad \lambda_2 (1 - y) = 0\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1 \ge 0,\ \lambda_2 \ge 0\).</li>
  <li><b>Primal constraints:</b> \(x \ge 1,\ y \ge 1\).</li>
</ol>

<h4>(b) Her iki kısıtın da non-binding olduğu KKT noktası var mı?</h4>
<p>Her iki kısıt non-binding ise \(x > 1\) ve \(y > 1\)'dir. Complementary slackness gereği \(1 - x \ne 0\) ve \(1 - y \ne 0\) olduğundan:</p>
\[\lambda_1 = 0 \quad \text{ve} \quad \lambda_2 = 0\]
<p>Gradient denklemlerinde \(\lambda_1 = \lambda_2 = 0\) yazalım:</p>
\[\begin{cases}
-\dfrac{50}{x^2} + y = 0 \implies y = \dfrac{50}{x^2} \\
-\dfrac{20}{y^2} + x = 0 \implies x = \dfrac{20}{y^2}
\end{cases}\]
<p>Birinci denklemden \(y = \frac{50}{x^2}\) ifadesini ikincisinde yerine koyalım:</p>
\[x = \frac{20}{(50/x^2)^2} = \frac{20x^4}{2500} = 0.008\,x^4\]
<p>\(x > 1 > 0\) olduğundan her iki tarafı \(x\)'e bölebiliriz:</p>
\[0.008\,x^3 = 1 \implies x^3 = 125 \implies x = 5\]
<p>Buradan:</p>
\[y = 50 / 5^2 = 50 / 25 = 2\]
<p><b>KKT doğrulaması:</b></p>
<ul>
  <li>Primal kısıtlar (strictly non-binding): \(x = 5 > 1\) ✓, \(y = 2 > 1\) ✓.</li>
  <li>İşaret kısıtları: \(\lambda_1 = 0 \ge 0\) ✓, \(\lambda_2 = 0 \ge 0\) ✓.</li>
  <li>Complementary slackness: \(0(1 - 5) = 0\) ✓, \(0(1 - 2) = 0\) ✓.</li>
  <li>Amaç değeri: \(Z(5, 2) = 50 / 5 + 20 / 2 + (5)(2) = 10 + 10 + 10 = 30\).</li>
</ul>
<p><em>Ek doğrulama (yerel minimum testi):</em> \((5, 2)\) noktasında Hessian matrisi</p>
\[H(x, y) = \begin{bmatrix} 100/x^3 & 1 \\ 1 & 40/y^3 \end{bmatrix} \implies H(5, 2) = \begin{bmatrix} 0.80 & 1 \\ 1 & 5.00 \end{bmatrix}\]
<p>Principal minor'lar \(0.80 > 0\), \(5.00 > 0\) ve \(\det H(5,2) = 4.00 - 1 = 3.00 > 0 \implies\) positive definite olduğundan \((5, 2)\) bir <b>local minimum</b>dur (hatta sınırdaki durumlar \(\lambda_i < 0\) verdiğinden bölgedeki tek KKT noktasıdır).</p>
<div class="box"><b>Sonuç:</b> <b>Evet</b>, her iki kısıtın da non-binding olduğu bir KKT noktası vardır: \((x, y) = (5,\, 2)\), \(\lambda_1 = \lambda_2 = 0\) ve \(Z = 30\).</div>`
  },
  {
    n: 101,
    topic: 'nlp-con',
    ref: ['4.7.1'],
    title: 'İki Fabrika Üretim Maliyeti – Lagrange Çarpanları',
    q: String.raw`<p>A firm manufactures a commodity at two different factories. The total cost of manufacturing depends on the quantities, \(q_1\) and \(q_2\), supplied by each factory, and is expressed by the joint cost function,</p>
\[C = f(q_1, q_2) = 2q_1^2 + q_1 q_2 + q_2^2 + 500\]
<p>The company's objective is to produce 200 units, while minimizing production costs. Solve the related NLP to find how many units will be supplied by each factory.</p>`,
    ans: String.raw`\(q_1^* = 50\) birim, \(q_2^* = 150\) birim, \(\lambda^* = 350\), minimum maliyet \(C^* = 35500\).`,
    sol: String.raw`<h4>1. Eşitlik kısıtlı NLP modeli</h4>
<p>Toplam üretim 200 birim olacağından model:</p>
\[\begin{aligned}
\min\ C &= 2q_1^2 + q_1 q_2 + q_2^2 + 500 \\
\text{s.t.}\quad q_1 + q_2 &= 200
\end{aligned}\]

<h4>2. Lagrangian fonksiyonu ve stationary point koşulları</h4>
<p>Notlardaki \(L(q, \lambda) = f(q) + \lambda [b - g(q)]\) biçimiyle:</p>
\[L(q_1, q_2, \lambda) = 2q_1^2 + q_1 q_2 + q_2^2 + 500 + \lambda(200 - q_1 - q_2)\]
<p>Kısmi türevleri sıfıra eşitleyelim:</p>
\[\begin{aligned}
\frac{\partial L}{\partial q_1} &= 4q_1 + q_2 - \lambda = 0 \implies \lambda = 4q_1 + q_2 \\
\frac{\partial L}{\partial q_2} &= q_1 + 2q_2 - \lambda = 0 \implies \lambda = q_1 + 2q_2 \\
\frac{\partial L}{\partial \lambda} &= 200 - q_1 - q_2 = 0 \implies q_1 + q_2 = 200
\end{aligned}\]
<p>İlk iki denklemden \(\lambda\)'ları eşitleyelim:</p>
\[4q_1 + q_2 = q_1 + 2q_2 \implies 3q_1 = q_2\]
<p>Kısıt denkleminde \(q_2 = 3q_1\) yazarsak:</p>
\[q_1 + 3q_1 = 200 \implies 4q_1 = 200 \implies q_1^* = 50, \qquad q_2^* = 150\]
<p>Lagrange çarpanı (marjinal üretim maliyeti): \(\lambda^* = 4(50) + 150 = 350\) (kontrol: \(50 + 2(150) = 350\) ✓). Üretim miktarları doğal olarak \(q_1^*, q_2^* \ge 0\) koşulunu da sağlar.</p>

<h4>3. Global optimallik (convexity) ve toplam maliyet</h4>
<p>Amaç fonksiyonunun Hessian matrisi:</p>
\[H = \begin{bmatrix} 4 & 1 \\ 1 & 2 \end{bmatrix}\]
<p>1. principal minor'lar \(4 > 0\), \(2 > 0\) ve 2. principal minor \(\det(H) = 4(2) - 1^2 = 7 > 0 \implies H\) positive definite \(\implies C(q_1, q_2)\) <b>strictly convex</b>'tir. Kısıt doğrusal olduğundan bulunan stationary point <b>tek global minimum</b>dur.</p>
<p>Minimum toplam maliyet:</p>
\[C^* = 2(50)^2 + (50)(150) + (150)^2 + 500 = 5000 + 7500 + 22500 + 500 = 35500\]
<div class="box"><b>Sonuç:</b> 1. fabrikadan <b>50 birim</b>, 2. fabrikadan <b>150 birim</b> üretilmelidir. Minimum toplam maliyet \(C^* = 35500\) (ve 201. birimin yaklaşık marjinal maliyeti \(\lambda^* = 350\)) olur.</div>`
  },
  {
    n: 107,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Reklam Kampanyası QP – KKT ve İç Nokta Çözümü',
    q: String.raw`<p>Jim Matthews, Vice-President for Marketing at J.R. Nickel Company, is determining the levels \(x_1\) and \(x_2\) of advertising campaigns for two unrelated products that share two limited resources (\(4x_1 + x_2 \le 20\) and \(x_1 + 4x_2 \le 21\)). Accounting for diminishing returns, net profits (in millions of dollars) from products 1 and 2 are estimated as \(3x_1 - (x_1 - 1)^2\) and \(3x_2 - (x_2 - 2)^2\), leading to the following quadratic programming model:</p>
\[\begin{aligned}
\max\ Z &= 3x_1 - (x_1 - 1)^2 + 3x_2 - (x_2 - 2)^2 \\
\text{s.t.}\quad 4x_1 + x_2 &\le 20 \\
x_1 + 4x_2 &\le 21 \\
x_1 \ge 0,\quad x_2 &\ge 0
\end{aligned}\]
<ol type="a">
  <li>Give the KKT conditions for this problem.</li>
  <li>You are given the information that the optimal solution does not lie on the boundary of the feasible region. Use this information to derive the optimal solution from the KKT conditions.</li>
  <li>Give an interpretation of optimal values of Lagrange multipliers related to the resource constraints (\(\lambda_1\) and \(\lambda_2\)) that might be useful to Jim Matthews.</li>
</ol>`,
    ans: String.raw`(b) \(x_1^* = 2.50,\ x_2^* = 3.50,\ Z^* = 13.50\) milyon $; (c) \(\lambda_1^* = \lambda_2^* = 0\) (her iki kaynakta atıl kapasite vardır, ek kaynağın marjinal kâr katkısı sıfırdır).`,
    sol: String.raw`<h4>(a) KKT koşulları (notlardaki form)</h4>
<p>Amaç fonksiyonunu açıp kısmi türevlerini alalım:</p>
\[\frac{\partial Z}{\partial x_1} = 3 - 2(x_1 - 1) = 5 - 2x_1, \qquad \frac{\partial Z}{\partial x_2} = 3 - 2(x_2 - 2) = 7 - 2x_2\]
<p>Amaç <b>maximize</b> olduğu için kısıtları \(\le\) biçiminde yazarak tüm çarpanları \(\ge 0\) tutalım (veya \(x_1, x_2 \ge 0\) için \(\lambda_3, \lambda_4 \le 0\) yazılabilir; aşağıda \(-x_1 \le 0,\ -x_2 \le 0\) ile \(\lambda_3, \lambda_4 \ge 0\) kullanılmıştır):</p>
<ul>
  <li>(1) \(4x_1 + x_2 \le 20\) (\(\lambda_1 \ge 0\)),</li>
  <li>(2) \(x_1 + 4x_2 \le 21\) (\(\lambda_2 \ge 0\)),</li>
  <li>(3) \(-x_1 \le 0\) (\(\lambda_3 \ge 0\)),</li>
  <li>(4) \(-x_2 \le 0\) (\(\lambda_4 \ge 0\)).</li>
</ul>
<ol>
  <li><b>Gradient equation</b> (\(\sum_{i=1}^4 \lambda_i \nabla g_i = \nabla Z\)):
    \[\begin{aligned}
    4\lambda_1 + \lambda_2 - \lambda_3 &= 5 - 2x_1 \\
    \lambda_1 + 4\lambda_2 - \lambda_4 &= 7 - 2x_2
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\begin{aligned}
    \lambda_1 (20 - 4x_1 - x_2) &= 0, & \lambda_2 (21 - x_1 - 4x_2) &= 0 \\
    \lambda_3 x_1 &= 0, & \lambda_4 x_2 &= 0
    \end{aligned}\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1, \lambda_2, \lambda_3, \lambda_4 \ge 0\).</li>
  <li><b>Primal constraints:</b> \(4x_1 + x_2 \le 20\), \(x_1 + 4x_2 \le 21\), \(x_1 \ge 0\), \(x_2 \ge 0\).</li>
</ol>

<h4>(b) İç nokta bilgisiyle optimal çözüm</h4>
<p>Optimal çözüm feasible bölgenin sınırında (boundary) değilse, <b>hiçbir kısıt binding değildir</b> (yani dört eşitsizlik de kesin olarak sağlanır: \(4x_1 + x_2 < 20\), \(x_1 + 4x_2 < 21\), \(x_1 > 0\), \(x_2 > 0\)).</p>
<p>Complementary slackness gereği dört çarpanın tamamı sıfır olur:</p>
\[\lambda_1 = \lambda_2 = \lambda_3 = \lambda_4 = 0\]
<p>Gradient denklemlerine yerleştirirsek:</p>
\[\begin{aligned}
5 - 2x_1 &= 0 \implies x_1^* = 2.50 \\
7 - 2x_2 &= 0 \implies x_2^* = 3.50
\end{aligned}\]
<p><b>Feasibility ve iç nokta kontrolü:</b></p>
<ul>
  <li>1. kaynak: \(4(2.50) + 3.50 = 13.50 < 20\) (slack \(= 6.50\)) ✓</li>
  <li>2. kaynak: \(2.50 + 4(3.50) = 16.50 < 21\) (slack \(= 4.50\)) ✓</li>
  <li>İşaretler: \(x_1^* = 2.50 > 0\), \(x_2^* = 3.50 > 0\) ✓</li>
</ul>
<p><b>Sufficiency:</b> \(H_Z = \begin{bmatrix} -2 & 0 \\ 0 & -2 \end{bmatrix}\) negative definite \(\implies Z\) strictly concave; kısıtlar doğrusal \(\implies\) convex program. Dolayısıyla \((2.50,\, 3.50)\) <b>tek global maximum</b>dur.</p>
<p>Optimal net kâr:</p>
\[Z^* = 3(2.50) - (2.50 - 1)^2 + 3(3.50) - (3.50 - 2)^2 = 7.50 - 2.25 + 10.50 - 2.25 = 13.50\text{ milyon \$}\]

<h4>(c) \(\lambda_1^*\) ve \(\lambda_2^*\) değerlerinin yönetsel yorumu</h4>
<p>Lagrange çarpanı \(\lambda_i^*\), \(i\). kaynak kısıtının sağ tarafı \(b_i\) bir birim artırıldığında optimal kârdaki marjinal değişim hızıdır (\(\lambda_i^* = \frac{\partial Z^*}{\partial b_i}\), shadow price). Burada \(\lambda_1^* = 0\) ve \(\lambda_2^* = 0\) bulunmuştur:</p>
<ul>
  <li>Her iki kaynak kısıtında da kullanılmayan kapasite vardır (1. kaynakta \(6.50\), 2. kaynakta \(4.50\) birim slack).</li>
  <li>Bu nedenle bu iki kaynağın kapasitesini artırmak optimal net kârı <b>hiç artırmaz</b> (\(\Delta Z^* = 0\)). Jim Matthews bu kaynaklara ek bütçe ayırmamalı; hatta fazla kaynak kapasitesini (sırasıyla 6.50 ve 4.50 birime kadar) şirket içindeki başka projelere kaydırabilir.</li>
  <li>Kampanyaları daha fazla büyütmenin kârı artırmamasının nedeni kaynak kıtlığı değil, amaç fonksiyonundaki <b>azalan verimler (diminishing returns)</b> etkisidir.</li>
</ul>
<div class="box"><b>Sonuç:</b> Optimal kampanya seviyeleri \(x_1^* = 2.50,\ x_2^* = 3.50\), toplam net kâr \(Z^* = 13.50\) milyon $ ve \(\lambda_1^* = \lambda_2^* = 0\)'dır.</div>`
  },
  {
    n: 114,
    topic: 'nlp-con',
    ref: ['4.7.1'],
    title: 'Kuadratik Minimizasyon – Lagrange ve Global Optimallik',
    q: String.raw`<p>Consider the nonlinear program</p>
\[\begin{aligned}
\min\quad & 8(x_1 - 2)^2 + 2(x_2 - 1)^2 \\
\text{s.t.}\quad & 16x_1 + 6x_2 = 63
\end{aligned}\]
<ol type="a">
  <li>Calculate the local minimum with objective value of this model.</li>
  <li>Is the local minimum that you find in part (a) global minimum? Why?</li>
</ol>`,
    ans: String.raw`(a) \(x_1^* = 3,\ x_2^* = 2.50,\ \lambda^* = 1,\ z^* = 12.50\); (b) Evet, global minimumdur (amaç strictly convex, kısıt doğrusal).`,
    sol: String.raw`<h4>(a) Lagrange çarpanları ile yerel minimumun hesaplanması</h4>
<p>Eşitlik kısıtı \(16x_1 + 6x_2 = 63\) için Lagrangian fonksiyonu:</p>
\[L(x_1, x_2, \lambda) = 8(x_1 - 2)^2 + 2(x_2 - 1)^2 + \lambda(63 - 16x_1 - 6x_2)\]
<p>Stationary point koşullarını (\(\nabla L = 0\)) yazalım:</p>
\[\begin{aligned}
\frac{\partial L}{\partial x_1} &= 16(x_1 - 2) - 16\lambda = 0 \implies x_1 = 2 + \lambda \\
\frac{\partial L}{\partial x_2} &= 4(x_2 - 1) - 6\lambda = 0 \implies x_2 = 1 + 1.50\,\lambda \\
\frac{\partial L}{\partial \lambda} &= 63 - 16x_1 - 6x_2 = 0
\end{aligned}\]
<p>\(x_1\) ve \(x_2\)'yi eşitlik kısıtında yerine koyalım:</p>
\[16(2 + \lambda) + 6(1 + 1.50\,\lambda) = 63\]
\[32 + 16\lambda + 6 + 9\lambda = 63 \implies 25\lambda = 25 \implies \lambda^* = 1\]
<p>Buradan karar değişkenleri ve amaç değeri:</p>
<ul>
  <li>\(x_1^* = 2 + 1 = 3.00\),</li>
  <li>\(x_2^* = 1 + 1.50(1) = 2.50\),</li>
  <li>Kısıt kontrolü: \(16(3) + 6(2.50) = 48 + 15 = 63\) ✓,</li>
  <li>Amaç değeri: \(z^* = 8(3 - 2)^2 + 2(2.50 - 1)^2 = 8(1) + 2(2.25) = 8 + 4.50 = 12.50\).</li>
</ul>

<h4>(b) Bulunan nokta global minimum mudur? Neden?</h4>
<p><b>Evet, global minimumdur</b> (hatta tek global minimumdur). Gerekçesi:</p>
<ul>
  <li><b>Amaç fonksiyonu:</b> \(f(x_1, x_2) = 8(x_1 - 2)^2 + 2(x_2 - 1)^2\)'nin Hessian matrisi:
    \[H = \begin{bmatrix} 16 & 0 \\ 0 & 4 \end{bmatrix}\]
    1. principal minor'lar \(16 > 0,\ 4 > 0\) ve 2. principal minor \(\det(H) = 64 > 0 \implies H\) her noktada positive definite \(\implies f\) <b>strictly convex</b>'tir.</li>
  <li><b>Kısıt (feasible bölge):</b> \(16x_1 + 6x_2 = 63\) doğrusal bir eşitlik kısıtıdır; dolayısıyla feasible küme (bir doğru) <b>convex set</b>'tir ve model bir <b>convex program</b>'dır.</li>
  <li>Convex bir küme üzerinde strictly convex bir fonksiyonun her local minimumu aynı zamanda <b>tek (unique) global minimum</b>dur (ayrıca \(L(x_1, x_2, \lambda^*)\) da strictly convex olduğundan \(x^*\) Lagrangian'ın unconstrained minimumudur).</li>
</ul>
<div class="box"><b>Sonuç:</b> \((x_1^*, x_2^*) = (3,\, 2.50)\), \(\lambda^* = 1\), \(z^* = 12.50\) noktası problemin <b>tek global minimum</b>udur.</div>`
  },
  {
    n: 118,
    topic: 'nlp-con',
    ref: ['4.7.2'],
    title: 'Convex Olmayan Min (xy) – KKT ve Saddle Point Analizi',
    q: String.raw`<p>Consider the following problem.</p>
\[\begin{aligned}
\min\quad & xy \\
\text{s.t.}\quad & x + y \ge 2 \\
& -x + y \ge 0 \\
& x \ge 0 \\
& y \ge 0
\end{aligned}\]
<ol type="a">
  <li>Write down the Kuhn-Tucker conditions for the problem.</li>
  <li>Analyze the existence of a KKT point given that the third and the fourth constraints are not binding.</li>
  <li>Determine the type of the KKT point that you found in part b (is it local minimum, global minimum, or saddle point).</li>
</ol>`,
    ans: String.raw`(b) Tek KKT noktası \((x, y) = (1,\, 1)\), \(\lambda_1 = 1,\ \lambda_2 = \lambda_3 = \lambda_4 = 0\), \(z = 1\); (c) <b>Saddle point</b> (global min \((0, 2)\)'de \(z^* = 0\)).`,
    sol: String.raw`<h4>(a) KKT (Kuhn-Tucker) koşulları</h4>
<p>Amaç <b>minimize</b> ve dört kısıtın tümü \(\ge\) tipindedir; notlardaki işaret tablosuna göre \(\lambda_1, \lambda_2, \lambda_3, \lambda_4 \ge 0\)'dır. Amaç gradient'i \(\nabla f = (y,\ x)\); kısıt gradient'leri \(\nabla g_1 = (1,1)\), \(\nabla g_2 = (-1,1)\), \(\nabla g_3 = (1,0)\), \(\nabla g_4 = (0,1)\).</p>
<ol>
  <li><b>Gradient equation</b> (\(\sum_{i=1}^4 \lambda_i \nabla g_i = \nabla f\)):
    \[\begin{aligned}
    \lambda_1 - \lambda_2 + \lambda_3 &= y \\
    \lambda_1 + \lambda_2 + \lambda_4 &= x
    \end{aligned}\]</li>
  <li><b>Complementary slackness:</b>
    \[\begin{aligned}
    \lambda_1 (2 - x - y) &= 0, & \lambda_2 (0 - (-x + y)) &= \lambda_2 (x - y) = 0 \\
    \lambda_3 (0 - x) &= -\lambda_3 x = 0, & \lambda_4 (0 - y) &= -\lambda_4 y = 0
    \end{aligned}\]</li>
  <li><b>Sign restrictions:</b> \(\lambda_1, \lambda_2, \lambda_3, \lambda_4 \ge 0\).</li>
  <li><b>Primal constraints:</b> \(x + y \ge 2\), \(-x + y \ge 0\), \(x \ge 0\), \(y \ge 0\).</li>
</ol>

<h4>(b) 3. ve 4. kısıtların non-binding olduğu durumda KKT noktası analizi</h4>
<p>3. ve 4. kısıtlar binding değilse \(x > 0\) ve \(y > 0\)'dır. Complementary slackness gereği \(\lambda_3 = 0\) ve \(\lambda_4 = 0\) olur. Gradient denklemleri sadeleşir:</p>
\[y = \lambda_1 - \lambda_2, \qquad x = \lambda_1 + \lambda_2\]
<p>Kalan iki kısıt (\(\lambda_1, \lambda_2\)) için 4 durumu inceleyelim:</p>
<table>
  <tr><th>Durum</th><th>Hesaplama</th><th>KKT Kontrolü</th></tr>
  <tr><td><b>Case 1:</b> \(\lambda_1 = 0,\ \lambda_2 = 0\)</td><td>\(x = 0,\ y = 0\)</td><td>\(x + y = 0 < 2\) ve \(x, y > 0\) ihlal ✗</td></tr>
  <tr><td><b>Case 2:</b> \(\lambda_1 > 0\) (\(x+y=2\)), \(\lambda_2 = 0\)</td><td>\(x = \lambda_1,\ y = \lambda_1 \implies 2\lambda_1 = 2 \implies \lambda_1 = 1\), \(x = 1,\ y = 1\)</td><td>\(-x+y = 0 \ge 0\) ✓ (CS: \(0 \cdot 0 = 0\) ✓)<br>\(x=1>0,\ y=1>0\) ✓, \(\lambda_1=1\ge 0\) ✓<br><b>Geçerli KKT noktası!</b></td></tr>
  <tr><td><b>Case 3:</b> \(\lambda_1 = 0,\ \lambda_2 > 0\) (\(-x+y=0\))</td><td>\(x = \lambda_2,\ y = -\lambda_2\) ve \(y = x \implies \lambda_2 = 0\)</td><td>\(\lambda_2 > 0\) çelişki, \((0,0)\) infeasible ✗</td></tr>
  <tr><td><b>Case 4:</b> \(\lambda_1 > 0,\ \lambda_2 > 0\) (\(x+y=2,\ -x+y=0\))</td><td>\(x = 1,\ y = 1 \implies \lambda_1 + \lambda_2 = 1\) ve \(\lambda_1 - \lambda_2 = 1 \implies \lambda_1 = 1,\ \lambda_2 = 0\)</td><td>Case 2 ile aynı nokta \((1, 1)\) (ve \(\lambda_2 = 0\))</td></tr>
</table>
<p>Sonuç olarak 3. ve 4. kısıtların non-binding olduğu <b>tek bir KKT noktası</b> vardır: \((x, y) = (1,\, 1)\), çarpanlar \((\lambda_1, \lambda_2, \lambda_3, \lambda_4) = (1, 0, 0, 0)\) ve \(z = (1)(1) = 1\).</p>

<h4>(c) \((1,\, 1)\) KKT noktasının türü</h4>
<p>Amaç fonksiyonu \(f(x, y) = xy\)'nin Hessian matrisi \(H = \begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}\) olup \(\det(H) = -1 < 0\)'dır; yani \(f\) <b>ne convex ne concave</b>'dir (problem convex program değildir). Bu nedenle \((1, 1)\)'in komşuluğundaki feasible yönleri doğrudan test edelim:</p>
<ul>
  <li><b>\(x + y = 2\) sınırı boyunca sola hareket:</b> \((x, y) = (1 - \varepsilon,\, 1 + \varepsilon)\) (\(0 < \varepsilon \le 1\)) noktası tüm kısıtları sağlar (\(x+y = 2\), \(-x+y = 2\varepsilon > 0\), \(x, y \ge 0\)). Amaç değeri:
    \[f(1 - \varepsilon,\, 1 + \varepsilon) = (1 - \varepsilon)(1 + \varepsilon) = 1 - \varepsilon^2 < 1 = f(1, 1)\]
    Yani \((1, 1)\)'in keyfî yakınında daha küçük değerli feasible noktalar vardır \(\implies\) <b>local minimum değildir</b> (dolayısıyla global minimum da değildir).</li>
  <li><b>\(y = x\) sınırı boyunca yukarı hareket:</b> \((x, y) = (1 + \varepsilon,\, 1 + \varepsilon)\) (\(\varepsilon > 0\)) noktası da feasible'dır ve
    \[f(1 + \varepsilon,\, 1 + \varepsilon) = (1 + \varepsilon)^2 = 1 + 2\varepsilon + \varepsilon^2 > 1 = f(1, 1)\]
    Yani yakınında daha büyük değerli feasible noktalar da vardır \(\implies\) <b>local maximum da değildir</b>.</li>
</ul>
<div class="box"><b>(c) Sonuç:</b> \((1,\, 1)\) noktası ne local minimum ne de local maximum olduğundan bir <b>saddle point</b>'tir. (Gerçek global minimum, 3. kısıtın binding olduğu \(x = 0,\ y \ge 2\) noktalarında — örneğin \((0, 2)\)'de — \(z^* = 0\)'dır; çünkü \(x, y \ge 0 \implies xy \ge 0\).)</div>
<div class="warnbox"><b>Sınav tuzağı:</b> \((1, 1)\) noktası tüm KKT koşullarını sağladığı halde minimizasyon için bir <b>saddle point</b>'tir. Convex olmayan problemlerde KKT koşulları optimallik için yeterli değildir; noktanın türünü komşu feasible yönlerle doğrulamak şarttır.</div>`
  },
]);
