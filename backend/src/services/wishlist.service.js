const {AppError}=require('../utils/app-error');
const validator=require('../validators/wishlist.validator');
const model=require('../models/wishlist.model');
// Lấy danh sách theo danh tính từ phiên, không nhận mã khách do trình duyệt gửi lên.
async function listWishlist(command){return {product_ids:await model.list(validator.customer(command))};}
// Chỉ xác nhận đã lưu khi sản phẩm tồn tại và thao tác thêm thành công.
async function addWishlist(command){const {userId,productId}=validator.productCommand(command);if(!await model.add(userId,productId))throw new AppError(404,'PRODUCT_NOT_FOUND','Không tìm thấy sản phẩm.');return {product_id:productId,saved:true};}
// Bỏ yêu thích theo cặp mã khách và sản phẩm đã kiểm tra.
async function removeWishlist(command){const {userId,productId}=validator.productCommand(command);await model.remove(userId,productId);return {product_id:productId,saved:false};}
module.exports={listWishlist,addWishlist,removeWishlist};
