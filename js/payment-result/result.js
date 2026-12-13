import { apiRequest } from "../core/api-client.js";
import { requestVnpayUrl } from "../checkout/payment.js";
// Vũ Huy: khối kết quả thanh toán VNPay gắn vào order-result.html của Quyên (quy định 10, 10.1, 10.2).
// - Chỉ gửi tham số vnp_* lên GET /api/payments/vnpay/return; backend kiểm tra chữ ký, mã website,
//   lần thử, số tiền, tiền tệ. Trình duyệt KHÔNG kết luận từ vnp_ResponseCode hay tham số nào trên URL.
// - Return chỉ đọc. Thanh toán chỉ được ghi nhận khi backend xử lý IPN hợp lệ.
// - order_id lấy từ kết quả backend đã xác minh. Chi tiết đơn đọc qua GET /api/orders/:id (Quyên, kiểm tra chủ đơn).
// - Tải lại trang/kiểm tra lại chỉ gọi GET: không tạo lần thử, đơn, email hay QR mới.
// - "Tiếp tục thanh toán" gọi POST /api/payments/vnpay/create (backend dùng lại URL còn hạn, từ chối đơn đã paid).
// - Hành động sau mua chỉ mở khi backend xác nhận paid:
//   · Tải thành phẩm: GET /api/designs/:designId/assets/:versionId/print (Vanh/Yến; chủ đơn, đã thanh toán, file ready).
//     Kiểm tra trước bằng HEAD; chưa sẵn sàng thì hiện "Đang chuẩn bị ảnh thành phẩm", không đưa link lỗi.
//   · Tạo trang kỷ niệm: chỉ dòng SP7 có memory_id → memory-edit.html?order_item_id=<ID dòng> (API của Huy leader).

const VNP_PARAM = /^vnp_[A-Za-z]+$/;
const FINAL_STATUSES = new Set(["paid_verified", "failed", "cancelled", "expired", "under_review", "refund_requested", "refunded"]);
const QR_PRODUCT_ID = 7;
const COMBO_PRODUCT_ID = 8;
const COMBO_COMPONENTS = [1, 2]; // SP8: hai thành phần (QUY ƯỚC CHUNG)
const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

// Có phải trình duyệt vừa được VNPay chuyển về không.
export function hasVnpayReturn(location) {
  return new URL(location.href).searchParams.has("vnp_TxnRef");
}

// Chỉ giữ tham số vnp_* (bỏ order, pay… của trang) để gửi nguyên văn cho backend kiểm tra chữ ký.
export function buildReturnQuery(location) {
  const source = new URL(location.href).searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of source) {
    if (VNP_PARAM.test(key)) query.append(key, value);
  }
  return query.toString();
}

// Nội dung và nhóm nút cho từng trạng thái backend trả về (bảng quy định 10).
// actions: recheck | view_order | pay_again | support. Không đưa tham số thô hay chữ ký ra giao diện.
export function describePaymentResult(view) {
  const status = view?.display_status;
  if (status === "paid_verified" && view?.paid_by_other_attempt) {
    return { tone: "success", title: "Đơn đã được thanh toán", message: "Đơn này đã được thanh toán bằng một giao dịch khác. Giao dịch bạn vừa thực hiện không được ghi nhận; nếu bị trừ tiền hai lần, vui lòng liên hệ hỗ trợ.", final: true, actions: ["view_order", "support"] };
  }
  if (status === "paid_verified") {
    return { tone: "success", title: "Thanh toán thành công", message: "Hệ thống đã xác minh thanh toán VNPay Sandbox cho đơn này.", final: true, actions: ["view_order"] };
  }
  if (status === "refund_requested" || status === "refunded") {
    return { tone: "neutral", title: status === "refunded" ? "Đơn đã được hoàn tiền" : "Đơn đang được xử lý hoàn tiền", message: "Trạng thái thanh toán của đơn đã thay đổi sau giao dịch này. Vui lòng xem đơn hàng hoặc liên hệ hỗ trợ.", final: true, actions: ["view_order", "support"] };
  }
  if (status === "failed") {
    return { tone: "error", title: "Thanh toán chưa thành công", message: "Chưa ghi nhận thanh toán thành công. Đơn hàng vẫn được giữ; bạn có thể thanh toán lại trên chính đơn này.", final: true, actions: ["pay_again", "view_order"] };
  }
  if (status === "cancelled") {
    return { tone: "neutral", title: "Bạn đã hủy giao dịch", message: "Giao dịch chưa hoàn tất. Việc hủy giao dịch không hủy đơn hàng; đơn vẫn chờ thanh toán.", final: true, actions: ["pay_again", "view_order"] };
  }
  if (status === "expired") {
    return { tone: "neutral", title: "Yêu cầu thanh toán đã hết hạn", message: "Đường dẫn thanh toán đã hết hạn. Chưa ghi nhận thanh toán; bạn có thể thanh toán lại nếu đơn còn trong thời hạn.", final: true, actions: ["pay_again", "view_order"] };
  }
  if (status === "under_review") {
    return { tone: "warning", title: "Chưa xác định được kết quả thanh toán", message: "Chưa có kết luận đáng tin cậy, giao dịch cần được kiểm tra. Vui lòng không thanh toán lại; liên hệ hỗ trợ nếu cần.", final: true, actions: ["recheck", "view_order", "support"] };
  }
  // awaiting_verification: VNPay đã chuyển về nhưng IPN chưa cập nhật. Không coi là thành công hay thất bại.
  const hint = view?.gateway_outcome === "cancelled"
    ? " VNPay báo bạn đã hủy giao dịch; hệ thống đang chờ xác nhận chính thức."
    : view?.gateway_outcome === "failed"
      ? " VNPay báo giao dịch chưa thành công; hệ thống đang chờ xác nhận chính thức."
      : "";
  return { tone: "pending", title: "Đang xác minh thanh toán", message: `Hệ thống đang kiểm tra kết quả thanh toán.${hint} Vui lòng không thanh toán lại trong lúc này.`, final: false, actions: ["view_order", "recheck"] };
}

