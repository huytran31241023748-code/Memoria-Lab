// Kiểm thử quản trị sản phẩm từ validator/service/model tới giao diện: tạo nháp, sửa, ảnh R2, trạng thái, lọc và điều hướng.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");
const validator = require("../src/validators/products/management.validator");
const service = require("../src/services/products/management.service");
const model = require("../src/models/products/management.model");
const media = require("../src/controllers/products/media.controller");
const storage = require("../src/services/uploads/r2-storage.service");

const newProduct = {
  request_id: "7ee17cb8-5aac-4c20-b3b5-a4ad8b67e568",
  name: " Thiệp ảnh ",
  category_code: "cards",
  base_price: "79000",
  description: "Thiệp in ảnh",
  images: ["/images/products/product-02.jpg", "https://example.com/gallery.webp"],
};

// Kịch bản "Tạo sản phẩm kiểm tra dữ liệu rồi chuyển cho SQL với trạng thái bản nháp do server quyết định": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Tạo sản phẩm kiểm tra dữ liệu rồi chuyển cho SQL với trạng thái bản nháp do server quyết định", async (t) => {
  const save = t.mock.method(model, "create", async () => ({ product_id: 9, name: "Thiệp ảnh", is_active: false }));
  assert.deepEqual(await service.createProduct({ body: { ...newProduct, is_active: true } }),
    { product_id: 9, name: "Thiệp ảnh", is_active: false });
  assert.deepEqual(save.mock.calls[0].arguments[0], {
    requestId: newProduct.request_id, name: "Thiệp ảnh", category: "cards", price: 79000,
    description: "Thiệp in ảnh", images: ["images/products/product-02.jpg", "https://example.com/gallery.webp"],
  });
  for (const changes of [{ name: " " }, { base_price: "12.50" }, { category_code: "qr" },
    { request_id: "invalid" }, { images: ["//example.com/a.jpg"] }, { images: ["images/a/../../admin.html"] }]) {
    await assert.rejects(service.createProduct({ body: { ...newProduct, ...changes } }), { status: 400 });
  }
  assert.equal(save.mock.callCount(), 1);
});

// Kịch bản "Cập nhật kiểm tra phiên bản, bảo toàn thành phần SKU đang bán và chặn mở bán bản nháp": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Cập nhật kiểm tra phiên bản, bảo toàn thành phần SKU đang bán và chặn mở bán bản nháp", async (t) => {
  const read = t.mock.method(model, "quickView", async (id) => ({
    product_id: id, is_active: false, images: [], components: [{ component_no: 1, name: "Ảnh chính" }],
  }));
  const save = t.mock.method(model, "update", async () => ({ product_id: 7 }));
  const body = {
    name: "Dải ảnh", category_code: "photostrip", base_price: "119000", description: "",
    updated_at: null, is_active: true, components: [{ component_no: 1, name: "Ảnh mặt trước" }],
  };
  assert.deepEqual(await service.updateProduct({ params: { productId: "7" }, body }), { product_id: 7 });
  assert.deepEqual(save.mock.calls[0].arguments[0].components, [{ component_no: 1, name: "Ảnh mặt trước" }]);
  await assert.rejects(service.updateProduct({ params: { productId: "7" }, body: { ...body, components: [] } }), { status: 409 });
  await assert.rejects(service.updateProduct({ params: { productId: "9" }, body }), { status: 409 });
  await assert.rejects(service.updateProduct({ params: { productId: "7" }, body: { ...body, updated_at: "yesterday" } }), { status: 400 });
  assert.equal(save.mock.callCount(), 1);
  assert.ok(read.mock.callCount() >= 1);
});

