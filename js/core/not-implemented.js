export function notImplemented(feature) {
  const error = new Error(`Chức năng ${feature} chưa được triển khai.`);
  error.code = "NOT_IMPLEMENTED";
  return error;
}
