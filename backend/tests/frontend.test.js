

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");
const root = path.resolve(__dirname, "../..");
const { createSiteFooterRenderer } = require("../../scripts/render-site-footer");
const renderSiteFooter = createSiteFooterRenderer(root);
const readPage = file => renderSiteFooter(fs.readFileSync(path.join(root, file), "utf8"), file);
const { createHash } = require("node:crypto");
const staticBaseline = require("./fixtures/static-dom-baseline.json");
const { pathToFileURL } = require("node:url");
const studioFlowPages = new Set(["studio-select.html", "photobooth.html", "studio.html", "studio-preview.html"]);

test("Liên hệ chỉ hiện phong thư khi API xác nhận đã lưu và trả mã hợp lệ", async (t) => {
  const dom = new JSDOM(fs.readFileSync(path.join(root, "contact.html"), "utf8"));
  t.after(() => dom.window.close());
  const { mountContactForm } = await import(pathToFileURL(path.join(root, "js/pages/contact.js")).href);
  const form = dom.window.document.querySelector("#contact-form");
  const receipt = form.querySelector(".contact-receipt");
  const result = form.querySelector(".contact-form__result");
  const hint = form.querySelector(".contact-order-field__hint");
  t.mock.method(globalThis, "FormData", function BrowserFormData(formElement) {
    return new dom.window.FormData(formElement);
  });
  let respond;
  t.mock.method(globalThis, "fetch", () => new Promise((resolve) => { respond = resolve; }));

  function submit() {
    form.dispatchEvent(new dom.window.Event("submit", { cancelable: true }));
    assert.equal(result.dataset.state, "pending");
    assert.equal(receipt.hidden, true);
  }

  async function finish(response) {
    respond(response);
    await new Promise((resolve) => setImmediate(resolve));
  }

  mountContactForm(form);
  assert.equal(receipt.hidden, true);
  assert.equal(hint.hidden, true);
  form.elements.topic.value = "order";
  form.elements.topic.dispatchEvent(new dom.window.Event("change"));
  assert.equal(form.dataset.topic, "order");
  assert.equal(hint.hidden, false);
  form.elements.full_name.value = "Khách thử";
  form.elements.email.value = "contact@example.test";
  form.elements.message.value = "Cho mình hỏi về đơn hàng.";

  submit();
  await finish(Response.json({ success: false }, { status: 503 }));
  assert.equal(result.dataset.state, "error");
  assert.equal(receipt.hidden, true);
  assert.equal(form.elements.message.value, "Cho mình hỏi về đơn hàng.");

  submit();
  await finish(Response.json({ success: true, data: {} }, { status: 201 }));
  assert.equal(result.dataset.state, "error");
  assert.equal(receipt.hidden, true);

  submit();
  await finish(Response.json({ success: true, data: { contact_id: 42 } }, { status: 201 }));
  assert.equal(result.dataset.state, "success");
  assert.equal(receipt.hidden, false);
  assert.match(result.querySelector('[role="status"]').textContent, /#42/);
  assert.equal(hint.hidden, true);
});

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

test("các trang công khai, chuyển hướng và quản trị đều đặt Memoria Lab trước tên tab", () => {
  const pages = fs.readdirSync(root).filter(file => file.endsWith(".html"));
  for (const file of pages) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    const dom = new JSDOM(html);
    assert.match(dom.window.document.title, /^Memoria Lab \| \S/, file);
    dom.window.close();
  }
});

