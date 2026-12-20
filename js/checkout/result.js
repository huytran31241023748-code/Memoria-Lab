import { apiRequest } from "../core/api-client.js";
import { formatVnd, escapeHtml } from "./summary.js";
import { requestVnpayUrl } from "./payment.js";
import { canPayAgain, hasVnpayReturn, mountPaymentResult } from "../payment-result/index.js";

// Trang xác nhận chỉ đọc đơn theo quyền. Khối của Vũ Huy xác minh kết quả khi VNPay chuyển về.
const stages = {
  awaiting_payment: "Chờ thanh toán", approved: "Chờ sản xuất",
  in_production: "Đang in và đóng gói", handed_over: "Đang giao",
  completed: "Hoàn thành", cancelled: "Đã hủy",
};
const requiresPayment = new Set(["approved", "in_production", "handed_over", "completed"]);
const payments = {
  unpaid: "Chưa thanh toán", paid: "Đã thanh toán", needs_review: "Đang đối soát",
  refund_requested: "Đang yêu cầu hoàn tiền", refunded: "Đã hoàn tiền",
};
const icons = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  cancel: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  refund: '<path d="M3 11a9 9 0 1 1 2.6 7.4M3 5v6h6m6-2h-4a1.5 1.5 0 1 0 0 3h2a1.5 1.5 0 1 1 0 3H9m3-8v2m0 6v2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 4-4 3 3 5-6 5 6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
};
const icon = name => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const shopping = '<a class="text-link" href="products.html">Tiếp tục mua sắm</a>';
const validId = id => Number.isSafeInteger(id) && id > 0 && id <= 2147483647;
const localTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
});

// Hạn của đơn do backend cấp. Hạn 15 phút của từng URL do API VNPay xử lý riêng.
function deadline(order) {
  return order.payment_due_at ? Date.parse(order.payment_due_at) : Date.parse(order.created_at) + 24 * 3600_000;
}

function resultState(order, verification) {
  const payment = order.payment_status;
  // Hai mã cũ dùng nhãn tương thích của trang tài khoản, không mở lại bước duyệt.
  const stage = ["pending_review", "needs_revision"].includes(order.order_status) ? "approved" : order.order_status;
  const due = deadline(order);
  const base = { stage: stages[stage] || "Đang cập nhật", icon: "info", title: "Thông tin đơn hàng" };
  const waiting = stage === "awaiting_payment" && payment === "unpaid";
  if (requiresPayment.has(stage) && payment !== "paid") {
    base.stage = "Đang kiểm tra";
    if (payment === "unpaid") {
      return { ...base, title: "Cần kiểm tra trạng thái đơn",
        note: "Hệ thống chưa xác nhận khoản thanh toán. Vui lòng liên hệ hỗ trợ để kiểm tra đơn hàng.", support: true };
    }
  }
  if (payment === "refund_requested" || payment === "refunded") {
    return { ...base, icon: "refund", title: payment === "refunded" ? "Hoàn tiền hoàn tất" : "Yêu cầu hoàn tiền" };
  }
  if (stage === "cancelled") {
    const cancelled = { ...base, icon: "cancel", title: "Đơn hàng đã hủy" };
    if (payment === "paid") {
      return { ...cancelled, support: true,
        note: "Đơn đã hủy sau khi thanh toán. Cửa hàng sẽ liên hệ với bạn để xử lý hoàn tiền thủ công." };
    }
    return cancelled;
  }
  if (payment === "needs_review" && verification !== "under_review") {
    return { ...base, title: "Đang kiểm tra giao dịch", note: "Vui lòng đợi kết quả đối soát và không thanh toán lại." };
  }
  if (order.cancel_request?.status === "pending") return { ...base, icon: "clock", title: "Đã nhận yêu cầu hủy" };
  // Kết quả của lần giao dịch đang kiểm tra có thể khác trạng thái thanh toán của cả đơn.
  if (verification === "under_review" || verification === "awaiting_verification") {
    return { ...base, icon: verification === "under_review" ? "info" : "clock" };
  }
  if (payment === "paid") {
    if (stage === "awaiting_payment") base.stage = "Đang cập nhật";
    return { ...base, icon: "check", title: "Thanh toán thành công" };
  }
  if (waiting && due <= Date.now()) {
    return { ...base, icon: "clock", title: "Đã hết hạn thanh toán", stage: "Hết hạn thanh toán" };
  }
  if (waiting && order.can_pay === true && Number.isFinite(due) && canPayAgain(order)) {
    return { ...base, icon: "clock", title: "Đặt hàng thành công", due };
  }
  return base;
}

