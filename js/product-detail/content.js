/* Memoria Lab: Nội dung hiển thị, cùng dữ liệu tên và giá từ API. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  const copy = {
    1: ["Dải ảnh ba ô phong cách Hàn Quốc, gọn để cất trong ví hoặc kẹp vào thiệp.",
      "Chọn ba ảnh cho dải in một cột. Trong Studio, bạn có thể đổi mẫu, thêm chữ hoặc sticker và xem trước bản in."],
    2: ["Dải ảnh bốn ô tông hoài cổ, lưu lại một ngày qua bốn khoảnh khắc.",
      "Xếp bốn ảnh theo thứ tự bạn muốn xem. Mẫu vintage có phần xem trước để kiểm tra ảnh và lời nhắn trước khi hoàn thiện."],
    3: ["Bưu thiếp Y2K với bốn ô ảnh trên một mặt in, có thể thêm nền, chữ và sticker.",
      "Sắp bốn ảnh thành hai hàng, mỗi hàng hai ảnh. Bạn có thể dùng bưu thiếp làm quà nhỏ hoặc ghép vào album."],
    4: ["Khung vân gỗ sáng để bàn, dùng một ảnh 10 × 15 cm.",
      "Khung MDF có mặt trong suốt để ảnh hiện rõ. Ưu tiên ảnh có chủ thể gần giữa để dễ căn theo khổ khung."],
    5: ["Thiệp phẳng khổ A5, có chỗ cho một ảnh và lời chúc của bạn.",
      "Thêm ảnh mặt trước và soạn lời chúc trong Studio. Có thể chọn thêm phong bì giấy kraft khi đặt thiệp."],
    6: ["Một trang scrapbook khổ A5 in một mặt, kèm đế để trưng bày.",
      "Chọn ba ảnh cho bố cục dọc cố định. Bộ ảnh có thể theo một chủ đề hoặc kể một câu chuyện theo thứ tự bạn chọn."],
    7: ["Dải ảnh ba ô kèm mã QR để mở trang kỷ niệm khi được chia sẻ.",
      "Mã QR được cấp khi đặt hàng thành công. Sau khi thanh toán, bạn có thể thêm ảnh và lời nhắn cho trang kỷ niệm riêng."],
    8: ["Dải Photostrip ba ô đi cùng khung ảnh để bàn, đặt chung thành một bộ quà.",
      "Chuẩn bị ba ảnh cho dải Photostrip và một ảnh riêng cho khung. Hai nhóm ảnh nằm trong cùng một dòng giỏ hàng. Có thể chọn thêm hộp giấy kraft."]
  };
  const specLabels = {
    "Kích thước / quy cách": "Kích thước",
    "Bố cục / thành phần": "Bố cục",
    "Loại sản phẩm": "Sản phẩm"
  };

  function visibleSpecs(product) {
    const specs = new Map();
    const id = Number(product.id);
    for (const [label, value] of Object.entries(product.specs || {})) {
      if (typeof value !== "string" || !value.trim() || label === "Cá nhân hóa") continue;
      if (label === "Kích thước / quy cách" && id === 8) {
        const dimensions = value.match(/\d+(?:[.,]\d+)?\s*[×x]\s*\d+(?:[.,]\d+)?\s*cm/gi);
        if (dimensions?.length === 2) {
          specs.set("Kích thước dải ảnh", dimensions[0]);
          specs.set("Kích thước ảnh khung", dimensions[1]);
          continue;
        }
      }
      const name = specLabels[label] || label;
      specs.set(name, name === "Kích thước" ? value.split(/[,;]\s+(?=\D)/)[0] : value);
    }
    const groups = Array.isArray(product.photoUploadGroups) ? product.photoUploadGroups : [];
    if (groups.length) {
      const fixedCounts = { 4: 1, 6: 3, 7: 3 };
      const count = fixedCounts[id] ?? groups.reduce((sum, group) => sum + Number(group.count || 0), 0);
      if (count > 0) specs.set("Số ảnh", id === 8 ? "3 ảnh dải và 1 ảnh khung" : count + " ảnh");
    }
    return specs;
  }

  function addSpec(list, label, value) {
    const row = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    list.append(row);
  }

  function renderContent({ $, product, labels, price, breadcrumbCurrent }) {
    const article = copy[product.id];
    const summary = article?.[0] || product.description;
    document.title = product.name + " | Memoria Lab";
    const meta = $('meta[name="description"]');
    if (meta) meta.content = summary;
    $(".product-detail").dataset.productId = String(product.id);
    $("#product-title").textContent = product.name;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.name;
    $(".product-price").textContent = price;
    $(".product-tag").textContent = product.categoryName || labels[product.category] || product.category;
    $(".product-summary").textContent = summary;

    const panel = $(".detail-description__copy");
    const heading = document.createElement("h2");
    heading.textContent = "Về sản phẩm";
    panel.append(heading);
    const descriptions = article ? [article[1]] : product.detailDescription;
    for (const value of Array.isArray(descriptions) && descriptions.length ? descriptions : [summary]) {
      const paragraph = document.createElement("p");
      paragraph.textContent = value;
      panel.append(paragraph);
    }

    const specs = visibleSpecs(product);
    const quick = $(".product-quick-specs");
    const quickLabels = [
      "Kích thước", "Kích thước dải ảnh", "Kích thước ảnh khung",
      "Chất liệu", "Số ảnh", "Bố cục", "Màu khung", "Kỷ niệm số"
    ];
    for (const label of quickLabels.filter(label => specs.has(label)).slice(0, 4)) {
      addSpec(quick, label, specs.get(label));
    }
    quick.hidden = !quick.childElementCount;
    for (const [label, value] of specs) addSpec($(".spec-list"), label, value);
  }

  api.renderContent = renderContent;
})();