test("FAQ giữ 16 câu trả lời và hỗ trợ tìm tiếng Việt, liên kết trực tiếp, xóa bộ lọc", () => {
  const dom = new JSDOM(readPage("help.html"), {
    url: "https://memoria.test/help.html#phi-giao",
    runScripts: "outside-only",
  });
  try {
    const { document } = dom.window;
    assert.equal(document.querySelectorAll(".help-faq__panel:not([hidden])").length, 16);
    dom.window.eval(fs.readFileSync(path.join(root, "js/help/faq.js"), "utf8"));
    const input = document.querySelector("#help-search-input");
    const visible = () => document.querySelectorAll(".help-faq__item:not([hidden])");
    assert.equal(document.querySelector("#phi-giao-panel").hidden, false);
    assert.equal(document.querySelector(".help-toc a[href='#giao-hang']").getAttribute("aria-current"), "location");
    input.value = "phi giao";
    input.dispatchEvent(new dom.window.Event("input"));
    assert.ok(visible().length > 0 && visible().length < 16);
    assert.equal(document.querySelector(".help-toc a[href='#ca-nhan-hoa']").hidden, true);
    input.value = "xyz9999";
    input.dispatchEvent(new dom.window.Event("input"));
    assert.equal(document.querySelector("[data-help-empty]").hidden, false);
    document.querySelector("[data-help-clear]").click();
    assert.equal(visible().length, 16);
    assert.equal(document.activeElement, input);
  } finally {
    dom.window.close();
  }
});

