// Nối API thống kê Dashboard với service; lớp HTTP không tự tính lại chỉ số.
const service = require("../../services/admin/dashboard.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  calculateDashboard: createController(service.calculateDashboard),
};
