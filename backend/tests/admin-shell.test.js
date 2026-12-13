const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const shellUrl = pathToFileURL(path.join(root, "js/admin/shell.js")).href;
const accountHeaderUrl = pathToFileURL(path.join(root, "js/account/header.js")).href;
const accountAvatarUrl = pathToFileURL(path.join(root, "js/account/avatar.js")).href;
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function openAdmin(t, { hash = "#vouchers", mobile = false } = {}) {
  const dom = new JSDOM(fs.readFileSync(path.join(root, "admin.html"), "utf8"), {
    url: `https://memoria.test/admin.html${hash}`,
  });
  t.after(() => dom.window.close());
  const media = new dom.window.EventTarget();
  media.matches = mobile;
  dom.window.matchMedia = () => media;
  const previousWindow = globalThis.window;
  globalThis.window = dom.window;
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  const { mountAdminShell } = await import(shellUrl);
  mountAdminShell(dom.window.document);
  return { dom, document: dom.window.document, media, mountAdminShell };
}

test("Admin mở đúng panel, mục hiện tại và giữ nội dung khi dùng skip link", async (t) => {
  const { dom, document } = await openAdmin(t, { hash: "#orders" });
  assert.equal(document.querySelector('[data-admin-panel="orders"]').hidden, false);
  assert.equal(document.querySelectorAll("[data-admin-panel]:not([hidden])").length, 1);
  assert.equal(document.querySelector('[aria-current="page"]').dataset.adminLink, "orders");
  dom.window.location.hash = "#admin-main";
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  assert.equal(document.querySelector('[data-admin-panel="orders"]').hidden, false);
});

test('Admin bỏ breadcrumb ở mọi panel, giữ điều hướng và không tạo lại khi mount module', async t => {
  const { document, mountAdminShell } = await openAdmin(t);
  mountAdminShell(document);
  for (const panel of document.querySelectorAll('[data-admin-panel]')) {
    assert.equal(panel.querySelectorAll('[aria-label="Đường dẫn"]').length, 0);
  }
  const { manageAdminVouchers } = await import('../../js/admin/vouchers.js');
  manageAdminVouchers(document.querySelector('#admin-vouchers-content'), async () => ({ data: [] }));
  await tick();
  assert.equal(document.querySelectorAll('.admin-breadcrumb,.admin-products-crumb,[data-detail-crumb]').length, 0);
  document.querySelector('[data-admin-link="dashboard"]').click();
  await tick(); await tick();
  assert.equal(document.querySelector('[data-admin-panel="dashboard"]').hidden, false);
});
test("Liên kết duyệt cũ chuyển sang file sản xuất và không còn mục duyệt trong menu", async (t) => {
  const { dom, document } = await openAdmin(t, { hash: "#approval" });
  assert.equal(dom.window.location.hash, "#print");
  assert.equal(document.querySelector('[data-admin-panel="print"]').hidden, false);
  assert.equal(document.querySelector('[data-admin-link="approval"]'), null);
  assert.equal(document.querySelector('[data-admin-panel="approval"]'), null);
});

