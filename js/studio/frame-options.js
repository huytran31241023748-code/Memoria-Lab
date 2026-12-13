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
  ].map(([id, label]) => Object.freeze({ id, label }));

  window.MemoriaStudioFrames = Object.freeze({
    options: Object.freeze(options),
    resolve: (id) => options.find((frame) => frame.id === id) || options[0],
  });
})();
