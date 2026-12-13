/* Memoria Lab: Danh sách sản phẩm liên quan. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderRelated({ $, products, product, money }) {
    const relatedGrid = $(".related-grid");
    const ornaments = [
      ["bauble", "Quả châu Giáng sinh"],
      ["gingerbread", "Bánh gừng"],
      ["stocking", "Tất Giáng sinh"],
    ];
    const related = products
      .filter((item) => String(item.id) !== String(product.id))
      .sort(
        (a, b) =>
          Number(b.category === product.category) -
          Number(a.category === product.category),
      )
      .slice(0, 3);
    related.forEach((item, index) => {
      const article = document.createElement("article");
      article.className = "related-card";
      const href = `product-detail.html?id=${encodeURIComponent(item.id)}`;
      const imageLink = document.createElement("a");
      imageLink.href = href;
      const image = document.createElement("img");
      image.src = item.image;
      image.alt = item.name;
      image.loading = "lazy";
      image.width = 384;
      image.height = 232;
      imageLink.append(image);
      const body = document.createElement("div");
      body.className = "related-card__body";
      const heading = document.createElement("h3");
      const nameLink = document.createElement("a");
      nameLink.href = href;
      nameLink.textContent = item.name;
      heading.append(nameLink);
      const paragraph = document.createElement("p");
      if (window.MemoriaProductApi?.renderPrice) window.MemoriaProductApi.renderPrice(paragraph, item, money.format);
      else paragraph.textContent = money.format(Number(item.price));
      body.append(heading, paragraph);
      const [asset, label] = ornaments[index];
      const ornament = document.createElement("button");
      ornament.type = "button";
      ornament.className = "catalog-toy catalog-toy--idle detail-ornament detail-ornament--related";
      ornament.dataset.catalogToy = "burst";
      ornament.setAttribute("aria-label", label);
      const artwork = document.createElement("img");
      artwork.src = `images/product-christmas/${asset}.webp`;
      artwork.alt = "";
      artwork.loading = "lazy";
      ornament.append(artwork);
      article.append(imageLink, body, ornament);
      relatedGrid.append(article);
    });
  }
  api.renderRelated = renderRelated;
})();
