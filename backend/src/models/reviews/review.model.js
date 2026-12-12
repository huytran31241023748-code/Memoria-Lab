const db = require("../payments/db-session.model");
const { AppError } = require("../../utils/app-error");

// Kim Anh: truy vấn tham số hóa; không nhận req/res.
const sql = db.sql;

async function findReviews({ productId, offset, limit }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", sql.Int, productId);
  request.input("offset", sql.Int, offset);
  request.input("limit", sql.Int, limit);
  const result = await request.query(`
    SELECT COUNT(*) AS review_count,
      COALESCE(CAST(AVG(CAST(rating AS DECIMAL(5,2))) AS DECIMAL(4,2)), 0) AS average_rating
    FROM dbo.reviews
    WHERE product_id = @productId AND status = 'visible';

    SELECT r.review_id, r.product_id, r.rating, r.comment,
      r.created_at, r.admin_reply, u.display_name
    FROM dbo.reviews r
    INNER JOIN dbo.users u ON u.user_id = r.user_id
    WHERE r.product_id = @productId AND r.status = 'visible'
    ORDER BY r.created_at DESC, r.review_id DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;

    SELECT ri.review_id, ri.file_id FROM dbo.review_images ri
    JOIN (SELECT review_id FROM dbo.reviews WHERE product_id = @productId AND status = 'visible'
          ORDER BY created_at DESC, review_id DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY) r
      ON r.review_id = ri.review_id
    JOIN dbo.files f ON f.file_id = ri.file_id
    WHERE f.status = 'ready' AND f.deleted_at IS NULL ORDER BY ri.position;
  `);
  const images = result.recordsets?.[2] || [];
  return {
    summary: result.recordsets?.[0]?.[0] || { review_count: 0, average_rating: 0 },
    reviews: (result.recordsets?.[1] || []).map(review => ({...review, image_ids: images.filter(image => image.review_id === review.review_id).map(image => image.file_id)})),
  };
}


async function findAdminReviews({ productId, status, offset, limit }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("productId", sql.Int, productId);
  request.input("status", sql.VarChar(20), status);
  request.input("offset", sql.Int, offset);
  request.input("limit", sql.Int, limit);
  const result = await request.query(`
    SELECT COUNT(*) AS total
    FROM dbo.reviews r
    WHERE (@productId IS NULL OR r.product_id = @productId)
      AND (@status IS NULL OR r.status = @status);

    SELECT r.review_id, r.product_id, p.name AS product_name,
      r.order_item_id, r.user_id, u.display_name, u.email,
      r.rating, r.comment, r.status, r.created_at, r.updated_at, r.admin_reply
    FROM dbo.reviews r
    INNER JOIN dbo.users u ON u.user_id = r.user_id
    INNER JOIN dbo.products p ON p.product_id = r.product_id
    WHERE (@productId IS NULL OR r.product_id = @productId)
      AND (@status IS NULL OR r.status = @status)
    ORDER BY r.created_at DESC, r.review_id DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    SELECT ri.review_id, ri.file_id FROM dbo.review_images ri
    JOIN (SELECT review_id FROM dbo.reviews WHERE (@productId IS NULL OR product_id = @productId)
          AND (@status IS NULL OR status = @status) ORDER BY created_at DESC, review_id DESC
          OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY) r ON r.review_id = ri.review_id
    JOIN dbo.files f ON f.file_id = ri.file_id
    WHERE f.status = 'ready' AND f.deleted_at IS NULL ORDER BY ri.position;
  `);
  const images = result.recordsets?.[2] || [];
  return {
    total: Number(result.recordsets?.[0]?.[0]?.total || 0),
    reviews: (result.recordsets?.[1] || []).map(review => ({...review, image_ids:images.filter(image => image.review_id === review.review_id).map(image => image.file_id)})),
  };
}