test("các trang giữ nội dung nền ngoài tài khoản, nhận diện và chân trang dùng chung", () => {
  for (const [file, expectedHash] of Object.entries(staticBaseline.pages)) {
    const dom = new JSDOM(readPage(file));
    const document = dom.window.document;

    // Loại đúng phần giao diện tài khoản và CSS riêng khỏi baseline.
    document
      .querySelectorAll(
        '[data-account-entry], [data-account-guest], link[href="css/account-entry.css"], link[href="css/product-rating.css"], link[href="css/wishlist.css"]',
      )
      .forEach((node) => node.remove());

    // Kiểm tra biểu tượng thương hiệu trước khi loại khỏi baseline.
    const marks = document.querySelectorAll("img.brand__mark");
    assert.equal(marks.length, 0, file);
    const wordmarks = document.querySelectorAll("img.brand__wordmark");
    assert.equal(wordmarks.length, 2, file);
    for (const mark of wordmarks) {
      assert.equal(mark.getAttribute("src"), mark.closest(".brand--footer")
        ? "images/logo-memoria-footer-slogan.png" : "images/logo-memoria-header.png", file);
      mark.remove();
    }
    for (const node of document.querySelectorAll(".brand__fallback")) node.replaceWith(...node.childNodes);
    document.normalize();

    const footer = document.querySelector("footer.site-footer");
    assert.ok(footer, file + ": thiếu chân trang dùng chung");
    footer.remove();

    // Loại CSS thương hiệu/footer dùng chung khỏi phép so sánh.
    const sharedCss = document.querySelectorAll(
      'link[href^="css/brand-footer.css?v="]',
    );

    assert.equal(
      sharedCss.length,
      1,
      `${file}: CSS thương hiệu và footer dùng chung`,
    );

    sharedCss[0].remove();

    // Chuẩn hóa phiên bản favicon để tránh sai khác do cache.
    for (const icon of document.querySelectorAll('link[rel="icon"]')) {
      const href = icon.getAttribute("href");

      if (
        [
          "favicon.ico?v=4",
          "images/memoria-favicon.svg?v=4",
        ].includes(href)
      ) {
        icon.setAttribute("href", href.replace("?v=4", ""));
      }
    }

    // Chuẩn hóa phiên bản CSS trang chi tiết sản phẩm.
    // Việc đổi query version chỉ phục vụ cache, không phải thay đổi
    // nội dung HTML nền cần kiểm tra bằng hash.
    const productDetailCss = document.querySelector(
      'link[href^="css/product-detail.css?"]',
    );

    if (productDetailCss) {
      productDetailCss.setAttribute(
        "href",
        "css/product-detail.css?v=gallery-layout-v3",
      );
    }

    // Banner được đổi thành liên kết; giữ phép so sánh nội dung nền.
    if (file === "index.html") {
      const festiveCss = document.querySelector('link[href^="css/home-festive.css?"]');
      assert.ok(festiveCss, "index.html: CSS trang chủ lễ hội");
      festiveCss.setAttribute("href", "css/home-festive.css?v=11");

      // Vũ Huy: khối "Gợi ý cho bạn" được bổ sung riêng, có test tại recommendation-frontend.test.js.
      const recommendation = document.querySelector("#home-recommendation[data-home-recommendation]");
      assert.ok(recommendation, "index.html: khối đề xuất cá nhân hóa");
      recommendation.remove();
      document.querySelector('link[href^="css/home-recommendation.css"]')?.remove();
      const walkerComments = document.createTreeWalker(document.documentElement, dom.window.NodeFilter.SHOW_COMMENT);
      const recommendationComments = [];
      while (walkerComments.nextNode()) {
        if (/VU HUY: (BAT DAU|KET THUC) DE XUAT CA NHAN HOA/.test(walkerComments.currentNode.data)) recommendationComments.push(walkerComments.currentNode);
      }
      recommendationComments.forEach((node) => node.remove());

      const announcementLink = document.querySelector("a.home-announcement");
      assert.ok(announcementLink, "index.html: liên kết thông báo");
      const announcementText = document.createElement("p");
      announcementText.className = announcementLink.className;
      announcementText.replaceChildren(...announcementLink.childNodes);
      announcementLink.replaceWith(announcementText);
    }

    // Ảnh giới thiệu đã được thay theo yêu cầu; vẫn giữ baseline cho phần còn lại.
    if (file === "about.html") {
      const steps = [...document.querySelectorAll('.about-process-card')];
      assert.deepEqual(steps.map(step => step.querySelector('h3')?.textContent.trim()), ['Chọn sản phẩm', 'Chụp hoặc tải ảnh', 'Hoàn thiện thiết kế', 'Đặt in']);
      assert.deepEqual(steps.map(step => step.querySelector('.about-process-card__number')?.textContent.trim()), ['01', '02', '03', '04']);
      assert.equal(steps[0].querySelector('img')?.getAttribute('src'), 'images/products/gallery/combo-overview.webp');
      assert.ok(document.body.hasAttribute("data-catalog-snow"));
      document.body.removeAttribute("data-catalog-snow");
      assert.ok(document.body.hasAttribute("data-snow-white"));
      document.body.removeAttribute("data-snow-white");
      const bells = document.querySelector(".about-festive-bells");
      assert.equal(bells?.getAttribute("src"), "images/product-christmas/bells.webp");
      for (const selector of [".about-garland", ".about-train"]) {
        const decoration = document.querySelector(selector);
        assert.ok(decoration, `about.html: ${selector}`);
        decoration.remove();
      }
      const editorialCss = document.querySelector('link[href="css/about-editorial.css"]');
      assert.ok(editorialCss, "about.html: CSS giới thiệu");
      editorialCss.remove();
      const heroImage = document.querySelector(".about-hero__image img");
      assert.ok(heroImage, "about.html: ảnh giới thiệu");
      assert.equal(heroImage.getAttribute("src"), "images/banner-about-us-updated.png");
      assert.equal(heroImage.getAttribute("alt"), "Ảnh ghép lưu giữ những khoảnh khắc của nhóm Memoria Lab");
      heroImage.setAttribute("src", "images/5.png");
      heroImage.setAttribute("alt", "Bộ sưu tập photostrip, scrapbook và thiệp kỷ niệm Memoria Lab");
    }

    if (["index.html", "products.html", "product-detail.html", "cart.html"].includes(file)) {
      const pricesCss = document.querySelector('link[rel="stylesheet"][href="css/product-prices.css"]');
      assert.ok(pricesCss, file + ": thiếu CSS hiển thị giá khuyến mãi");
      pricesCss.remove();
    }

    // Loại script khỏi baseline vì dependency được kiểm tra riêng.
    document.querySelectorAll("script").forEach((node) => node.remove());

    // Bản chuẩn của bốn trang Sáng tạo chưa có chú thích HTML.
    // Bỏ qua chú thích ở các trang này và khoảng trắng định dạng trước khi so sánh nội dung.
    const { SHOW_TEXT, SHOW_COMMENT } = dom.window.NodeFilter;
    const walker = document.createTreeWalker(
      document.documentElement,
      SHOW_TEXT | (studioFlowPages.has(file) ? SHOW_COMMENT : 0),
    );

    const ignoredNodes = [];

    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === dom.window.Node.COMMENT_NODE || !node.textContent.trim()) {
        ignoredNodes.push(node);
      }
    }

    ignoredNodes.forEach((node) => node.remove());

    const actualHash = createHash("sha256")
      .update(document.documentElement.outerHTML)
      .digest("hex");

    dom.window.close();

    assert.equal(actualHash, expectedHash, file);
  }
});

