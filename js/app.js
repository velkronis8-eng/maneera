(function () {
  const SB = window.SB = window.SB || {};
  const $ = id => document.getElementById(id);
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  let selectedTheme = "minimal";
  let themeTouched = false;
  let creating = false;
  let toastTimer = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 3400);
  }

  function translit(value) {
    const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
    const out = String(value || "").toLowerCase().split("").map(ch => map[ch] !== undefined ? map[ch] : ch).join("");
    return out.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  }

  /* ---------- AURORA: переливается при скролле ---------- */
  function initAurora() {
    const root = document.documentElement;
    let raf = null;
    function paint() {
      raf = null;
      const y = window.scrollY || 0;
      const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
      const p = Math.min(1, y / max);
      root.style.setProperty("--ax", (Math.sin(p * Math.PI * 2) * 160).toFixed(1) + "px");
      root.style.setProperty("--ay", (p * 260).toFixed(1) + "px");
      const hue = (p * 70).toFixed(1);
      root.style.setProperty("--aurora-hue", hue + "deg");
      const apear = document.querySelectorAll(".aurora-blob");
      apear.forEach((el, i) => {
        el.style.filter = "blur(90px) hue-rotate(" + (hue * (i % 2 ? -1 : 1)) + "deg)";
      });
    }
    function onScroll() {
      if (!raf) raf = requestAnimationFrame(paint);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    paint();
  }

  function initReveal() {
    const items = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach(el => el.classList.add("is-in"));
      return;
    }
    document.body.classList.add("motion-ready");
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
    items.forEach(el => io.observe(el));
  }

  function initStickyHeader() {
    const bar = $("appbar");
    let raf = null;
    function paint() {
      raf = null;
      bar.classList.toggle("is-stuck", window.scrollY > 24);
    }
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    paint();
  }

  function initBurger() {
    const burger = $("burger");
    if (!burger) return;
    burger.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $("appNav").addEventListener("click", event => {
      if (event.target.closest("a")) {
        document.body.classList.remove("nav-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- АНКЕТА ---------- */
  function populateIndustries() {
    $("f-industry").innerHTML = SB.INDUSTRIES.map(item =>
      '<option value="' + item.id + '">' + esc(item.label) + "</option>").join("");
  }

  function renderThemeGrid() {
    $("themeGrid").innerHTML = SB.THEMES.map(theme =>
      '<button type="button" class="theme-card" role="radio" aria-checked="' + (theme.id === selectedTheme ? "true" : "false") + '" data-theme="' + theme.id + '" title="' + esc(theme.name) + '">' +
        '<span class="tc-swatch" style="background:' + theme.bg + '">' +
          '<i style="background:' + theme.brand + '"></i>' +
          '<i style="background:' + theme.accent + '"></i>' +
          '<i style="background:' + theme.ink + '"></i>' +
        "</span>" +
        '<span class="tc-meta"><span class="tc-name">' + esc(theme.name) + '</span><span class="tc-aa" style="font-family:' + theme.display + '">Aa</span></span>' +
      "</button>").join("");
  }

  function defaultSections() {
    return ["about", "services", "gallery", "testimonials", "faq", "contacts"];
  }

  function renderSectionChips() {
    const selected = defaultSections();
    $("sectionChips").innerHTML = SB.SECTIONS.map(meta => {
      const on = selected.indexOf(meta.id) !== -1;
      return '<button type="button" class="chip" data-section="' + meta.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(meta.label) + "</button>";
    }).join("");
  }

  function selectedSections() {
    return Array.prototype.slice.call(document.querySelectorAll("#sectionChips .chip[aria-pressed='true']")).map(btn => btn.dataset.section);
  }

  function currentMotion() {
    const active = document.querySelector("#motionSeg button.is-on");
    return active ? active.dataset.motion : "soft";
  }

  function updateMiniPreview() {
    const theme = SB.getTheme(selectedTheme);
    const name = $("f-name").value.trim() || "Ваш бизнес";
    const city = $("f-city").value.trim();
    const industry = SB.INDUSTRIES.find(item => item.id === $("f-industry").value) || SB.INDUSTRIES[0];
    const goal = SB.GOALS[$("f-goal").value] || SB.GOALS.leads;
    const mini = $("miniPreview");
    mini.style.setProperty("--mbg", theme.bg);
    mini.style.setProperty("--mink", theme.ink);
    mini.style.setProperty("--mbrand", theme.brand);
    mini.style.setProperty("--mbrandink", theme.brandInk);
    mini.style.setProperty("--msurface", theme.surface2);
    mini.style.setProperty("--mline", theme.line);
    mini.style.setProperty("--mmuted", theme.muted);
    mini.style.setProperty("--mradius", Math.min(999, theme.radius * 2) + "px");
    mini.style.setProperty("--mfont", theme.display);
    $("miniLogo").textContent = name.charAt(0).toUpperCase();
    $("miniTitle").textContent = name;
    $("miniEyebrow").textContent = industry.label + (city ? " · " + city : "");
    $("miniCta").textContent = goal.hero;
    const domain = translit(name);
    $("miniDomain").textContent = (domain || "vash-sait") + ".ru";
  }

  function selectTheme(id) {
    selectedTheme = id;
    document.querySelectorAll("#themeGrid .theme-card").forEach(card => {
      card.setAttribute("aria-checked", card.dataset.theme === id ? "true" : "false");
    });
    updateMiniPreview();
  }

  function suggestTheme(industry) {
    const map = {
      food: "warm", beauty: "warm", education: "warm", health: "warm",
      it: "tech", realty: "premium", creative: "bold",
      goods: "minimal", services: "minimal", manufacturing: "minimal", other: "minimal"
    };
    selectTheme(map[industry] || "minimal");
  }

  function collectBrief() {
    return {
      name: $("f-name").value.trim(),
      industry: $("f-industry").value,
      city: $("f-city").value.trim(),
      audience: $("f-audience").value.trim(),
      description: $("f-desc").value.trim(),
      goal: $("f-goal").value,
      sections: selectedSections(),
      themeId: selectedTheme,
      motion: currentMotion(),
      reference: $("f-reference").value.trim(),
      phone: $("f-phone").value.trim(),
      email: $("f-email").value.trim(),
      address: $("f-address").value.trim()
    };
  }

  function clearInvalid() {
    document.querySelectorAll(".field.is-invalid").forEach(el => el.classList.remove("is-invalid"));
    $("formErr").hidden = true;
  }

  /* прогресс анкеты + готовность пластыря */
  function briefStatus() {
    const brief = collectBrief();
    const checks = [
      !!brief.name,
      brief.description.length >= 12,
      brief.sections.length > 0,
      !!brief.city || !!brief.audience,
      !!brief.phone || !!brief.email
    ];
    return { brief, done: checks.filter(Boolean).length, total: checks.length, ready: checks.slice(0, 3).every(Boolean) };
  }

  function updateWizardProgress() {
    const status = briefStatus();
    const pct = Math.round((status.done / status.total) * 100);
    const bar = $("fpBar");
    if (bar) bar.style.width = pct + "%";
    if ($("fpCount")) $("fpCount").textContent = String(pct) + "%";
    if ($("fpHint")) {
      $("fpHint").textContent = status.ready ? "можно создавать" : (status.brief.name ? "допишите описание" : "начните с названия");
    }
    const blocks = [
      { el: $("stepBiz"), ok: !!status.brief.name && status.brief.description.length >= 12 },
      { el: $("stepBiz").nextElementSibling, ok: !!status.brief.goal },
      { el: null, ok: status.brief.sections.length > 0 },
      { el: null, ok: true },
      { el: document.querySelector(".step-contacts"), ok: !!status.brief.phone || !!status.brief.email }
    ];
    document.querySelectorAll(".step-block").forEach((block, i) => {
      const meta = blocks[i];
      if (meta) block.classList.toggle("is-complete", !!meta.ok);
    });
    setPlasterReady(status.ready);
  }

  /* ---------- ПЛАСТЫРЬ: зажать и стянуть ---------- */
  const THRESHOLD = 96;

  function setPlasterReady(ready) {
    const btn = $("plasterBtn");
    if (!btn) return;
    btn.classList.toggle("is-locked", !ready);
    btn.setAttribute("aria-disabled", ready ? "false" : "true");
    $("plasterLabel").textContent = ready ? "потяните меня" : "заполните анкету";
    $("plasterHint").textContent = ready ? "зажмите и потяните вправо — оторвите пластырь" : "зажмите и потяните, когда анкета готова";
  }

  function initPlaster() {
    const zone = $("plasterZone");
    const btn = $("plasterBtn");
    const ghost = $("plasterGhost");
    let drag = null;

    function ghostSize() {
      const w = btn.offsetWidth;
      ghost.style.width = w + "px";
      ghost.style.height = btn.offsetHeight + "px";
      ghost.textContent = "отпустите, чтобы создать";
    }

    function reset(hard) {
      btn.classList.remove("is-dragging", "is-armed");
      zone.classList.remove("is-dragging");
      btn.style.setProperty("--pl-x", "0px");
      btn.style.setProperty("--pl-y", "0px");
      btn.style.setProperty("--pl-rot", "0deg");
      btn.style.setProperty("--pl-s", "1");
      if ($("plasterHint")) $("plasterHint").classList.remove("is-hot");
      drag = null;
    }

    function move(clientX, clientY) {
      if (!drag) return;
      const dx = clientX - drag.x;
      const dy = clientY - drag.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const progress = Math.min(1, dist / THRESHOLD);
      btn.classList.add("is-dragging");
      zone.classList.add("is-dragging");
      btn.classList.toggle("is-armed", progress > 0.92);
      btn.style.setProperty("--pl-x", (dx * 0.88).toFixed(1) + "px");
      btn.style.setProperty("--pl-y", (dy * 0.55).toFixed(1) + "px");
      btn.style.setProperty("--pl-rot", (dx * 0.045).toFixed(2) + "deg");
      btn.style.setProperty("--pl-s", (1 - progress * 0.07).toFixed(3));
      ghost.style.width = (btn.offsetWidth * 0.94) + "px";
      ghost.style.height = btn.offsetHeight + "px";
      if (progress >= 1) {
        drag.fired = true;
        ghost.textContent = "создаю проект…";
      }
    }

    btn.addEventListener("pointerdown", event => {
      if (btn.classList.contains("is-locked")) {
        $("formErr").hidden = false;
        $("formErr").textContent = "Сначала заполните название и описание — минимум две строки, чтобы нейросеть поняла бизнес.";
        updateWizardProgress();
        toast("Заполните название и описание");
        return;
      }
      event.preventDefault();
      btn.setPointerCapture(event.pointerId);
      ghostSize();
      drag = { x: event.clientX, y: event.clientY, fired: false };
      btn.classList.add("is-grab");
    });

    btn.addEventListener("pointermove", event => {
      if (!drag) return;
      move(event.clientX, event.clientY);
    });

    function finish(event) {
      btn.classList.remove("is-grab");
      if (!drag) return;
      const fired = drag.fired;
      const dx = (event && event.clientX ? event.clientX : 0) - drag.x;
      reset();
      if (fired) {
        btn.classList.add("is-peeling");
        setTimeout(() => btn.classList.remove("is-peeling"), 380);
        submitBrief();
      } else if (Math.abs(dx) > 30) {
        toast("Рано отпустили — потяните дальше и отпустите");
      }
    }

    btn.addEventListener("pointerup", finish);
    btn.addEventListener("pointercancel", () => { btn.classList.remove("is-grab"); reset(); });
    btn.addEventListener("click", event => {
      event.preventDefault();
      if (btn.classList.contains("is-locked")) {
        toast("Заполните анкету — кнопка станет активной");
        return;
      }
      toast("Зажмите и потяните пластырь вправо");
    });
    btn.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (btn.classList.contains("is-locked")) { toast("Заполните анкету"); return; }
        btn.classList.add("is-peeling");
        submitBrief();
      }
    });
    window.addEventListener("resize", () => { if (drag) reset(); });
  }

  function validate(brief) {
    clearInvalid();
    const problems = [];
    if (!brief.name) problems.push({ field: $("f-name"), text: "Укажите название бизнеса." });
    if (brief.description.length < 12) problems.push({ field: $("f-desc"), text: "Опишите бизнес чуть подробнее — хотя бы одно предложение." });
    if (!brief.sections.length) problems.push({ field: $("sectionChips"), text: "Выберите хотя бы один раздел сайта." });
    if (problems.length) {
      problems.forEach(problem => {
        if (problem.field.classList) problem.field.classList.add("is-invalid");
      });
      $("formErr").textContent = problems[0].text;
      $("formErr").hidden = false;
      if (problems[0].field.focus) problems[0].field.focus();
      return false;
    }
    return true;
  }

  /* ---------- ЗАСТАВКА ГЕНЕРАЦИИ ---------- */
  const GEN_SUBS = [
    "Читаю бриф и выделяю главное",
    "Пишу тексты и собираю разделы",
    "Подбираю палитру, шрифты и настроение",
    "Настраиваю адаптив и анимации"
  ];

  function setGenState(index, pct) {
    const steps = Array.prototype.slice.call(document.querySelectorAll("#genSteps li"));
    steps.forEach((step, i) => {
      step.classList.toggle("done", i < index);
      step.classList.toggle("on", i === index);
    });
    if (GEN_SUBS[index]) $("genSub").textContent = GEN_SUBS[index];
    $("genPct").textContent = Math.round(pct) + "%";
    $("genBar").style.width = Math.min(100, Math.round(pct)) + "%";
  }

  async function generateWithOverlay(brief, design) {
    $("genOverlay").hidden = false;
    document.body.classList.add("is-frozen");
    $("genBar").style.width = "3%";
    $("genPct").textContent = "0%";
    document.querySelectorAll("#genSteps li").forEach(step => step.classList.remove("on", "done"));
    $("genSub").textContent = GEN_SUBS[0];
    const targets = [18, 46, 76, 96];
    for (let i = 0; i < 4; i++) {
      setGenState(i, targets[i]);
      await sleep(i === 0 ? 620 : 720);
    }
    $("genSub").textContent = "Нейросеть пишет сайт — это может занять до минуты";
    let html = "";
    let aiProvider = "local";
    try {
      const result = await SB.AI.generate(brief, design);
      if (result && result.html) {
        html = result.html;
        aiProvider = result.provider || "api";
      }
    } catch (error) {
      html = "";
    }
    if (!html || !/<html[\s>]/i.test(html)) {
      html = SB.generateSite(brief, design);
    }
    const project = { name: brief.name, brief: brief, design: design, html: html, chat: [], engine: aiProvider };
    const saved = SB.Store.save(project);
    document.querySelectorAll("#genSteps li").forEach(step => {
      step.classList.remove("on");
      step.classList.add("done");
    });
    $("genBar").style.width = "100%";
    $("genPct").textContent = "100%";
    $("genSub").textContent = "Готово — открываю редактор";
    await sleep(520);
    $("genOverlay").hidden = true;
    document.body.classList.remove("is-frozen");
    return saved;
  }

  async function submitBrief() {
    if (creating) return;
    const brief = collectBrief();
    if (!validate(brief)) return;
    creating = true;
    try {
      const design = { themeId: selectedTheme, accent: "", radius: null, hero: "a", motion: brief.motion };
      await sleep(160);
      const saved = await generateWithOverlay(brief, design);
      openProject(saved.id);
      toast("Сайт собран — бесплатно");
    } catch (error) {
      $("genOverlay").hidden = true;
      document.body.classList.remove("is-frozen");
      toast(error.message || "Не удалось собрать сайт");
    } finally {
      creating = false;
    }
  }

  /* ---------- ПРОЕКТЫ ---------- */
  function formatDate(iso) {
    if (!iso) return "";
    const date = new Date(iso);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) return "сегодня";
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" }).format(date);
  }

  function stripScripts(html) {
    return String(html || "").replace(/<script\b[\s\S]*?<\/script>/gi, "");
  }

  function previewHtml(html) {
    return stripScripts(html);
  }

  function fitThumbs() {
    document.querySelectorAll("iframe[data-thumb]").forEach(frame => {
      const width = frame.parentElement ? frame.parentElement.clientWidth : 0;
      if (width) frame.style.transform = "scale(" + (width / 1280) + ")";
    });
  }

  function renderProjects() {
    const projects = SB.Store.list();
    const list = $("projectsList");
    $("projectsCount").textContent = String(projects.length);
    $("emptyProjects").classList.toggle("is-on", projects.length === 0);
    if (!projects.length) {
      list.innerHTML = "";
      return;
    }
    list.innerHTML = projects.map(project => {
      const theme = SB.getTheme((project.design && project.design.themeId) || project.themeId || "minimal");
      return '<article class="project-card-wrap">' +
        '<button class="project-card" type="button" data-open="' + project.id + '">' +
          '<span class="project-thumb"><iframe data-thumb="' + project.id + '" sandbox="" title="Превью ' + esc(project.name) + '" tabindex="-1" aria-hidden="true"></iframe></span>' +
          '<span class="project-meta">' +
            '<span class="project-name"><span class="project-dot" style="background:' + theme.brand + '"></span>' + esc(project.name || "Без названия") + "</span>" +
            '<span class="project-date">' + formatDate(project.updatedAt) + "</span>" +
          "</span>" +
        "</button>" +
        '<button class="project-del" type="button" data-del="' + project.id + '" aria-label="Удалить проект" title="Удалить">×</button>' +
      "</article>";
    }).join("");
    projects.forEach(project => {
      const frame = list.querySelector('iframe[data-thumb="' + project.id + '"]');
      if (!frame) return;
      frame.srcdoc = previewHtml(project.html);
      frame.addEventListener("load", fitThumbs, { once: true });
    });
    requestAnimationFrame(fitThumbs);
    setTimeout(fitThumbs, 80);
  }

  /* ---------- ЭКРАНЫ ---------- */
  function showScreen(name) {
    $("screenHome").hidden = name !== "home";
    $("screenEditor").hidden = name !== "editor";
    document.body.classList.toggle("editor-open", name === "editor");
    window.scrollTo(0, 0);
  }

  function openProject(id, options) {
    options = options || {};
    const project = SB.Store.get(id);
    if (!project) {
      toast("Проект не найден");
      goHome();
      return;
    }
    const current = SB.Editor.state.project;
    if (current && current.id === id && !$("screenEditor").hidden) return;
    showScreen("editor");
    SB.Editor.open(project);
    document.title = (project.name || "Проект") + " — Maneera";
    if (!options.fromRoute) history.pushState(null, "", "#/p/" + encodeURIComponent(id));
  }

  function goHome() {
    if (!$("screenEditor").hidden) SB.Editor.close();
    showScreen("home");
    document.title = "Maneera — сайт по анкете с ИИ";
    updateEnginePill();
    renderProjects();
    if (!/#wizard/.test(location.hash)) history.replaceState(null, "", "#/");
  }

  function scrollToId(id, smooth) {
    const target = document.getElementById(id);
    if (!target) return false;
    const header = $("appbar");
    const offset = (header ? header.offsetHeight : 0) + 16;
    const top = Math.max(0, target.getBoundingClientRect().top + window.pageYOffset - offset);
    try {
      window.scrollTo({ top: top, behavior: smooth === false ? "auto" : "smooth" });
    } catch (e) {
      window.scrollTo(0, top);
    }
    return true;
  }

  function updateEnginePill() {
    const pill = $("enginePill");
    if (!pill) return;
    const status = SB.AI.status();
    pill.classList.toggle("api", status.mode === "api");
    pill.innerHTML = "<i></i>" + esc(status.label || "ИИ · бесплатно");
    pill.title = status.note;
  }

  /* ---------- ДЕМО ---------- */
  async function openDemo() {
    if (creating) return;
    const existing = SB.Store.list().find(project => project.demo === true);
    if (existing) { openProject(existing.id); return; }
    const brief = Object.assign({}, SB.DEMO_BRIEFS.warm, { name: "Тихий двор" });
    brief.phone = "+7 (999) 120-45-45";
    brief.email = "hello@tihiy-dvor.ru";
    brief.address = "Москва, Большой Дворянский пер., 7";
    creating = true;
    try {
      const design = { themeId: "warm", accent: "", radius: null, hero: "a", motion: "soft" };
      const saved = await generateWithOverlay(brief, design);
      saved.demo = true;
      SB.Store.save(saved);
      openProject(saved.id);
    } catch (error) {
      $("genOverlay").hidden = true;
      document.body.classList.remove("is-frozen");
      toast(error.message || "Не удалось открыть демо");
    } finally {
      creating = false;
    }
  }

  /* ---------- РОУТИНГ ---------- */
  function route() {
    const match = location.hash.match(/^#\/p\/(.+)$/);
    if (match) {
      const id = decodeURIComponent(match[1]);
      if (SB.Store.get(id)) { openProject(id, { fromRoute: true }); return; }
    }
    if (!/#/.test(location.hash) || location.hash === "#/") {
      goHome();
      return;
    }
    const plain = location.hash.replace(/^#/, "");
    if (document.getElementById(plain)) {
      if (!$("screenEditor").hidden) {
        SB.Editor.close();
      }
      $("screenHome").hidden = false;
      $("screenEditor").hidden = true;
      document.body.classList.remove("editor-open");
      requestAnimationFrame(() => scrollToId(plain));
    }
  }

  function init() {
    populateIndustries();
    renderThemeGrid();
    renderSectionChips();
    updateMiniPreview();

    initAurora();
    initStickyHeader();
    initBurger();
    initPlaster();
    updateWizardProgress();
    initReveal();

    $("f-desc").addEventListener("input", () => {
      $("descCount").textContent = String($("f-desc").value.length);
      updateWizardProgress();
    });
    ["f-name", "f-city", "f-industry", "f-goal", "f-phone", "f-email", "f-address", "f-audience"].forEach(id => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => { updateMiniPreview(); updateWizardProgress(); });
      el.addEventListener("change", () => { updateMiniPreview(); updateWizardProgress(); });
      el.addEventListener("input", () => el.classList.remove("is-invalid"));
    });

    $("f-industry").addEventListener("change", () => {
      if (!themeTouched) suggestTheme($("f-industry").value);
      updateMiniPreview();
    });

    $("sectionChips").addEventListener("click", event => {
      const chip = event.target.closest(".chip");
      if (!chip) return;
      chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
      $("formErr").hidden = true;
      updateWizardProgress();
    });

    $("themeGrid").addEventListener("click", event => {
      const card = event.target.closest(".theme-card");
      if (!card) return;
      themeTouched = true;
      selectTheme(card.dataset.theme);
    });

    $("motionSeg").addEventListener("click", event => {
      const btn = event.target.closest("button[data-motion]");
      if (!btn) return;
      document.querySelectorAll("#motionSeg button").forEach(item => item.classList.toggle("is-on", item === btn));
    });

    $("briefForm").addEventListener("submit", event => {
      event.preventDefault();
      if (!$("plasterBtn").classList.contains("is-locked")) {
        toast("Зажмите пластырь и потяните его вправо");
      }
    });

    /* навигация и кнопки */
    $("btnDemoProjects").addEventListener("click", openDemo);

    document.querySelectorAll('#screenHome a[href^="#"]').forEach(link => {
      link.addEventListener("click", event => {
        const id = link.getAttribute("href").slice(1);
        if (!id || !document.getElementById(id)) return;
        event.preventDefault();
        history.replaceState(null, "", "#" + id);
        scrollToId(id);
        document.querySelectorAll(".appbar-nav a").forEach(a => {
          a.classList.toggle("is-active", a.getAttribute("href") === "#" + id);
        });
      });
    });

    $("projectsList").addEventListener("click", event => {
      const del = event.target.closest("[data-del]");
      if (del) {
        event.stopPropagation();
        const project = SB.Store.get(del.dataset.del);
        if (!project) return;
        if (!window.confirm("Удалить проект «" + (project.name || "Без названия") + "»? Это действие нельзя отменить.")) return;
        SB.Store.remove(project.id);
        renderProjects();
        toast("Проект удалён");
        return;
      }
      const open = event.target.closest("[data-open]");
      if (open) openProject(open.dataset.open);
    });



    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
        document.body.classList.remove("nav-open");
        $("burger").setAttribute("aria-expanded", "false");
      }
    });

    window.addEventListener("hashchange", route);
    window.addEventListener("resize", () => {
      fitThumbs();
    });
    SB.Editor.init();
    updateEnginePill();
    renderProjects();
    route();
  }

  SB.App = {
    toast: toast,
    goHome: goHome,
    openProject: openProject,
    renderProjects: renderProjects
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
