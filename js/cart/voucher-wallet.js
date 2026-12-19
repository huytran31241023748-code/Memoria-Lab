/* Ví mã giảm giá ở giỏ hàng: danh sách mã sổ ra dưới dòng "Mã giảm giá". Chỉ hiển thị:
 * - Danh sách mã lấy từ GET /api/vouchers/available (có cả mã hết lượt / vừa hết hạn để khách biết).
 * - Số tiền giảm / số tiền còn thiếu lấy từ POST /api/cart/voucher-preview nên trình duyệt không tự tính giảm giá.
 */
(() => {
  "use strict";
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dateText = (iso) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
  };
  const daysLeft = (iso, now) => Math.ceil((new Date(iso).getTime() - now) / 86400000);
  const CLOSED = { expired: "Đã hết hạn", used_up: "Đã hết lượt", used_by_you: "Bạn đã dùng mã này" };

  const shortMoney = (value, money) => (value >= 1000 && value % 1000 === 0 ? `${value / 1000}K` : money(value));
  function title(voucher, money) {
    if (voucher.type === "percent") return `Giảm ${voucher.value}%${voucher.max_discount ? ` · tối đa ${shortMoney(voucher.max_discount, money)}` : ""}`;
    return `Giảm ${shortMoney(voucher.value, money)}`;
  }

  function conditions(voucher, money, productName) {
    return [
      voucher.min_order > 0 ? `Áp dụng cho đơn có tiền hàng từ ${money(voucher.min_order)}.` : "Không yêu cầu giá trị đơn tối thiểu.",
      voucher.type === "percent" && voucher.max_discount ? `Giảm tối đa ${money(voucher.max_discount)} mỗi đơn.` : "",
      voucher.scope === "product" && voucher.product_ids?.length
        ? `Chỉ áp dụng cho: ${voucher.product_ids.map((id) => productName(id)).join(", ")}.` : "Áp dụng cho mọi sản phẩm.",
      "Không áp dụng cho sản phẩm đang có giá khuyến mãi.",
      voucher.remaining_for_you != null && voucher.state === "available" ? `Bạn còn ${voucher.remaining_for_you} lượt dùng mã này.` : "",
      "Mỗi đơn hàng dùng một mã.",
      `Hiệu lực đến hết ${dateText(voucher.ends_at)}.`,
    ].filter(Boolean);
  }

  // Mã giảm nhiều nhất trong các mã dùng được cho các dòng đang chọn.
  function pickBest(vouchers, previews) {
    let best = null;
    for (const voucher of vouchers) {
      const result = previews.get(voucher.code);
      if (voucher.state !== "available" || !result?.valid || !(result.discount_total > 0)) continue;
      if (!best || result.discount_total > previews.get(best).discount_total) best = voucher.code;
    }
    return best;
  }

  // Thẻ mã ngang gọn: cuống màu bên trái, thông tin bên phải, nút tick tròn, nhãn "Tốt nhất" ở góc.
  function card(voucher, { result, applied, best, money, productName, now }) {
    const closed = voucher.state !== "available";
    const valid = !closed && result?.valid === true;
    const missing = !closed && result?.reason_code === "VOUCHER_MIN_ORDER_NOT_MET" ? Number(result.missing_amount) || 0 : 0;
    const left = daysLeft(voucher.ends_at, now);
    const expiry = dateText(voucher.ends_at);
    const short = (value) => shortMoney(value, money);
    const sub = missing ? `<span class="voucher-card__need">Mua thêm ${money(missing)} để dùng</span>`
      : valid ? `<span class="voucher-card__save">Tiết kiệm ${money(result.discount_total)}</span>`
        : `Đơn tối thiểu ${short(voucher.min_order)}`;
    const used = voucher.used_percent;
    const usage = closed ? `<span class="voucher-card__tag">${CLOSED[voucher.state] || "Không dùng được"}</span>`
      : used != null ? `<span class="voucher-card__bar" aria-hidden="true"><span style="width:${Math.max(used, 4)}%"></span></span>` : "";
    const usedText = closed || used == null ? "" : `Đã dùng ${used}%`;
    const id = `wallet-${esc(voucher.code)}`;
    return `
      <li class="voucher-card${valid ? "" : " is-unavailable"}${closed ? " is-closed" : ""}${applied === voucher.code ? " is-applied" : ""}${best === voucher.code ? " is-best" : ""}">
        ${best === voucher.code ? '<span class="voucher-card__badge">Tốt nhất</span>' : ""}
        <input type="checkbox" class="voucher-card__pick" name="wallet-choice" id="${id}" value="${esc(voucher.code)}" data-wallet-choice
          ${applied === voucher.code ? "checked" : ""} ${valid ? "" : "disabled"} aria-label="Chọn mã ${esc(voucher.code)}">
        <div class="voucher-card__stub">
          <span class="voucher-card__amount">${voucher.type === "percent" ? `${voucher.value}%` : short(voucher.value)}</span>
          <span class="voucher-card__brand">${esc(voucher.code)}</span>
        </div>
        <div class="voucher-card__body">
          <span class="voucher-card__title">${esc(title(voucher, money))}</span>
          <span class="voucher-card__sub">${sub}</span>
          ${usage ? `<span class="voucher-card__usage">${usage}${usedText}</span>` : ""}
        </div>
        <div class="voucher-card__foot">
          <span class="voucher-card__expiry${!closed && left <= 3 ? " is-soon" : ""}">HSD ${expiry}</span>
          <button type="button" class="voucher-card__terms-btn" data-voucher-terms aria-expanded="false" aria-controls="${id}-terms">Điều kiện</button>
        </div>
        <ul class="voucher-card__terms" id="${id}-terms" hidden>${conditions(voucher, money, productName).map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
      </li>`;
  }

  function renderPanel({ vouchers, previews, applied, best, money, productName, hasSelection, now = Date.now() }) {
    if (!vouchers.length) return '<p class="voucher-wallet__empty">Hiện chưa có mã giảm giá nào. Bạn vẫn có thể nhập mã bên dưới.</p>';
    const score = (v) => (v.state !== "available" ? -2 : previews.get(v.code)?.valid ? previews.get(v.code).discount_total : -1);
    const ordered = [...vouchers].sort((a, b) => score(b) - score(a));
    return `${hasSelection ? "" : '<p class="voucher-wallet__note">Chọn sản phẩm đã hoàn thiện để xem mã nào dùng được.</p>'}
      <ul class="voucher-wallet__list" role="list">${ordered.map((voucher) => card(voucher, {
        result: previews.get(voucher.code), applied, best, money, productName, now,
      })).join("")}</ul>
      ${applied ? '<button type="button" class="voucher-wallet__clear" data-wallet-clear>Bỏ chọn mã</button>' : ""}`;
  }

  // Dùng lại danh sách hiện có để giữ lựa chọn và trạng thái điều kiện.
  function expandWallet(form, card) {
    const panel = form.querySelector(".cart-voucher__wallet");
    const opener = form.querySelector("[data-wallet-expand]");
    if (!panel || !opener || opener.disabled || panel.closest("dialog")) return;
    const hidden = panel.hidden;
    const scrollTop = panel.scrollTop;
    const dialog = document.createElement("dialog");
    dialog.className = "wallet-dialog";
    dialog.setAttribute("aria-labelledby", "wallet-dialog-title");
    dialog.innerHTML = `
      <header><h2 id="wallet-dialog-title">Ví mã giảm giá</h2>
        <button type="button" aria-label="Đóng ví mã giảm giá" autofocus>✕</button>
      </header>`;
    panel.before(dialog);
    dialog.append(panel);
    panel.hidden = false;
    dialog.addEventListener("close", () => {
      panel.hidden = hidden;
      dialog.replaceWith(panel);
      panel.scrollTop = scrollTop;
      opener.focus({ preventScroll: true });
    }, { once: true });
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog || event.target.closest("[data-wallet-clear]")) dialog.close();
    });
    dialog.addEventListener("change", (event) => {
      if (event.target.matches("[data-wallet-choice]")) dialog.close();
    });
    dialog.showModal();
    if (card) panel.scrollTop = card.offsetTop - (panel.clientHeight - card.offsetHeight) / 2;
  }

  document.addEventListener("click", (event) => {
    const form = event.target.closest?.(".cart-voucher--wallet");
    if (!form || event.target.closest("dialog, [data-wallet-choice], [data-voucher-terms], .voucher-card__terms")) return;
    const card = event.target.closest(".voucher-card");
    if (card || event.target.closest("[data-wallet-expand]")) expandWallet(form, card);
  });

  // Nút "Điều kiện" trên thẻ mã: mở / đóng danh sách điều kiện ngay dưới thẻ.
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("[data-voucher-terms]");
    if (!button) return;
    const list = document.getElementById(button.getAttribute("aria-controls"));
    if (!list) return;
    list.hidden = !list.hidden;
    button.setAttribute("aria-expanded", String(!list.hidden));
  });

  window.MemoriaVoucherWallet = { title, conditions, pickBest, renderPanel, dateText };
})();
