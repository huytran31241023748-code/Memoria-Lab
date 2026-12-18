const db=require('./payments/db-session.model');
// Chỉ trả các mã sản phẩm đã lưu của tài khoản hiện tại.
async function list(userId) {
  const request=await db.createRequest();request.input('userId',db.sql.Int,userId);
  const result=await request.query('SELECT product_id FROM dbo.wishlist_items WHERE user_id = @userId ORDER BY created_at DESC, product_id DESC');
  return result.recordset.map(row=>row.product_id);
}
// Kiểm tra sản phẩm trong cùng giao dịch với thao tác thêm yêu thích.
async function add(userId,productId) {
  return db.runInTransaction(null,async transaction=>{
    const request=await db.createRequest(transaction);request.input('userId',db.sql.Int,userId);request.input('productId',db.sql.Int,productId);
    const exists=await request.query('SELECT product_id FROM dbo.products WHERE product_id = @productId AND is_active = 1');
    if (!exists.recordset.length) return false;
    // Khóa cặp tài khoản và sản phẩm khi kiểm tra tồn tại để hai lần bấm không tạo dòng trùng.
    await request.query(`IF NOT EXISTS (SELECT 1 FROM dbo.wishlist_items WITH (UPDLOCK, HOLDLOCK) WHERE user_id = @userId AND product_id = @productId)
      INSERT INTO dbo.wishlist_items (user_id,product_id) VALUES (@userId,@productId)`);
    return true;
  });
}
// Bỏ sản phẩm khỏi danh sách của một khách, giữ nguyên danh sách của các khách khác.
async function remove(userId,productId) {
  const request=await db.createRequest();request.input('userId',db.sql.Int,userId);request.input('productId',db.sql.Int,productId);
  await request.query('DELETE FROM dbo.wishlist_items WHERE user_id = @userId AND product_id = @productId');
}
module.exports={list,add,remove};
