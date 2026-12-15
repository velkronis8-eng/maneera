(function () {
  const SB = window.SB = window.SB || {};
  const $ = id => document.getElementById(id);

  let ctx = null;
  let chain = Promise.resolve();

  function toast(message) {
    if (ctx) ctx.toast(message);
  }

  function renderPresets() {
    const state = ctx.state;
    const wrap = $("stylePresets");
    wrap.innerHTML = SB.THEMES.map(theme =>
      '<button type="button" class="style-preset' + (theme.id === state.design.themeId ? " is-on" : "") + '" data-theme="' + theme.id + '">' +
        '<span class="sp-dots">' +
          '<i style="background:' + theme.bg + '"></i>' +
          '<i style="background:' + theme.brand + '"></i>' +
          '<i style="background:' + theme.accent + '"></i>' +
        "</span>" +
        '<span><span class="sp-name">' + theme.name + '</span><br><span class="sp-sub">' + theme.note + "</span></span>" +
      "</button>").join("");
  }

  function renderDots() {
    const state = ctx.state;
    const theme = SB.getTheme(state.design.themeId);
    const active = (state.design.accent || theme.accent || "").toLowerCase();
    $("accentDots").innerHTML = SB.ACCENTS.map(color =>
      '<button type="button" data-color="' + color + '" aria-label="Акцент ' + color + '" title="' + color + '" style="background:' + color + (color.toLowerCase() === active ? ";box-shadow:0 0 0 2px #fff,0 0 0 3px " + color : "") + '"></button>'
    ).join("");
  }

  function render() {
    if (!ctx || !ctx.state.project) return;
    const state = ctx.state;
    const theme = SB.getTheme(state.design.themeId);
    renderPresets();
    renderDots();
    $("accentPicker").value = state.design.accent || theme.accent;
    const radius = state.design.radius === null || state.design.radius === undefined ? theme.radius : state.design.radius;
    $("radiusRange").value = radius;
    $("radiusValue").textContent = radius;
    document.querySelectorAll("#heroSeg button").forEach(btn => {
      btn.classList.toggle("is-on", btn.dataset.hero === (state.design.hero || "a"));
    });
    document.querySelectorAll("#styleMotionSeg button").forEach(btn => {
      btn.classList.toggle("is-on", btn.dataset.motion === (state.design.motion || "soft"));
    });
  }

  function apply(patch, options) {
    const state = ctx.state;
    chain = chain.then(() => ctx.syncNow()).then(() => {
      if (!state.project) return;
      Object.keys(patch).forEach(key => { state.design[key] = patch[key]; });
      const doc = SB.docs.parse(state.html);
      const overrides = {};
      if (state.design.accent) overrides.accent = state.design.accent;
      if (state.design.radius !== null && state.design.radius !== undefined) overrides.radius = state.design.radius;
      const needsVars = options && options.vars;
      if (needsVars) {
        const seed = SB.hash((state.project.name || "") + "|" + ((state.project.brief && state.project.brief.industry) || ""));
        SB.docs.setTheme(doc, state.design.themeId, {
          overrides: overrides,
          rethemeArt: !!(options && options.art),
          seed: seed
        });
      }
      if (options && options.hero) doc.body.setAttribute("data-hero", state.design.hero);
      if (options && options.motion) doc.body.setAttribute("data-motion", state.design.motion);
      const html = SB.docs.serialize(doc);
      if (html !== state.html) {
        ctx.setHtml(html, { history: true, keepSelection: true });
      } else {
        ctx.saveProject();
      }
      ctx.updateTitleSub();
      render();
    }).catch(error => toast(error.message || "Не удалось применить стиль"));
  }

  function setTheme(id) {
    if (!ctx) return;
    const state = ctx.state;
    state.design.themeId = id;
    state.design.accent = "";
    state.design.radius = null;
    apply({ themeId: id, accent: "", radius: null }, { vars: true, art: true });
  }

  function setAccent(color) {
    if (!color) return;
    apply({ accent: color }, { vars: true });
  }

  function setRadius(value) {
    const radius = Math.max(0, Math.min(36, Number(value) || 0));
    $("radiusValue").textContent = radius;
    apply({ radius: radius }, { vars: true });
  }

  function open() {
    if (!ctx) return;
    $("refInput").value = (ctx.state.project && ctx.state.project.brief && ctx.state.project.brief.reference) || "";
    render();
  }

  function init(internals) {
    ctx = internals;
    $("stylePresets").addEventListener("click", event => {
      const btn = event.target.closest("[data-theme]");
      if (btn) setTheme(btn.dataset.theme);
    });
    $("accentPicker").addEventListener("change", () => setAccent($("accentPicker").value));
    $("accentDots").addEventListener("click", event => {
      const btn = event.target.closest("[data-color]");
      if (btn) setAccent(btn.dataset.color);
    });
    $("radiusRange").addEventListener("input", () => {
      $("radiusValue").textContent = $("radiusRange").value;
    });
    $("radiusRange").addEventListener("change", () => setRadius($("radiusRange").value));
    $("heroSeg").addEventListener("click", event => {
      const btn = event.target.closest("[data-hero]");
      if (!btn) return;
      apply({ hero: btn.dataset.hero }, { hero: true });
    });
    $("styleMotionSeg").addEventListener("click", event => {
      const btn = event.target.closest("[data-motion]");
      if (!btn) return;
      apply({ motion: btn.dataset.motion }, { motion: true });
    });
  }

  SB.EditorStyle = {
    init: init,
    open: open,
    render: render
  };
})();
