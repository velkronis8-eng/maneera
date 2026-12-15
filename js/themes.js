(function () {
  const SB = window.SB = window.SB || {};

  const SANS = "'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif";
  const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif";
  const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  const THEMES = [
    {
      id: "minimal",
      name: "Минимализм",
      note: "бумага, графит, много воздуха",
      dark: false,
      bg: "#fbfaf7", bg2: "#f1efe8", surface: "#ffffff", surface2: "#f5f3ee",
      ink: "#151515", ink2: "#343434", muted: "#727272", line: "#e3ded3",
      brand: "#161616", brandInk: "#fbfaf7", accent: "#b08d57",
      radius: 10, tracking: "-0.025em",
      display: SERIF, body: SANS,
      shadow: "0 26px 60px -34px rgba(20, 20, 20, .38)",
      art: ["#e7e0d2", "#c9b48c", "#4b463d"]
    },
    {
      id: "tech",
      name: "Техно",
      note: "тёмный интерфейс, неон",
      dark: true,
      bg: "#06080d", bg2: "#0a0e16", surface: "#0d121c", surface2: "#111827",
      ink: "#eef3ff", ink2: "#c2cbd9", muted: "#8b95a6", line: "#1d2533",
      brand: "#4d7cff", brandInk: "#ffffff", accent: "#22d3ee",
      radius: 14, tracking: "-0.03em",
      display: SANS, body: SANS,
      shadow: "0 30px 70px -30px rgba(0, 0, 0, .8)",
      art: ["#0f1b34", "#1c3a72", "#4d7cff"]
    },
    {
      id: "warm",
      name: "Тёплый",
      note: "крем, терракота, мягкость",
      dark: false,
      bg: "#fff8ef", bg2: "#f9eddd", surface: "#fffdf9", surface2: "#f8ecdc",
      ink: "#2a2119", ink2: "#4c3c2e", muted: "#8b7663", line: "#ecdcc8",
      brand: "#d95f3b", brandInk: "#fff8ef", accent: "#e9b44c",
      radius: 20, tracking: "-0.02em",
      display: SERIF, body: SANS,
      shadow: "0 26px 60px -34px rgba(80, 52, 30, .35)",
      art: ["#f3d9b8", "#e2a26b", "#b85c3b"]
    },
    {
      id: "premium",
      name: "Премиум",
      note: "графит и золото, сдержанно",
      dark: true,
      bg: "#0d0c0a", bg2: "#131110", surface: "#141210", surface2: "#1a1713",
      ink: "#f4efe4", ink2: "#d7cfc1", muted: "#968d7e", line: "#2a261f",
      brand: "#c9a24a", brandInk: "#141210", accent: "#c9a24a",
      radius: 3, tracking: "-0.015em",
      display: SERIF, body: SANS,
      shadow: "0 30px 70px -34px rgba(0, 0, 0, .8)",
      art: ["#1d1913", "#3a2f1d", "#a8873f"]
    },
    {
      id: "bold",
      name: "Смелый",
      note: "крупный тип, яркий акцент",
      dark: false,
      bg: "#fffdf3", bg2: "#f3f0e3", surface: "#ffffff", surface2: "#f8f4e6",
      ink: "#101010", ink2: "#343434", muted: "#6c6c63", line: "#e2ddca",
      brand: "#ff4d2e", brandInk: "#ffffff", accent: "#5b3df5",
      radius: 22, tracking: "-0.04em",
      display: SANS, body: SANS,
      shadow: "0 26px 60px -34px rgba(30, 25, 10, .35)",
      art: ["#ffd9c9", "#ff8a6a", "#ff4d2e"]
    }
  ];

  const ACCENTS = [
    "#ff5a2b", "#d95f3b", "#b08d57", "#c9a24a",
    "#1f9d6b", "#0ea5a4", "#2f6bff", "#5b3df5",
    "#d7263d", "#111111"
  ];

  function getTheme(id) {
    return THEMES.find(t => t.id === id) || THEMES[0];
  }

  function varsFor(theme, overrides) {
    const t = Object.assign({}, theme, overrides || {});
    const r = Number(t.radius);
    return [
      "--bg:" + t.bg,
      "--bg-2:" + t.bg2,
      "--surface:" + t.surface,
      "--surface-2:" + t.surface2,
      "--ink:" + t.ink,
      "--ink-2:" + t.ink2,
      "--muted:" + t.muted,
      "--line:" + t.line,
      "--brand:" + t.brand,
      "--brand-ink:" + t.brandInk,
      "--accent:" + t.accent,
      "--r:" + r + "px",
      "--r-sm:" + Math.max(0, Math.round(r * 0.55)) + "px",
      "--r-lg:" + Math.round(r * 1.8) + "px",
      "--display:" + t.display,
      "--body:" + t.body,
      "--mono:" + MONO,
      "--line-2:color-mix(in srgb, " + t.ink + " 20%, " + t.line + ")",
      "--tracking:" + t.tracking,
      "--shadow:" + t.shadow,
      "--dark:" + (t.dark ? 1 : 0)
    ].join(";");
  }

  function previewFor(theme) {
    return {
      bg: theme.bg,
      ink: theme.ink,
      brand: theme.brand,
      brandInk: theme.brandInk,
      surface: theme.surface2,
      line: theme.line,
      muted: theme.muted,
      radius: Math.min(999, theme.radius * 2) + "px",
      font: theme.display
    };
  }

  SB.THEMES = THEMES;
  SB.ACCENTS = ACCENTS;
  SB.getTheme = getTheme;
  SB.styleVars = varsFor;
  SB.previewFor = previewFor;
  SB.fonts = { sans: SANS, serif: SERIF, mono: MONO };
})();
