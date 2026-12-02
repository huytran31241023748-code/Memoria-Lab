const { notImplemented } = require('../utils/app-error');
// Kim Anh: bổ sung truy vấn tham số hóa sau khi Yến chốt SQL.
// Không đọc req/res và không ghép dữ liệu người dùng vào chuỗi SQL.
async function query() { throw notImplemented('truy cập dữ liệu đánh giá sản phẩm hợp lệ'); }
module.exports = { query };