// Lỗi khi gọi API Return: "chưa xác định", không kết luận thanh toán.
export function describeReturnError(error) {
  if (error?.code === "VNPAY_SIGNATURE_INVALID" || error?.code === "VNPAY_RETURN_INVALID") {
    return { tone: "error", title: "Không xác minh được kết quả thanh toán", message: "Thông tin trả về từ cổng thanh toán không hợp lệ nên chưa có kết luận. Trạng thái đơn chỉ được lấy từ hệ thống.", final: true, actions: ["recheck", "view_order", "support"] };
  }
  if (error?.code === "PAYMENT_ATTEMPT_NOT_FOUND") {
    return { tone: "error", title: "Không tìm thấy giao dịch", message: "Không tìm thấy giao dịch thanh toán tương ứng nên chưa có kết luận.", final: true, actions: ["recheck", "view_order", "support"] };
  }
  return { tone: "error", title: "Chưa tải được kết quả thanh toán", message: "Không kết nối được hệ thống nên chưa có kết luận. Vui lòng kiểm tra lại.", final: false, actions: ["recheck", "view_order", "support"] };
}

export async function verifyVnpayReturn(location, request = apiRequest) {
  const { data } = await request(`payments/vnpay/return?${buildReturnQuery(location)}`, { cache: "no-store" });
  return data;
}

// Đơn còn được thanh toán lại (backend vẫn kiểm tra lại khi tạo yêu cầu).
export function canPayAgain(order, now = Date.now()) {
  if (!order || order.can_pay === false || order.payment_method !== "VNPAY") return false;
  if (order.payment_status !== "unpaid" || order.order_status !== "awaiting_payment") return false;
  return !order.payment_due_at || Date.parse(order.payment_due_at) > now;
}

function assetUrl(part) {
  if (!part?.design_id || !part?.version_id) return null; // thiếu thiết kế/phiên bản: chưa có gì để tải
  return `/api/designs/${encodeURIComponent(part.design_id)}/assets/${encodeURIComponent(part.version_id)}/print`;
}

// Danh sách thành phẩm cần hiển thị: SP8 luôn có đủ 2 mục theo thành phần (thiếu thành phần nào thì mục đó
// "Đang chuẩn bị"), sản phẩm khác một mục mỗi dòng. url = null nghĩa là chưa có file để kiểm tra.
export function listFinalAssets(order) {
  const assets = [];
  for (const item of order?.items || []) {
    const components = item.components || [];
    if (item.product_id === COMBO_PRODUCT_ID || components.length) {
      const numbers = item.product_id === COMBO_PRODUCT_ID
        ? [...new Set([...COMBO_COMPONENTS, ...components.map((part) => part.component_no)])]
        : components.map((part) => part.component_no);
      for (const no of numbers) {
        const part = components.find((entry) => entry.component_no === no);
        assets.push({ orderItemId: item.order_item_id, label: `${item.product_name} — thành phần ${no}`, url: assetUrl(part) });
      }
    } else {
      const url = item.product_id === QR_PRODUCT_ID && order.order_id
        ? `/api/orders/${encodeURIComponent(order.order_id)}/items/${encodeURIComponent(item.order_item_id)}/print`
        : assetUrl(item);
      assets.push({ orderItemId: item.order_item_id, label: item.product_name, url });
    }
  }
  return assets;
}

