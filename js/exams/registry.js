/* Çıkmış sorular (END332E previous exam questions): konu listesi + kayıt. Batch dosyaları js/exams/bNN.js
   OR.addExam([...]) ile soru ekler. Matematik KaTeX ile: satır içi \( … \), blok \[ … \] ($ kullanılmaz, para birimi için serbest). */
(function () {
  const OR = window.OR;
  OR.exams = {
    topics: [
      { id: 'ip-form', title: 'IP Formülasyonu', icon: '🧩', refs: ['1.0', '1.1', '1.3', '1.4', '1.5', '1.6', '1.7', '1.8'] },
      { id: 'bnb', title: 'Branch & Bound (IP, Knapsack)', icon: '🌳', refs: ['2.4', '2.5', '2.5.1', '2.5.2', '2.5.3'] },
      { id: 'comb', title: 'Kombinatoryal: Scheduling, TSP, Euler/Hamilton', icon: '🗺️', refs: ['2.6.1', '2.6.2', '2.7'] },
      { id: 'cut', title: 'Cutting Plane (Gomory Cut)', icon: '✂️', refs: ['2.9'] },
      { id: 'gp', title: 'Goal Programming', icon: '🎯', refs: ['3.0', '3.2.1', '3.2.2'] },
      { id: 'nlp-form', title: 'NLP: Formülasyon & Convexity', icon: '📐', refs: ['4.2', '4.4'] },
      { id: 'nlp-search', title: 'NLP: Durağan Noktalar, GSS, Gradient, Newton', icon: '🔍', refs: ['4.5', '4.6'] },
      { id: 'nlp-con', title: 'NLP: Lagrange & KKT', icon: '⚖️', refs: ['4.7.1', '4.7.2'] },
      { id: 'ipm', title: 'Interior Point', icon: '🧭', refs: ['5.0'] },
      { id: 'dp', title: 'Dynamic Programming', icon: '🔁', refs: ['6.1', '6.2', '6.4', '6.5', '6.5.2', '6.6', '6.7', '6.8'] },
      { id: 'other', title: 'Ders notu dışı: CPM/PERT & MADM', icon: '📎', refs: [] },
    ],
    list: [],
  };
  OR.addExam = function (arr) {
    (arr || []).forEach((q) => OR.exams.list.push(q));
    OR.exams.list.sort((a, b) => a.n - b.n);
  };
})();
