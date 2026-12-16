(function () {
  const SB = window.SB = window.SB || {};

  // Провайдеры нейросетей для конструктора Maneera.
  // group: "ru" — оплата российской картой, "free" — есть бесплатный доступ.
  // worksInBrowser: true — API принимает запросы прямо из браузера (CORS), ключ работает сразу.
  // needsProxy: true — облачный API не отдаёт CORS-заголовки, напрямую из браузера не работает.
  const PROVIDERS = [
    {
      id: "proxyapi",
      name: "ProxyAPI (агрегатор)",
      group: "ru",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "https://api.proxyapi.ru/openai/v1",
      model: "gpt-4o-mini",
      models: ["gpt-4o-mini", "gpt-4o", "claude-sonnet-4", "gemini-2.5-flash", "deepseek-chat"],
      auth: "API-ключ из личного кабинета ProxyAPI",
      paid: "Оплата картой РФ, один счёт на все зарубежные модели",
      free: "Нет, но есть минимальный тестовый баланс",
      keyUrl: "https://proxyapi.ru/",
      note: "Один ключ на GPT, Claude, Gemini и DeepSeek. Вставили ключ — работает сразу из браузера.",
      cors: "Работает прямо из браузера: вставьте ключ и нажмите «Проверить подключение»."
    },
    {
      id: "vsegpt",
      name: "VseGPT",
      group: "ru",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "https://api.vsegpt.ru/v1",
      model: "openai/gpt-4o-mini",
      models: ["openai/gpt-4o-mini", "anthropic/claude-sonnet-4", "google/gemini-2.5-flash", "deepseek/deepseek-chat"],
      auth: "API-ключ из личного кабинета VseGPT",
      paid: "Пополнение картой РФ, цены в рублях",
      free: "Нет",
      keyUrl: "https://vsegpt.ru/",
      note: "Российский шлюз к зарубежным моделям, OpenAI-совместимый формат запросов.",
      cors: "Работает прямо из браузера: вставьте ключ и нажмите «Проверить подключение»."
    },
    {
      id: "aitunnel",
      name: "AITUNNEL",
      group: "ru",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "https://api.aitunnel.ru/v1",
      model: "gpt-4o-mini",
      models: ["gpt-4o-mini", "gpt-4o", "claude-sonnet-4", "gemini-2.5-flash"],
      auth: "API-ключ из личного кабинета AITUNNEL",
      paid: "Оплата картой РФ",
      free: "Есть пробные кредиты при регистрации",
      keyUrl: "https://aitunnel.ru/",
      note: "Шлюз к OpenAI, Anthropic и Google с оплатой в рублях.",
      cors: "Работает прямо из браузера: вставьте ключ и нажмите «Проверить подключение»."
    },
    {
      id: "yandexgpt",
      name: "YandexGPT (Yandex Cloud)",
      group: "ru",
      api: "yandex",
      needsProxy: true,
      folderField: true,
      baseUrl: "https://ai.api.cloud.yandex.net/v1",
      model: "yandexgpt-5.1",
      models: ["yandexgpt-5.1", "aliceai-llm-flash"],
      auth: "API-ключ сервисного аккаунта (начинается с AQVN…) и Folder ID каталога",
      keyPlaceholder: "AQVN…",
      paid: "Оплата картой РФ, счёт в рублях",
      free: "Грант для новых аккаунтов Yandex Cloud",
      keyUrl: "https://aistudio.yandex.ru/",
      note: "Актуальный эндпоинт Yandex AI Studio: ai.api.cloud.yandex.net/v1, ключ передаётся как Api-Key, каталог — в Folder ID.",
      cors: "Яндекс не пускает запросы из браузера напрямую (CORS). Без прокси ключ не заработает — выберите ProxyAPI, VseGPT или AITUNNEL."
    },
    {
      id: "gigachat",
      name: "GigaChat (Сбер)",
      group: "ru",
      api: "gigachat",
      needsProxy: true,
      baseUrl: "https://gigachat.devices.sberbank.ru/api/v1",
      model: "GigaChat",
      models: ["GigaChat", "GigaChat-Pro", "GigaChat-Max"],
      auth: "OAuth: client_id + client_secret из личного кабинета GigaChat API",
      paid: "Оплата картой РФ, тарифы в рублях",
      free: "Стартовый бесплатный пакет токенов при подключении",
      keyUrl: "https://developers.sber.ru/portal/products/gigachat-api",
      note: "Российская модель. Нужны client_id и client_secret, ключ OAuth живёт 30 минут — обновляется автоматически.",
      cors: "GigaChat не принимает запросы из браузера напрямую (CORS). Нужен прокси-URL или выберите ProxyAPI, VseGPT, AITUNNEL."
    },
    {
      id: "ollama",
      name: "Локальная модель (Ollama)",
      group: "free",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "http://localhost:11434/v1",
      model: "qwen2.5:7b",
      models: ["qwen2.5:7b", "llama3.1:8b", "mistral:7b", "gemma2:9b"],
      auth: "Ключ не нужен, вместо него любая строка",
      keyPlaceholder: "ollama",
      paid: "Не нужна оплата",
      free: "Полностью бесплатно, работает без интернета",
      keyUrl: "https://ollama.com/download",
      note: "Модель крутится на вашем компьютере. Установите Ollama, скачайте модель и укажите адрес localhost.",
      cors: "Нужно запустить Ollama с OLLAMA_ORIGINS=* — иначе браузер не достучится."
    },
    {
      id: "gemini-free",
      name: "Google Gemini (бесплатный тариф)",
      group: "free",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "gemini-2.5-flash",
      models: ["gemini-2.5-flash", "gemini-2.5-pro"],
      auth: "API-ключ Google AI Studio",
      paid: "Платно — только зарубежной картой",
      free: "Бесплатный тариф с дневным лимитом запросов",
      keyUrl: "https://aistudio.google.com/apikey",
      note: "Бесплатного лимита хватает на десятки генераций в день. Доступ из РФ ограничен.",
      cors: "OpenAI-совместимый режим: ключ работает прямо из браузера."
    },
    {
      id: "groq",
      name: "Groq (бесплатный тариф)",
      group: "free",
      api: "openai",
      baseUrl: "https://api.groq.com/openai/v1",
      model: "llama-3.3-70b-versatile",
      models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
      auth: "API-ключ Groq Console",
      paid: "Платно — зарубежной картой",
      free: "Бесплатный тариф с лимитом по запросам в минуту",
      keyUrl: "https://console.groq.com/keys",
      note: "Очень быстрый ответ на открытых моделях. Регистрация из РФ может потребовать VPN.",
      cors: "Браузерные запросы разрешены."
    },
    {
      id: "openrouter-free",
      name: "OpenRouter (бесплатные модели)",
      group: "free",
      api: "openai",
      baseUrl: "https://openrouter.ai/api/v1",
      model: "deepseek/deepseek-chat-v3.1:free",
      models: ["deepseek/deepseek-chat-v3.1:free", "meta-llama/llama-3.3-70b-instruct:free", "qwen/qwen3-235b-a22b:free"],
      auth: "API-ключ OpenRouter",
      paid: "Платно — зарубежной картой",
      free: "Модели с пометкой :free бесплатны с лимитом в сутки",
      keyUrl: "https://openrouter.ai/keys",
      note: "Есть бесплатные модели, если в имени указан суффикс :free.",
      cors: "Браузерные запросы разрешены."
    },
    {
      id: "cerebras",
      name: "Cerebras (бесплатный тариф)",
      group: "free",
      api: "openai",
      baseUrl: "https://api.cerebras.ai/v1",
      model: "gpt-oss-120b",
      models: ["gpt-oss-120b", "qwen-3-235b-a22b", "llama3.1-8b"],
      auth: "API-ключ Cerebras Cloud",
      paid: "Платно — зарубежной картой",
      free: "Бесплатный тариф: около 14 400 запросов и 1 млн токенов в день",
      keyUrl: "https://cloud.cerebras.ai/",
      note: "Очень быстрый инференс больших моделей — лучший бесплатный вариант по мощности.",
      cors: "OpenAI-совместимый эндпоинт; регистрация из РФ может быть ограничена."
    },
    {
      id: "mistral",
      name: "Mistral La Plateforme (бесплатный план)",
      group: "free",
      api: "openai",
      worksInBrowser: true,
      baseUrl: "https://api.mistral.ai/v1",
      model: "mistral-small-latest",
      models: ["mistral-small-latest", "mistral-large-latest", "open-mistral-nemo"],
      auth: "API-ключ из консоли Mistral",
      paid: "Платно — зарубежной картой",
      free: "Бесплатный план с лимитами по запросам",
      keyUrl: "https://console.mistral.ai/api-keys/",
      note: "Европейские открытые модели, хороший русский язык, OpenAI-совместимый API.",
      cors: "Ключ работает прямо из браузера."
    },
    {
      id: "cloudflare",
      name: "Cloudflare Workers AI (бесплатно)",
      group: "free",
      api: "openai",
      baseUrl: "https://api.cloudflare.com/client/v4/accounts/<account_id>/ai/v1",
      model: "@cf/openai/gpt-oss-120b",
      models: ["@cf/openai/gpt-oss-120b", "@cf/openai/gpt-oss-20b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"],
      auth: "API-токен Cloudflare с правом Workers AI; в адресе вместо <account_id> — ID аккаунта",
      paid: "Платно — по карте Cloudflare",
      free: "10 000 Neurons в день бесплатно",
      keyUrl: "https://dash.cloudflare.com/profile/api-tokens",
      note: "Открытые модели GPT-OSS и Llama на сети Cloudflare, OpenAI-совместимый путь /ai/v1.",
      cors: "Эндпоинт OpenAI-совместимый, но токен лучше не держать в браузере без прокси."
    },
    {
      id: "nvidia",
      name: "NVIDIA NIM (бесплатные кредиты)",
      group: "free",
      api: "openai",
      baseUrl: "https://integrate.api.nvidia.com/v1",
      model: "meta/llama-3.3-70b-instruct",
      models: ["meta/llama-3.3-70b-instruct", "deepseek-ai/deepseek-r1", "qwen/qwen2.5-coder-32b-instruct"],
      auth: "API-ключ NVIDIA (nvapi-…) из build.nvidia.com",
      paid: "Платно — зарубежной картой",
      free: "Бесплатные кредиты для разработчиков на build.nvidia.com",
      keyUrl: "https://build.nvidia.com/",
      note: "Мощные открытые модели (Llama, DeepSeek, Qwen) через OpenAI-совместимый шлюз.",
      cors: "Браузерные запросы могут блокироваться CORS."
    },
    {
      id: "custom",
      name: "Свой OpenAI-совместимый API",
      group: "custom",
      api: "openai",
      baseUrl: "",
      model: "",
      models: [],
      auth: "Ключ вашего провайдера",
      paid: "Зависит от провайдера",
      free: "Зависит от провайдера",
      keyUrl: "",
      note: "Подходит любой сервис с эндпоинтом /chat/completions.",
      cors: "Нужен CORS на стороне провайдера."
    }
  ];

  const GROUPS = {
    ru: "Оплата российской картой",
    free: "Бесплатный API",
    custom: "Другой провайдер"
  };

  function get(id) {
    return PROVIDERS.find(item => item.id === id) || PROVIDERS[0];
  }

  function byGroup(group) {
    return PROVIDERS.filter(item => item.group === group);
  }

  SB.Providers = PROVIDERS;
  SB.providerGroups = GROUPS;
  SB.getProvider = get;
  SB.providersByGroup = byGroup;
})();
