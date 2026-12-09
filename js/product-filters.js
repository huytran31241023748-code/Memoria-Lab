
/* Tìm kiếm, lọc sản phẩm và sắp xếp giá.
 * Dữ liệu lấy từ window.products (js/products.js).
 * Danh sách được vẽ lại bằng window.renderProducts (js/render-products.js).
 * Mảng window.products ban đầu không bị thay đổi.
 */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const allProducts = Array.isArray(window.products) ? window.products : [];
  const listId = "product-list";

  const filterGroup = document.querySelector("[data-product-filters]");
  const categoryButtons = filterGroup
    ? Array.from(filterGroup.querySelectorAll("button[data-filter]"))
    : [];

  const searchForm = document.getElementById("product-search-form");
  const searchInput = document.getElementById("product-search");
  const clearButton = document.getElementById("clear-product-search");
  const sortSelect = document.getElementById("product-sort");

  // Bộ lọc thuộc tính sản phẩm
  const materialSelect = document.getElementById("product-material-filter");
  const sizeSelect = document.getElementById("product-size-filter");
  const styleSelect = document.getElementById("product-style-filter");

  const heading = document.getElementById("product-list-title");
  const status = document.getElementById("product-filter-status");

  // Không phải trang danh sách hoặc chưa có hàm render thì dừng
  if (
    !document.getElementById(listId) ||
    typeof window.renderProducts !== "function"
  ) {
    return;
  }

  // Đọc danh mục từ URL
  const params = new URLSearchParams(window.location.search);
  const requestedCategory = params.get("category");

  let currentCategory = categoryButtons.some(function (button) {
    return button.dataset.filter === requestedCategory;
  })
    ? requestedCategory
    : "all";

  // Chuẩn hóa chữ: không phân biệt hoa thường và dấu tiếng Việt
  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/×/g, "x")
      .trim();
  }

  // Lấy danh sách thuộc tính của sản phẩm
  function getAttributeValues(product, attribute) {
    const values =
      product &&
      product.filterAttributes &&
      product.filterAttributes[attribute];

    if (!Array.isArray(values)) return [];

    return values.map(function (value) {
      return String(value);
    });
  }

  // Kiểm tra sản phẩm có chứa thuộc tính đang được chọn hay không
  function matchesAttribute(product, attribute, selectedValue) {
    if (!selectedValue) return true;

    const values = getAttributeValues(product, attribute);
    const normalizedSelected = normalize(selectedValue);

    return values.some(function (value) {
      return normalize(value) === normalizedSelected;
    });
  }

  // Kiểm tra từ khóa trong tên, mô tả và thuộc tính sản phẩm
  function matchesKeyword(product, words) {
    if (words.length === 0) return true;

    const searchableContent = [
      product.name,
      product.description,
      ...getAttributeValues(product, "materials"),
      ...getAttributeValues(product, "sizes"),
      ...getAttributeValues(product, "styles")
    ];

    const searchableText = normalize(searchableContent.join(" "));

    return words.every(function (word) {
      return searchableText.includes(word);
    });
  }

  // Lấy danh sách sản phẩm thỏa mãn các điều kiện
  function getVisibleProducts() {
    const words = normalize(searchInput ? searchInput.value : "")
      .split(/\s+/)
      .filter(Boolean);

    const selectedMaterial = materialSelect ? materialSelect.value : "";
    const selectedSize = sizeSelect ? sizeSelect.value : "";
    const selectedStyle = styleSelect ? styleSelect.value : "";

    // Lọc danh mục
    let result = allProducts.filter(function (product) {
      return (
        currentCategory === "all" ||
        product.category === currentCategory
      );
    });

    // Lọc từ khóa
    result = result.filter(function (product) {
      return matchesKeyword(product, words);
    });

    // Lọc chất liệu
    result = result.filter(function (product) {
      return matchesAttribute(product, "materials", selectedMaterial);
    });

    // Lọc kích thước
    result = result.filter(function (product) {
      return matchesAttribute(product, "sizes", selectedSize);
    });

    // Lọc phong cách
    result = result.filter(function (product) {
      return matchesAttribute(product, "styles", selectedStyle);
    });

    // Sắp xếp giá trên bản sao, không thay đổi mảng gốc
    const sortValue = sortSelect ? sortSelect.value : "default";

    if (sortValue === "price-asc") {
      result = [...result].sort(function (a, b) {
        return Number(a.price) - Number(b.price);
      });
    } else if (sortValue === "price-desc") {
      result = [...result].sort(function (a, b) {
        return Number(b.price) - Number(a.price);
      });
    }

    return result;
  }

  // Kiểm tra có điều kiện lọc nào đang được sử dụng không
  function hasActiveFilters() {
    return (
      currentCategory !== "all" ||
      (searchInput && searchInput.value.trim() !== "") ||
      (materialSelect && materialSelect.value !== "") ||
      (sizeSelect && sizeSelect.value !== "") ||
      (styleSelect && styleSelect.value !== "")
    );
  }

  // Cập nhật giao diện và danh sách sản phẩm
  function updateList() {
    const list = getVisibleProducts();
    const keyword = searchInput ? searchInput.value.trim() : "";

    window.renderProducts(list, listId);

    // Cập nhật trạng thái nút danh mục
    categoryButtons.forEach(function (button) {
      const isActive = button.dataset.filter === currentCategory;

      button.classList.toggle("category-btn--active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    // Cập nhật tiêu đề danh sách
    if (heading) {
      const activeButton = categoryButtons.find(function (button) {
        return button.dataset.filter === currentCategory;
      });

      heading.textContent =
        currentCategory === "all" || !activeButton
          ? "Tất cả sản phẩm"
          : activeButton.textContent.trim();
    }

    // Cập nhật thông báo khi không có sản phẩm phù hợp
    if (list.length === 0) {
      const message = document.querySelector(
        "#" + listId + " .product-render-message"
      );

      if (message) {
        message.textContent = hasActiveFilters()
          ? "Không tìm thấy sản phẩm phù hợp. Hãy thử thay đổi hoặc xóa điều kiện lọc."
          : "Hiện chưa có sản phẩm để hiển thị.";
      }

      if (status) status.hidden = true;
    } else if (status) {
      status.hidden = false;

      let message = "Hiển thị " + list.length + " sản phẩm";

      if (keyword) {
        message += " cho “" + keyword + "”";
      }

      if (materialSelect && materialSelect.value) {
        message += " · Chất liệu: " + materialSelect.value;
      }

      if (sizeSelect && sizeSelect.value) {
        message += " · Kích thước: " + sizeSelect.value;
      }

      if (styleSelect && styleSelect.value) {
        message += " · Phong cách: " + styleSelect.value;
      }

      status.textContent = message + ".";
    }

    // Chỉ hiện nút xóa khi có từ khóa tìm kiếm
    if (clearButton) {
      clearButton.hidden = keyword === "";
    }
  }

  // Sự kiện chọn danh mục
  categoryButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      currentCategory = button.dataset.filter;
      updateList();
    });
  });

  // Tìm kiếm trực tiếp khi nhập từ khóa
  if (searchInput) {
    searchInput.addEventListener("input", updateList);
  }

  // Xử lý gửi biểu mẫu tìm kiếm
  if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      updateList();
    });
  }

  // Xóa từ khóa tìm kiếm
  if (clearButton) {
    clearButton.addEventListener("click", function () {
      if (searchInput) {
        searchInput.value = "";
        updateList();
        searchInput.focus();
      }
    });
  }

  // Thay đổi cách sắp xếp
  if (sortSelect) {
    sortSelect.addEventListener("change", updateList);
  }

  // Thay đổi bộ lọc chất liệu
  if (materialSelect) {
    materialSelect.addEventListener("change", updateList);
  }

  // Thay đổi bộ lọc kích thước
  if (sizeSelect) {
    sizeSelect.addEventListener("change", updateList);
  }

  // Thay đổi bộ lọc phong cách
  if (styleSelect) {
    styleSelect.addEventListener("change", updateList);
  }

  // Đọc từ khóa từ URL, ví dụ products.html?q=photostrip
  if (searchInput) {
    const query = params.get("q");
    searchInput.value = query ? query.slice(0, 100) : "";
  }

  // Hiển thị nhóm bộ lọc sau khi JavaScript khởi tạo
  if (filterGroup) {
    filterGroup.hidden = false;
  }

  // Hiển thị danh sách ban đầu
  updateList();

  // Tự động focus ô tìm kiếm khi truy cập #product-search
  if (
    window.location.hash === "#product-search" &&
    searchInput
  ) {
    searchInput.focus({ preventScroll: true });
  }
});
