/**
 * Maison Noir — Acervo de 50 Questões do Quiz
 * Exatamente 20 questões Bíblicas + 30 questões de Conhecimento Geral (nível médio-fácil)
 * Cada questão possui 3 opções e apenas 1 verdadeira (answer: índice 0, 1 ou 2).
 */
(function () {
  const QUESTIONS = [
    // =========================================================================
    // 20 QUESTÕES BÍBLICAS
    // =========================================================================
    {
      id: "B01",
      category: "Bíblica",
      question: "Quem construiu a arca para sobreviver ao grande dilúvio?",
      options: ["Moisés", "Noé", "Abraão"],
      answer: 1
    },
    {
      id: "B02",
      category: "Bíblica",
      question: "Qual jovem pastor derrotou o gigante Golias com uma funda e uma pedra?",
      options: ["Davi", "Salomão", "Sansão"],
      answer: 0
    },
    {
      id: "B03",
      category: "Bíblica",
      question: "Em qual cidade Jesus nasceu, segundo os Evangelhos?",
      options: ["Nazaré", "Jerusalém", "Belém"],
      answer: 2
    },
    {
      id: "B04",
      category: "Bíblica",
      question: "Quantos dias e noites choveu sobre a terra durante o dilúvio de Noé?",
      options: ["40 dias e 40 noites", "7 dias e 7 noites", "12 dias e 12 noites"],
      answer: 0
    },
    {
      id: "B05",
      category: "Bíblica",
      question: "Qual profeta foi engolido por um grande peixe após tentar fugir de Nínive?",
      options: ["Elias", "Jonas", "Daniel"],
      answer: 1
    },
    {
      id: "B06",
      category: "Bíblica",
      question: "Quem recebeu as tábuas dos Dez Mandamentos no Monte Sinai?",
      options: ["Josué", "Arão", "Moisés"],
      answer: 2
    },
    {
      id: "B07",
      category: "Bíblica",
      question: "Qual personagem bíblico foi lançado na cova dos leões e saiu ileso?",
      options: ["Daniel", "José", "Samuel"],
      answer: 0
    },
    {
      id: "B08",
      category: "Bíblica",
      question: "Quantos apóstolos Jesus escolheu originalmente para segui-lo de perto?",
      options: ["10", "12", "14"],
      answer: 1
    },
    {
      id: "B09",
      category: "Bíblica",
      question: "Qual foi o primeiro milagre público de Jesus narrado no Evangelho de João?",
      options: ["Multiplicar pães e peixes", "Acalmar a tempestade", "Transformar água em vinho"],
      answer: 2
    },
    {
      id: "B10",
      category: "Bíblica",
      question: "Qual rei de Israel ficou mundialmente conhecido por sua grande sabedoria?",
      options: ["Salomão", "Saul", "Herodes"],
      answer: 0
    },
    {
      id: "B11",
      category: "Bíblica",
      question: "Qual é o primeiro livro da Bíblia?",
      options: ["Êxodo", "Gênesis", "Salmos"],
      answer: 1
    },
    {
      id: "B12",
      category: "Bíblica",
      question: "Quem era o homem cuja força extraordinária estava ligada a não cortar os cabelos?",
      options: ["Gideão", "Golias", "Sansão"],
      answer: 2
    },
    {
      id: "B13",
      category: "Bíblica",
      question: "Qual mar Deus abriu para o povo de Israel atravessar ao sair do Egito?",
      options: ["Mar Vermelho", "Mar Morto", "Mar da Galileia"],
      answer: 0
    },
    {
      id: "B14",
      category: "Bíblica",
      question: "Quem batizou Jesus nas águas do rio Jordão?",
      options: ["Pedro", "João Batista", "Tiago"],
      answer: 1
    },
    {
      id: "B15",
      category: "Bíblica",
      question: "Qual livro da Bíblia é famoso por reunir cânticos e orações, como 'O Senhor é o meu pastor'?",
      options: ["Provérbios", "Eclesiastes", "Salmos"],
      answer: 2
    },
    {
      id: "B16",
      category: "Bíblica",
      question: "Qual discípulo negou conhecer Jesus três vezes antes de o galo cantar?",
      options: ["Pedro", "Tomé", "André"],
      answer: 0
    },
    {
      id: "B17",
      category: "Bíblica",
      question: "Quem recebeu de seu pai Jacó uma túnica colorida e depois se tornou governador do Egito?",
      options: ["Benjamim", "José", "Isaque"],
      answer: 1
    },
    {
      id: "B18",
      category: "Bíblica",
      question: "Qual é o último livro do Novo Testamento?",
      options: ["Atos dos Apóstolos", "Hebreus", "Apocalipse"],
      answer: 2
    },
    {
      id: "B19",
      category: "Bíblica",
      question: "Quem era a rainha que corajosamente intercedeu pelo povo judeu na Pérsia?",
      options: ["Ester", "Rute", "Débora"],
      answer: 0
    },
    {
      id: "B20",
      category: "Bíblica",
      question: "Segundo o relato da Criação em Gênesis, em qual dia Deus descansou?",
      options: ["No sexto dia", "No sétimo dia", "No quinto dia"],
      answer: 1
    },

    // =========================================================================
    // 30 QUESTÕES DE CONHECIMENTO GERAL (NÍVEL MÉDIO-FÁCIL)
    // =========================================================================
    {
      id: "G01",
      category: "Conhecimento Geral",
      question: "Qual é o maior planeta do Sistema Solar?",
      options: ["Saturno", "Júpiter", "Netuno"],
      answer: 1
    },
    {
      id: "G02",
      category: "Conhecimento Geral",
      question: "Qual é a capital da França?",
      options: ["Paris", "Lyon", "Marselha"],
      answer: 0
    },
    {
      id: "G03",
      category: "Conhecimento Geral",
      question: "Quantos continentes existem na divisão geográfica mais ensinada no Brasil?",
      options: ["5", "6", "7"],
      answer: 1
    },
    {
      id: "G04",
      category: "Conhecimento Geral",
      question: "Qual artista renascentista pintou a famosa obra 'Mona Lisa'?",
      options: ["Michelangelo", "Rafael", "Leonardo da Vinci"],
      answer: 2
    },
    {
      id: "G05",
      category: "Conhecimento Geral",
      question: "Qual é o símbolo químico da água?",
      options: ["H2O", "CO2", "O2"],
      answer: 0
    },
    {
      id: "G06",
      category: "Conhecimento Geral",
      question: "Em que ano o Brasil declarou sua independência de Portugal?",
      options: ["1889", "1822", "1500"],
      answer: 1
    },
    {
      id: "G07",
      category: "Conhecimento Geral",
      question: "Qual é o maior oceano do planeta Terra?",
      options: ["Oceano Atlântico", "Oceano Índico", "Oceano Pacífico"],
      answer: 2
    },
    {
      id: "G08",
      category: "Conhecimento Geral",
      question: "Qual país é conhecido como a 'Terra do Sol Nascente'?",
      options: ["Japão", "China", "Coreia do Sul"],
      answer: 0
    },
    {
      id: "G09",
      category: "Conhecimento Geral",
      question: "Quantos estados possui o Brasil (sem contar o Distrito Federal)?",
      options: ["24", "26", "27"],
      answer: 1
    },
    {
      id: "G10",
      category: "Conhecimento Geral",
      question: "Qual é o animal terrestre mais rápido do mundo?",
      options: ["Leão", "Cavalo", "Guepardo"],
      answer: 2
    },
    {
      id: "G11",
      category: "Conhecimento Geral",
      question: "Qual planeta é apelidado de 'Planeta Vermelho'?",
      options: ["Marte", "Vênus", "Mercúrio"],
      answer: 0
    },
    {
      id: "G12",
      category: "Conhecimento Geral",
      question: "Qual é o metal mais precioso cujo símbolo químico é 'Au'?",
      options: ["Prata", "Ouro", "Alumínio"],
      answer: 1
    },
    {
      id: "G13",
      category: "Conhecimento Geral",
      question: "Em qual cidade brasileira fica o monumento do Cristo Redentor?",
      options: ["São Paulo", "Salvador", "Rio de Janeiro"],
      answer: 2
    },
    {
      id: "G14",
      category: "Conhecimento Geral",
      question: "Quantos minutos existem em duas horas e meia?",
      options: ["150 minutos", "120 minutos", "180 minutos"],
      answer: 0
    },
    {
      id: "G15",
      category: "Conhecimento Geral",
      question: "Qual instrumento musical possui tradicionalmente 88 teclas?",
      options: ["Acordeão", "Piano", "Harpa"],
      answer: 1
    },
    {
      id: "G16",
      category: "Conhecimento Geral",
      question: "Qual é o maior órgão do corpo humano?",
      options: ["Fígado", "Pulmão", "Pele"],
      answer: 2
    },
    {
      id: "G17",
      category: "Conhecimento Geral",
      question: "Quem escreveu a famosa peça teatral 'Romeu e Julieta'?",
      options: ["William Shakespeare", "Machado de Assis", "Victor Hugo"],
      answer: 0
    },
    {
      id: "G18",
      category: "Conhecimento Geral",
      question: "Qual é o idioma oficial da Argentina?",
      options: ["Português", "Espanhol", "Italiano"],
      answer: 1
    },
    {
      id: "G19",
      category: "Conhecimento Geral",
      question: "Qual gás as plantas absorvem principalmente durante a fotossíntese?",
      options: ["Oxigênio", "Nitrogênio", "Gás carbônico (CO2)"],
      answer: 2
    },
    {
      id: "G20",
      category: "Conhecimento Geral",
      question: "Qual país sediou a primeira Copa do Mundo de Futebol, em 1930?",
      options: ["Uruguai", "Brasil", "Itália"],
      answer: 0
    },
    {
      id: "G21",
      category: "Conhecimento Geral",
      question: "Qual é o deserto quente mais extenso do mundo?",
      options: ["Deserto do Atacama", "Deserto do Saara", "Deserto de Gobi"],
      answer: 1
    },
    {
      id: "G22",
      category: "Conhecimento Geral",
      question: "Quantos lados tem um hexágono?",
      options: ["5", "8", "6"],
      answer: 2
    },
    {
      id: "G23",
      category: "Conhecimento Geral",
      question: "Qual é a moeda oficial utilizada na maior parte da União Europeia?",
      options: ["Euro", "Libra Esterlina", "Franco"],
      answer: 0
    },
    {
      id: "G24",
      category: "Conhecimento Geral",
      question: "Qual é o nome do satélite natural da Terra?",
      options: ["Europa", "Lua", "Titã"],
      answer: 1
    },
    {
      id: "G25",
      category: "Conhecimento Geral",
      question: "Em qual país ficam localizadas as famosas Pirâmides de Gizé?",
      options: ["México", "Grécia", "Egito"],
      answer: 2
    },
    {
      id: "G26",
      category: "Conhecimento Geral",
      question: "Qual vitamina é famosa por estar presente em abundância na laranja e no limão?",
      options: ["Vitamina C", "Vitamina B12", "Vitamina K"],
      answer: 0
    },
    {
      id: "G27",
      category: "Conhecimento Geral",
      question: "Qual é o maior rio em volume de água do mundo?",
      options: ["Rio Nilo", "Rio Amazonas", "Rio Mississipi"],
      answer: 1
    },
    {
      id: "G28",
      category: "Conhecimento Geral",
      question: "Qual cor resulta da mistura de azul com amarelo na pintura tradicional?",
      options: ["Roxo", "Laranja", "Verde"],
      answer: 2
    },
    {
      id: "G29",
      category: "Conhecimento Geral",
      question: "Quem inventou o avião 14-Bis, voando em Paris em 1906?",
      options: ["Alberto Santos-Dumont", "Thomas Edison", "Nikola Tesla"],
      answer: 0
    },
    {
      id: "G30",
      category: "Conhecimento Geral",
      question: "Quantas horas possui um dia completo na Terra?",
      options: ["12 horas", "24 horas", "36 horas"],
      answer: 1
    }
  ];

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
   * Sorteia `count` perguntas (padrão 20) embaralhadas do acervo de 50,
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