// Dòng SP7 có mã kỷ niệm đã cấp khi tạo đơn. Sản phẩm khác (kể cả SP1) không có nút này.
export function listMemoryLinks(order) {
  return (order?.items || [])
    .filter((item) => item.product_id === QR_PRODUCT_ID && item.memory_id && item.order_item_id)
    .map((item) => ({ orderItemId: item.order_item_id, label: item.product_name, href: `memory-edit.html?order_item_id=${encodeURIComponent(item.order_item_id)}` }));
}

// Chỉ coi là sẵn sàng khi API trả 200 cho đúng phiên người dùng. 403/404/409/lỗi mạng: chưa sẵn sàng.
async function defaultProbeAsset(url) {
  try {
    const response = await fetch(url, { method: "HEAD", credentials: "same-origin", cache: "no-store" });
    return response.ok;
  } catch {
    return false;
  }
}

function button(doc, text, data) {
  const el = doc.createElement("button");
  el.type = "button";
  el.className = "btn btn--secondary";
  el.textContent = text;
  el.dataset[data] = "";
  return el;
}

function link(doc, text, href, extra = {}) {
  const el = doc.createElement("a");
  el.className = "btn btn--secondary";
  el.href = href;
  el.textContent = text;
  for (const [key, value] of Object.entries(extra)) el.setAttribute(key, value);
  return el;
}

