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

// ---- Nối luồng GĐ tích hợp (Vũ Huy): lỗi, hết phiên, dữ liệu cũ, tải lại theo panel ----

function setupInPanel(id, page, hidden) {
  const dom = new JSDOM(`<section data-admin-panel="${page}" ${hidden ? "hidden" : ""}><div id="${id}"></div></section>`, { url: "https://shop.example/admin.html" });
  return dom.window.document.querySelector(`#${id}`);
}
const listOf = (items) => ({ data: { items, page: 1, page_size: 20, total: items.length, total_pages: 1 } });

test("Admin Thanh toán: hết phiên (401) báo khung Admin kiểm tra lại phiên, không hiện nút Thử lại", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setup("admin-payments-content");
  const doc = root.ownerDocument;
  let notified = 0;
  doc.addEventListener("memoria:auth-changed", () => { notified += 1; });
  await loadAdminPayments(root, { request: async () => { throw Object.assign(new Error("x"), { status: 401, code: "AUTH_REQUIRED" }); } });
  assert.equal(notified, 1, "phát sự kiện memoria:auth-changed để js/admin/session.js chuyển sang đăng nhập");
  assert.match(root.querySelector("[data-pay-message]").textContent, /hết hạn/);
  assert.equal(root.querySelector("[data-pay-retry]").hidden, true);
});

test("Admin Thanh toán: lỗi máy chủ hiện thông báo chung và nút Thử lại; thử lại thành công thì hiện bảng", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setup("admin-payments-content");
  let fail = true;
  const request = async () => {
    if (fail) throw Object.assign(new Error("SELECT ... chi tiết nội bộ"), { status: 500, code: "INTERNAL_ERROR" });
    return listOf([{ order_id: 1, order_code: "ML1", grand_total: 1000, payment_status: "needs_review", attempt_count: 2 }]);
  };
  await loadAdminPayments(root, { request });
  const message = root.querySelector("[data-pay-message]");
  assert.match(message.textContent, /Máy chủ đang gặp lỗi/);
  assert.doesNotMatch(message.textContent, /SELECT/, "không lộ chi tiết kỹ thuật");
  const retry = root.querySelector("[data-pay-retry]");
  assert.equal(retry.hidden, false);
  fail = false;
  retry.click();
  await tick(); await tick();
  assert.equal(root.querySelector("[data-pay-table]").hidden, false);
  assert.equal(root.querySelectorAll("tbody tr").length, 1);
  assert.equal(retry.hidden, true);
});

test("Admin Thanh toán: chi tiết hiển thị nhãn đối soát thay cho mã kỹ thuật", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setup("admin-payments-content");
  const request = async (resource) => {
    if (resource.startsWith("payments/admin/")) {
      return { data: { order: { order_code: "ML9", payment_status: "needs_review", grand_total: 300000 }, attempts: [{ attempt_no: 1, txn_ref: "ML9T1", status: "needs_review", amount: 278000, signature_valid: true, amount_matched: true, reconciliation_status: "pending", reconciliation_note: "Số tiền lần thử 278000 khác tổng tiền đơn 300000." }], events: [] } };
    }
    return listOf([{ order_id: 9, order_code: "ML9", grand_total: 300000, payment_status: "needs_review", attempt_count: 1 }]);
  };
  await loadAdminPayments(root, { request });
  root.querySelector("tbody button").click();
  await tick();
  assert.match(root.querySelector("[data-pay-detail]").textContent, /Chờ đối soát: Số tiền lần thử 278000/);
});

