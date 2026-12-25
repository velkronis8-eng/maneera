(function () {
  const SB = window.SB = window.SB || {};

  // Встроенная бесплатная нейросеть Maneera AI.
  // Работает без ключа и регистрации прямо из браузера: Pollinations.AI (модель GPT-6 Luna / openai-fast).
  const BUILTIN = {
    id: "builtin",
    name: "Maneera AI",
    url: "https://text.pollinations.ai/openai",
    models: ["openai-fast", "openai"]
  };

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

  async function request(messages, timeoutMs) {
    let lastError = null;
    for (let i = 0; i < BUILTIN.models.length; i++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs || 150000);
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
        continue;
      }
      clearTimeout(timer);
      if (!response.ok) {
        let detail = "";
        try {
          detail = (await response.text()).slice(0, 200);
        } catch (e) { /* ignore */ }
        if (response.status === 402) {
          throw new Error("Бесплатный лимит нейросети исчерпан на минуту. Попробуйте ещё раз через минуту или продолжайте в локальном режиме.");
        }
        lastError = new Error("ИИ ответил ошибкой " + response.status + (detail ? ". " + detail : ""));
        continue;
      }
      const data = await response.json();
      const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!content) {
        lastError = new Error("ИИ вернул пустой ответ.");
        continue;
      }
      return { text: String(content).trim(), raw: data };
    }
    throw lastError || new Error("Встроенная нейросеть недоступна. Попробуйте ещё раз.");
  }

  function stripFence(text) {
    const fence = text.match(/```(?:html|json)?\s*([\s\S]*?)```/i);
    if (fence) return fence[1].trim();
    return text;
  }

  function parseEditResponse(text) {
    const clean = stripFence(text);
    try {
      const start = clean.indexOf("{");
      const end = clean.lastIndexOf("}");
      if (start !== -1 && end > start) {
        const obj = JSON.parse(clean.slice(start, end + 1));
        if (obj && typeof obj.html === "string" && /<html[\s>]/i.test(obj.html)) {
          return { html: obj.html, message: String(obj.message || "Готово. Проверьте изменения на странице.") };
        }
      }
    } catch (e) { /* fall through */ }
    if (/<html[\s>]/i.test(clean)) {
      return { html: clean, message: "Готово. Ответ пришёл без комментария — проверьте результат." };
    }
    throw new Error("Не удалось разобрать ответ нейросети. Попробуйте переформулировать запрос.");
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
      "Первый экран: " + ((design && design.hero) || "a"),
      "Анимации: " + ((design && design.motion) || brief.motion || "soft"),
      "Референс: " + (brief.reference || "нет")
    ].join("\n");
  }

  async function test() {
    const started = Date.now();
    try {
      const answer = await request([{ role: "user", content: "Ответь одним словом: работает" }], 60000);
      return { ok: true, ms: Date.now() - started, answer: answer.text.slice(0, 120) };
    } catch (error) {
      return { ok: false, ms: Date.now() - started, error: error.message };
    }
  }

  async function generate(brief, design) {
    const system = "Ты — старший веб-дизайнер и фронтенд-разработчик. Собери цельный одностраничный сайт на русском языке по брифу. " +
      "Верни ТОЛЬКО полный HTML-документ, без markdown и пояснений. Один файл: CSS внутри style, JS внутри script. " +
      "Без внешних библиотек, шрифтов и картинок: используй системные шрифты, CSS-градиенты и inline SVG. " +
      "Сделай адаптив, семантическую разметку, осмысленную типографику и аккуратные анимации появления. " +
      "Тексты — черновые, но конкретные и без выдуманных цифр, наград и отзывов. Демо-отзывы и форму пометь как демонстрационные. " +
      "Кнопки должны вести к контактам или mailto. Не добавляй внешние скрипты.";
    const user = "Бриф:\n" + briefText(brief, design) + "\n\nСобери сайт. Используй data-section на смысловых секциях и id для навигации.";
    try {
      const raw = (await request([{ role: "user", content: system + "\n\n" + user }], 200000)).text;
      const clean = stripFence(raw);
      if (/<html[\s>]/i.test(clean)) return { html: clean, provider: "api" };
    } catch (e) { /* ниже — локальный запасной движок */ }
    return { html: SB.generateSite(brief, design), provider: "local" };
  }

  async function aiEdit(payload) {
    const system = "Ты редактируешь существующий HTML-сайт. Верни строгий JSON без markdown: " +
      '{"message":"короткий отчёт по-русски","html":"полный обновлённый HTML-документ"}. ' +
      "Сохраняй всю страницу, структуру и стили, если их не просили менять. Не добавляй внешние ресурсы. " +
      "Правь аккуратно, не ломай адаптив. Текст сообщения — по-русски, по делу, без похвалы.";
    const selected = payload.selected
      ? "Выбран элемент: <" + payload.selected.tag + "> «" + String(payload.selected.text || "").slice(0, 160) + "», path=" + payload.selected.path
      : "Ничего не выделено.";
    const user = "Запрос пользователя: " + payload.prompt + "\n" + selected + "\n\nТекущий HTML:\n" + payload.html;
    const raw = (await request([{ role: "user", content: system + "\n\n" + user }], 200000)).text;
    const parsed = parseEditResponse(raw);
    return {
      html: parsed.html,
      message: parsed.message,
      provider: "api",
      changed: parsed.html !== payload.html,
      designPatch: {}
    };
  }

  async function edit(payload) {
    try {
      return await aiEdit(payload);
    } catch (e) {
      return Object.assign({ provider: "local" }, SB.MockAI.edit(payload));
    }
  }

  async function applyReference(payload) {
    try {
      return await aiEdit({
        html: payload.html,
        prompt: "Примени визуальный стиль по референсу: " + payload.reference + ". Сохрани структуру и контент, поменяй палитру, типографику, форму элементов и настроение.",
        selected: null,
        brief: payload.brief,
        design: payload.design
      });
    } catch (e) {
      return Object.assign({ provider: "local" }, SB.MockAI.applyReference(payload.html, payload.reference, payload.brief, payload.design));
    }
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
