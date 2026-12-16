(function () {
  const SB = window.SB = window.SB || {};
  const PROJECTS_KEY = "saitmaster.projects.v1";
  const SETTINGS_KEY = "saitmaster.settings.v1";

  const memory = { projects: null, settings: null };

  function read(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadProjects() {
    if (memory.projects) return memory.projects;
    const data = read(PROJECTS_KEY, []);
    memory.projects = Array.isArray(data) ? data : [];
    return memory.projects;
  }

  function persistProjects() {
    const ok = write(PROJECTS_KEY, loadProjects());
    if (!ok) {
      const err = new Error("Не удалось сохранить: возможно, в браузере закончилось место. Попробуйте уменьшить фото или удалить старый проект.");
      err.code = "STORAGE";
      throw err;
    }
  }

  function uid() {
    return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function list() {
    return loadProjects().slice().sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  function get(id) {
    return loadProjects().find(p => p.id === id) || null;
  }

  function save(project) {
    const projects = loadProjects();
    const now = new Date().toISOString();
    let target = project.id ? projects.find(p => p.id === project.id) : null;
    if (!target) {
      target = {
        id: project.id || uid(),
        createdAt: now
      };
      projects.push(target);
    }
    Object.keys(project).forEach(key => {
      if (key !== "createdAt") target[key] = project[key];
    });
    target.id = target.id || uid();
    target.updatedAt = now;
    persistProjects();
    return target;
  }

  function remove(id) {
    const projects = loadProjects();
    const idx = projects.findIndex(p => p.id === id);
    if (idx === -1) return false;
    projects.splice(idx, 1);
    persistProjects();
    return true;
  }

  function defaultSettings() {
    return {
      provider: "proxyapi",
      baseUrl: "",
      model: "",
      key: "",
      clientId: "",
      clientSecret: "",
      folderId: "",
      proxyUrl: "",
      enabled: false
    };
  }

  function getSettings() {
    if (memory.settings) return Object.assign({}, memory.settings);
    const stored = read(SETTINGS_KEY, null);
    memory.settings = Object.assign(defaultSettings(), stored || {});
    return Object.assign({}, memory.settings);
  }

  function saveSettings(settings) {
    memory.settings = Object.assign(defaultSettings(), settings || {});
    write(SETTINGS_KEY, memory.settings);
    return Object.assign({}, memory.settings);
  }

  SB.Store = {
    list: list,
    get: get,
    save: save,
    remove: remove,
    uid: uid,
    getSettings: getSettings,
    saveSettings: saveSettings
  };
})();
