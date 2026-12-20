// Controller xử lý các yêu cầu tải tệp lên hệ thống.
const service = require("../../services/uploads/receive.service");
// Tiếp nhận yêu cầu tải tệp và chuyển dữ liệu đến service xử lý.
module.exports = {
  receiveUpload: async (req, res) => {
    const data = await service.receiveUpload({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
     // Không lưu nội dung phản hồi vào bộ nhớ đệm.
    res.set("Cache-Control", "private, no-store");
    // Trả kết quả tiếp nhận tệp với HTTP 201 (Created).
    res.status(201).json({ success: true, data });
  },
  completeUpload: async (req, res) => {
    const data = await service.completeUpload({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    // Không lưu nội dung phản hồi vào bộ nhớ đệm.
    res.set("Cache-Control", "private, no-store");
     // Trả kết quả hoàn tất tải tệp về client.
    res.json({ success: true, data });
  },
};
