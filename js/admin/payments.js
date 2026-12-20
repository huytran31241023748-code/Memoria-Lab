import { apiRequest } from "../core/api-client.js";
import { bindPanelRefresh, describeAdminError, notifySessionExpired } from "./payment-shipping-common.js";
// Vũ Huy: màn Admin Thanh toán (VNPay Sandbox), gắn vào khung Admin của Cường tại #admin-payments-content.
// CHỈ ĐỌC: danh sách, lọc, tìm kiếm, chi tiết và lịch sử lần thử. Không có nút đặt "đã thanh toán";
// chỉ IPN hợp lệ mới ghi nhận thanh toán. API: GET /api/payments/admin, GET /api/payments/admin/:orderId.

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export const PAYMENT_STATUS_LABELS = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  needs_review: "Cần đối soát",
  refund_requested: "Yêu cầu hoàn tiền",
  refunded: "Đã hoàn tiền",
};
export const ATTEMPT_STATUS_LABELS = {
  pending: "Đang chờ kết quả",
  succeeded: "Thành công",
  failed: "Thất bại",
  cancelled: "Khách hủy",
  expired: "Hết hạn",
  needs_review: "Cần đối soát",
};
const RECONCILIATION_LABELS = { not_required: "Không cần", pending: "Chờ đối soát", matched: "Khớp", mismatch: "Lệch" };
const EVENT_SOURCE_LABELS = { ipn: "IPN", return: "Return", manual_query: "Tra cứu thủ công" };
const EVENT_RESULT_LABELS = { applied: "Đã áp dụng", duplicate: "Trùng lặp", rejected: "Từ chối" };

const label = (map, key) => (key ? map[key] || key : "—");
const money = (value) => (value === null || value === undefined ? "—" : currency.format(Number(value)));
const when = (value) => (value ? dateTime.format(new Date(value)) : "—");

function cell(row, text, className) {
  const td = row.ownerDocument.createElement("td");
  td.textContent = text;
  if (className) td.className = className;
  row.append(td);
  return td;
}

function badge(doc, text, tone) {
  const span = doc.createElement("span");
  span.className = `admin-ps-badge admin-ps-badge--${tone}`;
  span.textContent = text;
  return span;
}

function paymentTone(status) {
  return { paid: "success", needs_review: "warning", unpaid: "neutral" }[status] || "neutral";
}

function attemptTone(status) {
  return { succeeded: "success", needs_review: "warning", failed: "error", pending: "pending" }[status] || "neutral";
}

