/* Memoria Lab – Vũ Huy: khối "Dành riêng cho bạn" trên trang chủ.
 * Ba trạng thái do server quyết định theo dữ liệu thật: khách mới (phổ biến), đã tìm/xem (sở thích),
 * đã có đơn thanh toán (gợi ý tiếp theo). Dùng lại createProductCard của render-products.js nên giữ nguyên
 * ảnh, giá, "Xem chi tiết" và "Thêm vào giỏ". Không hiển thị điểm số kỹ thuật. */
(() => {
  "use strict";
  const LIMIT = 4;
  const OFFLINE = {
    title: "Khám phá những món quà dành cho bạn",
    description: "Gợi ý cá nhân tạm thời chưa tải được. Bạn có thể xem các sản phẩm của Memoria Lab dưới đây."
  };

  // Ghép dữ liệu API với danh mục đang có trên trang (ảnh/tên dự phòng) giống cách trang chủ hiện tại làm.
  function mergeProduct(product) {
    const local = (Array.isArray(window.products) ? window.products : [])
      .find((item) => String(item.id) === String(product.id));
    return { ...(local || {}), originalPrice: null, promotion: null, ...product, image: product.image || local?.image || "" };
  }

  function decorateCard(card, item) {
    card.classList.add("home-recommendation__card");
    card.dataset.recoProduct = String(item.productId);
    card.dataset.recoReason = item.reasonCode || "";
    const body = card.querySelector(".product-card__body") || card;
    const category = body.querySelector(".product-card__category");
    const title = body.querySelector("h3");
    const actions = body.querySelector(".product-card__actions");
    const price = actions?.querySelector(".product-card__price");

    // Cùng một sản phẩm có thể có ở khối nổi bật. Dùng ID riêng cho nhãn của thẻ gợi ý.
    if (title?.id) {
      title.id = "recommendation-" + title.id;
      card.setAttribute("aria-labelledby", title.id);
    }

    // Gom danh mục và tên vào một hàng. Các hàng còn lại dành riêng cho lý do, giá và nút.
    const identity = document.createElement("div");
    identity.className = "home-recommendation__identity";
    if (category) identity.appendChild(category);
    if (title) identity.appendChild(title);
    body.prepend(identity);
    const reason = document.createElement("p");
    reason.className = "home-recommendation__reason";
    reason.dataset.reasonCode = item.reasonCode || "";
    reason.textContent = item.reason || "Gợi ý để bạn khám phá";
    identity.after(reason);
    if (price) body.insertBefore(price, actions);
    return card;
  }

  function setCopy(section, state, title, description) {
    section.dataset.state = state;
    section.querySelector("[data-reco-title]").textContent = title;
    section.querySelector("[data-reco-description]").textContent = description;
  }

  function showLoading(list) {
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < LIMIT; index += 1) {
      const placeholder = document.createElement("div");
      placeholder.className = "home-recommendation__skeleton";
      placeholder.setAttribute("aria-hidden", "true");
      fragment.appendChild(placeholder);
    }
    const status = document.createElement("p");
    status.className = "home-recommendation__status";
    status.setAttribute("role", "status");
    status.textContent = "Đang chọn gợi ý cho bạn…";
    fragment.appendChild(status);
    list.replaceChildren(fragment);
  }

  function showCards(list, items) {
    // Thêm sản phẩm thiếu vào danh mục chung để nút "Thêm vào giỏ" của render-products tìm được.
    if (Array.isArray(window.products)) {
      for (const item of items) {
        if (!window.products.some((product) => String(product.id) === String(item.productId))) {
          window.products.push(mergeProduct(item.product));
        }
      }
    }
    const fragment = document.createDocumentFragment();
    for (const item of items) fragment.appendChild(decorateCard(window.createProductCard(mergeProduct(item.product)), item));
    list.replaceChildren(fragment);
  }

  function showEmpty(list) {
    const message = document.createElement("p");
    message.className = "product-render-message";
    message.setAttribute("role", "status");
    message.textContent = "Hiện chưa có gợi ý phù hợp. Bạn có thể xem toàn bộ sản phẩm của Memoria Lab.";
    list.replaceChildren(message);
  }

  // API lỗi/hết thời gian: dùng danh mục sản phẩm đang có trên trang (không gắn lý do cá nhân hóa).
  function fallbackItems() {
    return (Array.isArray(window.products) ? window.products : [])
      .filter((product) => product && product.id !== undefined && product.image && product.name)
      .slice(0, LIMIT)
      .map((product) => ({ productId: product.id, product, reason: "Gợi ý để bạn khám phá", reasonCode: "discover" }));
  }

  async function renderRecommendations(section) {
    const list = section.querySelector("[data-reco-list]");
    const api = window.MemoriaRecommendationApi;
    if (!list || !api || typeof window.createProductCard !== "function") {
      section.hidden = true;
      return null;
    }
    section.setAttribute("aria-busy", "true");
    showLoading(list);
    try {
      const data = await api.fetchRecommendations({ limit: LIMIT });
      const items = data.items.filter((item) => item?.product?.id !== undefined);
      setCopy(section, data.state || "new", data.title || OFFLINE.title, data.description || "");
      if (items.length) showCards(list, items);
      else showEmpty(list);
      section.hidden = false;
      return data;
    } catch {
      const items = fallbackItems();
      if (!items.length) {
        // Không có gì để hiển thị: ẩn khối, các phần khác của trang chủ vẫn hoạt động.
        section.hidden = true;
        return null;
      }
      setCopy(section, "offline", OFFLINE.title, OFFLINE.description);
      showCards(list, items);
      section.hidden = false;
      return { state: "offline", items };
    } finally {
      section.removeAttribute("aria-busy");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const section = document.querySelector("[data-home-recommendation]");
    if (section) renderRecommendations(section);
  });

  window.MemoriaHomeRecommendation = Object.freeze({ render: renderRecommendations });
})();
