/** Small state container for captured photos, including retake and removal. */
export function reviewCapturedPhotos({ limit = 4, onChange = () => {} } = {}) {
  const photos = [];
  function publish() { onChange(photos.slice()); }
  function add(photo) {
    if (typeof photo !== "string" || !photo.startsWith("data:image/")) throw new TypeError("Ảnh không hợp lệ.");
    if (photos.length >= limit) throw new RangeError(`Chỉ được chọn tối đa ${limit} ảnh.`);
    photos.push(photo); publish(); return photos.slice();
  }
  function replace(index, photo) {
    if (!photos[index]) throw new RangeError("Không tìm thấy ảnh cần chụp lại.");
    if (typeof photo !== "string" || !photo.startsWith("data:image/")) throw new TypeError("Ảnh không hợp lệ.");
    photos[index] = photo; publish(); return photos.slice();
  }
  function remove(index) {
    if (!Number.isInteger(index) || index < 0 || index >= photos.length) return photos.slice();
    photos.splice(index, 1); publish(); return photos.slice();
  }
  return { add, replace, remove, clear() { photos.splice(0); publish(); }, getAll: () => photos.slice(), get limit() { return limit; } };
}
