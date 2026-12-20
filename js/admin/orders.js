import { orderWorkbook } from "./orders-xlsx.js";
import { apiRequest } from "../core/api-client.js";
import { escapeHtml as esc, formatVnd as money } from "../checkout/summary.js";

const stages = {
  awaiting_payment: "Chờ thanh toán", approved: "Chờ sản xuất",
  in_production: "Đang sản xuất", handed_over: "Đang giao hàng",
  completed: "Hoàn thành", cancelled: "Đã hủy",
};
const payments = {
  unpaid: "Chưa thanh toán", paid: "Đã thanh toán", needs_review: "Đang đối soát",
  refund_requested: "Đang yêu cầu hoàn tiền", refunded: "Đã hoàn tiền",
};
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh",
});
const when = value => value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : "—";
const code = order => esc(order.order_code || order.order_id);
const needsCheck = order => order.payment_status === "unpaid" &&
  ["approved", "in_production", "handed_over", "completed"].includes(order.order_status);

export function orderPreview(order) {
  return `<div class="ao-badges">${badge(order.order_status, stages)}${badge(order.payment_status, payments)}</div>
      <section><h3>Tổng quan đơn hàng</h3>${when(order.created_at)}
        <div class="ao-line">Tổng thanh toán <strong class="ao-money">${money(order.grand_total)}</strong></div></section>
      <section><h3>Người nhận</h3>${esc(order.recipient_name)} · ${esc(order.recipient_phone)}<br>${esc(order.province || "")}</section>
      <section><h3>Sản phẩm · ${Number(order.total_quantity)}</h3>${esc(order.first_product_name)}
        ${order.item_count > 1 ? ` và ${order.item_count - 1} dòng khác` : ""}</section>`;
}

function badge(key, labels) {
  const label = Object.hasOwn(labels, key) ? labels[key] : "Đang cập nhật";
  return `<span class="ao-badge" data-tone="${esc(key)}">${label}</span>`;
}

// Giữ đúng thứ tự cột giữa tiêu đề và dữ liệu xuất ra Excel.
function exportOrders(orders) {
  const rows = [["Mã đơn", "Người nhận", "Sản phẩm đầu tiên", "SL", "Ngày đặt", "Tổng tiền (đ)", "Thanh toán", "Xử lý"],
    ...orders.map(o => [o.order_code, o.recipient_name, o.first_product_name, Number(o.total_quantity),
      when(o.created_at), Number(o.grand_total), payments[o.payment_status], stages[o.order_status]])];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(orderWorkbook(rows));
  link.download = "Memoria-don-hang.xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function row(order) {
  const extras = Number(order.item_count) - 1;
  const pending = order.cancel_requested ? '<small class="ao-flag">Chờ duyệt hủy</small>' : "";
  const customerCancelled = order.order_status === "cancelled" && order.customer_cancelled_at ? `<small>Khách đã hủy · ${when(order.customer_cancelled_at)}</small>` : "";
  const check = needsCheck(order) ? '<small class="ao-flag">Cần kiểm tra</small>' : "";
  return `<tr>
    <td><div class="ao-code"><input type="checkbox" data-select="${Number(order.order_id)}" aria-label="Chọn ${code(order)}">
      <button type="button" data-quick="${Number(order.order_id)}" title="Xem nhanh" aria-label="Xem nhanh ${code(order)}">${code(order)}</button></div></td>
    <td>${esc(order.recipient_name)}<small>${esc(String(order.recipient_phone || "").replace(/^(...).*?(...)$/, "$1••••$2"))}</small></td>
    <td>${order.first_product_id ? `<b class="ao-sku">SP${Number(order.first_product_id)}</b> ` : ""}${esc(order.first_product_name || "—")}<small>${extras > 0 ? "+" + extras + " dòng khác · " : ""}${Number(order.total_quantity ?? order.item_count)} sản phẩm</small></td>
    <td><time>${when(order.created_at)}</time></td>
    <td class="ao-money">${money(order.grand_total)}</td>
    <td>${badge(order.payment_status, payments)}</td>
    <td><div class="ao-stage">${badge(order.order_status, stages)}${customerCancelled}${pending || check ? `<div class="ao-notes">${pending}${check}</div>` : ""}</div></td>
    <td><button type="button" class="btn btn--secondary" data-open-order="${Number(order.order_id)}"
      aria-label="Xem chi tiết đơn ${code(order)}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>Xem chi tiết</span></button></td>
  </tr>`;
}

