// accordions.js — улучшенная версия
export function initializeContentAccordions() {
  const accordions = document.querySelectorAll("#content .accordion");

  accordions.forEach((accordion) => {
    const header = accordion.querySelector(".accordion-header");
    const content = accordion.querySelector(".accordion-content");

    if (!header || !content) return; // безопасность

    // Если уже инициализирован — пропускаем
    if (header.dataset.bound === "1") return;
    header.dataset.bound = "1";

    // Контентные аккордеоны — закрыты по умолчанию
    content.classList.remove("show");
    header.classList.add("collapsed");

    header.addEventListener("click", () => {
      const isOpen = content.classList.contains("show");
      if (isOpen) {
        header.classList.add("collapsed");
        content.classList.remove("show");
      } else {
        header.classList.remove("collapsed");
        content.classList.add("show");
      }
    });
  });
}

export function initializeSidebarAccordions() {
  const accordions = document.querySelectorAll("#sidebar .accordion");

  accordions.forEach((accordion) => {
    const header = accordion.querySelector(".accordion-header");
    const content = accordion.querySelector(".accordion-content");

    if (!header || !content) return;

    // Если уже инициализирован — пропускаем
    if (header.dataset.bound === "1") return;
    header.dataset.bound = "1";

    // 🔹 Сайдбарные аккордеоны открыты по умолчанию
    content.classList.add("show");
    header.classList.remove("collapsed");

    header.addEventListener("click", () => {
      const isOpen = content.classList.contains("show");
      if (isOpen) {
        header.classList.add("collapsed");
        content.classList.remove("show");
      } else {
        header.classList.remove("collapsed");
        content.classList.add("show");
      }
    });
  });
}
