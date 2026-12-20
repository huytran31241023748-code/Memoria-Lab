const {AppError}=require('../utils/app-error');
// Kiểm tra phiên và vai trò khách hàng trước khi đọc mã chủ danh sách.
function customer(command) {
  if (!command?.user) throw new AppError(401,'AUTH_REQUIRED','Vui lòng đăng nhập.');
  if (command.user.role !== 'customer' || !Number.isSafeInteger(command.user.id) || command.user.id < 1) throw new AppError(403,'FORBIDDEN','Chỉ khách hàng có danh sách yêu thích.');
  return command.user.id;
}
// Chuyển mã trên đường dẫn thành số nguyên dương hợp lệ trước khi thêm hoặc bỏ yêu thích.
function productCommand(command) {
  const userId=customer(command), raw=command.params?.productId;
  const productId=typeof raw==='string' && /^\d+$/.test(raw)?Number(raw):raw;
  if (!Number.isSafeInteger(productId) || productId<1 || productId>2147483647) throw new AppError(400,'WISHLIST_PRODUCT_INVALID','Mã sản phẩm không hợp lệ.');
  return {userId,productId};
}
module.exports={customer,productCommand};
