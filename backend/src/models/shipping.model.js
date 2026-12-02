const { notImplemented } = require('../utils/app-error');
// Vũ Huy: bổ sung truy vấn tham số hóa sau khi Yến chốt SQL.
// Không đọc req/res và không ghép dữ liệu người dùng vào chuỗi SQL.
async function query() { throw notImplemented('truy cập dữ liệu tính phí và vận chuyển'); }
module.exports = { query };
