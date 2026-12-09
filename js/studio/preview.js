export function showStudioPreview(context) {
  const dialog = context.dialog;
  if (!(dialog instanceof HTMLDialogElement)) throw new TypeError("Thiếu hộp thoại xem trước.");
  dialog.showModal();
  return () => dialog.close();
}
