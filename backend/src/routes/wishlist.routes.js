const {Router}=require('express');
const {requireCustomer}=require('../middlewares/auth.middleware');
const {requireAuthOrigin}=require('../middlewares/auth-origin.middleware');
const {createController}=require('../utils/create-controller');
const service=require('../services/wishlist.service');
const router=Router();
// Xác định chủ danh sách từ phiên khách hàng.
router.get('/',requireCustomer,createController(service.listWishlist));
// Khi thêm hoặc bỏ yêu thích, kiểm tra cả nguồn gửi và mã sản phẩm trên đường dẫn.
router.put('/:productId',requireAuthOrigin,requireCustomer,createController(service.addWishlist));
router.delete('/:productId',requireAuthOrigin,requireCustomer,createController(service.removeWishlist));
module.exports=router;
