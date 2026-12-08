const { notImplemented } = require("../../utils/app-error");
// Cường: duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn. Đầu vào/đầu ra theo đặc tả GĐ1; chưa thực hiện nghiệp vụ.
async function approveDesign(command) {
  throw notImplemented(
    "duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn",
  );
}
async function requestDesignRevision(command) {
  throw notImplemented(
    "duyệt hoặc yêu cầu sửa đúng phiên bản; phối hợp service đơn",
  );
}
module.exports = { approveDesign, requestDesignRevision };
