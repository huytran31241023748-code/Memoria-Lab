/** Supported photo layouts. Each layout has a real, bounded slot count. */
export const CAPTURE_FRAMES = Object.freeze([
  { id: "strip-3", name: "Dải ảnh 3 ô", slots: 3, ratio: "2 / 5" },
  { id: "strip-4", name: "Dải ảnh 4 ô", slots: 4, ratio: "2 / 6" },
  { id: "grid-2", name: "Bố cục 2 ảnh", slots: 2, ratio: "1 / 1" }
]);
export function selectCaptureFrame({ frameId = "strip-4", onChange = () => {} } = {}) {
  let selected = CAPTURE_FRAMES.find(frame => frame.id === frameId) || CAPTURE_FRAMES[1];
  function select(id) {
    const next = CAPTURE_FRAMES.find(frame => frame.id === id);
    if (!next) throw new RangeError("Mẫu khung không hợp lệ.");
    selected = next;
    onChange(selected);
    return selected;
  }
  return { getSelected: () => selected, select };
}
