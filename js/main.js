// router.js
import { initializeContentAccordions } from "./accordions.js";
import { loadContent } from "./content.js";

export function initializeRouter() {
  async function handleRoute() {
    const hash = window.location.hash.slice(1);
    const content = document.getElementById("content");
    if (!content) return;

    // Показать индикатор загрузки
    content.innerHTML = "<div class='loading'>Загрузка...</div>";

    try {
      const html = await loadContent(hash);
      content.innerHTML = html;

      // После вставки контента активируем аккордеоны
      initializeContentAccordions();
    } catch (error) {
      console.error("Ошибка при загрузке контента:", error);
      content.innerHTML = `<div class="error">Не удалось загрузить контент: ${error.message}</div>`;
    }
  }

  window.addEventListener("hashchange", handleRoute);
  handleRoute(); // первая загрузка
}
