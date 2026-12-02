const { createApp } = require('./app');
const { readConfig } = require('./config/env');
const { closePool } = require('./config/database');
const server = createApp().listen(readConfig().port, () => {
  console.log(`Memoria Lab: http://localhost:${server.address().port}`);
});
server.on('error', () => { console.error('Không mở được cổng ứng dụng. Kiểm tra PORT.'); process.exitCode = 1; });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => { await closePool(); process.exit(0); });
    setTimeout(() => process.exit(1), 10000).unref();
  });
}
