(function () {
  const SB = window.SB = window.SB || {};
  const esc = SB.esc;

  function resolveDesign(brief, design) {
    const d = Object.assign({
      themeId: (brief && brief.themeId) || "minimal",
      accent: "",
      radius: null,
      hero: "a",
      motion: (brief && brief.motion) || "soft"
    }, design || {});
    if (!d.themeId) d.themeId = (brief && brief.themeId) || "minimal";
    if (!d.hero) d.hero = "a";
    if (!d.motion) d.motion = (brief && brief.motion) || "soft";
    return d;
  }

  function themeOverrides(d) {
    const o = {};
    if (d.accent) o.accent = d.accent;
    if (d.radius !== null && d.radius !== undefined && d.radius !== "") o.radius = Number(d.radius);
    return o;
  }

  function headerHtml(c) {
    const nav = c.navItems.length
      ? '<nav class="nav" aria-label="Основная навигация">' + c.navItems.map(item =>
          '<a href="#' + item.id + '">' + esc(item.label) + "</a>").join("") + "</nav>"
      : "";
    return '<header class="site-head">' +
      '<div class="wrap head-inner">' +
        '<a class="logo" href="#top" aria-label="' + esc(c.name) + ' — на главную">' +
          '<span class="logo-mark">' + esc(c.logoLetter) + "</span>" +
          '<span class="logo-text">' + esc(c.name) + "</span>" +
        "</a>" +
        nav +
        '<div class="head-actions">' +
          '<a class="btn btn-sm" href="' + esc(c.contactHref) + '">' + esc(c.goal.header) + "</a>" +
          '<button class="burger" type="button" aria-label="Меню" aria-expanded="false"><span></span><span></span></button>' +
        "</div>" +
      "</div>" +
    "</header>";
  }

  function heroHtml(c) {
    const art = SB.artDataUri(c.theme, c.seed, 11);
    return '<section class="hero" id="top" data-section="hero">' +
      '<div class="wrap hero-grid">' +
        '<div class="hero-copy" data-reveal>' +
          '<span class="eyebrow">' + esc(c.name) + (c.city ? " · " + esc(c.city) : "") + "</span>" +
          "<h1>" + esc(c.heroTitle) + "</h1>" +
          '<p class="lead">' + esc(c.heroLead) + "</p>" +
          '<div class="hero-cta">' +
            '<a class="btn" href="' + esc(c.contactHref) + '">' + esc(c.goal.hero) + "</a>" +
            '<a class="btn btn-ghost" href="' + esc(c.secondTarget) + '">' + esc(c.secondLabel) + "</a>" +
          "</div>" +
          '<ul class="hero-facts">' + c.heroFacts.map(f => "<li>" + esc(f) + "</li>").join("") + "</ul>" +
        "</div>" +
        '<div class="hero-visual" data-reveal>' +
          '<div class="visual-frame"><img src="' + art + '" alt="' + esc(c.name) + ' — визуальный образ"></div>' +
          '<div class="float-card"><span>' + esc(c.float[0]) + "</span><b>" + esc(c.float[1]) + "</b></div>" +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function aboutHtml(c) {
    return '<section class="section" id="about" data-section="about">' +
      '<div class="wrap about-grid">' +
        '<div class="about-copy" data-reveal>' +
          '<span class="eyebrow">О нас</span>' +
          "<h2>" + esc(c.aboutTitle) + "</h2>" +
          '<p class="about-lead">' + esc(c.description) + "</p>" +
          "<p>" + esc(c.aboutSecond) + "</p>" +
        "</div>" +
        '<div class="about-side" data-reveal>' +
          c.rows.map(r => '<div class="about-row"><span>' + r.n + "</span><div><b>" + esc(r.t) + "</b><p>" + esc(r.d) + "</p></div></div>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function servicesHtml(c) {
    return '<section class="section" id="services" data-section="services">' +
      '<div class="wrap">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Услуги</span><h2>Что мы делаем</h2></div>" +
          "<p>Основные направления. Если вашей задачи нет в списке — напишите, обсудим.</p>" +
        "</div>" +
        '<div class="services-grid">' +
          c.services.map((s, i) =>
            '<article class="service" data-reveal>' +
              '<span class="s-num">' + String(i + 1).padStart(2, "0") + "</span>" +
              "<h3>" + esc(s.title) + "</h3>" +
              "<p>" + esc(s.text) + "</p>" +
              '<a class="s-link" href="' + esc(c.contactHref) + '">Обсудить</a>' +
            "</article>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function galleryHtml(c) {
    return '<section class="section section--soft" id="gallery" data-section="gallery">' +
      '<div class="wrap">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Галерея</span><h2>Работы и детали</h2></div>" +
          "<p>Несколько кадров, которые передают подход. Замените изображения на свои в редакторе.</p>" +
        "</div>" +
        '<div class="gallery">' +
          c.gallery.map(item =>
            '<figure class="shot" data-reveal>' +
              '<img src="' + item.src + '" alt="' + esc(item.alt) + '" loading="lazy">' +
              "<figcaption>" + esc(item.caption) + "</figcaption>" +
            "</figure>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function pricingHtml(c) {
    return '<section class="section" id="pricing" data-section="pricing">' +
      '<div class="wrap">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Стоимость</span><h2>Форматы работы</h2></div>" +
          "<p>Стоимость считаем после обсуждения задачи: объём, сроки и состав работ. Без скрытых доплат.</p>" +
        "</div>" +
        '<div class="price-grid">' +
          c.packages.map(p =>
            '<article class="price' + (p.featured ? " featured" : "") + '" data-reveal>' +
              '<span class="price-note">' + esc(p.note) + "</span>" +
              '<div class="price-name">' + esc(p.name) + "</div>" +
              '<span class="price-value">' + esc(p.price) + "</span>" +
              "<ul>" + p.features.map(f => "<li>" + esc(f) + "</li>").join("") + "</ul>" +
              '<a class="btn' + (p.featured ? "" : " btn-ghost") + '" href="' + esc(c.contactHref) + '">' + esc(p.cta) + "</a>" +
            "</article>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function teamHtml(c) {
    return '<section class="section" id="team" data-section="team">' +
      '<div class="wrap">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Команда</span><h2>Люди, с которыми вы работаете</h2></div>" +
          "<p>Небольшая команда без посредников: вы сразу знаете, кто отвечает за задачу.</p>" +
        "</div>" +
        '<div class="team-grid">' +
          c.team.map(m =>
            '<article class="person" data-reveal>' +
              '<div class="avatar">' + esc(m.initial) + "</div>" +
              "<b>" + esc(m.role) + "</b>" +
              "<p>" + esc(m.text) + "</p>" +
            "</article>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function testimonialsHtml(c) {
    return '<section class="section section--soft" id="testimonials" data-section="testimonials">' +
      '<div class="wrap">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Отзывы</span><h2>Что говорят о процессе</h2></div>" +
          "<p>Замените демонстрационные отзывы на реальные — честные слова убеждают лучше всего.</p>" +
        "</div>" +
        '<div class="quotes">' +
          c.quotes.map(q =>
            '<blockquote class="quote" data-reveal><p>' + esc(q.text) + "</p><span>— " + esc(q.sign) + "</span></blockquote>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function faqHtml(c) {
    return '<section class="section" id="faq" data-section="faq">' +
      '<div class="wrap faq-grid">' +
        '<div class="sec-head" data-reveal>' +
          "<div><span class=\"eyebrow\">Вопросы</span><h2>Частые вопросы</h2></div>" +
          "<p>Если не нашли ответ — напишите, ответим лично.</p>" +
        "</div>" +
        '<div class="faq-list" data-reveal>' +
          c.faq.map((item, i) =>
            '<details class="faq-item"' + (i === 0 ? " open" : "") + ">" +
              "<summary>" + esc(item.q) + "</summary>" +
              "<p>" + esc(item.a) + "</p>" +
            "</details>").join("") +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function ctaHtml(c) {
    return '<section class="cta-section" id="cta" data-section="cta">' +
      '<div class="wrap">' +
        '<div class="cta-band" data-reveal>' +
          "<div><h2>" + esc(c.bandTitle) + "</h2><p>" + esc(c.bandText) + "</p></div>" +
          '<a class="btn btn-invert" href="' + esc(c.contactHref) + '">' + esc(c.bandCta) + "</a>" +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function contactsHtml(c) {
    const addr = c.address
      ? '<li><span>Адрес</span><p>' + esc(c.address) + "</p></li>"
      : "";
    return '<section class="section" id="contacts" data-section="contacts">' +
      '<div class="wrap contact-grid">' +
        '<div data-reveal>' +
          '<span class="eyebrow">Контакты</span>' +
          "<h2>Свяжитесь удобным способом</h2>" +
          '<p class="lead">Напишите или позвоните — ответим на вопросы и предложим следующий шаг.</p>' +
          '<ul class="contact-list">' +
            '<li><span>Телефон</span><a href="' + esc(c.phoneHref) + '">' + esc(c.phone) + "</a></li>" +
            '<li><span>Почта</span><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a></li>" +
            addr +
            '<li><span>Ответ</span><p>В течение рабочего дня</p></li>' +
          "</ul>" +
        "</div>" +
        '<div class="form-card" data-reveal>' +
          '<form data-demo-form novalidate>' +
            '<label>Имя<input type="text" name="name" placeholder="Как к вам обращаться" autocomplete="name" required></label>' +
            '<label>Телефон или почта<input type="text" name="contact" placeholder="Как с вами связаться" autocomplete="tel" required></label>' +
            '<label>Задача<textarea name="message" rows="3" placeholder="Коротко о том, что нужно"></textarea></label>' +
            '<button class="btn" type="submit">Отправить заявку</button>' +
            '<p class="form-note">Демо-форма: сообщения не отправляются. Подключите обработчик заявок на сайте.</p>' +
            '<p class="form-ok" hidden>Спасибо! Это демонстрация — заявка не отправлена.</p>' +
          "</form>" +
        "</div>" +
      "</div>" +
    "</section>";
  }

  function footerHtml(c) {
    const nav = c.navItems.map(item => '<a href="#' + item.id + '">' + esc(item.label) + "</a>").join("") +
      (c.hasContacts ? '<a href="#contacts">Контакты</a>' : "");
    const address = c.address ? "<span>" + esc(c.address) + "</span>" : "";
    return '<footer class="site-foot">' +
      '<div class="wrap">' +
        '<div class="foot-top">' +
          '<div class="foot-brand">' +
            '<a class="logo" href="#top"><span class="logo-mark">' + esc(c.logoLetter) + '</span><span class="logo-text">' + esc(c.name) + "</span></a>" +
            "<p>" + esc(c.industry.label) + (c.city ? " · " + esc(c.city) : "") + ". " + esc(c.heroFacts[0] || "") + "</p>" +
          "</div>" +
          '<div class="foot-nav" aria-label="Навигация в подвале">' + nav + "</div>" +
          '<div class="foot-contacts">' +
            '<a href="' + esc(c.phoneHref) + '">' + esc(c.phone) + "</a>" +
            '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>" +
            address +
          "</div>" +
        "</div>" +
        '<div class="foot-bottom">' +
          "<span>© <span id=\"year\">" + c.year + "</span> " + esc(c.name) + ". Все права защищены.</span>" +
          "<span>" + esc(c.industry.label) + "</span>" +
        "</div>" +
      "</div>" +
    "</footer>";
  }

  const BUILDERS = {
    about: aboutHtml,
    services: servicesHtml,
    gallery: galleryHtml,
    pricing: pricingHtml,
    team: teamHtml,
    testimonials: testimonialsHtml,
    faq: faqHtml,
    cta: ctaHtml,
    contacts: contactsHtml
  };

  function sectionHtml(type, c) {
    const builder = BUILDERS[type];
    return builder ? builder(c) : "";
  }

  function applyAiContent(c, ai) {
    if (!ai || typeof ai !== "object") return c;
    const pick = function (v, max) {
      return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
    };
    const heroTitle = pick(ai.heroTitle, 100);
    if (heroTitle) c.heroTitle = heroTitle;
    const heroLead = pick(ai.heroLead, 280);
    if (heroLead) c.heroLead = heroLead;
    const aboutTitle = pick(ai.aboutTitle, 100);
    if (aboutTitle) c.aboutTitle = aboutTitle;
    const aboutText = pick(ai.aboutText, 440);
    if (aboutText) c.aboutSecond = aboutText;
    if (Array.isArray(ai.services)) {
      const services = ai.services
        .map(function (s) { return { title: pick(s && s.title, 70), text: pick(s && s.text, 220) }; })
        .filter(function (s) { return s.title && s.text; })
        .slice(0, 6);
      if (services.length) c.services = services;
    }
    if (Array.isArray(ai.faq)) {
      const faq = ai.faq
        .map(function (f) { return { q: pick(f && f.q, 160), a: pick(f && f.a, 360) }; })
        .filter(function (f) { return f.q && f.a; })
        .slice(0, 5);
      if (faq.length) c.faq = faq;
    }
    return c;
  }

  function generateSite(brief, design, ai) {
    brief = brief || {};
    const d = resolveDesign(brief, design);
    const theme = SB.getTheme(d.themeId);
    const c = SB.buildContent(brief, d);
    applyAiContent(c, ai);
    const vars = SB.styleVars(theme, themeOverrides(d));
    const order = c.sections.slice();
    const contactIndex = order.indexOf("contacts");
    if (contactIndex === -1) order.push("cta");
    else order.splice(contactIndex, 0, "cta");
    const body = order.map(type => sectionHtml(type, c)).join("");
    const meta = String(brief.description || c.heroLead || "").replace(/\s+/g, " ").trim().slice(0, 170);
    return "<!DOCTYPE html>\n" +
      '<html lang="ru">\n<head>\n' +
      '<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      "<title>" + esc(c.name) + " — " + esc(c.industry.label) + "</title>\n" +
      '<meta name="description" content="' + esc(meta) + '">\n' +
      '<style id="sb-vars">:root{' + vars + "}</style>\n" +
      '<style id="sb-base">' + SB.SITE_CSS + "</style>\n" +
      "</head>\n" +
      '<body data-motion="' + esc(d.motion) + '" data-hero="' + esc(d.hero) + '" data-theme="' + esc(d.themeId) + '">\n' +
      headerHtml(c) + "\n" +
      "<main>\n" + heroHtml(c) + "\n" + body + "\n</main>\n" +
      footerHtml(c) + "\n" +
      "<script>" + SB.SITE_JS + "</script>\n" +
      "</body>\n</html>";
  }

  function buildSection(type, brief, design) {
    const d = resolveDesign(brief, design);
    const c = SB.buildContent(brief, d);
    return sectionHtml(type, c);
  }

  SB.resolveDesign = resolveDesign;
  SB.generateSite = generateSite;
  SB.buildSection = buildSection;
})();
