import { apiRequest } from "../core/api-client.js";
import { bindPanelRefresh, describeAdminError, notifySessionExpired } from "./payment-shipping-common.js";
// Vũ Huy: màn Admin Vận chuyển, gắn vào khung Admin của Cường tại #admin-shipping-content.
// Cập nhật trạng thái theo thứ tự cho phép và nhập mã vận đơn. Không đổi trạng thái thanh toán.
// API: GET /api/shipping/admin, PATCH /api/shipping/admin/:orderId.

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export const SHIPMENT_STATUS_LABELS = {
  not_ready: "Chưa sẵn sàng",
  ready_to_ship: "Sẵn sàng giao",
  shipping: "Đang giao",
  delivered: "Đã giao",
  delivery_failed: "Giao không thành công",
};
const PAYMENT_LABELS = { unpaid: "Chưa thanh toán", paid: "Đã thanh toán", needs_review: "Cần đối soát" };
const TONES = { delivered: "success", delivery_failed: "error", shipping: "pending", ready_to_ship: "neutral", not_ready: "neutral" };

// Lỗi cho thấy dữ liệu trên màn hình đã cũ (lô/đơn vừa đổi ở nơi khác): đóng hộp thoại và tải lại danh sách.
const STALE_ERRORS = new Set(["SHIPMENT_CHANGED", "SHIPMENT_STATUS_UNCHANGED", "SHIPMENT_TRANSITION_INVALID", "ORDER_CANCELLED", "ORDER_NOT_FOUND", "SHIPMENT_NOT_FOUND"]);

const when = (value) => (value ? dateTime.format(new Date(value)) : "—");

function cell(row, text) {
  const td = row.ownerDocument.createElement("td");
  td.textContent = text;
  row.append(td);
  return td;
}

function badge(doc, text, tone) {
  const span = doc.createElement("span");
  span.className = `admin-ps-badge admin-ps-badge--${tone}`;
  span.textContent = text;
  return span;
}

