(function () {
  const SB = window.SB = window.SB || {};

  // Нейросети: только возможности, релевантные конструктору сайтов Maneera.
  const MODELS = [
    {
      id: "gpt-4o-mini",
      name: "GPT-4o mini",
      short: "быстрая и дешёвая",
      note: "Хорошо пишет тексты под малый бизнес и уверенно правит блоки. Оптимально по цене за генерацию.",
      cost: "×1 токен",
      units: 1,
      payRF: "через ProxyAPI, VseGPT, AITUNNEL",
      freeTier: "",
      abilities: {
        generate: "Полная генерация сайта по анкете",
        edit: "Правки блоков словами",
        reference: "Разбор референса по описанию",
        pages: "Новые разделы и страницы",
        images: "Описания к фото, но не рисует",
        motion: "Подбор анимаций по запросу",
        legal: "Тексты политики — черновик",
        structure: "Структура: простая, по шаблонам"
      }
    },
    {
      id: "claude-sonnet",
      name: "Claude Sonnet",
      short: "лучший текст и структура",
      note: "Самая аккуратная типографика и логика структуры. Рекомендуем для брендов, где важны формулировки.",
      cost: "×3 токена",
      units: 3,
      hot: true,
      payRF: "через ProxyAPI, VseGPT, AITUNNEL",
      freeTier: "",
      abilities: {
        generate: "Генерация с продуманной структурой",
        edit: "Тонкие правки стиля и тона",
        reference: "Референс: палитра, ритм, типографика",
        pages: "Многостраничные проекты",
        images: "Арт-дирекшн фото и подписей",
        motion: "Сценарий движения по разделам",
        legal: "Юридический чек-лист для сайта",
        structure: "Сложная структура и навигация"
      }
    },
    {
      id: "gemini-flash",
      name: "Gemini Flash",
      short: "быстро и с картинками",
      note: "Самый быстрый отклик и лучшая работа с изображениями: генерирует фото под блоки по вашему описанию.",
      cost: "×2 токена",
      units: 2,
      payRF: "через ProxyAPI, VseGPT",
      freeTier: "тариф Google AI Studio",
      abilities: {
        generate: "Генерация за 3–5 секунд",
        edit: "Правки словами и по выделению",
        reference: "Референс: цвета и композиция",
        pages: "Разделы и страницы",
        images: "Генерирует фото под блок",
        motion: "Ховеры и появление",
        legal: "Политика и согласия",
        structure: "Структура среднего уровня"
      }
    },
    {
      id: "gigachat-pro",
      name: "GigaChat Pro",
      short: "российская, карта РФ",
      note: "Модель Сбера: дешёвые токены в рублях, стартовый пакет бесплатно. Хорошо держит русский язык и деловой тон.",
      cost: "×1 токен",
      units: 1,
      payRF: "напрямую у Сбера, карта РФ",
      freeTier: "стартовый пакет токенов",
      abilities: {
        generate: "Генерация сайта по анкете",
        edit: "Правки блоков словами",
        reference: "Референс: палитра и тон",
        pages: "Разделы и страницы",
        images: "Подписи и описания к фото",
        motion: "Подбор анимаций по запросу",
        legal: "Тексты политики — черновик",
        structure: "Структура по шаблонам"
      }
    },
    {
      id: "yandexgpt",
      name: "YandexGPT",
      short: "русский язык, рубли",
      note: "Модель Yandex Cloud: оплата в рублях, грант для новых аккаунтов. Аккуратные тексты для услуг и B2B.",
      cost: "×1 токен",
      units: 1,
      payRF: "Yandex Cloud, карта РФ",
      freeTier: "грант для новых аккаунтов",
      abilities: {
        generate: "Генерация сайта по анкете",
        edit: "Правки текста и блоков",
        reference: "Референс: цвета и композиция",
        pages: "Новые разделы",
        images: "Описания к фото",
        motion: "Ховеры и появление",
        legal: "Юридический черновик",
        structure: "Структура среднего уровня"
      }
    }
  ];

  const PLANS = [
    {
      id: "own",
      name: "Свой ключ",
      price: 0,
      tokens: 0,
      free: true,
      desc: "MVP: бесплатно. Подключите свою нейросеть, обновляйте сайт сколько нужно.",
      facts: ["0 ₽", "свой API-ключ", "обновления без лимита"],
      abilities: [
        "Бесплатно, без подписки и карты",
        "Своя нейросеть: Cerebras, Groq, Gemini, Mistral, Ollama",
        "Обновления и правки без лимита",
        "Токены не тратятся — только ваши",
        "Экспорт в HTML",
        "Правки кликом — бесплатно"
      ]
    },
    {
      id: "start",
      name: "Старт",
      price: 390,
      tokens: 5000,
      desc: "Один сайт и спокойные обновления: тексты, цены, акции, новые блоки.",
      facts: ["1 сайт", "≈40 правок в месяц", "карта РФ и чек"],
      abilities: [
        "Один сайт и его обновления",
        "≈40 правок блоков в месяц",
        "Все пять моделей, включая GigaChat и YandexGPT",
        "Оплата российской картой, чек",
        "Экспорт в HTML",
        "Адаптив под телефон"
      ]
    },
    {
      id: "pro",
      name: "Про",
      price: 1290,
      tokens: 20000,
      desc: "Один сайт, который ведут постоянно: правки без счётчика, фото и юридические тексты.",
      facts: ["1 сайт", "правки без счётчика", "фото и юрдоки"],
      hot: true,
      abilities: [
        "Один сайт, обновления без счётчика",
        "Все модели, включая GigaChat и YandexGPT",
        "Оплата российской картой, чек",
        "Референс: перенос стиля",
        "Новые разделы и страницы",
        "Генерация фото",
        "Юридический чек-лист",
        "История изменений"
      ]
    },
    {
      id: "studio",
      name: "Студия",
      price: 3990,
      tokens: 60000,
      desc: "Несколько сайтов и клиентов — для агентств и тех, кто ведёт чужие проекты.",
      facts: ["до 5 сайтов", "правки без счётчика", "агентствам"],
      abilities: [
        "До пяти сайтов на аккаунт",
        "Обновления без счётчика по всем проектам",
        "Все модели без ограничений",
        "Оплата российской картой, чек",
        "Пакетная работа над проектами",
        "Референс + арт-дирекшн",
        "Генерация фото без лимита",
        "Юридические документы под сайт"
      ]
    }
  ];
  const PLATFORM_FEE = 0.2; // доля платформы от платежа
  const YEAR_DISCOUNT = 0.2;

  SB.Models = MODELS;
  SB.Plans = PLANS;
  SB.platformFee = PLATFORM_FEE;
  SB.yearDiscount = YEAR_DISCOUNT;

  SB.getModel = function (id) {
    return MODELS.find(item => item.id === id) || MODELS[0];
  };

  SB.getPlan = function (id) {
    return PLANS.find(item => item.id === id) || PLANS[1];
  };

  SB.planPrice = function (plan, period) {
    const base = Number(plan.price) || 0;
    return period === "year" ? Math.round(base * 12 * (1 - YEAR_DISCOUNT)) : base;
  };

  SB.tokensPerGeneration = function (model) {
    return 1000 * (model ? model.units || 1 : 1);
  };

  SB.generationsFor = function (tokens, model) {
    const per = SB.tokensPerGeneration(model);
    return Math.max(1, Math.round(tokens / per));
  };

  SB.formatMoney = function (value) {
    return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(value)) + " ₽";
  };

  SB.formatTokens = function (value) {
    return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(value));
  };

  SB.getBilling = function () {
    try {
      return JSON.parse(localStorage.getItem("maneera.billing.v1") || "{}") || {};
    } catch (error) {
      return {};
    }
  };

  SB.saveBilling = function (data) {
    localStorage.setItem("maneera.billing.v1", JSON.stringify(data || {}));
  };
})();