// Kịch bản "Ảnh Admin dùng đúng MIME và chỉ đi vào vùng ảnh danh mục trong R2": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Ảnh Admin dùng đúng MIME và chỉ đi vào vùng ảnh danh mục trong R2", async (t) => {
  t.mock.method(model, "quickView", async () => ({ product_id: 7 }));
  const put = t.mock.method(storage, "putObject", async () => {});
  const buffer = readFileSync(join(__dirname, "../../images/products/gallery/photostrip-overview.webp"));
  const upload = (type) => media.uploadProductImage({ body: buffer, params: { productId: "7" }, get: () => type }, {
    json({ data }) { assert.match(data.image_path, /^\/api\/products\/media\/[0-9a-f]{64}\.webp$/); },
  });
  await assert.rejects(upload("image/png"), { status: 415 });
  await upload("image/webp");
  assert.equal(put.mock.callCount(), 1);
  assert.match(put.mock.calls[0].arguments[0].storageKey, /^catalog\/products\/[0-9a-f]{64}\.webp$/);
  await assert.rejects(media.readProductImage({ params: { file: "../source/test.webp" } }), { status: 404 });
});

// Kịch bản "Xem nhanh đọc được sản phẩm ngừng bán và kiểm tra mã SQL trước khi truy vấn": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Xem nhanh đọc được sản phẩm ngừng bán và kiểm tra mã SQL trước khi truy vấn", async (t) => {
  const row = { product_id: 7, is_active: false, images: [], components: [] };
  const read = t.mock.method(model, "quickView", async () => row);
  assert.deepEqual(await service.readAdminProduct({ params: { productId: "7" } }), row);
  assert.equal(read.mock.calls[0].arguments[0], 7);
  await assert.rejects(service.readAdminProduct({ params: { productId: "2147483648" } }), { status: 400 });
  assert.equal(read.mock.callCount(), 1);
});

// Kịch bản "Ngừng kinh doanh lặp lại giữ trạng thái và trả 404 với mã không tồn tại": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Ngừng kinh doanh lặp lại giữ trạng thái và trả 404 với mã không tồn tại", async (t) => {
  const archive = t.mock.method(model, "archive", async (id) => {
    if (id !== 7) return null;
    return { product_id: id, is_active: false, changed: archive.mock.callCount() === 0 };
  });
  const command = { params: { productId: "7" } };
  assert.equal((await service.archiveProduct(command)).changed, true);
  assert.equal((await service.archiveProduct(command)).changed, false);
  await assert.rejects(service.archiveProduct({ params: { productId: "100" } }), { status: 404 });
});

// Kịch bản "Admin có thể xóa khỏi danh mục rồi khôi phục mà sản phẩm vẫn dừng bán": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Admin có thể xóa khỏi danh mục rồi khôi phục mà sản phẩm vẫn dừng bán", async (t) => {
  const change = t.mock.method(model, "setRemoval", async ({ productId, remove }) => ({
    product_id: productId, is_removed: remove, is_active: false, changed: true,
  }));
  const params = { productId: "7" };
  const removed = await service.setRemoval({ params, body: { remove: true } });
  assert.equal(removed.is_removed, true);
  const restored = await service.setRemoval({ params, body: { remove: false } });
  assert.equal(restored.is_removed, false);
  assert.equal(restored.is_active, false);
  assert.equal(validator.listAdminProducts({ query: { status: "removed" } }).isRemoved, true);
  await assert.rejects(service.setRemoval({ params, body: { remove: "false" } }), { status: 400 });
  assert.equal(change.mock.callCount(), 2);
});

// Kịch bản "Admin lọc theo mã, trạng thái và danh mục thực": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Admin lọc theo mã, trạng thái và danh mục thực", () => {
  assert.throws(() => validator.listAdminProducts({ query: { category: "unsupported" } }), { status: 400 });
  assert.throws(() => validator.listAdminProducts({ query: { page: "0" } }), { status: 400 });
  assert.deepEqual(validator.listAdminProducts({ query: { search: " sp7 ", status: "hidden", category: "photostrip" } }),
    { search: "sp7", isActive: false, isRemoved: false, category: "photostrip", page: 1, sort: "product_id", hasQr: null });
});

