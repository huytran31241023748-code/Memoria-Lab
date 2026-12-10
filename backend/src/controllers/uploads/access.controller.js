const service = require("../../services/uploads/access.service");
module.exports = {
  readPrivateFile: async (req, res) => {
    const data = await service.readPrivateFile({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    res.set("Cache-Control", "private, no-store");
    res.json({ success: true, data });
  },
};