async function saveReview(data, transaction) {
  return db.runInTransaction(transaction, async (tx) => {
    const request = await db.createRequest(tx);
    request.input("userId", sql.Int, data.userId);
    request.input("productId", sql.Int, data.productId);
    request.input("orderItemId", sql.Int, data.orderItemId);
    request.input("rating", sql.TinyInt, data.rating);
    request.input("comment", sql.NVarChar(sql.MAX), data.comment);

    const purchase = await request.query(`
      SELECT TOP (1) oi.order_item_id
      FROM dbo.order_items oi WITH (UPDLOCK, HOLDLOCK)
      INNER JOIN dbo.orders o WITH (UPDLOCK, HOLDLOCK) ON o.order_id = oi.order_id
      WHERE oi.order_item_id = @orderItemId
        AND oi.product_id = @productId
        AND o.user_id = @userId
        AND o.order_status = 'completed';
    `);
    if (!purchase.recordset?.length) {
      throw new AppError(403, "REVIEW_PURCHASE_REQUIRED", "Chỉ khách đã mua sản phẩm trong đơn hoàn thành mới được đánh giá.");
    }

    const existing = await request.query(`
      SELECT TOP (1) review_id FROM dbo.reviews WITH (UPDLOCK, HOLDLOCK)
      WHERE user_id = @userId AND order_item_id = @orderItemId;
    `);
    if (existing.recordset?.length) {
      throw new AppError(409, "REVIEW_ALREADY_EXISTS", "Bạn đã đánh giá dòng đơn hàng này.");
    }

    const inserted = await request.query(`
      INSERT INTO dbo.reviews (user_id, product_id, order_item_id, rating, comment, status, created_at, updated_at)
      OUTPUT INSERTED.review_id, INSERTED.product_id, INSERTED.order_item_id,
        INSERTED.rating, INSERTED.comment, INSERTED.status, INSERTED.created_at
      VALUES (@userId, @productId, @orderItemId, @rating, @comment, 'visible', SYSUTCDATETIME(), SYSUTCDATETIME());
    `);
    const review = inserted.recordset?.[0];
    if (!review) throw new AppError(500, "REVIEW_SAVE_FAILED", "Không lưu được đánh giá.");
    for (const [position, fileId] of (data.fileIds || []).entries()) {
      const fileRequest = await db.createRequest(tx);
      fileRequest.input('fileId', sql.Int, fileId);
      fileRequest.input('userId', sql.Int, data.userId);
      fileRequest.input('reviewId', sql.Int, review.review_id);
      fileRequest.input('position', sql.TinyInt, position + 1);
      const result = await fileRequest.query(`
        INSERT INTO dbo.review_images (review_id, file_id, position)
        SELECT @reviewId, file_id, @position FROM dbo.files WITH (UPDLOCK, HOLDLOCK)
        WHERE file_id = @fileId AND user_id = @userId AND purpose = 'source'
          AND status = 'ready' AND deleted_at IS NULL AND mime_type IN ('image/jpeg', 'image/png')
      `);
      if (result.rowsAffected?.[0] !== 1) throw new AppError(400, 'REVIEW_FILE_INVALID', 'Ảnh chưa sẵn sàng hoặc không thuộc tài khoản.');
    }
    review.image_ids = data.fileIds || [];
    return review;
  });
}

async function updateReviewStatus({ reviewId, status }, transaction) {
  const request = await db.createRequest(transaction);
  request.input("reviewId", sql.Int, reviewId);
  request.input("status", sql.VarChar(20), status);
  const result = await request.query(`
    UPDATE dbo.reviews
    SET status = @status, updated_at = SYSUTCDATETIME()
    OUTPUT INSERTED.review_id, INSERTED.product_id, INSERTED.order_item_id,
      INSERTED.rating, INSERTED.comment, INSERTED.status, INSERTED.updated_at
    WHERE review_id = @reviewId;
  `);
  return result.recordset?.[0] || null;
}

