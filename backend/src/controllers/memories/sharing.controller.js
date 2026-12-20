const service = require("../../services/memories/sharing.service");
const { getOwnerPhoto } = require("../../services/memories/content.service");
const { createController } = require("../../utils/create-controller");

// Nhánh công khai và nhánh chủ đơn dùng cùng cách truyền ảnh. Dịch vụ được truyền vào quyết định quyền đọc.
function streamPhoto(load) {
  return async (req, res, next) => {
    const image = await load({ user: req.user, params: req.params });
    res.set({
      "Content-Length": String(image.contentLength),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    }).type(image.mimeType);
    // Lỗi sau khi đã gửi tiêu đề HTTP phải đóng luồng, không thể chuyển sang phản hồi JSON.
    image.body.once("error", (error) => {
      if (res.headersSent) res.destroy(error);
      else next(error);
    });
    image.body.pipe(res);
  };
}

module.exports = {
  getSharedMemory: createController(service.getSharedMemory),
  streamSharedPhoto: streamPhoto(service.getSharedPhoto),
  streamOwnerPhoto: streamPhoto(getOwnerPhoto),
};
