/* Memoria Lab: Định dạng VND và escape HTML cho phần hiển thị cũ. */
(() => {
  "use strict";
  const api = (window.MemoriaFormat ||= {});
  const money = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });
  const formatMoney = (value) => money.format(Number(value) || 0);

  function escapeHtml(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  }
  api.formatMoney = formatMoney;
  api.escapeHtml = escapeHtml;
})();
