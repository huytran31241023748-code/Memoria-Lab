// Huy: điểm vào Vercel; chạy local tiếp tục dùng backend/src/server.js.
const express = require('express');
const { createApp } = require('./backend/src/app');

const app = express();
app.disable('x-powered-by');
app.use(createApp({ serveFrontend: false }));

module.exports = app;
