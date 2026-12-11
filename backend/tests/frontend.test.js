const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.resolve(__dirname, "../..");
const { createHash } = require("node:crypto");
const staticBaseline = require("./fixtures/static-dom-baseline.json");
const { pathToFileURL } = require("node:url");

test("các điểm vào mới import được toàn bộ file con theo chức năng", async () => {
  for (const page of [
    "auth",
    "account",
    "studio",
    "photobooth",
    "checkout",
    "orders",
    "memory",
    "payment-result",
    "admin",
  ]) {
    const feature = await import(
      pathToFileURL(path.join(root, `js/pages/${page}.js`)).href
    );
    assert.ok(
      Object.values(feature).some((value) => typeof value === "function"),
      page,
    );
  }
});

test("sáu trang giữ nội dung nền ngoài tài khoản và nhận diện đã duyệt", () => {
  for (const [file, expectedHash] of Object.entries(staticBaseline.pages)) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"));
    const document = dom.window.document;
    // Bổ sung có chủ đích: chỉ loại đúng icon tài khoản và CSS riêng khỏi so sánh baseline.
    // Nội dung/nút giỏ/điều hướng còn lại vẫn phải khớp; icon được kiểm tra riêng bên dưới.
    document.querySelectorAll('[data-account-entry], [data-account-guest], link[href="css/account-entry.css"]').forEach(node => node.remove());
    // Chỉ chuẩn hóa các bổ sung nhận diện đã duyệt; giữ nguyên baseline nội dung.
    const marks = document.querySelectorAll('img.brand__mark');
    assert.equal(marks.length, 2, `${file}: biểu tượng header/footer`);
    for (const mark of marks) {
      const expected = mark.closest('.brand--footer')
        ? 'images/memoria-brand-mark-light.svg' : 'images/memoria-brand-mark.svg';
      assert.equal(mark.getAttribute('src'), expected, file);
      assert.equal(mark.getAttribute('alt'), '', file);
      mark.remove();
    }
    const sharedCss = document.querySelectorAll('link[href="css/brand-footer.css?v=1"]');
    assert.equal(sharedCss.length, 1, `${file}: CSS thương hiệu và footer dùng chung`);
    sharedCss[0].remove();
    for (const icon of document.querySelectorAll('link[rel="icon"]')) {
      const href = icon.getAttribute('href');
      if (['favicon.ico?v=2', 'images/memoria-favicon.svg?v=2'].includes(href)) {
        icon.setAttribute('href', href.replace('?v=2', ''));
      }
    }
    document.querySelectorAll("script").forEach((node) => node.remove());
    const walker = document.createTreeWalker(
      document.documentElement,
      dom.window.NodeFilter.SHOW_TEXT,
    );
    const emptyNodes = [];
    while (walker.nextNode())
      if (!walker.currentNode.textContent.trim())
        emptyNodes.push(walker.currentNode);
    emptyNodes.forEach((node) => node.remove());
    const actualHash = createHash("sha256")
      .update(document.documentElement.outerHTML)
      .digest("hex");
    dom.window.close();
    assert.equal(actualHash, expectedHash, file);
  }
});

test('header có Đăng nhập/Đăng ký rồi icon tài khoản dành cho phiên và tìm kiếm/giỏ hàng đúng thứ tự', () => {
  const storefrontPages = fs.readdirSync(root)
    .filter(file => file.endsWith('.html') && file !== 'admin.html');

  for (const file of storefrontPages) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'));
    try {
      const links = dom.window.document.querySelectorAll('header .header-actions a[aria-label="Tài khoản"]');
      if (dom.window.document.querySelector('meta[http-equiv="refresh"]')) {
        const target = dom.window.document.querySelector('link[rel="canonical"]').getAttribute('href').split('?')[0];
        assert.equal(target, 'product-detail.html', file);
        continue;
      }
      assert.equal(links.length, 1, file);
      assert.equal(links[0].getAttribute('href'), 'account.html', file);
      assert.equal(links[0].hidden, true, file);
      const guest = dom.window.document.querySelector('[data-account-guest]');
      assert.deepEqual([...guest.querySelectorAll('a')].map(a => a.getAttribute('href')), ['login.html', 'register.html'], file);
      const actions = links[0].parentElement;
      assert.deepEqual([...actions.children].map(node => node.hasAttribute('data-account-guest') ? 'guest'
        : node.hasAttribute('data-account-entry') ? 'account' : node.getAttribute('aria-label')), ['guest','account','Tìm kiếm sản phẩm','Giỏ hàng'], file);
      assert.ok(links[0].querySelector('svg[aria-hidden="true"]'), file);
      if (!dom.window.document.body.classList.contains('account-page')) {
        assert.ok(dom.window.document.querySelector('link[href="css/account-entry.css"]'), file);
      }
    } finally { dom.window.close(); }
  }
});

