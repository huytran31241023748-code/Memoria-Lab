export function mountAdminShell(root = document) {
  const sidebar = root.querySelector("#admin-sidebar");
  const menuToggle = root.querySelector("#admin-menu-toggle");
  const links = [...root.querySelectorAll("[data-admin-link]")];
  const panels = [...root.querySelectorAll("[data-admin-panel]")];

  if (!sidebar || !menuToggle || panels.length === 0 || sidebar.dataset.shellMounted === "true") {
    return;
  }

  sidebar.dataset.shellMounted = "true";
  const view = sidebar.ownerDocument.defaultView;
  const mobile = view.matchMedia("(max-width: 767px)");
  const compact = () => mobile.matches;
  const panelsByPage = new Map(panels.map((panel) => [panel.dataset.adminPanel, panel]));
  const defaultPage = panelsByPage.get("vouchers") ?? panels[0];

  for (const panel of panels) {
    // Product list/detail already own their route-specific breadcrumbs.
    if (panel.querySelector('[aria-label="Đường dẫn"]')) continue;
    const doc = panel.ownerDocument;
    const breadcrumb = doc.createElement("nav");
    breadcrumb.className = "admin-breadcrumb";
    breadcrumb.setAttribute("aria-label", "Đường dẫn");
    breadcrumb.dataset.adminBreadcrumb = "";
    const home = doc.createElement("a");
    home.href = "#dashboard";
    home.textContent = "Admin";
    const separator = doc.createElement("span");
    separator.textContent = "›";
    separator.setAttribute("aria-hidden", "true");
    const current = doc.createElement("span");
    current.setAttribute("aria-current", "page");
    current.textContent = links.find(link => link.dataset.adminLink === panel.dataset.adminPanel)?.textContent.trim() || "Admin";
    breadcrumb.append(home, separator, current);
    panel.prepend(breadcrumb);
  }

  function setMenuOpen(open) {
    sidebar.hidden = compact() && !open;
    menuToggle.hidden = !compact();
    menuToggle.setAttribute("aria-expanded", String(!sidebar.hidden));
    menuToggle.setAttribute("aria-label", sidebar.hidden ? "Mở menu" : "Đóng menu");
  }

  function renderPage({ focus = false } = {}) {
    let page = view.location.hash.slice(1);

    if (page === "contact-requests" && panelsByPage.has("contacts")) {
      page = "contacts";
      view.history.replaceState(view.history.state, "", "#contacts");
    }

    if (page === "approval" && panelsByPage.has("print")) {
      page = "print";
      view.history.replaceState(view.history.state, "", "#print");
    }

    if (page === "admin-main") {
      return;
    }

    const productDetail = page.startsWith("products/") && panelsByPage.has("products");
    const activePanel = panelsByPage.get(productDetail ? "products" : page) ?? defaultPage;

    for (const panel of panels) {
      panel.hidden = panel !== activePanel;
    }

    if (menuToggle.hidden === compact()) setMenuOpen(false);

    for (const link of links) {
      if (link.dataset.adminLink === activePanel.dataset.adminPanel) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    activePanel.dispatchEvent(new view.CustomEvent("admin:pagechange", {
      bubbles: true,
      detail: { page: activePanel.dataset.adminPanel },
    }));
    if (focus) {
      activePanel.querySelector(productDetail ? "#admin-product-detail-title" : "h1")?.focus();
    }
  }

  menuToggle.addEventListener("click", () => {
    if (compact()) {
      setMenuOpen(sidebar.hidden);
    }
  });

  sidebar.addEventListener("click", (event) => {
    const link = event.target.closest("[data-admin-link]");
    if (!link) {
      return;
    }

    if (compact()) {
      setMenuOpen(false);
    }

    if (link.hash === view.location.hash) {
      renderPage({ focus: true });
    }
  });

  sidebar.ownerDocument.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && compact() && !sidebar.hidden) {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  view.addEventListener("hashchange", () => {
    renderPage({ focus: true });
  });

  function syncMenu() {
    setMenuOpen(!compact());
  }
  mobile.addEventListener("change", syncMenu);

  setMenuOpen(!compact());
  renderPage();
}

if (typeof document !== "undefined") {
  mountAdminShell(document);
}
