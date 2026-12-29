/* Çıkmış sorular – batch 02: IP Formülasyonu (13 soru) */
OR.addExam([
  {
    n: 57,
    topic: 'ip-form',
    ref: ['1.6'],
    title: 'Set Packing – Kendi Problemini Kurma (Model)',
    q: String.raw`<p>Ask yourself a Set Packing problem question (easy stories are welcome). Formulate an IP model for your problem.</p>`,
    sol: String.raw`<h4>1. Problem Senaryosu (Örnek Hikâye)</h4>
<p>Bir üniversite kulübü hafta sonu düzenleyeceği etkinlikte 5 farklı atölye paketinden (\(j = 1,\dots,5\)) en fazla sayıda atölye seçerek toplam katılımcı memnuniyetini (puanını) maksimize etmek istiyor. Kullanılabilecek 4 ortak kaynak/oda (\(A, B, C, D\)) vardır ve her kaynak aynı anda <b>en fazla bir</b> seçilen atölyeye tahsis edilebilir:</p>
<table>
  <tr><th>Atölye Paketi</th><th>Kullandığı Kaynaklar</th><th>Değer (Puan)</th></tr>
  <tr><td>Paket 1 (\(x_1\))</td><td>\(\{A, B\}\)</td><td>10</td></tr>
  <tr><td>Paket 2 (\(x_2\))</td><td>\(\{B, C\}\)</td><td>12</td></tr>
  <tr><td>Paket 3 (\(x_3\))</td><td>\(\{C, D\}\)</td><td>9</td></tr>
  <tr><td>Paket 4 (\(x_4\))</td><td>\(\{A, D\}\)</td><td>11</td></tr>
  <tr><td>Paket 5 (\(x_5\))</td><td>\(\{A, C\}\)</td><td>14</td></tr>
</table>

<h4>2. Karar Değişkenleri</h4>
<p>\(x_j = 1\) eğer Paket \(j\) seçilirse, \(0\) aksi halde (\(j = 1, 2, 3, 4, 5\)).</p>

<h4>3. IP Modeli</h4>
\[\begin{aligned}
\max\ z &= 10x_1 + 12x_2 + 9x_3 + 11x_4 + 14x_5 \\
\text{s.t.}\quad
x_1 + x_4 + x_5 &\le 1 && \text{(Kaynak A)} \\
x_1 + x_2 &\le 1 && \text{(Kaynak B)} \\
x_2 + x_3 + x_5 &\le 1 && \text{(Kaynak C)} \\
x_3 + x_4 &\le 1 && \text{(Kaynak D)} \\
x_j &\in \{0, 1\} && (j = 1, \dots, 5)
\end{aligned}\]
<p>(Bu örnekte en iyi seçim \(x_2 = x_4 = 1\) ile \(z = 23\)'tür: kaynaklar \(\{B,C\}\) ve \(\{A,D\}\) çakışmaz.)</p>

<div class="box"><b>Puanlama beklentisi (Sınavda hoca ne arar?):</b>
<ul>
  <li><b>Binary değişkenler:</b> Her aday alt küme/proje için \(x_j \in \{0,1\}\) tanımı.</li>
  <li><b>Set packing kısıtları:</b> Her eleman (kaynak/zaman dilimi/bölge) için <b>en fazla bir</b> alt kümede yer alma şartı: \(\sum_{j \in J_i} x_j \le 1\).</li>
  <li><b>Amaç fonksiyonu:</b> <b>Maksimizasyon</b> (ör. toplam değer veya seçilen alt küme sayısı \(\max \sum x_j\)). Set packing'de \(x = 0\) her zaman feasible olduğundan minimizasyon anlamsız (trivial \(0\)) sonuç verir.</li>
  <li><b>İşaret kısıtları:</b> \(x_j \in \{0,1\}\) açıkça yazılmalıdır.</li>
</ul></div>`,
  },

  {
    n: 62,
    topic: 'ip-form',
    ref: ['1.2'],
    title: 'Fenerbahçe Ülker – 0-1 Knapsack Formülasyonu',
    q: String.raw`<p>Fenerbahçe SK is trying to determine which of the following players of Fenerbahçe Ülker team roster should be signed for contract extension: Roko Leni Ukic, Tarence Anthony Kinsey, Mirsad Türkcan, Oğuz Savaş, and Ömer Onan. The cost of signing each player and the value each player will add to the team are shown in the table below. Fenerbahçe SK wants to sign the players who will add the most value to the team concerning the $ 8 million budget limit.</p>
<table>
  <tr><th>Player</th><th>Cost of signing player ($ millions)</th><th>Value added to the team</th></tr>
  <tr><td>Ukic</td><td>4</td><td>8</td></tr>
  <tr><td>Kinsey</td><td>3</td><td>7</td></tr>
  <tr><td>Mirsad</td><td>2</td><td>5</td></tr>
  <tr><td>Oğuz</td><td>1.5</td><td>4</td></tr>
  <tr><td>Ömer</td><td>1.5</td><td>3</td></tr>
</table>
<ol type="a">
  <li>Formulate an IP that could be used to determine which players should be signed (just formulate the problem, do not solve)</li>
  <li>Please determine the type of this IP problem.</li>
</ol>`,
    ans: String.raw`(a) \(\max z = 8x_1+7x_2+5x_3+4x_4+3x_5\), s.t. \(4x_1+3x_2+2x_3+1.5x_4+1.5x_5 \le 8\), \(x_i \in \{0,1\}\); (b) Pure Binary (0-1) IP / 0-1 Knapsack Problem.`,
    sol: String.raw`<h4>(a) IP Formülasyonu</h4>
<p>Her oyuncunun sözleşmesinin uzatılıp uzatılmayacağı bir "evet/hayır" kararı olduğundan binary karar değişkenleri tanımlanır:</p>
<ul>
  <li>\(x_1\): Ukic ile sözleşme uzatılırsa \(1\), aksi halde \(0\)</li>
  <li>\(x_2\): Kinsey ile sözleşme uzatılırsa \(1\), aksi halde \(0\)</li>
  <li>\(x_3\): Mirsad ile sözleşme uzatılırsa \(1\), aksi halde \(0\)</li>
  <li>\(x_4\): Oğuz ile sözleşme uzatılırsa \(1\), aksi halde \(0\)</li>
  <li>\(x_5\): Ömer ile sözleşme uzatılırsa \(1\), aksi halde \(0\)</li>
</ul>
<p>Amaç takıma katılan toplam değeri maksimize etmek, kısıt ise $8 milyonluk bütçe sınırını aşmamaktır:</p>
\[\begin{aligned}
\max\ z &= 8x_1 + 7x_2 + 5x_3 + 4x_4 + 3x_5 \\
\text{s.t.}\quad
4x_1 + 3x_2 + 2x_3 + 1.5x_4 + 1.5x_5 &\le 8 \\
x_i &\in \{0, 1\} \qquad (i = 1, 2, 3, 4, 5)
\end{aligned}\]

<h4>(b) IP Problem Türü</h4>
<div class="box">
  <ul>
    <li><b>Değişken yapısına göre:</b> Tüm değişkenler \(0\) veya \(1\) değerini aldığı için <b>Pure Binary (0-1) IP</b>'dir.</li>
    <li><b>Model yapısına göre (Bölüm 1.2):</b> Tek bir \(\le\) kısıtı bulunduğundan ve amaç ile kısıt katsayılarının tamamı negatif olmayan (pozitif) değerler olduğundan bir <b>0-1 Knapsack Problem</b>'dir (aynı zamanda tek dönemli bir Capital Budgeting problemidir).</li>
  </ul>
</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Soru "just formulate, do not solve" dediği için çözüm tablosu veya B&amp;B ağacı çizmeye gerek yoktur; ancak tüm değişkenlerin \(x_i \in \{0,1\}\) işaret kısıtlarını yazmayı unutmayın.</div>`,
  },

  {
    n: 65,
    topic: 'ip-form',
    ref: ['1.1', '1.5'],
    title: 'Yatırım Seçimi – Mantıksal Binary Kısıtlar',
    q: String.raw`<p>Suppose that you are interested in choosing a set of investments \(\{1, \dots, 7\}\) using binary variables. Model the following constraints separately.</p>
<ol type="a">
  <li>You cannot invest in all of them</li>
  <li>You must choose at least one of them</li>
  <li>Investment 4 can be chosen only if investment 2 is also chosen</li>
  <li>You must choose either both investments 1 and 5 or neither of them</li>
  <li>You must chose either at least one of the investments 1, 2, 3 or at least two investments from 2, 4, 5, 6.</li>
</ol>`,
    ans: String.raw`a) \(\sum_{i=1}^7 x_i \le 6\); b) \(\sum_{i=1}^7 x_i \ge 1\); c) \(x_4 \le x_2\); d) \(x_1 = x_5\); e) \(x_1+x_2+x_3 \ge 1 - y,\; x_2+x_4+x_5+x_6 \ge 2(1-y),\; y \in \{0,1\}\).`,
    sol: String.raw`<h4>Karar Değişkenleri</h4>
<p>\(x_i \in \{0,1\}\): \(i\) numaralı yatırım seçilirse \(1\), seçilmezse \(0\) (\(i = 1, \dots, 7\)).</p>

<h4>(a) Hepsine birden yatırım yapılamaz</h4>
<p>En fazla \(6\) yatırım seçilebilir (IP'de kesin küçüktür \(\lt 7\) yazılamaz, tam sayı eşdeğeri \(\le 6\) kullanılır):</p>
\[x_1 + x_2 + x_3 + x_4 + x_5 + x_6 + x_7 \le 6\]

<h4>(b) En az bir tanesi seçilmelidir</h4>
\[x_1 + x_2 + x_3 + x_4 + x_5 + x_6 + x_7 \ge 1\]

<h4>(c) Yatırım 4, yalnızca Yatırım 2 de seçilirse seçilebilir</h4>
<p>"\(4 \implies 2\)" koşulu: \(x_4 = 1\) ise \(x_2 = 1\) olmak zorundadır; \(x_4 = 0\) ise \(x_2\) serbesttir (\(0\) ya da \(1\)).</p>
\[x_4 \le x_2 \qquad (\text{veya } x_4 - x_2 \le 0)\]

<h4>(d) Yatırım 1 ve 5'in ya ikisi birden ya da hiçbiri seçilmelidir</h4>
<p>İki yatırım birlikte hareket etmek zorundadır (\(x_1 = x_5 = 1\) veya \(x_1 = x_5 = 0\)):</p>
\[x_1 = x_5 \qquad (\text{veya } x_1 - x_5 = 0)\]

<h4>(e) \(\{1,2,3\}\) içinden en az 1 veya \(\{2,4,5,6\}\) içinden en az 2 yatırım seçilmelidir</h4>
<p>Bu bir <b>either-or</b> koşuludur. İki durumu \(\le 0\) formuna getirelim:</p>
<ul>
  <li>Koşul 1: \(x_1 + x_2 + x_3 \ge 1 \iff f(x) = 1 - (x_1 + x_2 + x_3) \le 0\). En büyük değeri \(f_{\max} = 1\) (hepsi \(0\) iken), dolayısıyla \(M_1 = 1\) yeterlidir.</li>
  <li>Koşul 2: \(x_2 + x_4 + x_5 + x_6 \ge 2 \iff g(x) = 2 - (x_2 + x_4 + x_5 + x_6) \le 0\). En büyük değeri \(g_{\max} = 2\) (hepsi \(0\) iken), dolayısıyla \(M_2 = 2\) yeterlidir.</li>
</ul>
<p>Yardımcı binary değişken \(y \in \{0,1\}\) ile \(f(x) \le M_1 y\) ve \(g(x) \le M_2 (1-y)\) yazılır:</p>
\[\begin{aligned}
1 - (x_1 + x_2 + x_3) &\le 1 \cdot y &&\iff x_1 + x_2 + x_3 \ge 1 - y \\
2 - (x_2 + x_4 + x_5 + x_6) &\le 2(1 - y) &&\iff x_2 + x_4 + x_5 + x_6 \ge 2 - 2y \\
y &\in \{0, 1\}
\end{aligned}\]
<p>Kontrol: \(y = 0\) ise 1. kısıt \(x_1+x_2+x_3 \ge 1\)'i zorlar, 2. kısıt \(\ge 0\) olup gevşer. \(y = 1\) ise 1. kısıt \(\ge 0\) olup gevşer, 2. kısıt \(x_2+x_4+x_5+x_6 \ge 2\)'yi zorlar.</p>

<div class="warnbox"><b>Sınav tuzakları:</b>
<ul>
  <li>(c) şıkkında yönü ters yazmak (\(x_2 \le x_4\)) "2 seçilirse 4 seçilmeli" anlamına gelir — tam tersidir.</li>
  <li>(e) şıkkında "veya"yı iki ayrı kısıt gibi alt alta yazmak ikisini birden zorunlu kılar; mutlaka yardımcı binary \(y\) (either-or) kullanılmalıdır. (Not: Aynı etki \(2(x_1+x_2+x_3) + (x_2+x_4+x_5+x_6) \ge 2\) tek eşitsizliği ile de sağlanır, ancak sınavda standart \(y\)'li either-or biçimi beklenir.)</li>
</ul></div>`,
  },

  {
    n: 66,
    topic: 'ip-form',
    ref: ['1.8'],
    title: 'Piecewise Linear Maliyet – z/y Formülasyonu',
    q: String.raw`<p>Suppose that the cost of producing a product according to the production amount is given with the following function (\(x\) is the production amount, the maximum value of \(x\) is 50)</p>
\[
f(x) = \begin{cases}
0 & x = 0 \\
10 + 4x & 0 < x \le 15 \\
60 + 2x & 15 < x \le 30 \\
30 + 3x & 30 < x \le 50
\end{cases}
\]
<p>If the sales price of the product is 4 TL and 5 TL to the markets, formulate (do not solve) the problem to find the sales amounts of the products to the markets that maximizes the total profit.</p>`,
    sol: String.raw`<h4>1. Karar Değişkenleri</h4>
<ul>
  <li>\(s_1 \ge 0\): 4 TL fiyatlı 1. pazara satılan ürün miktarı</li>
  <li>\(s_2 \ge 0\): 5 TL fiyatlı 2. pazara satılan ürün miktarı</li>
  <li>\(x \ge 0\): Toplam üretim miktarı (\(0 \le x \le 50\))</li>
</ul>
<p>Satılan toplam miktar üretimi aşamaz: \(s_1 + s_2 \le x\). (Soru metninde pazarlar için talep üst sınırı verilmemiştir; amaç kârı maksimize etmek olduğundan \(s_1, s_2\) karar değişkenleri modelde genel biçimde yer alır.)</p>

<h4>2. Maliyet Fonksiyonunun İncelenmesi (Sıçramalara Dikkat!)</h4>
<p>Verilen \(f(x)\) parça sınırlarında hesaplanırsa:</p>
<table>
  <tr><th>Aralık</th><th>Formül</th><th>Sol Uç Değer</th><th>Sağ Uç Değer</th></tr>
  <tr><td>\(x = 0\)</td><td>\(0\)</td><td>\(f(0) = 0\)</td><td>\(f(0) = 0\)</td></tr>
  <tr><td>\(0 \lt x \le 15\)</td><td>\(10 + 4x\)</td><td>\(x \to 0^+ \implies 10\)</td><td>\(f(15) = 70\)</td></tr>
  <tr><td>\(15 \lt x \le 30\)</td><td>\(60 + 2x\)</td><td>\(x \to 15^+ \implies 90\)</td><td>\(f(30) = 120\)</td></tr>
  <tr><td>\(30 \lt x \le 50\)</td><td>\(30 + 3x\)</td><td>\(x \to 30^+ \implies 120\)</td><td>\(f(50) = 180\)</td></tr>
</table>

<div class="warnbox"><b>Kritik nokta (Süreksizlik / Jump Discontinuity):</b>
<p>Ders notlarındaki (1.8) standart 4-noktalı \(z/y\) kalıbı (\(b_1=0,\, b_2=15,\, b_3=30,\, b_4=50\)) <b>sürekli</b> parçalı doğrusal fonksiyonlar içindir. Burada \(x = 0\) noktasında \(0 \to 10\) ve \(x = 15\) noktasında \(70 \to 90\) sıçraması vardır. Doğrudan \(f(x) = 0 z_1 + 70 z_2 + 120 z_3 + 180 z_4\) yazılırsa \([0,15]\) ve \([15,30]\) aralıklarındaki doğru parçaları değişir (ör. \(x=10\) için gerçek maliyet \(50\) iken \(46.67\) çıkar). Aşağıda önce <b>sıçramaları tam koruyan ayrık-uçlu \(z/y\) formülasyonu</b>, ardından notlardaki <b>doğrudan 4-noktalı \(z/y\)</b> şablonu verilmiştir.</p></div>

<h4>3. Tam Doğru \(z/y\) Formülasyonu (Sıçramaları Koruyan Parçalı Doğrusal Model)</h4>
<p>Her bölge için bir binary gösterge \(y_k \in \{0,1\}\) ve o bölgenin uç noktaları için \(z \ge 0\) ağırlıkları tanımlanır:</p>
<ul>
  <li>\(y_0 = 1 \iff x = 0\) (ağırlık \(z_0\))</li>
  <li>\(y_1 = 1 \iff 0 \lt x \le 15\) (uçlar \((0^+, 10)\) ve \((15, 70)\), ağırlıklar \(z_{1a}, z_{1b}\))</li>
  <li>\(y_2 = 1 \iff 15 \lt x \le 30\) (uçlar \((15^+, 90)\) ve \((30, 120)\), ağırlıklar \(z_{2a}, z_{2b}\))</li>
  <li>\(y_3 = 1 \iff 30 \lt x \le 50\) (uçlar \((30^+, 120)\) ve \((50, 180)\), ağırlıklar \(z_{3a}, z_{3b}\))</li>
</ul>
\[\begin{aligned}
\max\ Z &= 4s_1 + 5s_2 - \bigl(0\,z_0 + 10\,z_{1a} + 70\,z_{1b} + 90\,z_{2a} + 120\,z_{2b} + 120\,z_{3a} + 180\,z_{3b}\bigr) \\
\text{s.t.}\quad
s_1 + s_2 &\le x \\
x &= 0\,z_0 + 0\,z_{1a} + 15\,z_{1b} + 15\,z_{2a} + 30\,z_{2b} + 30\,z_{3a} + 50\,z_{3b} \\
z_0 &= y_0 \\
z_{1a} + z_{1b} &= y_1 \\
z_{2a} + z_{2b} &= y_2 \\
z_{3a} + z_{3b} &= y_3 \\
y_0 + y_1 + y_2 + y_3 &= 1 \\
s_1, s_2, x &\ge 0 \\
z_0, z_{1a}, z_{1b}, z_{2a}, z_{2b}, z_{3a}, z_{3b} &\ge 0 \\
y_0, y_1, y_2, y_3 &\in \{0, 1\}
\end{aligned}\]
<p>(Not: Sınır noktalarında alt maliyetli parça otomatik tercih edilir: \(x=0\) iken \(0 \lt 10\) olduğundan \(y_0=1\), \(x=15\) iken \(70 \lt 90\) olduğundan \(y_1=1\) seçilir.)</p>

<h4>4. Karşılaştırma: Ders Notları (1.8) Standart \(z/y\) Şablonu</h4>
<p>Eğer soru sürekli bir fonksiyon varsayılarak doğrudan 4 kırılma noktası \(b_1=0,\, b_2=15,\, b_3=30,\, b_4=50\) ile (Euing Gas örneğindeki gibi) kurulursa \(4\) tane \(z_i \ge 0\) ve \(3\) tane \(y_i \in \{0,1\}\) kullanılır:</p>
\[\begin{aligned}
\max\ Z &= 4s_1 + 5s_2 - \bigl(0\,z_1 + 70\,z_2 + 120\,z_3 + 180\,z_4\bigr) \\
\text{s.t.}\quad
s_1 + s_2 &\le x \\
x &= 0\,z_1 + 15\,z_2 + 30\,z_3 + 50\,z_4 \\
z_1 &\le y_1,\quad z_2 \le y_1 + y_2,\quad z_3 \le y_2 + y_3,\quad z_4 \le y_3 \\
z_1 + z_2 + z_3 + z_4 &= 1,\qquad y_1 + y_2 + y_3 = 1 \\
s_1, s_2, x, z_i &\ge 0,\qquad y_i \in \{0, 1\}
\end{aligned}\]
<p>Sınavda her iki yapının farkını kısaca not düşüp sıçramalı formu yazmak en güvenli yaklaşımdır.</p>`,
  },

  {
    n: 70,
    topic: 'ip-form',
    ref: ['1.7'],
    title: 'TSP (MTZ) – 10 Şehir için Kısıt Sayısı',
    q: String.raw`<p>Consider a binary IP formulation for a TSP. Suppose there are 10 cities.</p>
<p>How many constraints shall we have in this model?</p>
<p>Why (how are you finding the number you are indicating)?</p>`,
    ans: String.raw`Toplam 92 kısıt: 20 assignment kısıtı (\(10 + 10\)) ve 72 MTZ subtour elimination kısıtı (\((10-1)(10-2) = 9 \times 8 = 72\)).`,
    sol: String.raw`<h4>1. Ders Notlarındaki (1.7) TSP Formülasyonu (MTZ)</h4>
<p>\(N\) şehirli bir TSP için \(x_{ij} \in \{0,1\}\) (\(i\) şehrinden \(j\) şehrine gidilirse \(1\)) ve \(u_i \ge 0\) (tur sırası değişkenleri, \(c_{ii} = M\)) olmak üzere model:</p>
\[\begin{aligned}
\min\quad &\sum_{i=1}^{N} \sum_{j=1}^{N} c_{ij} x_{ij} \\
\text{s.t.}\quad
&\sum_{i=1}^{N} x_{ij} = 1 && \forall\, j = 1, \dots, N && \text{(varış / in-degree)} \\
&\sum_{j=1}^{N} x_{ij} = 1 && \forall\, i = 1, \dots, N && \text{(çıkış / out-degree)} \\
&u_i - u_j + N x_{ij} \le N - 1 && \forall\, i \ne j;\; i, j \gt 1 && \text{(MTZ subtour elimination)} \\
&x_{ij} \in \{0,1\},\; u_i \ge 0
\end{aligned}\]

<h4>2. \(N = 10\) Şehir İçin Kısıt Sayısı Hesabı</h4>
<ol>
  <li><b>Varış kısıtları</b> (\(\sum_{i=1}^{10} x_{ij} = 1\), her şehir \(j\) için): \(N = \mathbf{10}\) kısıt.</li>
  <li><b>Çıkış kısıtları</b> (\(\sum_{j=1}^{10} x_{ij} = 1\), her şehir \(i\) için): \(N = \mathbf{10}\) kısıt.<br>
  (İki grup birlikte \(2N = 2 \times 10 = \mathbf{20}\) assignment kısıtı eder.)</li>
  <li><b>MTZ subtour elimination kısıtları</b> (\(u_i - u_j + 10 x_{ij} \le 9\)):<br>
  1. şehir başlangıç noktası olarak hariç tutulur (\(i, j \in \{2, 3, \dots, 10\}\)) ve \(i \ne j\) koşulu vardır. Dolayısıyla \(i\) için \(N - 1 = 9\) seçenek, her \(i\) için \(j\) adına \(N - 2 = 8\) seçenek vardır:
  \[(N - 1)(N - 2) = (10 - 1)(10 - 2) = 9 \times 8 = \mathbf{72} \text{ kısıt.}\]</li>
</ol>

<div class="box"><b>Toplam kısıt sayısı:</b> \(10 + 10 + 72 = \mathbf{92}\) yapısal kısıt.<br>
Genel formül: \(2N + (N - 1)(N - 2) = N^2 - N + 2 = 10^2 - 10 + 2 = \mathbf{92}\).</div>

<div class="warnbox"><b>Sınav tuzakları:</b>
<ul>
  <li>\(x_{ij} \in \{0,1\}\) ve \(u_i \ge 0\) işaret/tamsayı koşulları kısıt sayısına dahil edilmez.</li>
  <li>MTZ kısıtlarında <b>\(1\). şehir hariçtir</b> (\(i,j \gt 1\)); tüm \(i \ne j\) çiftleri için yazılırsa \(10 \times 9 = 90\) bulunur ki bu yanlıştır (1'i içeren geçerli turu bozar).</li>
  <li>\(i = j\) durumu MTZ'ye yazılmaz (\(9 \times 9 = 81\) değil); kendine gitme \(c_{ii} = M\) maliyeti ile engellenir.</li>
</ul></div>`,
  },

  {
    n: 72,
    topic: 'ip-form',
    ref: ['1.3'],
    title: 'Hallco Vardiyalı Üretim – Fixed Charge Lot Sizing',
    q: String.raw`<p>Hallco runs a day shift and a night shift. No matter how many units are produced, the only production cost during a shift is a setup cost. It costs $8,000 to run the day shift and $4,500 to run the night shift. Demand for the next two days is as follows: day 1, 2,000; night 1, 3,000; day 2, 2,000; night 2, 3,000. It costs $1 per unit to hold a unit in inventory for a shift.</p>
<p>Please formulate (do not solve) an IP that can be used by Hallco to determine a production schedule that minimizes the sum of setup and inventory costs. All demand must be met on time.</p>`,
    sol: String.raw`<h4>1. Dönemler ve Karar Değişkenleri</h4>
<p>Önümüzdeki 2 gün için 4 vardiya vardır: \(t = 1\) (Day 1), \(t = 2\) (Night 1), \(t = 3\) (Day 2), \(t = 4\) (Night 2). Talepler \(d_1 = 2000,\, d_2 = 3000,\, d_3 = 2000,\, d_4 = 3000\); başlangıç stoku \(I_0 = 0\)'dır.</p>
<ul>
  <li>\(x_t\): \(t\). vardiyada üretilen ürün adedi (\(t = 1,2,3,4\))</li>
  <li>\(y_t \in \{0,1\}\): \(t\). vardiya çalıştırılırsa (üretim yapılırsa) \(1\), çalıştırılmazsa \(0\) (\(t = 1,2,3,4\))</li>
  <li>\(I_t\): \(t\). vardiya sonunda elde tutulan stok miktarı (\(t = 1,2,3,4\))</li>
</ul>

<h4>2. Amaç Fonksiyonu</h4>
<p>Üretim birim maliyeti \(0\) olduğundan toplam maliyet, vardiya açma (setup) maliyetleri ile vardiya sonu stok tutma maliyetlerinin toplamıdır:</p>
\[\min\ z = 8000 y_1 + 4500 y_2 + 8000 y_3 + 4500 y_4 + I_1 + I_2 + I_3 + I_4\]

<h4>3. Kısıtlar</h4>
<p><b>Stok denge kısıtları</b> (tüm talepler zamanında karşılanmalı, \(I_t \ge 0\)):</p>
\[\begin{aligned}
x_1 - I_1 &= 2000 && \text{(Day 1)} \\
I_1 + x_2 - I_2 &= 3000 && \text{(Night 1)} \\
I_2 + x_3 - I_3 &= 2000 && \text{(Day 2)} \\
I_3 + x_4 - I_4 &= 3000 && \text{(Night 2)}
\end{aligned}\]
<p><b>Fixed-charge bağlama kısıtları</b> (\(x_t \gt 0 \implies y_t = 1\)):</p>
<p>Bir vardiyada en fazla kalan toplam talep kadar üretmek anlamlıdır (\(M_1 = 10000,\, M_2 = 8000,\, M_3 = 5000,\, M_4 = 3000\); ortak \(M = 10000\) de geçerlidir):</p>
\[\begin{aligned}
x_1 &\le 10000 y_1 \\
x_2 &\le 8000 y_2 \\
x_3 &\le 5000 y_3 \\
x_4 &\le 3000 y_4
\end{aligned}\]
<p><b>İşaret ve tamsayı kısıtları:</b></p>
\[x_t, I_t \ge 0 \text{ ve integer} \quad (t = 1,2,3,4); \qquad y_t \in \{0, 1\} \quad (t = 1,2,3,4).\]

<div class="warnbox"><b>Sınav tuzağı:</b> \(x_t \le M_t y_t\) kısıtlarını yazmayı unutmak setup maliyetinin sıfır kalmasına (\(y_t = 0\) iken \(x_t \gt 0\)) yol açar. Ayrıca \(M_t\)'yi vardiya talebinden küçük seçmek (ör. \(M_1 = 2000\)) ileriki vardiyalar için stoklu üretimi imkânsız kılar; \(M_t\) en az kalan toplam talep kadar olmalıdır.</div>`,
  },

  {
    n: 73,
    topic: 'ip-form',
    ref: [],
    title: 'Houseco – Çok Dönemli Bina İnşaat Çizelgeleme',
    q: String.raw`<p>Houseco Developers is considering erecting three office buildings. The time required completing each and the number of workers required to be on the job at all times are shown in the table below. Once a building is completed, it brings in the following amount of rent per year: building 1, $50,000; building 2, $30,000; building 3, $40,000. Houseco faces the following constraints:</p>
<ol type="a">
  <li>During each year, 60 workers are available.</li>
  <li>At most, one building can be started during any year.</li>
  <li>Building 2 must be completed until the end of year 4.</li>
</ol>
<p>Please formulate an IP (do not solve) that will maximize the total rent earned by Houseco through the end of year 4.</p>
<table>
  <tr><th>Building</th><th>Duration of Project (Years)</th><th>Number of Workers Required</th></tr>
  <tr><td>1</td><td>2</td><td>30</td></tr>
  <tr><td>2</td><td>2</td><td>20</td></tr>
  <tr><td>3</td><td>3</td><td>20</td></tr>
</table>`,
    sol: String.raw`<h4>1. Karar Değişkenleri ve Zamanlama Analizi</h4>
<p>\(x_{ij} \in \{0,1\}\): Bina \(i\) (\(i = 1, 2, 3\)), \(j\). yılın <b>başında</b> inşaata başlarsa \(1\), başlamazsa \(0\) (\(j = 1, 2, 3, 4\)).</p>
<p>Bir bina \(d_i\) yıl sürdüğünden \(j\). yıl başında başlarsa \(j, \dots, j + d_i - 1\) yıllarında işçi kullanır ve \(j + d_i - 1\) yılı sonunda tamamlanır; ardından 4. yıl sonuna kadar kalan tam yıllarda kira getirir:</p>
<table>
  <tr><th>Değişken</th><th>İnşaat Yılları</th><th>Kira Getirdiği Yıllar (\(\le\) Yıl 4)</th><th>Toplam Kira (bin $)</th></tr>
  <tr><td>\(x_{11}\) (Bina 1, süre 2)</td><td>1, 2</td><td>3, 4 (2 yıl)</td><td>\(2 \times 50 = 100\)</td></tr>
  <tr><td>\(x_{12}\)</td><td>2, 3</td><td>4 (1 yıl)</td><td>\(1 \times 50 = 50\)</td></tr>
  <tr><td>\(x_{13}\)</td><td>3, 4</td><td>— (0 yıl)</td><td>\(0\)</td></tr>
  <tr><td>\(x_{14}\)</td><td>4 (bitmez)</td><td>— (0 yıl)</td><td>\(0\)</td></tr>
  <tr><td>\(x_{21}\) (Bina 2, süre 2)</td><td>1, 2</td><td>3, 4 (2 yıl)</td><td>\(2 \times 30 = 60\)</td></tr>
  <tr><td>\(x_{22}\)</td><td>2, 3</td><td>4 (1 yıl)</td><td>\(1 \times 30 = 30\)</td></tr>
  <tr><td>\(x_{23}\)</td><td>3, 4</td><td>— (0 yıl, 4. yıl sonu biter)</td><td>\(0\)</td></tr>
  <tr><td>\(x_{31}\) (Bina 3, süre 3)</td><td>1, 2, 3</td><td>4 (1 yıl)</td><td>\(1 \times 40 = 40\)</td></tr>
  <tr><td>\(x_{32}\)</td><td>2, 3, 4</td><td>— (0 yıl)</td><td>\(0\)</td></tr>
  <tr><td>\(x_{33}, x_{34}\)</td><td>3–5 / 4–6 (bitmez)</td><td>— (0 yıl)</td><td>\(0\)</td></tr>
</table>
<p>(Bina 2'nin 4. yıl sonuna kadar bitmesi gerektiği için \(x_{24} = 0\) olmak zorundadır; \(x_{2j}\) yalnızca \(j=1,2,3\) için tanımlanabilir.)</p>

<h4>2. Amaç Fonksiyonu (bin $ cinsinden)</h4>
\[\max\ z = 100x_{11} + 50x_{12} + 60x_{21} + 30x_{22} + 40x_{31}\]

<h4>3. Kısıtlar</h4>
<p><b>(a) Yıllık işçi kapasitesi (her yıl en fazla 60 işçi):</b></p>
\[\begin{aligned}
30x_{11} + 20x_{21} + 20x_{31} &\le 60 && \text{(Yıl 1)} \\
30(x_{11} + x_{12}) + 20(x_{21} + x_{22}) + 20(x_{31} + x_{32}) &\le 60 && \text{(Yıl 2)} \\
30(x_{12} + x_{13}) + 20(x_{22} + x_{23}) + 20(x_{31} + x_{32} + x_{33}) &\le 60 && \text{(Yıl 3)} \\
30(x_{13} + x_{14}) + 20x_{23} + 20(x_{32} + x_{33} + x_{34}) &\le 60 && \text{(Yıl 4)}
\end{aligned}\]
<p><b>(b) Her yıl en fazla bir bina başlatılabilir:</b></p>
\[\begin{aligned}
x_{11} + x_{21} + x_{31} &\le 1 && \text{(Yıl 1)} \\
x_{12} + x_{22} + x_{32} &\le 1 && \text{(Yıl 2)} \\
x_{13} + x_{23} + x_{33} &\le 1 && \text{(Yıl 3)} \\
x_{14} + x_{34} &\le 1 && \text{(Yıl 4, } x_{24}=0 \text{)}
\end{aligned}\]
<p><b>(c) Bina 2 en geç 4. yıl sonunda tamamlanmalı (ve her bina en fazla 1 kez inşa edilebilir):</b></p>
\[\begin{aligned}
x_{11} + x_{12} + x_{13} + x_{14} &\le 1 && \text{(Bina 1 en fazla bir kez)} \\
x_{21} + x_{22} + x_{23} &= 1 && \text{(Bina 2 mutlaka başlanıp Yıl 4'te bitmeli)} \\
x_{31} + x_{32} + x_{33} + x_{34} &\le 1 && \text{(Bina 3 en fazla bir kez)}
\end{aligned}\]
<p><b>İşaret kısıtları:</b> Tüm \(x_{ij} \in \{0, 1\}\).</p>

<div class="warnbox"><b>Sınav tuzağı:</b> 2 yıl süren Bina 1'i 2. yıl başında başlatırsanız 2. ve 3. yıllarda inşaat sürer; dolayısıyla yalnızca 4. yılda (1 yıl) kira getirir, 2 yıl değil! Ayrıca Bina 2 için \(x_{21}+x_{22}+x_{23} = 1\) (eşitlik) şarttır; \(x_{24}\) ise 5. yılda biteceği için dahil edilmez.</div>`,
  },

  {
    n: 79,
    topic: 'ip-form',
    ref: ['1.3'],
    title: 'ATK-Blue Halı Üretimi – Fixed Charge IP',
    q: String.raw`<p>ATK-Blue manufactures and sells two types of handmade carpets: Milas Style and Uşak style. The company makes a profit of 700 TL from a Milas carpet and a profit of 1500 TL from an Uşak carpet. Three units of raw material and 10 hours of work time are needed to manufacture a Milas carpet, and 6 units of raw material and 15 hours of work time are needed to manufacture an Uşak carpet. A total of 120 units of raw material and 360 hours of work time are available.</p>
<ol type="a">
  <li>If any of Milas Carpet is produced, a setup cost of 5000 TL is incurred, and if any of Uşak Carpet is produced, a setup cost of 10000 TL is incurred. Formulate an IP to maximize profits. Define decision variables, an objective function, and constraints.</li>
  <li>Suppose that the setup cost is changed as follows: 7000 TL is incurred if one of the styles is produced and 12000 TL is incurred if both of the styles are produced. How will you modify the IP?</li>
</ol>`,
    ans: String.raw`(a) \(\max z = 700x_1+1500x_2-5000y_1-10000y_2\), \(3x_1+6x_2 \le 120\), \(10x_1+15x_2 \le 360\), \(x_1 \le 36y_1\), \(x_2 \le 20y_2\); (b) \(y_1+y_2 = w_1+2w_2\), \(w_1+w_2 \le 1\) ile amaçta \(-7000w_1-12000w_2\).`,
    sol: String.raw`<h4>(a) Standart Fixed-Charge IP Modeli</h4>
<p><b>Karar Değişkenleri:</b></p>
<ul>
  <li>\(x_1 \ge 0\), integer: üretilen Milas halısı adedi</li>
  <li>\(x_2 \ge 0\), integer: üretilen Uşak halısı adedi</li>
  <li>\(y_1 \in \{0,1\}\): Milas halısı üretilirse \(1\), aksi halde \(0\)</li>
  <li>\(y_2 \in \{0,1\}\): Uşak halısı üretilirse \(1\), aksi halde \(0\)</li>
</ul>
<p><b>Sıkı Big-\(M\) sınırları (Bölüm 1.3):</b></p>
<ul>
  <li>Milas için (\(x_2 = 0\) iken): hammadde \(\implies x_1 \le 120 / 3 = 40\), işçilik \(\implies x_1 \le 360 / 10 = 36\). En sıkı üst sınır \(M_1 = \min(40, 36) = \mathbf{36}\).</li>
  <li>Uşak için (\(x_1 = 0\) iken): hammadde \(\implies x_2 \le 120 / 6 = 20\), işçilik \(\implies x_2 \le 360 / 15 = 24\). En sıkı üst sınır \(M_2 = \min(20, 24) = \mathbf{20}\).</li>
</ul>
<p><b>IP Modeli:</b></p>
\[\begin{aligned}
\max\ z &= 700x_1 + 1500x_2 - 5000y_1 - 10000y_2 \\
\text{s.t.}\quad
3x_1 + 6x_2 &\le 120 && \text{(Hammadde)} \\
10x_1 + 15x_2 &\le 360 && \text{(İşçilik)} \\
x_1 &\le 36 y_1 && \text{(Milas setup bağlama)} \\
x_2 &\le 20 y_2 && \text{(Uşak setup bağlama)} \\
x_1, x_2 &\ge 0 \text{ ve integer}; \quad y_1, y_2 \in \{0, 1\}
\end{aligned}\]

<h4>(b) Ortak Setup Maliyeti Değişikliği</h4>
<p>Yeni durumda setup maliyeti üretilen tür sayısına (\(y_1 + y_2\)) bağlıdır: 0 tür \(\to 0\) TL, tam 1 tür \(\to 7000\) TL, 2 tür \(\to 12000\) TL. Doğrudan \(-7000y_1 - 7000y_2\) yazılırsa iki türde \(14000\) TL çıkar, bu yüzden iki yeni binary değişken eklenir:</p>
<ul>
  <li>\(w_1 \in \{0,1\}\): <b>tam olarak bir</b> halı türü üretilirse \(1\), aksi halde \(0\)</li>
  <li>\(w_2 \in \{0,1\}\): <b>her iki</b> halı türü birden üretilirse \(1\), aksi halde \(0\)</li>
</ul>
<p><b>Modeldeki değişiklikler:</b></p>
<ol>
  <li>Amaç fonksiyonu güncellenir:
  \[\max\ z = 700x_1 + 1500x_2 - 7000w_1 - 12000w_2\]</li>
  <li>Kısıtlara \(y_1, y_2\) ile \(w_1, w_2\)'yi bağlayan şu iki kısıt eklenir:
  \[\begin{aligned}
  y_1 + y_2 &= w_1 + 2w_2 \\
  w_1 + w_2 &\le 1 \\
  w_1, w_2 &\in \{0, 1\}
  \end{aligned}\]</li>
</ol>
<p>Kontrol: \(y_1+y_2=0 \implies w_1=w_2=0\) (0 TL); \(y_1+y_2=1 \implies w_1=1, w_2=0\) (7000 TL); \(y_1+y_2=2\) ve \(w_1+w_2 \le 1 \implies w_1=0, w_2=1\) (12000 TL). (Alternatif olarak tek bir \(w \in \{0,1\}\) değişkeni ile \(w \le y_1,\, w \le y_2\) eklenip amaçta \(-7000(y_1+y_2) + 2000w\) de yazılabilir.)</p>`,
  },

  {
    n: 85,
    topic: 'ip-form',
    ref: [],
    title: 'Ev İşleri Paylaşımı – Binary Assignment IP',
    q: String.raw`<p>A young couple, Aslı and Kerem, want to divide their main household chores (marketing, cooking, dishwashing, and laundering) between them so that each has two tasks but the total time they spend on household duties is kept to a minimum. Their efficiencies on these tasks differ, where the time each would need to perform the task is given by the following table. Formulate a binary IP model for this problem (just formulate the problem, do not solve). Please define decision variables, an objective function, constraints, and sign restrictions (if any).</p>
<table>
  <tr><th></th><th colspan="4">Time needed per week (hours)</th></tr>
  <tr><th></th><th>Marketing</th><th>Cooking</th><th>Dishwashing</th><th>Laundry</th></tr>
  <tr><td>Aslı</td><td>4.5</td><td>7.8</td><td>3.6</td><td>2.9</td></tr>
  <tr><td>Kerem</td><td>4.9</td><td>7.2</td><td>4.3</td><td>3.1</td></tr>
</table>`,
    sol: String.raw`<h4>1. İndisler ve Karar Değişkenleri</h4>
<p>Kişiler \(i \in \{1, 2\}\) (\(1\): Aslı, \(2\): Kerem) ve ev işleri \(j \in \{1, 2, 3, 4\}\) (\(1\): Marketing, \(2\): Cooking, \(3\): Dishwashing, \(4\): Laundry) olmak üzere:</p>
<p>\(x_{ij} \in \{0, 1\}\): Eğer \(i\) kişisine \(j\) işi atanırsa \(1\), aksi halde \(0\) (\(i=1,2;\; j=1,2,3,4\)).</p>

<h4>2. Amaç Fonksiyonu</h4>
<p>Haftalık toplam çalışma süresini (saat) minimize etmek:</p>
\[\min\ z = 4.5x_{11} + 7.8x_{12} + 3.6x_{13} + 2.9x_{14} + 4.9x_{21} + 7.2x_{22} + 4.3x_{23} + 3.1x_{24}\]

<h4>3. Kısıtlar</h4>
<p><b>Her kişiye tam olarak 2 iş atanmalıdır:</b></p>
\[\begin{aligned}
x_{11} + x_{12} + x_{13} + x_{14} &= 2 && \text{(Aslı)} \\
x_{21} + x_{22} + x_{23} + x_{24} &= 2 && \text{(Kerem)}
\end{aligned}\]
<p><b>Her iş tam olarak 1 kişiye atanmalıdır:</b></p>
\[\begin{aligned}
x_{11} + x_{21} &= 1 && \text{(Marketing)} \\
x_{12} + x_{22} &= 1 && \text{(Cooking)} \\
x_{13} + x_{23} &= 1 && \text{(Dishwashing)} \\
x_{14} + x_{24} &= 1 && \text{(Laundry)}
\end{aligned}\]

<h4>4. İşaret Kısıtları</h4>
\[x_{ij} \in \{0, 1\} \qquad (i = 1, 2;\; j = 1, 2, 3, 4)\]`,
  },

  {
    n: 97,
    topic: 'ip-form',
    ref: ['1.6'],
    title: '8×8 Satranç Tahtasında Filler – Set Covering IP',
    fig: 'assets/exams/q097.png',
    q: String.raw`<p>Formulate an IP model to determine the minimum number of bishops that can be placed on an empty 8x8 chessboard so that each square contains a bishop or is attacked by one. (Hint: A bishop can move in a straight line diagonally, any number of unoccupied squares as it can be seen in the following figure. It captures in the same way that it moves, replacing another bishop that got in its way).</p>`,
    ans: String.raw`\(\min \sum_{i=1}^8 \sum_{j=1}^8 x_{ij}\), s.t. \(\sum_{|r-i|=|c-j|} x_{rc} \ge 1\;\; (\forall i,j \in \{1,\dots,8\})\), \(x_{ij} \in \{0,1\}\).`,
    sol: String.raw`<h4>1. Problem Yapısı (Set Covering – Bölüm 1.6)</h4>
<p>Tahtadaki 64 karenin her biri \((i, j)\) ile gösterilsin: \(i \in \{1, \dots, 8\}\) satır, \(j \in \{1, \dots, 8\}\) sütun. Bir \((r, c)\) karesindeki fil, aynı iki çapraz üzerindeki tüm kareleri tehdit eder:</p>
<ul>
  <li>Ana çapraz boyunca: \(r - c = i - j\)</li>
  <li>Ters çapraz boyunca: \(r + c = i + j\)</li>
</ul>
<p>Her iki durum (ve karenin kendisi \(r=i, c=j\)) tek bir koşulla ifade edilebilir: <b>\(|r - i| = |c - j|\)</b>. (Örneğin şekilde d4, yani \((4,4)\) karesindeki fil \(|r-4|=|c-4|\) koşulunu sağlayan tüm çapraz kareleri kapsar.) Ayrıca aynı çaprazda başka bir fil araya girse bile o kare hâlâ aradaki fil tarafından tehdit edileceği için engelleme kısıtı yazılmasına gerek yoktur.</p>

<h4>2. Karar Değişkenleri</h4>
<p>\(x_{ij} \in \{0,1\}\): \((i, j)\) karesine bir fil yerleştirilirse \(1\), aksi halde \(0\) (\(i, j = 1, \dots, 8\); toplam 64 binary değişken).</p>

<h4>3. IP Modeli</h4>
\[\begin{aligned}
\min\ z &= \sum_{i=1}^{8} \sum_{j=1}^{8} x_{ij} \\
\text{s.t.}\quad
\sum_{\substack{1 \le r, c \le 8 \\ |r - i| = |c - j|}} x_{rc} &\ge 1 && \forall\, i, j \in \{1, \dots, 8\} \quad \text{(64 set covering kısıtı)} \\
x_{ij} &\in \{0, 1\} && \forall\, i, j \in \{1, \dots, 8\}
\end{aligned}\]

<div class="box"><b>Modelin yorumu:</b> Her \((i, j)\) karesi için yazılan kısıt, o karede ya bir fil olmasını (\(x_{ij}=1\)) ya da o kareye çaprazdan bakan karelerden en az birinde fil bulunmasını sağlar. Bu yönüyle Fire Station (Bölüm 1.6) gibi klasik bir <b>Set Covering</b> modelidir. (Bilgi: Beyaz ve siyah kareler birbirinden bağımsız olduğundan toplam 8 fil ile tüm tahta kapsanabilir.)</div>`,
  },

  {
    n: 109,
    topic: 'ip-form',
    ref: [],
    title: 'Pizza Pizza Şişli – Bölgeleme ve Tesis Yer Seçimi MIP',
    q: String.raw`<p>Pizza Pizza wants to determine the locations of franchise partnerships in Şişli to be the recognized leader in the pizza category.</p>
<p>There are 10 sub-districts in Şişli and the populations of sub-districts are given in Table 1. Pizza Pizza wants to group these sub-districts to construct 4 main districts for their franchisees. The geographical center of franchisee will be one of the centers of sub-districts in each district. Each sub-district should be assigned one of the districts to deliver pizza for people in these sub-districts. The workload of each franchisee should be balanced so that the working conditions of each franchisee would be similar to each other. To balance the workload of franchisee in one district, the total population assigned in one of the districts should be between %85 and %115 of the average population of 10 sub-districts. 3 franchise partnerships have already built in Harbiye, Mecidiyeköy and Fulya. Pizza Pizza can close existing franchisees and open new one. However, opening a new franchisees cost 10 units and closing an existing one costs 5 units. Pizza Pizza tries to minimize the distance between the territory centers of franchisee and assigned sub-districts and opening and closing costs. In Table 2, the distance between the centers of each sub-districts are given.</p>
<table>
  <caption>Table 1: Population of sub-districts</caption>
  <tr><th>Sub-District</th><th>1<br>Harbiye</th><th>2<br>Mecidi-yeköy</th><th>3<br>Fulya</th><th>4<br>Feriköy</th><th>5<br>Kuştepe</th><th>6<br>Esentepe</th><th>7<br>İnönü</th><th>8<br>Merkez</th><th>9<br>Halaskar-gazi</th><th>10<br>İzzet-paşa</th></tr>
  <tr><th>Popul'n</th><td>11256</td><td>10769</td><td>10485</td><td>10144</td><td>9223</td><td>8732</td><td>5764</td><td>3561</td><td>2769</td><td>2514</td></tr>
</table>
<table>
  <caption>Table 2: Distance between sub-districts</caption>
  <tr><th></th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>10</th></tr>
  <tr><th>1</th><td>0</td><td>1701</td><td>2161</td><td>1876</td><td>2394</td><td>3514</td><td>1101</td><td>2790</td><td>1529</td><td>1938</td></tr>
  <tr><th>2</th><td>1701</td><td>0</td><td>2813</td><td>483</td><td>734</td><td>1864</td><td>1625</td><td>1249</td><td>2072</td><td>2828</td></tr>
  <tr><th>3</th><td>2161</td><td>2813</td><td>0</td><td>2558</td><td>3110</td><td>3880</td><td>1263</td><td>3110</td><td>757</td><td>392</td></tr>
  <tr><th>4</th><td>1876</td><td>483</td><td>2558</td><td>0</td><td>591</td><td>1650</td><td>1489</td><td>917</td><td>1856</td><td>2634</td></tr>
  <tr><th>5</th><td>2394</td><td>734</td><td>3110</td><td>591</td><td>0</td><td>1133</td><td>2079</td><td>577</td><td>2430</td><td>3209</td></tr>
  <tr><th>6</th><td>3514</td><td>1864</td><td>3880</td><td>1650</td><td>1133</td><td>0</td><td>3053</td><td>793</td><td>3303</td><td>4061</td></tr>
  <tr><th>7</th><td>1101</td><td>1625</td><td>1263</td><td>1489</td><td>2079</td><td>3053</td><td>0</td><td>2263</td><td>514</td><td>1210</td></tr>
  <tr><th>8</th><td>2790</td><td>1249</td><td>3110</td><td>917</td><td>577</td><td>793</td><td>2263</td><td>0</td><td>2513</td><td>3276</td></tr>
  <tr><th>9</th><td>1529</td><td>2072</td><td>757</td><td>1856</td><td>2430</td><td>3303</td><td>514</td><td>2513</td><td>0</td><td>779</td></tr>
  <tr><th>10</th><td>1938</td><td>2828</td><td>392</td><td>2634</td><td>3209</td><td>4061</td><td>1210</td><td>3276</td><td>779</td><td>0</td></tr>
</table>
<ol type="a">
  <li>Define your decision problem’s objective, parameters and variables clearly.</li>
  <li>Formulate a MIP model for the given problem using \(\sum, \forall\) notations.</li>
</ol>`,
    sol: String.raw`<h4>(a) Amaç, Parametreler ve Karar Değişkenleri</h4>
<p><b>Karar Probleminin Amacı:</b> Şişli'deki 10 mahalleyi (alt bölgeyi) nüfus açısından dengeli 4 ana bölgeye ayırmak, her ana bölge için bir franchise merkezi seçmek (mevcut 3 şubeden bazılarını koruyup veya kapatıp yeni şubeler açarak) ve merkezler ile atanan mahalleler arasındaki toplam mesafe ile şube açma/kapama maliyetlerinin toplamını minimize etmektir.</p>

<p><b>İndisler ve Kümeler:</b></p>
<ul>
  <li>\(I = \{1, 2, \dots, 10\}\): Mahalleler (alt bölgeler).</li>
  <li>\(E = \{1, 2, 3\}\): Mevcut franchise bulunan mahalleler (Harbiye, Mecidiyeköy, Fulya).</li>
  <li>\(N = \{4, \dots, 10\}\): Mevcut franchise bulunmayan mahalleler.</li>
</ul>

<p><b>Parametreler:</b></p>
<ul>
  <li>\(p_i\): \(i\) mahallesinin nüfusu (Tablo 1; toplam nüfus \(\sum_{i=1}^{10} p_i = 75217\)).</li>
  <li>\(d_{ij}\): \(i\) ile \(j\) mahalle merkezleri arasındaki mesafe (Tablo 2).</li>
  <li>\(K = 4\): Kurulacak ana bölge (franchise) sayısı.</li>
  <li>\(c^{\text{open}} = 10\): Yeni franchise açma maliyeti; \(c^{\text{close}} = 5\): Mevcut franchise kapama maliyeti.</li>
  <li>\(\bar{P}\): Ana bölge başına ortalama nüfus: \(\bar{P} = \frac{\sum_{i=1}^{10} p_i}{4} = 75217 / 4 = 18804.25\). (Denge aralığı: \([0.85\bar{P},\; 1.15\bar{P}] = [15983.61,\; 21624.89]\).)</li>
</ul>

<div class="warnbox"><b>Soru metnindeki ifade notu:</b> Metinde "between %85 and %115 of the average population of 10 sub-districts" yazılmıştır. 10 mahallenin ortalaması \(7521.7\)'dir; %115'i \(8649.96\) olur ve 4 bölgenin toplamı en fazla \(34599.82 \lt 75217\) kalacağından (hatta tek başına Harbiye \(11256 \gt 8649.96\)) model <b>infeasible</b> olur. Bölgeleme (districting) modellerinde denge sınırı 4 ana bölgenin ortalama nüfusu \(\bar{P} = 18804.25\) üzerinden alınır; sınavda bu durum ayrıca belirtilmelidir.</div>

<p><b>Karar Değişkenleri:</b></p>
<ul>
  <li>\(y_j \in \{0, 1\}\): \(j \in I\) mahallesinde bir franchise (bölge merkezi) bulunursa \(1\), bulunmazsa \(0\).</li>
  <li>\(x_{ij} \in \{0, 1\}\): \(i \in I\) mahallesi, merkezi \(j \in I\) olan bölgeye atanırsa \(1\), aksi halde \(0\).</li>
</ul>

<h4>(b) MIP Formülasyonu</h4>
\[\begin{aligned}
\min\ Z &= \sum_{i=1}^{10} \sum_{j=1}^{10} d_{ij} x_{ij} + 10 \sum_{j=4}^{10} y_j + 5 \sum_{j=1}^{3} (1 - y_j) \\
\text{s.t.}\quad
&\sum_{j=1}^{10} y_j = 4 && \text{(Tam 4 ana bölge merkezi)} \\
&\sum_{j=1}^{10} x_{ij} = 1 \qquad \forall\, i \in I && \text{(Her mahalle tam 1 bölgeye atanır)} \\
&x_{ij} \le y_j \qquad \forall\, i, j \in I && \text{(Yalnızca açık merkeze atama)} \\
&x_{jj} = y_j \qquad \forall\, j \in I && \text{(Merkez kendi bölgesine dahildir)} \\
&0.85 \bar{P}\, y_j \le \sum_{i=1}^{10} p_i x_{ij} \le 1.15 \bar{P}\, y_j \qquad \forall\, j \in I && \text{(Nüfus / iş yükü dengesi)} \\
&x_{ij}, y_j \in \{0, 1\} \qquad \forall\, i, j \in I
\end{aligned}\]
<p><i>Not:</i> Soru metninde mesafe ile açma/kapama maliyetleri aynı amaçta doğrudan toplanmıştır; ayrıca her \(y_j\) açma/kapama terimi \(j \in E\) ve \(j \in N\) üzerinden tek doğrusal ifadeyle modellendiği için ek ikili değişkene ihtiyaç yoktur (tüm değişkenler \(0\)-\(1\) olduğundan saf 0-1 IP, özel bir MIP durumudur).</p>`,
  },

  {
    n: 112,
    topic: 'ip-form',
    ref: ['1.6'],
    title: 'Set Partitioning – Kendi Problemini Kurma (Model)',
    q: String.raw`<p>Ask yourself a Set Partitioning problem question. Formulate an IP model for your problem.</p>`,
    sol: String.raw`<h4>1. Problem Senaryosu (Örnek Hikâye)</h4>
<p>Bölgesel bir havayolu şirketinin günlük 4 uçuş ayağı (\(U_1, U_2, U_3, U_4\)) vardır. Bu uçuşları gerçekleştirmek için 6 aday ekip rotasyonu (crew pairing, \(R_1,\dots,R_6\)) oluşturulmuştur. Her uçuş ayağının <b>tam olarak bir</b> seçilen ekip rotasyonu tarafından kapsanması (hiçbir uçuşun açıkta kalmaması ve aynı uçuşa iki ekip atanmaması) şartıyla toplam ekip maliyetini (bin TL) minimize etmek istiyoruz:</p>
<table>
  <tr><th>Rotasyon</th><th>Kapsadığı Uçuşlar</th><th>Maliyet (bin TL)</th></tr>
  <tr><td>\(R_1\) (\(x_1\))</td><td>\(\{U_1, U_2\}\)</td><td>12</td></tr>
  <tr><td>\(R_2\) (\(x_2\))</td><td>\(\{U_1, U_3\}\)</td><td>14</td></tr>
  <tr><td>\(R_3\) (\(x_3\))</td><td>\(\{U_2, U_4\}\)</td><td>13</td></tr>
  <tr><td>\(R_4\) (\(x_4\))</td><td>\(\{U_3, U_4\}\)</td><td>11</td></tr>
  <tr><td>\(R_5\) (\(x_5\))</td><td>\(\{U_1, U_2, U_3\}\)</td><td>20</td></tr>
  <tr><td>\(R_6\) (\(x_6\))</td><td>\(\{U_4\}\)</td><td>8</td></tr>
</table>

<h4>2. Karar Değişkenleri</h4>
<p>\(x_j = 1\) eğer \(R_j\) rotasyonu seçilirse, \(0\) aksi halde (\(j = 1, \dots, 6\)).</p>

<h4>3. IP Modeli</h4>
\[\begin{aligned}
\min\ z &= 12x_1 + 14x_2 + 13x_3 + 11x_4 + 20x_5 + 8x_6 \\
\text{s.t.}\quad
x_1 + x_2 + x_5 &= 1 && \text{(Uçuş } U_1 \text{)} \\
x_1 + x_3 + x_5 &= 1 && \text{(Uçuş } U_2 \text{)} \\
x_2 + x_4 + x_5 &= 1 && \text{(Uçuş } U_3 \text{)} \\
x_3 + x_4 + x_6 &= 1 && \text{(Uçuş } U_4 \text{)} \\
x_j &\in \{0, 1\} && (j = 1, \dots, 6)
\end{aligned}\]
<p>(Bu örnekte optimal çözüm \(x_1 = x_4 = 1\) ile toplam maliyet \(12 + 11 = 23\) bin TL'dir; \(\{U_1,U_2\}\) ve \(\{U_3,U_4\}\) kümeleri uçuşları ayrık biçimde tam böler.)</p>

<div class="box"><b>Puanlama beklentisi (Sınavda hoca ne arar?):</b>
<ul>
  <li><b>Binary değişkenler:</b> Her aday alt küme (rota, ekip, bölge vb.) için \(x_j \in \{0,1\}\).</li>
  <li><b>Set partitioning kısıtları:</b> Evrensel kümedeki her eleman için <b>eşitlik</b> kısıtı: \(\sum_{j \in J_i} x_j = 1\) (ne \(\ge 1\) covering ne de \(\le 1\) packing).</li>
  <li><b>Amaç fonksiyonu:</b> Genellikle maliyet minimizasyonu (veya kâr maksimizasyonu) ve \(x_j \in \{0,1\}\) işaret kısıtları.</li>
</ul></div>`,
  },

  {
    n: 117,
    topic: 'ip-form',
    ref: [],
    title: 'Ev Taşıma (Kutu ve Kamyon) – İki Aşamalı Bin Packing IP',
    q: String.raw`<p>You are planning on moving to a new house. You need to move \(n\) items of size \(a_j\), \(j=1,2,\dots,n\). You have bought \(m\) boxes (box \(i\) has size \(b_i\), \(i=1,2,\dots,m\)). You need to rent a truck that will help fit all your items in it. There are two sizes of trucks to choose from: the smaller truck has a size of \(Q_1\) and the larger truck has a size more than \(Q_1\). Since the rent of the smaller truck is cheaper, you would like to rent the smaller truck if the move is possible with it. Formulate an integer (or mixed integer) programming problem in order to decide whether the move is possible with a single trip of the smaller truck. Note that you can put multiple items in the same box and size is the only criterion determining if an item can be put into a box.</p>`,
    sol: String.raw`<h4>1. Problem Mantığı</h4>
<p>Taşınmanın tek seferde küçük kamyonla mümkün olup olmadığını belirlemek için iki düzeyli bir yerleştirme (packing) kararı verilir:</p>
<ol>
  <li>Her eşya \(j\) bir kutuya konmalıdır; bir kutuya birden fazla eşya sığabilir, yeter ki o kutudaki eşyaların toplam hacmi kutu boyutunu (\(b_i\)) aşmasın.</li>
  <li>İçine eşya konulan her kutu kamyona yüklenir ve kamyonda kendi hacmi \(b_i\) kadar yer kaplar. Kullanılan kutuların toplam hacmi \(Q_1\)'i aşmamalıdır.</li>
</ol>

<h4>2. Karar Değişkenleri</h4>
<ul>
  <li>\(x_{ij} \in \{0, 1\}\): \(j\). eşya \(i\). kutuya konulursa \(1\), aksi halde \(0\) (\(i = 1,\dots,m;\; j = 1,\dots,n\)).</li>
  <li>\(y_i \in \{0, 1\}\): \(i\). kutu kullanılırsa (kamyona yüklenirse) \(1\), kullanılmazsa \(0\) (\(i = 1,\dots,m\)).</li>
</ul>

<h4>3. Binary IP Formülasyonu</h4>
\[\begin{aligned}
\min\ Z &= \sum_{i=1}^{m} b_i y_i \\
\text{s.t.}\quad
\sum_{i=1}^{m} x_{ij} &= 1 && \forall\, j = 1, \dots, n && \text{(Her eşya tam 1 kutuya konur)} \\
\sum_{j=1}^{n} a_j x_{ij} &\le b_i y_i && \forall\, i = 1, \dots, m && \text{(Kutu kapasitesi + kullanım şartı)} \\
\sum_{i=1}^{m} b_i y_i &\le Q_1 &&&& \text{(Küçük kamyon kapasitesi)} \\
x_{ij}, y_i &\in \{0, 1\} && \forall\, i, j
\end{aligned}\]

<div class="box"><b>Karar Kuralı:</b>
<ul>
  <li>Yukarıdaki IP <b>feasible</b> ise (bir optimal çözüm bulunursa), tüm eşyalar küçük kamyonla tek seferde taşınabilir \(\implies\) <b>küçük kamyon</b> kiralanır.</li>
  <li>Model <b>infeasible</b> çıkarsa, küçük kamyon tek seferde yetmez \(\implies\) <b>büyük kamyon</b> kiralanmalıdır.</li>
</ul>
<p><i>Alternatif gösterim:</i> \(\sum_{i=1}^m b_i y_i \le Q_1\) kısıtını koymadan \(\min Z = \sum_{i=1}^m b_i y_i\) çözülüp \(Z^* \le Q_1\) olup olmadığı da kontrol edilebilir; ya da büyük kamyonu temsil eden bir \(w \in \{0,1\}\) değişkeni ile \(\sum_{i=1}^m b_i y_i \le Q_1 + M w\) yazılıp \(\min w\) kurulabilir (\(w^* = 0 \iff\) küçük kamyon yeter).</p></div>`,
  },
]);
