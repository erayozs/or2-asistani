/* Çıkmış sorular – batch 01: IP Formülasyonu (1, 2, 3, 4, 7, 27, 28, 29, 38, 39, 44, 54, 55) */
OR.addExam([
  /* ====================================================================== Q1 */
  {
    n: 1,
    topic: 'ip-form',
    ref: ['1.0'],
    title: 'LP Varsayımları ve IP',
    q: String.raw`<p>Which assumptions of LP are satisfied in IP, which of them are not satisfied? (Only give the names of assumptions. No comment please!)</p>`,
    ans: String.raw`<b>Satisfied:</b> Proportionality, Additivity, Certainty &nbsp;|&nbsp; <b>Not satisfied:</b> Divisibility`,
    sol: String.raw`<h4>1. Sınavda yazılacak kısa cevap</h4>
<div class="box">
  <p><b>Satisfied in IP:</b> Proportionality, Additivity, Certainty</p>
  <p><b>Not satisfied in IP:</b> Divisibility</p>
</div>
<h4>2. Nedenleri (çalışma notu)</h4>
<p>Linear Programming (LP) modellerinin dört temel varsayımı vardır:</p>
<ul>
  <li><b>Proportionality (Orantılılık) — Sağlanır:</b> Hem amaç fonksiyonu hem de kısıtların sol tarafı karar değişkenleriyle hâlâ doğrusaldır (ör. \(c_j x_j\), \(a_{ij} x_j\)).</li>
  <li><b>Additivity (Toplanabilirlik) — Sağlanır:</b> Her bir değişkenin amaç fonksiyonuna ve kaynak kullanımına katkıları toplanarak toplam etkiyi verir; değişkenler arası çapraz çarpım terimleri yoktur.</li>
  <li><b>Certainty (Belirlilik) — Sağlanır:</b> Tüm model parametrelerinin (\(c_j, a_{ij}, b_i\)) kesin olarak bilindiği varsayılır (deterministik model).</li>
  <li><b>Divisibility (Bölünebilirlik) — Sağlanmaz:</b> LP'de karar değişkenlerinin kesirli (sürekli) değerler alabilmesine izin verilir. Integer Programming (IP) modellerinde ise değişkenlerin tamamı (pure IP) veya bir kısmı (mixed IP) tam sayı ya da 0–1 (binary) değerlerle sınırlandığından divisibility varsayımı bozulur.</li>
</ul>
<div class="warnbox"><b>Sınav tuzağı:</b> Soru özellikle <i>"(Only give the names of assumptions. No comment please!)"</i> diye uyardığı için sınav kâğıdına uzun açıklama ekleme; yalnızca sağlanan üç varsayımın ve sağlanmayan tek varsayımın (Divisibility) adlarını net biçimde yaz.</div>`,
  },

  /* ====================================================================== Q2 */
  {
    n: 2,
    topic: 'ip-form',
    ref: ['1.0'],
    title: 'Mixed Binary IP Örneği Yazma',
    q: String.raw`<p>Formulate a mixed binary IP having 2 decision variables and 2 constraints.</p>`,
    ans: String.raw`Örnek: \(\max\ z = 5x_1 - 20x_2\), s.t. \(2x_1 + x_2 \le 10\), \(x_1 - 5x_2 \le 0\), \(x_1 \ge 0\) (continuous), \(x_2 \in \{0, 1\}\) (binary).`,
    sol: String.raw`<h4>1. Tanım ve değerlendirme kriterleri</h4>
<p>Ders notlarına (Bölüm 1.0) göre bir <b>mixed binary IP</b> modelinde karar değişkenlerinin bir kısmı <b>binary</b> (\(0\) veya \(1\)), kalan kısmı ise <b>continuous</b> (integer koşulu olmayan sürekli) olmalıdır. Soru ayrıca tam olarak <b>2 karar değişkeni</b> ve <b>2 fonksiyonel kısıt</b> (işaret/binary kısıtları hariç) istemektedir:</p>
<ul>
  <li><b>Karar değişkenleri (2 adet):</b> \(x_1 \ge 0\) (continuous), \(x_2 \in \{0, 1\}\) (binary).</li>
  <li><b>Amaç fonksiyonu:</b> Doğrusal bir \(\max\) veya \(\min\) ifadesi.</li>
  <li><b>Kısıtlar (2 adet):</b> İki adet doğrusal fonksiyonel kısıt (\(\le, \ge\) veya \(=\)).</li>
</ul>
<h4>2. Örnek model (Fixed-charge yapısında)</h4>
\[\begin{aligned}
\max\ z &= 5x_1 - 20x_2 \\
\text{s.t.}\quad 2x_1 + x_2 &\le 10 \\
x_1 - 5x_2 &\le 0 \\
x_1 &\ge 0, \quad x_2 \in \{0, 1\}
\end{aligned}\]
<h4>3. Modelin kontrolü</h4>
<ul>
  <li><b>Mixed binary mi?</b> Evet: \(x_1\) üzerinde integer koşulu yoktur (continuous), \(x_2\) ise \(0\) veya \(1\) değerini alır (binary).</li>
  <li><b>Değişken ve kısıt sayısı:</b> 2 karar değişkeni (\(x_1, x_2\)) ve 2 fonksiyonel kısıt vardır.</li>
  <li><b>Feasible ve anlamlı mı?</b> \(x_2 = 0\) iken \(x_1 = 0\) ve \(z = 0\) olur. \(x_2 = 1\) iken \(x_1 \le 4.50\) (ilk kısıttan) ve \(x_1 \le 5\) (ikinci kısıttan) olduğundan optimum \(x_1 = 4.50,\ x_2 = 1,\ z = 2.50\) çıkar; \(x_1\)'in kesirli olması değişkenin gerçekten sürekli olduğunu gösterir.</li>
</ul>
<div class="warnbox"><b>Sınav tuzağı:</b> Her iki değişkeni de tam sayı veya binary yapmak (ör. \(x_1 \ge 0\text{ and integer}\)) modeli <b>pure IP</b> yapar, <i>mixed</i> olmaz! Ayrıca \(x_1 \ge 0\) ve \(x_2 \in \{0,1\}\) işaret/tür kısıtları soruda istenen 2 kısıttan sayılmaz.</div>`,
  },

  /* ====================================================================== Q3 */
  {
    n: 3,
    topic: 'ip-form',
    ref: [],
    title: 'IP Modelini LINDO Sözdizimiyle Yazma',
    q: String.raw`<p>Write a LINDO program that can solve the IP given below.</p>
\[\begin{aligned}
\max\ z &= 5x + 8y \\
\text{s.t.}\quad x + y &\le 12 \\
3x &\ge 9 \\
x &\ge 0 \text{ and integer};\quad y = 0 \text{ or } 1
\end{aligned}\]`,
    ans: String.raw`<code>MAX 5 X + 8 Y</code> / <code>SUBJECT TO</code> / <code>X + Y &lt;= 12</code> / <code>3 X &gt;= 9</code> / <code>END</code> / <code>GIN X</code> / <code>INT Y</code>`,
    sol: String.raw`<h4>1. LINDO programı</h4>
<pre>MAX 5 X + 8 Y
SUBJECT TO
X + Y &lt;= 12
3 X &gt;= 9
END
GIN X
INT Y</pre>
<h4>2. Sözdizimi kuralları ve açıklaması</h4>
<ul>
  <li><b>Amaç satırı:</b> <code>MAX</code> (veya <code>MIN</code>) ile başlar; <code>z =</code> yazılmaz ve katsayı ile değişken arasında <code>*</code> kullanılmaz.</li>
  <li><b>Kısıt bloğu:</b> <code>SUBJECT TO</code> (veya kısaca <code>ST</code>) satırıyla başlar, <code>END</code> satırıyla biter.</li>
  <li><b>Negatif olmama:</b> LINDO tüm değişkenleri varsayılan olarak \(\ge 0\) kabul eder; bu yüzden <code>X &gt;= 0</code> ayrıca yazılmaz.</li>
  <li><b>Tam sayı ve binary tanımları (<code>END</code> sonrasında):</b>
    <ul>
      <li><code>GIN X</code>: <b>General Integer</b> — \(x \ge 0\) ve tam sayı.</li>
      <li><code>INT Y</code>: <b>0–1 (Binary) Integer</b> — \(y \in \{0, 1\}\).</li>
    </ul>
  </li>
</ul>
<div class="box"><b>Kontrol (optimal çözüm):</b> \(y = 1\) seçilirse \(x \le 11\) ve \(x \ge 3\) olduğundan \(x^* = 11,\ y^* = 1\) ve \(z^* = 5(11) + 8(1) = 63\) bulunur.</div>
<div class="warnbox"><b>Sınav tuzağı (LINDO):</b> En sık yapılan iki hata: (1) <code>INT</code> ile <code>GIN</code>'i karıştırmak — LINDO'da <b><code>INT</code> 0–1 binary</b>, <b><code>GIN</code> genel tam sayı</b> demektir! (2) <code>GIN</code>/<code>INT</code> satırlarını <code>END</code>'den önce yazmak — bunların mutlaka <b><code>END</code> sonrasında</b> yer alması gerekir.</div>`,
  },

  /* ====================================================================== Q4 */
  {
    n: 4,
    topic: 'ip-form',
    ref: ['1.6'],
    title: 'Smalltown Fire Dept – Set Packing & Set Covering',
    q: String.raw`<p>The Smalltown Fire Department currently has seven conventional ladder companies and seven alarm boxes. The two closest ladder companies to each alarm box are given in the following table. The city council wants to maximize the number of conventional ladder companies that can be replaced with tower ladder companies. Unfortunately, political considerations dictate that a conventional company can be replaced only if, after replacement, at least one of the two closest companies to each alarm box is still a conventional company.</p>
<table>
  <tr><th>Alarm box</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th></tr>
  <tr><th>Two closest ladder companies</th><td>2,3</td><td>3,4</td><td>1,5</td><td>2,6</td><td>3,6</td><td>4,7</td><td>5,7</td></tr>
</table>
<ol type="a">
  <li>Formulate an IP that can be used to maximize the number of conventional companies that can be replaced by tower companies.</li>
  <li>Suppose \(y_k = 1\) if conventional company \(k\) is replaced. Show that if we let \(z_k = 1 - y_k\), the answer in part (a) is equivalent to a set-covering problem.</li>
</ol>`,
    ans: String.raw`(a) \(\max \sum_{k=1}^{7} y_k\) s.t. her alarm kutusu \((i,j)\) için \(y_i + y_j \le 1\) (set packing); (b) \(z_k = 1 - y_k\) ile \(\min \sum_{k=1}^{7} z_k\) s.t. \(z_i + z_j \ge 1\) (set covering). Optimum: en fazla 3 şirket değiştirilir (en az 4 geleneksel kalır).`,
    sol: String.raw`<h4>(a) Değiştirilecek şirket sayısını maksimize eden IP modeli</h4>
<p><b>Karar değişkenleri:</b> Her \(k = 1, 2, \dots, 7\) için</p>
\[y_k = \begin{cases} 1 & \text{eğer } k \text{ numaralı konvansiyonel şirket kule tipiyle değiştirilirse,} \\ 0 & \text{aksi halde (konvansiyonel kalırsa).} \end{cases}\]
<p><b>Kısıt mantığı:</b> Her alarm kutusuna en yakın iki şirketten <i>en az biri</i> konvansiyonel kalmalıdır; yani bu ikisi <b>aynı anda değiştirilemez</b> (en fazla biri değiştirilebilir: \(y_i + y_j \le 1\)).</p>
\[\begin{aligned}
\max\ Z &= y_1 + y_2 + y_3 + y_4 + y_5 + y_6 + y_7 \\
\text{s.t.}\quad y_2 + y_3 &\le 1 \quad \text{(Alarm box 1)} \\
y_3 + y_4 &\le 1 \quad \text{(Alarm box 2)} \\
y_1 + y_5 &\le 1 \quad \text{(Alarm box 3)} \\
y_2 + y_6 &\le 1 \quad \text{(Alarm box 4)} \\
y_3 + y_6 &\le 1 \quad \text{(Alarm box 5)} \\
y_4 + y_7 &\le 1 \quad \text{(Alarm box 6)} \\
y_5 + y_7 &\le 1 \quad \text{(Alarm box 7)} \\
y_k &\in \{0, 1\} \quad (k = 1, 2, \dots, 7)
\end{aligned}\]
<p>Bu haliyle (a) şıkkı bir <b>set packing</b> problemidir (her kısıt \(\le 1\) formunda).</p>

<h4>(b) \(z_k = 1 - y_k\) dönüşümü ile set-covering eşdeğerliği</h4>
<p>Her \(k = 1, \dots, 7\) için \(z_k = 1 - y_k\) tanımlayalım. Bu durumda \(y_k = 1 - z_k\) olur ve \(y_k \in \{0, 1\}\) olduğundan \(z_k \in \{0, 1\}\) olur:</p>
<ul>
  <li>\(z_k = 1\): \(k\) numaralı şirket <b>konvansiyonel olarak kalır</b> (\(y_k = 0\)).</li>
  <li>\(z_k = 0\): \(k\) numaralı şirket kule tipiyle değiştirilir (\(y_k = 1\)).</li>
</ul>
<p><b>1. Amaç fonksiyonunun dönüşümü:</b></p>
\[\max\ Z = \sum_{k=1}^{7} y_k = \sum_{k=1}^{7} (1 - z_k) = 7 - \sum_{k=1}^{7} z_k\]
<p>Sabit \(7\)'den bir toplamı çıkararak maksimize etmek, o toplamı <b>minimize etmeye</b> eşdeğerdir:</p>
\[\min\ Z' = z_1 + z_2 + z_3 + z_4 + z_5 + z_6 + z_7\]
<p><b>2. Kısıtların dönüşümü:</b> En yakın iki şirketi \(i\) ve \(j\) olan herhangi bir alarm kutusu için \(y_i = 1 - z_i\) ve \(y_j = 1 - z_j\) yerine konulursa:</p>
\[y_i + y_j \le 1 \iff (1 - z_i) + (1 - z_j) \le 1 \iff 2 - z_i - z_j \le 1 \iff z_i + z_j \ge 1\]
<p><b>3. Eşdeğer set-covering modeli:</b></p>
\[\begin{aligned}
\min\ Z' &= z_1 + z_2 + z_3 + z_4 + z_5 + z_6 + z_7 \\
\text{s.t.}\quad z_2 + z_3 &\ge 1 \quad \text{(Alarm box 1)} \\
z_3 + z_4 &\ge 1 \quad \text{(Alarm box 2)} \\
z_1 + z_5 &\ge 1 \quad \text{(Alarm box 3)} \\
z_2 + z_6 &\ge 1 \quad \text{(Alarm box 4)} \\
z_3 + z_6 &\ge 1 \quad \text{(Alarm box 5)} \\
z_4 + z_7 &\ge 1 \quad \text{(Alarm box 6)} \\
z_5 + z_7 &\ge 1 \quad \text{(Alarm box 7)} \\
z_k &\in \{0, 1\} \quad (k = 1, 2, \dots, 7)
\end{aligned}\]
<div class="box"><b>Sonuç:</b> Tüm kısıtlar \(\sum_{k \in S_r} z_k \ge 1\) (her alarm kutusu en az bir konvansiyonel şirketle kapsanmalı) yapısında, değişkenler binary ve amaç \(\min \sum z_k\) olduğundan model bir <b>set-covering problem</b>'dir (Bölüm 1.6). (Kontrol: en az \(Z'^* = 4\) konvansiyonel şirket kalır, dolayısıyla en fazla \(Z^* = 7 - 4 = 3\) şirket değiştirilebilir; ör. \(y_1 = y_2 = y_4 = 1\).)</div>`,
  },

  /* ====================================================================== Q7 */
  {
    n: 7,
    topic: 'ip-form',
    ref: ['1.3', '1.5'],
    title: 'Ford Otomobil Fabrikaları – Fixed Charge & Mantıksal Kısıt',
    q: String.raw`<p>Ford has four automobile plants. Each is capable of producing the Focus, Fusion, or Mondeo, but it can only produce one of these cars. The fixed cost of operating each plant for a year and the variable cost of producing a car of each type at each plant are given in the table given below.</p>
<table>
  <tr><th rowspan="2">Plant</th><th rowspan="2">Fixed cost<br>(million $)</th><th colspan="3">Variable Cost ($)</th></tr>
  <tr><th>Focus</th><th>Mondeo</th><th>Fusion</th></tr>
  <tr><td>1</td><td>7,000</td><td>12,000</td><td>16,000</td><td>9,000</td></tr>
  <tr><td>2</td><td>6,000</td><td>15,000</td><td>18,000</td><td>11,000</td></tr>
  <tr><td>3</td><td>4,000</td><td>17,000</td><td>19,000</td><td>12,000</td></tr>
  <tr><td>4</td><td>2,000</td><td>19,000</td><td>22,000</td><td>14,000</td></tr>
</table>
<p>Ford faces the following restrictions:</p>
<ol type="i">
  <li>Each plant can produce only one type of car</li>
  <li>The total production of each type of car must be at a single plant; that is, for example, if any Focuses are made at Plant 1, then all Focuses must be made there</li>
  <li>If plants 3 and 4 are used, then Plant 1 must also be used.</li>
</ol>
<p>Each year Ford must produce 500,000 of each type of car. Formulate (do not solve) an IP whose solution will tell Ford how to minimize the annual cost of producing cars.</p>`,
    ans: String.raw`Milyon $ cinsinden \(\min \sum_{i=1}^{4} F_i y_i + \sum_{i=1}^{4}\sum_{j=1}^{3} V_{ij} x_{ij}\); s.t. \(\sum_{j=1}^{3} x_{ij} = y_i\ (\forall i)\), \(\sum_{i=1}^{4} x_{ij} = 1\ (\forall j)\), \(y_3 + y_4 - y_1 \le 1\), \(x_{ij}, y_i \in \{0,1\}\).`,
    sol: String.raw`<h4>1. İndeksler, karar değişkenleri ve birim uyumu</h4>
<p>Fabrikalar \(i \in \{1, 2, 3, 4\}\) ve araç tipleri \(j \in \{1\text{ (Focus)},\ 2\text{ (Mondeo)},\ 3\text{ (Fusion)}\}\) olsun. (Tablodaki sütun sırasına dikkat: Focus, Mondeo, Fusion.)</p>
<p>Kısıt (ii) gereği her araç tipinin yıllık <b>500,000 adetlik</b> üretiminin <i>tamamı</i> tek bir fabrikada yapılacağından, üretim miktarı için ayrı sürekli değişken açmak gerekmez; doğrudan atama için binary değişkenler yeterlidir:</p>
<ul>
  <li>\(x_{ij} = 1\) eğer \(j\) tipi aracın tüm üretimi (500,000 adet) \(i\) fabrikasında yapılırsa, \(0\) aksi halde (\(i = 1,\dots,4;\ j = 1,2,3\)).</li>
  <li>\(y_i = 1\) eğer \(i\) fabrikası kullanılırsa (açılırsa), \(0\) aksi halde (\(i = 1, 2, 3, 4\)).</li>
</ul>
<p><b>Birim dönüşümü (tüm maliyetler milyon $ cinsinden):</b> Sabit maliyetler tabloda <i>milyon $</i> cinsinden verilmiştir (\(F_1 = 7000,\ F_2 = 6000,\ F_3 = 4000,\ F_4 = 2000\)). 500,000 araç (= \(0.5\) milyon araç) için yıllık değişken maliyet \(V_{ij} = 0.5 \times v_{ij}\) milyon $ olur:</p>
<table>
  <tr><th>Plant \(i\)</th><th>\(F_i\) (milyon $)</th><th>\(V_{i1}\) Focus</th><th>\(V_{i2}\) Mondeo</th><th>\(V_{i3}\) Fusion</th></tr>
  <tr><td>1</td><td>7000</td><td>6000</td><td>8000</td><td>4500</td></tr>
  <tr><td>2</td><td>6000</td><td>7500</td><td>9000</td><td>5500</td></tr>
  <tr><td>3</td><td>4000</td><td>8500</td><td>9500</td><td>6000</td></tr>
  <tr><td>4</td><td>2000</td><td>9500</td><td>11000</td><td>7000</td></tr>
</table>

<h4>2. Amaç fonksiyonu (milyon $ cinsinden toplam yıllık maliyet)</h4>
\[\begin{aligned}
\min\ z &= 7000y_1 + 6000y_2 + 4000y_3 + 2000y_4 \\
&\quad + 6000x_{11} + 8000x_{12} + 4500x_{13} \\
&\quad + 7500x_{21} + 9000x_{22} + 5500x_{23} \\
&\quad + 8500x_{31} + 9500x_{32} + 6000x_{33} \\
&\quad + 9500x_{41} + 11000x_{42} + 7000x_{43}
\end{aligned}\]

<h4>3. Kısıtlar</h4>
<ul>
  <li><b>Kısıt (i) ve Fixed-charge bağlantısı:</b> Her fabrika en fazla bir araç tipi üretebilir ve bir araç üretiyorsa o fabrika açılmış (\(y_i = 1\)) sayılır. Eşitlik olarak yazmak hem \(\sum_j x_{ij} \le 1\) koşulunu hem de "\(y_i = 1 \iff\) fabrika \(i\) kullanılıyor" tanımını tam olarak garanti eder:
  \[\begin{aligned}
  x_{11} + x_{12} + x_{13} &= y_1 \\
  x_{21} + x_{22} + x_{23} &= y_2 \\
  x_{31} + x_{32} + x_{33} &= y_3 \\
  x_{41} + x_{42} + x_{43} &= y_4
  \end{aligned}\]
  <small>(Not: \(\sum_{j=1}^{3} x_{ij} \le y_i\) de fixed-charge bağlantısı olarak sık kullanılır; ancak \(=\) yazmak bir fabrikanın üretim yapmadan yalnızca kısıt (iii)'ü sağlamak için kağıt üzerinde "kullanılıyor" gösterilmesini de engeller.)</small></li>
  <li><b>Kısıt (ii) ve talep (her araç tipi tam bir fabrikada üretilir):</b>
  \[\begin{aligned}
  x_{11} + x_{21} + x_{31} + x_{41} &= 1 \quad \text{(Focus)} \\
  x_{12} + x_{22} + x_{32} + x_{42} &= 1 \quad \text{(Mondeo)} \\
  x_{13} + x_{23} + x_{33} + x_{43} &= 1 \quad \text{(Fusion)}
  \end{aligned}\]</li>
  <li><b>Kısıt (iii) — Mantıksal / If-then koşulu:</b> "3 ve 4 numaralı fabrikalar birlikte kullanılırsa, 1 numaralı fabrika da kullanılmalıdır" (\(y_3 = 1 \text{ ve } y_4 = 1 \implies y_1 = 1\)):
  \[y_3 + y_4 - 1 \le y_1 \quad \Longleftrightarrow \quad y_3 + y_4 - y_1 \le 1\]
  <small>Doğrulama: \(y_3 = y_4 = 1\) iken \(2 - y_1 \le 1 \implies y_1 = 1\); diğer tüm \((y_3, y_4)\) durumlarında \(y_3 + y_4 \le 1\) olduğundan \(y_1 \in \{0, 1\}\) serbest kalır.</small></li>
  <li><b>Binary kısıtlar:</b>
  \[x_{ij} \in \{0, 1\} \quad (i = 1,\dots,4;\ j = 1,2,3), \qquad y_i \in \{0, 1\} \quad (i = 1,\dots,4)\]</li>
</ul>
<div class="warnbox"><b>Sınav tuzakları:</b>
<ul>
  <li><b>Birim hatası:</b> Fixed cost <i>milyon $</i>, variable cost ise <i>araç başına $</i> cinsindendir. \(500{,}000 \times 12{,}000 = 6{,}000\text{ milyon \$}\) çevrimini yapmadan \(7000y_1 + 12000x_{11}\) yazmak birimleri karıştırır!</li>
  <li><b>Kısıt (iii) yönü:</b> "3 <b>ve</b> 4 kullanılırsa 1 kullanılmalı" koşulu \(y_3 + y_4 \le 2y_1\) <b>değildir</b>! Çünkü \(y_3 + y_4 \le 2y_1\), yalnızca 3 <i>veya</i> 4 tek başına kullanıldığında bile 1'i zorunlu kılar. Doğrusu \(y_3 + y_4 - 1 \le y_1\)'dir.</li>
</ul></div>`,
  },

  /* ====================================================================== Q27 */
  {
    n: 27,
    topic: 'ip-form',
    ref: ['1.6'],
    title: 'Father Domino – Kapsama ve Kâr Maksimizasyonu',
    q: String.raw`<p>The Father Domino Company sells copying machines. A major factor in making a sale is Domino's quick service. Domino sells copiers in six cities: Boston, New York, Philadelphia, Washington, Providence, and Atlantic City. The annual sales of copiers projected depend on whether a service representative is within 150 miles of a city (see table).</p>
<table>
  <tr><th rowspan="2">Representative Within 150 Miles?</th><th colspan="6">Sales</th></tr>
  <tr><th>Boston</th><th>New York</th><th>Philadelphia</th><th>Washington</th><th>Providence</th><th>Atlantic City</th></tr>
  <tr><td>Yes</td><td>700</td><td>1000</td><td>900</td><td>800</td><td>400</td><td>450</td></tr>
  <tr><td>No</td><td>500</td><td>750</td><td>700</td><td>450</td><td>200</td><td>300</td></tr>
</table>
<p>Each copier costs $500 to produce and sells for $1000. The annual cost per service representative is $80000. Domino must determine in which of its markets to base a service representative. Only Boston, New York, Philadelphia, and Washington are under consideration as bases for service representative. The distance (in miles) between the cities is shown in the second table. Formulate an IP that will help Domino maximize annual profits.</p>
<table>
  <tr><th></th><th>Boston</th><th>New York</th><th>Philadelphia</th><th>Washington</th></tr>
  <tr><th>Boston</th><td>0</td><td>222</td><td>310</td><td>441</td></tr>
  <tr><th>New York</th><td>222</td><td>0</td><td>89</td><td>241</td></tr>
  <tr><th>Philadelphia</th><td>310</td><td>89</td><td>0</td><td>146</td></tr>
  <tr><th>Washington</th><td>441</td><td>241</td><td>146</td><td>0</td></tr>
  <tr><th>Providence</th><td>47</td><td>186</td><td>255</td><td>376</td></tr>
  <tr><th>Atlantic City</th><td>350</td><td>123</td><td>82</td><td>178</td></tr>
</table>`,
    ans: String.raw`\(\max\ z = 1450000 + 100000y_1 + 125000y_2 + 100000y_3 + 175000y_4 + 100000y_5 + 75000y_6 - 80000(x_1+x_2+x_3+x_4)\); s.t. \(y_1 \le x_1,\ y_2 \le x_2+x_3,\ y_3 \le x_2+x_3+x_4,\ y_4 \le x_3+x_4,\ y_5 \le x_1,\ y_6 \le x_2+x_3\), tüm \(x_j, y_i \in \{0,1\}\).`,
    sol: String.raw`<h4>1. Karar değişkenleri</h4>
<p>Temsilci yerleştirilebilecek <b>4 aday üs</b> vardır: \(1=\text{Boston},\ 2=\text{New York},\ 3=\text{Philadelphia},\ 4=\text{Washington}\).</p>
\[x_j = \begin{cases} 1 & \text{eğer } j \text{ şehrine servis temsilcisi yerleştirilirse,} \\ 0 & \text{aksi halde} \end{cases} \quad (j = 1, 2, 3, 4)\]
<p>Satış yapılan <b>6 pazar (şehir)</b> vardır: \(1=\text{Boston},\ 2=\text{New York},\ 3=\text{Philadelphia},\ 4=\text{Washington},\ 5=\text{Providence},\ 6=\text{Atlantic City}\).</p>
\[y_i = \begin{cases} 1 & \text{eğer } i \text{ şehrinin 150 mil içinde en az bir temsilci varsa,} \\ 0 & \text{aksi halde} \end{cases} \quad (i = 1, \dots, 6)\]

<h4>2. Kapsama kümeleri (\(\le 150\) mil) ve ek kâr hesabı</h4>
<p>Her fotokopi makinesinden elde edilen birim kâr \(\$1000 - \$500 = \$500\)'dır. Bir şehirde 150 mil içinde temsilci yoksa taban satış \(S_i^{\text{no}}\) kadar, varsa fazladan \(\Delta S_i = S_i^{\text{yes}} - S_i^{\text{no}}\) adet satış yapılır:</p>
<table>
  <tr><th>Şehir \(i\)</th><th>150 mil içindeki aday üsler</th><th>Taban satış (\(S_i^{\text{no}}\))</th><th>Ek satış (\(\Delta S_i\))</th><th>Ek kâr (\(500\,\Delta S_i\), $)</th></tr>
  <tr><td>1. Boston</td><td>Boston (\(x_1\)) — 0 mil</td><td>500</td><td>200</td><td>100,000</td></tr>
  <tr><td>2. New York</td><td>NY (\(x_2\): 0), Phil (\(x_3\): 89)</td><td>750</td><td>250</td><td>125,000</td></tr>
  <tr><td>3. Philadelphia</td><td>NY (\(x_2\): 89), Phil (\(x_3\): 0), Wash (\(x_4\): 146)</td><td>700</td><td>200</td><td>100,000</td></tr>
  <tr><td>4. Washington</td><td>Phil (\(x_3\): 146), Wash (\(x_4\): 0)</td><td>450</td><td>350</td><td>175,000</td></tr>
  <tr><td>5. Providence</td><td>Boston (\(x_1\): 47)</td><td>200</td><td>200</td><td>100,000</td></tr>
  <tr><td>6. Atlantic City</td><td>NY (\(x_2\): 123), Phil (\(x_3\): 82)</td><td>300</td><td>150</td><td>75,000</td></tr>
</table>
<p>Hiç temsilci olmasa bile elde edilen taban kâr: \((500+750+700+450+200+300) \times \$500 = 2900 \times \$500 = \$1{,}450{,}000\).</p>

<h4>3. IP modeli (yıllık kârı $ cinsinden maksimize etme)</h4>
\[\begin{aligned}
\max\ z &= 1{,}450{,}000 + 100{,}000y_1 + 125{,}000y_2 + 100{,}000y_3 + 175{,}000y_4 + 100{,}000y_5 + 75{,}000y_6 \\
&\quad - 80{,}000(x_1 + x_2 + x_3 + x_4) \\
\text{s.t.}\quad y_1 &\le x_1 \qquad\qquad\quad\ \text{(Boston)} \\
y_2 &\le x_2 + x_3 \qquad\quad \text{(New York)} \\
y_3 &\le x_2 + x_3 + x_4 \quad \text{(Philadelphia)} \\
y_4 &\le x_3 + x_4 \qquad\quad \text{(Washington)} \\
y_5 &\le x_1 \qquad\qquad\quad\ \text{(Providence)} \\
y_6 &\le x_2 + x_3 \qquad\quad \text{(Atlantic City)} \\
x_j &\in \{0, 1\} \quad (j = 1, 2, 3, 4) \\
y_i &\in \{0, 1\} \quad (i = 1, 2, 3, 4, 5, 6)
\end{aligned}\]
<p><b>Kısıtların neden yeterli olduğu:</b> Amaç maksimizasyon ve her \(y_i\)'nin katsayısı pozitif olduğundan, bir şehrin 150 mil yakınında en az bir temsilci varsa (\(\sum x_j \ge 1\)) model kârı artırmak için otomatik olarak \(y_i = 1\) seçer. Hiç temsilci yoksa (\(\sum x_j = 0\)) kısıt \(y_i \le 0 \implies y_i = 0\) olmasını zorunlu kılar.</p>
<div class="box"><b>Kontrol (optimal karar):</b> Yalnızca Boston (\(x_1 = 1\)) ve Philadelphia'ya (\(x_3 = 1\)) temsilci yerleştirildiğinde <b>6 şehrin tamamı</b> kapsanır (\(y_1 = \dots = y_6 = 1\)) ve maksimum yıllık kâr \(1{,}450{,}000 + 675{,}000 - 160{,}000 = \$1{,}965{,}000\) olur.</div>
<div class="warnbox"><b>Sınav tuzağı:</b> Bu klasik set covering'den farklıdır (<i>maximal covering / profit-maximizing covering</i>): her şehrin mutlaka kapsanması zorunlu değildir (\(\ge 1\) yazılmaz!). Kapsama kâr getiriyorsa \(y_i = 1\) seçilir. Ayrıca Providence ve Atlantic City için \(x_5, x_6\) tanımlanmaz çünkü yalnızca ilk 4 şehir aday üstür.</div>`,
  },

  /* ====================================================================== Q28 */
  {
    n: 28,
    topic: 'ip-form',
    ref: ['1.3'],
    title: 'Fenerium – Fixed Charge Üretim Modeli',
    q: String.raw`<p>Fenerium can sell product 1 at a profit of 20 YTL/unit and product 2 at a profit of 50 YTL/unit. Three units of raw material are needed to manufacture 1 unit of product 1, and 6 units of raw material are needed to manufacture 1 unit of product 2. A total of 120 units of raw material are available. If any of product 1 is produced, a set up cost of $10 is incurred, and if any of product 2 is produced, a set up cost of $20 is incurred. Formulate an IP to maximize profits.</p>`,
    ans: String.raw`\(\max\ z = 20x_1 + 50x_2 - 10y_1 - 20y_2\); s.t. \(3x_1 + 6x_2 \le 120\), \(x_1 \le 40y_1\), \(x_2 \le 20y_2\), \(x_1, x_2 \ge 0\) integer, \(y_1, y_2 \in \{0,1\}\).`,
    sol: String.raw`<h4>1. Karar değişkenleri</h4>
<ul>
  <li>\(x_1\): üretilen ürün 1 miktarı (adet),</li>
  <li>\(x_2\): üretilen ürün 2 miktarı (adet),</li>
  <li>\(y_i = 1\) eğer ürün \(i\)'den herhangi bir miktar üretilirse (\(x_i > 0\)), \(0\) aksi halde (\(i = 1, 2\)).</li>
</ul>
<p><small><b>Birim notu:</b> Sınav metninde birim kârlar <i>YTL</i>, hazırlık (set up) maliyetleri ise <i>$</i> olarak yazılmıştır (ders kitabı örneğinin uyarlanmasından kalan yazım tutarsızlığı). Aynı para birimi varsayımıyla (10 ve 20 birim) formüle edilir; sınavda bu varsayımı bir cümleyle belirtmek yeterlidir.</small></p>

<h4>2. Sıkı \(M_i\) üst sınırlarının bulunması (Bölüm 1.3)</h4>
<p>Hammadde kısıtı \(3x_1 + 6x_2 \le 120\)'dir. Her bir ürün için tek başına üretilebilecek maksimum miktar:</p>
<ul>
  <li>Ürün 1 için (\(x_2 = 0\)): \(3x_1 \le 120 \implies x_1 \le 40 \implies M_1 = 40\).</li>
  <li>Ürün 2 için (\(x_1 = 0\)): \(6x_2 \le 120 \implies x_2 \le 20 \implies M_2 = 20\).</li>
</ul>
<p>Bu \(M_i\) değerleri \(x_i \le M_i y_i\) kısıtında kullanıldığında \(x_i > 0\) olması \(y_i = 1\)'i zorunlu kılar, fakat \(y_i = 1\) iken \(x_i\)'ye gereksiz ek bir üst sınır getirmez.</p>

<h4>3. IP modeli</h4>
\[\begin{aligned}
\max\ z &= 20x_1 + 50x_2 - 10y_1 - 20y_2 \\
\text{s.t.}\quad 3x_1 + 6x_2 &\le 120 \quad \text{(hammadde kısıtı)} \\
x_1 &\le 40y_1 \quad \text{(ürün 1 fixed-charge bağlantısı)} \\
x_2 &\le 20y_2 \quad \text{(ürün 2 fixed-charge bağlantısı)} \\
x_1, x_2 &\ge 0 \text{ and integer} \\
y_1, y_2 &\in \{0, 1\}
\end{aligned}\]
<div class="box"><b>Kontrol (optimal çözüm):</b> Ürün 2'nin hammadde birimi başına kârı daha yüksek olduğundan (\(50/6 = 8.33 > 20/3 = 6.67\)) tüm hammadde ürün 2'ye ayrılır: \(x_1^* = 0,\ x_2^* = 20,\ y_1^* = 0,\ y_2^* = 1 \implies z^* = 50(20) - 20 = 980\).</div>
<div class="warnbox"><b>Sınav tuzağı:</b> \(x_i \le M_i y_i\) bağlantı kısıtlarını unutursan, model kârı maksimize etmek için \(y_1 = y_2 = 0\) seçer ve sabit maliyeti hiç ödemeden üretim yapar. Ayrıca \(M_i\) çok küçük seçilirse (ör. \(M_1 = 10\)) olurlu çözümler dışlanmış olur.</div>`,
  },

  /* ====================================================================== Q29 */
  {
    n: 29,
    topic: 'ip-form',
    ref: ['1.4'],
    title: '4 Kısıttan En Az 2’si Sağlanmalı (Either-Or)',
    q: String.raw`<p>Suppose that a mathematical model fits linear programming except for the restrictions that at least two of the following four inequalities holds:</p>
\[\begin{aligned}
5x_1 + 3x_2 + 3x_3 - x_4 &\le 10 \\
2x_1 + 5x_2 - x_3 + 3x_4 &\le 10 \\
-x_1 + 3x_2 + 5x_3 + 3x_4 &\le 10 \\
3x_1 - x_2 + 3x_3 + 5x_4 &\le 7
\end{aligned}\]
<p>Show how to reformulate these restrictions to fit a Mixed Integer Programming model</p>`,
    ans: String.raw`4 binary \(y_i \in \{0,1\}\) ve büyük \(M\) ile her kısıtın sağ tarafına \(+ M y_i\) eklenir (\(b_i + M y_i\)) ve \(y_1 + y_2 + y_3 + y_4 \le 2\) kısıtı konur.`,
    sol: String.raw`<h4>1. Genelleştirilmiş Either-Or mantığı (Bölüm 1.4)</h4>
<p>Ders notlarındaki \(f(x) \le M y\) yaklaşımını 4 kısıttan <b>en az 2'sinin</b> sağlanması durumuna (\(m = 4\) kısıttan en az \(k = 2\) tanesi) genelleyelim.</p>
<p>Her eşitsizlik \(i = 1, 2, 3, 4\) için bir binary değişken \(y_i \in \{0, 1\}\) tanımlayalım:</p>
<ul>
  <li>\(y_i = 0 \implies i\). eşitsizlik <b>aktif (zorunlu)</b> olur, yani aynen sağlanmalıdır.</li>
  <li>\(y_i = 1 \implies i\). eşitsizliğin sağ tarafına yeterince büyük pozitif bir \(M\) eklenir ve kısıt <b>gevşetilir (pasif)</b>.</li>
</ul>
<p>4 kısıttan <b>en az 2'sinin</b> sağlanması, <b>en fazla \(4 - 2 = 2\) tanesinin</b> gevşetilebilmesi (\(y_i = 1\)) demektir: \(y_1 + y_2 + y_3 + y_4 \le 2\).</p>

<h4>2. Mixed Integer Programming (MIP) formülasyonu</h4>
\[\begin{aligned}
5x_1 + 3x_2 + 3x_3 - x_4 &\le 10 + M y_1 \\
2x_1 + 5x_2 - x_3 + 3x_4 &\le 10 + M y_2 \\
-x_1 + 3x_2 + 5x_3 + 3x_4 &\le 10 + M y_3 \\
3x_1 - x_2 + 3x_3 + 5x_4 &\le 7 + M y_4 \\
y_1 + y_2 + y_3 + y_4 &\le 2 \\
y_1, y_2, y_3, y_4 &\in \{0, 1\}
\end{aligned}\]
<p>Burada \(M\), modelin diğer kısıtlarını sağlayan tüm olurlu \(x\) değerleri için \(y_i = 1\) olduğunda ilgili eşitsizliği otomatik olarak doğru kılacak kadar büyük bir pozitif sabittir.</p>
<p><small><b>Eşdeğer alternatif yazım:</b> Eğer \(z_i = 1\) "$i$. kısıt sağlansın" şeklinde tanımlanırsa (\(z_i = 1 - y_i\)), sağ taraflar \(b_i + M(1 - z_i)\) ve toplam kısıtı \(z_1 + z_2 + z_3 + z_4 \ge 2\) olarak yazılır. İki formülasyon birebir eşdeğerdir.</small></p>
<div class="warnbox"><b>Sınav tuzağı:</b> Toplam kısıtının yönüne dikkat! \(y_i = 0\) aktif kısıtı gösteriyorsa <b>en fazla 2 kısıt pasif</b> olabilir \(\implies \sum y_i \le 2\). Yanlışlıkla \(\sum y_i \ge 2\) yazmak "en az 2 kısıt gevşetilsin" anlamına gelir ve istenenin tam tersidir!</div>`,
  },

  /* ====================================================================== Q38 */
  {
    n: 38,
    topic: 'ip-form',
    ref: [],
    fig: 'assets/exams/q038.png',
    title: 'Sudoku Bulmacasının 0-1 IP Formülasyonu',
    q: String.raw`<p><b>Information for question 38 — Sudoku</b></p>
<p>The Sudoku puzzle was invented in Indianapolis in 1979 but reached widespread international popularity just in 2005 after being launched at the end of 2004 by one of the leading British newspapers, "The Times". Sudoku can be described as a logic-based placement puzzle. The aim of the classic version of the puzzle is to enter a numerical digit from 1 through 9 in each cell of a \(9\times 9\) grid made up of \(3\times 3\) blocks, starting with various digits given in some cells; each row, column, and block must contain only one instance of each numeral. Below are reported a classic Sudoku proper puzzle and the corresponding solution.</p>
<p>Given any initial grid where some elements have already been filled by digits, please express an IP formulation of a Sudoku puzzle.</p>`,
    ans: String.raw`\(x_{ijk} \in \{0,1\}\) (\(i,j,k \in \{1,\dots,9\}\)); yapay amaç \(\min 0\); 4 grup set-partitioning kısıtı (hücre, satır, sütun, \(3\times 3\) blok \(= 1\)) ve başlangıç hücreleri için \(x_{ijk} = 1\).`,
    sol: String.raw`<h4>1. İndeksler ve karar değişkenleri</h4>
<p>Satır \(i \in \{1, \dots, 9\}\), sütun \(j \in \{1, \dots, 9\}\) ve rakam \(k \in \{1, \dots, 9\}\) olmak üzere \(9 \times 9 \times 9 = 729\) adet binary değişken tanımlayalım:</p>
\[x_{ijk} = \begin{cases} 1 & \text{eğer } (i, j) \text{ hücresine } k \text{ rakamı yazılırsa,} \\ 0 & \text{aksi halde.} \end{cases}\]
<p>Başlangıç tablosunda önceden doldurulmuş hücrelerin kümesini \(F = \{(i, j, k) : (i, j)\text{ hücresinde başlangıçta } k \text{ rakamı verilmiş}\}\) ile gösterelim (örneğin şekildeki ilk satır için \((1,5,6),\ (1,7,1),\ (1,8,7),\ (1,9,3) \in F\)).</p>

<h4>2. Amaç fonksiyonu</h4>
<p>Sudoku bir <b>feasibility problem</b>'dir (amaç maliyet/kâr optimize etmek değil, tüm kuralları sağlayan tek olurlu çözümü bulmaktır). Bu nedenle herhangi bir sabit (yapay) amaç fonksiyonu yazılabilir:</p>
\[\min\ z = 0 \qquad (\text{veya } \max\ z = 0)\]

<h4>3. Kısıtlar (4 grup set-partitioning + başlangıç değerleri)</h4>
<ol>
  <li><b>Hücre kısıtı</b> — Her \((i, j)\) hücresine tam olarak bir rakam yazılmalıdır (81 kısıt):
  \[\sum_{k=1}^{9} x_{ijk} = 1 \qquad \forall i \in \{1, \dots, 9\},\ \forall j \in \{1, \dots, 9\}\]</li>
  <li><b>Satır kısıtı</b> — Her \(i\) satırında her \(k\) rakamı tam olarak bir kez bulunmalıdır (81 kısıt):
  \[\sum_{j=1}^{9} x_{ijk} = 1 \qquad \forall i \in \{1, \dots, 9\},\ \forall k \in \{1, \dots, 9\}\]</li>
  <li><b>Sütun kısıtı</b> — Her \(j\) sütununda her \(k\) rakamı tam olarak bir kez bulunmalıdır (81 kısıt):
  \[\sum_{i=1}^{9} x_{ijk} = 1 \qquad \forall j \in \{1, \dots, 9\},\ \forall k \in \{1, \dots, 9\}\]</li>
  <li><b>\(3\times 3\) Blok kısıtı</b> — Her \(3\times 3\) alt blokta her \(k\) rakamı tam olarak bir kez bulunmalıdır (81 kısıt):
  \[\sum_{i=3p+1}^{3p+3} \sum_{j=3q+1}^{3q+3} x_{ijk} = 1 \qquad \forall p \in \{0, 1, 2\},\ \forall q \in \{0, 1, 2\},\ \forall k \in \{1, \dots, 9\}\]</li>
  <li><b>Başlangıç (verilen) hücreler kısıtı:</b>
  \[x_{ijk} = 1 \qquad \forall (i, j, k) \in F\]</li>
  <li><b>Binary kısıtlar:</b>
  \[x_{ijk} \in \{0, 1\} \qquad \forall i, j, k \in \{1, \dots, 9\}\]</li>
</ol>
<div class="warnbox"><b>Sınav tuzağı:</b> Değişkeni \(x_{ij} \in \{1, \dots, 9\}\) (hücredeki rakamın kendisi) şeklinde tanımlamak cazip görünse de, "her satırda tüm rakamlar farklı olsun" koşulu doğrusal kısıtlarla yazılamaz! Bu yüzden mutlaka 3 indisli <b>0–1 değişken</b> (\(x_{ijk}\)) kullanılmalıdır.</div>`,
  },

  /* ====================================================================== Q39 */
  {
    n: 39,
    topic: 'ip-form',
    ref: ['1.7'],
    title: 'Fenerium Truck TSP – LINDO (MTZ)',
    q: String.raw`<p><b>Information for question 39–41 — Fenerium Truck</b></p>
<p>Fenerbahçe's authentic licensed products are sold by Fenerbahçe Sportif Inc.'s "Fenerium" stores across the country, as well as the mobile "Fenerium Trucks". One of the Fenerium Trucks will visit Muğla, Nevşehir, Sinop, and Van. The distances between these cities are as follows:</p>
<table>
  <tr><th>km.</th><th>Muğla</th><th>Nevşehir</th><th>Sinop</th><th>Van</th></tr>
  <tr><th>İstanbul</th><td>784</td><td>729</td><td>701</td><td>1640</td></tr>
  <tr><th>Muğla</th><td></td><td>780</td><td>1063</td><td>1773</td></tr>
  <tr><th>Nevşehir</th><td></td><td></td><td>603</td><td>1023</td></tr>
  <tr><th>Sinop</th><td></td><td></td><td></td><td>1156</td></tr>
</table>
<p>Fenerium Truck should visit each city once and then return to İstanbul (make a round-trip route that minimizes the total distance traveled).</p>
<p>Please formulate the TSP as an IP model by using Lindo syntax.</p>`,
    ans: String.raw`\(N=5\) şehir (1: İstanbul, 2: Muğla, 3: Nevşehir, 4: Sinop, 5: Van), 20 binary \(X_{ij}\) (\(i \ne j\)), 10 assignment kısıtı, 12 MTZ kısıtı (\(U_i - U_j + 5 X_{ij} \le 4\)) ve <code>END</code> sonrası 20 <code>INT</code> satırı. (Optimal tur: 4444 km.)`,
    sol: String.raw`<h4>1. Şehir indeksleri ve karar değişkenleri</h4>
<p>Şehirleri \(1 = \text{İstanbul},\ 2 = \text{Muğla},\ 3 = \text{Nevşehir},\ 4 = \text{Sinop},\ 5 = \text{Van}\) olarak numaralandıralım (\(N = 5\)). Mesafeler simetriktir (\(c_{ij} = c_{ji}\)).</p>
<ul>
  <li><code>Xij</code> \(= 1\) eğer kamyon \(i\) şehrinden doğrudan \(j\) şehrine giderse, \(0\) aksi halde (\(i \ne j\); toplam \(5 \times 4 = 20\) binary değişken). Kendi kendine döngüleri (\(x_{ii}\)) modele hiç almayarak büyük \(M\) yazma ihtiyacını ortadan kaldırıyoruz (ders notlarındaki \(c_{ii} = M\) yaklaşımıyla eşdeğerdir).</li>
  <li><code>U2, U3, U4, U5</code>: MTZ (Miller–Tucker–Zemlin) subtour elimination için yardımcı sürekli değişkenler (\(u_i \ge 0\), LINDO'da varsayılan olarak negatif değildir).</li>
</ul>

<h4>2. Tam LINDO programı</h4>
<p>Notlardaki (Bölüm 1.7) TSP formülasyonu (\(N = 5\), \(u_i - u_j + 5x_{ij} \le 4\), \(i \ne j;\ i, j > 1\)) LINDO sözdiziminde şöyle yazılır:</p>
<pre>MIN 784 X12 + 729 X13 + 701 X14 + 1640 X15
  + 784 X21 + 780 X23 + 1063 X24 + 1773 X25
  + 729 X31 + 780 X32 + 603 X34 + 1023 X35
  + 701 X41 + 1063 X42 + 603 X43 + 1156 X45
  + 1640 X51 + 1773 X52 + 1023 X53 + 1156 X54
SUBJECT TO
! Her sehirden cikis (5 kisit)
X12 + X13 + X14 + X15 = 1
X21 + X23 + X24 + X25 = 1
X31 + X32 + X34 + X35 = 1
X41 + X42 + X43 + X45 = 1
X51 + X52 + X53 + X54 = 1
! Her sehre varis (5 kisit)
X21 + X31 + X41 + X51 = 1
X12 + X32 + X42 + X52 = 1
X13 + X23 + X43 + X53 = 1
X14 + X24 + X34 + X54 = 1
X15 + X25 + X35 + X45 = 1
! MTZ subtour elimination kisitlari: Ui - Uj + 5 Xij &lt;= 4 (i != j; i, j &gt; 1; 12 kisit)
U2 - U3 + 5 X23 &lt;= 4
U2 - U4 + 5 X24 &lt;= 4
U2 - U5 + 5 X25 &lt;= 4
U3 - U2 + 5 X32 &lt;= 4
U3 - U4 + 5 X34 &lt;= 4
U3 - U5 + 5 X35 &lt;= 4
U4 - U2 + 5 X42 &lt;= 4
U4 - U3 + 5 X43 &lt;= 4
U4 - U5 + 5 X45 &lt;= 4
U5 - U2 + 5 X52 &lt;= 4
U5 - U3 + 5 X53 &lt;= 4
U5 - U4 + 5 X54 &lt;= 4
END
INT X12
INT X13
INT X14
INT X15
INT X21
INT X23
INT X24
INT X25
INT X31
INT X32
INT X34
INT X35
INT X41
INT X42
INT X43
INT X45
INT X51
INT X52
INT X53
INT X54</pre>
<div class="box"><b>Doğrulama (optimal tur):</b> Bu model çözüldüğünde optimal tur <b>İstanbul → Muğla → Nevşehir → Van → Sinop → İstanbul</b> (veya ters yönü) olup toplam mesafe \(784 + 780 + 1023 + 1156 + 701 = 4444\text{ km}\) bulunur.</div>
<div class="warnbox"><b>Sınav tuzakları:</b>
<ul>
  <li><b>MTZ kapsamı:</b> \(u_i - u_j + N x_{ij} \le N - 1\) kısıtları yalnızca 1. şehir (İstanbul) <b>dışındaki</b> çiftler için yazılır (\(i, j \in \{2,3,4,5\},\ i \ne j \implies 4 \times 3 = 12\) kısıt). 1. şehri dahil etmek geçerli turları da yasaklar!</li>
  <li><b>LINDO kuralları:</b> <code>INT</code> satırları <code>END</code>'den sonra yazılır; <code>U2..U5</code> sürekli değişken olduğu için <code>INT</code> veya <code>GIN</code> yapılmaz (varsayılan \(\ge 0\) yeterlidir).</li>
  <li><b>Simetri:</b> Mesafe tablosu yalnızca üst üçgeni verir; yönlü \(X_{ij}\) ve \(X_{ji}\) değişkenlerinin her ikisi de amaç fonksiyonunda aynı mesafe katsayısıyla yer almalıdır.</li>
</ul></div>`,
  },

  /* ====================================================================== Q44 */
  {
    n: 44,
    topic: 'ip-form',
    ref: ['1.6'],
    title: 'Yazılım Seçimi – Set Packing, Covering, Partitioning',
    q: String.raw`<p>An IE department of a university is acquiring mathematical programming software (code) for use in OR classes. The department might be interested in three types of optimization problems. There are four types of codes. An "X" in the entry of the following table indicates that the code in the column is capable of solving the problem in the row.</p>
<table>
  <tr><th rowspan="2">Problem</th><th colspan="4">Code</th></tr>
  <tr><th>1</th><th>2</th><th>3</th><th>4</th></tr>
  <tr><td>LP</td><td>X</td><td>X</td><td>X</td><td>X</td></tr>
  <tr><td>IP</td><td>-</td><td>X</td><td>-</td><td>X</td></tr>
  <tr><td>NLP</td><td>-</td><td>-</td><td>X</td><td>X</td></tr>
  <tr><td>Objective</td><td>3</td><td>4</td><td>6</td><td>14</td></tr>
</table>
<ol type="a">
  <li>Taking objective function coefficients as indications of code quality, formulate a model to acquire a maximum quality collection of codes with at most one providing LP, at most one providing IP and at most one providing NLP.</li>
  <li>Taking objective function coefficients as code costs, formulate a model to acquire a minimum cost collection of codes providing LP, IP and NLP capability.</li>
  <li>Taking objective function coefficients as code costs, formulate a model to acquire a minimum cost collection of codes with exactly one providing LP, one providing IP and one providing NLP.</li>
</ol>`,
    ans: String.raw`(a) Set Packing (\(\max\), \(\le 1\), opt: \(x_4=1, z=14\)); (b) Set Covering (\(\min\), \(\ge 1\), opt: \(x_2=x_3=1, z=10\)); (c) Set Partitioning (\(\min\), \(= 1\), opt: \(x_4=1, z=14\)).`,
    sol: String.raw`<h4>Ortak karar değişkenleri</h4>
<p>Her yazılım (code) \(j = 1, 2, 3, 4\) için:</p>
\[x_j = \begin{cases} 1 & \text{eğer } j \text{ numaralı yazılım satın alınırsa,} \\ 0 & \text{aksi halde.} \end{cases}\]
<p>Tabloya göre her problem türünü çözebilen yazılımlar: <b>LP</b> için \(x_1 + x_2 + x_3 + x_4\), <b>IP</b> için \(x_2 + x_4\), <b>NLP</b> için \(x_3 + x_4\). Üç şık, Bölüm 1.6'daki üç temel model tipini doğrudan karşılaştırır:</p>

<h4>(a) Set Packing modeli (en fazla bir — \(\le 1\), kalite maksimizasyonu)</h4>
\[\begin{aligned}
\max\ z &= 3x_1 + 4x_2 + 6x_3 + 14x_4 \\
\text{s.t.}\quad x_1 + x_2 + x_3 + x_4 &\le 1 \quad \text{(LP: en fazla 1)} \\
x_2 + x_4 &\le 1 \quad \text{(IP: en fazla 1)} \\
x_3 + x_4 &\le 1 \quad \text{(NLP: en fazla 1)} \\
x_1, x_2, x_3, x_4 &\in \{0, 1\}
\end{aligned}\]
<p><small>Kontrol: Tek yazılım seçilebileceğinden optimum \(x_4 = 1\) (\(x_1 = x_2 = x_3 = 0\)) ile \(z^* = 14\).</small></p>

<h4>(b) Set Covering modeli (en az bir — \(\ge 1\), maliyet minimizasyonu)</h4>
\[\begin{aligned}
\min\ z &= 3x_1 + 4x_2 + 6x_3 + 14x_4 \\
\text{s.t.}\quad x_1 + x_2 + x_3 + x_4 &\ge 1 \quad \text{(LP: en az 1)} \\
x_2 + x_4 &\ge 1 \quad \text{(IP: en az 1)} \\
x_3 + x_4 &\ge 1 \quad \text{(NLP: en az 1)} \\
x_1, x_2, x_3, x_4 &\in \{0, 1\}
\end{aligned}\]
<p><small>Kontrol: \(x_2 = x_3 = 1,\ x_1 = x_4 = 0\) seçildiğinde LP (2 kez), IP (1 kez), NLP (1 kez) kapsanır ve minimum maliyet \(z^* = 4 + 6 = 10\) olur (\(x_4 = 1\) ise 14'tür).</small></p>

<h4>(c) Set Partitioning modeli (tam bir — \(= 1\), maliyet minimizasyonu)</h4>
\[\begin{aligned}
\min\ z &= 3x_1 + 4x_2 + 6x_3 + 14x_4 \\
\text{s.t.}\quad x_1 + x_2 + x_3 + x_4 &= 1 \quad \text{(LP: tam 1)} \\
x_2 + x_4 &= 1 \quad \text{(IP: tam 1)} \\
x_3 + x_4 &= 1 \quad \text{(NLP: tam 1)} \\
x_1, x_2, x_3, x_4 &\in \{0, 1\}
\end{aligned}\]
<p><small>Kontrol: \(x_2 = x_3 = 1\) artık olurlu değildir çünkü LP kısıtında \(x_1 + x_2 + x_3 + x_4 = 2 \ne 1\) olur. Tek olurlu ve optimal çözüm \(x_4 = 1\) (\(x_1 = x_2 = x_3 = 0\)), \(z^* = 14\)'tür.</small></p>
<div class="box"><b>Özet karşılaştırma:</b> Aynı kısıt sol taraflarıyla (a) <i>at most one</i> \(\to \le 1\) (<b>Set Packing</b>), (b) <i>providing capability / at least one</i> \(\to \ge 1\) (<b>Set Covering</b>), (c) <i>exactly one</i> \(\to = 1\) (<b>Set Partitioning</b>).</div>`,
  },

  /* ====================================================================== Q54 */
  {
    n: 54,
    topic: 'ip-form',
    ref: ['1.1', '1.5'],
    title: 'Fenerium Çok Dönemli Proje Seçimi (Capital Budgeting)',
    q: String.raw`<p>Fenerbahçe's authentic licensed products are sold by Fenerbahçe Sportif Inc.'s "Fenerium" stores across the country. Fenerium must deal constantly with such decision problems in choosing how to divide its limited budgets among many competing projects. The following table shows a list of the projects and the related information.</p>
<p>Budget requirements in millions TL span the following five years in the table. Each project can be chosen once and must be completed (i.e. if project 5 is chosen, Fenerium has to pay associated costs which are 5 and 8 in 2012, 2013 respectively).</p>
<p>Values of the projects are included as a column in the table. Fenerium is trying to maximize the total value. Projects 4 and 5 are mutually exclusive. That is, at most one of them can be included in the program plan. Similarly, projects 8 and 11 are mutually exclusive. On the other hand, projects 9 and 14 are also mutually exclusive. Project 11 depends on project 2. That is, project 2 must be chosen if project 11 is. Similarly project 3 must be chosen if any of projects 4, 5, 6, 7 is.</p>
<p>Fenerium must decide which of the 14 indicated projects to include in program plan. Formulate an IP model for Fenerium.</p>
<table>
  <tr><th rowspan="2">Project</th><th colspan="5">Budget Requirements (millions TL)</th><th rowspan="2">Value</th><th rowspan="2">Not With</th><th rowspan="2">Depends On</th></tr>
  <tr><th>2011</th><th>2012</th><th>2013</th><th>2014</th><th>2015</th></tr>
  <tr><td>1</td><td>6</td><td></td><td></td><td></td><td></td><td>200</td><td></td><td></td></tr>
  <tr><td>2</td><td>2</td><td>3</td><td></td><td></td><td></td><td>3</td><td></td><td></td></tr>
  <tr><td>3</td><td>3</td><td>5</td><td></td><td></td><td></td><td>20</td><td></td><td></td></tr>
  <tr><td>4</td><td></td><td></td><td></td><td></td><td>10</td><td>50</td><td>5</td><td>3</td></tr>
  <tr><td>5</td><td></td><td>5</td><td>8</td><td></td><td></td><td>70</td><td>4</td><td>3</td></tr>
  <tr><td>6</td><td></td><td></td><td>1</td><td>8</td><td>4</td><td>20</td><td></td><td>3</td></tr>
  <tr><td>7</td><td>1</td><td>8</td><td></td><td></td><td></td><td>5</td><td></td><td>3</td></tr>
  <tr><td>8</td><td></td><td></td><td></td><td>5</td><td></td><td>10</td><td>11</td><td></td></tr>
  <tr><td>9</td><td>4</td><td>5</td><td></td><td></td><td></td><td>200</td><td>14</td><td></td></tr>
  <tr><td>10</td><td></td><td>8</td><td>4</td><td></td><td></td><td>150</td><td></td><td></td></tr>
  <tr><td>11</td><td></td><td></td><td>2</td><td>7</td><td></td><td>18</td><td>8</td><td>2</td></tr>
  <tr><td>12</td><td>5</td><td>7</td><td></td><td></td><td></td><td>8</td><td></td><td></td></tr>
  <tr><td>13</td><td></td><td>1</td><td>4</td><td>1</td><td>1</td><td>300</td><td></td><td></td></tr>
  <tr><td>14</td><td></td><td>4</td><td>5</td><td>3</td><td>3</td><td>185</td><td>9</td><td></td></tr>
  <tr><th>Budget</th><th>10</th><th>12</th><th>14</th><th>14</th><th>14</th><th></th><th></th><th></th></tr>
</table>`,
    ans: String.raw`14 binary \(x_j \in \{0,1\}\), 5 yıllık bütçe kısıtı (2011–2015), 3 karşılıklı dışlama (\(x_4+x_5 \le 1,\ x_8+x_{11} \le 1,\ x_9+x_{14} \le 1\)) ve 5 bağımlılık kısıtı (\(x_{11} \le x_2\); \(x_4, x_5, x_6, x_7 \le x_3\)). (Optimal değer: 765.)`,
    sol: String.raw`<h4>1. Karar değişkenleri</h4>
<p>Her proje \(j = 1, 2, \dots, 14\) için:</p>
\[x_j = \begin{cases} 1 & \text{eğer } j \text{ numaralı proje programa dahil edilirse,} \\ 0 & \text{aksi halde.} \end{cases}\]

<h4>2. Amaç fonksiyonu (toplam değerin maksimizasyonu)</h4>
\[\begin{aligned}
\max\ z &= 200x_1 + 3x_2 + 20x_3 + 50x_4 + 70x_5 + 20x_6 + 5x_7 \\
&\quad + 10x_8 + 200x_9 + 150x_{10} + 18x_{11} + 8x_{12} + 300x_{13} + 185x_{14}
\end{aligned}\]

<h4>3. Yıllık bütçe kısıtları (milyon TL, 5 yıl)</h4>
<p>Tablodaki her yıl sütunu için o yıl harcama gerektiren projelerin toplamı yıllık bütçeyi aşamaz:</p>
\[\begin{aligned}
6x_1 + 2x_2 + 3x_3 + x_7 + 4x_9 + 5x_{12} &\le 10 \quad \text{(2011)} \\
3x_2 + 5x_3 + 5x_5 + 8x_7 + 5x_9 + 8x_{10} + 7x_{12} + x_{13} + 4x_{14} &\le 12 \quad \text{(2012)} \\
8x_5 + x_6 + 4x_{10} + 2x_{11} + 4x_{13} + 5x_{14} &\le 14 \quad \text{(2013)} \\
8x_6 + 5x_8 + 7x_{11} + x_{13} + 3x_{14} &\le 14 \quad \text{(2014)} \\
10x_4 + 4x_6 + x_{13} + 3x_{14} &\le 14 \quad \text{(2015)}
\end{aligned}\]

<h4>4. Mantıksal kısıtlar</h4>
<ul>
  <li><b>Karşılıklı dışlama (Mutually exclusive — "Not With"):</b> İki projeden en fazla biri seçilebilir:
  \[\begin{aligned}
  x_4 + x_5 &\le 1 \\
  x_8 + x_{11} &\le 1 \\
  x_9 + x_{14} &\le 1
  \end{aligned}\]</li>
  <li><b>Bağımlılık (Dependency — "Depends On"):</b> "Proje \(a\) seçilirse proje \(b\) de seçilmelidir" koşulu \(x_a \le x_b\) şeklinde yazılır:
  \[\begin{aligned}
  x_{11} &\le x_2 \quad \text{(11 seçilirse 2 de seçilmeli)} \\
  x_4 &\le x_3 \quad \text{(4 seçilirse 3 de seçilmeli)} \\
  x_5 &\le x_3 \quad \text{(5 seçilirse 3 de seçilmeli)} \\
  x_6 &\le x_3 \quad \text{(6 seçilirse 3 de seçilmeli)} \\
  x_7 &\le x_3 \quad \text{(7 seçilirse 3 de seçilmeli)}
  \end{aligned}\]
  <small>(Not: Son dört kısıt tek satırda \(x_4 + x_5 + x_6 + x_7 \le 4x_3\) biçiminde de yazılabilir; tam sayı çözümleri aynıdır, ancak ayrı ayrı \(x_4 \le x_3, \dots, x_7 \le x_3\) yazmak daha sıkı bir LP relaxation verir.)</small></li>
  <li><b>Binary kısıtlar:</b>
  \[x_j \in \{0, 1\} \qquad (j = 1, 2, \dots, 14)\]</li>
</ul>
<div class="box"><b>Kontrol (optimal portföy):</b> Seçilen projeler \(\{1, 3, 4, 8, 13, 14\}\) olup toplam değer \(z^* = 200 + 20 + 50 + 10 + 300 + 185 = 765\)'tir (yıllık bütçe kullanımları: 9, 10, 9, 9, 14 milyon TL).</div>
<div class="warnbox"><b>Sınav tuzağı:</b> "Project 11 depends on project 2" ifadesinde yönü ters çevirme: 11 seçildiğinde 2 zorunlu olduğundan <b>\(x_{11} \le x_2\)</b> doğrudur (\(x_2 \le x_{11}\) yazarsan 2 seçilince 11'i zorunlu kılmış olursun). Ayrıca "mutually exclusive" için \(= 1\) değil <b>\(\le 1\)</b> kullanılır (ikisini de seçmemek serbesttir).</div>`,
  },

  /* ====================================================================== Q55 */
  {
    n: 55,
    topic: 'ip-form',
    ref: ['1.3'],
    title: 'Uncapacitated Facility Location Problem (UFLP)',
    q: String.raw`<p>Suppose we are given \(n\) potential facility locations and a list of \(m\) clients who need to be serviced from exactly one of these locations. There is a fixed cost \(c_j\) of opening a facility at location \(j\), while there is a cost \(d_{ij}\) of serving client \(i\) from facility \(j\).</p>
<ol type="a">
  <li>What is the decision problem here?</li>
  <li>What is the objective?</li>
  <li>Formulate an IP model that finds the optimal decision with respect to the purpose you have defined.</li>
</ol>`,
    ans: String.raw`(a) Hangi tesislerin açılacağına ve her müşterinin hangi açık tesise atanacağına karar vermek; (b) Toplam tesis açma + hizmet maliyetini minimize etmek; (c) \(\min \sum_{j=1}^{n} c_j y_j + \sum_{i=1}^{m}\sum_{j=1}^{n} d_{ij} x_{ij}\), s.t. \(\sum_{j=1}^{n} x_{ij} = 1\ (\forall i)\), \(x_{ij} \le y_j\ (\forall i,j)\), \(x_{ij}, y_j \in \{0,1\}\).`,
    sol: String.raw`<h4>(a) Karar problemi nedir?</h4>
<p>Bu problem literatürde <b>Uncapacitated Facility Location Problem (UFLP)</b> (kapasitesiz tesis yeri seçimi problemi) olarak bilinir. Verilmesi gereken iki temel karar vardır:</p>
<ol>
  <li>\(n\) adet potansiyel konumdan <b>hangilerinde tesis açılacağı</b>,</li>
  <li>\(m\) adet müşterinin her birinin, açılan tesislerden <b>tam olarak hangisi tarafından hizmet alacağı</b> (müşteri–tesis ataması).</li>
</ol>

<h4>(b) Amaç nedir?</h4>
<p>Açılan tesislerin <b>sabit açılış maliyetleri</b> (\(\sum c_j\)) ile tüm müşterilere hizmet verme / atama <b>maliyetlerinin</b> (\(\sum d_{ij}\)) <b>toplamını minimize etmektir</b>.</p>

<h4>(c) IP formülasyonu</h4>
<p><b>İndeksler:</b> \(i \in \{1, \dots, m\}\) (müşteriler), \(j \in \{1, \dots, n\}\) (potansiyel tesis konumları).</p>
<p><b>Karar değişkenleri:</b></p>
\[y_j = \begin{cases} 1 & \text{eğer } j \text{ konumunda tesis açılırsa,} \\ 0 & \text{aksi halde} \end{cases} \qquad (j = 1, \dots, n)\]
\[x_{ij} = \begin{cases} 1 & \text{eğer } i \text{ müşterisi } j \text{ tesisinden hizmet alırsa,} \\ 0 & \text{aksi halde} \end{cases} \qquad (i = 1, \dots, m;\ j = 1, \dots, n)\]
<p><b>Model:</b></p>
\[\begin{aligned}
\min\ Z &= \sum_{j=1}^{n} c_j y_j + \sum_{i=1}^{m} \sum_{j=1}^{n} d_{ij} x_{ij} \\
\text{s.t.}\quad \sum_{j=1}^{n} x_{ij} &= 1 \qquad \forall i = 1, \dots, m \qquad \text{(her müşteri tam bir tesisten hizmet alır)} \\
x_{ij} &\le y_j \qquad \forall i = 1, \dots, m,\ \forall j = 1, \dots, n \qquad \text{(yalnızca açık tesisten hizmet)} \\
y_j &\in \{0, 1\} \qquad \forall j = 1, \dots, n \\
x_{ij} &\in \{0, 1\} \qquad \forall i = 1, \dots, m,\ \forall j = 1, \dots, n
\end{aligned}\]
<p><b>Bağlantı kısıtı üzerine not:</b> "Yalnızca açık tesisten hizmet alınabilir" koşulu toplu (aggregated) biçimde \(\sum_{i=1}^{m} x_{ij} \le m y_j\ (\forall j)\) olarak da yazılabilir. İki modelin tam sayı (IP) olurlu bölgesi aynıdır; ancak ayrıştırılmış \(x_{ij} \le y_j\) formu LP relaxation'ı çok daha sıkı tuttuğu için standart tercih edilen güçlü formülasyondur.</p>
<div class="warnbox"><b>Sınav tuzağı:</b> Bölüm 1.3'teki Warehouse örneğinden farklı olarak burada tesis kapasitesi ve taşınan miktar verilmemiştir; her müşteri <b>tek bir tesisten</b> hizmet alacağından \(x_{ij}\) sürekli miktar değil <b>0–1 atama değişkeni</b>dir ve müşteri kısıtı \(\sum_{j=1}^{n} x_{ij} = 1\) biçimindedir.</div>`,
  },
]);
