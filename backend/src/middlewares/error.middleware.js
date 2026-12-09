function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);
  const parseError = error.type === 'entity.parse.failed';
  const tooLarge = error.type === 'entity.too.large';
  const status = parseError ? 400 : tooLarge ? 413 : (error.status >= 400 && error.status <= 599 ? error.status : 500);
  const code = parseError ? 'INVALID_JSON' : tooLarge ? 'PAYLOAD_TOO_LARGE' : (status === 500 ? 'INTERNAL_ERROR' : (error.code || 'REQUEST_ERROR'));
  const message = parseError ? 'Nội dung JSON không hợp lệ.' : tooLarge ? 'Yêu cầu vượt giới hạn xử lý.' : (status === 500 ? 'Không thể xử lý yêu cầu. Vui lòng thử lại.' : error.message);
  if (status === 429 && Number.isSafeInteger(error.retryAfter) && error.retryAfter > 0) {
    res.set('Retry-After', String(error.retryAfter));
  }
  res.status(status).json({ success: false, error: { code, message }, requestId: req.requestId });
}
module.exports = { errorMiddleware };
