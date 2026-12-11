/** Cancellable countdown used immediately before a capture. */
export function runCaptureCountdown({ seconds = 3, onTick = () => {} } = {}) {
  let cancelled = false;
  let timer;
  const promise = new Promise((resolve, reject) => {
    let remaining = Math.max(0, Math.min(10, Number(seconds) || 0));
    const tick = () => {
      if (cancelled) return reject(new DOMException("Đã hủy đếm ngược.", "AbortError"));
      onTick(remaining);
      if (remaining <= 0) return resolve();
      remaining -= 1;
      timer = setTimeout(tick, 1000);
    };
    tick();
  });
  return { promise, cancel() { cancelled = true; clearTimeout(timer); } };
}
