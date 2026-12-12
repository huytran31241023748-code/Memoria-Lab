function openPreviewStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("memoria-studio-preview", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function accessPreviewFiles(key, files) {
  const database = await openPreviewStorage();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction("files", files === undefined ? "readonly" : "readwrite");
      const store = transaction.objectStore("files");
      const request = files === undefined ? store.get(key)
        : files === null ? store.delete(key) : store.put(files, key);
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
