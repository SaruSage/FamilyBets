/**
 * Maison Noir — Agregador do Acervo de 330 Questões do Quiz
 * - 110 Bíblicas (100 Médio-Fácil + 10 Difícil)
 * - 220 Conhecimento Geral (200 Médio-Fácil + 20 Difícil)
 * Total: 330 questões (50 originais + 250 novas médio-fácil + 30 novas difíceis)
 */
(function () {
  const QUESTIONS = []
    .concat(window.NoirQuizBiblical || [])
    .concat(window.NoirQuizGeneral || []);

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Sorteia `count` perguntas (padrão 20) embaralhadas de todo o acervo de 330,
   * também embaralhando a ordem das 3 opções de cada pergunta.
   */
  function drawQuizRound(count = 20) {
    return shuffle(QUESTIONS)
      .slice(0, Math.min(count, QUESTIONS.length))
      .map((q) => {
        const indexed = q.options.map((text, idx) => ({
          text,
          isCorrect: idx === q.answer
        }));
        const mixed = shuffle(indexed);
        return {
          id: q.id,
          category: q.category,
          difficulty: q.difficulty || "Médio-Fácil",
          question: q.question,
          options: mixed.map((item) => item.text),
          answer: mixed.findIndex((item) => item.isCorrect)
        };
      });
  }

  window.NoirQuizData = {
    QUESTIONS,
    drawQuizRound
  };
})();
