/**
 * Maison Noir — Camada de Dados em Tempo Real
 * Suporta Firebase (Auth + Cloud Firestore) em produção e Modo Demonstração Local
 * (localStorage + BroadcastChannel entre abas) enquanto firebase-config.js não for preenchido.
 */
(function () {
  const INITIAL_CREDITS = 50;
  const MAX_CREDITS = 999999;
  const MAX_TRANSFER = 100000;
  const MIN_BID_INCREMENT = 8;

  function clampCredits(val) {
    return Math.min(MAX_CREDITS, Math.max(0, Math.round(Number(val) || 0)));
  }

  function isFirebaseConfigured() {
    const cfg = window.FIREBASE_CONFIG;
    return (
      typeof firebase !== "undefined" &&
      cfg &&
      cfg.apiKey &&
      cfg.apiKey !== "SUA_API_KEY" &&
      cfg.projectId &&
      cfg.projectId !== "SEU_PROJETO"
    );
  }

  function normalizeFirstName(name) {
    return String(name || "")
      .trim()
      .split(/\s+/)[0] || "";
  }

  function slugify(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  function buildAuthEmail(firstName, birthday) {
    const cleanName = slugify(normalizeFirstName(firstName));
    const cleanBday = String(birthday || "").replace(/[^0-9]/g, "");
    return `${cleanName}.${cleanBday}@maisonnoir.app`;
  }

  function generateRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  function generateTransferCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  // ===========================================================================
  // BACKEND 1: FIREBASE (AUTH + CLOUD FIRESTORE)
  // ===========================================================================
  function createFirebaseBackend() {
    if (!firebase.apps.length) {
      firebase.initializeApp(window.FIREBASE_CONFIG);
    }
    const auth = firebase.auth();
    const db = firebase.firestore();
    const FieldValue = firebase.firestore.FieldValue;

    let currentUserProfile = null;
    let userUnsub = null;

    async function allocateUniqueTransferCode() {
      for (let attempt = 0; attempt < 12; attempt++) {
        const candidate = generateTransferCode();
        const existing = await db
          .collection("users")
          .where("transferCode", "==", candidate)
          .limit(1)
          .get();
        if (existing.empty) return candidate;
      }
      return generateTransferCode();
    }

    function getAuthErrorMessage(err) {
      const code = err && err.code ? err.code : "";
      switch (code) {
        case "auth/email-already-in-use":
          return "Já existe um usuário com este nome e aniversário. Use a aba 'Entrar'.";
        case "auth/user-not-found":
        case "auth/invalid-credential":
        case "auth/wrong-password":
          return "Nome, aniversário ou senha de 6 dígitos incorretos.";
        case "auth/too-many-requests":
          return "Muitas tentativas seguidas. Aguarde um momento e tente novamente.";
        case "auth/network-request-failed":
          return "Sem conexão com a internet. Verifique sua rede.";
        default:
          return err && err.message ? err.message : "Erro ao autenticar no Firebase.";
      }
    }

    return {
      mode: "firebase",
      MIN_BID_INCREMENT,
      MAX_CREDITS,
      MAX_TRANSFER,

      onAuthStateChanged(callback) {
        return auth.onAuthStateChanged(async (fbUser) => {
          if (userUnsub) {
            userUnsub();
            userUnsub = null;
          }
          if (!fbUser) {
            currentUserProfile = null;
            callback(null);
            return;
          }
          const userRef = db.collection("users").doc(fbUser.uid);
          userUnsub = userRef.onSnapshot(
            async (snap) => {
              if (snap.exists) {
                const data = snap.data();
                if (!data.transferCode) {
                  const newCode = await allocateUniqueTransferCode();
                  userRef
                    .update({
                      transferCode: newCode,
                      updatedAt: FieldValue.serverTimestamp()
                    })
                    .catch(() => {});
                  currentUserProfile = { uid: fbUser.uid, ...data, transferCode: newCode };
                } else {
                  currentUserProfile = { uid: fbUser.uid, ...data };
                }
                callback(currentUserProfile);
              }
            },
            (err) => {
              console.error("Erro ao escutar usuário:", err);
            }
          );
        });
      },

      getCurrentUser() {
        return currentUserProfile;
      },

      async register({ firstName, birthday, pin }) {
        const cleanFirst = normalizeFirstName(firstName);
        const email = buildAuthEmail(cleanFirst, birthday);
        try {
          const cred = await auth.createUserWithEmailAndPassword(email, pin);
          const uid = cred.user.uid;
          const transferCode = await allocateUniqueTransferCode();
          const profile = {
            uid,
            firstName: cleanFirst,
            birthday,
            transferCode,
            avatar: window.NoirAvatars.getDefaultAvatar(cleanFirst + birthday),
            credits: INITIAL_CREDITS,
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp()
          };
          await db.collection("users").doc(uid).set(profile);
          currentUserProfile = { ...profile };
          return currentUserProfile;
        } catch (err) {
          throw new Error(getAuthErrorMessage(err));
        }
      },

      async login({ firstName, birthday, pin }) {
        const cleanFirst = normalizeFirstName(firstName);
        const email = buildAuthEmail(cleanFirst, birthday);
        try {
          const cred = await auth.signInWithEmailAndPassword(email, pin);
          const uid = cred.user.uid;
          const snap = await db.collection("users").doc(uid).get();
          if (!snap.exists) {
            const transferCode = await allocateUniqueTransferCode();
            const profile = {
              uid,
              firstName: cleanFirst,
              birthday,
              transferCode,
              avatar: window.NoirAvatars.getDefaultAvatar(cleanFirst + birthday),
              credits: INITIAL_CREDITS,
              createdAt: FieldValue.serverTimestamp(),
              updatedAt: FieldValue.serverTimestamp()
            };
            await db.collection("users").doc(uid).set(profile);
            currentUserProfile = { ...profile };
          } else {
            const data = snap.data();
            if (!data.transferCode) {
              const transferCode = await allocateUniqueTransferCode();
              await db.collection("users").doc(uid).update({
                transferCode,
                updatedAt: FieldValue.serverTimestamp()
              });
              currentUserProfile = { uid, ...data, transferCode };
            } else {
              currentUserProfile = { uid, ...data };
            }
          }
          return currentUserProfile;
        } catch (err) {
          throw new Error(getAuthErrorMessage(err));
        }
      },

      async logout() {
        if (userUnsub) {
          userUnsub();
          userUnsub = null;
        }
        currentUserProfile = null;
        await auth.signOut();
      },

      async updateAvatar(avatarDataUrl, activeRoomCode) {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        const uid = currentUserProfile.uid;
        await db.collection("users").doc(uid).update({
          avatar: avatarDataUrl,
          updatedAt: FieldValue.serverTimestamp()
        });
        if (activeRoomCode) {
          const partRef = db
            .collection("rooms")
            .doc(activeRoomCode)
            .collection("participants")
            .doc(uid);
          partRef.update({ avatar: avatarDataUrl }).catch(() => {});
        }
      },

      async adjustMyCredits(delta) {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        const uid = currentUserProfile.uid;
        const userRef = db.collection("users").doc(uid);
        return db.runTransaction(async (tx) => {
          const snap = await tx.get(userRef);
          const current = snap.exists ? Number(snap.data().credits || 0) : 0;
          const next = clampCredits(current + delta);
          tx.update(userRef, {
            credits: next,
            updatedAt: FieldValue.serverTimestamp()
          });
          return next;
        });
      },

      async transferCredits({ transferCode, amount }) {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        const cleanCode = String(transferCode || "").replace(/\D/g, "");
        const val = Math.round(Number(amount));

        if (!/^\d{6}$/.test(cleanCode)) {
          throw new Error("Digite o código de 6 dígitos do destinatário.");
        }
        if (!Number.isFinite(val) || val < 1) {
          throw new Error("Informe um valor válido (mínimo 1 crédito).");
        }
        if (val > MAX_TRANSFER) {
          throw new Error("O valor máximo por transferência é de 100.000 créditos.");
        }

        const qSnap = await db
          .collection("users")
          .where("transferCode", "==", cleanCode)
          .limit(1)
          .get();

        if (qSnap.empty) {
          throw new Error("Nenhum jogador encontrado com este código de 6 dígitos.");
        }

        const recipientSnap = qSnap.docs[0];
        const recipientUid = recipientSnap.id;

        if (recipientUid === currentUserProfile.uid) {
          throw new Error("Você não pode transferir créditos para o seu próprio código.");
        }

        const senderRef = db.collection("users").doc(currentUserProfile.uid);
        const recipientRef = db.collection("users").doc(recipientUid);
        const transferId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

        try {
          return await db.runTransaction(async (tx) => {
            const [sSnap, rSnap] = await Promise.all([
              tx.get(senderRef),
              tx.get(recipientRef)
            ]);
            if (!sSnap.exists || !rSnap.exists) {
              throw new Error("Conta não encontrada para realizar a transferência.");
            }
            const senderData = sSnap.data();
            const recipientData = rSnap.data();
            const senderCredits = Math.round(Number(senderData.credits || 0));
            const recipientCredits = Math.round(Number(recipientData.credits || 0));

            if (val > senderCredits) {
              throw new Error(
                `Créditos insuficientes. Seu saldo é ${senderCredits.toLocaleString("pt-BR")} créditos.`
              );
            }
            if (recipientCredits + val > MAX_CREDITS) {
              throw new Error(
                `${recipientData.firstName} ultrapassaria o limite máximo de 999.999 créditos.`
              );
            }

            tx.update(senderRef, {
              credits: senderCredits - val,
              updatedAt: FieldValue.serverTimestamp()
            });
            tx.update(recipientRef, {
              credits: recipientCredits + val,
              lastTransferId: transferId,
              lastTransferFrom: senderData.firstName || "Jogador",
              lastTransferAmount: val,
              updatedAt: FieldValue.serverTimestamp()
            });

            return {
              recipientName: recipientData.firstName || "Destinatário",
              amount: val,
              newSenderCredits: senderCredits - val
            };
          });
        } catch (err) {
          if (err && err.code === "permission-denied") {
            throw new Error(
              "Permissão bloqueada no Firebase. Atualize e publique as regras do arquivo firestore.rules no Firebase Console (Firestore → Regras)."
            );
          }
          throw err;
        }
      },

      async createRoom() {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        let code = generateRoomCode();
        for (let attempt = 0; attempt < 5; attempt++) {
          const exists = await db.collection("rooms").doc(code).get();
          if (!exists.exists) break;
          code = generateRoomCode();
        }
        const roomData = {
          code,
          hostId: currentUserProfile.uid,
          hostName: currentUserProfile.firstName,
          hostAvatar: currentUserProfile.avatar,
          status: "waiting",
          roundNumber: 0,
          itemTitle: "",
          initialValue: 0,
          currentValue: 0,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false,
          lastBonusEvent: null,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp()
        };
        await db.collection("rooms").doc(code).set(roomData);
        return roomData;
      },

      async joinRoom(rawCode) {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        const code = String(rawCode || "").trim().toUpperCase();
        if (!code) throw new Error("Informe o código da sala.");
        const roomRef = db.collection("rooms").doc(code);
        const snap = await roomRef.get();
        if (!snap.exists) {
          throw new Error("Sala não encontrada. Verifique o código informado.");
        }
        const room = snap.data();
        if (room.hostId !== currentUserProfile.uid) {
          const partRef = roomRef.collection("participants").doc(currentUserProfile.uid);
          const partSnap = await partRef.get();
          const prevData = partSnap.exists ? partSnap.data() : {};
          const sameRound = prevData.bidRound === room.roundNumber;
          await partRef.set(
            {
              uid: currentUserProfile.uid,
              firstName: currentUserProfile.firstName,
              avatar: currentUserProfile.avatar,
              credits: Number(currentUserProfile.credits || 0),
              currentBid: sameRound ? prevData.currentBid ?? null : null,
              bidRound: room.roundNumber || 0,
              bidAt: sameRound ? prevData.bidAt || 0 : 0,
              joinedAt: prevData.joinedAt || FieldValue.serverTimestamp(),
              lastSeen: FieldValue.serverTimestamp()
            },
            { merge: true }
          );
        }
        return room;
      },

      async leaveRoom(code) {
        if (!currentUserProfile || !code) return;
        const roomRef = db.collection("rooms").doc(code);
        const snap = await roomRef.get().catch(() => null);
        if (!snap || !snap.exists) return;
        if (snap.data().hostId !== currentUserProfile.uid) {
          await roomRef
            .collection("participants")
            .doc(currentUserProfile.uid)
            .delete()
            .catch(() => {});
        }
      },

      subscribeRoom(code, onRoomUpdate, onParticipantsUpdate) {
        const roomRef = db.collection("rooms").doc(code);
        const unsubRoom = roomRef.onSnapshot(
          (snap) => {
            onRoomUpdate(snap.exists ? snap.data() : null);
          },
          (err) => console.error("Erro na sala:", err)
        );
        const unsubParts = roomRef
          .collection("participants")
          .orderBy("joinedAt", "asc")
          .onSnapshot(
            (querySnap) => {
              const list = [];
              querySnap.forEach((doc) => list.push(doc.data()));
              onParticipantsUpdate(list);
            },
            (err) => console.error("Erro nos participantes:", err)
          );
        return () => {
          unsubRoom();
          unsubParts();
        };
      },

      async releaseAuction(code, initialValue) {
        const val = Math.round(Number(initialValue));
        if (!Number.isFinite(val) || val < 1 || val > MAX_CREDITS) {
          throw new Error(`Digite um valor inicial válido (entre 1 e ${MAX_CREDITS.toLocaleString("pt-BR")} créditos).`);
        }
        const roomRef = db.collection("rooms").doc(code);
        const snap = await roomRef.get();
        if (!snap.exists) throw new Error("Sala não encontrada.");
        const nextRound = Number(snap.data().roundNumber || 0) + 1;

        const partsSnap = await roomRef.collection("participants").get();
        const batch = db.batch();
        batch.update(roomRef, {
          status: "open",
          roundNumber: nextRound,
          initialValue: val,
          currentValue: val,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false,
          updatedAt: FieldValue.serverTimestamp()
        });
        partsSnap.forEach((doc) => {
          batch.update(doc.ref, {
            currentBid: null,
            bidRound: nextRound,
            bidAt: 0
          });
        });
        await batch.commit();
      },

      async setDoleStage(code, stage, expectedBid) {
        const roomRef = db.collection("rooms").doc(code);
        return db.runTransaction(async (tx) => {
          const snap = await tx.get(roomRef);
          if (!snap.exists) return false;
          const room = snap.data();

          if (stage === 1) {
            if (room.status !== "open") return false;
            tx.update(roomRef, {
              status: "countdown",
              countdownStage: 1,
              updatedAt: FieldValue.serverTimestamp()
            });
            return { ok: true, highestBid: room.highestBid ?? null };
          }

          // Estágios 2 e 3: só avançam se a contagem NÃO tiver sido interrompida por um novo lance
          if (
            room.status !== "countdown" ||
            room.countdownStage !== stage - 1 ||
            (room.highestBid ?? null) !== (expectedBid ?? null)
          ) {
            return { ok: false, highestBid: room.highestBid ?? null };
          }

          tx.update(roomRef, {
            status: "countdown",
            countdownStage: stage,
            updatedAt: FieldValue.serverTimestamp()
          });
          return { ok: true, highestBid: room.highestBid ?? null };
        });
      },

      async cancelDole(code) {
        await db.collection("rooms").doc(code).update({
          status: "open",
          countdownStage: 0,
          updatedAt: FieldValue.serverTimestamp()
        });
      },

      async finalizeAuction(code, expectedBid) {
        const roomRef = db.collection("rooms").doc(code);
        return db.runTransaction(async (tx) => {
          const roomSnap = await tx.get(roomRef);
          if (!roomSnap.exists) throw new Error("Sala não encontrada.");
          const room = roomSnap.data();
          if (room.status === "winner") return room;

          // Se um novo lance interrompeu a contagem antes do fim do Dolê 3, NÃO encerra o leilão
          if (
            room.status !== "countdown" ||
            room.countdownStage !== 3 ||
            (expectedBid !== undefined && (room.highestBid ?? null) !== (expectedBid ?? null))
          ) {
            return { ...room, aborted: true };
          }

          const winnerId = room.highestBidderId || null;
          const winningValue = room.highestBid != null ? Number(room.highestBid) : null;

          let newWinnerCredits = null;
          if (winnerId && winningValue != null) {
            const winnerUserRef = db.collection("users").doc(winnerId);
            const winnerPartRef = roomRef.collection("participants").doc(winnerId);
            const [uSnap, pSnap] = await Promise.all([
              tx.get(winnerUserRef),
              tx.get(winnerPartRef)
            ]);
            const currCredits = uSnap.exists ? Number(uSnap.data().credits || 0) : 0;
            newWinnerCredits = Math.max(0, currCredits - winningValue);
            tx.update(winnerUserRef, {
              credits: newWinnerCredits,
              lastRoomActionCode: code,
              updatedAt: FieldValue.serverTimestamp()
            });
            if (pSnap.exists) {
              tx.update(winnerPartRef, { credits: newWinnerCredits });
            }
          }

          tx.update(roomRef, {
            status: "winner",
            countdownStage: 0,
            winnerId,
            winnerName: room.highestBidderName || null,
            winnerAvatar: room.highestBidderAvatar || null,
            winningValue,
            winnerPaid: Boolean(winnerId),
            updatedAt: FieldValue.serverTimestamp()
          });
          return { ...room, status: "winner", winnerId, winningValue };
        });
      },

      async prepareNextAuction(code) {
        const roomRef = db.collection("rooms").doc(code);
        const partsSnap = await roomRef.collection("participants").get();
        const batch = db.batch();
        batch.update(roomRef, {
          status: "waiting",
          itemTitle: "",
          initialValue: 0,
          currentValue: 0,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false,
          updatedAt: FieldValue.serverTimestamp()
        });
        partsSnap.forEach((doc) => {
          batch.update(doc.ref, { currentBid: null, bidAt: 0 });
        });
        await batch.commit();
      },

      async placeBid(code, rawAmount) {
        if (!currentUserProfile) throw new Error("Usuário não autenticado.");
        const amount = Math.round(Number(rawAmount));
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Informe um valor de lance válido.");
        }
        const uid = currentUserProfile.uid;
        const roomRef = db.collection("rooms").doc(code);
        const userRef = db.collection("users").doc(uid);
        const partRef = roomRef.collection("participants").doc(uid);

        return db.runTransaction(async (tx) => {
          const [roomSnap, userSnap] = await Promise.all([
            tx.get(roomRef),
            tx.get(userRef)
          ]);
          if (!roomSnap.exists) throw new Error("Sala não encontrada.");
          const room = roomSnap.data();
          if (room.status !== "open" && room.status !== "countdown") {
            throw new Error("O leilão não está aberto para lances neste momento.");
          }
          if (room.hostId === uid) {
            throw new Error("O leiloeiro não dá lances na própria sala.");
          }
          if (room.highestBidderId === uid) {
            throw new Error("Você já possui o maior lance atual.");
          }

          const userData = userSnap.exists ? userSnap.data() : currentUserProfile;
          const userCredits = Number(userData.credits || 0);
          const minBid =
            room.highestBid != null
              ? Number(room.highestBid) + MIN_BID_INCREMENT
              : Number(room.initialValue);

          if (amount < minBid) {
            throw new Error(`O lance mínimo atual é de ${minBid} créditos.`);
          }
          if (amount > userCredits) {
            throw new Error(`Créditos insuficientes. Seu saldo é ${userCredits} créditos.`);
          }

          const nowMs = Date.now();
          tx.update(roomRef, {
            status: "open",
            countdownStage: 0,
            currentValue: amount,
            highestBid: amount,
            highestBidderId: uid,
            highestBidderName: userData.firstName,
            highestBidderAvatar: userData.avatar,
            updatedAt: FieldValue.serverTimestamp()
          });

          tx.set(
            partRef,
            {
              uid,
              firstName: userData.firstName,
              avatar: userData.avatar,
              credits: userCredits,
              currentBid: amount,
              bidRound: room.roundNumber || 1,
              bidAt: nowMs,
              lastSeen: FieldValue.serverTimestamp()
            },
            { merge: true }
          );
          return amount;
        });
      },

      async grantBonus(code, targetUidOrAll, rawAmount) {
        const amount = Math.round(Number(rawAmount));
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_CREDITS) {
          throw new Error(`Informe um valor de bônus entre 1 e ${MAX_CREDITS.toLocaleString("pt-BR")} créditos.`);
        }
        const roomRef = db.collection("rooms").doc(code);
        const partsSnap = await roomRef.collection("participants").get();
        if (partsSnap.empty) {
          throw new Error("Não há participantes na sala para receber bônus.");
        }

        const targets = [];
        partsSnap.forEach((doc) => {
          const data = doc.data();
          if (targetUidOrAll === "ALL" || data.uid === targetUidOrAll) {
            targets.push({ ref: doc.ref, data });
          }
        });
        if (!targets.length) {
          throw new Error("Participante não encontrado na sala.");
        }

        const userSnaps = await Promise.all(
          targets.map((t) => db.collection("users").doc(t.data.uid).get())
        );

        const batch = db.batch();
        targets.forEach((t, idx) => {
          const userRef = db.collection("users").doc(t.data.uid);
          const currCredits = userSnaps[idx].exists
            ? Number(userSnaps[idx].data().credits || 0)
            : Number(t.data.credits || 0);
          const nextCredits = clampCredits(currCredits + amount);

          batch.update(userRef, {
            credits: nextCredits,
            lastRoomActionCode: code,
            updatedAt: FieldValue.serverTimestamp()
          });
          batch.update(t.ref, {
            credits: nextCredits
          });
        });

        const targetName =
          targetUidOrAll === "ALL" ? "todos os participantes" : targets[0].data.firstName;

        batch.update(roomRef, {
          lastBonusEvent: {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            targetUid: targetUidOrAll,
            targetName,
            amount,
            timestamp: Date.now()
          },
          updatedAt: FieldValue.serverTimestamp()
        });

        await batch.commit();
      }
    };
  }

  // ===========================================================================
  // BACKEND 2: MODO DEMONSTRAÇÃO LOCAL (LOCALSTORAGE + BROADCASTCHANNEL)
  // ===========================================================================
  function createLocalDemoBackend() {
    const USERS_KEY = "maison_noir_demo_users_v1";
    const ROOMS_KEY = "maison_noir_demo_rooms_v1";
    const SESSION_KEY = "maison_noir_demo_session_uid_v1";

    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("maison_noir_demo_sync")
        : null;

    const authListeners = new Set();
    const roomListeners = new Map(); // code -> Set<{ onRoom, onParts }>

    function readJson(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    }

    function writeJson(key, val) {
      localStorage.setItem(key, JSON.stringify(val));
      if (channel) {
        channel.postMessage({ type: "sync", key, ts: Date.now() });
      }
    }

    function getUsers() {
      return readJson(USERS_KEY, {});
    }

    function saveUsers(users) {
      writeJson(USERS_KEY, users);
    }

    function getRooms() {
      return readJson(ROOMS_KEY, {});
    }

    function saveRooms(rooms) {
      writeJson(ROOMS_KEY, rooms);
    }

    function getSessionUid() {
      return sessionStorage.getItem(SESSION_KEY) || null;
    }

    function setSessionUid(uid) {
      if (uid) {
        sessionStorage.setItem(SESSION_KEY, uid);
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    }

    function allocateDemoTransferCode(users) {
      const used = new Set(Object.values(users).map((u) => u.transferCode).filter(Boolean));
      let code = generateTransferCode();
      while (used.has(code)) code = generateTransferCode();
      return code;
    }

    function getCurrentUser() {
      const uid = getSessionUid();
      if (!uid) return null;
      const users = getUsers();
      if (!users[uid]) return null;
      if (!users[uid].transferCode) {
        users[uid].transferCode = allocateDemoTransferCode(users);
        saveUsers(users);
      }
      return { ...users[uid] };
    }

    function emitAllUpdates() {
      const user = getCurrentUser();
      authListeners.forEach((cb) => cb(user));

      const rooms = getRooms();
      roomListeners.forEach((listeners, code) => {
        const room = rooms[code] || null;
        const parts = room
          ? Object.values(room.participants || {}).sort(
              (a, b) => (a.joinedAt || 0) - (b.joinedAt || 0)
            )
          : [];
        listeners.forEach(({ onRoom, onParts }) => {
          onRoom(room ? { ...room } : null);
          onParts(parts.map((p) => ({ ...p })));
        });
      });
    }

    if (channel) {
      channel.onmessage = () => emitAllUpdates();
    }
    window.addEventListener("storage", () => emitAllUpdates());

    return {
      mode: "demo",
      MIN_BID_INCREMENT,
      MAX_CREDITS,
      MAX_TRANSFER,

      onAuthStateChanged(callback) {
        authListeners.add(callback);
        setTimeout(() => callback(getCurrentUser()), 0);
        return () => authListeners.delete(callback);
      },

      getCurrentUser,

      async register({ firstName, birthday, pin }) {
        const cleanFirst = normalizeFirstName(firstName);
        const email = buildAuthEmail(cleanFirst, birthday);
        const users = getUsers();
        const existing = Object.values(users).find((u) => u.email === email);
        if (existing) {
          throw new Error(
            "Já existe um usuário com este nome e aniversário. Use a aba 'Entrar'."
          );
        }
        const uid = "u_" + slugify(cleanFirst) + "_" + Date.now().toString(36);
        const profile = {
          uid,
          email,
          pin,
          firstName: cleanFirst,
          birthday,
          transferCode: allocateDemoTransferCode(users),
          avatar: window.NoirAvatars.getDefaultAvatar(cleanFirst + birthday),
          credits: INITIAL_CREDITS,
          createdAt: Date.now()
        };
        users[uid] = profile;
        saveUsers(users);
        setSessionUid(uid);
        emitAllUpdates();
        return { ...profile };
      },

      async login({ firstName, birthday, pin }) {
        const cleanFirst = normalizeFirstName(firstName);
        const email = buildAuthEmail(cleanFirst, birthday);
        const users = getUsers();
        const found = Object.values(users).find((u) => u.email === email);
        if (!found || found.pin !== pin) {
          throw new Error("Nome, aniversário ou senha de 6 dígitos incorretos.");
        }
        setSessionUid(found.uid);
        emitAllUpdates();
        return { ...found };
      },

      async logout() {
        setSessionUid(null);
        emitAllUpdates();
      },

      async updateAvatar(avatarDataUrl, activeRoomCode) {
        const uid = getSessionUid();
        if (!uid) throw new Error("Usuário não autenticado.");
        const users = getUsers();
        if (!users[uid]) throw new Error("Usuário não encontrado.");
        users[uid].avatar = avatarDataUrl;
        saveUsers(users);

        if (activeRoomCode) {
          const rooms = getRooms();
          const room = rooms[activeRoomCode];
          if (room && room.participants && room.participants[uid]) {
            room.participants[uid].avatar = avatarDataUrl;
            saveRooms(rooms);
          }
        }
        emitAllUpdates();
      },

      async adjustMyCredits(delta) {
        const uid = getSessionUid();
        if (!uid) throw new Error("Usuário não autenticado.");
        const users = getUsers();
        if (!users[uid]) throw new Error("Usuário não encontrado.");
        const next = clampCredits(Number(users[uid].credits || 0) + delta);
        users[uid].credits = next;
        saveUsers(users);
        emitAllUpdates();
        return next;
      },

      async transferCredits({ transferCode, amount }) {
        const senderUid = getSessionUid();
        if (!senderUid) throw new Error("Usuário não autenticado.");
        const cleanCode = String(transferCode || "").replace(/\D/g, "");
        const val = Math.round(Number(amount));

        if (!/^\d{6}$/.test(cleanCode)) {
          throw new Error("Digite o código de 6 dígitos do destinatário.");
        }
        if (!Number.isFinite(val) || val < 1) {
          throw new Error("Informe um valor válido (mínimo 1 crédito).");
        }
        if (val > MAX_TRANSFER) {
          throw new Error("O valor máximo por transferência é de 100.000 créditos.");
        }

        const users = getUsers();
        const sender = users[senderUid];
        if (!sender) throw new Error("Usuário não encontrado.");

        const recipient = Object.values(users).find((u) => u.transferCode === cleanCode);
        if (!recipient) {
          throw new Error("Nenhum jogador encontrado com este código de 6 dígitos.");
        }
        if (recipient.uid === senderUid) {
          throw new Error("Você não pode transferir créditos para o seu próprio código.");
        }

        const senderCredits = Number(sender.credits || 0);
        const recipientCredits = Number(recipient.credits || 0);
        if (val > senderCredits) {
          throw new Error(
            `Créditos insuficientes. Seu saldo é ${senderCredits.toLocaleString("pt-BR")} créditos.`
          );
        }
        if (recipientCredits + val > MAX_CREDITS) {
          throw new Error(
            `${recipient.firstName} ultrapassaria o limite máximo de 999.999 créditos.`
          );
        }

        sender.credits = senderCredits - val;
        recipient.credits = recipientCredits + val;
        recipient.lastTransferId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        recipient.lastTransferFrom = sender.firstName;
        recipient.lastTransferAmount = val;

        saveUsers(users);
        emitAllUpdates();
        return {
          recipientName: recipient.firstName,
          amount: val,
          newSenderCredits: sender.credits
        };
      },

      async createRoom() {
        const user = getCurrentUser();
        if (!user) throw new Error("Usuário não autenticado.");
        const rooms = getRooms();
        let code = generateRoomCode();
        while (rooms[code]) code = generateRoomCode();

        const room = {
          code,
          hostId: user.uid,
          hostName: user.firstName,
          hostAvatar: user.avatar,
          status: "waiting",
          roundNumber: 0,
          itemTitle: "",
          initialValue: 0,
          currentValue: 0,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false,
          lastBonusEvent: null,
          participants: {},
          createdAt: Date.now()
        };
        rooms[code] = room;
        saveRooms(rooms);
        emitAllUpdates();
        return { ...room };
      },

      async joinRoom(rawCode) {
        const user = getCurrentUser();
        if (!user) throw new Error("Usuário não autenticado.");
        const code = String(rawCode || "").trim().toUpperCase();
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) {
          throw new Error("Sala não encontrada. Verifique o código informado.");
        }
        if (room.hostId !== user.uid) {
          room.participants = room.participants || {};
          const prev = room.participants[user.uid] || {};
          const sameRound = prev.bidRound === room.roundNumber;
          room.participants[user.uid] = {
            uid: user.uid,
            firstName: user.firstName,
            avatar: user.avatar,
            credits: Number(user.credits || 0),
            currentBid: sameRound ? prev.currentBid ?? null : null,
            bidRound: room.roundNumber || 0,
            bidAt: sameRound ? prev.bidAt || 0 : 0,
            joinedAt: prev.joinedAt || Date.now()
          };
          saveRooms(rooms);
          emitAllUpdates();
        }
        return { ...room };
      },

      async leaveRoom(code) {
        const user = getCurrentUser();
        if (!user || !code) return;
        const rooms = getRooms();
        const room = rooms[code];
        if (room && room.hostId !== user.uid && room.participants) {
          delete room.participants[user.uid];
          saveRooms(rooms);
          emitAllUpdates();
        }
      },

      subscribeRoom(code, onRoom, onParts) {
        if (!roomListeners.has(code)) {
          roomListeners.set(code, new Set());
        }
        const entry = { onRoom, onParts };
        roomListeners.get(code).add(entry);
        setTimeout(() => emitAllUpdates(), 0);
        return () => {
          const set = roomListeners.get(code);
          if (set) {
            set.delete(entry);
            if (set.size === 0) roomListeners.delete(code);
          }
        };
      },

      async releaseAuction(code, initialValue) {
        const val = Math.round(Number(initialValue));
        if (!Number.isFinite(val) || val < 1 || val > MAX_CREDITS) {
          throw new Error(`Digite um valor inicial válido (entre 1 e ${MAX_CREDITS.toLocaleString("pt-BR")} créditos).`);
        }
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) throw new Error("Sala não encontrada.");
        const nextRound = Number(room.roundNumber || 0) + 1;

        Object.assign(room, {
          status: "open",
          roundNumber: nextRound,
          initialValue: val,
          currentValue: val,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false
        });
        Object.values(room.participants || {}).forEach((p) => {
          p.currentBid = null;
          p.bidRound = nextRound;
          p.bidAt = 0;
        });
        saveRooms(rooms);
        emitAllUpdates();
      },

      async setDoleStage(code, stage, expectedBid) {
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) return { ok: false, highestBid: null };

        if (stage === 1) {
          if (room.status !== "open") return { ok: false, highestBid: room.highestBid ?? null };
          room.status = "countdown";
          room.countdownStage = 1;
          saveRooms(rooms);
          emitAllUpdates();
          return { ok: true, highestBid: room.highestBid ?? null };
        }

        if (
          room.status !== "countdown" ||
          room.countdownStage !== stage - 1 ||
          (room.highestBid ?? null) !== (expectedBid ?? null)
        ) {
          return { ok: false, highestBid: room.highestBid ?? null };
        }

        room.status = "countdown";
        room.countdownStage = stage;
        saveRooms(rooms);
        emitAllUpdates();
        return { ok: true, highestBid: room.highestBid ?? null };
      },

      async cancelDole(code) {
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) return;
        room.status = "open";
        room.countdownStage = 0;
        saveRooms(rooms);
        emitAllUpdates();
      },

      async finalizeAuction(code, expectedBid) {
        const rooms = getRooms();
        const room = rooms[code];
        if (!room || room.status === "winner") return room;

        if (
          room.status !== "countdown" ||
          room.countdownStage !== 3 ||
          (expectedBid !== undefined && (room.highestBid ?? null) !== (expectedBid ?? null))
        ) {
          return { ...room, aborted: true };
        }

        const winnerId = room.highestBidderId || null;
        const winningValue = room.highestBid != null ? Number(room.highestBid) : null;

        if (winnerId && winningValue != null) {
          const users = getUsers();
          if (users[winnerId]) {
            users[winnerId].credits = Math.max(
              0,
              Number(users[winnerId].credits || 0) - winningValue
            );
            saveUsers(users);
            if (room.participants && room.participants[winnerId]) {
              room.participants[winnerId].credits = users[winnerId].credits;
            }
          }
        }

        Object.assign(room, {
          status: "winner",
          countdownStage: 0,
          winnerId,
          winnerName: room.highestBidderName || null,
          winnerAvatar: room.highestBidderAvatar || null,
          winningValue,
          winnerPaid: Boolean(winnerId)
        });
        saveRooms(rooms);
        emitAllUpdates();
        return { ...room };
      },

      async prepareNextAuction(code) {
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) return;
        Object.assign(room, {
          status: "waiting",
          itemTitle: "",
          initialValue: 0,
          currentValue: 0,
          highestBid: null,
          highestBidderId: null,
          highestBidderName: null,
          highestBidderAvatar: null,
          countdownStage: 0,
          winnerId: null,
          winnerName: null,
          winnerAvatar: null,
          winningValue: null,
          winnerPaid: false
        });
        Object.values(room.participants || {}).forEach((p) => {
          p.currentBid = null;
          p.bidAt = 0;
        });
        saveRooms(rooms);
        emitAllUpdates();
      },

      async placeBid(code, rawAmount) {
        const user = getCurrentUser();
        if (!user) throw new Error("Usuário não autenticado.");
        const amount = Math.round(Number(rawAmount));
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Informe um valor de lance válido.");
        }
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) throw new Error("Sala não encontrada.");
        if (room.status !== "open" && room.status !== "countdown") {
          throw new Error("O leilão não está aberto para lances neste momento.");
        }
        if (room.hostId === user.uid) {
          throw new Error("O leiloeiro não dá lances na própria sala.");
        }
        if (room.highestBidderId === user.uid) {
          throw new Error("Você já possui o maior lance atual.");
        }

        const minBid =
          room.highestBid != null
            ? Number(room.highestBid) + MIN_BID_INCREMENT
            : Number(room.initialValue);

        if (amount < minBid) {
          throw new Error(`O lance mínimo atual é de ${minBid} créditos.`);
        }
        if (amount > Number(user.credits || 0)) {
          throw new Error(`Créditos insuficientes. Seu saldo é ${user.credits} créditos.`);
        }

        room.status = "open";
        room.countdownStage = 0;
        room.currentValue = amount;
        room.highestBid = amount;
        room.highestBidderId = user.uid;
        room.highestBidderName = user.firstName;
        room.highestBidderAvatar = user.avatar;

        room.participants = room.participants || {};
        const prev = room.participants[user.uid] || {};
        room.participants[user.uid] = {
          uid: user.uid,
          firstName: user.firstName,
          avatar: user.avatar,
          credits: Number(user.credits || 0),
          currentBid: amount,
          bidRound: room.roundNumber || 1,
          bidAt: Date.now(),
          joinedAt: prev.joinedAt || Date.now()
        };

        saveRooms(rooms);
        emitAllUpdates();
        return amount;
      },

      async grantBonus(code, targetUidOrAll, rawAmount) {
        const amount = Math.round(Number(rawAmount));
        if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_CREDITS) {
          throw new Error(`Informe um valor de bônus entre 1 e ${MAX_CREDITS.toLocaleString("pt-BR")} créditos.`);
        }
        const rooms = getRooms();
        const room = rooms[code];
        if (!room) throw new Error("Sala não encontrada.");
        const participants = Object.values(room.participants || {});
        const targets =
          targetUidOrAll === "ALL"
            ? participants
            : participants.filter((p) => p.uid === targetUidOrAll);

        if (!targets.length) {
          throw new Error("Não há participantes na sala para receber bônus.");
        }

        const users = getUsers();
        targets.forEach((p) => {
          const curr = users[p.uid]
            ? Number(users[p.uid].credits || 0)
            : Number(p.credits || 0);
          const next = clampCredits(curr + amount);
          if (users[p.uid]) {
            users[p.uid].credits = next;
          }
          p.credits = next;
        });
        saveUsers(users);

        const targetName =
          targetUidOrAll === "ALL" ? "todos os participantes" : targets[0].firstName;

        room.lastBonusEvent = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          targetUid: targetUidOrAll,
          targetName,
          amount,
          timestamp: Date.now()
        };
        saveRooms(rooms);
        emitAllUpdates();
      }
    };
  }

  window.NoirStore = isFirebaseConfigured()
    ? createFirebaseBackend()
    : createLocalDemoBackend();
})();
