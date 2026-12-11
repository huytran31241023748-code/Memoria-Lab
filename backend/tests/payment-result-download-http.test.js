// Vũ Huy · review cuối GĐ3: kiểm tra đường dẫn tải thành phẩm do khối kết quả thanh toán sinh ra
// có tương thích với route THẬT GET /api/designs/:designId/assets/:versionId/print (Vanh/Yến) không.
// Chạy app Express thật (createApp) trên cổng ngẫu nhiên; chỉ giả lập tra phiên đăng nhập và tầng service thiết kế
// (không SQL, không kho file). Không sửa module của Vanh/Yến/Quang.
const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const path = require("node:path");
const { once } = require("node:events");
const { Readable } = require("node:stream");
const { pathToFileURL } = require("node:url");
const { createApp } = require("../src/app");
const { AppError } = require("../src/utils/app-error");
const sessions = require("../src/services/auth/session-manager");
const designService = require("../src/services/designs/persistence.service");

const modulePath = pathToFileURL(path.resolve(__dirname, "../../js/payment-result/index.js")).href;
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const TOKEN = crypto.randomBytes(32).toString("base64url");
const COOKIE = `memoria_session_dev=${TOKEN}`;
const savedEnv = {};
let server;
let base;

// Kết quả service theo design_id, đúng mã lỗi service thật trả (persistence.service.js getDesignAsset).
const OUTCOME = {
  11: "ready",
  31: "ready",
  32: () => new AppError(404, "DESIGN_FILE_NOT_FOUND", "Không tìm thấy file thiết kế."),
  71: () => new AppError(409, "DESIGN_QR_PRINT_NOT_READY", "Bản in có QR chưa được xác nhận sẵn sàng."),
  90: () => new AppError(403, "DESIGN_DOWNLOAD_NOT_PAID", "Chỉ tải ảnh thành phẩm của phiên bản đã thanh toán."),
  91: () => new AppError(404, "DESIGN_VERSION_NOT_FOUND", "Không tìm thấy phiên bản thiết kế."),
};

beforeEach(async () => {
  for (const [key, value] of Object.entries({ APP_BASE_URL: "http://localhost:3000/", NODE_ENV: "test" })) {
    savedEnv[key] = process.env[key];
    process.env[key] = value;
  }
  mock.method(console, "error", () => {});
  mock.method(sessions, "resolve", async (token) => (token === TOKEN ? { user: { id: 5, role: "customer" } } : null));
  mock.method(designService, "getDesignAsset", async ({ user, params }) => {
    assert.equal(user.id, 5, "service nhận đúng người dùng của phiên");
    assert.equal(params.kind, "print");
    const outcome = OUTCOME[params.designId];
    if (outcome === "ready") return { body: Readable.from([PNG]), contentLength: PNG.length, mimeType: "image/png" };
    throw outcome();
  });
  server = createApp({ serveFrontend: false }).listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  mock.restoreAll();
  for (const key of Object.keys(savedEnv)) {
    if (savedEnv[key] === undefined) delete process.env[key]; else process.env[key] = savedEnv[key];
  }
});

test("HEAD và GET trên route thật trả cùng mã: 200 sẵn sàng; 404/409/403 chưa sẵn sàng hoặc không có quyền", async () => {
  const { listFinalAssets } = await import(modulePath);
  const order = {
    items: [
      { order_item_id: 1, product_id: 2, product_name: "Photostrip", design_id: 11, version_id: 21, components: [] },
      { order_item_id: 2, product_id: 8, product_name: "Combo", components: [
        { component_no: 1, design_id: 31, version_id: 41 }, { component_no: 2, design_id: 32, version_id: 42 }] },
      { order_item_id: 3, product_id: 7, product_name: "QR", design_id: 71, version_id: 81, components: [] },
      { order_item_id: 4, product_id: 3, product_name: "Đơn chưa trả", design_id: 90, version_id: 1, components: [] },
      { order_item_id: 5, product_id: 3, product_name: "Không phải của tôi", design_id: 91, version_id: 1, components: [] },
    ],
  };
  const expected = { 11: 200, 31: 200, 32: 404, 71: 409, 90: 403, 91: 404 };
  for (const asset of listFinalAssets(order)) {
    const designId = Number(asset.url.split("/")[3]);
    const head = await fetch(base + asset.url, { method: "HEAD", headers: { cookie: COOKIE } });
    const get = await fetch(base + asset.url, { headers: { cookie: COOKIE } });
    assert.equal(head.status, expected[designId], `HEAD ${asset.url}`);
    assert.equal(get.status, head.status, `GET ${asset.url} cùng mã với HEAD`);
    if (head.status === 200) {
      assert.equal(head.headers.get("content-type"), "image/png");
      assert.equal((await head.arrayBuffer()).byteLength, 0, "HEAD không có thân");
      assert.deepEqual(Buffer.from(await get.arrayBuffer()), PNG, "GET trả đúng file");
      assert.match(get.headers.get("cache-control"), /no-store/);
    } else {
      await get.arrayBuffer();
    }
  }
});

test("Không có phiên đăng nhập: HEAD và GET đều 401, khối kết quả coi là chưa sẵn sàng", async () => {
  const head = await fetch(`${base}/api/designs/11/assets/21/print`, { method: "HEAD" });
  const get = await fetch(`${base}/api/designs/11/assets/21/print`);
  assert.equal(head.status, 401);
  assert.equal(get.status, 401);
  assert.equal(designService.getDesignAsset.mock.callCount(), 0, "không gọi service khi chưa đăng nhập");
});

test("Khối kết quả dùng kết quả HEAD thật: chỉ hiện link cho file 200, còn lại 'Đang chuẩn bị ảnh thành phẩm'", async () => {
  const { JSDOM } = require("jsdom");
  const { mountPaymentResult } = await import(modulePath);
  const dom = new JSDOM('<section id="box"></section>', { url: "https://shop.example/order-result.html?vnp_TxnRef=ML1T1" });
  const box = dom.window.document.querySelector("#box");
  const request = async (resource) => {
    if (resource.startsWith("payments/vnpay/return")) {
      return { data: { order_id: 1, order_code: "ML1", amount: 300000, order_total: 300000, display_status: "paid_verified" } };
    }
    return { data: { order_id: 1, payment_method: "VNPAY", payment_status: "paid", order_status: "approved", items: [
      { order_item_id: 2, product_id: 8, product_name: "Combo", components: [
        { component_no: 1, design_id: 31, version_id: 41 }, { component_no: 2, design_id: 32, version_id: 42 }] },
      { order_item_id: 3, product_id: 7, product_name: "QR", design_id: 71, version_id: 81, memory_id: 9, components: [] },
    ] } };
  };
  const probeAsset = async (url) => (await fetch(base + url, { method: "HEAD", headers: { cookie: COOKIE } })).ok;
  await mountPaymentResult(box, dom.window.location, { request, probeAsset, maxAutoChecks: 0 });
  const links = [...box.querySelectorAll("a[download]")].map((a) => a.getAttribute("href"));
  assert.deepEqual(links, ["/api/designs/31/assets/41/print"]);
  assert.match(box.textContent, /Combo — thành phần 2: Đang chuẩn bị ảnh thành phẩm/);
  assert.match(box.textContent, /QR: Đang chuẩn bị ảnh thành phẩm/);
  dom.window.close();
});
