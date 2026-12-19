import { apiRequest } from "../core/api-client.js";

// Giới hạn dung lượng và loại MIME áp dụng riêng cho ảnh nguồn và file xuất.
const MAX_SOURCE_BYTES = 10_000_000;
const MAX_OUTPUT_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Chặn tệp không phải Blob ảnh được hỗ trợ hoặc nằm ngoài giới hạn kích thước.
export function validateStudioImage(file) {
  if (!(file instanceof Blob) || !ALLOWED_TYPES.has(file.type)) {
    throw new TypeError("Chỉ nhận ảnh JPEG, PNG hoặc WebP.");
  }
  if (file.size < 1 || file.size > MAX_SOURCE_BYTES) {
    throw new RangeError("Ảnh phải có dung lượng từ 1 đến 10 MB.");
  }
}

// Tải ảnh nguồn theo quy trình tạo lượt tải, PUT lên kho và xác nhận hoàn tất.
export async function uploadStudioImage(file, { request = apiRequest, fetchImpl = fetch } = {}) {
  validateStudioImage(file);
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

// Dùng cùng quy trình tải lên cho PNG preview hoặc PNG in và kiểm tra metadata trả về.
export async function uploadStudioArtifact(blob, purpose, { request = apiRequest, fetchImpl = fetch } = {}) {
  if (!(blob instanceof Blob) || blob.type !== "image/png"
    || !["preview", "print"].includes(purpose)) {
    throw new TypeError("File xuất phải là PNG preview hoặc PNG in.");
  }
  if (blob.size < 1 || blob.size > MAX_OUTPUT_BYTES) {
    throw new RangeError("PNG xuất phải có dung lượng từ 1 byte đến 20 MiB.");
  }
  const initialized = await request("uploads", {
    method: "POST",
    body: JSON.stringify({ purpose, mime_type: blob.type, size_bytes: blob.size }),
  });
  const upload = initialized?.data;
  if (!Number.isSafeInteger(upload?.file_id) || typeof upload.upload_url !== "string"
    || upload.upload_method !== "PUT" || upload.status !== "pending" || upload.purpose !== purpose) {
    throw new Error("Phản hồi tạo lượt tải file xuất không hợp lệ.");
  }
  const uploaded = await fetchImpl(upload.upload_url, {
    method: "PUT",
    headers: upload.upload_headers,
    body: blob,
    credentials: "omit",
  });
  if (!uploaded.ok) throw new Error(`Kho file từ chối PNG xuất (HTTP ${uploaded.status}).`);
  const completed = await request(`uploads/${upload.file_id}/complete`, { method: "POST", body: "{}" });
  const fileInfo = completed?.data;
  if (fileInfo?.file_id !== upload.file_id || fileInfo.status !== "ready"
    || fileInfo.purpose !== purpose || fileInfo.mime_type !== "image/png"
    || fileInfo.size_bytes !== blob.size
    || !Number.isSafeInteger(fileInfo.width) || fileInfo.width < 1
    || !Number.isSafeInteger(fileInfo.height) || fileInfo.height < 1) {
    throw new Error("Metadata PNG xuất chưa được xác minh thành công.");
  }
  return fileInfo;
}

// Chuyển ảnh cùng tùy chọn truyền vào sang luồng tải ảnh nguồn.
export function editStudioImage(context) {
  return uploadStudioImage(context.file, context.options);
}
