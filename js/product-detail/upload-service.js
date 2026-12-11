import { apiRequest } from "../core/api-client.js";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SOURCE_BYTES = 10_000_000;

/** Upload one product source image using Yến's authenticated two-phase Uploads API. */
export async function uploadProductSourceFile(
  file,
  { request = apiRequest, fetchImpl = fetch } = {},
) {
  if (!(file instanceof Blob) || !ALLOWED_TYPES.has(file.type)) {
    throw new TypeError("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
  }
  if (file.size < 1 || file.size > MAX_SOURCE_BYTES) {
    throw new RangeError("Ảnh phải có dung lượng từ 1 byte đến 10 MB.");
  }
  const initialized = await request("uploads", {
    method: "POST",
    body: JSON.stringify({
      purpose: "source",
      mime_type: file.type,
      size_bytes: file.size,
    }),
  });
  const upload = initialized?.data;
  if (!Number.isSafeInteger(upload?.file_id)
    || typeof upload.upload_url !== "string"
    || upload.upload_method !== "PUT"
    || upload.status !== "pending"
    || upload.purpose !== "source"
    || !upload.upload_headers
    || upload.upload_headers["Content-Type"] !== file.type) {
    throw new Error("Dịch vụ upload không trả về lượt tải ảnh hợp lệ.");
  }
  const response = await fetchImpl(upload.upload_url, {
    method: "PUT",
    headers: upload.upload_headers,
    body: file,
    credentials: "omit",
  });
  if (!response.ok) {
    throw new Error(`Không tải được ảnh lên kho lưu trữ (HTTP ${response.status}).`);
  }
  const completed = await request(`uploads/${upload.file_id}/complete`, {
    method: "POST",
    body: "{}",
  });
  const ready = completed?.data;
  if (ready?.file_id !== upload.file_id
    || ready.status !== "ready"
    || ready.purpose !== "source"
    || ready.mime_type !== file.type
    || ready.size_bytes !== file.size) {
    throw new Error("Ảnh chưa được dịch vụ xác minh hoàn tất.");
  }
  return ready;
}
