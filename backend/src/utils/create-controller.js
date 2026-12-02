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
