// Bước hiện tại và các bước đã qua dùng dấu tích thay cho số.
(() => {
  const list = document.querySelector(".order-steps");
  if (!list) return;
  const labels = ["Giỏ hàng", "Thanh toán", "Hoàn tất"];
  const render = () => {
    const step = Number(list.dataset.step);
    list.innerHTML = labels.map((label, index) => {
      const number = index + 1;
      return `<li class="order-steps__item${number <= step ? " is-reached" : ""}"${number === step ? ' aria-current="step"' : ""}>
        <span aria-hidden="true">${number <= step ? "✓" : number}</span>${label}
      </li>`;
    }).join("");
  };
  render();
  if (list.closest("[data-order-result-page]")) {
    new MutationObserver(render).observe(list, { attributeFilter: ["data-step"] });
  }
})();
