// Tạo lỗi nhất quán để nơi gọi nhận biết chức năng giao diện chưa có xử lý.
export function notImplemented(feature) {
  const error = new Error(`Chức năng ${feature} chưa được triển khai.`);
  error.code = "NOT_IMPLEMENTED";
  return error;
}
