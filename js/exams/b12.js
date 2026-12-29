/* Çıkmış sorular – batch 12: Ders notu dışı (CPM/PERT, Project Crashing, MADM/SAW, Normalizasyon) */
OR.addExam([
  {
    n: 11,
    topic: 'other',
    ref: [],
    title: 'CPM, Kritik Yol LP, PERT Olasılığı & Crashing LP',
    q: String.raw`<p>Before a new product can be introduced, the activities in the following table must be completed (all times are in weeks)</p>
<table>
  <tr><th>Activity</th><th>Description</th><th>Pred.</th><th>Duration</th><th>\(a\)</th><th>\(b\)</th><th>\(m\)</th></tr>
  <tr><td>A</td><td>Design the product</td><td>-</td><td>6</td><td>2</td><td>10</td><td>6</td></tr>
  <tr><td>B</td><td>Survey the market</td><td>-</td><td>5</td><td>4</td><td>6</td><td>5</td></tr>
  <tr><td>C</td><td>Place orders for RM</td><td>A</td><td>3</td><td>2</td><td>4</td><td>3</td></tr>
  <tr><td>D</td><td>Receive RM</td><td>C</td><td>2</td><td>1</td><td>3</td><td>2</td></tr>
  <tr><td>E</td><td>Build prototype of product</td><td>A, D</td><td>3</td><td>1</td><td>5</td><td>3</td></tr>
  <tr><td>F</td><td>Develop ad campaign</td><td>B</td><td>2</td><td>3</td><td>5</td><td>4</td></tr>
  <tr><td>G</td><td>Set up plan for mass production</td><td>E</td><td>4</td><td>2</td><td>6</td><td>4</td></tr>
  <tr><td>H</td><td>Deliver product to stores</td><td>G, F</td><td>2</td><td>0</td><td>4</td><td>2</td></tr>
</table>
<p><small>Pred.: Predecessors,</small></p>
<ol type="a">
  <li>Draw the project diagram. Determine all critical paths and critical activities (please utilize CPM)</li>
  <li>Set up an LP that can be used to determine the critical path</li>
  <li>It is now 12 weeks before New Year. What is the probability that the product will be in the stores before New Year?</li>
  <li>The duration of each activity can be reduced by up to 2 weeks at the following cost per week: A, 80 NTL; B, 60 NTL; C, 30 NTL; D, 60 NTL; E, 40 NTL; F, 30 NTL; G, 20 NTL. Assuming that the duration of each activity is known with certainty; formulate an LP that will minimize the cost of getting the product into the stores by New Year.</li>
</ol>`,
    ans: String.raw`Kritik yol: \(A\text{–}C\text{–}D\text{–}E\text{–}G\text{–}H\) (20 hafta); PERT (12 hafta): \(z = -4.3818,\ \Phi(z) \approx 0.0000\); Crashing LP: 300 NTL (\(y_C=y_D=y_E=y_G=2\)).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; CPM/PERT ve crashing bölümleri standart Winston ders kitabı yöntemiyle çözülmüştür.</em></p>

<h4>a) Proje Ağı (AON) ve CPM Çizelgesi</h4>
<p>Aşağıdaki Activity-on-Node (AON) diyagramında kalın/vurgulu yol kritik yolu göstermektedir (not: \(A \to C \to D \to E\) zinciri nedeniyle \(A \to E\) öncüllüğü geçişli/yedekli olsa da ağda gösterilmiştir):</p>
<svg viewBox="0 0 650 205" style="max-width:650px;width:100%;height:auto;display:block;margin:8px 0" aria-label="Q11 AON diyagramı">
  <defs>
    <marker id="q11-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/>
    </marker>
    <marker id="q11-arr-cp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--acc, currentColor)"/>
    </marker>
  </defs>
  <circle cx="24" cy="118" r="15" fill="none" stroke="currentColor" stroke-width="1.4"/>
  <text x="24" y="122" text-anchor="middle" font-size="11" fill="currentColor">Baş</text>
  <!-- Critical nodes -->
  <rect x="70" y="45" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="99" y="69" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">A (6)</text>
  <rect x="168" y="45" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="197" y="69" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">C (3)</text>
  <rect x="266" y="45" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="295" y="69" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">D (2)</text>
  <rect x="364" y="45" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="393" y="69" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">E (3)</text>
  <rect x="462" y="45" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="491" y="69" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">G (4)</text>
  <rect x="566" y="98" width="58" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="595" y="122" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">H (2)</text>
  <!-- Non-critical nodes -->
  <rect x="70" y="148" width="58" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <text x="99" y="172" text-anchor="middle" font-size="12" fill="currentColor">B (5)</text>
  <rect x="266" y="148" width="58" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <text x="295" y="172" text-anchor="middle" font-size="12" fill="currentColor">F (2)</text>
  <!-- Critical edges -->
  <line x1="37" y1="109" x2="68" y2="73" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <line x1="128" y1="65" x2="166" y2="65" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <line x1="226" y1="65" x2="264" y2="65" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <line x1="324" y1="65" x2="362" y2="65" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <line x1="422" y1="65" x2="460" y2="65" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <line x1="520" y1="73" x2="564" y2="108" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q11-arr-cp)"/>
  <!-- Non-critical edges -->
  <line x1="37" y1="127" x2="68" y2="160" stroke="currentColor" stroke-width="1.3" marker-end="url(#q11-arr)"/>
  <line x1="128" y1="168" x2="264" y2="168" stroke="currentColor" stroke-width="1.3" marker-end="url(#q11-arr)"/>
  <line x1="324" y1="168" x2="564" y2="128" stroke="currentColor" stroke-width="1.3" marker-end="url(#q11-arr)"/>
  <path d="M 115 45 Q 246 4 380 43" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#q11-arr)"/>
</svg>

<p>İleri geçiş (<em>forward pass</em>: \(ES_i = \max_{p \in P(i)} EF_p,\ EF_i = ES_i + d_i\)) ve geri geçiş (<em>backward pass</em>: \(LF_i = \min_{s \in S(i)} LS_s,\ LS_i = LF_i - d_i\), toplam bolluk \(TF_i = LS_i - ES_i\)):</p>
<table>
  <tr><th>Aktivite</th><th>Öncül</th><th>Süre (\(d_i\))</th><th>\(ES\)</th><th>\(EF\)</th><th>\(LS\)</th><th>\(LF\)</th><th>Slack (\(TF\))</th><th>Kritik?</th></tr>
  <tr><td>A</td><td>-</td><td>6</td><td>0</td><td>6</td><td>0</td><td>6</td><td>0</td><td>Evet</td></tr>
  <tr><td>B</td><td>-</td><td>5</td><td>0</td><td>5</td><td>11</td><td>16</td><td>11</td><td>Hayır</td></tr>
  <tr><td>C</td><td>A</td><td>3</td><td>6</td><td>9</td><td>6</td><td>9</td><td>0</td><td>Evet</td></tr>
  <tr><td>D</td><td>C</td><td>2</td><td>9</td><td>11</td><td>9</td><td>11</td><td>0</td><td>Evet</td></tr>
  <tr><td>E</td><td>A, D</td><td>3</td><td>11</td><td>14</td><td>11</td><td>14</td><td>0</td><td>Evet</td></tr>
  <tr><td>F</td><td>B</td><td>2</td><td>5</td><td>7</td><td>16</td><td>18</td><td>11</td><td>Hayır</td></tr>
  <tr><td>G</td><td>E</td><td>4</td><td>14</td><td>18</td><td>14</td><td>18</td><td>0</td><td>Evet</td></tr>
  <tr><td>H</td><td>G, F</td><td>2</td><td>18</td><td>20</td><td>18</td><td>20</td><td>0</td><td>Evet</td></tr>
</table>
<div class="box"><strong>Tek kritik yol:</strong> \(A \to C \to D \to E \to G \to H\) (toplam süre <strong>20 hafta</strong>).<br><strong>Kritik aktiviteler:</strong> \(A, C, D, E, G, H\). (Diğer yollar: \(A\text{–}E\text{–}G\text{–}H = 15\) hafta, \(B\text{–}F\text{–}H = 9\) hafta.)</div>

<h4>b) Kritik Yolu Bulan LP Formülasyonu</h4>
<p><strong>Karar değişkenleri:</strong> \(t_i \ge 0\) = \(i \in \{A,B,C,D,E,F,G,H\}\) aktivitesinin başlangıç zamanı (hafta), \(T \ge 0\) = proje tamamlanma zamanı. (Her öncül \(p \to i\) ilişkisi \(t_i \ge t_p + d_p\) kısıtını verir.)</p>
\[\begin{aligned}
\min\ z &= T \\
\text{s.t.}\quad
t_C &\ge t_A + 6 \\
t_D &\ge t_C + 3 \\
t_E &\ge t_A + 6 \\
t_E &\ge t_D + 2 \\
t_F &\ge t_B + 5 \\
t_G &\ge t_E + 3 \\
t_H &\ge t_G + 4 \\
t_H &\ge t_F + 2 \\
T &\ge t_H + 2 \\
t_i &\ge 0 \quad (\forall i),\quad T \ge 0
\end{aligned}\]
<p>Bu LP'nin optimumu \(T^* = 20\) verir; kritik yol üzerindeki kısıtların bolluğu (slack) sıfırdır (dual değişkenler kritik yol boyunca 1 değerini alır).</p>

<h4>c) 12 Hafta İçin PERT Olasılığı</h4>
<p>PERT formülleriyle her aktivitenin beklenen süresi \(\mu_i = \frac{a_i + 4m_i + b_i}{6}\) ve varyansı \(\sigma_i^2 = \left(\frac{b_i - a_i}{6}\right)^2\) hesaplanır:</p>
<table>
  <tr><th>Aktivite</th><th>\(a\)</th><th>\(m\)</th><th>\(b\)</th><th>\(\mu_i = \frac{a+4m+b}{6}\)</th><th>\(\sigma_i^2 = \left(\frac{b-a}{6}\right)^2\)</th></tr>
  <tr><td>A (kritik)</td><td>2</td><td>6</td><td>10</td><td>6.00</td><td>1.7778</td></tr>
  <tr><td>B</td><td>4</td><td>5</td><td>6</td><td>5.00</td><td>0.1111</td></tr>
  <tr><td>C (kritik)</td><td>2</td><td>3</td><td>4</td><td>3.00</td><td>0.1111</td></tr>
  <tr><td>D (kritik)</td><td>1</td><td>2</td><td>3</td><td>2.00</td><td>0.1111</td></tr>
  <tr><td>E (kritik)</td><td>1</td><td>3</td><td>5</td><td>3.00</td><td>0.4444</td></tr>
  <tr><td>F</td><td>3</td><td>4</td><td>5</td><td>4.00</td><td>0.1111</td></tr>
  <tr><td>G (kritik)</td><td>2</td><td>4</td><td>6</td><td>4.00</td><td>0.4444</td></tr>
  <tr><td>H (kritik)</td><td>0</td><td>2</td><td>4</td><td>2.00</td><td>0.4444</td></tr>
</table>
<div class="warnbox"><strong>Veri notu:</strong> \(F\) aktivitesinin tablodaki deterministik süresi 2 iken PERT ortalaması \((3+16+5)/6 = 4.00\) çıkmaktadır. Yine de \(B\text{–}F\text{–}H\) yolu \(5+4+2 = 11\) hafta ile kritik yolun (\(20\) hafta) çok altında kaldığından kritik yol değişmez. Ayrıca \(T = 12 < \mu = 20\) olduğundan olasılık sıfıra çok yakın çıkar (bu da d şıkkındaki hızlandırmayı gerektirir).</div>
<p>Kritik yol \(A\text{–}C\text{–}D\text{–}E\text{–}G\text{–}H\) boyunca ortalama ve varyans:</p>
\[\mu_{\text{CP}} = 6 + 3 + 2 + 3 + 4 + 2 = 20.00 \text{ hafta}\]
\[\sigma_{\text{CP}}^2 = 1.7778 + 0.1111 + 0.1111 + 0.4444 + 0.4444 + 0.4444 = 3.3333 \implies \sigma_{\text{CP}} = \sqrt{3.3333} = 1.8257 \text{ hafta}\]
<p>\(T = 12\) hafta için standart normal değer ve olasılık:</p>
\[z = \frac{T - \mu_{\text{CP}}}{\sigma_{\text{CP}}} = \frac{12 - 20}{1.8257} = -4.3818\]
\[P(\text{Süre} \le 12) = \Phi(-4.3818) \approx 0.0000 \quad (\text{tam değer } \approx 0.000006)\]

<h4>d) 12 Haftaya İndirme (Crashing) LP Formülasyonu</h4>
<p><strong>Ek karar değişkenleri:</strong> \(y_i \ge 0\) = \(i \in \{A,B,C,D,E,F,G\}\) aktivitesinin kısaltıldığı süre (hafta). <em>Not:</em> Soruda \(H\) aktivitesi için crashing maliyeti verilmemiştir; bu nedenle \(H\) kısaltılamaz (\(y_H = 0\)). Deterministik sürelerle 12 hafta hedefi (\(T \le 12\)):</p>
\[\begin{aligned}
\min\ z &= 80y_A + 60y_B + 30y_C + 60y_D + 40y_E + 30y_F + 20y_G \\
\text{s.t.}\quad
t_C &\ge t_A + (6 - y_A) \\
t_D &\ge t_C + (3 - y_C) \\
t_E &\ge t_A + (6 - y_A) \\
t_E &\ge t_D + (2 - y_D) \\
t_F &\ge t_B + (5 - y_B) \\
t_G &\ge t_E + (3 - y_E) \\
t_H &\ge t_G + (4 - y_G) \\
t_H &\ge t_F + (2 - y_F) \\
t_H + 2 &\le 12 \qquad (\text{teslim tarihi: 12 hafta}) \\
0 \le y_i &\le 2 \qquad (i \in \{A,B,C,D,E,F,G\}),\qquad t_i \ge 0 \ (\forall i)
\end{aligned}\]
<p><small>Kontrol: Bu LP'nin optimumunda en ucuz kritik aktiviteler \(G, C, E, D\) ikişer hafta kısaltılarak minimum maliyet \(2(20+30+40+60) = 300\) NTL bulunur.</small></p>`,
  },
  {
    n: 18,
    topic: 'other',
    ref: [],
    title: 'PERT Tamamlanma Olasılığı (40 Gün)',
    q: String.raw`<p>Expected length of a project is 37.16 days and the variance of its length is 6.14 days. What is the probability that the project is completed within 40 days?</p>`,
    ans: String.raw`\(z = 1.1461 \ (\approx 1.15)\), \(P(T \le 40) = \Phi(1.1461) = 0.8741\) (tabloda \(z=1.15\) için \(0.8749\)).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; standart Winston PERT yöntemiyle çözülmüştür.</em></p>
<h4>1. Veriler ve Standart Sapma</h4>
<p>PERT varsayımına göre kritik yol üzerindeki toplam proje süresi \(X \sim N(\mu, \sigma^2)\) normal dağılır:</p>
<ul>
  <li>Beklenen proje süresi: \(\mu = 37.16\) gün</li>
  <li>Varyans: \(\sigma^2 = 6.14\)</li>
  <li>Standart sapma: \(\sigma = \sqrt{6.14} = 2.4779\) gün</li>
  <li>Hedef süre: \(T = 40\) gün</li>
</ul>

<h4>2. Standart Normal Değişken (\(z\)) ve Olasılık</h4>
\[z = \frac{T - \mu}{\sigma} = \frac{40 - 37.16}{\sqrt{6.14}} = 1.1461\]
\[P(X \le 40) = \Phi(1.1461) = 0.8741\]
<div class="box">Sınavdaki 2 ondalıklı \(z\)-tablosuyla okunursa \(z \approx 1.15\) alınır ve \(\Phi(1.15) = 0.8749\) (yaklaşık %87.49) elde edilir; kesin değer %87.41'dir.</div>`,
  },
  {
    n: 24,
    topic: 'other',
    ref: [],
    title: 'CPM, Kritik Yol ve Kuadratik Crashing NLP',
    q: String.raw`<p>When an accounting firm audits a corporation, the first phase of the audit involves obtaining "knowledge of the business". This phase of the audit requires the activities in the table given below.</p>
<ol type="a">
  <li>Please draw the project network and determine the critical path for the network.</li>
  <li>Suppose that the cost of crashing each activity is as follows:<br>
    \(A,\ 100A^2;\quad B,\ 80B^2;\quad C,\ 60C^2;\quad D,\ 70D^2;\quad E,\ 30E^2;\quad F,\ 20F^2;\quad G,\ 50G^2\)<br>
    and that each activity may be crashed to a duration of 1 days, if desired.<br>
    Please formulate an NLP that will minimize the cost of finishing the project in 30 days or less.</li>
</ol>
<table>
  <tr><th>Activity</th><th>Description</th><th>Immediate predecessors</th><th>Duration (Days)</th></tr>
  <tr><td>A</td><td>Determining terms of engagement</td><td>-</td><td>3</td></tr>
  <tr><td>B</td><td>Appraisal of auditability risk and materiality</td><td>A</td><td>6</td></tr>
  <tr><td>C</td><td>Identification of types of transactions and possible errors</td><td>A</td><td>14</td></tr>
  <tr><td>D</td><td>Systems description</td><td>C</td><td>8</td></tr>
  <tr><td>E</td><td>Verification of systems description</td><td>D</td><td>4</td></tr>
  <tr><td>F</td><td>Evaluation of internal controls</td><td>B, E</td><td>8</td></tr>
  <tr><td>G</td><td>Design of audit approach</td><td>F</td><td>9</td></tr>
</table>`,
    ans: String.raw`Kritik yol: \(A\text{–}C\text{–}D\text{–}E\text{–}F\text{–}G\) (46 gün); NLP: \(\min 100A^2+\dots+50G^2\), \(T \le 30\), \(0 \le \text{crash}_i \le d_i - 1\).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; CPM ve crashing formülasyonu standart Winston yöntemiyle çözülmüştür.</em></p>

<h4>a) Proje Ağı (AON) ve Kritik Yol</h4>
<svg viewBox="0 0 585 175" style="max-width:585px;width:100%;height:auto;display:block;margin:8px 0" aria-label="Q24 AON diyagramı">
  <defs>
    <marker id="q24-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/>
    </marker>
    <marker id="q24-arr-cp" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--acc, currentColor)"/>
    </marker>
  </defs>
  <!-- Critical nodes -->
  <rect x="16" y="66" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="46" y="90" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">A (3)</text>
  <rect x="114" y="20" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="144" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">C (14)</text>
  <rect x="212" y="20" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="242" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">D (8)</text>
  <rect x="310" y="20" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="340" y="44" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">E (4)</text>
  <rect x="408" y="66" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="438" y="90" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">F (8)</text>
  <rect x="506" y="66" width="60" height="40" rx="6" fill="none" stroke="var(--acc, currentColor)" stroke-width="2.2"/>
  <text x="536" y="90" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">G (9)</text>
  <!-- Non-critical node -->
  <rect x="212" y="114" width="60" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <text x="242" y="138" text-anchor="middle" font-size="12" fill="currentColor">B (6)</text>
  <!-- Critical edges -->
  <line x1="76" y1="76" x2="112" y2="48" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q24-arr-cp)"/>
  <line x1="174" y1="40" x2="210" y2="40" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q24-arr-cp)"/>
  <line x1="272" y1="40" x2="308" y2="40" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q24-arr-cp)"/>
  <line x1="370" y1="48" x2="406" y2="76" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q24-arr-cp)"/>
  <line x1="468" y1="86" x2="504" y2="86" stroke="var(--acc, currentColor)" stroke-width="2" marker-end="url(#q24-arr-cp)"/>
  <!-- Non-critical edges -->
  <line x1="76" y1="96" x2="210" y2="132" stroke="currentColor" stroke-width="1.3" marker-end="url(#q24-arr)"/>
  <line x1="272" y1="132" x2="406" y2="96" stroke="currentColor" stroke-width="1.3" marker-end="url(#q24-arr)"/>
</svg>

<table>
  <tr><th>Aktivite</th><th>Öncül</th><th>Süre</th><th>\(ES\)</th><th>\(EF\)</th><th>\(LS\)</th><th>\(LF\)</th><th>Slack (\(TF\))</th><th>Kritik?</th></tr>
  <tr><td>A</td><td>-</td><td>3</td><td>0</td><td>3</td><td>0</td><td>3</td><td>0</td><td>Evet</td></tr>
  <tr><td>B</td><td>A</td><td>6</td><td>3</td><td>9</td><td>23</td><td>29</td><td>20</td><td>Hayır</td></tr>
  <tr><td>C</td><td>A</td><td>14</td><td>3</td><td>17</td><td>3</td><td>17</td><td>0</td><td>Evet</td></tr>
  <tr><td>D</td><td>C</td><td>8</td><td>17</td><td>25</td><td>17</td><td>25</td><td>0</td><td>Evet</td></tr>
  <tr><td>E</td><td>D</td><td>4</td><td>25</td><td>29</td><td>25</td><td>29</td><td>0</td><td>Evet</td></tr>
  <tr><td>F</td><td>B, E</td><td>8</td><td>29</td><td>37</td><td>29</td><td>37</td><td>0</td><td>Evet</td></tr>
  <tr><td>G</td><td>F</td><td>9</td><td>37</td><td>46</td><td>37</td><td>46</td><td>0</td><td>Evet</td></tr>
</table>
<div class="box"><strong>Kritik yol:</strong> \(A \to C \to D \to E \to F \to G\), toplam proje süresi <strong>46 gün</strong>. (Alternatif yol \(A\text{–}B\text{–}F\text{–}G = 26\) gün.)</div>

<h4>b) Kuadratik Maliyetli Crashing NLP Formülasyonu</h4>
<p><strong>Karar değişkenleri:</strong></p>
<ul>
  <li>\(A, B, C, D, E, F, G \ge 0\): İlgili aktivitenin kısaltıldığı (crash) gün sayısı.</li>
  <li>\(t_i \ge 0\): \(i \in \{A,B,C,D,E,F,G\}\) aktivitesinin başlangıç zamanı (gün); \(T \ge 0\): proje tamamlanma zamanı.</li>
</ul>
<p>Her aktivite en fazla 1 güne kadar düşürülebileceğinden üst sınır \(d_i - 1\)'dir (\(A \le 2,\ B \le 5,\ C \le 13,\ D \le 7,\ E \le 3,\ F \le 7,\ G \le 8\)):</p>
\[\begin{aligned}
\min\ z &= 100A^2 + 80B^2 + 60C^2 + 70D^2 + 30E^2 + 20F^2 + 50G^2 \\
\text{s.t.}\quad
t_B &\ge t_A + (3 - A) \\
t_C &\ge t_A + (3 - A) \\
t_D &\ge t_C + (14 - C) \\
t_E &\ge t_D + (8 - D) \\
t_F &\ge t_B + (6 - B) \\
t_F &\ge t_E + (4 - E) \\
t_G &\ge t_F + (8 - F) \\
T &\ge t_G + (9 - G) \\
T &\le 30 \qquad (\text{30 gün veya daha az}) \\
0 &\le A \le 2,\quad 0 \le B \le 5,\quad 0 \le C \le 13,\quad 0 \le D \le 7, \\
0 &\le E \le 3,\quad 0 \le F \le 7,\quad 0 \le G \le 8, \\
t_i &\ge 0 \quad (\forall i \in \{A,B,C,D,E,F,G\})
\end{aligned}\]`,
  },
  {
    n: 75,
    topic: 'other',
    ref: [],
    title: 'PERT Tamamlanma Olasılığı (55 Gün)',
    q: String.raw`<p>Expected length of a project is 60 days and the variance of its length is 10.2 days. What is the probability that the project is completed within 55 days?</p>`,
    ans: String.raw`\(z = -1.5656 \ (\approx -1.57)\), \(P(T \le 55) = \Phi(-1.5656) = 0.0587\) (tabloda \(z=-1.57\) için \(0.0582\)).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; standart Winston PERT yöntemiyle çözülmüştür.</em></p>
<h4>1. Veriler ve Standart Sapma</h4>
<ul>
  <li>Beklenen proje süresi: \(\mu = 60\) gün</li>
  <li>Varyans: \(\sigma^2 = 10.2\)</li>
  <li>Standart sapma: \(\sigma = \sqrt{10.2} = 3.1937\) gün</li>
  <li>Hedef süre: \(T = 55\) gün</li>
</ul>

<h4>2. Standart Normal Değişken (\(z\)) ve Olasılık</h4>
\[z = \frac{T - \mu}{\sigma} = \frac{55 - 60}{\sqrt{10.2}} = -1.5656\]
\[P(X \le 55) = \Phi(-1.5656) = 1 - \Phi(1.5656) = 0.0587\]
<div class="box">Sınavdaki 2 ondalıklı \(z\)-tablosuyla okunursa \(z \approx -1.57\) için \(\Phi(-1.57) = 1 - 0.9418 = 0.0582\) (%5.82) bulunur; kesin değer %5.87'dir.</div>`,
  },
  {
    n: 83,
    topic: 'other',
    ref: [],
    title: 'MADM: SAW Yöntemi ile Bütçe Kesintisi Sıralaması',
    q: String.raw`<p>A significant budget reduction at the Istanbul Technical University left the Athletic Department short on operating funds compared to the previous year.<br>
The alternatives capable of realizing the proposed budget cuts included dropping an entire sport from the university's intercollegiate athletic family: the elimination of basketball program (A1), American football program (A2), curling program (A3). The Athletic Department decided on the following attributes to evaluate the alternatives: <u>the number of people directly affected negatively</u> (C1), <u>money saved</u> by the department after the sport was dropped (C2), <u>miscellaneous</u> (C3). The miscellaneous attribute considered the aggregated evaluation of the indigenous factors (how natural it was to have the sport), facility proximity, fan support, past success, and the facility required to maintain each sport. This category utilized a <u>five-point cost scale</u> ranging from very low to very high, with very low being the best for dropping.<br>
The decision matrix for the budget problem is given below:<br>
C1 was given a weight of 20%. C2 was weighted as 70% and C3 was weighted at 10%. Analyze the problem to find the preference order of alternatives by <u>SAW method</u>.</p>
<table>
  <tr><th rowspan="2">Programs</th><th colspan="3">Attributes</th></tr>
  <tr><th>C1</th><th>C2</th><th>C3</th></tr>
  <tr><td>A1: Drop basketball</td><td>30</td><td>174,140</td><td>Average (3)</td></tr>
  <tr><td>A2: Drop A. football</td><td>29</td><td>74,683</td><td>Low (2)</td></tr>
  <tr><td>A3: Drop curling</td><td>12</td><td>22,496</td><td>Very low (1)</td></tr>
</table>`,
    ans: String.raw`Tercih sırası: \(A_1 \succ A_2 \succ A_3\) (\(V_1 = 0.8133,\ V_2 = 0.4330,\ V_3 = 0.3904\)).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; Yoon &amp; Hwang MADM / SAW yöntemiyle çözülmüştür.</em></p>

<h4>1. Ölçüt Tipleri ve Ağırlıklar</h4>
<ul>
  <li><strong>C1 (olumsuz etkilenen kişi sayısı):</strong> Az olması tercih edilir \(\implies\) <strong>Cost (maliyet)</strong> ölçütü, \(w_1 = 0.20\).</li>
  <li><strong>C2 (tasarruf edilen para):</strong> Çok olması tercih edilir \(\implies\) <strong>Benefit (fayda)</strong> ölçütü, \(w_2 = 0.70\).</li>
  <li><strong>C3 (diğer faktörler, 5'li maliyet ölçeği):</strong> Very low (1) en iyi \(\implies\) <strong>Cost (maliyet)</strong> ölçütü, \(w_3 = 0.10\).</li>
</ul>

<h4>2. Doğrusal (Linear Ratio) Normalizasyon</h4>
<p>Yoon &amp; Hwang (1981) SAW standardına göre oran ölçeğini koruyan doğrusal normalizasyon kullanılır:</p>
\[r_{ij} = \frac{x_{ij}}{x_j^{\max}} \quad (\text{Benefit: } C_2), \qquad r_{ij} = \frac{x_j^{\min}}{x_{ij}} \quad (\text{Cost: } C_1, C_3)\]
<p>Burada \(x_1^{\min} = 12\), \(x_2^{\max} = 174140\), \(x_3^{\min} = 1\):</p>
<table>
  <tr><th>Alternatif</th><th>\(r_{i1} = 12 / x_{i1}\)</th><th>\(r_{i2} = x_{i2} / 174140\)</th><th>\(r_{i3} = 1 / x_{i3}\)</th></tr>
  <tr><td>A1 (Basketball)</td><td>\(12 / 30 = 0.4000\)</td><td>\(174140 / 174140 = 1.0000\)</td><td>\(1 / 3 = 0.3333\)</td></tr>
  <tr><td>A2 (A. Football)</td><td>\(12 / 29 = 0.4138\)</td><td>\(74683 / 174140 = 0.4289\)</td><td>\(1 / 2 = 0.5000\)</td></tr>
  <tr><td>A3 (Curling)</td><td>\(12 / 12 = 1.0000\)</td><td>\(22496 / 174140 = 0.1292\)</td><td>\(1 / 1 = 1.0000\)</td></tr>
</table>

<h4>3. SAW Skorları (\(V_i = \sum_{j=1}^3 w_j r_{ij}\)) ve Sıralama</h4>
<ul>
  <li>\(V(A_1) = 0.20(0.4000) + 0.70(1.0000) + 0.10(0.3333) = 0.0800 + 0.7000 + 0.0333 = \mathbf{0.8133}\)</li>
  <li>\(V(A_2) = 0.20(0.4138) + 0.70(0.4289) + 0.10(0.5000) = 0.0828 + 0.3002 + 0.0500 = \mathbf{0.4330}\)</li>
  <li>\(V(A_3) = 0.20(1.0000) + 0.70(0.1292) + 0.10(1.0000) = 0.2000 + 0.0904 + 0.1000 = \mathbf{0.3904}\)</li>
</ul>
<div class="box"><strong>Tercih sırası:</strong> \(A_1 \succ A_2 \succ A_3\) (en uygun seçenek \(A_1\): basketbol programını kaldırmak).<br><small>Not: Min–max doğrusal normalizasyon kullanılsaydı da (\(V_1=0.7000,\ V_2=0.3020,\ V_3=0.3000\)) aynı sıralama \(A_1 \succ A_2 \succ A_3\) elde edilir.</small></div>`,
  },
  {
    n: 99,
    topic: 'other',
    ref: [],
    title: 'MADM Temel Kavramlar & Normalizasyon (Tchebycheff / Manhattan)',
    q: String.raw`<ol type="a">
  <li>Why may decision making be defined as intentional and reflective choice in response to perceived needs? To answer this question please fill in the blanks below:<br>
    Intentional choice is a choice which is done ........................................................<br>
    Reflective choice is a choice which affects ........................................................<br>
    Perceived needs are based on the definition of ........................................................</li>
  <li>Consider a multi attribute decision making problem is being solved and the data is given at a decision matrix. Please define \(x_{ij}, r_{ij}, v_{ij}, w_j\)</li>
  <li>If you are using Tchebycheff distance based (linear) normalization method,<br>
    What is the highest normalized value? ................<br>
    What is the lowest normalized value? ................</li>
  <li>For a decision problem of which movies to go, give an example for each of the attribute type:<br>
    Benefit attribute: ........................................................<br>
    Cost attribute: ........................................................<br>
    Nonmonotonic attribute: ........................................................</li>
  <li>Assume that the cost of four alternatives are 11, 2, 12, and 6 respectively. Normalize these costs by Manhattan distance based normalization.</li>
</ol>`,
    ans: String.raw`b) \(x_{ij}, r_{ij}, v_{ij}, w_j\); c) Tchebycheff en yüksek \(= 1\), en düşük \(= x_j^{\min}/x_j^{\max}\) (min–max'ta 0); e) \((1/x_i)/\sum(1/x_k) \Rightarrow 0.1081, 0.5946, 0.0991, 0.1982\).`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; Yoon &amp; Hwang MADM çerçevesi ve İTÜ ders slaytlarındaki standart tanımlarla çözülmüştür.</em></p>

<h4>a) Karar Verme Tanımındaki Boşluklar (Kleindorfer, Kunreuther &amp; Shoemaker)</h4>
<ul>
  <li><strong>Intentional choice</strong> is a choice which is done <em>deliberately / purposefully to achieve an objective</em> (amaçlı ve bilinçli olarak, rastlantısal değil).</li>
  <li><strong>Reflective choice</strong> is a choice which affects <em>future decisions and outcomes through thinking, evaluation, and learning</em> (geçmiş deneyim ve sonuçları değerlendirip gelecekteki kararları etkileyen).</li>
  <li><strong>Perceived needs</strong> are based on the definition of <em>the problem — the gap between the current state and the desired state</em> (mevcut durum ile arzulanan durum arasındaki fark / problem tanımı).</li>
</ul>

<h4>b) Karar Matrisi Notasyonu</h4>
<ul>
  <li>\(x_{ij}\): \(i\). alternatifin \(j\). ölçüt (attribute) altındaki ham performans değeri.</li>
  <li>\(r_{ij}\): \(i\). alternatifin \(j\). ölçüt altındaki <strong>normalize edilmiş</strong> (birimsiz) değeri.</li>
  <li>\(v_{ij} = w_j r_{ij}\): \(i\). alternatifin \(j\). ölçüt altındaki <strong>ağırlıklandırılmış normalize</strong> değeri.</li>
  <li>\(w_j\): \(j\). ölçütün göreli önem <strong>ağırlığı</strong> (genellikle \(\sum_j w_j = 1,\ w_j \ge 0\)).</li>
</ul>

<h4>c) Tchebycheff (\(L_\infty\)) / Doğrusal Normalizasyon Sınırları</h4>
<p>Tchebycheff mesafesine dayalı doğrusal normalizasyonda (\(r_{ij} = x_{ij} / \max_k x_{kj}\) fayda; \(r_{ij} = \min_k x_{kj} / x_{ij}\) maliyet):</p>
<ul>
  <li><strong>En yüksek normalize değer:</strong> \(1\) (en iyi alternatif tarafından alınır).</li>
  <li><strong>En düşük normalize değer:</strong> \(x_j^{\min} / x_j^{\max}\) (pozitif verilerde \(> 0\); eğer en küçük ham değer \(0\) ise \(0\)). <em>Not:</em> Min–max doğrusal normalizasyon \(\frac{x_{ij} - x_j^{\min}}{x_j^{\max} - x_j^{\min}}\) kullanılıyorsa en düşük değer tam olarak \(0\)'dır.</li>
