const { AppError } = require("../../utils/app-error");
const wardModel = require("../../models/shipping/ward.model");
const validator = require("../../validators/shipping/ward.validator");
// Vũ Huy: danh mục phường/xã/đặc khu theo 34 tỉnh/thành (nguồn Cục Thống kê, nạp bằng migration 025).
// Không tin tên/mã do trình duyệt gửi: mọi mã được đối chiếu với dbo.wards trong database.

// Danh sách cho ô chọn Phường/Xã ở trang thanh toán.
async function listWards(input) {
  const { provinceCode } = validator.listWards(input);
  const { province, wards } = await wardModel.listActiveWards({ provinceCode });
  if (!province) throw new AppError(404, "PROVINCE_NOT_FOUND", "Không tìm thấy tỉnh/thành phố đã chọn.");
  return { province_code: province.province_code, province_name: province.province_name, items: wards };
}

// Cho transaction tạo đơn (Quyên) hoặc lưu địa chỉ: trả tên chính thức từ database để lưu kèm mã.
// Lỗi: 400 WARD_REQUIRED/WARD_INVALID (thiếu/sai định dạng), 400 WARD_NOT_FOUND (mã không tồn tại
// hoặc đã ngừng dùng), 400 WARD_PROVINCE_MISMATCH (xã không thuộc tỉnh đã chọn).
async function resolveWard(input, transaction) {
  const { provinceCode, wardCode } = validator.resolveWard(input);
  const ward = await wardModel.findWard({ wardCode }, transaction);
  if (!ward || ward.is_active === false || ward.is_active === 0) {
    throw new AppError(400, "WARD_NOT_FOUND", "Phường/xã/đặc khu đã chọn không có trong danh mục hiện hành. Vui lòng chọn lại.");
  }
  if (ward.province_code !== provinceCode) {
    throw new AppError(400, "WARD_PROVINCE_MISMATCH", "Phường/xã/đặc khu đã chọn không thuộc tỉnh/thành phố đã chọn. Vui lòng chọn lại.");
  }
  return { province_code: ward.province_code, ward_code: ward.ward_code, ward_name: ward.name, unit_type: ward.unit_type };
}

module.exports = { listWards, resolveWard };
