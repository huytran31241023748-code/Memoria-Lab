const service = require("../../services/admin/dashboard.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  calculateDashboard: createController(service.calculateDashboard),
};
