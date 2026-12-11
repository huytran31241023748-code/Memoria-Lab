// Kiểm thử giao diện màn Admin Thanh toán/Vận chuyển (Vũ Huy) bằng jsdom và API giả. Không gọi backend thật.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { JSDOM } = require("jsdom");

const paymentsUrl = pathToFileURL(path.resolve(__dirname, "../../js/admin/payments.js")).href;
const shippingUrl = pathToFileURL(path.resolve(__dirname, "../../js/admin/shipping.js")).href;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(id) {
  const dom = new JSDOM(`<div id="${id}"></div>`, { url: "https://shop.example/admin.html" });
  return dom.window.document.querySelector(`#${id}`);
}

test("Admin Thanh toán: hiển thị danh sách, lọc gửi đúng tham số, không có nút ghi nhận thanh toán", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setup("admin-payments-content");
  const calls = [];
  const request = async (resource, options = {}) => {
    calls.push([resource, options.method || "GET"]);
    if (resource.startsWith("payments/admin/")) {
      return { data: { order: { order_code: "ML1", payment_status: "paid", grand_total: 249000 }, attempts: [{ attempt_no: 1, txn_ref: "ML1301T1", status: "succeeded", amount: 249000, signature_valid: true, amount_matched: true }], events: [] } };
    }
    return { data: { items: [{ order_id: 1301, order_code: "ML1", recipient_name: "<b>Lan</b>", grand_total: 249000, payment_status: "paid", latest_attempt_status: "succeeded", latest_txn_ref: "ML1301T1", attempt_count: 1 }], page: 1, page_size: 20, total: 1, total_pages: 1 } };
  };
  await loadAdminPayments(root, { request });
  assert.equal(root.querySelectorAll("tbody tr").length, 1);
  assert.equal(root.querySelector("b"), null, "tên người nhận được hiển thị dạng chữ, không chèn HTML");
  root.querySelector("[name='payment_status']").value = "needs_review";
  root.querySelector("[data-pay-filters]").dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick();
  assert.match(calls.at(-1)[0], /payment_status=needs_review/);
  root.querySelector("tbody button").click();
  await tick();
  assert.match(root.querySelector("[data-pay-detail]").textContent, /ML1301T1/);
  assert.ok(calls.every(([, method]) => method === "GET"), "màn thanh toán chỉ gọi GET");
  assert.doesNotMatch(root.textContent, /Đánh dấu đã thanh toán|Xác nhận thanh toán/);
});

test("Admin Thanh toán: chưa đăng nhập Admin thì báo lỗi, ẩn bảng", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setup("admin-payments-content");
  await loadAdminPayments(root, { request: async () => { throw Object.assign(new Error("x"), { status: 401 }); } });
  assert.equal(root.querySelector("[data-pay-table]").hidden, true);
  assert.equal(root.querySelector("[data-pay-message]").getAttribute("role"), "alert");
});

test("Admin Vận chuyển: lưu khóa nút trong lúc gửi, gửi PATCH đúng đơn, tải lại danh sách sau khi lưu", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const calls = [];
  let release;
  let status = "ready_to_ship";
  const request = async (resource, options = {}) => {
    calls.push([resource, options.method || "GET", options.body]);
    if (options.method === "PATCH") {
      await new Promise((resolve) => { release = resolve; });
      status = "shipping";
      return { data: {} };
    }
    return { data: { items: [{ order_id: 1301, order_code: "ML1", status, order_status: "approved", payment_status: "paid", allowed_next_statuses: status === "ready_to_ship" ? ["shipping"] : ["delivered", "delivery_failed"] }], page: 1, page_size: 20, total: 1, total_pages: 1 } };
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "shipping";
  form.querySelector("[name='tracking_code']").value = "GHN123456";
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  const save = form.querySelector("[type='submit']");
  assert.equal(save.disabled, true, "nút Lưu bị khóa trong lúc lưu");
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  assert.equal(calls.filter(([, method]) => method === "PATCH").length, 1, "không gửi trùng");
  const patch = calls.find(([, method]) => method === "PATCH");
  assert.equal(patch[0], "shipping/admin/1301");
  assert.deepEqual(JSON.parse(patch[2]), { to_status: "shipping", tracking_code: "GHN123456" });
  release();
  await tick(); await tick();
  assert.equal(calls.at(-1)[1], "GET", "tải lại danh sách sau khi lưu");
  assert.match(root.querySelector("tbody").textContent, /Đang giao/);
  assert.match(root.querySelector("[data-ship-message]").textContent, /Đã cập nhật/);
});