// Kịch bản "Khoảng thống kê dùng ngày UTC với đầu cuối loại trừ": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Khoảng thống kê dùng ngày UTC với đầu cuối loại trừ", () => {
  const period = validator.summary({ query: { from: "2026-12-01", to: "2026-12-12" } });
  assert.equal(period.from.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(period.to.toISOString(), "2026-12-13T00:00:00.000Z");
  assert.throws(() => validator.summary({ query: { from: "2026-02-30", to: "2026-03-01" } }), { status: 400 });
});

// Kịch bản "Danh sách phản ánh SQL cập nhật, áp dụng bộ lọc QR và xử lý kết quả rỗng": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Danh sách phản ánh SQL cập nhật, áp dụng bộ lọc QR và xử lý kết quả rỗng", async (t) => {
  const root = join(__dirname, "../..");
  const dom = new JSDOM(readFileSync(join(root, "admin.html"), "utf8"), {
    url: "http://localhost/admin.html#products",
  });
  t.after(() => dom.window.close());
  const { document, Event } = dom.window;
  const panel = document.querySelector('[data-admin-panel="products"]');
  panel.hidden = false;
  const { manageAdminProducts } = await import(pathToFileURL(join(root, "js/admin/products.js")));
  const requests = [];
  manageAdminProducts(panel.querySelector("#admin-products-content"), (resource, options) => (
    new Promise((resolve) => requests.push({ resource, signal: options.signal, resolve }))
  ));
  const toggle = panel.querySelector("[data-product-filter-toggle]");
  const filters = panel.querySelector("#admin-products-filters");
  toggle.click();
  filters.elements.has_qr.value = "true";
  filters.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  assert.equal(requests[0].signal.aborted, true);
  assert.match(requests[1].resource, /has_qr=true/);
  requests[1].resolve({ data: { page_size: 8, total: 1, items: [{
    product_id: 7, name: "Dải ảnh + QR", category_code: "photostrip", base_price: 119000,
    component_count: 1, is_active: true,
  }] } });
  requests[0].resolve({ data: { page_size: 8, total: 0, items: [] } });
  await new Promise(setImmediate);
  assert.match(panel.querySelector("[data-product-rows]").textContent, /Dải ảnh \+ QR.*SP7/);
  assert.match(panel.querySelector("[data-product-count]").textContent, /1–1 \/ 1/);
  panel.querySelector(".admin-products-chip").click();
  requests[2].resolve({ data: { page_size: 8, total: 0, items: [] } });
  await new Promise(setImmediate);
  assert.equal(panel.querySelector("[data-product-notice]").textContent, "Danh mục chưa có sản phẩm.");
});

