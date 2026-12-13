// Vũ Huy: kiểm thử điểm nối hai màn Admin Thanh toán/Vận chuyển trong admin.html thật,
// chạy cùng js/admin/shell.js của khung Admin. API giả lập trong bộ nhớ (mock), không gọi backend thật.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");

const root = path.resolve(__dirname, "../..");
const html = fs.readFileSync(path.join(root, "admin.html"), "utf8");
const url = (file) => pathToFileURL(path.join(root, file)).href;
const tick = () => new Promise((resolve) => setImmediate(resolve));
const count = (needle) => html.split(needle).length - 1;

test("admin.html: nạp đúng một lần CSS và hai module của Vũ Huy, sau shell.js, tệp tham chiếu tồn tại", () => {
  assert.equal(count('href="./css/admin-payments-shipping.css"'), 1);
  assert.equal(count('<script type="module" src="./js/admin/payments.js"></script>'), 1);
  assert.equal(count('<script type="module" src="./js/admin/shipping.js"></script>'), 1);
  const head = html.slice(0, html.indexOf("</head>"));
  assert.ok(head.includes("admin-payments-shipping.css"), "CSS nằm trong <head>");
  const shell = html.indexOf("js/admin/shell.js");
  assert.ok(shell > 0 && shell < html.indexOf("js/admin/payments.js") && shell < html.indexOf("js/admin/shipping.js"));
  for (const file of ["css/admin-payments-shipping.css", "js/admin/payments.js", "js/admin/shipping.js", "js/admin/payment-shipping-common.js"]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  const doc = new JSDOM(html).window.document;
  for (const page of ["payments", "shipping"]) {
    assert.equal(doc.querySelectorAll(`[data-admin-link="${page}"]`).length, 1, `menu ${page}`);
    assert.equal(doc.querySelectorAll(`[data-admin-panel="${page}"]`).length, 1, `panel ${page}`);
    assert.equal(doc.querySelectorAll(`[data-admin-panel="${page}"] #admin-${page}-content`).length, 1, `content ${page}`);
  }
});

async function openAdmin(t, hash) {
  const dom = new JSDOM(html, { url: `https://memoria.test/admin.html${hash}` });
  t.after(() => dom.window.close());
  const media = new dom.window.EventTarget();
  media.matches = false;
  dom.window.matchMedia = () => media;
  const previousWindow = globalThis.window;
  globalThis.window = dom.window;
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow; });
  const doc = dom.window.document;
  const calls = [];
  const request = async (resource) => {
    calls.push(resource.split("?")[0]);
    return { data: { items: [], page: 1, page_size: 20, total: 0, total_pages: 1 } };
  };
  // Thứ tự như admin.html: shell.js khởi tạo trước, sau đó payments.js và shipping.js.
  const { mountAdminShell } = await import(url("js/admin/shell.js"));
  const { loadAdminPayments } = await import(url("js/admin/payments.js"));
  const { manageAdminShipping } = await import(url("js/admin/shipping.js"));
  mountAdminShell(doc);
  const mount = () => {
    loadAdminPayments(doc.querySelector("#admin-payments-content"), { request });
    manageAdminShipping(doc.querySelector("#admin-shipping-content"), { request });
  };
  mount();
  await tick();
  const go = async (page) => {
    dom.window.location.hash = `#${page}`; // jsdom tự phát hashchange như trình duyệt
    await tick(); await tick();
  };
  return { doc, calls, go, mount };
}

test("admin.html + shell.js: chỉ tải màn đang mở, mở lại thì làm mới, không khởi tạo trùng", async (t) => {
  const { doc, calls, go, mount } = await openAdmin(t, "#vouchers");
  assert.deepEqual(calls, [], "panel Thanh toán/Vận chuyển đang ẩn thì không gọi API");
  assert.equal(doc.querySelectorAll("#admin-payments-content [data-pay-table]").length, 1, "giao diện đã gắn, chưa tải dữ liệu");

  await go("payments");
  assert.deepEqual(calls, ["payments/admin"]);
  assert.equal(doc.querySelectorAll("#admin-payments-content [data-pay-table]").length, 1);

  await go("shipping");
  assert.deepEqual(calls, ["payments/admin", "shipping/admin"]);

  await go("orders");
  await go("dashboard");
  assert.equal(calls.length, 2, "chuyển sang panel khác không gọi API Thanh toán/Vận chuyển");

  await go("payments");
  assert.deepEqual(calls.slice(2), ["payments/admin"], "quay lại panel thì đọc lại dữ liệu");

  mount(); // nạp module lần hai (ví dụ script bị chèn lặp) không gắn thêm giao diện hay listener
  await go("shipping");
  assert.deepEqual(calls.slice(3), ["shipping/admin"]);
  assert.equal(doc.querySelectorAll("[data-pay-table]").length, 1);
  assert.equal(doc.querySelectorAll("[data-ship-form]").length, 1);
});

test("admin.html + shell.js: mở thẳng admin.html#shipping thì tải đúng một lần", async (t) => {
  const { calls } = await openAdmin(t, "#shipping");
  assert.deepEqual(calls, ["shipping/admin"]);
});

test("admin.html#payments loads once and survives category and promotion navigation", async t => {
  const {doc, calls, go} = await openAdmin(t, "#payments");
  assert.deepEqual(calls, ["payments/admin"]);
  for (const panel of ["categories", "promotions"]) {
    await go(panel);
    assert.equal(doc.querySelector('[data-admin-panel="'+panel+'"]').hidden, false);
  }
  await go("payments");
  assert.deepEqual(calls, ["payments/admin", "payments/admin"]);
});
