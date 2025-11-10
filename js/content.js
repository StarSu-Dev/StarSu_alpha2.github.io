export function initializeContentAccordions({ openByDefault = false } = {}) {
  // Ищем аккордеоны внутри #content
  const accordions = document.querySelectorAll("#content .accordion-item");

  // Если они уже инициализированы, то пропускаем
  if (
    document.querySelector("#content").dataset.accordionsInitialized === "true"
  ) {
    return; // Прекращаем выполнение функции, если аккордеоны уже инициализированы
  }

  accordions.forEach((accordion) => {
    const header = accordion.querySelector(".accordion-header");
    const content = accordion.querySelector(".accordion-content");

    if (!header || !content) return;

    // Инициализация - открытие/закрытие по умолчанию
    if (openByDefault) {
      content.classList.add("show");
      header.classList.remove("collapsed");
    } else {
      content.classList.remove("show");
      header.classList.add("collapsed");
    }

    // Добавляем обработчик клика на заголовок
    header.addEventListener("click", () => {
      const isCollapsed = header.classList.contains("collapsed");
      if (isCollapsed) {
        header.classList.remove("collapsed");
        content.classList.add("show");
      } else {
        header.classList.add("collapsed");
        content.classList.remove("show");
      }
    });
  });

  // Помечаем, что аккордеоны были инициализированы
  document.querySelector("#content").dataset.accordionsInitialized = "true";
}
