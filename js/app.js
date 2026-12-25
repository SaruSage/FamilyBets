/**
 * Maison Noir — Controlador Principal da Aplicação
 */
(function () {
  const Store = window.NoirStore;
  const Avatars = window.NoirAvatars;
  const AudioFX = window.NoirAudio;
  const QuizData = window.NoirQuizData;

  // ===========================================================================
  // ESTADO DA APLICAÇÃO
  // ===========================================================================
  const state = {
    user: null,
    currentView: "auth",
    authMode: "login", // "login" | "register"

    // Quiz state
    quiz: null,

    // Slots state
    slots: {
      spinning: false,
      spins: 0,
      totalWagered: 0,
      totalWon: 0
    },

    // Auction room state
    roomCode: null,
    room: null,
    participants: [],
    unsubRoom: null,
    doleTimer: null,
    doleRunId: 0,
    doleBidSnapshot: null,
    lastDoleStagePlayed: 0,
    lastWinnerRoundPlayed: -1,
    lastBonusIdSeen: null,
    lastTransferIdSeen: null,
    bonusTarget: null // "ALL" | participant object
  };

  const SLOT_SYMBOLS = ["💎", "🎩", "🎷", "🍸", "♠️", "💰", "🔑"];

  // ===========================================================================
  // HELPERS DE DOM E UI
  // ===========================================================================
  const $ = (id) => document.getElementById(id);

  function showToast(message, variant = "default") {
    const container = $("toast-container");
    const el = document.createElement("div");
    el.className = "toast" + (variant !== "default" ? ` toast-${variant}` : "");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-8px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function showView(viewName) {
    const map = {
      auth: $("view-auth"),
      launch: $("view-launch"),
      games: $("view-games"),
      quiz: $("view-quiz"),
      slots: $("view-slots"),
      "auction-hub": $("view-auction-hub"),
      "auction-room": $("view-auction-room")
    };
    Object.entries(map).forEach(([name, el]) => {
      if (!el) return;
      el.classList.toggle("hidden", name !== viewName);
    });
    state.currentView = viewName;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openModal(id) {
    const el = $(id);
    if (el) el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = $(id);
    if (el) el.classList.add("hidden");
  }

  function formatCredits(val) {
    return Number(val || 0).toLocaleString("pt-BR");
  }

  function syncUserDisplays() {
    const u = state.user;
    if (!u) return;
    const creditsStr = formatCredits(u.credits);

    $("launch-avatar-img").src = u.avatar;
    $("launch-user-name").textContent = u.firstName;
    $("launch-user-bday").textContent = `Aniversário: ${u.birthday}`;
    $("launch-transfer-code").textContent = u.transferCode || "------";
    $("launch-credits").textContent = creditsStr;

    $("games-credits").textContent = creditsStr;
    $("quiz-credits").textContent = creditsStr;
    $("slots-credits").textContent = creditsStr;
    $("auction-hub-credits").textContent = creditsStr;
    $("room-user-credits").textContent = creditsStr;
    $("transfer-available-credits").textContent = creditsStr;
    $("transfer-my-code").textContent = u.transferCode || "------";
  }

  // ===========================================================================
  // AUTENTICAÇÃO (LOGIN / CADASTRO)
  // ===========================================================================
  function initAuthUI() {
    const daySelect = $("auth-bday-day");
    for (let d = 1; d <= 31; d++) {
      const opt = document.createElement("option");
      const str = String(d).padStart(2, "0");
      opt.value = str;
      opt.textContent = str;
      daySelect.appendChild(opt);
    }

    const tabLogin = $("tab-login");
    const tabRegister = $("tab-register");
    const submitLabel = $("auth-submit-btn").querySelector(".btn-label");
    const footerNote = $("auth-footer-note");

    function setAuthMode(mode) {
      state.authMode = mode;
      tabLogin.classList.toggle("active", mode === "login");
      tabLogin.setAttribute("aria-selected", String(mode === "login"));
      tabRegister.classList.toggle("active", mode === "register");
      tabRegister.setAttribute("aria-selected", String(mode === "register"));
      $("auth-error").classList.add("hidden");

      if (mode === "login") {
        submitLabel.textContent = "Entrar no Salão";
        footerNote.innerHTML =
          'Primeira vez no salão? Clique em <strong>Criar Conta</strong> acima para receber <strong>50 créditos</strong> iniciais.';
      } else {
        submitLabel.textContent = "Criar Conta e Entrar";
        footerNote.innerHTML =
          "Ao criar sua conta, você recebe <strong>50 créditos</strong> iniciais. Guarde sua senha de 6 dígitos!";
      }
    }

    tabLogin.addEventListener("click", () => setAuthMode("login"));
    tabRegister.addEventListener("click", () => setAuthMode("register"));

    $("auth-pin").addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
    });

    $("toggle-pin-vis").addEventListener("click", () => {
      const inp = $("auth-pin");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    $("auth-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("auth-error");
      errBox.classList.add("hidden");

      const firstName = $("auth-name").value.trim().split(/\s+/)[0] || "";
      const day = $("auth-bday-day").value;
      const month = $("auth-bday-month").value;
      const pin = $("auth-pin").value.trim();

      if (!firstName || firstName.length < 2) {
        errBox.textContent = "Informe seu primeiro nome (mínimo 2 letras).";
        errBox.classList.remove("hidden");
        return;
      }
      if (!day || !month) {
        errBox.textContent = "Selecione o dia e o mês do seu aniversário.";
        errBox.classList.remove("hidden");
        return;
      }
      if (!/^\d{6}$/.test(pin)) {
        errBox.textContent = "A senha deve conter exatamente 6 números.";
        errBox.classList.remove("hidden");
        return;
      }

      const birthday = `${day}/${month}`;
      const btn = $("auth-submit-btn");
      btn.disabled = true;

      try {
        if (state.authMode === "register") {
          await Store.register({ firstName, birthday, pin });
          showToast(`Bem-vindo(a), ${firstName}! Você recebeu 50 créditos iniciais.`, "gold");
        } else {
          await Store.login({ firstName, birthday, pin });
          showToast(`Bem-vindo(a) de volta, ${firstName}!`);
        }
        $("auth-pin").value = "";
      } catch (err) {
        errBox.textContent = err.message || "Erro ao autenticar.";
        errBox.classList.remove("hidden");
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ===========================================================================
  // AVATAR / FOTO DE PERFIL
  // ===========================================================================
  function initAvatarModal() {
    const grid = $("avatar-presets-grid");
    Avatars.PRESETS.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-avatar-btn";
      btn.title = preset.label;
      btn.innerHTML = `<img src="${preset.url}" alt="${preset.label}" />`;
      btn.addEventListener("click", async () => {
        try {
          await Store.updateAvatar(preset.url, state.roomCode);
          closeModal("modal-avatar");
          showToast("Foto de perfil atualizada!", "gold");
        } catch (err) {
          showToast(err.message || "Erro ao atualizar avatar.", "error");
        }
      });
      grid.appendChild(btn);
    });

    $("launch-avatar-btn").addEventListener("click", () => {
      openModal("modal-avatar");
    });

    $("avatar-file-input").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const compressed = await Avatars.compressAvatarFile(file);
        await Store.updateAvatar(compressed, state.roomCode);
        closeModal("modal-avatar");
        showToast("Sua foto de perfil foi atualizada!", "gold");
      } catch (err) {
        showToast(err.message || "Não foi possível carregar a imagem.", "error");
      } finally {
        e.target.value = "";
      }
    });
  }

  // ===========================================================================
  // TRANSFERÊNCIA DE CRÉDITOS ENTRE JOGADORES (CARTEIRA — CÓDIGO 6 DÍGITOS)
  // ===========================================================================
  function openTransferModal() {
    const errBox = $("transfer-error");
    if (errBox) errBox.classList.add("hidden");
    const form = $("transfer-form");
    if (form) form.reset();
    const avail = $("transfer-available-credits");
    if (avail) {
      avail.textContent = formatCredits(state.user ? state.user.credits : 0);
    }
    const myCode = $("transfer-my-code");
    if (myCode) {
      myCode.textContent = (state.user && state.user.transferCode) || "------";
    }
    openModal("modal-transfer");
  }

  function initTransferModal() {
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest("#btn-open-transfer")) {
        openTransferModal();
      }
    });

    $("btn-copy-my-code").addEventListener("click", async () => {
      const code = state.user && state.user.transferCode;
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Seu código ${code} foi copiado!`, "gold");
      } catch {
        showToast(`Seu código de transferência: ${code}`);
      }
    });

    $("transfer-code").addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
    });

    document.querySelectorAll(".transfer-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("transfer-amount").value = btn.dataset.transfer;
      });
    });

    $("transfer-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("transfer-error");
      errBox.classList.add("hidden");

      const transferCode = $("transfer-code").value.replace(/\D/g, "");
      const amount = Math.round(Number($("transfer-amount").value));

      if (!/^\d{6}$/.test(transferCode)) {
        errBox.textContent = "Digite exatamente os 6 números do código do destinatário.";
        errBox.classList.remove("hidden");
        return;
      }
      if (!Number.isFinite(amount) || amount < 1) {
        errBox.textContent = "Informe um valor válido (mínimo 1 crédito).";
        errBox.classList.remove("hidden");
        return;
      }
      if (amount > Store.MAX_TRANSFER) {
        errBox.textContent = "O valor máximo por transferência é de 100.000 créditos.";
        errBox.classList.remove("hidden");
        return;
      }

      const submitBtn = $("btn-confirm-transfer");
      submitBtn.disabled = true;

      try {
        const result = await Store.transferCredits({
          transferCode,
          amount
        });
        AudioFX.bonus();
        closeModal("modal-transfer");
        showToast(
          `✦ Transferência enviada! ${formatCredits(result.amount)} créditos para ${result.recipientName}.`,
          "gold"
        );
      } catch (err) {
        errBox.textContent = err.message || "Não foi possível realizar a transferência.";
        errBox.classList.remove("hidden");
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // ===========================================================================
  // MODAL DE RESUMO DOS JOGOS
  // ===========================================================================
  function showGameSummary({ emblem, title, rows, onContinue }) {
    $("summary-emblem").textContent = emblem || "✦";
    $("modal-summary-title").textContent = title;
    const statsEl = $("summary-stats");
    statsEl.innerHTML = "";
    rows.forEach((r) => {
      const div = document.createElement("div");
      div.className = "summary-row" + (r.tone ? ` highlight-${r.tone}` : "");
      div.innerHTML = `<span>${r.label}</span><strong>${r.value}</strong>`;
      statsEl.appendChild(div);
    });
    $("summary-new-balance").textContent = formatCredits(state.user ? state.user.credits : 0);

    const btn = $("btn-summary-continue");
    const cloned = btn.cloneNode(true);
    btn.parentNode.replaceChild(cloned, btn);
    cloned.addEventListener("click", () => {
      closeModal("modal-summary");
      if (onContinue) onContinue();
    });
    openModal("modal-summary");
  }

  // ===========================================================================
  // JOGO 1: QUIZ (50 QUESTÕES NO ACERVO, SORTEIO DE 20 POR RODADA)
  // ===========================================================================
  function startQuizRound() {
    state.quiz = {
      questions: QuizData.drawQuizRound(20),
      index: 0,
      answered: 0,
      correct: 0,
      wrong: 0,
      netCredits: 0,
      locked: false
    };
    showView("quiz");
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const qState = state.quiz;
    if (!qState) return;
    const q = qState.questions[qState.index];
    if (!q) {
      finishQuizRound();
      return;
    }

    qState.locked = false;
    const num = qState.index + 1;
    const total = qState.questions.length;

    $("quiz-progress-text").textContent = `Pergunta ${num} / ${total}`;
    $("quiz-category-badge").textContent = q.category;
    const diffBadge = $("quiz-difficulty-badge");
    const isHard = q.difficulty === "Difícil";
    diffBadge.textContent = isHard ? "★ Difícil" : "Médio-Fácil";
    diffBadge.classList.toggle("is-hard", isHard);
    const netSign = qState.netCredits > 0 ? "+" : "";
    $("quiz-round-net").textContent = `Rodada: ${netSign}${qState.netCredits} créditos`;
    $("quiz-progress-fill").style.width = `${(num / total) * 100}%`;
    $("quiz-question-text").textContent = q.question;

    const fb = $("quiz-feedback");
    fb.className = "quiz-feedback hidden";
    fb.textContent = "";

    const nextBtn = $("btn-quiz-next");
    nextBtn.classList.add("hidden");
    nextBtn.textContent = num === total ? "Ver Meus Ganhos ✦" : "Próxima Pergunta →";

    const optionsEl = $("quiz-options");
    optionsEl.innerHTML = "";
    const letters = ["A", "B", "C"];

    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";
      btn.innerHTML = `<span class="quiz-option-letter">${letters[idx]}</span><span>${optText}</span>`;
      btn.addEventListener("click", () => handleQuizAnswer(idx, btn));
      optionsEl.appendChild(btn);
    });
  }

  async function handleQuizAnswer(selectedIdx, clickedBtn) {
    const qState = state.quiz;
    if (!qState || qState.locked) return;
    qState.locked = true;

    const q = qState.questions[qState.index];
    const isCorrect = selectedIdx === q.answer;
    const allBtns = $("quiz-options").querySelectorAll(".quiz-option-btn");

    allBtns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.answer) b.classList.add("correct");
    });

    qState.answered += 1;
    const delta = isCorrect ? 50 : -5;
    if (isCorrect) {
      qState.correct += 1;
      AudioFX.correct();
    } else {
      qState.wrong += 1;
      clickedBtn.classList.add("wrong");
      AudioFX.wrong();
    }
    qState.netCredits += delta;

    try {
      await Store.adjustMyCredits(delta);
    } catch (err) {
      showToast(err.message || "Erro ao atualizar créditos.", "error");
    }

    const netSign = qState.netCredits > 0 ? "+" : "";
    $("quiz-round-net").textContent = `Rodada: ${netSign}${qState.netCredits} créditos`;

    const fb = $("quiz-feedback");
    fb.classList.remove("hidden");
    if (isCorrect) {
      fb.className = "quiz-feedback fb-correct";
      fb.textContent = "✦ Resposta correta! Você ganhou +50 créditos.";
    } else {
      fb.className = "quiz-feedback fb-wrong";
      fb.textContent = `✕ Resposta incorreta (−5 créditos). Correta: ${q.options[q.answer]}`;
    }

    $("btn-quiz-next").classList.remove("hidden");
  }

  function finishQuizRound() {
    const qState = state.quiz;
    state.quiz = null;
    if (!qState) {
      showView("games");
      return;
    }

    const totalGained = qState.correct * 50;
    const totalLost = qState.wrong * 5;
    const net = totalGained - totalLost;
    const netLabel = net >= 0 ? `+${net} créditos` : `${net} créditos`;

    showGameSummary({
      emblem: "📜",
      title: "Ganhos do Quiz",
      rows: [
        { label: "Perguntas respondidas", value: `${qState.answered} / ${qState.questions.length}` },
        { label: "Acertos (+50 cada)", value: `${qState.correct} (+${totalGained})`, tone: "pos" },
        { label: "Erros (−5 cada)", value: `${qState.wrong} (−${totalLost})`, tone: qState.wrong > 0 ? "neg" : "" },
        { label: "Resultado da rodada", value: netLabel, tone: "gold" }
      ],
      onContinue: () => showView("games")
    });
  }

  // ===========================================================================
  // JOGO 2: CAÇA-NÍQUEIS (MÚLTIPLO DE 5, 33% 2 IGUAIS = 2×, 3 IGUAIS = 4×)
  // ===========================================================================
  function openSlotsGame() {
    state.slots = {
      spinning: false,
      spins: 0,
      totalWagered: 0,
      totalWon: 0
    };
    updateSlotsStatsUI();
    const banner = $("slots-result-banner");
    banner.className = "slots-result-banner";
    banner.textContent = "Escolha uma aposta múltipla de 5 e gire a roleta.";
    [0, 1, 2].forEach((i) => $("reel-" + i).classList.remove("win-match", "spinning"));
    showView("slots");
  }

  function updateSlotsStatsUI() {
    $("slots-stat-spins").textContent = String(state.slots.spins);
    const net = state.slots.totalWon - state.slots.totalWagered;
    $("slots-stat-net").textContent = (net >= 0 ? "+" : "") + net + " créditos";
  }

  function generateSlotOutcome() {
    const r = Math.random();
    const pickRandom = (excludeList = []) => {
      const pool = SLOT_SYMBOLS.filter((s) => !excludeList.includes(s));
      return pool[Math.floor(Math.random() * pool.length)];
    };

    // Exatamente 33% de chance de ganhar com 2 símbolos iguais -> paga 2× a aposta
    if (r < 0.33) {
      const matchSym = pickRandom();
      const oddSym = pickRandom([matchSym]);
      const oddPos = Math.floor(Math.random() * 3);
      const reels = [matchSym, matchSym, matchSym];
      reels[oddPos] = oddSym;
      return { reels, multiplier: 2, matchSymbol: matchSym };
    }

    // 10% de chance de 3 símbolos iguais (jackpot) -> paga 4× a aposta
    if (r < 0.43) {
      const jackpotSym = pickRandom();
      return { reels: [jackpotSym, jackpotSym, jackpotSym], multiplier: 4, matchSymbol: jackpotSym };
    }

    // Restante (57%): 3 símbolos totalmente distintos -> perde a aposta
    const a = pickRandom();
    const b = pickRandom([a]);
    const c = pickRandom([a, b]);
    return { reels: [a, b, c], multiplier: 0, matchSymbol: null };
  }

  async function spinSlots() {
    if (state.slots.spinning) return;
    const bet = Math.round(Number($("slots-bet-input").value));
    const userCredits = Number(state.user ? state.user.credits : 0);

    if (!Number.isFinite(bet) || bet < 5 || bet % 5 !== 0) {
      showToast("A aposta deve ser um valor múltiplo de 5 (ex: 5, 10, 15, 20...).", "error");
      return;
    }
    if (bet > userCredits) {
      showToast(`Créditos insuficientes. Seu saldo é ${userCredits} créditos.`, "error");
      return;
    }

    state.slots.spinning = true;
    $("btn-spin-slots").disabled = true;
    $("btn-slots-exit").disabled = true;

    const banner = $("slots-result-banner");
    banner.className = "slots-result-banner";
    banner.textContent = "Girando os tambores...";

    // Deduz a aposta imediatamente
    try {
      await Store.adjustMyCredits(-bet);
    } catch (err) {
      state.slots.spinning = false;
      $("btn-spin-slots").disabled = false;
      $("btn-slots-exit").disabled = false;
      showToast(err.message || "Erro ao registrar aposta.", "error");
      return;
    }

    const outcome = generateSlotOutcome();
    const reelEls = [0, 1, 2].map((i) => $("reel-" + i));
    const symEls = reelEls.map((el) => el.querySelector(".reel-symbol"));
    reelEls.forEach((el) => {
      el.classList.remove("win-match");
      el.classList.add("spinning");
    });

    const intervals = [0, 1, 2].map((idx) =>
      setInterval(() => {
        symEls[idx].textContent =
          SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
        if (idx === 0) AudioFX.slotTick();
      }, 75)
    );

    const stopDelays = [620, 1020, 1420];
    await Promise.all(
      stopDelays.map(
        (delay, idx) =>
          new Promise((resolve) => {
            setTimeout(() => {
              clearInterval(intervals[idx]);
              reelEls[idx].classList.remove("spinning");
              symEls[idx].textContent = outcome.reels[idx];
              AudioFX.bid();
              resolve();
            }, delay);
          })
      )
    );

    const prize = bet * outcome.multiplier;
    state.slots.spins += 1;
    state.slots.totalWagered += bet;
    state.slots.totalWon += prize;

    if (prize > 0) {
      try {
        await Store.adjustMyCredits(prize);
      } catch (err) {
        showToast(err.message || "Erro ao creditar prêmio.", "error");
      }
      outcome.reels.forEach((sym, i) => {
        if (sym === outcome.matchSymbol) {
          reelEls[i].classList.add("win-match");
        }
      });

      if (outcome.multiplier === 4) {
        banner.className = "slots-result-banner win-4x";
        banner.textContent = `✦ TRIO NOIR! 3 símbolos iguais — Você ganhou ${prize} créditos (4×)!`;
        AudioFX.winner();
      } else {
        banner.className = "slots-result-banner win-2x";
        banner.textContent = `✦ DUPLA PREMIADA! 2 símbolos iguais — Você ganhou ${prize} créditos (2×)!`;
        AudioFX.correct();
      }
    } else {
      banner.className = "slots-result-banner lose";
      banner.textContent = `Não foi desta vez (−${bet} créditos). Tente novamente!`;
      AudioFX.wrong();
    }

    updateSlotsStatsUI();
    state.slots.spinning = false;
    $("btn-spin-slots").disabled = false;
    $("btn-slots-exit").disabled = false;
  }

  function exitSlotsGame() {
    if (state.slots.spinning) return;
    const { spins, totalWagered, totalWon } = state.slots;
    if (spins === 0) {
      showView("games");
      return;
    }
    const net = totalWon - totalWagered;
    const netStr = (net >= 0 ? "+" : "") + net + " créditos";
    showGameSummary({
      emblem: "🎰",
      title: "Ganhos no Caça-Níqueis",
      rows: [
        { label: "Total de giros", value: String(spins) },
        { label: "Total apostado", value: `${totalWagered} créditos` },
        { label: "Total recebido em prêmios", value: `${totalWon} créditos`, tone: totalWon > 0 ? "pos" : "" },
        { label: "Balanço da sessão", value: netStr, tone: "gold" }
      ],
      onContinue: () => showView("games")
    });
  }

  // ===========================================================================
  // SALA DE LEILÃO AO VIVO
  // ===========================================================================
  function clearDoleTimer() {
    state.doleRunId += 1;
    state.doleBidSnapshot = null;
    if (state.doleTimer) {
      clearTimeout(state.doleTimer);
      state.doleTimer = null;
    }
  }

  async function enterAuctionRoom(code) {
    leaveAuctionRoomLocalOnly();
    state.roomCode = code;
    state.lastDoleStagePlayed = 0;
    state.lastWinnerRoundPlayed = -1;
    state.lastBonusIdSeen = null;
    $("participants-strip").innerHTML = "";
    $("room-code-display").textContent = code;
    showView("auction-room");

    state.unsubRoom = Store.subscribeRoom(
      code,
      (room) => handleRoomSnapshot(room),
      (participants) => handleParticipantsSnapshot(participants)
    );
  }

  function leaveAuctionRoomLocalOnly() {
    clearDoleTimer();
    if (state.unsubRoom) {
      state.unsubRoom();
      state.unsubRoom = null;
    }
    state.roomCode = null;
    state.room = null;
    state.participants = [];
  }

  async function leaveAuctionRoom() {
    const code = state.roomCode;
    leaveAuctionRoomLocalOnly();
    if (code) {
      await Store.leaveRoom(code).catch(() => {});
    }
    showView("launch");
  }

  function isHostOfCurrentRoom() {
    return Boolean(state.user && state.room && state.room.hostId === state.user.uid);
  }

  function handleRoomSnapshot(room) {
    if (!room) {
      showToast("A sala de leilão foi encerrada.", "error");
      leaveAuctionRoomLocalOnly();
      showView("auction-hub");
      return;
    }

    const prevRoom = state.room;
    state.room = room;
    const isHost = isHostOfCurrentRoom();

    // Se um novo lance chegou durante a contagem, interrompe imediatamente o Dolê
    const bidInterruptedDole =
      prevRoom &&
      prevRoom.status === "countdown" &&
      room.status === "open" &&
      (room.highestBid ?? null) !== (prevRoom.highestBid ?? null);

    if (
      isHost &&
      (state.doleTimer || state.doleBidSnapshot !== null) &&
      (room.status !== "countdown" || (room.highestBid ?? null) !== state.doleBidSnapshot)
    ) {
      clearDoleTimer();
    }

    if (bidInterruptedDole) {
      AudioFX.bid();
      showToast(
        isHost
          ? "Novo lance recebido! Contagem Dolê interrompida — aperte o botão para recomeçar."
          : "Novo lance recebido! Contagem Dolê interrompida.",
        "gold"
      );
    }

    // Notificação de bônus ao vivo
    if (room.lastBonusEvent && room.lastBonusEvent.id !== state.lastBonusIdSeen) {
      const isInitialLoad = prevRoom === null;
      state.lastBonusIdSeen = room.lastBonusEvent.id;
      if (!isInitialLoad) {
        const ev = room.lastBonusEvent;
        AudioFX.bonus();
        if (ev.targetUid === "ALL") {
          showToast(`🎁 O Leiloeiro concedeu +${ev.amount} créditos de bônus para TODOS!`, "gold");
        } else if (state.user && ev.targetUid === state.user.uid) {
          showToast(`🎁 Você recebeu +${ev.amount} créditos de bônus do Leiloeiro!`, "gold");
        } else {
          showToast(`🎁 ${ev.targetName} recebeu +${ev.amount} créditos de bônus!`, "gold");
        }
      }
    }

    // Efeitos sonoros sincronizados
    if (room.status === "countdown" && room.countdownStage !== state.lastDoleStagePlayed) {
      state.lastDoleStagePlayed = room.countdownStage;
      if (room.countdownStage >= 1 && room.countdownStage <= 3) {
        AudioFX.dole(room.countdownStage);
      }
    } else if (room.status !== "countdown") {
      state.lastDoleStagePlayed = 0;
    }

    if (
      room.status === "winner" &&
      room.roundNumber !== state.lastWinnerRoundPlayed
    ) {
      state.lastWinnerRoundPlayed = room.roundNumber;
      AudioFX.winner();
    }

    renderAuctionStage(room, isHost);
    renderParticipantsDock();
  }

  function setHostSidebarOpen(open) {
    $("host-sidebar").classList.toggle("mobile-open", open);
    $("host-sidebar-backdrop").classList.toggle("hidden", !open);
  }

  function renderAuctionStage(room, isHost) {
    // Role badge & host cues
    const roleBadge = $("room-role-badge");
    roleBadge.textContent = isHost ? "Leiloeiro (Host)" : "Participante";
    roleBadge.classList.toggle("is-host", isHost);
    $("dock-host-tip").classList.toggle("hidden", !isHost);
    $("btn-toggle-host-sidebar").classList.toggle("hidden", !isHost);

    // Round & Status pills (in top bar, keeping center stage clean)
    $("stage-round-pill").textContent = `RODADA #${Math.max(1, room.roundNumber || 1)}`;
    const statusMap = {
      waiting: "Aguardando",
      open: "Lances Abertos",
      countdown: "Contagem Final!",
      winner: room.winnerId ? "Arrematado!" : "Sem Lances"
    };
    $("stage-status-pill").textContent = statusMap[room.status] || "Ao Vivo";

    // Dole banner + flashing value
    const doleBanner = $("dole-banner");
    const doleText = $("dole-text");
    const centerDisplay = $("center-value-display");
    const doleLabels = {
      1: "DOLÊ UMA...",
      2: "DOLÊ DUAS...",
      3: "DOLÊ TRÊS!"
    };
    if (room.status === "countdown" && doleLabels[room.countdownStage]) {
      doleBanner.classList.remove("hidden");
      doleText.textContent = doleLabels[room.countdownStage];
      centerDisplay.classList.add("dole-flashing");
    } else {
      doleBanner.classList.add("hidden");
      centerDisplay.classList.remove("dole-flashing");
    }

    // Winner Phase animation (value slides down, winner avatar rises & grows above)
    const stageEl = $("auction-stage");
    const isWinnerWithBidder = room.status === "winner" && Boolean(room.winnerId);
    stageEl.classList.toggle("winner-phase", isWinnerWithBidder);
    if (isWinnerWithBidder) {
      $("winner-avatar-img").src = room.winnerAvatar || Avatars.getDefaultAvatar(room.winnerName);
      $("winner-name").textContent = room.winnerName || "Vencedor";
    }

    // Center value display — EXCLUSIVELY the current value
    const numEl = $("center-value-number");

    if (room.status === "waiting") {
      numEl.textContent = "—";
      centerDisplay.classList.remove("has-bid");
    } else if (room.status === "winner") {
      if (room.winnerId) {
        numEl.textContent = formatCredits(room.winningValue);
        centerDisplay.classList.add("has-bid");
      } else {
        numEl.textContent = formatCredits(room.initialValue);
        centerDisplay.classList.remove("has-bid");
      }
    } else {
      const hasBid = room.highestBid != null;
      numEl.textContent = formatCredits(hasBid ? room.highestBid : room.initialValue);
      centerDisplay.classList.toggle("has-bid", hasBid);
    }

    // Left Host Sidebar vs Bottom Bidder Controls
    $("host-sidebar").classList.toggle("hidden", !isHost);
    $("bidder-controls").classList.toggle("hidden", isHost);
    if (!isHost) {
      setHostSidebarOpen(false);
    }

    if (isHost) {
      $("host-setup-panel").classList.toggle("hidden", room.status !== "waiting");
      const isLive = room.status === "open" || room.status === "countdown";
      $("host-live-panel").classList.toggle("hidden", !isLive);
      $("host-post-panel").classList.toggle("hidden", room.status !== "winner");

      $("btn-start-dole").classList.toggle("hidden", room.status === "countdown");
      $("btn-cancel-dole").classList.toggle("hidden", room.status !== "countdown");
    } else {
      const canBid = room.status === "open" || room.status === "countdown";
      const isAlreadyLeader =
        Boolean(state.user) && room.highestBidderId === state.user.uid;

      const waitingEl = $("bidder-waiting-msg");
      const activePanel = $("bidder-active-panel");

      if (!canBid) {
        waitingEl.classList.remove("hidden");
        activePanel.classList.add("hidden");
        waitingEl.textContent =
          room.status === "winner"
            ? "Rodada encerrada! Aguardando o leiloeiro preparar o próximo leilão..."
            : "Aguardando o leiloeiro liberar a rodada...";
      } else if (isAlreadyLeader) {
        waitingEl.classList.remove("hidden");
        activePanel.classList.add("hidden");
        waitingEl.textContent = `✦ Você lidera este lote com ${formatCredits(room.highestBid)} créditos!`;
      } else {
        waitingEl.classList.add("hidden");
        activePanel.classList.remove("hidden");

        const minBid =
          room.highestBid != null
            ? Number(room.highestBid) + Store.MIN_BID_INCREMENT
            : Number(room.initialValue);

        $("bid-min-display").textContent = formatCredits(minBid);

        const bidInput = $("bid-amount-input");
        const currInputVal = Number(bidInput.value);
        if (!currInputVal || currInputVal < minBid) {
          bidInput.value = String(minBid);
        }
        bidInput.min = String(minBid);

        $("btn-qbid-min").textContent = `Mín (${formatCredits(minBid)})`;
        $("btn-qbid-min").dataset.val = String(minBid);
        $("btn-qbid-plus8").textContent = `+8 (${formatCredits(minBid + 8)})`;
        $("btn-qbid-plus8").dataset.val = String(minBid + 8);
        $("btn-qbid-plus15").textContent = `+15 (${formatCredits(minBid + 15)})`;
        $("btn-qbid-plus15").dataset.val = String(minBid + 15);
        $("btn-qbid-plus50").textContent = `+50 (${formatCredits(minBid + 50)})`;
        $("btn-qbid-plus50").dataset.val = String(minBid + 50);
      }
    }
  }

  function handleParticipantsSnapshot(list) {
    state.participants = list || [];
    renderParticipantsDock();
  }

  /**
   * Atualiza os avatares na parte inferior PRESERVANDO os elementos DOM existentes
   * para que a transição suave de crescer 20% + dourado (e diminuir de volta) funcione perfeitamente.
   */
  function renderParticipantsDock() {
    const strip = $("participants-strip");
    const list = state.participants;
    const room = state.room;
    const isHost = isHostOfCurrentRoom();

    $("participants-count").textContent = String(list.length);

    if (!list.length) {
      strip.innerHTML =
        '<div class="participants-empty">Aguardando participantes entrarem com o código da sala...</div>';
      return;
    }

    const emptyMsg = strip.querySelector(".participants-empty");
    if (emptyMsg) emptyMsg.remove();

    const activeUids = new Set(list.map((p) => p.uid));

    // Remove participantes que saíram
    Array.from(strip.querySelectorAll(".participant-slot")).forEach((node) => {
      if (!activeUids.has(node.dataset.uid)) {
        node.remove();
      }
    });

    const highestBidderId = room ? room.highestBidderId : null;
    const currentRound = room ? room.roundNumber || 0 : 0;

    list.forEach((p) => {
      let slot = strip.querySelector(`.participant-slot[data-uid="${CSS.escape(p.uid)}"]`);
      if (!slot) {
        slot = document.createElement("div");
        slot.className = "participant-slot";
        slot.dataset.uid = p.uid;
        slot.innerHTML = `
          <div class="participant-bid-badge no-bid"></div>
          <button type="button" class="participant-avatar-btn">
            <img src="" alt="" />
          </button>
          <div class="participant-name"></div>
          <div class="participant-credits-sub"></div>
        `;
        const avatarBtn = slot.querySelector(".participant-avatar-btn");
        avatarBtn.addEventListener("click", () => {
          if (!isHostOfCurrentRoom()) return;
          const latest = state.participants.find((item) => item.uid === p.uid);
          if (latest) openBonusModal(latest);
        });
        strip.appendChild(slot);
      }

      const hasRoundBid =
        p.currentBid != null &&
        Number(p.currentBid) > 0 &&
        (p.bidRound === currentRound || currentRound === 0);

      const isLeader = Boolean(hasRoundBid && highestBidderId && p.uid === highestBidderId);

      slot.classList.toggle("is-leader", isLeader);

      const badge = slot.querySelector(".participant-bid-badge");
      if (hasRoundBid) {
        badge.textContent = `◈ ${formatCredits(p.currentBid)}`;
        badge.classList.remove("no-bid");
        badge.classList.toggle("is-highest", isLeader);
      } else {
        badge.classList.add("no-bid");
        badge.classList.remove("is-highest");
      }

      const avatarBtn = slot.querySelector(".participant-avatar-btn");
      avatarBtn.classList.toggle("host-clickable", isHost);
      avatarBtn.title = isHost
        ? `Clique para dar bônus de créditos para ${p.firstName}`
        : p.firstName;

      const img = avatarBtn.querySelector("img");
      const nextSrc = p.avatar || Avatars.getDefaultAvatar(p.firstName);
      if (img.getAttribute("src") !== nextSrc) {
        img.src = nextSrc;
      }
      img.alt = p.firstName;

      slot.querySelector(".participant-name").textContent = p.firstName;
      slot.querySelector(".participant-credits-sub").textContent = `◈ ${formatCredits(p.credits)}`;
    });
  }

  // Contagem Dolê Uma (3s) -> Dolê Duas (3s) -> Dolê Três (3s) -> Vencedor
  // Qualquer novo lance interrompe imediatamente; só retoma quando o leiloeiro apertar o botão novamente.
  async function startDoleCountdown() {
    if (!isHostOfCurrentRoom() || !state.roomCode) return;
    clearDoleTimer();
    const runId = state.doleRunId;
    const code = state.roomCode;

    try {
      const step1 = await Store.setDoleStage(code, 1);
      if (!step1 || !step1.ok || runId !== state.doleRunId) return;

      const lockedBid = step1.highestBid;
      state.doleBidSnapshot = lockedBid;

      state.doleTimer = setTimeout(async () => {
        if (runId !== state.doleRunId) return;
        if (!state.room || state.room.status !== "countdown" || (state.room.highestBid ?? null) !== lockedBid) {
          clearDoleTimer();
          return;
        }

        const step2 = await Store.setDoleStage(code, 2, lockedBid);
        if (!step2 || !step2.ok || runId !== state.doleRunId) {
          clearDoleTimer();
          return;
        }

        state.doleTimer = setTimeout(async () => {
          if (runId !== state.doleRunId) return;
          if (!state.room || state.room.status !== "countdown" || (state.room.highestBid ?? null) !== lockedBid) {
            clearDoleTimer();
            return;
          }

          const step3 = await Store.setDoleStage(code, 3, lockedBid);
          if (!step3 || !step3.ok || runId !== state.doleRunId) {
            clearDoleTimer();
            return;
          }

          state.doleTimer = setTimeout(async () => {
            if (runId !== state.doleRunId) return;
            if (!state.room || state.room.status !== "countdown" || (state.room.highestBid ?? null) !== lockedBid) {
              clearDoleTimer();
              return;
            }
            state.doleTimer = null;
            await Store.finalizeAuction(code, lockedBid);
            if (runId === state.doleRunId) {
              state.doleBidSnapshot = null;
            }
          }, 3000);
        }, 3000);
      }, 3000);
    } catch (err) {
      clearDoleTimer();
      showToast(err.message || "Erro ao iniciar contagem Dolê.", "error");
    }
  }

  // Modal de Bônus (para Todos ou para um Participante)
  function openBonusModal(target) {
    state.bonusTarget = target;
    const preview = $("bonus-target-preview");
    if (target === "ALL") {
      $("modal-bonus-title").textContent = "Bônus para Todos";
      preview.innerHTML = `
        <div class="bonus-target-icon">🎁</div>
        <div>
          <strong>Todos os Participantes (${state.participants.length})</strong>
          <div class="field-hint">Cada participante na sala receberá este bônus imediatamente.</div>
        </div>
      `;
    } else {
      $("modal-bonus-title").textContent = `Bônus para ${target.firstName}`;
      preview.innerHTML = `
        <img src="${target.avatar || Avatars.getDefaultAvatar(target.firstName)}" alt="${target.firstName}" />
        <div>
          <strong>${target.firstName}</strong>
          <div class="field-hint">Saldo atual: ◈ ${formatCredits(target.credits)} créditos</div>
        </div>
      `;
    }
    $("bonus-amount-input").value = "25";
    openModal("modal-bonus");
  }

  // ===========================================================================
  // WIRE DE EVENTOS GERAIS
  // ===========================================================================
  function bindEvents() {
    // Modal close buttons
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });

    // Sound toggle & Logout
    $("btn-sound-toggle").addEventListener("click", () => {
      const on = AudioFX.toggle();
      $("btn-sound-toggle").textContent = on ? "🔊 Som" : "🔇 Mudo";
    });

    $("btn-logout").addEventListener("click", async () => {
      leaveAuctionRoomLocalOnly();
      await Store.logout();
      showView("auth");
    });

    // Launch buttons
    $("btn-goto-games").addEventListener("click", () => showView("games"));
    $("btn-goto-auction-hub").addEventListener("click", () => showView("auction-hub"));

    // Games hub buttons
    $("btn-games-back").addEventListener("click", () => showView("launch"));
    $("btn-start-quiz").addEventListener("click", startQuizRound);
    $("btn-start-slots").addEventListener("click", openSlotsGame);

    // Quiz buttons
    $("btn-quiz-next").addEventListener("click", () => {
      if (!state.quiz) return;
      state.quiz.index += 1;
      if (state.quiz.index >= state.quiz.questions.length) {
        finishQuizRound();
      } else {
        renderQuizQuestion();
      }
    });
    $("btn-quiz-exit").addEventListener("click", finishQuizRound);

    // Slots buttons
    $("btn-slots-exit").addEventListener("click", exitSlotsGame);
    $("btn-spin-slots").addEventListener("click", spinSlots);
    $("btn-bet-minus").addEventListener("click", () => {
      const inp = $("slots-bet-input");
      const val = Math.max(5, Math.floor((Number(inp.value) || 5) / 5) * 5 - 5);
      inp.value = String(val);
    });
    $("btn-bet-plus").addEventListener("click", () => {
      const inp = $("slots-bet-input");
      const val = Math.min(999995, Math.max(5, Math.floor((Number(inp.value) || 0) / 5) * 5 + 5));
      inp.value = String(val);
    });
    document.querySelectorAll(".chip-btn[data-bet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("slots-bet-input").value = btn.dataset.bet;
      });
    });

    // Auction Hub buttons
    $("btn-auction-hub-back").addEventListener("click", () => showView("launch"));

    $("btn-create-room").addEventListener("click", async () => {
      const btn = $("btn-create-room");
      btn.disabled = true;
      try {
        const room = await Store.createRoom();
        await enterAuctionRoom(room.code);
        showToast(`Sala ${room.code} criada! Compartilhe o código com os participantes.`, "gold");
      } catch (err) {
        showToast(err.message || "Erro ao criar sala.", "error");
      } finally {
        btn.disabled = false;
      }
    });

    $("join-room-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const code = $("join-room-code").value.trim().toUpperCase();
      if (!code) return;
      try {
        const room = await Store.joinRoom(code);
        $("join-room-code").value = "";
        await enterAuctionRoom(room.code);
      } catch (err) {
        showToast(err.message || "Erro ao entrar na sala.", "error");
      }
    });

    // Auction Room Header
    $("btn-leave-room").addEventListener("click", leaveAuctionRoom);
    $("btn-copy-code").addEventListener("click", async () => {
      if (!state.roomCode) return;
      try {
        await navigator.clipboard.writeText(state.roomCode);
        showToast(`Código ${state.roomCode} copiado!`, "gold");
      } catch {
        showToast(`Código da sala: ${state.roomCode}`);
      }
    });

    // Left Host Sidebar (mobile drawer controls)
    $("btn-toggle-host-sidebar").addEventListener("click", () => {
      const isOpen = $("host-sidebar").classList.contains("mobile-open");
      setHostSidebarOpen(!isOpen);
    });
    $("btn-close-host-sidebar").addEventListener("click", () => setHostSidebarOpen(false));
    $("host-sidebar-backdrop").addEventListener("click", () => setHostSidebarOpen(false));

    // Host Room Controls (in Left Sidebar)
    $("btn-release-auction").addEventListener("click", async () => {
      if (!state.roomCode) return;
      const val = Number($("host-initial-value").value);
      try {
        await Store.releaseAuction(state.roomCode, val);
        AudioFX.bid();
        setHostSidebarOpen(false);
      } catch (err) {
        showToast(err.message || "Informe um valor inicial válido.", "error");
      }
    });

    $("btn-start-dole").addEventListener("click", () => {
      setHostSidebarOpen(false);
      startDoleCountdown();
    });

    $("btn-cancel-dole").addEventListener("click", async () => {
      if (!state.roomCode) return;
      clearDoleTimer();
      await Store.cancelDole(state.roomCode).catch(() => {});
      showToast("Contagem Dolê cancelada.");
    });

    $("btn-new-auction").addEventListener("click", async () => {
      if (!state.roomCode) return;
      $("host-initial-value").value = "";
      await Store.prepareNextAuction(state.roomCode).catch((err) => {
        showToast(err.message || "Erro ao preparar novo leilão.", "error");
      });
    });

    $("btn-bonus-all").addEventListener("click", () => {
      if (!state.participants.length) {
        showToast("Ainda não há participantes na sala.", "error");
        return;
      }
      setHostSidebarOpen(false);
      openBonusModal("ALL");
    });

    document.querySelectorAll(".bonus-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("bonus-amount-input").value = btn.dataset.bonus;
      });
    });

    $("btn-confirm-bonus").addEventListener("click", async () => {
      if (!state.roomCode || !state.bonusTarget) return;
      const amount = Number($("bonus-amount-input").value);
      const targetKey = state.bonusTarget === "ALL" ? "ALL" : state.bonusTarget.uid;
      try {
        await Store.grantBonus(state.roomCode, targetKey, amount);
        closeModal("modal-bonus");
      } catch (err) {
        showToast(err.message || "Erro ao conceder bônus.", "error");
      }
    });

    // Participant Bidding Controls
    $("btn-submit-bid").addEventListener("click", async () => {
      if (!state.roomCode) return;
      const amount = Number($("bid-amount-input").value);
      try {
        await Store.placeBid(state.roomCode, amount);
        AudioFX.bid();
      } catch (err) {
        showToast(err.message || "Não foi possível enviar o lance.", "error");
      }
    });

    ["btn-qbid-min", "btn-qbid-plus8", "btn-qbid-plus15", "btn-qbid-plus50"].forEach((id) => {
      $(id).addEventListener("click", async () => {
        const val = Number($(id).dataset.val);
        if (!val || !state.roomCode) return;
        $("bid-amount-input").value = String(val);
        try {
          await Store.placeBid(state.roomCode, val);
          AudioFX.bid();
        } catch (err) {
          showToast(err.message || "Não foi possível enviar o lance.", "error");
        }
      });
    });
  }

  // ===========================================================================
  // INICIALIZAÇÃO
  // ===========================================================================
  function init() {
    if (Store.mode === "demo") {
      $("demo-banner").classList.remove("hidden");
    }

    initAuthUI();
    initAvatarModal();
    initTransferModal();
    bindEvents();

    Store.onAuthStateChanged((user) => {
      const prevUser = state.user;
      state.user = user;
      if (!user) {
        state.lastTransferIdSeen = null;
        leaveAuctionRoomLocalOnly();
        showView("auth");
        return;
      }

      // Notifica ao vivo quando o usuário recebe uma transferência de outro jogador
      if (user.lastTransferId && user.lastTransferId !== state.lastTransferIdSeen) {
        const isInitialUserLoad = !prevUser || prevUser.uid !== user.uid;
        state.lastTransferIdSeen = user.lastTransferId;
        if (!isInitialUserLoad && user.lastTransferFrom && user.lastTransferAmount) {
          AudioFX.bonus();
          showToast(
            `✦ ${user.lastTransferFrom} enviou +${formatCredits(user.lastTransferAmount)} créditos para sua carteira!`,
            "gold"
          );
        }
      }

      syncUserDisplays();
      if (state.currentView === "auth") {
        showView("launch");
      }
      if (state.currentView === "auction-room" && state.room) {
        renderAuctionStage(state.room, isHostOfCurrentRoom());
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
