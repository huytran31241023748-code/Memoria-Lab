const { notImplemented } = require('../utils/app-error');
// Quang: bổ sung truy vấn tham số hóa sau khi Yến chốt SQL.
// Không đọc req/res và không ghép dữ liệu người dùng vào chuỗi SQL.
async function query() { throw notImplemented('truy cập dữ liệu tài khoản và xác thực'); }
module.exports = { query };
