// Vũ Huy: phần dùng chung của màn Admin Thanh toán và Admin Vận chuyển (js/admin/payments.js, shipping.js).
// - Thông báo lỗi theo mã HTTP, không hiển thị chi tiết kỹ thuật của máy chủ.
// - Hết phiên (401): báo khung Admin của Cường kiểm tra lại phiên qua sự kiện sẵn có "memoria:auth-changed"
//   (js/admin/session.js chuyển sang trang đăng nhập). Module này không tự điều hướng.
// - Làm mới dữ liệu mỗi khi khung Admin mở đúng panel (sự kiện "admin:pagechange" của js/admin/shell.js).

export function describeAdminError(error, { forbidden, fallback }) {
  const status = error?.status;
  if (status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng tài khoản Admin.";
  if (status === 403 && error.code === "CSRF_REJECTED") return "Không xác nhận được yêu cầu. Hãy tải lại trang Admin rồi thử lại.";
  if (status === 403) return forbidden;
  if (typeof status === "number" && status >= 500) return "Máy chủ đang gặp lỗi nên chưa xử lý được yêu cầu. Vui lòng thử lại sau.";
  if (status === undefined || status === 0) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  return error.message || fallback;
}

export function notifySessionExpired(doc, error) {
  if (error?.status !== 401) return;
  const view = doc.defaultView;
  if (view?.CustomEvent) doc.dispatchEvent(new view.CustomEvent("memoria:auth-changed"));
}

// Tải lần đầu ngay nếu panel đang hiển thị (hoặc module dùng ngoài khung Admin), nếu không thì chờ
// đến khi Admin mở panel. Mỗi lần mở lại panel đều tải lại để thấy trạng thái mới nhất từ backend.
export function bindPanelRefresh(root, load) {
  const panel = root.closest("[data-admin-panel]");
  let loaded = false;
  const run = () => {
    loaded = true;
    return load();
  };
  if (panel) panel.addEventListener("admin:pagechange", () => { if (!panel.hidden) run(); });
  if (!panel || !panel.hidden) return run();
  return Promise.resolve(loaded);
}
