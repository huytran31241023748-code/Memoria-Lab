const { AppError } = require("../../utils/app-error");

function unavailable() {
  return new AppError(404, "MEMORY_NOT_AVAILABLE", "Trang kỷ niệm không khả dụng.");
}

// Dùng chung phản hồi không khả dụng khi mã chia sẻ hoặc tham số ảnh không đạt định dạng.
function getSharedMemory(command) {
  const shareCode = command.params?.shareCode;
  if (typeof shareCode !== "string" || !/^[A-Za-z0-9_-]{22,128}$/.test(shareCode)) throw unavailable();
  return { shareCode };
}

module.exports = { getSharedMemory, unavailable };
