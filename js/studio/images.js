import { apiRequest } from "../core/api-client.js";

const MAX_SOURCE_BYTES = 10_000_000;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function uploadStudioImage(file, { request = apiRequest, fetchImpl = fetch } = {}) {
  if (!(file instanceof Blob) || !ALLOWED_TYPES.has(file.type)) {
    throw new TypeError("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
  }
  if (file.size < 1 || file.size > MAX_SOURCE_BYTES) {
    throw new RangeError("Ảnh phải có dung lượng từ 1 đến 10 MB.");
  }
  const initialized = await request("uploads", {
    method: "POST",
    body: JSON.stringify({ purpose: "source", mime_type: file.type, size_bytes: file.size }),
  });
  const upload = initialized?.data;
  if (!Number.isSafeInteger(upload?.file_id) || typeof upload.upload_url !== "string"
    || upload.upload_method !== "PUT" || upload.status !== "pending") {
    throw new Error("Phản hồi tạo lượt tải ảnh không hợp lệ.");
  }
  const uploaded = await fetchImpl(upload.upload_url, {
    method: "PUT",
    headers: upload.upload_headers,
    body: file,
    credentials: "omit",
  });
  if (!uploaded.ok) throw new Error(`Kho ảnh từ chối tệp (HTTP ${uploaded.status}).`);
  const completed = await request(`uploads/${upload.file_id}/complete`, { method: "POST", body: "{}" });
  const fileInfo = completed?.data;
  if (fileInfo?.file_id !== upload.file_id || fileInfo.status !== "ready" || fileInfo.purpose !== "source") {
    throw new Error("Tệp tải lên chưa được xác minh thành công.");
  }
  return fileInfo;
}

export function editStudioImage(context) {
  return uploadStudioImage(context.file, context.options);
}
