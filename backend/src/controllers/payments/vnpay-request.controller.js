const service = require("../../services/payments/vnpay-request.service");
// VNPay yêu cầu vnp_IpAddr nên controller truyền thêm IP của request (req.ip của Express).
// Khi chạy sau proxy (Vercel), cấu hình "trust proxy" của app quyết định req.ip đúng hay không.
module.exports = {
  createVnpayPayment: async (req, res) => {
    const data = await service.createVnpayPayment({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
      clientIp: req.ip,
    });
    res.json({ success: true, data });
  },
};
