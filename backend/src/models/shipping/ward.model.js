const db = require("../payments/db-session.model");
// Vũ Huy: truy vấn danh mục phường/xã/đặc khu (bảng dbo.wards, migration 025). Không nhận req/res.

// Danh sách đơn vị cấp xã còn hiệu lực của một tỉnh. Tỉnh không tồn tại thì province = null.
async function listActiveWards({ provinceCode }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("provinceCode", db.sql.VarChar(10), provinceCode);
  const result = await request.query(`
    SELECT p.province_code, p.name AS province_name, w.ward_code, w.name, w.unit_type
    FROM provinces p
    LEFT JOIN wards w ON w.province_code = p.province_code AND w.is_active = 1
    WHERE p.province_code = @provinceCode
    ORDER BY w.name`);
  const rows = result.recordset;
  if (!rows.length) return { province: null, wards: [] };
  const { province_code, province_name } = rows[0];
  return {
    province: { province_code, province_name },
    wards: rows.filter((row) => row.ward_code).map(({ ward_code, name, unit_type }) => ({ ward_code, name, unit_type })),
  };
}

// Tra một mã xã (kể cả đã ngừng dùng) để phân biệt: không tồn tại / khác tỉnh / ngừng dùng.
async function findWard({ wardCode }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("wardCode", db.sql.VarChar(10), wardCode);
  const result = await request.query(`
    SELECT w.ward_code, w.province_code, w.name, w.unit_type, w.is_active
    FROM wards w
    WHERE w.ward_code = @wardCode`);
  return result.recordset[0] || null;
}

module.exports = { listActiveWards, findWard };