function product(item) {
  const options = (Array.isArray(item.options) ? item.options : []).map(option =>
    typeof option === "string" ? option : [option.option_label, option.value_label].filter(Boolean).join(": "));
  // Hiển thị riêng từng thành phần trong sản phẩm dạng bộ.
  const components = (item.components || []).map(part =>
    `Thành phần ${Number(part.component_no)} · Thiết kế #${Number(part.design_id)}`);
  const meta = [...options, ...components, item.personal_note].filter(Boolean);
  if (item.design_id) meta.push("Thiết kế #" + Number(item.design_id));
  const catalog = globalThis.products?.find(entry => item.product_id
    ? entry.id === Number(item.product_id) : entry.name === item.product_name);
  const thumb = catalog?.image ? `<img src="${esc(catalog.image)}" alt="" width="64" height="64">` : "";
  const quantity = Number(item.quantity);
  const surcharge = Number(item.surcharge_per_unit ?? 0);
  const unitPrice = item.unit_price == null ? "" : money(Number(item.unit_price) + surcharge);
  const priceDetails = quantity > 1 && item.additional_copy_unit_price != null
    ? `${unitPrice} + ${quantity - 1} × ${money(Number(item.additional_copy_unit_price) + surcharge)}`
    : `${unitPrice} × ${quantity}`;
  return `<li><div class="ao-item">${thumb}<div>${item.product_id ? `<b class="ao-sku">SP${Number(item.product_id)}</b>` : ""}<strong>${esc(item.product_name)}</strong>
    ${meta.map(value => `<small>${esc(value)}</small>`).join("")}</div></div>
    <div class="ao-price"><strong>${money(item.line_total)}</strong>
      <small>${priceDetails}</small></div></li>`;
}

