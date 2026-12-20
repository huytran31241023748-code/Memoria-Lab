// Controller xử lý yêu cầu đọc tệp riêng tư.
const service = require("../../services/uploads/access.service");
// Chuyển thông tin người dùng và tham số yêu cầu đến service xử lý.
module.exports = {
  readPrivateFile: async (req, res) => {
    const data = await service.readPrivateFile({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    // Ngăn trình duyệt và bộ nhớ đệm lưu trữ nội dung tệp riêng tư.
    res.set("Cache-Control", "private, no-store");
    // Trả kết quả đọc tệp về client
    res.json({ success: true, data });
  },
};
