(function () {
  const SB = window.SB = window.SB || {};
  const $ = id => document.getElementById(id);

  const BRIDGE = `(function () {
  if (window.__sbBridgeLoaded) return;
  window.__sbBridgeLoaded = true;
  var selected = null;
  var editing = null;
  var editOriginal = "";
  var hover = null;

  function post(message) {
    message.source = "sb-frame";
    parent.postMessage(message, "*");
  }
  function pathOf(node) {
    var parts = [];
    var cur = node;
    while (cur && cur !== document.documentElement) {
      var parentNode = cur.parentElement;
      if (!parentNode) break;
      parts.unshift(Array.prototype.indexOf.call(parentNode.children, cur));
      cur = parentNode;
    }
    return parts.join("/");
  }
  function nodeAt(path) {
    if (!path) return null;
    var parts = String(path).split("/");
    var node = document.documentElement;
    for (var i = 0; i < parts.length; i++) {
      if (!node || !node.children) return null;
      node = node.children[Number(parts[i])];
      if (!node) return null;
    }
    return node;
  }
  function hex(color) {
    var m = String(color || "").match(/\\d+/g);
    if (!m || m.length < 3) return "";
    return "#" + m.slice(0, 3).map(function (n) {
      var v = Math.max(0, Math.min(255, parseInt(n, 10)));
      return ("0" + v.toString(16)).slice(-2);
    }).join("");
  }
  function bgColor(color) {
    if (!color || color === "transparent" || color === "rgba(0, 0, 0, 0)") return "";
    return hex(color);
  }
  function canEdit(el) {
    if (!el) return false;
    var tag = el.tagName;
    if (/^(IMG|INPUT|TEXTAREA|SELECT|VIDEO|IFRAME|SVG|PATH|CIRCLE|RECT)$/i.test(tag)) return false;
    if (!el.textContent || !el.textContent.trim()) return false;
    if (el.children.length === 0) return true;
    return /^(H1|H2|H3|H4|P|SPAN|A|BUTTON|LI|FIGCAPTION|SUMMARY|BLOCKQUOTE|LABEL)$/i.test(tag);
  }
  function info(el) {
    var cs = window.getComputedStyle(el);
    var text = el.textContent ? el.textContent.trim() : "";
    var href = el.getAttribute ? (el.getAttribute("href") || "") : "";
    var src = el.getAttribute ? (el.getAttribute("src") || "") : "";
    var alt = el.getAttribute ? (el.getAttribute("alt") || "") : "";
    var ancestors = [];
    var n = el;
    while (n && n !== document.documentElement && ancestors.length < 5) {
      ancestors.unshift({
        tag: n.tagName.toLowerCase(),
        path: pathOf(n),
        label: n.tagName.toLowerCase() + (n.getAttribute("data-section") ? "[" + n.getAttribute("data-section") + "]" : "")
      });
      n = n.parentElement;
    }
    var pad = el.style.padding;
    if (!pad) pad = Math.round(parseFloat(cs.paddingTop) || 0) + "px";
    return {
      path: pathOf(el),
      tag: el.tagName,
      text: text.slice(0, 3000),
      editableText: canEdit(el),
      isImage: el.tagName === "IMG",
      isLink: el.tagName === "A",
      href: href,
      src: src,
      alt: alt,
      fontSize: Math.round(parseFloat(cs.fontSize) || 0),
      weight: cs.fontWeight,
      color: hex(cs.color),
      bg: bgColor(cs.backgroundColor),
      radius: Math.round(parseFloat(cs.borderRadius) || 0),
      padding: pad,
      align: cs.textAlign,
      ancestors: ancestors
    };
  }
  function select(el) {
    if (!el) return;
    if (editing && editing !== el) finishEdit(false);
    if (selected) selected.classList.remove("sb-selected");
    selected = el;
    selected.classList.add("sb-selected");
    post({ type: "selected", info: info(el) });
  }
  function clearSelection() {
    if (editing) finishEdit(false);
    if (selected) selected.classList.remove("sb-selected");
    selected = null;
    post({ type: "cleared" });
  }
  function dirty() {
    post({ type: "dirty" });
  }
  function cleanHtml() {
    var clone = document.documentElement.cloneNode(true);
    clone.querySelectorAll(".sb-selected, .sb-hover, .sb-editing").forEach(function (el) {
      el.classList.remove("sb-selected");
      el.classList.remove("sb-hover");
      el.classList.remove("sb-editing");
      if (el.getAttribute("class") === "") el.removeAttribute("class");
    });
    clone.querySelectorAll("[contenteditable]").forEach(function (el) {
      el.removeAttribute("contenteditable");
    });
    var css = clone.querySelector("#sb-editor-css");
    if (css) css.remove();
    var script = clone.querySelector("#sb-editor-bridge");
    if (script) script.remove();
    return "<!DOCTYPE html>\\n" + clone.outerHTML;
  }
  function structure() {
    post({ type: "structure", html: cleanHtml() });
    if (selected) post({ type: "selected", info: info(selected) });
    else post({ type: "cleared" });
  }
  function beginEdit(el) {
    if (!canEdit(el)) return;
    editing = el;
    editOriginal = el.innerHTML;
    el.setAttribute("contenteditable", "true");
    el.classList.add("sb-editing");
    el.focus();
    try {
      var range = document.createRange();
      range.selectNodeContents(el);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* ignore */ }
    select(el);
    el.addEventListener("blur", function onBlur() {
      el.removeEventListener("blur", onBlur);
      if (editing === el) finishEdit(false);
    });
  }
  function finishEdit(restore) {
    if (!editing) return;
    var el = editing;
    editing = null;
    el.removeAttribute("contenteditable");
    el.classList.remove("sb-editing");
    if (restore) el.innerHTML = editOriginal;
    if (selected === el) post({ type: "selected", info: info(el) });
    if (!restore) dirty();
  }

  document.addEventListener("click", function (event) {
    if (editing && editing.contains(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    var el = event.target.closest("img,a,button,section,header,footer,nav,form,article,h1,h2,h3,h4,p,li,ul,ol,figure,figcaption,blockquote,details,summary,div,span,label,input,textarea");
    if (!el || el === document.documentElement) el = document.body;
    select(el);
  }, true);

  document.addEventListener("dblclick", function (event) {
    event.preventDefault();
    event.stopPropagation();
    var target = event.target.closest("h1,h2,h3,h4,p,span,a,button,li,figcaption,summary,blockquote,label");
    if (target && canEdit(target)) {
      select(target);
      beginEdit(target);
    }
  }, true);

  document.addEventListener("submit", function (event) { event.preventDefault(); }, true);

  document.addEventListener("pointerover", function (event) {
    if (editing) return;
    var el = event.target.closest("section,header,footer,nav,article,div,p,h1,h2,h3,h4,img,a,button,figure,form");
    if (hover && hover !== el) {
      hover.classList.remove("sb-hover");
      hover = null;
    }
    if (el && el !== selected && el !== document.documentElement) {
      el.classList.add("sb-hover");
      hover = el;
    }
  }, true);

  document.addEventListener("keydown", function (event) {
    if (editing) {
      if (event.key === "Escape") {
        event.preventDefault();
        finishEdit(true);
      } else if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        finishEdit(false);
      }
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      post({ type: event.shiftKey ? "redoRequest" : "undoRequest" });
    }
  }, true);

  var scrollPending = false;
  function postActive() {
    if (scrollPending) return;
    scrollPending = true;
    requestAnimationFrame(function () {
      scrollPending = false;
      var sections = document.querySelectorAll("[data-section]");
      var active = "";
      for (var i = 0; i < sections.length; i++) {
        var rect = sections[i].getBoundingClientRect();
        if (rect.top <= 150 && rect.bottom > 150) {
          active = sections[i].getAttribute("data-section");
          break;
        }
      }
      if (active) post({ type: "active", id: active });
    });
  }
  window.addEventListener("scroll", postActive, { passive: true });

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || data.source !== "sb-parent") return;
    var el;
    if (data.type === "getHtml") {
      post({ type: "html", reqId: data.reqId, html: cleanHtml(), scrollY: window.scrollY });
    } else if (data.type === "selectPath") {
      el = nodeAt(data.path);
      if (el) select(el); else clearSelection();
    } else if (data.type === "clearSelection") {
      clearSelection();
    } else if (data.type === "setText") {
      el = nodeAt(data.path);
      if (el) { el.textContent = data.text; dirty(); }
    } else if (data.type === "setStyle") {
      el = nodeAt(data.path);
      if (el) {
        if (data.value === "") el.style.removeProperty(data.prop);
        else el.style.setProperty(data.prop, data.value);
        dirty();
      }
    } else if (data.type === "setAttr") {
      el = nodeAt(data.path);
      if (el) {
        if (data.value === "") el.removeAttribute(data.name);
        else el.setAttribute(data.name, data.value);
        dirty();
      }
    } else if (data.type === "duplicate") {
      el = nodeAt(data.path);
      if (!el || !el.parentNode || el === document.body || el === document.documentElement) return;
      var clone = el.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach(function (child) { child.removeAttribute("id"); });
      clone.classList.remove("sb-selected", "sb-hover", "sb-editing");
      el.parentNode.insertBefore(clone, el.nextSibling);
      select(clone);
      structure();
    } else if (data.type === "moveUp" || data.type === "moveDown") {
      el = nodeAt(data.path);
      if (!el || !el.parentNode) return;
      var sibling = data.type === "moveUp" ? el.previousElementSibling : el.nextElementSibling;
      if (!sibling) return;
      if (data.type === "moveUp") el.parentNode.insertBefore(el, sibling);
      else el.parentNode.insertBefore(sibling, el);
      select(el);
      structure();
    } else if (data.type === "delete") {
      el = nodeAt(data.path);
      if (!el || !el.parentNode || el === document.body || el === document.documentElement) return;
      var parentNode = el.parentNode;
      el.remove();
      selected = null;
      post({ type: "cleared" });
      structure();
    } else if (data.type === "inlineEdit") {
      el = nodeAt(data.path);
      if (el && canEdit(el)) beginEdit(el);
    } else if (data.type === "scrollToSection") {
      var section = document.querySelector('[data-section="' + data.id + '"]');
      if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
        select(section);
      }
    } else if (data.type === "focusSection") {
      var target = document.querySelector('[data-section="' + data.id + '"]');
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        select(target);
      }
    } else if (data.type === "scrollTo") {
      window.scrollTo(0, Number(data.y) || 0);
    }
  });

  post({ type: "ready" });
  setTimeout(postActive, 120);
})();`;

  const state = {
    project: null,
    html: "",
    design: {},
    selection: null,
    activeSection: "",
    ready: false,
    undo: [],
    redo: [],
    pending: new Map(),
    iframe: null,
    scrollY: 0,
    pendingSelection: null,
    pendingScroll: 0,
    pendingFocus: null,
    syncTimer: null,
    saveTimer: null,
    lastSnap: 0,
    chat: []
  };

  function toast(message) {
    if (SB.App && SB.App.toast) SB.App.toast(message);
  }

  function send(message) {
    if (!state.iframe || !state.iframe.contentWindow) return;
    message.source = "sb-parent";
    state.iframe.contentWindow.postMessage(message, "*");
  }

  function withBridge(html) {
    const css = '<style id="sb-editor-css">' +
      '.sb-hover{outline:2px dashed rgba(255,90,43,.65)!important;outline-offset:2px!important;cursor:pointer!important}' +
      '.sb-selected{outline:2px solid #ff5a2b!important;outline-offset:2px!important}' +
      '.sb-editing{outline:2px solid #ff5a2b!important;outline-offset:2px!important;background:rgba(255,90,43,.05)!important;cursor:text!important}' +
      '</style>';
    const script = '<script id="sb-editor-bridge">' + BRIDGE + "<" + "/script>";
    if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, css + script + "</body>");
    return html + css + script;
  }

  function requestHtml() {
    if (!state.ready) return Promise.resolve({ html: state.html, scrollY: state.scrollY });
    return new Promise(resolve => {
      const id = "r" + Date.now() + Math.random().toString(36).slice(2, 6);
      const timer = setTimeout(() => {
        state.pending.delete(id);
        resolve({ html: state.html, scrollY: state.scrollY });
      }, 2500);
      state.pending.set(id, { resolve: resolve, timer: timer });
      send({ type: "getHtml", reqId: id });
    });
  }

  function syncNow() {
    return requestHtml().then(result => {
      if (result && result.html && result.html !== state.html) {
        state.html = result.html;
        state.project.html = result.html;
        queueSave();
      }
      if (result && typeof result.scrollY === "number") state.scrollY = result.scrollY;
      return state.html;
    });
  }

  function queueSave() {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(saveProject, 450);
  }

  function saveProject() {
    if (!state.project) return;
    state.project.html = state.html;
    state.project.design = state.design;
    try {
      const saved = SB.Store.save(state.project);
      if (saved) {
        state.project.updatedAt = saved.updatedAt;
        state.project.createdAt = saved.createdAt || state.project.createdAt;
      }
    } catch (e) {
      toast(e.message || "Не удалось сохранить проект");
    }
  }

  function pushUndo(html) {
    if (!html) return;
    if (state.undo[state.undo.length - 1] === html) return;
    state.undo.push(html);
    if (state.undo.length > 50) state.undo.shift();
    state.redo = [];
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    $("undoBtn").disabled = state.undo.length === 0;
    $("redoBtn").disabled = state.redo.length === 0;
  }

  function onDirty() {
    const now = Date.now();
    if (now - state.lastSnap > 1500) {
      pushUndo(state.html);
      state.lastSnap = now;
    }
    clearTimeout(state.syncTimer);
    state.syncTimer = setTimeout(() => { syncNow(); }, 260);
  }

  function onStructure(message) {
    if (message.html && message.html !== state.html) {
      pushUndo(state.html);
      state.html = message.html;
      state.project.html = message.html;
      state.lastSnap = Date.now();
      queueSave();
      renderSections();
    }
  }

  function loadPreview() {
    state.ready = false;
    state.iframe.srcdoc = withBridge(state.html);
  }

  function onReady() {
    state.ready = true;
    updateCanvasSize();
    if (state.pendingScroll) {
      send({ type: "scrollTo", y: state.pendingScroll });
    }
    if (state.pendingSelection) {
      const path = state.pendingSelection;
      state.pendingSelection = null;
      send({ type: "selectPath", path: path });
    }
    if (state.pendingFocus) {
      const id = state.pendingFocus;
      state.pendingFocus = null;
      send({ type: "focusSection", id: id });
    }
    refreshAIStatus();
  }

  function refreshBaseCss() {
    try {
      if (!state.html || !SB.SITE_CSS) return;
      const doc = SB.docs.parse(state.html);
      const style = doc.getElementById("sb-base");
      if (!style) return;
      const current = String(style.textContent || "").trim();
      if (current === String(SB.SITE_CSS).trim()) return;
      style.textContent = SB.SITE_CSS;
      state.html = SB.docs.serialize(doc);
    } catch (e) {}
  }

  function designFromHtml(html) {
    if (!html) return;
    const doc = SB.docs.parse(html);
    const fallback = SB.getTheme(state.design.themeId);
    const bg = (SB.docs.getVar(doc, "bg") || "").toLowerCase();
    const byBg = SB.THEMES.find(item => String(item.bg).toLowerCase() === bg);
    const theme = SB.getTheme(doc.body.getAttribute("data-theme") || (byBg ? byBg.id : fallback.id));
    const accent = (SB.docs.getVar(doc, "accent") || "").toLowerCase();
    const radius = parseInt(SB.docs.getVar(doc, "r"), 10);
    state.design = {
      themeId: theme.id,
      accent: accent && accent !== String(theme.accent).toLowerCase() ? accent : "",
      radius: isNaN(radius) || radius === theme.radius ? null : radius,
      hero: doc.body.getAttribute("data-hero") || "a",
      motion: doc.body.getAttribute("data-motion") || "soft"
    };
    if (state.project) state.project.design = state.design;
    if (SB.EditorStyle) SB.EditorStyle.render();
    updateTitleSub();
  }

  function setHtml(html, options) {
    if (!html || html === state.html) {
      if (options && options.history) pushUndo(state.html);
      return;
    }
    options = options || {};
    if (options.history !== false) pushUndo(state.html);
    state.pendingSelection = options.keepSelection && state.selection ? state.selection.path : null;
    state.pendingScroll = state.scrollY;
    state.pendingFocus = options.focusSection || null;
    state.html = html;
    if (state.project) state.project.html = html;
    state.selection = null;
    designFromHtml(html);
    if (SB.EditorInspector) SB.EditorInspector.clear();
    queueSave();
    loadPreview();
    renderSections();
    updateHistoryButtons();
  }

  async function undo() {
    await syncNow();
    if (!state.undo.length) return;
    state.redo.push(state.html);
    const html = state.undo.pop();
    setHtml(html, { history: false });
    updateHistoryButtons();
  }

  async function redo() {
    await syncNow();
    if (!state.redo.length) return;
    state.undo.push(state.html);
    const html = state.redo.pop();
    setHtml(html, { history: false });
    updateHistoryButtons();
  }

  function renderSections() {
    if (SB.EditorInspector) SB.EditorInspector.renderSections(state.html, state.activeSection);
  }

  function refreshAIStatus() {
    const chip = $("aiStatus");
    const s = SB.AI.status();
    chip.textContent = s.label;
    chip.title = s.note;
    chip.classList.toggle("api", s.mode === "api");
  }

  function switchTab(name) {
    document.querySelectorAll(".ed-tabs button").forEach(btn => {
      btn.classList.toggle("is-on", btn.dataset.tab === name);
      btn.setAttribute("aria-selected", btn.dataset.tab === name ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach(panel => {
      panel.classList.toggle("is-on", panel.id === "tab-" + name);
    });
  }

  function updateCanvasSize() {
    if (!state.iframe) return;
    const width = Math.round(state.iframe.getBoundingClientRect().width);
    $("canvasSize").textContent = width + " px";
  }

  function updateDevice(device) {
    const wrap = $("deviceWrap");
    wrap.dataset.device = device;
    document.querySelectorAll(".devices button").forEach(btn => {
      btn.classList.toggle("is-on", btn.dataset.device === device);
    });
    requestAnimationFrame(updateCanvasSize);
  }

  function slugify(value) {
    const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
    const out = String(value || "").toLowerCase().split("").map(ch => map[ch] !== undefined ? map[ch] : ch).join("");
    return out.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 44) || "project";
  }

  async function exportHtml() {
    await syncNow();
    const blob = new Blob([state.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-" + slugify(state.project ? state.project.name : "project") + ".html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast("HTML-файл сохранён");
  }

  function updateTitleSub() {
    if (!state.project) return;
    const theme = SB.getTheme(state.design.themeId);
    let sections = 0;
    try {
      sections = SB.docs.parse(state.html).querySelectorAll('[data-section]:not([data-section="cta"])').length;
    } catch (e) {
      sections = 0;
    }
    $("projectSub").textContent = theme.name + " · " + (sections || (state.project.brief && state.project.brief.sections ? state.project.brief.sections.length : 0)) + " разд.";
  }

  function open(project) {
    state.project = project;
    state.html = project.html || "";
    refreshBaseCss();
    const t = SB.getTheme((project.design && project.design.themeId) || project.themeId || "minimal");
    state.design = Object.assign({
      themeId: t.id,
      accent: "",
      radius: null,
      hero: "a",
      motion: "soft"
    }, project.design || {});
    designFromHtml(state.html);
    // Если проект сохранился с обрезанным HTML (например, от старой версии генерации) — пересобираем из анкеты.
    if (state.html && !/<\/html>/i.test(state.html)) {
      try {
        const rebuilt = SB.generateSite(project.brief || {}, state.design);
        if (rebuilt && /<\/html>/i.test(rebuilt)) {
          state.html = rebuilt;
          project.html = rebuilt;
          designFromHtml(state.html);
        }
      } catch (e) { /* ignore */ }
    }
    state.selection = null;
    state.activeSection = "";
    state.undo = [];
    state.redo = [];
    state.ready = false;
    state.scrollY = 0;
    state.pendingSelection = null;
    state.pendingScroll = 0;
    state.pendingFocus = null;
    state.lastSnap = 0;
    state.chat = Array.isArray(project.chat) && project.chat.length ? project.chat : [];
    $("projectTitle").value = project.name || "";
    $("refInput").value = (project.brief && project.brief.reference) || "";
    $("deviceWrap").dataset.device = "desktop";
    updateDevice("desktop");
    updateTitleSub();
    updateHistoryButtons();
    if (SB.EditorInspector) SB.EditorInspector.clear();
    if (SB.EditorStyle) SB.EditorStyle.open();
    if (SB.EditorAI) SB.EditorAI.open();
    renderSections();
    refreshAIStatus();
    switchTab("element");
    loadPreview();
  }

  function close() {
    const project = state.project;
    clearTimeout(state.syncTimer);
    clearTimeout(state.saveTimer);
    syncNow().finally(() => {
      if (state.project === project) saveProject();
    });
  }

  function init() {
    state.iframe = $("preview");

    window.addEventListener("message", event => {
      const message = event.data;
      if (!message || message.source !== "sb-frame") return;
      if (message.type === "html") {
        const pending = state.pending.get(message.reqId);
        if (pending) {
          clearTimeout(pending.timer);
          state.pending.delete(message.reqId);
          if (typeof message.scrollY === "number") state.scrollY = message.scrollY;
          pending.resolve(message);
        }
        if (typeof message.scrollY === "number") state.scrollY = message.scrollY;
      } else if (message.type === "ready") {
        onReady();
      } else if (message.type === "selected") {
        state.selection = message.info;
        if (SB.EditorInspector) SB.EditorInspector.show(message.info);
      } else if (message.type === "cleared") {
        state.selection = null;
        if (SB.EditorInspector) SB.EditorInspector.clear();
      } else if (message.type === "dirty") {
        onDirty();
      } else if (message.type === "structure") {
        onStructure(message);
      } else if (message.type === "active") {
        state.activeSection = message.id;
        if (SB.EditorInspector) SB.EditorInspector.setActive(message.id);
      } else if (message.type === "undoRequest") {
        undo();
      } else if (message.type === "redoRequest") {
        redo();
      }
    });

    document.querySelectorAll(".ed-tabs button").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".devices button").forEach(btn => {
      btn.addEventListener("click", () => updateDevice(btn.dataset.device));
    });

    $("backBtn").addEventListener("click", () => {
      if (SB.App) SB.App.goHome();
      else close();
    });
    $("exportBtn").addEventListener("click", exportHtml);
    $("undoBtn").addEventListener("click", undo);
    $("redoBtn").addEventListener("click", redo);

    $("projectTitle").addEventListener("input", () => {
      if (!state.project) return;
      state.project.name = $("projectTitle").value;
      queueSave();
    });
    $("projectTitle").addEventListener("blur", saveProject);

    if (window.ResizeObserver) {
      new ResizeObserver(() => updateCanvasSize()).observe(state.iframe);
    }
    window.addEventListener("resize", () => requestAnimationFrame(updateCanvasSize));

    $("canvasArea").addEventListener("click", event => {
      if (event.target === $("canvasArea") || event.target.closest(".canvas-top")) {
        state.selection = null;
        send({ type: "clearSelection" });
        if (SB.EditorInspector) SB.EditorInspector.clear();
      }
    });

    document.addEventListener("keydown", event => {
      if ($("screenEditor").hidden) return;
      const target = event.target;
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable;
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "z" && !typing) {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      } else if (mod && event.key.toLowerCase() === "y" && !typing) {
        event.preventDefault();
        redo();
      } else if (event.key === "Escape" && !typing && state.selection) {
        state.selection = null;
        send({ type: "clearSelection" });
        if (SB.EditorInspector) SB.EditorInspector.clear();
      }
    });

    window.addEventListener("beforeunload", () => {
      if (state.project) saveProject();
    });

    const internals = {
      state: state,
      send: send,
      syncNow: syncNow,
      setHtml: setHtml,
      queueSave: queueSave,
      saveProject: saveProject,
      toast: toast,
      updateTitleSub: updateTitleSub,
      renderSections: renderSections,
      refreshAIStatus: refreshAIStatus
    };

    if (SB.EditorInspector) SB.EditorInspector.init(internals);
    if (SB.EditorStyle) SB.EditorStyle.init(internals);
    if (SB.EditorAI) SB.EditorAI.init(internals);
  }

  SB.Editor = {
    init: init,
    open: open,
    close: close,
    refreshAIStatus: refreshAIStatus,
    syncNow: syncNow,
    state: state
  };
})();