export function manageAdminShipping(root, { request = apiRequest } = {}) {
  if (!root || root.dataset.mounted === "true") return null;
  root.dataset.mounted = "true";
  const doc = root.ownerDocument;

  root.innerHTML = `
    <form class="admin-ps-filters" data-ship-filters role="search" aria-label="Lọc vận chuyển">
      <div class="admin-ship-search">
        <input name="search" maxlength="64" pattern="[A-Za-z0-9._\\-]*" autocomplete="off" aria-label="Tìm mã đơn, mã vận đơn hoặc số điện thoại" placeholder="Tìm mã đơn, mã vận đơn hoặc số điện thoại">
        <button type="submit" class="admin-ship-search-submit" aria-label="Tìm kiếm vận chuyển" title="Tìm kiếm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        </button>
      </div>
      <label>
        <select name="status" aria-label="Trạng thái giao">
          <option value="">Trạng thái giao</option>
          ${Object.entries(SHIPMENT_STATUS_LABELS).map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}
        </select>
      </label>
    </form>
    <p class="admin-ps-message" data-ship-message role="status"></p>
    <button type="button" class="btn btn--secondary admin-ps-retry" data-ship-retry hidden>Thử lại</button>
    <div class="admin-ps-table-scroll">
      <table class="admin-ps-table" data-ship-table aria-label="Vận chuyển" hidden>
        <thead>
          <tr>
            <th scope="col">Mã đơn</th>
            <th scope="col">Người nhận / Tỉnh</th>
            <th scope="col">Vùng / Phí</th>
            <th scope="col">Thanh toán</th>
            <th scope="col">Trạng thái giao</th>
            <th scope="col">Hãng / Mã vận đơn</th>
            <th scope="col">Cập nhật</th>
            <th scope="col">Thao tác</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
    <nav class="admin-ps-pager" data-ship-pager aria-label="Phân trang vận chuyển" hidden>
      <button type="button" class="btn btn--secondary" data-page="prev">Trang trước</button>
      <span data-page-info></span>
      <button type="button" class="btn btn--secondary" data-page="next">Trang sau</button>
    </nav>
    <dialog class="admin-ps-dialog" aria-labelledby="admin-ship-form-title">
      <form class="admin-ps-form" data-ship-form novalidate>
        <h2 id="admin-ship-form-title">Cập nhật vận chuyển</h2>
        <p class="admin-ps-message" data-ship-form-message role="status"></p>
        <label>Trạng thái mới
          <select name="to_status"></select>
        </label>
        <label>Hãng vận chuyển
          <input name="carrier" maxlength="50" autocomplete="off">
        </label>
        <label>Mã vận đơn
          <input name="tracking_code" maxlength="50" pattern="[A-Za-z0-9._\\-]*" autocomplete="off">
        </label>
        <label>Ghi chú
          <input name="reason" maxlength="255">
        </label>
        <fieldset data-ship-failure hidden>
          <legend>Giao không thành công</legend>
          <label>Lý do (bắt buộc)
            <input name="failure_reason" maxlength="255">
          </label>
          <label>Hướng xử lý tiếp theo (bắt buộc)
            <input name="next_action" maxlength="255">
          </label>
        </fieldset>
        <div class="admin-ps-form-actions">
          <button type="button" class="btn btn--secondary" data-ship-cancel>Hủy</button>
          <button type="submit" class="btn btn--primary">Lưu</button>
        </div>
      </form>
    </dialog>
    <dialog class="admin-ps-dialog" aria-labelledby="admin-ship-history-title" data-ship-history>
      <div class="admin-ps-form">
        <h2 id="admin-ship-history-title">Lịch sử vận chuyển</h2>
        <p class="admin-ps-message" data-ship-history-message role="status"></p>
        <h3>Thay đổi trạng thái</h3>
        <ol data-ship-history-list></ol>
        <h3>Lần giao không thành công</h3>
        <ol data-ship-attempt-list></ol>
        <div class="admin-ps-form-actions">
          <button type="button" class="btn btn--secondary" data-ship-history-close>Đóng</button>
        </div>
      </div>
    </dialog>
  `;

  const filters = root.querySelector("[data-ship-filters]");
  const retry = root.querySelector("[data-ship-retry]");
  const message = root.querySelector("[data-ship-message]");
  const table = root.querySelector("[data-ship-table]");
  const tbody = table.querySelector("tbody");
  const pager = root.querySelector("[data-ship-pager]");
  const pageInfo = pager.querySelector("[data-page-info]");
  const dialog = root.querySelector("dialog:not([data-ship-history])");
  const historyDialog = root.querySelector("[data-ship-history]");
  const historyMessage = historyDialog.querySelector("[data-ship-history-message]");
  const historyList = historyDialog.querySelector("[data-ship-history-list]");
  const attemptList = historyDialog.querySelector("[data-ship-attempt-list]");
  const historyClose = historyDialog.querySelector("[data-ship-history-close]");
  let historyOpener = null;
  let historyToken = 0;
  const form = dialog.querySelector("[data-ship-form]");
  const formMessage = dialog.querySelector("[data-ship-form-message]");
  const failure = dialog.querySelector("[data-ship-failure]");
  const saveButton = form.querySelector("[type='submit']");
  const cancelButton = form.querySelector("[data-ship-cancel]");
  const field = (name) => form.elements.namedItem(name);
  let page = 1;
  let totalPages = 1;
  let loading = false;
  let saving = false;
  let editing = null;
  let items = [];
  let opener = null;
  let lastLoadError = null;

  // Sau khi lưu/bị từ chối, GET tải lại không thành công:
  // - 401/403: giữ nguyên thông báo hết phiên/thiếu quyền mà load() đã hiển thị (401 đã báo khung Admin);
  // - lỗi máy chủ, mất mạng hoặc chưa tải được: nói rõ chưa tải lại được và mở nút Thử lại.
  function reportReloadFailure(prefix) {
    const status = lastLoadError?.status;
    if (status === 401 || status === 403) return;
    const cause = lastLoadError ? ` ${errorText(lastLoadError)}` : "";
    report(message, `${prefix} nhưng chưa tải lại được danh sách.${cause} Bấm Thử lại để xem trạng thái mới.`, true);
    retry.hidden = false;
  }

  function report(target, text, isError = false) {
    target.setAttribute("role", isError ? "alert" : "status");
    target.textContent = text;
  }

  // Lý do PATCH bị từ chối vì dữ liệu trên màn hình đã cũ. Câu "đã tải lại" chỉ thêm khi GET tải lại thật sự thành công.
  function staleReason(error) {
    if (error.code === "SHIPMENT_CHANGED") return "Thông tin vận chuyển vừa được cập nhật ở nơi khác.";
    if (error.code === "SHIPMENT_STATUS_UNCHANGED" || error.code === "SHIPMENT_TRANSITION_INVALID") {
      return "Trạng thái giao của đơn đã thay đổi nên bước chuyển này không còn hợp lệ.";
    }
    if (error.code === "ORDER_CANCELLED") return "Đơn đã hủy nên không cập nhật giao hàng.";
    return "Không tìm thấy đơn hoặc lô vận chuyển.";
  }

  function errorText(error) {
    notifySessionExpired(doc, error);
    // Điều kiện do backend kiểm tra trên dữ liệu đơn thật; giao diện chỉ hiển thị lý do.
    if (error.code === "ORDER_NOT_PAID") return "Không thể chuyển sang Sẵn sàng giao: đơn VNPay chưa được xác nhận thanh toán.";
    if (error.code === "PAYMENT_UNDER_REVIEW") return "Không thể chuyển sang Sẵn sàng giao: thanh toán của đơn đang chờ đối soát.";
    if (error.code === "ORDER_NOT_IN_PRODUCTION") return "Không thể chuyển sang Sẵn sàng giao: đơn chưa vào sản xuất.";
    if (STALE_ERRORS.has(error.code)) return staleReason(error);
    return describeAdminError(error, {
      forbidden: "Tài khoản này không có quyền quản lý vận chuyển.",
      fallback: "Không kết nối được dữ liệu vận chuyển.",
    });
  }

  function setLoading(value) {
    loading = value;
    root.setAttribute("aria-busy", value ? "true" : "false");
    filters.elements.namedItem("status").disabled = value;
    filters.querySelector("[type='submit']").disabled = value;
    for (const button of tbody.querySelectorAll("button")) button.disabled = value || button.dataset.locked === "true";
    pager.querySelector("[data-page='prev']").disabled = value || page <= 1;
    pager.querySelector("[data-page='next']").disabled = value || page >= totalPages;
  }

  function renderRows(items) {
    tbody.replaceChildren();
    for (const item of items) {
      const row = doc.createElement("tr");
      cell(row, item.order_code);
      cell(row, `${item.recipient_name || "—"} · ${item.province || "—"}`);
      cell(row, `${item.shipping_zone || "—"} · ${currency.format(Number(item.shipping_fee || 0))}`);
      cell(row, PAYMENT_LABELS[item.payment_status] || item.payment_status || "—");
      cell(row, "").append(badge(doc, SHIPMENT_STATUS_LABELS[item.status] || item.status, TONES[item.status] || "neutral"));
      cell(row, `${item.carrier || "—"} / ${item.tracking_code || "—"}`);
      cell(row, when(item.updated_at));
      const actions = cell(row, "");
      const canEdit = item.order_status !== "cancelled";
      const edit = doc.createElement("button");
      edit.type = "button";
      edit.className = "btn btn--secondary";
      edit.textContent = "Cập nhật";
      edit.setAttribute("aria-label", `Cập nhật vận chuyển đơn ${item.order_code}`);
      if (!canEdit) {
        edit.dataset.locked = "true";
        edit.disabled = true;
        edit.title = "Đơn đã hủy";
      }
      edit.addEventListener("click", () => openForm(item, edit));
      const history = doc.createElement("button");
      history.type = "button";
      history.className = "btn btn--secondary";
      history.textContent = "Lịch sử";
      history.setAttribute("aria-label", `Xem lịch sử vận chuyển đơn ${item.order_code}`);
      history.addEventListener("click", () => openHistory(item, history));
      actions.append(edit, history);
      tbody.append(row);
    }
  }

  function listItem(list, text) {
    const li = doc.createElement("li");
    li.textContent = text;
    list.append(li);
  }

  // Dùng lại API theo dõi sẵn có GET /api/shipping/:orderId (Admin xem được mọi đơn), không thêm bảng/API mới.
  async function openHistory(item, button) {
    const token = ++historyToken;
    historyOpener = button;
    historyList.replaceChildren();
    attemptList.replaceChildren();
    report(historyMessage, `Đang tải lịch sử đơn ${item.order_code}…`);
    if (typeof historyDialog.showModal === "function") historyDialog.showModal(); else historyDialog.setAttribute("open", "");
    try {
      const { data } = await request(`shipping/${encodeURIComponent(item.order_id)}`);
      if (token !== historyToken) return;
      for (const h of data.history || []) {
        const from = h.from_status ? SHIPMENT_STATUS_LABELS[h.from_status] || h.from_status : "Khởi tạo";
        const to = SHIPMENT_STATUS_LABELS[h.to_status] || h.to_status;
        listItem(historyList, `${when(h.created_at)} · ${from} → ${to}${h.reason ? ` · ${h.reason}` : ""}`);
      }
      if (!historyList.children.length) listItem(historyList, "Chưa có thay đổi trạng thái.");
      for (const a of data.delivery_attempts || []) {
        listItem(attemptList, `Lần ${a.attempt_no} · ${when(a.attempted_at)} · Lý do: ${a.failure_reason} · Hướng xử lý: ${a.next_action}`);
      }
      if (!attemptList.children.length) listItem(attemptList, "Chưa có lần giao không thành công.");
      report(historyMessage, `Đơn ${item.order_code} · Trạng thái hiện tại: ${SHIPMENT_STATUS_LABELS[data.status] || data.status}`);
    } catch (error) {
      if (token !== historyToken) return;
      report(historyMessage, error.code === "SHIPMENT_NOT_FOUND" ? "Đơn chưa có thông tin vận chuyển." : errorText(error), true);
    }
  }

  function closeHistory() {
    historyToken += 1;
    if (typeof historyDialog.close === "function" && historyDialog.open) historyDialog.close(); else historyDialog.removeAttribute("open");
    historyOpener?.focus();
    historyOpener = null;
  }

  async function load() {
    if (loading) return false;
    lastLoadError = null;
    setLoading(true);
    retry.hidden = true;
    report(message, "Đang tải danh sách vận chuyển…");
    const params = new URLSearchParams();
    for (const name of ["status", "search"]) {
      const value = filters.elements.namedItem(name).value.trim();
      if (value) params.set(name, value);
    }
    params.set("page", String(page));
    try {
      const { data } = await request(`shipping/admin?${params}`);
      totalPages = data.total_pages || 1;
      items = data.items || [];
      renderRows(items);
      table.hidden = false;
      pager.hidden = data.total <= data.page_size;
      pageInfo.textContent = `Trang ${data.page}/${totalPages} · ${data.total} đơn`;
      report(message, data.total ? "" : "Không có đơn phù hợp bộ lọc.");
      return true;
    } catch (error) {
      table.hidden = true;
      pager.hidden = true;
      items = [];
      lastLoadError = error;
      tbody.replaceChildren(); // không giữ trạng thái cũ khi chưa tải được bản mới từ backend
      report(message, errorText(error), true);
      retry.hidden = error.status === 401 || error.status === 403;
      return false;
    } finally {
      setLoading(false);
    }
  }

  function syncFailure() {
    const failed = field("to_status").value === "delivery_failed";
    failure.hidden = !failed;
    field("failure_reason").required = failed;
    field("next_action").required = failed;
  }

  function openForm(item, button) {
    if (loading || saving) return;
    editing = item;
    opener = button;
    form.reset();
    report(formMessage, "");
    dialog.querySelector("h2").textContent = `Cập nhật vận chuyển ${item.order_code}`;
    const select = field("to_status");
    select.replaceChildren();
    const keep = doc.createElement("option");
    keep.value = "";
    keep.textContent = `Giữ nguyên (${SHIPMENT_STATUS_LABELS[item.status] || item.status})`;
    select.append(keep);
    for (const status of item.allowed_next_statuses || []) {
      const option = doc.createElement("option");
      option.value = status;
      option.textContent = SHIPMENT_STATUS_LABELS[status] || status;
      if (status === "ready_to_ship" && item.payment_method === "VNPAY" && item.payment_status !== "paid") {
        option.textContent += " (cần đơn đã thanh toán)";
      }
      select.append(option);
    }
    field("carrier").value = item.carrier || "";
    field("tracking_code").value = item.tracking_code || "";
    syncFailure();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    select.focus();
  }

  function closeForm() {
    if (saving) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    editing = null;
    opener?.focus();
  }

  // Chỉ gửi trường có thay đổi/được nhập; backend kiểm tra lại toàn bộ.
  function buildBody() {
    const body = {};
    const toStatus = field("to_status").value;
    if (toStatus) body.to_status = toStatus;
    const tracking = field("tracking_code").value.trim();
    if (tracking && tracking !== (editing.tracking_code || "")) body.tracking_code = tracking;
    const carrier = field("carrier").value.trim();
    if (carrier && carrier !== (editing.carrier || "")) body.carrier = carrier;
    const reason = field("reason").value.trim();
    if (reason) body.reason = reason;
    if (toStatus === "delivery_failed") {
      body.failure_reason = field("failure_reason").value.trim();
      body.next_action = field("next_action").value.trim();
    }
    return body;
  }

  function validate(body) {
    if (!body.to_status && !body.tracking_code && !body.carrier) return "Chọn trạng thái mới hoặc nhập mã vận đơn.";
    if (body.tracking_code && !/^[A-Za-z0-9._-]+$/.test(body.tracking_code)) return "Mã vận đơn chỉ gồm chữ, số và . _ -";
    if (body.carrier && !body.to_status && !body.tracking_code) return "Nhập mã vận đơn kèm hãng vận chuyển.";
    if (body.to_status === "delivery_failed" && (!body.failure_reason || !body.next_action)) {
      return "Giao không thành công cần lý do và hướng xử lý tiếp theo.";
    }
    return null;
  }

  function setSaving(value) {
    saving = value;
    form.setAttribute("aria-busy", value ? "true" : "false");
    saveButton.disabled = value;
    cancelButton.disabled = value;
    saveButton.textContent = value ? "Đang lưu…" : "Lưu";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (saving || !editing) return;
    const body = buildBody();
    const problem = validate(body);
    if (problem) {
      report(formMessage, problem, true);
      return;
    }
    setSaving(true);
    report(formMessage, "Đang lưu…");
    const orderId = editing.order_id;
    const code = editing.order_code;
    try {
      await request(`shipping/admin/${encodeURIComponent(orderId)}`, { method: "PATCH", body: JSON.stringify(body) });
    } catch (error) {
      setSaving(false);
      if (STALE_ERRORS.has(error.code)) {
        // Dữ liệu trên màn hình đã cũ: không giữ hộp thoại với bước chuyển không còn đúng.
        closeForm();
        const reason = staleReason(error);
        if (await load()) report(message, `${reason} Danh sách đã được tải lại, vui lòng kiểm tra rồi thao tác lại.`, true);
        else reportReloadFailure(reason.replace(/\.$/, ""));
      } else {
        report(formMessage, errorText(error), true);
      }
      return;
    }
    setSaving(false);
    closeForm();
    // Kết quả hiển thị lấy từ lần đọc lại backend, không suy ra từ dữ liệu vừa gửi.
    if (!(await load())) {
      reportReloadFailure(`Đã lưu vận chuyển đơn ${code}`);
      return;
    }
    const saved = items.find((item) => String(item.order_id) === String(orderId));
    if (!saved) report(message, `Đã cập nhật vận chuyển đơn ${code}. Đơn không còn nằm trong bộ lọc hiện tại.`);
    else report(message, `Đã cập nhật vận chuyển đơn ${code}: ${SHIPMENT_STATUS_LABELS[saved.status] || saved.status}${saved.tracking_code ? `, mã vận đơn ${saved.tracking_code}` : ""}.`);
  });
  field("to_status").addEventListener("change", syncFailure);
  cancelButton.addEventListener("click", closeForm);
  historyClose.addEventListener("click", closeHistory);
  historyDialog.addEventListener("close", () => { historyToken += 1; });
  dialog.addEventListener("cancel", (event) => {
    if (saving) event.preventDefault();
  });

  function applyFilters() {
    if (!filters.checkValidity()) {
      report(message, "Từ khóa chỉ gồm chữ, số và . _ -", true);
      return;
    }
    page = 1;
    load();
  }
  filters.elements.namedItem("status").addEventListener("change", applyFilters);
  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
  });
  pager.addEventListener("click", (event) => {
    const target = event.target.closest("[data-page]");
    if (!target || loading) return;
    page = Math.min(totalPages, Math.max(1, page + (target.dataset.page === "next" ? 1 : -1)));
    load();
  });
  retry.addEventListener("click", () => load());

  return bindPanelRefresh(root, load);
}

if (typeof document !== "undefined") manageAdminShipping(document.querySelector("#admin-shipping-content"));