export function loadAdminPayments(root, { request = apiRequest } = {}) {
  if (!root || root.dataset.mounted === "true") return null;
  root.dataset.mounted = "true";
  const doc = root.ownerDocument;

  root.innerHTML = `
    <p class="admin-ps-note">Màn này chỉ để theo dõi. Thanh toán chỉ được ghi nhận khi hệ thống nhận IPN hợp lệ từ VNPay Sandbox; Admin không đặt trạng thái "Đã thanh toán".</p>
    <form class="admin-ps-filters" data-pay-filters role="search" aria-label="Lọc thanh toán">
      <div class="admin-pay-search">
        <input name="search" maxlength="64" pattern="[A-Za-z0-9\\-]*" autocomplete="off" title="Nhấn Enter để tìm kiếm" aria-label="Tìm mã đơn, mã giao dịch hoặc số điện thoại" placeholder="Tìm mã đơn, mã giao dịch hoặc số điện thoại">
        <button type="submit" class="admin-pay-search-submit" aria-label="Tìm kiếm thanh toán" title="Tìm kiếm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        </button>
      </div>
      <label>
        <select name="payment_status" aria-label="Trạng thái thanh toán">
          <option value="">Trạng thái thanh toán</option>
          ${Object.entries(PAYMENT_STATUS_LABELS).map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}
        </select>
      </label>
      <label>
        <select name="attempt_status" aria-label="Lần thử gần nhất">
          <option value="">Lần thử gần nhất</option>
          ${Object.entries(ATTEMPT_STATUS_LABELS).map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}
        </select>
      </label>
    </form>
    <p class="admin-ps-message" data-pay-message role="status"></p>
    <button type="button" class="btn btn--secondary admin-ps-retry" data-pay-retry hidden>Thử lại</button>
    <div class="admin-ps-table-scroll">
      <table class="admin-ps-table" data-pay-table aria-label="Đơn thanh toán VNPay" hidden>
        <thead>
          <tr>
            <th scope="col">Mã đơn</th>
            <th scope="col">Người nhận</th>
            <th scope="col">Tổng tiền</th>
            <th scope="col">Thanh toán</th>
            <th scope="col">Lần thử gần nhất</th>
            <th scope="col">Số lần thử</th>
            <th scope="col">Tạo lúc</th>
            <th scope="col">Chi tiết</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
    <nav class="admin-ps-pager" data-pay-pager aria-label="Phân trang thanh toán" hidden>
      <button type="button" class="btn btn--secondary" data-page="prev">Trang trước</button>
      <span data-page-info></span>
      <button type="button" class="btn btn--secondary" data-page="next">Trang sau</button>
    </nav>
    <dialog class="admin-ps-dialog admin-pay-detail-dialog" aria-labelledby="admin-pay-detail-title">
      <div class="admin-ps-dialog-head">
        <h2 id="admin-pay-detail-title">Chi tiết thanh toán</h2>
        <button type="button" class="btn btn--secondary" data-pay-close>Đóng</button>
      </div>
      <div data-pay-detail></div>
    </dialog>
  `;

  const form = root.querySelector("[data-pay-filters]");
  const message = root.querySelector("[data-pay-message]");
  const table = root.querySelector("[data-pay-table]");
  const tbody = table.querySelector("tbody");
  const pager = root.querySelector("[data-pay-pager]");
  const pageInfo = pager.querySelector("[data-page-info]");
  const dialog = root.querySelector("dialog");
  const detail = dialog.querySelector("[data-pay-detail]");
  const retry = root.querySelector("[data-pay-retry]");
  let page = 1;
  let totalPages = 1;
  let busy = false;
  let listRequestId = 0;

  function report(text, isError = false) {
    message.setAttribute("role", isError ? "alert" : "status");
    message.textContent = text;
  }

  function errorText(error) {
    notifySessionExpired(doc, error);
    if (error.status === 404) return "Không tìm thấy đơn thanh toán VNPay này. Danh sách có thể đã thay đổi.";
    return describeAdminError(error, {
      forbidden: "Tài khoản này không có quyền xem thanh toán.",
      fallback: "Không tải được dữ liệu thanh toán.",
    });
  }

  function setBusy(value) {
    busy = value;
    root.setAttribute("aria-busy", value ? "true" : "false");
    for (const button of pager.querySelectorAll("button")) button.disabled = value;
    if (!value) {
      pager.querySelector("[data-page='prev']").disabled = page <= 1;
      pager.querySelector("[data-page='next']").disabled = page >= totalPages;
    }
  }

  function renderRows(items) {
    tbody.replaceChildren();
    for (const item of items) {
      const row = doc.createElement("tr");
      cell(row, item.order_code);
      cell(row, item.recipient_name || "—");
      cell(row, money(item.grand_total));
      cell(row, "").append(badge(doc, label(PAYMENT_STATUS_LABELS, item.payment_status), paymentTone(item.payment_status)));
      const latest = cell(row, "");
      if (item.latest_attempt_status) {
        latest.append(badge(doc, label(ATTEMPT_STATUS_LABELS, item.latest_attempt_status), attemptTone(item.latest_attempt_status)));
        const ref = doc.createElement("small");
        ref.textContent = ` ${item.latest_txn_ref}`;
        latest.append(ref);
      } else latest.textContent = "Chưa có";
      cell(row, String(item.attempt_count ?? 0));
      cell(row, when(item.created_at));
      const actions = cell(row, "");
      const view = doc.createElement("button");
      view.type = "button";
      view.className = "btn btn--secondary admin-pay-detail-button";
      view.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
      view.title = "Xem chi tiết";
      view.setAttribute("aria-label", `Xem chi tiết thanh toán đơn ${item.order_code}`);
      view.addEventListener("click", () => openDetail(item.order_id, view));
      actions.append(view);
      tbody.append(row);
    }
  }

  async function load() {
    const requestId = ++listRequestId;
    setBusy(true);
    retry.hidden = true;
    report("Đang tải danh sách thanh toán…");
    const params = new URLSearchParams();
    for (const name of ["payment_status", "attempt_status", "search"]) {
      const value = form.elements.namedItem(name).value.trim();
      if (value) params.set(name, value);
    }
    params.set("page", String(page));
    try {
      const { data } = await request(`payments/admin?${params}`);
      if (requestId !== listRequestId) return;
      totalPages = data.total_pages || 1;
      renderRows(data.items || []);
      table.hidden = false;
      pager.hidden = data.total <= data.page_size;
      pageInfo.textContent = `Trang ${data.page}/${totalPages} · ${data.total} đơn`;
      report(data.total ? "" : "Không có đơn phù hợp bộ lọc.");
    } catch (error) {
      if (requestId !== listRequestId) return;
      table.hidden = true;
      pager.hidden = true;
      tbody.replaceChildren(); // không giữ dữ liệu cũ khi chưa tải được bản mới
      report(errorText(error), true);
      retry.hidden = error.status === 401 || error.status === 403;
    } finally {
      if (requestId === listRequestId) setBusy(false);
    }
  }

  function section(title) {
    const wrap = doc.createElement("section");
    wrap.className = "admin-ps-section";
    const h = doc.createElement("h3");
    h.textContent = title;
    wrap.append(h);
    return wrap;
  }

  function list(rows) {
    const dl = doc.createElement("dl");
    dl.className = "admin-ps-dl";
    for (const [term, value] of rows) {
      const dt = doc.createElement("dt");
      dt.textContent = term;
      const dd = doc.createElement("dd");
      if (value instanceof doc.defaultView.Node) dd.append(value);
      else dd.textContent = value;
      dl.append(dt, dd);
    }
    return dl;
  }

  function renderDetail({ order, attempts, events }) {
    detail.replaceChildren();
    function text(tag, content, className) {
      const el = doc.createElement(tag);
      el.textContent = content;
      if (className) el.className = className;
      return el;
    }
    function block(className) {
      const el = doc.createElement("div");
      el.className = className;
      return el;
    }
    function empty(parent, message) { parent.append(text("p", message, "apd-empty")); }
    const summary = block("apd-summary");
    const identity = block("apd-identity");
    identity.append(text("p", "Thông tin thanh toán", "apd-eyebrow"), text("h3", "Đơn " + order.order_code),
      badge(doc, label(PAYMENT_STATUS_LABELS, order.payment_status), paymentTone(order.payment_status)));
    const total = block("apd-total");
    total.append(text("span", "Tổng thanh toán"), text("strong", money(order.grand_total)));
    summary.append(identity, total);

    const overview = block("apd-overview");
    const info = section("Thông tin đơn hàng");
    info.append(list([
      ["Người nhận", order.recipient_name || "—"],
      ["Cập nhật thanh toán", when(order.payment_status_updated_at)],
      ["Hạn thanh toán", when(order.payment_due_at)],
    ]));
    const breakdown = section("Chi tiết số tiền");
    breakdown.append(list([
      ["Tiền hàng", money(order.subtotal)], ["Giảm giá", money(order.discount_total)], ["Phí giao", money(order.shipping_fee)],
    ]));
    overview.append(info, breakdown);

    const history = section("Các lần thử thanh toán");
    if (!attempts.length) empty(history, "Đơn chưa có lần thử thanh toán.");
    else {
      const entries = doc.createElement("ol");
      entries.className = "apd-attempts";
      const check = v => v === true ? "Khớp" : v === false ? "Không khớp" : "Chưa có kết quả";
      for (const a of attempts) {
        const entry = doc.createElement("li");
        const head = block("apd-attempt-head");
        const reference = block("apd-attempt-reference");
        reference.append(text("h4", "Lần thử " + a.attempt_no), text("p", a.txn_ref || "—", "apd-reference"));
        const outcome = block("apd-outcome");
        outcome.append(text("strong", money(a.amount)), badge(doc, label(ATTEMPT_STATUS_LABELS, a.status), attemptTone(a.status)));
        head.append(reference, outcome);
        const reconciliation = label(RECONCILIATION_LABELS, a.reconciliation_status);
        const fields = block("apd-attempt-fields");
        fields.append(list([
          ["Mã phản hồi", a.response_code || "—"], ["Chữ ký", check(a.signature_valid)], ["Số tiền đối chiếu", check(a.amount_matched)],
        ]), list([
          ["Tạo lúc", when(a.created_at)], ["Phản hồi lúc", when(a.responded_at)], ["Đối soát", a.reconciliation_note ? reconciliation + ": " + a.reconciliation_note : reconciliation],
        ]));
        entry.append(head, fields);
        entries.append(entry);
      }
      history.append(entries);
    }

    const log = section("Nhật ký nhận kết quả");
    if (!events.length) empty(log, "Chưa nhận kết quả nào từ VNPay.");
    else {
      const ul = doc.createElement("ul");
      ul.className = "apd-events";
      for (const e of events) {
        const li = doc.createElement("li");
        const description = label(EVENT_SOURCE_LABELS, e.source) + " · " + e.txn_ref + " · " + label(EVENT_RESULT_LABELS, e.processing_result) + (e.note ? " · " + e.note : "");
        li.append(text("strong", when(e.received_at)), text("p", description));
        ul.append(li);
      }
      log.append(ul);
    }
    detail.append(summary, overview, history, log);
  }

  let opener = null;
  async function openDetail(orderId, button) {
    if (busy) return;
    opener = button;
    button.disabled = true;
    try {
      const { data } = await request(`payments/admin/${encodeURIComponent(orderId)}`);
      renderDetail(data);
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
      dialog.querySelector("[data-pay-close]").focus();
    } catch (error) {
      report(errorText(error), true);
    } finally {
      button.disabled = false;
    }
  }

  function closeDetail() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }
  dialog.querySelector("[data-pay-close]").addEventListener("click", closeDetail);
  dialog.addEventListener("close", () => opener?.focus());

  function applyFilters() {
    if (!form.checkValidity()) {
      report("Từ khóa chỉ gồm chữ, số và dấu gạch ngang.", true);
      return;
    }
    page = 1;
    load();
  }
  for (const name of ["payment_status", "attempt_status"]) {
    form.elements.namedItem(name).addEventListener("change", applyFilters);
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
  });
  pager.addEventListener("click", (event) => {
    const target = event.target.closest("[data-page]");
    if (!target || busy) return;
    page = Math.min(totalPages, Math.max(1, page + (target.dataset.page === "next" ? 1 : -1)));
    load();
  });
  retry.addEventListener("click", () => load());

  return bindPanelRefresh(root, load);
}

if (typeof document !== "undefined") loadAdminPayments(document.querySelector("#admin-payments-content"));
