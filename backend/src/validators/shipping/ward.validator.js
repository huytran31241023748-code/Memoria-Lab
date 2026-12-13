const { AppError } = require("../../utils/app-error");
// Vũ Huy: kiểm tra mã tỉnh/mã phường-xã. Mã hành chính là chuỗi số, giữ số 0 đầu (vd "01", "00004").

const PROVINCE_CODE = /^\d{2}$/;
const WARD_CODE = /^\d{5}$/;

function invalid(code, message) {
  return new AppError(400, code, message);
}

function readCode(value, pattern, { missingCode, missing, invalidCode, wrong }) {
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    throw invalid(missingCode, missing);
  }
  // Chỉ nhận chuỗi: số kiểu number làm mất số 0 đầu (1 thay vì "01").
  if (typeof value !== "string" || !pattern.test(value.trim())) throw invalid(invalidCode, wrong);
  return value.trim();
}

function readProvinceCode(value) {
  return readCode(value, PROVINCE_CODE, {
    missingCode: "PROVINCE_REQUIRED", missing: "Vui lòng chọn tỉnh/thành phố.",
    invalidCode: "PROVINCE_INVALID", wrong: "Mã tỉnh/thành phố không hợp lệ.",
  });
}

function readWardCode(value) {
  return readCode(value, WARD_CODE, {
    missingCode: "WARD_REQUIRED", missing: "Vui lòng chọn phường/xã/đặc khu.",
    invalidCode: "WARD_INVALID", wrong: "Mã phường/xã/đặc khu không hợp lệ.",
  });
}

// GET /api/shipping/wards?province_code=01
function listWards(input) {
  const query = input?.query || {};
  const value = Array.isArray(query.province_code) ? undefined : query.province_code;
  return { provinceCode: readProvinceCode(value) };
}

// Dùng cho backend tạo đơn/lưu địa chỉ: kiểm tra cặp mã do client gửi.
function resolveWard(input) {
  return { provinceCode: readProvinceCode(input?.provinceCode), wardCode: readWardCode(input?.wardCode) };
}

module.exports = { listWards, resolveWard, readProvinceCode, readWardCode };