test("header có Đăng nhập/Đăng ký rồi icon tài khoản dành cho phiên và giỏ hàng đúng thứ tự, không có tìm kiếm menu", () => {
  const storefrontPages = fs
    .readdirSync(root)
    .filter((file) => file.endsWith(".html") && !["admin.html", "admin-account.html", "review.html"].includes(file));

  for (const file of storefrontPages) {
    const dom = new JSDOM(
      fs.readFileSync(path.join(root, file), "utf8"),
    );

    try {
      const document = dom.window.document;

      const links = document.querySelectorAll(
        'header .header-actions a[aria-label="Tài khoản"]',
      );

      if (document.querySelector('meta[http-equiv="refresh"]')) {
        const canonical = document.querySelector('link[rel="canonical"]');

        assert.ok(canonical, `${file}: thiếu canonical`);

        const target = canonical
          .getAttribute("href")
          .split("?")[0];

        assert.equal(target, "product-detail.html", file);
        continue;
      }

      assert.equal(links.length, 1, file);
      assert.equal(links[0].getAttribute("href"), "account.html", file);
      assert.equal(links[0].hidden, true, file);

      const guest = document.querySelector("[data-account-guest]");

      assert.ok(guest, `${file}: thiếu khu vực khách`);

      assert.deepEqual(
        [...guest.querySelectorAll("a")].map((a) =>
          a.getAttribute("href"),
        ),
        ["login.html", "register.html"],
        file,
      );

      assert.equal(document.querySelectorAll('header [aria-label="Tìm kiếm sản phẩm"]').length, 0, file);
      const actions = links[0].parentElement;

      assert.deepEqual(
        [...actions.children].map((node) =>
          node.hasAttribute("data-account-guest")
            ? "guest"
            : node.hasAttribute("data-account-entry")
              ? "account"
              : node.getAttribute("aria-label"),
        ),
        [
          "guest",
          "account",
          "Giỏ hàng",
        ],
        file,
      );

      assert.ok(
        links[0].querySelector('svg[aria-hidden="true"]'),
        file,
      );

      if (!document.body.classList.contains("account-page")) {
        assert.ok(
          document.querySelector(
            'link[href="css/account-entry.css"]',
          ),
          file,
        );
      }
    } finally {
      dom.window.close();
    }
  }
});

test("chân trang cập nhật danh mục và giữ liên kết dự phòng khi API lỗi", async (t) => {
  const dom = new JSDOM(readPage("contact.html"), {
    url: "https://memoria.test/contact.html", runScripts: "outside-only",
  });
  t.after(() => dom.window.close());
  const { window } = dom;
  const script = fs.readFileSync(path.join(root, "js/components/footer.js"), "utf8");
  const footer = window.document.querySelector("footer");
  const links = [...footer.querySelectorAll("[data-category-link]")];
  t.mock.method(window.console, "warn", () => {});
  window.MemoriaProductApi = { categories: async () => { throw new Error("503"); } };
  window.eval(script);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(links.filter(link => !link.hidden).length, 4);
  assert.equal(footer.querySelector('a[href="contact.html"]').getAttribute("aria-current"), "page");

  window.MemoriaProductApi = { categories: async () => [{ code: "cards", name: "Thiệp kỷ niệm" }] };
  window.eval(script);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(links.filter(link => !link.hidden).map(link => [link.textContent, link.getAttribute("href")]),
    [["Thiệp kỷ niệm", "products.html?category=cards#danh-sach-san-pham"]]);
});

