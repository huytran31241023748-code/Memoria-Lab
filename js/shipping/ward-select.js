// Vũ Huy: ô chọn Phường/Xã/Đặc khu phụ thuộc Tỉnh/Thành phố (34 tỉnh, danh mục Cục Thống kê – migration 025).
// Dữ liệu đọc từ GET /api/shipping/wards?province_code=..; server vẫn đối chiếu mã khi tạo đơn
// (resolveWard trong backend/src/services/shipping/ward.service.js), giao diện chỉ để chọn.
// Dùng chung cho trang thanh toán (Quyên gắn vào form) và có thể dùng cho sổ địa chỉ (Quang).
import { apiRequest } from "../core/api-client.js";

const fold = (text) => String(text ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[’']/g, "'").toLowerCase().trim();

/**
 * Gắn ô chọn phường/xã vào ô chọn tỉnh.
 * @param {object} options
 * @param {HTMLSelectElement} options.province ô chọn tỉnh (value = mã tỉnh 2 số)
 * @param {HTMLSelectElement} options.ward ô chọn phường/xã (value = mã xã 5 số)
 * @param {HTMLInputElement} [options.search] ô tìm nhanh theo tên (không phân biệt dấu)
 * @param {HTMLElement} [options.status] vùng thông báo trạng thái tải/lỗi
 * @param {Function} [options.request] hàm gọi API (mặc định apiRequest), để kiểm thử
 */
export function mountWardSelect({ province, ward, search = null, status = null, request = apiRequest }) {
  if (!province || !ward || ward.dataset.wardMounted === "true") return null;
  ward.dataset.wardMounted = "true";
  const doc = ward.ownerDocument;
  const view = doc.defaultView;
  const cache = new Map(); // mã tỉnh -> danh sách xã đã tải thành công
  let items = [];
  let version = 0;
  let retryButton = null;

  function setStatus(text, isError = false) {
    if (!status) return;
    status.replaceChildren();
    status.setAttribute("role", isError ? "alert" : "status");
    if (text) status.append(text);
    status.hidden = !text;
  }

  function placeholder(text) {
    const option = doc.createElement("option");
    option.value = "";
    option.textContent = text;
    return option;
  }

  function lock(text) {
    ward.replaceChildren(placeholder(text));
    ward.value = "";
    ward.disabled = true;
    if (search) { search.value = ""; search.disabled = true; }
  }

  function render() {
    const keep = ward.value;
    const query = search ? fold(search.value) : "";
    const shown = query ? items.filter((item) => fold(item.name).includes(query)) : items;
    const options = [placeholder(shown.length ? "Chọn phường/xã/đặc khu" : "Không có phường/xã khớp từ khóa")];
    for (const item of shown) {
      const option = doc.createElement("option");
      option.value = item.ward_code;
      option.textContent = item.name;
      options.push(option);
    }
    // Giữ lựa chọn hiện tại khi lọc, kể cả khi tên không khớp từ khóa.
    const current = items.find((item) => item.ward_code === keep);
    if (current && !shown.includes(current)) {
      const option = doc.createElement("option");
      option.value = current.ward_code;
      option.textContent = current.name;
      options.splice(1, 0, option);
    }
    ward.replaceChildren(...options);
    ward.value = current ? keep : "";
  }

  function showRetry() {
    if (!status) return;
    retryButton = doc.createElement("button");
    retryButton.type = "button";
    retryButton.className = "ward-select__retry";
    retryButton.textContent = "Thử lại";
    retryButton.addEventListener("click", () => load());
    status.append(" ", retryButton);
  }

  function changed() {
    ward.dispatchEvent(new view.Event("change", { bubbles: true }));
  }

  async function load() {
    const token = ++version;
    const code = province.value;
    const hadValue = ward.value !== "";
    items = [];
    if (!code) {
      lock("Chọn tỉnh/thành phố trước");
      setStatus("");
      if (hadValue) changed();
      return false;
    }
    lock("Đang tải phường/xã…");
    if (hadValue) changed(); // lựa chọn của tỉnh cũ bị xóa
    let list = cache.get(code);
    if (!list) {
      setStatus("Đang tải danh sách phường/xã…");
      try {
        const { data } = await request(`shipping/wards?province_code=${encodeURIComponent(code)}`);
        if (token !== version) return false; // khách đã đổi tỉnh khác trong lúc chờ
        list = Array.isArray(data?.items) ? data.items : [];
        if (list.length) cache.set(code, list);
      } catch (error) {
        if (token !== version) return false;
        lock("Chưa tải được phường/xã");
        setStatus(error?.status >= 500 || !error?.status
          ? "Không tải được danh sách phường/xã. Kiểm tra mạng rồi thử lại."
          : error.message || "Không tải được danh sách phường/xã.", true);
        showRetry();
        return false;
      }
    }
    if (!list.length) {
      lock("Chưa có phường/xã cho tỉnh này");
      setStatus("Chưa có danh sách phường/xã cho tỉnh/thành này. Vui lòng liên hệ Memoria Lab.", true);
      return false;
    }
    items = list;
    ward.disabled = false;
    if (search) search.disabled = false;
    render();
    setStatus("");
    return true;
  }

  let pending = Promise.resolve(false); // lượt tải gần nhất (để chọn sẵn sau khi đổi tỉnh)
  province.addEventListener("change", () => { pending = load(); });
  if (search) {
    search.addEventListener("input", () => {
      if (!items.length) return;
      const before = ward.value;
      render();
      if (ward.value !== before) changed();
    });
  }

  lock("Chọn tỉnh/thành phố trước");
  setStatus("");
  if (province.value) pending = load();

  return {
    /** Promise của lượt tải gần nhất: true nếu đã có danh sách để chọn. */
    get ready() { return pending; },
    reload() { cache.delete(province.value); pending = load(); return pending; },
    /** Mã và tên phường/xã đang chọn, hoặc null. Server vẫn đối chiếu lại mã. */
    selected() {
      const item = items.find((entry) => entry.ward_code === ward.value);
      return item ? { ward_code: item.ward_code, name: item.name } : null;
    },
    /**
     * Lời nhắc khi chưa chọn hợp lệ, hoặc "" nếu đã chọn. Form phải gọi hàm này trước khi gửi:
     * ô bị khóa (disabled) không được trình duyệt kiểm tra `required` và không có trong FormData.
     */
    error() {
      if (!province.value) return "Vui lòng chọn tỉnh/thành phố trước.";
      if (!items.some((entry) => entry.ward_code === ward.value)) return "Vui lòng chọn phường/xã/đặc khu.";
      return "";
    },
    /** Ghi chú dưới ô phường/xã (vd địa chỉ cũ cần chọn lại); tự xóa khi đổi tỉnh hoặc tải lại. */
    hint(text) {
      setStatus(text || "");
    },
    /** Chọn sẵn theo mã (vd địa chỉ đã lưu có mã xã). Trả false nếu mã không thuộc tỉnh đang chọn. */
    async select(wardCode) {
      await pending;
      if (!items.some((item) => item.ward_code === wardCode)) return false;
      if (search) search.value = "";
      render();
      ward.value = wardCode;
      changed();
      return true;
    },
    /**
     * Chọn theo tên (địa chỉ cũ chỉ lưu tên phường/xã). Chỉ chọn khi trùng đúng một tên trong tỉnh
     * (bỏ qua hoa/thường, khoảng trắng; tên khác dấu là khác nhau). Không đoán: không khớp thì trả false.
     */
    async selectByName(name) {
      await pending;
      const key = String(name ?? "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
      const found = key ? items.filter((item) => item.name.normalize("NFC").toLowerCase() === key) : [];
      return found.length === 1 ? this.select(found[0].ward_code) : false;
    },
  };
}
