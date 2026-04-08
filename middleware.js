// Custom middleware for Workshop Mantra Mock API
const LOCALHOST_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const explicitlyAllowedOrigins = new Set(
  String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

function resolveAllowedOrigin(requestOrigin) {
  if (!requestOrigin) {
    return 'http://localhost:5173';
  }

  if (explicitlyAllowedOrigins.has(requestOrigin) || LOCALHOST_ORIGIN_PATTERN.test(requestOrigin)) {
    return requestOrigin;
  }

  return 'http://localhost:5173';
}

module.exports = (req, res, next) => {
  const requestOrigin = req.headers.origin;
  const allowOrigin = resolveAllowedOrigin(requestOrigin);

  // Add custom headers
  res.setHeader('Access-Control-Allow-Origin', allowOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Vary', 'Origin');
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  
  // Add timestamp to responses
  res.setHeader('X-Response-Time', new Date().toISOString());
  
  // Log requests (optional, for debugging)
  console.log(`${req.method} ${req.path} - ${new Date().toISOString()}`);
  
  // Continue to JSON Server
  next();
};
