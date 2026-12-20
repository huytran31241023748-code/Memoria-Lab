/* Tìm câu hỏi theo nội dung và mở câu trả lời từ liên kết trực tiếp. */
(() => {
  "use strict";

  const root = document.querySelector("[data-help-faq]");
  if (!root) return;

  const sections = [...root.querySelectorAll(".help-section")].filter(section => section.querySelector(".help-faq"));
  const items = [...root.querySelectorAll(".help-faq__item")].map(node => ({
    node,
    trigger: node.querySelector(".help-faq__trigger"),
    panel: node.querySelector(".help-faq__panel"),
    text: normalize(node.textContent),
  }));
  const links = [...root.querySelectorAll(".help-toc a")];
  const searchBox = root.querySelector("[data-help-search]");
  const input = root.querySelector("#help-search-input");
  const status = root.querySelector("[data-help-status]");
  const empty = root.querySelector("[data-help-empty]");
  const clear = root.querySelector("[data-help-clear]");

  // Chuyển về chữ thường, bỏ dấu tiếng Việt để nhận cả câu có dấu và không dấu.
  function normalize(text) {
    return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();
  }

  // Dùng hidden cùng aria-expanded để nội dung đóng cũng được ẩn với trình đọc màn hình.
  function setOpen(item, open) {
    item.trigger.setAttribute("aria-expanded", String(open));
    item.panel.hidden = !open;
  }

  function syncHash() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const item = items.find(entry => entry.node.id === id);
    if (item) setOpen(item, true);
    const topicId = item?.node.closest(".help-section").id ?? id;
    for (const link of links) {
      if (link.hash === "#" + topicId) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  function applySearch() {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { node, text } of items) {
      const matches = terms.every(term => text.includes(term));
      node.hidden = !matches;
      if (matches) shown++;
    }
    // Không dẫn người dùng đến nhóm đang bị lọc ẩn. Mục liên hệ luôn dùng được.
    for (const section of sections) {
      section.hidden = !section.querySelector(".help-faq__item:not([hidden])");
      const topicLink = links.find(link => link.hash === "#" + section.id);
      if (topicLink) topicLink.hidden = section.hidden;
    }
    empty.hidden = !terms.length || shown > 0;
    status.textContent = terms.length ? "Tìm thấy " + shown + " câu hỏi" : "";
  }

  function clearSearch() {
    input.value = "";
    applySearch();
    input.focus();
  }

  for (const item of items) {
    setOpen(item, false);
    item.trigger.addEventListener("click", () => setOpen(item, item.panel.hidden));
  }
  root.setAttribute("data-faq-enhanced", "");
  syncHash();
  window.addEventListener("hashchange", syncHash);

  searchBox.hidden = false;
  input.addEventListener("input", applySearch);
  input.addEventListener("keydown", event => {
    if (event.key === "Escape" && input.value) {
      event.preventDefault();
      clearSearch();
    }
  });
  clear.addEventListener("click", clearSearch);
})();
