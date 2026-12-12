import { apiRequest } from "../core/api-client.js";

const endpoint = "admin/vouchers";
const vietnamOffset = "+07:00";
const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

function action(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn--secondary";
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function toVietnamInput(iso) {
  return new Date(Date.parse(iso) + 7 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 19);
}

export function manageAdminVouchers(root) {
  if (!root || root.dataset.mounted === "true") return;
  root.dataset.mounted = "true";

  root.innerHTML = `
    <p class="admin-message admin-voucher-message" data-voucher-message role="status"></p>

    <div class="admin-voucher-toolbar" hidden>
      <button type="button" class="btn btn--primary" data-voucher-create disabled>
        Tạo voucher
      </button>
    </div>

    <div class="admin-voucher-table-scroll">
      <table class="admin-voucher-table" data-voucher-table hidden>
        <caption>Danh sách voucher</caption>
        <thead>
          <tr>
            <th scope="col">Mã</th>
            <th scope="col">Mức giảm</th>
            <th scope="col">Đơn tối thiểu</th>
            <th scope="col">Đã dùng / Còn lại</th>
            <th scope="col">Trạng thái</th>
            <th scope="col">Thao tác</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>

    <dialog class="admin-voucher-dialog" aria-labelledby="admin-voucher-dialog-title">
      <form class="admin-voucher-form">
        <h2 id="admin-voucher-dialog-title">Tạo voucher</h2>
        <p class="admin-message admin-voucher-message" data-voucher-form-message role="status"></p>

        <label>Mã voucher
          <input name="code" maxlength="64" pattern="[A-Za-z0-9_\\-]{1,64}" required>
        </label>

        <label>Loại giảm
          <select name="type">
            <option value="percent">Phần trăm</option>
            <option value="fixed">Số tiền cố định</option>
          </select>
        </label>

        <label>Giá trị giảm
          <input name="value" type="number" min="0.01" step="0.01" required>
        </label>

        <label>Tiền hàng tối thiểu (đ)
          <input name="min_order" type="number" min="0" step="1" value="0" required>
        </label>

        <label>Trần giảm (đ)
          <input name="max_discount" type="number" min="1" step="1">
        </label>

        <label>Phạm vi
          <select name="scope">
            <option value="all">Toàn bộ sản phẩm</option>
            <option value="product">Theo sản phẩm</option>
          </select>
        </label>

        <label data-voucher-product-field hidden>ID sản phẩm áp dụng
          <input name="product_ids" placeholder="Ví dụ: 1, 3, 7">
        </label>

        <label>Bắt đầu (giờ Việt Nam)
          <input name="start_at" type="datetime-local" step="1" required>
        </label>

        <label>Kết thúc (giờ Việt Nam)
          <input name="end_at" type="datetime-local" step="1" required>
        </label>

        <label>Giới hạn tổng
          <input name="usage_limit" type="number" min="1" step="1">
        </label>

        <label>Giới hạn mỗi tài khoản
          <input name="per_user_limit" type="number" min="1" step="1">
        </label>

        <label>Trạng thái
          <select name="status">
            <option value="active">Hoạt động</option>
            <option value="paused">Tạm dừng</option>
          </select>
        </label>

        <p class="admin-voucher-form-hint">
          Để trống các trường giới hạn nếu không áp dụng giới hạn.
        </p>

        <div class="admin-voucher-form-actions">
          <button type="button" class="btn btn--secondary" data-voucher-cancel>Hủy</button>
          <button type="submit" class="btn btn--primary">Lưu voucher</button>
        </div>
      </form>
    </dialog>
  `;

  const message = root.querySelector("[data-voucher-message]");
  const toolbar = root.querySelector(".admin-voucher-toolbar");
  const createButton = root.querySelector("[data-voucher-create]");
  const table = root.querySelector("[data-voucher-table]");
  const tbody = table.querySelector("tbody");
  const dialog = root.querySelector("dialog");
  const form = dialog.querySelector("form");
  const formTitle = dialog.querySelector("h2");
  const formMessage = dialog.querySelector("[data-voucher-form-message]");
  const productField = dialog.querySelector("[data-voucher-product-field]");
  const saveButton = form.querySelector("[type='submit']");
  const cancelButton = form.querySelector("[data-voucher-cancel]");
  const field = (name) => form.elements.namedItem(name);

  let editingId = null;
  let busy = false;

  function report(target, text, isError = false) {
    target.setAttribute("role", isError ? "alert" : "status");
    target.textContent = text;
  }

  function showError(error) {
    if (error.status === 401 || error.code === "FORBIDDEN") {
      toolbar.hidden = true;
      createButton.disabled = true;
      table.hidden = true;
      if (dialog.open) dialog.close();
    }

    const text = error.status === 401
      ? "Vui lòng đăng nhập bằng tài khoản Admin để quản lý voucher."
      : error.message || "Không thể kết nối API voucher.";
    report(dialog.open ? formMessage : message, text, true);
  }

  function syncFields() {
    const needsProducts = field("scope").value === "product";
    productField.hidden = !needsProducts;
    field("product_ids").required = needsProducts;

    const isFixed = field("type").value === "fixed";
    field("value").min = isFixed ? "1" : "0.01";
    field("value").step = isFixed ? "1" : "0.01";
    field("value").max = isFixed ? "" : "100";
  }

  function openForm(voucher = null) {
    if (busy || dialog.open) return;
    editingId = voucher?.voucher_id ?? null;
    form.reset();
    report(formMessage, "");
    formTitle.textContent = voucher ? `Sửa ${voucher.code}` : "Tạo voucher";

    if (voucher) {
      for (const name of [
        "code", "type", "value", "min_order", "max_discount",
        "scope", "usage_limit", "per_user_limit", "status",
      ]) {
        field(name).value = voucher[name] ?? "";
      }
      field("start_at").value = toVietnamInput(voucher.start_at);
      field("end_at").value = toVietnamInput(voucher.end_at);
      field("product_ids").value = voucher.product_ids.join(", ");
    }

    syncFields();
    dialog.showModal();
    field("code").focus();
  }

  function getBody() {
    const optionalNumber = (name) => {
      const value = field(name).value;
      return value === "" ? null : Number(value);
    };

    const scope = field("scope").value;
    const productIds = scope === "product"
      ? field("product_ids").value.split(",").map((id) => id.trim())
      : [];

    if (productIds.some((id) => !/^[1-9]\d*$/.test(id))) {
      throw new Error("Nhập ID sản phẩm dương, cách nhau bằng dấu phẩy.");
    }

    const startAt = new Date(`${field("start_at").value}${vietnamOffset}`);
    const endAt = new Date(`${field("end_at").value}${vietnamOffset}`);

    if (endAt <= startAt) {
      throw new Error("Thời điểm kết thúc phải sau thời điểm bắt đầu.");
    }

    return {
      code: field("code").value.trim(),
      type: field("type").value,
      value: Number(field("value").value),
      min_order: Number(field("min_order").value),
      max_discount: optionalNumber("max_discount"),
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      scope,
      product_ids: productIds.map(Number),
      usage_limit: optionalNumber("usage_limit"),
      per_user_limit: optionalNumber("per_user_limit"),
      status: field("status").value,
    };
  }

  async function loadVouchers() {
    const { data } = await apiRequest(endpoint);
    tbody.replaceChildren();

    for (const voucher of data) {
      const row = tbody.insertRow();
      const cap = voucher.max_discount == null
        ? ""
        : ` · tối đa ${currency.format(voucher.max_discount)}`;

      row.insertCell().textContent = voucher.code;
      row.insertCell().textContent = voucher.type === "percent"
        ? `${voucher.value}%${cap}`
        : `${currency.format(voucher.value)}${cap}`;
      row.insertCell().textContent = currency.format(voucher.min_order);
      row.insertCell().textContent =
        `${voucher.used_count} / ${voucher.remaining_count ?? "Không giới hạn"}`;

      const status = document.createElement("span");
      status.className = "admin-voucher-status";
      status.dataset.status = voucher.status;
      status.textContent = voucher.status === "paused" ? "Tạm dừng" : "Hoạt động";
      row.insertCell().append(status);

      const controls = document.createElement("div");
      controls.className = "admin-voucher-row-actions";
      controls.append(action("Sửa", () => openForm(voucher)));

      if (voucher.status === "active") {
        controls.append(action("Tạm dừng", () => {
          if (busy || !window.confirm(`Tạm dừng voucher ${voucher.code}?`)) return;
          void mutate(
            `${endpoint}/${voucher.voucher_id}/pause`,
            { method: "PATCH" },
            `Đã tạm dừng ${voucher.code}.`
          );
        }));
      }

      controls.append(action("Xóa", () => {
        if (busy || !window.confirm(`Xóa voucher ${voucher.code}?`)) return;
        void mutate(
          `${endpoint}/${voucher.voucher_id}`,
          { method: "DELETE" },
          `Đã xóa ${voucher.code}.`
        );
      }));

      row.insertCell().append(controls);
    }

    table.hidden = data.length === 0;
    createButton.disabled = false;
    toolbar.hidden = false;
    return data.length;
  }

  async function mutate(resource, options, successMessage) {
    if (busy) return;
    busy = true;
    saveButton.disabled = true;
    cancelButton.disabled = true;
    report(dialog.open ? formMessage : message, "Đang xử lý…");

    try {
      await apiRequest(resource, options);

      if (dialog.open) dialog.close();

      try {
        await loadVouchers();
        report(message, successMessage);
      } catch (error) {
        if (error.status === 401 || error.code === "FORBIDDEN") {
          showError(error);
          return;
        }
        report(message, `${successMessage} Chưa tải lại được danh sách. Hãy làm mới trang.`, true);
      }
      createButton.focus();
    } catch (error) {
      showError(error);
    } finally {
      busy = false;
      saveButton.disabled = false;
      cancelButton.disabled = false;
    }
  }

  createButton.addEventListener("click", () => openForm());
  cancelButton.addEventListener("click", () => {
    if (!busy) dialog.close();
  });

  dialog.addEventListener("cancel", (event) => {
    if (busy) event.preventDefault();
  });

  dialog.addEventListener("close", () => {
    editingId = null;
    report(formMessage, "");
  });

  field("scope").addEventListener("change", syncFields);
  field("type").addEventListener("change", syncFields);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy) return;

    try {
      const body = getBody();
      const isEditing = editingId !== null;
      void mutate(
        isEditing ? `${endpoint}/${editingId}` : endpoint,
        { method: isEditing ? "PUT" : "POST", body: JSON.stringify(body) },
        `Đã lưu voucher ${body.code}.`
      );
    } catch (error) {
      showError(error);
    }
  });

  report(message, "Đang tải danh sách voucher…");
  loadVouchers()
    .then((count) => report(message, count ? "" : "Chưa có voucher."))
    .catch(showError);
}

if (typeof document !== "undefined") {
  manageAdminVouchers(document.querySelector("#admin-vouchers-content"));
}
