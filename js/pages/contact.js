import { apiRequest } from "../core/api-client.js";
import { fillMemorySnow } from "../memory/festive-effects.js";

export function mountContactForm(form) {
  const fields = form.querySelector("fieldset");
  const button = form.querySelector('[type="submit"]');
  const submitLabel = button.textContent;
  const status = form.querySelector("[role=status]");
  const resultPanel = status.parentElement;
  const receipt = resultPanel.querySelector(".contact-receipt");
  const { message, topic, order_code: orderCode } = form.elements;
  const orderHint = form.querySelector(".contact-order-field__hint");
  const counter = form.querySelector(".contact-counter");
  let lastPayload;
  let requestId;
  let pending = false;

  function setStatus(text, type) {
    resultPanel.dataset.state = type;
    receipt.hidden = type !== "success";
    status.textContent = text;
  }

  function updateCounter() {
    counter.textContent = `${message.value.length} / ${message.maxLength}`;
  }

  function updateOrderHint() {
    const isOrderTopic = topic.value === "order";
    form.dataset.topic = topic.value;
    orderHint.hidden = !isOrderTopic;
    if (isOrderTopic) orderCode.setAttribute("aria-describedby", orderHint.id);
    else orderCode.removeAttribute("aria-describedby");
  }

  message.addEventListener("input", updateCounter);
  updateCounter();
  topic.addEventListener("change", updateOrderHint);
  updateOrderHint();
  form.ownerDocument.querySelectorAll("[data-contact-topic]").forEach((link) => {
    link.addEventListener("click", () => {
      topic.value = link.dataset.contactTopic;
      updateOrderHint();
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    const input = Object.fromEntries(new FormData(form));
    const payload = JSON.stringify(input);
    pending = true;
    fields.disabled = true;
    button.disabled = true;
    button.textContent = "Đang gửi…";
    setStatus("", "pending");

    try {
      // Giữ request_id khi gửi lại cùng nội dung để máy chủ nhận diện yêu cầu đã lưu.
      if (payload !== lastPayload || !requestId) requestId = crypto.randomUUID();
      lastPayload = payload;
      const result = await apiRequest("contact", { method: "POST", body: JSON.stringify({ ...input, request_id: requestId }) });
      const id = result?.data?.contact_id;
      if (result?.success !== true || !Number.isInteger(id) || id < 1) throw new Error();
      form.reset();
      updateCounter();
      updateOrderHint();
      lastPayload = undefined;
      requestId = undefined;
      setStatus(`Đã gửi yêu cầu #${id}. Memoria Lab sẽ phản hồi qua thông tin bạn đã cung cấp.`, "success");
    } catch (error) {
      if (error.code === "CONTACT_REQUEST_CONFLICT") requestId = undefined;
      const text = error.status === 400 ? error.message : "Chưa gửi được yêu cầu. Nội dung vẫn ở trong form, bạn có thể thử lại.";
      setStatus(text, "error");
    } finally {
      pending = false;
      fields.disabled = false;
      button.disabled = false;
      button.textContent = submitLabel;
    }
  });

  fields.disabled = false;
  button.disabled = false;
}

function observeContactSections(page) {
  const view = page.ownerDocument.defaultView;
  if (!view.IntersectionObserver || view.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  page.classList.add("contact-scroll-effects");

  const observer = new view.IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.add("contact-entered");
      observer.unobserve(target);
    });
  }, { rootMargin: "0px 0px 20px" });

  page.querySelectorAll(".contact-channel, .contact-topics article, .contact-support, .contact-form")
    .forEach((element) => observer.observe(element));

  const lights = page.querySelector(".contact-divider");
  const lightThreshold = .6;
  new view.IntersectionObserver(([entry]) => {
    lights.classList.toggle("contact-lights-in-view", entry.intersectionRatio >= lightThreshold);
  }, { threshold: lightThreshold }).observe(lights);
}

const page = typeof document === "undefined" ? null : document.querySelector(".contact-page");
if (page) {
  mountContactForm(page.querySelector("#contact-form"));
  observeContactSections(page);
  fillMemorySnow(page.querySelector(".contact-snow"), 34);
}