</ul>

<h4>d) Sinema Seçimi İçin Ölçüt Türü Örnekleri</h4>
<ul>
  <li><strong>Benefit (Fayda):</strong> IMDb puanı, izleyici değerlendirmesi veya görsel efekt kalitesi (yüksek olması daha iyi).</li>
  <li><strong>Cost (Maliyet):</strong> Bilet fiyatı, sinemaya ulaşım süresi veya kuyrukta bekleme süresi (düşük olması daha iyi).</li>
  <li><strong>Nonmonotonic (Monoton olmayan):</strong> Film süresi (ör. 110–120 dakika ideal; çok kısa da çok uzun da istenmez) veya salon sıcaklığı.</li>
</ul>

<h4>e) Maliyetlerin Manhattan (\(L_1\)) Mesafesiyle Normalizasyonu</h4>
<p>Verilen değerler \(x = (11,\ 2,\ 12,\ 6)\) bir <strong>cost (maliyet)</strong> ölçütü olduğundan, yüksek normalize değerin daha iyi alternatifi temsil etmesi için önce \(1/x_i\) ters dönüşümü uygulanır ve \(L_1\) normuna bölünür:</p>
\[r_i = \frac{1/x_i}{\sum_{k=1}^4 (1/x_k)}\]
<ul>
  <li>Tersler: \(1/11 = 0.0909,\quad 1/2 = 0.5000,\quad 1/12 = 0.0833,\quad 1/6 = 0.1667\)</li>
  <li>Toplam: \(\sum_{k=1}^4 (1/x_k) = 0.0909 + 0.5000 + 0.0833 + 0.1667 = 0.8409\)</li>
  <li>Normalize değerler:
    \(r_1 = 0.0909 / 0.8409 = \mathbf{0.1081}\),
    \(r_2 = 0.5000 / 0.8409 = \mathbf{0.5946}\),
    \(r_3 = 0.0833 / 0.8409 = \mathbf{0.0991}\),
    \(r_4 = 0.1667 / 0.8409 = \mathbf{0.1982}\) (toplam \(= 1.0000\)).
  </li>
