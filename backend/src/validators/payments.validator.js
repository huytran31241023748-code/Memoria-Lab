const { notImplemented } = require('../utils/app-error');
// Vũ Huy: viết quy tắc theo đặc tả, sau đó gắn trước controller trong routes.
// Hiện không cho dữ liệu vượt qua một validator chưa được triển khai.
function validate() { throw notImplemented('kiểm tra dữ liệu VNPay Sandbox, COD và đối soát'); }
module.exports = { validate };
