const service = require('../services/memories.service');
async function handle(req, res) {
  const data = await service.execute({
    operation: `${req.method} ${req.route.path}`, user: req.user,
    params: req.params, query: req.query, body: req.body
  });
  res.json({ success: true, data });
}
module.exports = { handle };