const nextActions = { approved: ["in_production", "Bắt đầu sản xuất"], in_production: ["handed_over", "Xác nhận bàn giao vận chuyển"], handed_over: ["completed", "Hoàn thành đơn"] };
function detailView(order) {
  const action = nextActions[order.order_status];
  const cancelledAt = order.customer_cancelled_at || (order.history || []).find(event => event.to_status === "cancelled" && event.actor_type === "customer")?.created_at;
  const pending = order.cancel_request?.status === "pending" || (!!order.cancel_reason && order.order_status !== "cancelled");
  const address = [order.address_detail, order.ward, order.district, order.province].filter(Boolean).join(", ");
  // Dựng lịch sử xử lý theo thứ tự sự kiện máy chủ trả về.
  const history = (order.history || []).map(event => `<li>
    <time>${when(event.created_at)}</time><div>${esc(stages[event.to_status] || ({cancel_requested:"Khách yêu cầu hủy",cancel_rejected:"Đã từ chối yêu cầu hủy"})[event.to_status] || "Cập nhật đơn")}
    ${event.reason ? `<small>${esc(event.reason)}</small>` : ""}</div></li>`).join("");
  const note = [order.delivery_note, order.customer_note].filter(Boolean).join(" · ");
  const stamp = when(order.created_at);
  const mobileStamp = stamp === "—" ? stamp : new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(new Date(order.created_at)).replace(/^(\d\d:\d\d)[, ]+(.+)$/, "$2 • $1");
  return `<section class="ao-actions" aria-label="Thao tác đơn hàng">${order.order_status === "cancelled" && cancelledAt ? `<p>Khách đã hủy · ${when(cancelledAt)}</p>` : ""}${order.cancel_request?.status === "rejected" ? `<p>Yêu cầu hủy đã bị từ chối · ${esc(order.cancel_request.decision_reason || "")}</p>` : ""}${order.refund_manual ? "<p>Đã hủy đơn · Cần xử lý hoàn tiền thủ công</p>" : ""}${pending ? '<p>Chờ duyệt hủy</p><button class="btn btn--primary" type="button" data-cancel-approve>Duyệt hủy đơn</button><button class="btn btn--secondary" type="button" data-cancel-reject>Từ chối yêu cầu hủy</button>' : action ? `<button class="btn btn--primary" type="button" data-transition="${action[0]}">${action[1]}</button>` : ""}<div data-write-message role="status"></div></section><div class="ao-meta">Đặt lúc ${stamp}</div>
    <section class="ao-overview"><h3><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17V3h15v15a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1h11a4 4 0 0 0 3 4M9 8h7m-7 4h7"/></svg>Tổng quan đơn hàng</h3>
      <div class="ao-line">Ngày đặt hàng <strong>${mobileStamp}</strong></div>
      ${note ? `<small>Ghi chú từ khách hàng</small><div class="ao-note">${esc(note)}</div>` : ""}
    </section>
    ${needsCheck(order) ? '<p class="ao-warning">Cần kiểm tra trạng thái đơn. Hệ thống chưa xác nhận thanh toán.</p>' : ""}
    ${order.cancel_reason ? `<p class="ao-warning">${order.order_status === "cancelled" ? "Lý do hủy" : "Chờ duyệt hủy"} · ${esc(order.cancel_reason)}</p>` : ""}
    <div class="ao-columns">
      <div>
        <section><h3>Sản phẩm trong đơn <span class="ao-sku">${order.items.length} mục</span></h3><ul class="ao-products">${order.items.map(product).join("")}</ul></section>
        <section><h3>Thông tin thanh toán</h3><div class="ao-line">
          ${esc(order.payment_method === "VNPAY" ? "VNPay Sandbox" : order.payment_method || "—")}
          ${badge(order.payment_status, payments)}</div></section>
        <section><h3>Xử lý và giao hàng</h3><div class="ao-line">Trạng thái đơn ${badge(order.order_status, stages)}</div>
          <div class="ao-line">Vận chuyển <strong>${esc(({not_ready:"Chưa sẵn sàng",ready_to_ship:"Sẵn sàng giao",shipping:"Đang vận chuyển",delivered:"Đã giao",delivery_failed:"Giao thất bại"})[order.shipment?.status] || "Chưa có thông tin từ hệ thống")}</strong></div><div class="ao-line">Phí giao hàng <strong>${money(order.shipping_fee)}</strong></div></section>
        ${history ? `<section><h3>Lịch sử hoạt động</h3><ol class="ao-history">${history}</ol></section>` : ""}
      </div>
      <div>
    <section class="ao-recipient"><h3>Thông tin người nhận</h3>
      <strong>${esc(order.recipient_name)}</strong> · ${esc(order.recipient_phone)}
      ${order.user_id ? `<small>Mã tài khoản · ${Number(order.user_id)}</small>` : ""}
    </section>
    <section class="ao-address"><h3>Địa chỉ giao hàng</h3><div>${esc(address)}</div>${note ? `<small>Ghi chú · ${esc(note)}</small>` : ""}
    </section>
    <section class="ao-summary"><h3><span>Tóm tắt đơn hàng</span><span class="ao-mobile-summary"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M6 20h12"/></svg>Tóm tắt tài chính</span></h3>
    <dl class="ao-totals">
      <div><dt>Tổng tiền sản phẩm</dt><dd>${money(order.subtotal)}</dd></div>
      ${order.discount_total ? `<div><dt>Giảm giá ${esc(order.voucher_code)}</dt><dd>−${money(order.discount_total)}</dd></div>` : ""}
      <div><dt>Phí giao hàng</dt><dd>${money(order.shipping_fee)}</dd></div>
      <div><dt>Tổng thanh toán</dt><dd>${money(order.grand_total)}</dd></div>
    </dl>
    </section></div></div>`;
}

