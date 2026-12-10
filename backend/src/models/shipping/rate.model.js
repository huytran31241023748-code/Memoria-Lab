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

// Tra phiên bản biểu phí đang hiệu lực của vùng tại thời điểm `at`. Bỏ qua bản `retired`.
// - approvedOnly = true (chốt phí cho đơn): chỉ lấy bản `approved`, không bao giờ trả bản nháp.
// - approvedOnly = false (báo phí tham khảo): ưu tiên `approved`, chưa có thì trả bản `draft`
//   kèm approval_status để bên gọi ghi rõ phí chưa được phê duyệt.
async function findApplicableRate({ zoneCode, at, approvedOnly = false }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("zoneCode", db.sql.VarChar(10), zoneCode);
  request.input("at", db.sql.DateTime2, at);
  const statusFilter = approvedOnly ? "approval_status = 'approved'" : "approval_status <> 'retired'";
  const result = await request.query(`
    SELECT TOP (1) zone_code, rate_version, fee, free_threshold,
           approval_status, effective_from, effective_to
    FROM shipping_rates
    WHERE zone_code = @zoneCode
      AND ${statusFilter}
      AND effective_from <= @at
      AND (effective_to IS NULL OR effective_to > @at)
    ORDER BY CASE WHEN approval_status = 'approved' THEN 0 ELSE 1 END, effective_from DESC`);
  return result.recordset[0] || null;
}

// Biểu phí đang hiệu lực của mọi vùng (mỗi vùng một dòng, cùng thứ tự ưu tiên như trên) để
// hiển thị bảng chính sách phí cho khách. Vùng chưa có biểu phí hiệu lực thì không có dòng.
async function listApplicableRates({ at }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("at", db.sql.DateTime2, at);
  const result = await request.query(`
    SELECT zone_code, zone_name, rate_version, fee, free_threshold, approval_status
    FROM (
      SELECT r.zone_code, z.zone_name, r.rate_version, r.fee, r.free_threshold, r.approval_status,
             ROW_NUMBER() OVER (
               PARTITION BY r.zone_code
               ORDER BY CASE WHEN r.approval_status = 'approved' THEN 0 ELSE 1 END, r.effective_from DESC
             ) AS rn
      FROM shipping_rates r
      JOIN shipping_zones z ON z.zone_code = r.zone_code
      WHERE r.approval_status <> 'retired'
        AND r.effective_from <= @at
        AND (r.effective_to IS NULL OR r.effective_to > @at)
    ) ranked
    WHERE rn = 1
    ORDER BY zone_code`);
  return result.recordset;
}

module.exports = { findProvinceZone, findApplicableRate, listApplicableRates };