</ul>
<p><small>Not: Ters dönüşüm yapılmadan ham maliyet payı (\(r_i = x_i / \sum x_k\)) alınırsa \(\sum x_k = 31\) için \(0.3548,\ 0.0645,\ 0.3871,\ 0.1935\) bulunur; ancak bu durumda düşük değer daha iyi kalır.</small></p>`,
  },
  {
    n: 110,
    topic: 'other',
    ref: [],
    title: 'MADM Ölçüt Özellikleri & Classification vs Sorting',
    q: String.raw`<ol type="a">
  <li>Why attributes are multiple, conflicting, weighted, and incommensurable in MADM?</li>
  <li>What is the difference between classification and sorting?</li>
</ol>`,
    ans: String.raw`a) Çok boyutlu gerçek kararlar (çelişen hedefler, farklı önemler ve farklı birimler); b) Classification sırasız/nominal gruplara, sorting ise tercihe göre sıralı kategorilere atamadır.`,
    sol: String.raw`<p><em>Not: Bu soru ders notları dışındadır; Yoon &amp; Hwang MADM temelleriyle yanıtlanmıştır.</em></p>

<h4>a) MADM'de Ölçütlerin (Attributes) Dört Temel Özelliği</h4>
<ul>
  <li><strong>Multiple (Çoklu):</strong> Gerçek hayat karar problemleri tek bir ölçüte indirgenemez; performans, maliyet, risk, kalite gibi birden fazla boyutu aynı anda değerlendirmeyi gerektirir.</li>
  <li><strong>Conflicting (Çelişen):</strong> Ölçütler genellikle birbirine zıt yönde hareket eder; birini iyileştirmek (ör. yüksek kalite) diğerini kötüleştirir (ör. düşük maliyet), bu yüzden tüm ölçütleri aynı anda eniyileyen tek bir baskın çözüm yoktur.</li>
  <li><strong>Weighted (Ağırlıklı):</strong> Karar verici gözünde tüm ölçütler eşit önemde değildir; öncelikleri yansıtmak için ölçütlere farklı önem ağırlıkları (\(w_j\)) atanır.</li>
  <li><strong>Incommensurable (Ortak birime indirgenemez):</strong> Ölçütler farklı birim ve ölçeklerde ölçülür (TL, saat, km, 1–5 likert puanı gibi); doğrudan toplanabilmeleri için normalizasyon gerekir.</li>
</ul>

<h4>b) Classification ve Sorting Arasındaki Fark</h4>
<ul>
  <li><strong>Sorting (Sıralı Sınıflandırma / \(\beta\)-problematiği):</strong> Alternatifler, aralarında kesin bir <strong>tercih sırası bulunan</strong> önceden tanımlı kategorilere atanır (ör. <em>Kabul / Bekleme Listesi / Red</em> veya <em>A / B / C kalite sınıfı</em>). Bir alternatifin kategorisi, referans eşik profillerine göre iyi/kötü olma düzeyini ifade eder.</li>
  <li><strong>Classification (Nominal Sınıflandırma):</strong> Alternatifler, aralarında <strong>tercih sırası bulunmayan</strong> (sırasız / nominal) önceden tanımlı gruplara atanır (ör. müşteri tipine, hastalık tanısına veya ürün ailesine göre gruplama; bir grubun diğerinden üstün olması gerekmez).</li>
</ul>`,
  },
]);
