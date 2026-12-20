// Đồng bộ hash với panel và menu Admin; quản lý focus và bố cục sidebar theo kích thước màn hình.
import { mountAdminMotion } from "./motion.js";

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

  mountAdminMotion(sidebar.ownerDocument);
  const backdrop = sidebar.ownerDocument.createElement("div");
  backdrop.className = "admin-menu-backdrop";
  backdrop.hidden = true;
  sidebar.before(backdrop);
  backdrop.addEventListener("click", () => {
    setMenuOpen(false);
    menuToggle.focus({preventScroll:true});
  });

  function setMenuOpen(open) {
    backdrop.hidden = !compact() || !open;
    if (!backdrop.hidden) {
      const bottom = menuToggle.closest("header")?.getBoundingClientRect().bottom ?? 0;
      sidebar.style.setProperty("--menu-top", Math.max(0, bottom) + "px");
    }
    sidebar.hidden = compact() && !open;
    menuToggle.hidden = !compact();
    menuToggle.setAttribute("aria-expanded", String(!sidebar.hidden));
    menuToggle.setAttribute("aria-label", sidebar.hidden ? "Mở menu" : "Đóng menu");
  }

  // Chỉ đổi panel theo hash hợp lệ; quản lý focus để bàn phím và menu mobile theo cùng trang hiện tại.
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
      activePanel.querySelector(productDetail ? "#admin-product-detail-title" : "h1")?.focus({preventScroll:true});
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
