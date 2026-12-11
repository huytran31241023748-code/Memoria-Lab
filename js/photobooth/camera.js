/** Camera lifecycle and local-image fallback for the Photobooth page. */
export function manageCamera({ video, onStatus = () => {} } = {}) {
  if (!video) throw new TypeError("Thiếu phần tử video để mở camera.");
  let stream = null;
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Trình duyệt không hỗ trợ camera. Bạn có thể tải ảnh lên thay thế.");
    }
    stop();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    onStatus("Camera đã sẵn sàng.");
    return stream;
  }
  function stop() {
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    if (video.srcObject) video.srcObject = null;
  }
  function getStream() { return stream; }
  return { start, stop, getStream };
}
