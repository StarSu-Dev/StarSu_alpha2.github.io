import { showLoading, showError } from "./utils.js";
import {
  renderArticle,
  renderList,
  renderHomePage,
  renderNotFound,
} from "./content.js";
import { loadJSON } from "./utils.js"; // Добавлен импорт

// Карта маршрутов
const PATH_MAP = {
  "classes-list": { type: "list", basePath: "Classes", title: "Классы" },
  "races-list": { type: "list", basePath: "Races", title: "Расы" },
  "skills-list": { type: "list", basePath: "Skills", title: "Навыки" },
  "feats-list": { type: "list", basePath: "Feats", title: "Черты" },
  "themes-list": { type: "list", basePath: "Themes", title: "Темы" },
  "gear-list": { type: "list", basePath: "Gear", title: "Снаряжение" },
  "starships-list": {
    type: "list",
    basePath: "Starships",
    title: "Звездолёты",
  },
  "magic-list": {
    type: "list",
    basePath: "Magic",
    title: "Магия и заклинания",
  },

  // Простые статьи
  "character-creation": {
    type: "article",
    basePath: "Articles",
    key: "character-creation",
  },
  "tactical-rules": {
    type: "article",
    basePath: "Articles",
    key: "tactical-rules",
  },
  formulas: { type: "article", basePath: "Articles", key: "formulas" },
  "premade-characters": {
    type: "article",
    basePath: "Articles",
    key: "premade-characters",
  },
  faq: { type: "article", basePath: "Articles", key: "faq" },
  bestiary: { type: "article", basePath: "Articles", key: "bestiary" },
  "game-mastering": {
    type: "article",
    basePath: "Articles",
    key: "game-mastering",
  },
  "game-mechanics": {
    type: "article",
    basePath: "Articles",
    key: "game-mechanics",
  },
  "game-worlds": { type: "article", basePath: "Articles", key: "game-worlds" },
  news: { type: "article", basePath: "Articles", key: "news" },
  contacts: { type: "article", basePath: "Articles", key: "contacts" },
  support: { type: "article", basePath: "Articles", key: "support" },
};

// Загрузка статьи из списка
async function loadArticle(first, second) {
  const basePathMap = {
    classes: "Classes",
    races: "Races",
    skills: "Skills",
    feats: "Feats",
    themes: "Themes",
    gear: "Gear",
    starships: "Starships",
    magic: "Magic",
  };

  const basePath =
    basePathMap[first] || first.charAt(0).toUpperCase() + first.slice(1);
  const data = await loadJSON(`Data/${basePath}/${second}.json`);
  renderArticle(data, basePath, second);
}

// Загрузка простой статьи
async function loadSimpleArticle(config) {
  const data = await loadJSON(`Data/Articles/${config.key}.json`);
  renderArticle(data, "", "");
}

// Основная функция навигации
export async function navigate(path) {
  console.log("Навигация к:", path || "главная страница");

  if (!showLoading()) {
    console.error("Не удалось показать индикатор загрузки");
    return;
  }

  try {
    if (!path) {
      renderHomePage();
      return;
    }

    const [first, second] = path.split("/");

    if (second) {
      await loadArticle(first, second);
    } else if (PATH_MAP[path]) {
      const config = PATH_MAP[path];
      if (config.type === "list") {
        await renderList(config.basePath, config.title);
      } else {
        await loadSimpleArticle(config);
      }
    } else {
      renderNotFound(path);
    }
  } catch (error) {
    console.error("Ошибка навигации:", error);
    showError(`Ошибка загрузки: ${error.message}`);
  }
}

// Инициализация роутинга
export function initializeRouting() {
  const handleHashChange = () => {
    const path = window.location.hash.substring(1);
    console.log("Изменение хэша:", path);
    navigate(path);
  };

  window.addEventListener("hashchange", handleHashChange);

  // Первоначальная загрузка
  setTimeout(() => {
    const initialPath = window.location.hash.substring(1);
    console.log("Первоначальная загрузка:", initialPath);
    navigate(initialPath);
  }, 100);
}
