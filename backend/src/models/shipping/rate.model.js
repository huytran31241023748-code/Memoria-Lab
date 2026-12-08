const db = require("../payments/db-session.model");
// Vũ Huy: truy vấn tham số hóa theo hợp đồng dữ liệu nhóm (provinces, shipping_zones, shipping_rates).
// Không nhận req/res. Tên bảng/cột phải khớp script SQL do Huy chốt.

// Tra tỉnh/thành và vùng giao hàng theo mã tỉnh. Không thấy thì trả null.
async function findProvinceZone({ provinceCode }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("provinceCode", db.sql.VarChar(10), provinceCode);
  const result = await request.query(`
    SELECT p.province_code, p.name AS province_name, z.zone_code, z.zone_name
    FROM provinces p
    JOIN shipping_zones z ON z.zone_code = p.zone_code
    WHERE p.province_code = @provinceCode`);
  return result.recordset[0] || null;
}

// Tra phiên bản biểu phí đang hiệu lực của vùng tại thời điểm `at`.
// Bỏ qua bản `retired`; trả kèm approval_status để bên gọi biết bản đã được duyệt hay chưa.
async function findApplicableRate({ zoneCode, at }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("zoneCode", db.sql.VarChar(10), zoneCode);
  request.input("at", db.sql.DateTime2, at);
  const result = await request.query(`
    SELECT TOP (1) zone_code, rate_version, fee, free_threshold, surcharge,
           approval_status, effective_from, effective_to
    FROM shipping_rates
    WHERE zone_code = @zoneCode
      AND approval_status <> 'retired'
      AND effective_from <= @at
      AND (effective_to IS NULL OR effective_to > @at)
    ORDER BY CASE WHEN approval_status = 'approved' THEN 0 ELSE 1 END, effective_from DESC`);
  return result.recordset[0] || null;
}

module.exports = { findProvinceZone, findApplicableRate };
