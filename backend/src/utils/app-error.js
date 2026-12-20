// Chuẩn hóa lỗi nghiệp vụ bằng mã HTTP, mã lỗi và thông báo để lớp xử lý lỗi trả phản hồi nhất quán.
class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const notImplemented = (moduleName) => new AppError(
  501, 'NOT_IMPLEMENTED', `Chức năng ${moduleName} chưa được triển khai.`
);
module.exports = { AppError, notImplemented };