test('trang auth dùng cùng markup header/footer của trang chủ ngoài trạng thái trang đang chọn', () => {
  function normalize(node) {
    for (const entry of node.querySelectorAll('.nav-link--active, .footer-link--active')) {
      entry.classList.remove('nav-link--active', 'footer-link--active');
      entry.removeAttribute('aria-current');
    }
    return node.outerHTML.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').replace(/> </g, '><').trim();
  }
  const home = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
  try {
    for (const file of ['login.html', 'register.html']) {
      const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'));
      try {
        for (const selector of ['header', 'footer']) {
          assert.equal(normalize(dom.window.document.querySelector(selector)), normalize(home.window.document.querySelector(selector)), `${file}: ${selector}`);
        }
      } finally { dom.window.close(); }
    }
  } finally { home.window.close(); }
});

async function openPage(file, query = "", storedCart) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"), {
    url: `https://memoria.test/${file}${query}`,
    runScripts: "outside-only",
    virtualConsole,
  });
  const { window } = dom;
  // Mock the product API so the legacy UI tests exercise the same async
  // loading path as the real page without depending on a running backend.
  window.fetch = async (input) => {
    const url = new URL(String(input), window.location.href);
    const match = url.pathname.match(/^\/api\/products\/(\d+)$/);
    const toApiProduct = (product) => ({
      ...product,
      options: (product.options || []).map((option) => ({
        ...option,
        optionLabel:
          option.optionLabel ||
          Object.entries(product.previewOptions || {}).find(([, values]) =>
            values.includes(option.label),
          )?.[0] ||
          option.group,
      })),
    });
    const products = Array.isArray(window.products) ? window.products : [];
    const product = match
      ? products.find((item) => String(item.id) === match[1])
      : null;
    const data = match
      ? product ? toApiProduct(product) : null
      : products.map(toApiProduct);
    return {
      ok: match ? Boolean(data) : true,
      status: match && !data ? 404 : 200,
      json: async () =>
        data
          ? { success: true, data }
          : { success: false, error: { message: "Không tìm thấy sản phẩm." } },
    };
  };
  let blobIndex = 0;
  const revoked = [];
  window.URL.createObjectURL = () => `blob:memoria-${++blobIndex}`;
  window.URL.revokeObjectURL = (value) => revoked.push(value);
  if (storedCart !== undefined)
    window.localStorage.setItem("memoria_cart", storedCart);
  const ready = new Promise((resolve) =>
    window.document.addEventListener("DOMContentLoaded", resolve, {
      once: true,
    }),
  );
  for (const script of window.document.querySelectorAll("script[src]")) {
    const source = script.getAttribute("src").split("?")[0];
    assert.ok(
      !source.startsWith("http"),
      "Chỉ dùng script nội bộ trong fixture",
    );
    // jsdom không thực thi module; menu phiên có kiểm thử DOM riêng trong auth-header.test.js.
    if (script.type === 'module') continue;
    window.eval(
      fs.readFileSync(path.join(root, source), "utf8") +
        `\n//# sourceURL=${source}`,
    );
  }
  await ready;
  if (file === "product-detail.html" && /^\?id=\d+$/.test(query)) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (!window.document.querySelector(".product-detail")?.hidden) break;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
  return {
    window,
    document: window.document,
    errors,
    revoked,
    close: () => dom.window.close(),
  };
}

