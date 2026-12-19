// Bước hiện tại và các bước đã qua dùng dấu tích thay cho số.
(() => {
  const list = document.querySelector(".order-steps");
  if (!list) return;
  const checkout = list.closest("[data-checkout-page]");
  const labels = ["Giỏ hàng", "Thanh toán", "Hoàn tất"];
  const render = () => {
    const step = Number(list.dataset.step);
    list.innerHTML = labels.map((label, index) => {
      const number = index + 1;
      // Trên trang thanh toán, chỉ bước đã qua có dấu tích và cho phép quay lại.
      const marker = checkout ? number < step : number <= step;
      const content = `<span aria-hidden="true">${marker ? "✓" : number}</span>${label}`;
      return `<li class="order-steps__item${number <= step ? " is-reached" : ""}"${number === step ? ' aria-current="step"' : ""}>
        ${checkout && number === 1 ? `<a href="cart.html">${content}</a>` : content}
      </li>`;
    }).join("");
  };
  render();
  if (list.closest("[data-order-result-page]")) {
    new MutationObserver(render).observe(list, { attributeFilter: ["data-step"] });
  }
})();
