(function () {
  const SB = window.SB = window.SB || {};

  function settings() {
    return SB.Store.getSettings();
  }

  function currentProvider() {
    const s = settings();
    return (SB.getProvider && SB.getProvider(s.provider)) || null;
  }

  function isGigaChat() {
    const p = currentProvider();
    return !!(p && p.api === "gigachat");
  }

  function isYandex() {
    const p = currentProvider();
    return !!(p && p.api === "yandex");
  }

  function apiBase(s) {
    return ((s.proxyUrl || "").trim() || (s.baseUrl || "").trim()).replace(/\/+$/, "");
  }

  function yandexFolder(s) {
    return String(s.folderId || "").trim();
  }

  function buildModel(s, yandex) {
    const raw = String(s.model || "").trim();
    if (!yandex) return raw;
    const folder = yandexFolder(s);
    if (raw.indexOf("gpt://") === 0) {
      if (/<каталог>|<folder_id>/.test(raw)) {
        if (!folder) throw new Error("Для YandexGPT укажите Folder ID (каталог Yandex Cloud) в настройках.");
        return raw.replace(/<каталог>|<folder_id>/g, folder);
      }
      return raw;
    }
    if (!folder) throw new Error("Для YandexGPT укажите Folder ID (каталог Yandex Cloud) в настройках.");
    return "gpt://" + folder + "/" + raw;
  }

  function apiReady() {
    const s = settings();
    if (!s.enabled) return false;
    const provider = currentProvider();
    const base = apiBase(s);
    const model = (s.model || "").trim();
    if (!base || !model) return false;
    if (provider && provider.needsProxy && !(s.proxyUrl || "").trim()) return false;
    if (isGigaChat()) return !!(s.clientId || "").trim() && !!(s.clientSecret || "").trim();
    if (!(s.key || "").trim()) return false;
    if (isYandex() && !yandexFolder(s) && !/^gpt:\/\/(?!<каталог>|<folder_id>)[^/]+\//.test(model)) return false;
    return true;
  }

  function status() {
    const s = settings();
    const provider = currentProvider();
    const name = provider ? provider.name : "API";
    if (apiReady()) {
      return {
        mode: "api",
        label: "API · " + s.model,
        note: "Запросы идут в " + (s.proxyUrl ? "прокси " + s.proxyUrl : name + " (" + apiBase(s) + ")")
      };
    }
    if (s.enabled && provider && provider.needsProxy && !(s.proxyUrl || "").trim()) {
      return {
        mode: "mock",
        label: "демо-ИИ",
        note: provider.name + " не принимает запросы из браузера напрямую (CORS). Выберите ProxyAPI / VseGPT / AITUNNEL — ключ от них заработает сразу, без прокси."
      };
    }
    if (s.enabled) {
      return {
        mode: "mock",
        label: "демо-ИИ",
        note: "API включён, но не заполнены адрес, модель и ключ. Работает демо-движок."
      };
    }
    return { mode: "mock", label: "демо-ИИ", note: "Локальный движок без внешних запросов." };
  }

  /* ---------- GigaChat: OAuth-токен ---------- */
  let gigachatToken = { value: "", expires: 0, byKey: "" };

  function uuid() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  async function gigachatAuth(force) {
    const s = settings();
    const key = (s.clientId || "") + ":" + (s.clientSecret || "");
    const now = Date.now();
    if (!force && gigachatToken.value && gigachatToken.byKey === key && gigachatToken.expires - 60000 > now) {
      return gigachatToken.value;
    }
    const basic = btoa(unescape(encodeURIComponent(key)));
    const body = new URLSearchParams({ scope: s.scope || "GIGACHAT_API_PERS" });
    let response;
    try {
      response = await fetch("https://ngw.devices.sberbank.ru:9443/api/v2/oauth", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json",
          "RqUID": uuid(),
          "Authorization": "Basic " + basic
        },
        body: body.toString()
      });
    } catch (e) {
      throw new Error("GigaChat: не удалось получить OAuth-токен. Проверьте интернет и CORS (сервер GigaChat не принимает запросы из браузера напрямую).");
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error("GigaChat: OAuth ответил ошибкой " + response.status + ". " + detail.slice(0, 200));
    }
    const data = await response.json();
    if (!data || !data.access_token) throw new Error("GigaChat: сервер не вернул access_token.");
    gigachatToken = {
      value: data.access_token,
      expires: Number(data.expires_at) || (now + 30 * 60 * 1000),
      byKey: key
    };
    return gigachatToken.value;
  }

  /* ---------- общий вызов ---------- */
  function chatEndpoint(s) {
    return apiBase(s) + "/chat/completions";
  }

  function modelsEndpoint(s) {
    return apiBase(s) + "/models";
  }

  async function request(messages, maxTokens, timeoutMs) {
    const s = settings();
    const provider = currentProvider();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs || 120000);
    const gigachat = isGigaChat();
    const yandex = isYandex();
    const hasProxy = !!(s.proxyUrl || "").trim();
    const headers = { "Content-Type": "application/json" };
    let token = (s.key || "").trim();
    if (gigachat) token = await gigachatAuth(false);
    if (token) headers.Authorization = (yandex ? "Api-Key " : "Bearer ") + token;
    if (yandex) {
      const folder = yandexFolder(s);
      if (folder) headers["OpenAI-Project"] = folder;
    }
    const payload = {
      model: buildModel(s, yandex),
      messages: messages,
      temperature: 0.7
    };
    if (maxTokens) payload.max_tokens = maxTokens;
    let response;
    try {
      response = await fetch(chatEndpoint(s), {
        method: "POST",
        headers: headers,
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (e) {
      clearTimeout(timer);
      if (gigachat && !hasProxy) throw new Error("GigaChat не принимает запросы из браузера напрямую (CORS). Укажите прокси-URL в настройках или выберите ProxyAPI / VseGPT / AITUNNEL — они работают сразу. Ключ при этом может быть верным.");
      if (provider && provider.needsProxy && !hasProxy) {
        throw new Error(provider.name + " не принимает запросы из браузера напрямую (CORS): без прокси ключ не заработает. Выберите ProxyAPI, VseGPT или AITUNNEL — они работают сразу из браузера, либо укажите прокси-URL.");
      }
      const hint = hasProxy
        ? " Проверьте прокси-URL, интернет и доступность API."
        : " Проверьте адрес, интернет и CORS-доступ (провайдер должен разрешать запросы из браузера).";
      throw new Error("Не удалось связаться с API." + hint);
    }
    clearTimeout(timer);
    if (!response.ok) {
      let detail = "";
      try {
        detail = (await response.text()).slice(0, 240);
      } catch (e) { /* ignore */ }
      if (response.status === 401 && gigachat) {
        try {
          await gigachatAuth(true);
          return request(messages, maxTokens, timeoutMs);
        } catch (retryError) {
          throw new Error("GigaChat: ключ не принят. Проверьте client_id и client_secret.");
        }
      }
      throw new Error("API ответил ошибкой " + response.status + ". " + detail);
    }
    const data = await response.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) throw new Error("API вернул пустой ответ.");
    return { text: String(content).trim(), raw: data };
  }

  async function call(messages, maxTokens) {
    const result = await request(messages, maxTokens);
    return result.text;
  }

  /* ---------- проверка подключения ---------- */
  async function test(override) {
    const s = Object.assign({}, settings(), override || {});
    const previous = SB.Store.getSettings();
    if (override) SB.Store.saveSettings(s);
    const started = Date.now();
    try {
      const answer = await call([
        { role: "user", content: "Ответь одним словом: работает" }
      ], 32);
      return { ok: true, ms: Date.now() - started, answer: answer.slice(0, 120) };
    } catch (error) {
      return { ok: false, ms: Date.now() - started, error: error.message };
    } finally {
      if (override) SB.Store.saveSettings(previous);
    }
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
    throw new Error("Не удалось разобрать ответ API. Попробуйте переформулировать запрос.");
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

  async function generate(brief, design) {
    if (!apiReady()) {
      return SB.MockAI.generate(brief, design);
    }
    const system = "Ты — старший веб-дизайнер и фронтенд-разработчик. Собери цельный одностраничный сайт на русском языке по брифу. " +
      "Верни ТОЛЬКО полный HTML-документ, без markdown и пояснений. Один файл: CSS внутри style, JS внутри script. " +
      "Без внешних библиотек, шрифтов и картинок: используй системные шрифты, CSS-градиенты и inline SVG. " +
      "Сделай адаптив, семантическую разметку, осмысленную типографику и аккуратные анимации появления. " +
      "Тексты — черновые, но конкретные и без выдуманных цифр, наград и отзывов. Демо-отзывы и форму пометь как демонстрационные. " +
      "Кнопки должны вести к контактам или mailto. Не добавляй внешние скрипты.";
    const user = "Бриф:\n" + briefText(brief, design) + "\n\nСобери сайт. Используй data-section на смысловых секциях и id для навигации.";
    const raw = await call([
      { role: "system", content: system },
      { role: "user", content: user }
    ], 12000);
    const clean = stripFence(raw);
    if (!/<html[\s>]/i.test(clean)) throw new Error("API вернул не HTML-документ. Проверьте модель и повторите.");
    return { html: clean, provider: "api" };
  }

  async function edit(payload) {
    if (!apiReady()) {
      const result = SB.MockAI.edit(payload);
      return Object.assign({ provider: "mock" }, result);
    }
    const system = "Ты редактируешь существующий HTML-сайт. Верни строгий JSON без markdown: " +
      '{"message":"короткий отчёт по-русски","html":"полный обновлённый HTML-документ"}. ' +
      "Сохраняй всю страницу, структуру и стили, если их не просили менять. Не добавляй внешние ресурсы. " +
      "Правь аккуратно, не ломай адаптив. Текст сообщения — по-русски, по делу, без похвалы.";
    const selected = payload.selected
      ? "Выбран элемент: <" + payload.selected.tag + "> «" + String(payload.selected.text || "").slice(0, 160) + "», path=" + payload.selected.path
      : "Ничего не выделено.";
    const user = "Запрос пользователя: " + payload.prompt + "\n" + selected + "\n\nТекущий HTML:\n" + payload.html;
    const raw = await call([
      { role: "system", content: system },
      { role: "user", content: user }
    ], 16000);
    const parsed = parseEditResponse(raw);
    return {
      html: parsed.html,
      message: parsed.message,
      provider: "api",
      changed: parsed.html !== payload.html,
      designPatch: {}
    };
  }

  async function applyReference(payload) {
    if (!apiReady()) {
      return Object.assign({ provider: "mock" }, SB.MockAI.applyReference(payload.html, payload.reference, payload.brief, payload.design));
    }
    return edit({
      html: payload.html,
      prompt: "Примени визуальный стиль по референсу: " + payload.reference + ". Сохрани структуру и контент, поменяй палитру, типографику, форму элементов и настроение.",
      selected: null,
      brief: payload.brief,
      design: payload.design
    });
  }

  SB.AI = {
    status: status,
    apiReady: apiReady,
    provider: currentProvider,
    test: test,
    modelsEndpoint: modelsEndpoint,
    generate: generate,
    edit: edit,
    applyReference: applyReference
  };
})();