function itemMarkup(item) {
  const parts = item.components?.length ? item.components : [item];
  const previews = parts.filter(part => validId(part.design_id) && validId(part.version_id) && part.preview_file_id);
  const size = item.specs?.["Kích thước / quy cách"] || item.specs?.physical_size || item.specs?.size;
  const options = (Array.isArray(item.options) ? item.options : []).map(option =>
    typeof option === "string" ? option : [option?.option_label, option?.value_label || option?.label].filter(Boolean).join(": "));
  const meta = [typeof size === "string" && size, ...options].filter(Boolean);
  return `<li class="order-result__item">
    <div class="order-result__thumb" data-product="${Number(item.product_id)}" aria-hidden="true">
      ${icon("image")}
      ${(previews.length ? previews : [null]).map(part => `<img alt="" decoding="async" hidden
        ${part ? `data-preview="/api/designs/${part.design_id}/assets/${part.version_id}/preview"` : ""}>`).join("")}
    </div>
    <div class="order-result__info">
      <h3>${escapeHtml(item.product_name)}</h3>
      ${meta.map(value => `<p>${escapeHtml(value)}</p>`).join("")}
    </div>
    <span class="order-result__qty" aria-label="Số lượng ${Number(item.quantity)}">×${Number(item.quantity)}</span>
    <strong class="order-result__price">${formatVnd(item.line_total)}</strong>
  </li>`;
}

// Dùng ảnh của phiên bản đã đặt. Khi thiếu ảnh, chỉ lấy đường dẫn ảnh từ danh mục công khai.
function loadThumbnails(box) {
  let catalog;
  for (const img of box.querySelectorAll("[data-product] img")) {
    const productId = Number(img.parentElement.dataset.product);
    const fallback = async () => {
      if (!validId(productId)) return;
      catalog ??= apiRequest("products").then(({ data }) => Array.isArray(data) ? data : []).catch(() => []);
      const product = (await catalog).find(item => Number(item.id) === productId);
      if (!img.isConnected || !product?.image || !URL.canParse(product.image, box.ownerDocument.baseURI)) return;
      const url = new URL(product.image, box.ownerDocument.baseURI);
      if (url.origin === box.ownerDocument.location.origin) img.src = url.href;
    };
    img.onload = () => { img.hidden = false; };
    if (img.dataset.preview) {
      img.addEventListener("error", fallback, { once: true });
      img.src = img.dataset.preview;
    } else {
      fallback();
    }
  }
}

// PR #55 thêm vùng chi tiết vào account.html. Bản chưa tích hợp vẫn dùng trang chi tiết sẵn có.
async function connectAccount(link, orderId) {
  try {
    const response = await fetch("account.html", { cache: "no-cache" });
    if (response.ok && (await response.text()).includes("data-orders-detail")) {
      link.href = `account.html#orders/${orderId}`;
    }
  } catch {
    // Giữ liên kết cục bộ khi không tải được trang tài khoản.
  }
}

