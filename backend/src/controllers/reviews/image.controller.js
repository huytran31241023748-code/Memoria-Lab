const { AppError } = require('../../utils/app-error');
const model = require('../../models/reviews/review.model');
const storage = require('../../services/uploads/r2-storage.service');

async function sendReviewImage(req, res, mode = 'public') {
  // Kiểm tra mã tệp nằm trong phạm vi số nguyên của SQL Server trước khi truy vấn.
  const raw = req.params.fileId;
  const fileId = /^\d+$/.test(raw || '') ? Number(raw) : 0;
  if (!Number.isSafeInteger(fileId) || fileId < 1 || fileId > 2147483647) throw new AppError(404, 'FILE_NOT_FOUND', 'Không tìm thấy ảnh.');
  // Ảnh công khai, ảnh của người mua và ảnh dùng để kiểm duyệt có điều kiện đọc riêng.
  const file = mode === 'own' ? await model.findOwnReviewImage({fileId, userId:req.user.id})
    : mode === 'admin' ? await model.findAdminReviewImage({fileId}) : await model.findPublicReviewImage({fileId});
  if (!file) throw new AppError(404, 'FILE_NOT_FOUND', 'Không tìm thấy ảnh.');
  // Chỉ đọc tệp sau khi kiểm tra quyền. Giới hạn kích thước và giữ đúng loại ảnh đã lưu.
  const bytes = await storage.readObject({storageKey:file.storage_key, maxBytes:10000000});
  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type(file.mime_type).send(bytes);
}
module.exports = { publicReviewImage: (req, res) => sendReviewImage(req, res), ownReviewImage: (req, res) => sendReviewImage(req, res, 'own'), adminReviewImage: (req, res) => sendReviewImage(req, res, 'admin') };