// Kịch bản "Xem nhanh xử lý lỗi, tải lại và thiếu ảnh. Ngừng bán chỉ ghi sau xác nhận": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Xem nhanh xử lý lỗi, tải lại và thiếu ảnh. Ngừng bán chỉ ghi sau xác nhận", async (t) => {
  const root = join(__dirname, "../..");
  const dom = new JSDOM(readFileSync(join(root, "admin.html"), "utf8"), {
    url: "http://localhost/admin.html#products",
  });
  t.after(() => dom.window.close());
  const { document, Event } = dom.window;
  const panel = document.querySelector('[data-admin-panel="products"]');
  panel.hidden = false;
  const find = (name) => panel.querySelector(`[data-product-${name}]`);
  for (const dialog of panel.querySelectorAll("dialog")) {
    dialog.showModal ??= () => { dialog.open = true; };
    dialog.close ??= () => { dialog.open = false; dialog.dispatchEvent(new Event("close")); };
  }
  const product = { product_id: 7, name: "Dải ảnh + QR", is_active: true, category_code: "photostrip", base_price: 119000, component_count: 1,
    images: [], components: [{ name: "Dải ảnh" }], description: "Ảnh kỷ niệm" };
  const tick = () => new Promise(setImmediate);
  const setRequest = (path, { method } = {}) => {
    if (method === "PATCH") {
      product.is_active = false;
      writes++;
      return Promise.resolve({ data: { product_id: 7, is_active: false, changed: true } });
    }
    if (path.endsWith("/quick-view")) return new Promise((resolve, reject) => { quick = { resolve, reject }; });
    return Promise.resolve({ data: { items: [{ ...product }], total: 1, page_size: 8 } });
  };
  let quick;
  let writes = 0;
  const { manageAdminProducts } = await import(pathToFileURL(join(root, "js/admin/products.js")));
  manageAdminProducts(panel.querySelector("#admin-products-content"), setRequest);
  await tick();
  assert.equal(panel.querySelector('a[aria-label^="Chỉnh sửa"]').getAttribute("href"), "#products/7/edit");
  assert.equal(panel.querySelector(".admin-products-name-link").getAttribute("href"), "#products/7");
  assert.ok(panel.querySelector("[data-quick-product-id] svg"));
  panel.querySelector("[data-quick-product-id]").click();
  assert.equal(find("quick-loading").hidden, false);
  quick.reject(new Error("Network error"));
  await tick();
  assert.equal(find("quick-error").hidden, false);
  find("quick-retry").click();
  quick.resolve({ data: { ...product } });
  await tick();
  assert.equal(find("quick-content").hidden, false);
  assert.equal(find("no-image").hidden, false);
  find("quick-stop").click();
  assert.equal(find("confirm").open, true);
  find("confirm-cancel").click();
  assert.equal(writes, 0);
  assert.equal(find("quick").open, true);
  find("quick-stop").click();
  find("confirm").querySelector("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await tick();
  assert.equal(writes, 1);
  assert.equal(find("quick").open, false);
  assert.match(find("toast-text").textContent, /Đã ngừng kinh doanh/);
  assert.match(find("rows").textContent, /Ngừng kinh doanh/);
  panel.querySelector("[data-quick-product-id]").click();
  quick.resolve({ data: { ...product } });
  await tick();
  assert.equal(find("selling-warning").hidden, false);
  assert.equal(find("quick-stop").hidden, true);
});

// Kịch bản "Form thêm từ danh sách gửi dữ liệu, giữ mã khi thử lại và đưa bản nháp vừa lưu vào kết quả": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Form thêm từ danh sách gửi dữ liệu, giữ mã khi thử lại và đưa bản nháp vừa lưu vào kết quả", async (t) => {
  const root = join(__dirname, "../..");
  const dom = new JSDOM(readFileSync(join(root, "admin.html"), "utf8"), { url: "http://localhost/admin.html#products" });
  t.after(() => dom.window.close());
  const { document, Event } = dom.window;
  const panel = document.querySelector('[data-admin-panel="products"]');
  panel.hidden = false;
  const dialog = panel.querySelector("[data-product-create]");
  dialog.showModal ??= () => { dialog.open = true; };
  dialog.close ??= () => { dialog.open = false; };
  const form = dialog.querySelector("form");
  const writes = [];
  let query;
  const product = { product_id: 9, name: "Thiệp ảnh", is_active: false, is_draft: true, category_code: "cards",
    base_price: 79000, component_count: 0, updated_at: "2026-12-12T10:30:00.000Z" };
  const { manageAdminProducts } = await import(pathToFileURL(join(root, "js/admin/products.js")));
  manageAdminProducts(panel.querySelector("#admin-products-content"), async (resource, options) => {
    if (options.method === "POST") {
      writes.push([resource, JSON.parse(options.body)]);
      if (writes.length === 1) throw new Error("Network error");
      return { data: { ...product, created: true } };
    }
    query = resource;
    const items = writes.length > 1 ? [product] : [];
    return { data: { page_size: 8, total: items.length, items } };
  });
  panel.querySelector("[data-product-create-open]").click();
  assert.equal(dialog.open, true);
  form.elements.name.value = "Thiệp ảnh";
  form.elements.category_code.value = "cards";
  form.elements.base_price.value = "79000";
  form.elements.images.value = "/images/products/product-02.jpg\n\n";
  const submit = () => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  submit();
  await new Promise(setImmediate);
  assert.equal(dialog.open, true);
  assert.equal(form.querySelector("[data-product-create-error]").hidden, false);
  submit();
  await new Promise(setImmediate);
  assert.deepEqual(writes[0], writes[1]);
  assert.deepEqual(writes[0][1].images, ["/images/products/product-02.jpg"]);
  assert.equal(dialog.open, false);
  assert.match(query, /search=SP9/);
  assert.match(panel.querySelector("[data-product-rows]").textContent, /Bản nháp/);
  assert.match(panel.querySelector("[data-product-toast-text]").textContent, /Đã thêm Thiệp ảnh/);
});

