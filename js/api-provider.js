(function () {
  const SB = window.SB = window.SB || {};

  // Встроенная бесплатная нейросеть Maneera AI — Pollinations.AI (модель openai-fast).
  // Ключ не нужен. Бесплатный тариф отвечает примерно раз в 45 секунд и ограничивает ответ
  // 1500 токенами, поэтому нейросеть пишет тексты и разбирает свободные правки, а вёрстку
  // и готовый HTML-документ собирает шаблон Maneera.
  const BUILTIN = {
    id: "builtin",
    name: "Maneera AI",
    url: "https://text.pollinations.ai/openai",
    models: ["openai-fast", "openai"]
  };

  const THEME_IDS = ["minimal", "tech", "warm", "premium", "bold"];
  const SECTION_IDS = ["about", "services", "gallery", "pricing", "team", "testimonials", "faq", "contacts"];

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function provider() {
    return {
      id: BUILTIN.id,
      name: BUILTIN.name,
      baseUrl: BUILTIN.url,
      model: BUILTIN.models[0]
    };
  }

  function apiReady() {
    return true;
  }

  function status() {
    return {
      mode: "api",
      label: "ИИ · бесплатно",
      note: "Встроенная бесплатная нейросеть Maneera AI уже работает. Ключи, регистрация и настройки не нужны."
    };
  }

  function modelsEndpoint() {
    return "https://text.pollinations.ai/models";
  }

  // Запрос к нейросети. При 402/429 (бесплатный лимит — 1 ответ раз в ~45 секунд)
  // ждём retry-after и повторяем запрос, пока позволяет общий бюджет времени.
  async function request(messages, timeoutMs) {
    const budget = timeoutMs || 150000;
    const deadline = Date.now() + budget;
    let lastError = null;

    for (let i = 0; i < BUILTIN.models.length; i++) {
      while (Date.now() < deadline - 4000) {
        const controller = new AbortController();
        const left = deadline - Date.now();
        const timer = setTimeout(function () { controller.abort(); }, Math.max(3000, Math.min(left, 120000)));
        let response;
        try {
          response = await fetch(BUILTIN.url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: BUILTIN.models[i], messages: messages }),
            signal: controller.signal
          });
        } catch (e) {
          clearTimeout(timer);
          lastError = new Error("Встроенная нейросеть не ответила. Проверьте интернет и попробуйте ещё раз.");
          break;
        }
        clearTimeout(timer);

        if (response.status === 402 || response.status === 429) {
          let waitSec = 20;
          let bodyText = "";
          try { bodyText = await response.text(); } catch (e) { /* ignore */ }
          const header = response.headers.get("retry-after");
          if (header && !isNaN(parseInt(header, 10))) waitSec = parseInt(header, 10);
          const match = bodyText.match(/Retry after (\d+)\s*s/i);
          if (match) waitSec = parseInt(match[1], 10);
          waitSec = Math.min(Math.max(waitSec, 5), 60);
          if (Date.now() + waitSec * 1000 + 4000 > deadline) {
            lastError = new Error("Бесплатная нейросеть отвечает раз в ~45 секунд — попробуйте ещё раз через " + waitSec + " сек.");
            break;
          }
          await sleep((waitSec + 1) * 1000);
          continue;
        }

        if (!response.ok) {
          let detail = "";
          try { detail = (await response.text()).slice(0, 200); } catch (e) { /* ignore */ }
          lastError = new Error("ИИ ответил ошибкой " + response.status + (detail ? ". " + detail : ""));
          break;
        }

        let data;
        try {
          data = await response.json();
        } catch (e) {
          lastError = new Error("ИИ вернул некорректный ответ.");
          break;
        }
        const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (!content) {
          lastError = new Error("ИИ вернул пустой ответ.");
          break;
        }
        return { text: String(content).trim(), raw: data };
      }
    }
    throw lastError || new Error("Встроенная нейросеть недоступна. Попробуйте ещё раз.");
  }

  function stripFence(text) {
    let s = String(text == null ? "" : text).trim();
    const openAt = s.indexOf("```");
    if (openAt !== -1) {
      s = s.slice(openAt + 3).replace(/^[a-zA-Z]*\s*\n?/, "");
      const closeAt = s.lastIndexOf("```");
      if (closeAt !== -1) s = s.slice(0, closeAt);
      return s.trim();
    }
    return s;
  }

  function parseJsonObject(text) {
    const s = stripFence(text);
    try {
      const direct = JSON.parse(s);
      if (direct && typeof direct === "object") return direct;
    } catch (e) { /* ниже — пробуем вырезать объект */ }
    const a = s.indexOf("{");
    const b = s.lastIndexOf("}");
    if (a !== -1 && b > a) {
      try {
        const obj = JSON.parse(s.slice(a, b + 1));
        if (obj && typeof obj === "object") return obj;
      } catch (e) { /* ignore */ }
    }
    return null;
  }

  function briefText(brief, design) {
    return [
      "Название: " + (brief.name || ""),
      "Сфера: " + (brief.industry || ""),
      "Город: " + (brief.city || "не указан"),
      "Клиенты: " + (brief.audience || "не указаны"),
      "Чем занимается: " + (brief.description || ""),
      "Задача сайта: " + (brief.goal || ""),
      "Разделы: " + (brief.sections || []).join(", "),
      "Контакты: " + [brief.phone, brief.email, brief.address].filter(Boolean).join(", "),
      "Стиль: " + ((design && design.themeId) || brief.themeId || "минимализм"),
      "Референс: " + (brief.reference || "нет")
    ].join("\n");
  }

  async function test() {
    const started = Date.now();
    try {
      const answer = await request([{ role: "user", content: "Ответь одним словом: работает" }], 90000);
      return { ok: true, ms: Date.now() - started, answer: answer.text.slice(0, 120) };
    } catch (error) {
      return { ok: false, ms: Date.now() - started, error: error.message };
    }
  }

  /* ---------- ГЕНЕРАЦИЯ: нейросеть пишет тексты, шаблон собирает сайт ---------- */

  function cleanText(value, max) {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
  }

  function normalizeAiTexts(obj) {
    if (!obj || typeof obj !== "object") return null;
    const out = {};
    const heroTitle = cleanText(obj.heroTitle, 90);
    if (heroTitle) out.heroTitle = heroTitle;
    const heroLead = cleanText(obj.heroLead, 260);
    if (heroLead) out.heroLead = heroLead;
    const aboutTitle = cleanText(obj.aboutTitle, 90);
    if (aboutTitle) out.aboutTitle = aboutTitle;
    const aboutText = cleanText(obj.aboutText, 420);
    if (aboutText) out.aboutText = aboutText;
    if (Array.isArray(obj.services)) {
      const services = obj.services
        .map(function (s) { return { title: cleanText(s && s.title, 60), text: cleanText(s && s.text, 200) }; })
        .filter(function (s) { return s.title && s.text; })
        .slice(0, 6);
      if (services.length) out.services = services;
    }
    if (Array.isArray(obj.faq)) {
      const faq = obj.faq
        .map(function (f) { return { q: cleanText(f && f.q, 140), a: cleanText(f && f.a, 320) }; })
        .filter(function (f) { return f.q && f.a; })
        .slice(0, 5);
      if (faq.length) out.faq = faq;
    }
    return Object.keys(out).length ? out : null;
  }

  async function generateTexts(brief, design) {
    const system = "Ты — копирайтер. По анкете клиента напиши тексты для его одностраничного сайта на русском языке. " +
      "Верни ТОЛЬКО JSON без markdown и пояснений, строго по схеме: " +
      '{"heroTitle":"главный заголовок","heroLead":"подзаголовок","aboutTitle":"заголовок о компании","aboutText":"абзац о компании","services":[{"title":"услуга","text":"описание"}],"faq":[{"q":"вопрос","a":"ответ"}]}. ' +
      "Ограничения: heroTitle до 60 знаков, heroLead до 160, aboutTitle до 50, aboutText до 240, " +
      "услуг 4 (title до 28, text до 90), вопросов 3 (q до 50, a до 110). " +
      "Пиши конкретно по анкете, без выдуманных цифр, адресов, наград и отзывов.";
    const user = "Анкета:\n" + briefText(brief, design) + "\n\nВерни JSON.";
    const res = await request([{ role: "user", content: system + "\n\n" + user }], 120000);
    return normalizeAiTexts(parseJsonObject(res.text));
  }

  async function generate(brief, design) {
    let ai = null;
    try {
      ai = await generateTexts(brief, design);
    } catch (e) {
      ai = null;
    }
    return {
      html: SB.generateSite(brief, design, ai || undefined),
      provider: ai ? "api" : "local"
    };
  }

  /* ---------- ПРАВКИ: сначала локальные правила, затем компактный план от нейросети ---------- */

  function collectTexts(html) {
    const out = [];
    try {
      const doc = SB.docs.parse(html);
      const nodes = doc.querySelectorAll("h1,h2,h3,p,li,summary,blockquote");
      for (let i = 0; i < nodes.length && out.length < 16; i++) {
        const t = String(nodes[i].textContent || "").replace(/\s+/g, " ").trim();
        if (t.length >= 3 && t.length <= 140 && out.indexOf(t) === -1) out.push(t);
      }
    } catch (e) { /* ignore */ }
    return out;
  }

  function buildPlanPrompt(payload, texts) {
    const brief = payload.brief || {};
    const design = payload.design || {};
    const system = "Ты — ИИ-редактор одностраничного сайта Maneera. По запросу пользователя верни ТОЛЬКО JSON без markdown и пояснений. " +
      "Поля (все необязательные, кроме message): " +
      '{"message":"коротко, что сделано","themeId":"minimal|tech|warm|premium|bold","accent":"#RRGGBB",' +
      '"headline":"новый главный заголовок","replace":[{"from":"точный текст со страницы","to":"новый текст"}],' +
      '"addSection":"about|services|gallery|pricing|team|testimonials|faq|contacts","removeSection":"...","css":"доп. CSS-правила"}. ' +
      "Меняй только то, о чём просит пользователь. Поле from должно дословно совпадать с текстом страницы. Если запрос непонятен — верни JSON только с полем message.";
    const lines = [];
    lines.push("Запрос: " + String(payload.prompt || "").slice(0, 300));
    lines.push("Сайт: " + (brief.name || "") + " — " + String(brief.description || "").slice(0, 140));
    lines.push("Тема: " + (design.themeId || "minimal"));
    lines.push("Тексты страницы: " + texts.join(" | ").slice(0, 1600));
    if (payload.selected && payload.selected.text) {
      lines.push("Выделенный элемент <" + String(payload.selected.tag || "").toLowerCase() + ">: " + String(payload.selected.text).slice(0, 200));
    }
    return system + "\n\n" + lines.join("\n");
  }

  function replaceTextInDoc(doc, from, to) {
    let done = false;
    const nodes = [];
    try {
      const walker = doc.createTreeWalker(doc.body, 4, null);
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
    } catch (e) { return false; }
    nodes.forEach(function (n) {
      const val = n.nodeValue;
      if (val && val.indexOf(from) !== -1) {
        n.nodeValue = val.split(from).join(to);
        done = true;
      }
    });
    return done;
  }

  function applyPlan(payload, plan) {
    const initial = String(payload.html || "");
    const doc = SB.docs.parse(initial);
    if (!doc || !doc.body) throw new Error("Не удалось разобрать страницу сайта.");
    const brief = payload.brief || {};
    const design = Object.assign({}, payload.design || {});
    const notes = [];
    const designPatch = {};
    let changed = false;

    const themeId = typeof plan.themeId === "string" ? plan.themeId.trim() : "";
    if (themeId && THEME_IDS.indexOf(themeId) !== -1 && themeId !== design.themeId) {
      const seed = SB.hash((brief.name || "") + "|" + (brief.industry || ""));
      SB.docs.setTheme(doc, themeId, { rethemeArt: true, seed: seed });
      designPatch.themeId = themeId;
      designPatch.accent = "";
      design.themeId = themeId;
      design.accent = "";
      notes.push("Сменил тему на «" + SB.getTheme(themeId).name + "»: палитра и изображения обновлены.");
      changed = true;
    }

    const accent = typeof plan.accent === "string" ? plan.accent.trim() : "";
    if (/^#[0-9a-fA-F]{6}$/.test(accent)) {
      SB.docs.setVar(doc, "--accent", accent);
      designPatch.accent = accent;
      design.accent = accent;
      notes.push("Поставил акцентный цвет " + accent + ".");
      changed = true;
    }

    const headline = cleanText(plan.headline, 120);
    if (headline) {
      const h1 = doc.querySelector(".hero h1");
      if (h1) {
        h1.textContent = headline;
        notes.push("Обновил главный заголовок.");
        changed = true;
      }
    }

    if (Array.isArray(plan.replace)) {
      plan.replace.forEach(function (item) {
        const from = item && typeof item.from === "string" ? item.from.trim() : "";
        const to = item && typeof item.to === "string" ? item.to.trim() : "";
        if (!from || !to || from === to) return;
        if (replaceTextInDoc(doc, from, to)) {
          notes.push("Заменил текст: «" + from.slice(0, 60) + "».");
          changed = true;
        }
      });
    }

    const removeSection = typeof plan.removeSection === "string" ? plan.removeSection.trim() : "";
    if (removeSection && SECTION_IDS.indexOf(removeSection) !== -1) {
      const node = doc.querySelector('[data-section="' + removeSection + '"]');
      if (node) {
        node.remove();
        if (SB.MockAI && SB.MockAI._internals) SB.MockAI._internals.removeNavLink(doc, removeSection);
        notes.push("Убрал раздел «" + removeSection + "».");
        changed = true;
      }
    }

    const addSection = typeof plan.addSection === "string" ? plan.addSection.trim() : "";
    if (addSection && SECTION_IDS.indexOf(addSection) !== -1) {
      if (!doc.querySelector('[data-section="' + addSection + '"]') && SB.MockAI && SB.MockAI._internals) {
        const before = notes.length;
        SB.MockAI._internals.addSection(doc, addSection, brief, design, notes);
        if (notes.length > before) changed = true;
      }
    }

    if (typeof plan.css === "string" && plan.css.trim()) {
      const extra = SB.docs.extraStyle(doc);
      extra.textContent = (extra.textContent || "") + "\n" + plan.css.trim().slice(0, 2000);
      notes.push("Добавил дополнительные стили.");
      changed = true;
    }

    const html = changed ? SB.docs.serialize(doc) : initial;
    const reply = cleanText(plan.message, 300);
    const message = reply || notes.join("\n") || "Готово. Проверьте результат на странице.";
    return {
      html: html,
      message: message,
      provider: "api",
      changed: changed && html !== initial,
      designPatch: designPatch
    };
  }

  async function aiEdit(payload) {
    const texts = collectTexts(payload.html);
    const raw = (await request([{ role: "user", content: buildPlanPrompt(payload, texts) }], 150000)).text;
    const plan = parseJsonObject(raw);
    if (!plan) throw new Error("Не удалось разобрать ответ нейросети.");
    return applyPlan(payload, plan);
  }

  async function edit(payload) {
    // Сначала быстрый локальный разбор типовых команд (тема, акцент, раздел, заголовок, «кавычки»).
    let local = null;
    try { local = SB.MockAI.edit(payload); } catch (e) { local = null; }
    if (local && local.handled) return Object.assign({ provider: "local" }, local);

    // Свободную формулировку разбирает нейросеть: возвращает компактный JSON-план правок.
    try {
      return await aiEdit(payload);
    } catch (e) {
      if (local) return Object.assign({ provider: "local" }, local);
      throw e;
    }
  }

  async function applyReference(payload) {
    try {
      const plan = await aiEdit({
        html: payload.html,
        prompt: "Примени визуальный стиль по референсу: " + payload.reference + ". Поменяй тему под настроение референса, сохранив тексты и структуру.",
        selected: null,
        brief: payload.brief,
        design: payload.design
      });
      if (plan && plan.designPatch && plan.designPatch.themeId) return plan;
    } catch (e) { /* ниже — локальный подбор темы */ }
    return Object.assign({ provider: "local" }, SB.MockAI.applyReference(payload.html, payload.reference, payload.brief, payload.design));
  }

  SB.AI = {
    status: status,
    apiReady: apiReady,
    provider: provider,
    test: test,
    modelsEndpoint: modelsEndpoint,
    generate: generate,
    edit: edit,
    applyReference: applyReference
  };
})();
