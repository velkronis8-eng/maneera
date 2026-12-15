(function () {
  const SB = window.SB = window.SB || {};
  const $ = id => document.getElementById(id);

  let ctx = null;
  let info = null;

  const NAMES = {
    H1: "Главный заголовок", H2: "Заголовок раздела", H3: "Подзаголовок", H4: "Заголовок",
    P: "Текст", A: "Ссылка", BUTTON: "Кнопка", IMG: "Изображение", SECTION: "Секция",
    HEADER: "Шапка", FOOTER: "Подвал", NAV: "Навигация", DIV: "Блок", SPAN: "Строка",
    UL: "Список", OL: "Список", LI: "Пункт списка", FORM: "Форма", INPUT: "Поле формы",
    TEXTAREA: "Поле формы", LABEL: "Подпись", FIGURE: "Карточка галереи", FIGCAPTION: "Подпись",
    BLOCKQUOTE: "Цитата", DETAILS: "Вопрос", SUMMARY: "Вопрос", ARTICLE: "Карточка",
    BODY: "Страница", MAIN: "Контент", STRONG: "Акцент", EM: "Акцент"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function toast(message) {
    if (ctx) ctx.toast(message);
  }

  function currentPath() {
    return info ? info.path : null;
  }

  function sendEdit(type, payload) {
    if (!info) return;
    ctx.send(Object.assign({ type: type, path: info.path }, payload || {}));
  }

  function normalizeHex(value) {
    let v = String(value || "").trim();
    if (!v) return "";
    if (v[0] !== "#") v = "#" + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) {
      v = "#" + v.slice(1).split("").map(ch => ch + ch).join("");
    }
    return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
  }

  function renderSections(html, active) {
    const list = $("sectionList");
    if (!list) return;
    const doc = SB.docs.parse(html);
    const nodes = Array.prototype.slice.call(doc.querySelectorAll("[data-section]"));
    const items = nodes.filter(node => node.getAttribute("data-section") !== "cta");
    const labels = {};
    SB.SECTIONS.forEach(meta => { labels[meta.id] = meta.label; });
    let out = "";
    items.forEach((node, index) => {
      const id = node.getAttribute("data-section");
      const label = id === "hero" ? "Первый экран" : (labels[id] || id);
      out += '<button type="button" class="section-item' + (id === active ? " is-on" : "") + '" data-section="' + esc(id) + '">' +
        '<span class="s-dot"></span>' +
        "<span>" + esc(label) + "</span>" +
        '<span class="s-idx">' + String(index + 1).padStart(2, "0") + "</span>" +
      "</button>";
    });
    list.innerHTML = out || '<div class="section-empty">В этом сайте нет секций.</div>';

    const present = items.map(n => n.getAttribute("data-section"));
    const menu = $("addSectionMenu");
    const available = SB.SECTIONS.filter(meta => present.indexOf(meta.id) === -1);
    let menuHtml = "";
    if (available.length) {
      available.forEach(meta => {
        menuHtml += '<button type="button" data-add="' + meta.id + '">' + esc(meta.label) + "</button>";
      });
    } else {
      menuHtml = '<button type="button" disabled>Все разделы уже на странице</button>';
    }
    menu.innerHTML = menuHtml;
  }

  function setActive(id) {
    document.querySelectorAll(".section-item").forEach(item => {
      item.classList.toggle("is-on", item.dataset.section === id);
    });
  }

  function renderCrumb(data) {
    const crumb = $("crumb");
    if (!data.ancestors || !data.ancestors.length) {
      crumb.innerHTML = "";
      return;
    }
    let out = "";
    data.ancestors.forEach((node, i) => {
      if (i) out += "<i>/</i>";
      out += '<button type="button" data-path="' + esc(node.path) + '">' + esc(node.label) + "</button>";
    });
    crumb.innerHTML = out;
  }

  function show(data) {
    if (!data) { clear(); return; }
    info = data;
    $("selEmpty").hidden = true;
    $("selPanel").hidden = false;
    $("selBadge").textContent = data.tag;
    $("selName").textContent = NAMES[data.tag] || data.tag;
    $("selPath").textContent = data.path;
    renderCrumb(data);

    $("textField").hidden = !data.editableText;
    $("propText").value = data.editableText ? data.text : "";

    $("imgBlock").hidden = !data.isImage;
    $("textBlock").hidden = !!data.isImage;
    if (data.isImage) {
      $("propImgPrev").src = data.src || "";
      $("propAlt").value = data.alt || "";
    }

    $("linkBlock").hidden = !data.isLink;
    if (data.isLink) $("propHref").value = data.href || "";

    $("propFontSize").value = data.fontSize || "";
    const weight = $("propWeight");
    weight.value = data.weight && Array.prototype.some.call(weight.options, o => o.value === String(data.weight)) ? String(data.weight) : "";
    $("propColor").value = data.color || "#111111";
    $("propColorHex").value = data.color || "";
    $("propAlign").value = data.align && ["left", "center", "right"].indexOf(data.align) !== -1 ? data.align : "";
    $("propBg").value = data.bg || "#ffffff";
    $("propBgHex").value = data.bg || "";
    $("propRadius").value = data.radius || 0;
    $("propPad").value = data.padding || "";
  }

  function clear() {
    info = null;
    if (!$("selPanel")) return;
    $("selPanel").hidden = true;
    $("selEmpty").hidden = false;
    $("propText").value = "";
  }

  function addSection(type) {
    const state = ctx.state;
    if (!state.project) return;
    $("addSectionMenu").hidden = true;
    ctx.syncNow().then(() => {
      const doc = SB.docs.parse(state.html);
      if (doc.querySelector('[data-section="' + type + '"]')) {
        toast("Этот раздел уже есть");
        return;
      }
      const html = SB.buildSection(type, state.project.brief, state.design);
      if (!html) return;
      const temp = SB.docs.parse(html);
      const node = temp.body.firstElementChild;
      if (!node) return;
      const imported = doc.importNode(node, true);
      let anchor;
      if (type === "contacts") anchor = doc.querySelector("footer.site-foot");
      else anchor = doc.querySelector("#cta") || doc.querySelector("footer.site-foot");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(imported, anchor);
      else (doc.querySelector("main") || doc.body).appendChild(imported);

      const nav = doc.querySelector(".nav");
      const meta = SB.SECTIONS.find(s => s.id === type);
      if (nav && meta && type !== "contacts" && !nav.querySelector('a[href="#' + type + '"]') && nav.querySelectorAll("a").length < 5) {
        const link = doc.createElement("a");
        link.setAttribute("href", "#" + type);
        link.textContent = meta.nav;
        nav.appendChild(link);
      }

      const full = SB.docs.serialize(doc);
      ctx.setHtml(full, { history: true, focusSection: type });
      toast("Раздел «" + (meta ? meta.label : type) + "» добавлен");
    });
  }

  function processImage(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast("Нужен файл изображения");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast("Файл больше 12 МБ — выберите изображение поменьше");
      return;
    }
    const baseName = (file.name || "photo").replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
    const apply = src => {
      if (!info) return;
      info.src = src;
      $("propImgPrev").src = src;
      ctx.send({ type: "setAttr", path: info.path, name: "src", value: src });
      const alt = $("propAlt");
      if (!alt.value) {
        alt.value = baseName;
        ctx.send({ type: "setAttr", path: info.path, name: "alt", value: baseName });
      }
      toast("Фото вставлено");
    };
    const reader = new FileReader();
    reader.onload = () => {
      if (file.type === "image/svg+xml" || file.type === "image/gif") {
        apply(String(reader.result));
        return;
      }
      const image = new Image();
      image.onload = () => {
        const max = 1600;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        if (scale === 1 && file.size < 500 * 1024) {
          apply(String(reader.result));
          return;
        }
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        apply(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => toast("Не удалось прочитать изображение");
      image.src = String(reader.result);
    };
    reader.onerror = () => toast("Не удалось прочитать файл");
    reader.readAsDataURL(file);
  }

  function init(internals) {
    ctx = internals;

    $("sectionList").addEventListener("click", event => {
      const btn = event.target.closest(".section-item");
      if (!btn) return;
      ctx.send({ type: "focusSection", id: btn.dataset.section });
      setActive(btn.dataset.section);
    });

    $("addSectionBtn").addEventListener("click", event => {
      event.stopPropagation();
      const menu = $("addSectionMenu");
      menu.hidden = !menu.hidden;
    });

    $("addSectionMenu").addEventListener("click", event => {
      const btn = event.target.closest("[data-add]");
      if (btn) addSection(btn.dataset.add);
    });

    document.addEventListener("click", event => {
      if (!event.target.closest(".add-section-wrap")) $("addSectionMenu").hidden = true;
    });

    $("crumb").addEventListener("click", event => {
      const btn = event.target.closest("[data-path]");
      if (btn) ctx.send({ type: "selectPath", path: btn.dataset.path });
    });

    $("propText").addEventListener("input", () => {
      if (!info) return;
      info.text = $("propText").value;
      sendEdit("setText", { text: $("propText").value });
    });

    $("propFontSize").addEventListener("input", () => {
      const value = $("propFontSize").value;
      sendEdit("setStyle", { prop: "font-size", value: value ? value + "px" : "" });
    });

    $("propWeight").addEventListener("change", () => {
      sendEdit("setStyle", { prop: "font-weight", value: $("propWeight").value });
    });

    $("propColor").addEventListener("input", () => {
      const value = $("propColor").value;
      $("propColorHex").value = value;
      sendEdit("setStyle", { prop: "color", value: value });
    });

    $("propColorHex").addEventListener("input", () => {
      const value = normalizeHex($("propColorHex").value);
      if (value === null) return;
      if (value) $("propColor").value = value;
      sendEdit("setStyle", { prop: "color", value: value });
    });

    $("propAlign").addEventListener("change", () => {
      sendEdit("setStyle", { prop: "text-align", value: $("propAlign").value });
    });

    $("propBg").addEventListener("input", () => {
      const value = $("propBg").value;
      $("propBgHex").value = value;
      sendEdit("setStyle", { prop: "background-color", value: value });
    });

    $("propBgHex").addEventListener("input", () => {
      const raw = $("propBgHex").value.trim();
      if (!raw) {
        sendEdit("setStyle", { prop: "background-color", value: "" });
        return;
      }
      const value = normalizeHex(raw);
      if (value === null) return;
      $("propBg").value = value;
      sendEdit("setStyle", { prop: "background-color", value: value });
    });

    $("propRadius").addEventListener("input", () => {
      const value = $("propRadius").value;
      sendEdit("setStyle", { prop: "border-radius", value: value ? value + "px" : "" });
    });

    $("propPad").addEventListener("change", () => {
      let value = $("propPad").value.trim();
      if (value && /^\d+(\.\d+)?$/.test(value)) value += "px";
      sendEdit("setStyle", { prop: "padding", value: value });
    });

    $("propHref").addEventListener("change", () => {
      sendEdit("setAttr", { name: "href", value: $("propHref").value.trim() });
    });

    $("propAlt").addEventListener("input", () => {
      sendEdit("setAttr", { name: "alt", value: $("propAlt").value });
    });

    $("btnUploadImg").addEventListener("click", () => $("imgInput").click());
    $("imgInput").addEventListener("change", () => {
      processImage($("imgInput").files && $("imgInput").files[0]);
      $("imgInput").value = "";
    });

    $("btnRemoveImg").addEventListener("click", () => {
      if (!info) return;
      const theme = SB.getTheme(ctx.state.design.themeId);
      const src = SB.artDataUri(theme, SB.hash((ctx.state.project && ctx.state.project.name) || "site"), 3);
      info.src = src;
      $("propImgPrev").src = src;
      ctx.send({ type: "setAttr", path: info.path, name: "src", value: src });
      ctx.send({ type: "setAttr", path: info.path, name: "alt", value: "Абстрактная композиция" });
      $("propAlt").value = "Абстрактная композиция";
      toast("Изображение заменено на плейсхолдер");
    });

    $("actDup").addEventListener("click", () => sendEdit("duplicate"));
    $("actUp").addEventListener("click", () => sendEdit("moveUp"));
    $("actDown").addEventListener("click", () => sendEdit("moveDown"));
    $("actDelete").addEventListener("click", () => {
      if (!info) return;
      if (info.tag === "BODY" || info.tag === "MAIN") {
        toast("Страницу целиком удалить нельзя");
        return;
      }
      ctx.send({ type: "delete", path: info.path });
      clear();
    });

    $("tab-element").addEventListener("dblclick", event => {
      if (event.target.closest(".pfield, .act-btn, button, input, textarea, select")) return;
      if (info) ctx.send({ type: "inlineEdit", path: info.path });
    });
  }

  SB.EditorInspector = {
    init: init,
    show: show,
    clear: clear,
    setActive: setActive,
    renderSections: renderSections,
    addSection: addSection
  };
})();