test("Admin Thanh toán/Vận chuyển: panel đang ẩn thì chưa gọi API, mở panel (admin:pagechange) mới tải và mỗi lần mở lại đều tải lại", async () => {
  const { loadAdminPayments } = await import(paymentsUrl);
  const root = setupInPanel("admin-payments-content", "payments", true);
  const panel = root.closest("[data-admin-panel]");
  const view = root.ownerDocument.defaultView;
  let calls = 0;
  await loadAdminPayments(root, { request: async () => { calls += 1; return listOf([]); } });
  assert.equal(calls, 0, "không gọi API khi Admin chưa mở panel Thanh toán");
  panel.hidden = false;
  panel.dispatchEvent(new view.CustomEvent("admin:pagechange", { bubbles: true, detail: { page: "payments" } }));
  await tick();
  assert.equal(calls, 1);
  panel.dispatchEvent(new view.CustomEvent("admin:pagechange", { bubbles: true, detail: { page: "payments" } }));
  await tick();
  assert.equal(calls, 2, "mở lại panel thì đọc lại dữ liệu mới từ backend");

  const { manageAdminShipping } = await import(shippingUrl);
  const shipRoot = setupInPanel("admin-shipping-content", "shipping", false);
  let shipCalls = 0;
  await manageAdminShipping(shipRoot, { request: async () => { shipCalls += 1; return listOf([]); } });
  assert.equal(shipCalls, 1, "panel đang hiển thị thì tải ngay");
});

test("Admin Vận chuyển: sau khi lưu, thông báo lấy trạng thái từ lần đọc lại backend chứ không từ dữ liệu vừa gửi", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  let stored = { status: "ready_to_ship", tracking_code: null };
  const request = async (resource, options = {}) => {
    if (options.method === "PATCH") {
      const body = JSON.parse(options.body);
      stored = { status: body.to_status, tracking_code: body.tracking_code }; // giả lập dữ liệu đã lưu
      return { data: {} };
    }
    return listOf([{ order_id: 7, order_code: "ML7", order_status: "handed_over", payment_method: "VNPAY", payment_status: "paid", ...stored, allowed_next_statuses: stored.status === "ready_to_ship" ? ["shipping"] : ["delivered", "delivery_failed"] }]);
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "shipping";
  form.querySelector("[name='tracking_code']").value = "GHTK.789";
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick(); await tick(); await tick();
  assert.match(root.querySelector("[data-ship-message]").textContent, /ML7: Đang giao, mã vận đơn GHTK\.789/);
  assert.match(root.querySelector("tbody").textContent, /GHTK\.789/);
});

test("Admin Vận chuyển: lô vừa đổi ở nơi khác (409 SHIPMENT_CHANGED) thì đóng hộp thoại, tải lại danh sách và báo lý do", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const calls = [];
  let status = "ready_to_ship";
  const request = async (resource, options = {}) => {
    calls.push(options.method || "GET");
    if (options.method === "PATCH") {
      status = "shipping"; // Admin khác đã chuyển trước
      throw Object.assign(new Error("x"), { status: 409, code: "SHIPMENT_CHANGED" });
    }
    return listOf([{ order_id: 5, order_code: "ML5", status, order_status: "handed_over", payment_status: "paid", allowed_next_statuses: status === "ready_to_ship" ? ["shipping"] : ["delivered", "delivery_failed"] }]);
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "shipping";
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick(); await tick(); await tick();
  assert.deepEqual(calls, ["GET", "PATCH", "GET"], "tải lại danh sách sau lỗi dữ liệu cũ");
  assert.equal(root.querySelector("dialog:not([data-ship-history])").hasAttribute("open"), false, "đóng hộp thoại có bước chuyển đã cũ");
  const message = root.querySelector("[data-ship-message]");
  assert.match(message.textContent, /vừa được cập nhật ở nơi khác/);
  assert.equal(message.getAttribute("role"), "alert");
  assert.match(root.querySelector("tbody").textContent, /Đang giao/, "hiển thị trạng thái thật mới nhất");
});

test("Admin Vận chuyển: lỗi máy chủ khi lưu giữ hộp thoại, không báo thành công và không tải lại như đã lưu", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const calls = [];
  const request = async (resource, options = {}) => {
    calls.push(options.method || "GET");
    if (options.method === "PATCH") throw Object.assign(new Error("lỗi nội bộ"), { status: 500, code: "INTERNAL_ERROR" });
    return listOf([{ order_id: 6, order_code: "ML6", status: "shipping", order_status: "handed_over", payment_status: "paid", allowed_next_statuses: ["delivered", "delivery_failed"] }]);
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "delivered";
  form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick(); await tick();
  assert.deepEqual(calls, ["GET", "PATCH"]);
  assert.match(root.querySelector("[data-ship-form-message]").textContent, /Máy chủ đang gặp lỗi/);
  assert.doesNotMatch(root.querySelector("[data-ship-message]").textContent, /Đã cập nhật/);
  assert.match(root.querySelector("tbody").textContent, /Đang giao/, "danh sách giữ trạng thái backend, không giả lập Đã giao");
  assert.equal(form.querySelector("[type='submit']").disabled, false);
});

