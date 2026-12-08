const { notImplemented } = require("../../utils/app-error");
// Huy: điền quy tắc đã thống nhất trước khi gắn middleware này vào route.
function createMemory(input) {
  throw notImplemented(
    "kiểm tra đầu vào nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt",
  );
}
function updateMemory(input) {
  throw notImplemented(
    "kiểm tra đầu vào nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt",
  );
}
function disableMemory(input) {
  throw notImplemented(
    "kiểm tra đầu vào nội dung ảnh/lời nhắn/nhạc và quyền sửa/tắt",
  );
}
module.exports = { createMemory, updateMemory, disableMemory };