for (let id = 1; id <= 8; id += 1) {
  test(`chi tiết sản phẩm ${id}: nội dung, ảnh, ô tải và thêm giỏ sau tách file`, async () => {
    const page = await openPage("product-detail.html", `?id=${id}`);
    try {
      const { window, document } = page;
      const product = window.products.find((item) => item.id === id);
      assert.equal(
        document.querySelector("#product-title").textContent,
        product.name,
      );
      assert.equal(document.querySelector(".product-detail").hidden, false);
      assert.equal(document.querySelectorAll(".related-card").length, 3);
      assert.equal(
        document.querySelectorAll(".photostrip-upload-slot").length,
        product.photoUploadGroups.reduce((sum, group) => sum + group.count, 0),
      );
      assert.equal(
        document.querySelector(".gallery-stage img").getAttribute("src"),
        product.image,
      );
      const quantity = document.querySelector("#quantity");
      quantity.value = "11";
      quantity.dispatchEvent(new window.Event("input", { bubbles: true }));
      document.querySelector("#detail-add-to-cart").click();
      assert.equal(window.getCartSummary().totalQuantity, 11);
      assert.equal(document.querySelector(".cart-toast").hidden, false);
      assert.deepEqual(page.errors, []);
    } finally {
      page.close();
    }
  });
}
test("mã sai/thiếu không khởi tạo chức năng mua hàng", async () => {
  for (const query of ["", "?id=999", "?id=abc"]) {
    const page = await openPage("product-detail.html", query);
    try {
      assert.equal(
        page.document.querySelector("#product-detail-notice").hidden,
        false,
      );
      assert.equal(page.document.querySelector(".product-detail").hidden, true);
      assert.equal(page.document.querySelector(".product-lightbox"), null);
      assert.deepEqual(page.errors, []);
    } finally {
      page.close();
    }
  }
});
test("một ô ảnh chọn/gỡ giải phóng URL; combo có hai nhóm riêng", async () => {
  const page = await openPage("product-detail.html", "?id=8");
  try {
    const { window, document } = page;
    assert.equal(
      document.querySelectorAll(".photostrip-upload-group").length,
      2,
    );
    const input = document.querySelector(".photostrip-upload-slot input");
    Object.defineProperty(input, "files", {
      configurable: true,
      value: [new window.File(["demo"], "anh.png", { type: "image/png" })],
    });
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
    const slot = input.closest(".photostrip-upload-slot");
    assert.equal(slot.querySelector("img").hidden, false);
    slot.querySelector(".photostrip-upload-slot__remove").click();
    assert.equal(slot.querySelector("img").hidden, true);
    assert.deepEqual(page.revoked, ["blob:memoria-1"]);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
test("gallery toàn màn hình giữ điều hướng và đóng bằng Escape", async () => {
  const page = await openPage("product-detail.html", "?id=1");
  try {
    const { window, document } = page;
    document.querySelector(".gallery-stage").click();
    const dialog = document.querySelector(".product-lightbox");
    assert.equal(dialog.hidden, false);
    document.querySelector(".product-lightbox__next").click();
    assert.equal(
      document.querySelector(".product-lightbox__counter").textContent,
      "2 / 3",
    );
    document.dispatchEvent(
      new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    assert.equal(dialog.hidden, true);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
test("giỏ giữ dòng khác cấu hình; sự kiện tăng/xóa và tổng đồng bộ", async () => {
  const page = await openPage("cart.html");
  try {
    const { window, document } = page;
    assert.equal(window.addToCart(1, 2, { personalNote: "A" }), true);
    assert.equal(window.addToCart(1, 3, { personalNote: "B" }), true);
    assert.equal(window.getCart().length, 2);
    assert.equal(document.querySelectorAll(".cart-item").length, 2);
    assert.equal(document.querySelector("#header-cart-count").textContent, "5");
    document.querySelector(".js-qty-increase").click();
    assert.equal(window.getCartSummary().totalQuantity, 6);
    const input = document.querySelector(".js-qty-input");
    input.value = "11";
    input.dispatchEvent(new window.Event("change", { bubbles: true }));
    assert.equal(window.getCartSummary().totalQuantity, 14);
    document.querySelector(".js-remove-item").click();
    assert.equal(window.getCart().length, 1);
    document.querySelector("#btn-clear-cart").click();
    assert.equal(window.getCart().length, 0);
    assert.equal(document.querySelector("#cart-empty").hidden, false);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
test("giỏ hỏng vẫn khôi phục được sau khi tách persistence", async () => {
  const page = await openPage("cart.html", "", "{broken");
  try {
    assert.equal(page.window.getCart().length, 0);
    assert.equal(page.document.querySelector("#cart-empty").hidden, false);
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});
test("sáu trang chính nạp đủ dependency, không lỗi khởi tạo", async () => {
  for (const file of [
    "index.html",
    "products.html",
    "product-detail.html",
    "cart.html",
    "about.html",
    "contact.html",
  ]) {
    const page = await openPage(
      file,
      file === "product-detail.html" ? "?id=1" : "",
    );
    try {
      assert.equal(typeof page.window.addToCart, "function", file);
      assert.ok(page.document.querySelector("#header-cart-count"), file);
      assert.deepEqual(page.errors, [], file);
    } finally {
      page.close();
    }
  }
});
