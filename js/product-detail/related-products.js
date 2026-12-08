/* Memoria Lab: Danh sách sản phẩm liên quan. */
(() => {
  "use strict";
  const api = (window.MemoriaProductDetail ||= {});
  function renderRelated({ $, products, product, money }) {
    const relatedGrid = $(".related-grid");
    const related = products
      .filter((item) => String(item.id) !== String(product.id))
      .sort(
        (a, b) =>
          Number(b.category === product.category) -
          Number(a.category === product.category),
      )
      .slice(0, 3);
    related.forEach((item) => {
      const article = document.createElement("article");
      article.className = "related-card";
      const href = `product-detail.html?id=${encodeURIComponent(item.id)}`;
      const imageLink = document.createElement("a");
      imageLink.href = href;
      const image = document.createElement("img");
      image.src = item.image;
      image.alt = item.name;
      image.loading = "lazy";
      image.width = 300;
      image.height = 375;
      imageLink.append(image);
      const body = document.createElement("div");
      body.className = "related-card__body";
      const heading = document.createElement("h3");
      const nameLink = document.createElement("a");
      nameLink.href = href;
      nameLink.textContent = item.name;
      heading.append(nameLink);
      const paragraph = document.createElement("p");
      paragraph.textContent = money.format(Number(item.price));
      const action = document.createElement("a");
      action.href = href;
      action.textContent = "Xem chi tiết →";
      body.append(heading, paragraph, action);
      article.append(imageLink, body);
      relatedGrid.append(article);
    });
  }
  api.renderRelated = renderRelated;
})();
