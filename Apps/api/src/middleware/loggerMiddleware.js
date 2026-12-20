const logger = require('../utils/logger');

const clients = new Set(['kids', 'tutors', 'pro', 'institution', 'admin']);

module.exports = function loggerMiddleware(req, res, next) {
  const start = Date.now();
  const client = req.body?.appType ?? req.query?.appType;
  const app = typeof client === 'string' ? client.toLowerCase() : '';

  res.once('finish', () => {
    // Somente o padrão declarado pelo roteador, sem parâmetros nem query string.
    const endpoint = typeof req.route?.path === 'string' ? req.route.path : 'unknown';
    logger.logRequest({
      requestId: req.id,
      app: clients.has(app) ? app : 'unknown',
      method: req.method,
      endpoint,
      status: res.statusCode,
      responseTime: `${Date.now() - start}ms`,
      success: res.statusCode >= 200 && res.statusCode < 400,
      error: res.statusCode >= 400 ? `HTTP ${res.statusCode}` : null
    });
  });
  next();
};
