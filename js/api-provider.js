(function () {
  const SB = window.SB = window.SB || {};

  // Встроенные бесплатные нейросети Maneera AI. Ключи и регистрация не нужны:
  // запросы идут прямо из браузера. Если у одной сети закончился лимит (402/429)
  // или она ответила ошибкой/не по формату — запрос сразу уходит следующей.
  const PROVIDERS = [
    {
      id: "pollinations",
      name: "Maneera AI",
      url: "https://text.pollinations.ai/openai",
      models: ["openai-fast"],
      timeoutMs: 60000
    },
    {
      id: "ovh",
      name: "OVH AI",
      url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
      models: [
        "Meta-Llama-3_3-70B-Instruct",
        "Mistral-Small-3.2-24B-Instruct-2506",
        "gemma-4-26b-a4b"
      ],
      timeoutMs: 20000
    },
    {
      id: "aihorde",
      name: "AI Horde",
      url: "https://oai.aihorde.net/v1/chat/completions",
      models: ["Qwen/Qwen4-35B-A3B", "Qwen/Qwen3.8-Flash-Next"],
      timeoutMs: 60000
    }
  ];

  const THEME_IDS = ["minimal", "tech", "warm", "premium", "bold"];
  const SECTION_IDS = ["about", "services", "gallery", "pricing", "team", "testimonials", "faq", "contacts"];
  const CD_KEY = "saitmaster.aiCooldowns.v1";

  let cooldowns = {};
  let lastUsed = null;

  try {
    const stored = JSON.parse(localStorage.getItem(CD_KEY) || "{}");
    if (stored && typeof stored === "object") cooldowns = stored;
  } catch (e) { cooldowns = {}; }

  function saveCooldowns() {
    try { localStorage.setItem(CD_KEY, JSON.stringify(cooldowns)); } catch (e) { /* ignore */ }
  }

  function setCooldown(key, ms) {
    cooldowns[key] = Date.now() + ms;
    saveCooldowns();
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function provider() {
    const p = PROVIDERS[0];
    return { id: p.id, name: p.name, baseUrl: p.url, model: p.models[0] };
  }

  function apiReady() {
    return true;
  }

  function status() {
    return {
      mode: "api",
      label: "ИИ · бесплатно",
      note: "Встроенные бесплатные нейросети Maneera AI (Maneera AI, OVH AI, AI Horde) с автопереключением при лимитах. Ключи, регистрация и настройки не нужны; на крайний случай есть локальный движок."
    };
  }

  function modelsEndpoint() {
    return "https://text.pollinations.ai/models";
  }

  function listProviders() {
    return PROVIDERS.map(function (p) {
      return { id: p.id, name: p.name, models: p.models.slice() };
    });
  }

  function extractText(data) {
    const choice = data && data.choices && data.choices[0];
    const msg = choice && choice.message;
    if (!msg) return "";
    let c = msg.content;
    if (Array.isArray(c)) {
      c = c.map(function (x) {
        if (typeof x === "string") return x;
        return (x && (x.text || x.content)) || "";
      }).join("");
    }
    if (typeof c === "string" && c.trim()) return c.trim();
    return "";
  }

  function parseWaitMs(response, text) {
    let sec = 0;
    try {
      const header = response.headers.get("retry-after");
      if (header && !isNaN(parseInt(header, 10))) sec = parseInt(header, 10);
    } catch (e) { /* ignore */ }
    if (!sec) {
      const m = String(text || "").match(/retry after\s*(\d+)\s*s/i);
      if (m) sec = parseInt(m[1], 10);
    }
    if (!sec) {
      try {
        const j = JSON.parse(text);
        const e = j && j.error;
        if (e && e.metadata && typeof e.metadata.retry_after === "number") sec = e.metadata.retry_after;
      } catch (e) { /* ignore */ }
    }
    if (!sec) sec = 45;
    return Math.min(Math.max(sec, 3), 300) * 1000;
  }

  async function callModel(p, model, messages, timeoutMs) {
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, timeoutMs);
    try {
      const response = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: model, messages: messages }),
        signal: controller.signal
      });
      let bodyText = "";
      try { bodyText = await response.text(); } catch (e) { bodyText = ""; }
      clearTimeout(timer);

      if (response.status === 402 || response.status === 429) {
        return {
          ok: false,
          kind: "quota",
          waitMs: parseWaitMs(response, bodyText),
          error: new Error("У нейросети «" + p.name + "» закончился бесплатный лимит — переключаюсь на следующую.")
        };
      }
      if (!response.ok) {
        return {
          ok: false,
          kind: "http",
          waitMs: response.status >= 500 ? 20000 : 60000,
          error: new Error("Нейросеть «" + p.name + "» ответила ошибкой " + response.status + ".")
        };
      }

      let data;
      try {
        data = JSON.parse(bodyText);
      } catch (e) {
        return { ok: false, kind: "bad", waitMs: 30000, error: new Error("Нейросеть «" + p.name + "» вернула некорректный ответ.") };
      }
      const text = extractText(data);
      if (!text) {
        return { ok: false, kind: "empty", waitMs: 30000, error: new Error("Нейросеть «" + p.name + "» вернула пустой ответ.") };
      }
      return { ok: true, text: text, raw: data, ms: Date.now() - started };
    } catch (e) {
      clearTimeout(timer);
      const aborted = e && (e.name === "AbortError" || /abort/i.test(String(e.message || "")));
      return {
        ok: false,
        kind: aborted ? "timeout" : "network",
        waitMs: 20000,
        error: new Error(aborted
          ? "Нейросеть «" + p.name + "» не успела ответить."
          : "Нейросеть «" + p.name + "» не ответила. Проверьте интернет и попробуйте ещё раз.")
      };
    }
  }

  // Пробуем провайдеров по очереди: модель, у которой лимит или ошибка, уходит на паузу,
  // а запрос сразу уходит следующей. Если все на паузе — не ждём, сразу отдаём ошибку,
  // чтобы мгновенно сработал локальный движок и пользователь не сидел у пустого экрана.
  async function requestValid(messages, options) {
    const opts = options || {};
    const validate = typeof opts.validate === "function" ? opts.validate : null;
    const budget = opts.timeoutMs || 90000;
    const deadline = Date.now() + budget;
    let lastError = null;

    const candidates = [];
    PROVIDERS.forEach(function (p) {
      p.models.forEach(function (m) { candidates.push({ provider: p, model: m, key: p.id + "|" + m }); });
    });

    for (let i = 0; i < candidates.length; i++) {
      if (Date.now() > deadline - 1200) break;
      const cand = candidates[i];
      if ((cooldowns[cand.key] || 0) > Date.now()) continue;

      const left = deadline - Date.now();
      const timeout = Math.max(3000, Math.min(cand.provider.timeoutMs || 30000, left));
      const res = await callModel(cand.provider, cand.model, messages, timeout);

      if (res.ok) {
        let parsed = true;
        if (validate) {
          try { parsed = validate(res.text); } catch (e) { parsed = null; }
          if (!parsed) {
            lastError = new Error("Нейросеть «" + cand.provider.name + "» ответила не по формату — пробую следующую.");
            setCooldown(cand.key, 45000);
            continue;
          }
        }
        if (cand.provider.id === "ovh") setCooldown(cand.key, 31000);
        lastUsed = { id: cand.provider.id, name: cand.provider.name, model: cand.model };
        return { text: res.text, raw: res.raw, provider: cand.provider, model: cand.model, parsed: parsed };
      }

      setCooldown(cand.key, res.waitMs || 30000);
      lastError = res.error;
    }
    throw lastError || new Error("Встроенные нейросети сейчас недоступны. Попробуйте ещё раз.");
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
      const res = await requestValid([{ role: "user", content: "Ответь одним словом: работает" }], {
        timeoutMs: 60000,
        validate: function (t) { return t ? t.slice(0, 120) : null; }
      });
      return { ok: true, ms: Date.now() - started, answer: res.parsed, provider: res.provider.name, model: res.model };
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
    const res = await requestValid([{ role: "user", content: system + "\n\n" + user }], {
      timeoutMs: 90000,
      validate: function (text) { return normalizeAiTexts(parseJsonObject(text)); }
    });
    return res.parsed;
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
      provider: ai ? "api" : "local",
      aiProvider: ai && lastUsed ? lastUsed.name : "",
      aiModel: ai && lastUsed ? lastUsed.model : ""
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
    const res = await requestValid([{ role: "user", content: buildPlanPrompt(payload, texts) }], {
      timeoutMs: 90000,
      validate: function (text) {
        const plan = parseJsonObject(text);
        if (!plan || typeof plan !== "object") return null;
        const keys = ["message", "themeId", "accent", "headline", "replace", "addSection", "removeSection", "css"];
        for (let i = 0; i < keys.length; i++) if (keys[i] in plan) return plan;
        return null;
      }
    });
    const result = applyPlan(payload, res.parsed);
    result.aiProvider = res.provider.name;
    result.aiModel = res.model;
    return result;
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
    providers: listProviders,
    test: test,
    modelsEndpoint: modelsEndpoint,
    generate: generate,
    edit: edit,
    applyReference: applyReference,
    lastUsed: function () { return lastUsed; }
  };
})();
