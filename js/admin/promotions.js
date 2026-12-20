// Quản lý khuyến mãi qua API; giữ bản nháp, kiểm tra lịch sản phẩm và xử lý xung đột cập nhật.
import { apiRequest } from "../core/api-client.js";
import { catalogImageUrl } from "./product-dialogs.js";

const endpoint = "admin/promotions";
const day = 86_400_000;
const vietnamOffset = 7 * 3_600_000;
const pageSize = 5;
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const dates = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
const dateTimes = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const states = { active: "Đang áp dụng", upcoming: "Sắp diễn ra", paused: "Tạm ngưng", ended: "Đã kết thúc" };
const kinds = { percent: "Phần trăm (%)", fixed: "Số tiền cố định" };

function plain(value) {
  return value.toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d").trim();
}

function useDates(value) {
  return value ? new Date(value + "+07:00").getTime() : NaN;
}

function toDateInput(time) {
  return new Date(time + vietnamOffset).toISOString().slice(0, 16);
}

function stateOf(program) {
  if (program.end <= Date.now()) return "ended";
  if (!program.active) return "paused";
  return program.start > Date.now() ? "upcoming" : "active";
}

function discountOf(program) {
  return program.type === "percent" ? program.value + "%" : money.format(program.value);
}

function readPrice(program, price) {
  return program.type === "percent" ? Math.round(price * (100 - program.value) / 100) : price - program.value;
}

function programView(data) {
  return {
    ...data, active: data.is_active, products: data.product_ids,
    start: Date.parse(data.start_at), end: Date.parse(data.end_at),
  };
}