test("Admin Vận chuyển: giao không thành công bắt buộc lý do và hướng xử lý; đơn hủy không sửa được", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const calls = [];
  const request = async (resource, options = {}) => {
    calls.push(options.method || "GET");
    return { data: { items: [
      { order_id: 1301, order_code: "ML1", status: "shipping", order_status: "approved", allowed_next_statuses: ["delivered", "delivery_failed"] },
      { order_id: 1302, order_code: "ML2", status: "not_ready", order_status: "cancelled", allowed_next_statuses: ["ready_to_ship"] },
    ], page: 1, page_size: 20, total: 2, total_pages: 1 } };
  };
  await manageAdminShipping(root, { request });
  const [first, second] = root.querySelectorAll("tbody button[aria-label^='Cập nhật']");
  assert.equal(second.disabled, true);
  first.click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "delivery_failed";
  form.querySelector("[name='to_status']").dispatchEvent(new root.ownerDocument.defaultView.Event("change"));
  assert.equal(form.querySelector("[data-ship-failure]").hidden, false);
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  assert.match(root.querySelector("[data-ship-form-message]").textContent, /lý do/);
  assert.ok(!calls.includes("PATCH"));
});

test("Admin Vận chuyển: backend từ chối Sẵn sàng giao vì chưa thanh toán thì báo rõ lý do, giữ hộp thoại để sửa", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const request = async (resource, options = {}) => {
    if (options.method === "PATCH") throw Object.assign(new Error("x"), { status: 409, code: "ORDER_NOT_PAID" });
    return { data: { items: [{ order_id: 1303, order_code: "ML3", status: "not_ready", order_status: "awaiting_payment", payment_method: "VNPAY", payment_status: "unpaid", allowed_next_statuses: ["ready_to_ship"] }], page: 1, page_size: 20, total: 1, total_pages: 1 } };
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  const select = form.querySelector("[name='to_status']");
  assert.match(select.querySelector("option[value='ready_to_ship']").textContent, /cần đơn đã thanh toán/);
  select.value = "ready_to_ship";
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick();
  const message = root.querySelector("[data-ship-form-message]");
  assert.match(message.textContent, /chưa được xác nhận thanh toán/);
  assert.equal(message.getAttribute("role"), "alert");
  assert.equal(form.querySelector("[type='submit']").disabled, false, "mở khóa nút sau khi bị từ chối");
});

test("Admin Vận chuyển: xem lịch sử trạng thái và các lần giao không thành công qua API theo dõi sẵn có", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const calls = [];
  const request = async (resource, options = {}) => {
    calls.push([options.method || "GET", resource]);
    if (resource === "shipping/1301") {
      return { data: { order_code: "ML1", status: "delivery_failed", history: [
        { from_status: null, to_status: "not_ready", reason: null, created_at: "2026-12-10T01:00:00Z" },
        { from_status: "shipping", to_status: "delivery_failed", reason: "Gọi không nghe máy", created_at: "2026-12-11T02:00:00Z" },
      ], delivery_attempts: [{ attempt_no: 1, attempted_at: "2026-12-11T02:00:00Z", failure_reason: "Không liên lạc được người nhận", next_action: "Gọi lại và giao lần 2", recorded_by: 3 }] } };
    }
    if (resource === "shipping/1302") throw Object.assign(new Error("x"), { status: 404, code: "SHIPMENT_NOT_FOUND" });
    return { data: { items: [
      { order_id: 1301, order_code: "ML1", status: "delivery_failed", order_status: "approved", allowed_next_statuses: ["shipping", "returned"] },
      { order_id: 1302, order_code: "ML2", status: "not_ready", order_status: "approved", allowed_next_statuses: ["ready_to_ship"] },
    ], page: 1, page_size: 20, total: 2, total_pages: 1 } };
  };
  await manageAdminShipping(root, { request });
  const [first, second] = root.querySelectorAll("tbody button[aria-label^='Xem lịch sử']");
  first.click();
  await tick();
  const dialog = root.querySelector("[data-ship-history]");
  assert.ok(dialog.open || dialog.hasAttribute("open"));
  const history = dialog.querySelector("[data-ship-history-list]").textContent;
  assert.match(history, /Khởi tạo/);
  assert.match(history, /Gọi không nghe máy/);
  const attempts = dialog.querySelector("[data-ship-attempt-list]").textContent;
  assert.match(attempts, /Lần 1/);
  assert.match(attempts, /Không liên lạc được người nhận/);
  assert.match(attempts, /Gọi lại và giao lần 2/);
  assert.doesNotMatch(attempts, /recorded_by|\b3\b · /);
  assert.deepEqual(calls.filter(([m]) => m !== "GET"), [], "xem lịch sử không ghi gì");
  dialog.querySelector("[data-ship-history-close]").click();
  second.click();
  await tick();
  assert.match(dialog.querySelector("[data-ship-history-message]").textContent, /chưa có thông tin vận chuyển/);
});

test("CSS Admin: các khối dùng thuộc tính hidden không bị display của lớp ghi đè (pager, bảng, fieldset giao thất bại)", () => {
  const fs = require("node:fs");
  const css = fs.readFileSync(path.resolve(__dirname, "../../css/admin-payments-shipping.css"), "utf8");
  const rule = css.match(/([^{}]*\[hidden\][^{}]*)\{\s*display:\s*none;?\s*\}/g) || [];
  const selectors = rule.join(" ");
  for (const selector of [".admin-ps-pager[hidden]", ".admin-ps-table[hidden]", ".admin-ps-form fieldset[hidden]"]) {
    assert.ok(selectors.includes(selector), `${selector} phải có display: none`);
  }
});
