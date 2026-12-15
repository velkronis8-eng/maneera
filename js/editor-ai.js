(function () {
  const SB = window.SB = window.SB || {};
  const $ = id => document.getElementById(id);

  const INTRO = "Привет. Я демо-ИИ СайтМастера. Могу добавить или убрать раздел, сменить тему и акцент, поправить заголовок, первый экран и анимации, изменить текст выделенного элемента. Кликните по элементу в превью и напишите, что с ним сделать. Свободные формулировки сможет обработать настоящий ИИ — подключите его в настройках.";

  let ctx = null;
  let busy = false;

  function toast(message) {
    if (ctx) ctx.toast(message);
  }

  function scrollChat() {
    const chat = $("chat");
    chat.scrollTop = chat.scrollHeight;
  }

  function render() {
    const chat = $("chat");
    chat.innerHTML = "";
    ctx.state.chat.forEach(message => {
      const bubble = document.createElement("div");
      bubble.className = "msg " + (message.role === "user" ? "user" : "bot");
      bubble.textContent = message.text;
      chat.appendChild(bubble);
    });
    scrollChat();
  }

  function persistChat() {
    if (!ctx.state.project) return;
    ctx.state.chat = ctx.state.chat.slice(-40);
    ctx.state.project.chat = ctx.state.chat;
    ctx.queueSave();
  }

  function push(role, text) {
    ctx.state.chat.push({ role: role, text: String(text || ""), at: new Date().toISOString() });
    persistChat();
    render();
  }

  function removeTyping() {
    const typing = document.querySelector(".msg[data-typing]");
    if (typing) typing.remove();
  }

  function showTyping() {
    removeTyping();
    const bubble = document.createElement("div");
    bubble.className = "msg bot";
    bubble.dataset.typing = "1";
    bubble.textContent = "Думаю…";
    $("chat").appendChild(bubble);
    scrollChat();
  }

  function setBusy(value) {
    busy = value;
    const button = $("aiForm").querySelector(".ai-send");
    if (button) button.disabled = value;
    const refButton = $("applyRefBtn");
    if (refButton) refButton.disabled = value;
  }

  function applyResult(result) {
    const state = ctx.state;
    let changed = false;
    if (result.designPatch) {
      Object.keys(result.designPatch).forEach(key => {
        state.design[key] = result.designPatch[key];
        changed = true;
      });
    }
    if (result.changed && result.html && result.html !== state.html) {
      ctx.setHtml(result.html, { history: true });
    } else if (changed) {
      ctx.saveProject();
    }
    if (SB.EditorStyle) SB.EditorStyle.render();
    ctx.updateTitleSub();
    ctx.refreshAIStatus();
  }

  async function sendPrompt(text) {
    const prompt = String(text || "").trim();
    if (!prompt || busy || !ctx.state.project) return;
    push("user", prompt);
    $("aiInput").value = "";
    $("aiInput").style.height = "auto";
    setBusy(true);
    showTyping();
    try {
      const fresh = await ctx.syncNow();
      const result = await SB.AI.edit({
        html: fresh || ctx.state.html,
        prompt: prompt,
        selected: ctx.state.selection,
        brief: ctx.state.project.brief,
        design: ctx.state.design
      });
      removeTyping();
      push("bot", result.message || "Готово. Проверьте результат на странице.");
      applyResult(result);
    } catch (error) {
      removeTyping();
      const note = (SB.AI.apiReady && SB.AI.apiReady())
        ? (error.message || "API не ответил.") + "\n\nМожно отключить API в настройках и продолжить в демо-режиме."
        : (error.message || "Не получилось выполнить правку.");
      push("bot", note);
    } finally {
      setBusy(false);
      $("aiInput").focus();
    }
  }

  async function applyReference() {
    if (busy || !ctx.state.project) return;
    const reference = $("refInput").value.trim();
    if (!reference) {
      toast("Добавьте ссылку или описание стиля");
      $("refInput").focus();
      return;
    }
    ctx.state.project.brief.reference = reference;
    ctx.queueSave();
    push("user", "Референс: " + reference);
    setBusy(true);
    showTyping();
    try {
      const fresh = await ctx.syncNow();
      const result = await SB.AI.applyReference({
        html: fresh || ctx.state.html,
        reference: reference,
        brief: ctx.state.project.brief,
        design: ctx.state.design
      });
      removeTyping();
      push("bot", result.message || "Стиль по референсу применён.");
      applyResult(result);
      toast("Стиль обновлён");
    } catch (error) {
      removeTyping();
      push("bot", error.message || "Не получилось применить референс.");
    } finally {
      setBusy(false);
    }
  }

  function open() {
    if (!ctx) return;
    if (!ctx.state.chat.length) {
      ctx.state.chat = [{ role: "bot", text: INTRO }];
    }
    render();
    $("aiInput").value = "";
    $("aiInput").style.height = "auto";
    setBusy(false);
  }

  function init(internals) {
    ctx = internals;

    $("aiForm").addEventListener("submit", event => {
      event.preventDefault();
      sendPrompt($("aiInput").value);
    });

    $("aiInput").addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendPrompt($("aiInput").value);
      }
    });

    $("aiInput").addEventListener("input", () => {
      const field = $("aiInput");
      field.style.height = "auto";
      field.style.height = Math.min(110, field.scrollHeight) + "px";
    });

    $("aiChips").addEventListener("click", event => {
      const chip = event.target.closest("[data-prompt]");
      if (chip) sendPrompt(chip.dataset.prompt);
      else if (event.target.closest(".ai-chips")) {
        // no-op
      }
    });

    $("applyRefBtn").addEventListener("click", applyReference);
  }

  SB.EditorAI = {
    init: init,
    open: open,
    sendPrompt: sendPrompt,
    applyReference: applyReference
  };
})();
