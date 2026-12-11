/** Persist a validated capture payload for the Studio hand-off. */
export function transferPhotosToStudio({ photos, frameId, filterId, storage = globalThis.sessionStorage } = {}) {
  if (!Array.isArray(photos) || photos.length === 0) throw new Error("Hãy chụp hoặc tải lên ít nhất một ảnh trước khi tiếp tục.");
  if (photos.some(photo => typeof photo !== "string" || !photo.startsWith("data:image/"))) {
    throw new TypeError("Danh sách ảnh có dữ liệu không hợp lệ.");
  }
  const payload = { version: 1, source: "photobooth", frameId: String(frameId || "strip-4"), filterId: String(filterId || "natural"), photos, createdAt: new Date().toISOString() };
  storage.setItem("memoria.photobooth.payload", JSON.stringify(payload));
  return payload;
}
