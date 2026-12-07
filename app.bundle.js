(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // ../../PersonalDashboard/assets/js/utils/fileUtils.js
  var fileUtils_exports = {};
  __export(fileUtils_exports, {
    base64ToBlob: () => base64ToBlob,
    blobToBase64: () => blobToBase64,
    formatFileSize: () => formatFileSize,
    getFileKind: () => getFileKind
  });
  function formatFileSize(bytes) {
    if (!bytes && bytes !== 0) return "\u2014";
    const units = ["\u0628\u0627\u06CC\u062A", "\u06A9\u06CC\u0644\u0648\u0628\u0627\u06CC\u062A", "\u0645\u06AF\u0627\u0628\u0627\u06CC\u062A", "\u06AF\u06CC\u06AF\u0627\u0628\u0627\u06CC\u062A"];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex += 1;
    }
    return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
  }
  function getFileKind(mimeType, fileName = "") {
    const ext = (fileName.split(".").pop() || "").toLowerCase();
    if (mimeType && mimeType.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return "image";
    if (mimeType && mimeType === "application/pdf" || ext === "pdf") return "pdf";
    if (["doc", "docx"].includes(ext) || (mimeType || "").includes("word")) return "doc";
    if (["xls", "xlsx"].includes(ext) || (mimeType || "").includes("sheet")) return "sheet";
    return "other";
  }
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("\u062E\u0637\u0627 \u062F\u0631 \u062E\u0648\u0627\u0646\u062F\u0646 \u0641\u0627\u06CC\u0644"));
      reader.readAsDataURL(blob);
    });
  }
  async function base64ToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return res.blob();
  }
  var init_fileUtils = __esm({
    "../../PersonalDashboard/assets/js/utils/fileUtils.js"() {
    }
  });

  // ../../PersonalDashboard/assets/js/router.js
  var routeTable = {};
  var defaultRoute = "dashboard";
  var contentEl = null;
  var onRouteChangeCallback = null;
  function registerRoutes(routes, { container: container2, fallback = "dashboard", onRouteChange } = {}) {
    routeTable = routes;
    defaultRoute = fallback;
    contentEl = container2;
    onRouteChangeCallback = onRouteChange;
    window.addEventListener("hashchange", handleRouteChange);
  }
  function parseHash() {
    const hash = window.location.hash || "";
    const match = hash.match(/^#\/([a-zA-Z0-9_-]+)(?:\?(.*))?$/);
    if (!match) return { routeName: defaultRoute, query: {} };
    const routeName = match[1];
    const query = {};
    if (match[2]) {
      const params = new URLSearchParams(match[2]);
      params.forEach((value, key) => {
        query[key] = value;
      });
    }
    return { routeName, query };
  }
  async function handleRouteChange() {
    const { routeName, query } = parseHash();
    const routeModule = routeTable[routeName] || routeTable[defaultRoute];
    const resolvedName = routeTable[routeName] ? routeName : defaultRoute;
    if (!contentEl) return;
    contentEl.innerHTML = '<div class="loading-placeholder">\u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC...</div>';
    try {
      await routeModule.render(contentEl, query);
    } catch (err) {
      console.error("\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0635\u0641\u062D\u0647:", err);
      contentEl.innerHTML = `
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-alert"></use></svg>
        <p>\u062F\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0627\u06CC\u0646 \u0628\u062E\u0634 \u062E\u0637\u0627\u06CC\u06CC \u0631\u062E \u062F\u0627\u062F.</p>
        <p class="text-sm text-muted">${err && err.message ? err.message : ""}</p>
      </div>`;
    }
    if (typeof onRouteChangeCallback === "function") {
      onRouteChangeCallback(resolvedName);
    }
  }
  function startRouter() {
    if (!window.location.hash) {
      window.location.hash = `#/${defaultRoute}`;
    }
    handleRouteChange();
  }
  function navigateTo(routeName, query) {
    let hash = `#/${routeName}`;
    if (query && Object.keys(query).length) {
      const params = new URLSearchParams(query);
      hash += `?${params.toString()}`;
    }
    if (window.location.hash === hash) {
      handleRouteChange();
    } else {
      window.location.hash = hash;
    }
  }

  // ../../PersonalDashboard/assets/js/utils/toast.js
  var container = null;
  function getContainer() {
    if (!container) {
      container = document.getElementById("toastContainer");
    }
    return container;
  }
  function showToast(message, type = "info", duration = 3500) {
    const host = getContainer();
    if (!host) {
      console.warn("[toast]", type, message);
      return;
    }
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.textContent = message;
    host.appendChild(el);
    window.setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      window.setTimeout(() => el.remove(), 220);
    }, duration);
  }
  function showError(message) {
    showToast(message, "error", 5e3);
  }
  function showSuccess(message) {
    showToast(message, "success", 3e3);
  }

  // ../../PersonalDashboard/assets/js/db.js
  var DB_NAME = "PersonalDashboardDB";
  var DB_VERSION = 2;
  var STORES = {
    TASKS: "tasks",
    DOMAINS: "domains",
    CONTACTS: "contacts",
    RELATION_TYPES: "relationTypes",
    IDEAS: "ideas",
    NOTES: "notes",
    EVENTS: "events",
    NOTE_CATEGORIES: "noteCategories",
    SETTINGS: "settings",
    META: "meta",
    ARCHIVE_CATEGORIES: "archiveCategories",
    ARCHIVE_FILES: "archiveFiles"
  };
  var dbPromise = null;
  function openRequest() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("\u0645\u0631\u0648\u0631\u06AF\u0631 \u0634\u0645\u0627 \u0627\u0632 IndexedDB \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0646\u0645\u06CC\u200C\u06A9\u0646\u062F. \u0644\u0637\u0641\u0627\u064B \u0627\u0632 \u06CC\u06A9 \u0645\u0631\u0648\u0631\u06AF\u0631 \u0628\u0647\u200C\u0631\u0648\u0632 \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u06A9\u0646\u06CC\u062F."));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORES.TASKS)) {
          const s = db.createObjectStore(STORES.TASKS, { keyPath: "id" });
          s.createIndex("byDomain", "domainId");
          s.createIndex("byStatus", "status");
          s.createIndex("byPriority", "priority");
          s.createIndex("byDueDate", "dueDateISO");
          s.createIndex("byCreatedDate", "createdDateISO");
        }
        if (!db.objectStoreNames.contains(STORES.DOMAINS)) {
          db.createObjectStore(STORES.DOMAINS, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.CONTACTS)) {
          const s = db.createObjectStore(STORES.CONTACTS, { keyPath: "id" });
          s.createIndex("byReferrer", "referrerId");
          s.createIndex("byRelationType", "relationTypeId");
          s.createIndex("byLastName", "lastName");
          s.createIndex("byOrganization", "organization");
        }
        if (!db.objectStoreNames.contains(STORES.RELATION_TYPES)) {
          db.createObjectStore(STORES.RELATION_TYPES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.IDEAS)) {
          const s = db.createObjectStore(STORES.IDEAS, { keyPath: "id" });
          s.createIndex("byDomain", "domainId");
          s.createIndex("byStatus", "status");
        }
        if (!db.objectStoreNames.contains(STORES.NOTES)) {
          const s = db.createObjectStore(STORES.NOTES, { keyPath: "id" });
          s.createIndex("byCategory", "categoryId");
          s.createIndex("byPinned", "isPinned");
          s.createIndex("byEssential", "isEssential");
        }
        if (!db.objectStoreNames.contains(STORES.NOTE_CATEGORIES)) {
          db.createObjectStore(STORES.NOTE_CATEGORIES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.EVENTS)) {
          const s = db.createObjectStore(STORES.EVENTS, { keyPath: "id" });
          s.createIndex("byDate", "dateISO");
          s.createIndex("byType", "type");
          s.createIndex("byLinkedTask", "linkedTaskId");
          s.createIndex("byLinkedContact", "linkedContactId");
        }
        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(STORES.META)) {
          db.createObjectStore(STORES.META, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(STORES.ARCHIVE_CATEGORIES)) {
          db.createObjectStore(STORES.ARCHIVE_CATEGORIES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.ARCHIVE_FILES)) {
          const s = db.createObjectStore(STORES.ARCHIVE_FILES, { keyPath: "id" });
          s.createIndex("byCategory", "categoryId");
          s.createIndex("byDate", "dateISO");
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u0645\u062D\u0644\u06CC"));
      req.onblocked = () => reject(new Error("\u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u062A\u0648\u0633\u0637 \u0646\u0633\u062E\u0647 \u062F\u06CC\u06AF\u0631\u06CC \u0627\u0632 \u0633\u0627\u0645\u0627\u0646\u0647 \u0642\u0641\u0644 \u0634\u062F\u0647 \u0627\u0633\u062A. \u0644\u0637\u0641\u0627\u064B \u0633\u0627\u06CC\u0631 \u0628\u0631\u06AF\u0647\u200C\u0647\u0627\u06CC \u0628\u0627\u0632 \u0633\u0627\u0645\u0627\u0646\u0647 \u0631\u0627 \u0628\u0628\u0646\u062F\u06CC\u062F."));
    });
  }
  function getDb() {
    if (!dbPromise) {
      dbPromise = openRequest();
    }
    return dbPromise;
  }
  function tx(storeName, mode) {
    return getDb().then((db) => db.transaction(storeName, mode).objectStore(storeName));
  }
  async function dbAdd(storeName, value) {
    const store = await tx(storeName, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.add(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function dbPut(storeName, value) {
    const store = await tx(storeName, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(value);
      req.onsuccess = () => resolve(value);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u0628\u0647\u200C\u0631\u0648\u0632\u0631\u0633\u0627\u0646\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function dbGet(storeName, key) {
    const store = await tx(storeName, "readonly");
    return new Promise((resolve, reject) => {
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u062E\u0648\u0627\u0646\u062F\u0646 \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function dbGetAll(storeName) {
    const store = await tx(storeName, "readonly");
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u062E\u0648\u0627\u0646\u062F\u0646 \u0641\u0647\u0631\u0633\u062A \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function dbDelete(storeName, key) {
    const store = await tx(storeName, "readwrite");
    return new Promise((resolve, reject) => {
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function exportAllData() {
    var _a;
    const { blobToBase64: blobToBase642 } = await Promise.resolve().then(() => (init_fileUtils(), fileUtils_exports));
    const data = {};
    for (const storeName of Object.values(STORES)) {
      data[storeName] = await dbGetAll(storeName);
    }
    if ((_a = data[STORES.ARCHIVE_FILES]) == null ? void 0 : _a.length) {
      data[STORES.ARCHIVE_FILES] = await Promise.all(data[STORES.ARCHIVE_FILES].map(async (item) => {
        if (item.fileBlob instanceof Blob) {
          const base64 = await blobToBase642(item.fileBlob);
          const { fileBlob, ...rest } = item;
          return { ...rest, fileBlobBase64: base64 };
        }
        return item;
      }));
    }
    data.__meta = {
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      dbVersion: DB_VERSION,
      appName: "PersonalManagementDashboard"
    };
    return data;
  }
  async function importAllData(data) {
    var _a;
    const { base64ToBlob: base64ToBlob2 } = await Promise.resolve().then(() => (init_fileUtils(), fileUtils_exports));
    const db = await getDb();
    const storeNames = Object.values(STORES).filter((s) => data[s] !== void 0);
    if ((_a = data[STORES.ARCHIVE_FILES]) == null ? void 0 : _a.length) {
      data[STORES.ARCHIVE_FILES] = await Promise.all(data[STORES.ARCHIVE_FILES].map(async (item) => {
        if (item.fileBlobBase64) {
          const blob = await base64ToBlob2(item.fileBlobBase64);
          const { fileBlobBase64, ...rest } = item;
          return { ...rest, fileBlob: blob };
        }
        return item;
      }));
    }
    const transaction = db.transaction(storeNames, "readwrite");
    for (const storeName of storeNames) {
      const store = transaction.objectStore(storeName);
      store.clear();
      for (const item of data[storeName]) {
        store.put(item);
      }
    }
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }
  async function clearAllData() {
    const db = await getDb();
    const storeNames = Object.values(STORES);
    const transaction = db.transaction(storeNames, "readwrite");
    storeNames.forEach((storeName) => transaction.objectStore(storeName).clear());
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error || new Error("\u062E\u0637\u0627 \u062F\u0631 \u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0627\u0637\u0644\u0627\u0639\u0627\u062A"));
    });
  }

  // ../../PersonalDashboard/assets/js/utils/uuid.js
  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  // ../../PersonalDashboard/assets/js/seed.js
  var DEFAULT_DOMAINS = [
    { name: "\u0634\u062E\u0635\u06CC", color: "#14b8a6" },
    { name: "\u062F\u0627\u0646\u0634\u06AF\u0627\u0647", color: "#6366f1" },
    { name: "\u0647\u0644\u0627\u0644 \u0627\u062D\u0645\u0631", color: "#e5484d" },
    { name: "\u06A9\u0627\u0631\u06CC", color: "#f5a524" },
    { name: "\u0645\u0627\u0644\u06CC", color: "#22c55e" },
    { name: "\u0622\u0645\u0648\u0632\u0634\u06CC", color: "#0ea5e9" },
    { name: "\u0633\u0627\u06CC\u0631 \u0645\u0648\u0627\u0631\u062F", color: "#6b7280" }
  ];
  var DEFAULT_RELATION_TYPES = [
    "\u062F\u0648\u0633\u062A",
    "\u0647\u0645\u06A9\u0627\u0631",
    "\u0645\u062F\u06CC\u0631",
    "\u0627\u0633\u062A\u0627\u062F",
    "\u0647\u0645\u06A9\u0627\u0631 \u0633\u0627\u0632\u0645\u0627\u0646\u06CC",
    "\u0627\u0631\u062A\u0628\u0627\u0637 \u06A9\u0627\u0631\u06CC",
    "\u0622\u0634\u0646\u0627\u06CC \u0634\u062E\u0635\u06CC",
    "\u0633\u0627\u06CC\u0631 \u0645\u0648\u0627\u0631\u062F"
  ];
  var DEFAULT_NOTE_CATEGORIES = ["\u0631\u0648\u0632\u0627\u0646\u0647", "\u0636\u0631\u0648\u0631\u06CC", "\u06A9\u0627\u0631\u06CC", "\u0634\u062E\u0635\u06CC", "\u0633\u0627\u06CC\u0631 \u0645\u0648\u0627\u0631\u062F"];
  var DEFAULT_ARCHIVE_CATEGORIES = ["\u0633\u0648\u0627\u0628\u0642 \u062F\u0627\u0646\u0634\u06AF\u0627\u0647\u06CC", "\u06A9\u0627\u0631\u067E\u0648\u0634\u0647", "\u06AF\u0648\u0627\u0647\u06CC\u0646\u0627\u0645\u0647\u200C\u0647\u0627", "\u0645\u062F\u0627\u0631\u06A9 \u0647\u0648\u06CC\u062A\u06CC", "\u0633\u0627\u06CC\u0631"];
  async function ensureSeedData() {
    const metaRow = await dbGet(STORES.META, "app");
    if (!metaRow) {
      let order = 0;
      for (const d of DEFAULT_DOMAINS) {
        await dbAdd(STORES.DOMAINS, { id: generateId(), name: d.name, color: d.color, isDefault: true, order: order++ });
      }
      order = 0;
      for (const title of DEFAULT_RELATION_TYPES) {
        await dbAdd(STORES.RELATION_TYPES, { id: generateId(), title, isDefault: true, order: order++ });
      }
      order = 0;
      for (const title of DEFAULT_NOTE_CATEGORIES) {
        await dbAdd(STORES.NOTE_CATEGORIES, { id: generateId(), title, isDefault: true, order: order++ });
      }
      await dbAdd(STORES.SETTINGS, {
        key: "app",
        passwordEnabled: false,
        passwordHash: null,
        displayPrefs: { theme: "light", density: "normal" },
        reminderPrefs: { enabled: true, defaultLeadMinutes: 60 }
      });
      await dbAdd(STORES.META, { key: "app", schemaVersion: 1, seededAt: (/* @__PURE__ */ new Date()).toISOString() });
    }
    const existingArchiveCategories = await dbGetAll(STORES.ARCHIVE_CATEGORIES);
    if (!existingArchiveCategories.length) {
      let order = 0;
      for (const title of DEFAULT_ARCHIVE_CATEGORIES) {
        await dbAdd(STORES.ARCHIVE_CATEGORIES, { id: generateId(), title, isDefault: true, order: order++ });
      }
    }
  }
  function byOrder(a, b) {
    var _a, _b;
    return ((_a = a.order) != null ? _a : 999) - ((_b = b.order) != null ? _b : 999);
  }
  async function getDomains() {
    const items = await dbGetAll(STORES.DOMAINS);
    return items.sort(byOrder);
  }
  async function getRelationTypes() {
    const items = await dbGetAll(STORES.RELATION_TYPES);
    return items.sort(byOrder);
  }
  async function getNoteCategories() {
    const items = await dbGetAll(STORES.NOTE_CATEGORIES);
    return items.sort(byOrder);
  }
  async function getArchiveCategories() {
    const items = await dbGetAll(STORES.ARCHIVE_CATEGORIES);
    return items.sort(byOrder);
  }
  async function getSettings() {
    return dbGet(STORES.SETTINGS, "app");
  }
  async function addDomain(name) {
    const trimmed = (name || "").trim();
    if (!trimmed) throw new Error("\u0646\u0627\u0645 \u062D\u0648\u0632\u0647 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getDomains();
    if (existing.some((d) => d.name === trimmed)) {
      throw new Error("\u0627\u06CC\u0646 \u062D\u0648\u0632\u0647 \u0642\u0628\u0644\u0627\u064B \u062A\u0639\u0631\u06CC\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A");
    }
    const palette = ["#14b8a6", "#6366f1", "#f5a524", "#22c55e", "#0ea5e9", "#e5484d", "#8b5cf6"];
    const color = palette[existing.length % palette.length];
    const maxOrder = existing.reduce((m, d) => {
      var _a;
      return Math.max(m, (_a = d.order) != null ? _a : 0);
    }, 0);
    const domain = { id: generateId(), name: trimmed, color, isDefault: false, order: maxOrder + 1 };
    await dbAdd(STORES.DOMAINS, domain);
    return domain;
  }
  async function addRelationType(title) {
    const trimmed = (title || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getRelationTypes();
    if (existing.some((r) => r.title === trimmed)) {
      throw new Error("\u0627\u06CC\u0646 \u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637 \u0642\u0628\u0644\u0627\u064B \u062A\u0639\u0631\u06CC\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A");
    }
    const maxOrder = existing.reduce((m, r) => {
      var _a;
      return Math.max(m, (_a = r.order) != null ? _a : 0);
    }, 0);
    const item = { id: generateId(), title: trimmed, isDefault: false, order: maxOrder + 1 };
    await dbAdd(STORES.RELATION_TYPES, item);
    return item;
  }
  async function addNoteCategory(title) {
    const trimmed = (title || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getNoteCategories();
    if (existing.some((r) => r.title === trimmed)) {
      throw new Error("\u0627\u06CC\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0642\u0628\u0644\u0627\u064B \u062A\u0639\u0631\u06CC\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A");
    }
    const maxOrder = existing.reduce((m, r) => {
      var _a;
      return Math.max(m, (_a = r.order) != null ? _a : 0);
    }, 0);
    const item = { id: generateId(), title: trimmed, isDefault: false, order: maxOrder + 1 };
    await dbAdd(STORES.NOTE_CATEGORIES, item);
    return item;
  }
  async function updateDomain(id, newName) {
    const trimmed = (newName || "").trim();
    if (!trimmed) throw new Error("\u0646\u0627\u0645 \u062D\u0648\u0632\u0647 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getDomains();
    if (existing.some((d) => d.id !== id && d.name === trimmed)) throw new Error("\u062D\u0648\u0632\u0647\u200C\u0627\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0646\u0627\u0645 \u0642\u0628\u0644\u0627\u064B \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F");
    const domain = existing.find((d) => d.id === id);
    if (!domain) throw new Error("\u062D\u0648\u0632\u0647 \u0645\u0648\u0631\u062F\u0646\u0638\u0631 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F");
    await dbPut(STORES.DOMAINS, { ...domain, name: trimmed });
  }
  async function deleteDomain(id) {
    await dbDelete(STORES.DOMAINS, id);
    const tasks = await dbGetAll(STORES.TASKS);
    for (const t of tasks) {
      if (t.domainId === id) await dbPut(STORES.TASKS, { ...t, domainId: null });
    }
    const ideas = await dbGetAll(STORES.IDEAS);
    for (const i of ideas) {
      if (i.domainId === id) await dbPut(STORES.IDEAS, { ...i, domainId: null });
    }
  }
  async function updateRelationType(id, newTitle) {
    const trimmed = (newTitle || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getRelationTypes();
    if (existing.some((r) => r.id !== id && r.title === trimmed)) throw new Error("\u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0639\u0646\u0648\u0627\u0646 \u0642\u0628\u0644\u0627\u064B \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F");
    const item = existing.find((r) => r.id === id);
    if (!item) throw new Error("\u0645\u0648\u0631\u062F \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F");
    await dbPut(STORES.RELATION_TYPES, { ...item, title: trimmed });
  }
  async function deleteRelationType(id) {
    await dbDelete(STORES.RELATION_TYPES, id);
    const contacts = await dbGetAll(STORES.CONTACTS);
    for (const c of contacts) {
      if (c.relationTypeId === id) await dbPut(STORES.CONTACTS, { ...c, relationTypeId: null });
    }
  }
  async function updateNoteCategory(id, newTitle) {
    const trimmed = (newTitle || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getNoteCategories();
    if (existing.some((r) => r.id !== id && r.title === trimmed)) throw new Error("\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0639\u0646\u0648\u0627\u0646 \u0642\u0628\u0644\u0627\u064B \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F");
    const item = existing.find((r) => r.id === id);
    if (!item) throw new Error("\u0645\u0648\u0631\u062F \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F");
    await dbPut(STORES.NOTE_CATEGORIES, { ...item, title: trimmed });
  }
  async function deleteNoteCategory(id) {
    await dbDelete(STORES.NOTE_CATEGORIES, id);
    const notes = await dbGetAll(STORES.NOTES);
    for (const n of notes) {
      if (n.categoryId === id) await dbPut(STORES.NOTES, { ...n, categoryId: null });
    }
  }
  async function addArchiveCategory(title) {
    const trimmed = (title || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getArchiveCategories();
    if (existing.some((r) => r.title === trimmed)) {
      throw new Error("\u0627\u06CC\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0642\u0628\u0644\u0627\u064B \u062A\u0639\u0631\u06CC\u0641 \u0634\u062F\u0647 \u0627\u0633\u062A");
    }
    const maxOrder = existing.reduce((m, r) => {
      var _a;
      return Math.max(m, (_a = r.order) != null ? _a : 0);
    }, 0);
    const item = { id: generateId(), title: trimmed, isDefault: false, order: maxOrder + 1 };
    await dbAdd(STORES.ARCHIVE_CATEGORIES, item);
    return item;
  }
  async function updateArchiveCategory(id, newTitle) {
    const trimmed = (newTitle || "").trim();
    if (!trimmed) throw new Error("\u0639\u0646\u0648\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F");
    const existing = await getArchiveCategories();
    if (existing.some((r) => r.id !== id && r.title === trimmed)) throw new Error("\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0639\u0646\u0648\u0627\u0646 \u0642\u0628\u0644\u0627\u064B \u0648\u062C\u0648\u062F \u062F\u0627\u0631\u062F");
    const item = existing.find((r) => r.id === id);
    if (!item) throw new Error("\u0645\u0648\u0631\u062F \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F");
    await dbPut(STORES.ARCHIVE_CATEGORIES, { ...item, title: trimmed });
  }
  async function deleteArchiveCategory(id) {
    await dbDelete(STORES.ARCHIVE_CATEGORIES, id);
    const files = await dbGetAll(STORES.ARCHIVE_FILES);
    for (const f of files) {
      if (f.categoryId === id) await dbPut(STORES.ARCHIVE_FILES, { ...f, categoryId: null });
    }
  }
  async function cleanupLegacyTestRecords() {
    const tasks = await dbGetAll(STORES.TASKS);
    const testTasks = tasks.filter((t) => t.isTestRecord);
    for (const t of testTasks) {
      await dbDelete(STORES.TASKS, t.id);
    }
    return testTasks.length;
  }

  // ../../PersonalDashboard/assets/js/utils/passwordHash.js
  async function hashPassword(plainText) {
    const data = new TextEncoder().encode(plainText);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function verifyPassword(plainText, storedHash) {
    const computed = await hashPassword(plainText);
    return computed === storedHash;
  }

  // ../../PersonalDashboard/assets/js/modules/dashboard.js
  var dashboard_exports = {};
  __export(dashboard_exports, {
    render: () => render3
  });

  // ../../PersonalDashboard/assets/js/modules/tasks.js
  var tasks_exports = {};
  __export(tasks_exports, {
    PRIORITIES: () => PRIORITIES,
    PRIORITY_CLASS: () => PRIORITY_CLASS,
    isDueToday: () => isDueToday,
    isNearDeadline: () => isNearDeadline,
    isOverdue: () => isOverdue,
    isUpcoming: () => isUpcoming,
    isUrgentImportant: () => isUrgentImportant,
    loadTasks: () => loadTasks,
    render: () => render
  });

  // ../../PersonalDashboard/assets/js/utils/modal.js
  var activeModal = null;
  function openModal({ title, content, size = "md", onClose } = {}) {
    closeActiveModal();
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    const box = document.createElement("div");
    box.className = `modal-box modal-box--${size}`;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    const header = document.createElement("div");
    header.className = "modal-box__header";
    header.innerHTML = `
    <h3>${title || ""}</h3>
    <button type="button" class="icon-btn modal-close-btn" aria-label="\u0628\u0633\u062A\u0646">
      <svg class="icon"><use href="#icon-x"></use></svg>
    </button>
  `;
    const body = document.createElement("div");
    body.className = "modal-box__body";
    if (content instanceof HTMLElement) {
      body.appendChild(content);
    } else if (typeof content === "string") {
      body.innerHTML = content;
    }
    box.appendChild(header);
    box.appendChild(body);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => overlay.classList.add("is-visible"));
    function close() {
      overlay.classList.remove("is-visible");
      document.body.style.overflow = "";
      window.setTimeout(() => overlay.remove(), 180);
      document.removeEventListener("keydown", onKeydown);
      if (activeModal === api) activeModal = null;
      if (typeof onClose === "function") onClose();
    }
    function onKeydown(e) {
      if (e.key === "Escape") close();
    }
    header.querySelector(".modal-close-btn").addEventListener("click", close);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    document.addEventListener("keydown", onKeydown);
    const api = { close, element: box, overlay };
    activeModal = api;
    return api;
  }
  function closeActiveModal() {
    if (activeModal) activeModal.close();
  }

  // ../../PersonalDashboard/assets/js/utils/confirmDialog.js
  function confirmDialog({ title = "\u062A\u0627\u06CC\u06CC\u062F \u0639\u0645\u0644\u06CC\u0627\u062A", message, confirmText = "\u062A\u0627\u06CC\u06CC\u062F", cancelText = "\u0627\u0646\u0635\u0631\u0627\u0641", danger = true } = {}) {
    return new Promise((resolve) => {
      const wrapper = document.createElement("div");
      wrapper.innerHTML = `
      <p class="text-sm" style="margin-bottom:20px">${message || "\u0622\u06CC\u0627 \u0627\u0632 \u0627\u0646\u062C\u0627\u0645 \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F"}</p>
      <div class="flex gap-2" style="justify-content:flex-start">
        <button type="button" class="btn ${danger ? "btn--danger" : "btn--primary"}" id="confirmYesBtn">${confirmText}</button>
        <button type="button" class="btn btn--outline" id="confirmNoBtn">${cancelText}</button>
      </div>
    `;
      let settled = false;
      const modal = openModal({
        title,
        content: wrapper,
        size: "sm",
        onClose: () => {
          if (!settled) {
            settled = true;
            resolve(false);
          }
        }
      });
      wrapper.querySelector("#confirmYesBtn").addEventListener("click", () => {
        settled = true;
        resolve(true);
        modal.close();
      });
      wrapper.querySelector("#confirmNoBtn").addEventListener("click", () => {
        settled = true;
        resolve(false);
        modal.close();
      });
    });
  }

  // ../../PersonalDashboard/assets/js/utils/jalali.js
  var breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  function div(a, b) {
    return ~~(a / b);
  }
  function mod(a, b) {
    return a - ~~(a / b) * b;
  }
  function jalCal(jy) {
    const bl = breaks.length;
    const gy = jy + 621;
    let leapJ = -14;
    let jp = breaks[0];
    let jump = 0;
    if (jy < jp || jy >= breaks[bl - 1]) {
      throw new Error("\u0633\u0627\u0644 \u0634\u0645\u0633\u06CC \u062E\u0627\u0631\u062C \u0627\u0632 \u0628\u0627\u0632\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC\u200C\u0634\u062F\u0647 \u0627\u0633\u062A: " + jy);
    }
    let jm;
    for (let i = 1; i < bl; i += 1) {
      jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    let n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) {
      n = n - jump + div(jump, 33) * 33;
    }
    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy, gm, gd };
  }
  function j2d(jy, jm, jd) {
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function d2j(jdn) {
    const gy = d2g(jdn).gy;
    let jy = gy - 621;
    const r = jalCal(jy);
    const jdn1f = g2d(gy, 3, r.march);
    let k = jdn - jdn1f;
    let jm, jd;
    if (k >= 0) {
      if (k <= 185) {
        jm = 1 + div(k, 31);
        jd = mod(k, 31) + 1;
        return { jy, jm, jd };
      }
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }
    jm = 7 + div(k, 30);
    jd = mod(k, 30) + 1;
    return { jy, jm, jd };
  }
  function toJalali(gy, gm, gd) {
    const j = d2j(g2d(gy, gm, gd));
    return { jy: j.jy, jm: j.jm, jd: j.jd };
  }
  function toGregorian(jy, jm, jd) {
    const g = d2g(j2d(jy, jm, jd));
    return { gy: g.gy, gm: g.gm, gd: g.gd };
  }
  function isLeapJalaaliYear(jy) {
    return jalCal(jy).leap === 0;
  }
  function jalaaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return isLeapJalaaliYear(jy) ? 30 : 29;
  }
  var MONTH_NAMES = ["\u0641\u0631\u0648\u0631\u062F\u06CC\u0646", "\u0627\u0631\u062F\u06CC\u0628\u0647\u0634\u062A", "\u062E\u0631\u062F\u0627\u062F", "\u062A\u06CC\u0631", "\u0645\u0631\u062F\u0627\u062F", "\u0634\u0647\u0631\u06CC\u0648\u0631", "\u0645\u0647\u0631", "\u0622\u0628\u0627\u0646", "\u0622\u0630\u0631", "\u062F\u06CC", "\u0628\u0647\u0645\u0646", "\u0627\u0633\u0641\u0646\u062F"];
  var WEEKDAY_NAMES = ["\u06CC\u06A9\u0634\u0646\u0628\u0647", "\u062F\u0648\u0634\u0646\u0628\u0647", "\u0633\u0647\u200C\u0634\u0646\u0628\u0647", "\u0686\u0647\u0627\u0631\u0634\u0646\u0628\u0647", "\u067E\u0646\u062C\u0634\u0646\u0628\u0647", "\u062C\u0645\u0639\u0647", "\u0634\u0646\u0628\u0647"];
  var WEEKDAY_SHORT = ["\u06CC", "\u062F", "\u0633", "\u0686", "\u067E", "\u062C", "\u0634"];
  function getMonthNames() {
    return MONTH_NAMES.slice();
  }
  function getWeekdayShortNamesSaturdayFirst() {
    return [...WEEKDAY_SHORT.slice(6), ...WEEKDAY_SHORT.slice(0, 6)];
  }
  function getWeekdayNamesSaturdayFirst() {
    return [...WEEKDAY_NAMES.slice(6), ...WEEKDAY_NAMES.slice(0, 6)];
  }
  function jsWeekdayToSaturdayFirstOffset(jsDay) {
    return (jsDay + 1) % 7;
  }
  var PERSIAN_DIGITS = ["\u06F0", "\u06F1", "\u06F2", "\u06F3", "\u06F4", "\u06F5", "\u06F6", "\u06F7", "\u06F8", "\u06F9"];
  function toPersianDigits(input) {
    return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function todayISO() {
    const now = /* @__PURE__ */ new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }
  function todayJalali() {
    const now = /* @__PURE__ */ new Date();
    return toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }
  function isoToJalaliDisplay(iso, withWeekday = false) {
    if (!iso) return "";
    const [gy, gm, gd] = iso.split("-").map(Number);
    if (!gy || !gm || !gd) return "";
    const j = toJalali(gy, gm, gd);
    const text = `${toPersianDigits(j.jy)}/${toPersianDigits(pad2(j.jm))}/${toPersianDigits(pad2(j.jd))}`;
    if (!withWeekday) return text;
    const jdn = g2d(gy, gm, gd);
    const weekday = WEEKDAY_NAMES[mod(jdn + 1, 7)];
    return `${weekday} ${text}`;
  }
  function isoToJalaliLong(iso) {
    if (!iso) return "";
    const [gy, gm, gd] = iso.split("-").map(Number);
    if (!gy || !gm || !gd) return "";
    const j = toJalali(gy, gm, gd);
    return `${toPersianDigits(j.jd)} ${MONTH_NAMES[j.jm - 1]} ${toPersianDigits(j.jy)}`;
  }
  function jalaliToISO(jy, jm, jd) {
    const g = toGregorian(Number(jy), Number(jm), Number(jd));
    return `${g.gy}-${pad2(g.gm)}-${pad2(g.gd)}`;
  }
  function calculateAge(birthIso) {
    if (!birthIso) return null;
    const [by, bm, bd] = birthIso.split("-").map(Number);
    if (!by || !bm || !bd) return null;
    const today = /* @__PURE__ */ new Date();
    let age = today.getFullYear() - by;
    const hasHadBirthdayThisYear = today.getMonth() + 1 > bm || today.getMonth() + 1 === bm && today.getDate() >= bd;
    if (!hasHadBirthdayThisYear) age -= 1;
    return age >= 0 ? age : null;
  }
  function compareIsoDates(isoA, isoB) {
    if (!isoA && !isoB) return 0;
    if (!isoA) return -1;
    if (!isoB) return 1;
    return isoA.localeCompare(isoB);
  }
  function isPastDate(iso) {
    if (!iso) return false;
    return compareIsoDates(iso, todayISO()) < 0;
  }
  function isTodayDate(iso) {
    return iso === todayISO();
  }

  // ../../PersonalDashboard/assets/js/utils/jalaliDatePicker.js
  var openPopup = null;
  function closeOpenPopup() {
    if (openPopup) {
      openPopup.remove();
      openPopup = null;
      document.removeEventListener("mousedown", onDocMouseDown, true);
    }
  }
  function onDocMouseDown(e) {
    var _a;
    if (openPopup && !openPopup.contains(e.target) && ((_a = e.target.dataset) == null ? void 0 : _a.jdpTrigger) !== "true") {
      closeOpenPopup();
    }
  }
  function createJalaliDateField({ id, label, initialISO = "", required = false, allowClear = true } = {}) {
    let currentISO = initialISO || "";
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    wrapper.innerHTML = `
    ${label ? `<label for="${id}">${label}${required ? " *" : ""}</label>` : ""}
    <div class="date-field">
      <input type="text" id="${id}" readonly data-jdp-trigger="true" placeholder="\u0627\u0646\u062A\u062E\u0627\u0628 \u062A\u0627\u0631\u06CC\u062E" autocomplete="off">
      <svg class="icon icon--sm date-field__icon" data-jdp-trigger="true"><use href="#icon-calendar"></use></svg>
    </div>
  `;
    const input = wrapper.querySelector("input");
    function refreshInputText() {
      if (!currentISO) {
        input.value = "";
        return;
      }
      const [gy, gm, gd] = currentISO.split("-").map(Number);
      const j = toJalali(gy, gm, gd);
      input.value = `${toPersianDigits(j.jy)}/${toPersianDigits(String(j.jm).padStart(2, "0"))}/${toPersianDigits(String(j.jd).padStart(2, "0"))}`;
    }
    refreshInputText();
    function setValue(iso) {
      currentISO = iso || "";
      refreshInputText();
    }
    function getValue() {
      return currentISO;
    }
    function openPicker() {
      closeOpenPopup();
      let baseJ;
      if (currentISO) {
        const [gy, gm, gd] = currentISO.split("-").map(Number);
        baseJ = toJalali(gy, gm, gd);
      } else {
        baseJ = todayJalali();
      }
      let viewYear = baseJ.jy;
      let viewMonth = baseJ.jm;
      const pop = document.createElement("div");
      pop.className = "date-popup card";
      document.body.appendChild(pop);
      positionPopup(pop, input);
      openPopup = pop;
      document.addEventListener("mousedown", onDocMouseDown, true);
      function draw() {
        const monthNames = getMonthNames();
        const weekdayShort = getWeekdayShortNamesSaturdayFirst();
        const len = jalaaliMonthLength(viewYear, viewMonth);
        const firstDayGregorian = toGregorian(viewYear, viewMonth, 1);
        const firstDayDate = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);
        const startOffset = jsWeekdayToSaturdayFirstOffset(firstDayDate.getDay());
        let cells = "";
        for (let i = 0; i < startOffset; i += 1) cells += '<span class="date-popup__day date-popup__day--empty"></span>';
        for (let d = 1; d <= len; d += 1) {
          const iso = jalaliToISO(viewYear, viewMonth, d);
          const isToday = iso === todayISO();
          const isSelected = iso === currentISO;
          cells += `<button type="button" class="date-popup__day${isToday ? " is-today" : ""}${isSelected ? " is-selected" : ""}" data-iso="${iso}">${toPersianDigits(d)}</button>`;
        }
        pop.innerHTML = `
        <div class="date-popup__header">
          <button type="button" class="icon-btn" data-nav="prev"><svg class="icon icon--sm"><use href="#icon-chevron-right"></use></svg></button>
          <span class="date-popup__title">${monthNames[viewMonth - 1]} ${toPersianDigits(viewYear)}</span>
          <button type="button" class="icon-btn" data-nav="next"><svg class="icon icon--sm"><use href="#icon-chevron-left"></use></svg></button>
        </div>
        <div class="date-popup__weekdays">
          ${weekdayShort.map((w) => `<span>${w}</span>`).join("")}
        </div>
        <div class="date-popup__grid">${cells}</div>
        <div class="date-popup__footer">
          <button type="button" class="btn btn--sm btn--outline" data-action="today">\u0627\u0645\u0631\u0648\u0632</button>
          ${allowClear ? '<button type="button" class="btn btn--sm btn--outline" data-action="clear">\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646</button>' : ""}
        </div>
      `;
        pop.querySelector('[data-nav="prev"]').addEventListener("click", () => {
          viewMonth -= 1;
          if (viewMonth < 1) {
            viewMonth = 12;
            viewYear -= 1;
          }
          draw();
        });
        pop.querySelector('[data-nav="next"]').addEventListener("click", () => {
          viewMonth += 1;
          if (viewMonth > 12) {
            viewMonth = 1;
            viewYear += 1;
          }
          draw();
        });
        pop.querySelectorAll(".date-popup__day:not(.date-popup__day--empty)").forEach((btn) => {
          btn.addEventListener("click", () => {
            setValue(btn.dataset.iso);
            input.dispatchEvent(new Event("change"));
            closeOpenPopup();
          });
        });
        pop.querySelector('[data-action="today"]').addEventListener("click", () => {
          setValue(todayISO());
          input.dispatchEvent(new Event("change"));
          closeOpenPopup();
        });
        const clearBtn = pop.querySelector('[data-action="clear"]');
        if (clearBtn) {
          clearBtn.addEventListener("click", () => {
            setValue("");
            input.dispatchEvent(new Event("change"));
            closeOpenPopup();
          });
        }
      }
      draw();
    }
    function positionPopup(pop, anchor) {
      const rect = anchor.getBoundingClientRect();
      pop.style.position = "fixed";
      pop.style.zIndex = "200";
      let top = rect.bottom + 6;
      if (top + 320 > window.innerHeight) top = Math.max(8, rect.top - 326);
      pop.style.top = `${top}px`;
      let right = window.innerWidth - rect.right;
      if (right + 280 > window.innerWidth) right = 8;
      pop.style.right = `${right}px`;
    }
    input.addEventListener("click", openPicker);
    wrapper.querySelector(".date-field__icon").addEventListener("click", openPicker);
    return { wrapper, getValue, setValue, inputEl: input };
  }
  function renderMiniMonthCalendar(container2, opts = {}) {
    const today = todayJalali();
    let viewYear = opts.year || today.jy;
    let viewMonth = opts.month || today.jm;
    const marked = opts.markedIsoDates || /* @__PURE__ */ new Set();
    function draw() {
      const monthNames = getMonthNames();
      const weekdayShort = getWeekdayShortNamesSaturdayFirst();
      const len = jalaaliMonthLength(viewYear, viewMonth);
      const firstDayGregorian = toGregorian(viewYear, viewMonth, 1);
      const firstDayDate = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);
      const startOffset = jsWeekdayToSaturdayFirstOffset(firstDayDate.getDay());
      let cells = "";
      for (let i = 0; i < startOffset; i += 1) cells += '<span class="mini-cal__day mini-cal__day--empty"></span>';
      for (let d = 1; d <= len; d += 1) {
        const iso = jalaliToISO(viewYear, viewMonth, d);
        const isToday = iso === todayISO();
        const hasMark = marked.has(iso);
        cells += `<button type="button" class="mini-cal__day${isToday ? " is-today" : ""}${hasMark ? " has-mark" : ""}" data-iso="${iso}">${toPersianDigits(d)}</button>`;
      }
      container2.innerHTML = `
      <div class="mini-cal__header">
        <button type="button" class="icon-btn" data-nav="prev"><svg class="icon icon--sm"><use href="#icon-chevron-right"></use></svg></button>
        <span class="mini-cal__title">${monthNames[viewMonth - 1]} ${toPersianDigits(viewYear)}</span>
        <button type="button" class="icon-btn" data-nav="next"><svg class="icon icon--sm"><use href="#icon-chevron-left"></use></svg></button>
      </div>
      <div class="mini-cal__weekdays">${weekdayShort.map((w) => `<span>${w}</span>`).join("")}</div>
      <div class="mini-cal__grid">${cells}</div>
    `;
      container2.querySelector('[data-nav="prev"]').addEventListener("click", () => {
        viewMonth -= 1;
        if (viewMonth < 1) {
          viewMonth = 12;
          viewYear -= 1;
        }
        draw();
      });
      container2.querySelector('[data-nav="next"]').addEventListener("click", () => {
        viewMonth += 1;
        if (viewMonth > 12) {
          viewMonth = 1;
          viewYear += 1;
        }
        draw();
      });
      if (typeof opts.onDayClick === "function") {
        container2.querySelectorAll(".mini-cal__day:not(.mini-cal__day--empty)").forEach((btn) => {
          btn.addEventListener("click", () => opts.onDayClick(btn.dataset.iso));
        });
      }
    }
    draw();
  }

  // ../../PersonalDashboard/assets/js/utils/timeField.js
  function pad22(n) {
    return String(n).padStart(2, "0");
  }
  function createTimeField({ id, label, initialValue = "", required = false } = {}) {
    const [initHour, initMinute] = initialValue ? initialValue.split(":") : ["", ""];
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    wrapper.innerHTML = `
    ${label ? `<label for="${id}_hour">${label}${required ? " *" : ""}</label>` : ""}
    <div class="time-field">
      <select id="${id}_hour" aria-label="\u0633\u0627\u0639\u062A">
        <option value="">--</option>
        ${Array.from({ length: 24 }, (_, h) => `<option value="${pad22(h)}" ${pad22(h) === initHour ? "selected" : ""}>${toPersianDigits(pad22(h))}</option>`).join("")}
      </select>
      <span class="time-field__colon">:</span>
      <select id="${id}_minute" aria-label="\u062F\u0642\u06CC\u0642\u0647">
        <option value="">--</option>
        ${Array.from({ length: 60 }, (_, m) => `<option value="${pad22(m)}" ${pad22(m) === initMinute ? "selected" : ""}>${toPersianDigits(pad22(m))}</option>`).join("")}
      </select>
    </div>
  `;
    const hourSel = wrapper.querySelector(`#${id}_hour`);
    const minSel = wrapper.querySelector(`#${id}_minute`);
    function getValue() {
      if (!hourSel.value || !minSel.value) return "";
      return `${hourSel.value}:${minSel.value}`;
    }
    function setValue(val) {
      const [h, m] = val ? val.split(":") : ["", ""];
      hourSel.value = h || "";
      minSel.value = m || "";
    }
    return { wrapper, getValue, setValue };
  }

  // ../../PersonalDashboard/assets/js/modules/tasks.js
  var PRIORITIES = ["\u0641\u0648\u0631\u06CC", "\u0645\u0647\u0645", "\u0639\u0627\u062F\u06CC", "\u06A9\u0645\u200C\u0627\u0647\u0645\u06CC\u062A"];
  var IMPORTANCE_LEVELS = ["\u0632\u06CC\u0627\u062F", "\u0645\u062A\u0648\u0633\u0637", "\u06A9\u0645"];
  var STATUSES = ["\u0627\u0646\u062C\u0627\u0645\u200C\u0646\u0634\u062F\u0647", "\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645", "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647", "\u0644\u063A\u0648\u0634\u062F\u0647"];
  var PRIORITY_CLASS = { "\u0641\u0648\u0631\u06CC": "priority-urgent", "\u0645\u0647\u0645": "priority-important", "\u0639\u0627\u062F\u06CC": "priority-normal", "\u06A9\u0645\u200C\u0627\u0647\u0645\u06CC\u062A": "priority-low" };
  var STATUS_CLASS = { "\u0627\u0646\u062C\u0627\u0645\u200C\u0646\u0634\u062F\u0647": "status-notdone", "\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645": "status-inprogress", "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "status-done", "\u0644\u063A\u0648\u0634\u062F\u0647": "status-cancelled" };
  var state = {
    search: "",
    domainId: "",
    priority: "",
    status: "",
    quickFilter: "all",
    sortBy: "createdDesc"
  };
  var domainsCache = [];
  var rootContainer = null;
  function domainName(id) {
    const d = domainsCache.find((x) => x.id === id);
    return d ? d.name : "\u2014";
  }
  async function loadTasks() {
    const all = await dbGetAll(STORES.TASKS);
    return all.filter((t) => !t.isTestRecord);
  }
  function isOverdue(task) {
    return !!task.dueDateISO && isPastDate(task.dueDateISO) && task.status !== "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" && task.status !== "\u0644\u063A\u0648\u0634\u062F\u0647";
  }
  function isDueToday(task) {
    return !!task.dueDateISO && isTodayDate(task.dueDateISO) && task.status !== "\u0644\u063A\u0648\u0634\u062F\u0647";
  }
  function isUpcoming(task) {
    return !!task.dueDateISO && compareIsoDates(task.dueDateISO, todayISO()) > 0 && task.status !== "\u0644\u063A\u0648\u0634\u062F\u0647" && task.status !== "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647";
  }
  function isUrgentImportant(task) {
    return (task.priority === "\u0641\u0648\u0631\u06CC" || task.importance === "\u0632\u06CC\u0627\u062F") && task.status !== "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" && task.status !== "\u0644\u063A\u0648\u0634\u062F\u0647";
  }
  function isNearDeadline(task) {
    if (!task.dueDateISO || task.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" || task.status === "\u0644\u063A\u0648\u0634\u062F\u0647") return false;
    const diffDays = Math.round((new Date(task.dueDateISO) - new Date(todayISO())) / 864e5);
    return diffDays >= 0 && diffDays <= 3;
  }
  function applyFiltersAndSort(tasks) {
    let list = tasks.slice();
    if (state.quickFilter === "today") list = list.filter(isDueToday);
    else if (state.quickFilter === "upcoming") list = list.filter(isUpcoming);
    else if (state.quickFilter === "overdue") list = list.filter(isOverdue);
    else if (state.quickFilter === "urgentImportant") list = list.filter(isUrgentImportant);
    else if (state.quickFilter === "nearDeadline") list = list.filter(isNearDeadline);
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((t) => (t.title || "").toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q));
    }
    if (state.domainId) list = list.filter((t) => t.domainId === state.domainId);
    if (state.priority) list = list.filter((t) => t.priority === state.priority);
    if (state.status) list = list.filter((t) => t.status === state.status);
    const priorityWeight = { "\u0641\u0648\u0631\u06CC": 0, "\u0645\u0647\u0645": 1, "\u0639\u0627\u062F\u06CC": 2, "\u06A9\u0645\u200C\u0627\u0647\u0645\u06CC\u062A": 3 };
    list.sort((a, b) => {
      var _a, _b;
      switch (state.sortBy) {
        case "createdAsc":
          return (a.createdDateISO || "").localeCompare(b.createdDateISO || "");
        case "dueAsc":
          if (!a.dueDateISO && !b.dueDateISO) return 0;
          if (!a.dueDateISO) return 1;
          if (!b.dueDateISO) return -1;
          return a.dueDateISO.localeCompare(b.dueDateISO);
        case "dueDesc":
          if (!a.dueDateISO && !b.dueDateISO) return 0;
          if (!a.dueDateISO) return 1;
          if (!b.dueDateISO) return -1;
          return b.dueDateISO.localeCompare(a.dueDateISO);
        case "priority":
          return ((_a = priorityWeight[a.priority]) != null ? _a : 9) - ((_b = priorityWeight[b.priority]) != null ? _b : 9);
        case "createdDesc":
        default:
          return (b.createdDateISO || "").localeCompare(a.createdDateISO || "");
      }
    });
    return list;
  }
  function taskCardHtml(task) {
    const overdue = isOverdue(task);
    const dueText = task.dueDateISO ? isoToJalaliDisplay(task.dueDateISO) : "";
    return `
    <div class="task-card ${task.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" ? "is-done" : ""} ${overdue ? "is-overdue" : ""}" data-id="${task.id}">
      <div class="task-card__main">
        <div class="task-card__title ${task.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" ? "is-strike" : ""}">${escapeHtml(task.title)}</div>
        <div class="task-card__meta">
          <span class="badge">${escapeHtml(domainName(task.domainId))}</span>
          <span class="badge ${PRIORITY_CLASS[task.priority] || ""}">${task.priority}</span>
          <span class="badge ${STATUS_CLASS[task.status] || ""}">${task.status}</span>
          ${dueText ? `<span class="task-card__due ${overdue ? "is-overdue" : ""}"><svg class="icon icon--sm"><use href="#icon-clock"></use></svg>${overdue ? "\u0639\u0642\u0628\u200C\u0627\u0641\u062A\u0627\u062F\u0647 - " : "\u0645\u0647\u0644\u062A: "}${dueText}</span>` : ""}
        </div>
      </div>
      <div class="task-card__actions">
        <button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
        <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
      </div>
    </div>
  `;
  }
  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  async function refreshList(container2) {
    const allTasks = await loadTasks();
    const counts = {
      all: allTasks.length,
      today: allTasks.filter(isDueToday).length,
      upcoming: allTasks.filter(isUpcoming).length,
      overdue: allTasks.filter(isOverdue).length
    };
    const chipRow = container2.querySelector("#chipRow");
    chipRow.innerHTML = `
    <button class="chip ${state.quickFilter === "all" ? "is-active" : ""}" data-chip="all">\u0647\u0645\u0647 <span class="chip-count">${toPersianDigits(counts.all)}</span></button>
    <button class="chip ${state.quickFilter === "today" ? "is-active" : ""}" data-chip="today">\u0627\u0645\u0631\u0648\u0632 <span class="chip-count">${toPersianDigits(counts.today)}</span></button>
    <button class="chip ${state.quickFilter === "upcoming" ? "is-active" : ""}" data-chip="upcoming">\u0622\u06CC\u0646\u062F\u0647 <span class="chip-count">${toPersianDigits(counts.upcoming)}</span></button>
    <button class="chip ${state.quickFilter === "overdue" ? "is-active" : ""}" data-chip="overdue">\u0639\u0642\u0628\u200C\u0627\u0641\u062A\u0627\u062F\u0647 <span class="chip-count">${toPersianDigits(counts.overdue)}</span></button>
  `;
    chipRow.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quickFilter = btn.dataset.chip;
        refreshList(container2);
      });
    });
    const bannerEl = container2.querySelector("#activeFilterBanner");
    const specialLabels = { urgentImportant: "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0645\u0647\u0645 \u0648 \u0641\u0648\u0631\u06CC", nearDeadline: "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0628\u0627 \u0645\u0647\u0644\u062A \u0646\u0632\u062F\u06CC\u06A9 (\u062A\u0627 \u06F3 \u0631\u0648\u0632 \u0622\u06CC\u0646\u062F\u0647)" };
    if (specialLabels[state.quickFilter]) {
      bannerEl.hidden = false;
      bannerEl.innerHTML = `
      <span><svg class="icon icon--sm"><use href="#icon-info"></use></svg> \u062F\u0631 \u062D\u0627\u0644 \u0646\u0645\u0627\u06CC\u0634: ${specialLabels[state.quickFilter]}</span>
      <button type="button" class="btn btn--sm btn--outline" id="btnClearSpecialFilter">\u0646\u0645\u0627\u06CC\u0634 \u0647\u0645\u0647 \u06A9\u0627\u0631\u0647\u0627</button>
    `;
      bannerEl.querySelector("#btnClearSpecialFilter").addEventListener("click", () => {
        state.quickFilter = "all";
        refreshList(container2);
      });
    } else {
      bannerEl.hidden = true;
      bannerEl.innerHTML = "";
    }
    const filtered = applyFiltersAndSort(allTasks);
    const listEl = container2.querySelector("#taskListEl");
    if (!filtered.length) {
      listEl.innerHTML = `
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-check-square"></use></svg>
        <p>\u0647\u06CC\u0686 \u06A9\u0627\u0631\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0634\u0631\u0627\u06CC\u0637 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F.</p>
      </div>`;
    } else {
      listEl.innerHTML = filtered.map(taskCardHtml).join("");
      listEl.querySelectorAll(".task-card").forEach((card) => {
        const id = card.dataset.id;
        card.addEventListener("click", (e) => {
          if (e.target.closest("[data-action]")) return;
          const task = allTasks.find((t) => t.id === id);
          openTaskForm(task);
        });
        card.querySelector('[data-action="edit"]').addEventListener("click", () => {
          const task = allTasks.find((t) => t.id === id);
          openTaskForm(task);
        });
        card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
          const task = allTasks.find((t) => t.id === id);
          const ok = await confirmDialog({
            title: "\u062D\u0630\u0641 \u06A9\u0627\u0631",
            message: `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \u06A9\u0627\u0631 \xAB${escapeHtml(task.title)}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0642\u0627\u0628\u0644 \u0628\u0627\u0632\u06AF\u0634\u062A \u0646\u06CC\u0633\u062A.`,
            confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F"
          });
          if (!ok) return;
          try {
            await dbDelete(STORES.TASKS, id);
            showSuccess("\u06A9\u0627\u0631 \u0645\u0648\u0631\u062F\u0646\u0638\u0631 \u062D\u0630\u0641 \u0634\u062F.");
            await refreshList(container2);
          } catch (err) {
            showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u06A9\u0627\u0631: " + err.message);
          }
        });
      });
    }
  }
  function domainOptionsHtml(selectedId) {
    return domainsCache.map((d) => `<option value="${d.id}" ${d.id === selectedId ? "selected" : ""}>${escapeHtml(d.name)}</option>`).join("") + '<option value="__new__">+ \u0627\u0641\u0632\u0648\u062F\u0646 \u062D\u0648\u0632\u0647 \u062C\u062F\u06CC\u062F...</option>';
  }
  function optionsHtml(items, selected) {
    return items.map((v) => `<option value="${v}" ${v === selected ? "selected" : ""}>${v}</option>`).join("");
  }
  function openTaskForm(existingTask) {
    var _a;
    const isEdit = !!existingTask;
    const task = existingTask || {
      id: null,
      title: "",
      description: "",
      domainId: ((_a = domainsCache[0]) == null ? void 0 : _a.id) || "",
      priority: "\u0639\u0627\u062F\u06CC",
      importance: "\u0645\u062A\u0648\u0633\u0637",
      startDateISO: "",
      dueDateISO: "",
      reminderTime: "",
      status: "\u0627\u0646\u062C\u0627\u0645\u200C\u0646\u0634\u062F\u0647",
      note: "",
      createdDateISO: todayISO(),
      createdTime: ""
    };
    const form = document.createElement("form");
    form.className = "form-grid form-grid--2col";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field form-field--full">
      <label for="f_title">\u0639\u0646\u0648\u0627\u0646 \u06A9\u0627\u0631 *</label>
      <input type="text" id="f_title" required maxlength="200" value="${escapeHtml(task.title)}">
    </div>
    <div class="form-field form-field--full">
      <label for="f_description">\u0634\u0631\u062D \u0648 \u062A\u0648\u0636\u06CC\u062D\u0627\u062A</label>
      <textarea id="f_description" rows="3">${escapeHtml(task.description)}</textarea>
    </div>
    ${isEdit ? `<div class="form-field"><label>\u062A\u0627\u0631\u06CC\u062E \u062B\u0628\u062A</label><input type="text" value="${isoToJalaliLong(task.createdDateISO)}" disabled></div>` : ""}
    <div class="form-field" id="f_domain_wrap">
      <label for="f_domain">\u062D\u0648\u0632\u0647 \u0641\u0639\u0627\u0644\u06CC\u062A</label>
      <select id="f_domain">${domainOptionsHtml(task.domainId)}</select>
    </div>
    <div class="form-field">
      <label for="f_priority">\u0627\u0648\u0644\u0648\u06CC\u062A</label>
      <select id="f_priority">${optionsHtml(PRIORITIES, task.priority)}</select>
    </div>
    <div class="form-field">
      <label for="f_importance">\u0645\u06CC\u0632\u0627\u0646 \u0627\u0647\u0645\u06CC\u062A</label>
      <select id="f_importance">${optionsHtml(IMPORTANCE_LEVELS, task.importance)}</select>
    </div>
    <div class="form-field">
      <label for="f_status">\u0648\u0636\u0639\u06CC\u062A \u0627\u0646\u062C\u0627\u0645</label>
      <select id="f_status">${optionsHtml(STATUSES, task.status)}</select>
    </div>
    <div class="form-field" id="f_startDate_wrap"></div>
    <div class="form-field" id="f_dueDate_wrap"></div>
    <div class="form-field" id="f_reminderTime_wrap"></div>
    <div class="form-field" id="f_createdTime_wrap"></div>
    <div class="form-field form-field--full">
      <label for="f_note">\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062A\u06A9\u0645\u06CC\u0644\u06CC</label>
      <textarea id="f_note" rows="2">${escapeHtml(task.note)}</textarea>
    </div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">${isEdit ? "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A" : "\u062B\u0628\u062A \u06A9\u0627\u0631"}</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const startDateField = createJalaliDateField({ id: "f_startDate", label: "\u062A\u0627\u0631\u06CC\u062E \u0634\u0631\u0648\u0639", initialISO: task.startDateISO });
    form.querySelector("#f_startDate_wrap").replaceWith(startDateField.wrapper);
    startDateField.wrapper.id = "f_startDate_wrap";
    const dueDateField = createJalaliDateField({ id: "f_dueDate", label: "\u0645\u0647\u0644\u062A \u0627\u0646\u062C\u0627\u0645", initialISO: task.dueDateISO });
    form.querySelector("#f_dueDate_wrap").replaceWith(dueDateField.wrapper);
    dueDateField.wrapper.id = "f_dueDate_wrap";
    const reminderTimeField = createTimeField({ id: "f_reminderTime", label: "\u0633\u0627\u0639\u062A \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC", initialValue: task.reminderTime });
    form.querySelector("#f_reminderTime_wrap").replaceWith(reminderTimeField.wrapper);
    reminderTimeField.wrapper.id = "f_reminderTime_wrap";
    const createdTimeField = createTimeField({ id: "f_createdTime", label: "\u0633\u0627\u0639\u062A \u062B\u0628\u062A (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialValue: task.createdTime });
    form.querySelector("#f_createdTime_wrap").replaceWith(createdTimeField.wrapper);
    createdTimeField.wrapper.id = "f_createdTime_wrap";
    const modal = openModal({
      title: isEdit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u06A9\u0627\u0631" : "\u062B\u0628\u062A \u06A9\u0627\u0631 \u062C\u062F\u06CC\u062F",
      content: form,
      size: "md"
    });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    form.querySelector("#f_domain").addEventListener("change", async (e) => {
      if (e.target.value === "__new__") {
        const name = window.prompt("\u0646\u0627\u0645 \u062D\u0648\u0632\u0647 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:");
        if (name && name.trim()) {
          try {
            const newDomain = await addDomain(name);
            domainsCache = await getDomains();
            e.target.innerHTML = domainOptionsHtml(newDomain.id);
          } catch (err) {
            showError(err.message);
            e.target.value = task.domainId || "";
          }
        } else {
          e.target.value = task.domainId || "";
        }
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = form.querySelector("#f_title").value.trim();
      if (!title) {
        showError("\u0639\u0646\u0648\u0627\u0646 \u06A9\u0627\u0631 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        form.querySelector("#f_title").focus();
        return;
      }
      const payload = {
        id: task.id || generateId(),
        title,
        description: form.querySelector("#f_description").value.trim(),
        createdDateISO: task.createdDateISO || todayISO(),
        createdTime: createdTimeField.getValue(),
        domainId: form.querySelector("#f_domain").value || null,
        priority: form.querySelector("#f_priority").value,
        importance: form.querySelector("#f_importance").value,
        startDateISO: startDateField.getValue(),
        dueDateISO: dueDateField.getValue(),
        reminderTime: reminderTimeField.getValue(),
        status: form.querySelector("#f_status").value,
        note: form.querySelector("#f_note").value.trim(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        if (isEdit) {
          await dbPut(STORES.TASKS, payload);
          showSuccess("\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u06A9\u0627\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
        } else {
          await dbAdd(STORES.TASKS, payload);
          showSuccess("\u06A9\u0627\u0631 \u062C\u062F\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F.");
        }
        modal.close();
        await refreshList(rootContainer);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0631: " + err.message + " \u2014 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
    });
  }
  function buildShell() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-check-square"></use></svg>\u0645\u062F\u06CC\u0631\u06CC\u062A \u06A9\u0627\u0631\u0647\u0627</h2>
      <button class="btn btn--primary" id="btnNewTaskHeader">
        <svg class="icon icon--sm"><use href="#icon-plus"></use></svg>
        \u06A9\u0627\u0631 \u062C\u062F\u06CC\u062F
      </button>
    </div>
    <div class="chip-row" id="chipRow"></div>
    <div class="filter-banner" id="activeFilterBanner" hidden></div>
    <div class="toolbar">
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648 \u062F\u0631 \u0639\u0646\u0648\u0627\u0646 \u06CC\u0627 \u062A\u0648\u0636\u06CC\u062D\u0627\u062A..." value="${escapeHtml(state.search)}">
        <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
      </div>
      <select id="filterDomain">
        <option value="">\u0647\u0645\u0647 \u062D\u0648\u0632\u0647\u200C\u0647\u0627</option>
        ${domainsCache.map((d) => `<option value="${d.id}" ${d.id === state.domainId ? "selected" : ""}>${escapeHtml(d.name)}</option>`).join("")}
      </select>
      <select id="filterPriority">
        <option value="">\u0647\u0645\u0647 \u0627\u0648\u0644\u0648\u06CC\u062A\u200C\u0647\u0627</option>
        ${optionsHtml(PRIORITIES, state.priority)}
      </select>
      <select id="filterStatus">
        <option value="">\u0647\u0645\u0647 \u0648\u0636\u0639\u06CC\u062A\u200C\u0647\u0627</option>
        ${optionsHtml(STATUSES, state.status)}
      </select>
      <select id="sortBy">
        <option value="createdDesc" ${state.sortBy === "createdDesc" ? "selected" : ""}>\u062C\u062F\u06CC\u062F\u062A\u0631\u06CC\u0646 \u062B\u0628\u062A</option>
        <option value="createdAsc" ${state.sortBy === "createdAsc" ? "selected" : ""}>\u0642\u062F\u06CC\u0645\u06CC\u200C\u062A\u0631\u06CC\u0646 \u062B\u0628\u062A</option>
        <option value="dueAsc" ${state.sortBy === "dueAsc" ? "selected" : ""}>\u0646\u0632\u062F\u06CC\u06A9\u200C\u062A\u0631\u06CC\u0646 \u0645\u0647\u0644\u062A</option>
        <option value="dueDesc" ${state.sortBy === "dueDesc" ? "selected" : ""}>\u062F\u0648\u0631\u062A\u0631\u06CC\u0646 \u0645\u0647\u0644\u062A</option>
        <option value="priority" ${state.sortBy === "priority" ? "selected" : ""}>\u0628\u0631 \u0627\u0633\u0627\u0633 \u0627\u0648\u0644\u0648\u06CC\u062A</option>
      </select>
    </div>
    <div class="task-list" id="taskListEl"></div>
    <button type="button" class="fab" id="fabNewTask" aria-label="\u06A9\u0627\u0631 \u062C\u062F\u06CC\u062F">
      <svg class="icon"><use href="#icon-plus"></use></svg>
    </button>
  `;
  }
  function wireToolbar(container2) {
    const searchInput = container2.querySelector("#searchInput");
    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.search = searchInput.value;
        refreshList(container2);
      }, 250);
    });
    container2.querySelector("#filterDomain").addEventListener("change", (e) => {
      state.domainId = e.target.value;
      refreshList(container2);
    });
    container2.querySelector("#filterPriority").addEventListener("change", (e) => {
      state.priority = e.target.value;
      refreshList(container2);
    });
    container2.querySelector("#filterStatus").addEventListener("change", (e) => {
      state.status = e.target.value;
      refreshList(container2);
    });
    container2.querySelector("#sortBy").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      refreshList(container2);
    });
  }
  var VALID_QUICK_FILTERS = /* @__PURE__ */ new Set(["all", "today", "upcoming", "overdue", "urgentImportant", "nearDeadline"]);
  function applyIncomingQuery(query) {
    if (!query || !Object.keys(query).length) return;
    state.search = "";
    state.domainId = "";
    state.priority = "";
    state.status = "";
    state.quickFilter = "all";
    if (query.quick && VALID_QUICK_FILTERS.has(query.quick)) state.quickFilter = query.quick;
    if (query.status && STATUSES.includes(query.status)) state.status = query.status;
    if (query.priority && PRIORITIES.includes(query.priority)) state.priority = query.priority;
    if (query.search) state.search = query.search;
  }
  async function render(container2, query) {
    rootContainer = container2;
    domainsCache = await getDomains();
    applyIncomingQuery(query);
    container2.innerHTML = buildShell();
    wireToolbar(container2);
    await refreshList(container2);
    container2.querySelector("#btnNewTaskHeader").addEventListener("click", () => openTaskForm());
    container2.querySelector("#fabNewTask").addEventListener("click", () => openTaskForm());
  }

  // ../../PersonalDashboard/assets/js/modules/calendar.js
  var calendar_exports = {};
  __export(calendar_exports, {
    TYPE_LABELS: () => TYPE_LABELS,
    getUpcomingItems: () => getUpcomingItems,
    render: () => render2
  });

  // ../../PersonalDashboard/assets/js/utils/contactPicker.js
  var openList = null;
  function closeOpenList() {
    if (openList) {
      openList.remove();
      openList = null;
      document.removeEventListener("mousedown", onDocClick, true);
    }
  }
  function onDocClick(e) {
    var _a;
    if (openList && !openList.contains(e.target) && ((_a = e.target.dataset) == null ? void 0 : _a.cpTrigger) !== "true") closeOpenList();
  }
  function contactLabel(c) {
    const name = `${c.firstName || ""} ${c.lastName || ""}`.trim() || "(\u0628\u062F\u0648\u0646 \u0646\u0627\u0645)";
    return c.organization ? `${name} \u2014 ${c.organization}` : name;
  }
  function createContactPickerField({ id, label, contacts, initialId = "", excludeId = "", placeholder = "\u062C\u0633\u062A\u200C\u0648\u062C\u0648\u06CC \u0646\u0627\u0645..." } = {}) {
    let selectedId = initialId || "";
    const options = contacts.filter((c) => c.id !== excludeId);
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    wrapper.innerHTML = `
    ${label ? `<label for="${id}">${label}</label>` : ""}
    <div class="contact-picker">
      <input type="text" id="${id}" data-cp-trigger="true" placeholder="${placeholder}" autocomplete="off">
      <button type="button" class="icon-btn contact-picker__clear" data-cp-trigger="true" title="\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646" aria-label="\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646">
        <svg class="icon icon--sm"><use href="#icon-x"></use></svg>
      </button>
    </div>
  `;
    const input = wrapper.querySelector("input");
    function refreshInputText() {
      if (!selectedId) {
        input.value = "";
        return;
      }
      const c = options.find((x) => x.id === selectedId);
      input.value = c ? contactLabel(c) : "";
    }
    refreshInputText();
    function setValue(id2) {
      selectedId = id2 || "";
      refreshInputText();
    }
    function getValue() {
      return selectedId;
    }
    function openDropdown(filterText) {
      closeOpenList();
      const q = (filterText || "").trim().toLowerCase();
      const matches = (q ? options.filter((c) => contactLabel(c).toLowerCase().includes(q)) : options).slice(0, 30);
      const list = document.createElement("div");
      list.className = "contact-picker__list card";
      document.body.appendChild(list);
      const rect = input.getBoundingClientRect();
      list.style.position = "fixed";
      list.style.zIndex = "200";
      list.style.top = `${rect.bottom + 4}px`;
      list.style.right = `${window.innerWidth - rect.right}px`;
      list.style.width = `${rect.width}px`;
      if (!matches.length) {
        list.innerHTML = '<div class="contact-picker__empty">\u0645\u0648\u0631\u062F\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F</div>';
      } else {
        list.innerHTML = matches.map((c) => `<button type="button" class="contact-picker__item" data-id="${c.id}">${contactLabel(c)}</button>`).join("");
        list.querySelectorAll(".contact-picker__item").forEach((btn) => {
          btn.addEventListener("click", () => {
            setValue(btn.dataset.id);
            input.dispatchEvent(new Event("change"));
            closeOpenList();
          });
        });
      }
      openList = list;
      document.addEventListener("mousedown", onDocClick, true);
    }
    input.addEventListener("focus", () => openDropdown(""));
    input.addEventListener("input", () => openDropdown(input.value));
    wrapper.querySelector(".contact-picker__clear").addEventListener("click", () => {
      setValue("");
      input.dispatchEvent(new Event("change"));
      closeOpenList();
    });
    return { wrapper, getValue, setValue };
  }

  // ../../PersonalDashboard/assets/js/modules/calendar.js
  var TYPE_LABELS = { event: "\u0631\u0648\u06CC\u062F\u0627\u062F", occasion: "\u0645\u0646\u0627\u0633\u0628\u062A \u0634\u062E\u0635\u06CC", meeting: "\u062C\u0644\u0633\u0647/\u0642\u0631\u0627\u0631", birthday: "\u062A\u0648\u0644\u062F", taskDue: "\u0645\u0647\u0644\u062A \u06A9\u0627\u0631" };
  var TYPE_DOT_CLASS = { event: "calendar-type-event", occasion: "calendar-type-occasion", meeting: "calendar-type-meeting", birthday: "calendar-type-birthday", taskDue: "calendar-type-taskDue" };
  var USER_EVENT_TYPES = ["event", "occasion", "meeting"];
  var state2 = {
    viewMode: "month",
    // month | week | day
    cursorISO: todayISO(),
    // تاریخ مرجع برای ناوبری نما
    selectedISO: todayISO()
    // روزی که در پنل برنامه روزانه نمایش داده می‌شود
  };
  var rootContainer2 = null;
  var contactsCache = [];
  var tasksCache = [];
  var eventsCache = [];
  function escapeHtml2(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function contactName(id) {
    const c = contactsCache.find((x) => x.id === id);
    return c ? `${c.firstName || ""} ${c.lastName || ""}`.trim() : "";
  }
  function taskTitle(id) {
    const t = tasksCache.find((x) => x.id === id);
    return t ? t.title : "";
  }
  function buildBirthdayItems() {
    const items = [];
    const thisGregorianYear = (/* @__PURE__ */ new Date()).getFullYear();
    contactsCache.forEach((c) => {
      if (!c.birthDateISO) return;
      const [, bm, bd] = c.birthDateISO.split("-").map(Number);
      if (!bm || !bd) return;
      for (let y = thisGregorianYear - 1; y <= thisGregorianYear + 1; y += 1) {
        const maxDay = new Date(y, bm, 0).getDate();
        const day = Math.min(bd, maxDay);
        const iso = `${y}-${String(bm).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        items.push({
          id: `birthday-${c.id}-${y}`,
          title: `\u062A\u0648\u0644\u062F ${contactName(c.id)}`,
          type: "birthday",
          dateISO: iso,
          time: "",
          isVirtual: true,
          contactId: c.id
        });
      }
    });
    return items;
  }
  function buildTaskDueItems() {
    return tasksCache.filter((t) => t.dueDateISO).map((t) => {
      const hasRange = t.startDateISO && compareIsoDates(t.startDateISO, t.dueDateISO) < 0;
      return {
        id: `taskdue-${t.id}`,
        title: hasRange ? `\u0645\u0647\u0644\u062A \u06A9\u0627\u0631: ${t.title} (\u0627\u0632 ${isoToJalaliDisplay(t.startDateISO)})` : `\u0645\u0647\u0644\u062A \u06A9\u0627\u0631: ${t.title}`,
        type: "taskDue",
        dateISO: t.dueDateISO,
        time: "",
        isVirtual: true,
        taskId: t.id
      };
    });
  }
  function buildTaskRanges() {
    return tasksCache.filter((t) => t.startDateISO && t.dueDateISO && t.status !== "\u0644\u063A\u0648\u0634\u062F\u0647" && compareIsoDates(t.startDateISO, t.dueDateISO) < 0).map((t) => ({ taskId: t.id, title: t.title, startISO: t.startDateISO, endISO: t.dueDateISO }));
  }
  function isDateInRange(iso, range) {
    return compareIsoDates(iso, range.startISO) >= 0 && compareIsoDates(iso, range.endISO) <= 0;
  }
  function buildAllItems() {
    const userEvents = eventsCache.map((e) => ({ ...e, isVirtual: false }));
    return [...userEvents, ...buildBirthdayItems(), ...buildTaskDueItems()];
  }
  function itemsByDate(allItems) {
    const map = /* @__PURE__ */ new Map();
    allItems.forEach((item) => {
      if (!map.has(item.dateISO)) map.set(item.dateISO, []);
      map.get(item.dateISO).push(item);
    });
    map.forEach((list) => list.sort((a, b) => (a.time || "").localeCompare(b.time || "")));
    return map;
  }
  function renderAgendaPanel(container2, map) {
    const panel = container2.querySelector("#agendaPanel");
    const items = (map.get(state2.selectedISO) || []).slice();
    panel.innerHTML = `
    <div class="page-header" style="margin-bottom:12px">
      <h3 style="display:flex;align-items:center;gap:8px;font-size:15px;margin:0">
        <svg class="icon"><use href="#icon-calendar"></use></svg>
        \u0628\u0631\u0646\u0627\u0645\u0647 \u0631\u0648\u0632 ${isoToJalaliLong(state2.selectedISO)}
      </h3>
      <button type="button" class="btn btn--primary btn--sm" id="btnAddEventForDay">
        <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u0627\u0641\u0632\u0648\u062F\u0646 \u0631\u0648\u06CC\u062F\u0627\u062F
      </button>
    </div>
    <div id="agendaList"></div>
  `;
    const listEl = panel.querySelector("#agendaList");
    if (!items.length) {
      listEl.innerHTML = `<div class="empty-state--compact"><svg class="icon"><use href="#icon-check-circle"></use></svg><p>\u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0631\u0648\u0632 \u0645\u0648\u0631\u062F\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.</p></div>`;
    } else {
      listEl.innerHTML = items.map((item) => `
      <div class="agenda-item" data-id="${item.id}">
        <div class="agenda-item__time">${item.time ? toPersianDigits(item.time) : ""}</div>
        <span class="agenda-item__dot ${TYPE_DOT_CLASS[item.type] || ""}"></span>
        <div class="agenda-item__main">
          <div class="agenda-item__title">${escapeHtml2(item.title)}</div>
          <div class="text-sm text-muted">
            ${TYPE_LABELS[item.type] || ""}
            ${item.linkedContactId ? ` \xB7 \u0645\u0631\u062A\u0628\u0637 \u0628\u0627 ${escapeHtml2(contactName(item.linkedContactId))}` : ""}
            ${item.linkedTaskId ? ` \xB7 \u0645\u0631\u062A\u0628\u0637 \u0628\u0627 \u06A9\u0627\u0631 \xAB${escapeHtml2(taskTitle(item.linkedTaskId))}\xBB` : ""}
            ${item.contactId ? ` \xB7 ${escapeHtml2(contactName(item.contactId))}` : ""}
          </div>
        </div>
        <div class="agenda-item__actions">
          ${item.isVirtual ? item.contactId ? `<button type="button" class="icon-btn" data-action="view-contact" aria-label="\u0645\u0634\u0627\u0647\u062F\u0647 \u0645\u062E\u0627\u0637\u0628"><svg class="icon icon--sm"><use href="#icon-users"></use></svg></button>` : item.taskId ? `<button type="button" class="icon-btn" data-action="view-task" aria-label="\u0645\u0634\u0627\u0647\u062F\u0647 \u06A9\u0627\u0631"><svg class="icon icon--sm"><use href="#icon-check-square"></use></svg></button>` : "" : `<button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
               <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>`}
        </div>
      </div>
    `).join("");
    }
    panel.querySelector("#btnAddEventForDay").addEventListener("click", () => openEventForm(null, state2.selectedISO));
    listEl.querySelectorAll(".agenda-item").forEach((row) => {
      const item = items.find((i) => i.id === row.dataset.id);
      const editBtn = row.querySelector('[data-action="edit"]');
      if (editBtn) editBtn.addEventListener("click", () => openEventForm(eventsCache.find((e) => e.id === item.id)));
      const delBtn = row.querySelector('[data-action="delete"]');
      if (delBtn) delBtn.addEventListener("click", async () => {
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0631\u0648\u06CC\u062F\u0627\u062F", message: `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \xAB${escapeHtml2(item.title)}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F`, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
        if (!ok) return;
        try {
          await dbDelete(STORES.EVENTS, item.id);
          showSuccess("\u0631\u0648\u06CC\u062F\u0627\u062F \u062D\u0630\u0641 \u0634\u062F.");
          await reloadAndRender(container2);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0631\u0648\u06CC\u062F\u0627\u062F: " + err.message);
        }
      });
      const viewContactBtn = row.querySelector('[data-action="view-contact"]');
      if (viewContactBtn) viewContactBtn.addEventListener("click", () => navigateTo("contacts", { search: contactName(item.contactId) }));
      const viewTaskBtn = row.querySelector('[data-action="view-task"]');
      if (viewTaskBtn) viewTaskBtn.addEventListener("click", () => navigateTo("tasks", { search: taskTitle(item.taskId) }));
    });
  }
  function renderMonthView(container2, map) {
    const grid = container2.querySelector("#calendarGridArea");
    const [gy, gm, gd] = state2.cursorISO.split("-").map(Number);
    const j = toJalali(gy, gm, gd);
    const viewYear = j.jy;
    const viewMonth = j.jm;
    const monthNames = getMonthNames();
    const weekdayShort = getWeekdayShortNamesSaturdayFirst();
    const len = jalaaliMonthLength(viewYear, viewMonth);
    const firstDayGregorian = toGregorian(viewYear, viewMonth, 1);
    const firstDayDate = new Date(firstDayGregorian.gy, firstDayGregorian.gm - 1, firstDayGregorian.gd);
    const startOffset = jsWeekdayToSaturdayFirstOffset(firstDayDate.getDay());
    container2.querySelector("#calendarNavLabel").textContent = `${monthNames[viewMonth - 1]} ${toPersianDigits(viewYear)}`;
    const ranges = buildTaskRanges();
    const rangedTaskIds = new Set(ranges.map((r) => r.taskId));
    let cells = weekdayShort.map((w) => `<div class="calendar-month__weekday">${w}</div>`).join("");
    for (let i = 0; i < startOffset; i += 1) cells += '<div class="calendar-month__day calendar-month__day--empty"></div>';
    for (let d = 1; d <= len; d += 1) {
      const iso = jalaliToISO(viewYear, viewMonth, d);
      const isToday = iso === todayISO();
      const isSelected = iso === state2.selectedISO;
      const dayItems = map.get(iso) || [];
      const dotItems = dayItems.filter((it) => !(it.type === "taskDue" && rangedTaskIds.has(it.taskId)));
      const typesPresent = [...new Set(dotItems.map((i) => i.type))].slice(0, 4);
      const colIndex = (startOffset + d - 1) % 7;
      const isRowStartCol = colIndex === 0;
      const isRowEndCol = colIndex === 6;
      const activeRanges = ranges.filter((r) => isDateInRange(iso, r));
      const visibleRanges = activeRanges.slice(0, 2);
      const overflowCount = activeRanges.length - visibleRanges.length;
      const rangeBarsHtml = visibleRanges.map((r) => {
        const isTrueStart = iso === r.startISO;
        const isTrueEnd = iso === r.endISO;
        const classes = ["calendar-range-bar"];
        if (isRowStartCol || isTrueStart) classes.push("is-row-start");
        if (isRowEndCol || isTrueEnd) classes.push("is-row-end");
        if (isTrueEnd) classes.push("is-deadline");
        const titleAttr = isTrueEnd ? `\u0645\u0647\u0644\u062A \u067E\u0627\u06CC\u0627\u0646: ${r.title}` : `\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645: ${r.title}`;
        return `<span class="${classes.join(" ")}" title="${escapeHtml2(titleAttr)}"></span>`;
      }).join("") + (overflowCount > 0 ? `<span class="calendar-range-more">+${toPersianDigits(overflowCount)}</span>` : "");
      cells += `
      <div class="calendar-month__day ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" data-iso="${iso}">
        <span class="calendar-month__daynum">${toPersianDigits(d)}</span>
        <div class="calendar-month__dots">${typesPresent.map((t) => `<span class="dot ${TYPE_DOT_CLASS[t]}"></span>`).join("")}</div>
        ${rangeBarsHtml ? `<div class="calendar-month__ranges">${rangeBarsHtml}</div>` : ""}
      </div>`;
    }
    grid.innerHTML = `<div class="calendar-month">${cells}</div>`;
    grid.querySelectorAll(".calendar-month__day[data-iso]").forEach((el) => {
      el.addEventListener("click", () => {
        state2.selectedISO = el.dataset.iso;
        renderCurrentView(container2, map);
      });
    });
  }
  function getWeekStartISO(iso) {
    const [gy, gm, gd] = iso.split("-").map(Number);
    const d = new Date(gy, gm - 1, gd);
    const offset = jsWeekdayToSaturdayFirstOffset(d.getDay());
    d.setDate(d.getDate() - offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function renderWeekView(container2, map) {
    const grid = container2.querySelector("#calendarGridArea");
    const weekStartISO = getWeekStartISO(state2.cursorISO);
    const weekdayNames = getWeekdayNamesSaturdayFirst();
    const [gy, gm, gd] = weekStartISO.split("-").map(Number);
    const startDate = new Date(gy, gm - 1, gd);
    let html = '<div class="calendar-week">';
    const dayIsos = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      dayIsos.push(iso);
      const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      const isToday = iso === todayISO();
      const isSelected = iso === state2.selectedISO;
      const dayItems = (map.get(iso) || []).slice(0, 4);
      html += `
      <div class="calendar-week__col ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" data-iso="${iso}">
        <div class="calendar-week__col-header">
          <span class="wd">${weekdayNames[i]}</span>
          <span class="dn">${toPersianDigits(j.jd)} ${getMonthNames()[j.jm - 1].slice(0, 4)}</span>
        </div>
        ${dayItems.map((it) => `<div class="calendar-week__item"><span class="agenda-item__dot ${TYPE_DOT_CLASS[it.type]}" style="display:inline-block;margin-left:4px"></span>${escapeHtml2(it.title)}</div>`).join("")}
      </div>`;
    }
    html += "</div>";
    grid.innerHTML = html;
    const firstJ = toJalali(gy, gm, gd);
    const lastIso = dayIsos[6];
    const [lgy, lgm, lgd] = lastIso.split("-").map(Number);
    const lastJ = toJalali(lgy, lgm, lgd);
    container2.querySelector("#calendarNavLabel").textContent = `${toPersianDigits(firstJ.jd)} \u062A\u0627 ${toPersianDigits(lastJ.jd)} ${getMonthNames()[lastJ.jm - 1]} ${toPersianDigits(lastJ.jy)}`;
    grid.querySelectorAll(".calendar-week__col").forEach((el) => {
      el.addEventListener("click", () => {
        state2.selectedISO = el.dataset.iso;
        renderCurrentView(container2, map);
      });
    });
  }
  function renderDayView(container2) {
    const grid = container2.querySelector("#calendarGridArea");
    grid.innerHTML = "";
    container2.querySelector("#calendarNavLabel").textContent = isoToJalaliLong(state2.cursorISO);
  }
  function shiftCursor(amount) {
    const [gy, gm, gd] = state2.cursorISO.split("-").map(Number);
    const d = new Date(gy, gm - 1, gd);
    if (state2.viewMode === "month") {
      const j = toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      let jm = j.jm + amount;
      let jy = j.jy;
      if (jm < 1) {
        jm = 12;
        jy -= 1;
      }
      if (jm > 12) {
        jm = 1;
        jy += 1;
      }
      const g = toGregorian(jy, jm, 1);
      state2.cursorISO = `${g.gy}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
    } else if (state2.viewMode === "week") {
      d.setDate(d.getDate() + amount * 7);
      state2.cursorISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      state2.selectedISO = state2.cursorISO;
    } else {
      d.setDate(d.getDate() + amount);
      state2.cursorISO = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      state2.selectedISO = state2.cursorISO;
    }
  }
  function renderCurrentView(container2, map) {
    if (state2.viewMode === "month") renderMonthView(container2, map);
    else if (state2.viewMode === "week") renderWeekView(container2, map);
    else renderDayView(container2);
    renderAgendaPanel(container2, map);
  }
  async function reloadAndRender(container2) {
    [contactsCache, tasksCache, eventsCache] = await Promise.all([
      dbGetAll(STORES.CONTACTS),
      dbGetAll(STORES.TASKS),
      dbGetAll(STORES.EVENTS)
    ]);
    const map = itemsByDate(buildAllItems());
    renderCurrentView(container2, map);
  }
  function typeOptionsHtml(selected) {
    return USER_EVENT_TYPES.map((t) => `<option value="${t}" ${t === selected ? "selected" : ""}>${TYPE_LABELS[t]}</option>`).join("");
  }
  function openEventForm(existingEvent, prefilledDateISO) {
    const isEdit = !!existingEvent;
    const ev = existingEvent || {
      id: null,
      title: "",
      type: "event",
      dateISO: prefilledDateISO || state2.selectedISO,
      time: "",
      reminder: "",
      linkedTaskId: "",
      linkedContactId: "",
      description: ""
    };
    const form = document.createElement("form");
    form.className = "form-grid form-grid--2col";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field form-field--full"><label for="f_title">\u0639\u0646\u0648\u0627\u0646 *</label><input type="text" id="f_title" required maxlength="200" value="${escapeHtml2(ev.title)}"></div>
    <div class="form-field">
      <label for="f_type">\u0646\u0648\u0639</label>
      <select id="f_type">${typeOptionsHtml(ev.type)}</select>
    </div>
    <div class="form-field" id="f_date_wrap"></div>
    <div class="form-field" id="f_time_wrap"></div>
    <div class="form-field" id="f_reminder_wrap"></div>
    <div class="form-field" id="f_linkedTask_wrap">
      <label for="f_linkedTask">\u0645\u0631\u062A\u0628\u0637 \u0628\u0627 \u06A9\u0627\u0631 (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)</label>
      <select id="f_linkedTask"><option value="">\u2014 \u0646\u062F\u0627\u0631\u062F \u2014</option>${tasksCache.map((t) => `<option value="${t.id}" ${t.id === ev.linkedTaskId ? "selected" : ""}>${escapeHtml2(t.title)}</option>`).join("")}</select>
    </div>
    <div class="form-field form-field--full" id="f_linkedContact_wrap"></div>
    <div class="form-field form-field--full"><label for="f_description">\u062A\u0648\u0636\u06CC\u062D\u0627\u062A</label><textarea id="f_description" rows="2">${escapeHtml2(ev.description)}</textarea></div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">${isEdit ? "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A" : "\u062B\u0628\u062A \u0631\u0648\u06CC\u062F\u0627\u062F"}</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const dateField = createJalaliDateField({ id: "f_date", label: "\u062A\u0627\u0631\u06CC\u062E *", initialISO: ev.dateISO, allowClear: false });
    form.querySelector("#f_date_wrap").replaceWith(dateField.wrapper);
    dateField.wrapper.id = "f_date_wrap";
    const timeField = createTimeField({ id: "f_time", label: "\u0633\u0627\u0639\u062A (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialValue: ev.time });
    form.querySelector("#f_time_wrap").replaceWith(timeField.wrapper);
    timeField.wrapper.id = "f_time_wrap";
    const reminderField = createTimeField({ id: "f_reminder", label: "\u0633\u0627\u0639\u062A \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialValue: ev.reminder });
    form.querySelector("#f_reminder_wrap").replaceWith(reminderField.wrapper);
    reminderField.wrapper.id = "f_reminder_wrap";
    const contactField = createContactPickerField({
      id: "f_linkedContact",
      label: "\u0645\u0631\u062A\u0628\u0637 \u0628\u0627 \u0645\u062E\u0627\u0637\u0628 (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)",
      contacts: contactsCache.slice().sort((a, b) => `${a.firstName}${a.lastName}`.localeCompare(`${b.firstName}${b.lastName}`, "fa")),
      initialId: ev.linkedContactId
    });
    form.querySelector("#f_linkedContact_wrap").replaceWith(contactField.wrapper);
    contactField.wrapper.id = "f_linkedContact_wrap";
    const modal = openModal({ title: isEdit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0631\u0648\u06CC\u062F\u0627\u062F" : "\u062B\u0628\u062A \u0631\u0648\u06CC\u062F\u0627\u062F \u062C\u062F\u06CC\u062F", content: form, size: "md" });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = form.querySelector("#f_title").value.trim();
      if (!title) {
        showError("\u0639\u0646\u0648\u0627\u0646 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        form.querySelector("#f_title").focus();
        return;
      }
      const dateISO = dateField.getValue();
      if (!dateISO) {
        showError("\u062A\u0627\u0631\u06CC\u062E \u0631\u0648\u06CC\u062F\u0627\u062F \u0631\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.");
        return;
      }
      const payload = {
        id: ev.id || generateId(),
        title,
        type: form.querySelector("#f_type").value,
        dateISO,
        time: timeField.getValue(),
        reminder: reminderField.getValue(),
        linkedTaskId: form.querySelector("#f_linkedTask").value || null,
        linkedContactId: contactField.getValue() || null,
        description: form.querySelector("#f_description").value.trim(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        if (isEdit) await dbPut(STORES.EVENTS, payload);
        else await dbAdd(STORES.EVENTS, payload);
        showSuccess(isEdit ? "\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u0631\u0648\u06CC\u062F\u0627\u062F \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F." : "\u0631\u0648\u06CC\u062F\u0627\u062F \u062C\u062F\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F.");
        state2.selectedISO = dateISO;
        modal.close();
        await reloadAndRender(rootContainer2);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0631\u0648\u06CC\u062F\u0627\u062F: " + err.message + " \u2014 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
    });
  }
  function buildShell2() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-calendar"></use></svg>\u062A\u0642\u0648\u06CC\u0645 \u0648 \u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627</h2>
      <button class="btn btn--primary" id="btnNewEvent">
        <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u0631\u0648\u06CC\u062F\u0627\u062F \u062C\u062F\u06CC\u062F
      </button>
    </div>
    <div class="calendar-toolbar">
      <div class="view-tabs">
        <button type="button" data-view="month" class="${state2.viewMode === "month" ? "is-active" : ""}">\u0645\u0627\u0647\u0627\u0646\u0647</button>
        <button type="button" data-view="week" class="${state2.viewMode === "week" ? "is-active" : ""}">\u0647\u0641\u062A\u06AF\u06CC</button>
        <button type="button" data-view="day" class="${state2.viewMode === "day" ? "is-active" : ""}">\u0631\u0648\u0632\u0627\u0646\u0647</button>
      </div>
      <div class="calendar-nav">
        <button type="button" class="icon-btn" id="btnNavPrev"><svg class="icon icon--sm"><use href="#icon-chevron-right"></use></svg></button>
        <span class="calendar-nav__label" id="calendarNavLabel"></span>
        <button type="button" class="icon-btn" id="btnNavNext"><svg class="icon icon--sm"><use href="#icon-chevron-left"></use></svg></button>
        <button type="button" class="btn btn--outline btn--sm" id="btnToday">\u0627\u0645\u0631\u0648\u0632</button>
      </div>
    </div>
    <div id="calendarGridArea"></div>
    <div class="card agenda-panel" id="agendaPanel"></div>
    <div class="network-legend">
      <span><span class="dot calendar-type-event"></span> \u0631\u0648\u06CC\u062F\u0627\u062F</span>
      <span><span class="dot calendar-type-occasion"></span> \u0645\u0646\u0627\u0633\u0628\u062A \u0634\u062E\u0635\u06CC</span>
      <span><span class="dot calendar-type-meeting"></span> \u062C\u0644\u0633\u0647/\u0642\u0631\u0627\u0631</span>
      <span><span class="dot calendar-type-birthday"></span> \u062A\u0648\u0644\u062F \u0645\u062E\u0627\u0637\u0628</span>
      <span><span class="dot calendar-type-taskDue"></span> \u0645\u0647\u0644\u062A \u06A9\u0627\u0631 (\u0628\u062F\u0648\u0646 \u062A\u0627\u0631\u06CC\u062E \u0634\u0631\u0648\u0639)</span>
      <span><span class="legend-range-sample"></span> \u0628\u0627\u0632\u0647 \u0627\u0646\u062C\u0627\u0645 \u06A9\u0627\u0631 (\u0634\u0631\u0648\u0639 \u062A\u0627 \u0645\u0647\u0644\u062A)</span>
      <span><span class="legend-range-sample legend-range-sample--deadline"></span> \u0631\u0648\u0632 \u0645\u0647\u0644\u062A \u067E\u0627\u06CC\u0627\u0646\u06CC</span>
    </div>
  `;
  }
  function wireControls(container2) {
    container2.querySelectorAll(".view-tabs button").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state2.viewMode = btn.dataset.view;
        container2.querySelectorAll(".view-tabs button").forEach((b) => b.classList.toggle("is-active", b === btn));
        container2.querySelector("#calendarGridArea").style.display = state2.viewMode === "day" ? "none" : "";
        if (state2.viewMode === "day") state2.cursorISO = state2.selectedISO;
        await reloadAndRender(container2);
      });
    });
    container2.querySelector("#btnNavPrev").addEventListener("click", async () => {
      shiftCursor(-1);
      await reloadAndRender(container2);
    });
    container2.querySelector("#btnNavNext").addEventListener("click", async () => {
      shiftCursor(1);
      await reloadAndRender(container2);
    });
    container2.querySelector("#btnToday").addEventListener("click", async () => {
      state2.cursorISO = todayISO();
      state2.selectedISO = todayISO();
      await reloadAndRender(container2);
    });
    container2.querySelector("#btnNewEvent").addEventListener("click", () => openEventForm(null, state2.selectedISO));
  }
  async function getUpcomingItems(days = 14) {
    const [contacts, tasks, events] = await Promise.all([
      dbGetAll(STORES.CONTACTS),
      dbGetAll(STORES.TASKS),
      dbGetAll(STORES.EVENTS)
    ]);
    contactsCache = contacts;
    tasksCache = tasks;
    eventsCache = events;
    const today = todayISO();
    const future = /* @__PURE__ */ new Date();
    future.setDate(future.getDate() + days);
    const futureISO = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, "0")}-${String(future.getDate()).padStart(2, "0")}`;
    const items = [...eventsCache.map((e) => ({ ...e, isVirtual: false })), ...buildBirthdayItems()];
    return items.filter((it) => compareIsoDates(it.dateISO, today) >= 0 && compareIsoDates(it.dateISO, futureISO) <= 0).sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  }
  async function render2(container2, query) {
    rootContainer2 = container2;
    if (query && query.date) {
      state2.selectedISO = query.date;
      state2.cursorISO = query.date;
    }
    container2.innerHTML = buildShell2();
    if (state2.viewMode === "day") container2.querySelector("#calendarGridArea").style.display = "none";
    wireControls(container2);
    await reloadAndRender(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/dashboard.js
  function escapeHtml3(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  var PRIORITY_CLASS2 = { "\u0641\u0648\u0631\u06CC": "priority-urgent", "\u0645\u0647\u0645": "priority-important", "\u0639\u0627\u062F\u06CC": "priority-normal", "\u06A9\u0645\u200C\u0627\u0647\u0645\u06CC\u062A": "priority-low" };
  function statCard({ icon, variant, value, label, onClick }) {
    return `
    <div class="card stat-card" data-key="${label}">
      <div class="stat-card__icon ${variant || ""}"><svg class="icon"><use href="#${icon}"></use></svg></div>
      <div><div class="stat-card__value">${toPersianDigits(value)}</div><div class="stat-card__label">${label}</div></div>
    </div>
  `;
  }
  function miniTaskRow(task) {
    const dueText = task.dueDateISO ? isoToJalaliDisplay(task.dueDateISO) : "";
    return `
    <div class="mini-task-row" data-title="${escapeHtml3(task.title)}">
      <span class="mini-task-row__title">${escapeHtml3(task.title)}</span>
      <span class="mini-task-row__meta">
        <span class="badge ${PRIORITY_CLASS2[task.priority] || ""}">${task.priority}</span>
        ${dueText ? `<span class="text-muted text-sm">${dueText}</span>` : ""}
      </span>
    </div>
  `;
  }
  function emptyComingSoon(icon, message, routeLabel, routeName) {
    return `
    <div class="empty-state--compact">
      <svg class="icon"><use href="#${icon}"></use></svg>
      <p>${message}</p>
      <span class="dashboard-section__link" data-goto="${routeName}">${routeLabel} \u2190</span>
    </div>
  `;
  }
  async function buildDashboardData() {
    const [tasks, contacts, ideas, notes, archiveFiles] = await Promise.all([
      loadTasks(),
      dbGetAll(STORES.CONTACTS),
      dbGetAll(STORES.IDEAS),
      dbGetAll(STORES.NOTES),
      dbGetAll(STORES.ARCHIVE_FILES)
    ]);
    const recentArchiveFiles = archiveFiles.slice().sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || "")).slice(0, 3);
    const recentContacts = contacts.slice().sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "")).slice(0, 3);
    const recentIdeas = ideas.slice().sort((a, b) => (b.createdDateISO || "").localeCompare(a.createdDateISO || "")).slice(0, 3);
    const essentialNotes = notes.filter((n) => n.isEssential).sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || "")).slice(0, 3);
    const upcomingItems = (await getUpcomingItems(14)).slice(0, 4);
    return {
      upcomingItems,
      tasks,
      contactCount: contacts.length,
      recentContacts,
      ideaCount: ideas.length,
      recentIdeas,
      noteCount: notes.length,
      essentialNotes,
      archiveCount: archiveFiles.length,
      recentArchiveFiles,
      totalCount: tasks.length,
      doneCount: tasks.filter((t) => t.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647").length,
      inProgressCount: tasks.filter((t) => t.status === "\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645").length,
      overdueCount: tasks.filter(isOverdue).length,
      urgentImportantCount: tasks.filter(isUrgentImportant).length,
      nearDeadlineCount: tasks.filter(isNearDeadline).length,
      todayTasks: tasks.filter(isDueToday).sort((a, b) => (a.createdTime || "").localeCompare(b.createdTime || "")),
      urgentImportantTasks: tasks.filter(isUrgentImportant)
    };
  }
  function renderStatsSection(container2, data) {
    const grid = container2.querySelector("#statsGrid");
    const cards = [
      { icon: "icon-check-square", variant: "", value: data.totalCount, label: "\u062A\u0639\u062F\u0627\u062F \u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627", nav: { route: "tasks", query: {} } },
      { icon: "icon-check-circle", variant: "is-success", value: data.doneCount, label: "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647", nav: { route: "tasks", query: { status: "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647" } } },
      { icon: "icon-clock", variant: "", value: data.inProgressCount, label: "\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645", nav: { route: "tasks", query: { status: "\u062F\u0631 \u062D\u0627\u0644 \u0627\u0646\u062C\u0627\u0645" } } },
      { icon: "icon-alert", variant: "is-danger", value: data.overdueCount, label: "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0639\u0642\u0628\u200C\u0627\u0641\u062A\u0627\u062F\u0647", nav: { route: "tasks", query: { quick: "overdue" } } },
      { icon: "icon-alert", variant: "is-warning", value: data.urgentImportantCount, label: "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0645\u0647\u0645 \u0648 \u0641\u0648\u0631\u06CC", nav: { route: "tasks", query: { quick: "urgentImportant" } } },
      { icon: "icon-calendar", variant: "is-warning", value: data.nearDeadlineCount, label: "\u0645\u0647\u0644\u062A \u0646\u0632\u062F\u06CC\u06A9 (\u06F3 \u0631\u0648\u0632)", nav: { route: "tasks", query: { quick: "nearDeadline" } } }
    ];
    grid.innerHTML = cards.map((c) => statCard(c)).join("");
    grid.querySelectorAll(".stat-card").forEach((el, idx) => {
      el.addEventListener("click", () => navigateTo(cards[idx].nav.route, cards[idx].nav.query));
    });
  }
  function renderDailySummary(container2, data) {
    var _a;
    const el = container2.querySelector("#dailySummarySection");
    const header = `
    <div class="dashboard-section__header">
      <h3><svg class="icon"><use href="#icon-clock"></use></svg>\u062E\u0644\u0627\u0635\u0647 \u0641\u0639\u0627\u0644\u06CC\u062A\u200C\u0647\u0627\u06CC \u0627\u0645\u0631\u0648\u0632</h3>
      <span class="dashboard-section__link" data-goto-query='{"route":"tasks","quick":"today"}'>\u0645\u0634\u0627\u0647\u062F\u0647 \u0647\u0645\u0647 \u2190</span>
    </div>`;
    let body;
    if (!data.todayTasks.length) {
      body = `<div class="empty-state--compact"><svg class="icon"><use href="#icon-check-circle"></use></svg><p>\u0628\u0631\u0627\u06CC \u0627\u0645\u0631\u0648\u0632 \u06A9\u0627\u0631\u06CC \u0628\u0627 \u0645\u0647\u0644\u062A \u0645\u0634\u062E\u0635 \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.</p></div>`;
    } else {
      body = data.todayTasks.map(miniTaskRow).join("");
    }
    el.innerHTML = `<div class="card">${header}${body}</div>`;
    (_a = el.querySelector("[data-goto-query]")) == null ? void 0 : _a.addEventListener("click", () => navigateTo("tasks", { quick: "today" }));
    el.querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("tasks", { quick: "today", search: row.dataset.title }));
    });
  }
  function renderUrgentSection(container2, data) {
    var _a;
    const el = container2.querySelector("#urgentSection");
    const header = `
    <div class="dashboard-section__header">
      <h3><svg class="icon"><use href="#icon-alert"></use></svg>\u06A9\u0627\u0631\u0647\u0627\u06CC \u0645\u0647\u0645 \u0648 \u0641\u0648\u0631\u06CC</h3>
      <span class="dashboard-section__link" data-goto-query="true">\u0645\u0634\u0627\u0647\u062F\u0647 \u0647\u0645\u0647 \u2190</span>
    </div>`;
    const top5 = data.urgentImportantTasks.slice(0, 5);
    let body;
    if (!top5.length) {
      body = `<div class="empty-state--compact"><svg class="icon"><use href="#icon-check-circle"></use></svg><p>\u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u06A9\u0627\u0631 \u0641\u0648\u0631\u06CC \u06CC\u0627 \u0628\u0627 \u0627\u0647\u0645\u06CC\u062A \u0628\u0627\u0644\u0627 \u0628\u0627\u0632 \u0646\u06CC\u0633\u062A.</p></div>`;
    } else {
      body = top5.map(miniTaskRow).join("");
    }
    el.innerHTML = `<div class="card">${header}${body}</div>`;
    (_a = el.querySelector("[data-goto-query]")) == null ? void 0 : _a.addEventListener("click", () => navigateTo("tasks", { quick: "urgentImportant" }));
    el.querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("tasks", { quick: "urgentImportant", search: row.dataset.title }));
    });
  }
  function renderSidebarCards(container2, data) {
    container2.querySelector("#notesSection").innerHTML = `
    <div class="card">
      <div class="dashboard-section__header">
        <h3><svg class="icon"><use href="#icon-note"></use></svg>\u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627\u06CC \u0636\u0631\u0648\u0631\u06CC</h3>
        ${data.noteCount > 0 ? '<span class="dashboard-section__link" data-goto="notes">\u0647\u0645\u0647 \u2190</span>' : ""}
      </div>
      ${data.noteCount === 0 ? emptyComingSoon("icon-note", "\u0647\u0646\u0648\u0632 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u0631\u0641\u062A\u0646 \u0628\u0647 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627", "notes") : data.essentialNotes.length ? data.essentialNotes.map((n) => `
          <div class="mini-task-row" data-title="${escapeHtml3(n.title)}">
            <span class="mini-task-row__title">${escapeHtml3(n.title) || "(\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646)"}</span>
            <span class="badge badge--danger">\u0636\u0631\u0648\u0631\u06CC</span>
          </div>`).join("") : `<p class="text-sm text-muted">\u062F\u0631 \u062D\u0627\u0644 \u062D\u0627\u0636\u0631 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0636\u0631\u0648\u0631\u06CC\u200C\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A (${toPersianDigits(data.noteCount)} \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0639\u0627\u062F\u06CC \u0645\u0648\u062C\u0648\u062F \u0627\u0633\u062A).</p>`}
    </div>`;
    container2.querySelector("#notesSection").querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("notes", { search: row.dataset.title }));
    });
    container2.querySelector("#contactsSection").innerHTML = `
    <div class="card">
      <div class="dashboard-section__header">
        <h3><svg class="icon"><use href="#icon-users"></use></svg>\u0622\u062E\u0631\u06CC\u0646 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646</h3>
        ${data.contactCount > 0 ? '<span class="dashboard-section__link" data-goto="contacts">\u0647\u0645\u0647 \u2190</span>' : ""}
      </div>
      ${data.contactCount === 0 ? emptyComingSoon("icon-users", "\u0647\u0646\u0648\u0632 \u0645\u062E\u0627\u0637\u0628\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u0631\u0641\u062A\u0646 \u0628\u0647 \u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646", "contacts") : data.recentContacts.map((c) => `
          <div class="mini-task-row" data-name="${escapeHtml3(`${c.firstName || ""} ${c.lastName || ""}`.trim())}">
            <span class="mini-task-row__title">${escapeHtml3(`${c.firstName || ""} ${c.lastName || ""}`.trim())}</span>
            <span class="text-muted text-sm">${escapeHtml3(c.organization || c.position || "")}</span>
          </div>`).join("")}
    </div>`;
    container2.querySelector("#contactsSection").querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("contacts", { search: row.dataset.name }));
    });
    container2.querySelector("#ideasSection").innerHTML = `
    <div class="card">
      <div class="dashboard-section__header">
        <h3><svg class="icon"><use href="#icon-bulb"></use></svg>\u0627\u06CC\u062F\u0647\u200C\u0647\u0627\u06CC \u0627\u062E\u06CC\u0631</h3>
        ${data.ideaCount > 0 ? '<span class="dashboard-section__link" data-goto="ideas">\u0647\u0645\u0647 \u2190</span>' : ""}
      </div>
      ${data.ideaCount === 0 ? emptyComingSoon("icon-bulb", "\u0647\u0646\u0648\u0632 \u0627\u06CC\u062F\u0647\u200C\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u0631\u0641\u062A\u0646 \u0628\u0647 \u062F\u0641\u062A\u0631\u0686\u0647 \u0627\u06CC\u062F\u0647\u200C\u0647\u0627", "ideas") : data.recentIdeas.map((i) => `
          <div class="mini-task-row" data-title="${escapeHtml3(i.title)}">
            <span class="mini-task-row__title">${escapeHtml3(i.title)}</span>
            <span class="badge">${escapeHtml3(i.status || "")}</span>
          </div>`).join("")}
    </div>`;
    container2.querySelector("#ideasSection").querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("ideas", { search: row.dataset.title }));
    });
    container2.querySelector("#archiveSection").innerHTML = `
    <div class="card">
      <div class="dashboard-section__header">
        <h3><svg class="icon"><use href="#icon-folder"></use></svg>\u06A9\u0627\u0631\u067E\u0648\u0634\u0647 \u0648 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC \u0645\u062F\u0627\u0631\u06A9</h3>
        ${data.archiveCount > 0 ? '<span class="dashboard-section__link" data-goto="archive">\u0647\u0645\u0647 \u2190</span>' : ""}
      </div>
      ${data.archiveCount === 0 ? emptyComingSoon("icon-folder", "\u0647\u0646\u0648\u0632 \u0645\u062F\u0631\u06A9\u06CC \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u0631\u0641\u062A\u0646 \u0628\u0647 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC", "archive") : data.recentArchiveFiles.map((f) => `
          <div class="mini-task-row" data-file="${f.id}">
            <span class="mini-task-row__title">${escapeHtml3(f.title)}</span>
            <span class="text-muted text-sm">${isoToJalaliDisplay(f.dateISO)}</span>
          </div>`).join("")}
    </div>`;
    container2.querySelector("#archiveSection").querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("archive"));
    });
    container2.querySelector("#eventsSection").innerHTML = `
    <div class="card">
      <div class="dashboard-section__header">
        <h3><svg class="icon"><use href="#icon-calendar"></use></svg>\u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627\u06CC \u067E\u06CC\u0634\u200C\u0631\u0648</h3>
        ${data.upcomingItems.length > 0 ? '<span class="dashboard-section__link" data-goto="calendar">\u0647\u0645\u0647 \u2190</span>' : ""}
      </div>
      ${!data.upcomingItems.length ? emptyComingSoon("icon-calendar", "\u062A\u0627 \u06F1\u06F4 \u0631\u0648\u0632 \u0622\u06CC\u0646\u062F\u0647 \u0631\u0648\u06CC\u062F\u0627\u062F \u06CC\u0627 \u0645\u0646\u0627\u0633\u0628\u062A\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.", "\u0631\u0641\u062A\u0646 \u0628\u0647 \u062A\u0642\u0648\u06CC\u0645", "calendar") : data.upcomingItems.map((it) => `
          <div class="mini-task-row" data-date="${it.dateISO}">
            <span class="mini-task-row__title">${escapeHtml3(it.title)}</span>
            <span class="text-muted text-sm">${isoToJalaliDisplay(it.dateISO)}</span>
          </div>`).join("")}
    </div>`;
    container2.querySelector("#eventsSection").querySelectorAll(".mini-task-row").forEach((row) => {
      row.addEventListener("click", () => navigateTo("calendar", { date: row.dataset.date }));
    });
    container2.querySelectorAll("[data-goto]").forEach((el) => {
      el.addEventListener("click", () => navigateTo(el.dataset.goto));
    });
  }
  function renderCalendarWidget(container2, data) {
    const wrap = container2.querySelector("#miniCalendarCard");
    wrap.innerHTML = `
    <div class="dashboard-section__header"><h3><svg class="icon"><use href="#icon-calendar"></use></svg>\u062A\u0642\u0648\u06CC\u0645 \u0634\u0645\u0633\u06CC</h3></div>
    <div id="miniCalendarBody"></div>
  `;
    const markedDates = new Set(data.tasks.filter((t) => t.dueDateISO).map((t) => t.dueDateISO));
    renderMiniMonthCalendar(wrap.querySelector("#miniCalendarBody"), {
      markedIsoDates: markedDates,
      onDayClick: (iso) => navigateTo("calendar", { date: iso })
    });
  }
  function buildShell3() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-home"></use></svg>\u062F\u0627\u0634\u0628\u0648\u0631\u062F \u0627\u0635\u0644\u06CC</h2>
      <span class="text-sm text-muted">${isoToJalaliLong(todayISO())}</span>
    </div>
    <div id="statusBannerWrap"></div>
    <div class="grid grid--stats" id="statsGrid"></div>
    <div class="dashboard-grid">
      <div class="dashboard-main">
        <div class="dashboard-section" id="dailySummarySection"></div>
        <div class="dashboard-section" id="urgentSection"></div>
      </div>
      <div class="dashboard-sidebar">
        <div class="dashboard-section card" id="miniCalendarCard"></div>
        <div class="dashboard-section" id="notesSection"></div>
        <div class="dashboard-section" id="contactsSection"></div>
        <div class="dashboard-section" id="ideasSection"></div>
        <div class="dashboard-section" id="archiveSection"></div>
        <div class="dashboard-section" id="eventsSection"></div>
      </div>
    </div>
  `;
  }
  async function render3(container2) {
    let statusOk = true;
    let statusMessage = "";
    try {
      await getDb();
      await ensureSeedData();
      await cleanupLegacyTestRecords();
    } catch (err) {
      statusOk = false;
      statusMessage = "\u062E\u0637\u0627 \u062F\u0631 \u0627\u062A\u0635\u0627\u0644 \u0628\u0647 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u0645\u062D\u0644\u06CC: " + err.message;
    }
    container2.innerHTML = buildShell3();
    if (!statusOk) {
      container2.querySelector("#statusBannerWrap").innerHTML = `
      <div class="system-status error">
        <svg class="icon icon--sm"><use href="#icon-alert"></use></svg>
        ${statusMessage}
      </div>`;
      return;
    }
    const data = await buildDashboardData();
    renderStatsSection(container2, data);
    renderDailySummary(container2, data);
    renderUrgentSection(container2, data);
    renderCalendarWidget(container2, data);
    renderSidebarCards(container2, data);
  }

  // ../../PersonalDashboard/assets/js/modules/contacts.js
  var contacts_exports = {};
  __export(contacts_exports, {
    render: () => render4
  });

  // ../../PersonalDashboard/assets/js/utils/phoneValidate.js
  function normalizePhone(raw) {
    if (!raw) return "";
    return String(raw).replace(/[\s\-()]/g, "");
  }
  function validatePhone(raw) {
    if (!raw || !raw.trim()) return { valid: true };
    const normalized = normalizePhone(raw);
    if (!/^\+?\d+$/.test(normalized)) {
      return { valid: false, message: "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0641\u0642\u0637 \u0628\u0627\u06CC\u062F \u0634\u0627\u0645\u0644 \u0627\u0631\u0642\u0627\u0645 \u0628\u0627\u0634\u062F (\u062F\u0631 \u0635\u0648\u0631\u062A \u0646\u06CC\u0627\u0632 \u0628\u0627 + \u062F\u0631 \u0627\u0628\u062A\u062F\u0627)." };
    }
    const digitsOnly = normalized.replace(/^\+/, "");
    if (digitsOnly.length < 7 || digitsOnly.length > 14) {
      return { valid: false, message: "\u0637\u0648\u0644 \u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A." };
    }
    return { valid: true };
  }

  // ../../PersonalDashboard/assets/js/utils/referrerCycle.js
  function wouldCreateCycle(allContacts, contactId, candidateReferrerId) {
    if (!candidateReferrerId) return false;
    if (contactId && candidateReferrerId === contactId) return true;
    const byId = new Map(allContacts.map((c) => [c.id, c]));
    let current = byId.get(candidateReferrerId);
    const visited = /* @__PURE__ */ new Set();
    while (current && current.referrerId) {
      if (visited.has(current.id)) break;
      visited.add(current.id);
      if (current.referrerId === contactId) return true;
      current = byId.get(current.referrerId);
    }
    return false;
  }

  // ../../PersonalDashboard/assets/js/utils/exportUtils.js
  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, filename);
  }
  function downloadExcel(rows, filename, sheetName = "Sheet1") {
    if (!window.XLSX) {
      throw new Error("\u06A9\u062A\u0627\u0628\u062E\u0627\u0646\u0647 \u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.");
    }
    const worksheet = window.XLSX.utils.json_to_sheet(rows);
    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    window.XLSX.writeFile(workbook, filename);
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // ../../PersonalDashboard/assets/js/modules/contacts.js
  var state3 = {
    search: "",
    relationTypeId: "",
    sortBy: "nameAsc"
  };
  var relationTypesCache = [];
  var rootContainer3 = null;
  function escapeHtml4(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function fullName(c) {
    return `${c.firstName || ""} ${c.lastName || ""}`.trim() || "(\u0628\u062F\u0648\u0646 \u0646\u0627\u0645)";
  }
  function initials(c) {
    const a = (c.firstName || "").trim()[0] || "";
    const b = (c.lastName || "").trim()[0] || "";
    return (a + b).toUpperCase() || "?";
  }
  function relationTypeName(id) {
    const r = relationTypesCache.find((x) => x.id === id);
    return r ? r.title : "";
  }
  async function loadContacts() {
    return dbGetAll(STORES.CONTACTS);
  }
  function applyFiltersAndSort2(contacts) {
    let list = contacts.slice();
    if (state3.search.trim()) {
      const q = state3.search.trim().toLowerCase();
      list = list.filter((c) => [c.firstName, c.lastName, c.organization, c.position, c.phone1, c.phone2, c.city].some((f) => (f || "").toLowerCase().includes(q)));
    }
    if (state3.relationTypeId) list = list.filter((c) => c.relationTypeId === state3.relationTypeId);
    list.sort((a, b) => {
      switch (state3.sortBy) {
        case "nameDesc":
          return fullName(b).localeCompare(fullName(a), "fa");
        case "createdDesc":
          return (b.createdAt || "").localeCompare(a.createdAt || "");
        case "organization":
          return (a.organization || "").localeCompare(b.organization || "", "fa");
        case "nameAsc":
        default:
          return fullName(a).localeCompare(fullName(b), "fa");
      }
    });
    return list;
  }
  function contactCardHtml(c) {
    const meta = [relationTypeName(c.relationTypeId), c.organization, c.position, c.phone1].filter(Boolean);
    return `
    <div class="contact-card" data-id="${c.id}">
      <div class="contact-avatar">${initials(c)}</div>
      <div class="contact-card__main">
        <div class="contact-card__name">${escapeHtml4(fullName(c))}</div>
        <div class="contact-card__meta">${meta.map((m) => `<span>${escapeHtml4(m)}</span>`).join("<span>\xB7</span>")}</div>
      </div>
      <div class="contact-card__actions">
        <button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
        <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
      </div>
    </div>
  `;
  }
  async function refreshList2(container2) {
    const all = await loadContacts();
    const filtered = applyFiltersAndSort2(all);
    const listEl = container2.querySelector("#contactListEl");
    const countEl = container2.querySelector("#contactCount");
    if (countEl) countEl.textContent = `${toPersianDigits(all.length)} \u0645\u062E\u0627\u0637\u0628`;
    if (!filtered.length) {
      listEl.innerHTML = `
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-users"></use></svg>
        <p>${all.length ? "\u0645\u0648\u0631\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0634\u0631\u0627\u06CC\u0637 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F." : "\u0647\u0646\u0648\u0632 \u0645\u062E\u0627\u0637\u0628\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}</p>
      </div>`;
      return;
    }
    listEl.innerHTML = filtered.map(contactCardHtml).join("");
    listEl.querySelectorAll(".contact-card").forEach((card) => {
      const id = card.dataset.id;
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-action]")) return;
        openDetail(id);
      });
      card.querySelector('[data-action="edit"]').addEventListener("click", async () => {
        const contact = all.find((c) => c.id === id);
        openContactForm(contact);
      });
      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        const contact = all.find((c) => c.id === id);
        await deleteContact(contact);
      });
    });
  }
  async function deleteContact(contact) {
    const allContacts = await loadContacts();
    const referredCount = allContacts.filter((c) => c.referrerId === contact.id).length;
    let message = `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \xAB${escapeHtml4(fullName(contact))}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0642\u0627\u0628\u0644 \u0628\u0627\u0632\u06AF\u0634\u062A \u0646\u06CC\u0633\u062A.`;
    if (referredCount > 0) {
      message += ` \u0627\u06CC\u0646 \u0634\u062E\u0635 \u0628\u0647\u200C\u0639\u0646\u0648\u0627\u0646 \u0645\u0639\u0631\u0641 ${toPersianDigits(referredCount)} \u0645\u062E\u0627\u0637\u0628 \u062F\u06CC\u06AF\u0631 \u062B\u0628\u062A \u0634\u062F\u0647\u061B \u067E\u0633 \u0627\u0632 \u062D\u0630\u0641\u060C \u0641\u06CC\u0644\u062F \xAB\u0634\u062E\u0635 \u0645\u0639\u0631\u0641\xBB \u0622\u0646\u200C\u0647\u0627 \u062E\u0627\u0644\u06CC \u0645\u06CC\u200C\u0634\u0648\u062F.`;
    }
    const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0645\u062E\u0627\u0637\u0628", message, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
    if (!ok) return;
    try {
      for (const c of allContacts) {
        if (c.referrerId === contact.id) {
          await dbPut(STORES.CONTACTS, { ...c, referrerId: null });
        }
      }
      await dbDelete(STORES.CONTACTS, contact.id);
      showSuccess("\u0645\u062E\u0627\u0637\u0628 \u062D\u0630\u0641 \u0634\u062F.");
      await refreshList2(rootContainer3);
    } catch (err) {
      showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0645\u062E\u0627\u0637\u0628: " + err.message);
    }
  }
  async function openDetail(contactId) {
    const allContacts = await loadContacts();
    const c = allContacts.find((x) => x.id === contactId);
    if (!c) {
      showError("\u0627\u06CC\u0646 \u0645\u062E\u0627\u0637\u0628 \u062F\u06CC\u06AF\u0631 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A.");
      return;
    }
    const referrer = c.referrerId ? allContacts.find((x) => x.id === c.referrerId) : null;
    const referred = allContacts.filter((x) => x.referrerId === c.id);
    const age = c.birthDateISO ? calculateAge(c.birthDateISO) : null;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
    <div class="contact-detail__header">
      <div class="contact-detail__avatar">${initials(c)}</div>
      <div class="contact-detail__name">${escapeHtml4(fullName(c))}</div>
      <div class="contact-detail__sub">${[relationTypeName(c.relationTypeId), c.position, c.organization].filter(Boolean).map(escapeHtml4).join(" \xB7 ")}</div>
    </div>
    <div class="detail-grid">
      <div class="detail-grid__item"><label>\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633</label><div>${escapeHtml4(c.phone1) || "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u062F\u0648\u0645</label><div>${escapeHtml4(c.phone2) || "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u0634\u0647\u0631</label><div>${escapeHtml4(c.city) || "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u0648\u0627\u062D\u062F \u0633\u0627\u0632\u0645\u0627\u0646\u06CC</label><div>${escapeHtml4(c.unit) || "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u062A\u0627\u0631\u06CC\u062E \u062A\u0648\u0644\u062F</label><div>${c.birthDateISO ? isoToJalaliDisplay(c.birthDateISO) : "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u0633\u0646</label><div>${age !== null ? toPersianDigits(age) + " \u0633\u0627\u0644" : "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u062A\u0627\u0631\u06CC\u062E \u0622\u0634\u0646\u0627\u06CC\u06CC</label><div>${c.metDateISO ? isoToJalaliDisplay(c.metDateISO) : "\u2014"}</div></div>
      <div class="detail-grid__item"><label>\u062A\u0627\u0631\u06CC\u062E \u062B\u0628\u062A</label><div>${c.createdAt ? isoToJalaliLong(c.createdAt.slice(0, 10)) : "\u2014"}</div></div>
    </div>
    ${c.description ? `<div class="detail-section"><h4><svg class="icon"><use href="#icon-note"></use></svg>\u062A\u0648\u0636\u06CC\u062D\u0627\u062A</h4><p class="text-sm">${escapeHtml4(c.description)}</p></div>` : ""}

    <div class="detail-section">
      <h4><svg class="icon"><use href="#icon-link"></use></svg>\u0634\u062E\u0635 \u0645\u0639\u0631\u0641</h4>
      ${referrer ? `<span class="related-contact-chip" data-goto="${referrer.id}"><span class="avatar-xs">${initials(referrer)}</span>${escapeHtml4(fullName(referrer))}</span>` : '<p class="text-sm text-muted">\u0645\u0639\u0631\u0641\u06CC\u200C\u0646\u0634\u062F\u0647 (\u0645\u0633\u062A\u0642\u06CC\u0645 \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A)</p>'}
    </div>

    <div class="detail-section">
      <h4><svg class="icon"><use href="#icon-share"></use></svg>\u0627\u0641\u0631\u0627\u062F \u0645\u0639\u0631\u0641\u06CC\u200C\u0634\u062F\u0647 \u062A\u0648\u0633\u0637 \u0627\u06CC\u0634\u0627\u0646 (${toPersianDigits(referred.length)})</h4>
      ${referred.length ? referred.map((r) => `<span class="related-contact-chip" data-goto="${r.id}"><span class="avatar-xs">${initials(r)}</span>${escapeHtml4(fullName(r))}</span>`).join("") : '<p class="text-sm text-muted">\u062A\u0627\u06A9\u0646\u0648\u0646 \u06A9\u0633\u06CC \u0631\u0627 \u0645\u0639\u0631\u0641\u06CC \u0646\u06A9\u0631\u062F\u0647 \u0627\u0633\u062A.</p>'}
    </div>

    <div class="detail-section">
      <h4><svg class="icon"><use href="#icon-clock"></use></svg>\u0633\u0648\u0627\u0628\u0642 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC</h4>
      <div id="interactionListWrap"></div>
      <div class="inline-add-row" style="margin-top:10px">
        <input type="text" id="interactionNoteInput" placeholder="\u062B\u0628\u062A \u06CC\u06A9 \u062A\u0645\u0627\u0633 \u06CC\u0627 \u0631\u0648\u06CC\u062F\u0627\u062F \u062C\u062F\u06CC\u062F...">
        <button type="button" class="btn btn--sm btn--primary" id="btnAddInteraction">\u0627\u0641\u0632\u0648\u062F\u0646</button>
      </div>
    </div>

    <div class="flex gap-2 mt-4" style="justify-content:flex-start">
      <button type="button" class="btn btn--outline" id="btnEditFromDetail"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg> \u0648\u06CC\u0631\u0627\u06CC\u0634</button>
      <button type="button" class="btn btn--danger" id="btnDeleteFromDetail"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg> \u062D\u0630\u0641</button>
    </div>
  `;
    function renderInteractions(list) {
      const el = wrap.querySelector("#interactionListWrap");
      const sorted = (list || []).slice().sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || ""));
      if (!sorted.length) {
        el.innerHTML = '<p class="text-sm text-muted">\u0647\u0646\u0648\u0632 \u0633\u0627\u0628\u0642\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.</p>';
        return;
      }
      el.innerHTML = sorted.map((it) => `
      <div class="interaction-item">
        <div class="interaction-item__date">${isoToJalaliDisplay(it.dateISO)}</div>
        <div>${escapeHtml4(it.note)}</div>
      </div>
    `).join("");
    }
    renderInteractions(c.interactionLog || []);
    const modal = openModal({ title: "\u062C\u0632\u0626\u06CC\u0627\u062A \u0645\u062E\u0627\u0637\u0628", content: wrap, size: "md" });
    wrap.querySelectorAll("[data-goto]").forEach((chip) => {
      chip.addEventListener("click", () => {
        modal.close();
        openDetail(chip.dataset.goto);
      });
    });
    wrap.querySelector("#btnAddInteraction").addEventListener("click", async () => {
      const input = wrap.querySelector("#interactionNoteInput");
      const note = input.value.trim();
      if (!note) {
        showError("\u0645\u062A\u0646 \u0633\u0627\u0628\u0642\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        return;
      }
      try {
        const fresh = (await loadContacts()).find((x) => x.id === c.id);
        const updatedLog = [...fresh.interactionLog || [], { id: generateId(), dateISO: todayISO(), note }];
        await dbPut(STORES.CONTACTS, { ...fresh, interactionLog: updatedLog });
        c.interactionLog = updatedLog;
        renderInteractions(updatedLog);
        input.value = "";
        showSuccess("\u0633\u0627\u0628\u0642\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC \u062B\u0628\u062A \u0634\u062F.");
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u062B\u0628\u062A \u0633\u0627\u0628\u0642\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u06CC: " + err.message);
      }
    });
    wrap.querySelector("#btnEditFromDetail").addEventListener("click", () => {
      modal.close();
      openContactForm(c);
    });
    wrap.querySelector("#btnDeleteFromDetail").addEventListener("click", async () => {
      modal.close();
      await deleteContact(c);
    });
  }
  function relationTypeOptionsHtml(selectedId) {
    return relationTypesCache.map((r) => `<option value="${r.id}" ${r.id === selectedId ? "selected" : ""}>${escapeHtml4(r.title)}</option>`).join("") + '<option value="__new__">+ \u0627\u0641\u0632\u0648\u062F\u0646 \u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637 \u062C\u062F\u06CC\u062F...</option>';
  }
  function checkDuplicate(allContacts, payload, editingId) {
    const normPhone = normalizePhone(payload.phone1);
    return allContacts.find((c) => c.id !== editingId && (normPhone && normalizePhone(c.phone1) === normPhone || (c.firstName || "").trim().toLowerCase() === payload.firstName.trim().toLowerCase() && (c.lastName || "").trim().toLowerCase() === payload.lastName.trim().toLowerCase() && payload.firstName.trim()));
  }
  async function openContactForm(existingContact) {
    var _a;
    const isEdit = !!existingContact;
    const allContacts = await loadContacts();
    const c = existingContact || {
      id: null,
      firstName: "",
      lastName: "",
      birthDateISO: "",
      phone1: "",
      phone2: "",
      organization: "",
      unit: "",
      position: "",
      city: "",
      relationTypeId: ((_a = relationTypesCache[0]) == null ? void 0 : _a.id) || "",
      metDateISO: "",
      referrerId: "",
      description: "",
      interactionLog: []
    };
    const form = document.createElement("form");
    form.className = "form-grid form-grid--2col";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field"><label for="f_firstName">\u0646\u0627\u0645 *</label><input type="text" id="f_firstName" required maxlength="100" value="${escapeHtml4(c.firstName)}"></div>
    <div class="form-field"><label for="f_lastName">\u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC</label><input type="text" id="f_lastName" maxlength="100" value="${escapeHtml4(c.lastName)}"></div>
    <div class="form-field" id="f_birthDate_wrap"></div>
    <div class="form-field"><label for="f_phone1">\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633</label><input type="text" id="f_phone1" value="${escapeHtml4(c.phone1)}" placeholder="09xxxxxxxxx" dir="ltr"></div>
    <div class="form-field"><label for="f_phone2">\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u062F\u0648\u0645</label><input type="text" id="f_phone2" value="${escapeHtml4(c.phone2)}" dir="ltr"></div>
    <div class="form-field"><label for="f_organization">\u0633\u0627\u0632\u0645\u0627\u0646 \u06CC\u0627 \u0645\u062C\u0645\u0648\u0639\u0647</label><input type="text" id="f_organization" value="${escapeHtml4(c.organization)}"></div>
    <div class="form-field"><label for="f_unit">\u0648\u0627\u062D\u062F \u0633\u0627\u0632\u0645\u0627\u0646\u06CC</label><input type="text" id="f_unit" value="${escapeHtml4(c.unit)}"></div>
    <div class="form-field"><label for="f_position">\u0633\u0645\u062A \u06CC\u0627 \u0639\u0646\u0648\u0627\u0646 \u0634\u063A\u0644\u06CC</label><input type="text" id="f_position" value="${escapeHtml4(c.position)}"></div>
    <div class="form-field"><label for="f_city">\u0634\u0647\u0631</label><input type="text" id="f_city" value="${escapeHtml4(c.city)}"></div>
    <div class="form-field">
      <label for="f_relationType">\u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637</label>
      <select id="f_relationType">${relationTypeOptionsHtml(c.relationTypeId)}</select>
    </div>
    <div class="form-field" id="f_metDate_wrap"></div>
    <div class="form-field form-field--full" id="f_referrer_wrap"></div>
    <div class="form-field form-field--full"><label for="f_description">\u062A\u0648\u0636\u06CC\u062D\u0627\u062A</label><textarea id="f_description" rows="2">${escapeHtml4(c.description)}</textarea></div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">${isEdit ? "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A" : "\u062B\u0628\u062A \u0645\u062E\u0627\u0637\u0628"}</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const birthDateField = createJalaliDateField({ id: "f_birthDate", label: "\u062A\u0627\u0631\u06CC\u062E \u062A\u0648\u0644\u062F", initialISO: c.birthDateISO });
    form.querySelector("#f_birthDate_wrap").replaceWith(birthDateField.wrapper);
    birthDateField.wrapper.id = "f_birthDate_wrap";
    const metDateField = createJalaliDateField({ id: "f_metDate", label: "\u062A\u0627\u0631\u06CC\u062E \u0622\u0634\u0646\u0627\u06CC\u06CC", initialISO: c.metDateISO });
    form.querySelector("#f_metDate_wrap").replaceWith(metDateField.wrapper);
    metDateField.wrapper.id = "f_metDate_wrap";
    const sortedContactsForPicker = allContacts.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), "fa"));
    const referrerField = createContactPickerField({
      id: "f_referrer",
      label: "\u0634\u062E\u0635 \u0645\u0639\u0631\u0641",
      contacts: sortedContactsForPicker,
      initialId: c.referrerId,
      excludeId: c.id || "",
      placeholder: "\u062C\u0633\u062A\u200C\u0648\u062C\u0648\u06CC \u0645\u062E\u0627\u0637\u0628 \u0645\u0639\u0631\u0641 (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)..."
    });
    form.querySelector("#f_referrer_wrap").replaceWith(referrerField.wrapper);
    referrerField.wrapper.id = "f_referrer_wrap";
    const modal = openModal({ title: isEdit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0645\u062E\u0627\u0637\u0628" : "\u062B\u0628\u062A \u0645\u062E\u0627\u0637\u0628 \u062C\u062F\u06CC\u062F", content: form, size: "md" });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    form.querySelector("#f_relationType").addEventListener("change", async (e) => {
      if (e.target.value === "__new__") {
        const name = window.prompt("\u0646\u0627\u0645 \u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:");
        if (name && name.trim()) {
          try {
            const newType = await addRelationType(name);
            relationTypesCache = await getRelationTypes();
            e.target.innerHTML = relationTypeOptionsHtml(newType.id);
          } catch (err) {
            showError(err.message);
            e.target.value = c.relationTypeId || "";
          }
        } else {
          e.target.value = c.relationTypeId || "";
        }
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const firstName = form.querySelector("#f_firstName").value.trim();
      if (!firstName) {
        showError("\u0646\u0627\u0645 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        form.querySelector("#f_firstName").focus();
        return;
      }
      const phone1 = form.querySelector("#f_phone1").value.trim();
      const phone2 = form.querySelector("#f_phone2").value.trim();
      const phoneCheck1 = validatePhone(phone1);
      if (!phoneCheck1.valid) {
        showError("\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633: " + phoneCheck1.message);
        return;
      }
      const phoneCheck2 = validatePhone(phone2);
      if (!phoneCheck2.valid) {
        showError("\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u062F\u0648\u0645: " + phoneCheck2.message);
        return;
      }
      const referrerId = referrerField.getValue();
      if (referrerId && wouldCreateCycle(allContacts, c.id, referrerId)) {
        showError("\u0627\u06CC\u0646 \u0627\u0646\u062A\u062E\u0627\u0628 \u0628\u0627\u0639\u062B \u0627\u06CC\u062C\u0627\u062F \u06CC\u06A9 \u0686\u0631\u062E\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u062F\u0631 \u0632\u0646\u062C\u06CC\u0631\u0647 \u0645\u0639\u0631\u0641\u200C\u0647\u0627 \u0645\u06CC\u200C\u0634\u0648\u062F \u0648 \u067E\u0630\u06CC\u0631\u0641\u062A\u0647 \u0646\u06CC\u0633\u062A.");
        return;
      }
      const payload = {
        id: c.id || generateId(),
        firstName,
        lastName: form.querySelector("#f_lastName").value.trim(),
        birthDateISO: birthDateField.getValue(),
        phone1,
        phone2,
        organization: form.querySelector("#f_organization").value.trim(),
        unit: form.querySelector("#f_unit").value.trim(),
        position: form.querySelector("#f_position").value.trim(),
        city: form.querySelector("#f_city").value.trim(),
        relationTypeId: form.querySelector("#f_relationType").value || null,
        metDateISO: metDateField.getValue(),
        referrerId: referrerId || null,
        description: form.querySelector("#f_description").value.trim(),
        interactionLog: c.interactionLog || [],
        createdAt: c.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (!isEdit) {
        const dup = checkDuplicate(allContacts, payload, null);
        if (dup) {
          const proceed = await confirmDialog({
            title: "\u0627\u062D\u062A\u0645\u0627\u0644 \u0645\u062E\u0627\u0637\u0628 \u062A\u06A9\u0631\u0627\u0631\u06CC",
            message: `\u0645\u062E\u0627\u0637\u0628\u06CC \u0628\u0627 \u0646\u0627\u0645 \u06CC\u0627 \u0634\u0645\u0627\u0631\u0647 \u0645\u0634\u0627\u0628\u0647 \xAB${escapeHtml4(fullName(dup))}\xBB \u0642\u0628\u0644\u0627\u064B \u062B\u0628\u062A \u0634\u062F\u0647 \u0627\u0633\u062A. \u0622\u06CC\u0627 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u06CC\u062F \u0647\u0645\u0686\u0646\u0627\u0646 \u0627\u06CC\u0646 \u0645\u062E\u0627\u0637\u0628 \u062C\u062F\u06CC\u062F \u0631\u0627 \u062B\u0628\u062A \u06A9\u0646\u06CC\u062F\u061F`,
            confirmText: "\u0628\u0644\u0647\u060C \u062B\u0628\u062A \u0634\u0648\u062F",
            danger: false
          });
          if (!proceed) return;
        }
      }
      try {
        if (isEdit) {
          await dbPut(STORES.CONTACTS, payload);
          showSuccess("\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u0645\u062E\u0627\u0637\u0628 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
        } else {
          await dbAdd(STORES.CONTACTS, payload);
          showSuccess("\u0645\u062E\u0627\u0637\u0628 \u062C\u062F\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F.");
        }
        modal.close();
        await refreshList2(rootContainer3);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0645\u062E\u0627\u0637\u0628: " + err.message + " \u2014 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
    });
  }
  function openBulkAddForm() {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
    <p class="text-sm text-muted">
      \u0647\u0631 \u0645\u062E\u0627\u0637\u0628 \u0631\u0627 \u062F\u0631 \u06CC\u06A9 \u062E\u0637\u060C \u0628\u0647 \u0634\u06A9\u0644 \xAB\u0646\u0627\u0645, \u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC, \u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633\xBB \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F. \u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC \u0648 \u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0627\u062E\u062A\u06CC\u0627\u0631\u06CC\u200C\u0627\u0646\u062F.
    </p>
    <div class="form-field">
      <textarea id="bulkTextarea" rows="8" placeholder="\u0639\u0644\u06CC, \u0631\u0636\u0627\u06CC\u06CC, 09121234567
\u0632\u0647\u0631\u0627, \u0627\u062D\u0645\u062F\u06CC, 09351234567
\u0645\u062D\u0645\u062F"></textarea>
    </div>
    <div class="flex gap-2" style="justify-content:flex-start">
      <button type="button" class="btn btn--primary" id="btnBulkSubmit">\u062B\u0628\u062A \u0647\u0645\u0647</button>
      <button type="button" class="btn btn--outline" id="btnBulkCancel">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const modal = openModal({ title: "\u062B\u0628\u062A \u06AF\u0631\u0648\u0647\u06CC \u0645\u062E\u0627\u0637\u0628\u06CC\u0646", content: wrap, size: "md" });
    wrap.querySelector("#btnBulkCancel").addEventListener("click", () => modal.close());
    wrap.querySelector("#btnBulkSubmit").addEventListener("click", async () => {
      var _a;
      const text = wrap.querySelector("#bulkTextarea").value;
      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!lines.length) {
        showError("\u0647\u06CC\u0686 \u062E\u0637\u06CC \u0628\u0631\u0627\u06CC \u062B\u0628\u062A \u0648\u0627\u0631\u062F \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.");
        return;
      }
      let successCount = 0;
      let skippedCount = 0;
      for (const line of lines) {
        const parts = line.split(",").map((p) => p.trim());
        const [firstName, lastName = "", phone1 = ""] = parts;
        if (!firstName) {
          skippedCount += 1;
          continue;
        }
        const phoneCheck = validatePhone(phone1);
        try {
          await dbAdd(STORES.CONTACTS, {
            id: generateId(),
            firstName,
            lastName,
            birthDateISO: "",
            phone1: phoneCheck.valid ? phone1 : "",
            phone2: "",
            organization: "",
            unit: "",
            position: "",
            city: "",
            relationTypeId: ((_a = relationTypesCache[0]) == null ? void 0 : _a.id) || null,
            metDateISO: "",
            referrerId: null,
            description: phoneCheck.valid || !phone1 ? "" : `\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u0648\u0627\u0631\u062F\u200C\u0634\u062F\u0647 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0628\u0648\u062F \u0648 \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F: ${phone1}`,
            interactionLog: [],
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          });
          successCount += 1;
        } catch (err) {
          skippedCount += 1;
        }
      }
      modal.close();
      showSuccess(`${toPersianDigits(successCount)} \u0645\u062E\u0627\u0637\u0628 \u062B\u0628\u062A \u0634\u062F${skippedCount ? ` (${toPersianDigits(skippedCount)} \u062E\u0637 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 \u0631\u062F \u0634\u062F)` : ""}.`);
      await refreshList2(rootContainer3);
    });
  }
  async function exportContacts(format) {
    const all = await loadContacts();
    if (!all.length) {
      showError("\u0647\u06CC\u0686 \u0645\u062E\u0627\u0637\u0628\u06CC \u0628\u0631\u0627\u06CC \u062E\u0631\u0648\u062C\u06CC \u06AF\u0631\u0641\u062A\u0646 \u0648\u062C\u0648\u062F \u0646\u062F\u0627\u0631\u062F.");
      return;
    }
    if (format === "json") {
      downloadJson(all, `contacts-${todayISO()}.json`);
      showSuccess("\u062E\u0631\u0648\u062C\u06CC JSON \u0645\u062E\u0627\u0637\u0628\u06CC\u0646 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
      return;
    }
    try {
      const rows = all.map((c) => ({
        "\u0646\u0627\u0645": c.firstName || "",
        "\u0646\u0627\u0645 \u062E\u0627\u0646\u0648\u0627\u062F\u06AF\u06CC": c.lastName || "",
        "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633": c.phone1 || "",
        "\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633 \u062F\u0648\u0645": c.phone2 || "",
        "\u0633\u0627\u0632\u0645\u0627\u0646": c.organization || "",
        "\u0648\u0627\u062D\u062F \u0633\u0627\u0632\u0645\u0627\u0646\u06CC": c.unit || "",
        "\u0633\u0645\u062A": c.position || "",
        "\u0634\u0647\u0631": c.city || "",
        "\u0646\u0648\u0639 \u0627\u0631\u062A\u0628\u0627\u0637": relationTypeName(c.relationTypeId),
        "\u062A\u0627\u0631\u06CC\u062E \u062A\u0648\u0644\u062F": c.birthDateISO ? isoToJalaliDisplay(c.birthDateISO) : "",
        "\u062A\u0627\u0631\u06CC\u062E \u0622\u0634\u0646\u0627\u06CC\u06CC": c.metDateISO ? isoToJalaliDisplay(c.metDateISO) : "",
        "\u0634\u062E\u0635 \u0645\u0639\u0631\u0641": c.referrerId ? fullName(all.find((x) => x.id === c.referrerId) || {}) : "",
        "\u062A\u0648\u0636\u06CC\u062D\u0627\u062A": c.description || ""
      }));
      downloadExcel(rows, `contacts-${todayISO()}.xlsx`, "\u0645\u062E\u0627\u0637\u0628\u06CC\u0646");
      showSuccess("\u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
    } catch (err) {
      showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0647\u06CC\u0647 \u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644: " + err.message);
    }
  }
  function buildShell4() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-users"></use></svg>\u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646 <span class="text-sm text-muted" id="contactCount"></span></h2>
      <div class="flex gap-2">
        <button class="btn btn--outline btn--sm" id="btnExportJson">\u062E\u0631\u0648\u062C\u06CC JSON</button>
        <button class="btn btn--outline btn--sm" id="btnExportExcel">\u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644</button>
        <button class="btn btn--outline" id="btnBulkAdd">\u062B\u0628\u062A \u06AF\u0631\u0648\u0647\u06CC</button>
        <button class="btn btn--primary" id="btnNewContact">
          <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u0645\u062E\u0627\u0637\u0628 \u062C\u062F\u06CC\u062F
        </button>
      </div>
    </div>
    <div class="toolbar">
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648 \u062F\u0631 \u0646\u0627\u0645\u060C \u0633\u0627\u0632\u0645\u0627\u0646\u060C \u0633\u0645\u062A \u06CC\u0627 \u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633..." value="${escapeHtml4(state3.search)}">
        <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
      </div>
      <select id="filterRelationType">
        <option value="">\u0647\u0645\u0647 \u0627\u0646\u0648\u0627\u0639 \u0627\u0631\u062A\u0628\u0627\u0637</option>
        ${relationTypesCache.map((r) => `<option value="${r.id}" ${r.id === state3.relationTypeId ? "selected" : ""}>${escapeHtml4(r.title)}</option>`).join("")}
      </select>
      <select id="sortBy">
        <option value="nameAsc" ${state3.sortBy === "nameAsc" ? "selected" : ""}>\u0646\u0627\u0645 (\u0627\u0644\u0641 \u062A\u0627 \u06CC)</option>
        <option value="nameDesc" ${state3.sortBy === "nameDesc" ? "selected" : ""}>\u0646\u0627\u0645 (\u06CC \u062A\u0627 \u0627\u0644\u0641)</option>
        <option value="createdDesc" ${state3.sortBy === "createdDesc" ? "selected" : ""}>\u062C\u062F\u06CC\u062F\u062A\u0631\u06CC\u0646 \u062B\u0628\u062A</option>
        <option value="organization" ${state3.sortBy === "organization" ? "selected" : ""}>\u0633\u0627\u0632\u0645\u0627\u0646</option>
      </select>
    </div>
    <div class="contact-list" id="contactListEl"></div>
    <button type="button" class="fab" id="fabNewContact" aria-label="\u0645\u062E\u0627\u0637\u0628 \u062C\u062F\u06CC\u062F">
      <svg class="icon"><use href="#icon-plus"></use></svg>
    </button>
  `;
  }
  function wireToolbar2(container2) {
    const searchInput = container2.querySelector("#searchInput");
    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state3.search = searchInput.value;
        refreshList2(container2);
      }, 250);
    });
    container2.querySelector("#filterRelationType").addEventListener("change", (e) => {
      state3.relationTypeId = e.target.value;
      refreshList2(container2);
    });
    container2.querySelector("#sortBy").addEventListener("change", (e) => {
      state3.sortBy = e.target.value;
      refreshList2(container2);
    });
    container2.querySelector("#btnNewContact").addEventListener("click", () => openContactForm());
    container2.querySelector("#fabNewContact").addEventListener("click", () => openContactForm());
    container2.querySelector("#btnBulkAdd").addEventListener("click", () => openBulkAddForm());
    container2.querySelector("#btnExportJson").addEventListener("click", () => exportContacts("json"));
    container2.querySelector("#btnExportExcel").addEventListener("click", () => exportContacts("excel"));
  }
  async function render4(container2, query) {
    rootContainer3 = container2;
    relationTypesCache = await getRelationTypes();
    if (query && query.search) {
      state3.search = query.search;
    }
    container2.innerHTML = buildShell4();
    wireToolbar2(container2);
    await refreshList2(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/network.js
  var network_exports = {};
  __export(network_exports, {
    render: () => render5
  });
  var networkInstance = null;
  var allContactsCache = [];
  var relationTypesCache2 = [];
  var rootContainer4 = null;
  var selectedNodeId = null;
  function escapeHtml5(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function fullName2(c) {
    return `${c.firstName || ""} ${c.lastName || ""}`.trim() || "(\u0628\u062F\u0648\u0646 \u0646\u0627\u0645)";
  }
  function relationTypeName2(id) {
    const r = relationTypesCache2.find((x) => x.id === id);
    return r ? r.title : "";
  }
  var NODE_COLOR = { background: "#ffffff", border: "#14b8a6" };
  var NODE_COLOR_SELECTED = { background: "#0b1b33", border: "#0b1b33" };
  var NODE_FONT = { color: "#0b1b33", face: "Vazirmatn, sans-serif", size: 13 };
  var NODE_FONT_SELECTED = { color: "#ffffff", face: "Vazirmatn, sans-serif", size: 13 };
  function buildGraphData(contacts) {
    const referredCountMap = {};
    contacts.forEach((c) => {
      if (c.referrerId) referredCountMap[c.referrerId] = (referredCountMap[c.referrerId] || 0) + 1;
    });
    const nodes = contacts.map((c) => ({
      id: c.id,
      label: fullName2(c),
      shape: "dot",
      size: 16 + Math.min(referredCountMap[c.id] || 0, 6) * 3,
      color: NODE_COLOR,
      font: NODE_FONT,
      borderWidth: 2
    }));
    const edges = contacts.filter((c) => c.referrerId && contacts.some((x) => x.id === c.referrerId)).map((c) => ({
      id: `${c.referrerId}->${c.id}`,
      from: c.referrerId,
      to: c.id,
      arrows: "to",
      color: { color: "#c7ccd3", highlight: "#14b8a6" },
      smooth: { type: "cubicBezier", roundness: 0.5 }
    }));
    return { nodes, edges };
  }
  function getConnectedComponent(contacts, nodeId) {
    const adjacency = {};
    contacts.forEach((c) => {
      adjacency[c.id] = [];
    });
    contacts.forEach((c) => {
      if (c.referrerId && adjacency[c.referrerId]) {
        adjacency[c.referrerId].push(c.id);
        adjacency[c.id].push(c.referrerId);
      }
    });
    const visited = /* @__PURE__ */ new Set([nodeId]);
    const directNeighbors = new Set(adjacency[nodeId] || []);
    const queue = [...adjacency[nodeId] || []];
    while (queue.length) {
      const cur = queue.shift();
      if (visited.has(cur)) continue;
      visited.add(cur);
      (adjacency[cur] || []).forEach((n) => {
        if (!visited.has(n)) queue.push(n);
      });
    }
    return { all: visited, direct: directNeighbors };
  }
  function renderDetailPanel(panelEl, contactId) {
    if (!contactId) {
      panelEl.innerHTML = `
      <div class="network-detail-placeholder">
        <svg class="icon"><use href="#icon-share"></use></svg>
        <p>\u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647 \u062C\u0632\u0626\u06CC\u0627\u062A\u060C \u0631\u0648\u06CC \u06CC\u06A9\u06CC \u0627\u0632 \u06AF\u0631\u0647\u200C\u0647\u0627\u06CC \u0646\u0645\u0648\u062F\u0627\u0631 \u06A9\u0644\u06CC\u06A9 \u06A9\u0646\u06CC\u062F.</p>
      </div>`;
      return;
    }
    const c = allContactsCache.find((x) => x.id === contactId);
    if (!c) {
      panelEl.innerHTML = '<p class="text-sm text-muted">\u0627\u06CC\u0646 \u0645\u062E\u0627\u0637\u0628 \u062F\u06CC\u06AF\u0631 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A.</p>';
      return;
    }
    const referrer = c.referrerId ? allContactsCache.find((x) => x.id === c.referrerId) : null;
    const referred = allContactsCache.filter((x) => x.referrerId === c.id);
    const age = c.birthDateISO ? calculateAge(c.birthDateISO) : null;
    const initials2 = ((c.firstName || "")[0] || "") + ((c.lastName || "")[0] || "");
    panelEl.innerHTML = `
    <div class="network-detail-panel">
      <div class="contact-detail__header">
        <div class="contact-detail__avatar">${initials2.toUpperCase() || "?"}</div>
        <div class="contact-detail__name">${escapeHtml5(fullName2(c))}</div>
        <div class="contact-detail__sub">${[relationTypeName2(c.relationTypeId), c.position, c.organization].filter(Boolean).map(escapeHtml5).join(" \xB7 ")}</div>
      </div>
      <div class="detail-grid">
        <div class="detail-grid__item"><label>\u0634\u0645\u0627\u0631\u0647 \u062A\u0645\u0627\u0633</label><div>${escapeHtml5(c.phone1) || "\u2014"}</div></div>
        <div class="detail-grid__item"><label>\u0634\u0647\u0631</label><div>${escapeHtml5(c.city) || "\u2014"}</div></div>
        <div class="detail-grid__item"><label>\u0633\u0646</label><div>${age !== null ? toPersianDigits(age) + " \u0633\u0627\u0644" : "\u2014"}</div></div>
        <div class="detail-grid__item"><label>\u062A\u0627\u0631\u06CC\u062E \u0622\u0634\u0646\u0627\u06CC\u06CC</label><div>${c.metDateISO ? isoToJalaliDisplay(c.metDateISO) : "\u2014"}</div></div>
      </div>
      <div class="detail-section">
        <h4><svg class="icon"><use href="#icon-link"></use></svg>\u0634\u062E\u0635 \u0645\u0639\u0631\u0641</h4>
        ${referrer ? `<span class="related-contact-chip" data-focus="${referrer.id}">${escapeHtml5(fullName2(referrer))}</span>` : '<p class="text-sm text-muted">\u0645\u0639\u0631\u0641\u06CC\u200C\u0646\u0634\u062F\u0647</p>'}
      </div>
      <div class="detail-section">
        <h4><svg class="icon"><use href="#icon-share"></use></svg>\u0627\u0641\u0631\u0627\u062F \u0645\u0639\u0631\u0641\u06CC\u200C\u0634\u062F\u0647 (${toPersianDigits(referred.length)})</h4>
        ${referred.length ? referred.map((r) => `<span class="related-contact-chip" data-focus="${r.id}">${escapeHtml5(fullName2(r))}</span>`).join("") : '<p class="text-sm text-muted">\u06A9\u0633\u06CC \u0631\u0627 \u0645\u0639\u0631\u0641\u06CC \u0646\u06A9\u0631\u062F\u0647 \u0627\u0633\u062A.</p>'}
      </div>
      <div class="flex gap-2 mt-4">
        <button type="button" class="btn btn--outline btn--sm" id="btnGotoContactDetail">\u0645\u0634\u0627\u0647\u062F\u0647 \u062F\u0631 \u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646</button>
      </div>
    </div>
  `;
    panelEl.querySelectorAll("[data-focus]").forEach((chip) => {
      chip.addEventListener("click", () => focusNode(chip.dataset.focus));
    });
    panelEl.querySelector("#btnGotoContactDetail").addEventListener("click", () => {
      navigateTo("contacts", { search: fullName2(c) });
    });
  }
  function focusNode(nodeId) {
    if (!networkInstance) return;
    selectedNodeId = nodeId;
    networkInstance.selectNodes([nodeId]);
    networkInstance.focus(nodeId, { scale: 1.1, animation: { duration: 400 } });
    applyHighlight(nodeId);
    renderDetailPanel(rootContainer4.querySelector("#networkDetailPanel"), nodeId);
  }
  function applyHighlight(nodeId) {
    if (!networkInstance) return;
    const { nodesDataSet, edgesDataSet } = networkInstance.__datasets;
    if (!nodeId) {
      nodesDataSet.update(allContactsCache.map((c) => ({ id: c.id, color: NODE_COLOR, font: NODE_FONT })));
      edgesDataSet.update(edgesDataSet.get().map((e) => ({ id: e.id, color: { color: "#c7ccd3", highlight: "#14b8a6" }, width: 1 })));
      return;
    }
    const { all, direct } = getConnectedComponent(allContactsCache, nodeId);
    nodesDataSet.update(allContactsCache.map((c) => {
      if (c.id === nodeId) return { id: c.id, color: NODE_COLOR_SELECTED, font: NODE_FONT_SELECTED };
      if (direct.has(c.id)) return { id: c.id, color: { background: "#e9f8f6", border: "#14b8a6" }, font: NODE_FONT };
      if (all.has(c.id)) return { id: c.id, color: { background: "#f6f7f9", border: "#9aa3af" }, font: { ...NODE_FONT, color: "#6b7280" } };
      return { id: c.id, color: { background: "#ffffff", border: "#e2e5ea" }, font: { ...NODE_FONT, color: "#c7ccd3" } };
    }));
    edgesDataSet.update(edgesDataSet.get().map((e) => {
      const involved = all.has(e.from) && all.has(e.to);
      return { id: e.id, color: { color: involved ? "#14b8a6" : "#eef0f3", highlight: "#14b8a6" }, width: involved ? 2 : 1 };
    }));
  }
  function destroyNetwork() {
    if (networkInstance) {
      networkInstance.destroy();
      networkInstance = null;
    }
  }
  function buildNetwork(container2, contacts) {
    destroyNetwork();
    const canvasEl = container2.querySelector("#networkCanvas");
    const { nodes, edges } = buildGraphData(contacts);
    const nodesDataSet = new window.vis.DataSet(nodes);
    const edgesDataSet = new window.vis.DataSet(edges);
    const data = { nodes: nodesDataSet, edges: edgesDataSet };
    const options = {
      layout: {
        hierarchical: {
          enabled: contacts.some((c) => c.referrerId),
          direction: "UD",
          sortMethod: "directed",
          nodeSpacing: 140,
          levelSeparation: 110
        }
      },
      physics: {
        enabled: !contacts.some((c) => c.referrerId),
        stabilization: { iterations: 150 }
      },
      interaction: { hover: true, dragNodes: true, zoomView: true, dragView: true },
      nodes: { shape: "dot" },
      edges: { width: 1 }
    };
    networkInstance = new window.vis.Network(canvasEl, data, options);
    networkInstance.__datasets = { nodesDataSet, edgesDataSet };
    networkInstance.on("click", (params) => {
      if (params.nodes.length) {
        focusNode(params.nodes[0]);
      } else {
        selectedNodeId = null;
        applyHighlight(null);
        renderDetailPanel(container2.querySelector("#networkDetailPanel"), null);
      }
    });
  }
  function getFilteredContacts(allContacts, filters) {
    let list = allContacts.slice();
    if (filters.organization) list = list.filter((c) => c.organization === filters.organization);
    if (filters.relationTypeId) list = list.filter((c) => c.relationTypeId === filters.relationTypeId);
    return list;
  }
  function buildShell5(allContacts) {
    const organizations = [...new Set(allContacts.map((c) => c.organization).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fa"));
    const edgeCount = allContacts.filter((c) => c.referrerId).length;
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-share"></use></svg>\u0634\u0628\u06A9\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A</h2>
      <span class="text-sm text-muted">${toPersianDigits(allContacts.length)} \u0646\u0641\u0631 \xB7 ${toPersianDigits(edgeCount)} \u0627\u0631\u062A\u0628\u0627\u0637 \u0645\u0639\u0631\u0641\u06CC</span>
    </div>
    <div class="network-search-wrap">
      <div class="search-box">
        <input type="text" id="networkSearchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648\u06CC \u0641\u0631\u062F \u062F\u0631 \u0646\u0645\u0648\u062F\u0627\u0631...">
        <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
      </div>
      <div class="network-search-results" id="networkSearchResults" hidden></div>
    </div>
    <div class="toolbar">
      <select id="filterOrg">
        <option value="">\u0647\u0645\u0647 \u0633\u0627\u0632\u0645\u0627\u0646\u200C\u0647\u0627</option>
        ${organizations.map((o) => `<option value="${escapeHtml5(o)}">${escapeHtml5(o)}</option>`).join("")}
      </select>
      <select id="filterRelType">
        <option value="">\u0647\u0645\u0647 \u0627\u0646\u0648\u0627\u0639 \u0627\u0631\u062A\u0628\u0627\u0637</option>
        ${relationTypesCache2.map((r) => `<option value="${r.id}">${escapeHtml5(r.title)}</option>`).join("")}
      </select>
      <button type="button" class="btn btn--outline btn--sm" id="btnResetFilters">\u067E\u0627\u06A9 \u06A9\u0631\u062F\u0646 \u0641\u06CC\u0644\u062A\u0631</button>
    </div>
    <div class="network-layout">
      <div class="network-canvas-wrap">
        <div class="network-canvas" id="networkCanvas"></div>
        <div class="network-zoom-controls">
          <button type="button" id="btnZoomIn" aria-label="\u0628\u0632\u0631\u06AF\u200C\u0646\u0645\u0627\u06CC\u06CC"><svg class="icon icon--sm"><use href="#icon-plus"></use></svg></button>
          <button type="button" id="btnZoomOut" aria-label="\u06A9\u0648\u0686\u06A9\u200C\u0646\u0645\u0627\u06CC\u06CC"><svg class="icon icon--sm"><use href="#icon-x"></use></svg></button>
          <button type="button" id="btnZoomFit" aria-label="\u0646\u0645\u0627\u06CC\u0634 \u06A9\u0627\u0645\u0644"><svg class="icon icon--sm"><use href="#icon-grid"></use></svg></button>
        </div>
      </div>
      <div class="card" id="networkDetailPanel"></div>
    </div>
    <div class="network-legend">
      <span><span class="dot" style="background:#14b8a6"></span> \u0627\u0631\u062A\u0628\u0627\u0637 \u0645\u0633\u062A\u0642\u06CC\u0645 \u0628\u0627 \u0641\u0631\u062F \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647</span>
      <span><span class="dot" style="background:#9aa3af"></span> \u0627\u0631\u062A\u0628\u0627\u0637 \u063A\u06CC\u0631\u0645\u0633\u062A\u0642\u06CC\u0645 (\u0632\u0646\u062C\u06CC\u0631\u0647\u200C\u0627\u06CC)</span>
      <span><span class="dot" style="background:#0b1b33"></span> \u0641\u0631\u062F \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647</span>
      <span>\u062E\u0637 \u0628\u06CC\u0646 \u062F\u0648 \u0646\u0641\u0631 \u06CC\u0639\u0646\u06CC \u06CC\u06A9\u06CC \u062F\u06CC\u06AF\u0631\u06CC \u0631\u0627 \u0645\u0639\u0631\u0641\u06CC \u06A9\u0631\u062F\u0647 \u0627\u0633\u062A.</span>
    </div>
  `;
  }
  function wireControls2(container2, allContacts) {
    const filters = { organization: "", relationTypeId: "" };
    function refreshGraph() {
      const filtered = getFilteredContacts(allContacts, filters);
      buildNetwork(container2, filtered);
      selectedNodeId = null;
      renderDetailPanel(container2.querySelector("#networkDetailPanel"), null);
    }
    container2.querySelector("#filterOrg").addEventListener("change", (e) => {
      filters.organization = e.target.value;
      refreshGraph();
    });
    container2.querySelector("#filterRelType").addEventListener("change", (e) => {
      filters.relationTypeId = e.target.value;
      refreshGraph();
    });
    container2.querySelector("#btnResetFilters").addEventListener("click", () => {
      filters.organization = "";
      filters.relationTypeId = "";
      container2.querySelector("#filterOrg").value = "";
      container2.querySelector("#filterRelType").value = "";
      container2.querySelector("#networkSearchInput").value = "";
      refreshGraph();
    });
    container2.querySelector("#btnZoomIn").addEventListener("click", () => {
      if (networkInstance) networkInstance.moveTo({ scale: networkInstance.getScale() * 1.3 });
    });
    container2.querySelector("#btnZoomOut").addEventListener("click", () => {
      if (networkInstance) networkInstance.moveTo({ scale: networkInstance.getScale() / 1.3 });
    });
    container2.querySelector("#btnZoomFit").addEventListener("click", () => {
      if (networkInstance) networkInstance.fit({ animation: true });
    });
    const searchInput = container2.querySelector("#networkSearchInput");
    const resultsEl = container2.querySelector("#networkSearchResults");
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        resultsEl.hidden = true;
        resultsEl.innerHTML = "";
        return;
      }
      const matches = allContacts.filter((c) => fullName2(c).toLowerCase().includes(q)).slice(0, 10);
      if (!matches.length) {
        resultsEl.hidden = false;
        resultsEl.innerHTML = '<div class="contact-picker__empty">\u0645\u0648\u0631\u062F\u06CC \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F</div>';
        return;
      }
      resultsEl.hidden = false;
      resultsEl.innerHTML = matches.map((c) => `<button type="button" data-id="${c.id}">${escapeHtml5(fullName2(c))}</button>`).join("");
      resultsEl.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
          focusNode(btn.dataset.id);
          resultsEl.hidden = true;
          searchInput.value = fullName2(allContacts.find((c) => c.id === btn.dataset.id));
        });
      });
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".network-search-wrap")) resultsEl.hidden = true;
    });
  }
  async function render5(container2) {
    rootContainer4 = container2;
    if (!window.vis) {
      container2.innerHTML = `
      <div class="page-header"><h2><svg class="icon icon--lg"><use href="#icon-share"></use></svg>\u0634\u0628\u06A9\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A</h2></div>
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-alert"></use></svg>
        <p>\u06A9\u062A\u0627\u0628\u062E\u0627\u0646\u0647 \u0646\u0645\u0627\u06CC\u0634 \u0646\u0645\u0648\u062F\u0627\u0631 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.</p>
      </div>`;
      return;
    }
    allContactsCache = await dbGetAll(STORES.CONTACTS);
    relationTypesCache2 = await getRelationTypes();
    if (!allContactsCache.length) {
      container2.innerHTML = `
      <div class="page-header"><h2><svg class="icon icon--lg"><use href="#icon-share"></use></svg>\u0634\u0628\u06A9\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A</h2></div>
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-share"></use></svg>
        <p>\u0647\u0646\u0648\u0632 \u0645\u062E\u0627\u0637\u0628\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A. \u0627\u0628\u062A\u062F\u0627 \u0627\u0632 \u0628\u062E\u0634 \xAB\u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646\xBB \u0686\u0646\u062F \u0646\u0641\u0631 \u0631\u0627 \u062B\u0628\u062A \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0646\u0645\u0648\u062F\u0627\u0631 \u0633\u0627\u062E\u062A\u0647 \u0634\u0648\u062F.</p>
        <button type="button" class="btn btn--primary mt-4" id="btnGotoContacts">\u0631\u0641\u062A\u0646 \u0628\u0647 \u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646</button>
      </div>`;
      container2.querySelector("#btnGotoContacts").addEventListener("click", () => navigateTo("contacts"));
      return;
    }
    container2.innerHTML = buildShell5(allContactsCache);
    wireControls2(container2, allContactsCache);
    buildNetwork(container2, allContactsCache);
    renderDetailPanel(container2.querySelector("#networkDetailPanel"), null);
  }

  // ../../PersonalDashboard/assets/js/modules/ideas.js
  var ideas_exports = {};
  __export(ideas_exports, {
    loadIdeas: () => loadIdeas,
    render: () => render6
  });
  var STATUSES2 = ["\u0627\u0648\u0644\u06CC\u0647", "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC", "\u0622\u0645\u0627\u062F\u0647 \u0627\u062C\u0631\u0627", "\u062F\u0631 \u062D\u0627\u0644 \u0627\u062C\u0631\u0627", "\u0627\u062C\u0631\u0627\u0634\u062F\u0647", "\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC\u200C\u0634\u062F\u0647"];
  var STATUS_CLASS2 = {
    "\u0627\u0648\u0644\u06CC\u0647": "badge",
    "\u062F\u0631 \u062D\u0627\u0644 \u0628\u0631\u0631\u0633\u06CC": "badge--warning",
    "\u0622\u0645\u0627\u062F\u0647 \u0627\u062C\u0631\u0627": "badge--turquoise",
    "\u062F\u0631 \u062D\u0627\u0644 \u0627\u062C\u0631\u0627": "status-inprogress",
    "\u0627\u062C\u0631\u0627\u0634\u062F\u0647": "badge--success",
    "\u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC\u200C\u0634\u062F\u0647": "badge"
  };
  var state4 = { search: "", domainId: "", status: "", sortBy: "createdDesc" };
  var domainsCache2 = [];
  var rootContainer5 = null;
  function escapeHtml6(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function domainName2(id) {
    const d = domainsCache2.find((x) => x.id === id);
    return d ? d.name : "\u2014";
  }
  async function loadIdeas() {
    return dbGetAll(STORES.IDEAS);
  }
  function applyFiltersAndSort3(ideas) {
    let list = ideas.slice();
    if (state4.search.trim()) {
      const q = state4.search.trim().toLowerCase();
      list = list.filter((i) => (i.title || "").toLowerCase().includes(q) || (i.description || "").toLowerCase().includes(q));
    }
    if (state4.domainId) list = list.filter((i) => i.domainId === state4.domainId);
    if (state4.status) list = list.filter((i) => i.status === state4.status);
    list.sort((a, b) => {
      switch (state4.sortBy) {
        case "createdAsc":
          return (a.createdDateISO || "").localeCompare(b.createdDateISO || "");
        case "titleAsc":
          return (a.title || "").localeCompare(b.title || "", "fa");
        case "createdDesc":
        default:
          return (b.createdDateISO || "").localeCompare(a.createdDateISO || "");
      }
    });
    return list;
  }
  function ideaCardHtml(idea) {
    return `
    <div class="task-card" data-id="${idea.id}">
      <div class="task-card__main">
        <div class="task-card__title">${escapeHtml6(idea.title)}</div>
        <div class="task-card__meta">
          <span class="badge">${escapeHtml6(domainName2(idea.domainId))}</span>
          <span class="badge ${PRIORITY_CLASS[idea.priority] || ""}">${idea.priority}</span>
          <span class="badge ${STATUS_CLASS2[idea.status] || ""}">${idea.status}</span>
          ${idea.convertedTaskId ? '<span class="badge badge--success">\u062A\u0628\u062F\u06CC\u0644\u200C\u0634\u062F\u0647 \u0628\u0647 \u06A9\u0627\u0631</span>' : ""}
          <span class="text-muted text-sm">${isoToJalaliDisplay(idea.createdDateISO)}</span>
        </div>
      </div>
      <div class="task-card__actions">
        ${!idea.convertedTaskId ? `<button type="button" class="icon-btn" data-action="convert" aria-label="\u062A\u0628\u062F\u06CC\u0644 \u0628\u0647 \u06A9\u0627\u0631"><svg class="icon icon--sm"><use href="#icon-check-square"></use></svg></button>` : ""}
        <button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
        <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
      </div>
    </div>
  `;
  }
  async function refreshList3(container2) {
    const all = await loadIdeas();
    const filtered = applyFiltersAndSort3(all);
    const listEl = container2.querySelector("#ideaListEl");
    const countEl = container2.querySelector("#ideaCount");
    if (countEl) countEl.textContent = `${toPersianDigits(all.length)} \u0627\u06CC\u062F\u0647`;
    if (!filtered.length) {
      listEl.innerHTML = `
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-bulb"></use></svg>
        <p>${all.length ? "\u0645\u0648\u0631\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0634\u0631\u0627\u06CC\u0637 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F." : "\u0647\u0646\u0648\u0632 \u0627\u06CC\u062F\u0647\u200C\u0627\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}</p>
      </div>`;
      return;
    }
    listEl.innerHTML = filtered.map(ideaCardHtml).join("");
    listEl.querySelectorAll(".task-card").forEach((card) => {
      const id = card.dataset.id;
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-action]")) return;
        const idea = all.find((i) => i.id === id);
        openIdeaForm(idea);
      });
      card.querySelector('[data-action="edit"]').addEventListener("click", () => openIdeaForm(all.find((i) => i.id === id)));
      const convertBtn = card.querySelector('[data-action="convert"]');
      if (convertBtn) convertBtn.addEventListener("click", () => convertToTask(all.find((i) => i.id === id)));
      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        const idea = all.find((i) => i.id === id);
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0627\u06CC\u062F\u0647", message: `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \u0627\u06CC\u062F\u0647 \xAB${escapeHtml6(idea.title)}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F`, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
        if (!ok) return;
        try {
          await dbDelete(STORES.IDEAS, id);
          showSuccess("\u0627\u06CC\u062F\u0647 \u062D\u0630\u0641 \u0634\u062F.");
          await refreshList3(rootContainer5);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0627\u06CC\u062F\u0647: " + err.message);
        }
      });
    });
  }
  async function convertToTask(idea) {
    const ok = await confirmDialog({
      title: "\u062A\u0628\u062F\u06CC\u0644 \u0627\u06CC\u062F\u0647 \u0628\u0647 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC",
      message: `\u0622\u06CC\u0627 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u06CC\u062F \u0627\u0632 \u0627\u06CC\u062F\u0647 \xAB${escapeHtml6(idea.title)}\xBB \u06CC\u06A9 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC \u062C\u062F\u06CC\u062F \u062F\u0631 \u0628\u062E\u0634 \xAB\u0645\u062F\u06CC\u0631\u06CC\u062A \u06A9\u0627\u0631\u0647\u0627\xBB \u0627\u06CC\u062C\u0627\u062F \u06A9\u0646\u06CC\u062F\u061F`,
      confirmText: "\u062A\u0628\u062F\u06CC\u0644 \u0634\u0648\u062F",
      danger: false
    });
    if (!ok) return;
    try {
      const newTask = {
        id: generateId(),
        title: idea.title,
        description: idea.description || "",
        createdDateISO: todayISO(),
        createdTime: "",
        domainId: idea.domainId || null,
        priority: idea.priority || "\u0639\u0627\u062F\u06CC",
        importance: "\u0645\u062A\u0648\u0633\u0637",
        startDateISO: "",
        dueDateISO: "",
        reminderTime: "",
        status: "\u0627\u0646\u062C\u0627\u0645\u200C\u0646\u0634\u062F\u0647",
        note: idea.resources ? `\u0645\u0646\u0627\u0628\u0639 \u0645\u0648\u0631\u062F\u0646\u06CC\u0627\u0632 (\u0627\u0632 \u0627\u06CC\u062F\u0647): ${idea.resources}` : "",
        sourceIdeaId: idea.id,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await dbAdd(STORES.TASKS, newTask);
      await dbPut(STORES.IDEAS, { ...idea, convertedTaskId: newTask.id });
      showSuccess("\u0627\u06CC\u062F\u0647 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0647 \u06CC\u06A9 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC \u062A\u0628\u062F\u06CC\u0644 \u0634\u062F.");
      await refreshList3(rootContainer5);
    } catch (err) {
      showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0628\u062F\u06CC\u0644 \u0627\u06CC\u062F\u0647 \u0628\u0647 \u06A9\u0627\u0631: " + err.message);
    }
  }
  function domainOptionsHtml2(selectedId) {
    return domainsCache2.map((d) => `<option value="${d.id}" ${d.id === selectedId ? "selected" : ""}>${escapeHtml6(d.name)}</option>`).join("") + '<option value="__new__">+ \u0627\u0641\u0632\u0648\u062F\u0646 \u062D\u0648\u0632\u0647 \u062C\u062F\u06CC\u062F...</option>';
  }
  function optionsHtml2(items, selected) {
    return items.map((v) => `<option value="${v}" ${v === selected ? "selected" : ""}>${v}</option>`).join("");
  }
  function openIdeaForm(existingIdea) {
    var _a;
    const isEdit = !!existingIdea;
    const idea = existingIdea || {
      id: null,
      title: "",
      description: "",
      domainId: ((_a = domainsCache2[0]) == null ? void 0 : _a.id) || "",
      priority: "\u0639\u0627\u062F\u06CC",
      status: "\u0627\u0648\u0644\u06CC\u0647",
      resources: "",
      note: "",
      createdDateISO: todayISO(),
      createdTime: ""
    };
    const form = document.createElement("form");
    form.className = "form-grid form-grid--2col";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field form-field--full"><label for="f_title">\u0639\u0646\u0648\u0627\u0646 \u0627\u06CC\u062F\u0647 *</label><input type="text" id="f_title" required maxlength="200" value="${escapeHtml6(idea.title)}"></div>
    <div class="form-field form-field--full"><label for="f_description">\u062A\u0648\u0636\u06CC\u062D\u0627\u062A \u06A9\u0627\u0645\u0644</label><textarea id="f_description" rows="3">${escapeHtml6(idea.description)}</textarea></div>
    <div class="form-field">
      <label for="f_domain">\u062D\u0648\u0632\u0647 \u0645\u0631\u062A\u0628\u0637</label>
      <select id="f_domain">${domainOptionsHtml2(idea.domainId)}</select>
    </div>
    <div class="form-field">
      <label for="f_priority">\u0627\u0648\u0644\u0648\u06CC\u062A</label>
      <select id="f_priority">${optionsHtml2(PRIORITIES, idea.priority)}</select>
    </div>
    <div class="form-field">
      <label for="f_status">\u0648\u0636\u0639\u06CC\u062A \u0627\u06CC\u062F\u0647</label>
      <select id="f_status">${optionsHtml2(STATUSES2, idea.status)}</select>
    </div>
    <div class="form-field" id="f_createdTime_wrap"></div>
    <div class="form-field form-field--full"><label for="f_resources">\u0627\u0645\u06A9\u0627\u0646\u0627\u062A \u0648 \u0645\u0646\u0627\u0628\u0639 \u0645\u0648\u0631\u062F\u0646\u06CC\u0627\u0632</label><textarea id="f_resources" rows="2">${escapeHtml6(idea.resources)}</textarea></div>
    <div class="form-field form-field--full"><label for="f_note">\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062A\u06A9\u0645\u06CC\u0644\u06CC</label><textarea id="f_note" rows="2">${escapeHtml6(idea.note)}</textarea></div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">${isEdit ? "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A" : "\u062B\u0628\u062A \u0627\u06CC\u062F\u0647"}</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const createdTimeField = createTimeField({ id: "f_createdTime", label: "\u0633\u0627\u0639\u062A \u062B\u0628\u062A (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialValue: idea.createdTime });
    form.querySelector("#f_createdTime_wrap").replaceWith(createdTimeField.wrapper);
    createdTimeField.wrapper.id = "f_createdTime_wrap";
    const modal = openModal({ title: isEdit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u0627\u06CC\u062F\u0647" : "\u062B\u0628\u062A \u0627\u06CC\u062F\u0647 \u062C\u062F\u06CC\u062F", content: form, size: "md" });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    form.querySelector("#f_domain").addEventListener("change", async (e) => {
      if (e.target.value === "__new__") {
        const name = window.prompt("\u0646\u0627\u0645 \u062D\u0648\u0632\u0647 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:");
        if (name && name.trim()) {
          try {
            const newDomain = await addDomain(name);
            domainsCache2 = await getDomains();
            e.target.innerHTML = domainOptionsHtml2(newDomain.id);
          } catch (err) {
            showError(err.message);
            e.target.value = idea.domainId || "";
          }
        } else {
          e.target.value = idea.domainId || "";
        }
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = form.querySelector("#f_title").value.trim();
      if (!title) {
        showError("\u0639\u0646\u0648\u0627\u0646 \u0627\u06CC\u062F\u0647 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        form.querySelector("#f_title").focus();
        return;
      }
      const payload = {
        id: idea.id || generateId(),
        title,
        description: form.querySelector("#f_description").value.trim(),
        createdDateISO: idea.createdDateISO || todayISO(),
        createdTime: createdTimeField.getValue(),
        domainId: form.querySelector("#f_domain").value || null,
        priority: form.querySelector("#f_priority").value,
        status: form.querySelector("#f_status").value,
        resources: form.querySelector("#f_resources").value.trim(),
        note: form.querySelector("#f_note").value.trim(),
        convertedTaskId: idea.convertedTaskId || null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        if (isEdit) {
          await dbPut(STORES.IDEAS, payload);
          showSuccess("\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u0627\u06CC\u062F\u0647 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
        } else {
          await dbAdd(STORES.IDEAS, payload);
          showSuccess("\u0627\u06CC\u062F\u0647 \u062C\u062F\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F.");
        }
        modal.close();
        await refreshList3(rootContainer5);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0627\u06CC\u062F\u0647: " + err.message + " \u2014 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
    });
  }
  function buildShell6() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-bulb"></use></svg>\u062F\u0641\u062A\u0631\u0686\u0647 \u0627\u06CC\u062F\u0647\u200C\u0647\u0627 <span class="text-sm text-muted" id="ideaCount"></span></h2>
      <button class="btn btn--primary" id="btnNewIdea">
        <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u0627\u06CC\u062F\u0647 \u062C\u062F\u06CC\u062F
      </button>
    </div>
    <div class="toolbar">
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648 \u062F\u0631 \u0639\u0646\u0648\u0627\u0646 \u06CC\u0627 \u062A\u0648\u0636\u06CC\u062D\u0627\u062A..." value="${escapeHtml6(state4.search)}">
        <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
      </div>
      <select id="filterDomain">
        <option value="">\u0647\u0645\u0647 \u062D\u0648\u0632\u0647\u200C\u0647\u0627</option>
        ${domainsCache2.map((d) => `<option value="${d.id}" ${d.id === state4.domainId ? "selected" : ""}>${escapeHtml6(d.name)}</option>`).join("")}
      </select>
      <select id="filterStatus">
        <option value="">\u0647\u0645\u0647 \u0648\u0636\u0639\u06CC\u062A\u200C\u0647\u0627</option>
        ${optionsHtml2(STATUSES2, state4.status)}
      </select>
      <select id="sortBy">
        <option value="createdDesc" ${state4.sortBy === "createdDesc" ? "selected" : ""}>\u062C\u062F\u06CC\u062F\u062A\u0631\u06CC\u0646 \u062B\u0628\u062A</option>
        <option value="createdAsc" ${state4.sortBy === "createdAsc" ? "selected" : ""}>\u0642\u062F\u06CC\u0645\u06CC\u200C\u062A\u0631\u06CC\u0646 \u062B\u0628\u062A</option>
        <option value="titleAsc" ${state4.sortBy === "titleAsc" ? "selected" : ""}>\u0639\u0646\u0648\u0627\u0646 (\u0627\u0644\u0641 \u062A\u0627 \u06CC)</option>
      </select>
    </div>
    <div class="task-list" id="ideaListEl"></div>
    <button type="button" class="fab" id="fabNewIdea" aria-label="\u0627\u06CC\u062F\u0647 \u062C\u062F\u06CC\u062F">
      <svg class="icon"><use href="#icon-plus"></use></svg>
    </button>
  `;
  }
  function wireToolbar3(container2) {
    const searchInput = container2.querySelector("#searchInput");
    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state4.search = searchInput.value;
        refreshList3(container2);
      }, 250);
    });
    container2.querySelector("#filterDomain").addEventListener("change", (e) => {
      state4.domainId = e.target.value;
      refreshList3(container2);
    });
    container2.querySelector("#filterStatus").addEventListener("change", (e) => {
      state4.status = e.target.value;
      refreshList3(container2);
    });
    container2.querySelector("#sortBy").addEventListener("change", (e) => {
      state4.sortBy = e.target.value;
      refreshList3(container2);
    });
    container2.querySelector("#btnNewIdea").addEventListener("click", () => openIdeaForm());
    container2.querySelector("#fabNewIdea").addEventListener("click", () => openIdeaForm());
  }
  async function render6(container2, query) {
    rootContainer5 = container2;
    domainsCache2 = await getDomains();
    if (query && query.search) state4.search = query.search;
    container2.innerHTML = buildShell6();
    wireToolbar3(container2);
    await refreshList3(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/notes.js
  var notes_exports = {};
  __export(notes_exports, {
    loadNotes: () => loadNotes,
    render: () => render7
  });
  var state5 = { search: "", categoryId: "", onlyEssential: false, sortBy: "createdDesc" };
  var categoriesCache = [];
  var rootContainer6 = null;
  function escapeHtml7(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function categoryName(id) {
    const c = categoriesCache.find((x) => x.id === id);
    return c ? c.title : "";
  }
  function snippet(text, len = 90) {
    if (!text) return "";
    const t = text.trim();
    return t.length > len ? t.slice(0, len) + "\u2026" : t;
  }
  async function loadNotes() {
    return dbGetAll(STORES.NOTES);
  }
  function applyFiltersAndSort4(notes) {
    let list = notes.slice();
    if (state5.search.trim()) {
      const q = state5.search.trim().toLowerCase();
      list = list.filter((n) => (n.title || "").toLowerCase().includes(q) || (n.text || "").toLowerCase().includes(q));
    }
    if (state5.categoryId) list = list.filter((n) => n.categoryId === state5.categoryId);
    if (state5.onlyEssential) list = list.filter((n) => n.isEssential);
    list.sort((a, b) => {
      if (!!b.isPinned - !!a.isPinned !== 0) return (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
      switch (state5.sortBy) {
        case "createdAsc":
          return (a.dateISO || "").localeCompare(b.dateISO || "");
        case "titleAsc":
          return (a.title || "").localeCompare(b.title || "", "fa");
        case "createdDesc":
        default:
          return (b.dateISO || "").localeCompare(a.dateISO || "");
      }
    });
    return list;
  }
  function noteCardHtml(note) {
    return `
    <div class="task-card" data-id="${note.id}">
      <div class="task-card__main">
        <div class="task-card__title">
          ${note.isPinned ? '<svg class="icon icon--sm" style="color:var(--turquoise-600);vertical-align:-2px"><use href="#icon-pin"></use></svg> ' : ""}
          ${escapeHtml7(note.title) || "(\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646)"}
        </div>
        <p class="text-sm text-muted" style="margin:4px 0">${escapeHtml7(snippet(note.text))}</p>
        <div class="task-card__meta">
          ${categoryName(note.categoryId) ? `<span class="badge">${escapeHtml7(categoryName(note.categoryId))}</span>` : ""}
          ${note.isEssential ? '<span class="badge badge--danger">\u0636\u0631\u0648\u0631\u06CC</span>' : ""}
          ${note.convertedTaskId ? '<span class="badge badge--success">\u062A\u0628\u062F\u06CC\u0644\u200C\u0634\u062F\u0647 \u0628\u0647 \u06A9\u0627\u0631</span>' : ""}
          <span class="text-muted text-sm">${isoToJalaliDisplay(note.dateISO)}</span>
          ${note.reminderDateISO ? `<span class="badge badge--warning"><svg class="icon icon--sm"><use href="#icon-clock"></use></svg> \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC ${isoToJalaliDisplay(note.reminderDateISO)}</span>` : ""}
        </div>
      </div>
      <div class="task-card__actions">
        <button type="button" class="icon-btn" data-action="pin" aria-label="\u0633\u0646\u062C\u0627\u0642"><svg class="icon icon--sm"><use href="#icon-pin"></use></svg></button>
        ${!note.convertedTaskId ? `<button type="button" class="icon-btn" data-action="convert" aria-label="\u062A\u0628\u062F\u06CC\u0644 \u0628\u0647 \u06A9\u0627\u0631"><svg class="icon icon--sm"><use href="#icon-check-square"></use></svg></button>` : ""}
        <button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
        <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
      </div>
    </div>
  `;
  }
  async function refreshList4(container2) {
    const all = await loadNotes();
    const filtered = applyFiltersAndSort4(all);
    const listEl = container2.querySelector("#noteListEl");
    const countEl = container2.querySelector("#noteCount");
    if (countEl) countEl.textContent = `${toPersianDigits(all.length)} \u06CC\u0627\u062F\u062F\u0627\u0634\u062A`;
    if (!filtered.length) {
      listEl.innerHTML = `
      <div class="card empty-state">
        <svg class="icon"><use href="#icon-note"></use></svg>
        <p>${all.length ? "\u0645\u0648\u0631\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0634\u0631\u0627\u06CC\u0637 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F." : "\u0647\u0646\u0648\u0632 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}</p>
      </div>`;
      return;
    }
    listEl.innerHTML = filtered.map(noteCardHtml).join("");
    listEl.querySelectorAll(".task-card").forEach((card) => {
      const id = card.dataset.id;
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-action]")) return;
        openNoteForm(all.find((n) => n.id === id));
      });
      card.querySelector('[data-action="edit"]').addEventListener("click", () => openNoteForm(all.find((n) => n.id === id)));
      card.querySelector('[data-action="pin"]').addEventListener("click", async () => {
        const note = all.find((n) => n.id === id);
        try {
          await dbPut(STORES.NOTES, { ...note, isPinned: !note.isPinned });
          showSuccess(note.isPinned ? "\u0633\u0646\u062C\u0627\u0642 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0628\u0631\u062F\u0627\u0634\u062A\u0647 \u0634\u062F." : "\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0633\u0646\u062C\u0627\u0642 \u0634\u062F.");
          await refreshList4(rootContainer6);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u063A\u06CC\u06CC\u0631 \u0648\u0636\u0639\u06CC\u062A \u0633\u0646\u062C\u0627\u0642: " + err.message);
        }
      });
      const convertBtn = card.querySelector('[data-action="convert"]');
      if (convertBtn) convertBtn.addEventListener("click", () => convertToTask2(all.find((n) => n.id === id)));
      card.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        const note = all.find((n) => n.id === id);
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A", message: `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \xAB${escapeHtml7(note.title) || "\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646"}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F`, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
        if (!ok) return;
        try {
          await dbDelete(STORES.NOTES, id);
          showSuccess("\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062D\u0630\u0641 \u0634\u062F.");
          await refreshList4(rootContainer6);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A: " + err.message);
        }
      });
    });
  }
  async function convertToTask2(note) {
    const ok = await confirmDialog({
      title: "\u062A\u0628\u062F\u06CC\u0644 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0628\u0647 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC",
      message: `\u0622\u06CC\u0627 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u06CC\u062F \u0627\u0632 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \xAB${escapeHtml7(note.title) || "\u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646"}\xBB \u06CC\u06A9 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC \u062C\u062F\u06CC\u062F \u0627\u06CC\u062C\u0627\u062F \u06A9\u0646\u06CC\u062F\u061F`,
      confirmText: "\u062A\u0628\u062F\u06CC\u0644 \u0634\u0648\u062F",
      danger: false
    });
    if (!ok) return;
    try {
      const newTask = {
        id: generateId(),
        title: note.title || "\u06A9\u0627\u0631 \u0628\u062F\u0648\u0646 \u0639\u0646\u0648\u0627\u0646 (\u0627\u0632 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A)",
        description: note.text || "",
        createdDateISO: todayISO(),
        createdTime: "",
        domainId: null,
        priority: note.isEssential ? "\u0645\u0647\u0645" : "\u0639\u0627\u062F\u06CC",
        importance: note.isEssential ? "\u0632\u06CC\u0627\u062F" : "\u0645\u062A\u0648\u0633\u0637",
        startDateISO: "",
        dueDateISO: note.reminderDateISO || "",
        reminderTime: "",
        status: "\u0627\u0646\u062C\u0627\u0645\u200C\u0646\u0634\u062F\u0647",
        note: "",
        sourceNoteId: note.id,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      await dbAdd(STORES.TASKS, newTask);
      await dbPut(STORES.NOTES, { ...note, convertedTaskId: newTask.id });
      showSuccess("\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0647 \u06CC\u06A9 \u06A9\u0627\u0631 \u0627\u062C\u0631\u0627\u06CC\u06CC \u062A\u0628\u062F\u06CC\u0644 \u0634\u062F.");
      await refreshList4(rootContainer6);
    } catch (err) {
      showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0628\u062F\u06CC\u0644 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0628\u0647 \u06A9\u0627\u0631: " + err.message);
    }
  }
  function categoryOptionsHtml(selectedId) {
    return categoriesCache.map((c) => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml7(c.title)}</option>`).join("") + '<option value="__new__">+ \u0627\u0641\u0632\u0648\u062F\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062C\u062F\u06CC\u062F...</option>';
  }
  function openNoteForm(existingNote) {
    var _a;
    const isEdit = !!existingNote;
    const note = existingNote || {
      id: null,
      title: "",
      text: "",
      categoryId: ((_a = categoriesCache[0]) == null ? void 0 : _a.id) || "",
      isEssential: false,
      isPinned: false,
      reminderDateISO: "",
      dateISO: todayISO(),
      time: ""
    };
    const form = document.createElement("form");
    form.className = "form-grid form-grid--2col";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field form-field--full"><label for="f_title">\u0639\u0646\u0648\u0627\u0646 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A</label><input type="text" id="f_title" maxlength="200" value="${escapeHtml7(note.title)}"></div>
    <div class="form-field form-field--full"><label for="f_text">\u0645\u062A\u0646 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A *</label><textarea id="f_text" rows="5" required>${escapeHtml7(note.text)}</textarea></div>
    <div class="form-field">
      <label for="f_category">\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC</label>
      <select id="f_category">${categoryOptionsHtml(note.categoryId)}</select>
    </div>
    <div class="form-field" id="f_time_wrap"></div>
    <div class="form-field" id="f_reminder_wrap"></div>
    <div class="form-field" style="display:flex;align-items:center;gap:8px;padding-top:26px">
      <label style="display:flex;align-items:center;gap:6px;margin:0;font-weight:500;cursor:pointer">
        <input type="checkbox" id="f_essential" ${note.isEssential ? "checked" : ""} style="width:16px;height:16px">
        \u0639\u0644\u0627\u0645\u062A\u200C\u06AF\u0630\u0627\u0631\u06CC \u0628\u0647\u200C\u0639\u0646\u0648\u0627\u0646 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0636\u0631\u0648\u0631\u06CC
      </label>
    </div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">${isEdit ? "\u0630\u062E\u06CC\u0631\u0647 \u062A\u063A\u06CC\u06CC\u0631\u0627\u062A" : "\u062B\u0628\u062A \u06CC\u0627\u062F\u062F\u0627\u0634\u062A"}</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const timeField = createTimeField({ id: "f_time", label: "\u0633\u0627\u0639\u062A \u062B\u0628\u062A (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialValue: note.time });
    form.querySelector("#f_time_wrap").replaceWith(timeField.wrapper);
    timeField.wrapper.id = "f_time_wrap";
    const reminderField = createJalaliDateField({ id: "f_reminder", label: "\u062A\u0627\u0631\u06CC\u062E \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC (\u0627\u062E\u062A\u06CC\u0627\u0631\u06CC)", initialISO: note.reminderDateISO });
    form.querySelector("#f_reminder_wrap").replaceWith(reminderField.wrapper);
    reminderField.wrapper.id = "f_reminder_wrap";
    const modal = openModal({ title: isEdit ? "\u0648\u06CC\u0631\u0627\u06CC\u0634 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A" : "\u062B\u0628\u062A \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062C\u062F\u06CC\u062F", content: form, size: "md" });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    form.querySelector("#f_category").addEventListener("change", async (e) => {
      if (e.target.value === "__new__") {
        const name = window.prompt("\u0646\u0627\u0645 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:");
        if (name && name.trim()) {
          try {
            const newCat = await addNoteCategory(name);
            categoriesCache = await getNoteCategories();
            e.target.innerHTML = categoryOptionsHtml(newCat.id);
          } catch (err) {
            showError(err.message);
            e.target.value = note.categoryId || "";
          }
        } else {
          e.target.value = note.categoryId || "";
        }
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = form.querySelector("#f_text").value.trim();
      if (!text) {
        showError("\u0645\u062A\u0646 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        form.querySelector("#f_text").focus();
        return;
      }
      const payload = {
        id: note.id || generateId(),
        title: form.querySelector("#f_title").value.trim(),
        text,
        dateISO: note.dateISO || todayISO(),
        time: timeField.getValue(),
        categoryId: form.querySelector("#f_category").value || null,
        isEssential: form.querySelector("#f_essential").checked,
        isPinned: note.isPinned || false,
        reminderDateISO: reminderField.getValue(),
        convertedTaskId: note.convertedTaskId || null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        if (isEdit) {
          await dbPut(STORES.NOTES, payload);
          showSuccess("\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
        } else {
          await dbAdd(STORES.NOTES, payload);
          showSuccess("\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062C\u062F\u06CC\u062F \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062B\u0628\u062A \u0634\u062F.");
        }
        modal.close();
        await refreshList4(rootContainer6);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u06CC\u0627\u062F\u062F\u0627\u0634\u062A: " + err.message + " \u2014 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062D\u0641\u0638 \u0634\u062F\u0647 \u0627\u0633\u062A.");
      }
    });
  }
  function buildShell7() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-note"></use></svg>\u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627 <span class="text-sm text-muted" id="noteCount"></span></h2>
      <button class="btn btn--primary" id="btnNewNote">
        <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062C\u062F\u06CC\u062F
      </button>
    </div>
    <div class="chip-row" id="chipRow">
      <button class="chip ${!state5.onlyEssential ? "is-active" : ""}" data-chip="all">\u0647\u0645\u0647</button>
      <button class="chip ${state5.onlyEssential ? "is-active" : ""}" data-chip="essential">\u0641\u0642\u0637 \u0636\u0631\u0648\u0631\u06CC\u200C\u0647\u0627</button>
    </div>
    <div class="toolbar">
      <div class="search-box">
        <input type="text" id="searchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648 \u062F\u0631 \u0639\u0646\u0648\u0627\u0646 \u06CC\u0627 \u0645\u062A\u0646 \u06CC\u0627\u062F\u062F\u0627\u0634\u062A..." value="${escapeHtml7(state5.search)}">
        <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
      </div>
      <select id="filterCategory">
        <option value="">\u0647\u0645\u0647 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC\u200C\u0647\u0627</option>
        ${categoriesCache.map((c) => `<option value="${c.id}" ${c.id === state5.categoryId ? "selected" : ""}>${escapeHtml7(c.title)}</option>`).join("")}
      </select>
      <select id="sortBy">
        <option value="createdDesc" ${state5.sortBy === "createdDesc" ? "selected" : ""}>\u062C\u062F\u06CC\u062F\u062A\u0631\u06CC\u0646</option>
        <option value="createdAsc" ${state5.sortBy === "createdAsc" ? "selected" : ""}>\u0642\u062F\u06CC\u0645\u06CC\u200C\u062A\u0631\u06CC\u0646</option>
        <option value="titleAsc" ${state5.sortBy === "titleAsc" ? "selected" : ""}>\u0639\u0646\u0648\u0627\u0646 (\u0627\u0644\u0641 \u062A\u0627 \u06CC)</option>
      </select>
    </div>
    <div class="task-list" id="noteListEl"></div>
    <button type="button" class="fab" id="fabNewNote" aria-label="\u06CC\u0627\u062F\u062F\u0627\u0634\u062A \u062C\u062F\u06CC\u062F">
      <svg class="icon"><use href="#icon-plus"></use></svg>
    </button>
  `;
  }
  function wireToolbar4(container2) {
    container2.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state5.onlyEssential = btn.dataset.chip === "essential";
        refreshList4(container2);
        container2.querySelectorAll(".chip").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });
    const searchInput = container2.querySelector("#searchInput");
    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state5.search = searchInput.value;
        refreshList4(container2);
      }, 250);
    });
    container2.querySelector("#filterCategory").addEventListener("change", (e) => {
      state5.categoryId = e.target.value;
      refreshList4(container2);
    });
    container2.querySelector("#sortBy").addEventListener("change", (e) => {
      state5.sortBy = e.target.value;
      refreshList4(container2);
    });
    container2.querySelector("#btnNewNote").addEventListener("click", () => openNoteForm());
    container2.querySelector("#fabNewNote").addEventListener("click", () => openNoteForm());
  }
  async function render7(container2, query) {
    rootContainer6 = container2;
    categoriesCache = await getNoteCategories();
    if (query && query.search) state5.search = query.search;
    if (query && query.essential) state5.onlyEssential = true;
    container2.innerHTML = buildShell7();
    wireToolbar4(container2);
    await refreshList4(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/archive.js
  var archive_exports = {};
  __export(archive_exports, {
    render: () => render8
  });
  init_fileUtils();
  var state6 = { categoryId: "", search: "" };
  var categoriesCache2 = [];
  var rootContainer7 = null;
  function escapeHtml8(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function categoryName2(id) {
    const c = categoriesCache2.find((x) => x.id === id);
    return c ? c.title : "\u0628\u062F\u0648\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC";
  }
  var KIND_ICON = { image: "icon-image", pdf: "icon-file", doc: "icon-file", sheet: "icon-file", other: "icon-file" };
  async function loadFiles() {
    return dbGetAll(STORES.ARCHIVE_FILES);
  }
  function applyFilters(files) {
    let list = files.slice();
    if (state6.categoryId) list = list.filter((f) => f.categoryId === state6.categoryId);
    if (state6.search.trim()) {
      const q = state6.search.trim().toLowerCase();
      list = list.filter((f) => (f.title || "").toLowerCase().includes(q) || (f.description || "").toLowerCase().includes(q));
    }
    return list.sort((a, b) => (b.dateISO || "").localeCompare(a.dateISO || ""));
  }
  function fileCardHtml(file) {
    const kind = getFileKind(file.fileType, file.fileName);
    return `
    <div class="archive-file-card" data-id="${file.id}">
      <div class="archive-file-card__thumb" data-kind="${kind}">
        ${kind === "image" ? "" : `<svg class="icon"><use href="#${KIND_ICON[kind]}"></use></svg>`}
      </div>
      <div class="archive-file-card__body">
        <div class="archive-file-card__title" title="${escapeHtml8(file.title)}">${escapeHtml8(file.title)}</div>
        <div class="archive-file-card__meta">
          <span>${formatFileSize(file.fileSize)}</span>
          <span>${isoToJalaliDisplay(file.dateISO)}</span>
        </div>
      </div>
      <div class="archive-file-card__actions">
        <button type="button" class="icon-btn" data-action="download" aria-label="\u062F\u0627\u0646\u0644\u0648\u062F"><svg class="icon icon--sm"><use href="#icon-download"></use></svg></button>
        <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
      </div>
    </div>
  `;
  }
  function downloadFile(file) {
    const url = URL.createObjectURL(file.fileBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.fileName || file.title;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2e3);
  }
  async function deleteFile(file) {
    const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0645\u062F\u0631\u06A9", message: `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \xAB${escapeHtml8(file.title)}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u0642\u0627\u0628\u0644 \u0628\u0627\u0632\u06AF\u0634\u062A \u0646\u06CC\u0633\u062A.`, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
    if (!ok) return;
    try {
      await dbDelete(STORES.ARCHIVE_FILES, file.id);
      showSuccess("\u0645\u062F\u0631\u06A9 \u062D\u0630\u0641 \u0634\u062F.");
      await refreshAll(rootContainer7);
    } catch (err) {
      showError("\u062E\u0637\u0627 \u062F\u0631 \u062D\u0630\u0641 \u0645\u062F\u0631\u06A9: " + err.message);
    }
  }
  function openPreview(file) {
    const kind = getFileKind(file.fileType, file.fileName);
    const url = URL.createObjectURL(file.fileBlob);
    const wrap = document.createElement("div");
    wrap.innerHTML = `
    <div style="text-align:center;margin-bottom:16px">
      ${kind === "image" ? `<img src="${url}" style="max-width:100%;max-height:360px;border-radius:8px">` : `<div class="empty-state--compact"><svg class="icon"><use href="#${KIND_ICON[kind]}"></use></svg><p>\u067E\u06CC\u0634\u200C\u0646\u0645\u0627\u06CC\u0634 \u0645\u0633\u062A\u0642\u06CC\u0645 \u0628\u0631\u0627\u06CC \u0627\u06CC\u0646 \u0646\u0648\u0639 \u0641\u0627\u06CC\u0644 \u062F\u0631 \u062F\u0633\u062A\u0631\u0633 \u0646\u06CC\u0633\u062A. \u0628\u0631\u0627\u06CC \u0645\u0634\u0627\u0647\u062F\u0647\u060C \u062F\u0627\u0646\u0644\u0648\u062F \u06A9\u0646\u06CC\u062F.</p></div>`}
    </div>
    <div class="detail-grid">
      <div class="detail-grid__item"><label>\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC</label><div>${escapeHtml8(categoryName2(file.categoryId))}</div></div>
      <div class="detail-grid__item"><label>\u062D\u062C\u0645</label><div>${formatFileSize(file.fileSize)}</div></div>
      <div class="detail-grid__item"><label>\u062A\u0627\u0631\u06CC\u062E \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC</label><div>${isoToJalaliDisplay(file.dateISO)}</div></div>
      <div class="detail-grid__item"><label>\u0646\u0627\u0645 \u0641\u0627\u06CC\u0644 \u0627\u0635\u0644\u06CC</label><div style="word-break:break-all">${escapeHtml8(file.fileName)}</div></div>
    </div>
    ${file.description ? `<p class="text-sm mt-4">${escapeHtml8(file.description)}</p>` : ""}
    <div class="flex gap-2 mt-4">
      <button type="button" class="btn btn--primary btn--sm" id="btnDownloadPreview"><svg class="icon icon--sm"><use href="#icon-download"></use></svg> \u062F\u0627\u0646\u0644\u0648\u062F</button>
      <button type="button" class="btn btn--outline btn--sm" id="btnDeletePreview"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg> \u062D\u0630\u0641</button>
    </div>
  `;
    const modal = openModal({ title: file.title, content: wrap, size: "md", onClose: () => URL.revokeObjectURL(url) });
    wrap.querySelector("#btnDownloadPreview").addEventListener("click", () => downloadFile(file));
    wrap.querySelector("#btnDeletePreview").addEventListener("click", async () => {
      modal.close();
      await deleteFile(file);
    });
  }
  async function renderThumbnails(container2, files) {
    files.forEach((file) => {
      if (getFileKind(file.fileType, file.fileName) !== "image") return;
      const card = container2.querySelector(`.archive-file-card[data-id="${file.id}"] .archive-file-card__thumb`);
      if (!card) return;
      const url = URL.createObjectURL(file.fileBlob);
      const img = document.createElement("img");
      img.src = url;
      img.alt = file.title;
      card.appendChild(img);
    });
  }
  async function renderStorageUsage(container2) {
    const el = container2.querySelector("#storageUsageWrap");
    if (!navigator.storage || !navigator.storage.estimate) {
      el.innerHTML = "";
      return;
    }
    try {
      const { usage, quota } = await navigator.storage.estimate();
      const pct = quota ? Math.min(100, Math.round(usage / quota * 100)) : 0;
      el.innerHTML = `
      <div class="storage-usage-bar">
        \u0641\u0636\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0645\u0631\u0648\u0631\u06AF\u0631: ${formatFileSize(usage)} \u0627\u0632 ${formatFileSize(quota)} \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0634\u062F\u0647 (${toPersianDigits(pct)}\u066A)
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>`;
    } catch {
      el.innerHTML = "";
    }
  }
  async function refreshList5(container2) {
    const all = await loadFiles();
    const countEl = container2.querySelector("#archiveCount");
    if (countEl) countEl.textContent = `${toPersianDigits(all.length)} \u0645\u062F\u0631\u06A9`;
    const sidebarEl = container2.querySelector("#archiveCategoriesList");
    sidebarEl.innerHTML = `
    <button type="button" class="archive-category-btn ${!state6.categoryId ? "is-active" : ""}" data-cat="">
      <span>\u0647\u0645\u0647 \u0645\u062F\u0627\u0631\u06A9</span><span class="count">${toPersianDigits(all.length)}</span>
    </button>
    ${categoriesCache2.map((c) => {
      const count = all.filter((f) => f.categoryId === c.id).length;
      return `
      <button type="button" class="archive-category-btn ${state6.categoryId === c.id ? "is-active" : ""}" data-cat="${c.id}">
        <span>${escapeHtml8(c.title)}</span><span class="count">${toPersianDigits(count)}</span>
      </button>`;
    }).join("")}
  `;
    sidebarEl.querySelectorAll(".archive-category-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state6.categoryId = btn.dataset.cat;
        refreshList5(container2);
      });
    });
    const filtered = applyFilters(all);
    const gridEl = container2.querySelector("#archiveGrid");
    if (!filtered.length) {
      gridEl.innerHTML = `
      <div class="card empty-state" style="grid-column:1/-1">
        <svg class="icon"><use href="#icon-folder"></use></svg>
        <p>${all.length ? "\u0645\u0648\u0631\u062F\u06CC \u0628\u0627 \u0627\u06CC\u0646 \u0634\u0631\u0627\u06CC\u0637 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F." : "\u0647\u0646\u0648\u0632 \u0645\u062F\u0631\u06A9\u06CC \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A."}</p>
      </div>`;
    } else {
      gridEl.innerHTML = filtered.map(fileCardHtml).join("");
      gridEl.querySelectorAll(".archive-file-card").forEach((card) => {
        const file = filtered.find((f) => f.id === card.dataset.id);
        card.addEventListener("click", (e) => {
          if (e.target.closest("[data-action]")) return;
          openPreview(file);
        });
        card.querySelector('[data-action="download"]').addEventListener("click", () => downloadFile(file));
        card.querySelector('[data-action="delete"]').addEventListener("click", () => deleteFile(file));
      });
      await renderThumbnails(container2, filtered);
    }
  }
  async function refreshAll(container2) {
    categoriesCache2 = await getArchiveCategories();
    await refreshList5(container2);
    await renderStorageUsage(container2);
  }
  function categoryOptionsHtml2(selectedId) {
    return '<option value="">\u0628\u062F\u0648\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC</option>' + categoriesCache2.map((c) => `<option value="${c.id}" ${c.id === selectedId ? "selected" : ""}>${escapeHtml8(c.title)}</option>`).join("") + '<option value="__new__">+ \u0627\u0641\u0632\u0648\u062F\u0646 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062C\u062F\u06CC\u062F...</option>';
  }
  function openUploadForm() {
    let selectedFile = null;
    const form = document.createElement("form");
    form.className = "form-grid";
    form.noValidate = true;
    form.innerHTML = `
    <div class="form-field form-field--full">
      <label>\u0627\u0646\u062A\u062E\u0627\u0628 \u0641\u0627\u06CC\u0644 *</label>
      <div class="file-drop-zone" id="dropZone">
        <svg class="icon"><use href="#icon-upload"></use></svg>
        <p>\u0641\u0627\u06CC\u0644 \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06A9\u0634\u06CC\u062F \u06CC\u0627 \u06A9\u0644\u06CC\u06A9 \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0627\u0646\u062A\u062E\u0627\u0628 \u0634\u0648\u062F</p>
        <p class="text-sm text-muted">\u0647\u0631 \u0646\u0648\u0639 \u0641\u0627\u06CC\u0644 (PDF\u060C \u062A\u0635\u0648\u06CC\u0631\u060C Word \u0648 ...)</p>
        <div class="file-drop-zone__filename" id="selectedFileName"></div>
        <input type="file" id="fileInput" style="display:none">
      </div>
    </div>
    <div class="form-field form-field--full"><label for="f_title">\u0639\u0646\u0648\u0627\u0646 \u0645\u062F\u0631\u06A9 *</label><input type="text" id="f_title" required maxlength="200"></div>
    <div class="form-field form-field--full">
      <label for="f_category">\u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC</label>
      <select id="f_category">${categoryOptionsHtml2(state6.categoryId)}</select>
    </div>
    <div class="form-field form-field--full"><label for="f_description">\u062A\u0648\u0636\u06CC\u062D\u0627\u062A</label><textarea id="f_description" rows="2"></textarea></div>
    <div class="form-field form-field--full flex gap-2" style="justify-content:flex-start">
      <button type="submit" class="btn btn--primary">\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062F\u0631\u06A9</button>
      <button type="button" class="btn btn--outline" id="btnCancelForm">\u0627\u0646\u0635\u0631\u0627\u0641</button>
    </div>
  `;
    const modal = openModal({ title: "\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062F\u0631\u06A9 \u062C\u062F\u06CC\u062F", content: form, size: "md" });
    form.querySelector("#btnCancelForm").addEventListener("click", () => modal.close());
    const dropZone = form.querySelector("#dropZone");
    const fileInput = form.querySelector("#fileInput");
    const fileNameEl = form.querySelector("#selectedFileName");
    const titleInput = form.querySelector("#f_title");
    function handleFile(file) {
      if (!file) return;
      selectedFile = file;
      fileNameEl.textContent = `${file.name} (${formatFileSize(file.size)})`;
      if (!titleInput.value.trim()) {
        titleInput.value = file.name.replace(/\.[^/.]+$/, "");
      }
    }
    dropZone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));
    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("is-dragover");
    });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("is-dragover"));
    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("is-dragover");
      handleFile(e.dataTransfer.files[0]);
    });
    form.querySelector("#f_category").addEventListener("change", async (e) => {
      if (e.target.value === "__new__") {
        const name = window.prompt("\u0646\u0627\u0645 \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:");
        if (name && name.trim()) {
          try {
            const newCat = await addArchiveCategory(name);
            categoriesCache2 = await getArchiveCategories();
            e.target.innerHTML = categoryOptionsHtml2(newCat.id);
          } catch (err) {
            showError(err.message);
            e.target.value = "";
          }
        } else {
          e.target.value = "";
        }
      }
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!selectedFile) {
        showError("\u0644\u0637\u0641\u0627\u064B \u06CC\u06A9 \u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628 \u06A9\u0646\u06CC\u062F.");
        return;
      }
      const title = titleInput.value.trim();
      if (!title) {
        showError("\u0639\u0646\u0648\u0627\u0646 \u0645\u062F\u0631\u06A9 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        return;
      }
      try {
        await dbAdd(STORES.ARCHIVE_FILES, {
          id: generateId(),
          title,
          description: form.querySelector("#f_description").value.trim(),
          categoryId: form.querySelector("#f_category").value || null,
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          fileSize: selectedFile.size,
          fileBlob: selectedFile,
          dateISO: todayISO(),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        });
        showSuccess("\u0645\u062F\u0631\u06A9 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0634\u062F.");
        modal.close();
        await refreshAll(rootContainer7);
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0641\u0627\u06CC\u0644: " + err.message + " \u2014 \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A \u0641\u0636\u0627\u06CC \u0630\u062E\u06CC\u0631\u0647\u200C\u0633\u0627\u0632\u06CC \u0645\u0631\u0648\u0631\u06AF\u0631 \u06A9\u0627\u0641\u06CC \u0646\u0628\u0627\u0634\u062F.");
      }
    });
  }
  function buildShell8() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-folder"></use></svg>\u06A9\u0627\u0631\u067E\u0648\u0634\u0647 \u0648 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC \u0645\u062F\u0627\u0631\u06A9 <span class="text-sm text-muted" id="archiveCount"></span></h2>
      <button class="btn btn--primary" id="btnUploadNew">
        <svg class="icon icon--sm"><use href="#icon-upload"></use></svg> \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062F\u0631\u06A9 \u062C\u062F\u06CC\u062F
      </button>
    </div>
    <div class="archive-layout">
      <div class="card">
        <div class="archive-categories" id="archiveCategoriesList"></div>
        <div id="storageUsageWrap"></div>
      </div>
      <div>
        <div class="toolbar">
          <div class="search-box">
            <input type="text" id="searchInput" placeholder="\u062C\u0633\u062A\u200C\u0648\u062C\u0648 \u062F\u0631 \u0639\u0646\u0648\u0627\u0646 \u06CC\u0627 \u062A\u0648\u0636\u06CC\u062D\u0627\u062A \u0645\u062F\u0631\u06A9...">
            <svg class="icon icon--sm"><use href="#icon-search"></use></svg>
          </div>
        </div>
        <div class="archive-grid" id="archiveGrid"></div>
      </div>
    </div>
    <button type="button" class="fab" id="fabUpload" aria-label="\u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062F\u0631\u06A9 \u062C\u062F\u06CC\u062F">
      <svg class="icon"><use href="#icon-upload"></use></svg>
    </button>
  `;
  }
  async function render8(container2, query) {
    rootContainer7 = container2;
    if (query && query.category) state6.categoryId = query.category;
    container2.innerHTML = buildShell8();
    container2.querySelector("#btnUploadNew").addEventListener("click", () => openUploadForm());
    container2.querySelector("#fabUpload").addEventListener("click", () => openUploadForm());
    const searchInput = container2.querySelector("#searchInput");
    let debounceTimer = null;
    searchInput.addEventListener("input", () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state6.search = searchInput.value;
        refreshList5(container2);
      }, 250);
    });
    await refreshAll(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/reports.js
  var reports_exports = {};
  __export(reports_exports, {
    render: () => render9
  });
  var domainsCache3 = [];
  var charts = { domainChart: null, ideaChart: null };
  var rootContainer8 = null;
  var startField = null;
  var endField = null;
  function escapeHtml9(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  function domainName3(id) {
    const d = domainsCache3.find((x) => x.id === id);
    return d ? d.name : "\u0628\u062F\u0648\u0646 \u062D\u0648\u0632\u0647";
  }
  function inRange(dateISO, startISO, endISO) {
    if (!dateISO) return false;
    return compareIsoDates(dateISO, startISO) >= 0 && compareIsoDates(dateISO, endISO) <= 0;
  }
  function currentMonthStartISO() {
    const j = todayJalali();
    return jalaliToISO(j.jy, j.jm, 1);
  }
  function previousMonthRange() {
    const j = todayJalali();
    let jy = j.jy;
    let jm = j.jm - 1;
    if (jm < 1) {
      jm = 12;
      jy -= 1;
    }
    const start = jalaliToISO(jy, jm, 1);
    const end = jalaliToISO(j.jy, j.jm, 1);
    const [gy, gm, gd] = end.split("-").map(Number);
    const d = new Date(gy, gm - 1, gd);
    d.setDate(d.getDate() - 1);
    const endAdjusted = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { start, end: endAdjusted };
  }
  function last30DaysRange() {
    const d = /* @__PURE__ */ new Date();
    const end = todayISO();
    d.setDate(d.getDate() - 29);
    const start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { start, end };
  }
  async function buildReportData(startISO, endISO) {
    const [tasks, contacts, ideas] = await Promise.all([loadTasks(), dbGetAll(STORES.CONTACTS), dbGetAll(STORES.IDEAS)]);
    const tasksInRange = tasks.filter((t) => inRange(t.createdDateISO, startISO, endISO));
    const doneInRange = tasksInRange.filter((t) => t.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647");
    const overdueAll = tasks.filter(isOverdue);
    const domainBreakdown = {};
    tasksInRange.forEach((t) => {
      const key = t.domainId || "__none__";
      if (!domainBreakdown[key]) domainBreakdown[key] = { total: 0, done: 0 };
      domainBreakdown[key].total += 1;
      if (t.status === "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647") domainBreakdown[key].done += 1;
    });
    const contactsInRange = contacts.filter((c) => inRange((c.createdAt || "").slice(0, 10), startISO, endISO));
    const connectionsCount = contacts.filter((c) => c.referrerId).length;
    const ideasInRange = ideas.filter((i) => inRange(i.createdDateISO, startISO, endISO));
    const ideaStatusBreakdown = {};
    ideas.forEach((i) => {
      ideaStatusBreakdown[i.status] = (ideaStatusBreakdown[i.status] || 0) + 1;
    });
    return {
      tasksInRangeCount: tasksInRange.length,
      doneInRangeCount: doneInRange.length,
      overdueAllCount: overdueAll.length,
      domainBreakdown,
      totalContacts: contacts.length,
      contactsInRangeCount: contactsInRange.length,
      connectionsCount,
      totalIdeas: ideas.length,
      ideasInRangeCount: ideasInRange.length,
      ideaStatusBreakdown
    };
  }
  function statBlock(value, label, variant) {
    return `
    <div class="card stat-card" style="cursor:default">
      <div class="stat-card__icon ${variant || ""}"><svg class="icon"><use href="#icon-chart"></use></svg></div>
      <div><div class="stat-card__value">${toPersianDigits(value)}</div><div class="stat-card__label">${label}</div></div>
    </div>`;
  }
  function destroyCharts() {
    if (charts.domainChart) {
      charts.domainChart.destroy();
      charts.domainChart = null;
    }
    if (charts.ideaChart) {
      charts.ideaChart.destroy();
      charts.ideaChart = null;
    }
  }
  function renderDomainChart(canvas, breakdown) {
    const labels = Object.keys(breakdown).map((k) => k === "__none__" ? "\u0628\u062F\u0648\u0646 \u062D\u0648\u0632\u0647" : domainName3(k));
    const totals = Object.values(breakdown).map((v) => v.total);
    const dones = Object.values(breakdown).map((v) => v.done);
    if (!window.Chart) return;
    charts.domainChart = new window.Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          { label: "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627", data: totals, backgroundColor: "#c7ccd3" },
          { label: "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647", data: dones, backgroundColor: "#14b8a6" }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
        plugins: { legend: { position: "bottom", labels: { font: { family: "Vazirmatn" } } } }
      }
    });
  }
  function renderIdeaChart(canvas, breakdown) {
    const labels = Object.keys(breakdown);
    const data = Object.values(breakdown);
    const colors = ["#9aa3af", "#f5a524", "#14b8a6", "#0ea5e9", "#22c55e", "#6b7280"];
    if (!window.Chart) return;
    charts.ideaChart = new window.Chart(canvas, {
      type: "doughnut",
      data: { labels, datasets: [{ data, backgroundColor: colors }] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { font: { family: "Vazirmatn" }, boxWidth: 12 } } }
      }
    });
  }
  function domainTableHtml(breakdown) {
    const rows = Object.entries(breakdown);
    if (!rows.length) return '<p class="text-sm text-muted">\u062F\u0631 \u0627\u06CC\u0646 \u0628\u0627\u0632\u0647 \u0632\u0645\u0627\u0646\u06CC \u06A9\u0627\u0631\u06CC \u062B\u0628\u062A \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.</p>';
    return `
    <table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="text-align:right;color:var(--gray-500);font-size:12px">
          <th style="padding:6px 4px">\u062D\u0648\u0632\u0647</th>
          <th style="padding:6px 4px">\u06A9\u0644</th>
          <th style="padding:6px 4px">\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647</th>
          <th style="padding:6px 4px">\u062F\u0631\u0635\u062F \u067E\u06CC\u0634\u0631\u0641\u062A</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(([key, v]) => {
      const pct = v.total ? Math.round(v.done / v.total * 100) : 0;
      return `
          <tr style="border-top:1px solid var(--gray-100)">
            <td style="padding:8px 4px">${escapeHtml9(key === "__none__" ? "\u0628\u062F\u0648\u0646 \u062D\u0648\u0632\u0647" : domainName3(key))}</td>
            <td style="padding:8px 4px">${toPersianDigits(v.total)}</td>
            <td style="padding:8px 4px">${toPersianDigits(v.done)}</td>
            <td style="padding:8px 4px">
              <div style="display:flex;align-items:center;gap:6px">
                <div style="flex:1;background:var(--gray-100);border-radius:4px;height:8px;overflow:hidden">
                  <div style="width:${pct}%;height:100%;background:var(--turquoise-500)"></div>
                </div>
                <span class="text-sm">${toPersianDigits(pct)}\u066A</span>
              </div>
            </td>
          </tr>`;
    }).join("")}
      </tbody>
    </table>`;
  }
  async function renderReport(container2) {
    const startISO = startField.getValue() || currentMonthStartISO();
    const endISO = endField.getValue() || todayISO();
    const data = await buildReportData(startISO, endISO);
    container2.querySelector("#reportStatsGrid").innerHTML = [
      statBlock(data.tasksInRangeCount, "\u06A9\u0627\u0631\u0647\u0627\u06CC \u062B\u0628\u062A\u200C\u0634\u062F\u0647 \u062F\u0631 \u0628\u0627\u0632\u0647", ""),
      statBlock(data.doneInRangeCount, "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647 \u062F\u0631 \u0628\u0627\u0632\u0647", "is-success"),
      statBlock(data.overdueAllCount, "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0639\u0642\u0628\u200C\u0627\u0641\u062A\u0627\u062F\u0647 (\u06A9\u0644)", "is-danger"),
      statBlock(data.totalContacts, "\u062A\u0639\u062F\u0627\u062F \u06A9\u0644 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646", ""),
      statBlock(data.connectionsCount, "\u062A\u0639\u062F\u0627\u062F \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A \u062B\u0628\u062A\u200C\u0634\u062F\u0647", ""),
      statBlock(data.totalIdeas, "\u062A\u0639\u062F\u0627\u062F \u06A9\u0644 \u0627\u06CC\u062F\u0647\u200C\u0647\u0627", "is-warning")
    ].join("");
    destroyCharts();
    container2.querySelector("#domainTableWrap").innerHTML = domainTableHtml(data.domainBreakdown);
    renderDomainChart(container2.querySelector("#domainChart"), data.domainBreakdown);
    renderIdeaChart(container2.querySelector("#ideaChart"), data.ideaStatusBreakdown);
    container2.querySelector("#rangeLabel").textContent = `\u0627\u0632 ${isoToJalaliDisplay(startISO)} \u062A\u0627 ${isoToJalaliDisplay(endISO)}`;
    container2.dataset.reportPayload = JSON.stringify({ startISO, endISO, ...data });
  }
  function buildShell9() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-chart"></use></svg>\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627</h2>
      <div class="flex gap-2">
        <button class="btn btn--outline btn--sm" id="btnExportJson">\u062E\u0631\u0648\u062C\u06CC JSON</button>
        <button class="btn btn--outline btn--sm" id="btnExportExcel">\u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644</button>
      </div>
    </div>
    <div class="card mb-4">
      <div class="flex gap-2" style="flex-wrap:wrap;align-items:flex-end">
        <div id="startDate_wrap" style="min-width:160px"></div>
        <div id="endDate_wrap" style="min-width:160px"></div>
        <button class="btn btn--sm btn--outline" data-preset="thisMonth">\u0627\u06CC\u0646 \u0645\u0627\u0647</button>
        <button class="btn btn--sm btn--outline" data-preset="lastMonth">\u0645\u0627\u0647 \u06AF\u0630\u0634\u062A\u0647</button>
        <button class="btn btn--sm btn--outline" data-preset="last30">\u06F3\u06F0 \u0631\u0648\u0632 \u0627\u062E\u06CC\u0631</button>
        <button class="btn btn--sm btn--outline" data-preset="all">\u0647\u0645\u0647</button>
      </div>
      <p class="text-sm text-muted mt-4" id="rangeLabel"></p>
    </div>
    <div class="grid grid--stats" id="reportStatsGrid"></div>
    <div class="dashboard-grid mt-4">
      <div class="dashboard-main">
        <div class="card">
          <h3 class="mb-4">\u0639\u0645\u0644\u06A9\u0631\u062F \u0628\u0631 \u0627\u0633\u0627\u0633 \u062D\u0648\u0632\u0647 \u0641\u0639\u0627\u0644\u06CC\u062A</h3>
          <div style="height:260px"><canvas id="domainChart"></canvas></div>
          <div class="mt-4" id="domainTableWrap"></div>
        </div>
      </div>
      <div class="dashboard-sidebar">
        <div class="card">
          <h3 class="mb-4">\u0648\u0636\u0639\u06CC\u062A \u0627\u06CC\u062F\u0647\u200C\u0647\u0627</h3>
          <div style="height:220px"><canvas id="ideaChart"></canvas></div>
        </div>
      </div>
    </div>
  `;
  }
  async function render9(container2) {
    rootContainer8 = container2;
    domainsCache3 = await getDomains();
    container2.innerHTML = buildShell9();
    startField = createJalaliDateField({ id: "reportStart", label: "\u0627\u0632 \u062A\u0627\u0631\u06CC\u062E", initialISO: currentMonthStartISO(), allowClear: false });
    container2.querySelector("#startDate_wrap").replaceWith(startField.wrapper);
    startField.wrapper.id = "startDate_wrap";
    endField = createJalaliDateField({ id: "reportEnd", label: "\u062A\u0627 \u062A\u0627\u0631\u06CC\u062E", initialISO: todayISO(), allowClear: false });
    container2.querySelector("#endDate_wrap").replaceWith(endField.wrapper);
    endField.wrapper.id = "endDate_wrap";
    startField.inputEl.addEventListener("change", () => renderReport(container2));
    endField.inputEl.addEventListener("change", () => renderReport(container2));
    container2.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        if (preset === "thisMonth") {
          startField.setValue(currentMonthStartISO());
          endField.setValue(todayISO());
        } else if (preset === "lastMonth") {
          const r = previousMonthRange();
          startField.setValue(r.start);
          endField.setValue(r.end);
        } else if (preset === "last30") {
          const r = last30DaysRange();
          startField.setValue(r.start);
          endField.setValue(r.end);
        } else if (preset === "all") {
          startField.setValue("2000-01-01");
          endField.setValue(todayISO());
        }
        renderReport(container2);
      });
    });
    container2.querySelector("#btnExportJson").addEventListener("click", () => {
      try {
        const payload = JSON.parse(container2.dataset.reportPayload || "{}");
        downloadJson(payload, `report-${todayISO()}.json`);
        showSuccess("\u062E\u0631\u0648\u062C\u06CC JSON \u06AF\u0632\u0627\u0631\u0634 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0647\u06CC\u0647 \u062E\u0631\u0648\u062C\u06CC: " + err.message);
      }
    });
    container2.querySelector("#btnExportExcel").addEventListener("click", () => {
      try {
        const payload = JSON.parse(container2.dataset.reportPayload || "{}");
        const rows = Object.entries(payload.domainBreakdown || {}).map(([key, v]) => ({
          "\u062D\u0648\u0632\u0647": key === "__none__" ? "\u0628\u062F\u0648\u0646 \u062D\u0648\u0632\u0647" : domainName3(key),
          "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": v.total,
          "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": v.done
        }));
        rows.push({ "\u062D\u0648\u0632\u0647": "--- \u062E\u0644\u0627\u0635\u0647 \u06A9\u0644\u06CC ---", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": "", "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        rows.push({ "\u062D\u0648\u0632\u0647": "\u06A9\u0627\u0631\u0647\u0627\u06CC \u062B\u0628\u062A\u200C\u0634\u062F\u0647 \u062F\u0631 \u0628\u0627\u0632\u0647", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": payload.tasksInRangeCount, "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        rows.push({ "\u062D\u0648\u0632\u0647": "\u06A9\u0627\u0631\u0647\u0627\u06CC \u0639\u0642\u0628\u200C\u0627\u0641\u062A\u0627\u062F\u0647 (\u06A9\u0644)", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": payload.overdueAllCount, "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        rows.push({ "\u062D\u0648\u0632\u0647": "\u062A\u0639\u062F\u0627\u062F \u06A9\u0644 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": payload.totalContacts, "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        rows.push({ "\u062D\u0648\u0632\u0647": "\u062A\u0639\u062F\u0627\u062F \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": payload.connectionsCount, "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        rows.push({ "\u062D\u0648\u0632\u0647": "\u062A\u0639\u062F\u0627\u062F \u06A9\u0644 \u0627\u06CC\u062F\u0647\u200C\u0647\u0627", "\u06A9\u0644 \u06A9\u0627\u0631\u0647\u0627": payload.totalIdeas, "\u0627\u0646\u062C\u0627\u0645\u200C\u0634\u062F\u0647": "" });
        downloadExcel(rows, `report-${todayISO()}.xlsx`, "\u06AF\u0632\u0627\u0631\u0634");
        showSuccess("\u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644 \u06AF\u0632\u0627\u0631\u0634 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0647\u06CC\u0647 \u062E\u0631\u0648\u062C\u06CC \u0627\u06A9\u0633\u0644: " + err.message);
      }
    });
    await renderReport(container2);
  }

  // ../../PersonalDashboard/assets/js/modules/settings.js
  var settings_exports = {};
  __export(settings_exports, {
    render: () => render10
  });
  function escapeHtml10(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }
  var rootContainer9 = null;
  function renderManageList(container2, { items, labelKey, onAdd, onUpdate, onDelete, usageCountFn, emptyNote }) {
    container2.innerHTML = `
    <div class="manage-list">
      ${items.map((item) => `
        <div class="manage-list__row" data-id="${item.id}">
          <span class="manage-list__name">${escapeHtml10(item[labelKey])} ${item.isDefault ? '<span class="manage-list__badge-default">(\u067E\u06CC\u0634\u200C\u0641\u0631\u0636)</span>' : ""}</span>
          <span class="manage-list__actions">
            <button type="button" class="icon-btn" data-action="edit" aria-label="\u0648\u06CC\u0631\u0627\u06CC\u0634"><svg class="icon icon--sm"><use href="#icon-edit"></use></svg></button>
            <button type="button" class="icon-btn" data-action="delete" aria-label="\u062D\u0630\u0641"><svg class="icon icon--sm"><use href="#icon-trash"></use></svg></button>
          </span>
        </div>`).join("")}
    </div>
    <div class="inline-add-row">
      <input type="text" placeholder="\u0627\u0641\u0632\u0648\u062F\u0646 \u0645\u0648\u0631\u062F \u062C\u062F\u06CC\u062F..." class="manage-list__new-input">
      <button type="button" class="btn btn--sm btn--primary manage-list__add-btn">\u0627\u0641\u0632\u0648\u062F\u0646</button>
    </div>
  `;
    container2.querySelectorAll(".manage-list__row").forEach((row) => {
      const id = row.dataset.id;
      const item = items.find((x) => x.id === id);
      row.querySelector('[data-action="edit"]').addEventListener("click", async () => {
        const newName = window.prompt("\u0646\u0627\u0645 \u062C\u062F\u06CC\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:", item[labelKey]);
        if (newName === null) return;
        try {
          await onUpdate(id, newName);
          showSuccess("\u062A\u063A\u06CC\u06CC\u0631\u0627\u062A \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
          await rerenderSettings();
        } catch (err) {
          showError(err.message);
        }
      });
      row.querySelector('[data-action="delete"]').addEventListener("click", async () => {
        const usageCount = usageCountFn ? await usageCountFn(id) : 0;
        let message = `\u0622\u06CC\u0627 \u0627\u0632 \u062D\u0630\u0641 \xAB${escapeHtml10(item[labelKey])}\xBB \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F`;
        if (usageCount > 0) message += ` \u0627\u06CC\u0646 \u0645\u0648\u0631\u062F \u062F\u0631 ${toPersianDigits(usageCount)} \u0631\u06A9\u0648\u0631\u062F \u0627\u0633\u062A\u0641\u0627\u062F\u0647 \u0634\u062F\u0647\u061B \u067E\u0633 \u0627\u0632 \u062D\u0630\u0641\u060C \u0622\u0646 \u0631\u06A9\u0648\u0631\u062F\u0647\u0627 \u0628\u062F\u0648\u0646 \u0627\u06CC\u0646 \u0645\u0642\u062F\u0627\u0631 \u0628\u0627\u0642\u06CC \u0645\u06CC\u200C\u0645\u0627\u0646\u0646\u062F.`;
        const ok = await confirmDialog({ title: "\u062D\u0630\u0641 \u0645\u0648\u0631\u062F", message, confirmText: "\u062D\u0630\u0641 \u0634\u0648\u062F" });
        if (!ok) return;
        try {
          await onDelete(id);
          showSuccess("\u0645\u0648\u0631\u062F \u062D\u0630\u0641 \u0634\u062F.");
          await rerenderSettings();
        } catch (err) {
          showError(err.message);
        }
      });
    });
    container2.querySelector(".manage-list__add-btn").addEventListener("click", async () => {
      const input = container2.querySelector(".manage-list__new-input");
      const val = input.value.trim();
      if (!val) {
        showError("\u0646\u0627\u0645 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F.");
        return;
      }
      try {
        await onAdd(val);
        showSuccess("\u0645\u0648\u0631\u062F \u062C\u062F\u06CC\u062F \u0627\u0636\u0627\u0641\u0647 \u0634\u062F.");
        await rerenderSettings();
      } catch (err) {
        showError(err.message);
      }
    });
  }
  function renderSecuritySection(container2, settings) {
    container2.innerHTML = `
    <h3><svg class="icon"><use href="#icon-settings"></use></svg>\u0627\u0645\u0646\u06CC\u062A \u0648 \u0631\u0645\u0632 \u0648\u0631\u0648\u062F</h3>
    <div class="card">
      <div class="toggle-row">
        <div>
          <strong>\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0631\u0645\u0632 \u0648\u0631\u0648\u062F</strong>
          <p class="text-sm text-muted" style="margin:2px 0 0">\u062F\u0631 \u0635\u0648\u0631\u062A \u0641\u0639\u0627\u0644\u200C\u0628\u0648\u062F\u0646\u060C \u0647\u0646\u06AF\u0627\u0645 \u0628\u0627\u0632 \u06A9\u0631\u062F\u0646 \u0633\u0627\u0645\u0627\u0646\u0647 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062F\u0631\u062E\u0648\u0627\u0633\u062A \u0645\u06CC\u200C\u0634\u0648\u062F.</p>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" id="togglePassword" ${settings.passwordEnabled ? "checked" : ""}>
          <span class="slider"></span>
        </label>
      </div>
      <div id="passwordFormWrap"></div>
    </div>
  `;
    function renderPasswordForm(hasPassword) {
      const wrap = container2.querySelector("#passwordFormWrap");
      if (!container2.querySelector("#togglePassword").checked) {
        wrap.innerHTML = "";
        return;
      }
      wrap.innerHTML = `
      <div class="form-field mt-4">
        <label for="newPasswordInput">${hasPassword ? "\u062A\u063A\u06CC\u06CC\u0631 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631" : "\u062A\u0639\u06CC\u06CC\u0646 \u0631\u0645\u0632 \u0639\u0628\u0648\u0631"}</label>
        <input type="password" id="newPasswordInput" placeholder="\u062D\u062F\u0627\u0642\u0644 \u06F4 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631" autocomplete="new-password">
      </div>
      <button type="button" class="btn btn--primary btn--sm" id="btnSavePassword">\u0630\u062E\u06CC\u0631\u0647 \u0631\u0645\u0632</button>
    `;
      wrap.querySelector("#btnSavePassword").addEventListener("click", async () => {
        const val = wrap.querySelector("#newPasswordInput").value;
        if (val.length < 4) {
          showError("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0628\u0627\u06CC\u062F \u062D\u062F\u0627\u0642\u0644 \u06F4 \u06A9\u0627\u0631\u0627\u06A9\u062A\u0631 \u0628\u0627\u0634\u062F.");
          return;
        }
        try {
          const hash = await hashPassword(val);
          const current = await getSettings();
          await dbPut(STORES.SETTINGS, { ...current, passwordEnabled: true, passwordHash: hash });
          showSuccess("\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0648 \u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u0641\u0639\u0627\u0644 \u0634\u062F.");
          await rerenderSettings();
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u0630\u062E\u06CC\u0631\u0647 \u0631\u0645\u0632: " + err.message);
        }
      });
    }
    container2.querySelector("#togglePassword").addEventListener("change", async (e) => {
      if (!e.target.checked) {
        const ok = await confirmDialog({ title: "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u0633\u0627\u0632\u06CC \u0631\u0645\u0632 \u0648\u0631\u0648\u062F", message: "\u0622\u06CC\u0627 \u0627\u0632 \u063A\u06CC\u0631\u0641\u0639\u0627\u0644\u200C\u06A9\u0631\u062F\u0646 \u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F\u061F", confirmText: "\u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0634\u0648\u062F", danger: false });
        if (!ok) {
          e.target.checked = true;
          return;
        }
        try {
          const current = await getSettings();
          await dbPut(STORES.SETTINGS, { ...current, passwordEnabled: false });
          showSuccess("\u0631\u0645\u0632 \u0648\u0631\u0648\u062F \u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0634\u062F.");
          await rerenderSettings();
        } catch (err) {
          showError(err.message);
        }
      } else {
        renderPasswordForm(!!settings.passwordHash);
      }
    });
    renderPasswordForm(!!settings.passwordHash);
  }
  function renderDisplaySection(container2, settings) {
    var _a, _b;
    container2.innerHTML = `
    <h3><svg class="icon"><use href="#icon-grid"></use></svg>\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0646\u0645\u0627\u06CC\u0634</h3>
    <div class="card">
      <div class="form-field" style="max-width:280px">
        <label for="densitySelect">\u062A\u0631\u0627\u06A9\u0645 \u0646\u0645\u0627\u06CC\u0634 \u0641\u0647\u0631\u0633\u062A\u200C\u0647\u0627</label>
        <select id="densitySelect">
          <option value="normal" ${((_a = settings.displayPrefs) == null ? void 0 : _a.density) !== "compact" ? "selected" : ""}>\u0639\u0627\u062F\u06CC</option>
          <option value="compact" ${((_b = settings.displayPrefs) == null ? void 0 : _b.density) === "compact" ? "selected" : ""}>\u0641\u0634\u0631\u062F\u0647</option>
        </select>
      </div>
    </div>
  `;
    container2.querySelector("#densitySelect").addEventListener("change", async (e) => {
      try {
        const current = await getSettings();
        await dbPut(STORES.SETTINGS, { ...current, displayPrefs: { ...current.displayPrefs, density: e.target.value } });
        document.body.classList.toggle("density-compact", e.target.value === "compact");
        showSuccess("\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0646\u0645\u0627\u06CC\u0634 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
      } catch (err) {
        showError(err.message);
      }
    });
  }
  function renderReminderSection(container2, settings) {
    var _a;
    container2.innerHTML = `
    <h3><svg class="icon"><use href="#icon-clock"></use></svg>\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC</h3>
    <div class="card">
      <div class="toggle-row">
        <div>
          <strong>\u0646\u0645\u0627\u06CC\u0634 \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC\u200C\u0647\u0627 \u062F\u0631 \u0628\u0631\u0646\u0627\u0645\u0647</strong>
          <p class="text-sm text-muted" style="margin:2px 0 0">
            \u062F\u0631 \u0627\u06CC\u0646 \u0646\u0633\u062E\u0647\u060C \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC\u200C\u0647\u0627 \u0641\u0642\u0637 \u0628\u0647\u200C\u0635\u0648\u0631\u062A \u0646\u0645\u0627\u06CC\u0634\u06CC \u062F\u0631 \u0628\u062E\u0634\u200C\u0647\u0627\u06CC \u0645\u0631\u0628\u0648\u0637\u0647 (\u06A9\u0627\u0631\u0647\u0627\u060C \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627\u060C \u062A\u0642\u0648\u06CC\u0645) \u062F\u06CC\u062F\u0647 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F\u061B
            \u0627\u0639\u0644\u0627\u0646 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0645\u0631\u0648\u0631\u06AF\u0631 \u0647\u0646\u0648\u0632 \u067E\u06CC\u0627\u062F\u0647\u200C\u0633\u0627\u0632\u06CC \u0646\u0634\u062F\u0647 \u0627\u0633\u062A.
          </p>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" id="toggleReminder" ${((_a = settings.reminderPrefs) == null ? void 0 : _a.enabled) !== false ? "checked" : ""}>
          <span class="slider"></span>
        </label>
      </div>
    </div>
  `;
    container2.querySelector("#toggleReminder").addEventListener("change", async (e) => {
      try {
        const current = await getSettings();
        await dbPut(STORES.SETTINGS, { ...current, reminderPrefs: { ...current.reminderPrefs, enabled: e.target.checked } });
        showSuccess("\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u06CC\u0627\u062F\u0622\u0648\u0631\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F.");
      } catch (err) {
        showError(err.message);
      }
    });
  }
  function renderBackupSection(container2) {
    container2.innerHTML = `
    <h3><svg class="icon"><use href="#icon-note"></use></svg>\u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u200C\u06AF\u06CC\u0631\u06CC \u0648 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC</h3>
    <div class="card">
      <p class="text-sm text-muted">
        \u0627\u0632 \u062A\u0645\u0627\u0645 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0633\u0627\u0645\u0627\u0646\u0647 (\u06A9\u0627\u0631\u0647\u0627\u060C \u0645\u062E\u0627\u0637\u0628\u06CC\u0646\u060C \u0627\u06CC\u062F\u0647\u200C\u0647\u0627\u060C \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627\u060C \u0631\u0648\u06CC\u062F\u0627\u062F\u0647\u0627 \u0648 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A) \u06CC\u06A9 \u0641\u0627\u06CC\u0644 JSON \u06A9\u0627\u0645\u0644
        \u062A\u0647\u06CC\u0647 \u06A9\u0646\u06CC\u062F \u062A\u0627 \u0628\u062A\u0648\u0627\u0646\u06CC\u062F \u0628\u0639\u062F\u0627\u064B \u0622\u0646 \u0631\u0627 \u0631\u0648\u06CC \u0647\u0645\u06CC\u0646 \u062F\u0633\u062A\u06AF\u0627\u0647 \u06CC\u0627 \u062F\u0633\u062A\u06AF\u0627\u0647 \u062F\u06CC\u06AF\u0631 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u06A9\u0646\u06CC\u062F.
      </p>
      <div class="flex gap-2 mt-4">
        <button type="button" class="btn btn--primary" id="btnBackupNow">
          <svg class="icon icon--sm"><use href="#icon-plus"></use></svg> \u062F\u0627\u0646\u0644\u0648\u062F \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u06A9\u0627\u0645\u0644
        </button>
      </div>
      <div class="form-field mt-4" style="max-width:360px">
        <label for="restoreFileInput">\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0632 \u0641\u0627\u06CC\u0644 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646</label>
        <input type="file" id="restoreFileInput" accept="application/json">
      </div>
      <button type="button" class="btn btn--outline" id="btnRestoreNow" disabled>\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0632 \u0627\u06CC\u0646 \u0641\u0627\u06CC\u0644</button>
    </div>
  `;
    container2.querySelector("#btnBackupNow").addEventListener("click", async () => {
      try {
        const data = await exportAllData();
        downloadJson(data, `personal-dashboard-backup-${todayISO()}.json`);
        showSuccess("\u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u062F\u0627\u0646\u0644\u0648\u062F \u0634\u062F.");
      } catch (err) {
        showError("\u062E\u0637\u0627 \u062F\u0631 \u062A\u0647\u06CC\u0647 \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646: " + err.message);
      }
    });
    let selectedFile = null;
    container2.querySelector("#restoreFileInput").addEventListener("change", (e) => {
      selectedFile = e.target.files[0] || null;
      container2.querySelector("#btnRestoreNow").disabled = !selectedFile;
    });
    container2.querySelector("#btnRestoreNow").addEventListener("click", async () => {
      if (!selectedFile) return;
      const wrap = document.createElement("div");
      wrap.innerHTML = `
      <p class="text-sm" style="margin-bottom:16px">
        \u067E\u06CC\u0634 \u0627\u0632 \u062C\u0627\u06CC\u06AF\u0632\u06CC\u0646\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0641\u0639\u0644\u06CC \u0628\u0627 \u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647\u060C \u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u0645\u06CC\u200C\u0634\u0648\u062F \u0627\u0628\u062A\u062F\u0627 \u0627\u0632 \u0648\u0636\u0639\u06CC\u062A \u0641\u0639\u0644\u06CC \u06CC\u06A9 \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u062A\u0647\u06CC\u0647 \u06A9\u0646\u06CC\u062F.
      </p>
      <div class="flex gap-2 mb-4">
        <button type="button" class="btn btn--outline btn--sm" id="btnBackupBeforeRestore">\u062F\u0627\u0646\u0644\u0648\u062F \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u0641\u0639\u0644\u06CC</button>
      </div>
      <p class="text-sm" style="color:var(--danger);font-weight:600">
        \u062A\u0648\u062C\u0647: \u0627\u062F\u0627\u0645\u0647 \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A\u060C \u062A\u0645\u0627\u0645 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0641\u0639\u0644\u06CC \u0633\u0627\u0645\u0627\u0646\u0647 \u0631\u0627 \u0628\u0627 \u0645\u062D\u062A\u0648\u0627\u06CC \u0641\u0627\u06CC\u0644 \u0627\u0646\u062A\u062E\u0627\u0628\u200C\u0634\u062F\u0647 \u062C\u0627\u06CC\u06AF\u0632\u06CC\u0646 \u0645\u06CC\u200C\u06A9\u0646\u062F \u0648 \u0642\u0627\u0628\u0644 \u0628\u0627\u0632\u06AF\u0634\u062A \u0646\u06CC\u0633\u062A.
      </p>
      <div class="flex gap-2 mt-4">
        <button type="button" class="btn btn--danger btn--sm" id="btnConfirmRestore">\u0627\u062F\u0627\u0645\u0647 \u0648 \u062C\u0627\u06CC\u06AF\u0632\u06CC\u0646\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A</button>
        <button type="button" class="btn btn--outline btn--sm" id="btnCancelRestore">\u0627\u0646\u0635\u0631\u0627\u0641</button>
      </div>
    `;
      const modal = openModal({ title: "\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646", content: wrap, size: "sm" });
      wrap.querySelector("#btnCancelRestore").addEventListener("click", () => modal.close());
      wrap.querySelector("#btnBackupBeforeRestore").addEventListener("click", async () => {
        const data = await exportAllData();
        downloadJson(data, `personal-dashboard-backup-before-restore-${todayISO()}.json`);
        showSuccess("\u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u0641\u0639\u0644\u06CC \u062F\u0627\u0646\u0644\u0648\u062F \u0634\u062F.");
      });
      wrap.querySelector("#btnConfirmRestore").addEventListener("click", async () => {
        modal.close();
        try {
          const text = await selectedFile.text();
          const data = JSON.parse(text);
          await importAllData(data);
          showSuccess("\u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0628\u0627 \u0645\u0648\u0641\u0642\u06CC\u062A \u0627\u0646\u062C\u0627\u0645 \u0634\u062F. \u0635\u0641\u062D\u0647 \u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062C\u062F\u062F \u0627\u0633\u062A...");
          setTimeout(() => window.location.reload(), 1200);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u0628\u0627\u0632\u06CC\u0627\u0628\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A: \u0641\u0627\u06CC\u0644 \u0645\u0639\u062A\u0628\u0631 \u0646\u06CC\u0633\u062A \u06CC\u0627 \u062E\u0631\u0627\u0628 \u0627\u0633\u062A. \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0642\u0628\u0644\u06CC \u0634\u0645\u0627 \u062F\u0633\u062A\u200C\u0646\u062E\u0648\u0631\u062F\u0647 \u0628\u0627\u0642\u06CC \u0645\u0627\u0646\u062F\u0647 \u0627\u0633\u062A. (" + err.message + ")");
        }
      });
    });
  }
  function renderDangerZone(container2) {
    container2.innerHTML = `
    <h3><svg class="icon"><use href="#icon-alert"></use></svg>\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A</h3>
    <div class="danger-zone">
      <p class="text-sm" style="margin-bottom:12px">
        \u0627\u06CC\u0646 \u0639\u0645\u0644\u06CC\u0627\u062A \u062A\u0645\u0627\u0645 \u06A9\u0627\u0631\u0647\u0627\u060C \u0645\u062E\u0627\u0637\u0628\u06CC\u0646\u060C \u0627\u06CC\u062F\u0647\u200C\u0647\u0627\u060C \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627\u060C \u0631\u0648\u06CC\u062F\u0627\u062F\u0647\u0627 \u0648 \u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0633\u0641\u0627\u0631\u0634\u06CC \u0631\u0627 \u0628\u0631\u0627\u06CC \u0647\u0645\u06CC\u0634\u0647 \u067E\u0627\u06A9 \u0645\u06CC\u200C\u06A9\u0646\u062F.
        \u067E\u06CC\u0634 \u0627\u0632 \u0627\u062F\u0627\u0645\u0647\u060C \u062D\u062A\u0645\u0627\u064B \u06CC\u06A9 \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u062A\u0647\u06CC\u0647 \u06A9\u0646\u06CC\u062F.
      </p>
      <button type="button" class="btn btn--danger" id="btnClearAll">\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0627\u0637\u0644\u0627\u0639\u0627\u062A</button>
    </div>
  `;
    container2.querySelector("#btnClearAll").addEventListener("click", async () => {
      const step1 = await confirmDialog({
        title: "\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0627\u0637\u0644\u0627\u0639\u0627\u062A (\u0645\u0631\u062D\u0644\u0647 \u06F1 \u0627\u0632 \u06F2)",
        message: "\u0622\u06CC\u0627 \u0645\u0637\u0645\u0626\u0646 \u0647\u0633\u062A\u06CC\u062F \u06A9\u0647 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u06CC\u062F \u062A\u0645\u0627\u0645 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0633\u0627\u0645\u0627\u0646\u0647 \u0631\u0627 \u0628\u0631\u0627\u06CC \u0647\u0645\u06CC\u0634\u0647 \u067E\u0627\u06A9 \u06A9\u0646\u06CC\u062F\u061F \u067E\u06CC\u0634\u0646\u0647\u0627\u062F \u0645\u06CC\u200C\u0634\u0648\u062F \u0627\u0628\u062A\u062F\u0627 \u0646\u0633\u062E\u0647 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646 \u062A\u0647\u06CC\u0647 \u06A9\u0631\u062F\u0647 \u0628\u0627\u0634\u06CC\u062F.",
        confirmText: "\u0627\u062F\u0627\u0645\u0647"
      });
      if (!step1) return;
      const wrap = document.createElement("div");
      wrap.innerHTML = `
      <p class="text-sm" style="margin-bottom:12px">\u0628\u0631\u0627\u06CC \u062A\u0627\u06CC\u06CC\u062F \u0646\u0647\u0627\u06CC\u06CC\u060C \u0639\u0628\u0627\u0631\u062A \u0632\u06CC\u0631 \u0631\u0627 \u062F\u0642\u06CC\u0642\u0627\u064B \u062F\u0631 \u06A9\u0627\u062F\u0631 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F:</p>
      <p style="text-align:center;font-weight:700;background:var(--gray-100);padding:8px;border-radius:8px;margin-bottom:12px">\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644</p>
      <input type="text" id="confirmPhraseInput" style="width:100%;padding:10px;border:1px solid var(--gray-200);border-radius:8px;margin-bottom:16px">
      <div class="flex gap-2">
        <button type="button" class="btn btn--danger" id="btnFinalClear" disabled>\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u0646\u0647\u0627\u06CC\u06CC</button>
        <button type="button" class="btn btn--outline" id="btnCancelClear">\u0627\u0646\u0635\u0631\u0627\u0641</button>
      </div>
    `;
      const modal = openModal({ title: "\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644 \u0627\u0637\u0644\u0627\u0639\u0627\u062A (\u0645\u0631\u062D\u0644\u0647 \u06F2 \u0627\u0632 \u06F2)", content: wrap, size: "sm" });
      const input = wrap.querySelector("#confirmPhraseInput");
      const finalBtn = wrap.querySelector("#btnFinalClear");
      input.addEventListener("input", () => {
        finalBtn.disabled = input.value.trim() !== "\u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u06A9\u0627\u0645\u0644";
      });
      wrap.querySelector("#btnCancelClear").addEventListener("click", () => modal.close());
      finalBtn.addEventListener("click", async () => {
        try {
          await clearAllData();
          modal.close();
          showSuccess("\u062A\u0645\u0627\u0645 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u067E\u0627\u06A9 \u0634\u062F. \u0635\u0641\u062D\u0647 \u062F\u0631 \u062D\u0627\u0644 \u0628\u0627\u0631\u06AF\u0630\u0627\u0631\u06CC \u0645\u062C\u062F\u062F \u0627\u0633\u062A...");
          setTimeout(() => window.location.reload(), 1200);
        } catch (err) {
          showError("\u062E\u0637\u0627 \u062F\u0631 \u067E\u0627\u06A9\u200C\u0633\u0627\u0632\u06CC \u0627\u0637\u0644\u0627\u0639\u0627\u062A: " + err.message);
        }
      });
    });
  }
  async function rerenderSettings() {
    if (rootContainer9) await render10(rootContainer9);
  }
  function buildShell10() {
    return `
    <div class="page-header">
      <h2><svg class="icon icon--lg"><use href="#icon-settings"></use></svg>\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0648 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u200C\u06AF\u06CC\u0631\u06CC</h2>
    </div>
    <div class="settings-section" id="securitySection"></div>
    <div class="settings-section">
      <h3><svg class="icon"><use href="#icon-check-square"></use></svg>\u0645\u062F\u06CC\u0631\u06CC\u062A \u062D\u0648\u0632\u0647\u200C\u0647\u0627\u06CC \u0641\u0639\u0627\u0644\u06CC\u062A</h3>
      <div class="card" id="domainsManageWrap"></div>
    </div>
    <div class="settings-section">
      <h3><svg class="icon"><use href="#icon-users"></use></svg>\u0645\u062F\u06CC\u0631\u06CC\u062A \u0627\u0646\u0648\u0627\u0639 \u0627\u0631\u062A\u0628\u0627\u0637 (\u0645\u062E\u0627\u0637\u0628\u06CC\u0646)</h3>
      <div class="card" id="relationTypesManageWrap"></div>
    </div>
    <div class="settings-section">
      <h3><svg class="icon"><use href="#icon-note"></use></svg>\u0645\u062F\u06CC\u0631\u06CC\u062A \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627</h3>
      <div class="card" id="noteCategoriesManageWrap"></div>
    </div>
    <div class="settings-section">
      <h3><svg class="icon"><use href="#icon-folder"></use></svg>\u0645\u062F\u06CC\u0631\u06CC\u062A \u062F\u0633\u062A\u0647\u200C\u0628\u0646\u062F\u06CC \u06A9\u0627\u0631\u067E\u0648\u0634\u0647 \u0648 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC</h3>
      <div class="card" id="archiveCategoriesManageWrap"></div>
    </div>
    <div class="settings-section" id="displaySection"></div>
    <div class="settings-section" id="reminderSection"></div>
    <div class="settings-section" id="backupSection"></div>
    <div class="settings-section" id="dangerSection"></div>
  `;
  }
  async function render10(container2) {
    rootContainer9 = container2;
    container2.innerHTML = buildShell10();
    const settings = await getSettings();
    renderSecuritySection(container2.querySelector("#securitySection"), settings);
    renderDisplaySection(container2.querySelector("#displaySection"), settings);
    renderReminderSection(container2.querySelector("#reminderSection"), settings);
    renderBackupSection(container2.querySelector("#backupSection"));
    renderDangerZone(container2.querySelector("#dangerSection"));
    const [domains, relationTypes, noteCategories, archiveCategories, tasks, ideas, contacts, notes, archiveFiles] = await Promise.all([
      getDomains(),
      getRelationTypes(),
      getNoteCategories(),
      getArchiveCategories(),
      dbGetAll(STORES.TASKS),
      dbGetAll(STORES.IDEAS),
      dbGetAll(STORES.CONTACTS),
      dbGetAll(STORES.NOTES),
      dbGetAll(STORES.ARCHIVE_FILES)
    ]);
    renderManageList(container2.querySelector("#domainsManageWrap"), {
      items: domains,
      labelKey: "name",
      onAdd: addDomain,
      onUpdate: updateDomain,
      onDelete: deleteDomain,
      usageCountFn: async (id) => tasks.filter((t) => t.domainId === id).length + ideas.filter((i) => i.domainId === id).length
    });
    renderManageList(container2.querySelector("#relationTypesManageWrap"), {
      items: relationTypes,
      labelKey: "title",
      onAdd: addRelationType,
      onUpdate: updateRelationType,
      onDelete: deleteRelationType,
      usageCountFn: async (id) => contacts.filter((c) => c.relationTypeId === id).length
    });
    renderManageList(container2.querySelector("#archiveCategoriesManageWrap"), {
      items: archiveCategories,
      labelKey: "title",
      onAdd: addArchiveCategory,
      onUpdate: updateArchiveCategory,
      onDelete: deleteArchiveCategory,
      usageCountFn: async (id) => archiveFiles.filter((f) => f.categoryId === id).length
    });
    renderManageList(container2.querySelector("#noteCategoriesManageWrap"), {
      items: noteCategories,
      labelKey: "title",
      onAdd: addNoteCategory,
      onUpdate: updateNoteCategory,
      onDelete: deleteNoteCategory,
      usageCountFn: async (id) => notes.filter((n) => n.categoryId === id).length
    });
  }

  // ../../PersonalDashboard/assets/js/app.js
  var PAGE_TITLES = {
    dashboard: "\u062F\u0627\u0634\u0628\u0648\u0631\u062F \u0627\u0635\u0644\u06CC",
    tasks: "\u0645\u062F\u06CC\u0631\u06CC\u062A \u06A9\u0627\u0631\u0647\u0627",
    contacts: "\u062F\u0641\u062A\u0631\u0686\u0647 \u0645\u062E\u0627\u0637\u0628\u06CC\u0646",
    network: "\u0634\u0628\u06A9\u0647 \u0627\u0631\u062A\u0628\u0627\u0637\u0627\u062A",
    ideas: "\u062F\u0641\u062A\u0631\u0686\u0647 \u0627\u06CC\u062F\u0647\u200C\u0647\u0627",
    notes: "\u06CC\u0627\u062F\u062F\u0627\u0634\u062A\u200C\u0647\u0627",
    archive: "\u06A9\u0627\u0631\u067E\u0648\u0634\u0647 \u0648 \u0628\u0627\u06CC\u06AF\u0627\u0646\u06CC \u0645\u062F\u0627\u0631\u06A9",
    calendar: "\u062A\u0642\u0648\u06CC\u0645 \u0648 \u0645\u0646\u0627\u0633\u0628\u062A\u200C\u0647\u0627",
    reports: "\u06AF\u0632\u0627\u0631\u0634\u200C\u0647\u0627",
    settings: "\u062A\u0646\u0638\u06CC\u0645\u0627\u062A \u0648 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u200C\u06AF\u06CC\u0631\u06CC"
  };
  function setupDrawer() {
    const toggleBtn = document.getElementById("menuToggleBtn");
    const closeBtn = document.getElementById("closeDrawerBtn");
    const overlay = document.getElementById("drawerOverlay");
    const drawer = document.getElementById("sideDrawer");
    function openDrawer() {
      drawer.classList.add("is-open");
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add("is-visible"));
      drawer.setAttribute("aria-hidden", "false");
      toggleBtn.setAttribute("aria-expanded", "true");
    }
    function closeDrawer() {
      drawer.classList.remove("is-open");
      overlay.classList.remove("is-visible");
      drawer.setAttribute("aria-hidden", "true");
      toggleBtn.setAttribute("aria-expanded", "false");
      window.setTimeout(() => {
        overlay.hidden = true;
      }, 220);
    }
    toggleBtn.addEventListener("click", () => {
      const isOpen = drawer.classList.contains("is-open");
      if (isOpen) closeDrawer();
      else openDrawer();
    });
    closeBtn.addEventListener("click", closeDrawer);
    overlay.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
    drawer.querySelectorAll("a[data-route]").forEach((link) => {
      link.addEventListener("click", closeDrawer);
    });
  }
  function highlightActiveRoute(routeName) {
    document.querySelectorAll(".side-drawer__list a[data-route]").forEach((link) => {
      link.classList.toggle("is-active", link.dataset.route === routeName);
    });
    const title = PAGE_TITLES[routeName] || "\u062F\u0627\u0634\u0628\u0648\u0631\u062F \u0645\u062F\u06CC\u0631\u06CC\u062A \u0634\u062E\u0635\u06CC";
    document.title = `${title} | \u062F\u0627\u0634\u0628\u0648\u0631\u062F \u0645\u062F\u06CC\u0631\u06CC\u062A \u0634\u062E\u0635\u06CC`;
  }
  var SESSION_UNLOCK_KEY = "pmd_unlocked";
  function showLockScreen(passwordHash, onUnlock) {
    document.querySelector(".app-header").style.visibility = "hidden";
    const overlay = document.createElement("div");
    overlay.className = "lock-screen";
    overlay.id = "lockScreenOverlay";
    overlay.innerHTML = `
    <div class="lock-screen__box">
      <div class="lock-screen__icon">
        <svg class="icon"><use href="#icon-settings"></use></svg>
      </div>
      <h2 style="margin-bottom:6px">\u0633\u0627\u0645\u0627\u0646\u0647 \u0642\u0641\u0644 \u0627\u0633\u062A</h2>
      <p class="text-sm text-muted" style="margin-bottom:20px">\u0628\u0631\u0627\u06CC \u0648\u0631\u0648\u062F\u060C \u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u062E\u0648\u062F \u0631\u0627 \u0648\u0627\u0631\u062F \u06A9\u0646\u06CC\u062F.</p>
      <div class="form-field" style="text-align:right">
        <input type="password" id="lockPasswordInput" placeholder="\u0631\u0645\u0632 \u0639\u0628\u0648\u0631" autocomplete="current-password">
      </div>
      <p class="text-sm" id="lockErrorMsg" style="color:var(--danger);min-height:18px;margin-bottom:10px"></p>
      <button type="button" class="btn btn--primary" id="btnUnlock" style="width:100%">\u0648\u0631\u0648\u062F</button>
    </div>
  `;
    document.body.appendChild(overlay);
    const input = overlay.querySelector("#lockPasswordInput");
    const errorMsg = overlay.querySelector("#lockErrorMsg");
    input.focus();
    async function attemptUnlock() {
      const ok = await verifyPassword(input.value, passwordHash);
      if (ok) {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
        overlay.remove();
        document.querySelector(".app-header").style.visibility = "";
        onUnlock();
      } else {
        errorMsg.textContent = "\u0631\u0645\u0632 \u0639\u0628\u0648\u0631 \u0646\u0627\u062F\u0631\u0633\u062A \u0627\u0633\u062A.";
        input.value = "";
        input.focus();
      }
    }
    overlay.querySelector("#btnUnlock").addEventListener("click", attemptUnlock);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") attemptUnlock();
    });
  }
  async function init() {
    var _a;
    setupDrawer();
    let settings = null;
    try {
      await getDb();
      await ensureSeedData();
      await cleanupLegacyTestRecords();
      settings = await getSettings();
    } catch (err) {
      console.error("\u062E\u0637\u0627 \u062F\u0631 \u0631\u0627\u0647\u200C\u0627\u0646\u062F\u0627\u0632\u06CC \u0627\u0648\u0644\u06CC\u0647 \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647:", err);
      showError("\u062E\u0637\u0627 \u062F\u0631 \u0631\u0627\u0647\u200C\u0627\u0646\u062F\u0627\u0632\u06CC \u067E\u0627\u06CC\u06AF\u0627\u0647 \u062F\u0627\u062F\u0647 \u0645\u062D\u0644\u06CC: " + err.message);
    }
    if (((_a = settings == null ? void 0 : settings.displayPrefs) == null ? void 0 : _a.density) === "compact") {
      document.body.classList.add("density-compact");
    }
    if ((settings == null ? void 0 : settings.passwordEnabled) && settings.passwordHash && sessionStorage.getItem(SESSION_UNLOCK_KEY) !== "1") {
      showLockScreen(settings.passwordHash, () => continueInit());
      return;
    }
    continueInit();
  }
  function continueInit() {
    const content = document.getElementById("appContent");
    registerRoutes({
      dashboard: dashboard_exports,
      tasks: tasks_exports,
      contacts: contacts_exports,
      network: network_exports,
      ideas: ideas_exports,
      notes: notes_exports,
      archive: archive_exports,
      calendar: calendar_exports,
      reports: reports_exports,
      settings: settings_exports
    }, {
      container: content,
      fallback: "dashboard",
      onRouteChange: highlightActiveRoute
    });
    startRouter();
  }
  window.addEventListener("error", (e) => {
    console.error("\u062E\u0637\u0627\u06CC \u0639\u0645\u0648\u0645\u06CC \u0633\u0627\u0645\u0627\u0646\u0647:", e.error || e.message);
  });
  window.addEventListener("unhandledrejection", (e) => {
    console.error("\u062E\u0637\u0627\u06CC \u0646\u0627\u06AF\u0647\u0627\u0646\u06CC (Promise):", e.reason);
    showError("\u062E\u0637\u0627\u06CC \u063A\u06CC\u0631\u0645\u0646\u062A\u0638\u0631\u0647\u200C\u0627\u06CC \u0631\u062E \u062F\u0627\u062F. \u062C\u0632\u0626\u06CC\u0627\u062A \u062F\u0631 \u06A9\u0646\u0633\u0648\u0644 \u0645\u0631\u0648\u0631\u06AF\u0631 \u062B\u0628\u062A \u0634\u062F.");
  });
  document.addEventListener("DOMContentLoaded", init);
})();