test("trang auth dùng cùng markup header/footer của trang chủ ngoài trạng thái trang đang chọn", () => {
  function normalize(node) {
    for (const entry of node.querySelectorAll(
      ".nav-link--active, .footer-link--active",
    )) {
      entry.classList.remove(
        "nav-link--active",
        "footer-link--active",
      );

      entry.removeAttribute("aria-current");
    }

    return node.outerHTML
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, " ")
      .replace(/> </g, "><")
      .trim();
  }

  const home = new JSDOM(
    readPage("index.html"),
  );

  try {
    for (const file of ["login.html", "register.html"]) {
      const dom = new JSDOM(
        readPage(file),
      );

      try {
        for (const selector of ["header", "footer"]) {
          assert.equal(
            normalize(dom.window.document.querySelector(selector)),
            normalize(home.window.document.querySelector(selector)),
            `${file}: ${selector}`,
          );
        }
      } finally {
        dom.window.close();
      }
    }
  } finally {
    home.window.close();
  }
});

async function openPage(file, query = "", storedCart) {
  const errors = [];
  const virtualConsole = new VirtualConsole();

  virtualConsole.on("jsdomError", (error) => errors.push(error));

  const dom = new JSDOM(
    readPage(file),
    {
      url: `https://memoria.test/${file}${query}`,
      runScripts: "outside-only",
      virtualConsole,
    },
  );

  const { window } = dom;

  // Mock product API để các test frontend không cần backend thật.
  window.fetch = async (input) => {
    const url = new URL(String(input), window.location.href);
    if (url.pathname === "/api/cart/items") {
      return { ok: false, status: 401 };
    }
    if (url.pathname === "/api/products/categories") {
      const data = [
        { code: "photostrip", name: "Dải ảnh" }, { code: "cards", name: "Thiệp & Postcard" },
        { code: "frames", name: "Khung tranh & Scrapbook" }, { code: "combo", name: "Combo" },
      ];
      return { ok: true, json: async () => ({ success: true, data }) };
    }
    const match = url.pathname.match(/^\/api\/products\/(\d+)$/);
    const category = url.searchParams.get("category");

    const toApiProduct = (product) => ({
      ...product,
      options: (product.options || []).map((option) => ({
        ...option,
        optionLabel:
          option.optionLabel ||
          Object.entries(product.previewOptions || {}).find(
            ([, values]) => values.includes(option.label),
          )?.[0] ||
          option.group,
      })),
    });

    const products = Array.isArray(window.products)
      ? window.products
      : [];

    const product = match
      ? products.find((item) => String(item.id) === match[1])
      : null;

    const data = match
      ? product
        ? toApiProduct(product)
        : null
      : products.filter((item) => !category || item.category === category).map(toApiProduct);

    return {
      ok: match ? Boolean(data) : true,
      status: match && !data ? 404 : 200,
      json: async () =>
        data
          ? { success: true, data }
          : {
              success: false,
              error: {
                message: "Không tìm thấy sản phẩm.",
              },
            },
    };
  };

  let blobIndex = 0;
  const revoked = [];

  window.URL.createObjectURL = () => `blob:memoria-${++blobIndex}`;
  window.URL.revokeObjectURL = (value) => revoked.push(value);

  if (storedCart !== undefined) {
    window.localStorage.setItem("memoria_cart", storedCart);
  }

  const ready = new Promise((resolve) =>
    window.document.addEventListener(
      "DOMContentLoaded",
      resolve,
      { once: true },
    ),
  );

  for (const script of window.document.querySelectorAll("script[src]")) {
    const source = script.getAttribute("src").split("?")[0];

    assert.ok(
      !source.startsWith("http"),
      "Chỉ dùng script nội bộ trong fixture",
    );

    // JSDOM không thực thi module; menu phiên được kiểm tra riêng.
    if (script.type === "module") continue;

    window.eval(
      fs.readFileSync(path.join(root, source), "utf8") +
        `\n//# sourceURL=${source}`,
    );
  }

  await ready;

  if (
    file === "product-detail.html" &&
    /^\d+$/.test(new URLSearchParams(query).get("id") || "")
  ) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (
        !window.document.querySelector(".product-detail")?.hidden
      ) {
        break;
      }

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

test("Creative navigation is consistent across the Product 7 flow", () => {
  const pages = ["product-detail.html", "cart.html", "checkout.html", "order-result.html", "account.html", "memory-edit.html", "memory.html"];
  for (const file of pages) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"));
    try {
      const links = [...dom.window.document.querySelectorAll(".site-nav .nav-link")];
      assert.deepEqual(links.map((link) => link.getAttribute("href")),
        ["index.html", "products.html", "studio-select.html", "about.html", "contact.html"], file);
      assert.equal(links[2].textContent.trim(), "Sáng tạo", file);
    } finally {
      dom.window.close();
    }
  }
});

