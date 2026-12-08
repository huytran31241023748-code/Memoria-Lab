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

test("markup sáu trang khớp snapshot giao diện đã rà soát", () => {
  for (const [file, expectedHash] of Object.entries(staticBaseline.pages)) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), "utf8"));
    const document = dom.window.document;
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
    window.eval(
      fs.readFileSync(path.join(root, source), "utf8") +
        `\n//# sourceURL=${source}`,
    );
  }
  await ready;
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


test("ảnh quá 10 MB bị từ chối, ảnh lỗi giải mã được gỡ và giải phóng URL", async () => {
  const page = await openPage("product-detail.html", "?id=7");
  try {
    const { window, document } = page;
    const input = document.querySelector(".photostrip-upload-slot input");
    const slot = input.closest(".photostrip-upload-slot");
    function choose(size) {
      Object.defineProperty(input, "files", { configurable: true, value: [{ name: "test.png", type: "image/png", size }] });
      input.dispatchEvent(new window.Event("change", { bubbles: true }));
    }
    choose(10 * 1024 * 1024 + 1);
    assert.equal(slot.querySelector("img").hidden, true);
    assert.match(document.querySelector(".photostrip-customizer__status").textContent, /10 MB/);
    assert.equal(page.revoked.length, 0);
    choose(10 * 1024 * 1024);
    assert.equal(slot.querySelector("img").hidden, false);
    slot.querySelector("img").dispatchEvent(new window.Event("error"));
    assert.equal(slot.querySelector("img").hidden, true);
    assert.deepEqual(page.revoked, ["blob:memoria-1"]);
    assert.match(document.querySelector(".photostrip-customizer__status").textContent, /Không đọc được ảnh/);
  } finally { page.close(); }
});

test("điểm nối checkout và Studio chưa kích hoạt không giả chức năng đã hoạt động", async () => {
  const cart = await openPage("cart.html");
  const detail = await openPage("product-detail.html", "?id=8");
  try {
    cart.window.addToCart(1, 1);
    assert.equal(cart.document.querySelector("#cart-checkout").disabled, true);
    assert.equal(cart.document.querySelector("#cart-content").hidden, false);
    const customize = detail.document.querySelector("#detail-customize");
    assert.equal(customize.disabled, true);
    assert.equal(customize.dataset.productId, "8");
    assert.match(detail.document.querySelector("#purchase-note").textContent, /đang được hoàn thiện/);
  } finally { cart.close(); detail.close(); }
});