function render(container, description, state) {
  const doc = container.ownerDocument;
  const { checking, paying, orderId, view, order, payable, assets, memories, payError } = state; // state.orderError: mã HTTP khi đọc đơn lỗi
  container.className = `payment-result payment-result--${checking ? "pending" : description.tone}`;
  container.setAttribute("aria-busy", checking || paying ? "true" : "false");
  container.replaceChildren();

  const head = doc.createElement("div");
  head.className = "payment-result__head";
  const pending = description.tone === "pending" || checking;
  const marker = doc.createElement("span");
  marker.className = pending ? "payment-result__marker payment-result__marker--loading" : "payment-result__marker";
  marker.setAttribute("aria-hidden", "true");
  const copy = doc.createElement("div");
  const title = doc.createElement("h2");
  title.className = "payment-result__title";
  title.textContent = checking ? "Đang xác minh thanh toán" : description.title;

  const message = doc.createElement("p");
  message.className = "payment-result__message";
  message.textContent = checking ? "Hệ thống đang kiểm tra kết quả thanh toán…" : description.message;
  copy.append(title, message);
  head.append(marker, copy);
  container.append(head);

  const afterPurchase = !checking && view?.display_status === "paid_verified"
    && order?.payment_status === "paid" && order.order_status !== "cancelled";

  if (afterPurchase && memories.length) {
    const memoryPanel = doc.createElement("section");
    memoryPanel.className = "payment-result__memory";
    const heading = doc.createElement("h3");
    heading.className = "payment-result__memory-title";
    heading.textContent = "Trang kỷ niệm QR";
    memoryPanel.append(heading);
    for (const memory of memories) {
      const row = doc.createElement("div");
      row.className = "payment-result__memory-row";
      const product = doc.createElement("p");
      product.textContent = memory.label;
      const action = link(doc, "Tạo trang kỷ niệm", memory.href);
      const productName = doc.createElement("span");
      productName.className = "sr-only";
      productName.textContent = `: ${memory.label}`;
      action.append(productName);
      action.classList.replace("btn--secondary", "btn--primary");
      row.append(product, action);
      memoryPanel.append(row);
    }
    container.append(memoryPanel);
  }

  // Thành công: mã đơn, số tiền, trạng thái — lấy từ backend, và chỉ hiện khi API chi tiết đơn
  // đã xác nhận quyền xem đơn (401/403/lỗi: không lộ thông tin riêng của đơn qua Return công khai).
  if (!checking && view?.display_status === "paid_verified" && order && !state.orderError) {
    const facts = doc.createElement("dl");
    facts.className = "payment-result__facts";
    for (const [term, value] of [
      ["Mã đơn", view.order_code],
      ["Số tiền", Number.isFinite(Number(view.order_total ?? view.amount)) ? currency.format(Number(view.order_total ?? view.amount)) : "—"],
      ["Trạng thái", "Đã thanh toán (hệ thống đã xác minh)"],
    ]) {
      const dt = doc.createElement("dt");
      dt.textContent = term;
      const dd = doc.createElement("dd");
      dd.textContent = value ?? "—";
      const fact = doc.createElement("div");
      fact.append(dt, dd);
      facts.append(fact);
    }
    container.append(facts);
  }

  if (!checking && state.orderError && orderId && ["paid_verified", "failed", "cancelled", "expired"].includes(view?.display_status)) {
    const note = doc.createElement("p");
    note.className = "payment-result__note";
    note.textContent = state.orderError === 401
      ? "Đăng nhập bằng tài khoản đã đặt đơn để xem chi tiết đơn, thanh toán lại hoặc tải thành phẩm."
      : "Không tải được chi tiết đơn cho tài khoản hiện tại nên chưa mở thêm thao tác.";
    container.append(note);
  }

  if (payError) {
    const error = doc.createElement("p");
    error.className = "payment-result__error";
    error.setAttribute("role", "alert");
    error.textContent = payError;
    container.append(error);
  }

  const actions = doc.createElement("div");
  actions.className = "payment-result__actions";
  for (const action of checking ? ["view_order", "recheck"] : description.actions) {
    if (action === "recheck") {
      const recheck = button(doc, checking ? "Đang kiểm tra…" : "Kiểm tra lại trạng thái", "paymentRecheck");
      recheck.classList.replace("btn--secondary", "btn--primary");
      recheck.disabled = Boolean(checking || paying);
      actions.append(recheck);
    } else if (action === "view_order" && orderId) {
      actions.append(link(doc, "Xem đơn hàng", "#order-result"));
    } else if (action === "pay_again" && payable && order?.payment_status === "unpaid") {
      const pay = button(doc, paying ? "Đang chuyển sang VNPay…" : "Tiếp tục thanh toán", "paymentRetry");
      pay.classList.replace("btn--secondary", "btn--primary");
      pay.disabled = Boolean(paying);
      actions.append(pay);
    } else if (action === "support") {
      actions.append(link(doc, "Liên hệ hỗ trợ", "contact.html"));
    }
  }
  if (actions.childElementCount) container.append(actions);

  // Sau mua (chỉ khi backend xác nhận paid).
  if (afterPurchase && assets.length) {
    const after = doc.createElement("div");
    after.className = "payment-result__after";
    const heading = doc.createElement("h3");
    heading.textContent = "Ảnh thành phẩm";
    const files = doc.createElement("ul");
    files.className = "payment-result__files";
    for (const asset of assets) {
      const row = doc.createElement("li");
      row.className = "payment-result__asset";
      const preview = doc.createElement("div");
      preview.className = "payment-result__asset-preview";
      const caption = doc.createElement("div");
      caption.className = "payment-result__asset-caption";
      if (asset.ready) {
        const img = doc.createElement("img");
        img.alt = `Ảnh thành phẩm của ${asset.label}`;
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        img.addEventListener("error", () => {
          const fallback = doc.createElement("span");
          fallback.textContent = "Không tải được ảnh xem trước";
          preview.replaceChildren(fallback);
        }, { once: true });
        img.src = asset.url;
        preview.append(img);

        const download = link(doc, "Tải thành phẩm", asset.url, { download: "" });
        const accessibleLabel = doc.createElement("span");
        accessibleLabel.className = "sr-only";
        accessibleLabel.textContent = `: ${asset.label}`;
        download.append(accessibleLabel);
        const name = doc.createElement("strong");
        name.textContent = asset.label;
        caption.append(name, download);
      } else {
        row.classList.add("payment-result__asset--pending");
        preview.setAttribute("aria-hidden", "true");
        preview.textContent = "…";
        const status = doc.createElement("span");
        status.className = "payment-result__asset-status";
        status.textContent = `${asset.label}: Đang chuẩn bị ảnh thành phẩm`;
        caption.append(status);
      }
      row.append(preview, caption);
      files.append(row);
    }
    after.append(heading, files);
    container.append(after);
  }
}