test("Sidebar giữ đúng nhóm và panel liên hệ main; hash cũ chuyển sang #contacts", async (t) => {
  const { dom, document } = await openAdmin(t, { hash: "#contact-requests" });
  const groups = [...document.querySelectorAll(".admin-nav-group")];
  assert.deepEqual(groups.map((group) => group.querySelector("h2").textContent), [
    "Tổng quan",
    "Bán hàng",
    "Danh mục sản phẩm",
    "Khách hàng",
    "Thiết kế và sản xuất",
    "Chăm sóc khách hàng",
  ]);
  assert.deepEqual(groups.map((group) => [...group.querySelectorAll("[data-admin-link]")].map((link) => link.dataset.adminLink)), [
    ["dashboard"],
    ["orders", "payments", "shipping", "vouchers"],
    ["categories", "products", "promotions"],
    ["users", "reviews"],
    ["assets", "print"],
    ["contacts"],
  ]);
  const contactLink = document.querySelector('[data-admin-link="contacts"]');
  assert.equal(contactLink.getAttribute("href"), "#contacts");
  assert.equal(contactLink.textContent.trim(), "Yêu cầu liên hệ");
  assert.equal(contactLink.closest(".admin-nav-group").querySelector("h2").textContent, "Chăm sóc khách hàng");
  assert.equal(document.querySelectorAll('[data-admin-link="contacts"]').length, 1);
  assert.equal(document.querySelectorAll('[data-admin-link="contact-requests"]').length, 0);
  assert.equal(document.querySelectorAll('[data-admin-panel="contacts"]').length, 1);
  assert.equal(document.querySelectorAll('[data-admin-panel="contact-requests"]').length, 0);
  assert.equal(document.querySelectorAll("#admin-contacts-content").length, 1);
  assert.ok(document.querySelector("#admin-contacts-content [data-contact-list]"));
  assert.ok(document.querySelector("#admin-contacts-content [data-contact-status]"));
  assert.ok(document.querySelector("#admin-contacts-content [data-contact-refresh]"));
  assert.ok(document.querySelector('script[src="./js/admin/contacts.js"]'));
  assert.equal(dom.window.location.hash, "#contacts");
  assert.equal(document.querySelector("#admin-contacts-content").closest("[data-admin-panel]").hidden, false);
  assert.equal(document.querySelector('[data-admin-link="contacts"]').getAttribute("aria-current"), "page");
  assert.equal(document.querySelectorAll("[data-admin-panel]:not([hidden])").length, 1);

  dom.window.history.replaceState(null, "", "#orders");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  dom.window.history.replaceState(null, "", "#contact-requests");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  assert.equal(dom.window.location.hash, "#contacts");
  assert.equal(document.querySelector('[data-admin-panel="contacts"]').hidden, false);
  assert.equal(document.querySelectorAll("[data-admin-panel]:not([hidden])").length, 1);
});

for (const mobile of [false, true]) {
  test(`Sidebar mới giữ URL, mục đang chọn và điều hướng ${mobile ? 'mobile' : 'desktop'}`, async t => {
    const { dom, document } = await openAdmin(t, { mobile });
    const voucher = document.querySelector('[data-admin-link="vouchers"]');
    assert.equal(voucher.getAttribute('href'), '#vouchers');
    assert.equal(voucher.textContent.trim(), 'Voucher');
    assert.equal(voucher.closest('.admin-nav-group').querySelector('h2').textContent, 'Bán hàng');
    const catalog = document.querySelector('[data-admin-link="categories"]').closest('.admin-nav-group');
    assert.equal(catalog.querySelector('h2').textContent, 'Danh mục sản phẩm');
    assert.deepEqual([...catalog.querySelectorAll('a')].map(el => el.textContent.trim()), ['Danh mục', 'Sản phẩm', 'Sản phẩm khuyến mãi']);
    assert.equal(document.querySelector('[data-admin-coming-soon]'), null);
    for (const page of ['categories', 'products', 'promotions', 'users', 'reviews', 'vouchers', 'orders']) {
      const link = document.querySelector(`[data-admin-link="${page}"]`);
      assert.equal(link.getAttribute('href'), `#${page}`);
      if (mobile) document.querySelector('#admin-menu-toggle').click();
      dom.window.history.replaceState(null, '', `#${page}`);
      link.click();
      assert.equal(document.querySelector('[data-admin-panel]:not([hidden])').dataset.adminPanel, page);
      assert.equal(document.querySelectorAll('[data-admin-link][aria-current="page"]').length, 1);
      assert.equal(link.getAttribute('aria-current'), 'page');
      assert.equal(document.querySelector('#admin-sidebar').hidden, mobile);
      if (['categories', 'promotions'].includes(page)) assert.equal(document.querySelector(`[data-admin-panel="${page}"] [role="status"]`).textContent, 'Chức năng đang được hoàn thiện.');
    }
    for (const page of ['users', 'reviews']) assert.equal(document.querySelector(`[data-admin-link="${page}"]`).closest('.admin-nav-group').querySelector('h2').textContent, 'Khách hàng');
  });
}

test("Tài khoản là một liên kết duy nhất chứa cả tên và avatar, không có dropdown", async (t) => {
  const { document } = await openAdmin(t);
  const account = document.querySelector("[data-account-entry]");
  assert.equal(account.getAttribute("href"), "account.html");
  assert.ok(account.querySelector("[data-account-name]"));
  assert.ok(account.querySelector("[data-avatar-image]"));
  assert.equal(account.hasAttribute("aria-haspopup"), false);
  assert.equal(account.querySelector("[data-account-dropdown], [data-account-caret]"), null);
});

