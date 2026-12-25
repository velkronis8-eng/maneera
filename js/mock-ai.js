(function () {
  const SB = window.SB = window.SB || {};
  const esc = SB.esc;

  const SECTION_WORDS = [
    { type: "testimonials", re: /отзыв|рекоменд/ },
    { type: "pricing", re: /цен|стоимост|тариф|прайс|пакет/ },
    { type: "team", re: /команд|сотрудник|люди/ },
    { type: "gallery", re: /работ|портфол|галере|кейс|фото/ },
    { type: "services", re: /услуг|сервис/ },
    { type: "about", re: /о нас|о компании|about/ },
    { type: "faq", re: /вопрос|faq|частые/ },
    { type: "contacts", re: /контакт|связаться/ }
  ];

  const COLORS = [
    { re: /син/, hex: "#2f6bff", name: "синий" },
    { re: /зелен|зелён/, hex: "#1f9d6b", name: "зелёный" },
    { re: /красн/, hex: "#d7263d", name: "красный" },
    { re: /оранж/, hex: "#ff5a2b", name: "оранжевый" },
    { re: /фиолет|сирен/, hex: "#6d4aff", name: "фиолетовый" },
    { re: /розов/, hex: "#e2558e", name: "розовый" },
    { re: /желт|жёлт/, hex: "#e9b44c", name: "жёлтый" },
    { re: /бирюз|морск/, hex: "#0ea5a4", name: "бирюзовый" },
    { re: /золот/, hex: "#c9a24a", name: "золотой" },
    { re: /черн|чёрн/, hex: "#151515", name: "чёрный" },
    { re: /бел/, hex: "#f7f5ef", name: "белый" }
  ];

  const THEME_WORDS = [
    { id: "premium", re: /премиум|премиальн|дорог|люкс|роскош|золот/ },
    { id: "tech", re: /техно|неон|кибер|digital|цифров|темн|тёмн|ночн/ },
    { id: "warm", re: /тепл|тёпл|уютн|крем|терракот|мягк/ },
    { id: "bold", re: /смел|дерзк|ярк|выразительн|сочн|громк/ },
    { id: "minimal", re: /минимал|чист|строг|прост|сдержан|светл/ }
  ];

  function norm(s) {
    return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  }

  function detectType(p) {
    for (let i = 0; i < SECTION_WORDS.length; i++) {
      if (SECTION_WORDS[i].re.test(p)) return SECTION_WORDS[i].type;
    }
    return null;
  }

  function detectColor(p) {
    for (let i = 0; i < COLORS.length; i++) {
      if (COLORS[i].re.test(p)) return COLORS[i];
    }
    return null;
  }

  function detectTheme(p) {
    for (let i = 0; i < THEME_WORDS.length; i++) {
      if (THEME_WORDS[i].re.test(p)) return THEME_WORDS[i].id;
    }
    return null;
  }

  function sectionMeta(type) {
    return SB.SECTIONS.find(s => s.id === type) || null;
  }

  function addNavLink(doc, type) {
    const nav = doc.querySelector(".nav");
    const meta = sectionMeta(type);
    if (!nav || !meta || type === "contacts") return;
    if (nav.querySelector('a[href="#' + type + '"]')) return;
    if (nav.querySelectorAll("a").length >= 5) return;
    const a = doc.createElement("a");
    a.setAttribute("href", "#" + type);
    a.textContent = meta.nav;
    nav.appendChild(a);
  }

  function removeNavLink(doc, type) {
    const link = doc.querySelector('.nav a[href="#' + type + '"], .foot-nav a[href="#' + type + '"]');
    if (link) link.remove();
  }

  function addSection(doc, type, brief, design, notes) {
    if (type === "hero" || type === "cta") return;
    if (doc.querySelector('[data-section="' + type + '"]')) {
      notes.push("Раздел «" + (sectionMeta(type) || { label: type }).label + "» уже есть на странице.");
      return;
    }
    const html = SB.buildSection(type, brief, design);
    if (!html) {
      notes.push("Не понял, какой раздел добавить.");
      return;
    }
    const temp = SB.docs.parse(html);
    const node = temp.body.firstElementChild;
    if (!node) return;
    const imported = doc.importNode(node, true);
    let anchor;
    if (type === "contacts") {
      anchor = doc.querySelector("footer.site-foot");
      if (anchor) doc.body.insertBefore(imported, anchor);
      else doc.body.appendChild(imported);
    } else {
      anchor = doc.querySelector("#cta") || doc.querySelector("footer.site-foot");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(imported, anchor);
      else {
        const main = doc.querySelector("main") || doc.body;
        main.appendChild(imported);
      }
    }
    addNavLink(doc, type);
    notes.push("Добавил раздел «" + (sectionMeta(type) || { label: type }).label + "».");
  }

  function edit(payload) {
    payload = payload || {};
    const initial = payload.html || "";
    const prompt = String(payload.prompt || "").trim();
    const p = norm(prompt);
    const brief = payload.brief || {};
    const design = Object.assign({}, payload.design || {});
    const designPatch = {};
    const notes = [];
    const doc = SB.docs.parse(initial);
    if (!doc || !doc.body) {
      return { html: initial, message: "Не удалось разобрать страницу. Попробуйте ещё раз.", changed: false };
    }

    const seed = SB.hash((brief.name || "") + "|" + (brief.industry || ""));
    let selected = null;
    if (payload.selected && payload.selected.path) {
      selected = SB.docs.nodeAt(doc, payload.selected.path);
    }

    const addVerb = /(добав|вставь|нужен|создай|поставь|хочу)/.test(p);
    const removeVerb = /(удал|убери|убрать|сотри)/.test(p);
    const type = detectType(p);

    // 1. theme
    const themeId = detectTheme(p);
    if (themeId) {
      SB.docs.setTheme(doc, themeId, { rethemeArt: true, seed: seed });
      design.themeId = themeId;
      designPatch.themeId = themeId;
      designPatch.accent = "";
      design.accent = "";
      notes.push("Сменил тему на «" + SB.getTheme(themeId).name + "»: палитра и изображения обновлены.");
    }

    // 2. accent / colors
    const color = detectColor(p);
    if (color) {
      if (selected && /фон/.test(p)) {
        selected.style.backgroundColor = color.hex;
        notes.push("Поставил фон выделенного элемента: " + color.name + ".");
      } else if (selected && /(текст|шрифт|цвет текста)/.test(p) && !/(акцент|кнопк|палитр|тема)/.test(p)) {
        selected.style.color = color.hex;
        notes.push("Поменял цвет текста выделенного элемента: " + color.name + ".");
      } else if (/(акцент|кнопк|палитр|цвет)/.test(p)) {
        SB.docs.setVar(doc, "--accent", color.hex);
        if (/кнопк/.test(p)) {
          SB.docs.setVar(doc, "--brand", color.hex);
          SB.docs.setVar(doc, "--brand-ink", SB.docs.contrastInk(color.hex));
        }
        designPatch.accent = color.hex;
        design.accent = color.hex;
        notes.push("Поставил акцентный цвет: " + color.name + ".");
      }
    }

    // 3. font family
    if (/шрифт/.test(p) && /(сериф|засечк)/.test(p)) {
      SB.docs.setVar(doc, "--display", SB.fonts.serif);
      notes.push("Поставил шрифт с засечками для заголовков.");
    } else if (/шрифт/.test(p) && /(рублен|гротеск|без засечек)/.test(p)) {
      SB.docs.setVar(doc, "--display", SB.fonts.sans);
      notes.push("Поставил основной шрифт без засечек.");
    }

    // 4. add / remove sections
    if ((addVerb && type) || (/раздел/.test(p) && type && /(сделай|нужен)/.test(p))) {
      addSection(doc, type, brief, design, notes);
    } else if (removeVerb && type) {
      const node = doc.querySelector('[data-section="' + type + '"]');
      if (node) {
        node.remove();
        removeNavLink(doc, type);
        notes.push("Убрал раздел «" + (sectionMeta(type) || { label: type }).label + "».");
      } else {
        notes.push("Этого раздела на странице нет.");
      }
    } else if (removeVerb && selected && /(этот|выделен|блок|элемент)/.test(p)) {
      const tag = selected.tagName;
      if (tag === "BODY" || tag === "MAIN" || tag === "HEADER" || tag === "FOOTER" || tag === "HTML") {
        notes.push("Такой крупный блок не трогаю. Выберите элемент внутри страницы.");
      } else {
        selected.remove();
        notes.push("Удалил выделенный элемент. Вернуть можно через Ctrl+Z.");
      }
    }

    // 5. headline copy
    if (/(перепиши|другой заголовок|смени заголовок)/.test(p)) {
      const h1 = doc.querySelector(".hero h1");
      const ind = SB.INDUSTRIES.find(i => i.id === brief.industry) || SB.INDUSTRIES[SB.INDUSTRIES.length - 1];
      if (h1) {
        const current = h1.textContent.trim();
        const next = ind.headlines.find(x => x !== current) || ind.headlines[0];
        h1.textContent = next;
        notes.push("Поставил другой заголовок первого экрана.");
      }
    }

    // 6. selected text from quotes
    const quoted = prompt.match(/[«"“]([^»"”]{1,300})[»"”]/);
    if (quoted && selected) {
      const tag = selected.tagName;
      if (tag !== "IMG" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "VIDEO") {
        selected.textContent = quoted[1];
        notes.push("Заменил текст выделенного элемента.");
      }
    }

    // 7. selected link / image URL
    const urlMatch = prompt.match(/https?:\/\/[^\s"»)]+/);
    if (urlMatch && selected) {
      if (selected.tagName === "A") {
        selected.setAttribute("href", urlMatch[0]);
        notes.push("Поменял ссылку выделенного элемента.");
      } else if (selected.tagName === "IMG") {
        selected.setAttribute("src", urlMatch[0]);
        notes.push("Поставил изображение по ссылке. Если оно не откроется, загрузите файл через панель элемента.");
      }
    }

    // 8. headline size
    if (/(крупн|больш|увелич|меньш|уменьш)/.test(p)) {
      let target = null;
      if (selected && /^H[1-6]$/.test(selected.tagName)) target = selected;
      else if (/заголов|h1|перв.*экран/.test(p)) target = doc.querySelector(".hero h1");
      if (target) {
        const bigger = /(крупн|больш|увелич)/.test(p);
        if (target.tagName === "H1") {
          target.style.fontSize = bigger ? "clamp(58px, 9.2vw, 136px)" : "clamp(32px, 4.2vw, 56px)";
        } else if (target.tagName === "H2") {
          target.style.fontSize = bigger ? "clamp(40px, 6vw, 92px)" : "clamp(24px, 2.8vw, 34px)";
        } else {
          target.style.fontSize = bigger ? "1.15em" : "0.92em";
        }
        notes.push(bigger ? "Увеличил заголовок." : "Уменьшил заголовок.");
      }
    } else if (selected && /(крупн|больш|увелич)/.test(p) && /текст/.test(p)) {
      selected.style.fontSize = "1.12em";
      notes.push("Немного увеличил текст выделенного элемента.");
    }

    // 9. hero variant
    if (/(другой ux|другой дизайн|другой первый экран|смени.*(ux|структур)|измени.*(ux|структур)|другой вариант)/.test(p)) {
      const current = doc.body.getAttribute("data-hero") || "a";
      const next = current === "a" ? "b" : current === "b" ? "c" : "a";
      doc.body.setAttribute("data-hero", next);
      designPatch.hero = next;
      notes.push("Переключил первый экран: вариант " + next.toUpperCase() + ".");
    }

    // 10. motion
    if (/(анимац|моушн|движен)/.test(p)) {
      let level = "soft";
      if (/(без|убери|убрать|нет анимац)/.test(p)) level = "none";
      else if (/(жив|динамич|выразительн|больше|добавь)/.test(p)) level = "lively";
      doc.body.setAttribute("data-motion", level);
      designPatch.motion = level;
      notes.push("Настроил движение: " + (level === "none" ? "без анимаций" : level === "lively" ? "живо" : "спокойно") + ".");
    }

    // 11. spacing
    const spacing = /(воздух|отступ|просторн|свободн|компактн|плотн)/.test(p);
    const dense = /(компактн|плотн|меньше)/.test(p);
    if (spacing && !dense) {
      SB.docs.extraStyle(doc).textContent = ".section{padding-top:104px;padding-bottom:104px}.hero{padding-top:110px;padding-bottom:96px}.sec-head{margin-bottom:52px}";
      notes.push("Добавил воздух: увеличил отступы между блоками.");
    } else if (spacing && dense) {
      SB.docs.extraStyle(doc).textContent = ".section{padding-top:44px;padding-bottom:44px}.hero{padding-top:48px;padding-bottom:42px}.sec-head{margin-bottom:24px}";
      notes.push("Сделал блоки компактнее.");
    }

    // 12. buttons
    if (/кнопк/.test(p) && /(заметн|ярче|выраз|увелич|выдел)/.test(p)) {
      const extra = SB.docs.extraStyle(doc);
      extra.textContent = ".btn{box-shadow:0 14px 30px -16px color-mix(in srgb, var(--brand) 75%, transparent)}.hero-cta .btn{min-height:50px;padding-left:26px;padding-right:26px}";
      if (selected && selected.tagName === "A") {
        selected.style.boxShadow = "0 14px 30px -14px rgba(0,0,0,.45)";
      }
      notes.push("Сделал кнопки заметнее.");
    }

    // 13. image guidance
    if (/(замени|поменяй|вставь).*(фото|картин|изображ)/.test(p) && !urlMatch) {
      if (selected && selected.tagName === "IMG") {
        notes.push("Выберите «Загрузить фото» в панели элемента — картинка встанет на место сразу.");
      } else {
        notes.push("Кликните по фотографии на странице, затем загрузите файл в панели элемента.");
      }
    }

    const handled = notes.length > 0;
    let html = handled ? SB.docs.serialize(doc) : initial;
    const changed = handled && html !== initial;
    let message;
    if (handled) {
      message = notes.join("\n");
    } else {
      message = "Не понял команду. Могу поменять тему или акцент, добавить или убрать раздел, изменить заголовок, анимации, отступы и текст выделенного элемента (в «кавычках»).\n\nСвободные формулировки обработает встроенная нейросеть Maneera — опишите задачу подробнее.";
    }
    if (!changed) html = initial;
    return { html: html, message: message, designPatch: designPatch, changed: changed, handled: handled };
  }

  function generate(brief, design) {
    return { html: SB.generateSite(brief, design), provider: "mock" };
  }

  function applyReference(html, reference, brief, design) {
    const ref = String(reference || "").trim();
    if (!ref) {
      return { html: html, message: "Добавьте ссылку или описание референса — подберу стиль.", changed: false, designPatch: {} };
    }
    const p = norm(ref);
    let themeId = detectTheme(p);
    let matched = true;
    if (!themeId) {
      const themeList = SB.THEMES;
      themeId = themeList[Math.abs(SB.hash(ref)) % themeList.length].id;
      matched = false;
    }
    const doc = SB.docs.parse(html);
    const seed = SB.hash((brief.name || "") + "|" + (brief.industry || ""));
    SB.docs.setTheme(doc, themeId, { rethemeArt: true, seed: seed });
    const theme = SB.getTheme(themeId);
    const message = matched
      ? "Референс разобран по ключевым словам. Применил тему «" + theme.name + "» — палитра и изображения обновлены."
      : "Референс разобран приблизительно. Подобрал ближайшую тему «" + theme.name + "».";
    return {
      html: SB.docs.serialize(doc),
      message: message,
      changed: true,
      designPatch: { themeId: themeId, accent: "" }
    };
  }

  SB.MockAI = {
    label: "локальный движок",
    generate: generate,
    edit: edit,
    applyReference: applyReference,
    _internals: { addSection: addSection, addNavLink: addNavLink, removeNavLink: removeNavLink }
  };
})();
