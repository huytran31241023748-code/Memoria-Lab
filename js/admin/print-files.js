// API liệt kê tệp của PR #49 trả về {files:[...]}, khác cấu trúc {success,data} của trang công việc sản xuất.
// Thiếu dữ liệu đối chiếu thì khóa nút tải. Chỉ cho tải theo dòng và thành phần, không chuyển sang điểm tải cấp đơn.
export async function resolvePrintFile(item, request, options = {}) {
  const locked = (code, reason) => ({ ...item, download_enabled: false, download_url: null,
    download_error: code, download_reason: reason });
  if (!item.download_eligible) return locked(item.download_error, item.download_reason);
  try {
    const response = await request(`admin/orders/${item.order_id}/print-files`, options);
    if (!Array.isArray(response?.files)) return locked('PRINT_FILES_CONTRACT_INVALID', 'Chưa xác nhận được danh sách file sản xuất.');
    const matches = response.files.filter(file => file.order_item_id === item.order_item_id &&
      (file.component_no ?? null) === (item.component_no ?? null));
    if (matches.length !== 1) return locked('PRINT_FILE_SNAPSHOT_MISMATCH', 'Chưa có file sản xuất khớp dòng đơn và thành phần đã chọn.');
    const file = matches[0], bytes = Number(file.size_bytes);
    if (!Number.isSafeInteger(file.file_id) || file.file_id < 1 || file.file_id !== item.print_file_id ||
        file.status !== 'ready' || file.mime_type !== 'image/png' || !Number.isSafeInteger(bytes) ||
        bytes < 1 || bytes > 20_971_520 || bytes !== Number(item.print_size_bytes))
      return locked('PRINT_FILE_NOT_READY', 'File PNG sản xuất chưa sẵn sàng hoặc không khớp phiên bản đã mua.');
    return { ...item, download_enabled: true, download_reason: '', download_error: null,
      download_url: `/api/admin/orders/${item.order_id}/print-files/${file.file_id}` };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    return locked([401, 403].includes(error.status) ? 'PRINT_FILES_ACCESS_DENIED' : 'PRINT_FILES_API_UNAVAILABLE',
      [401, 403].includes(error.status) ? 'Phiên đăng nhập không có quyền tải file sản xuất. Vui lòng đăng nhập lại.' :
        'Chưa truy cập được file sản xuất của đơn hàng. Vui lòng thử lại sau.');
  }
}
