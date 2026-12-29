/* Çıkmış sorular – batch 04: Cutting Plane (Gomory Cut) */
OR.addExam([
  {
    n: 8,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Gomory Cut – Min Problemi (Big-M Tablosu)',
    q: String.raw`<p>Consider the following IP:</p>
\[\begin{aligned}
\min z &= 6x_1 + 8x_2 \\
\text{s.t.}\quad 3x_1 + x_2 &\ge 4 \\
x_1 + 2x_2 &\ge 4 \\
x_1, x_2 &\ge 0 \text{ and integer}
\end{aligned}\]
<p>The optimal tableau for this IP's LR is given in the following table (\(M=100\)).</p>
<table>
  <tr><th>\(z\)</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(e_1\)</th><th>\(e_2\)</th><th>\(a_1\)</th><th>\(a_2\)</th><th>RHS</th></tr>
  <tr><td>1</td><td>0</td><td>0</td><td>-0.8</td><td>-3.6</td><td>-99</td><td>-96</td><td>17.6</td></tr>
  <tr><td>0</td><td>1</td><td>0</td><td>-0.4</td><td>0.2</td><td>0.4</td><td>-0.2</td><td>0.8</td></tr>
  <tr><td>0</td><td>0</td><td>1</td><td>0.2</td><td>-0.6</td><td>-0.2</td><td>0.6</td><td>1.6</td></tr>
</table>
<p>Use the cutting plane algorithm to find the optimal solution.</p>`,
    ans: String.raw`\(x_1 = 2,\; x_2 = 1,\; z^* = 20\)`,
    sol: String.raw`<h4>1. LR optimal çözümü ve kaynak satır seçimi</h4>
<p>Verilen LR optimal tablosunda \(x_1 = 0.80\), \(x_2 = 1.60\) ve \(z = 17.60\) elde edilmiştir; temel değişkenler integer olmadığı için Gomory cut algoritması uygulanır. (Not: Tablo \(M = 100\) ile Big-M biçiminde verilmiştir; yapay değişkenler \(a_1, a_2\) nonbasic ve \(0\) değerindedir.)</p>
<ul>
  <li>\(x_1\) satırı: \(\text{RHS} = 0.80 \implies f_0 = 0.80\), \(|0.80 - 0.50| = 0.30\).</li>
  <li>\(x_2\) satırı: \(\text{RHS} = 1.60 \implies f_0 = 0.60\), \(|0.60 - 0.50| = 0.10\).</li>
</ul>
<p>Kesirli kısmı \(0.50\)'ye en yakın olan <b>\(x_2\) satırı</b> kaynak satır seçilir.</p>

<h4>2. Gomory cut türetimi</h4>
<p>Seçilen satır denklemi:</p>
\[x_2 + 0.20 e_1 - 0.60 e_2 - 0.20 a_1 + 0.60 a_2 = 1.60\]
<p>Her katsayı \(a = \lfloor a \rfloor + f\) (\(0 \le f \lt 1\)) biçiminde aşağı yuvarlanarak ayrılır:
\(\lfloor 0.20 \rfloor = 0\), \(\lfloor -0.60 \rfloor = -1\) (\(f = 0.40\)), \(\lfloor -0.20 \rfloor = -1\) (\(f = 0.80\)), \(\lfloor 0.60 \rfloor = 0\), \(\lfloor 1.60 \rfloor = 1\).
Integer parçalar sola, kesirli parçalar sağa alınır:</p>
\[x_2 + 0 e_1 - 1 e_2 - 1 a_1 + 0 a_2 - 1 = 0.60 - 0.20 e_1 - 0.40 e_2 - 0.80 a_1 - 0.60 a_2\]
<p>Sol taraf integer olduğu için sağ taraf pozitif olamaz; buradan Gomory cut:</p>
\[0.60 - 0.20 e_1 - 0.40 e_2 - 0.80 a_1 - 0.60 a_2 \le 0 \quad \Longleftrightarrow \quad 0.20 e_1 + 0.40 e_2 + 0.80 a_1 + 0.60 a_2 \ge 0.60\]
<p>Slack değişkeni \(s_3 \ge 0\) ile tabloya eklenme biçimi: \(-0.20 e_1 - 0.40 e_2 - 0.80 a_1 - 0.60 a_2 + s_3 = -0.60\).</p>

<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(e_1\)</th><th>\(e_2\)</th><th>\(a_1\)</th><th>\(a_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>−0.80</td><td>−3.60</td><td>−99</td><td>−96</td><td>0</td><td>17.60</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>−0.40</td><td>0.20</td><td>0.40</td><td>−0.20</td><td>0</td><td>0.80</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0.20</td><td>−0.60</td><td>−0.20</td><td>0.60</td><td>0</td><td>1.60</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>0</td><td class="sel">−0.20</td><td>−0.40</td><td>−0.80</td><td>−0.60</td><td>1</td><td class="m">−0.60</td></tr>
</table>

<h4>3. Dual simplex iterasyonu</h4>
<ul>
  <li><b>Çıkan değişken (leaving):</b> Tek negatif RHS \(s_3\) satırında (\(-0.60\)) olduğundan <b>\(s_3\)</b> basis'ten çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b> Pivot satırındaki negatif katsayılar için:
    <ul>
      <li>\(e_1\): \(|-0.80 / (-0.20)| = 4\)</li>
      <li>\(e_2\): \(|-3.60 / (-0.40)| = 9\)</li>
      <li>\(a_1\): \(|-99 / (-0.80)| = 123.75\)</li>
      <li>\(a_2\): \(|-96 / (-0.60)| = 160\)</li>
    </ul>
  </li>
  <li><b>Giren değişken (entering):</b> En küçük oran \(4\) ile <b>\(e_1\)</b> basis'e girer (yapay değişkenlerin \(R_0\) katsayıları çok büyük negatif olduğu için oranları büyüktür ve basis'e girmezler).</li>
</ul>

<p>Pivot elemanı \(-0.20\) üzerinde satır işlemleri uygulanınca yeni tablo:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(e_1\)</th><th>\(e_2\)</th><th>\(a_1\)</th><th>\(a_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>−2</td><td>−95.80</td><td>−93.60</td><td>−4</td><td class="hl">20</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0</td><td>1</td><td>2</td><td>1</td><td>−2</td><td class="hl">2</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>−1</td><td>−1</td><td>0</td><td>1</td><td class="hl">1</td></tr>
  <tr><th>\(e_1\)</th><td>0</td><td>0</td><td>1</td><td>2</td><td>4</td><td>3</td><td>−5</td><td>3</td></tr>
</table>

<div class="box">Tüm temel değişkenler integer olduğu için (\(x_1 = 2,\; x_2 = 1,\; e_1 = 3\)) IP optimal çözümü bulunmuştur: <b>\(x_1 = 2,\; x_2 = 1,\; z^* = 20\)</b>. Kontrol: \(3(2)+1 = 7 \ge 4\), \(2+2(1) = 4 \ge 4\), \(z = 6(2)+8(1) = 20\).</div>`,
  },

  {
    n: 34,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Işıl Electric – Formülasyon, LR & İlk Dual Simplex',
    q: String.raw`<p>The Işıl Electric Company, located in Istanbul's Old Town area, produces two products popular with home renovators: old-fashioned chandeliers and ceiling fans. Both the chandeliers and fans require a two-step production process involving wiring and assembly. It takes about 2 hours to wire each chandelier and 3 hours to wire a ceiling fan. Final assembly of the chandeliers and fans requires 6 and 5 hours, respectively. The production capability is such that only 12 hours of wiring time and 30 hours of assembly time are available. Each chandelier produced nets (yields as net profit) the firm $7 and each fan $6.</p>
<ol type="a">
  <li><em>Formulate an IP</em> that Işıl can use for production mix decision.</li>
  <li><em>Find the optimal tableau</em> for the IP's LR.</li>
  <li><em>Generate a Gomory Cut</em> using the optimal tableau for the LR (only find the cut constraint). Show the <em>first iteration</em> for the dual simplex algorithm (only indicate the entering variable and leaving variable, do not find the optimal solution to IP).</li>
</ol>`,
    ans: String.raw`Cut: \(0.75 s_1 + 0.75 s_2 \ge 0.50\) (veya \(0.50 - 0.75 s_1 - 0.75 s_2 \le 0\)); ilk dual simplex iterasyonunda giren: \(s_1\), çıkan: \(s_3\).`,
    sol: String.raw`<h4>(a) IP Modeli</h4>
<p>Karar değişkenleri: \(x_1 =\) üretilecek avize (chandelier) sayısı, \(x_2 =\) üretilecek tavan vantilatörü (ceiling fan) sayısı.</p>
\[\begin{aligned}
\max z &= 7x_1 + 6x_2 \\
\text{s.t.}\quad 2x_1 + 3x_2 &\le 12 \quad (\text{wiring}) \\
6x_1 + 5x_2 &\le 30 \quad (\text{assembly}) \\
x_1, x_2 &\ge 0 \text{ and integer}
\end{aligned}\]

<h4>(b) LR'nin Optimal Tablosu (Simplex)</h4>
<p>Integrality koşulu kaldırılıp slack değişkenleri \(s_1, s_2 \ge 0\) eklenir. Başlangıç tablosu:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−7</td><td>−6</td><td>0</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_1\)</th><td>2</td><td>3</td><td>1</td><td>0</td><td>12</td></tr>
  <tr><th>\(s_2\)</th><td class="sel">6</td><td>5</td><td>0</td><td>1</td><td>30</td></tr>
</table>
<p><b>Simplex 1. adım:</b> \(R_0\)'da en negatif katsayı \(-7\) ile <b>\(x_1\)</b> girer. Oranlar: \(s_1: 12/2 = 6\), \(s_2: 30/6 = 5 \implies\) <b>\(s_2\)</b> çıkar (kesin rasyonel hesaplar korunarak ondalıklar 2 basamağa yuvarlanmıştır):</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>−0.17</td><td>0</td><td>1.17</td><td>35</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td class="sel">1.33</td><td>1</td><td>−0.33</td><td>2</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0.83</td><td>0</td><td>0.17</td><td>5</td></tr>
</table>
<p><b>Simplex 2. adım:</b> \(R_0\)'da tek negatif katsayı \(-0.17\) (\(-1/6\)) ile <b>\(x_2\)</b> girer. Oranlar: \(s_1: 2 / 1.33 = 1.50\), \(x_1: 5 / 0.83 = 6 \implies\) <b>\(s_1\)</b> çıkar:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0.125</td><td>1.125</td><td>35.25</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0.75</td><td>−0.25</td><td class="hl">1.50</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>−0.625</td><td>0.375</td><td>3.75</td></tr>
</table>
<p>Tüm \(R_0\) katsayıları \(\ge 0\) olduğundan LR optimaldir: \(x_1 = 3.75\), \(x_2 = 1.50\), \(z = 35.25\).</p>

<h4>(c) Gomory Cut ve İlk Dual Simplex İterasyonu</h4>
<ul>
  <li>\(x_2\) satırı: \(\text{RHS} = 1.50 \implies f_0 = 0.50\), \(|0.50 - 0.50| = 0\).</li>
  <li>\(x_1\) satırı: \(\text{RHS} = 3.75 \implies f_0 = 0.75\), \(|0.75 - 0.50| = 0.25\).</li>
</ul>
<p>Kesirli kısmı \(0.50\)'ye en yakın olan <b>\(x_2\) satırı</b> seçilir:</p>
\[x_2 + 0.75 s_1 - 0.25 s_2 = 1.50\]
<p>Aşağı yuvarlama ile (\(\lfloor 0.75 \rfloor = 0\), \(\lfloor -0.25 \rfloor = -1 \implies f = 0.75\), \(\lfloor 1.50 \rfloor = 1\)):</p>
\[x_2 + 0 s_1 - 1 s_2 - 1 = 0.50 - 0.75 s_1 - 0.75 s_2\]
<p><b>Gomory cut:</b></p>
\[0.50 - 0.75 s_1 - 0.75 s_2 \le 0 \quad \Longleftrightarrow \quad 0.75 s_1 + 0.75 s_2 \ge 0.50\]
<p>Cut, \(-0.75 s_1 - 0.75 s_2 + s_3 = -0.50\) olarak tabloya eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0.125</td><td>1.125</td><td>0</td><td>35.25</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0.75</td><td>−0.25</td><td>0</td><td>1.50</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>−0.625</td><td>0.375</td><td>0</td><td>3.75</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>0</td><td class="sel">−0.75</td><td>−0.75</td><td>1</td><td class="m">−0.50</td></tr>
</table>
<p><b>Dual simplex 1. iterasyonu:</b></p>
<ul>
  <li><b>Çıkan değişken (leaving):</b> En negatif (tek negatif) RHS \(s_3\) satırında (\(-0.50\)) \(\implies\) <b>\(s_3\)</b> çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b>
    <ul>
      <li>\(s_1\): \(|0.125 / (-0.75)| \approx 0.17\)</li>
      <li>\(s_2\): \(|1.125 / (-0.75)| = 1.50\)</li>
    </ul>
  </li>
  <li><b>Giren değişken (entering):</b> En küçük oran \(0.17\) ile <b>\(s_1\)</b> girer.</li>
</ul>
<p>Bu ilk pivot sonrası tablo (soru IP optimal çözümünü istemediği için bu adımda durulur):</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>1</td><td>0.17</td><td>35.17</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>−1</td><td>1</td><td>1</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0</td><td>1</td><td>−0.83</td><td>4.17</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td>0</td><td>1</td><td>1</td><td>−1.33</td><td>0.67</td></tr>
</table>`,
  },

  {
    n: 42,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Tek Kısıtlı IP – Gomory Cut ile Tam Çözüm',
    q: String.raw`<p><em>Solve</em> the IP problem given below using the <em>cutting plane</em> algorithm.</p>
\[\begin{aligned}
\max z &= 8x_1 + 5x_2 \\
\text{s.t.}\quad 2x_1 + 3x_2 &\le 5 \\
x_1, x_2 &\ge 0 \text{ and integer}
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 2,\; x_2 = 0,\; z^* = 16\)`,
    sol: String.raw`<h4>1. LR'nin optimal tablosu</h4>
<p>Integrality ihmal edilip slack \(s_1 \ge 0\) eklenir. Başlangıç tablosu:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−8</td><td>−5</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_1\)</th><td class="sel">2</td><td>3</td><td>1</td><td>5</td></tr>
</table>
<p>\(R_0\)'da en negatif katsayı \(-8\) ile \(x_1\) girer, \(s_1\) çıkar (\(\text{pivot} = 2\)). LR optimal tablosu:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>7</td><td>4</td><td>20</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1.50</td><td>0.50</td><td class="hl">2.50</td></tr>
</table>
<p>LR optimumu \(x_1 = 2.50,\; x_2 = 0,\; z = 20\) kesirlidir.</p>

<h4>2. Gomory cut üretimi</h4>
<p>Tek kısıt satırı olan \(x_1\) satırı seçilir:</p>
\[x_1 + 1.50 x_2 + 0.50 s_1 = 2.50\]
<p>Aşağı yuvarlayarak integer parçalar sola, kesirli parçalar sağa alınır (\(\lfloor 1.50 \rfloor = 1\), \(\lfloor 0.50 \rfloor = 0\), \(\lfloor 2.50 \rfloor = 2\)):</p>
\[x_1 + 1 x_2 + 0 s_1 - 2 = 0.50 - 0.50 x_2 - 0.50 s_1\]
<p>Buradan Gomory cut:</p>
\[0.50 - 0.50 x_2 - 0.50 s_1 \le 0 \quad \Longleftrightarrow \quad 0.50 x_2 + 0.50 s_1 \ge 0.50\]
<p>Tabloya \(-0.50 x_2 - 0.50 s_1 + s_2 = -0.50\) biçiminde eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>7</td><td>4</td><td>0</td><td>20</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1.50</td><td>0.50</td><td>0</td><td>2.50</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>−0.50</td><td class="sel">−0.50</td><td>1</td><td class="m">−0.50</td></tr>
</table>

<h4>3. Dual simplex iterasyonu</h4>
<ul>
  <li><b>Çıkan değişken:</b> Tek negatif RHS \(s_2\) satırında (\(-0.50\)) \(\implies\) <b>\(s_2\)</b> çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b> \(x_2: |7 / (-0.50)| = 14\), \(s_1: |4 / (-0.50)| = 8 \implies\) en küçük oran ile <b>\(s_1\)</b> girer.</li>
</ul>
<p>Pivot elemanı \(-0.50\) ile satır işlemleri sonrası tablo:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>3</td><td>0</td><td>8</td><td class="hl">16</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1</td><td>0</td><td>1</td><td class="hl">2</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td>1</td><td>1</td><td>−2</td><td>1</td></tr>
</table>
<div class="box">Tüm değişkenler integer olduğundan (\(x_1 = 2,\; x_2 = 0,\; s_1 = 1\)) IP optimal çözümü bulunmuştur: <b>\(x_1 = 2,\; x_2 = 0,\; z^* = 16\)</b>. (Not: Eklenen cut \(x\) cinsinden \(x_1 + x_2 \le 2\) doğrusudur.)</div>`,
  },

  {
    n: 56,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Tek Kısıtlı IP – LR, Cut & İlk Dual Simplex',
    q: String.raw`<p>For the IP problem given below,</p>
\[\begin{aligned}
\max z &= 6x_1 + 5x_2 \\
\text{s.t.}\quad 2x_1 + 3x_2 &\le 9 \\
x_1, x_2 &\ge 0 \text{ and integer}
\end{aligned}\]
<ol type="a">
  <li>Find the optimal tableau for the LR of the IP.</li>
  <li>Generate a Gomory Cut using the optimal tableau for the LR.</li>
  <li>Show the first iteration for the dual simplex algorithm (only indicate the entering variable and leaving variable, no need to find the optimal solution to IP).</li>
</ol>`,
    ans: String.raw`Cut: \(0.50 x_2 + 0.50 s_1 \ge 0.50\) (veya \(0.50 - 0.50 x_2 - 0.50 s_1 \le 0\)); ilk dual simplex iterasyonunda giren: \(s_1\), çıkan: \(s_2\).`,
    sol: String.raw`<h4>(a) LR için Optimal Tablo</h4>
<p>Slack \(s_1 \ge 0\) eklenerek başlangıç tablosu kurulur:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−6</td><td>−5</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_1\)</th><td class="sel">2</td><td>3</td><td>1</td><td>9</td></tr>
</table>
<p>\(R_0\)'da en negatif katsayı \(-6\) ile \(x_1\) girer, \(s_1\) çıkar (\(\text{pivot} = 2\)). LR optimal tablosu:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>4</td><td>3</td><td>27</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1.50</td><td>0.50</td><td class="hl">4.50</td></tr>
</table>
<p>LR optimumu \(x_1 = 4.50,\; x_2 = 0,\; z = 27\).</p>

<h4>(b) Gomory Cut</h4>
<p>Tek kısıt satırı olan \(x_1\) satırı seçilir:</p>
\[x_1 + 1.50 x_2 + 0.50 s_1 = 4.50\]
<p>Integer parçalar sola (\(\lfloor 1.50 \rfloor = 1\), \(\lfloor 0.50 \rfloor = 0\), \(\lfloor 4.50 \rfloor = 4\)), kesirli parçalar sağa alınır:</p>
\[x_1 + 1 x_2 + 0 s_1 - 4 = 0.50 - 0.50 x_2 - 0.50 s_1\]
<p><b>Gomory cut:</b></p>
\[0.50 - 0.50 x_2 - 0.50 s_1 \le 0 \quad \Longleftrightarrow \quad 0.50 x_2 + 0.50 s_1 \ge 0.50\]

<h4>(c) İlk Dual Simplex İterasyonu</h4>
<p>Cut, \(-0.50 x_2 - 0.50 s_1 + s_2 = -0.50\) şeklinde tabloya eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>4</td><td>3</td><td>0</td><td>27</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1.50</td><td>0.50</td><td>0</td><td>4.50</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>−0.50</td><td class="sel">−0.50</td><td>1</td><td class="m">−0.50</td></tr>
</table>
<ul>
  <li><b>Çıkan değişken (leaving):</b> Tek negatif RHS \(s_2\) satırında (\(-0.50\)) olduğundan <b>\(s_2\)</b> basis'ten çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b>
    <ul>
      <li>\(x_2\): \(|4 / (-0.50)| = 8\)</li>
      <li>\(s_1\): \(|3 / (-0.50)| = 6\)</li>
    </ul>
  </li>
  <li><b>Giren değişken (entering):</b> En küçük oran \(6\) ile <b>\(s_1\)</b> basis'e girer.</li>
</ul>
<p>Bu ilk iterasyonun pivot tablosu aşağıdadır (soru IP optimumunu ayrıca istemediği için ilk iterasyonla durulur):</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>1</td><td>0</td><td>6</td><td>24</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>1</td><td>0</td><td>1</td><td>4</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td>1</td><td>1</td><td>−2</td><td>1</td></tr>
</table>`,
  },

  {
    n: 71,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Verilen Optimal Tablodan Cut & İlk Dual İterasyon',
    q: String.raw`<p>The optimal tableau for an IP's LR is given in the following optimal tableau:</p>
<table>
  <tr><th>\(z\)</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th><th>BV</th></tr>
  <tr><td>1</td><td>8</td><td>0</td><td>0</td><td>0</td><td>10</td><td>10</td><td>280</td><td>\(z=280\)</td></tr>
  <tr><td>0</td><td>1.6</td><td>0</td><td>0</td><td>1</td><td>1.2</td><td>-5.6</td><td>27.2</td><td>\(s_1=27.2\)</td></tr>
  <tr><td>0</td><td>1.6</td><td>0</td><td>1</td><td>0</td><td>1.2</td><td>-1.6</td><td>11.2</td><td>\(x_3=11.2\)</td></tr>
  <tr><td>0</td><td>0.8</td><td>1</td><td>0</td><td>0</td><td>-0.4</td><td>1.2</td><td>1.6</td><td>\(x_2=1.6\)</td></tr>
</table>
<ol type="a">
  <li><em>Generate a Gomory Cut</em> using the table (only find the cut constraint).</li>
  <li>Please show the <em>first iteration</em> for the dual simplex algorithm after adding the cut (only indicate the entering variable and leaving variable, do not find the optimal sol'n to IP).</li>
</ol>`,
    ans: String.raw`Cut: \(0.80 x_1 + 0.60 s_2 + 0.20 s_3 \ge 0.60\) (veya \(0.60 - 0.80 x_1 - 0.60 s_2 - 0.20 s_3 \le 0\)); giren: \(x_1\), çıkan: \(s_4\).`,
    sol: String.raw`<h4>(a) Kaynak satır seçimi ve Gomory Cut</h4>
<p>Optimal tablodaki temel değişkenlerin kesirli kısımlarının \(0.50\)'ye uzaklıkları incelenir:</p>
<ul>
  <li>\(s_1\) satırı: \(\text{RHS} = 27.20 \implies f_0 = 0.20\), \(|0.20 - 0.50| = 0.30\).</li>
  <li>\(x_3\) satırı: \(\text{RHS} = 11.20 \implies f_0 = 0.20\), \(|0.20 - 0.50| = 0.30\).</li>
  <li>\(x_2\) satırı: \(\text{RHS} = 1.60 \implies f_0 = 0.60\), \(|0.60 - 0.50| = 0.10\).</li>
</ul>
<p>Kesirli kısmı \(0.50\)'ye en yakın olan <b>\(x_2\) satırı</b> kaynak satır seçilir:</p>
\[0.80 x_1 + x_2 - 0.40 s_2 + 1.20 s_3 = 1.60\]
<p>Katsayılar aşağı yuvarlanır: \(\lfloor 0.80 \rfloor = 0\), \(\lfloor -0.40 \rfloor = -1\) (\(f = 0.60\)), \(\lfloor 1.20 \rfloor = 1\) (\(f = 0.20\)), \(\lfloor 1.60 \rfloor = 1\):</p>
\[0 x_1 + x_2 - 1 s_2 + 1 s_3 - 1 = 0.60 - 0.80 x_1 - 0.60 s_2 - 0.20 s_3\]
<p><b>Gomory cut:</b></p>
\[0.60 - 0.80 x_1 - 0.60 s_2 - 0.20 s_3 \le 0 \quad \Longleftrightarrow \quad 0.80 x_1 + 0.60 s_2 + 0.20 s_3 \ge 0.60\]

<h4>(b) İlk Dual Simplex İterasyonu</h4>
<p>Cut, yeni slack \(s_4 \ge 0\) ile \(-0.80 x_1 - 0.60 s_2 - 0.20 s_3 + s_4 = -0.60\) biçiminde tabloya eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>8</td><td>0</td><td>0</td><td>0</td><td>10</td><td>10</td><td>0</td><td>280</td></tr>
  <tr><th>\(s_1\)</th><td>1.60</td><td>0</td><td>0</td><td>1</td><td>1.20</td><td>−5.60</td><td>0</td><td>27.20</td></tr>
  <tr><th>\(x_3\)</th><td>1.60</td><td>0</td><td>1</td><td>0</td><td>1.20</td><td>−1.60</td><td>0</td><td>11.20</td></tr>
  <tr><th>\(x_2\)</th><td>0.80</td><td>1</td><td>0</td><td>0</td><td>−0.40</td><td>1.20</td><td>0</td><td>1.60</td></tr>
  <tr><th>\(s_4\)</th><td class="sel">−0.80</td><td>0</td><td>0</td><td>0</td><td>−0.60</td><td>−0.20</td><td>1</td><td class="m">−0.60</td></tr>
</table>
<ul>
  <li><b>Çıkan değişken (leaving):</b> Tek negatif RHS \(s_4\) satırında (\(-0.60\)) olduğundan <b>\(s_4\)</b> basis'ten çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b>
    <ul>
      <li>\(x_1\): \(|8 / (-0.80)| = 10\)</li>
      <li>\(s_2\): \(|10 / (-0.60)| \approx 16.67\)</li>
      <li>\(s_3\): \(|10 / (-0.20)| = 50\)</li>
    </ul>
  </li>
  <li><b>Giren değişken (entering):</b> En küçük oran \(10\) ile <b>\(x_1\)</b> basis'e girer.</li>
</ul>
<p>İlk dual simplex pivotu sonrası tablo (soru IP optimalini istemediği için bu adımda durulur):</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>4</td><td>8</td><td>10</td><td>274</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>−6</td><td>2</td><td>26</td></tr>
  <tr><th>\(x_3\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>−2</td><td>2</td><td>10</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>−1</td><td>1</td><td>1</td><td>1</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0</td><td>0</td><td>0.75</td><td>0.25</td><td>−1.25</td><td>0.75</td></tr>
</table>`,
  },

  {
    n: 91,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Simplex + Gomory Cut ile Tam Çözüm',
    q: String.raw`<p>Solve the IP problem given below using the <em>cutting plane (Gomory cut)</em> algorithm <em>(do not utilize other methods such as graphical solution technique or branch and bound algorithm)</em>.</p>
\[\begin{aligned}
\max z &= 2x_1 + 3x_2 \\
\text{s.t.}\quad 2x_1 - x_2 &\le 0 \\
2x_2 &\le 21 \\
x_1, x_2 &\ge 0 \text{ and integer}
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 5,\; x_2 = 10,\; z^* = 40\)`,
    sol: String.raw`<h4>1. LR'nin optimal tablosu (Simplex)</h4>
<p>Slack değişkenleri \(s_1, s_2 \ge 0\) eklenerek başlangıç tablosu yazılır:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−2</td><td>−3</td><td>0</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_1\)</th><td>2</td><td>−1</td><td>1</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td class="sel">2</td><td>0</td><td>1</td><td>21</td></tr>
</table>
<p><b>Simplex 1. adım:</b> \(R_0\)'da en negatif katsayı \(-3\) ile <b>\(x_2\)</b> girer. \(s_1\) satırında \(x_2\) katsayısı \(-1 \le 0\) olduğu için üst sınır koymaz; \(s_2: 21/2 = 10.50 \implies\) <b>\(s_2\)</b> çıkar:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−2</td><td>0</td><td>0</td><td>1.50</td><td>31.50</td></tr>
  <tr><th>\(s_1\)</th><td class="sel">2</td><td>0</td><td>1</td><td>0.50</td><td>10.50</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0.50</td><td>10.50</td></tr>
</table>
<p><b>Simplex 2. adım:</b> \(R_0\)'da \(-2 \lt 0\) ile <b>\(x_1\)</b> girer. Oran testi yalnızca pozitif katsayılı \(s_1\) satırındadır (\(10.50/2 = 5.25\)) \(\implies\) <b>\(s_1\)</b> çıkar:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>1</td><td>2</td><td>42</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0.50</td><td>0.25</td><td>5.25</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0.50</td><td class="hl">10.50</td></tr>
</table>
<p>LR optimal çözümü \(x_1 = 5.25,\; x_2 = 10.50,\; z = 42\) kesirlidir.</p>

<h4>2. Kaynak satır seçimi ve Gomory Cut</h4>
<ul>
  <li>\(x_1\) satırı: \(\text{RHS} = 5.25 \implies f_0 = 0.25\), \(|0.25 - 0.50| = 0.25\).</li>
  <li>\(x_2\) satırı: \(\text{RHS} = 10.50 \implies f_0 = 0.50\), \(|0.50 - 0.50| = 0\).</li>
</ul>
<p>Kesirli kısmı \(0.50\)'ye en yakın (tam \(0.50\)) olan <b>\(x_2\) satırı</b> seçilir:</p>
\[x_2 + 0.50 s_2 = 10.50 \quad \Longrightarrow \quad x_2 + 0 s_2 - 10 = 0.50 - 0.50 s_2\]
<p>Gomory cut:</p>
\[0.50 - 0.50 s_2 \le 0 \quad \Longleftrightarrow \quad 0.50 s_2 \ge 0.50\]
<p>Tabloya \(-0.50 s_2 + s_3 = -0.50\) biçiminde eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>1</td><td>2</td><td>0</td><td>42</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0.50</td><td>0.25</td><td>0</td><td>5.25</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0.50</td><td>0</td><td>10.50</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>0</td><td>0</td><td class="sel">−0.50</td><td>1</td><td class="m">−0.50</td></tr>
</table>

<h4>3. Dual simplex iterasyonu</h4>
<ul>
  <li><b>Çıkan değişken:</b> \(s_3\) (\(\text{RHS} = -0.50\)).</li>
  <li><b>Giren değişken:</b> Pivot satırında tek negatif katsayı \(s_2\)'dedir (\(|2 / (-0.50)| = 4\)) \(\implies\) <b>\(s_2\)</b> girer.</li>
</ul>
<p>Pivot sonrası yeni tablo:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>4</td><td class="hl">40</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0.50</td><td>0</td><td>0.50</td><td class="hl">5</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td><td class="hl">10</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>0</td><td>0</td><td>1</td><td>−2</td><td>1</td></tr>
</table>
<div class="box">Tüm değişkenler integer olduğundan IP optimal çözümü bulunmuştur: <b>\(x_1 = 5,\; x_2 = 10,\; z^* = 40\)</b>. (Not: Cut \(x\) cinsinden \(2x_2 \le 20 \iff x_2 \le 10\) eşitsizliğidir.)</div>`,
  },

  {
    n: 98,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Verilen Optimal Tablo – Eşit Kesirli RHS & Tam Çözüm',
    q: String.raw`<p>The optimal tableau for an IP's LR is given in the following table:</p>
<table>
  <tr><th>\(z\)</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>RHS</th></tr>
  <tr><td>1</td><td>5.5</td><td>0</td><td>0</td><td>2.5</td><td>7.5</td></tr>
  <tr><td>0</td><td>-0.5</td><td>0</td><td>1</td><td>-0.5</td><td>0.5</td></tr>
  <tr><td>0</td><td>1.5</td><td>1</td><td>0</td><td>0.5</td><td>1.5</td></tr>
</table>
<p>Use Gomory Cut algorithm to find the optimal solution.</p>`,
    ans: String.raw`\(x_1 = 0,\; x_2 = 1,\; z^* = 5\)`,
    sol: String.raw`<h4>1. Kaynak satır seçimi ve Gomory Cut</h4>
<p>LR optimal tablosunda \(s_1 = 0.50\) ve \(x_2 = 1.50\) satırlarının ikisinin de RHS kesirli kısmı \(0.50\)'dir (eşitlik durumu). Keyfi olarak birinci kısıt satırı (\(s_1\)) seçilebilir (not: ikinci satır da birebir aynı cut'ı üretir):</p>
\[-0.50 x_1 + s_1 - 0.50 s_2 = 0.50\]
<p>Aşağı yuvarlayarak (\(\lfloor -0.50 \rfloor = -1 \implies f = 0.50\), \(\lfloor 0.50 \rfloor = 0\)) integer parçalar sola, kesirli parçalar sağa alınır:</p>
\[-1 x_1 + s_1 - 1 s_2 - 0 = 0.50 - 0.50 x_1 - 0.50 s_2\]
<p>Gomory cut:</p>
\[0.50 - 0.50 x_1 - 0.50 s_2 \le 0 \quad \Longleftrightarrow \quad 0.50 x_1 + 0.50 s_2 \ge 0.50\]
<p>Slack \(s_3 \ge 0\) ile tabloya \(-0.50 x_1 - 0.50 s_2 + s_3 = -0.50\) olarak eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>5.50</td><td>0</td><td>0</td><td>2.50</td><td>0</td><td>7.50</td></tr>
  <tr><th>\(s_1\)</th><td>−0.50</td><td>0</td><td>1</td><td>−0.50</td><td>0</td><td>0.50</td></tr>
  <tr><th>\(x_2\)</th><td>1.50</td><td>1</td><td>0</td><td>0.50</td><td>0</td><td>1.50</td></tr>
  <tr><th>\(s_3\)</th><td>−0.50</td><td>0</td><td>0</td><td class="sel">−0.50</td><td>1</td><td class="m">−0.50</td></tr>
</table>

<h4>2. Dual simplex iterasyonu</h4>
<ul>
  <li><b>Çıkan değişken:</b> Tek negatif RHS \(s_3\) satırında (\(-0.50\)) \(\implies\) <b>\(s_3\)</b> çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b>
    <ul>
      <li>\(x_1\): \(|5.50 / (-0.50)| = 11\)</li>
      <li>\(s_2\): \(|2.50 / (-0.50)| = 5\)</li>
    </ul>
  </li>
  <li><b>Giren değişken:</b> En küçük oran \(5\) ile <b>\(s_2\)</b> girer.</li>
</ul>
<p>Pivot elemanı \(-0.50\) ile satır işlemleri yapılınca elde edilen tablo:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>3</td><td>0</td><td>0</td><td>0</td><td>5</td><td class="hl">5</td></tr>
  <tr><th>\(s_1\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>−1</td><td>1</td></tr>
  <tr><th>\(x_2\)</th><td>1</td><td>1</td><td>0</td><td>0</td><td>1</td><td class="hl">1</td></tr>
  <tr><th>\(s_2\)</th><td>1</td><td>0</td><td>0</td><td>1</td><td>−2</td><td>1</td></tr>
</table>

<div class="box">Tüm temel değişkenler (\(s_1 = 1,\; x_2 = 1,\; s_2 = 1\)) ve nonbasic \(x_1 = 0\) integer olduğu için IP optimal çözümü bulunmuştur: <b>\(x_1 = 0,\; x_2 = 1,\; z^* = 5\)</b>.</div>`,
  },

  {
    n: 111,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Mixed IP – Grafik Çözüm ve Convex Hull',
    q: String.raw`<p>For the mixed IP model given below</p>
\[\begin{aligned}
\max\quad & 2x_1 - 2x_2 \\
\text{s.t.}\quad x_1 + x_2 &\le 5 \\
-x_1 + 2x_2 &\le 8 \\
x_1 - x_2 &\le 2 \\
x_1 &\ge 0 \\
x_2 &\ge 0 \text{ and integer}
\end{aligned}\]
<ol type="a">
  <li>Show the feasible region of the problem graphically.</li>
  <li>Solve the problem graphically; what is the optimum value and solution of the problem?</li>
  <li>Show the convex hull of the problem graphically, and also write the constraints which define the convex hull.</li>
</ol>`,
    ans: String.raw`\(z^* = 4\), iki alternatif optimal çözüm: \((x_1, x_2) = (2, 0)\) ve \((3, 1)\). Convex hull kısıtları: \(x_1 + x_2 \le 5,\; x_1 - x_2 \le 2,\; x_1 \le 3,\; x_2 \le 4,\; x_1 \ge 0,\; x_2 \ge 0\).`,
    sol: String.raw`<h4>(a) Feasible bölgenin grafik gösterimi</h4>
<p>Bu bir <b>Mixed IP</b> modelidir: \(x_1 \ge 0\) sürekli (continuous), yalnızca \(x_2 \ge 0\) tam sayıdır. Önce LP relaxation köşeleri bulunursa \(x_1 + x_2 = 5\) ve \(-x_1 + 2x_2 = 8\) kesişiminden \(x_2 \le 4.33\) elde edilir. Dolayısıyla feasible \(x_2\) değerleri \(x_2 \in \{0, 1, 2, 3, 4\}\) olabilir. Her bir integer \(x_2\) düzeyi için kısıtların izin verdiği \(x_1\) aralığı:</p>
<ul>
  <li>\(x_2 = 0\): \(0 \le x_1 \le 2\) (kısıt \(x_1 - x_2 \le 2\) belirler)</li>
  <li>\(x_2 = 1\): \(0 \le x_1 \le 3\) (kısıt \(x_1 - x_2 \le 2\) belirler)</li>
  <li>\(x_2 = 2\): \(0 \le x_1 \le 3\) (kısıt \(x_1 + x_2 \le 5\) belirler)</li>
  <li>\(x_2 = 3\): \(0 \le x_1 \le 2\) (kısıt \(x_1 + x_2 \le 5\) belirler)</li>
  <li>\(x_2 = 4\): \(0 \le x_1 \le 1\) (alt sınır \(-x_1 + 2(4) \le 8 \implies x_1 \ge 0\), üst sınır \(x_1 + 4 \le 5 \implies x_1 \le 1\))</li>
</ul>
<p>Yani MIP'nin feasible bölgesi, LP relaxation çokgeninin içinde kalan <b>5 yatay doğru parçasından</b> oluşur (aşağıda soldaki şekil).</p>

<svg viewBox="0 0 680 280" width="100%" style="max-width:660px;height:auto;display:block;margin:10px auto">
  <!-- Sol: MIP Feasible Region & Optimal Points -->
  <g transform="translate(0,0)">
    <text x="170" y="18" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">(a)-(b) MIP Feasible Bölge &amp; Optimum</text>
    <!-- Grid lines -->
    <g stroke="currentColor" stroke-opacity="0.12" stroke-width="1">
      <line x1="48" y1="32" x2="298" y2="32"/><line x1="48" y1="72" x2="298" y2="72"/>
      <line x1="48" y1="112" x2="298" y2="112"/><line x1="48" y1="152" x2="298" y2="152"/>
      <line x1="48" y1="192" x2="298" y2="192"/>
      <line x1="98" y1="32" x2="98" y2="232"/><line x1="148" y1="32" x2="148" y2="232"/>
      <line x1="198" y1="32" x2="198" y2="232"/><line x1="248" y1="32" x2="248" y2="232"/>
    </g>
    <!-- Axes -->
    <line x1="48" y1="232" x2="306" y2="232" stroke="currentColor" stroke-width="1.5"/>
    <line x1="48" y1="232" x2="48" y2="24" stroke="currentColor" stroke-width="1.5"/>
    <text x="308" y="236" font-size="12" fill="currentColor">x₁</text>
    <text x="42" y="20" font-size="12" fill="currentColor">x₂</text>
    <!-- Axis ticks -->
    <g font-size="10.5" fill="currentColor" opacity="0.8">
      <text x="48" y="246" text-anchor="middle">0</text><text x="98" y="246" text-anchor="middle">1</text>
      <text x="148" y="246" text-anchor="middle">2</text><text x="198" y="246" text-anchor="middle">3</text>
      <text x="248" y="246" text-anchor="middle">4</text><text x="298" y="246" text-anchor="middle">5</text>
      <text x="40" y="196" text-anchor="end">1</text><text x="40" y="156" text-anchor="end">2</text>
      <text x="40" y="116" text-anchor="end">3</text><text x="40" y="76" text-anchor="end">4</text>
      <text x="40" y="36" text-anchor="end">5</text>
    </g>
    <!-- LP relaxation polygon (dashed) -->
    <polygon points="48,232 148,232 223,172 81.3,58.7 48,72" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.45" stroke-dasharray="4 3" stroke-width="1.3"/>
    <!-- MIP feasible horizontal segments -->
    <g stroke="var(--acc)" stroke-width="3.5" stroke-linecap="round">
      <line x1="48" y1="232" x2="148" y2="232"/>
      <line x1="48" y1="192" x2="198" y2="192"/>
      <line x1="48" y1="152" x2="198" y2="152"/>
      <line x1="48" y1="112" x2="148" y2="112"/>
      <line x1="48" y1="72" x2="98" y2="72"/>
    </g>
    <!-- Iso-profit line z = 4 (x1 - x2 = 2) -->
    <line x1="138" y1="240" x2="238" y2="160" stroke="var(--good)" stroke-width="1.6" stroke-dasharray="5 3"/>
    <text x="236" y="156" font-size="10.5" fill="var(--good)">z = 4</text>
    <!-- Optimal points (2,0) and (3,1) -->
    <circle cx="148" cy="232" r="4.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.2"/>
    <circle cx="198" cy="192" r="4.5" fill="var(--good)" stroke="var(--card)" stroke-width="1.2"/>
    <text x="155" y="226" font-size="10.5" font-weight="600" fill="var(--good)">(2,0)</text>
    <text x="205" y="196" font-size="10.5" font-weight="600" fill="var(--good)">(3,1)</text>
  </g>

  <!-- Sağ: Convex Hull -->
  <g transform="translate(340,0)">
    <text x="170" y="18" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">(c) Convex Hull</text>
    <!-- Grid lines -->
    <g stroke="currentColor" stroke-opacity="0.12" stroke-width="1">
      <line x1="48" y1="32" x2="298" y2="32"/><line x1="48" y1="72" x2="298" y2="72"/>
      <line x1="48" y1="112" x2="298" y2="112"/><line x1="48" y1="152" x2="298" y2="152"/>
      <line x1="48" y1="192" x2="298" y2="192"/>
      <line x1="98" y1="32" x2="98" y2="232"/><line x1="148" y1="32" x2="148" y2="232"/>
      <line x1="198" y1="32" x2="198" y2="232"/><line x1="248" y1="32" x2="248" y2="232"/>
    </g>
    <!-- Axes -->
    <line x1="48" y1="232" x2="306" y2="232" stroke="currentColor" stroke-width="1.5"/>
    <line x1="48" y1="232" x2="48" y2="24" stroke="currentColor" stroke-width="1.5"/>
    <text x="308" y="236" font-size="12" fill="currentColor">x₁</text>
    <text x="42" y="20" font-size="12" fill="currentColor">x₂</text>
    <g font-size="10.5" fill="currentColor" opacity="0.8">
      <text x="48" y="246" text-anchor="middle">0</text><text x="98" y="246" text-anchor="middle">1</text>
      <text x="148" y="246" text-anchor="middle">2</text><text x="198" y="246" text-anchor="middle">3</text>
      <text x="248" y="246" text-anchor="middle">4</text><text x="298" y="246" text-anchor="middle">5</text>
      <text x="40" y="196" text-anchor="end">1</text><text x="40" y="156" text-anchor="end">2</text>
      <text x="40" y="116" text-anchor="end">3</text><text x="40" y="76" text-anchor="end">4</text>
      <text x="40" y="36" text-anchor="end">5</text>
    </g>
    <!-- LP relaxation polygon (dashed) -->
    <polygon points="48,232 148,232 223,172 81.3,58.7 48,72" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-dasharray="4 3" stroke-width="1.3"/>
    <!-- Convex Hull polygon -->
    <polygon points="48,232 148,232 198,192 198,152 98,72 48,72" fill="var(--acc)" fill-opacity="0.16" stroke="var(--acc)" stroke-width="2"/>
    <!-- Facet labels -->
    <text x="204" y="175" font-size="10.5" font-weight="600" fill="var(--acc)">x₁ ≤ 3</text>
    <text x="73" y="64" font-size="10.5" font-weight="600" fill="var(--acc)" text-anchor="middle">x₂ ≤ 4</text>
    <text x="158" y="110" font-size="10.5" fill="currentColor" opacity="0.85">x₁ + x₂ ≤ 5</text>
    <text x="184" y="218" font-size="10.5" fill="currentColor" opacity="0.85">x₁ − x₂ ≤ 2</text>
    <!-- Vertices -->
    <g fill="var(--acc)">
      <circle cx="48" cy="232" r="3"/><circle cx="148" cy="232" r="3"/>
      <circle cx="198" cy="192" r="3"/><circle cx="198" cy="152" r="3"/>
      <circle cx="98" cy="72" r="3"/><circle cx="48" cy="72" r="3"/>
    </g>
  </g>
</svg>

<h4>(b) Grafik çözüm</h4>
<p>Amaç fonksiyonu \(z = 2x_1 - 2x_2 = 2(x_1 - x_2)\) sağ-aşağı yönde artar ve \(x_1 - x_2 \le 2\) kısıt doğrusuna paraleldir. Her düzeydeki en büyük değerler:</p>
<ul>
  <li>\(x_2 = 0,\; x_1 = 2 \implies z = 4\)</li>
  <li>\(x_2 = 1,\; x_1 = 3 \implies z = 4\)</li>
  <li>\(x_2 = 2,\; x_1 = 3 \implies z = 2\)</li>
  <li>\(x_2 = 3,\; x_1 = 2 \implies z = -2\)</li>
  <li>\(x_2 = 4,\; x_1 = 1 \implies z = -6\)</li>
</ul>
<div class="box">Optimal amaç değeri <b>\(z^* = 4\)</b> olup iki alternatif optimal MIP çözümü vardır: <b>\((x_1, x_2) = (2, 0)\)</b> ve <b>\((x_1, x_2) = (3, 1)\)</b>. (Bu iki nokta arasındaki doğru parçası üzerinde \(x_2\) kesirli olduğu için ara noktalar MIP'de feasible değildir.)</div>

<h4>(c) Convex Hull ve tanımlayan kısıtlar</h4>
<p>Beş feasible yatay segmentin en küçük dışbükey zarfı (<b>convex hull</b>), köşeleri \((0,0),\; (2,0),\; (3,1),\; (3,2),\; (1,4),\; (0,4)\) olan çokgendir (sağdaki şekil). LP relaxation'daki kesirli köşeleri — \((3.50, 1.50)\) ve \((0.67, 4.33)\) — kesip atan iki yeni sıkı kısıt (facet) ortaya çıkar: \(x_1 \le 3\) ve \(x_2 \le 4\). Ayrıca \(x_1 \ge 0\) ve \(x_2 \le 4\) sağlandığında \(-x_1 + 2x_2 \le 8\) otomatik olarak sağlandığı için gereksiz (redundant) hâle gelir.</p>
<div class="box"><b>Convex hull'u tanımlayan kısıtlar:</b>
\[\begin{aligned}
x_1 + x_2 &\le 5 \\
x_1 - x_2 &\le 2 \\
x_1 &\le 3 \\
x_2 &\le 4 \\
x_1, x_2 &\ge 0
\end{aligned}\]
(İstenirse \(-x_1 + 2x_2 \le 8\) kısıtı da eklenebilir, ancak \(x_1 \ge 0,\; x_2 \le 4\) altında redundant'tır.)</div>`,
  },

  {
    n: 119,
    topic: 'cut',
    ref: ['2.9'],
    title: 'Binary IP – Üst Sınır Kısıtları & Gomory Cut',
    q: String.raw`<p>Solve the following BIP model with Gomory Cut algorithm.</p>
\[\begin{aligned}
\max z &= 5x_1 + 4x_2 + 10x_3 \\
\text{s.t.}\quad 10x_1 + 8x_2 + 5x_3 &\le 13 \\
x_i &= 0 \text{ or } 1, \quad i = 1, 2, 3
\end{aligned}\]`,
    ans: String.raw`\(x_1 = 0,\; x_2 = 1,\; x_3 = 1,\; z^* = 14\)`,
    sol: String.raw`<h4>1. Binary IP için LP Relaxation (üst sınır kısıtları)</h4>
<p>Bir Binary IP (BIP) probleminde \(x_i \in \{0, 1\}\) koşulu LP relaxation'da \(0 \le x_i \le 1\) olarak gevşetilir; dolayısıyla ihtiyaç duyulan <b>\(x_i \le 1\)</b> üst sınır kısıtları modele eklenmelidir (örneğin \(x_3 \le 1\) eklenmezse LR, \(x_3 = 2.60 \gt 1\) çözümünü verirdi). Tüm \(x_1 \le 1,\; x_2 \le 1,\; x_3 \le 1\) kısıtlarını slack değişkenleri \(s_2, s_3, s_4 \ge 0\) ile baştan ekleyerek çözüm boyunca \(0 \le x_i \le 1\) garanti altına alınır:</p>
\[\begin{aligned}
10x_1 + 8x_2 + 5x_3 + s_1 &= 13 \\
x_1 + s_2 &= 1 \\
x_2 + s_3 &= 1 \\
x_3 + s_4 &= 1
\end{aligned}\]

<h4>2. LR'nin optimal tablosu (Simplex)</h4>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−5</td><td>−4</td><td>−10</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
  <tr><th>\(s_1\)</th><td>10</td><td>8</td><td>5</td><td>1</td><td>0</td><td>0</td><td>0</td><td>13</td></tr>
  <tr><th>\(s_2\)</th><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td></tr>
  <tr><th>\(s_4\)</th><td>0</td><td>0</td><td class="sel">1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>1</td></tr>
</table>
<p><b>Simplex 1. adım:</b> \(R_0\)'da en negatif katsayı \(-10\) ile <b>\(x_3\)</b> girer. Oranlar: \(s_1: 13/5 = 2.60\), \(s_4: 1/1 = 1 \implies\) <b>\(s_4\)</b> çıkar:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>−5</td><td>−4</td><td>0</td><td>0</td><td>0</td><td>0</td><td>10</td><td>10</td></tr>
  <tr><th>\(s_1\)</th><td class="sel">10</td><td>8</td><td>0</td><td>1</td><td>0</td><td>0</td><td>−5</td><td>8</td></tr>
  <tr><th>\(s_2\)</th><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td></tr>
  <tr><th>\(x_3\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>1</td></tr>
</table>
<p><b>Simplex 2. adım:</b> \(R_0\)'da en negatif katsayı \(-5\) ile <b>\(x_1\)</b> girer. Oranlar: \(s_1: 8/10 = 0.80\), \(s_2: 1/1 = 1 \implies\) <b>\(s_1\)</b> çıkar:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>0.50</td><td>0</td><td>0</td><td>7.50</td><td>14</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0.80</td><td>0</td><td>0.10</td><td>0</td><td>0</td><td>−0.50</td><td class="hl">0.80</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>−0.80</td><td>0</td><td>−0.10</td><td>1</td><td>0</td><td>0.50</td><td>0.20</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td></tr>
  <tr><th>\(x_3\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>1</td></tr>
</table>
<p>LR optimal çözümü \(x_1 = 0.80,\; x_2 = 0,\; x_3 = 1,\; z = 14\) kesirlidir. (Nonbasic \(x_2\)'nin \(R_0\) katsayısı \(0\) olduğundan alternatif LR optimumu mevcuttur.)</p>

<h4>3. Gomory cut üretimi</h4>
<ul>
  <li>\(x_1\) satırı: \(\text{RHS} = 0.80 \implies f_0 = 0.80\), \(|0.80 - 0.50| = 0.30\).</li>
  <li>\(s_2\) satırı: \(\text{RHS} = 0.20 \implies f_0 = 0.20\), \(|0.20 - 0.50| = 0.30\).</li>
</ul>
<p>İki satır \(0.50\)'ye eşit uzaklıktadır; \(x_1\) satırı seçilir (not: \(s_2\) satırı seçilseydi de aynı giren değişken ve tek adımda aynı optimal çözüm bulunurdu):</p>
\[x_1 + 0.80 x_2 + 0.10 s_1 - 0.50 s_4 = 0.80\]
<p>Aşağı yuvarlayarak (\(\lfloor 0.80 \rfloor = 0\), \(\lfloor 0.10 \rfloor = 0\), \(\lfloor -0.50 \rfloor = -1 \implies f = 0.50\)):</p>
\[x_1 + 0 x_2 + 0 s_1 - 1 s_4 - 0 = 0.80 - 0.80 x_2 - 0.10 s_1 - 0.50 s_4\]
<p>Gomory cut:</p>
\[0.80 - 0.80 x_2 - 0.10 s_1 - 0.50 s_4 \le 0 \quad \Longleftrightarrow \quad 0.80 x_2 + 0.10 s_1 + 0.50 s_4 \ge 0.80\]
<p>Tabloya \(-0.80 x_2 - 0.10 s_1 - 0.50 s_4 + s_5 = -0.80\) biçiminde eklenir:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>\(s_5\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>0.50</td><td>0</td><td>0</td><td>7.50</td><td>0</td><td>14</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0.80</td><td>0</td><td>0.10</td><td>0</td><td>0</td><td>−0.50</td><td>0</td><td>0.80</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>−0.80</td><td>0</td><td>−0.10</td><td>1</td><td>0</td><td>0.50</td><td>0</td><td>0.20</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>1</td></tr>
  <tr><th>\(x_3\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td></tr>
  <tr><th>\(s_5\)</th><td>0</td><td class="sel">−0.80</td><td>0</td><td>−0.10</td><td>0</td><td>0</td><td>−0.50</td><td>1</td><td class="m">−0.80</td></tr>
</table>

<h4>4. Dual simplex iterasyonu</h4>
<ul>
  <li><b>Çıkan değişken:</b> Tek negatif RHS \(s_5\) satırında (\(-0.80\)) \(\implies\) <b>\(s_5\)</b> çıkar.</li>
  <li><b>Oran testi \(|R_0 / \text{pivot satırı}|\):</b>
    <ul>
      <li>\(x_2\): \(|0 / (-0.80)| = 0\)</li>
      <li>\(s_1\): \(|0.50 / (-0.10)| = 5\)</li>
      <li>\(s_4\): \(|7.50 / (-0.50)| = 15\)</li>
    </ul>
  </li>
  <li><b>Giren değişken:</b> En küçük oran \(0\) ile <b>\(x_2\)</b> girer.</li>
</ul>
<p>Pivot elemanı \(-0.80\) ile satır işlemleri sonrası tablo:</p>
<table class="mtx">
  <tr><th>BV</th><th>\(x_1\)</th><th>\(x_2\)</th><th>\(x_3\)</th><th>\(s_1\)</th><th>\(s_2\)</th><th>\(s_3\)</th><th>\(s_4\)</th><th>\(s_5\)</th><th>RHS</th></tr>
  <tr><th>\(z\)</th><td>0</td><td>0</td><td>0</td><td>0.50</td><td>0</td><td>0</td><td>7.50</td><td>0</td><td class="hl">14</td></tr>
  <tr><th>\(x_1\)</th><td>1</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td><td>−1</td><td>1</td><td class="hl">0</td></tr>
  <tr><th>\(s_2\)</th><td>0</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td>1</td><td>−1</td><td>1</td></tr>
  <tr><th>\(s_3\)</th><td>0</td><td>0</td><td>0</td><td>−0.125</td><td>0</td><td>1</td><td>−0.625</td><td>1.25</td><td>0</td></tr>
  <tr><th>\(x_3\)</th><td>0</td><td>0</td><td>1</td><td>0</td><td>0</td><td>0</td><td>1</td><td>0</td><td class="hl">1</td></tr>
  <tr><th>\(x_2\)</th><td>0</td><td>1</td><td>0</td><td>0.125</td><td>0</td><td>0</td><td>0.625</td><td>−1.25</td><td class="hl">1</td></tr>
</table>

<div class="box">Tüm değişkenler integer ve \(x_i \in \{0, 1\}\) koşulu sağlandığından BIP optimal çözümü bulunmuştur: <b>\(x_1 = 0,\; x_2 = 1,\; x_3 = 1,\; z^* = 14\)</b>. Kontrol: \(10(0) + 8(1) + 5(1) = 13 \le 13\), \(z = 4(1) + 10(1) = 14\).</div>`,
  },
]);
