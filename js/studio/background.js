// Kiểm tra màu nền theo định dạng hex trước khi chuyển cho canvas áp dụng.
export function setStudioBackground(context) {
  const color = String(context?.color || "");
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError("Màu nền không hợp lệ.");
  return context.canvas.setBackground(color);
}

// Dựng lựa chọn nền phù hợp sản phẩm và giữ lại giá trị lịch sử không còn trong danh mục.
export function renderBackgroundOptions(select, items, productId, background) {
  const Option = select.ownerDocument.defaultView.Option;
  const url = background?.type === "image" ? background.value : "";
  select.replaceChildren(new Option("Dùng màu nền", ""));
  for (const item of items) {
    const mappings = item.product_labels?.split(", ") || [];
    if (!mappings.length || mappings.some(label => label.startsWith("SP" + productId + ":"))) {
      select.add(new Option(item.name, item.url));
    }
  }
  if (url && ![...select.options].some(option => option.value === url)) {
    const historical = new Option("Nền đã lưu · hiện không có trong danh mục", url);
    historical.disabled = true;
    select.add(historical);
  }
  select.value = url;
}
