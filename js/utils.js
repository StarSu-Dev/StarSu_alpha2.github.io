// Утилиты и общие функции
export const ALLOWED_TAGS = [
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
];

export const ALLOWED_ATTR = ["href", "class", "colspan", "rowspan"];

// Кэш для JSON данных
export const CACHE = {};

// Безопасная вставка HTML
export function sanitizeHTML(dirty) {
  if (!dirty) return "";
  try {
    const doc = new DOMParser().parseFromString(dirty, "text/html");
    const cleanNode = (node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (!ALLOWED_TAGS.includes(node.tagName.toLowerCase())) {
          const frag = document.createDocumentFragment();
          while (node.firstChild) frag.appendChild(node.firstChild);
          node.parentNode.replaceChild(frag, node);
          return;
        }
        for (let i = node.attributes.length - 1; i >= 0; i--) {
          if (!ALLOWED_ATTR.includes(node.attributes[i].name)) {
            node.removeAttribute(node.attributes[i].name);
          }
        }
        for (let child of [...node.childNodes]) cleanNode(child);
      }
    };
    cleanNode(doc.body);
    return doc.body.innerHTML;
  } catch (error) {
    console.error("Ошибка при очистке HTML:", error);
    return dirty;
  }
}

// Загрузка JSON с кэшированием
export async function loadJSON(url) {
  if (CACHE[url]) {
    console.log("Используем кэш для:", url);
    return CACHE[url];
  }
  try {
    console.log("Загрузка:", url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Файл не найден: ${url} (${res.status})`);
    const data = await res.json();
    CACHE[url] = data;
    return data;
  } catch (error) {
    console.error(`Ошибка загрузки ${url}:`, error);
    throw error;
  }
}

// Безопасное обновление контента
export function updateContent(html) {
  const contentEl = document.getElementById("content");
  if (!contentEl) {
    console.error("Элемент #content не найден в DOM");
    return false;
  }
  contentEl.innerHTML = html;
  return true;
}

// Показать загрузку
export function showLoading() {
  return updateContent('<div id="loading">Загрузка...</div>');
}

// Показать ошибку
export function showError(message) {
  const errorHtml = `
    <div class="error">
      <h2>Ошибка</h2>
      <p>${message}</p>
      <button onclick="window.location.hash = '#game-mechanics'" class="back-button">На главную</button>
    </div>
  `;
  return updateContent(errorHtml);
}

// Настройка внутренних ссылок
export function setupInternalLinks(container = document) {
  const links = container.querySelectorAll('a[href^="#"]');
  links.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const href = link.getAttribute("href").substring(1);
      console.log("Внутренняя ссылка:", href);
      window.location.hash = href;
    });
  });
}

// Проверка мобильного устройства
export function isMobile() {
  return window.innerWidth <= 768;
}
