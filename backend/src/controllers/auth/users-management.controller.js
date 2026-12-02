const service = require("../../services/auth/users-management.service");
const { createController } = require("../../utils/create-controller");
module.exports = {
  listManagedUsers: createController(service.listManagedUsers),
  updateManagedUser: createController(service.updateManagedUser),
};
