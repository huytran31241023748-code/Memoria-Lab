export function mountAdminShell(root = document) {
  const sidebar = root.querySelector("#admin-sidebar");
  const menuToggle = root.querySelector("#admin-menu-toggle");
  const links = [...root.querySelectorAll("[data-admin-link]")];
  const panels = [...root.querySelectorAll("[data-admin-panel]")];

  if (!sidebar || !menuToggle || panels.length === 0) {
    return;
  }

  const mobile = window.matchMedia("(max-width: 767px)");
  const panelsByPage = new Map(panels.map((panel) => [panel.dataset.adminPanel, panel]));
  const defaultPage = panelsByPage.get("vouchers") ?? panels[0];

  function setMenuOpen(open) {
    sidebar.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "Ẩn menu" : "Mở menu";
  }

  function renderPage({ focus = false } = {}) {
    const page = window.location.hash.slice(1);

    if (page === "admin-main") {
      return;
    }

    const activePanel = panelsByPage.get(page) ?? defaultPage;

    for (const panel of panels) {
      panel.hidden = panel !== activePanel;
    }

    for (const link of links) {
      if (link.dataset.adminLink === activePanel.dataset.adminPanel) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    if (focus) {
      activePanel.querySelector("h1")?.focus();
    }
  }

  menuToggle.addEventListener("click", () => {
    setMenuOpen(sidebar.hidden);
  });

  sidebar.addEventListener("click", (event) => {
    const link = event.target.closest("[data-admin-link]");
    if (!link) {
      return;
    }

    if (mobile.matches) {
      setMenuOpen(false);
    }

    if (link.hash === window.location.hash) {
      renderPage({ focus: true });
    }
  });

  sidebar.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  window.addEventListener("hashchange", () => {
    renderPage({ focus: true });
  });

  mobile.addEventListener("change", () => {
    setMenuOpen(!mobile.matches);
  });

  setMenuOpen(!mobile.matches);
  renderPage();
}

if (typeof document !== "undefined") {
  mountAdminShell(document);
}
