const service = require("../../services/uploads/receive.service");
module.exports = {
  receiveUpload: async (req, res) => {
    const data = await service.receiveUpload({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    res.set("Cache-Control", "private, no-store");
    res.status(201).json({ success: true, data });
  },
  completeUpload: async (req, res) => {
    const data = await service.completeUpload({
      user: req.user,
      params: req.params,
      query: req.query,
      body: req.body,
    });
    res.set("Cache-Control", "private, no-store");
    res.json({ success: true, data });
  },
};
