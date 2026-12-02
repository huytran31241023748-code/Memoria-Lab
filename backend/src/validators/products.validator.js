const { notImplemented } = require('../utils/app-error');
// Kim Anh: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu sản phẩm, lựa chọn và giá'); }
module.exports = { validate };