test("Admin Vận chuyển: 403 khi lưu báo thiếu quyền; 401 báo hết phiên và phát sự kiện kiểm tra phiên", async () => {
  const { manageAdminShipping } = await import(shippingUrl);
  for (const [status, pattern, events] of [[403, /không có quyền quản lý vận chuyển/, 0], [401, /hết hạn/, 1]]) {
    const root = setup("admin-shipping-content");
    let notified = 0;
    root.ownerDocument.addEventListener("memoria:auth-changed", () => { notified += 1; });
    const request = async (resource, options = {}) => {
      if (options.method === "PATCH") throw Object.assign(new Error("x"), { status, code: status === 401 ? "AUTH_REQUIRED" : "FORBIDDEN" });
      return listOf([{ order_id: 8, order_code: "ML8", status: "shipping", order_status: "handed_over", payment_status: "paid", allowed_next_statuses: ["delivered", "delivery_failed"] }]);
    };
    await manageAdminShipping(root, { request });
    root.querySelector("tbody button[aria-label^='Cập nhật']").click();
    const form = root.querySelector("[data-ship-form]");
    form.querySelector("[name='to_status']").value = "delivered";
    form.dispatchEvent(new root.ownerDocument.defaultView.Event("submit", { cancelable: true }));
    await tick(); await tick();
    assert.match(root.querySelector("[data-ship-form-message]").textContent, pattern);
    assert.equal(notified, events);
  }
});

// ---- Phản hồi leader 13/12: kết quả GET tải lại sau khi lưu quyết định thông báo ----

async function saveWithReload(t, { patchError, reloadError }) {
  const { manageAdminShipping } = await import(shippingUrl);
  const root = setup("admin-shipping-content");
  const doc = root.ownerDocument;
  let notified = 0;
  doc.addEventListener("memoria:auth-changed", () => { notified += 1; });
  const calls = [];
  let status = "shipping";
  const request = async (resource, options = {}) => {
    calls.push(options.method || "GET");
    if (options.method === "PATCH") {
      status = "delivered"; // dữ liệu thật trên backend đã đổi
      if (patchError) throw Object.assign(new Error("x"), patchError);
      return { data: {} };
    }
    if (calls.length > 1 && reloadError) throw Object.assign(new Error("chi tiết nội bộ SELECT"), reloadError);
    return listOf([{ order_id: 11, order_code: "ML11", status, order_status: "handed_over", payment_status: "paid", tracking_code: "GHN.1", allowed_next_statuses: status === "shipping" ? ["delivered", "delivery_failed"] : [] }]);
  };
  await manageAdminShipping(root, { request });
  root.querySelector("tbody button[aria-label^='Cập nhật']").click();
  const form = root.querySelector("[data-ship-form]");
  form.querySelector("[name='to_status']").value = "delivered";
  form.dispatchEvent(new doc.defaultView.Event("submit", { cancelable: true }));
  await tick(); await tick(); await tick();
  return {
    calls, notified,
    text: root.querySelector("[data-ship-message]").textContent,
    role: root.querySelector("[data-ship-message]").getAttribute("role"),
    retryHidden: root.querySelector("[data-ship-retry]").hidden,
    tableHidden: root.querySelector("[data-ship-table]").hidden,
    rows: root.querySelectorAll("tbody tr").length,
    tbody: root.querySelector("tbody").textContent,
    root,
  };
}

const CHANGED = { status: 409, code: "SHIPMENT_CHANGED" };

