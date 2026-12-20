// Tạo danh mục kiểu khung và ánh xạ tên tương thích cho giao diện hiện có.
(() => {
  const options = [
    ["classic-cream", "Cổ điển Kem"],
    ["christmas-red", "Đỏ Giáng sinh"],
    ["pine-snow", "Cây thông & Tuyết"],
    ["y2k-korea", "Y2K Hàn Quốc"],
    ["retro-film", "Dải phim Retro"],
    ["gingerbread", "Bánh quy Gừng"],
    ["pastel-floral", "Hoa nhí Pastel"],
    ["gold-party", "Tiệc Vàng Kim"],
  ].map(([id, label]) => Object.freeze({
    id,
    label,
    style: ({
      "classic-cream": "classic",
      "christmas-red": "luxe-christmas",
      "pine-snow": "midnight-snow",
      "y2k-korea": "pastel-y2k",
      "pastel-floral": "pastel-flower",
    }[id] || id),
  }));

  // Công khai các hàm tra cứu mà Photobooth và Studio cùng sử dụng.
  window.MemoriaStudioFrames = Object.freeze({
    options: Object.freeze(options),
    resolve: (value) => options.find((frame) => frame.id === value || frame.style === value) || options[0],
    idForStyle: (style) => options.find((frame) => frame.style === style)?.id || null,
    styleFor: (id) => options.find((frame) => frame.id === id)?.style || null,
  });
})();
