/**
 * Maison Noir — Efeitos Sonoros Sintetizados (Web Audio API, sem arquivos externos)
 */
(function () {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, duration, type = "sine", gainVal = 0.08, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  window.NoirAudio = {
    isEnabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    bid() {
      tone(523.25, 0.12, "triangle", 0.08, 0);
      tone(659.25, 0.16, "triangle", 0.09, 0.07);
    },
    dole(stage) {
      const base = stage === 1 ? 260 : stage === 2 ? 310 : 370;
      tone(base, 0.22, "sawtooth", 0.06, 0);
      tone(base * 0.5, 0.28, "triangle", 0.09, 0.04);
    },
    winner() {
      tone(392.0, 0.18, "triangle", 0.09, 0);
      tone(523.25, 0.18, "triangle", 0.09, 0.12);
      tone(659.25, 0.22, "triangle", 0.1, 0.24);
      tone(783.99, 0.45, "triangle", 0.11, 0.36);
    },
    correct() {
      tone(587.33, 0.12, "sine", 0.08, 0);
      tone(880.0, 0.22, "sine", 0.09, 0.09);
    },
    wrong() {
      tone(210, 0.18, "sawtooth", 0.06, 0);
      tone(165, 0.24, "sawtooth", 0.06, 0.12);
    },
    slotTick() {
      tone(420, 0.045, "square", 0.025, 0);
    },
    bonus() {
      tone(659.25, 0.12, "sine", 0.08, 0);
      tone(783.99, 0.12, "sine", 0.08, 0.08);
      tone(1046.5, 0.28, "sine", 0.1, 0.16);
    }
  };
})();
