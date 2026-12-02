const { notImplemented } = require('../utils/app-error');
// Quyên: bổ sung truy vấn tham số hóa sau khi Yến chốt SQL.
// Không đọc req/res và không ghép dữ liệu người dùng vào chuỗi SQL.
async function query() { throw notImplemented('truy cập dữ liệu đặt hàng, bản lưu đơn và chuyển trạng thái'); }
module.exports = { query };