test("trang chủ mở đúng danh mục sản phẩm và bước chọn mẫu Sáng tạo", async (t) => {
  const home = await openPage("index.html");
  t.after(home.close);

  const announcement = home.document.querySelector("a.home-announcement");
  assert.ok(announcement, "Dải thông báo phải là liên kết");
  assert.equal(announcement.getAttribute("href"), "products.html");

  const creativeLinks = home.document.querySelectorAll(
    '.home-process__cta, .site-nav a[href="studio-select.html"], .footer-links a[href="studio-select.html"]',
  );
  assert.equal(creativeLinks.length, 3);
  assert.ok([...creativeLinks].every((link) => link.getAttribute("href") === "studio-select.html"));

  const categoryLinks = [...home.document.querySelectorAll(".home-category-grid a")];
  assert.equal(categoryLinks.length, 4);
  for (const link of categoryLinks) {
    const destination = new URL(link.href);
    const category = destination.searchParams.get("category");
    assert.equal(destination.pathname, "/products.html");
    assert.equal(destination.hash, "#danh-sach-san-pham");

    const catalog = await openPage("products.html", destination.search + destination.hash);
    try {
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(catalog.document.querySelector('[data-product-filters] [aria-pressed="true"]').dataset.filter, category);
      const actual = [...catalog.document.querySelectorAll("#product-list .product-card__title-link")].map((item) => item.textContent);
      const expected = catalog.window.products.filter((item) => item.category === category).map((item) => item.name);
      assert.ok(expected.length > 0);
      assert.deepEqual(actual, [...expected]);

      catalog.document.querySelector('[data-filter="all"]').click();
      await new Promise((resolve) => setImmediate(resolve));
      assert.equal(new URL(catalog.window.location.href).searchParams.get("category"), null);
    } finally {
      catalog.close();
    }
  }
});


