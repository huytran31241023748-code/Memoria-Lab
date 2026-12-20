// Nối danh mục tài nguyên Studio và tra sticker lịch sử với service dùng chung.
const service = require("../../services/assets/catalog.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listAssets: createController(service.listAssets),
  resolveSticker: createController(service.resolveSticker),
};
