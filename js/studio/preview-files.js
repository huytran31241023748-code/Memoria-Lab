// Mở cơ sở dữ liệu trong trình duyệt và tạo kho tệp khi nâng phiên bản.
function openPreviewStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("memoria-studio-preview", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Truy cập nhóm tệp xem trước theo khóa của lần thiết kế.
export async function accessPreviewFiles(key, files) {
  const database = await openPreviewStorage();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction("files", files === undefined ? "readonly" : "readwrite");
      const store = transaction.objectStore("files");
      // Bỏ qua đối số tệp để đọc, truyền null để xóa hoặc truyền dữ liệu để ghi.
      const request = files === undefined ? store.get(key)
        : files === null ? store.delete(key) : store.put(files, key);
      // Chờ giao dịch hoàn tất trước khi trả kết quả cho màn xem trước.
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    // Đóng kết nối ngay cả khi thao tác lưu hoặc đọc gặp lỗi.
    database.close();
  }
}