for (let id = 1; id <= 8; id += 1) {
  test(`chi tiết sản phẩm ${id}: nội dung, ảnh, không hiển thị upload và thêm giỏ sau tách file`, async () => {
    const page = await openPage(
      "product-detail.html",
      `?id=${id}`,
    );

    try {
      const { window, document } = page;

      const product = window.products.find(
        (item) => item.id === id,
      );

      assert.ok(product, `Không tìm thấy dữ liệu sản phẩm ${id}`);

      assert.equal(
        document.querySelector("#product-title").textContent,
        product.name,
      );

      assert.equal(
        document.querySelector(".product-detail").hidden,
        false,
      );

      assert.equal(
        document.querySelectorAll(".related-card").length,
        3,
      );

      // Trang chi tiết chỉ hiển thị thông tin sản phẩm và gallery.
      // Giao diện tải ảnh thuộc luồng riêng, không đặt tại đây.
      assert.equal(
        document.querySelectorAll(".photostrip-customizer").length,
        0,
        `SP${id}: không được hiển thị bộ tùy chỉnh ảnh trên trang chi tiết`,
      );

      assert.equal(
        document.querySelectorAll(".photostrip-upload-group").length,
        0,
        `SP${id}: không được hiển thị nhóm upload trên trang chi tiết`,
      );

      assert.equal(
        document.querySelectorAll(".photostrip-upload-slot").length,
        0,
        `SP${id}: không được hiển thị ô upload trên trang chi tiết`,
      );

      assert.equal(
        document.querySelectorAll('input[type="file"]').length,
        0,
        `SP${id}: không được có input tải ảnh trên trang chi tiết`,
      );

      assert.equal(
        document.querySelector(".gallery-stage img").getAttribute("src"),
        product.image,
      );

      // Kiểm tra chức năng giỏ hàng vẫn hoạt động.
      const quantity = document.querySelector("#quantity");

      quantity.value = "11";

      quantity.dispatchEvent(
        new window.Event("input", { bubbles: true }),
      );

      document.querySelector("#detail-add-to-cart").click();
      await new Promise(resolve => setImmediate(resolve));

      assert.equal(
        window.getCartSummary().totalQuantity,
        11,
      );

      assert.equal(
        document.querySelector(".cart-toast").hidden,
        false,
      );

      assert.deepEqual(page.errors, []);
    } finally {
      page.close();
    }
  });
}

