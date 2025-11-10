// sidebar.js
export function initializeSidebar() {
  const toggleBtn = document.getElementById("toggleSidebarBtn");
  const sidebar = document.querySelector(".sidebar");

  if (!toggleBtn || !sidebar) return;

  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("show");
  });
}
