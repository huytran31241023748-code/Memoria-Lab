// Endpoint ảnh sản phẩm Admin: xác thực nội dung ảnh, lưu đối tượng lên R2 và cấp URL đọc.
const { createHash } = require("node:crypto");
const { AppError } = require("../../utils/app-error");
const storage = require("../../services/uploads/r2-storage.service");
const { validateFileContent } = require("../../services/uploads/validation.service");
const { readAdminProduct } = require("../../services/products/management.service");

const MEDIA_LIMIT = 3 * 1024 * 1024;
const types = new Map([["image/jpeg", "jpeg"], ["image/png", "png"], ["image/webp", "webp"]]);
const storageKey = (file) => `catalog/products/${file}`;

// uploadProductImage: kiểm tra và lưu ảnh sản phẩm vào R2.
async function uploadProductImage(req, res) {
  const buffer = req.body;
  const type = req.get("Content-Type")?.toLowerCase().split(";")[0].trim();
  if (!Buffer.isBuffer(buffer) || !types.has(type)) {
    throw new AppError(415, "PRODUCT_IMAGE_TYPE", "Chỉ tải ảnh JPEG, PNG hoặc WebP.");
  }
  if (buffer.length === 0 || buffer.length > MEDIA_LIMIT) {
    throw new AppError(413, "PRODUCT_IMAGE_SIZE", "Ảnh cần có dung lượng từ 1 byte đến 3 MiB.");
  }
  const dimensions = await validateFileContent({ buffer, expectedMimeType: type, purpose: "source" });
  if (dimensions.width > 6000 || dimensions.height > 6000) {
    throw new AppError(422, "PRODUCT_IMAGE_DIMENSIONS", "Chiều dài và chiều rộng ảnh tối đa 6.000 px.");
  }
  const product = await readAdminProduct({ params: req.params });
  if (product.is_removed) throw new AppError(409, "PRODUCT_REMOVED", "Khôi phục sản phẩm trước khi tải ảnh.");
  const digest = createHash("sha256").update(buffer).digest("hex");
  const file = `${digest}.${types.get(type)}`;
  await storage.putObject({ storageKey: storageKey(file), contentType: type, buffer });
  res.json({ success: true, data: { image_path: `/api/products/media/${file}` } });
}

// readProductImage: xác thực tên ảnh trước khi chuyển hướng tới URL đọc an toàn.
async function readProductImage(req, res) {
  const file = req.params.file;
  if (!/^[0-9a-f]{64}\.(jpeg|png|webp)$/.test(file)) {
    throw new AppError(404, "PRODUCT_IMAGE_NOT_FOUND", "Không tìm thấy ảnh sản phẩm.");
  }
  const { url } = await storage.createReadUrl({ storageKey: storageKey(file) });
  res.set("Cache-Control", "public, max-age=45");
  res.redirect(302, url);
}

module.exports = { MEDIA_LIMIT, uploadProductImage, readProductImage };