// Tùy trạng thái đơn và lần giao dịch đang xác minh, chỉ dựng thao tác thanh toán hoặc theo dõi mà khách có thể thực hiện lúc này.
function markup(order, state, fromVnpay, retry) {
  const { stage, title, due, note, support } = state;
  const showPay = due && !fromVnpay;
  const date = due || Date.parse(order.created_at);
  const address = [order.address_detail, order.ward, order.district, order.province].filter(Boolean).join(", ");
  const recipient = [order.recipient_name, order.recipient_phone].filter(Boolean).map(escapeHtml).join(" · ");
  const voucher = order.voucher_code ? ` (${escapeHtml(order.voucher_code)})` : "";
  const actions = `<div class="order-result__actions">
      ${showPay ? '<button class="btn btn--primary" type="button" data-pay-now>Tiếp tục thanh toán</button>' : ""}
      <a class="btn ${showPay || fromVnpay ? "btn--secondary" : "btn--primary"}" data-detail href="order-detail.html?order=${order.order_id}">Xem chi tiết đơn hàng</a>
      ${support ? '<a class="btn btn--secondary" href="contact.html">Liên hệ hỗ trợ</a>' : ""}
    </div>`;
  return `
    <div class="order-result__head">
      <span class="order-result__icon order-result__icon--${state.icon}">${icon(state.icon)}</span>
      <div><h2>${fromVnpay ? "Chi tiết đơn hàng" : title}</h2>
        <p>Mã đơn <strong>${escapeHtml(order.order_code)}</strong></p></div>
    </div>
    <dl class="order-result__facts">
      <div><dt>Trạng thái đơn</dt><dd>${stage}</dd></div>
      <div><dt>Thanh toán${order.payment_method === "VNPAY" ? " · VNPay" : ""}</dt>
        <dd>${payments[order.payment_status] || "Đang cập nhật"}</dd></div>
      ${Number.isFinite(date) ? `<div><dt>${due ? "Hạn thanh toán" : "Ngày đặt"}</dt>
        <dd><time datetime="${new Date(date).toISOString()}">${localTime.format(date)}</time></dd></div>` : ""}
    </dl>
    ${note ? `<p class="order-result__note">${note}</p>` : ""}
    ${showPay ? `<p class="order-result__note" role="alert" data-pay-message ${retry ? "" : "hidden"}>${retry ? "Chưa mở được VNPay. Bạn có thể thử lại trên đơn này." : ""}</p>` : ""}
    ${showPay ? actions : ""}
    <div class="order-result__breakdown">
      <ul class="order-result__items" aria-label="Sản phẩm đã đặt">${order.items.map(itemMarkup).join("")}</ul>
      <div class="order-result__recap">
        <div class="order-result__address">${icon("pin")}<div>
          <h3>Thông tin nhận hàng</h3><p>${recipient}</p><p>${escapeHtml(address)}</p>
        </div></div>
        <dl class="cart-summary__list">
          <div class="cart-summary__row"><dt>Tổng tiền sản phẩm</dt><dd>${formatVnd(order.subtotal)}</dd></div>
          ${order.discount_total ? `<div class="cart-summary__row cart-summary__row--discount"><dt>Giảm giá${voucher}</dt><dd>−${formatVnd(order.discount_total)}</dd></div>` : ""}
          <div class="cart-summary__row"><dt>Phí giao hàng</dt><dd>${order.shipping_fee ? formatVnd(order.shipping_fee) : "Miễn phí"}</dd></div>
          <div class="cart-summary__row cart-summary__row--total"><dt>Tổng thanh toán</dt><dd>${formatVnd(order.grand_total)}</dd></div>
        </dl>
      </div>
    </div>
    <div class="order-result__footer">
      ${showPay ? "" : actions}
      <div class="order-result__shop">${shopping}</div>
    </div>`;
}

function showError(box, status) {
  const login = status === 401;
  const missing = status === 404 || status === 403;
  const title = login ? "Vui lòng đăng nhập" : missing ? "Không tìm thấy đơn hàng" : "Chưa tải được đơn hàng";
  const message = login ? "Đăng nhập bằng tài khoản đã đặt đơn ở tab mới, sau đó quay lại đây và bấm Thử lại."
    : missing ? "Kiểm tra lại đường dẫn hoặc tìm đơn trong danh sách đơn hàng." : "Vui lòng kiểm tra kết nối và thử lại.";
  box.hidden = false;
  box.setAttribute("aria-busy", "false");
  box.innerHTML = `<div class="order-result__head"><span class="order-result__icon">${icon("info")}</span>
      <h2>${title}</h2><p>${message}</p></div>
    <div class="order-result__actions">
      ${login ? '<a class="btn btn--primary" href="login.html" target="_blank" rel="noopener">Đăng nhập</a>' : ""}
      ${missing ? '<a class="btn btn--primary" href="orders.html">Đơn hàng của tôi</a>'
        : `<button class="btn ${login ? "btn--secondary" : "btn--primary"}" type="button" data-reload>Thử lại</button>`}
    </div>`;
  box.querySelector("[data-reload]")?.addEventListener("click", () => box.ownerDocument.defaultView.location.reload());
}

async function readOrder(id) {
  const { data } = await apiRequest(`orders/${id}`, { cache: "no-store" });
  if (data?.order_id !== id || !Array.isArray(data.items)) {
    throw Object.assign(new Error("Không tìm thấy đơn hàng."), { status: 404 });
  }
  return data;
}

