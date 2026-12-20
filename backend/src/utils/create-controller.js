// Chuyển phần dữ liệu HTTP cần thiết vào tầng nghiệp vụ và thống nhất cấu trúc phản hồi thành công.
function createController(operation) {
  return async (req, res) => {
    const data = await operation({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    res.json({ success: true, data });
  };
}
module.exports = { createController };