test("Thương hiệu tĩnh có mô tả truy cập, không điều hướng và không nhận Tab", async (t) => {
  const { dom, document } = await openAdmin(t);
  const brand = document.querySelector(".admin-header-brand");
  const header = document.querySelector(".admin-header");
  const sidebar = document.querySelector("#admin-sidebar");
  const initialUrl = dom.window.location.href;
  assert.equal(brand.getAttribute("role"), "img");
  assert.equal(brand.getAttribute("aria-label"), "Logo Memoria Lab - ADMIN PANEL");
  assert.equal(brand.hasAttribute("href"), false);
  assert.equal(brand.hasAttribute("tabindex"), false);
  assert.equal(brand.matches("a, button, input, select, textarea, [tabindex]"), false);
  assert.equal(brand.parentElement, header);
  assert.equal(brand.closest("#admin-sidebar"), null);
  assert.equal(brand.querySelector(".admin-brand-mark"), null);
  assert.equal(brand.querySelector(".admin-brand-wordmark").getAttribute("src"), "./images/logo-memoria-header.png");
  assert.equal(brand.querySelector(".admin-header-brand-label").textContent, "ADMIN PANEL");
  brand.click();
  assert.equal(dom.window.location.href, initialUrl);
  sidebar.hidden = true;
  assert.equal(brand.isConnected, true);
  assert.equal(document.querySelector("[data-account-entry]").isConnected, true);
  assert.equal(document.querySelector("#admin-dashboard-heading").textContent, "Tổng quan vận hành");
});

test("Mobile giữ logo chữ trong header một hàng", async (t) => {
  const { document } = await openAdmin(t, { mobile: true });
  const brand = document.querySelector(".admin-header-brand");
  const actions = document.querySelector(".admin-header-actions");
  const toggle = document.querySelector("#admin-menu-toggle");
  const account = document.querySelector("[data-account-entry]");
  const css = fs.readFileSync(path.join(root, "css/admin.css"), "utf8");
  assert.equal(brand.parentElement, document.querySelector(".admin-header"));
  assert.equal(brand.querySelector(".admin-header-brand-lockup").textContent.trim(), "ADMIN PANEL");
  assert.equal(toggle.parentElement, actions);
  assert.equal(toggle.nextElementSibling, account);
  assert.equal(brand.isConnected, true);
  assert.equal(account.hidden, false);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.admin-header-brand-lockup\s*\{\s*display:\s*grid;/);
});