test("SHIPMENT_CHANGED + GET 500: báo chưa tải lại được, có Thử lại, không nói đã tải lại, không giữ dữ liệu cũ", async (t) => {
  const r = await saveWithReload(t, { patchError: CHANGED, reloadError: { status: 500, code: "INTERNAL_ERROR" } });
  assert.deepEqual(r.calls, ["GET", "PATCH", "GET"]);
  assert.match(r.text, /vừa được cập nhật ở nơi khác nhưng chưa tải lại được danh sách/);
  assert.match(r.text, /Máy chủ đang gặp lỗi/);
  assert.doesNotMatch(r.text, /đã được tải lại/);
  assert.doesNotMatch(r.text, /SELECT/);
  assert.equal(r.role, "alert");
  assert.equal(r.retryHidden, false);
  assert.equal(r.tableHidden, true);
  assert.equal(r.rows, 0, "không hiển thị danh sách cũ như dữ liệu mới");
});

test("SHIPMENT_CHANGED + lỗi mạng khi tải lại: báo chưa tải lại được và có Thử lại", async (t) => {
  const r = await saveWithReload(t, { patchError: CHANGED, reloadError: { status: 0 } });
  assert.match(r.text, /chưa tải lại được danh sách/);
  assert.match(r.text, /Không kết nối được máy chủ/);
  assert.equal(r.retryHidden, false);
});

test("SHIPMENT_CHANGED + GET 401: giữ thông báo hết phiên, báo khung Admin, không ghi đè, không hiện Thử lại", async (t) => {
  const r = await saveWithReload(t, { patchError: CHANGED, reloadError: { status: 401, code: "AUTH_REQUIRED" } });
  assert.match(r.text, /Phiên đăng nhập đã hết hạn/);
  assert.doesNotMatch(r.text, /tải lại|nơi khác/);
  assert.equal(r.notified, 1);
  assert.equal(r.retryHidden, true);
});

test("SHIPMENT_CHANGED + GET 403: giữ thông báo thiếu quyền, không biến thành lỗi mạng, không hiện Thử lại", async (t) => {
  const r = await saveWithReload(t, { patchError: CHANGED, reloadError: { status: 403, code: "FORBIDDEN" } });
  assert.match(r.text, /không có quyền quản lý vận chuyển/);
  assert.doesNotMatch(r.text, /tải lại|kết nối|nơi khác/);
  assert.equal(r.notified, 0);
  assert.equal(r.retryHidden, true);
});

test("SHIPMENT_CHANGED + GET 200: báo đã tải lại và hiển thị dữ liệu mới từ backend", async (t) => {
  const r = await saveWithReload(t, { patchError: CHANGED });
  assert.match(r.text, /vừa được cập nhật ở nơi khác\. Danh sách đã được tải lại/);
  assert.equal(r.tableHidden, false);
  assert.match(r.tbody, /Đã giao/, "trạng thái mới đọc lại từ backend");
  assert.equal(r.retryHidden, true);
});

test("Lưu thành công + GET tải lại 401/403/500: không báo thành công giả, không ghi đè lỗi phiên/quyền", async (t) => {
  const r500 = await saveWithReload(t, { reloadError: { status: 503, code: "SERVICE_UNAVAILABLE" } });
  assert.match(r500.text, /Đã lưu vận chuyển đơn ML11 nhưng chưa tải lại được danh sách/);
  assert.doesNotMatch(r500.text, /Đã cập nhật/);
  assert.equal(r500.retryHidden, false);

  const r401 = await saveWithReload(t, { reloadError: { status: 401, code: "AUTH_REQUIRED" } });
  assert.match(r401.text, /Phiên đăng nhập đã hết hạn/);
  assert.doesNotMatch(r401.text, /Đã cập nhật|Đã lưu/);
  assert.equal(r401.retryHidden, true);
  assert.equal(r401.notified, 1);

  const r403 = await saveWithReload(t, { reloadError: { status: 403, code: "FORBIDDEN" } });
  assert.match(r403.text, /không có quyền quản lý vận chuyển/);
  assert.equal(r403.retryHidden, true);

  const ok = await saveWithReload(t, {});
  assert.match(ok.text, /Đã cập nhật vận chuyển đơn ML11: Đã giao, mã vận đơn GHN\.1\./);
});
