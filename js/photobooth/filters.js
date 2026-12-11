/** Whitelisted CSS canvas filters; never accept arbitrary CSS from the page. */
export const CAPTURE_FILTERS = Object.freeze({
  natural: { name: "Tự nhiên", css: "none" },
  warm: { name: "Ấm áp", css: "sepia(.18) saturate(1.12)" },
  soft: { name: "Mềm mại", css: "brightness(1.06) contrast(.92) saturate(.9)" },
  mono: { name: "Đen trắng", css: "grayscale(1)" },
  vintage: { name: "Hoài niệm", css: "sepia(.35) contrast(.92) saturate(.8)" }
});
export function applyCaptureFilter({ filterId = "natural", onChange = () => {} } = {}) {
  let selected = CAPTURE_FILTERS[filterId] ? filterId : "natural";
  function select(id) {
    if (!CAPTURE_FILTERS[id]) throw new RangeError("Bộ lọc không hợp lệ.");
    selected = id;
    onChange(CAPTURE_FILTERS[selected]);
    return CAPTURE_FILTERS[selected];
  }
  return { getSelected: () => CAPTURE_FILTERS[selected], select };
}
