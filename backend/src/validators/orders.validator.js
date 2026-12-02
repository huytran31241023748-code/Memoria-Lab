const { notImplemented } = require('../utils/app-error');
// Quyên: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu đặt hàng, bản lưu đơn và chuyển trạng thái'); }
module.exports = { validate };
