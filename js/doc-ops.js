(function () {
  const SB = window.SB = window.SB || {};

  function parse(html) {
    return new DOMParser().parseFromString(String(html || ""), "text/html");
  }

  function serialize(doc) {
    return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
  }

  function nodeAt(doc, path) {
    if (!path) return null;
    const parts = String(path).split("/").filter(Boolean);
    let node = doc.documentElement;
    for (let i = 0; i < parts.length; i++) {
      const idx = Number(parts[i]);
      if (!node || !node.children || !node.children[idx]) return null;
      node = node.children[idx];
    }
    return node;
  }

  function pathOf(node) {
    const parts = [];
    let current = node;
    while (current && current !== current.ownerDocument.documentElement) {
      const parent = current.parentElement;
      if (!parent) break;
      parts.unshift(Array.prototype.indexOf.call(parent.children, current));
      current = parent;
    }
    return parts.join("/");
  }

  function setTheme(doc, themeId, options) {
    options = options || {};
    const theme = SB.getTheme(themeId);
    const style = doc.getElementById("sb-vars");
    if (style) {
      style.textContent = ":root{" + SB.styleVars(theme, options.overrides || {}) + "}";
    }
    if (doc.body) doc.body.setAttribute("data-theme", theme.id);
    if (options.rethemeArt) {
      const seed = options.seed || 1;
      const images = Array.prototype.slice.call(doc.querySelectorAll('img[src^="data:image/svg+xml"]'));
      images.forEach(function (img, i) {
        img.setAttribute("src", SB.artDataUri(theme, seed, i === 0 ? 11 : i + 1));
      });
    }
    return theme;
  }

  function varName(name) {
    return String(name || "").replace(/^--+/, "");
  }

  function getVar(doc, name) {
    const style = doc.getElementById("sb-vars");
    if (!style) return "";
    const n = varName(name);
    const match = style.textContent.match(new RegExp("--" + n + ":([^;}]+)"));
    return match ? match[1].trim() : "";
  }

  function setVar(doc, name, value) {
    const style = doc.getElementById("sb-vars");
    if (!style) return;
    const n = varName(name);
    const re = new RegExp("--" + n + ":([^;}]+)");
    if (re.test(style.textContent)) {
      style.textContent = style.textContent.replace(re, "--" + n + ":" + value);
    } else {
      style.textContent = style.textContent.replace(/}\s*$/, ";" + "--" + n + ":" + value + "}");
    }
  }

  function extraStyle(doc) {
    let style = doc.getElementById("sb-ai-extra");
    if (!style) {
      style = doc.createElement("style");
      style.id = "sb-ai-extra";
      doc.head.appendChild(style);
    }
    return style;
  }

  function contrastInk(hex) {
    const m = String(hex || "").replace("#", "");
    if (m.length !== 6) return "#ffffff";
    const r = parseInt(m.slice(0, 2), 16);
    const g = parseInt(m.slice(2, 4), 16);
    const b = parseInt(m.slice(4, 6), 16);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return lum > 0.62 ? "#141414" : "#ffffff";
  }

  SB.docs = {
    parse: parse,
    serialize: serialize,
    nodeAt: nodeAt,
    pathOf: pathOf,
    setTheme: setTheme,
    getVar: getVar,
    setVar: setVar,
    extraStyle: extraStyle,
    contrastInk: contrastInk
  };
})();
