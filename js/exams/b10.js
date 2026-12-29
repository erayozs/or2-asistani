/* Çıkmış sorular – batch 10: Dynamic Programming */
OR.addExam([
  {
    n: 26,
    topic: 'dp',
    ref: ['6.5', '6.5.2'],
    title: 'Knapsack / Resource Allocation – DP Backward Recursion',
    q: String.raw`<p>Please formulate and solve the following problem by the DP backward recursive equation:</p>
\[\begin{aligned} \max\ z &= 2x_1 + 3x_2 + 4x_3 \\ \text{s.t.}\ \ 2x_1 + 2x_2 + 3x_3 &\le 4 \\ x_1, x_2, x_3 &\ge 0 \text{ and integers} \end{aligned}\]`,
    ans: String.raw`\(x_1^* = 0,\ x_2^* = 2,\ x_3^* = 0;\quad z^* = f_1(4) = 6\)`,
    sol: String.raw`<h4>1. DP Formülasyonu</h4>
<p>Bu problem 3 değişkenli (3 aşamalı) bir tam sayılı kaynak dağıtımı / unbounded knapsack problemidir (<em>resource allocation / knapsack</em>, Bölüm 6.5–6.5.2).</p>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> \(t = 1, 2, 3\) — sırasıyla \(x_t, \dots, x_3\) değişkenlerine karar verilmesi.</li>
  <li><strong>State (Durum) \(d\):</strong> Aşama \(t\) başında kalan sağ taraf kapasitesi, \(d \in \{0, 1, 2, 3, 4\}\).</li>
  <li><strong>Decision (Karar) \(x_t\):</strong> \(t\). değişkene atanan tam sayı değer (\(x_t \in \mathbb{Z}_{\ge 0}\), \(w_t x_t \le d\); burada \(w_1=2,\ w_2=2,\ w_3=3\)).</li>
  <li><strong>Değer fonksiyonu \(f_t(d)\):</strong> Kalan kapasite \(d\) iken \(t, \dots, 3\) aşamalarından elde edilebilecek maksimum amaç fonksiyonu katkısı.</li>
  <li><strong>Sınır koşulu ve özyineleme (backward recursion):</strong></li>
</ul>
\[f_4(d) = 0 \quad \forall d, \qquad f_t(d) = \max_{\substack{0 \le w_t x_t \le d \\ x_t \in \mathbb{Z}_{\ge 0}}} \big\{ c_t x_t + f_{t+1}(d - w_t x_t) \big\} \quad (t = 1, 2, 3)\]
<p>Başlangıç durumu \(d = 4\) olduğundan aradığımız değer \(f_1(4)\)'tür.</p>

<h4>2. Stage 3 Hesaplamaları (\(w_3 = 3,\ c_3 = 4\))</h4>
<p>Aşama 3'te \(0 \le 3x_3 \le d\) koşulu ile \(f_3(d) = \max\{4x_3\}\) bulunur:</p>
<table class="mtx">
  <tr><th>\(d\)</th><th>Uygun \(x_3\)</th><th>\(4x_3\)</th><th>\(f_3(d)\)</th><th>\(x_3^*(d)\)</th></tr>
  <tr><td>0</td><td>0</td><td>0</td><td class="hl">0</td><td>0</td></tr>
  <tr><td>1</td><td>0</td><td>0</td><td class="hl">0</td><td>0</td></tr>
  <tr><td>2</td><td>0</td><td>0</td><td class="hl">0</td><td>0</td></tr>
  <tr><td>3</td><td>0, 1</td><td>0, 4</td><td class="hl">4</td><td>1</td></tr>
  <tr><td>4</td><td>0, 1</td><td>0, 4</td><td class="hl">4</td><td>1</td></tr>
</table>

<h4>3. Stage 2 Hesaplamaları (\(w_2 = 2,\ c_2 = 3\))</h4>
<p>\(f_2(d) = \max_{0 \le 2x_2 \le d} \{3x_2 + f_3(d - 2x_2)\}\):</p>
<table class="mtx">
  <tr><th>\(d\)</th><th>\(x_2\)</th><th>\(3x_2\)</th><th>\(f_3(d - 2x_2)\)</th><th>Toplam</th><th>\(f_2(d),\ x_2^*(d)\)</th></tr>
  <tr><td>0</td><td>0</td><td>0</td><td>\(f_3(0)=0\)</td><td class="hl">0 *</td><td>\(f_2(0)=0,\ x_2=0\)</td></tr>
  <tr><td>1</td><td>0</td><td>0</td><td>\(f_3(1)=0\)</td><td class="hl">0 *</td><td>\(f_2(1)=0,\ x_2=0\)</td></tr>
  <tr><td>2</td><td>0</td><td>0</td><td>\(f_3(2)=0\)</td><td>0</td><td rowspan="2">\(f_2(2)=3,\ x_2=1\)</td></tr>
  <tr><td>2</td><td>1</td><td>3</td><td>\(f_3(0)=0\)</td><td class="hl">3 *</td></tr>
  <tr><td>3</td><td>0</td><td>0</td><td>\(f_3(3)=4\)</td><td class="hl">4 *</td><td rowspan="2">\(f_2(3)=4,\ x_2=0\)</td></tr>
  <tr><td>3</td><td>1</td><td>3</td><td>\(f_3(1)=0\)</td><td>3</td></tr>
  <tr><td>4</td><td>0</td><td>0</td><td>\(f_3(4)=4\)</td><td>4</td><td rowspan="3">\(f_2(4)=6,\ x_2=2\)</td></tr>
  <tr><td>4</td><td>1</td><td>3</td><td>\(f_3(2)=0\)</td><td>3</td></tr>
  <tr><td>4</td><td>2</td><td>6</td><td>\(f_3(0)=0\)</td><td class="hl">6 *</td></tr>
</table>

<h4>4. Stage 1 Hesaplamaları (\(w_1 = 2,\ c_1 = 2,\ d = 4\))</h4>
<p>\(f_1(4) = \max_{0 \le 2x_1 \le 4} \{2x_1 + f_2(4 - 2x_1)\}\):</p>
<table class="mtx">
  <tr><th>\(d\)</th><th>\(x_1\)</th><th>\(2x_1\)</th><th>\(f_2(4 - 2x_1)\)</th><th>Toplam</th><th>\(f_1(4),\ x_1^*(4)\)</th></tr>
  <tr><td>4</td><td>0</td><td>0</td><td>\(f_2(4)=6\)</td><td class="hl">6 *</td><td rowspan="3">\(f_1(4)=6,\ x_1=0\)</td></tr>
  <tr><td>4</td><td>1</td><td>2</td><td>\(f_2(2)=3\)</td><td>5</td></tr>
  <tr><td>4</td><td>2</td><td>4</td><td>\(f_2(0)=0\)</td><td>4</td></tr>
</table>

<h4>5. İleriye Doğru İzleme (Optimal Solution)</h4>
<div class="box">
  <ul>
    <li>Aşama 1: \(d = 4 \implies x_1^* = x_1^*(4) = 0\). Kalan kapasite: \(4 - 2(0) = 4\).</li>
    <li>Aşama 2: \(d = 4 \implies x_2^* = x_2^*(4) = 2\). Kalan kapasite: \(4 - 2(2) = 0\).</li>
    <li>Aşama 3: \(d = 0 \implies x_3^* = x_3^*(0) = 0\).</li>
  </ul>
  <strong>Optimal çözüm:</strong> \(x_1^* = 0,\ x_2^* = 2,\ x_3^* = 0\), maksimum amaç değeri \(z^* = 6\).
</div>`,
  },
  {
    n: 36,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Pension Investment Allocation – DP Formulation',
    q: String.raw`<p>Dr. Caligari has just retired and wants to invest his pension in one or more investment alternatives. Suppose that there are \(N\) alternative means of investment and he will earn $\(G_i(s)\) net present value if he invests $\(s\) in alternative \(i\) (\(i = 1, 2, \dots, N\)). Develop a dynamic programming recursion that can be used to maximize Dr. Cagligari's total net present value of all investments (suppose that Dr. Cagliaris has $\(D\) to invest and he may prefer not to invest some of his money).</p>`,
    ans: String.raw`\(f_{N+1}(d)=0;\quad f_t(d)=\max_{0 \le x_t \le d}\{G_t(x_t)+f_{t+1}(d-x_t)\}\quad (t=1,\dots,N),\ \text{cevap: } f_1(D)\)`,
    sol: String.raw`<h4>1. Problem Tanımı ve DP Bileşenleri</h4>
<p>Bu problem \(N\) yatırım alternatifine toplam \(D\) dolarlık bütçenin dağıtıldığı bir <em>resource allocation</em> DP modelidir. Paranın bir kısmını yatırmama seçeneği olduğu için son aşamada kalan paranın tamamını yatırmak zorunlu değildir.</p>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> \(t = 1, 2, \dots, N\) — yatırım alternatifi \(t\)'ye ne kadar para yatırılacağına karar verilen aşama (kalan alternatifler \(t, t+1, \dots, N\)).</li>
  <li><strong>State (Durum) \(d\):</strong> Aşama \(t\) başında alternatifler \(t, t+1, \dots, N\) için elde bulunan yatırım yapılabilir para miktarı (\(0 \le d \le D\)).</li>
  <li><strong>Decision (Karar) \(x_t\):</strong> Alternatif \(t\)'ye yatırılan para miktarı (dolar). Fizibilite koşulu: \(0 \le x_t \le d\) (yatırımlar yalnızca tam sayı birimlerde yapılıyorsa \(x_t \in \{0, 1, \dots, d\}\), sürekli ise \(x_t \in [0, d]\)).</li>
  <li><strong>Değer fonksiyonu \(f_t(d)\):</strong> Aşama \(t\) başında elde \(d\) dolar varken \(t, t+1, \dots, N\) alternatiflerinden elde edilebilecek maksimum toplam NPV (Net Present Value).</li>
</ul>

<h4>2. Özyineleme (Recursion) ve Sınır Koşulu</h4>
<p>Yatırılmayan paranın NPV katkısı \(0\) olduğundan (ayrıca \(G_i(0)=0\) kabul edilir), \(N\). aşamadan sonra kalan paranın ek bir getirisi yoktur:</p>
<ul>
  <li><strong>Sınır koşulu (Boundary condition):</strong>
  \[f_{N+1}(d) = 0 \qquad \forall\, 0 \le d \le D\]
  (Alternatif olarak, doğrudan \(N\). aşama için \(f_N(d) = \max_{0 \le x_N \le d} G_N(x_N)\) yazılabilir; böylece \(G_N\) azalan veya negatif olabiliyorsa bile artan parayı yatırmamak mümkündür.)</li>
  <li><strong>Özyineleme denklemi (\(t = 1, 2, \dots, N\)):</strong>
  \[f_t(d) = \max_{0 \le x_t \le d} \big\{ G_t(x_t) + f_{t+1}(d - x_t) \big\}\]</li>
  <li><strong>Durum geçişi (State transition):</strong> Aşama \(t\)'de \(x_t\) dolar yatırılınca aşama \(t+1\) durumu \(d - x_t\) olur.</li>
</ul>
<div class="box">
  <strong>Aranan yanıt:</strong> Başlangıçta elde \(D\) dolar bulunduğundan, Dr. Caligari'nin maksimum toplam net bugünkü değeri \(f_1(D)\)'dir. Geriye doğru \(f_N(\cdot), \dots, f_2(\cdot), f_1(D)\) hesaplandıktan sonra \(x_1^*(D), x_2^*(D - x_1^*), \dots\) ileriye doğru okunur.
</div>
<div class="warnbox"><strong>Sınav tuzağı:</strong> Klasik Finco örneğinde (Bölüm 6.5) \(G_N\) artan olduğu için \(f_N(d) = G_N(d)\) yazılıp tüm para yatırılır. Ancak burada <em>"may prefer not to invest some of his money"</em> denildiği için \(x_N \le d\) serbest bırakılmalıdır; \(f_{N+1}(d)=0\) sınır koşulu bunu otomatik sağlar.</div>`,
  },
  {
    n: 37,
    topic: 'dp',
    ref: ['6.8'],
    title: 'Shipyard Production – Wagner-Whitin Algorithm',
    q: String.raw`<p>The owner of a shipyard has to satisfy the demand of his customers for the following 4 years (\(d_1 = 3,\ d_2 = 4,\ d_3 = 5,\ d_4 = 2\)). The fixed cost of producing one or more ship on a shipyard is 30 million dollars per year. The variable cost of producing a ship can be considered to be 10 million dollars. If the holding cost of a ship is equal to 20% of its total cost (fixed + variable cost) per year, find production strategy (how much to produce each year) to meet the demands with minimum cost by using Wagner-Whitin Algorithm.</p>`,
    ans: String.raw`\(x_1^* = 3,\ x_2^* = 4,\ x_3^* = 7,\ x_4^* = 0;\quad \text{Toplam maliyet } f_1 = 246 \text{ milyon \$}\)`,
    sol: String.raw`<h4>1. Parametreler ve Tutma Maliyeti (Holding Cost) Yorumu</h4>
<p>Tüm maliyetler <strong>milyon dolar</strong> cinsindendir: kurulum maliyeti \(K = 30\), değişken birim maliyet \(c = 10\), talepler \(d_1 = 3,\ d_2 = 4,\ d_3 = 5,\ d_4 = 2\) ve başlangıç stoğu \(i_0 = 0\).</p>
<div class="box">
  <strong>Holding cost yorumu:</strong> Standart Wagner-Whitin algoritmasında (Bölüm 6.8) birim başına yıllık tutma maliyeti \(h\) sabittir. Bir geminin sabit + değişken maliyeti \(K + c = 30 + 10 = 40\) milyon $ alındığında:
  \[h = 0.20 \times (30 + 10) = 8 \text{ milyon \$ / (gemi-yıl)}\]
  <em>(Not: Eğer parti büyüklüğü \(Q\) üzerinden ortalama birim maliyet \(30/Q + 10\)'un %20'si alınırsa çıkan alternatif sonuç da çözüm sonunda verilmiştir.)</em>
</div>

<h4>2. Wagner-Whitin Özyinelemesi</h4>
<p>\(f_t\): \(t\). yılın başında stok sıfır iken \(t, t+1, \dots, 4\) yıllarının taleplerini karşılamanın minimum maliyeti olsun. \(t\) yılında üretip \(t, \dots, j\) yıllarının talebini karşılamanın maliyeti \(c_{tj}\):</p>
\[c_{tj} = K + c\sum_{k=t}^{j} d_k + h \sum_{k=t}^{j} (k - t) d_k, \qquad f_t = \min_{j = t, \dots, 4} \big\{ c_{tj} + f_{j+1} \big\}, \qquad f_5 = 0\]

<h4>3. Geriye Doğru Hesaplamalar (\(t = 4 \to 1\))</h4>
<table class="mtx">
  <tr><th>\(t\)</th><th>Üretilen dönemler (\(t \dots j\))</th><th>\(Q = \sum d_k\)</th><th>Üretim: \(30 + 10Q\)</th><th>Stok: \(8\sum (k-t)d_k\)</th><th>\(c_{tj}\)</th><th>\(f_{j+1}\)</th><th>\(c_{tj}+f_{j+1}\)</th><th>\(f_t\)</th></tr>
  <tr><td>4</td><td>4 (\(j=4\))</td><td>2</td><td>50</td><td>0</td><td>50</td><td>0</td><td class="hl">50 *</td><td>\(f_4 = 50\)</td></tr>
  <tr><td>3</td><td>3 (\(j=3\))</td><td>5</td><td>80</td><td>0</td><td>80</td><td>50</td><td>130</td><td rowspan="2">\(f_3 = 116\)</td></tr>
  <tr><td>3</td><td>3–4 (\(j=4\))</td><td>7</td><td>100</td><td>\(8(1 \cdot 2)=16\)</td><td>116</td><td>0</td><td class="hl">116 *</td></tr>
  <tr><td>2</td><td>2 (\(j=2\))</td><td>4</td><td>70</td><td>0</td><td>70</td><td>116</td><td class="hl">186 *</td><td rowspan="3">\(f_2 = 186\)</td></tr>
  <tr><td>2</td><td>2–3 (\(j=3\))</td><td>9</td><td>120</td><td>\(8(1 \cdot 5)=40\)</td><td>160</td><td>50</td><td>210</td></tr>
  <tr><td>2</td><td>2–4 (\(j=4\))</td><td>11</td><td>140</td><td>\(8(5 + 2 \cdot 2)=72\)</td><td>212</td><td>0</td><td>212</td></tr>
  <tr><td>1</td><td>1 (\(j=1\))</td><td>3</td><td>60</td><td>0</td><td>60</td><td>186</td><td class="hl">246 *</td><td rowspan="4">\(f_1 = 246\)</td></tr>
  <tr><td>1</td><td>1–2 (\(j=2\))</td><td>7</td><td>100</td><td>\(8(1 \cdot 4)=32\)</td><td>132</td><td>116</td><td>248</td></tr>
  <tr><td>1</td><td>1–3 (\(j=3\))</td><td>12</td><td>150</td><td>\(8(4 + 2 \cdot 5)=112\)</td><td>262</td><td>50</td><td>312</td></tr>
  <tr><td>1</td><td>1–4 (\(j=4\))</td><td>14</td><td>170</td><td>\(8(4 + 2 \cdot 5 + 3 \cdot 2)=160\)</td><td>330</td><td>0</td><td>330</td></tr>
</table>

<h4>4. Optimal Üretim Stratejisi</h4>
<div class="box">
  <ul>
    <li>\(f_1 = 246\) için \(j=1\): <strong>1. yıl</strong> yalnızca 1. yıl talebi için \(x_1^* = 3\) gemi üretilir.</li>
    <li>2. yıla sıfır stokla girilir; \(f_2 = 186\) için \(j=2\): <strong>2. yıl</strong> yalnızca 2. yıl talebi için \(x_2^* = 4\) gemi üretilir.</li>
    <li>3. yıla sıfır stokla girilir; \(f_3 = 116\) için \(j=4\): <strong>3. yıl</strong> 3. ve 4. yıl talepleri için \(x_3^* = 5 + 2 = 7\) gemi üretilir.</li>
    <li><strong>4. yıl</strong> stoktan karşılanır: \(x_4^* = 0\).</li>
  </ul>
  <strong>Toplam minimum maliyet:</strong> \(f_1 = 246\) milyon $. (Not: Tüm talepler sabit birim maliyetle üretildiği için toplam değişken maliyet \(10 \times 14 = 140\) milyon $ her stratejide ortaktır.)
</div>
<div class="tip"><strong>Alternatif yorum (ortalama birim maliyet):</strong> Eğer bir partide \(Q\) gemi üretildiğinde gemi başına maliyet \(10 + 30/Q\) ve yıllık tutma maliyeti \(h(Q) = 0.20(10 + 30/Q) = 2 + 6/Q\) alınırsa: \(f_4 = 50\), \(f_3 = 105.71\) (\(j=4,\ Q=7,\ h=2.86\)), \(f_2 = 162.91\) (\(j=4,\ Q=11,\ h=2.55\)), \(f_1 = \min(222.91,\ 217.14^*,\ 235.00,\ 218.57) = 217.14\) olur; bu durumda optimal strateji \(x_1^* = 7,\ x_2^* = 0,\ x_3^* = 7,\ x_4^* = 0\) (toplam \(217.14\) milyon $) çıkar.</div>`,
  },
  {
    n: 58,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Workforce Planning – DP Formulation',
    q: String.raw`<p>An industrial engineer is planning the production over the next \(T\) months and the number of workers he/she needs on every month are \(d_t\) (\(t = 1, \dots, T\)). Monthly fee of a worker is \(C_1\) TL. An unwanted worker will not be fired, he/she will cost \(C_2\) TL, which is equivalent to a pay without a productive work. Hiring a new worker will incur an additional training cost of \(C_3\) TL. Identify and explain decision variables, stages, states and formulate a recursion to make a plan over the next \(T\) months with minimum cost.</p>`,
    ans: String.raw`\(f_{T+1}(w_{T+1})=0;\quad f_t(w_t)=\min_{x_t \ge \max(0,\, d_t - w_t)} \big\{ C_1 d_t + C_2(w_t + x_t - d_t) + C_3 x_t + f_{t+1}(w_t + x_t) \big\}\)`,
    sol: String.raw`<h4>1. Aşamalar, Durumlar ve Karar Değişkeni</h4>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> \(t = 1, 2, \dots, T\) — \(t\). ayın başındaki işgücü planlama dönemi.</li>
  <li><strong>State (Durum) \(w_t\):</strong> \(t\). ayın başında (yeni işe alım öncesi) mevcut işçi sayısı (\(w_t \in \mathbb{Z}_{\ge 0}\); başlangıçta elde \(w_1\) işçi vardır).</li>
  <li><strong>Decision variable (Karar değişkeni) \(x_t\):</strong> \(t\). ayın başında işe alınan yeni işçi sayısı (\(x_t \in \mathbb{Z}_{\ge 0}\)). İşçiler işten çıkarılamadığı ve \(t\). ayın talebi \(d_t\) karşılanmak zorunda olduğu için \(t\). aydaki toplam işçi sayısı \(w_t + x_t \ge d_t\) olmalıdır. Dolayısıyla fizibilite kümesi:
  \[x_t \ge \max(0,\, d_t - w_t), \qquad x_t \in \mathbb{Z}_{\ge 0}\]
  <em>(Alternatif eşdeğer gösterim: \(y_t = w_t + x_t\) toplam işçi sayısı seçilirse \(y_t \ge \max(w_t, d_t)\) ve işe alınan sayısı \(y_t - w_t\) olur.)</em></li>
  <li><strong>Değer fonksiyonu \(f_t(w_t)\):</strong> \(t\). ay başında \(w_t\) işçi varken \(t, t+1, \dots, T\) ayları boyunca oluşacak minimum toplam maliyet (TL).</li>
</ul>

<h4>2. Maliyet Fonksiyonu ve Durum Geçişi</h4>
<ol>
  <li><strong>\(t\). ay maliyeti:</strong> \(t\). ayda toplam \(w_t + x_t\) işçi bulunur. Bunların \(d_t\) tanesi üretken olarak çalışır (ücret \(C_1 d_t\)), fazla kalan \(w_t + x_t - d_t\) tanesi işten çıkarılmayıp atıl kalır (maliyet \(C_2(w_t + x_t - d_t)\)) ve yeni alınan \(x_t\) işçi için eğitim maliyeti \(C_3 x_t\) ödenir:
  \[c_t(w_t, x_t) = C_1 d_t + C_2(w_t + x_t - d_t) + C_3 x_t\]
  <em>(Not: Eğer tüm işçilere aylık ücret \(C_1\) ödenip fazla işçiler için ayrıca \(C_2\) atıllık maliyeti sayılırsa toplam dönem maliyeti \(C_1(w_t + x_t) + C_2(w_t + x_t - d_t) + C_3 x_t\) olur; bu da aynı yapıda \(C_2\) yerine \(C_1 + C_2\) yazılmasına denktir.)</em></li>
  <li><strong>Durum geçişi:</strong> İşten çıkarma olmadığından \(t+1\). ayın başında mevcut işçi sayısı:
  \[w_{t+1} = w_t + x_t\]</li>
</ol>

<h4>3. Özyineleme (Recursion) ve Sınır Koşulu</h4>
\[f_{T+1}(w_{T+1}) = 0 \qquad \forall\, w_{T+1} \ge 0\]
\[f_t(w_t) = \min_{\substack{x_t \ge \max(0,\, d_t - w_t) \\ x_t \in \mathbb{Z}_{\ge 0}}} \Big\{ C_1 d_t + C_2(w_t + x_t - d_t) + C_3 x_t + f_{t+1}(w_t + x_t) \Big\} \qquad (t = 1, \dots, T)\]
<div class="box">
  <strong>Sonuç:</strong> \(T\). ayda gelecek dönem olmadığı için \(x_T^* = \max(0, d_T - w_T)\) seçilir. Başlangıç işçi sayısı \(w_1\) iken \(T\) aylık planın minimum toplam maliyeti \(f_1(w_1)\)'dir.
</div>`,
  },
  {
    n: 67,
    topic: 'dp',
    ref: ['6.4'],
    title: '3-Month Inventory Planning – DP Backward Recursion',
    q: String.raw`<p>ABC Company knows that the demand for its product during each of the next three months will be as follows: month 1, 2 units; month 2, 3 units; month 3, 2 units. At the beginning of each month, the company must determine how many units should be produced during the current month. During a month in which any units are produced, a setup cost of $2.5 is incurred. In addition, there is variable costs of $1.5, $1 and $2 for the month 1, month 2 and month 3 respectively. The inventory cost is $1.5 for each product in stock at the end of a month. Products produced during a month may be used to meet demand for that month or any future month. Given that the initial inventory level is 1 unit. Use an appropriate dynamic programming method to determine a production schedule that will meet all demands on time and will minimize the sum of production and holding costs during the three months.</p>`,
    ans: String.raw`\(x_1^* = 1,\ x_2^* = 5,\ x_3^* = 0;\quad \text{Toplam minimum maliyet } f_1(1) = \$14.50\)`,
    sol: String.raw`<h4>1. Yöntem Seçimi ve DP Formülasyonu</h4>
<p>Birim değişken maliyetler aylara göre değiştiği (\(c_1=1.5,\ c_2=1.0,\ c_3=2.0\)) ve başlangıç stoğu sıfırdan farklı olduğu (\(i_1 = 1\)) için Bölüm 6.4'teki genel <strong>Inventory DP</strong> (backward recursion) kullanılır.</p>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> Ay \(t \in \{1, 2, 3\}\).</li>
  <li><strong>State (Durum) \(i\):</strong> \(t\). ayın başındaki stok miktarı. 3. ay sonunda stok bırakmak ek maliyet getireceğinden, dönem sonu stoğu en fazla kalan toplam talep kadar tutulur: \(i_1 = 1\), \(i_2 \in \{0, 1, 2, 3, 4, 5\}\), \(i_3 \in \{0, 1, 2\}\).</li>
  <li><strong>Decision (Karar) \(x_t\):</strong> \(t\). ayda üretilen miktar (\(x_t \in \mathbb{Z}_{\ge 0}\)). Tüm talepler zamanında karşılanacağından dönem sonu stoğu \(e_t = i + x_t - d_t \ge 0\) olmalıdır.</li>
  <li><strong>Üretim ve tutma maliyeti:</strong> Kurulum \(K = 2.50\), birim tutma \(h = 1.50\):
  \[c_t(x) = \begin{cases} 0 & x = 0 \\ 2.50 + c_t x & x > 0 \end{cases}, \qquad f_t(i) = \min_{x \ge \max(0,\, d_t - i)} \Big\{ c_t(x) + 1.50(i + x - d_t) + f_{t+1}(i + x - d_t) \Big\}\]
  Sınır koşulu: \(f_4(0) = 0\). Aranan değer: \(f_1(1)\).</li>
</ul>

<h4>2. Month 3 Hesaplamaları (\(d_3 = 2,\ c_3 = 2.0\))</h4>
<p>Son ayda tam talep karşılanacağından \(e_3 = 0 \implies x_3 = 2 - i\):</p>
<table class="mtx">
  <tr><th>\(i\)</th><th>\(x_3 = 2 - i\)</th><th>Üretim \(c_3(x_3)\)</th><th>Tutma</th><th>\(f_3(i)\)</th><th>\(x_3^*(i)\)</th></tr>
  <tr><td>0</td><td>2</td><td>\(2.5 + 2(2) = 6.50\)</td><td>0</td><td class="hl">6.50</td><td>2</td></tr>
  <tr><td>1</td><td>1</td><td>\(2.5 + 2(1) = 4.50\)</td><td>0</td><td class="hl">4.50</td><td>1</td></tr>
  <tr><td>2</td><td>0</td><td>0</td><td>0</td><td class="hl">0.00</td><td>0</td></tr>
</table>

<h4>3. Month 2 Hesaplamaları (\(d_2 = 3,\ c_2 = 1.0,\ 0 \le i + x_2 - 3 \le 2\))</h4>
<table class="mtx">
  <tr><th>\(i\)</th><th>\(x_2\)</th><th>\(e_2 = i+x_2-3\)</th><th>\(c_2(x_2) + 1.5e_2\)</th><th>\(f_3(e_2)\)</th><th>Toplam (2–3)</th><th>\(f_2(i),\ x_2^*(i)\)</th></tr>
  <tr><td>0</td><td>3</td><td>0</td><td>\(5.5 + 0 = 5.50\)</td><td>6.50</td><td>12.00</td><td rowspan="3">\(f_2(0)=10.50,\ x_2=5\)</td></tr>
  <tr><td>0</td><td>4</td><td>1</td><td>\(6.5 + 1.5 = 8.00\)</td><td>4.50</td><td>12.50</td></tr>
  <tr><td>0</td><td>5</td><td>2</td><td>\(7.5 + 3.0 = 10.50\)</td><td>0.00</td><td class="hl">10.50 *</td></tr>
  <tr><td>1</td><td>2</td><td>0</td><td>\(4.5 + 0 = 4.50\)</td><td>6.50</td><td>11.00</td><td rowspan="3">\(f_2(1)=9.50,\ x_2=4\)</td></tr>
  <tr><td>1</td><td>3</td><td>1</td><td>\(5.5 + 1.5 = 7.00\)</td><td>4.50</td><td>11.50</td></tr>
  <tr><td>1</td><td>4</td><td>2</td><td>\(6.5 + 3.0 = 9.50\)</td><td>0.00</td><td class="hl">9.50 *</td></tr>
  <tr><td>2</td><td>1</td><td>0</td><td>\(3.5 + 0 = 3.50\)</td><td>6.50</td><td>10.00</td><td rowspan="3">\(f_2(2)=8.50,\ x_2=3\)</td></tr>
  <tr><td>2</td><td>2</td><td>1</td><td>\(4.5 + 1.5 = 6.00\)</td><td>4.50</td><td>10.50</td></tr>
  <tr><td>2</td><td>3</td><td>2</td><td>\(5.5 + 3.0 = 8.50\)</td><td>0.00</td><td class="hl">8.50 *</td></tr>
  <tr><td>3</td><td>0</td><td>0</td><td>\(0 + 0 = 0.00\)</td><td>6.50</td><td class="hl">6.50 *</td><td rowspan="3">\(f_2(3)=6.50,\ x_2=0\)</td></tr>
  <tr><td>3</td><td>1</td><td>1</td><td>\(3.5 + 1.5 = 5.00\)</td><td>4.50</td><td>9.50</td></tr>
  <tr><td>3</td><td>2</td><td>2</td><td>\(4.5 + 3.0 = 7.50\)</td><td>0.00</td><td>7.50</td></tr>
  <tr><td>4</td><td>0</td><td>1</td><td>\(0 + 1.5 = 1.50\)</td><td>4.50</td><td class="hl">6.00 *</td><td rowspan="2">\(f_2(4)=6.00,\ x_2=0\)</td></tr>
  <tr><td>4</td><td>1</td><td>2</td><td>\(3.5 + 3.0 = 6.50\)</td><td>0.00</td><td>6.50</td></tr>
  <tr><td>5</td><td>0</td><td>2</td><td>\(0 + 3.0 = 3.00\)</td><td>0.00</td><td class="hl">3.00 *</td><td>\(f_2(5)=3.00,\ x_2=0\)</td></tr>
</table>

<h4>4. Month 1 Hesaplamaları (\(i_1 = 1,\ d_1 = 2,\ c_1 = 1.5\))</h4>
<table class="mtx">
  <tr><th>\(i\)</th><th>\(x_1\)</th><th>\(e_1 = 1+x_1-2\)</th><th>\(c_1(x_1) + 1.5e_1\)</th><th>\(f_2(e_1)\)</th><th>Toplam (1–3)</th><th>\(f_1(1),\ x_1^*(1)\)</th></tr>
  <tr><td>1</td><td>1</td><td>0</td><td>\(4.0 + 0 = 4.00\)</td><td>10.50</td><td class="hl">14.50 *</td><td rowspan="6">\(f_1(1)=14.50,\ x_1=1\)</td></tr>
  <tr><td>1</td><td>2</td><td>1</td><td>\(5.5 + 1.5 = 7.00\)</td><td>9.50</td><td>16.50</td></tr>
  <tr><td>1</td><td>3</td><td>2</td><td>\(7.0 + 3.0 = 10.00\)</td><td>8.50</td><td>18.50</td></tr>
  <tr><td>1</td><td>4</td><td>3</td><td>\(8.5 + 4.5 = 13.00\)</td><td>6.50</td><td>19.50</td></tr>
  <tr><td>1</td><td>5</td><td>4</td><td>\(10.0 + 6.0 = 16.00\)</td><td>6.00</td><td>22.00</td></tr>
  <tr><td>1</td><td>6</td><td>5</td><td>\(11.5 + 7.5 = 19.00\)</td><td>3.00</td><td>22.00</td></tr>
</table>

<h4>5. Optimal Üretim Planı</h4>
<div class="box">
  <ul>
    <li><strong>1. ay (\(i_1 = 1\)):</strong> \(x_1^*(1) = 1\) birim üretilir (\(2.5 + 1.5(1) = \$4.00\)). Dönem sonu stok \(1 + 1 - 2 = 0\).</li>
    <li><strong>2. ay (\(i_2 = 0\)):</strong> \(x_2^*(0) = 5\) birim üretilir (\(2.5 + 1.0(5) = \$7.50\)). Dönem sonu stok \(0 + 5 - 3 = 2\); tutma maliyeti \(1.5(2) = \$3.00\).</li>
    <li><strong>3. ay (\(i_3 = 2\)):</strong> \(x_3^*(2) = 0\) birim üretilir; talep stoktan karşılanır.</li>
  </ul>
  <strong>Toplam minimum maliyet:</strong> \(4.00 + 7.50 + 3.00 + 0 = \$14.50\).
</div>`,
  },
  {
    n: 68,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Oil Pricing & Market Entry – Discounted DP',
    q: String.raw`<p>At the start of each year, Barnes Carr Oil chooses the world oil price \(p\), resulting in total world demand of \(D(p)\) barrels. Every active oil company sells an equal share of total demand during that year. Extracting and refining each barrel costs Barnes Carr Oil \(c\) dollars. If price \(p\) is chosen when there are \(N\) companies in the market, \(g(p, N)\) companies enter the industry (where \(g(p, N)\) may be negative), which affects future profits through competition. The firm seeks to maximize its total discounted profit over the next 20 years, starting with 10 oil companies. Formulate a DP recursion for this problem.</p>`,
    ans: String.raw`\(f_{21}(N)=0;\quad f_t(N)=\max_{p \ge 0}\left\{(p-c)\frac{D(p)}{N}+\beta f_{t+1}\big(N+g(p,N)\big)\right\}\ (t=1,\dots,20),\ \text{cevap: } f_1(10)\)`,
    sol: String.raw`<h4>1. Aşamalar, Durumlar ve Karar Değişkeni</h4>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> Yıl \(t = 1, 2, \dots, 20\).</li>
  <li><strong>State (Durum) \(N\):</strong> \(t\). yılın başında piyasadaki petrol şirketi sayısı (\(N \ge 1\); başlangıç durumu \(N_1 = 10\)).</li>
  <li><strong>Decision (Karar) \(p\):</strong> \(t\). yılın başında belirlenen dünya petrol fiyatı (\(p \ge 0\); \(N + g(p, N) \ge 1\) olacak şekilde uygun fiyatlar).</li>
  <li><strong>İndirgeme faktörü (Discount factor) \(\beta\):</strong> Bölüm 6.7.1'deki gibi \(0 < \beta < 1\), \((t+1)\). yıl başındaki 1 doların \(t\). yıl başındaki bugünkü değeri (\(\beta = 1/(1+r)\)).</li>
  <li><strong>Değer fonksiyonu \(f_t(N)\):</strong> \(t\). yıl başında \(N\) şirket varken \(t, t+1, \dots, 20\) yılları boyunca elde edilebilecek maksimum indirgenmiş toplam kâr (\(t\). yıl başı dolarıyla).</li>
</ul>

<h4>2. Özyinelemenin 3 Bileşeni</h4>
<ol>
  <li><strong>Dönem kârı:</strong> \(t\). yılda toplam talep \(D(p)\) varildir ve \(N\) şirket talebi eşit paylaştığı için Barnes Carr Oil'in satış miktarı \(\frac{D(p)}{N}\) varil olur. Birim kâr \((p - c)\) olduğundan \(t\). yıl kârı:
  \[\pi_t(N, p) = (p - c)\frac{D(p)}{N}\]</li>
  <li><strong>Durum geçişi:</strong> Fiyat \(p\) seçilince gelecek yıl için piyasaya \(g(p, N)\) şirket girer (veya negatifse çıkar). Dolayısıyla \((t+1)\). yılın başındaki şirket sayısı:
  \[N_{t+1} = N + g(p, N)\]</li>
  <li><strong>Gelecek katkısı:</strong> İndirgenmiş gelecek kâr \(\beta f_{t+1}(N + g(p, N))\)'dir.</li>
</ol>

<h4>3. Özyineleme (Recursion) ve Sınır Koşulu</h4>
\[f_{21}(N) = 0 \quad \forall N \qquad \text{(veya son yıl için: } f_{20}(N) = \max_{p \ge 0} \left\{ (p - c)\frac{D(p)}{N} \right\}\text{)}\]
\[f_t(N) = \max_{p \ge 0} \left\{ (p - c)\frac{D(p)}{N} + \beta f_{t+1}\big(N + g(p, N)\big) \right\} \qquad (t = 1, 2, \dots, 20)\]
<div class="box">
  <strong>Amaç:</strong> Başlangıçta \(10\) şirket bulunduğundan, 20 yıllık maksimum indirgenmiş toplam kâr \(f_1(10)\) ile bulunur.
</div>`,
  },
  {
    n: 81,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Maçka Spor Championship – Probabilistic DP',
    q: String.raw`<p>Maçka Spor is leading the 5th Amateur Football League by one point difference over its successor, Maslak Spor. Both teams will play two more matches until the end of the season. The two teams will play against each other at the last match.</p>
<p>For the next two matches Maçka Spor can play in offensive or defensive formations. If they play offensive, they have 70% chance of winning and 30% chance of losing. If they play defensive, they have 30% chance of winning, 60% chances of drawing and 10% chance of losing. Maslak Spor is assumed to win its next match with 80% percent, and draw with 20% percent (notice that the result of the match against each other solely depends on the strategy of Maçka Spor).</p>
<p>Winning a game scores 3 points and drawing scores 1 point. If the teams tie the league (i.e. end the league with the same point), the team that wins in the last match will win the title. If the teams tie the league and they draw on the last match, Maslak Spor will win the title. Assume other teams do not have any chance of winning the title.</p>
<p>Use Dynamic programming to find a strategy for Maçka Spor for the next two matches to win the league title. What is probability of winning the title for Maçka Spor under that strategy? <em>(Hint: determine the point difference as the state)</em></p>`,
    ans: String.raw`1. maç: <strong>Offensive</strong>; 2. maç: \(d_2 \ge 1\) ise <strong>Defensive</strong>, \(d_2 \le 0\) ise <strong>Offensive</strong>. Şampiyonluk olasılığı: \(f_1(1) = 0.84\) (%84).`,
    sol: String.raw`<h4>1. DP Formülasyonu (Olasılıksal Geriye Özyineleme)</h4>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> \(t = 1\) (sondan önceki maçlar — iki takım farklı rakiplerle oynar), \(t = 2\) (son maç — Maçka Spor ile Maslak Spor karşı karşıya oynar).</li>
  <li><strong>State (Durum) \(d_t\):</strong> Aşama \(t\) başında puan farkı, \(d_t = (\text{Maçka puanı}) - (\text{Maslak puanı})\). Başlangıçta Maçka 1 puan öndedir: \(d_1 = 1\).</li>
  <li><strong>Decision (Karar):</strong> Maçka Spor'un taktik seçimi \(\in \{\text{Offensive (O)},\ \text{Defensive (D)}\}\).</li>
  <li><strong>Değer fonksiyonu \(f_t(d_t)\):</strong> Aşama \(t\) başında puan farkı \(d_t\) iken optimal stratejiyle Maçka Spor'un şampiyon olma olasılığı. Amaç \(f_1(1)\)'i maksimize etmektir.</li>
</ul>

<h4>2. Stage 2 (Son Maç: Maçka vs. Maslak)</h4>
<p>Son maçta iki takım birbirine karşı oynadığı için puan farkı değişimi \(\Delta d\) yalnız Maçka'nın sonucuna bağlıdır:</p>
<ul>
  <li>Maçka kazanırsa (+3, rakip 0): \(\Delta d = +3\)</li>
  <li>Berabere (+1, rakip +1): \(\Delta d = 0\)</li>
  <li>Maçka kaybederse (0, rakip +3): \(\Delta d = -3\)</li>
</ul>
<p>Maç sonu farkı \(d_3 = d_2 + \Delta d\) olur. Kural gereği \(d_3 > 0\) ise Maçka şampiyon olur; \(d_3 = 0\) (puan eşitliği) durumunda ise son maçı kazanan (\(\Delta d = +3\)) şampiyon olur, beraberlikte (\(\Delta d = 0\)) Maslak kazanır.</p>
<p>Taktik olasılıkları: <strong>O:</strong> \(P(\text{W})=0.70,\ P(\text{L})=0.30\); <strong>D:</strong> \(P(\text{W})=0.30,\ P(\text{D})=0.60,\ P(\text{L})=0.10\).</p>
<table class="mtx">
  <tr><th>\(d_2\)</th><th>Durum (son maç)</th><th>Offensive (O)</th><th>Defensive (D)</th><th>\(f_2(d_2)\)</th><th>Optimal karar</th></tr>
  <tr><td>\(-2\)</td><td>Yalnız W kazandırır (\(d_3=1\))</td><td class="hl">0.70 *</td><td>0.30</td><td>0.70</td><td>O</td></tr>
  <tr><td>\(-1\)</td><td>Yalnız W kazandırır (\(d_3=2\))</td><td class="hl">0.70 *</td><td>0.30</td><td>0.70</td><td>O</td></tr>
  <tr><td>\(0\)</td><td>W kazandırır (\(d_3=3\)); D'de eşitlik kuralıyla Maslak alır</td><td class="hl">0.70 *</td><td>0.30</td><td>0.70</td><td>O</td></tr>
  <tr><td>\(1\)</td><td>W (\(d_3=4\)) ve D (\(d_3=1\)) kazandırır</td><td>0.70</td><td class="hl">\(0.30+0.60=0.90\) *</td><td>0.90</td><td>D</td></tr>
  <tr><td>\(2\)</td><td>W (\(d_3=5\)) ve D (\(d_3=2\)) kazandırır</td><td>0.70</td><td class="hl">\(0.30+0.60=0.90\) *</td><td>0.90</td><td>D</td></tr>
  <tr><td>\(3\)</td><td>W/D kazandırır; L'de \(d_3=0\) olur ama son maçı Maslak aldığı için Maslak şampiyon</td><td>0.70</td><td class="hl">\(0.30+0.60=0.90\) *</td><td>0.90</td><td>D</td></tr>
</table>

<h4>3. Stage 1 (İlk Maç, \(d_1 = 1\))</h4>
<p>İlk maçta Maslak Spor kendi maçını 0.80 olasılıkla kazanır (+3 puan) ve 0.20 olasılıkla berabere kalır (+1 puan). İki maç bağımsız olduğundan geçiş olasılıkları çarpılarak bulunur:</p>
<p><strong>Seçenek 1: Offensive (O) oynanırsa</strong> (Maçka: W 0.70, L 0.30):</p>
<table class="mtx">
  <tr><th>Maçka</th><th>Maslak</th><th>Yeni durum \(d_2 = 1 + p_{\text{Maçka}} - p_{\text{Maslak}}\)</th><th>Olasılık</th><th>\(f_2(d_2)\)</th><th>Katkı</th></tr>
  <tr><td>W (+3)</td><td>W (+3)</td><td>\(1 + 3 - 3 = 1\)</td><td>\(0.70 \times 0.80 = 0.56\)</td><td>0.90</td><td>0.504</td></tr>
  <tr><td>W (+3)</td><td>D (+1)</td><td>\(1 + 3 - 1 = 3\)</td><td>\(0.70 \times 0.20 = 0.14\)</td><td>0.90</td><td>0.126</td></tr>
  <tr><td>L (0)</td><td>W (+3)</td><td>\(1 + 0 - 3 = -2\)</td><td>\(0.30 \times 0.80 = 0.24\)</td><td>0.70</td><td>0.168</td></tr>
  <tr><td>L (0)</td><td>D (+1)</td><td>\(1 + 0 - 1 = 0\)</td><td>\(0.30 \times 0.20 = 0.06\)</td><td>0.70</td><td>0.042</td></tr>
  <tr><th colspan="3">Toplam beklenen şampiyonluk olasılığı (O)</th><th>1.00</th><th>—</th><th class="hl">0.840</th></tr>
</table>

<p><strong>Seçenek 2: Defensive (D) oynanırsa</strong> (Maçka: W 0.30, D 0.60, L 0.10):</p>
<table class="mtx">
  <tr><th>Maçka</th><th>Maslak</th><th>Yeni durum \(d_2 = 1 + p_{\text{Maçka}} - p_{\text{Maslak}}\)</th><th>Olasılık</th><th>\(f_2(d_2)\)</th><th>Katkı</th></tr>
  <tr><td>W (+3)</td><td>W (+3)</td><td>\(1 + 3 - 3 = 1\)</td><td>\(0.30 \times 0.80 = 0.24\)</td><td>0.90</td><td>0.216</td></tr>
  <tr><td>W (+3)</td><td>D (+1)</td><td>\(1 + 3 - 1 = 3\)</td><td>\(0.30 \times 0.20 = 0.06\)</td><td>0.90</td><td>0.054</td></tr>
  <tr><td>D (+1)</td><td>W (+3)</td><td>\(1 + 1 - 3 = -1\)</td><td>\(0.60 \times 0.80 = 0.48\)</td><td>0.70</td><td>0.336</td></tr>
  <tr><td>D (+1)</td><td>D (+1)</td><td>\(1 + 1 - 1 = 1\)</td><td>\(0.60 \times 0.20 = 0.12\)</td><td>0.90</td><td>0.108</td></tr>
  <tr><td>L (0)</td><td>W (+3)</td><td>\(1 + 0 - 3 = -2\)</td><td>\(0.10 \times 0.80 = 0.08\)</td><td>0.70</td><td>0.056</td></tr>
  <tr><td>L (0)</td><td>D (+1)</td><td>\(1 + 0 - 1 = 0\)</td><td>\(0.10 \times 0.20 = 0.02\)</td><td>0.70</td><td>0.014</td></tr>
  <tr><th colspan="3">Toplam beklenen şampiyonluk olasılığı (D)</th><th>1.00</th><th>—</th><th>0.784</th></tr>
</table>

<h4>4. Optimal Strateji ve Sonuç</h4>
<div class="box">
  \[f_1(1) = \max\{0.840\ (\text{O}),\ 0.784\ (\text{D})\} = 0.840\]
  <ul>
    <li><strong>1. maç:</strong> Maçka Spor <strong>Offensive</strong> oynamalıdır.</li>
    <li><strong>2. maç (Maslak Spor'a karşı):</strong> İlk maç sonunda puan farkı \(d_2 \ge 1\) ise (Maçka öndeyse) <strong>Defensive</strong>, \(d_2 \le 0\) ise (puanlar eşit veya Maçka gerideyse) <strong>Offensive</strong> oynamalıdır.</li>
    <li>Bu optimal politika altında şampiyonluk olasılığı <strong>0.84 (%84)</strong>'tür.</li>
  </ul>
</div>`,
  },
  {
    n: 82,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Bakery Workforce & Training – DP Formulation',
    q: String.raw`<p>A bakery has 120 trained bakers. Each month new bakers are hired but none are fired. Training of a new baker takes 1 month and each trainee needs 1 trained baker to spend 1 month acting as a supervisor rather than making bread.</p>
<p>A trainee made bread cannot be sold. Each month some \(d_i\) number of trained bakers are needed (\(i = 1, 2, \dots, T\)). 8% of trained bakers leave the job every month but none of the trainees leave. Set up a dynamic programming formulation to minimize payroll cost in months \(1, 2, \dots, T\) (Assume trainees are paid the same as trained bakers). Identify the states/stages and define your variables.</p>`,
    ans: String.raw`\(f_{T+1}(b_{T+1})=0;\quad f_t(b_t)=\min_{0 \le x_t \le b_t - d_t} \big\{ c(b_t + x_t) + f_{t+1}(0.92b_t + x_t) \big\},\ \text{cevap: } f_1(120)\)`,
    sol: String.raw`<h4>1. Aşamalar, Durumlar ve Karar Değişkeni</h4>
<ul>
  <li><strong>Stage (Aşama) \(t\):</strong> \(t = 1, 2, \dots, T\) — \(t\). ayın başındaki personel planlama dönemi (sorudaki ay indisi \(i = t\)).</li>
  <li><strong>State (Durum) \(b_t\):</strong> \(t\). ayın başında mevcut yetişmiş fırıncı (<em>trained baker</em>) sayısı. Başlangıç durumu: \(b_1 = 120\).</li>
  <li><strong>Decision variable (Karar değişkeni) \(x_t\):</strong> \(t\). ayın başında işe alınan yeni çırak (<em>trainee</em>) sayısı (\(x_t \in \mathbb{Z}_{\ge 0}\)).</li>
  <li><strong>Parametre \(c\):</strong> Bir çalışanın (yetişmiş fırıncı veya çırak — ücretleri eşit) aylık ücreti (\(c > 0\)).</li>
  <li><strong>Değer fonksiyonu \(f_t(b_t)\):</strong> \(t\). ay başında \(b_t\) yetişmiş fırıncı varken \(t, t+1, \dots, T\) aylarındaki minimum toplam maaş gideri (payroll cost).</li>
</ul>

<h4>2. Fizibilite, Dönem Maliyeti ve Durum Geçişi</h4>
<ol>
  <li><strong>Fizibilite (Allowable decisions):</strong> \(x_t\) çırağın her biri 1 yetişmiş fırıncıyı gözetmen olarak meşgul ettiğinden, \(t\). ayda ekmek üretebilen yetişmiş fırıncı sayısı \(b_t - x_t\) olur. Çırakların yaptığı ekmek satılamadığı ve en az \(d_t\) yetişmiş fırıncının ekmek üretmesi gerektiği için:
  \[b_t - x_t \ge d_t \quad \text{ve} \quad x_t \ge 0 \implies 0 \le x_t \le b_t - d_t \quad (x_t \in \mathbb{Z}_{\ge 0})\]</li>
  <li><strong>\(t\). ay maaş gideri:</strong> Çıraklar ile yetişmiş fırıncılar aynı aylık ücreti (\(c\)) aldığından, toplam \(b_t + x_t\) çalışan için dönem maliyeti:
  \[\text{maliyet}_t = c(b_t + x_t)\]</li>
  <li><strong>Durum geçişi:</strong> Ay sonunda yetişmiş \(b_t\) fırıncının %8'i işten ayrılır (geriye \(0.92b_t\) yetişmiş fırıncı kalır), buna karşılık hiç çırak ayrılmaz ve \(x_t\) çırağın 1 aylık eğitimi tamamlanır. Böylece \((t+1)\). ayın başındaki yetişmiş fırıncı sayısı:
  \[b_{t+1} = 0.92b_t + x_t\]
  <em>(Sayısal tam sayı uygulamasında \(0.92b_t\) yuvarlanabilir; standart DP formülasyonunda Bölüm 6.7 Örnek 6.8'deki gibi \(0.92b_t + x_t\) olarak yazılır.)</em></li>
</ol>

<h4>3. Özyineleme (Recursion) ve Sınır Koşulu</h4>
\[f_{T+1}(b_{T+1}) = 0 \qquad \forall\, b_{T+1}\]
\[f_t(b_t) = \min_{\substack{0 \le x_t \le b_t - d_t \\ x_t \in \mathbb{Z}_{\ge 0}}} \Big\{ c(b_t + x_t) + f_{t+1}(0.92b_t + x_t) \Big\} \qquad (t = 1, 2, \dots, T)\]
<div class="box">
  <strong>Sonuç:</strong> Son ay \(T\)'de yeni çırak eğitmenin gelecek getirisi olmayıp yalnızca maaş maliyetini artıracağından \(x_T^* = 0\) ve \(f_T(b_T) = cb_T\) (\(b_T \ge d_T\)) olur. Başlangıçta \(120\) yetişmiş fırıncı bulunduğundan \(T\) aylık minimum toplam maaş gideri \(f_1(120)\) ile bulunur.
</div>`,
  },
  {
    n: 88,
    topic: 'dp',
    ref: ['6.2'],
    fig: 'assets/exams/q088.png',
    title: 'Shortest Path to Node 6 – Network DP',
    q: String.raw`<p>Find the shortest path from every node to node 6 in the following network using dynamic programming (distance between the nodes are shown on the arcs). Show your calculations in details.</p>`,
    ans: String.raw`\(f(6)=0,\ f(4)=9,\ f(5)=14,\ f(3)=11,\ f(2)=13,\ f(1)=17\) (1'den 6'ya en kısa yol: \(1 \to 3 \to 4 \to 6\))`,
    sol: String.raw`<h4>1. Yönlü Ağ Yapısı ve Özyineleme</h4>
<p>Şekildeki yönlü ağda yay uzunlukları: \(c_{12}=9,\ c_{13}=6,\ c_{23}=2,\ c_{24}=7,\ c_{25}=1,\ c_{34}=2,\ c_{35}=6,\ c_{54}=5,\ c_{46}=9,\ c_{56}=17\).</p>
<p>\(f(i)\): \(i\) düğümünden hedef düğüm \(6\)'ya olan en kısa yol uzunluğu olsun. Bu ağda yönlü çevrim yoktur (DAG) ve düğümler arasındaki \(2 \to 3\) ile \(5 \to 4\) dikey yayları nedeniyle geriye doğru hesaplama sırası ters topolojik sıra olan \(6 \to 4 \to 5 \to 3 \to 2 \to 1\) şeklindedir:</p>
\[f(6) = 0, \qquad f(i) = \min_{j : (i,j) \in A} \big\{ c_{ij} + f(j) \big\}\]

<h4>2. Geriye Doğru DP Hesaplamaları</h4>
<ul>
  <li><strong>Düğüm 6 (Hedef):</strong> \(f(6) = 0\).</li>
  <li><strong>Düğüm 4:</strong> Yalnızca \(4 \to 6\) yayı vardır:
  \[f(4) = c_{46} + f(6) = 9 + 0 = 9^* \qquad (\text{sonraki düğüm: } 6)\]</li>
  <li><strong>Düğüm 5:</strong> Çıkan yaylar \(5 \to 4\) ve \(5 \to 6\):
  \[f(5) = \min \begin{cases} c_{54} + f(4) = 5 + 9 = 14^* \\ c_{56} + f(6) = 17 + 0 = 17 \end{cases} \implies f(5) = 14 \quad (\text{sonraki düğüm: } 4)\]</li>
  <li><strong>Düğüm 3:</strong> Çıkan yaylar \(3 \to 4\) ve \(3 \to 5\):
  \[f(3) = \min \begin{cases} c_{34} + f(4) = 2 + 9 = 11^* \\ c_{35} + f(5) = 6 + 14 = 20 \end{cases} \implies f(3) = 11 \quad (\text{sonraki düğüm: } 4)\]</li>
  <li><strong>Düğüm 2:</strong> Çıkan yaylar \(2 \to 3,\ 2 \to 4,\ 2 \to 5\):
  \[f(2) = \min \begin{cases} c_{23} + f(3) = 2 + 11 = 13^* \\ c_{24} + f(4) = 7 + 9 = 16 \\ c_{25} + f(5) = 1 + 14 = 15 \end{cases} \implies f(2) = 13 \quad (\text{sonraki düğüm: } 3)\]</li>
  <li><strong>Düğüm 1:</strong> Çıkan yaylar \(1 \to 2\) ve \(1 \to 3\):
  \[f(1) = \min \begin{cases} c_{12} + f(2) = 9 + 13 = 22 \\ c_{13} + f(3) = 6 + 11 = 17^* \end{cases} \implies f(1) = 17 \quad (\text{sonraki düğüm: } 3)\]</li>
</ul>

<h4>3. Her Düğümden 6'ya En Kısa Yollar Özeti</h4>
<table class="mtx">
  <tr><th>Başlangıç Düğümü</th><th>En Kısa Mesafe \(f(i)\)</th><th>Sonraki Düğüm</th><th>En Kısa Yol</th></tr>
  <tr><td>1</td><td class="hl">17</td><td>3</td><td>\(1 \to 3 \to 4 \to 6\)</td></tr>
  <tr><td>2</td><td class="hl">13</td><td>3</td><td>\(2 \to 3 \to 4 \to 6\)</td></tr>
  <tr><td>3</td><td class="hl">11</td><td>4</td><td>\(3 \to 4 \to 6\)</td></tr>
  <tr><td>4</td><td class="hl">9</td><td>6</td><td>\(4 \to 6\)</td></tr>
  <tr><td>5</td><td class="hl">14</td><td>4</td><td>\(5 \to 4 \to 6\)</td></tr>
  <tr><td>6</td><td class="hl">0</td><td>—</td><td>\(6\)</td></tr>
</table>`,
  },
  {
    n: 89,
    topic: 'dp',
    ref: ['6.7'],
    title: 'Gold Trading – DP Recursion Formulation',
    q: String.raw`<p>Arda has 10 grams of gold in his hand. At the beginning of day \(t\), he has the opportunity to sell gold at a price \(s_t\) TL per gram and can buy gold at \(p_t\) TL per gram (Assume \(p_t > s_t,\ t = 1, 2, \dots, T\)). Because of the security reasons, Arda restricts himself to hold at most 25 grams of gold at the end of each day. Formulate a recursion that can be used to maximize Arda's total profit earned during the next \(T\) days. Define stages, states, decisions, recursion formula, objective and formula for initializing the solution procedure.</p>`,
    ans: String.raw`\(f_T(g_T)=s_T g_T;\quad f_t(g_t)=\max_{-g_t \le x_t \le 25-g_t} \{ r_t(x_t) + f_{t+1}(g_t+x_t) \}\ (t < T),\ \text{amaç: } f_1(10)\)`,
    sol: String.raw`<h4>1. Aşamalar, Durumlar, Kararlar ve Amaç</h4>
<ul>
  <li><strong>Stages (Aşamalar):</strong> \(t = 1, 2, \dots, T\) — planlama ufkundaki günler.</li>
  <li><strong>States (Durumlar) \(g_t\):</strong> \(t\). günün başında Arda'nın elindeki altın miktarı (gram), \(0 \le g_t \le 25\). Başlangıç durumu: \(g_1 = 10\) gram.</li>
  <li><strong>Decisions (Kararlar) \(x_t\):</strong> \(t\). gün başında altın miktarındaki net değişim (gram). \(x_t > 0\) alım miktarını, \(x_t < 0\) satış miktarını (\(-x_t\) gram satış), \(x_t = 0\) işlem yapılmamasını gösterir. <em>(\(p_t > s_t\) olduğu için aynı gün hem alıp hem satmak zarar ettirir ve asla optimal değildir.)</em><br>
  Arda elinde olandan fazla satamaz (\(g_t + x_t \ge 0\)) ve gün sonunda güvenlik sınırı nedeniyle en fazla \(25\) gram tutabilir (\(g_t + x_t \le 25\)):
  \[-g_t \le x_t \le 25 - g_t\]</li>
  <li><strong>Objective (Amaç / Değer fonksiyonu) \(f_t(g_t)\):</strong> \(t\). gün başında elde \(g_t\) gram altın varken \(t, t+1, \dots, T\) günleri boyunca elde edilebilecek maksimum toplam net kâr (TL). Tüm problem için aranan amaç değeri \(f_1(10)\)'dur.</li>
</ul>

<h4>2. Günlük Kâr, Özyineleme ve Başlangıç (Sınır) Koşulu</h4>
<p>\(t\). günde yapılan işlemden elde edilen nakit kâr \(r_t(x_t)\):</p>
\[r_t(x_t) = \begin{cases} -p_t x_t & x_t \ge 0 \quad (\text{altın alışı}) \\ -s_t x_t & x_t < 0 \quad (\text{altın satışı; } |x_t| = -x_t \text{ gr}) \end{cases}\]
<p>Karar sonrası ertesi günün başındaki durum \(g_{t+1} = g_t + x_t\) olur.</p>
<ul>
  <li><strong>Sınır koşulu (Initializing the solution procedure):</strong> \(T\). gün sonunda gelecek gün kalmadığı için elde altın tutmanın getirisi yoktur; Arda elindeki tüm altını \(s_T\) fiyatından satmalıdır (\(x_T^* = -g_T\)):
  \[f_T(g_T) = s_T g_T \qquad \text{(eşdeğer olarak } f_{T+1}(g_{T+1}) = 0 \quad \forall\, g_{T+1} \in [0, 25]\text{)}\]</li>
  <li><strong>Özyineleme formülü (Recursion formula, \(t = 1, 2, \dots, T-1\)):</strong>
  \[f_t(g_t) = \max_{-g_t \le x_t \le 25 - g_t} \Big\{ r_t(x_t) + f_{t+1}(g_t + x_t) \Big\}\]</li>
</ul>
<div class="box">
  <strong>Çözüm prosedürü:</strong> \(f_T(g_T) = s_T g_T\) ile başlanır, geriye doğru \(t = T-1, \dots, 2\) için \(f_t(g_t)\) hesaplanır ve son adımda \(f_1(10)\) bulunarak başlangıçtaki \(10\) gram altın için maksimum kâr ve günlük alım-satım kararları \(x_1^*, \dots, x_T^*\) belirlenir.
</div>`,
  },
]);
