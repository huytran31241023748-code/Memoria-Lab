// Kiểm thử frontend bằng JSDOM: query catalog, giá/biến thể, giỏ hàng, API chi tiết và lựa chọn sản phẩm Studio.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.resolve(__dirname, "../..");

async function openPage(file, fetchImpl, query = "", storedCart) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(error));

  const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"), {
    url: `https://memoria.test/${file}${query}`,
    runScripts: "outside-only",
    virtualConsole,
  });

  const { window } = dom;
  window.fetch = fetchImpl;
  window.URL.createObjectURL = () => "blob:product-test";
  window.URL.revokeObjectURL = () => {};

  if (storedCart !== undefined) {
    window.localStorage.setItem("memoria_cart", JSON.stringify(storedCart));
  }

  const ready = new Promise((resolve) => {
    window.document.addEventListener("DOMContentLoaded", resolve, { once: true });
  });

  for (const script of window.document.querySelectorAll("script[src]")) {
    if (script.getAttribute("type")?.trim().toLowerCase() === "module") {
      continue;
    }

    const source = script.getAttribute("src").split("?")[0];
    window.eval(fs.readFileSync(path.join(root, source), "utf8"));
  }

  await ready;

  return {
    window,
    document: window.document,
    errors,
    close: () => dom.window.close(),
  };
}

async function waitFor(assertion) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (assertion()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }

  assert.fail("Timed out waiting for the product page to finish loading.");
}

function response(data) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ success: true, data }),
  };
}

const envelopeProduct = {
  id: 5,
  name: "Thiệp kỷ niệm cá nhân hóa",
  price: 69000,
  category: "cards",
  description: "Thiệp ảnh và lời chúc.",
  image: "images/products/gallery/card-overview.webp",
  gallery: [],
  filterAttributes: {
    materials: ["Giấy bìa mỹ thuật"],
    sizes: ["A5"],
    styles: [],
  },
  specs: { "Kích thước / quy cách": "A5" },
  detailDescription: ["Thiệp cá nhân hóa."],
  previewOptions: {
    "Phong bì": ["Không thêm phong bì", "Thêm phong bì giấy kraft"],
  },
  options: [
    {
      code: "CARD_ENVELOPE_NONE",
      group: "envelope",
      optionLabel: "Phong bì",
      label: "Không thêm phong bì",
      surcharge: 0,
    },
    {
      code: "CARD_ENVELOPE_KRAFT",
      group: "envelope",
      optionLabel: "Phong bì",
      label: "Thêm phong bì giấy kraft",
      surcharge: 5000,
    },
  ],
  photoUploadGroups: [
    {
      label: "Ảnh mặt trước thiệp",
      count: 1,
      layout: "single",
      allowMore: false,
      maxCount: 1,
      hasQr: false,
    },
  ],
};

