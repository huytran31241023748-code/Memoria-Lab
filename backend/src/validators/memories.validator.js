const { notImplemented } = require('../utils/app-error');
// Huy: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu QR và nội dung kỷ niệm được chia sẻ'); }
module.exports = { validate };
