const service = require("../../services/payments/vnpay-ipn.service");
// VNPay yêu cầu merchant trả JSON {RspCode, Message} (HTTP 200) ở cấp gốc, nên IPN không bọc
// trong {success,data}. Lỗi cấu hình (503) vẫn đi qua error middleware chung.
module.exports = {
  processVnpayIpn: async (req, res) => {
    const result = await service.processVnpayIpn({ query: req.query });
    res.status(200).json(result);
  },
};