// Kịch bản "Danh sách, xem và sửa giữ chung mã sản phẩm và bộ lọc khi quay lại": xác nhận hành vi chính, kết quả mong đợi và trường hợp lỗi/biên của luồng.
test("Danh sách, xem và sửa giữ chung mã sản phẩm và bộ lọc khi quay lại", async (t) => {
  const root = join(__dirname, "../..");
  const dom = new JSDOM(readFileSync(join(root, "admin.html"), "utf8"), { url: "http://localhost/admin.html#products" });
  t.after(() => dom.window.close());
  const { document, Event } = dom.window;
  dom.window.matchMedia = () => Object.assign(new dom.window.EventTarget(), { matches: false });
  const { mountAdminShell } = await import(pathToFileURL(join(root, "js/admin/shell.js")));
  const { manageAdminProducts } = await import(pathToFileURL(join(root, "js/admin/products.js")));
  const tick = () => new Promise(setImmediate);
  const hashChange = () => new Promise((resolve) => dom.window.addEventListener("hashchange", resolve, { once: true }));
  async function go(hash) {
    const loaded = hashChange();
    dom.window.location.hash = hash;
    await loaded;
    await tick();
  }
  const product = {
    product_id: 7, name: "Dải ảnh QR", category_code: "photostrip", is_active: true, base_price: 119000,
    updated_at: null, component_count: 1, description: "Dải ảnh kỷ niệm", images: [],
    components: [{ component_no: 1, name: "Ảnh chính", min_photos: 3, max_photos: 3, has_qr: true }],
  };
  const writes = [];
  mountAdminShell(document);
  manageAdminProducts(document.querySelector("#admin-products-content"), async (resource, options) => {
    if (options.method === "PUT") {
      writes.push([resource, JSON.parse(options.body)]);
      product.name = writes.at(-1)[1].name;
      return { data: { product_id: 7 } };
    }
    if (resource === "admin/products/7") return { data: { ...product } };
    return { data: { items: [{ ...product }], total: 1, page_size: 8 } };
  });
  await tick();
  const search = document.querySelector('[name="search"]');
  search.value = "SP7";
  await go(document.querySelector(".admin-products-name-link").hash);
  assert.equal(document.querySelector("[data-detail-read]").hidden, false);
  assert.equal(document.querySelector(".admin-products-toolbar").hidden, true);
  assert.equal(document.querySelector("[data-admin-link=products]").getAttribute("aria-current"), "page");
  await go(document.querySelector("[data-detail-edit]").hash);
  const form = document.querySelector("[data-detail-form]");
  assert.equal(form.hidden, false);
  assert.equal(form.elements.name.value, product.name);
  form.elements.name.value = "Dải ảnh QR mới";
  const back = hashChange();
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await back;
  await tick();
  assert.equal(writes[0][0], "admin/products/7");
  assert.equal(writes[0][1].updated_at, null);
  assert.equal(writes[0][1].components, undefined);
  assert.match(document.querySelector("[data-detail-notice]").textContent, /Đã lưu/);
  assert.equal(document.querySelector("#admin-product-detail-title").textContent, "Dải ảnh QR mới");
  await go("#products");
  assert.equal(search.value, "SP7");
  assert.equal(document.querySelector("[data-product-detail]").hidden, true);
  assert.match(document.querySelector("[data-product-rows]").textContent, /Dải ảnh QR mới/);
});
