document.addEventListener("DOMContentLoaded", async () => {
  const section = document.querySelector(".home-categories");
  if (!section || !window.MemoriaProductApi) return;

  let categories;
  try {
    categories = await window.MemoriaProductApi.categories();
  } catch {
    return;
  }

  const labels = new Map(categories.map(({ code, name }) => [code, name]));
  let hasVisibleCategory = false;
  for (const link of section.querySelectorAll(".home-category")) {
    const code = new URL(link.href).searchParams.get("category");
    const name = labels.get(code);
    link.hidden = !name;
    if (name) {
      link.querySelector("span").textContent = name;
      hasVisibleCategory = true;
    }
  }
  section.hidden = !hasVisibleCategory;
  for (const card of document.querySelectorAll("#featured-product-list [data-category]")) {
    const label = card.querySelector(".product-card__category");
    const name = labels.get(card.dataset.category);
    label.hidden = !name;
    if (name) label.textContent = name;
  }
});
