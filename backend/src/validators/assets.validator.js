const { notImplemented } = require('../utils/app-error');
// Cường: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu mẫu, sticker, nền và phông chữ'); }
module.exports = { validate };