function showState(box, kind, text, action = "") {
  box.hidden = false;
  box.dataset.adminState = kind;
  box.setAttribute("role", kind === "error" ? "alert" : "status");
  box.innerHTML = `<span>${esc(text)}</span>${action}`;
}

function showError(box, error) {
  if (error.status === 401) {
    showState(box, "error", "Vui lòng đăng nhập bằng tài khoản quản trị.",
      '<a class="btn btn--secondary" href="login.html?next=%2Fadmin.html%23orders">Đăng nhập</a>');
  } else if (error.status === 403) {
    showState(box, "error", "Tài khoản này không có quyền xem đơn hàng của cửa hàng.");
  } else {
    showState(box, "error", error.status === 404 ? "Không tìm thấy đơn hàng." : "Không tải được dữ liệu. Vui lòng thử lại.",
      '<button type="button" class="btn btn--secondary" data-retry>Thử lại</button>');
  }
}

export function loadAdminOrders(root) {
  if (!root || root.dataset.mounted === "true") return;
  root.dataset.mounted = "true";
  root.innerHTML = `
    <div data-order-list>
    <form class="ao-tools" novalidate role="search" aria-label="Lọc đơn hàng">
      <div class="ao-search">
        <input type="search" name="q" maxlength="100" aria-label="Tìm theo mã đơn, người nhận hoặc số điện thoại" placeholder="Tìm theo mã đơn, người nhận hoặc SĐT…">
        <button type="submit" class="ao-search-submit" aria-label="Tìm kiếm đơn hàng" title="Tìm kiếm">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        </button>
      </div>
      <select name="status" aria-label="Trạng thái xử lý">
        <option value="">Trạng thái đơn</option>
        ${Object.entries(stages).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}
      </select>
      <select name="payment" aria-label="Trạng thái thanh toán">
        <option value="">Thanh toán</option>
        ${Object.entries(payments).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}
      </select>
      <div class="ao-range">
        <label>Từ <input type="date" name="from" min="1900-01-01"></label>
        <label>Đến <input type="date" name="to" min="1900-01-01"></label>
        <label class="ao-cancel"><input type="checkbox" name="cancel_requested"> Có yêu cầu hủy</label>
        <button type="button" class="ao-reset" data-reset>↻ Đặt lại</button>
        <span aria-live="polite" data-date-error></span>
      </div>
    </form>
    <div class="ao-info"><label><input type="checkbox" data-all disabled> Chọn nhiều</label>
      <div id="ao-notices" popover><strong>Thông báo đơn hàng</strong><div></div></div>
      <button type="button" data-export disabled>⇩ Xuất Excel</button></div>
    <div class="ao-bulk" hidden><strong role="status"></strong><button type="button" data-export>Xuất Excel</button>
      <button type="button" data-clear>Bỏ chọn</button></div>
    <div class="admin-state" data-list-state></div>
    <div class="admin-table-scroll"><table data-orders-table hidden aria-label="Danh sách đơn hàng">
      <thead><tr>${["Mã đơn", "Người nhận", "Sản phẩm", "Ngày đặt", "Tổng tiền", "Thanh toán", "Xử lý", "Chi tiết"]
        .map(label => `<th scope="col">${label}</th>`).join("")}</tr></thead><tbody></tbody>
    </table></div>
    <nav class="ao-pager" aria-label="Phân trang đơn hàng" hidden>
      <span data-count role="status"></span><button type="button" aria-label="Trang trước" data-page="prev">‹</button>
      <div data-pages></div><button type="button" aria-label="Trang sau" data-page="next">›</button>
    </nav></div>
    <dialog class="ao-dialog" aria-labelledby="ao-title">
      <nav class="ao-crumb" aria-label="Điều hướng đơn hàng"><a href="#orders">Quản lý đơn hàng</a>
        <span aria-hidden="true">/</span><span aria-current="page">Chi tiết đơn hàng</span></nav>
      <div class="ao-top"><h2 id="ao-title">Chi tiết đơn hàng</h2>
        <button type="button" data-order-close class="btn btn--secondary" aria-label="Quay lại danh sách">← <span>Quay lại</span></button>
        <button type="button" data-copy-code hidden aria-label="Sao chép mã đơn"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><rect x="8" y="3" width="12" height="14" rx="2"/><path d="M5 7H4v14h12v-1"/></svg></button>
        <small role="status" data-copy-status></small></div>
      <div class="admin-state" data-detail-state></div>
      <div data-order-detail></div>
    </dialog>
    <dialog class="ao-quick" aria-labelledby="ao-quick-title">
      <div class="ao-top"><h2 id="ao-quick-title"></h2><button type="button" data-dismiss aria-label="Đóng">×</button></div>
      <div data-preview></div>
      <div class="ao-line"><button class="btn btn--secondary" data-dismiss>Đóng</button>
      <button class="btn btn--primary" data-full>Xem chi tiết đầy đủ</button></div>
    </dialog>`;

  const find = selector => root.querySelector(selector);
  const form = find("form");
  const table = find("table");
  const pager = find(".ao-pager");
  const listState = find("[data-list-state]");
  const reset = find("[data-reset]");
  const dialog = find("dialog");
  const listView = find("[data-order-list]");
  const heading = root.closest("[data-admin-panel]")?.querySelector(".ao-heading");
  const detail = find("[data-order-detail]");
  const detailState = find("[data-detail-state]");
  let currentOrder;
  let writing = false;
  let filters = {};
  let page = 1;
  let opener;
  let request;
  let listRequest;
  let rows = [];
  const all = find("[data-all]");
  const quick = find(".ao-quick");
  let quickButton;
  // Đối chiếu ô chọn với dòng dữ liệu cùng vị trí trên trang hiện tại.
  const selected = () => rows.filter((_, i) => table.tBodies[0].rows[i]?.querySelector("[data-select]")?.checked);
  const bell = root.closest("[data-admin-panel]")?.querySelector(".ao-bell");
  const notices = find("#ao-notices div");
  function updateNotices(message) {
    if (!bell || !notices) return;
    const alerts = rows.filter(o => o.cancel_requested || needsCheck(o) || o.payment_status === "needs_review");
    bell.toggleAttribute("data-alert", alerts.length > 0);
    notices.innerHTML = alerts.map(o => `<p>${code(o)} · ${o.cancel_requested ? "Chờ duyệt hủy" : "Cần kiểm tra thanh toán"}</p>`).join("") ||
      esc(message || "Không có cảnh báo trên trang này.");
  }
  function syncSelection() {
    const count = selected().length;
    all.disabled = find("[data-export]").disabled = !rows.length;
    all.checked = !!count && count === rows.length;
    all.indeterminate = !!count && count < rows.length;
    find(".ao-bulk").hidden = !count;
    find(".ao-bulk strong").textContent = "Đã chọn " + count + " đơn hàng";
    find("[data-export]").title = count ? "Xuất các đơn đã chọn" : "Xuất trang hiện tại";
  }
  function selectPage(checked) {
    table.querySelectorAll("[data-select]").forEach(input => { input.checked = checked; });
    syncSelection();
  }
  all.addEventListener("change", () => selectPage(all.checked));
  table.addEventListener("change", syncSelection);

  function preview(button) {
    quickButton = button;
    // Dùng dữ liệu đã tải để xem nhanh đơn theo mã trên nút.
    const order = rows.find(o => String(o.order_id) === button.dataset.quick);
    find("#ao-quick-title").textContent = order.order_code;
    find("[data-preview]").innerHTML = orderPreview(order);
    quick.showModal();
  }

  async function list(next = 1) {
    // Hủy yêu cầu trước để kết quả cũ không ghi đè trang mới.
    listRequest?.abort();
    const current = listRequest = new AbortController();
    page = next;
    const params = new URLSearchParams({ page: String(page), ...filters });
    root.setAttribute("aria-busy", "true");
    rows = [];
    syncSelection();
    reset.disabled = true;
    find("[data-count]").textContent = "";
    table.hidden = pager.hidden = true;
    find("tbody").replaceChildren();
    updateNotices("Đang tải…");
    showState(listState, "loading", "Đang tải danh sách đơn hàng…");
    try {
      const { data } = await apiRequest("admin/orders?" + params, { cache: "no-store", signal: current.signal });
      if (current.signal.aborted) return;
      rows = data.orders;
      updateNotices();
      const offset = (page - 1) * data.page_size;
      find("[data-count]").textContent = `Hiển thị ${offset + 1}–${offset + rows.length} trong tổng số ${data.total} đơn hàng`;
      if (!data.orders.length) {
        showState(listState, "empty", !Object.keys(filters).length ? "Chưa có đơn hàng nào." : "Không có đơn hàng phù hợp.", Object.keys(filters).length ? '<button type="button" class="btn btn--secondary" data-reset>Xóa bộ lọc</button>' : "");
        return;
      }
      find("tbody").innerHTML = data.orders.map(row).join("");
      syncSelection();
      table.hidden = false;
      listState.hidden = true;
      const pages = Math.ceil(data.total / data.page_size);
      pager.hidden = false;
      const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter(n => n >= 1 && n <= pages);
      find("[data-pages]").innerHTML = numbers.map((n, i) =>
        (n - numbers[i - 1] > 1 ? " … " : "") + `<button type="button" data-number="${n}" ${n === page ? 'aria-current="page" disabled' : ""}>${n}</button>`).join("");
      find('[data-page="prev"]').disabled = page <= 1;
      find('[data-page="next"]').disabled = page >= pages;
    } catch (error) {
      if (!current.signal.aborted) {
        updateNotices("Chưa tải được danh sách.");
        showError(listState, error);
      }
    } finally {
      if (current === listRequest) {
        root.setAttribute("aria-busy", "false");
        reset.disabled = false;
      }
    }
  }

  async function openOrder(button) {
    if (writing) return;
    opener = button;
    // Dừng tải chi tiết đơn trước khi chuyển sang đơn khác.
    request?.abort();
    const current = request = new AbortController();
    detail.replaceChildren();
    find("[data-copy-code]").hidden = true;
    find("[data-copy-status]").textContent = "";
    find("#ao-title").textContent = "Chi tiết đơn hàng";
    dialog.setAttribute("aria-busy", "true");
    showState(detailState, "loading", "Đang tải chi tiết đơn hàng…");
    if (!dialog.open) {
      listView.hidden = true;
      if (heading) heading.hidden = true;
      if (dialog.show) dialog.show();
      else dialog.setAttribute("open", "");
    }
    find("[data-order-close]").focus();
    dialog.scrollIntoView?.({ block: "start" });
    try {
      const id = button.dataset.openOrder;
      const { data } = await apiRequest("admin/orders/" + encodeURIComponent(id), { cache: "no-store", signal: current.signal });
      if (current.signal.aborted) return;
      if (String(data.order_id) !== id) throw new Error("Sai mã đơn");
      find("#ao-title").innerHTML = `<b>Chi tiết đơn hàng</b> <span>${code(data)}</span>`;
      find("[data-copy-code]").hidden = false;
      if (data.payment_method) {
        // Vẫn hiển thị chi tiết đơn nếu chưa lấy được thông tin vận chuyển.
        try { const shipping = await apiRequest("shipping/" + encodeURIComponent(id), {cache:"no-store",signal:current.signal}); data.shipment = shipping.data; } catch { /* Nếu API giao hàng lỗi, vẫn giữ chi tiết đơn để người quản trị xem. */ }
        if (current.signal.aborted) return;
      }
      currentOrder = data;
      detail.innerHTML = detailView(data);
      detailState.hidden = true;
    } catch (error) {
      if (!current.signal.aborted) showError(detailState, error);
    } finally {
      if (request === current) dialog.setAttribute("aria-busy", "false");
    }
  }

  // Khóa thao tác trong lúc đang ghi để hai lần bấm không gửi hai yêu cầu cập nhật.
  // Hành động gửi theo mã đơn và nút hiện tại. Sau khi ghi thành công, mở lại dữ liệu chi tiết thay vì đoán trạng thái mới.
  async function writeOrder(button) {
    if (writing || !currentOrder) return;
    const order = currentOrder, id = String(order.order_id);
    const reject = button.hasAttribute("data-cancel-reject");
    const approve = button.hasAttribute("data-cancel-approve");
    const cancellation = approve || reject;
    let reason;
    if (reject) {
      const input = globalThis.prompt("Lý do từ chối yêu cầu hủy · " + order.order_code + " (1–1000 ký tự)");
      if (input === null) return;
      reason = input.trim();
      if (!reason || reason.length > 1000) { find("[data-write-message]").textContent = "Nhập lý do từ 1 đến 1000 ký tự."; return; }
    }
    const label = reject ? "Từ chối yêu cầu hủy" : approve ? "Duyệt hủy đơn" : nextActions[order.order_status]?.[1];
    if (!label) return;
    const message = label + " · " + order.order_code + (approve ? "\nLý do: " + (order.cancel_request?.reason || order.cancel_reason || "Không có thông tin") + "\nĐơn sẽ bị hủy; thanh toán đã trả giữ nguyên. Cần xử lý hoàn tiền thủ công." : reject ? "\nLý do từ chối: " + reason + "\nĐơn giữ nguyên trạng thái và có thể sản xuất khi đủ điều kiện." : "?");
    if (!globalThis.confirm(message)) return;
    writing = true;
    dialog.querySelectorAll("button").forEach(node => { node.disabled = true; });
    let notice, failed = false;
    try {
      const { data } = await apiRequest("admin/orders/" + encodeURIComponent(id) + (cancellation ? (reject ? "/cancel/reject" : "/cancel/approve") : "/status"), { method: cancellation ? "POST" : "PATCH", body: JSON.stringify(cancellation ? {...(order.cancel_request?.request_id != null ? {request_id: order.cancel_request.request_id} : {}), ...(reject ? {reason} : {})} : {status: button.dataset.transition}) });
      notice = data?.refund_manual ? "Đã hủy đơn · Cần xử lý hoàn tiền thủ công" : reject ? "Đã từ chối yêu cầu hủy. Đơn giữ nguyên trạng thái." : "Đã cập nhật đơn hàng.";
    } catch (error) { failed = true; notice = error.message; }

    // Tải lại trang hiện tại sau khi xử lý đơn để giữ vị trí trong danh sách.
    await list(page);
    writing = false;
    await openOrder({dataset:{openOrder:id},focus(){}});
    const feedback = find("[data-write-message]") || detailState;
    feedback.hidden = false; feedback.setAttribute("role", failed ? "alert" : "status"); feedback.textContent = notice;
  }
  find("[data-copy-code]").addEventListener("click", async () => {
    const value = find("#ao-title span").textContent;
    const feedback = find("[data-copy-status]");
    try {
      await navigator.clipboard.writeText(value);
      feedback.textContent = "Đã sao chép";
    } catch {
      feedback.textContent = "Hãy chọn mã để sao chép.";
    }
  });

  find(".ao-crumb a").addEventListener("click", event => {
    event.preventDefault();
    closeOrder();
  });

  function closeOrder() {
    if (writing) return;
    request?.abort();
    if (dialog.close) dialog.close();
    else dialog.removeAttribute("open");
    detail.replaceChildren();
    listView.hidden = false;
    if (heading) heading.hidden = false;
    opener?.focus();
  }

  const doc = root.ownerDocument;
  const toggle = doc.querySelector("#admin-menu-toggle");
  doc.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialog.open && toggle && !toggle.hidden && toggle.getAttribute("aria-expanded") === "true") {
      event.stopPropagation();
      toggle.click();
      toggle.focus();
    }
  }, true);
  root.ownerDocument.addEventListener("keydown", event => {
    if (dialog.open && !notices?.parentElement.matches(":popover-open") && event.key === "Escape" && !event.defaultPrevented) closeOrder();
  });
  function dateLimits() {
    const { from, to } = form.elements;
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    from.max = to.value && to.value < today ? to.value : today;
    to.max = today;
    to.min = from.value && from.value <= today ? from.value : "1900-01-01";
    return today;
  }
  dateLimits();
  for (const input of [form.elements.from, form.elements.to]) {
    input.addEventListener("focus", dateLimits);
  }
  // Chuẩn hóa bộ lọc ngày/trạng thái trước lúc đọc dữ liệu và quay về trang đầu khi người quản trị thay đổi điều kiện.
  function applyFilters() {
    const { q, status, cancel_requested, payment, from, to } = form.elements;
    const today = dateLimits();
    let message = "";
    if (from.value > today || to.value > today) message = "Chỉ chọn ngày hôm nay hoặc trước đó.";
    else if (from.value && to.value && from.value > to.value) message = "Ngày kết thúc không được trước ngày bắt đầu.";
    else if (!from.validity.valid || !to.validity.valid) message = "Vui lòng nhập ngày hợp lệ.";
    find("[data-date-error]").textContent = message;
    if (message) {
      listRequest?.abort();
      table.hidden = pager.hidden = listState.hidden = true;
      rows = [];
      updateNotices(message);
      find("tbody").replaceChildren();
      syncSelection();
      reset.disabled = false;
      return;
    }
    filters = {};
    if (q.value.trim()) filters.q = q.value.trim();
    if (payment.value) filters.payment = payment.value;
    if (from.value) filters.from = from.value;
    if (to.value) filters.to = to.value;
    if (status.value) filters.status = status.value;
    if (cancel_requested.checked) filters.cancel_requested = "1";
    list();
  }
  for (const name of ["status", "payment", "from", "to"]) form.elements[name].addEventListener("change", applyFilters);
  form.elements.cancel_requested.addEventListener("change", applyFilters);
  form.addEventListener("submit", event => {
    event.preventDefault();
    applyFilters();
  });
  root.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    const keys = button.dataset;
    if ("transition" in keys || "cancelApprove" in keys || "cancelReject" in keys) { void writeOrder(button); return; }
    if ("quick" in keys) preview(button);
    if ("dismiss" in keys) quick.close();
    if ("full" in keys) {
      quick.close();
      openOrder(quickButton.closest("tr").querySelector("[data-open-order]"));
    }
    if ("export" in keys) exportOrders(selected().length ? selected() : rows);
    if ("clear" in keys) selectPage(false);
    if ("number" in keys) list(Number(keys.number));
    if ("openOrder" in keys) openOrder(button);
    if ("orderClose" in keys) closeOrder();
    if ("retry" in keys) dialog.contains(button) ? openOrder(opener) : list(page);
    if ("page" in keys) list(page + (keys.page === "next" ? 1 : -1));
    if ("reset" in keys) { form.reset(); applyFilters(); }
  });
  root.ownerDocument.addEventListener("admin:pagechange", () => {
    if (quick.open && root.closest("[data-admin-panel]")?.hidden) quick.close();
    if (dialog.open && root.closest("[data-admin-panel]")?.hidden) closeOrder();
  });
  list();
}

export function mountAdminOrders(doc) {
  const panel = doc.querySelector('[data-admin-panel="orders"]');
  if (!panel || panel.dataset.ordersBound) return;
  panel.dataset.ordersBound = "true";
  const open = () => {
    if (!panel.hidden) loadAdminOrders(panel.querySelector("#admin-orders-content"));
  };
  doc.addEventListener("admin:pagechange", open);
  open();
}

if (typeof document !== "undefined") mountAdminOrders(document);
