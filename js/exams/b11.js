/* Çıkmış sorular – batch 11: Dynamic Programming (90, 95, 102, 103, 104, 108, 115, 116, 120) */
OR.addExam([
  /* ================================================================== 90 */
  {
    n: 90,
    topic: 'dp',
    ref: ['6.5'],
    title: 'Çarpımsal Amaçlı Tamsayılı NLP – DP',
    q: String.raw`<p>Solve the following integer non-linear programming model using dynamic programming.</p>
\[\begin{aligned}
\max\ Z &= (0.8 + \sqrt{x_1}) \cdot \ln(x_2 + 2) \cdot (0.5 + x_3) \\
\text{Subject to}\quad x_1 + x_2 + x_3 &= 3 \\
x_1, x_2, x_3 &\ge 0,\text{ and } x_1, x_2, x_3 \text{ are integers}
\end{aligned}\]`,
    ans: String.raw`\(x_1^* = 1,\; x_2^* = 0,\; x_3^* = 2\) ve \(Z^* = 1.8 \cdot \ln(2) \cdot 2.5 = 4.5\ln(2) \approx 3.12\) (\(3.1192\)).`,
    sol: String.raw`<h4>1. DP Formülasyonu (Çarpımsal Özyineleme)</h4>
<p>Amaç fonksiyonu üç pozitif çarpanın çarpımı şeklindedir: \(g_1(x_1) = 0.8 + \sqrt{x_1}\), \(g_2(x_2) = \ln(x_2 + 2)\), \(g_3(x_3) = 0.5 + x_3\). Tüm \(x_t \in \{0,1,2,3\}\) değerleri için \(g_t(x_t) > 0\) olduğundan çarpımsal (multiplicative) geriye özyineleme geçerlidir.</p>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3\) (karar verilen \(x_t\) değişkeni).</li>
  <li><b>State \(s_t\):</b> Stage \(t, \dots, 3\) için kalan toplam kaynak (\(s_t \in \{0, 1, 2, 3\}\), başlangıçta \(s_1 = 3\)).</li>
  <li><b>Decision \(x_t\):</b> \(t\). değişkene ayrılan tamsayı miktar; \(x_t \in \{0, 1, \dots, s_t\}\).</li>
  <li><b>Value function \(f_t(s_t)\):</b> Kalan kaynak \(s_t\) iken \(t, \dots, 3\) aşamalarından elde edilebilecek maksimum çarpım değeri.</li>
</ul>
\[
f_3(s_3) = 0.5 + s_3 \quad (x_3 = s_3\text{, çünkü } x_1 + x_2 + x_3 = 3)
\]
\[
f_t(s_t) = \max_{x_t \in \{0,\dots,s_t\}} \big\{\, g_t(x_t) \cdot f_{t+1}(s_t - x_t) \,\big\}, \quad t = 1, 2.
\]
<p>Not: Hesaplamalarda kullanılan logaritma ve karekök değerleri: \(\ln(2) \approx 0.6931\), \(\ln(3) \approx 1.0986\), \(\ln(4) \approx 1.3863\), \(\ln(5) \approx 1.6094\), \(\sqrt{2} \approx 1.4142\), \(\sqrt{3} \approx 1.7321\).</p>

<h4>2. Stage 3 (Geriye Başlangıç)</h4>
<p>Kısıt eşitlik (\(x_1 + x_2 + x_3 = 3\)) olduğundan kalan kaynağın tamamı \(x_3\)'e atanmak zorundadır (\(x_3^* = s_3\)):</p>
<table class="mtx">
  <tr><th>\(s_3\)</th><th>\(x_3^*\)</th><th>\(f_3(s_3) = 0.5 + s_3\)</th></tr>
  <tr><td>0</td><td>0</td><td class="hl">0.50</td></tr>
  <tr><td>1</td><td>1</td><td class="hl">1.50</td></tr>
  <tr><td>2</td><td>2</td><td class="hl">2.50</td></tr>
  <tr><td>3</td><td>3</td><td class="hl">3.50</td></tr>
</table>

<h4>3. Stage 2</h4>
<p>\(f_2(s_2) = \max_{0 \le x_2 \le s_2} \{ \ln(x_2 + 2) \cdot f_3(s_2 - x_2) \}\):</p>
<table class="mtx">
  <tr><th>\(s_2\)</th><th>\(x_2\)</th><th>\(\ln(x_2+2)\)</th><th>\(f_3(s_2-x_2)\)</th><th>Çarpım</th><th>\(f_2(s_2),\; x_2^*(s_2)\)</th></tr>
  <tr><td>0</td><td>0</td><td>0.6931</td><td>0.50</td><td class="hl">0.3466 *</td><td class="hl">\(f_2(0)=0.3466,\; x_2^*=0\)</td></tr>
  <tr><td>1</td><td>0</td><td>0.6931</td><td>1.50</td><td class="hl">1.0397 *</td><td class="hl">\(f_2(1)=1.0397,\; x_2^*=0\)</td></tr>
  <tr><td>1</td><td>1</td><td>1.0986</td><td>0.50</td><td>0.5493</td><td></td></tr>
  <tr><td>2</td><td>0</td><td>0.6931</td><td>2.50</td><td class="hl">1.7329 *</td><td class="hl">\(f_2(2)=1.7329,\; x_2^*=0\)</td></tr>
  <tr><td>2</td><td>1</td><td>1.0986</td><td>1.50</td><td>1.6479</td><td></td></tr>
  <tr><td>2</td><td>2</td><td>1.3863</td><td>0.50</td><td>0.6931</td><td></td></tr>
  <tr><td>3</td><td>0</td><td>0.6931</td><td>3.50</td><td>2.4260</td><td></td></tr>
  <tr><td>3</td><td>1</td><td>1.0986</td><td>2.50</td><td class="hl">2.7465 *</td><td class="hl">\(f_2(3)=2.7465,\; x_2^*=1\)</td></tr>
  <tr><td>3</td><td>2</td><td>1.3863</td><td>1.50</td><td>2.0794</td><td></td></tr>
  <tr><td>3</td><td>3</td><td>1.6094</td><td>0.50</td><td>0.8047</td><td></td></tr>
</table>

<h4>4. Stage 1 (\(s_1 = 3\))</h4>
<p>\(f_1(3) = \max_{0 \le x_1 \le 3} \{ (0.8 + \sqrt{x_1}) \cdot f_2(3 - x_1) \}\):</p>
<table class="mtx">
  <tr><th>\(s_1\)</th><th>\(x_1\)</th><th>\(0.8 + \sqrt{x_1}\)</th><th>\(f_2(3-x_1)\)</th><th>Çarpım</th><th>\(f_1(3),\; x_1^*(3)\)</th></tr>
  <tr><td>3</td><td>0</td><td>0.8000</td><td>2.7465</td><td>2.1972</td><td></td></tr>
  <tr><td>3</td><td>1</td><td>1.8000</td><td>1.7329</td><td class="hl">3.1192 *</td><td class="hl">\(f_1(3)=3.1192,\; x_1^*=1\)</td></tr>
  <tr><td>3</td><td>2</td><td>2.2142</td><td>1.0397</td><td>2.3022</td><td></td></tr>
  <tr><td>3</td><td>3</td><td>2.5321</td><td>0.3466</td><td>0.8775</td><td></td></tr>
</table>

<h4>5. İleriye İzleme (Optimal Çözüm)</h4>
<div class="box">
  <ul>
    <li>Stage 1 (\(s_1 = 3\)): \(x_1^* = 1 \implies\) kalan \(s_2 = 3 - 1 = 2\).</li>
    <li>Stage 2 (\(s_2 = 2\)): \(x_2^*(2) = 0 \implies\) kalan \(s_3 = 2 - 0 = 2\).</li>
    <li>Stage 3 (\(s_3 = 2\)): \(x_3^*(2) = 2\).</li>
    <li><b>Optimal çözüm:</b> \((x_1^*, x_2^*, x_3^*) = (1, 0, 2)\), <b>\(Z^* = 1.8 \cdot \ln(2) \cdot 2.5 \approx 3.1192\)</b>.</li>
  </ul>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Çarpımsal özyinelemede \(g_t(x_t)\) negatif değer alabilseydi \(\max\) operatörü doğrudan içeri dağıtılamazdı. Burada her \(g_t(x_t) > 0\) olduğunu kısaca belirtmek tam puan için önemlidir.</div>`,
  },

  /* ================================================================== 95 */
  {
    n: 95,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Tavla Bahis Politikası – Olasılıksal DP',
    q: String.raw`<p>A backgammon player will be playing three consecutive matches with friends tonight. For each match, he will have the opportunity to place an even bet that he will win; the amount bet can be any quantity of his choice between zero and the amount of money he still has left after the preceding matches. For each match, the probability is 0.5 that he will win the match and thus win the amount bet, whereas the probability is 0.5 that he will lose the match and thus lose the amount bet. He will begin with $75, and his goal is to have $100 at the end. (Because these are friendly matches, he does not want to end up with more than $100.) Therefore, he wants to find the optimal betting policy (including all ties) that maximizes the probability that he will have <b>exactly</b> $100 after the three matches (assume that the player will bet 0 or a multiple of $25).</p>
<p>Use <u>dynamic programming</u> to <u>solve</u> this problem.</p>
<p><em>(Definition of even bet: odds offering an equal chance of winning or losing, with the amount won being the same as the stake)</em></p>`,
    ans: String.raw`Maksimum olasılık \(f_1(75) = 0.75\). Tüm beraberliklerle birlikte 3 optimal politika vardır: Maç 1'de $0 veya $25 bahis; $75 ile Maç 2'de $25; $50 ile Maç 2'de $0 veya $50; Maç 3'te $50→$50, $75→$25, $100→$0.`,
    sol: String.raw`<h4>1. Olasılıksal DP Formülasyonu</h4>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3\) (oynanacak \(t\). maç).</li>
  <li><b>State \(s_t\):</b> \(t\). maçtan hemen önce oyuncunun elindeki para ($25'in katları: \(0, 25, 50, 75, 100, \dots\)). Başlangıç: \(s_1 = 75\).</li>
  <li><b>Decision \(x_t\):</b> \(t\). maçta yatırılan bahis; \(x_t \in \{0, 25, 50, \dots, s_t\}\).</li>
  <li><b>Value function \(f_t(s_t)\):</b> \(t\). maç başında \(s_t\) dolar varken, 3 maç sonunda <b>tam $100</b> ile bitirme olasılığının maksimumu.</li>
</ul>
<p>Sınır koşulu (3. maç sonrası, \(t=4\)): Oyuncu tam $100 istemektedir ($100'den fazlası da başarısız sayılır):</p>
\[
f_4(s_4) = \begin{cases} 1, & s_4 = 100 \\ 0, & s_4 \ne 100 \end{cases}
\]
<p>Geriye özyineleme (her maçta kazanma ve kaybetme olasılığı \(0.50\)):</p>
\[
f_t(s_t) = \max_{x_t \in \{0, 25, \dots, s_t\}} \big\{\, 0.50\,f_{t+1}(s_t + x_t) + 0.50\,f_{t+1}(s_t - x_t) \,\big\}, \quad t = 1, 2, 3.
\]
<p>Önce ana durum kümesi \(s_t \in \{0, 25, 50, 75, 100\}\) için tabloları kuralım; ayrıca bahis sonucu $100'ü aşan ara durumların (\(125, 150\)) optimal olmadığını Stage 1'de doğrudan kontrol edeceğiz.</p>

<h4>2. Stage 3 (Son Maç)</h4>
<table class="mtx">
  <tr><th>\(s_3\)</th><th>\(x_3 = 0\)</th><th>\(x_3 = 25\)</th><th>\(x_3 = 50\)</th><th>\(x_3 = 75\)</th><th>\(x_3 = 100\)</th><th>\(f_3(s_3)\)</th><th>\(x_3^*(s_3)\)</th></tr>
  <tr><td>$0</td><td class="hl">0.00 *</td><td>—</td><td>—</td><td>—</td><td>—</td><td>0.00</td><td>$0</td></tr>
  <tr><td>$25</td><td class="hl">0.00 *</td><td class="hl">0.00 *</td><td>—</td><td>—</td><td>—</td><td>0.00</td><td>$0 veya $25</td></tr>
  <tr><td>$50</td><td>0.00</td><td>0.00</td><td class="hl">0.50 *</td><td>—</td><td>—</td><td>0.50</td><td>$50</td></tr>
  <tr><td>$75</td><td>0.00</td><td class="hl">0.50 *</td><td>0.00</td><td>0.00</td><td>—</td><td>0.50</td><td>$25</td></tr>
  <tr><td>$100</td><td class="hl">1.00 *</td><td>0.00</td><td>0.00</td><td>0.00</td><td>0.00</td><td>1.00</td><td>$0</td></tr>
</table>
<p><small>Not: Ara maçlarda $100'ü aşmaya izin verilseydi, \(s_3 = 125 \implies x_3^* = 25\) ile \(f_3(125) = 0.50\) (kaybedince $100 olur); \(s_3 = 150 \implies x_3^* = 50\) ile \(f_3(150) = 0.50\) ve genel olarak her \(s_3 > 100\) için \(x_3^* = s_3 - 100\) ile \(f_3(s_3) = 0.50\) bulunur.</small></p>

<h4>3. Stage 2 (İkinci Maç)</h4>
<p>Örnek hesaplamalar: \(s_2 = 50\) için \(x_2=0 \Rightarrow 0.50(0.50)+0.50(0.50)=0.50\); \(x_2=25 \Rightarrow 0.50\,f_3(75)+0.50\,f_3(25)=0.25\); \(x_2=50 \Rightarrow 0.50\,f_3(100)+0.50\,f_3(0)=0.50\). \(s_2=75\) için \(x_2=25 \Rightarrow 0.50\,f_3(100)+0.50\,f_3(50)=0.75\).</p>
<table class="mtx">
  <tr><th>\(s_2\)</th><th>\(x_2 = 0\)</th><th>\(x_2 = 25\)</th><th>\(x_2 = 50\)</th><th>\(x_2 = 75\)</th><th>\(x_2 = 100\)</th><th>\(f_2(s_2)\)</th><th>\(x_2^*(s_2)\)</th></tr>
  <tr><td>$0</td><td class="hl">0.00 *</td><td>—</td><td>—</td><td>—</td><td>—</td><td>0.00</td><td>$0</td></tr>
  <tr><td>$25</td><td>0.00</td><td class="hl">0.25 *</td><td>—</td><td>—</td><td>—</td><td>0.25</td><td>$25</td></tr>
  <tr><td>$50</td><td class="hl">0.50 *</td><td>0.25</td><td class="hl">0.50 *</td><td>—</td><td>—</td><td>0.50</td><td>$0 veya $50</td></tr>
  <tr><td>$75</td><td>0.50</td><td class="hl">0.75 *</td><td>0.25</td><td>0.25</td><td>—</td><td>0.75</td><td>$25</td></tr>
  <tr><td>$100</td><td class="hl">1.00 *</td><td>0.50</td><td>0.50</td><td>0.25</td><td>0.25</td><td>1.00</td><td>$0</td></tr>
</table>
<p><small>Not: $100 üzeri ara durumlar serbest bırakılsa dahi \(f_2(125) = 0.50\,f_3(150)+0.50\,f_3(100) = 0.75\) (\(x_2^*=25\)) ve \(f_2(150) = 0.50\,f_3(200)+0.50\,f_3(100) = 0.75\) (\(x_2^*=50\)) elde edilir.</small></p>

<h4>4. Stage 1 (İlk Maç, \(s_1 = \$75\))</h4>
<table class="mtx">
  <tr><th>\(s_1\)</th><th>\(x_1\)</th><th>\(0.50\,f_2(s_1+x_1) + 0.50\,f_2(s_1-x_1)\)</th><th>\(f_1(75)\)</th><th>\(x_1^*(75)\)</th></tr>
  <tr><td>$75</td><td>$0</td><td class="hl">\(0.50(0.75) + 0.50(0.75) = 0.75\) *</td><td class="hl">0.75</td><td class="hl">$0 veya $25</td></tr>
  <tr><td>$75</td><td>$25</td><td class="hl">\(0.50(1.00) + 0.50(0.50) = 0.75\) *</td><td></td><td></td></tr>
  <tr><td>$75</td><td>$50</td><td>\(0.50(0.75) + 0.50(0.25) = 0.50\)</td><td></td><td></td></tr>
  <tr><td>$75</td><td>$75</td><td>\(0.50(0.75) + 0.50(0.00) = 0.375\)</td><td></td><td></td></tr>
</table>
<p>Görüldüğü gibi ara adımlarda $100'ü aşan bahisler (\(x_1 = 50\) ve \(x_1 = 75\)) serbest bırakılsa bile kesinlikle alt-optimaldir (\(0.50 < 0.75\) ve \(0.375 < 0.75\)).</p>

<h4>5. Tüm Optimal Bahis Politikaları (Beraberlikler Dahil)</h4>
<div class="box">
  <p><b>Maksimum olasılık: \(f_1(75) = 0.75\) (%75).</b> Başlangıçta \(s_1 = \$75\) iken izlenebilecek <b>3 farklı optimal politika</b> vardır:</p>
  <ol>
    <li><b>Politika 1:</b> 1. maçta <b>$0</b> bahis (elde $75 kalır) → 2. maçta <b>$25</b> bahis → kazanırsa ($100) 3. maçta <b>$0</b>; kaybederse ($50) 3. maçta <b>$50</b> bahis.</li>
    <li><b>Politika 2a:</b> 1. maçta <b>$25</b> bahis → kazanırsa ($100) 2. ve 3. maçta <b>$0</b>; kaybederse ($50) 2. maçta <b>$0</b> (elde $50 kalır) → 3. maçta <b>$50</b> bahis.</li>
    <li><b>Politika 2b:</b> 1. maçta <b>$25</b> bahis → kazanırsa ($100) 2. ve 3. maçta <b>$0</b>; kaybederse ($50) 2. maçta <b>$50</b> bahis → kazanırsa ($100) 3. maçta <b>$0</b>; kaybederse ($0) 3. maçta <b>$0</b> bahis.</li>
  </ol>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Soru <em>"(including all ties)"</em> diyerek tüm beraberlikleri istemektedir. Hem 1. maçtaki \(x_1^*(75) \in \{0, 25\}\) hem de 2. maçtaki \(x_2^*(50) \in \{0, 50\}\) beraberliğini göstermek gerekir. Ayrıca $100'e ulaşıldığında kalan maçlarda mutlaka $0 bahis yapılır.</div>`,
  },

  /* ================================================================== 102 */
  {
    n: 102,
    topic: 'dp',
    ref: ['6.2'],
    title: 'Ağda En Uzun Yol (Longest Path) – DP',
    fig: 'assets/exams/q102.png',
    q: String.raw`<p>Determine the <b>longest path</b> from node <b>a</b> to node <b>i</b> in the network given in the following figure using dynamic programming (you do not need formulate recursion for the problem). On each arc its distance is given.</p>`,
    ans: String.raw`En uzun yol: \(a \to b \to d \to f \to g \to i\), toplam uzunluk \(f(a) = 40\).`,
    sol: String.raw`<h4>1. Ağdaki Yaylar ve Geriye Çalışma Sırası</h4>
<p>Şekildeki yönlü çevrimsiz ağda (DAG) 13 yay vardır: \(a\to b\ (9)\), \(a\to c\ (9)\), \(b\to d\ (10)\), \(c\to d\ (9)\), \(c\to e\ (9)\), \(d\to g\ (8)\), \(d\to f\ (6)\), \(e\to h\ (11)\), \(f\to g\ (7)\), \(f\to i\ (10)\), \(f\to h\ (4)\), \(g\to i\ (8)\), \(h\to i\ (7)\).</p>
<p>Ağ sabit katmanlı olmadığından (\(d\to g\) ve \(f\to g\), \(f\to i\) ve \(f\to h\to i\) farklı sayıda yay içerir), geriye doğru <b>ters topolojik sırada</b> hesaplarız: \(f(u)\), \(u\) düğümünden \(i\)'ye giden en uzun yolun uzunluğudur (\(f(i) = 0\) ve \(f(u) = \max_{(u,v)}\{c_{uv} + f(v)\}\)).</p>

<h4>2. Geriye Doğru DP Hesaplamaları</h4>
<table class="mtx">
  <tr><th>Düğüm \(u\)</th><th>Aday geçişler \(c_{uv} + f(v)\)</th><th>\(f(u)\)</th><th>Optimal sonraki düğüm</th></tr>
  <tr><td>\(i\)</td><td>Hedef düğüm</td><td class="hl">0</td><td>—</td></tr>
  <tr><td>\(g\)</td><td>\(g \to i:\; 8 + f(i) = 8 + 0 = \mathbf{8}^*\)</td><td class="hl">8</td><td>\(i\)</td></tr>
  <tr><td>\(h\)</td><td>\(h \to i:\; 7 + f(i) = 7 + 0 = \mathbf{7}^*\)</td><td class="hl">7</td><td>\(i\)</td></tr>
  <tr><td>\(f\)</td><td>\(f \to g:\; 7 + 8 = \mathbf{15}^*\),\; \(f \to i:\; 10 + 0 = 10\),\; \(f \to h:\; 4 + 7 = 11\)</td><td class="hl">15</td><td>\(g\)</td></tr>
  <tr><td>\(e\)</td><td>\(e \to h:\; 11 + 7 = \mathbf{18}^*\)</td><td class="hl">18</td><td>\(h\)</td></tr>
  <tr><td>\(d\)</td><td>\(d \to g:\; 8 + 8 = 16\),\; \(d \to f:\; 6 + 15 = \mathbf{21}^*\)</td><td class="hl">21</td><td>\(f\)</td></tr>
  <tr><td>\(b\)</td><td>\(b \to d:\; 10 + 21 = \mathbf{31}^*\)</td><td class="hl">31</td><td>\(d\)</td></tr>
  <tr><td>\(c\)</td><td>\(c \to d:\; 9 + 21 = \mathbf{30}^*\),\; \(c \to e:\; 9 + 18 = 27\)</td><td class="hl">30</td><td>\(d\)</td></tr>
  <tr><td>\(a\)</td><td>\(a \to b:\; 9 + 31 = \mathbf{40}^*\),\; \(a \to c:\; 9 + 30 = 39\)</td><td class="hl">40</td><td>\(b\)</td></tr>
</table>

<h4>3. İleriye İzleme ve Sonuç</h4>
<div class="box">
  <p>\(a\) düğümünden başlayıp her adımda optimal sonraki düğümü izleyelim:</p>
  <p><b>Optimal en uzun yol:</b> \(a \to b \to d \to f \to g \to i\)</p>
  <p><b>Toplam uzunluk:</b> \(9 + 10 + 6 + 7 + 8 = \mathbf{40}\) (tekil optimal çözüm; en yakın rakip \(a \to c \to d \to f \to g \to i = 39\)).</p>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Bu soruda <b>longest path</b> (maksimizasyon) isteniyor, shortest path değil! Ayrıca \(f\) düğümünü hesaplamadan \(d\)'ye geçilemez; çünkü \(d\to f\) yayı vardır. Önce \(g\) ve \(h\), sonra \(f\) ve \(e\), ardından \(d\) hesaplanmalıdır.</div>`,
  },

  /* ================================================================== 103 */
  {
    n: 103,
    topic: 'dp',
    ref: ['6.7'],
    title: '5 Yıllık Yatırım – Olasılıksal DP Özyinelemesi',
    q: String.raw`<p>Imagine that you have $5,000 to invest and that you will have an opportunity to invest that amount in either of two investments (\(k = A\) or \(B\)) at the beginning of each of the next 5 years. Both investments have uncertain returns. For investment \(k\), if you invest \(x\) dollars you will win \(y\) dollars with a probability of \(p_k(x, y)\) (\(k = A, B\)). You are allowed to make only one investment (\(A\) or \(B\)) each year, and you can invest at most available money at the beginning of the year each time. (Any additional money accumulated is left idle.)</p>
<ol type="a">
  <li>Formulate a dynamic programming recursion to find the investment policy that maximizes the expected amount of money you will have after 5 years.</li>
  <li>Suppose that your aim is to have at least $10,000 at the end of year 5. How would you formulate a dynamic programming recursion for this new situation to find the investment policy that maximizes the probability that you will have at least $10,000 after 5 years.</li>
</ol>`,
    ans: String.raw`Her iki şıkta da \(f_t(s_t) = \max_{k \in \{A,B\},\; 0 \le x_t \le s_t} \sum_y p_k(x_t, y)\, f_{t+1}(s_t - x_t + y)\) (\(t=1,\dots,5\)); sadece sınır koşulu değişir: (a) \(f_6(s_6)=s_6\), (b) \(f_6(s_6)=1\) (\(s_6 \ge 10000\)), \(0\) (\(s_6 < 10000\)). Hedef \(f_1(5000)\).`,
    sol: String.raw`<h4>Ortak DP Bileşenleri</h4>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3, 4, 5\) (\(t\). yılın başı).</li>
  <li><b>State \(s_t\):</b> \(t\). yılın başında elde bulunan toplam para (dolar cinsinden). Başlangıç durumu \(s_1 = 5000\).</li>
  <li><b>Decision \((k_t, x_t)\):</b> \(t\). yılda seçilen yatırım türü \(k_t \in \{A, B\}\) ve yatırılan tutar \(x_t\), burada izin verilen karar kümesi \(0 \le x_t \le s_t\)'dir. (Yatırım yapmama kararı \(x_t = 0\) ile temsil edilir; \(p_k(0,0)=1\).)</li>
  <li><b>Durum geçişi (State transition):</b> \(s_t\) paradan \(x_t\) kadarı \(k_t\) yatırımına yatırılır; kalan \(s_t - x_t\) atıl (idle) tutulur. Yatırımdan \(p_{k_t}(x_t, y)\) olasılıkla \(y\) dolar geri dönüş (brüt kazanç) elde edilirse gelecek yılın başındaki para:
  \[
  s_{t+1} = s_t - x_t + y.
  \]
  <small>(Not: Eğer \(y\) brüt ödeme yerine yatırılan \(x_t\) üzerine <em>net kâr/zarar</em> olarak yorumlanırsa geçiş denklemi \(s_{t+1} = s_t + y\) olur; aşağıda standart brüt getiri tanımı \(s_{t+1} = s_t - x_t + y\) kullanılmıştır.)</small></li>
</ul>

<h4>a) 5 Yıl Sonunda Beklenen Parayı Maksimize Eden Özyineleme</h4>
<p><b>Value function:</b> \(f_t(s_t) =\) \(t\). yılın başında \(s_t\) dolar mevcutken, \(t, t+1, \dots, 5\). yıllar boyunca optimal yatırım politikası izlendiğinde <b>5. yıl sonunda elde edilecek maksimum beklenen para</b>.</p>
<p><b>Sınır koşulu (5. yılın sonu, \(t = 6\)):</b> Artık yatırım dönemi bittiği için eldeki para doğrudan terminal değerdir:</p>
\[
f_6(s_6) = s_6
\]
<p><b>Geriye özyineleme (\(t = 5, 4, 3, 2, 1\)):</b></p>
\[
f_t(s_t) = \max_{\substack{k \in \{A, B\} \\ 0 \le x_t \le s_t}} \left\{ \sum_{y} p_k(x_t, y)\, f_{t+1}(s_t - x_t + y) \right\}
\]
<p><b>Çözüm prosedürü ve hedef:</b> \(f_6(s_6) = s_6\) ile başlayıp geriye doğru \(f_5 \to f_4 \to f_3 \to f_2 \to f_1\) hesaplanır. Aranan optimal beklenen son servet <b>\(f_1(5000)\)</b> değeridir.</p>

<h4>b) 5 Yıl Sonunda En Az $10,000 Olma Olasılığını Maksimize Eden Özyineleme</h4>
<p><b>Value function:</b> \(f_t(s_t) =\) \(t\). yılın başında \(s_t\) dolar varken, optimal politika izlenerek 5. yıl sonunda <b>en az $10,000'e sahip olma olasılığının maksimumu</b>.</p>
<p>Özyineleme yapısı (stage, state, decision ve beklenen değer operatörü) <b>birebir aynıdır</b>; yalnızca 5. yıl sonundaki <b>sınır koşulu (boundary condition)</b> 0–1 gösterge fonksiyonuna dönüşür:</p>
\[
f_6(s_6) = \begin{cases} 1, & s_6 \ge 10000 \\ 0, & s_6 < 10000 \end{cases}
\]
<p><b>Geriye özyineleme (\(t = 5, 4, 3, 2, 1\)):</b></p>
\[
f_t(s_t) = \max_{\substack{k \in \{A, B\} \\ 0 \le x_t \le s_t}} \left\{ \sum_{y} p_k(x_t, y)\, f_{t+1}(s_t - x_t + y) \right\}
\]
<p><b>Çözüm prosedürü ve hedef:</b> Aynı şekilde geriye doğru \(f_5 \to \dots \to f_1\) hesaplanır ve aranan maksimum başarı olasılığı <b>\(f_1(5000)\)</b> olur.</p>

<div class="box"><b>Yorum:</b> (a) ve (b) şıklarının özyineleme denklemi aynı görünse de <b>optimal politikalar farklı olabilir</b>. (a) şıkkında riskten bağımsız olarak en yüksek beklenen getiriyi veren yatırım seçilirken, (b) şıkkında $10,000 eşiğine ulaşıldığında (\(s_t \ge 10000\)) hiç risk almamak (\(x_t = 0\)) optimaldir; eşiğin altındayken ise yüksek varyanslı bir yatırım $10,000'e sıçrama şansı verdiği için tercih edilebilir.</div>`,
  },

  /* ================================================================== 104 */
  {
    n: 104,
    topic: 'dp',
    ref: ['6.8'],
    title: 'Silver-Meal Grafiğinden Plan & Wagner-Whitin',
    fig: 'assets/exams/q104.png',
    q: String.raw`<p>A decision maker wants to find a production plan with minimum cost for the next 8 months using Silver-Meal Heuristic method. Through the application of the method, he obtains average per-period costs as shown in the following graphic. Let inventory holding cost \(h = 1\) and variable production cost \(c = 10\), first month's demand is 60 units and assume there is no inventory at the beginning of month 1.</p>
<ol type="a">
  <li>Find the resulting production plan of Silver-Meal Heuristic. What is the total cost of this production plan (calculate related data from the graphic)?</li>
  <li>How would the total cost change if the decision maker uses Wagner-Whitin Algorithm instead of Silver-Meal Heuristic? Why? Discuss the possible result of Wagner-Whitin Algorithm compared to the result of Silver-Meal Heuristic (do not solve the problem using Wagner-Whitin Algorithm).</li>
</ol>`,
    ans: String.raw`(a) \(K = 80\), talepler \(d = (60, 30, 50, 40, 15, 30, 50, 70)\); S-M üretim planı \(x_1=90,\; x_3=105,\; x_6=80,\; x_8=70\) (diğer aylar 0); toplam maliyet \(3920\) (setup \(320\) + holding \(150\) + değişken üretim \(3450\)). (b) Wagner-Whitin optimal olduğundan \(TC_{\text{WW}} \le 3920\).`,
    sol: String.raw`<h4>a) Silver-Meal Grafiğinden Verilerin ve Üretim Planının Çıkarılması</h4>
<p>Silver-Meal (S-M) sezgiseli değişken üretim maliyetini (\(c \sum d_t\) sabit olduğu için) dışarıda bırakarak dönem başı ortalama maliyeti \(AC(t) = \frac{TC(t)}{t} = \frac{K + HC(t)}{t}\) izler ve \(AC(t+1) > AC(t)\) olduğunda durup \(t^*\) dönemlik üretim yapar. İlk dönemde stok maliyeti \(0\) olduğundan her iterasyonun ilk noktasında \(AC(1) = K\)'dır.</p>
<ul>
  <li><b>Setup maliyeti \(K\):</b> Her üç iterasyonun başlangıç noktasında \(AC(1) = 80 \implies \mathbf{K = 80}\).</li>
  <li><b>Verilenler:</b> \(h = 1\), \(c = 10\), \(d_1 = 60\), başlangıç stoku \(i_0 = 0\).</li>
</ul>

<p><b>İterasyon 1 (1. aydan başlayarak):</b> Grafik noktaları: Ay 1 \(\to 80\), Ay 2 \(\to 55\), Ay 3 \(\to 70\).</p>
<ul>
  <li>\(t = 1\) (Ay 1): \(AC(1) = 80 \implies TC(1) = K = 80\).</li>
  <li>\(t = 2\) (Ay 1–2): \(AC(2) = 55 \implies TC(2) = 2 \times 55 = 110 = K + 1 \cdot h \cdot d_2 = 80 + d_2 \implies \mathbf{d_2 = 30}\).</li>
  <li>\(t = 3\) (Ay 1–3): \(AC(3) = 70 \implies TC(3) = 3 \times 70 = 210 = 110 + 2 \cdot h \cdot d_3 = 110 + 2d_3 \implies \mathbf{d_3 = 50}\).</li>
  <li>\(AC(3) = 70 > AC(2) = 55\) olduğu için durulur: <b>1. ayda 1 ve 2. ayın talebi üretilir</b> (\(x_1 = d_1 + d_2 = 60 + 30 = 90\), \(x_2 = 0\)).</li>
</ul>

<p><b>İterasyon 2 (3. aydan başlayarak):</b> Grafik noktaları: Ay 3 \(\to 80\), Ay 4 \(\to 60\), Ay 5 \(\to 50\), Ay 6 \(\to 60\).</p>
<ul>
  <li>\(t = 1\) (Ay 3): \(AC(1) = 80 \implies TC(1) = 80\).</li>
  <li>\(t = 2\) (Ay 3–4): \(AC(2) = 60 \implies TC(2) = 2 \times 60 = 120 = 80 + d_4 \implies \mathbf{d_4 = 40}\).</li>
  <li>\(t = 3\) (Ay 3–5): \(AC(3) = 50 \implies TC(3) = 3 \times 50 = 150 = 120 + 2d_5 \implies \mathbf{d_5 = 15}\).</li>
  <li>\(t = 4\) (Ay 3–6): \(AC(4) = 60 \implies TC(4) = 4 \times 60 = 240 = 150 + 3d_6 \implies \mathbf{d_6 = 30}\).</li>
  <li>\(AC(4) = 60 > AC(3) = 50\) olduğu için durulur: <b>3. ayda 3, 4 ve 5. ayın talebi üretilir</b> (\(x_3 = 50 + 40 + 15 = 105\), \(x_4 = x_5 = 0\)).</li>
</ul>

<p><b>İterasyon 3 (6. aydan başlayarak):</b> Grafik noktaları: Ay 6 \(\to 80\), Ay 7 \(\to 65\), Ay 8 \(\to 90\).</p>
<ul>
  <li>\(t = 1\) (Ay 6): \(AC(1) = 80 \implies TC(1) = 80\).</li>
  <li>\(t = 2\) (Ay 6–7): \(AC(2) = 65 \implies TC(2) = 2 \times 65 = 130 = 80 + d_7 \implies \mathbf{d_7 = 50}\).</li>
  <li>\(t = 3\) (Ay 6–8): \(AC(3) = 90 \implies TC(3) = 3 \times 90 = 270 = 130 + 2d_8 \implies \mathbf{d_8 = 70}\).</li>
  <li>\(AC(3) = 90 > AC(2) = 65\) olduğu için durulur: <b>6. ayda 6 ve 7. ayın talebi üretilir</b> (\(x_6 = 30 + 50 = 80\), \(x_7 = 0\)).</li>
</ul>

<p><b>İterasyon 4 (8. ay — kalan tek dönem):</b> İterasyon 3, 7. ayda durduğu için 8. ayın talebi henüz karşılanmamıştır. Son dönem olduğundan <b>8. ayda yalnızca 8. ay için üretim yapılır</b> (\(x_8 = d_8 = 70\); \(TC(1) = K = 80\)).</p>

<h4>Üretim Planı ve Toplam Maliyet Özeti</h4>
<table class="mtx">
  <tr><th>Ay \(t\)</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>Toplam</th></tr>
  <tr><td>Talep \(d_t\)</td><td>60</td><td>30</td><td>50</td><td>40</td><td>15</td><td>30</td><td>50</td><td>70</td><td><b>345</b></td></tr>
  <tr><td>Üretim \(x_t\)</td><td class="hl">90</td><td>0</td><td class="hl">105</td><td>0</td><td>0</td><td class="hl">80</td><td>0</td><td class="hl">70</td><td><b>345</b></td></tr>
  <tr><td>Dönem sonu stok \(i_t\)</td><td>30</td><td>0</td><td>55</td><td>15</td><td>0</td><td>50</td><td>0</td><td>0</td><td><b>150</b></td></tr>
  <tr><td>Setup maliyeti</td><td>80</td><td>0</td><td>80</td><td>0</td><td>0</td><td>80</td><td>0</td><td>80</td><td><b>320</b></td></tr>
  <tr><td>Stok maliyeti (\(h=1\))</td><td>30</td><td>0</td><td>55</td><td>15</td><td>0</td><td>50</td><td>0</td><td>0</td><td><b>150</b></td></tr>
</table>
<div class="box">
  <ul>
    <li>Setup + stok tutma maliyeti: \(320 + 150 = 470\) (veya doğrudan parti maliyetlerinden: \(110 + 150 + 130 + 80 = 470\)).</li>
    <li>Değişken üretim maliyeti: \(c \sum_{t=1}^{8} d_t = 10 \times 345 = 3450\).</li>
    <li><b>Silver-Meal toplam maliyeti:</b> \(TC_{\text{SM}} = 320 + 150 + 3450 = \mathbf{3920}\).</li>
  </ul>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> İki yaygın hata vardır: (1) İterasyon 3 yalnızca 6 ve 7. ayları kapsadığı halde <b>8. aydaki 4. kurulumu (\(x_8 = 70\), setup \(= 80\)) unutmak</b>; (2) Toplam maliyete değişken üretim maliyetini (\(10 \times 345 = 3450\)) eklememek.</div>

<h4>b) Wagner-Whitin Algoritması ile Karşılaştırma</h4>
<ul>
  <li><b>Optimalite garantisi (\(TC_{\text{WW}} \le TC_{\text{SM}}\)):</b> Wagner-Whitin algoritması dinamik programlama temelli <b>kesin (exact)</b> bir yöntemdir ve 8 aylık tüm ufuk boyunca global minimum maliyeti garanti eder. Silver-Meal ise yalnızca yerel ortalama maliyete (\(AC\)) bakıp ilk artışta duran miyop (greedy) bir <b>sezgisel (heuristic)</b> yöntemdir. Bu nedenle Wagner-Whitin'in vereceği toplam maliyet Silver-Meal'in bulduğu \(3920\)'den <b>büyük olamaz</b>; ya <b>daha düşük</b> ya da <b>eşit</b> çıkar (\(TC_{\text{WW}} \le 3920\)).</li>
  <li><b>Neden fark oluşabilir?</b> Silver-Meal dönem sonundaki ufuk etkisini (end-of-horizon effect) görmezden gelir (örneğin 6. aydaki kararında 8. ayı tek başına bırakmanın maliyetini global olarak değerlendirmez) ve \(AC(t)\)'deki ilk yerel minimumda durur; daha ileride düşebilecek bir ortalama maliyeti kaçırabilir.</li>
  <li><b>Pratik yakınlık:</b> Ders notlarında (Bölüm 6.8.3, Peterson &amp; Silver) belirtildiği gibi, Silver-Meal pek çok dinamik parti büyüklüğü probleminde Wagner-Whitin ile <b>aynı optimal planı</b> verir; fark oluştuğunda da çoğunlukla optimal maliyetin <b>%1'inden daha az</b> üzerinde kalır. Dolayısıyla Wagner-Whitin kullanıldığında maliyet ya değişmez (\(3920\)) ya da az miktarda düşer.</li>
</ul>`,
  },

  /* ================================================================== 108 */
  {
    n: 108,
    topic: 'dp',
    ref: ['6.5'],
    title: 'Kısıtlı Tamsayılı NLP – DP Kaynak Dağıtımı',
    q: String.raw`<p>Solve the following mathematical program using dynamic programming.</p>
\[\begin{aligned}
\max\ z &= (x_1 - 1)^2 + (x_2 - 2)^3 + \sqrt{x_3 + 1} \\
\text{s.t.}\quad x_1 + x_2 + x_3 &= 4 \\
x_2 &\le 3 \\
x_1, x_2, x_3 &\ge 0 \text{ and all variables are integer.}
\end{aligned}\]`,
    ans: String.raw`\(x_1^* = 3,\; x_2^* = 1,\; x_3^* = 0\) ve \(z^* = 4.00\).`,
    sol: String.raw`<h4>1. DP Formülasyonu</h4>
<p>Amaç fonksiyonu ayrılabilir ve toplamsaldır: \(g_1(x_1) = (x_1 - 1)^2\), \(g_2(x_2) = (x_2 - 2)^3\), \(g_3(x_3) = \sqrt{x_3 + 1}\).</p>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3\) (\(x_t\) değişkeni).</li>
  <li><b>State \(s_t\):</b> Stage \(t, \dots, 3\) için kalan kaynak (\(s_t \in \{0, 1, 2, 3, 4\}\), başlangıçta \(s_1 = 4\)).</li>
  <li><b>Decision \(x_t\):</b> İzin verilen değerler: \(x_1 \in \{0,\dots,s_1\}\), \(x_2 \in \{0,\dots,\min(s_2, 3)\}\) (\(x_2 \le 3\) kısıtı!), \(x_3 = s_3\) (eşitlik kısıtı nedeniyle).</li>
  <li><b>Recursion:</b> \(f_3(s_3) = \sqrt{s_3 + 1}\) ve \(f_t(s_t) = \max_{x_t} \{ g_t(x_t) + f_{t+1}(s_t - x_t) \}\) (\(t = 1, 2\)).</li>
</ul>

<h4>2. Stage 3 (\(x_3 = s_3\))</h4>
<table class="mtx">
  <tr><th>\(s_3\)</th><th>\(x_3^*\)</th><th>\(f_3(s_3) = \sqrt{s_3 + 1}\)</th></tr>
  <tr><td>0</td><td>0</td><td class="hl">1.0000</td></tr>
  <tr><td>1</td><td>1</td><td class="hl">1.4142</td></tr>
  <tr><td>2</td><td>2</td><td class="hl">1.7321</td></tr>
  <tr><td>3</td><td>3</td><td class="hl">2.0000</td></tr>
  <tr><td>4</td><td>4</td><td class="hl">2.2361</td></tr>
</table>

<h4>3. Stage 2 (\(0 \le x_2 \le \min(s_2, 3)\))</h4>
<p>Dikkat: \(g_2(0) = -8\), \(g_2(1) = -1\), \(g_2(2) = 0\), \(g_2(3) = 1\). Ayrıca \(s_2 = 4\) durumunda \(x_2 = 4\) <b>yasaktır</b> (\(x_2 \le 3\)).</p>
<table class="mtx">
  <tr><th>\(s_2\)</th><th>\(x_2\)</th><th>\((x_2 - 2)^3\)</th><th>\(f_3(s_2 - x_2)\)</th><th>Toplam</th><th>\(f_2(s_2),\; x_2^*(s_2)\)</th></tr>
  <tr><td>0</td><td>0</td><td>−8</td><td>1.0000</td><td class="hl">−7.0000 *</td><td class="hl">\(f_2(0)=-7,\; x_2^*=0\)</td></tr>
  <tr><td>1</td><td>0</td><td>−8</td><td>1.4142</td><td>−6.5858</td><td></td></tr>
  <tr><td>1</td><td>1</td><td>−1</td><td>1.0000</td><td class="hl">0.0000 *</td><td class="hl">\(f_2(1)=0,\; x_2^*=1\)</td></tr>
  <tr><td>2</td><td>0</td><td>−8</td><td>1.7321</td><td>−6.2679</td><td></td></tr>
  <tr><td>2</td><td>1</td><td>−1</td><td>1.4142</td><td>0.4142</td><td></td></tr>
  <tr><td>2</td><td>2</td><td>0</td><td>1.0000</td><td class="hl">1.0000 *</td><td class="hl">\(f_2(2)=1,\; x_2^*=2\)</td></tr>
  <tr><td>3</td><td>0</td><td>−8</td><td>2.0000</td><td>−6.0000</td><td></td></tr>
  <tr><td>3</td><td>1</td><td>−1</td><td>1.7321</td><td>0.7321</td><td></td></tr>
  <tr><td>3</td><td>2</td><td>0</td><td>1.4142</td><td>1.4142</td><td></td></tr>
  <tr><td>3</td><td>3</td><td>1</td><td>1.0000</td><td class="hl">2.0000 *</td><td class="hl">\(f_2(3)=2,\; x_2^*=3\)</td></tr>
  <tr><td>4</td><td>0</td><td>−8</td><td>2.2361</td><td>−5.7639</td><td></td></tr>
  <tr><td>4</td><td>1</td><td>−1</td><td>2.0000</td><td>1.0000</td><td></td></tr>
  <tr><td>4</td><td>2</td><td>0</td><td>1.7321</td><td>1.7321</td><td></td></tr>
  <tr><td>4</td><td>3</td><td>1</td><td>1.4142</td><td class="hl">2.4142 *</td><td class="hl">\(f_2(4)=2.4142,\; x_2^*=3\)</td></tr>
</table>

<h4>4. Stage 1 (\(s_1 = 4\))</h4>
<table class="mtx">
  <tr><th>\(s_1\)</th><th>\(x_1\)</th><th>\((x_1 - 1)^2\)</th><th>\(f_2(4 - x_1)\)</th><th>Toplam</th><th>\(f_1(4),\; x_1^*(4)\)</th></tr>
  <tr><td>4</td><td>0</td><td>1</td><td>2.4142</td><td>3.4142</td><td></td></tr>
  <tr><td>4</td><td>1</td><td>0</td><td>2.0000</td><td>2.0000</td><td></td></tr>
  <tr><td>4</td><td>2</td><td>1</td><td>1.0000</td><td>2.0000</td><td></td></tr>
  <tr><td>4</td><td>3</td><td>4</td><td>0.0000</td><td class="hl">4.0000 *</td><td class="hl">\(f_1(4)=4,\; x_1^*=3\)</td></tr>
  <tr><td>4</td><td>4</td><td>9</td><td>−7.0000</td><td>2.0000</td><td></td></tr>
</table>

<h4>5. İleriye İzleme (Optimal Çözüm)</h4>
<div class="box">
  <ul>
    <li>Stage 1 (\(s_1 = 4\)): \(x_1^* = 3 \implies s_2 = 4 - 3 = 1\).</li>
    <li>Stage 2 (\(s_2 = 1\)): \(x_2^*(1) = 1 \implies s_3 = 1 - 1 = 0\).</li>
    <li>Stage 3 (\(s_3 = 0\)): \(x_3^*(0) = 0\).</li>
    <li><b>Optimal çözüm:</b> \((x_1^*, x_2^*, x_3^*) = (3, 1, 0)\), <b>\(z^* = (3-1)^2 + (1-2)^3 + \sqrt{0+1} = 4 - 1 + 1 = 4.00\)</b>.</li>
  </ul>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> \(x_2 \le 3\) üst sınırını unutursanız Stage 2'de \(s_2 = 4\) için \(x_2 = 4\) seçilir (\(g_2(4)+f_3(0) = 8 + 1 = 9\)) ve yanlışlıkla \(x_1=0, x_2=4, x_3=0\) (\(z=10\)) gibi olurluk dışı bir çözüme düşülür!</div>`,
  },

  /* ================================================================== 115 */
  {
    n: 115,
    topic: 'dp',
    ref: ['6.7'],
    title: 'İstanbul İlçeleri TSP – DP Çözümü',
    fig: 'assets/exams/q115.png',
    q: String.raw`<p>A firm based in Beylikdüzü is the supplier of vending machines and it supplies coffee, snacks and refreshments. This firm has machines set up in firms in Beylikdüzü, Beşiktaş, Bakırköy and Üsküdar. The technician in charge of maintaining and refilling these machines has to visit these districts every day. This technician wants to find the shortest path leading from Beylikdüzü to every other node and then return back to Beylikdüzü. How can he/she minimize the distance travelled? The distances (in km) between the districts visited are provided in figure.</p>
<p>Consider and solve this problem with a dynamic programming model.</p>
<ol type="a">
  <li>Define the stages, states, decisions and recursive function</li>
  <li>Solve the problem.</li>
</ol>`,
    ans: String.raw`Minimum toplam mesafe \(80.6\) km. İki simetrik optimal tur vardır: Beylikdüzü → Bakırköy → Üsküdar → Beşiktaş → Beylikdüzü ve tersi Beylikdüzü → Beşiktaş → Üsküdar → Bakırköy → Beylikdüzü.`,
    sol: String.raw`<h4>a) Dinamik Programlama Modeli (TSP – Held-Karp)</h4>
<p>İlçeleri numaralayalım: <b>1 = Beylikdüzü</b>, <b>2 = Bakırköy</b>, <b>3 = Beşiktaş</b>, <b>4 = Üsküdar</b>. Mesafe matrisi (simetrik, km):</p>
<p>\(d_{12}=26.6,\; d_{13}=25.0,\; d_{14}=40.9,\; d_{23}=17.0,\; d_{24}=21.9,\; d_{34}=7.1\).</p>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3, 4\) (o ana kadar ziyaret edilmiş toplam ilçe sayısı \(|V|\); başlangıçta yalnızca Beylikdüzü ziyaret edildiği için \(t = 1\)).</li>
  <li><b>State \((i, V)\):</b> Şu an bulunulan ilçe \(i\) ve şimdiye kadar ziyaret edilmiş ilçeler kümesi \(V\) (\(1 \in V\), \(i \in V\), \(|V| = t\)).</li>
  <li><b>Decision \(j\):</b> Bir sonraki gidilecek ilçe; \(t = 1, 2, 3\) için \(j \in \{1,2,3,4\} \setminus V\) (henüz ziyaret edilmemiş bir ilçe), \(t = 4\) için zorunlu olarak \(j = 1\) (Beylikdüzü'ne dönüş).</li>
  <li><b>Value function \(f_t(i, V)\):</b> Ziyaret kümesi \(V\) ve mevcut konum \(i\) iken, kalan tüm ilçeleri birer kez ziyaret edip Beylikdüzü'ne (1) dönmenin minimum kalan mesafesi.</li>
</ul>
<p><b>Sınır koşulu (Stage 4, \(V = \{1,2,3,4\}\)):</b></p>
\[
f_4(i, \{1,2,3,4\}) = d_{i,1}, \quad i \in \{2, 3, 4\}
\]
<p><b>Geriye özyineleme (\(t = 3, 2, 1\)):</b></p>
\[
f_t(i, V) = \min_{j \notin V} \big\{\, d_{i,j} + f_{t+1}\big(j,\, V \cup \{j\}\big) \,\big\}
\]
<p>Aranan minimum tur uzunluğu: <b>\(f_1(1, \{1\})\)</b>.</p>

<h4>b) Geriye Doğru DP Hesaplamaları</h4>
<p><b>Stage 4 (\(V = \{1,2,3,4\}\), Beylikdüzü'ne dönüş):</b></p>
<table class="mtx">
  <tr><th>State \((i, V)\)</th><th>Karar \(j\)</th><th>\(f_4(i, \{1,2,3,4\}) = d_{i,1}\)</th></tr>
  <tr><td>\((2, \{1,2,3,4\})\)</td><td>1</td><td class="hl">26.6</td></tr>
  <tr><td>\((3, \{1,2,3,4\})\)</td><td>1</td><td class="hl">25.0</td></tr>
  <tr><td>\((4, \{1,2,3,4\})\)</td><td>1</td><td class="hl">40.9</td></tr>
</table>

<p><b>Stage 3 (\(|V| = 3\), geriye tek ziyaret edilmemiş ilçe kalmış):</b></p>
<table class="mtx">
  <tr><th>State \((i, V)\)</th><th>Tek karar \(j \notin V\)</th><th>\(d_{i,j} + f_4(j, \{1,2,3,4\})\)</th><th>\(f_3(i, V)\)</th></tr>
  <tr><td>\((2, \{1,2,3\})\)</td><td>4</td><td>\(21.9 + 40.9\)</td><td class="hl">62.8</td></tr>
  <tr><td>\((3, \{1,2,3\})\)</td><td>4</td><td>\(7.1 + 40.9\)</td><td class="hl">48.0</td></tr>
  <tr><td>\((2, \{1,2,4\})\)</td><td>3</td><td>\(17.0 + 25.0\)</td><td class="hl">42.0</td></tr>
  <tr><td>\((4, \{1,2,4\})\)</td><td>3</td><td>\(7.1 + 25.0\)</td><td class="hl">32.1</td></tr>
  <tr><td>\((3, \{1,3,4\})\)</td><td>2</td><td>\(17.0 + 26.6\)</td><td class="hl">43.6</td></tr>
  <tr><td>\((4, \{1,3,4\})\)</td><td>2</td><td>\(21.9 + 26.6\)</td><td class="hl">48.5</td></tr>
</table>

<p><b>Stage 2 (\(|V| = 2\), 1'den sonraki ilk ilçe seçilmiş):</b></p>
<table class="mtx">
  <tr><th>State \((i, V)\)</th><th>Aday geçişler \(d_{i,j} + f_3(j, V \cup \{j\})\)</th><th>\(f_2(i, V)\)</th><th>\(j^*\)</th></tr>
  <tr><td>\((2, \{1,2\})\)</td><td>\(j=3:\; 17.0 + 48.0 = 65.0\),\; \(j=4:\; 21.9 + 32.1 = \mathbf{54.0}^*\)</td><td class="hl">54.0</td><td>4</td></tr>
  <tr><td>\((3, \{1,3\})\)</td><td>\(j=2:\; 17.0 + 62.8 = 79.8\),\; \(j=4:\; 7.1 + 48.5 = \mathbf{55.6}^*\)</td><td class="hl">55.6</td><td>4</td></tr>
  <tr><td>\((4, \{1,4\})\)</td><td>\(j=2:\; 21.9 + 42.0 = 63.9\),\; \(j=3:\; 7.1 + 43.6 = \mathbf{50.7}^*\)</td><td class="hl">50.7</td><td>3</td></tr>
</table>

<p><b>Stage 1 (\(V = \{1\}\), Beylikdüzü'nden başlangıç):</b></p>
<table class="mtx">
  <tr><th>State \((1, \{1\})\)</th><th>Aday \(j\)</th><th>\(d_{1,j} + f_2(j, \{1,j\})\)</th><th>\(f_1(1, \{1\})\)</th><th>\(j^*\)</th></tr>
  <tr><td>\((1, \{1\})\)</td><td>2 (Bakırköy)</td><td class="hl">\(26.6 + 54.0 = 80.6\) *</td><td class="hl">80.6</td><td class="hl">2 veya 3</td></tr>
  <tr><td>\((1, \{1\})\)</td><td>3 (Beşiktaş)</td><td class="hl">\(25.0 + 55.6 = 80.6\) *</td><td></td><td></td></tr>
  <tr><td>\((1, \{1\})\)</td><td>4 (Üsküdar)</td><td>\(40.9 + 50.7 = 91.6\)</td><td></td><td></td></tr>
</table>

<h4>İleriye İzleme ve Optimal Turlar</h4>
<div class="box">
  <p>Mesafeler simetrik olduğu için <b>80.6 km</b> uzunluğunda iki alternatif (birbirinin tersi) optimal tur vardır:</p>
  <ol>
    <li>\(1 \to 2 \to 4 \to 3 \to 1\): <b>Beylikdüzü → Bakırköy → Üsküdar → Beşiktaş → Beylikdüzü</b> (\(26.6 + 21.9 + 7.1 + 25.0 = 80.6\) km).</li>
    <li>\(1 \to 3 \to 4 \to 2 \to 1\): <b>Beylikdüzü → Beşiktaş → Üsküdar → Bakırköy → Beylikdüzü</b> (\(25.0 + 7.1 + 21.9 + 26.6 = 80.6\) km).</li>
  </ol>
</div>`,
  },

  /* ================================================================== 116 */
  {
    n: 116,
    topic: 'dp',
    ref: ['6.5'],
    title: 'Sistem Güvenilirliği (Yedek Parça) – Çarpımsal DP',
    q: String.raw`<p>For a device to work properly, three subsystems of the device must all function properly. To increase the reliability of the device, spare units may be added to each system. It costs 100 TL to add a spare unit to system 1, 300 TL to system 2, and 200 TL to system 3. As a function of the number of added spares (a maximum of two spares may be added to each system), the probability that each system will work is given in Table. Use dynamic programming to maximize the probability that the device will work properly, given that 600 TL is available for spare units. Identify and explain decision variables, stages, states and formulate a recursion to design the device with optimal reliability.</p>
<table class="mtx">
  <tr><th rowspan="2">Number of spares</th><th colspan="3">Probability that a system works</th></tr>
  <tr><th>system 1</th><th>system 2</th><th>system 3</th></tr>
  <tr><td>0</td><td>0.85</td><td>0.60</td><td>0.70</td></tr>
  <tr><td>1</td><td>0.90</td><td>0.85</td><td>0.90</td></tr>
  <tr><td>2</td><td>0.95</td><td>0.95</td><td>0.98</td></tr>
</table>`,
    ans: String.raw`Her alt sisteme 1'er yedek parça: \(x_1^* = 1,\; x_2^* = 1,\; x_3^* = 1\) (toplam maliyet \(600\) TL); maksimum güvenilirlik \(R^* = 0.90 \times 0.85 \times 0.90 = 0.6885\).`,
    sol: String.raw`<h4>1. DP Formülasyonu (Güvenilirlik – Çarpımsal Kaynak Dağıtımı)</h4>
<p>Cihazın düzgün çalışması için üç alt sistemin <b>hepsinin birden</b> çalışması gerektiğinden (seri sistem, bağımsız bileşenler) toplam güvenilirlik \(r_1(x_1) \cdot r_2(x_2) \cdot r_3(x_3)\) çarpımıdır. Bütçe \(600\) TL ve birim maliyetler \(c_1 = 100\), \(c_2 = 300\), \(c_3 = 200\) TL (tümü \(100\) TL'nin katı) olduğundan:</p>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, 3\) (\(t\). alt sistem).</li>
  <li><b>State \(s_t\):</b> \(t, \dots, 3\). alt sistemler için kalan bütçe (\(s_t \in \{0, 100, 200, 300, 400, 500, 600\}\) TL; başlangıç \(s_1 = 600\)).</li>
  <li><b>Decision variable \(x_t\):</b> \(t\). alt sisteme eklenen yedek parça sayısı; \(x_t \in \{0, 1, 2\}\) ve \(c_t x_t \le s_t\).</li>
  <li><b>Value function \(f_t(s_t)\):</b> Kalan bütçe \(s_t\) TL iken \(t, \dots, 3\). alt sistemlerin birlikte çalışma olasılığının maksimumu.</li>
</ul>
<p><b>Sınır koşulu:</b> \(f_4(s_4) = 1\) (veya doğrudan Stage 3'ten başlanır). <b>Geriye özyineleme:</b></p>
\[
f_t(s_t) = \max_{\substack{x_t \in \{0,1,2\} \\ c_t x_t \le s_t}} \big\{\, r_t(x_t) \cdot f_{t+1}(s_t - c_t x_t) \,\big\}, \quad t = 1, 2, 3.
\]
<p>Amaç: <b>\(f_1(600)\)</b> değerini bulmak.</p>

<h4>2. Stage 3 (Sistem 3, \(c_3 = 200\) TL)</h4>
<p>\(r_3(x_3)\) artan olduğu için kalan bütçenin izin verdiği en fazla yedek parça (\(\min(2, \lfloor s_3/200 \rfloor)\)) seçilir:</p>
<table class="mtx">
  <tr><th>\(s_3\) (TL)</th><th>\(x_3 = 0\)</th><th>\(x_3 = 1\) (200)</th><th>\(x_3 = 2\) (400)</th><th>\(f_3(s_3)\)</th><th>\(x_3^*(s_3)\)</th></tr>
  <tr><td>0</td><td class="hl">0.70 *</td><td>—</td><td>—</td><td>0.70</td><td>0</td></tr>
  <tr><td>100</td><td class="hl">0.70 *</td><td>—</td><td>—</td><td>0.70</td><td>0</td></tr>
  <tr><td>200</td><td>0.70</td><td class="hl">0.90 *</td><td>—</td><td>0.90</td><td>1</td></tr>
  <tr><td>300</td><td>0.70</td><td class="hl">0.90 *</td><td>—</td><td>0.90</td><td>1</td></tr>
  <tr><td>400</td><td>0.70</td><td>0.90</td><td class="hl">0.98 *</td><td>0.98</td><td>2</td></tr>
  <tr><td>500</td><td>0.70</td><td>0.90</td><td class="hl">0.98 *</td><td>0.98</td><td>2</td></tr>
  <tr><td>600</td><td>0.70</td><td>0.90</td><td class="hl">0.98 *</td><td>0.98</td><td>2</td></tr>
</table>

<h4>3. Stage 2 (Sistem 2, \(c_2 = 300\) TL)</h4>
<p>\(f_2(s_2) = \max \{ r_2(x_2) \cdot f_3(s_2 - 300x_2) \}\):</p>
<table class="mtx">
  <tr><th>\(s_2\) (TL)</th><th>\(x_2 = 0\) (\(r_2=0.60\))</th><th>\(x_2 = 1\) (\(r_2=0.85\), −300)</th><th>\(x_2 = 2\) (\(r_2=0.95\), −600)</th><th>\(f_2(s_2)\)</th><th>\(x_2^*(s_2)\)</th></tr>
  <tr><td>0</td><td class="hl">\(0.60(0.70)=0.420\) *</td><td>—</td><td>—</td><td>0.420</td><td>0</td></tr>
  <tr><td>100</td><td class="hl">\(0.60(0.70)=0.420\) *</td><td>—</td><td>—</td><td>0.420</td><td>0</td></tr>
  <tr><td>200</td><td class="hl">\(0.60(0.90)=0.540\) *</td><td>—</td><td>—</td><td>0.540</td><td>0</td></tr>
  <tr><td>300</td><td>\(0.60(0.90)=0.540\)</td><td class="hl">\(0.85(0.70)=0.595\) *</td><td>—</td><td>0.595</td><td>1</td></tr>
  <tr><td>400</td><td>\(0.60(0.98)=0.588\)</td><td class="hl">\(0.85(0.70)=0.595\) *</td><td>—</td><td>0.595</td><td>1</td></tr>
  <tr><td>500</td><td>\(0.60(0.98)=0.588\)</td><td class="hl">\(0.85(0.90)=0.765\) *</td><td>—</td><td>0.765</td><td>1</td></tr>
  <tr><td>600</td><td>\(0.60(0.98)=0.588\)</td><td class="hl">\(0.85(0.90)=0.765\) *</td><td>\(0.95(0.70)=0.665\)</td><td>0.765</td><td>1</td></tr>
</table>

<h4>4. Stage 1 (Sistem 1, \(c_1 = 100\) TL, \(s_1 = 600\) TL)</h4>
<table class="mtx">
  <tr><th>\(s_1\) (TL)</th><th>\(x_1\)</th><th>\(r_1(x_1)\)</th><th>Kalan \(s_2\)</th><th>\(f_2(s_2)\)</th><th>\(r_1(x_1)\cdot f_2(s_2)\)</th><th>\(f_1(600),\; x_1^*\)</th></tr>
  <tr><td>600</td><td>0</td><td>0.85</td><td>600</td><td>0.765</td><td>0.65025</td><td></td></tr>
  <tr><td>600</td><td>1</td><td>0.90</td><td>500</td><td>0.765</td><td class="hl">0.6885 *</td><td class="hl">\(f_1(600)=0.6885,\; x_1^*=1\)</td></tr>
  <tr><td>600</td><td>2</td><td>0.95</td><td>400</td><td>0.595</td><td>0.56525</td><td></td></tr>
</table>

<h4>5. İleriye İzleme ve Optimal Tasarım</h4>
<div class="box">
  <ul>
    <li>Stage 1 (\(s_1 = 600\)): \(x_1^* = 1\) (100 TL) \(\implies\) kalan \(s_2 = 500\) TL.</li>
    <li>Stage 2 (\(s_2 = 500\)): \(x_2^*(500) = 1\) (300 TL) \(\implies\) kalan \(s_3 = 200\) TL.</li>
    <li>Stage 3 (\(s_3 = 200\)): \(x_3^*(200) = 1\) (200 TL) \(\implies\) kalan \(0\) TL.</li>
    <li><b>Optimal tasarım:</b> \((x_1^*, x_2^*, x_3^*) = (1, 1, 1)\), toplam harcama \(100 + 300 + 200 = 600\) TL, <b>maksimum cihaz güvenilirliği \(R^* = 0.90 \times 0.85 \times 0.90 = 0.6885\) (%68.85)</b>.</li>
  </ul>
</div>`,
  },

  /* ================================================================== 120 */
  {
    n: 120,
    topic: 'dp',
    ref: ['6.6', '6.7'],
    title: 'Uçak Motoru Yenileme – Markov DP (10 Yıl & Sonsuz)',
    q: String.raw`<p>At the beginning of each year, an aircraft engine is in good, fair, or poor condition. It costs 1 million TL to run a good engine for a year, 2 million TL to run a fair engine for a year, and 5 million TL to run a poor engine for a year. An engine in fair or poor condition can be replaced and it immediately becomes a good machine. Replacement cost is 3 million TL for a fair machine and 6 million TL for a poor machine. The transition probability matrix for an engine is as follows:</p>
<table class="mtx">
  <tr><th></th><th>Good</th><th>Fair</th><th>Poor</th></tr>
  <tr><th>Good</th><td>0.6</td><td>0.3</td><td>0.1</td></tr>
  <tr><th>Fair</th><td>0</td><td>0.8</td><td>0.2</td></tr>
  <tr><th>Poor</th><td>0</td><td>0</td><td>1</td></tr>
</table>
<p>According to this matrix, for instance, if an engine is in fair condition, it will be fair with 0.8 probability or poor with 0.2 probability in the next year.</p>
<ol type="a">
  <li>Formulate a dynamic programming recursion to minimize expected cost over 10 years time given that the engine is in good condition at the beginning of year 1 (Define stages, states, decision, recursion formula, and solution procedure).</li>
  <li><em>solve part (a) to get extra points at (b)</em><br>Solve the problem using dynamic programming and find a strategy over an infinite horizon.</li>
</ol>`,
    ans: String.raw`(a) 10 yıllık minimum beklenen maliyet \(f_1(G) = 22.1975\) milyon TL. (b) Sonsuz ufukta durağan (stationary) optimal politika: Good → Keep (K), Fair → Replace (R), Poor → Replace (R); yıllık ortalama beklenen maliyet \(g^* = 2.50\) milyon TL/yıl.`,
    sol: String.raw`<h4>a) 10 Yıllık Olasılıksal (Markov) DP Formülasyonu</h4>
<ul>
  <li><b>Stage \(t\):</b> \(t = 1, 2, \dots, 10\) (\(t\). yılın başı).</li>
  <li><b>State \(i\):</b> \(t\). yılın başında motorun durumu; \(i \in \{G\text{ (Good)},\; F\text{ (Fair)},\; P\text{ (Poor)}\}\).</li>
  <li><b>Decision \(d\):</b> Motoru kullanmaya devam etmek (<b>K</b>: Keep) veya yenilemek (<b>R</b>: Replace). İyi (G) durumdaki motor için yalnızca <b>K</b> anlamlıdır; F ve P durumlarında <b>K</b> veya <b>R</b> seçilebilir.</li>
  <li><b>Value function \(f_t(i)\):</b> \(t\). yılın başında motor \(i\) durumundayken \(t, t+1, \dots, 10\). yıllardaki minimum toplam beklenen maliyet (milyon TL).</li>
</ul>
<p><b>Yenileme mekanizması:</b> F veya P durumundaki bir motor yıl başında yenilendiğinde <b>hemen Good durumuna geçer</b>; dolayısıyla yenileme ücretine (F için 3, P için 6 milyon TL) ek olarak o yıl Good motoru çalıştırma maliyeti (1 milyon TL) ve Good satırının geçiş olasılıkları \((0.6, 0.3, 0.1)\) geçerli olur. Bu doğrudan \(3 + f_t(G)\) ve \(6 + f_t(G)\) ifadelerine eşittir!</p>
<p><b>Sınır koşulu (\(t = 11\)):</b> 10. yıl sonunda planlama ufku bittiğinden \(f_{11}(G) = f_{11}(F) = f_{11}(P) = 0\).</p>
<p><b>Geriye özyineleme (\(t = 10, 9, \dots, 1\)):</b></p>
\[\begin{aligned}
f_t(G) &= 1 + 0.6\,f_{t+1}(G) + 0.3\,f_{t+1}(F) + 0.1\,f_{t+1}(P) \\
f_t(F) &= \min\Big\{\, \underbrace{2 + 0.8\,f_{t+1}(F) + 0.2\,f_{t+1}(P)}_{\text{Keep (K)}},\;\; \underbrace{3 + f_t(G)}_{\text{Replace (R): } 4 + 0.6f_{t+1}(G)+0.3f_{t+1}(F)+0.1f_{t+1}(P)} \,\Big\} \\
f_t(P) &= \min\Big\{\, \underbrace{5 + f_{t+1}(P)}_{\text{Keep (K)}},\;\; \underbrace{6 + f_t(G)}_{\text{Replace (R): } 7 + 0.6f_{t+1}(G)+0.3f_{t+1}(F)+0.1f_{t+1}(P)} \,\Big\}
\end{aligned}\]
<p><b>Çözüm prosedürü:</b> \(f_{11}(\cdot) = 0\)'dan başlayarak her adımda önce \(f_t(G)\), ardından \(f_t(F)\) ve \(f_t(P)\) geriye doğru \(t = 10 \to 9 \to \dots \to 1\) sırasıyla hesaplanır. 1. yıl başında motor Good olduğundan aranan 10 yıllık minimum beklenen maliyet <b>\(f_1(G)\)</b>'dir.</p>

<h4>b) 10 Yıllık Geriye DP Tablosu ve Sonsuz Ufuk Politikası</h4>
<p>İlk birkaç adımın açık hesabı:</p>
<ul>
  <li><b>\(t = 10\):</b> \(f_{10}(G) = 1.00\) (K); \(f_{10}(F) = \min\{2.00,\; 3+1.00=4.00\} = 2.00\) (K); \(f_{10}(P) = \min\{5.00,\; 6+1.00=7.00\} = 5.00\) (K).</li>
  <li><b>\(t = 9\):</b> \(f_9(G) = 1 + 0.6(1) + 0.3(2) + 0.1(5) = 2.70\) (K).<br>
  \(f_9(F) = \min\{2 + 0.8(2) + 0.2(5) = 4.60,\; 3 + 2.70 = 5.70\} = 4.60\) (K).<br>
  \(f_9(P) = \min\{5 + 5 = 10.00,\; 6 + 2.70 = 8.70\} = 8.70\) (R).</li>
  <li><b>\(t = 8\):</b> \(f_8(G) = 1 + 0.6(2.70) + 0.3(4.60) + 0.1(8.70) = 4.87\) (K).<br>
  \(f_8(F) = \min\{2 + 0.8(4.60) + 0.2(8.70) = 7.42,\; 3 + 4.87 = 7.87\} = 7.42\) (K).<br>
  \(f_8(P) = \min\{5 + 8.70 = 13.70,\; 6 + 4.87 = 10.87\} = 10.87\) (R).</li>
</ul>

<table class="mtx">
  <tr>
    <th>Yıl \(t\)</th>
    <th>\(f_t(G)\) (K)</th>
    <th>\(F\): Keep vs Replace</th>
    <th>\(f_t(F)\) &amp; Karar</th>
    <th>\(P\): Keep vs Replace</th>
    <th>\(f_t(P)\) &amp; Karar</th>
    <th>\(\Delta f_t(G)\)</th>
  </tr>
  <tr><td>10</td><td>1.0000</td><td><b>2.0000</b> vs 4.0000</td><td>2.0000 (K)</td><td><b>5.0000</b> vs 7.0000</td><td>5.0000 (K)</td><td>—</td></tr>
  <tr><td>9</td><td>2.7000</td><td><b>4.6000</b> vs 5.7000</td><td>4.6000 (K)</td><td>10.0000 vs <b>8.7000</b></td><td>8.7000 (R)</td><td>1.7000</td></tr>
  <tr><td>8</td><td>4.8700</td><td><b>7.4200</b> vs 7.8700</td><td>7.4200 (K)</td><td>13.7000 vs <b>10.8700</b></td><td>10.8700 (R)</td><td>2.1700</td></tr>
  <tr><td>7</td><td>7.2350</td><td><b>10.1100</b> vs 10.2350</td><td>10.1100 (K)</td><td>15.8700 vs <b>13.2350</b></td><td>13.2350 (R)</td><td>2.3650</td></tr>
  <tr><td>6</td><td>9.6975</td><td>12.7350 vs <b>12.6975</b></td><td class="hl">12.6975 (R)</td><td>18.2350 vs <b>15.6975</b></td><td class="hl">15.6975 (R)</td><td>2.4625</td></tr>
  <tr><td>5</td><td>12.1975</td><td>15.2975 vs <b>15.1975</b></td><td class="hl">15.1975 (R)</td><td>20.6975 vs <b>18.1975</b></td><td class="hl">18.1975 (R)</td><td class="hl">2.5000</td></tr>
  <tr><td>4</td><td>14.6975</td><td>17.7975 vs <b>17.6975</b></td><td class="hl">17.6975 (R)</td><td>23.1975 vs <b>20.6975</b></td><td class="hl">20.6975 (R)</td><td class="hl">2.5000</td></tr>
  <tr><td>3</td><td>17.1975</td><td>20.2975 vs <b>20.1975</b></td><td class="hl">20.1975 (R)</td><td>25.6975 vs <b>23.1975</b></td><td class="hl">23.1975 (R)</td><td class="hl">2.5000</td></tr>
  <tr><td>2</td><td>19.6975</td><td>22.7975 vs <b>22.6975</b></td><td class="hl">22.6975 (R)</td><td>28.1975 vs <b>25.6975</b></td><td class="hl">25.6975 (R)</td><td class="hl">2.5000</td></tr>
  <tr><td>1</td><td class="hl">22.1975</td><td>25.2975 vs <b>25.1975</b></td><td class="hl">25.1975 (R)</td><td>30.6975 vs <b>28.1975</b></td><td class="hl">28.1975 (R)</td><td class="hl">2.5000</td></tr>
</table>

<h4>10 Yıllık Sonuç ve Sonsuz Ufuk (Durağan Politika) İspatı</h4>
<p><b>10 yıllık optimal politika ve maliyet:</b> 1. yıl başında Good motorla minimum toplam beklenen maliyet <b>\(f_1(G) = 22.1975\) milyon TL</b>'dir. Yıl 1–6'da Fair veya Poor olduğunda yenile (R); Yıl 7–9'da yalnızca Poor olduğunda yenile (R), Fair'ı kullanmaya devam et (K); son yıl (Yıl 10) hiç yenileme yapma (K).</p>
<p><b>Sonsuz ufuk analizi:</b> \(t = 6\)'da politika <b>(G: K, F: R, P: R)</b> kararlarına oturur ve \(f_6(F) = f_6(G) + 3\), \(f_6(P) = f_6(G) + 6\) olur. Bu andan itibaren \(t \le 5\) için:</p>
\[\begin{aligned}
f_t(G) &= 1 + 0.6\,f_{t+1}(G) + 0.3(f_{t+1}(G)+3) + 0.1(f_{t+1}(G)+6) = f_{t+1}(G) + 2.50, \\
f_t(F)_{\text{K}} &= 2 + 0.8(f_{t+1}(G)+3) + 0.2(f_{t+1}(G)+6) = f_{t+1}(G) + 5.60 > f_t(F)_{\text{R}} = f_{t+1}(G) + 5.50.
\end{aligned}\]
<p>Yani her yıl maliyet sabit olarak <b>\(2.50\) milyon TL</b> artar ve tüm \(t \le 5\) için aynı kararlar optimal kalır. Tüm 4 durağan politikanın uzun dönem (steady-state) yıllık ortalama maliyetleriyle de doğrulayalım:</p>
<table class="mtx">
  <tr><th>Durağan Politika \((F, P)\)</th><th>Denge Dağılımı \((\pi_G, \pi_F, \pi_P)\)</th><th>Yıllık Ortalama Maliyet \(g\) (M TL/yıl)</th></tr>
  <tr><td>(Replace, Replace)</td><td>\((0.60,\; 0.30,\; 0.10)\)</td><td class="hl">\(0.60(1)+0.30(4)+0.10(7) = 2.50\) *</td></tr>
  <tr><td>(Keep, Replace)</td><td>\((0.24,\; 0.60,\; 0.16)\)</td><td>\(0.24(1)+0.60(2)+0.16(7) = 2.56\)</td></tr>
  <tr><td>(Keep, Keep) veya (Replace, Keep)</td><td>\((0,\; 0,\; 1)\) (Poor yutucu)</td><td>\(5.00\)</td></tr>
</table>
<div class="box"><b>Sonsuz ufuk optimal stratejisi:</b> Motor <b>Good</b> iken kullanmaya devam et (<b>Keep</b>); <b>Fair</b> veya <b>Poor</b> durumuna düştüğü anda yenile (<b>Replace</b>). Bu stratejinin uzun dönem yıllık beklenen maliyeti <b>\(2.50\) milyon TL/yıl</b>'dır.</div>
<div class="warnbox"><b>Not (Alternatif yorum):</b> Eğer yenileme ücretinin (3 ve 6 milyon TL) o yılın 1 milyon TL'lik Good işletme maliyetini <em>zaten içerdiği</em> varsayılırsa (\(f_t(F)_{\text{R}} = 3 + \mathbb{E}[f_{t+1}\mid G]\)), \(f_1(G) = 19.47\) milyon TL ve uzun dönem ortalama maliyet \(g^* = 2.10\) milyon TL/yıl çıkar; ancak <b>sonsuz ufuk optimal politikası değişmez</b> (hem Fair hem Poor durumlarında Replace).</div>`,
  },
]);
