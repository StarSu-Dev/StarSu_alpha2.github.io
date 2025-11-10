// script.js — универсальный рендерер JSON -> HTML для справочника (классы, расы и т.д.)
document.addEventListener("DOMContentLoaded", () => {
  // ========================
  //  Конфигурация / Кэш
  // ========================
  const CACHE = {};
  const ALLOWED_TAGS = [
    "p",
    "strong",
    "em",
    "ul",
    "ol",
    "li",
    "br",
    "a",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "blockquote",
    "span",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "div",
    "code",
    "pre",
  ];
  const ALLOWED_ATTRS = [
    "href",
    "class",
    "colspan",
    "rowspan",
    "title",
    "id",
    "target",
    "rel",
    "data-tip",
  ];

  // ========================
  //  Утилиты
  // ========================
  function log(...args) {
    console.log("[Guide]", ...args);
  }
  function err(...args) {
    console.error("[Guide]", ...args);
  }

  // Лёгкий sanitizer: парсим как DOM и удаляем запрещённые теги/атрибуты.
  function sanitizeHTML(dirty) {
    if (!dirty) return "";
    try {
      const doc = new DOMParser().parseFromString(dirty, "text/html");
      const walk = (node) => {
        // итерация по копии childNodes, т.к. может модифицироваться
        for (let child of Array.from(node.childNodes)) {
          if (child.nodeType === Node.ELEMENT_NODE) {
            const name = child.tagName.toLowerCase();
            if (!ALLOWED_TAGS.includes(name)) {
              // заменить элемент на его детей (удалить сам тег)
              const frag = document.createDocumentFragment();
              while (child.firstChild) frag.appendChild(child.firstChild);
              node.replaceChild(frag, child);
              // продолжим обход фрагмента (он уже в дереве)
              walk(node);
              continue;
            }
            // фильтруем атрибуты
            for (let i = child.attributes.length - 1; i >= 0; i--) {
              const an = child.attributes[i].name;
              if (!ALLOWED_ATTRS.includes(an.toLowerCase())) {
                child.removeAttribute(an);
              } else {
                // безопасность для href: запрещаем javascript:
                if (an.toLowerCase() === "href") {
                  const v = child.getAttribute("href").trim();
                  if (/^\s*javascript:/i.test(v)) {
                    child.removeAttribute("href");
                  }
                }
              }
            }
            // рекурсивно
            walk(child);
          } else if (child.nodeType === Node.COMMENT_NODE) {
            // удаляем комментарии
            node.removeChild(child);
          }
        }
      };
      walk(doc.body);
      return doc.body.innerHTML;
    } catch (e) {
      err("sanitizeHTML failed:", e);
      return dirty; // fallback
    }
  }

  async function fetchJSON(url) {
    if (CACHE[url]) {
      log("cache hit:", url);
      return CACHE[url];
    }
    log("fetching:", url);
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Не удалось загрузить ${url}: ${res.status}`);
    const json = await res.json();
    CACHE[url] = json;
    return json;
  }

  function updateContent(html) {
    const el = document.getElementById("content");
    if (!el) {
      err("#content не найден");
      return false;
    }
    el.innerHTML = html;
    return true;
  }

  function showLoading() {
    return updateContent('<div id="loading">Загрузка...</div>');
  }

  function showError(message) {
    const html = `
      <div class="error">
        <h2>Ошибка</h2>
        <p>${escapeHtml(message)}</p>
        <button class="back-button" onclick="window.location.hash='';">На главную</button>
      </div>
    `;
    updateContent(html);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  // ========================
  //  Навигация и ссылки
  // ========================
  function setupInternalLinks(container = document) {
    // Внутренние ссылки формата #section/key или просто #classes-list
    const links = container.querySelectorAll('a[href^="#"]');
    links.forEach((a) => {
      // избегаем дублирования обработчиков
      if (a.dataset.internalBound === "1") return;
      a.dataset.internalBound = "1";
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const raw = a.getAttribute("href").substring(1);
        // если href пуст — главная
        window.location.hash = raw || "";
      });
    });

    // внешние ссылки (открывать в новой вкладке по желанию)
    const external = container.querySelectorAll('a[href^="http"]');
    external.forEach((a) => {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }

  // ========================
  //  Аккордеоны
  // ========================
  function initAccordions(root = document) {
    const isSidebar =
      (root.classList && root.classList.contains("sidebar")) ||
      root.querySelector(".sidebar"); // если внутри есть sidebar

    const headers = root.querySelectorAll(".accordion-header");
    headers.forEach((h) => {
      if (h.dataset.inited === "1") return;
      h.dataset.inited = "1";
      const content = h.nextElementSibling;
      if (!content) return;

      // 🔹 Если это аккордеоны в сайдбаре — открываем
      if (isSidebar && h.closest(".sidebar")) {
        h.classList.remove("collapsed");
        content.classList.add("show");
      } else {
        // 🔹 Остальные (в контенте) — закрыты
        h.classList.add("collapsed");
        content.classList.remove("show");
      }

      // 🔹 При клике — обычное переключение
      h.addEventListener("click", () => {
        const wasOpen = content.classList.contains("show");
        if (wasOpen) {
          h.classList.add("collapsed");
          content.classList.remove("show");
        } else {
          h.classList.remove("collapsed");
          content.classList.add("show");
        }
      });
    });
  }

  // ========================
  //  Рендер компонентов JSON
  // ========================
  function renderSectionHTML(section) {
    // section: { id, title, content, type, headers, rows, items (for accordion) }
    if (!section) return "";
    const titleHtml = section.title
      ? `<h2 id="${escapeAttr(section.id || "")}">${escapeHtml(
          section.title
        )}</h2>`
      : "";
    if (section.type === "table") {
      // таблица из headers/rows
      const headers = section.headers || [];
      const rows = section.rows || [];
      const ths = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
      const trs = rows
        .map((row) => {
          const tds = row
            .map((cell) => `<td>${sanitizeHTML(String(cell))}</td>`)
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("\n");
      return `
        ${titleHtml}
        <div class="article-section table-section">
          <table>
            <thead><tr>${ths}</tr></thead>
            <tbody>${trs}</tbody>
          </table>
        </div>
      `;
    } else if (section.type === "accordion") {
      // Аккордеон высшего уровня: items -> каждый item имеет title, content, subitems
      const items = section.items || [];
      const itemsHtml = items
        .map((it, idx) => {
          const idSafe = `${section.id || "accordion"}-item-${idx}`;
          const contentHtml = sanitizeHTML(it.content || "");
          // subitems -> вложенные аккордеоны
          let subHtml = "";
          if (Array.isArray(it.subitems) && it.subitems.length) {
            subHtml = it.subitems
              .map((si, sidx) => {
                const subId = `${idSafe}-sub-${sidx}`;
                return `
              <div class="accordion-item nested">
                <button class="accordion-header collapsed" aria-expanded="false">${escapeHtml(
                  si.title || `Уровень ${sidx + 1}`
                )}</button>
                <div class="accordion-content">
                  ${sanitizeHTML(si.content || "")}
                </div>
              </div>
            `;
              })
              .join("");
          }
          return `
          <div class="accordion-item">
            <button class="accordion-header collapsed" aria-expanded="false">${escapeHtml(
              it.title || `Пункт ${idx + 1}`
            )}</button>
            <div class="accordion-content">
              ${contentHtml}
              ${subHtml}
            </div>
          </div>
        `;
        })
        .join("\n");
      return `
        ${titleHtml}
        <div class="article-section accordion-section">
          ${itemsHtml}
        </div>
      `;
    } else {
      // просто контент (может содержать html)
      return `
        ${titleHtml}
        <div class="article-section">
          ${sanitizeHTML(section.content || "")}
        </div>
      `;
    }
  }

  function escapeAttr(s) {
    return String(s || "").replace(/"/g, "&quot;");
  }

  // Рендер всей статьи (JSON)
  function renderArticleData(data) {
    // meta -> render as small info block
    const meta = data.meta || {};
    let metaHtml = "";
    if (Object.keys(meta).length) {
      const rows = Object.entries(meta)
        .map(
          ([k, v]) =>
            `<tr><th>${escapeHtml(prettifyMetaKey(k))}</th><td>${sanitizeHTML(
              String(v)
            )}</td></tr>`
        )
        .join("");
      metaHtml = `<table class="meta-table"><tbody>${rows}</tbody></table>`;
    }

    // sections -> render each
    const sections = Array.isArray(data.sections) ? data.sections : [];
    const sectionsHtml = sections.map((s) => renderSectionHTML(s)).join("\n");

    const html = `
      <article class="full-article article-card">
        <h1>${escapeHtml(data.title || "Без названия")}</h1>
        ${
          data.category
            ? `<div class="article-category">${escapeHtml(data.category)}</div>`
            : ""
        }
        <div class="article-meta">${metaHtml}</div>
        <div class="article-content">
          ${sectionsHtml}
        </div>
        <div style="margin-top:1rem;">
          <button id="backBtn" class="back-button">← Назад</button>
        </div>
      </article>
    `;
    return html;
  }

  function prettifyMetaKey(k) {
    // "hit_points" -> "Hit points"
    return String(k)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  // ========================
  //  Рендер списков (index.json)
  // ========================
  async function renderListFromIndex(basePath, title) {
    try {
      const index = await fetchJSON(`Data/${basePath}/index.json`);
      // index expected: object { key: {title, preview, ...}, ... }
      const cards = Object.entries(index)
        .map(([key, item]) => {
          const preview = item.preview
            ? sanitizeHTML(item.preview)
            : "Описание отсутствует";
          const t = item.title || key;
          // link uses #basepath/key
          const link = `#${basePath.toLowerCase()}/${encodeURIComponent(key)}`;
          return `
          <article class="race-card">
            <h2>${escapeHtml(t)}</h2>
            <p>${preview}</p>
            <a href="${link}" class="read-more">Подробнее</a>
          </article>
        `;
        })
        .join("\n");

      const html = `
        <section class="section">
          <h1 class="section-title">${escapeHtml(title)}</h1>
          <div class="cards-grid">
            ${cards}
          </div>
        </section>
      `;
      updateContent(html);
      setupInternalLinks();
    } catch (e) {
      err("renderListFromIndex:", e);
      showError(e.message);
    }
  }

  // ========================
  //  Основные рендер-обработчики
  // ========================
  async function renderArticleByPath(first, second) {
    try {
      const base = mapBasePath(first);
      const key = decodeURIComponent(second);
      const url = `Data/${base}/${key}.json`;
      const data = await fetchJSON(url);
      const html = renderArticleData(data);
      if (!updateContent(html)) throw new Error("#content not found");
      // init interactivity
      initAfterRender();
      // back button behaviour
      const backBtn = document.getElementById("backBtn");
      if (backBtn)
        backBtn.addEventListener("click", () => {
          window.location.hash = `${first}-list`;
        });
    } catch (e) {
      err("renderArticleByPath failed:", e);
      showError(`Не удалось загрузить статью: ${e.message}`);
    }
  }

  async function renderSimpleArticle(key) {
    try {
      const data = await fetchJSON(`Data/Articles/${key}.json`);
      const html = renderArticleData(data);
      if (!updateContent(html)) throw new Error("#content not found");
      initAfterRender();
    } catch (e) {
      err("renderSimpleArticle:", e);
      showError(e.message);
    }
  }

  function renderHome() {
    const html = `
      <section class="section">
        <h1 class="section-title">Добро пожаловать</h1>
        <div class="article-content">
          <p>Выберите раздел в боковом меню.</p>
        </div>
      </section>
    `;
    updateContent(html);
    setupInternalLinks();
  }

  function mapBasePath(short) {
    // map url fragment to folder name. Lowercase handling
    const m = {
      classes: "Classes",
      races: "Races",
      skills: "Skills",
      feats: "Feats",
      themes: "Themes",
      gear: "Gear",
      starships: "Starships",
      magic: "Magic",
      articles: "Articles",
    };
    return (
      m[short.toLowerCase()] || short.charAt(0).toUpperCase() + short.slice(1)
    );
  }

  // ========================
  //  Инициализация после рендера (аккордеоны, ссылки, тултипы)
  // ========================
  function initAfterRender() {
    setupInternalLinks();
    initAccordions(document);
    // Простая поддержка подсказок: элементы с data-tip покажут title по hover (CSS handles appearance)
    const tips = document.querySelectorAll("[data-tip]");
    tips.forEach((el) => {
      if (el.dataset.tipBound === "1") return;
      el.dataset.tipBound = "1";
      el.addEventListener("mouseenter", () => {
        // noop — стили могут показывать подсказку через ::after используя data-tip
      });
    });
  }

  // ========================
  //  Sidebar / Toggle
  // ========================
  function initSidebar() {
    const toggleBtn = document.getElementById("toggleSidebarBtn");
    const sidebar = document.querySelector(".sidebar");
    if (!toggleBtn || !sidebar) return;

    toggleBtn.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle("show");
        toggleBtn.textContent = sidebar.classList.contains("show") ? "◀" : "▶";
        document.body.style.overflow = sidebar.classList.contains("show")
          ? "hidden"
          : "";
      } else {
        document.body.classList.toggle("sidebar-hidden");
        toggleBtn.textContent = document.body.classList.contains(
          "sidebar-hidden"
        )
          ? "▶"
          : "◀";
      }
    });

    // Закрытие сайдбара на клике вне (мобильные)
    document.addEventListener("click", (e) => {
      if (window.innerWidth <= 768 && sidebar.classList.contains("show")) {
        const inside =
          sidebar.contains(e.target) || toggleBtn.contains(e.target);
        if (!inside) {
          sidebar.classList.remove("show");
          toggleBtn.textContent = "▶";
          document.body.style.overflow = "";
        }
      }
    });
  }

  // ========================
  //  Router
  // ========================
  async function navigateTo(hash) {
    const path = (hash || window.location.hash || "").replace(/^#/, "");
    log("navigate:", path || "(home)");
    showLoading();

    if (!path) {
      renderHome();
      return;
    }

    // two-level path: first/second
    const parts = path.split("/");
    if (parts.length === 1) {
      const p = parts[0];
      // special lists
      if (p.endsWith("-list")) {
        const base = p.replace("-list", "").replace(/-/g, "");
        // map common names
        const title = p.replace("-list", "").replace(/-/g, " ");
        await renderListFromIndex(capitalize(base), capitalize(title));
        return;
      }
      // articles (predefined)
      const simpleMap = {
        "character-creation": () => renderSimpleArticle("character-creation"),
        "game-mechanics": () => renderSimpleArticle("game-mechanics"),
      };
      if (simpleMap[p]) {
        await simpleMap[p]();
        return;
      }
      // otherwise unknown -> try to map to list name
      await renderListFromIndex(capitalize(p), capitalize(p));
      return;
    } else {
      const [first, second] = parts;
      await renderArticleByPath(first, second);
    }
  }

  function capitalize(s = "") {
    if (!s) return s;
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // hashchange
  window.addEventListener("hashchange", () => navigateTo(window.location.hash));
  // initial
  initSidebar();
  initAccordions(document);
  setupInternalLinks();
  setTimeout(() => navigateTo(window.location.hash), 50);

  // expose some helpers for debugging (optional)
  window.Guide = {
    fetchJSON,
    renderArticleByPath,
    renderListFromIndex,
    sanitizeHTML,
  };
});
