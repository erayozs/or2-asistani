/* Çıkmış sorular – batch 08: NLP (Durağan Noktalar, GSS, Gradient Search, Newton) */
OR.addExam([
  {
    n: 10,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'Golden Section Noktasının Geometrik Tanımı ve Çizimi',
    q: String.raw`<p>Please describe geometrically “Finding the golden section point on a line”</p>`,
    ans: String.raw`Doğru parçasını \(\frac{L}{a} = \frac{a}{b} = \Phi \approx 1.618\) oranında bölen noktadır; büyük parça \(a = rL \approx 0.618L\), küçük parça \(b = (1-r)L \approx 0.382L\) olur.`,
    sol: String.raw`<h4>1. Geometrik Tanım (Altın Oran Bölünmesi)</h4>
<p>Uzunluğu \(L\) olan bir \(AB\) doğru parçası üzerinde öyle bir \(P\) noktası aranır ki, bu nokta doğru parçasını büyük parça \(a = |AP|\) ve küçük parça \(b = |PB|\) (\(a + b = L,\ a > b > 0\)) olacak şekilde böldüğünde, <strong>bütünün büyük parçaya oranı, büyük parçanın küçük parçaya oranına</strong> eşit olsun:</p>
\[\frac{L}{a} = \frac{a}{b} = \Phi \approx 1.618\]
<p>Büyük parçanın tüm uzunluğa oranını \(r = \frac{a}{L}\) olarak tanımlarsak \(a = rL\) ve \(b = (1-r)L\) olur. Eşitlikten:</p>
\[\frac{1}{r} = \frac{r}{1-r} \implies r^2 + r = 1 \implies r = \frac{\sqrt{5}-1}{2} \approx 0.618\]
<p>Yani doğru parçasının bir ucundan toplam uzunluğun yaklaşık <strong>\(0.618\)</strong> katı kadar (veya diğer ucundan \(0.382\) katı kadar) ilerlenerek bulunan nokta <strong>golden section point</strong>tir.</p>

<h4>2. Cetvel ve Pergel ile Geometrik Çizim Adımları</h4>
<ol>
  <li>Uzunluğu \(L\) olan \(AB\) doğru parçasını çizin.</li>
  <li>\(B\) ucundan \(AB\)'ye dik ve uzunluğu \(0.5L\) olan \(BC\) doğru parçasını çizin; \(A\) ile \(C\)'yi birleştirerek \(ABC\) dik üçgenini oluşturun. Pisagor teoremiyle hipotenüs:
  \[|AC| = \sqrt{L^2 + (0.5L)^2} = \frac{\sqrt{5}}{2}L \approx 1.118L\]</li>
  <li>Pergeli \(C\) merkezine koyup \(|BC| = 0.5L\) yarıçaplı yay ile \(AC\) hipotenüsü üzerinde \(D\) noktasını işaretleyin. Kalan parça:
  \[|AD| = |AC| - |CD| = \frac{\sqrt{5}}{2}L - 0.5L = \frac{\sqrt{5}-1}{2}L \approx 0.618L\]</li>
  <li>Pergeli \(A\) merkezine koyup \(|AD|\) yarıçaplı yay ile \(AB\) doğru parçasını \(P\) noktasında kesin. Böylece \(|AP| = rL \approx 0.618L\) ve \(|PB| = (1-r)L \approx 0.382L\) elde edilir.</li>
</ol>

<svg viewBox="0 0 300 185" width="300" height="185" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Golden section point geometrik çizimi">
  <line x1="40" y1="150" x2="240" y2="150" stroke="currentColor" stroke-width="2"/>
  <line x1="240" y1="150" x2="240" y2="50" stroke="currentColor" stroke-width="1.5"/>
  <line x1="40" y1="150" x2="240" y2="50" stroke="currentColor" stroke-width="1.5"/>
  <rect x="230" y="140" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1"/>
  <path d="M 240 150 A 100 100 0 0 1 150.56 94.72" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"/>
  <path d="M 150.56 94.72 A 123.6 123.6 0 0 1 163.6 150" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 3"/>
  <circle cx="40" cy="150" r="3" fill="currentColor"/>
  <circle cx="163.6" cy="150" r="3.5" fill="currentColor"/>
  <circle cx="240" cy="150" r="3" fill="currentColor"/>
  <circle cx="240" cy="50" r="3" fill="currentColor"/>
  <circle cx="150.56" cy="94.72" r="3" fill="currentColor"/>
  <text x="34" y="168" font-size="12" fill="currentColor">A</text>
  <text x="159" y="168" font-size="12" font-weight="bold" fill="currentColor">P</text>
  <text x="237" y="168" font-size="12" fill="currentColor">B</text>
  <text x="246" y="54" font-size="12" fill="currentColor">C</text>
  <text x="140" y="86" font-size="12" fill="currentColor">D</text>
  <text x="246" y="104" font-size="11" fill="currentColor">0.5L</text>
  <text x="86" y="143" font-size="11" fill="currentColor">0.618L</text>
  <text x="184" y="143" font-size="11" fill="currentColor">0.382L</text>
</svg>

<div class="box"><strong>Golden Section Search (GSS) ile bağlantısı:</strong> \([a, b]\) arama aralığında seçilen \(x_1 = b - r(b-a)\) ve \(x_2 = a + r(b-a)\) noktaları, aralığı sağdan ve soldan \(0.618\) oranında bölen simetrik altın oran noktalarıdır. Bu geometrik öz-benzerlik sayesinde aralık küçüldüğünde içeride kalan nokta, yeni aralığın da altın oran noktası olur ve yeniden hesaplanmadan kullanılır.</div>`,
  },
  {
    n: 21,
    topic: 'nlp-search',
    ref: ['4.6'],
    title: 'Steepest Ascent ile Kısıtsız Enbüyükleme',
    q: String.raw`<p>Please use the method of steepest ascent to approximate the optimal solution to the following problem:</p>
\[\max\ z = -(x_1 - 2)^2 - x_1 - x_2^2\]
<p>Begin at point \((6, 0)\).</p>`,
    ans: String.raw`1 iterasyonda \(v_1 = (1.50, 0)\), \(\nabla f(1.50, 0) = (0, 0)\), \(z^* = -1.75\).`,
    sol: String.raw`<h4>1. Gradient Vektörü</h4>
<p>Amaç fonksiyonu \(f(x_1, x_2) = -(x_1 - 2)^2 - x_1 - x_2^2\) için kısmi türevler:</p>
\[\nabla f(x_1, x_2) = \left(\frac{\partial f}{\partial x_1},\ \frac{\partial f}{\partial x_2}\right) = \big(-2(x_1 - 2) - 1,\ -2x_2\big) = (-2x_1 + 3,\ -2x_2)\]
<p>Başlangıç noktası \(v_0 = (6, 0)\) için başlangıç amaç değeri \(z(6, 0) = -16 - 6 - 0 = -22\) ve gradient:</p>
\[\nabla f(6, 0) = (-2(6) + 3,\ -2(0)) = (-9, 0)\]
<p>\(\|\nabla f(6, 0)\| = 9 \neq 0\) olduğundan \(d_0 = (-9, 0)\) yönünde ilerlenir.</p>

<h4>2. İterasyon 1: Doğru Boyunca Arama (Line Search on \(t_0\))</h4>
<p>Yeni nokta \(v_1 = v_0 + t_0 \nabla f(v_0) = (6, 0) + t_0(-9, 0) = (6 - 9t_0,\ 0)\) biçimindedir. \(t_0 \ge 0\) için \(f(t_0)\) enbüyüklenir:</p>
\[f(t_0) = -(6 - 9t_0 - 2)^2 - (6 - 9t_0) - 0^2 = -(4 - 9t_0)^2 - 6 + 9t_0\]
<p>\(t_0\)'a göre türevi sıfıra eşitleriz:</p>
\[f'(t_0) = 18(4 - 9t_0) + 9 = 72 - 162t_0 + 9 = 81 - 162t_0 = 0 \implies t_0 = 0.50\]
<p>Ayrıca \(f''(t_0) = -162 < 0\) olduğundan \(t_0 = 0.50\) tek boyutlu aramayı maksimize eder.</p>

<h4>3. Güncelleme ve Durma Kontrolü</h4>
\[v_1 = (6, 0) + 0.50(-9, 0) = (1.50,\ 0)\]
<p>Yeni noktada gradienti kontrol edelim:</p>
\[\nabla f(1.50, 0) = (-2(1.50) + 3,\ -2(0)) = (0,\ 0)\]
<p>\(\|\nabla f(v_1)\| = 0\) olduğu için algoritma <strong>1. iterasyonda</strong> durur.</p>

<div class="box"><strong>Sonuç:</strong> Hessian \(H = \begin{bmatrix}-2 & 0 \\ 0 & -2\end{bmatrix}\) her yerde negative definite olduğundan \(f\) strictly concave'dir. Dolayısıyla \(v^* = (1.50, 0)\) yalnızca yaklaşık çözüm değil, kesin <strong>global maximum</strong>dur ve \(z^* = -(1.50 - 2)^2 - 1.50 - 0 = -0.25 - 1.50 = -1.75\).</div>`,
  },
  {
    n: 22,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'Altın Oran (Phi, phi) ve Fibonacci İlişkisi',
    q: String.raw`<p>Please answer the following questions:</p>
<ol type="a">
  <li>What is the simple definition of the golden ratio Phi (\(\Phi\)) and closely related value phi (\(\phi\))?</li>
  <li>Describe the relation between Phi and Fibonacci numbers.</li>
</ol>`,
    ans: String.raw`\(\Phi = \frac{1+\sqrt{5}}{2} \approx 1.618\), \(\phi = \frac{\sqrt{5}-1}{2} \approx 0.618\); ardışık Fibonacci oranları \(\lim_{n\to\infty} \frac{F_{n+1}}{F_n} = \Phi\) yakınsar.`,
    sol: String.raw`<h4>a) \(\Phi\) (Golden Ratio) ve \(\phi\) Tanımları</h4>
<ul>
  <li><strong>Golden ratio \(\Phi\) (büyük Phi):</strong> Bir doğru parçası uzunluğu \(a > b > 0\) olan iki parçaya bölündüğünde, bütünün büyük parçaya oranı büyük parçanın küçük parçaya oranına eşitse bu ortak orana \(\Phi\) denir:
  \[\frac{a + b}{a} = \frac{a}{b} = \Phi\]
  \(x = a/b\) yazılırsa \(1 + \frac{1}{\Phi} = \Phi \implies \Phi^2 - \Phi - 1 = 0\) denkleminin pozitif kökü elde edilir:
  \[\Phi = \frac{1 + \sqrt{5}}{2} \approx 1.6180\]</li>
  <li><strong>İlişkili değer \(\phi\) (küçük phi / golden section oranı):</strong> \(\Phi\)'nin çarpmaya göre tersi (ve \(\Phi - 1\)'e eşit olan sayı) olup Golden Section Search ders notlarında \(r = 0.618\) olarak kullanılan değerdir; \(r^2 + r = 1\) (yani \(\phi^2 + \phi - 1 = 0\)) denkleminin tek pozitif köküdür:
  \[\phi = \frac{1}{\Phi} = \Phi - 1 = \frac{\sqrt{5} - 1}{2} \approx 0.6180\]</li>
</ul>

<h4>b) \(\Phi\) ile Fibonacci Sayıları Arasındaki İlişki</h4>
<p>Fibonacci dizisi \(F_0 = 0,\ F_1 = 1\) ve \(n \ge 2\) için \(F_n = F_{n-1} + F_{n-2}\) (\(0, 1, 1, 2, 3, 5, 8, 13, 21, 34, \dots\)) şeklinde tanımlanır. Dizi büyüdükçe ardışık iki Fibonacci sayısının oranı altın oran \(\Phi\)'ye yakınsar (ters oranı ise \(\phi = 1/\Phi\)'ye yakınsar):</p>
\[\lim_{n \to \infty} \frac{F_{n+1}}{F_n} = \Phi \approx 1.6180, \qquad \lim_{n \to \infty} \frac{F_n}{F_{n+1}} = \phi \approx 0.6180\]
<p>İlk terimlerde yakınsama şöyle görülür: \(3/2 = 1.50\), \(5/3 \approx 1.67\), \(8/5 = 1.60\), \(13/8 = 1.625\), \(21/13 \approx 1.615\), \(34/21 \approx 1.619\), \(55/34 \approx 1.618\).</p>
<p>Ayrıca kapalı form (Binet formülü) doğrudan \(\Phi\) ve \(\phi\) cinsinden yazılır: \(F_n = \frac{\Phi^n - (-\phi)^n}{\sqrt{5}}\).</p>`,
  },
  {
    n: 31,
    topic: 'nlp-search',
    ref: ['4.6'],
    title: 'Stationary Points ve Hessian Minor Sınıflandırması',
    q: String.raw`<p>Please find the stationary points for the functions given below. Indicate whether these points are local optima, local maxima, or saddle points.</p>
<ol type="a">
  <li>\(f(\mathbf{x}) = x_1^2 + x_1 x_2 + 5x_2^2 + 9(x_3 - 2)^2\)</li>
  <li>\(f(\mathbf{x}) = x_1^2 - 2x_1 - x_2^2\)</li>
</ol>`,
    ans: String.raw`a) \((0, 0, 2)\) → <strong>local minimum</strong> (global min, \(f = 0\)); b) \((1, 0)\) → <strong>saddle point</strong> (\(f = -1\)).`,
    sol: String.raw`<h4>a) \(f(\mathbf{x}) = x_1^2 + x_1 x_2 + 5x_2^2 + 9(x_3 - 2)^2\)</h4>
<p><strong>1. Stationary point'lerin bulunması (\(\nabla f = \mathbf{0}\)):</strong></p>
\[\begin{aligned}
\frac{\partial f}{\partial x_1} &= 2x_1 + x_2 = 0 \\
\frac{\partial f}{\partial x_2} &= x_1 + 10x_2 = 0 \\
\frac{\partial f}{\partial x_3} &= 18(x_3 - 2) = 0 \implies x_3 = 2
\end{aligned}\]
<p>İlk denklemden \(x_2 = -2x_1\); ikinci denklemde yerine koyarsak \(x_1 - 20x_1 = -19x_1 = 0 \implies x_1 = 0,\ x_2 = 0\). Tek stationary point: <strong>\((0, 0, 2)\)</strong>.</p>

<p><strong>2. Hessian matrisi ve principal minor'lar:</strong></p>
\[H(\mathbf{x}) = \begin{bmatrix} 2 & 1 & 0 \\ 1 & 10 & 0 \\ 0 & 0 & 18 \end{bmatrix}\]
<ul>
  <li>1. mertebe principal minor'lar: \(2 > 0,\ 10 > 0,\ 18 > 0\) (leading \(D_1 = 2 > 0\)).</li>
  <li>2. mertebe principal minor'lar:
    \(\det\begin{bmatrix}2 & 1 \\ 1 & 10\end{bmatrix} = 20 - 1 = 19 > 0\) (leading \(D_2 = 19 > 0\));
    \(\det\begin{bmatrix}2 & 0 \\ 0 & 18\end{bmatrix} = 36 > 0\);
    \(\det\begin{bmatrix}10 & 0 \\ 0 & 18\end{bmatrix} = 180 > 0\).</li>
  <li>3. mertebe principal minor: \(\det H = 18 \cdot (20 - 1) = 342 > 0\) (leading \(D_3 = 342 > 0\)).</li>
</ul>
<p>Tüm principal minor'lar pozitif olduğundan \(H(0, 0, 2)\) <strong>positive definite</strong>tir. Bu nedenle \((0, 0, 2)\) bir <strong>local minimum</strong>dur (hatta \(H\) her noktada positive definite olduğu için \(f\) strictly convex'tir; dolayısıyla \((0, 0, 2)\) tek <strong>global minimum</strong>dur ve \(f(0, 0, 2) = 0\)).</p>

<h4>b) \(f(\mathbf{x}) = x_1^2 - 2x_1 - x_2^2\)</h4>
<p><strong>1. Stationary point'in bulunması (\(\nabla f = \mathbf{0}\)):</strong></p>
\[\frac{\partial f}{\partial x_1} = 2x_1 - 2 = 0 \implies x_1 = 1, \qquad \frac{\partial f}{\partial x_2} = -2x_2 = 0 \implies x_2 = 0\]
<p>Tek stationary point: <strong>\((1, 0)\)</strong>.</p>

<p><strong>2. Hessian matrisi ve principal minor'lar:</strong></p>
\[H(1, 0) = \begin{bmatrix} 2 & 0 \\ 0 & -2 \end{bmatrix}\]
<ul>
  <li>1. mertebe principal minor'lar: \(2 > 0\) ve \(-2 < 0\).</li>
  <li>2. mertebe principal minor: \(\det H = (2)(-2) - 0 = -4 < 0\).</li>
</ul>
<p>1. mertebe minor'ların biri pozitif diğeri negatif ve \(\det H = -4 < 0\) olduğu için \(H(1, 0)\) ne positive semidefinite ne de negative semidefinite'tir (indefinite). Dolayısıyla \((1, 0)\) bir <strong>saddle point</strong>tir (ne local min ne de local max; \(f(1, 0) = -1\)).</p>
<div class="warnbox"><strong>Not:</strong> Soru metninde “local optima, local maxima, or saddle points” ifadesi geçse de kastedilen sınıflandırma <em>local minimum / local maximum / saddle point</em>tir; (a) şıkkı local minimum, (b) şıkkı saddle pointtir.</div>`,
  },
  {
    n: 32,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'Golden Section Sayıları İşlemleri (Phi ve phi)',
    q: String.raw`<p>Taking into consideration the golden section numbers Phi (\(\Phi\)) and phi (\(\phi\)), please calculate the following three values:</p>
<p>\(\Phi \times \phi = \text{ ; } \quad \Phi - \phi = \text{ ; } \quad \Phi + \phi =\)</p>`,
    ans: String.raw`\(\Phi \times \phi = 1\), \(\Phi - \phi = 1\), \(\Phi + \phi = \sqrt{5} \approx 2.236\).`,
    sol: String.raw`<h4>1. Değerlerin Hatırlanması</h4>
<p>Altın oran \(\Phi\) (\(\Phi^2 - \Phi - 1 = 0\)) ve eşleniği \(\phi\) (\(\phi^2 + \phi - 1 = 0\)):</p>
\[\Phi = \frac{1 + \sqrt{5}}{2} \approx 1.6180, \qquad \phi = \frac{\sqrt{5} - 1}{2} \approx 0.6180\]

<h4>2. Üç Değerin Hesaplanması</h4>
<ul>
  <li><strong>Çarpım (\(\Phi \times \phi\)):</strong>
  \[\Phi \times \phi = \left(\frac{1 + \sqrt{5}}{2}\right)\left(\frac{\sqrt{5} - 1}{2}\right) = \frac{(\sqrt{5})^2 - 1^2}{4} = \frac{5 - 1}{4} = 1\]
  (Çünkü \(\phi = 1/\Phi\)'dir.)</li>
  <li><strong>Fark (\(\Phi - \phi\)):</strong>
  \[\Phi - \phi = \frac{1 + \sqrt{5}}{2} - \frac{\sqrt{5} - 1}{2} = \frac{1 + \sqrt{5} - \sqrt{5} + 1}{2} = 1\]</li>
  <li><strong>Toplam (\(\Phi + \phi\)):</strong>
  \[\Phi + \phi = \frac{1 + \sqrt{5}}{2} + \frac{\sqrt{5} - 1}{2} = \frac{2\sqrt{5}}{2} = \sqrt{5} \approx 2.2361\]</li>
</ul>
<div class="box"><strong>Özet:</strong> \(\Phi \times \phi = 1\), \(\Phi - \phi = 1\), \(\Phi + \phi = \sqrt{5} \approx 2.24\).</div>`,
  },
  {
    n: 47,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'Fibonacci Dizisi Boşluk Doldurma',
    q: String.raw`<p>If the sequence of numbers given below are Fibonacci numbers, fill in the blanks</p>
<p>\(0,\ 1,\ \ldots\ldots,\ \ldots\ldots,\ \ldots\ldots,\ \ldots\ldots,\ \ldots\ldots,\ \ldots\ldots,\ \ldots\ldots,\ 34\)</p>`,
    ans: String.raw`\(0,\ 1,\ 1,\ 2,\ 3,\ 5,\ 8,\ 13,\ 21,\ 34\)`,
    sol: String.raw`<h4>1. Fibonacci Kuralı</h4>
<p>Fibonacci dizisinde ilk iki terim \(F_0 = 0\) ve \(F_1 = 1\) verildikten sonra her terim kendisinden önceki iki terimin toplamıdır: \(F_n = F_{n-1} + F_{n-2}\).</p>

<h4>2. Terimlerin Hesaplanması (7 Boşluk)</h4>
<ul>
  <li>\(F_2 = 0 + 1 = 1\)</li>
  <li>\(F_3 = 1 + 1 = 2\)</li>
  <li>\(F_4 = 1 + 2 = 3\)</li>
  <li>\(F_5 = 2 + 3 = 5\)</li>
  <li>\(F_6 = 3 + 5 = 8\)</li>
  <li>\(F_7 = 5 + 8 = 13\)</li>
  <li>\(F_8 = 8 + 13 = 21\)</li>
  <li>Kontrol: \(F_9 = 13 + 21 = 34\) ✓</li>
</ul>
<div class="box"><strong>Tamamlanmış dizi:</strong> \(0,\ 1,\ \mathbf{1},\ \mathbf{2},\ \mathbf{3},\ \mathbf{5},\ \mathbf{8},\ \mathbf{13},\ \mathbf{21},\ 34\).</div>`,
  },
  {
    n: 52,
    topic: 'nlp-search',
    ref: ['4.6'],
    title: 'Critical Points ve Semidefinite Hessian Analizi',
    q: String.raw`<p>Find the critical points for the function:</p>
\[f(x, y) = 40 + x^3(x - 4) + 3(y - 5)^2\]
<p>Are these points local maxima, local minima, or saddle points?</p>`,
    ans: String.raw`\((3, 5)\) → <strong>local minimum</strong> (\(f = 13\)); \((0, 5)\) → <strong>saddle point</strong> (\(f = 40\)).`,
    sol: String.raw`<h4>1. Critical (Stationary) Point'lerin Bulunması</h4>
<p>Fonksiyonu açalım: \(f(x, y) = 40 + x^4 - 4x^3 + 3(y - 5)^2\). Birinci kısmi türevleri sıfıra eşitleriz:</p>
\[\begin{aligned}
f_x(x, y) &= 4x^3 - 12x^2 = 4x^2(x - 3) = 0 \implies x = 0 \text{ veya } x = 3 \\
f_y(x, y) &= 6(y - 5) = 0 \implies y = 5
\end{aligned}\]
<p>Dolayısıyla iki adet critical point vardır: <strong>\((0, 5)\)</strong> ve <strong>\((3, 5)\)</strong>.</p>

<h4>2. Hessian Matrisi ile Sınıflandırma</h4>
\[f_{xx} = 12x^2 - 24x = 12x(x - 2), \qquad f_{xy} = f_{yx} = 0, \qquad f_{yy} = 6\]
\[H(x, y) = \begin{bmatrix} 12x(x - 2) & 0 \\ 0 & 6 \end{bmatrix}\]

<ul>
  <li><strong>Nokta \((3, 5)\):</strong>
  \[H(3, 5) = \begin{bmatrix} 12(3)(1) & 0 \\ 0 & 6 \end{bmatrix} = \begin{bmatrix} 36 & 0 \\ 0 & 6 \end{bmatrix}\]
  1. mertebe principal minor'lar \(36 > 0\) ve \(6 > 0\); 2. mertebe minor \(\det H = 216 > 0\). Tüm principal minor'lar pozitif olduğundan \(H(3, 5)\) <strong>positive definite</strong>tir \(\implies\) <strong>\((3, 5)\) bir local minimumdur</strong> (\(f(3, 5) = 40 + 27(-1) + 0 = 13\); ayrıca tüm \(\mathbb{R}^2\)'de global minimumdur).</li>

  <li><strong>Nokta \((0, 5)\):</strong>
  \[H(0, 5) = \begin{bmatrix} 0 & 0 \\ 0 & 6 \end{bmatrix}\]
  1. mertebe minor'lar \(0\) ve \(6\); 2. mertebe minor \(\det H = 0\). Matris positive semidefinite olduğundan 2. türev sufficient koşulu <strong>tek başına karar veremez</strong> (inconclusive).</li>
</ul>

<h4>3. \((0, 5)\) Noktasının Doğrudan Komşuluk Analizi</h4>
<p>\(f(0, 5) = 40\)'tır. \(y = 5\) doğrusu boyunca \(x = 0\) çevresine bakalım: \(f(x, 5) - 40 = x^3(x - 4)\).</p>
<ul>
  <li>\(0 < x < 4\) için (ör. \(x = 0.1\)): \(x^3 > 0\) ve \(x - 4 < 0 \implies f(0.1, 5) = 39.9961 < 40\).</li>
  <li>\(x < 0\) için (ör. \(x = -0.1\)): \(x^3 < 0\) ve \(x - 4 < 0 \implies f(-0.1, 5) = 40.0041 > 40\).</li>
</ul>
<p>\((0, 5)\) noktasının her komşuluğunda \(f\) hem \(40\)'tan küçük hem de \(40\)'tan büyük değerler aldığı için <strong>\((0, 5)\) bir saddle pointtir</strong>.</p>
<div class="warnbox"><strong>Sınav tuzağı:</strong> \(H(0, 5)\) matrisinin tüm minor'ları \(\ge 0\) (positive semidefinite) diye \((0, 5)\)'i hemen local min sanmayın! Positive definite olmayan (minor'u 0 çıkan) noktalarda mutlaka komşuluk işaret incelemesi yapılmalıdır.</div>`,
  },
  {
    n: 59,
    topic: 'nlp-search',
    ref: ['4.6'],
    title: 'Steepest Ascent / Descent ile Minimizasyon',
    q: String.raw`<p>Use the method of steepest ascent to approximate the optimal solution to the following problem. Begin at point \((1, 0)\).</p>
\[\min\ z = x_1^2 + x_2^2 - 2x_1 x_2\]`,
    ans: String.raw`1 iterasyonda \(v_1 = (0.50, 0.50)\), \(\nabla z(0.50, 0.50) = (0, 0)\), \(z^* = 0\).`,
    sol: String.raw`<h4>1. Min Probleminde Steepest Ascent / Descent Yaklaşımı</h4>
<p>Soru metni “method of steepest ascent” dese de problem bir <strong>minimization</strong> problemidir. Ders notlarında (4.6.2) belirtildiği gibi, \(z\)'yi minimize etmek \(-z\)'yi maksimize etmeye eşdeğerdir. Yani \(f(x_1, x_2) = -z = -(x_1^2 + x_2^2 - 2x_1 x_2)\) fonksiyonuna <strong>steepest ascent</strong> uygulamak, \(z\)'ye \(-\nabla z\) yönünde <strong>steepest descent</strong> uygulamakla birebir aynı adımları üretir:</p>
\[\nabla z(x_1, x_2) = (2x_1 - 2x_2,\ 2x_2 - 2x_1) \implies d = \nabla f(x_1, x_2) = -\nabla z(x_1, x_2) = (2x_2 - 2x_1,\ 2x_1 - 2x_2)\]

<h4>2. Başlangıç ve İterasyon 1 (Line Search on \(t_0\))</h4>
<p>Başlangıç noktası \(v_0 = (1, 0)\) için \(z(1, 0) = 1\) ve ilerleme yönü:</p>
\[d_0 = -\nabla z(1, 0) = \nabla f(1, 0) = (-2,\ 2)\]
<p>Yeni nokta \(v_1 = (1, 0) + t_0(-2, 2) = (1 - 2t_0,\ 2t_0)\) olur (\(t_0 \ge 0\)). Bunu amaçta yerine koyup \(z(t_0)\)'ı minimize edelim (veya \(f(t_0) = -z(t_0)\)'ı maksimize edelim):</p>
\[z(t_0) = (1 - 2t_0)^2 + (2t_0)^2 - 2(1 - 2t_0)(2t_0) = \big((1 - 2t_0) - 2t_0\big)^2 = (1 - 4t_0)^2\]
<p>\(t_0\)'a göre türevi sıfıra eşitleriz:</p>
\[z'(t_0) = 2(1 - 4t_0)(-4) = -8(1 - 4t_0) = 0 \implies t_0 = 0.25\]
<p>\(z''(t_0) = 32 > 0\) olduğu için \(t_0 = 0.25\) minimumu verir.</p>

<h4>3. Güncelleme ve Durma Kontrolü</h4>
\[v_1 = (1, 0) + 0.25(-2, 2) = (0.50,\ 0.50)\]
<p>Gradient kontrolü:</p>
\[\nabla z(0.50, 0.50) = (2(0.50) - 2(0.50),\ 2(0.50) - 2(0.50)) = (0,\ 0)\]
<p>\(\|\nabla z(v_1)\| = 0\) olduğundan algoritma <strong>1. iterasyonda</strong> durur ve \(z(0.50, 0.50) = 0\) bulunur.</p>
<div class="box"><strong>Yorum:</strong> \(z = (x_1 - x_2)^2 \ge 0\) için Hessian \(H = \begin{bmatrix}2 & -2 \\ -2 & 2\end{bmatrix}\) positive semidefinite'tir (\(f\) convex'tir). \(x_1 = x_2\) doğrusu üzerindeki tüm noktalar global minimum (\(z^* = 0\)) verir; \((1, 0)\)'dan başlandığında en dik iniş tek adımda bu doğru üzerindeki \((0.50, 0.50)\) optimumuna ulaşır.</div>`,
  },
  {
    n: 63,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'GSS İterasyon Sayısı Hesabı',
    q: String.raw`<p>If Golden Section Search (GSS) algorithm is utilized to solve the following model with a final interval of uncertainty having a length less than \(0.3\), indicate the number of iterations that must be performed to converge the result? (do not utilize GSS, just find the number):</p>
\[\begin{aligned}
\min\ & x^2 + 3 \\
\text{s.t.}\ & -3 \le x \le 3
\end{aligned}\]`,
    ans: String.raw`\(k = 7\) iterasyon gerekir (\(L_7 = 6 \cdot 0.618^7 \approx 0.2066 < 0.3\)).`,
    sol: String.raw`<h4>1. Unimodality ve Başlangıç Aralığı</h4>
<p>\(f(x) = x^2 + 3\) fonksiyonu için \(f''(x) = 2 > 0\) olduğundan \(f\) strictly convex'tir; dolayısıyla bir minimizasyon probleminde \([-3, 3]\) aralığında <strong>unimodal</strong>dır ve GSS uygulanabilir.</p>
<p>Başlangıç belirsizlik aralığı \([a, b] = [-3, 3]\), başlangıç uzunluğu:</p>
\[L_0 = b - a = 3 - (-3) = 6\]

<h4>2. İterasyon Sayısı \(k\)'nın Bulunması</h4>
<p>Golden Section Search'ün her iterasyonunda belirsizlik aralığının uzunluğu \(r = 0.618\) katına iner. \(k\) iterasyon sonunda aralık uzunluğunun \(0.3\)'ten küçük olması için:</p>
\[L_0 \cdot r^k < \varepsilon \implies 6 \cdot (0.618)^k < 0.3 \implies (0.618)^k < 0.05\]
<p>Her iki tarafın doğal logaritmasını alalım (\(\ln(0.618) < 0\) olduğu için eşitsizlik yön değiştirir):</p>
\[k \ln(0.618) < \ln(0.05) \implies k > \frac{\ln(0.05)}{\ln(0.618)} \approx \frac{-2.9957}{-0.4813} \approx 6.2247\]
<p>İterasyon sayısı tam sayı olacağından yukarı yuvarlanır: <strong>\(k = 7\)</strong>.</p>
<ul>
  <li>Kontrol \(k = 6\): \(6 \cdot 0.618^6 \approx 0.3343 > 0.3\) (yetmez).</li>
  <li>Kontrol \(k = 7\): \(6 \cdot 0.618^7 \approx 0.2066 < 0.3\) ✓.</li>
</ul>`,
  },
  {
    n: 80,
    topic: 'nlp-search',
    ref: ['4.5', '4.6'],
    fig: 'assets/exams/q080.png',
    title: 'GSS vs Newton Karşılaştırması ve Newton Çözümü',
    q: String.raw`<p>Given the function</p>
\[\begin{aligned}
\min\ y &= -x^2 + 5x - 4x \cdot \sin(4x) \\
\text{s.t.}\ & -1 \le x \le 1
\end{aligned}\]
<p>decide which of the two optimization methods given below is more appropriate for solving the problem and solve the problem using the selected method.</p>
<ol type="a">
  <li>Golden Section Search with an interval of certainty level of \(0.50\).</li>
  <li>Newton's Method with a starting point of \(-0.6\) and a stopping tolerance of \(0.1\).</li>
</ol>
<p><em>Note: The angles denoted in the \(\sin(\cdot)\) function is in radians, not in degrees (\(\pi\text{ radians} = 180^\circ\)). The graph of the function is given below:</em></p>`,
    ans: String.raw`<strong>Newton's Method</strong> uygundur (fonksiyon \([-1, 1]\)'de unimodal değil); 1 iterasyonda \(x^{(1)} = -0.6383\), \(y = -5.0160\) (\(|y'| = 0.0013 < 0.1\)).`,
    sol: String.raw`<h4>1. Yöntem Seçimi: Neden Newton's Method?</h4>
<ul>
  <li><strong>Golden Section Search (GSS) uygun değildir:</strong> GSS'nin doğru çalışması için amaç fonksiyonunun arama aralığında <strong>unimodal</strong> olması (en fazla bir local minimum içermesi) gerekir. Verilen grafikte \(y(x)\)'in \([-1, 1]\) üzerinde birden fazla local extremum noktası açıkça görülmektedir: \(x \approx -0.64\) civarında bir local minimum (\(y \approx -5.02\)), \(x \approx 0.17\) civarında bir local maksimum (\(y \approx 0.39\)) ve \(x \approx 0.38\) civarında ikinci bir local minimum (\(y \approx 0.24\)). Fonksiyon \([-1, 1]\)'de <strong>unimodal olmadığı</strong> için GSS güvenilir değildir ve global minimumu kaçırabilir.</li>
  <li><strong>Newton's Method daha uygundur:</strong> Newton yöntemi tüm aralıkta unimodality şartı aramaz; türevlenebilir fonksiyonlarda 2. derece Taylor yaklaşımıyla hızlı yerel yakınsama sağlar. Grafikte global minimumun \(-0.6\) yakınında bulunduğu görülmekte ve verilen başlangıç noktası \(x^{(0)} = -0.6\) doğrudan bu minimumun çukurunda (lokal olarak strictly convex bölgede) yer almaktadır.</li>
</ul>

<h4>2. Türevlerin Hesaplanması (Radyan Cinsinden)</h4>
\[y(x) = -x^2 + 5x - 4x\sin(4x)\]
<p>Çarpım türeviyle birinci ve ikinci türevler:</p>
\[\begin{aligned}
y'(x) &= -2x + 5 - 4\sin(4x) - 16x\cos(4x) \\
y''(x) &= -2 - 16\cos(4x) - 16\cos(4x) + 64x\sin(4x) = -2 - 32\cos(4x) + 64x\sin(4x)
\end{aligned}\]
<p>Tek değişkenli Newton adımı (4.6.3): \(\Delta x = -\frac{y'(x^{(t)})}{y''(x^{(t)})}\) ve \(x^{(t+1)} = x^{(t)} + \Delta x\); durma koşulu \(|y'(x^{(t)})| < \epsilon_t = 0.1\).</p>

<h4>3. Newton İterasyonları (\(x^{(0)} = -0.6\))</h4>
<p><strong>Başlangıç (\(t = 0\)):</strong> \(x^{(0)} = -0.6\) için \(4x^{(0)} = -2.4\text{ rad}\), \(\sin(-2.4) \approx -0.6755\), \(\cos(-2.4) \approx -0.7374\):</p>
\[\begin{aligned}
y(-0.6) &= -0.36 - 3 - 4(-0.6)(-0.6755) \approx -4.9811 \\
y'(-0.6) &= 1.2 + 5 - 4(-0.6755) - 16(-0.6)(-0.7374) \approx 1.8229 \\
y''(-0.6) &= -2 - 32(-0.7374) + 64(-0.6)(-0.6755) \approx 47.5344
\end{aligned}\]
<p>\(|y'(-0.6)| = 1.8229 \ge 0.1\) olduğundan devam edilir. Newton adımı:</p>
\[\Delta x = -\frac{y'(-0.6)}{y''(-0.6)} = -1.8229 / 47.5344 \approx -0.0383 \implies x^{(1)} = -0.6 + (-0.0383) = -0.6383\]

<p><strong>İterasyon 1 kontrolü (\(t = 1\)):</strong> \(x^{(1)} = -0.6383\) için \(4x^{(1)} = -2.5532\text{ rad}\), \(\sin(-2.5532) \approx -0.5551\), \(\cos(-2.5532) \approx -0.8318\):</p>
\[\begin{aligned}
y(-0.6383) &= -(-0.6383)^2 + 5(-0.6383) - 4(-0.6383)(-0.5551) \approx -5.0160 \\
y'(-0.6383) &= 1.2766 + 5 - 4(-0.5551) - 16(-0.6383)(-0.8318) \approx 0.0013
\end{aligned}\]
<p>\(|y'(-0.6383)| = 0.0013 < 0.1\) durma toleransı sağlandığı için algoritma <strong>1. iterasyonda durur</strong>.</p>

<div class="box"><strong>Sonuç:</strong> \(x^* \approx -0.6383\), \(y^* \approx -5.0160\) (ve \(y''(-0.6383) \approx 47.29 > 0\) olduğundan local/global minimumdur).</div>
<div class="warnbox"><strong>Sınav tuzağı:</strong> Hesap makinesini mutlaka <strong>RAD (radyan)</strong> moduna alın; derece (DEG) modunda \(\sin(4x)\) ve \(\cos(4x)\) tamamen yanlış çıkar.</div>`,
  },
  {
    n: 113,
    topic: 'nlp-search',
    ref: ['4.5'],
    title: 'Kübik Fonksiyonda Unimodality ve GSS Uygulaması',
    q: String.raw`<p>Consider the following one dimensional minimization problem:</p>
\[\begin{aligned}
\max\ & -4x^3 + 4x^2 - x + 13 \\
\text{s.t.}\ & 0.4 \le x \le 2.4
\end{aligned}\]
<ol type="a">
  <li>Is the function given above is unimodal on \(\mathbb{R}\)? Is it possible to apply the Golden Section Search to this NLP? Why?</li>
  <li>How many iterations does it take the Golden Section Search to stop for a final interval of uncertainty having length less than \(0.1\)?</li>
  <li>Apply the Golden Section Search to solve the problem with a final interval of uncertainty having length less than \(1\).</li>
</ol>`,
    ans: String.raw`a) \(\mathbb{R}\)'de unimodal değil; \([0.4, 2.4]\)'te unimodal olduğu için GSS uygulanabilir. b) \(7\) iterasyon. c) \(2\) iterasyonda \([0.40, 1.164)\), uzunluk \(0.764 < 1\).`,
    sol: String.raw`<div class="warnbox"><strong>Sınav metni notu:</strong> Soru cümlesinde “minimization problem” yazsa da matematiksel modelde amaç açıkça <strong>\(\max\)</strong> olarak verilmiştir. Aşağıdaki çözümde modeldeki \(\max\) yönü esas alınmıştır (zaten \([0.4, 2.4]\) aralığında fonksiyon bir tepe noktası içerdiğinden \(\max\) için unimodaldır, \(\min\) için değildir).</div>

<h4>a) \(\mathbb{R}\) ve \([0.4, 2.4]\) Üzerinde Unimodality</h4>
<p>\(f(x) = -4x^3 + 4x^2 - x + 13\) fonksiyonunun birinci ve ikinci türevleri:</p>
\[\begin{aligned}
f'(x) &= -12x^2 + 8x - 1 = -(6x - 1)(2x - 1) = 0 \implies x \approx 0.1667 \text{ ve } x = 0.50 \\
f''(x) &= -24x + 8
\end{aligned}\]
<ul>
  <li>\(x \approx 0.1667\) noktasında \(f''(0.1667) = 4 > 0 \implies\) <strong>local minimum</strong> (\(f \approx 12.9259\)).</li>
  <li>\(x = 0.50\) noktasında \(f''(0.50) = -4 < 0 \implies\) <strong>local maximum</strong> (\(f = 13\)).</li>
</ul>
<p><strong>\(\mathbb{R}\) üzerinde unimodal mı?</strong> <strong>Hayır.</strong> Tüm \(\mathbb{R}\)'de bir local minimum ve bir local maksimuma sahip olduğu için (ayrıca \(x \to -\infty\)'da \(+\infty\)'a, \(x \to +\infty\)'da \(-\infty\)'a gittiği için) \(\mathbb{R}\) üzerinde unimodal değildir.</p>
<p><strong>Bu NLP'ye GSS uygulanabilir mi?</strong> <strong>Evet.</strong> Kısıt aralığı \([0.4, 2.4]\) incelendiğinde local minimum olan \(x \approx 0.1667\) aralık dışındadır. Aralık içinde yalnızca tek bir stationary point olan \(x = 0.50\) vardır: \(f\) fonksiyonu \([0.4, 0.50]\)'de kesin artan (\(f' > 0\)) ve \([0.50, 2.4]\)'te kesin azalan (\(f' < 0\)) olduğu için <strong>\([0.4, 2.4]\) aralığında unimodal</strong>dır. Bu nedenle GSS bu aralıkta güvenle uygulanabilir.</p>

<h4>b) Uzunluk \(< 0.1\) için İterasyon Sayısı</h4>
<p>Başlangıç aralığı \(L_0 = 2.4 - 0.4 = 2.0\) ve \(r = 0.618\):</p>
\[2.0 \cdot (0.618)^k < 0.1 \implies (0.618)^k < 0.05 \implies k > \frac{\ln(0.05)}{\ln(0.618)} \approx 6.2247\]
<p>Yukarı yuvarlandığında <strong>\(k = 7\) iterasyon</strong> gerekir (\(k=6 \implies 0.1114 > 0.1\), \(k=7 \implies 0.0689 < 0.1\)).</p>

<h4>c) Uzunluk \(< 1\) için GSS Uygulaması</h4>
<p>Gereken iterasyon sayısı: \(2.0 \cdot (0.618)^k < 1 \implies (0.618)^k < 0.50 \implies k > \frac{\ln(0.50)}{\ln(0.618)} \approx 1.4403 \implies \mathbf{k = 2}\) iterasyon.</p>
<p>Formüller (\(\max\) problemi, notlar 4.5.2): \(x_{LH} = b - r(b-a)\), \(x_{RH} = a + r(b-a)\), \(r = 0.618\).</p>
<table>
  <tr><th>It.</th><th>Mevcut Aralık</th><th>\(x_{LH}\)</th><th>\(x_{RH}\)</th><th>\(f(x_{LH})\)</th><th>\(f(x_{RH})\)</th><th>Karar (\(\max\))</th><th>Yeni Aralık</th><th>\(L_k\)</th></tr>
  <tr>
    <td>I</td>
    <td>\([0.40, 2.40]\)</td>
    <td>\(x_1 = 2.4 - 0.618(2.0) = 1.1640\)</td>
    <td>\(x_2 = 0.4 + 0.618(2.0) = 1.6360\)</td>
    <td>\(10.9472\)</td>
    <td>\(4.5550\)</td>
    <td>\(f(x_1) > f(x_2)\) (sağ atılır)</td>
    <td>\([0.40,\ 1.6360)\)</td>
    <td>\(1.2360\)</td>
  </tr>
  <tr>
    <td>II</td>
    <td>\([0.40, 1.6360)\)</td>
    <td>\(x_3 = 1.6360 - 0.618(1.2360) = 0.8722\)</td>
    <td>\(x_4 = x_1 = 1.1640\)</td>
    <td>\(12.5167\)</td>
    <td>\(10.9472\)</td>
    <td>\(f(x_3) > f(x_4)\) (sağ atılır)</td>
    <td>\([0.40,\ 1.1640)\)</td>
    <td>\(0.7640 < 1\) ✓</td>
  </tr>
</table>
<div class="box"><strong>Sonuç:</strong> 2 iterasyon sonunda optimal çözüm <strong>\([0.40, 1.1640)\)</strong> belirsizlik aralığındadır (uzunluk \(0.7640 < 1\); gerçek maksimum olan \(x^* = 0.50,\ f^* = 13\) bu aralığın içindedir).</div>`,
  },
]);