export async function mountOrderResult(document) {
  const box = document.querySelector("[data-order-result-page] #order-result");
  if (!box) return;
  const win = document.defaultView;
  const params = new URL(win.location.href).searchParams;
  const fromVnpay = hasVnpayReturn(win.location);
  const payment = document.getElementById("payment-result");
  let timer;
  let verification;
  let revision = 0;

  const steps = document.querySelector("[data-order-result-page] .order-steps");
  function clearOrder() {
    if (steps) steps.dataset.step = "2";
    revision++;
    win.clearTimeout(timer);
    payment.removeAttribute("data-payable");
    box.hidden = true;
    box.replaceChildren();
  }

  // Khách có thể vừa thanh toán hoặc yêu cầu hủy ở tab khác.
  async function continuePayment(id) {
    try {
      const current = await readOrder(id);
      if (!resultState(current, verification).due) {
        display(current);
        throw new Error("Đơn hàng này hiện không thể thanh toán lại.");
      }
      return await requestVnpayUrl(id);
    } catch (error) {
      if ([401, 403, 404].includes(error.status)) {
        clearOrder();
        showError(box, error.status);
      } else if (error.status === 409) {
        await loadOrder(id);
      }
      throw error;
    }
  }

  function display(order) {
    win.clearTimeout(timer);
    const state = resultState(order, verification);
    if (steps) steps.dataset.step = state.icon === "check" ? "3" : "2";
    box.hidden = false;
    box.innerHTML = markup(order, state, fromVnpay, params.get("pay") === "retry");
    box.setAttribute("aria-busy", "false");
    loadThumbnails(box);
    connectAccount(box.querySelector("[data-detail]"), order.order_id);
    payment.toggleAttribute("data-payable", Boolean(state.due));
    if (!state.due) return;

    const pay = box.querySelector("[data-pay-now]");
    function refreshAtDeadline() {
      payment.removeAttribute("data-payable");
      pay?.remove();
      box.setAttribute("aria-busy", "true");
      return loadOrder(order.order_id);
    }
    const remaining = state.due - Date.now();
    if (remaining <= 24 * 3600_000) timer = win.setTimeout(refreshAtDeadline, Math.max(0, remaining));
    if (!pay) return;
    pay.addEventListener("click", async () => {
      if (pay.disabled) return;
      if (!resultState(order, verification).due) return refreshAtDeadline();
      const message = box.querySelector("[data-pay-message]");
      message.hidden = true;
      pay.disabled = true;
      pay.textContent = "Đang chuyển sang VNPay…";
      try {
        win.location.href = await continuePayment(order.order_id);
      } catch {
        if (!pay.isConnected) return;
        message.textContent = "Chưa mở được VNPay. Vui lòng thử lại sau.";
        message.hidden = false;
        pay.disabled = false;
        pay.textContent = "Tiếp tục thanh toán";
      }
    });
  }

  async function loadOrder(id, request = readOrder(id)) {
    const current = ++revision;
    try {
      const order = await request;
      if (revision === current) display(order);
    } catch (error) {
      if (revision !== current) return;
      clearOrder();
      showError(box, error.status);
    }
  }

  if (!fromVnpay) {
    const value = params.get("order");
    if (!/^\d+$/.test(value || "") || !validId(Number(value))) return showError(box, 404);
    return loadOrder(Number(value));
  }

  // Đọc lại quyền xem đơn sau mỗi lần xác minh, kể cả khi trạng thái không đổi.
  // Hai khối cùng dùng một lần đọc, không lấy ID từ tham số order của URL Return.
  box.hidden = true;
  let verifiedId, detailRequest, rendering;
  await mountPaymentResult(payment, win.location, {
    requestPayUrl: continuePayment,
    setTimer: (fn, ms) => win.setTimeout(fn, ms),
    async request(resource, options) {
      if (resource.startsWith("orders/")) {
        if (!validId(verifiedId) || resource !== `orders/${verifiedId}`) throw new Error("Mã đơn không khớp.");
        return { data: await detailRequest };
      }
      try {
        const response = await apiRequest(resource, options);
        const view = response.data;
        if (!validId(view?.order_id)) {
          clearOrder();
          return response;
        }
        verifiedId = view.order_id;
        verification = view.display_status;
        detailRequest = readOrder(verifiedId);
        rendering = loadOrder(verifiedId, detailRequest);
        return response;
      } catch (error) {
        clearOrder();
        throw error;
      }
    },
  });
  await rendering;
}