export function mountAdminPromotions(root, request = apiRequest) {
  if (!root || root.dataset.promotionsMounted === "true") return;
  root.dataset.promotionsMounted = "true";
  const document = root.ownerDocument;
  const view = document.defaultView;
  const find = (name, scope = root) => scope.querySelector('[data-p="' + name + '"]');
  const write = (name, value, scope = root) => { find(name, scope).textContent = value; };
  const filters = find("filters");
  const results = find("results");
  const table = find("table");
  const rows = find("rows");
  const editor = find("editor");
  const form = find("form");
  const detail = find("detail");
  const confirmation = find("confirmation");
  const productSearch = find("product-search");
  const add = find("create");
  const notice = find("notice");
  const choices = find("product-choices");
  let products = new Map();
  let promotions = [];
  let page = 1;
  let requestId;
  let listRequest;
  let failed = false;
  let loading = false;
  let current;
  let selected = new Set();
  let initialForm;
  let pendingConfirmation;
  let detailLoad = 0;
  let saving = false;
  let changingStatus = false;
  let noticeTimer;
  let formTrigger;

  function api(path = "", method = "GET", body, signal) {
    return request(endpoint + path, {
      method, signal, cache: "no-store", ...(body ? { body: JSON.stringify(body) } : {}),
    }).then(({ data }) => data);
  }

  function loadCatalog(signal) {
    return api("/products", "GET", undefined, signal).then((catalog) => new Map(catalog.map((product) => [
      product.id, { ...product, image: catalogImageUrl(product.image, document.baseURI) },
    ])));
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function setBadge(element, program) {
    const state = stateOf(program);
    element.dataset.state = state;
    element.textContent = states[state];
  }

  function rowFor(program) {
    const row = find("row").content.firstElementChild.cloneNode(true);
    const product = products.get(program.products[0]);
    row.dataset.promotionId = program.id;
    write("row-title", program.name, row);
    write("row-description", program.description, row);
    const icon = row.querySelector("img");
    if (product?.image) icon.src = product.image;
    else icon.hidden = true;
    write("row-product-title", product?.name ?? "Sản phẩm #" + program.products[0], row);
    write("row-product-note", program.products.length > 1
      ? "+ " + (program.products.length - 1) + " sản phẩm khác" : "Áp dụng 1 sản phẩm", row);
    write("row-type", kinds[program.type], row);
    write("row-discount", "−" + discountOf(program), row);
    find("row-period", row).append(element("span", "", dates.format(program.start)), " – ", element("span", "", dates.format(program.end)));
    setBadge(find("row-badge", row), program);
    row.querySelector("summary").setAttribute("aria-label", "Thao tác với " + program.name);
    row.querySelector('[data-p-action="detail"]').setAttribute("aria-label", "Chi tiết " + program.name);
    const toggle = row.querySelector('[data-p-action="status"]');
    toggle.hidden = stateOf(program) === "ended";
    toggle.textContent = program.active ? "Tạm ngưng" : "Kích hoạt";
    return row;
  }

  function render() {
    if (loading || failed) return;
    const { search, status, type, date } = filters.elements;
    const term = plain(search.value);
    const dateStart = useDates(date.value && date.value + "T00:00");
    const matches = promotions.filter((program) => (
      (!status.value || stateOf(program) === status.value)
      && (!type.value || program.type === type.value)
      && (!date.value || (program.start < dateStart + day && program.end > dateStart))
      && plain(program.name + " " + program.products.map((id) => (products.get(id)?.name ?? "") + " SP" + id).join(" ")).includes(term)
    ));
    const last = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, last);
    const start = (page - 1) * pageSize;
    const shown = matches.slice(start, start + pageSize);
    rows.replaceChildren(...shown.map(rowFor));
    table.hidden = find("footer").hidden = shown.length === 0;
    find("empty").hidden = shown.length > 0;
    write("empty-title", promotions.length ? "Không tìm thấy khuyến mãi" : "Chưa có chương trình khuyến mãi");
    write("empty-text", promotions.length ? "Thử từ khóa khác hoặc thay đổi bộ lọc." : "Tạo chương trình để áp dụng mức giảm trực tiếp lên sản phẩm.");
    write("empty-action", promotions.length ? "Xóa bộ lọc" : "Tạo khuyến mãi");
    find("empty-action").hidden = !promotions.length && add.disabled;
    write("count", "Hiển thị " + (start + 1) + "–" + (start + shown.length) + " trong " + matches.length + " chương trình");
    write("page", String(page));
    find("previous").disabled = page === 1;
    find("next").disabled = page >= last;
    find("all").dataset.selected = String(![search, status, type, date].some((field) => field.value));
  }

  async function load() {
    listRequest?.abort();
    const pending = new view.AbortController();
    listRequest = pending;
    loading = true;
    add.disabled = true;
    results.setAttribute("aria-busy", "true");
    find("loading").hidden = false;
    table.hidden = find("footer").hidden = find("empty").hidden = true;
    try {
      const [data, catalog] = await Promise.all([api("", "GET", undefined, pending.signal), loadCatalog(pending.signal)]);
      if (pending.signal.aborted) return;
      products = catalog;
      promotions = data.map(programView);
      failed = false;
      add.disabled = ![...catalog.values()].some((product) => product.available);
    } catch (error) {
      if (pending.signal.aborted) return;
      failed = true;
      find("empty").hidden = false;
      write("empty-title", "Lỗi tải danh sách");
      const denied = error.status === 401 || error.status === 403;
      write("empty-text", denied ? error.message : "Chưa tải được dữ liệu khuyến mãi. Vui lòng thử lại.");
      write("empty-action", "Thử lại");
      find("empty-action").hidden = denied;
    } finally {
      if (listRequest === pending) {
        loading = false;
        find("loading").hidden = true;
        results.setAttribute("aria-busy", "false");
      }
    }
    render();
  }

  function productReference(product, labelText, meta) {
    const reference = element("div", "promotion-product-ref");
    const image = element("img");
    image.alt = "";
    if (product.image) image.src = product.image;
    else image.hidden = true;
    image.loading = "lazy";
    const copy = element("div");
    copy.append(element("strong", "", labelText), element("small", "", meta));
    reference.append(image, copy);
    return reference;
  }

  function pricePair(original, reduced) {
    const pair = element("span", "promotion-prices");
    pair.append(element("del", "", money.format(original)), element("strong", "promotion-price", money.format(reduced)));
    return pair;
  }

  function updateDetail(program, catalog = products) {
    setBadge(find("detail-badge"), program);
    write("detail-title", program.name);
    write("detail-description", program.description || "Chưa có mô tả.");
    write("detail-type", kinds[program.type]);
    write("detail-discount", discountOf(program));
    write("detail-start", dateTimes.format(program.start));
    write("detail-end", dateTimes.format(program.end));
    write("detail-count", program.products.length + " sản phẩm");
    find("detail-status").hidden = stateOf(program) === "ended";
    write("detail-status", program.active ? "Tạm ngưng" : "Kích hoạt");
    find("detail-products").replaceChildren(...program.products.map((id) => {
      const product = catalog.get(id) ?? { name: "Sản phẩm #" + id, price: 0 };
      const item = element("li");
      const reduced = readPrice(program, product.price);
      item.append(productReference(product, product.name, "SP" + id));
      if (product.available && reduced >= 0 && reduced < product.price) item.append(pricePair(product.price, reduced));
      else item.append(element("small", "", "Chưa có giá ưu đãi"));
      return item;
    }));
  }

  async function loadDetail(program) {
    const loadId = ++detailLoad;
    const isCurrent = () => detail.open && loadId === detailLoad;
    write("detail-title", program.name);
    setBadge(find("detail-badge"), program);
    find("detail-error").hidden = find("detail-body").hidden = true;
    find("detail-products").replaceChildren();
    find("detail-status").hidden = find("detail-edit").hidden = true;
    find("detail-loading").hidden = false;
    detail.setAttribute("aria-busy", "true");
    try {
      const [data, catalog] = await Promise.all([api("/" + program.id), loadCatalog()]);
      if (!isCurrent()) return;
      products = catalog;
      current = programView(data);
      updateDetail(current);
      find("detail-body").hidden = find("detail-edit").hidden = false;
    } catch {
      if (isCurrent()) find("detail-error").hidden = false;
    } finally {
      if (isCurrent()) {
        find("detail-loading").hidden = true;
        detail.removeAttribute("aria-busy");
      }
    }
  }

  function showDetail(program) {
    current = program;
    detail.showModal();
    loadDetail(program);
  }

  function formValues() {
    const { name, description, type, value, start, end } = form.elements;
    return { name: name.value, description: description.value, type: type.value, value: Number(value.value),
      start: useDates(start.value), end: useDates(end.value), products: [...selected].sort((a, b) => a - b) };
  }

  function signature() {
    return JSON.stringify(formValues());
  }

  function showMessage(text) {
    view.clearTimeout(noticeTimer);
    notice.textContent = text;
    noticeTimer = view.setTimeout(() => { notice.textContent = ""; }, 4400);
  }

  function setError(field, value) {
    const error = form.querySelector('[data-field-error="' + field + '"]');
    error.hidden = !value;
    error.textContent = value;
    if (field === "products") return;
    const input = form.elements.namedItem(field);
    if (value) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  // Hai lịch giao nhau khi bắt đầu lịch này trước kết thúc lịch kia và ngược lại; cận cuối không tính.
  function dateConflicts(productId, draft, excludedId = current?.id) {
    return promotions.some((program) => (
      program.id !== excludedId && program.active && program.products.includes(productId)
      && draft.start < program.end && draft.end > program.start
    ));
  }

  function renderChoices() {
    const draft = formValues();
    const term = plain(productSearch.value);
    write("amount-unit", draft.type === "percent" ? "%" : "₫");
    const visible = [...products.values()].filter((product) => plain(product.name + " SP" + product.id).includes(term));
    choices.replaceChildren(...visible.map((product) => {
      const label = element("label", "promotion-choice");
      const checked = selected.has(product.id);
      const conflict = dateConflicts(product.id, draft);
      const input = element("input");
      input.type = "checkbox";
      input.value = product.id;
      input.checked = checked;
      input.disabled = (!product.available || conflict) && !checked;
      const meta = !product.available ? "Sản phẩm không còn mở bán"
        : conflict ? "Đã có lịch khuyến mãi trùng" : "SP" + product.id + " · " + money.format(product.price);
      label.append(input, productReference(product, product.name, meta));
      const reduced = readPrice(draft, product.price);
      const showPrice = !current && checked && draft.value > 0 && reduced > 0 && reduced < product.price;
      if (showPrice) label.append(pricePair(product.price, reduced));
      return label;
    }));
    if (!visible.length) choices.append(element("p", "promotion-choices-empty", "Không tìm thấy sản phẩm."));
    write("selected-count", "Đã chọn " + selected.size + " / " + products.size + " sản phẩm");
    if (current) renderEditPrices(draft);
  }

  function renderEditPrices(draft) {
    const preview = find("edit-prices");
    const priced = draft.value > 0 ? draft.products.map((id) => products.get(id))
      .filter((product) => {
        if (!product) return false;
        const reduced = readPrice(draft, product.price);
        return reduced > 0 && reduced < product.price;
      }) : [];
    preview.hidden = !priced.length;
    find("edit-price-rows").replaceChildren(...priced.map((product) => {
      const item = element("li");
      item.append(element("strong", "", product.name), pricePair(product.price, readPrice(draft, product.price)));
      return item;
    }));
  }

  function openEditor(program = null) {
    formTrigger = document.activeElement;
    current = program;
    if (!program) requestId = view.crypto.randomUUID();
    if (detail.open) detail.close();
    form.reset();
    const { name, description, type, value, start, end } = form.elements;
    name.value = program?.name ?? "";
    description.value = program?.description ?? "";
    type.value = program?.type ?? "percent";
    value.value = program?.value ?? "";
    start.value = toDateInput(program?.start ?? Date.now());
    end.value = toDateInput(program?.end ?? Date.now() + 7 * day);
    selected = new Set(program?.products ?? []);
    initialForm = signature();
    productSearch.value = "";
    find("save-error").hidden = find("edit-prices").hidden = true;
    for (const field of ["name", "value", "start", "end", "products"]) setError(field, "");
    write("edit-title", program ? "Chỉnh sửa chương trình khuyến mãi" : "Tạo chương trình khuyến mãi mới");
    write("save", program ? "Lưu thay đổi" : "Tạo khuyến mãi");
    renderChoices();
    editor.showModal();
    name.focus();
  }

  function ask({ title, message, cancel, submit, danger = false, waitForAction = false, onAccept }) {
    pendingConfirmation = () => {
      if (!waitForAction) confirmation.close();
      onAccept();
    };
    write("confirm-title", title);
    write("confirm-message", message);
    write("confirm-cancel", cancel);
    write("confirm-action", submit);
    find("confirm-action").classList.toggle("promotion-danger", danger);
    find("confirm-error").hidden = true;
    confirmation.showModal();
  }

  function closeEditor() {
    const trigger = formTrigger;
    editor.close();
    if (trigger && trigger.getClientRects().length) trigger.focus();
    else add.focus();
  }

  function requestCloseEditor() {
    if (saving) return;
    if (signature() === initialForm) closeEditor();
    else ask({
      title: "Bạn có thay đổi chưa được lưu",
      message: "Rời biểu mẫu lúc này sẽ hủy các thay đổi bạn vừa nhập.",
      cancel: "Ở lại", submit: "Rời khỏi trang", danger: true, onAccept: closeEditor,
    });
  }

  function focusRow(program) {
    const button = rows.querySelector('[data-promotion-id="' + program.id + '"] button');
    (button ?? filters.elements.search).focus();
  }

  function askStatus(program) {
    const activate = !program.active;
    ask({
      title: activate ? "Kích hoạt khuyến mãi?" : "Tạm ngưng khuyến mãi?",
      message: activate
        ? "Chương trình “" + program.name + "” sẽ áp dụng theo thời gian đã đặt."
        : "Chương trình “" + program.name + "” sẽ tạm dừng trên " + program.products.length + " sản phẩm đã chọn.",
      cancel: "Hủy", submit: activate ? "Kích hoạt ngay" : "Xác nhận tạm ngưng",
      waitForAction: true, onAccept: () => changeStatus(program, activate),
    });
  }

  async function changeStatus(program, activate) {
    if (changingStatus) return;
    const error = find("confirm-error");
    if (activate && program.products.some((id) => dateConflicts(id, program, program.id))) {
      error.textContent = "Có sản phẩm trùng lịch. Chỉnh sửa thời gian trước khi kích hoạt.";
      error.hidden = false;
      return;
    }
    changingStatus = true;
    error.hidden = true;
    find("confirm-cancel").disabled = find("confirm-action").disabled = true;
    write("confirm-action", "Đang xử lý…");
    try {
      const saved = programView(await api("/" + program.id + "/status", "PATCH", {
        is_active: activate, updated_at: program.updated_at,
      }));
      promotions = promotions.map((item) => item.id === saved.id ? saved : item);
      current = saved;
      confirmation.close();
      render();
      if (detail.open) updateDetail(saved);
      else focusRow(saved);
      showMessage(activate ? "Đã kích hoạt khuyến mãi." : "Đã tạm ngưng khuyến mãi.");
    } catch (failure) {
      error.textContent = failure.message || "Chưa đổi được trạng thái khuyến mãi. Bạn có thể thử lại.";
      error.hidden = false;
      write("confirm-action", "Thử lại");
    } finally {
      changingStatus = false;
      find("confirm-cancel").disabled = find("confirm-action").disabled = false;
    }
  }

  // Kiểm tra ngày, sản phẩm trùng lịch và mức giảm trước khi khóa biểu mẫu, để khách sửa lỗi tại đúng trường.
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (saving) return;
    find("save-error").hidden = true;
    const draft = formValues();
    draft.name = draft.name.trim();
    draft.description = draft.description.trim();
    const errors = {
      name: draft.name ? "" : "Nhập tên chương trình.",
      value: !Number.isSafeInteger(draft.value) || draft.value < 1 ? "Nhập một mức giảm lớn hơn 0." : "",
      start: Number.isFinite(draft.start) ? "" : "Chọn thời gian bắt đầu.",
      end: !Number.isFinite(draft.end) ? "Chọn thời gian kết thúc."
        : draft.end <= draft.start ? "Thời gian kết thúc phải sau thời gian bắt đầu." : "",
      products: !draft.products.length ? "Chọn ít nhất một sản phẩm." : "",
    };
    if (!errors.value && draft.type === "percent" && draft.value > 99) errors.value = "Mức giảm không được vượt quá 99%.";
    if (!errors.value && draft.type === "fixed" && draft.products.some((id) => draft.value >= (products.get(id)?.price ?? 0))) {
      errors.value = "Mức giảm phải thấp hơn giá gốc của từng sản phẩm đã chọn.";
    }
    if (!errors.products && draft.products.some((id) => dateConflicts(id, draft))) {
      errors.products = "Có sản phẩm trùng lịch. Đổi thời gian hoặc bỏ chọn sản phẩm đó.";
    }
    for (const [field, error] of Object.entries(errors)) setError(field, error);
    const invalid = Object.keys(errors).find((field) => errors[field]);
    if (invalid) {
      if (invalid === "products") productSearch.focus();
      else form.elements.namedItem(invalid).focus();
      return;
    }

    const program = current;
    saving = true;
    find("form-fields").inert = true;
    find("close-editor").disabled = find("cancel-edit").disabled = find("save").disabled = true;
    write("save", "Đang lưu…");
    // Gửi thời gian theo ISO. Khi API từ chối, giữ bản nhập để chỉnh sửa thay vì bắt đầu lại.
    try {
      const body = {
        name: draft.name, description: draft.description, type: draft.type, value: draft.value,
        start_at: new Date(draft.start).toISOString(), end_at: new Date(draft.end).toISOString(), product_ids: draft.products,
        // Sửa gửi mốc phiên bản đã đọc; tạo gửi request_id để gửi lại không sinh chương trình trùng.
        ...(program ? { updated_at: program.updated_at } : { request_id: requestId }),
      };
      const saved = programView(await api(program ? "/" + program.id : "", program ? "PUT" : "POST", body));
      if (program) promotions = promotions.map((item) => item.id === saved.id ? saved : item);
      else {
        promotions.unshift(saved);
        filters.reset();
        page = 1;
      }
      editor.close();
      render();
      focusRow(saved);
      showMessage(program ? "Đã lưu thay đổi khuyến mãi." : "Đã tạo chương trình khuyến mãi.");
    } catch (error) {
      write("save-error-text", error.message || "Chưa lưu được chương trình. Nội dung đã nhập vẫn có trong biểu mẫu.");
      find("save-error").hidden = false;
    } finally {
      saving = false;
      find("form-fields").inert = false;
      find("close-editor").disabled = find("cancel-edit").disabled = find("save").disabled = false;
      write("save", program ? "Lưu thay đổi" : "Tạo khuyến mãi");
      if (editor.open && !find("save-error").hidden) find("save-error").querySelector("button").focus();
    }
  });

  function resetFilters() {
    filters.reset();
    filters.elements.search.focus();
  }

  filters.addEventListener("submit", (event) => { event.preventDefault(); page = 1; render(); });
  filters.addEventListener("input", () => { page = 1; render(); });
  filters.addEventListener("reset", () => Promise.resolve().then(() => { page = 1; render(); }));
  find("empty-action").addEventListener("click", () => {
    if (failed) load();
    else if (promotions.length) resetFilters();
    else if (products.size) openEditor();
  });
  find("previous").addEventListener("click", () => { page--; render(); });
  find("next").addEventListener("click", () => { page++; render(); });
  add.addEventListener("click", () => openEditor());
  rows.addEventListener("click", (event) => {
    const button = event.target.closest("[data-p-action]");
    if (!button) return;
    const program = promotions.find((item) => item.id === Number(button.closest("tr").dataset.promotionId));
    const menu = button.closest("details");
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
    if (button.dataset.pAction === "detail") showDetail(program);
    else if (button.dataset.pAction === "edit") openEditor(program);
    else askStatus(program);
  });
  find("close-detail").addEventListener("click", () => detail.close());
  find("back-detail").addEventListener("click", () => detail.close());
  find("detail-retry").addEventListener("click", () => loadDetail(current));
  find("detail-edit").addEventListener("click", () => openEditor(current));
  find("detail-status").addEventListener("click", () => askStatus(current));
  find("close-editor").addEventListener("click", requestCloseEditor);
  find("cancel-edit").addEventListener("click", requestCloseEditor);
  editor.addEventListener("cancel", (event) => { event.preventDefault(); requestCloseEditor(); });
  find("confirm-cancel").addEventListener("click", () => confirmation.close());
  find("confirm-action").addEventListener("click", () => pendingConfirmation());
  confirmation.addEventListener("cancel", (event) => { if (changingStatus) event.preventDefault(); });
  productSearch.addEventListener("input", renderChoices);
  form.addEventListener("input", (event) => {
    const name = event.target.name;
    if (["name", "value", "start", "end"].includes(name)) setError(name, "");
    if (["type", "value", "start", "end"].includes(name)) renderChoices();
  });
  choices.addEventListener("change", (event) => {
    const id = Number(event.target.value);
    if (event.target.checked) selected.add(id);
    else selected.delete(id);
    setError("products", "");
    renderChoices();
    choices.querySelector('input[value="' + id + '"]')?.focus({ preventScroll: true });
  });
  root.addEventListener("admin:pagechange", load);
  if (!root.hidden) load();
}

const panel = typeof document === "undefined" ? null : document.querySelector(".admin-promotions");
if (panel) mountAdminPromotions(panel);
