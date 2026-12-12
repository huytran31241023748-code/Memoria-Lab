import { apiRequest } from "../core/api-client.js";

const topics = { product: "Tư vấn sản phẩm", order: "Hỗ trợ đơn hàng", feedback: "Góp ý website", other: "Khác" };
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export function mountAdminContacts(root) {
  const document = root.ownerDocument;
  const list = root.querySelector("[data-contact-list]");
  const notice = root.querySelector("[data-contact-notice]");
  const filter = root.querySelector("[data-contact-status]");
  const refresh = root.querySelector("[data-contact-refresh]");
  const more = root.querySelector("[data-contact-more]");
  const login = root.querySelector("[data-contact-login]");
  let cursor;
  let loading;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function accessError(error, fallback) {
    if (error.status === 401 || error.status === 403) {
      list.replaceChildren();
      more.hidden = true;
      login.hidden = error.status !== 401;
      notice.textContent = error.status === 401 ? "Đăng nhập tài khoản quản trị để xem yêu cầu." : "Tài khoản này không có quyền xem yêu cầu liên hệ.";
      return;
    }
    notice.textContent = fallback;
  }

  function renderContact(item) {
    const card = element("details", undefined, "admin-contact-card");
    const summary = element("summary");
    const identity = element("span", undefined, "admin-contact-identity");
    const stamp = new Date(item.created_at);
    identity.append(element("strong", item.full_name), element("small", `#${item.contact_id} · ${topics[item.topic] || "Khác"}${Number.isFinite(stamp.valueOf()) ? ` · ${date.format(stamp)}` : ""}`));
    const status = element("span", undefined, "admin-contact-badge");
    summary.append(identity, status);
    const body = element("div", undefined, "admin-contact-body");
    const meta = element("dl", undefined, "admin-contact-meta");
    for (const [label, value] of [["Email", item.email], ["Điện thoại", item.phone], ["Mã đơn", item.order_code]]) {
      if (value) meta.append(element("dt", label), element("dd", value));
    }
    const action = element("button", undefined, "btn btn--secondary");
    action.type = "button";
    function renderStatus() {
      const resolved = item.status === "resolved";
      status.dataset.state = item.status;
      status.textContent = resolved ? "Đã xử lý" : "Chưa xử lý";
      action.textContent = resolved ? "Mở lại yêu cầu" : "Đánh dấu đã xử lý";
    }
    renderStatus();
    action.addEventListener("click", async () => {
      if (action.disabled) return;
      action.disabled = true;
      const next = item.status === "new" ? "resolved" : "new";
      try {
        const { data } = await apiRequest(`admin/contacts/${item.contact_id}/status`, { method: "PATCH", body: JSON.stringify({ status: next }) });
        if (data?.status !== next) throw new Error();
        item.status = next;
        renderStatus();
        if (filter.value && filter.value !== next) {
          card.remove();
          if (!list.children.length && !cursor) notice.textContent = "Không còn yêu cầu trong bộ lọc này.";
          filter.focus();
        }
      } catch (error) {
        accessError(error, "Chưa cập nhật được trạng thái. Vui lòng thử lại.");
      } finally {
        action.disabled = false;
      }
    });
    body.append(meta, element("p", item.message, "admin-contact-message"), action);
    card.append(summary, body);
    return card;
  }

  async function load(append = false) {
    loading?.abort();
    const pending = new AbortController();
    loading = pending;
    if (!append) { cursor = undefined; list.replaceChildren(); }
    const query = new URLSearchParams();
    if (filter.value) query.set("status", filter.value);
    if (append && cursor) query.set("before", cursor);
    notice.textContent = "Đang tải yêu cầu…";
    more.hidden = true;
    login.hidden = true;
    try {
      const { data } = await apiRequest(`admin/contacts?${query}`, { signal: pending.signal });
      if (pending.signal.aborted) return;
      list.append(...data.items.map(renderContact));
      cursor = data.next_before;
      more.hidden = !cursor;
      notice.textContent = list.children.length ? "" : "Chưa có yêu cầu liên hệ phù hợp.";
    } catch (error) {
      if (pending.signal.aborted) return;
      more.hidden = !cursor;
      accessError(error, "Chưa tải được yêu cầu liên hệ. Chọn Làm mới để thử lại.");
    }
  }

  const window = document.defaultView;
  function loadActivePanel() {
    if (window.location.hash === "#contacts") load();
    else { loading?.abort(); list.replaceChildren(); }
  }
  window.addEventListener("hashchange", loadActivePanel);
  window.addEventListener("pageshow", (event) => { if (event.persisted) loadActivePanel(); });
  filter.addEventListener("change", () => load());
  refresh.addEventListener("click", () => load());
  more.addEventListener("click", () => load(true));
  loadActivePanel();
}

const root = typeof document === "undefined" ? null : document.querySelector("#admin-contacts-content");
if (root) mountAdminContacts(root);
