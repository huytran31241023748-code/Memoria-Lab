/** Capture one frame from a permitted video stream or an uploaded image. */
export function capturePhoto({ video, image, filter = "none", maxWidth = 1600, mirror = false } = {}) {
  const source = video && video.readyState >= 2 ? video : image;
  if (!source) throw new Error("Chưa có ảnh để chụp.");
  const width = source.videoWidth || source.naturalWidth || source.width;
  const height = source.videoHeight || source.naturalHeight || source.height;
  if (!width || !height) throw new Error("Ảnh chưa sẵn sàng. Vui lòng thử lại.");
  const scale = Math.min(1, maxWidth / width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không thể xử lý ảnh.");
  context.filter = filter || "none";
  if (mirror) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}
