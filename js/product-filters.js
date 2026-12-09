
document.addEventListener("DOMContentLoaded", () => {
  const allProducts = Array.isArray(window.products)
    ? window.products
    : [];

  const listId = "product-list";
  const filterGroup = document.querySelector("[data-product-filters]");

  const categoryButtons = filterGroup
    ? Array.from(filterGroup.querySelectorAll("button[data-filter]"))
    : [];

  const searchForm = document.getElementById("product-search-form");
  const searchInput = document.getElementById("product-search");
  const clearButton = document.getElementById("clear-product-search");

  const sortSelect = document.getElementById("product-sort");
  const materialSelect = document.getElementById("product-material-filter");
  const sizeSelect = document.getElementById("product-size-filter");
  const styleSelect = document.getElementById("product-style-filter");
  const priceSelect = document.getElementById("product-price-filter");

  const heading = document.getElementById("product-list-title");
  const status = document.getElementById("product-filter-status");

  const normalize = (value) =>
    String(value ?? "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[×✕]/g, "x")
      .replace(/\s+/g, " ")
      .trim();

  const getPrice = (product) => {
    const price = Number(product.price);
    return Number.isFinite(price) ? price : 0;
  };

  const getAttributeValues = (product, attribute) => {
    const attributes = product.filterAttributes || {};

    const aliases = {
      materials: ["materials", "material"],
      sizes: ["sizes", "physical_size", "physicalSize"],
      styles: ["styles", "themes", "theme"]
    };

    const keys = aliases[attribute] || [attribute];

    for (const key of keys) {
      const value = attributes[key];

      if (Array.isArray(value)) {
        return value;
      }

      if (typeof value === "string" && value.trim()) {
        return [value];
      }
    }

    return [];
  };

  const matchesAttribute = (product, attribute, selectedValue) => {
    if (!selectedValue) return true;

    const selected = normalize(selectedValue);
    const values = getAttributeValues(product, attribute);

    return values.some((value) => normalize(value) === selected);
  };

  const matchesKeyword = (product, keyword) => {
    if (!keyword) return true;

    const attributes = product.filterAttributes || {};

    const searchableValues = [
      product.name,
      product.title,
      product.description,
      product.detailDescription,
      product.category,
      ...getAttributeValues(product, "materials"),
      ...getAttributeValues(product, "sizes"),
      ...getAttributeValues(product, "styles")
    ];

    const searchableText = normalize(searchableValues.join(" "));

    return searchableText.includes(normalize(keyword));
  };

  const matchesPrice = (product, selectedRange) => {
    if (!selectedRange) return true;

    const price = getPrice(product);

    switch (selectedRange) {
      case "under-100":
        return price < 100000;

      case "100-150":
        return price >= 100000 && price < 150000;

      case "150-200":
        return price >= 150000 && price < 200000;

      case "over-200":
        return price >= 200000;

      default:
        return true;
    }
  };

  const getCurrentCategory = () => {
    const activeButton = categoryButtons.find(
      (button) => button.getAttribute("aria-pressed") === "true"
    );

    return activeButton?.dataset.filter || "all";
  };

  const getVisibleProducts = () => {
    const keyword = searchInput?.value.trim() || "";
    const category = getCurrentCategory();

    const material = materialSelect?.value || "";
    const size = sizeSelect?.value || "";
    const style = styleSelect?.value || "";
    const priceRange = priceSelect?.value || "";

    let result = allProducts.filter((product) => {
      const matchesCategory =
        category === "all" || product.category === category;

      return (
        matchesCategory &&
        matchesKeyword(product, keyword) &&
        matchesAttribute(product, "materials", material) &&
        matchesAttribute(product, "sizes", size) &&
        matchesAttribute(product, "styles", style) &&
        matchesPrice(product, priceRange)
      );
    });

    const sortValue = sortSelect?.value || "default";

    if (sortValue === "price-asc") {
      result.sort((a, b) => getPrice(a) - getPrice(b));
    } else if (sortValue === "price-desc") {
      result.sort((a, b) => getPrice(b) - getPrice(a));
    }

    return result;
  };

  const hasActiveFilters = () => {
    return (
      getCurrentCategory() !== "all" ||
      Boolean(searchInput?.value.trim()) ||
      Boolean(materialSelect?.value) ||
      Boolean(sizeSelect?.value) ||
      Boolean(styleSelect?.value) ||
      Boolean(priceSelect?.value)
    );
  };

  const updateList = () => {
    const visibleProducts = getVisibleProducts();

    if (typeof window.renderProducts === "function") {
      window.renderProducts(visibleProducts, listId);
    } else {
      console.error("Không tìm thấy hàm window.renderProducts().");
    }

    categoryButtons.forEach((button) => {
      const isActive = button.dataset.filter === getCurrentCategory();

      button.classList.toggle("category-btn--active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    if (heading) {
      heading.textContent =
        getCurrentCategory() === "all"
          ? "Tất cả sản phẩm"
          : categoryButtons.find(
              (button) => button.dataset.filter === getCurrentCategory()
            )?.textContent.trim() || "Sản phẩm";
    }

    if (clearButton) {
      clearButton.hidden = !(searchInput?.value.trim());
    }

    if (status) {
      const active = hasActiveFilters();

      status.hidden = !active;

      if (active) {
        status.textContent =
          `Tìm thấy ${visibleProducts.length} sản phẩm phù hợp.`;
      }
    }
  };

  // Hiển thị các nút lọc danh mục.
  if (filterGroup) {
    filterGroup.hidden = false;
  }

  // Lọc theo danh mục.
  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      categoryButtons.forEach((item) => {
        item.setAttribute("aria-pressed", "false");
      });

      button.setAttribute("aria-pressed", "true");
      updateList();
    });
  });

  // Tìm kiếm sản phẩm.
  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      updateList();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", updateList);
  }

  // Xóa từ khóa tìm kiếm.
  if (clearButton) {
    clearButton.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }

      updateList();
    });
  }

  // Lọc theo chất liệu, kích thước, chủ đề và khoảng giá.
  [
    materialSelect,
    sizeSelect,
    styleSelect,
    priceSelect
  ].forEach((select) => {
    if (select) {
      select.addEventListener("change", updateList);
    }
  });

  // Sắp xếp theo giá.
  if (sortSelect) {
    sortSelect.addEventListener("change", updateList);
  }

  // Đọc từ khóa từ URL, ví dụ products.html?q=photostrip.
  const params = new URLSearchParams(window.location.search);
  const initialKeyword = params.get("q");

  if (searchInput && initialKeyword) {
    searchInput.value = initialKeyword.slice(0, 100);
  }

  // Hiển thị danh sách sản phẩm ban đầu.
  updateList();
});