// Gắn khối kết quả thanh toán vào container do trang của Quyên cung cấp.
// Trả Promise { orderId, view } sau lần xác minh đầu (orderId = null nếu không xác minh được).
// options.onStatusChange(view): gọi mỗi khi trạng thái backend đổi (để trang tải lại phần đơn).
export function mountPaymentResult(container, location, options = {}) {
  const {
    request = apiRequest,
    requestPayUrl = requestVnpayUrl,
    navigate = (url) => location.assign(url),
    probeAsset = defaultProbeAsset,
    pollIntervalMs = 5000,
    maxAutoChecks = 6,
    onStatusChange = () => {},
    setTimer = (fn, ms) => setTimeout(fn, ms),
  } = options;
  if (!container || !hasVnpayReturn(location)) return Promise.resolve(null);

  const state = { checking: false, paying: false, orderId: null, view: null, order: null, orderError: null, payable: false, assets: [], memories: [], payError: "" };
  let description = describePaymentResult(null);
  let lastStatus = null;
  let autoChecks = 0;
  let timerPending = false;

  const draw = () => render(container, description, state);

  // Chi tiết đơn qua API của Quyên (kiểm tra chủ đơn). Lỗi thì không mở hành động phụ thuộc đơn.
  async function loadOrder() {
    try {
      const { data } = await request(`orders/${encodeURIComponent(state.orderId)}`, { cache: "no-store" });
      state.orderError = null;
      return data;
    } catch (error) {
      state.orderError = error?.status || "error"; // 401/403: không mở hành động, không hiện dữ liệu đơn
      return null;
    }
  }

  async function check() {
    if (state.checking || state.paying) return null;
    state.checking = true;
    state.payError = "";
    draw();
    let view = null;
    try {
      view = await verifyVnpayReturn(location, request);
      state.view = view;
      state.orderId = Number.isSafeInteger(view?.order_id) ? view.order_id : null;
      description = describePaymentResult(view);
      state.orderError = null;
      state.order = state.orderId && ["paid_verified", "failed", "cancelled", "expired"].includes(view.display_status) ? await loadOrder() : null;
      state.payable = canPayAgain(state.order);
      state.assets = [];
      state.memories = [];
      if (view.display_status === "paid_verified" && state.order?.payment_status === "paid" && state.order.order_status !== "cancelled") {
        state.memories = listMemoryLinks(state.order);
        state.assets = await Promise.all(listFinalAssets(state.order).map(async (asset) => ({ ...asset, ready: asset.url ? await probeAsset(asset.url) : false })));
      }
      if (view.display_status !== lastStatus) {
        lastStatus = view.display_status;
        onStatusChange(view);
      }
      if (!FINAL_STATUSES.has(view.display_status) && autoChecks < maxAutoChecks && !timerPending) {
        autoChecks += 1;
        timerPending = true;
        setTimer(() => { timerPending = false; return check(); }, pollIntervalMs);
      }
    } catch (error) {
      // Xác minh lần này lỗi: bỏ toàn bộ dữ liệu và hành động của lần kiểm tra trước
      // (kết quả, chi tiết đơn, thanh toán lại, link tải, trang kỷ niệm) để không hiện thông tin cũ.
      Object.assign(state, { view: null, orderId: null, order: null, orderError: null, payable: false, assets: [], memories: [] });
      lastStatus = null;
      description = describeReturnError(error);
    } finally {
      state.checking = false;
      draw();
    }
    return view;
  }

  async function payAgain() {
    if (state.paying || state.checking || !state.payable || !state.orderId) return;
    state.paying = true;
    state.payError = "";
    draw();
    try {
      navigate(await requestPayUrl(state.orderId));
    } catch (error) {
      state.paying = false;
      state.payError = error?.code === "ORDER_ALREADY_PAID"
        ? "Đơn đã được thanh toán. Vui lòng kiểm tra lại trạng thái."
        : error?.message || "Chưa mở được cổng VNPay. Vui lòng thử lại.";
      if (["ORDER_ALREADY_PAID", "PAYMENT_WINDOW_EXPIRED"].includes(error?.code)) state.payable = false;
      draw();
    }
  }

  container.addEventListener("click", (event) => {
    if (event.target.closest("[data-payment-recheck]")) check();
    else if (event.target.closest("[data-payment-retry]")) payAgain();
  });

  return check().then((view) => ({ orderId: state.orderId, view }));
}
