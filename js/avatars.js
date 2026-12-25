/**
 * Maison Noir — Avatares 1930s Noir + Redimensionador de Foto de Perfil
 */
(function () {
  function svgToDataUrl(svg) {
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg.trim());
  }

  function makePortrait(bg1, bg2, accent, shapeSvg) {
    return svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
        <defs>
          <radialGradient id="g" cx="50%" cy="35%" r="70%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </radialGradient>
        </defs>
        <rect width="160" height="160" fill="url(#g)"/>
        <circle cx="80" cy="80" r="74" fill="none" stroke="${accent}" stroke-width="2" opacity="0.45"/>
        ${shapeSvg}
      </svg>
    `);
  }

  const PRESETS = [
    {
      id: "detective",
      label: "Detetive",
      url: makePortrait("#3a3226", "#110f0c", "#d4af37", `
        <path d="M34 152 C38 118 56 106 80 106 C104 106 122 118 126 152 Z" fill="#1c1914" stroke="#d4af37" stroke-width="2"/>
        <path d="M68 106 L80 128 L92 106" fill="#d4af37" opacity="0.85"/>
        <circle cx="80" cy="76" r="24" fill="#d8c6a8"/>
        <ellipse cx="80" cy="56" rx="44" ry="8" fill="#171410" stroke="#d4af37" stroke-width="1.5"/>
        <path d="M52 55 L60 30 Q80 24 100 30 L108 55 Z" fill="#1d1914"/>
        <rect x="54" y="47" width="52" height="6" fill="#d4af37"/>
        <rect x="64" y="72" width="12" height="4" rx="2" fill="#1a1713"/>
        <rect x="84" y="72" width="12" height="4" rx="2" fill="#1a1713"/>
      `)
    },
    {
      id: "diva",
      label: "Diva do Jazz",
      url: makePortrait("#3d2226", "#120c0d", "#f5d061", `
        <path d="M36 152 C42 118 58 108 80 108 C102 108 118 118 124 152 Z" fill="#5e1720" stroke="#f5d061" stroke-width="2"/>
        <path d="M54 52 C48 72 48 92 56 102 L104 102 C112 92 112 72 106 52 C98 34 62 34 54 52 Z" fill="#171312"/>
        <circle cx="80" cy="76" r="22" fill="#e6d4bc"/>
        <path d="M56 58 Q80 42 104 58" fill="none" stroke="#f5d061" stroke-width="3"/>
        <circle cx="98" cy="54" r="5" fill="#f5d061"/>
        <path d="M72 86 Q80 91 88 86" fill="none" stroke="#9e1e28" stroke-width="3" stroke-linecap="round"/>
        <circle cx="72" cy="74" r="2.5" fill="#171312"/>
        <circle cx="88" cy="74" r="2.5" fill="#171312"/>
      `)
    },
    {
      id: "baron",
      label: "Cavalheiro",
      url: makePortrait("#2e2b24", "#0e0d0b", "#d4af37", `
        <path d="M32 152 C38 116 56 106 80 106 C104 106 122 116 128 152 Z" fill="#151412" stroke="#d4af37" stroke-width="2"/>
        <polygon points="80,108 72,118 80,126 88,118" fill="#f4ebd9"/>
        <circle cx="80" cy="78" r="23" fill="#d9c7ad"/>
        <rect x="57" y="24" width="46" height="32" rx="3" fill="#141210" stroke="#d4af37" stroke-width="1.5"/>
        <rect x="44" y="53" width="72" height="6" rx="3" fill="#141210" stroke="#d4af37" stroke-width="1.5"/>
        <rect x="57" y="47" width="46" height="5" fill="#d4af37"/>
        <circle cx="89" cy="75" r="7" fill="none" stroke="#f5d061" stroke-width="2"/>
        <line x1="96" y1="78" x2="104" y2="98" stroke="#f5d061" stroke-width="1.3"/>
        <path d="M68 89 Q80 84 92 89" fill="none" stroke="#2c241b" stroke-width="3.5" stroke-linecap="round"/>
      `)
    },
    {
      id: "socialite",
      label: "Dama Noir",
      url: makePortrait("#2f2a33", "#100e12", "#e5c358", `
        <path d="M36 152 C42 116 60 108 80 108 C100 108 118 116 124 152 Z" fill="#1d1a20" stroke="#e5c358" stroke-width="2"/>
        <circle cx="80" cy="116" r="4" fill="#f4ebd9"/>
        <circle cx="71" cy="114" r="3.5" fill="#f4ebd9"/>
        <circle cx="89" cy="114" r="3.5" fill="#f4ebd9"/>
        <circle cx="80" cy="76" r="22" fill="#e8d8c2"/>
        <path d="M52 68 Q62 34 80 34 Q98 34 108 68 Q94 52 80 54 Q66 52 52 68 Z" fill="#231c18"/>
        <path d="M54 54 Q80 38 106 54" fill="none" stroke="#e5c358" stroke-width="2.5"/>
        <circle cx="72" cy="75" r="2.4" fill="#1a1614"/>
        <circle cx="88" cy="75" r="2.4" fill="#1a1614"/>
        <path d="M74 87 Q80 91 86 87" fill="none" stroke="#8f1d24" stroke-width="2.8" stroke-linecap="round"/>
      `)
    },
    {
      id: "saxophonist",
      label: "Músico",
      url: makePortrait("#362b1c", "#110e0a", "#f5d061", `
        <path d="M36 152 C40 118 58 108 80 108 C102 108 120 118 124 152 Z" fill="#1e1a14" stroke="#f5d061" stroke-width="2"/>
        <circle cx="80" cy="76" r="23" fill="#c9ae8b"/>
        <path d="M54 56 Q80 32 106 56 Z" fill="#191612" stroke="#f5d061" stroke-width="1.5"/>
        <rect x="64" y="70" width="14" height="8" rx="3" fill="#0d0b09" stroke="#f5d061" stroke-width="1.2"/>
        <rect x="82" y="70" width="14" height="8" rx="3" fill="#0d0b09" stroke="#f5d061" stroke-width="1.2"/>
        <line x1="78" y1="74" x2="82" y2="74" stroke="#f5d061" stroke-width="1.2"/>
        <path d="M72 88 Q80 93 88 88" fill="none" stroke="#3b2c1e" stroke-width="2.5" stroke-linecap="round"/>
      `)
    },
    {
      id: "reporter",
      label: "Repórter",
      url: makePortrait("#26302d", "#0c100f", "#d4af37", `
        <path d="M36 152 C42 118 58 108 80 108 C102 108 118 118 124 152 Z" fill="#2c251d" stroke="#d4af37" stroke-width="2"/>
        <circle cx="80" cy="78" r="22" fill="#e0ccb0"/>
        <path d="M50 60 Q80 38 110 60 L102 44 Q80 34 58 44 Z" fill="#262018" stroke="#d4af37" stroke-width="1.5"/>
        <rect x="88" y="42" width="14" height="10" transform="rotate(-12 95 47)" fill="#f4ebd9"/>
        <circle cx="72" cy="76" r="2.5" fill="#1a1713"/>
        <circle cx="88" cy="76" r="2.5" fill="#1a1713"/>
        <path d="M73 88 Q80 92 87 88" fill="none" stroke="#4a3828" stroke-width="2.2" stroke-linecap="round"/>
      `)
    },
    {
      id: "mystery",
      label: "Enigma",
      url: makePortrait("#242424", "#090909", "#d4af37", `
        <path d="M34 152 C40 116 56 106 80 106 C104 106 120 116 126 152 Z" fill="#121212" stroke="#d4af37" stroke-width="2"/>
        <circle cx="80" cy="76" r="23" fill="#1d1b18" stroke="#d4af37" stroke-width="1.5"/>
        <ellipse cx="80" cy="58" rx="42" ry="7" fill="#0f0e0c" stroke="#d4af37" stroke-width="1.5"/>
        <path d="M56 57 L63 34 Q80 28 97 34 L104 57 Z" fill="#0f0e0c"/>
        <circle cx="71" cy="76" r="3" fill="#f7d974"/>
        <circle cx="89" cy="76" r="3" fill="#f7d974"/>
      `)
    },
    {
      id: "aviator",
      label: "Aviadora",
      url: makePortrait("#332920", "#110d0a", "#e5c358", `
        <path d="M36 152 C42 118 58 108 80 108 C102 108 118 118 124 152 Z" fill="#3a281a" stroke="#e5c358" stroke-width="2"/>
        <path d="M58 112 Q80 124 102 112 L106 130 Q80 138 54 130 Z" fill="#f4ebd9" opacity="0.9"/>
        <circle cx="80" cy="78" r="22" fill="#e5d1b6"/>
        <path d="M54 74 C54 46 106 46 106 74 L102 58 Q80 48 58 58 Z" fill="#47301e"/>
        <circle cx="70" cy="58" r="8" fill="#1d1a16" stroke="#e5c358" stroke-width="2"/>
        <circle cx="90" cy="58" r="8" fill="#1d1a16" stroke="#e5c358" stroke-width="2"/>
        <circle cx="72" cy="78" r="2.4" fill="#1c1814"/>
        <circle cx="88" cy="78" r="2.4" fill="#1c1814"/>
        <path d="M74 89 Q80 93 86 89" fill="none" stroke="#8f1d24" stroke-width="2.4" stroke-linecap="round"/>
      `)
    }
  ];

  function getDefaultAvatar(seedStr) {
    const str = String(seedStr || "noir");
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return PRESETS[hash % PRESETS.length].url;
  }

  /**
   * Comprime e recorta (quadrado central 180x180) uma imagem enviada pelo usuário
   * em DataURL JPEG leve (~15-25KB), ideal para salvar direto no Firestore sem Storage pago.
   */
  function compressAvatarFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("Selecione um arquivo de imagem válido."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagem não suportado."));
        img.onload = () => {
          const size = 180;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");

          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;

          ctx.fillStyle = "#12100d";
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

          const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.NoirAvatars = {
    PRESETS,
    getDefaultAvatar,
    compressAvatarFile
  };
})();