test("tám sản phẩm mở chế độ tải ảnh trong Studio", async () => {
  const page = await openPage("product-detail.html", "?id=1");
  try {
    const routing = page.window.MemoriaCustomizationRouting;
    for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const destination = routing.getDestination(id, "https://memoria.test/product-detail.html?id=" + id);
      const url = new URL(destination.url);
      assert.equal(destination.productId, id);
      assert.equal(url.pathname, "/studio.html");
      assert.equal(url.searchParams.get("product_id"), String(id));
      assert.equal(url.searchParams.get("source"), "product-detail");
    }
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("luồng tùy chỉnh giữ lại mã dòng giỏ hàng khi chuyển trang", async () => {
  const page = await openPage(
    "product-detail.html",
    "?id=4&cart_item_id=cart-123&guest_cart_item_id=guest-456",
  );

  try {
    const routing = page.window.MemoriaCustomizationRouting;

    assert.ok(routing);

    const destination = routing.getDestination(
      4,
      page.window.location.href,
    );

    const url = new URL(destination.url);

    assert.equal(url.searchParams.get("product_id"), "4");
    assert.equal(
      url.searchParams.get("source"),
      "product-detail",
    );
    assert.equal(
      url.searchParams.get("cart_item_id"),
      "cart-123",
    );
    assert.equal(
      url.searchParams.get("guest_cart_item_id"),
      "guest-456",
    );

    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("module định tuyến từ chối mã sản phẩm không hợp lệ", async () => {
  const page = await openPage(
    "product-detail.html",
    "?id=1",
  );

  try {
    const routing = page.window.MemoriaCustomizationRouting;

    assert.ok(routing);

    for (const id of [
      0,
      -1,
      9,
      1.5,
      NaN,
      Infinity,
      "abc",
      null,
      undefined,
    ]) {
      assert.throws(
        () => routing.getDestination(id),
        {
          message:
            "Không xác định được luồng tùy chỉnh của sản phẩm.",
        },
        `Mã sản phẩm không hợp lệ: ${String(id)}`,
      );
    }

    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("mã sai/thiếu không khởi tạo chức năng mua hàng", async () => {
  for (const query of ["", "?id=999", "?id=abc"]) {
    const page = await openPage(
      "product-detail.html",
      query,
    );

    try {
      assert.equal(
        page.document.querySelector(
          "#product-detail-notice",
        ).hidden,
        false,
      );

      assert.equal(
        page.document.querySelector(".product-detail").hidden,
        true,
      );

      assert.equal(
        page.document.querySelector(".product-lightbox"),
        null,
      );

      assert.deepEqual(page.errors, []);
    } finally {
      page.close();
    }
  }
});

test("gallery toàn màn hình giữ điều hướng và đóng bằng Escape", async () => {
  const page = await openPage(
    "product-detail.html",
    "?id=1",
  );

  try {
    const { window, document } = page;

    document.querySelector(".gallery-stage").click();

    const dialog = document.querySelector(".product-lightbox");

    assert.equal(dialog.hidden, false);

    document.querySelector(".product-lightbox__next").click();

    assert.equal(
      document.querySelector(
        ".product-lightbox__counter",
      ).textContent,
      "2 / 3",
    );

    document.dispatchEvent(
      new window.KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      }),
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

    assert.equal(
      window.addToCart(1, 2, { personalNote: "A" }),
      true,
    );

    assert.equal(
      window.addToCart(1, 3, { personalNote: "B" }),
      true,
    );

    assert.equal(window.getCart().length, 2);
    assert.equal(
      document.querySelectorAll(".cart-item").length,
      2,
    );

    // Quyên 14/12: icon giỏ đếm số dòng (2 cấu hình khác nhau = 2 dòng), không cộng số lượng.
    assert.equal(
      document.querySelector("#header-cart-count").textContent,
      "2",
    );

    document.querySelector(".js-qty-increase").click();

    assert.equal(
      window.getCartSummary().totalQuantity,
      6,
    );

    const input = document.querySelector(".js-qty-input");

    input.value = "11";

    input.dispatchEvent(
      new window.Event("change", { bubbles: true }),
    );

    assert.equal(
      window.getCartSummary().totalQuantity,
      14,
    );

    document.querySelector(".js-remove-item").click();

    assert.equal(window.getCart().length, 1);

    document.querySelector("#btn-clear-cart").click();

    assert.equal(window.getCart().length, 0);

    assert.equal(
      document.querySelector("#cart-empty").hidden,
      false,
    );

    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

test("giỏ hỏng vẫn khôi phục được sau khi tách persistence", async () => {
  const page = await openPage(
    "cart.html",
    "",
    "{broken",
  );

  try {
    assert.equal(page.window.getCart().length, 0);

    assert.equal(
      page.document.querySelector("#cart-empty").hidden,
      false,
    );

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
      assert.equal(
        typeof page.window.addToCart,
        "function",
        file,
      );

      assert.ok(
        page.document.querySelector("#header-cart-count"),
        file,
      );

      assert.deepEqual(page.errors, [], file);
    } finally {
      page.close();
    }
  }
});


test("nút tùy chỉnh bàn giao đúng số ảnh và ngữ cảnh khi có màn Studio", async () => {
  const page = await openPage("product-detail.html", "?id=6");
  try {
    const { window, document } = page;
    document.querySelector("#quantity").value = "2";
    document.querySelector("#personal-note").value = "Ảnh theo thứ tự";
    const button = document.querySelector("#detail-customize");
    window.fetch = async () => ({ ok: true, text: async () => "<main></main>" });
    button.click();
    await new Promise(resolve => setImmediate(resolve));
    assert.match(document.querySelector("#purchase-note").textContent, /đang chờ tích hợp/);
    assert.equal(window.sessionStorage.getItem("memoria:product-studio-handoff"), null);

    window.fetch = async () => ({ ok: true, text: async () => '<div id="slot-list"></div>' });
    button.click();
    await new Promise(resolve => setImmediate(resolve));
    const entry = JSON.parse(window.sessionStorage.getItem("memoria:product-studio-handoff"));
    assert.equal(entry.product_id, 6);
    assert.equal(entry.slot_count, 3);
    assert.deepEqual(entry.file_ids, []);
    assert.equal(entry.quantity, 2);
    assert.equal(entry.personal_note, "Ảnh theo thứ tự");
    assert.equal(document.querySelector('input[type="file"]'), null);
    assert.equal(window.sessionStorage.getItem("memoria_studio_preview_quantity"), "2");
    assert.deepEqual(page.errors.filter(error => !/^Not implemented: navigation\b/.test(error.message)), []);
  } finally {
    page.close();
  }
});
