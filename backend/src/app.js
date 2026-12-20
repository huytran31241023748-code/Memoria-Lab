const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { createSiteFooterRenderer } = require('../../scripts/render-site-footer');
const routes = require('./routes');
const { AppError } = require('./utils/app-error');
const { errorMiddleware } = require('./middlewares/error.middleware');
const projectRoot = path.resolve(__dirname, '../..');
const defaultJsonParser = express.json();
const designJsonParser = express.json({ limit: '4mb' });
function createApp(options = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (options.probeDatabase) app.locals.probeDatabase = options.probeDatabase;
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use((req, res, next) => {
    const designWrite = (req.method === 'POST' && /^\/api\/designs\/?$/.test(req.path))
      || (req.method === 'PUT' && /^\/api\/designs\/\d+\/?$/.test(req.path));
    return (designWrite ? designJsonParser : defaultJsonParser)(req, res, next);
  });
  app.use('/api', routes);
  app.use('/api', (req, res, next) => next(new AppError(404, 'API_NOT_FOUND', 'Không tìm thấy chức năng được yêu cầu.')));
  // Local phục vụ file nguồn; Vercel phục vụ public/ qua CDN, backend chỉ nhận API.
  // Không express.static(projectRoot): thư mục gốc chứa tài liệu và cấu hình riêng.
  if (options.serveFrontend !== false) {
    for (const folder of ['css', 'js', 'images', 'assets']) {
      if (fs.existsSync(path.join(projectRoot, folder))) {
        app.use('/' + folder, express.static(path.join(projectRoot, folder), { dotfiles: 'deny', index: false }));
      }
    }
    const pages = fs.readdirSync(projectRoot).filter(file => file.endsWith('.html'));
    const renderSiteFooter = createSiteFooterRenderer(projectRoot);
    const sendPage = file => async (req, res) => {
      const html = await fs.promises.readFile(path.join(projectRoot, file), 'utf8');
      res.type('html').send(renderSiteFooter(html, file));
    };
    app.get('/', sendPage('index.html'));
    for (const file of pages) {
      app.get('/' + file, sendPage(file));
    }
    app.get('/favicon.ico', (req, res) => res.sendFile(path.join(projectRoot, 'favicon.ico')));
  }
  app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Không tìm thấy trang được yêu cầu.')));
  app.use(errorMiddleware);
  return app;
}
module.exports = { createApp };
