/* Vũ Huy: accordion và tìm câu hỏi cho trang Hướng dẫn & FAQ (help.html).
   Theo mẫu Accordion của W3C APG: button thật, aria-expanded, aria-controls.
   Không có JavaScript thì mọi câu trả lời vẫn hiển thị và ô tìm kiếm được ẩn. */
(function () {
  "use strict";

  var root = document.querySelector("[data-help-faq]");
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll(".help-faq__item"));
  var sections = Array.prototype.slice.call(root.querySelectorAll(".help-section"))
    .filter(function (section) { return section.querySelector(".help-faq"); });
  var searchBox = root.querySelector("[data-help-search]");
  var input = root.querySelector("#help-search-input");
  var status = root.querySelector("[data-help-status]");
  var empty = root.querySelector("[data-help-empty]");
  var clear = root.querySelector("[data-help-clear]");

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/\s+/g, " ")
      .trim();
  }

  function triggerOf(item) {
    return item.querySelector(".help-faq__trigger");
  }

  function setOpen(item, open) {
    var trigger = triggerOf(item);
    if (!trigger) return;
    item.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function openFromHash() {
    var id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    var target = document.getElementById(id);
    if (target && items.indexOf(target) !== -1) setOpen(target, true);
  }

  var index = items.map(function (item) {
    return { item: item, text: normalize(item.textContent) };
  });

  function applySearch() {
    var terms = normalize(input.value).split(" ").filter(Boolean);
    var shown = 0;
    index.forEach(function (entry) {
      var match = terms.every(function (term) { return entry.text.indexOf(term) !== -1; });
      entry.item.hidden = !match;
      if (match) shown += 1;
    });
    sections.forEach(function (section) {
      section.hidden = !section.querySelector(".help-faq__item:not([hidden])");
    });
    if (empty) empty.hidden = !(terms.length && shown === 0);
    if (status) status.textContent = terms.length ? "Có " + shown + " câu hỏi phù hợp" : "";
  }

  function clearSearch() {
    input.value = "";
    applySearch();
    input.focus();
  }

  items.forEach(function (item) { setOpen(item, false); });
  root.setAttribute("data-faq-enhanced", "");
  openFromHash();

  root.addEventListener("click", function (event) {
    var trigger = event.target.closest(".help-faq__trigger");
    if (!trigger || !root.contains(trigger)) return;
    var item = trigger.closest(".help-faq__item");
    setOpen(item, trigger.getAttribute("aria-expanded") !== "true");
  });

  window.addEventListener("hashchange", openFromHash);

  if (searchBox && input) {
    searchBox.hidden = false;
    input.addEventListener("input", applySearch);
    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && input.value) {
        event.preventDefault();
        clearSearch();
      }
    });
    if (clear) clear.addEventListener("click", clearSearch);
  }
})();
