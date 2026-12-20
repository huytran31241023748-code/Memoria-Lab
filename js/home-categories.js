// Tải danh mục sản phẩm và cập nhật tên danh mục trên Trang chủ.
document.addEventListener("DOMContentLoaded", async () => {
  const section = document.querySelector(".home-categories");
  if (!section || !window.MemoriaProductApi) return;

    // Lấy danh sách danh mục từ API.
  let categories;
  try {
    categories = await window.MemoriaProductApi.categories();
  } catch {
    return;
  }

  // Ánh xạ mã danh mục với tên hiển thị.
  const labels = new Map(categories.map(({ code, name }) => [code, name]));
  let hasVisibleCategory = false;
  // Chỉ hiển thị các danh mục có dữ liệu hợp lệ.
  for (const link of section.querySelectorAll(".home-category")) {
    const code = new URL(link.href).searchParams.get("category");
    const name = labels.get(code);
    link.hidden = !name;
    if (name) {
      link.querySelector("span").textContent = name;
      hasVisibleCategory = true;
    }
  }

  // Ẩn khu vực danh mục nếu không có mục nào hợp lệ.
  section.hidden = !hasVisibleCategory;
  // Cập nhật tên danh mục trên các thẻ sản phẩm nổi bật.
  for (const card of document.querySelectorAll("#featured-product-list [data-category]")) {
    const label = card.querySelector(".product-card__category");
    const name = labels.get(card.dataset.category);
    label.hidden = !name;
    if (name) label.textContent = name;
  }
});