async function findOwnOrderReviews({ userId, orderId }, transaction) {
  const request = await db.createRequest(transaction);
  request.input('userId', sql.Int, userId);
  request.input('orderId', sql.Int, orderId);
  const result = await request.query(`
    SELECT r.review_id, r.order_item_id, r.product_id, r.rating, r.comment, r.created_at
    FROM dbo.reviews r
    JOIN dbo.order_items i ON i.order_item_id = r.order_item_id
    JOIN dbo.orders o ON o.order_id = i.order_id
    WHERE o.order_id = @orderId AND o.user_id = @userId AND r.user_id = @userId
    ;
    SELECT ri.review_id, ri.file_id FROM dbo.review_images ri
    JOIN dbo.reviews r ON r.review_id = ri.review_id
    JOIN dbo.order_items i ON i.order_item_id = r.order_item_id
    JOIN dbo.orders o ON o.order_id = i.order_id
    JOIN dbo.files f ON f.file_id = ri.file_id AND f.user_id = r.user_id
    WHERE o.order_id = @orderId AND o.user_id = @userId AND r.user_id = @userId
      AND f.status = 'ready' AND f.deleted_at IS NULL ORDER BY ri.position
  `);
  const images = result.recordsets?.[1] || [];
  return (result.recordsets?.[0] || result.recordset || []).map(review => ({...review, image_ids:images.filter(image => image.review_id === review.review_id).map(image => image.file_id)}));
}
async function findPublicReviewImage({fileId}) {
  const request = await db.createRequest();
  request.input('fileId', sql.Int, fileId);
  const result = await request.query(`SELECT f.storage_key, f.mime_type FROM dbo.review_images ri
    JOIN dbo.reviews r ON r.review_id = ri.review_id
    JOIN dbo.files f ON f.file_id = ri.file_id AND f.user_id = r.user_id
    WHERE f.file_id = @fileId AND r.status = 'visible' AND f.status = 'ready'
      AND f.deleted_at IS NULL AND f.purpose = 'source' AND f.mime_type IN ('image/jpeg','image/png')`);
  return result.recordset?.[0] || null;
}
async function findOwnReviewImage({fileId, userId}) {
  const request = await db.createRequest();
  request.input('fileId', sql.Int, fileId);
  request.input('userId', sql.Int, userId);
  const result = await request.query(`SELECT f.storage_key, f.mime_type FROM dbo.review_images ri
    JOIN dbo.reviews r ON r.review_id = ri.review_id
    JOIN dbo.order_items i ON i.order_item_id = r.order_item_id
    JOIN dbo.orders o ON o.order_id = i.order_id
    JOIN dbo.files f ON f.file_id = ri.file_id AND f.user_id = r.user_id
    WHERE f.file_id = @fileId AND r.user_id = @userId AND o.user_id = @userId AND f.status = 'ready'
      AND f.deleted_at IS NULL AND f.purpose = 'source' AND f.mime_type IN ('image/jpeg','image/png')`);
  return result.recordset?.[0] || null;
}
async function findAdminReviewImage({fileId}) {
  const request = await db.createRequest(); request.input('fileId', sql.Int, fileId);
  const result = await request.query(`SELECT f.storage_key, f.mime_type FROM dbo.review_images ri
    JOIN dbo.reviews r ON r.review_id = ri.review_id
    JOIN dbo.files f ON f.file_id = ri.file_id AND f.user_id = r.user_id
    WHERE f.file_id = @fileId AND f.status = 'ready' AND f.deleted_at IS NULL
      AND f.purpose = 'source' AND f.mime_type IN ('image/jpeg','image/png')`);
  return result.recordset?.[0] || null;
}
async function updateReviewReply({reviewId, reply}) {
  const request = await db.createRequest();
  request.input('reviewId', sql.Int, reviewId);
  request.input('reply', sql.NVarChar(1000), reply);
  const result = await request.query('UPDATE dbo.reviews SET admin_reply = @reply, updated_at = SYSUTCDATETIME() OUTPUT INSERTED.review_id, INSERTED.admin_reply WHERE review_id = @reviewId');
  return result.recordset?.[0] || null;
}
module.exports = { findReviews, findAdminReviews, saveReview, updateReviewStatus, findOwnOrderReviews, findPublicReviewImage, findOwnReviewImage, findAdminReviewImage, updateReviewReply };
