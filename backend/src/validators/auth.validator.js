const { notImplemented } = require('../utils/app-error');
// Quang: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu tài khoản và xác thực'); }
module.exports = { validate };