// Kịch bản "product listing sends category, search, applied price and QR filters, and one sort value": xác nhận hành vi frontend/API và các trường hợp lỗi hoặc dữ liệu không hợp lệ.
test("product listing sends category, search, applied price and QR filters, and one sort value", async () => {
  const calls = [];

  const page = await openPage("products.html", async (url) => {
    if (String(url) === "/api/products/categories") return response([{ code: "photostrip", name: "Dải ảnh từ SQL" }]);
    if (String(url).startsWith('/api/products')) calls.push(String(url));

    return response([
      {
        id: 1,
        name: "Photostrip API",
        price: 89000,
        category: "photostrip",
        categoryName: "Dải ảnh từ SQL",
        description: "Từ database",
        image: "/photostrip.webp",
        gallery: [],
        filterAttributes: { materials: [], sizes: [], styles: [] },
        specs: {},
        options: [],
      },
    ]);
  }, "", [{
    productId: 5,
    name: envelopeProduct.name,
    price: envelopeProduct.price,
    image: envelopeProduct.image,
    quantity: 1,
  }]);

  try {
    const { window, document } = page;
    const list = document.getElementById("product-list");

    await waitFor(() => !list.hasAttribute("aria-busy"));

    assert.equal(
      document.querySelector(".product-card__title-link").textContent,
      "Photostrip API",
    );
    assert.ok(calls[0].includes("/api/products"));
    assert.equal(document.querySelector('[data-filter="photostrip"]').textContent, "Dải ảnh từ SQL");
    assert.equal(document.querySelector(".product-card__category").textContent, "Dải ảnh từ SQL");

    document.querySelector('[data-filter="photostrip"]').click();

    await waitFor(() => calls.length >= 2 && !list.hasAttribute("aria-busy"));

    assert.equal(
      new URL(calls[1], "https://memoria.test").searchParams.get("category"),
      "photostrip",
    );

    const search = document.getElementById("product-search");
    search.value = "ảnh kỷ niệm";

    document.getElementById("product-search-form").dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );

    await waitFor(() => calls.length >= 3 && !list.hasAttribute("aria-busy"));

    assert.equal(
      new URL(calls[2], "https://memoria.test").searchParams.get("search"),
      "ảnh kỷ niệm",
    );

    const panel = document.getElementById("product-filter-panel");
    panel.showModal = () => { panel.open = true; };
    panel.close = () => { panel.open = false; };
    document.getElementById("product-filter-trigger").click();
    assert.equal(panel.open, true);
    document.getElementById("product-price-filter").value = "under-100";
    document.getElementById("product-qr-filter").checked = true;
    assert.equal(calls.length, 3);
    document.getElementById("product-filter-form").dispatchEvent(
      new window.Event("submit", { bubbles: true, cancelable: true }),
    );

    await waitFor(() => calls.length >= 4 && !list.hasAttribute("aria-busy"));

    assert.equal(
      new URL(calls[3], "https://memoria.test").searchParams.get("max_price"),
      "99999",
    );
    assert.equal(new URL(calls[3], "https://memoria.test").searchParams.get("has_qr"), "true");
    assert.equal(document.getElementById("product-filter-count").textContent, "2");
    assert.equal(document.querySelectorAll("#product-sort").length, 1);

    const sort = document.getElementById("product-sort");
    sort.value = "price-desc";
    sort.dispatchEvent(new window.Event("change"));
    await waitFor(() => calls.length >= 5 && !list.hasAttribute("aria-busy"));
    assert.equal(new URL(calls[4], "https://memoria.test").searchParams.get("sort"), "price_desc");
    assert.deepEqual(Array.from(window.getCart(), ({ productId }) => productId), [5]);
    assert.equal(JSON.parse(window.localStorage.getItem("memoria_cart"))[0].productId, 5);

    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

// Kịch bản "product detail uses API options and keeps surcharge price after cart reload": xác nhận hành vi frontend/API và các trường hợp lỗi hoặc dữ liệu không hợp lệ.
test("product detail uses API options and keeps surcharge price after cart reload", async () => {
  const cartWrites = [];
  const fetchImpl = async (url, request) => {
    if (url === "/api/cart/items" && request?.method === "POST") {
      cartWrites.push(JSON.parse(request.body));
      return { ok: false, status: 401 };
    }
    if (String(url).endsWith("/api/products/5")) {
      return response(envelopeProduct);
    }

    if (String(url).startsWith("/api/products")) {
      return response([envelopeProduct]);
    }

    throw new Error(`Unexpected API URL: ${url}`);
  };

  const first = await openPage("product-detail.html", fetchImpl, "?id=5");
  let stored;

  try {
    const { window, document } = first;

    await waitFor(
      () =>
        document.getElementById("product-title").textContent ===
        envelopeProduct.name,
    );

    const choice = document.querySelector(
      '#detail-choices select[data-option-label="Phong bì"]',
    );

    assert.ok(choice);

    choice.value = "Thêm phong bì giấy kraft";
    choice.dispatchEvent(new window.Event("change", { bubbles: true }));

    assert.match(document.querySelector(".product-price").textContent, /74\.000/);

    document.getElementById("detail-add-to-cart").click();
    await waitFor(() => window.getCart().length === 1);

    const cart = window.getCart();

    assert.equal(cart.length, 1);
    assert.equal(cart[0].price, 74000);
    assert.deepEqual(cartWrites, [{
      product_id: 5, quantity: 1, options: { envelope: "CARD_ENVELOPE_KRAFT" }, personal_note: "",
    }]);

    // Kiểm tra lựa chọn đã cũ hoặc bị sửa được báo lỗi, tránh tính nhầm theo giá gốc.
    assert.equal(
      window.MemoriaCart.addToCart(5, 1, {
        options: { "Phong bì": "Giá trị không tồn tại" },
      }),
      false,
    );

    assert.equal(window.getCart().length, 1);

    stored = cart;

    assert.deepEqual(first.errors, []);
  } finally {
    first.close();
  }

  const second = await openPage(
    "product-detail.html",
    fetchImpl,
    "?id=5",
    stored,
  );

  try {
    await waitFor(
      () =>
        second.document.getElementById("product-title").textContent ===
        envelopeProduct.name,
    );

    assert.equal(second.window.getCart()[0].price, 74000);
    assert.deepEqual(second.errors, []);
  } finally {
    second.close();
  }

  const tampered = [
    {
      ...stored[0],
      options: { "Phong bì": "Giá trị không tồn tại" },
    },
  ];

  const third = await openPage(
    "product-detail.html",
    fetchImpl,
    "?id=5",
    tampered,
  );

  try {
    await waitFor(
      () =>
        third.document.getElementById("product-title").textContent ===
        envelopeProduct.name,
    );

    assert.equal(third.window.getCart().length, 0);
    assert.deepEqual(third.errors, []);
  } finally {
    third.close();
  }
});

// Kịch bản "studio selection loads supported products and photo rules from the product API": xác nhận hành vi frontend/API và các trường hợp lỗi hoặc dữ liệu không hợp lệ.
test("studio selection loads supported products and photo rules from the product API", async () => {
  const calls = [];
  const products = [
    {
      id: 1,
      name: "Photostrip từ API",
      price: 89000,
      category: "photostrip",
      image: "/photostrip-api.webp",
      filterAttributes: { sizes: ["5 × 15 cm"], materials: [], styles: [] },
    },
    {
      id: 5,
      name: "Thiệp từ API",
      price: 69000,
      category: "cards",
      image: "/card-api.webp",
      filterAttributes: { sizes: ["A5"], materials: [], styles: [] },
    },
  ];
  const details = new Map([
    [1, { ...products[0], photoUploadGroups: [{ count: 3, layout: "strip-3", physicalSize: "5x15cm" }], studioTemplates: [{ componentNo: 1, templateCode: "TPL-PS-01" }], options: [] }],
    [5, { ...products[1], photoUploadGroups: [{ count: 1, layout: "single", physicalSize: "A5" }], studioTemplates: [{ componentNo: 1, templateCode: "TPL-CD-01" }], options: [{ code: "CARD_ENVELOPE_NONE", group: "envelope", optionLabel: "Phong bì", label: "Không thêm phong bì", surcharge: 0 }] }],
  ]);
  const page = await openPage("studio-select.html", async (url) => {
    const value = String(url);
    calls.push(value);
    if (value === "/api/products") return response(products);
    const match = value.match(/\/api\/products\/(\d+)$/);
    if (match) return response(details.get(Number(match[1])));
    throw new Error(`Unexpected API URL: ${value}`);
  });

  try {
    const { document } = page;
    await waitFor(() => document.querySelectorAll(".studio-product-card").length === 2);
    assert.equal(document.querySelector(".studio-product-card h3").textContent, "Photostrip từ API");
    assert.match(document.querySelector(".studio-product-card__spec").textContent, /5 × 15 cm/);
    assert.match(document.querySelector(".studio-product-card__spec").textContent, /3 ô ảnh/);
    assert.ok(calls.includes("/api/products"));
    assert.ok(calls.includes("/api/products/1"));
    assert.ok(calls.includes("/api/products/5"));
    assert.deepEqual(page.errors, []);
  } finally {
    page.close();
  }
});

// Kịch bản "studio selection reports product API errors and empty catalogs without a hardcoded fallback": xác nhận hành vi frontend/API và các trường hợp lỗi hoặc dữ liệu không hợp lệ.
test("studio selection reports product API errors and empty catalogs without a hardcoded fallback", async () => {
  const failed = await openPage("studio-select.html", async () => ({
    ok: false,
    status: 503,
    json: async () => ({ success: false, error: { message: "Catalog unavailable" } }),
  }));
  try {
    await waitFor(() => !failed.document.querySelector("#studio-product-list").hasAttribute("aria-busy"));
    assert.equal(failed.document.querySelectorAll(".studio-product-card").length, 0);
    assert.match(failed.document.querySelector("#studio-select-error").textContent, /Catalog unavailable/);
    assert.equal(failed.document.querySelector("#continue-photobooth").getAttribute("aria-disabled"), "true");
  } finally {
    failed.close();
  }

  const empty = await openPage("studio-select.html", async () => response([]));
  try {
    await waitFor(() => !empty.document.querySelector("#studio-product-list").hasAttribute("aria-busy"));
    assert.equal(empty.document.querySelectorAll(".studio-product-card").length, 0);
    assert.match(empty.document.querySelector("#studio-select-error").textContent, /chưa có sản phẩm/);
  } finally {
    empty.close();
  }
});