test("Mobile chọn lại mục hiện tại đóng menu và chuyển focus vào nội dung", async (t) => {
  const { document } = await openAdmin(t, { mobile: true });
  const toggle = document.querySelector("#admin-menu-toggle");
  const sidebar = document.querySelector("#admin-sidebar");
  const brand = document.querySelector(".admin-header-brand");
  const account = document.querySelector("[data-account-entry]");
  assert.equal(sidebar.hidden, true);
  assert.equal(toggle.hidden, false);
  assert.equal(toggle.textContent.trim(), "");
  assert.equal(toggle.getAttribute("aria-controls"), "admin-sidebar");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(brand.querySelector(".admin-brand-wordmark").hidden, false);
  assert.equal(account.hidden, false);
  toggle.click();
  assert.equal(sidebar.hidden, false);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(brand.isConnected, true);
  assert.equal(account.isConnected, true);
  const link = document.querySelector('[data-admin-link="vouchers"]');
  link.focus();
  link.click();
  assert.equal(sidebar.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(brand.isConnected, true);
  assert.equal(account.isConnected, true);
  assert.equal(document.activeElement.id, "admin-vouchers-heading");
});

test("Desktop luôn hiện sidebar, ẩn nút menu và Escape không đóng sidebar", async (t) => {
  const { dom, document } = await openAdmin(t, { hash: "#orders" });
  const sidebar = document.querySelector("#admin-sidebar");
  const toggle = document.querySelector("#admin-menu-toggle");
  assert.equal(sidebar.hidden, false);
  assert.equal(toggle.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  document.querySelector("#admin-orders-heading").focus();
  document.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(sidebar.hidden, false);
  assert.equal(document.activeElement.id, "admin-orders-heading");
});

test("Mobile Escape đóng menu, trả focus; đổi breakpoint về desktop luôn hiện sidebar", async (t) => {
  const { dom, document, media } = await openAdmin(t, { mobile: true });
  const sidebar = document.querySelector("#admin-sidebar");
  const toggle = document.querySelector("#admin-menu-toggle");
  toggle.click();
  document.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(sidebar.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(document.activeElement.id, "admin-menu-toggle");
  media.matches = false;
  media.dispatchEvent(new dom.window.Event("change"));
  assert.equal(sidebar.hidden, false);
  assert.equal(toggle.hidden, true);
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  media.matches = true;
  media.dispatchEvent(new dom.window.Event("change"));
  assert.equal(sidebar.hidden, true);
  assert.equal(toggle.hidden, false);
});

test("Khởi tạo lặp giữ một bộ listener và phát sự kiện khi đổi panel", async (t) => {
  const { dom, document, mountAdminShell, media } = await openAdmin(t, { mobile: true });
  mountAdminShell(document);
  const toggle = document.querySelector("#admin-menu-toggle");
  toggle.click();
  assert.equal(document.querySelector("#admin-sidebar").hidden, false);
  const pages = [];
  document.addEventListener("admin:pagechange", (event) => pages.push(event.detail.page));
  dom.window.history.replaceState(null, "", "#print");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  assert.deepEqual(pages, ["print"]);
  assert.equal(document.activeElement.id, "admin-print-heading");
  assert.equal(toggle.hidden, false);
});

test("Đổi panel và khởi tạo lặp không gọi lại API hồ sơ hoặc avatar", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url);
    if (url === "/api/auth/me") {
      return Response.json({
        success: true,
        data: { id: 8, email: "admin@example.test", display_name: "Admin thử", role: "admin" },
      });
    }
    if (url === "/api/auth/avatar") {
      return Response.json({ success: true, data: { url: "https://private.example.test/avatar" } });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  const { dom, document, mountAdminShell } = await openAdmin(t, { hash: "#dashboard" });
  const { mountAccountHeader } = await import(accountHeaderUrl);
  const { mountAccountAvatarDisplay } = await import(accountAvatarUrl);
  mountAccountAvatarDisplay(document);
  const mounted = mountAccountHeader(document);
  await mounted.ready;
  for (let i = 0; i < 4; i++) await tick();
  mountAdminShell(document);
  mountAccountHeader(document);
  mountAccountAvatarDisplay(document);
  dom.window.history.replaceState(null, "", "#orders");
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));

  assert.deepEqual(calls, ["/api/auth/me", "/api/auth/avatar"]);
  assert.equal(document.querySelector('[data-account-name]').textContent, "Admin thử");
  assert.equal(document.querySelector('[data-avatar-image]').hidden, false);
});

// Regression for the temporary Dashboard/Payments/Shipping integration.
test('Three integrated screens load each CSS/module exactly once', () => {
  const html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  for (const file of ['css/admin-payments-shipping.css', 'js/admin/payments.js', 'js/admin/shipping.js', 'js/admin/dashboard.js']) {
    assert.equal(html.split(file).length - 1, 1, file);
  }
  for (const id of ['dashboard', 'payments', 'shipping']) {
    assert.equal((html.match(new RegExp('data-admin-panel="' + id + '"', 'g')) || []).length, 1);
    assert.ok(html.includes('id="admin-' + id + '-content"'));
  }
});
for (const mobile of [false, true]) {
    test('Integrated screen navigation keeps one active panel: ' + (mobile ? 'mobile' : 'desktop'), async t => {
    const { document } = await openAdmin(t, { hash: '#dashboard', mobile });
    for (const id of ['payments', 'shipping', 'dashboard']) {
      document.querySelector('[data-admin-link="' + id + '"]').click();
      await tick(); await tick();
      assert.equal(document.querySelector('[data-admin-panel="' + id + '"]').hidden, false);
      assert.equal(document.querySelectorAll('[data-admin-panel]:not([hidden])').length, 1);
      assert.equal(document.querySelector('[aria-current="page"]').dataset.adminLink, id);
      assert.equal(document.querySelectorAll('.admin-breadcrumb').length, 0);
    }
  });
}
